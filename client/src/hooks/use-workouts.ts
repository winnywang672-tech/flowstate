import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { MVP_USER_ID } from "./use-user";
import { z } from "zod";

type GenerateWorkoutInput = z.infer<typeof api.workouts.generate.input>;
type CompleteWorkoutInput = z.infer<typeof api.workouts.complete.input>;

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
      
      const responseData = await res.json();
      const parsed = api.workouts.generate.responses[200].safeParse(responseData);
      
      if (!parsed.success) {
        console.error('[Zod] generate workout validation failed:', parsed.error.format());
        throw parsed.error;
      }
      return parsed.data;
    },
  });
}

export function useCompleteWorkout() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: Omit<CompleteWorkoutInput, 'userId'>) => {
      const validated = api.workouts.complete.input.parse({
        ...data,
        userId: MVP_USER_ID
      });
      
      const res = await fetch(api.workouts.complete.path, {
        method: api.workouts.complete.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error('Failed to complete workout');
      
      const responseData = await res.json();
      return api.workouts.complete.responses[200].parse(responseData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.user.get.path, MVP_USER_ID] });
      queryClient.invalidateQueries({ queryKey: [api.workouts.history.path, MVP_USER_ID] });
    },
  });
}
