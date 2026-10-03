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
        // Handle different response formats
        final data = response.data;

        // If response is wrapped in 'data' field
        final responseData = data is Map && data.containsKey('data')
            ? data['data'] as Map<String, dynamic>
            : data as Map<String, dynamic>;

        // Extract tokens safely
        final accessToken = responseData['accessToken'] ??
            responseData['token'] ??
            responseData['access_token'];

        final refreshToken = responseData['refreshToken'] ??
            responseData['refreshToken'] ??
            responseData['refresh_token'];

        if (accessToken == null || refreshToken == null) {
          throw Exception('Missing tokens in response');
        }

        // Save tokens
        await _storage.saveToken(
          accessToken: accessToken is String ? accessToken : accessToken.toString(),
          refreshToken: refreshToken is String ? refreshToken : refreshToken.toString(),
        );

        return responseData;
      }

      throw Exception('Registration failed: ${response.statusCode}');
    } on DioException catch (e) {
      if (e.response?.statusCode == 409) {
        throw Exception('Email already registered');
      }
      final errorMessage = e.response?.data is Map
          ? (e.response!.data as Map)['message'] ?? e.message
          : e.message;
      throw Exception('Registration error: $errorMessage');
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
        final data = response.data;

        final responseData = data is Map && data.containsKey('data')
            ? data['data'] as Map<String, dynamic>
            : data as Map<String, dynamic>;

        final accessToken = responseData['accessToken'] ??
            responseData['token'] ??
            responseData['access_token'];

        final refreshToken = responseData['refreshToken'] ??
            responseData['refreshToken'] ??
            responseData['refresh_token'];

        if (accessToken == null || refreshToken == null) {
          throw Exception('Missing tokens in response');
        }

        await _storage.saveToken(
          accessToken: accessToken is String ? accessToken : accessToken.toString(),
          refreshToken: refreshToken is String ? refreshToken : refreshToken.toString(),
        );

        return responseData;
      }

      throw Exception('Login failed: ${response.statusCode}');
    } on DioException catch (e) {
      if (e.response?.statusCode == 401) {
        throw Exception('Invalid email or password');
      }
      final errorMessage = e.response?.data is Map
          ? (e.response!.data as Map)['message'] ?? e.message
          : e.message;
      throw Exception('Login error: $errorMessage');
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
        await _storage.saveToken(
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