import 'package:dio/dio.dart';
import '../../../core/network/api_client.dart';
import '../../../core/storage/secure_storage.dart';


class AuthRepository {
  final _apiClient = ApiClient.instance.dio;
  final _storage = SecureStorage.instance;

  /// Register new account - calls POST /api/v1/auth/register
  /// Returns: {user: {id, email}, accessToken, refreshToken}
  Future<Map<String, dynamic>> register({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _apiClient.post(
        '/auth/register',
        data: {
          'email': email,
          'password': password,
        },
      );

      if (response.statusCode == 201) {
        final data = response.data as Map<String, dynamic>;

        // Save tokens to secure storage
        await _storage.saveTokens(
          accessToken: data['accessToken'] as String,
          refreshToken: data['refreshToken'] as String,
        );

        return data;
      }

      throw Exception('Registration failed');
    } on DioException catch (e) {
      if (e.response?.statusCode == 409) {
        throw Exception('Email already registered');
      }
      if (e.response?.data is Map) {
        final error = e.response!.data as Map<String, dynamic>;
        throw Exception(error['message'] ?? e.message);
      }
      throw Exception('Network error: ${e.message}');
    }
  }

  /// Login with email & password - calls POST /api/v1/auth/login
  /// Returns: {user: {id, email}, accessToken, refreshToken}
  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _apiClient.post(
        '/auth/login',
        data: {
          'email': email,
          'password': password,
        },
      );

      if (response.statusCode == 200) {
        final data = response.data as Map<String, dynamic>;

        // Save tokens to secure storage
        await _storage.saveTokens(
          accessToken: data['accessToken'] as String,
          refreshToken: data['refreshToken'] as String,
        );

        return data;
      }

      throw Exception('Login failed');
    } on DioException catch (e) {
      if (e.response?.statusCode == 401) {
        throw Exception('Invalid email or password');
      }
      if (e.response?.data is Map) {
        final error = e.response!.data as Map<String, dynamic>;
        throw Exception(error['message'] ?? e.message);
      }
      throw Exception('Network error: ${e.message}');
    }
  }

  /// Logout - calls POST /api/v1/auth/logout
  /// Revokes refresh tokens and clears local storage
  Future<void> logout() async {
    try {
      await _apiClient.post('/auth/logout');
    } catch (e) {
      // Continue logout even if API fails
    }

    // Always clear local storage
    await _storage.clear();
  }

  /// Refresh access token - calls POST /api/v1/auth/refresh
  Future<Map<String, dynamic>> refreshToken() async {
    try {
      final refreshToken = await _storage.readRefreshToken();
      if (refreshToken == null) {
        throw Exception('No refresh token found');
      }

      final response = await _apiClient.post(
        '/auth/refresh',
        data: {
          'refreshToken': refreshToken,
        },
      );

      if (response.statusCode == 200) {
        final data = response.data as Map<String, dynamic>;

        // Save new tokens
        await _storage.saveTokens(
          accessToken: data['accessToken'] as String,
          refreshToken: data['refreshToken'] as String,
        );

        return data;
      }

      throw Exception('Token refresh failed');
    } on DioException catch (e) {
      if (e.response?.statusCode == 401) {
        // Refresh token expired or invalid - user must login again
        await _storage.clear();
        throw Exception('Session expired. Please login again.');
      }
      throw Exception('Network error: ${e.message}');
    }
  }

  /// Check if user is logged in
  Future<bool> isLoggedIn() async {
    final token = await _storage.readAccessToken();
    return token != null;
  }

  /// Get current access token
  Future<String?> getAccessToken() async {
    return await _storage.readAccessToken();
  }
}

//singleton provider
final authRepository = AuthRepository();