import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';
import '../data/dashboard_repository.dart';
import '../domain/dashboard_model.dart';

/// State for async dashboard loading
class DashboardState {
  final DashboardSummary? summary;
  final bool isLoading;
  final String? error;
  final DateTime? lastUpdated;

  DashboardState({
    this.summary,
    this.isLoading = false,
    this.error,
    this.lastUpdated,
  });

  DashboardState copyWith({
    DashboardSummary? summary,
    bool? isLoading,
    String? error,
    DateTime? lastUpdated,
  }) {
    return DashboardState(
      summary: summary ?? this.summary,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      lastUpdated: lastUpdated ?? this.lastUpdated,
    );
  }
}

/// StateNotifier for managing dashboard state
class DashboardNotifier extends StateNotifier<DashboardState> {
  final DashboardRepository repository;

  DashboardNotifier(this.repository) : super(DashboardState());

  /// Fetch dashboard summary from API
  Future<void> fetchDashboard() async {
    state = state.copyWith(isLoading: true, error: null);

    try {
      final summary = await repository.getDashboardSummary();
      state = state.copyWith(
        summary: summary,
        isLoading: false,
        lastUpdated: DateTime.now(),
      );
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: e.toString(),
      );
    }
  }

  /// Refresh dashboard data (pull-to-refresh)
  Future<void> refresh() async {
    await fetchDashboard();
  }

  /// Clear error message
  void clearError() {
    state = state.copyWith(error: null);
  }
}

/// Provider for dashboard notifier
final dashboardNotifierProvider = StateNotifierProvider<DashboardNotifier, DashboardState>((ref) {
  final repository = DashboardRepository();
  return DashboardNotifier(repository);
});

/// Provider for just the summary data
final dashboardSummaryProvider = Provider<DashboardSummary?>((ref) {
  return ref.watch(dashboardNotifierProvider).summary;
});

/// Provider for loading state
final dashboardLoadingProvider = Provider<bool>((ref) {
  return ref.watch(dashboardNotifierProvider).isLoading;
});

/// Provider for error state
final dashboardErrorProvider = Provider<String?>((ref) {
  return ref.watch(dashboardNotifierProvider).error;
});
