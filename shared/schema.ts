import { pgTable, text, serial, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  feedbackMode: text("feedback_mode").notNull().default("quiet"),
  currentStreak: integer("current_streak").notNull().default(0),
  lastWorkoutAt: timestamp("last_workout_at"),
  recentExerciseIds: jsonb("recent_exercise_ids").$type<number[]>().notNull().default([]),
  recentBodyRegions: jsonb("recent_body_regions").$type<string[]>().notNull().default([]),
});

export const socialPosts = pgTable("social_posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  content: text("content").notNull(),
  workoutStats: jsonb("workout_stats").$type<{ duration: number; exercises: number; muscleGroups: string[] }>().notNull(),
  likes: integer("likes").notNull().default(0),
  visibility: text("visibility").notNull().default("public"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const socialComments = pgTable("social_comments", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").notNull(),
  userId: integer("user_id").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const friendships = pgTable("friendships", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  friendId: integer("friend_id").notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  subtype: text("subtype").notNull(),
  bodyRegion: text("body_region").notNull(),
  difficulty: text("difficulty").notNull(),
  equipment: text("equipment").notNull(),
  intensityScore: integer("intensity_score").notNull().default(5),
  movementPattern: text("movement_pattern").notNull().default("stabilize"),
  fatigueImpact: integer("fatigue_impact").notNull().default(3),
  goalTags: jsonb("goal_tags").$type<string[]>().notNull(),
  contextTags: jsonb("context_tags").$type<string[]>().notNull(),
  primaryMuscles: text("primary_muscles").notNull(),
  secondaryMuscles: text("secondary_muscles").notNull(),
  benefits: text("benefits").notNull(),
  lifeConnection: text("life_connection").notNull(),
  baseSets: integer("base_sets").notNull(),
  baseReps: integer("base_reps").notNull(),
  durationTypeTag: text("duration_type_tag").notNull().default("rep_based"),
  videoPlaceholderUrl: text("video_placeholder_url"),
});

export const workoutHistory = pgTable("workout_history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  goalTag: text("goal_tag").notNull(),
  contextTag: text("context_tag").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  intensityLevel: text("intensity_level").notNull().default("R2"),
  totalSets: integer("total_sets").notNull().default(0),
  musclesTrained: jsonb("muscles_trained").$type<string[]>().notNull().default([]),
  exerciseNames: jsonb("exercise_names").$type<string[]>().notNull().default([]),
  trainingTypes: jsonb("training_types").$type<string[]>().notNull().default([]),
  exerciseData: jsonb("exercise_data").$type<any[]>().notNull().default([]),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, currentStreak: true, lastWorkoutAt: true, recentExerciseIds: true, recentBodyRegions: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const insertExerciseSchema = createInsertSchema(exercises).omit({ id: true });
export type InsertExercise = z.infer<typeof insertExerciseSchema>;
export type Exercise = typeof exercises.$inferSelect;

export type WorkoutExercise = Exercise & { sets: number; reps: number; estimatedSeconds: number; score: number };

export const insertWorkoutHistorySchema = createInsertSchema(workoutHistory).omit({ id: true, completedAt: true });
export type InsertWorkoutHistory = z.infer<typeof insertWorkoutHistorySchema>;
export type WorkoutHistory = typeof workoutHistory.$inferSelect;
