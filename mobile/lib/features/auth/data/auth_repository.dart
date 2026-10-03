import 'package:dio/dio.dart';
import 'dart:developer' as developer;
import '../../../core/network/api_client.dart';
import '../../../core/storage/secure_storage.dart';

class AuthRepository {
  final _apiClient = ApiClient.instance.dio;
  final _storage = SecureStorage.instance;

  // ---------- helpers ----------
  /// Safely converts a response body into Map<String, dynamic>.
  /// Fixes the Map<dynamic, dynamic> return-type error.
  Map<String, dynamic> _asJsonMap(dynamic data) {
    if (data is Map) return Map<String, dynamic>.from(data);
    throw Exception('Unexpected response format from server');
  }

  /// Reads tokens from a response map and stores them securely.
  Future<void> _saveTokensFrom(Map<String, dynamic> body) async {
    final accessToken = body['accessToken'];
    final refreshToken = body['refreshToken'];

    if (accessToken == null || refreshToken == null) {
      // Never log the body here: it may contain tokens.
      throw Exception('Server error: missing tokens in response');
    }

    await _storage.saveToken(
      accessToken: accessToken.toString(),
      refreshToken: refreshToken.toString(),
    );
  }

  /// Backend error shape is: { error: { code, message } }
  String _extractError(DioException e, String fallback) {
    final data = e.response?.data;
    if (data is Map && data['error'] is Map) {
      final msg = (data['error'] as Map)['message'];
      if (msg != null) return msg.toString();
    }
    return e.message ?? fallback;
  }

  // ---------- public API ----------
  ///POST /api/v1/auth/register
  ///Returns: {user: {id, email}, accessToken, refreshToken}
  Future<Map<String, dynamic>> register({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _apiClient.post(
        '/auth/register',
        data: {'email': email, 'password': password},
      );

      if (response.statusCode == 201) {
        final body = _asJsonMap(response.data);
        await _saveTokensFrom(body);
        return body;
      }

      throw Exception('Registration failed with status ${response.statusCode}');
    } on DioException catch (e) {
      developer.log('Register DioException: ${e.response?.statusCode}');
      if (e.response?.statusCode == 409) {
        throw Exception('Email already registered');
      }
      throw Exception(_extractError(e, 'Registration failed'));
    }
  }

  /// POST /api/v1/auth/login
  ///Returns: {user: {id, email}, accessToken, refreshToken}
  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _apiClient.post(
        '/auth/login',
        data: {'email': email, 'password': password},
      );

      if (response.statusCode == 200) {
        final body = _asJsonMap(response.data);
        await _saveTokensFrom(body);
        return body;
      }

      throw Exception('Login failed with status ${response.statusCode}');
    } on DioException catch (e) {
      developer.log('Login DioException: ${e.response?.statusCode}');
      if (e.response?.statusCode == 401) {
        throw Exception('Invalid email or password');
      }
      throw Exception(_extractError(e, 'Login failed'));
    }
  }

  ///POST /api/v1/auth/logout
  ///Backend requires { refreshToken } in the body (it revokes that token).
  Future<void> logout() async {
    try {
      final refreshToken = await _storage.readRefreshToken();
      if (refreshToken != null) {
        await _apiClient.post(
          '/auth/logout',
          data: {'refreshToken': refreshToken},
        );
      }
    } catch (e) {
      developer.log('Logout API error: $e');
      // Continue logout even if API fails
    }

    //Always clear local storage
    await _storage.clear();
  }

  /// POST /api/v1/auth/refresh
  Future<Map<String, dynamic>> refreshToken() async {
    try {
      final stored = await _storage.readRefreshToken();
      if (stored == null) {
        throw Exception('No refresh token found');
      }

      final response = await _apiClient.post(
        '/auth/refresh',
        data: {'refreshToken': stored},
      );

      if (response.statusCode == 200) {
        final body = _asJsonMap(response.data);
        await _saveTokensFrom(body);
        return body;
      }

      throw Exception('Token refresh failed');
    } on DioException catch (e) {
      if (e.response?.statusCode == 401) {
        await _storage.clear();
        throw Exception('Session expired. Please login again.');
      }
      throw Exception('Network error: ${e.message}');
    }
  }

  Future<bool> isLoggedIn() async {
    final token = await _storage.readAccessToken();
    return token != null;
  }

  Future<String?> getAccessToken() => _storage.readAccessToken();
}

//singleton provider
final authRepository = AuthRepository();