import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:mobile/app/theme.dart';
import 'package:mobile/features/onboarding/data/onboarding_repository.dart';
import 'package:mobile/features/onboarding/domain/onboarding_model.dart';

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  late final PageController _pageController;
  int _currentStep = 0;
  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    _pageController = PageController();
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  Future<void> _handleSubmit() async {
    final data = ref.read(onboardingProvider);
    if (!data.isComplete) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please complete all fields')),
      );
      return;
    }

    setState(() => _isSubmitting = true);
    try {
      final repo = ref.read(onboardingRepositoryProvider);
      final result = await repo.completeOnboarding(data);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Onboarding complete!')),
        );
        context.go('/dashboard');
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: ${e.toString()}')),
        );
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Step ${_currentStep + 1} of 4'),
        elevation: 0,
      ),
      body: PageView(
        controller: _pageController,
        onPageChanged: (idx) => setState(() => _currentStep = idx),
        children: [
          _ProfileStep(onNext: () => _pageController.nextPage(duration: const Duration(milliseconds: 300), curve: Curves.easeInOut)),
          _ActivityStep(onNext: () => _pageController.nextPage(duration: const Duration(milliseconds: 300), curve: Curves.easeInOut)),
          _DietStep(onNext: () => _pageController.nextPage(duration: const Duration(milliseconds: 300), curve: Curves.easeInOut)),
          _SummaryStep(isSubmitting: _isSubmitting, onSubmit: _handleSubmit),
        ],
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              if (_currentStep > 0)
                ElevatedButton(
                  onPressed: () => _pageController.previousPage(
                    duration: const Duration(milliseconds: 300),
                    curve: Curves.easeInOut,
                  ),
                  child: const Text('Back'),
                ),
              const Spacer(),
              if (_currentStep < 3)
                ElevatedButton(
                  onPressed: () => _pageController.nextPage(
                    duration: const Duration(milliseconds: 300),
                    curve: Curves.easeInOut,
                  ),
                  child: const Text('Next'),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ProfileStep extends ConsumerWidget {
  final VoidCallback onNext;
  const _ProfileStep({required this.onNext});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = ref.watch(onboardingProvider);
    final notifier = ref.read(onboardingProvider.notifier);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Tell us about yourself', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
          const SizedBox(height: 24),
          DropdownButtonFormField<String>(
            value: data.gender,
            onChanged: (v) => notifier.update(data.copyWith(gender: v)),
            items: ['male', 'female', 'prefer_not_to_say']
                .map((g) => DropdownMenuItem(value: g, child: Text(g)))
                .toList(),
            decoration: const InputDecoration(labelText: 'Gender'),
          ),
          const SizedBox(height: 16),
          TextFormField(
            initialValue: data.age?.toString() ?? '',
            onChanged: (v) => notifier.update(data.copyWith(age: int.tryParse(v))),
            decoration: const InputDecoration(labelText: 'Age'),
            keyboardType: TextInputType.number,
          ),
          const SizedBox(height: 16),
          TextFormField(
            initialValue: data.heightCm?.toString() ?? '',
            onChanged: (v) => notifier.update(data.copyWith(heightCm: double.tryParse(v))),
            decoration: const InputDecoration(labelText: 'Height (cm)'),
            keyboardType: TextInputType.number,
          ),
          const SizedBox(height: 16),
          TextFormField(
            initialValue: data.weightKg?.toString() ?? '',
            onChanged: (v) => notifier.update(data.copyWith(weightKg: double.tryParse(v))),
            decoration: const InputDecoration(labelText: 'Weight (kg)'),
            keyboardType: TextInputType.number,
          ),
          const SizedBox(height: 16),
          DropdownButtonFormField<String>(
            value: data.fitnessLevel,
            onChanged: (v) => notifier.update(data.copyWith(fitnessLevel: v)),
            items: ['beginner', 'intermediate', 'advanced']
                .map((l) => DropdownMenuItem(value: l, child: Text(l)))
                .toList(),
            decoration: const InputDecoration(labelText: 'Fitness Level'),
          ),
          const SizedBox(height: 16),
          DropdownButtonFormField<String>(
            value: data.goal,
            onChanged: (v) => notifier.update(data.copyWith(goal: v)),
            items: ['weight_loss', 'muscle_gain', 'recomposition', 'endurance', 'general_fitness']
                .map((g) => DropdownMenuItem(value: g, child: Text(g)))
                .toList(),
            decoration: const InputDecoration(labelText: 'Primary Goal'),
          ),
        ],
      ),
    );
  }
}

