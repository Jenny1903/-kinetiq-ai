import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class SecureStorage {
  SecureStorage._internal();
  static final SecureStorage instance = SecureStorage._internal();

  final _storage = const FlutterSecureStorage();

  static const _accessTokenKey = 'kinetiq_access_token';
  static const _refreshTokenKey = 'kinetiq_refresh_token';

  Future<void> saveToken({required String accessToken, required String refreshToken}) async {
    await _storage.write(key: _accessTokenKey, value: accessToken);
    await _storage.write(key: _refreshTokenKey, value: refreshToken);
  }
    Future<String?> readAccessToken() => _storage.read(key: _accessTokenKey);
    Future<String?> readRefreshToken() => _storage.read(key: _refreshTokenKey);

    Future<void> clear() async {
      await _storage.delete(key: _accessTokenKey);
      await _storage.delete(key: _refreshTokenKey);
    }
  }