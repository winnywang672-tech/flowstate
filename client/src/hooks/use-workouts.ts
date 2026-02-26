import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { MVP_USER_ID } from "./use-user";
import { z } from "zod";

type GenerateWorkoutInput = z.infer<typeof api.workouts.generate.input>;

export function useGenerateWorkout() {
  return useMutation({
    mutationFn: async (data: GenerateWorkoutInput) => {
      const validated = api.workouts.generate.input.parse(data);
      const res = await fetch(api.workouts.generate.path, {
        method: api.workouts.generate.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error('Failed to generate workout');
      return await res.json();
    },
  });
}

interface CompleteWorkoutData {
  goalTag: string;
  contextTag: string;
  durationMinutes: number;
  musclesTrained: string[];
  exerciseNames: string[];
  trainingTypes: string[];
  exerciseCount: number;
}

export function useCompleteWorkout() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: CompleteWorkoutData) => {
      const res = await fetch(api.workouts.complete.path, {
        method: api.workouts.complete.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: MVP_USER_ID,
          goalTag: data.goalTag,
          contextTag: data.contextTag,
          durationMinutes: data.durationMinutes,
          musclesTrained: data.musclesTrained,
          exerciseNames: data.exerciseNames,
          trainingTypes: data.trainingTypes,
          exerciseCount: data.exerciseCount,
        }),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error('Failed to complete workout');
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/social/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/history"] });
      queryClient.invalidateQueries({ queryKey: ["/api/daily-summary"] });
    },
  });
}

export function useRerollExercise() {
  return useMutation({
    mutationFn: async (data: { excludeIds: number[]; goalTag: string; contextTag: string }) => {
      const res = await fetch("/api/workouts/reroll", {
        method: "POST",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error('Failed to reroll');
      return await res.json();
    },
  });
}
