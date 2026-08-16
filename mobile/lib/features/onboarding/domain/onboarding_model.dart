import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

class OnboardingData {
  final String? gender;
  final int? age;
  final double? heightCm;
  final double? weightKg;
  final String? fitnessLevel;
  final String? goal;
  final String? activityLevel;
  final String? equipmentAccess;
  final int? sessionMinutes;
  final int? daysPerWeek;
  final String? dietType;
  final List<String>? allergies;
  final List<String>? restrictions;
  final int? mealsPerDay;

  OnboardingData({
    this.gender,
    this.age,
    this.heightCm,
    this.weightKg,
    this.fitnessLevel,
    this.goal,
    this.activityLevel,
    this.equipmentAccess,
    this.sessionMinutes,
    this.daysPerWeek,
    this.dietType,
    this.allergies,
    this.restrictions,
    this.mealsPerDay,
  });

  OnboardingData copyWith({
    String? gender,
    int? age,
    double? heightCm,
    double? weightKg,
    String? fitnessLevel,
    String? goal,
    String? activityLevel,
    String? equipmentAccess,
    int? sessionMinutes,
    int? daysPerWeek,
    String? dietType,
    List<String>? allergies,
    List<String>? restrictions,
    int? mealsPerDay,
  }) {
    return OnboardingData(
      gender: gender ?? this.gender,
      age: age ?? this.age,
      heightCm: heightCm ?? this.heightCm,
      weightKg: weightKg ?? this.weightKg,
      fitnessLevel: fitnessLevel ?? this.fitnessLevel,
      goal: goal ?? this.goal,
      activityLevel: activityLevel ?? this.activityLevel,
      equipmentAccess: equipmentAccess ?? this.equipmentAccess,
      sessionMinutes: sessionMinutes ?? this.sessionMinutes,
      daysPerWeek: daysPerWeek ?? this.daysPerWeek,
      dietType: dietType ?? this.dietType,
      allergies: allergies ?? this.allergies,
      restrictions: restrictions ?? this.restrictions,
      mealsPerDay: mealsPerDay ?? this.mealsPerDay,
    );
  }

  bool get isComplete {
    return gender != null &&
        age != null &&
        heightCm != null &&
        weightKg != null &&
        fitnessLevel != null &&
        goal != null &&
        activityLevel != null &&
        equipmentAccess != null &&
        sessionMinutes != null &&
        daysPerWeek != null &&
        dietType != null &&
        mealsPerDay != null;
  }

  /// Convert to the exact shape the backend expects
  Map<String, dynamic> toJson() => {
    'gender': gender,
    'age': age,
    'heightCm': heightCm,
    'weightKg': weightKg,
    'fitnessLevel': fitnessLevel,
    'goal': goal,
    'activityLevel': activityLevel,
    'equipmentAccess': equipmentAccess,
    'sessionMinutes': sessionMinutes,
    'daysPerWeek': daysPerWeek,
    'dietType': dietType,
    'allergies': allergies ?? [],
    'restrictions': restrictions ?? [],
    'mealsPerDay': mealsPerDay,
  };
}

class OnboardingNotifier extends StateNotifier<OnboardingData> {
  OnboardingNotifier() : super(OnboardingData());

  void update(OnboardingData data) => state = data;
}

final onboardingProvider = StateNotifierProvider<OnboardingNotifier, OnboardingData>(
      (_) => OnboardingNotifier(),
);
