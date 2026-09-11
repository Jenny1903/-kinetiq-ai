import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

class MealTrackingScreen extends ConsumerStatefulWidget {
  const MealTrackingScreen({super.key});

  @override
  ConsumerState<MealTrackingScreen> createState() => _MealTrackingScreenState();
}

class _MealTrackingScreenState extends ConsumerState<MealTrackingScreen> {
  DateTime _selectedDate = DateTime.now();
  final List<LoggedMeal> _todaysMeals = [];

  // Daily targets (would come from user's targets)
  static const dailyCalories = 2500;
  static const dailyProtein = 150;
  static const dailyCarbs = 250;
  static const dailyFat = 80;

  void _addMeal(MealType type) {
    showModalBottomSheet(
      context: context,
      builder: (_) => _AddMealBottomSheet(
        mealType: type,
        onAdd: (meal) {
          setState(() => _todaysMeals.add(meal));
          Navigator.pop(context);
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    // Calculate totals
    int totalCals = _todaysMeals.fold(0, (sum, m) => sum + m.calories);
    int totalProtein = _todaysMeals.fold(0, (sum, m) => sum + m.protein);
    int totalCarbs = _todaysMeals.fold(0, (sum, m) => sum + m.carbs);
    int totalFat = _todaysMeals.fold(0, (sum, m) => sum + m.fat);

    final caloriePercent = (totalCals / dailyCalories * 100).clamp(0, 100).toDouble();
    final proteinPercent = (totalProtein / dailyProtein * 100).clamp(0, 100).toDouble();
    final carbsPercent = (totalCarbs / dailyCarbs * 100).clamp(0, 100).toDouble();
    final fatPercent = (totalFat / dailyFat * 100).clamp(0, 100).toDouble();

    return Scaffold(
      appBar: AppBar(
        title: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Meal Tracking'),
            Text(
              '${_selectedDate.month}/${_selectedDate.day}/${_selectedDate.year}',
               style: const TextStyle(fontSize: 12, fontWeight: FontWeight.normal),
            ),
          ],
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Macro summary cards
            Text(
              'Daily Summary',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 12),

            // Calories card
            _MacroCard(
              label: 'Calories',
              current: totalCals,
              target: dailyCalories,
              percent: caloriePercent,
              color: Colors.blue,
            ),
            const SizedBox(height: 12),

            // Protein card
            _MacroCard(
              label: 'Protein (g)',
              current: totalProtein,
              target: dailyProtein,
              percent: proteinPercent,
              color: Colors.red,
            ),
            const SizedBox(height: 12),

            // Carbs card
            _MacroCard(
              label: 'Carbs (g)',
              current: totalCarbs,
              target: dailyCarbs,
              percent: carbsPercent,
              color: Colors.orange,
            ),
            const SizedBox(height: 12),

            // Fat card
            _MacroCard(
              label: 'Fat (g)',
              current: totalFat,
              target: dailyFat,
              percent: fatPercent,
              color: Colors.yellow,
            ),
            const SizedBox(height: 24),

            // Logged meals
            Text(
              'Meals Logged (${_todaysMeals.length})',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 12),

            if (_todaysMeals.isEmpty)
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(32),
                  child: Text('No meals logged yet'),
                ),
              )
            else
              ..._todaysMeals.map((meal) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Card(
                  child: ListTile(
                    title: Text(meal.name),
                    subtitle: Text('${meal.calories} cal • ${meal.mealType.name}'),
                    trailing: IconButton(
                      icon: const Icon(Icons.delete),
                      onPressed: () => setState(() => _todaysMeals.remove(meal)),
                    ),
                  ),
                ),
              )),
            const SizedBox(height: 24),

            // Add meal buttons
            Text(
              'Add Meal',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 12),

            Wrap(
              spacing: 8,
              children: [
                ElevatedButton.icon(
                  onPressed: () => _addMeal(MealType.breakfast),
                  icon: const Icon(Icons.breakfast_dining),
                  label: const Text('Breakfast'),
                ),
                ElevatedButton.icon(
                  onPressed: () => _addMeal(MealType.lunch),
                  icon: const Icon(Icons.lunch_dining),
                  label: const Text('Lunch'),
                ),
                ElevatedButton.icon(
                  onPressed: () => _addMeal(MealType.dinner),
                  icon: const Icon(Icons.dinner_dining),
                  label: const Text('Dinner'),
                ),
                ElevatedButton.icon(
                  onPressed: () => _addMeal(MealType.snack),
                  icon: const Icon(Icons.cookie),
                  label: const Text('Snack'),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _MacroCard extends StatelessWidget {
  final String label;
  final int current;
  final int target;
  final double percent;
  final Color color;

  const _MacroCard({
    required this.label,
    required this.current,
    required this.target,
    required this.percent,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(label, style: const TextStyle(fontWeight: FontWeight.bold)),
                Text('$current / $target'),
              ],
            ),
            const SizedBox(height: 8),
            ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: LinearProgressIndicator(
                value: percent / 100,
                minHeight: 8,
                backgroundColor: Colors.grey[300],
                valueColor: AlwaysStoppedAnimation(color),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              '${percent.toStringAsFixed(0)}%',
              style: TextStyle(fontSize: 12, color: Colors.grey[600]),
            ),
          ],
        ),
      ),
    );
  }
}

class _AddMealBottomSheet extends StatefulWidget {
  final MealType mealType;
  final Function(LoggedMeal) onAdd;

  const _AddMealBottomSheet({
    required this.mealType,
    required this.onAdd,
  });

  @override
  State<_AddMealBottomSheet> createState() => _AddMealBottomSheetState();
}

class _AddMealBottomSheetState extends State<_AddMealBottomSheet> {
  late TextEditingController _nameController;
  late TextEditingController _caloriesController;
  late TextEditingController _proteinController;
  late TextEditingController _carbsController;
  late TextEditingController _fatController;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController();
    _caloriesController = TextEditingController();
    _proteinController = TextEditingController();
    _carbsController = TextEditingController();
    _fatController = TextEditingController();
  }

  @override
  void dispose() {
    _nameController.dispose();
    _caloriesController.dispose();
    _proteinController.dispose();
    _carbsController.dispose();
    _fatController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(
        left: 16,
        right: 16,
        top: 16,
        bottom: MediaQuery.of(context).viewInsets.bottom + 16,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Add ${widget.mealType.name}',
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _nameController,
            decoration: const InputDecoration(labelText: 'Meal Name'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _caloriesController,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Calories'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _proteinController,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Protein (g)'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _carbsController,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Carbs (g)'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _fatController,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Fat (g)'),
          ),
          const SizedBox(height: 24),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: () {
                final meal = LoggedMeal(
                  name: _nameController.text,
                  mealType: widget.mealType,
                  calories: int.tryParse(_caloriesController.text) ?? 0,
                  protein: int.tryParse(_proteinController.text) ?? 0,
                  carbs: int.tryParse(_carbsController.text) ?? 0,
                  fat: int.tryParse(_fatController.text) ?? 0,
                );
                widget.onAdd(meal);
              },
              child: const Text('Add Meal'),
            ),
          ),
        ],
      ),
    );
  }
}

enum MealType { breakfast, lunch, dinner, snack }

class LoggedMeal {
  final String name;
  final MealType mealType;
  final int calories;
  final int protein;
  final int carbs;
  final int fat;

  LoggedMeal({
    required this.name,
    required this.mealType,
    required this.calories,
    required this.protein,
    required this.carbs,
    required this.fat,
  });
}
