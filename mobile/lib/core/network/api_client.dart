import 'package:dio/dio.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:mobile/core/storage/secure_storage.dart';
import 'dart:async';
import 'package:flutter/foundation.dart';

enum _RefreshResult { success, rejected, failed }

class ApiClient {
  ApiClient._internal() {
    final baseUrl =
        dotenv.env['API_BASE_URL'] ?? 'http://10.0.2.2:4000/api/v1';

    if (kReleaseMode && !baseUrl.startsWith('https://')) {
      throw StateError('API_BASE_URL must use HTTPS in release builds.');
    }

    final options = BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
    );

    _dio = Dio(options);

    //Separated Dio with NO interceptors, used only to call /auth/refresh.
    //Using _dio here would re-trigger the interceptor and loop forever.
    _refreshDio = Dio(options);

    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await SecureStorage.instance.readAccessToken();
          if (token != null) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onError: _onError,
      ),
    );
  }

  static final ApiClient instance = ApiClient._internal();

  late final Dio _dio;
  late final Dio _refreshDio;

  Dio get dio => _dio;

  /// Set this once at startup, e.g. in main():
  ///ApiClient.instance.onSessionExpired = () => appRouter.go('/login');
  VoidCallback? onSessionExpired;

  //here If several requests get a 401 at the same time, they all wait for ONE
  // refresh call for the backend rotates (revokes) the refresh
  //token on every use: a second parallel refresh would fail.
  Future<_RefreshResult>? _refreshing;

  Future<void> _onError(
      DioException error,
      ErrorInterceptorHandler handler,
      ) async {
    final request = error.requestOptions;
    final isUnauthorized = error.response?.statusCode == 401;
    final isAuthCall = request.path.startsWith('/auth/');
    final alreadyRetried = request.extra['retried'] == true;

    if (!isUnauthorized || isAuthCall || alreadyRetried) {
      handler.next(error);
      return;
    }

    final result = await _refreshTokens();

    if (result == _RefreshResult.rejected) {
      //Refresh token is invalid/expired: the user really must log in again.
      onSessionExpired?.call();
      handler.next(error);
      return;
    }

    if (result == _RefreshResult.failed) {
      //Network blip etc. Don't log the user out, just surface the error.
      handler.next(error);
      return;
    }

    try {
      request.extra['retried'] = true;
      //onRequest runs again and attaches the new access token.
      final response = await _dio.fetch(request);
      handler.resolve(response);
    } on DioException catch (e) {
      handler.next(e);
    }
  }

  Future<_RefreshResult> _refreshTokens() {
    return _refreshing ??=
        _doRefresh().whenComplete(() => _refreshing = null);
  }

  Future<_RefreshResult> _doRefresh() async {
    final storage = SecureStorage.instance;
    final refreshToken = await storage.readRefreshToken();
    if (refreshToken == null) return _RefreshResult.rejected;

    try {
      final response = await _refreshDio.post(
        '/auth/refresh',
        data: {'refreshToken': refreshToken},
      );

      final body = response.data;
      if (body is Map &&
          body['accessToken'] is String &&
          body['refreshToken'] is String) {
        await storage.saveToken(
          accessToken: body['accessToken'] as String,
          refreshToken: body['refreshToken'] as String,
        );
        return _RefreshResult.success;
      }
      return _RefreshResult.failed;
    } on DioException catch (e) {
      if (e.response?.statusCode == 401) {
        await storage.clear();
        return _RefreshResult.rejected;
      }
      return _RefreshResult.failed;
    }
  }
}