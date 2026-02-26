import { create } from 'zustand';
import type { WorkoutExercise } from '@shared/schema';

interface WorkoutState {
  generatedExercises: WorkoutExercise[];
  goalTag: string;
  contextTag: string;
  durationMinutes: number;
  intensityMode: 'R1' | 'R2' | 'R3';
  setWorkout: (exercises: WorkoutExercise[], goal: string, context: string, duration: number, intensity: 'R1' | 'R2' | 'R3') => void;
  replaceExercise: (index: number, newExercise: WorkoutExercise) => void;
  clearWorkout: () => void;
}

export const useWorkoutStore = create<WorkoutState>((set) => ({
  generatedExercises: [],
  goalTag: '',
  contextTag: '',
  durationMinutes: 0,
  intensityMode: 'R2',
  setWorkout: (exercises, goal, context, duration, intensity) => set({ 
    generatedExercises: exercises,
    goalTag: goal,
    contextTag: context,
    durationMinutes: duration,
    intensityMode: intensity,
  }),
  replaceExercise: (index, newExercise) => set((state) => {
    const updated = [...state.generatedExercises];
    updated[index] = newExercise;
    return { generatedExercises: updated };
  }),
  clearWorkout: () => set({ generatedExercises: [], goalTag: '', contextTag: '', durationMinutes: 0, intensityMode: 'R2' })
}));
