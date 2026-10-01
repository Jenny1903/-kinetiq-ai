import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:mobile/app/theme.dart';
import '../../../shared/widgets/glassmorphic_card.dart';

//dashboard screen - main screen showing weekly progress and stats
//layout: hero card + macro breakdown + stats + achievements

class DashboardScreen extends ConsumerStatefulWidget{
  const DashboardScreen({Key? key}) : super(key: key);

  @override
  ConsumerState<DashboardScreen> createState() => _DashboardScreenState();
  }

  class _DashboardScreenState extends ConsumerState<DashboardScreen> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Dashboard'),
        elevation: 0,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            //1. hero card - weekly progress ring (large, 2.5x height)
            _buildHeroCard(),
            const SizedBox(height: 20),

            //2. macro breakdown (3 cards in row, medium)
            _buildMacroBreakdown(),
            const SizedBox(height: 20),

            //3. quick stats row(2 cards, medium)
            _buildQuickStats(),
            const SizedBox(height: 20),

            //4. achievement badges (horizontal scroll)
            _buildAchievementSection(),
            const SizedBox(height: 20),

            //5. quick action buttons
            _buildQuickActions(),
            const SizedBox(height: 20),
          ],
        ),
      ),
    );
  }

  ///1. hero card: main weekly progress (large portion)
  Widget _buildHeroCard(){
    const weeklyCompliance = 85.0;
    const caloriesBurend = 4250;
    const caloriesTarget = 5000;

    return HeroGlassmorphicCard(
      title: 'This Week\'s Progress',
      value: '${(caloriesBurend / caloriesTarget * 100).toStringAsFixed(0)}%',
      subtitle:
        '$caloriesBurend / $caloriesTarget calories * $weeklyCompliance% on track',
      accentColor: AppTheme.softCobalt,
      progress: weeklyCompliance / 100,
    );
  }

  ///2. macro breakdown: Protein,carbs,fat (3 medium carbs)
    Widget _buildMacroBreakdown(){
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 4),
          child: Text(
            'Macro Breakdown',
            style: TextStyle(
            color: AppTheme.textOnDark,
            fontSize: 14,
            fontWeight: FontWeight.w600,
            letterSpacing: 0.3,
          ),
         ),
       ),
        const SizedBox(height: 12),
        Row(
          children: [
            //protein
            Expanded(
                child: MetricCard(
                  label: 'Protein',
                  value: '125',
                  unit: 'g/150g',
                  icon: Icons.fitness_center_rounded,
                  color: AppTheme.butterYellow,
                ),
            ),
          const SizedBox(width: 12),
          //carbs
          Expanded(
              child: MetricCard(
                label:'Carbs',
                value: '185',
                unit: 'g/250g',
                icon: Icons.bakery_dining_rounded,
                color: AppTheme.iceBlue,
              ),
          ),
            const SizedBox(width: 12),
            //fat
            Expanded(
                child: MetricCard(
                  label: 'Fat',
                  value: '62',
                  unit: 'g/70g',
                  icon: Icons.water_drop_rounded,
                  color: AppTheme.softCobalt,
                ),
            ),
          ],
        ),
      ],
    );
  }

  //3. quick stats row- workouts done & meals logged(2 cards, medium cards)
  // 3. QUICK STATS ROW - Workouts Done & Meals Logged (2 medium cards)
  Widget _buildQuickStats() {
    return Row(
      children: [
        Expanded(
          child: MetricCard(
            label: 'Workouts',
            value: '4',
            unit: 'of 4 this week',
            icon: Icons.fitness_center_rounded,
            color: AppTheme.successGreen,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: MetricCard(
            label: 'Meals Logged',
            value: '19',
            unit: 'of 21 total',
            icon: Icons.restaurant_rounded,
            color: AppTheme.secondary,
          ),
        ),
      ],
    );
  }

  //4. Achievement Section- badges (horizontal scroll)
  Widget _buildAchievementSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 4),
          child: Text(
            'Achievements',
            style: TextStyle(
              color: AppTheme.textOnDark,
              fontSize: 14,
              fontWeight: FontWeight.w600,
              letterSpacing: 0.3,
            ),
          ),
        ),
        const SizedBox(height: 12),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.start,
            children: [
              AchievementBadge(
                icon: Icons.calendar_today,
                label: 'Week 1',
                color: AppTheme.softCobalt,
                unlocked: true,
              ),
              const SizedBox(width: 20),
              AchievementBadge(
                icon: Icons.local_fire_department,
                label: '30-Day Streak',
                color: AppTheme.secondary,
                unlocked: false,
              ),
              const SizedBox(width: 20),
              AchievementBadge(
                icon: Icons.fastfood,
                label: '50 Meals',
                color: AppTheme.butterYellow,
                unlocked: false,
              ),
              const SizedBox(width: 20),
              AchievementBadge(
                icon: Icons.trending_up,
                label: '10 Progressions',
                color: AppTheme.successGreen,
                unlocked: false,
              ),
              const SizedBox(width: 8),
            ],
          ),
        ),
      ],
    );
  }
  ///5 Quick action buttons
  Widget _buildQuickActions() {
    return Column(
      children: [
        SizedBox(
          width: double.infinity,
          height: 48,
          child: ElevatedButton.icon(
            onPressed: () {
              // TODO: Navigate to workout start
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Starting new workout session...')),
              );
            },
            icon: const Icon(Icons.play_arrow_rounded),
            label: const Text('Start Workout'),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.softCobalt,
              foregroundColor: AppTheme.cleanWhite,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        SizedBox(
          width: double.infinity,
          height: 48,
          child: ElevatedButton.icon(
            onPressed: () {
              // TODO: Navigate to meal logging
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Open meal logging...')),
              );
            },
            icon: const Icon(Icons.camera_alt_rounded),
            label: const Text('Log Meal'),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.secondary,
              foregroundColor: AppTheme.cleanWhite,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        SizedBox(
          width: double.infinity,
          height: 48,
          child: OutlinedButton.icon(
            onPressed: () {
              // TODO: Navigate to history
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Opening history...')),
              );
            },
            icon: const Icon(Icons.history_rounded),
            label: const Text('View History'),
            style: OutlinedButton.styleFrom(
              foregroundColor: AppTheme.softCobalt,
              side: const BorderSide(
                color: AppTheme.softCobalt,
                width: 1.5,
              ),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
          ),
        ),
      ],
    );
  }
}


