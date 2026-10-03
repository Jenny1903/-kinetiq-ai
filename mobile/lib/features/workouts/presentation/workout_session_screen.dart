import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class WorkoutSessionScreen extends ConsumerStatefulWidget {
  final String sessionId;
  final String splitFocus; // e.g., "Upper A", "Push"

  const WorkoutSessionScreen({
    super.key,
    required this.sessionId,
    required this.splitFocus,
  });

  @override
  ConsumerState<WorkoutSessionScreen> createState() => _WorkoutSessionScreenState();
}

class _WorkoutSessionScreenState extends ConsumerState<WorkoutSessionScreen> {
  int _currentExerciseIndex = 0;
  late final List<ExerciseLog> _exercises;
  bool _isSubmitting = false;

  //Mock exercise data
  static final _mockExercises = [
    ExerciseLog(
      name: 'Barbell Bench Press',
      plannedSets: 3,
      plannedReps: '8-12',
      weight: 100,
    ),
    ExerciseLog(
      name: 'Dumbbell Rows',
      plannedSets: 3,
      plannedReps: '8-12',
      weight: 50,
    ),
  ];

  @override
  void initState() {
    super.initState();
    _exercises = _mockExercises
        .map((e) => ExerciseLog(
      name: e.name,
      plannedSets: e.plannedSets,
      plannedReps: e.plannedReps,
      weight: e.weight,
    ))
        .toList();
  }

  Future<void> _completeSession() async {
    setState(() => _isSubmitting = true);

    try {
      //POST /workouts/sessions/:id/complete with all logged exercises
      //This would call the backend endpoint
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Workout completed!')),
        );
        Navigator.pop(context);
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
    final exercise = _exercises[_currentExerciseIndex];

    return Scaffold(
      appBar: AppBar(
        title: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(widget.splitFocus),
            Text(
                '${_currentExerciseIndex + 1} / ${_exercises.length}',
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
            //Exercise card
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      exercise.name,
                      style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 16),
                    Text('Target: ${exercise.plannedSets} sets x ${exercise.plannedReps} reps'),
                    Text('Est. Weight: ${exercise.weight} kg'),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 24),

            //Logging section
            Text(
              'Log your performance',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 16),

            //Completed sets
            TextFormField(
              key: ValueKey('sets_$_currentExerciseIndex'),
              initialValue: exercise.completedSets?.toString(),
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(
                labelText: 'Sets Completed',
                hintText: 'e.g., 3',
              ),
              onChanged: (v) => exercise.completedSets = int.tryParse(v),
            ),
            const SizedBox(height: 12),

            //Actual reps per set
            TextFormField(
              key: ValueKey('reps_$_currentExerciseIndex'),
              initialValue: exercise.actualReps,
              keyboardType: TextInputType.text,
              decoration: const InputDecoration(
                labelText: 'Reps per Set',
                hintText: 'e.g., 10, 9, 8 (comma-separated)',
              ),
              onChanged: (v) => exercise.actualReps = v,
            ),
            const SizedBox(height: 12),

            //Weight used
            TextFormField(
              key: ValueKey('weight_$_currentExerciseIndex'),
              initialValue: exercise.actualWeight?.toString(),
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(
                labelText: 'Weight Used (kg)',
                hintText: 'e.g., 100',
              ),
              onChanged: (v) => exercise.actualWeight = double.tryParse(v),
            ),
            const SizedBox(height: 12),

            //RPE (Rate of Perceived Exertion)
            Text('Rate of Perceived Exertion (1-10):'),
            Slider(
              value: (exercise.rpe ?? 5).toDouble(),
              min: 1,
              max: 10,
              divisions: 9,
              label: (exercise.rpe ?? 5).toString(),
              onChanged: (v) => setState(() => exercise.rpe = v.toInt()),
            ),
            const SizedBox(height: 24),

            //Navigation buttons
            Row(
              children: [
                if (_currentExerciseIndex > 0)
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () => setState(() => _currentExerciseIndex--),
                      child: const Text('Previous'),
                    ),
                  ),
                const SizedBox(width: 12),
                if (_currentExerciseIndex < _exercises.length - 1)
                  Expanded(
                    child: ElevatedButton(
                      onPressed: () => setState(() => _currentExerciseIndex++),
                      child: const Text('Next'),
                    ),
                  ),
              ],
            ),
            if (_currentExerciseIndex == _exercises.length - 1) ...[
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _isSubmitting ? null : _completeSession,
                  child: _isSubmitting
                      ? const SizedBox(
                    height: 20,
                    width: 20,
                    child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                  )
                      : const Text('Complete Workout'),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class ExerciseLog {
  final String name;
  final int plannedSets;
  final String plannedReps;
  final double weight;
  int? completedSets;
  String? actualReps;
  double? actualWeight;
  int? rpe;

  ExerciseLog({
    required this.name,
    required this.plannedSets,
    required this.plannedReps,
    required this.weight,
  });
}
