/// Dashboard summary data model - represents weekly progress snapshot
class DashboardSummary {
  final double weeklyCompliance;      // 0-100 %
  final int caloriesBurned;           // This week total
  final int caloriesTarget;           // Weekly target
  final MacroSummary macros;          // Current macro progress
  final WorkoutStats workoutStats;
  final MealStats mealStats;
  final List<Achievement> achievements;

  DashboardSummary({
    required this.weeklyCompliance,
    required this.caloriesBurned,
    required this.caloriesTarget,
    required this.macros,
    required this.workoutStats,
    required this.mealStats,
    required this.achievements,
  });

  factory DashboardSummary.fromJson(Map<String, dynamic> json) {
    return DashboardSummary(
      weeklyCompliance: (json['weeklyCompliance'] as num).toDouble(),
      caloriesBurned: json['caloriesBurned'] as int,
      caloriesTarget: json['caloriesTarget'] as int,
      macros: MacroSummary.fromJson(json['macros'] as Map<String, dynamic>),
      workoutStats: WorkoutStats.fromJson(json['workoutStats'] as Map<String, dynamic>),
      mealStats: MealStats.fromJson(json['mealStats'] as Map<String, dynamic>),
      achievements: (json['achievements'] as List)
          .map((e) => Achievement.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }

  Map<String, dynamic> toJson() => {
    'weeklyCompliance': weeklyCompliance,
    'caloriesBurned': caloriesBurned,
    'caloriesTarget': caloriesTarget,
    'macros': macros.toJson(),
    'workoutStats': workoutStats.toJson(),
    'mealStats': mealStats.toJson(),
    'achievements': achievements.map((e) => e.toJson()).toList(),
  };
}

/// Macro breakdown summary
class MacroSummary {
  final int proteinCurrent;           // grams
  final int proteinTarget;
  final int carbsCurrent;
  final int carbsTarget;
  final int fatCurrent;
  final int fatTarget;

  MacroSummary({
    required this.proteinCurrent,
    required this.proteinTarget,
    required this.carbsCurrent,
    required this.carbsTarget,
    required this.fatCurrent,
    required this.fatTarget,
  });

  double get proteinProgress =>
      (proteinCurrent / proteinTarget * 100).clamp(0, 100);
  double get carbsProgress =>
      (carbsCurrent / carbsTarget * 100).clamp(0, 100);
  double get fatProgress =>
      (fatCurrent / fatTarget * 100).clamp(0, 100);

  factory MacroSummary.fromJson(Map<String, dynamic> json) {
    return MacroSummary(
      proteinCurrent: json['proteinCurrent'] as int,
      proteinTarget: json['proteinTarget'] as int,
      carbsCurrent: json['carbsCurrent'] as int,
      carbsTarget: json['carbsTarget'] as int,
      fatCurrent: json['fatCurrent'] as int,
      fatTarget: json['fatTarget'] as int,
    );
  }

  Map<String, dynamic> toJson() => {
    'proteinCurrent': proteinCurrent,
    'proteinTarget': proteinTarget,
    'carbsCurrent': carbsCurrent,
    'carbsTarget': carbsTarget,
    'fatCurrent': fatCurrent,
    'fatTarget': fatTarget,
  };
}

/// Workout statistics for the week
class WorkoutStats {
  final int completed;                // Workouts done this week
  final int target;                   // Target workouts
  final int totalMinutes;             // Total duration
  final double averageRPE;            // Average perceived effort

  WorkoutStats({
    required this.completed,
    required this.target,
    required this.totalMinutes,
    required this.averageRPE,
  });

  double get completion => (completed / target * 100).clamp(0, 100);

  factory WorkoutStats.fromJson(Map<String, dynamic> json) {
    return WorkoutStats(
      completed: json['completed'] as int,
      target: json['target'] as int,
      totalMinutes: json['totalMinutes'] as int,
      averageRPE: (json['averageRPE'] as num).toDouble(),
    );
  }

  Map<String, dynamic> toJson() => {
    'completed': completed,
    'target': target,
    'totalMinutes': totalMinutes,
    'averageRPE': averageRPE,
  };
}

/// Meal logging statistics
class MealStats {
  final int logged;                   // Meals logged this week
  final int target;                   // Target meals
  final double complianceRate;        // % of days hitting targets

  MealStats({
    required this.logged,
    required this.target,
    required this.complianceRate,
  });

  factory MealStats.fromJson(Map<String, dynamic> json) {
    return MealStats(
      logged: json['logged'] as int,
      target: json['target'] as int,
      complianceRate: (json['complianceRate'] as num).toDouble(),
    );
  }

  Map<String, dynamic> toJson() => {
    'logged': logged,
    'target': target,
    'complianceRate': complianceRate,
  };
}

/// Achievement badge
class Achievement {
  final String id;                    // Unique ID
  final String label;
  final String description;
  final IconType icon;
  final bool unlocked;                // Whether user has earned it

  Achievement({
    required this.id,
    required this.label,
    required this.description,
    required this.icon,
    required this.unlocked,
  });

  factory Achievement.fromJson(Map<String, dynamic> json) {
    return Achievement(
      id: json['id'] as String,
      label: json['label'] as String,
      description: json['description'] as String,
      icon: IconType.values.byName(json['icon'] as String),
      unlocked: json['unlocked'] as bool,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'label': label,
    'description': description,
    'icon': icon.name,
    'unlocked': unlocked,
  };
}

/// Icon types for achievements
enum IconType {
  week,           // First week
  streak,         // 30-day streak
  meals,          // 50 meals logged
  progressions,   // Multiple progressions
  consistency,    // High compliance
  strength,       // High weight progression
}
