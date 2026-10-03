import 'package:dio/dio.dart';
import 'package:mobile/core/network/api_client.dart';
import '../domain/dashboard_model.dart';

class DashboardRepository {
  final _apiClient = ApiClient.instance();

  /// Fetch dashboard summary for current week
  /// Endpoint: GET /api/v1/dashboard/summary
  Future<DashboardSummary> getDashboardSummary() async {
    try {
      final dio = _apiClient.dio;
      final response = await dio.get('/dashboard/summary');

      if (response.statusCode == 200) {
        return DashboardSummary.fromJson(response.data['data'] as Map<String, dynamic>);
      }

      throw Exception('Failed to fetch dashboard summary: ${response.statusCode}');
    } on DioException catch (e) {
      throw Exception('API Error: ${e.message}');
    }
  }

  /// Get detailed compliance report for the week
  /// Endpoint: GET /api/v1/dashboard/compliance
  Future<Map<String, dynamic>> getWeeklyCompliance() async {
    try {
      final dio = _apiClient.dio;
      final response = await dio.get('/dashboard/compliance');

      if (response.statusCode == 200) {
        return response.data['data'] as Map<String, dynamic>;
      }

      throw Exception('Failed to fetch compliance: ${response.statusCode}');
    } on DioException catch (e) {
      throw Exception('API Error: ${e.message}');
    }
  }

  /// Get progress chart data (7-day trend)
  /// Endpoint: GET /api/v1/dashboard/progress
  Future<List<Map<String, dynamic>>> getProgressTrend() async {
    try {
      final dio = _apiClient.dio;
      final response = await dio.get('/dashboard/progress');

      if (response.statusCode == 200) {
        return List<Map<String, dynamic>>.from(
          response.data['data'] as List,
        );
      }

      throw Exception('Failed to fetch progress: ${response.statusCode}');
    } on DioException catch (e) {
      throw Exception('API Error: ${e.message}');
    }
  }
}

// Provider for dependency injection
final dashboardRepositoryProvider = () => DashboardRepository();