class _ActivityStep extends ConsumerWidget {
  final VoidCallback onNext;
  const _ActivityStep({required this.onNext});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = ref.watch(onboardingProvider);
    final notifier = ref.read(onboardingProvider.notifier);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Your activity & equipment', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
          const SizedBox(height: 24),
          DropdownButtonFormField<String>(
            value: data.activityLevel,
            onChanged: (v) => notifier.update(data.copyWith(activityLevel: v)),
            items: ['sedentary', 'lightly_active', 'moderate', 'very_active', 'extremely_active']
                .map((l) => DropdownMenuItem(value: l, child: Text(l)))
                .toList(),
            decoration: const InputDecoration(labelText: 'Activity Level'),
          ),
          const SizedBox(height: 16),
          DropdownButtonFormField<String>(
            value: data.equipmentAccess,
            onChanged: (v) => notifier.update(data.copyWith(equipmentAccess: v)),
            items: ['none', 'home_basic', 'full_gym']
                .map((e) => DropdownMenuItem(value: e, child: Text(e)))
                .toList(),
            decoration: const InputDecoration(labelText: 'Equipment Access'),
          ),
          const SizedBox(height: 16),
          TextFormField(
            initialValue: data.daysPerWeek?.toString() ?? '',
            onChanged: (v) => notifier.update(data.copyWith(daysPerWeek: int.tryParse(v))),
            decoration: const InputDecoration(labelText: 'Days per week'),
            keyboardType: TextInputType.number,
          ),
          const SizedBox(height: 16),
          TextFormField(
            initialValue: data.sessionMinutes?.toString() ?? '',
            onChanged: (v) => notifier.update(data.copyWith(sessionMinutes: int.tryParse(v))),
            decoration: const InputDecoration(labelText: 'Minutes per session'),
            keyboardType: TextInputType.number,
          ),
        ],
      ),
    );
  }
}

class _DietStep extends ConsumerWidget {
  final VoidCallback onNext;
  const _DietStep({required this.onNext});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = ref.watch(onboardingProvider);
    final notifier = ref.read(onboardingProvider.notifier);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Your diet', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
          const SizedBox(height: 24),
          DropdownButtonFormField<String>(
            value: data.dietType,
            onChanged: (v) => notifier.update(data.copyWith(dietType: v)),
            items: ['omnivore', 'vegetarian', 'vegan', 'keto', 'paleo', 'low_carb']
                .map((d) => DropdownMenuItem(value: d, child: Text(d)))
                .toList(),
            decoration: const InputDecoration(labelText: 'Diet Type'),
          ),
          const SizedBox(height: 16),
          TextFormField(
            initialValue: (data.allergies ?? []).join(', '),
            onChanged: (v) => notifier.update(data.copyWith(allergies: v.split(',')
                .map((a) => a.trim())
                .toList())),
            decoration: const InputDecoration(labelText: 'Allergies (comma-separated)', hintText: 'e.g., peanuts, shellfish'),
          ),
          const SizedBox(height: 16),
          TextFormField(
            initialValue: (data.restrictions ?? []).join(', '),
            onChanged: (v) => notifier.update(data.copyWith(restrictions: v.split(',')
                .map((r) => r.trim())
                .toList())),
            decoration: const InputDecoration(labelText: 'Restrictions (comma-separated)', hintText: 'e.g., no gluten, no dairy'),
          ),
          const SizedBox(height: 16),
          DropdownButtonFormField<int>(
            value: data.mealsPerDay ?? 3,
            onChanged: (v) => notifier.update(data.copyWith(mealsPerDay: v)),
            items: [1, 2, 3, 4, 5, 6].map((n) => DropdownMenuItem(value: n, child: Text('$n meals/day'))).toList(),
            decoration: const InputDecoration(labelText: 'Meals per day'),
          ),
        ],
      ),
    );
  }
}

class _SummaryStep extends ConsumerWidget {
  final bool isSubmitting;
  final VoidCallback onSubmit;
  const _SummaryStep({required this.isSubmitting, required this.onSubmit});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = ref.watch(onboardingProvider);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Review your info', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
          const SizedBox(height: 24),
          _InfoRow('Gender', data.gender ?? 'Not set'),
          _InfoRow('Age', data.age?.toString() ?? 'Not set'),
          _InfoRow('Height', '${data.heightCm} cm'),
          _InfoRow('Weight', '${data.weightKg} kg'),
          _InfoRow('Fitness Level', data.fitnessLevel ?? 'Not set'),
          _InfoRow('Goal', data.goal ?? 'Not set'),
          _InfoRow('Activity Level', data.activityLevel ?? 'Not set'),
          _InfoRow('Equipment', data.equipmentAccess ?? 'Not set'),
          _InfoRow('Sessions/week', data.daysPerWeek?.toString() ?? 'Not set'),
          _InfoRow('Diet Type', data.dietType ?? 'Not set'),
          const SizedBox(height: 32),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: isSubmitting ? null : onSubmit,
              child: isSubmitting ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white)) : const Text('Complete Onboarding'),
            ),
          ),
        ],
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  final String label;
  final String value;
  const _InfoRow(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(fontWeight: FontWeight.w500)),
          Text(value, style: const TextStyle(color: Colors.black54)),
        ],
      ),
    );
  }
}
