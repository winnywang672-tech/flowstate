import { create } from 'zustand';
import type { WorkoutExercise } from '@shared/schema';

interface WorkoutState {
  generatedExercises: WorkoutExercise[];
  goalTag: string;
  contextTag: string;
  durationMinutes: number;
  setWorkout: (exercises: WorkoutExercise[], goal: string, context: string, duration: number) => void;
  clearWorkout: () => void;
}

export const useWorkoutStore = create<WorkoutState>((set) => ({
  generatedExercises: [],
  goalTag: '',
  contextTag: '',
  durationMinutes: 0,
  setWorkout: (exercises, goal, context, duration) => set({ 
    generatedExercises: exercises,
    goalTag: goal,
    contextTag: context,
    durationMinutes: duration
  }),
  clearWorkout: () => set({ generatedExercises: [], goalTag: '', contextTag: '', durationMinutes: 0 })
}));
