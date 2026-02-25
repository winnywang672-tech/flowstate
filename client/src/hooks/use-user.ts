import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

// Hardcoded for MVP as requested
export const MVP_USER_ID = 1;

export function useUser() {
  return useQuery({
    queryKey: [api.user.get.path, MVP_USER_ID],
    queryFn: async () => {
      const url = buildUrl(api.user.get.path, { id: MVP_USER_ID });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error('Failed to fetch user');
      }
      const data = await res.json();
      const parsed = api.user.get.responses[200].safeParse(data);
      if (!parsed.success) {
        console.error('[Zod] user validation failed:', parsed.error.format());
        throw parsed.error;
      }
      return parsed.data;
    },
  });
}

export function useUpdatePreferences() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (preferences: { feedbackMode: 'quiet' | 'growth' | 'competitive' }) => {
      const url = buildUrl(api.user.updatePreferences.path, { id: MVP_USER_ID });
      const validated = api.user.updatePreferences.input.parse(preferences);
      
      const res = await fetch(url, {
        method: api.user.updatePreferences.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error('Failed to update preferences');
      
      const data = await res.json();
      return api.user.updatePreferences.responses[200].parse(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.user.get.path, MVP_USER_ID] });
    },
  });
}

export function useUserHistory() {
  return useQuery({
    queryKey: [api.workouts.history.path, MVP_USER_ID],
    queryFn: async () => {
      const url = buildUrl(api.workouts.history.path, { id: MVP_USER_ID });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error('Failed to fetch history');
      
      const data = await res.json();
      const parsed = api.workouts.history.responses[200].safeParse(data);
      if (!parsed.success) {
        console.error('[Zod] history validation failed:', parsed.error.format());
        throw parsed.error;
      }
      return parsed.data;
    },
  });
}
