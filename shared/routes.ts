import { z } from 'zod';
import { insertUserSchema, users, exercises, workoutHistory } from './schema';

export const errorSchemas = {
  validation: z.object({ message: z.string(), field: z.string().optional() }),
  notFound: z.object({ message: z.string() }),
  internal: z.object({ message: z.string() }),
};

export const api = {
  user: {
    get: {
      method: 'GET' as const,
      path: '/api/user/:id' as const,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    updatePreferences: {
      method: 'PATCH' as const,
      path: '/api/user/:id/preferences' as const,
      input: z.object({ feedbackMode: z.enum(['quiet', 'growth', 'competitive']) }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        404: errorSchemas.notFound,
      }
    }
  },
  workouts: {
    generate: {
      method: 'POST' as const,
      path: '/api/workouts/generate' as const,
      input: z.object({
        goalTag: z.string(),
        contextTag: z.string(),
        durationMinutes: z.number(),
        intensityMode: z.enum(['R1', 'R2', 'R3']).default('R2'),
      }),
      responses: {
        200: z.array(z.custom<typeof exercises.$inferSelect & { sets: number, reps: number }>()),
      },
    },
    complete: {
      method: 'POST' as const,
      path: '/api/workouts/complete' as const,
      input: z.object({
        userId: z.number(),
        goalTag: z.string(),
        contextTag: z.string(),
        durationMinutes: z.number(),
      }),
      responses: {
        200: z.object({ success: z.boolean(), newStreak: z.number() }),
        404: errorSchemas.notFound,
      }
    },
    history: {
      method: 'GET' as const,
      path: '/api/user/:id/history' as const,
      responses: {
        200: z.array(z.custom<typeof workoutHistory.$inferSelect>()),
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
