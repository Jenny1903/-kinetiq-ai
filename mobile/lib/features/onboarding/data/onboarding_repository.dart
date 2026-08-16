import 'package:dio/dio.dart';
import 'package:mobile/core/network/api_client.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile/features/onboarding/domain/onboarding_model.dart';

class OnboardingRepository {
  final _client = ApiClient.instance.dio;

  Future<Map<String, dynamic>> completeOnboarding(OnboardingData data) async {
    try {
      final response = await _client.post(
        '/user/onboarding/complete',
        data: data.toJson(),
      );
      return response.data as Map<String, dynamic>;
    } on DioException catch (e) {
      throw Exception('Onboarding error: ${e.message}');
    }
  }
}

final onboardingRepositoryProvider = Provider((ref) => OnboardingRepository());

