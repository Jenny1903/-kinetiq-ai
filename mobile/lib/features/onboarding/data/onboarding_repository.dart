import 'package:dio/dio.dart';
import 'package:mobile/core/network/api_client.dart';
import 'package:mobile/core/storage/secure_storage.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile/features/onboarding/domain/onboarding_model.dart';

class OnboardingRepository {
  final _apiClient = ApiClient.instance.dio;
  final _storage = SecureStorage.instance;

  Future<Map<String, dynamic>> completeOnboarding(OnboardingData data) async {
    try {
      final response = await _apiClient.post(
        '/users/onboarding/complete',
        data: data.toJson(),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        // Handle response - might be wrapped in 'data' field or direct
        final responseBody = response.data;

        final result = responseBody is Map && responseBody.containsKey('data')
            ? responseBody['data'] as Map<String, dynamic>
            : responseBody as Map<String, dynamic>;

        return result;
      }

      throw Exception('Failed to complete onboarding: ${response.statusCode}');
    } on DioException catch (e) {
      if (e.response?.statusCode == 401) {
        // Token expired - clear and ask to login again
        await _storage.clear();
        throw Exception('Session expired. Please login again.');
      }

      final errorMsg = e.response?.data is Map
          ? (e.response!.data as Map)['message'] ?? e.message
          : e.message;

      throw Exception('Onboarding error: $errorMsg');
    }
  }
}

final onboardingRepositoryProvider = Provider((ref) => OnboardingRepository());