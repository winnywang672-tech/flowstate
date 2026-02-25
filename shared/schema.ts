import { pgTable, text, serial, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  feedbackMode: text("feedback_mode").notNull().default("quiet"), // quiet, growth, competitive
  currentStreak: integer("current_streak").notNull().default(0),
  lastWorkoutAt: timestamp("last_workout_at"),
});

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  goalTags: jsonb("goal_tags").$type<string[]>().notNull(), 
  contextTags: jsonb("context_tags").$type<string[]>().notNull(),
  primaryMuscles: text("primary_muscles").notNull(),
  secondaryMuscles: text("secondary_muscles").notNull(),
  benefits: text("benefits").notNull(),
  lifeConnection: text("life_connection").notNull(),
  baseSets: integer("base_sets").notNull(),
  baseReps: integer("base_reps").notNull(),
  videoPlaceholderUrl: text("video_placeholder_url"),
});

export const workoutHistory = pgTable("workout_history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  goalTag: text("goal_tag").notNull(),
  contextTag: text("context_tag").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, currentStreak: true, lastWorkoutAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const insertExerciseSchema = createInsertSchema(exercises).omit({ id: true });
export type InsertExercise = z.infer<typeof insertExerciseSchema>;
export type Exercise = typeof exercises.$inferSelect;

export type WorkoutExercise = Exercise & { sets: number; reps: number };

export const insertWorkoutHistorySchema = createInsertSchema(workoutHistory).omit({ id: true, completedAt: true });
export type InsertWorkoutHistory = z.infer<typeof insertWorkoutHistorySchema>;
export type WorkoutHistory = typeof workoutHistory.$inferSelect;
