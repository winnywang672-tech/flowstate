import { db } from "./db";
import {
  users,
  exercises,
  workoutHistory,
  socialPosts,
  socialComments,
  type User,
  type InsertUser,
  type Exercise,
  type InsertExercise,
  type WorkoutHistory,
  type InsertWorkoutHistory
} from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  updateUserPreferences(id: number, feedbackMode: string): Promise<User | undefined>;
  updateUserStreak(id: number, newStreak: number): Promise<User | undefined>;
  updateUserRecentData(id: number, recentExerciseIds: number[], recentBodyRegions: string[]): Promise<void>;
  getExercisesByTags(goalTag: string, contextTag: string): Promise<Exercise[]>;
  getAllExercises(): Promise<Exercise[]>;
  getExerciseCount(): Promise<number>;
  clearExercises(): Promise<void>;
  createWorkoutHistory(history: InsertWorkoutHistory): Promise<WorkoutHistory>;
  getWorkoutHistory(userId: number): Promise<WorkoutHistory[]>;
  getWorkoutById(id: number): Promise<WorkoutHistory | undefined>;
  getSocialPosts(): Promise<any[]>;
  createSocialPost(post: any): Promise<any>;
  likePost(postId: number): Promise<void>;
  getLeaderboard(): Promise<any[]>;
  seedExercises(exercisesData: InsertExercise[]): Promise<void>;
  createUser(user: InsertUser): Promise<User>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async updateUserPreferences(id: number, feedbackMode: string): Promise<User | undefined> {
    const [updated] = await db.update(users)
      .set({ feedbackMode })
      .where(eq(users.id, id))
      .returning();
    return updated;
  }
  
  async updateUserStreak(id: number, newStreak: number): Promise<User | undefined> {
    const [updated] = await db.update(users)
      .set({ currentStreak: newStreak, lastWorkoutAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  async updateUserRecentData(id: number, recentExerciseIds: number[], recentBodyRegions: string[]): Promise<void> {
    await db.update(users)
      .set({ recentExerciseIds, recentBodyRegions })
      .where(eq(users.id, id));
  }

  async getExercisesByTags(goalTag: string, contextTag: string): Promise<Exercise[]> {
    const allExercises = await db.select().from(exercises);
    return allExercises.filter(e => 
      e.goalTags.includes(goalTag) && 
      e.contextTags.includes(contextTag)
    );
  }

  async getAllExercises(): Promise<Exercise[]> {
    return await db.select().from(exercises);
  }

  async getExerciseCount(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(exercises);
    return Number(result[0]?.count || 0);
  }

  async clearExercises(): Promise<void> {
    await db.delete(exercises);
  }

  async createWorkoutHistory(history: InsertWorkoutHistory): Promise<WorkoutHistory> {
    const [created] = await db.insert(workoutHistory).values(history).returning();
    return created;
  }

  async getWorkoutHistory(userId: number): Promise<WorkoutHistory[]> {
    return await db.select().from(workoutHistory)
      .where(eq(workoutHistory.userId, userId))
      .orderBy(desc(workoutHistory.completedAt));
  }

  async getWorkoutById(id: number): Promise<WorkoutHistory | undefined> {
    const [workout] = await db.select().from(workoutHistory).where(eq(workoutHistory.id, id));
    return workout;
  }

  async getSocialPosts(): Promise<any[]> {
    return await db.select().from(socialPosts).orderBy(desc(socialPosts.createdAt)).limit(50);
  }

  async createSocialPost(post: any): Promise<any> {
    const [created] = await db.insert(socialPosts).values(post).returning();
    return created;
  }

  async likePost(postId: number): Promise<void> {
    await db.update(socialPosts)
      .set({ likes: sql`${socialPosts.likes} + 1` })
      .where(eq(socialPosts.id, postId));
  }

  async getLeaderboard(): Promise<any[]> {
    return await db.select({
      id: users.id,
      username: users.username,
      streak: users.currentStreak
    }).from(users).orderBy(desc(users.currentStreak)).limit(50);
  }

  async seedExercises(exercisesData: InsertExercise[]): Promise<void> {
    for (let i = 0; i < exercisesData.length; i += 50) {
      const batch = exercisesData.slice(i, i + 50);
      await db.insert(exercises).values(batch).onConflictDoNothing();
    }
  }
  
  async createUser(user: InsertUser): Promise<User> {
    const [created] = await db.insert(users).values(user).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();
