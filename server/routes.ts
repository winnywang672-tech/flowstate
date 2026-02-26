import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { exerciseSeedData } from "./seedData";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  await seedDatabase();

  app.get(api.user.get.path, async (req, res) => {
    const user = await storage.getUser(Number(req.params.id));
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  });

  app.patch(api.user.updatePreferences.path, async (req, res) => {
    try {
      const input = api.user.updatePreferences.input.parse(req.body);
      const user = await storage.updateUserPreferences(Number(req.params.id), input.feedbackMode);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.workouts.generate.path, async (req, res) => {
    try {
      const input = api.workouts.generate.input.parse(req.body);
      const allExercises = await storage.getAllExercises();
      
      const goalMatched = allExercises.filter(e => e.goalTags.includes(input.goalTag));
      const contextMatched = goalMatched.filter(e => e.contextTags.includes(input.contextTag));
      const pool = contextMatched.length >= 2 ? contextMatched : goalMatched.length >= 2 ? goalMatched : allExercises;

      const regions = ["lower_body", "upper_body", "core", "full_body"];
      const byRegion: Record<string, typeof pool> = {};
      for (const r of regions) {
        byRegion[r] = pool.filter(e => e.bodyRegion === r);
      }

      let numExercises = input.durationMinutes <= 10 ? 2 : (input.durationMinutes <= 30 ? 3 : 4);
      const isHighIntensity = input.durationMinutes >= 30;

      const selected: typeof pool = [];
      const usedRegions = new Set<string>();

      const pickFromRegion = (region: string) => {
        const candidates = byRegion[region]?.filter(e => !selected.find(s => s.id === e.id));
        if (candidates && candidates.length > 0) {
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          selected.push(pick);
          usedRegions.add(region);
          return true;
        }
        return false;
      };

      const priorityRegions = ["lower_body", "upper_body", "core", "full_body"];
      for (const r of priorityRegions) {
        if (selected.length >= numExercises) break;
        pickFromRegion(r);
      }

      while (selected.length < numExercises) {
        const remaining = pool.filter(e => !selected.find(s => s.id === e.id));
        if (remaining.length === 0) break;
        selected.push(remaining[Math.floor(Math.random() * remaining.length)]);
      }

      const result = selected.map(e => ({
        ...e,
        sets: isHighIntensity ? 3 : e.baseSets,
        reps: isHighIntensity ? 10 : e.baseReps
      }));
      
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/workouts/reroll", async (req, res) => {
    try {
      const { excludeIds, goalTag, contextTag } = req.body;
      const allExercises = await storage.getAllExercises();
      const excluded = new Set(excludeIds || []);

      const contextAndGoal = allExercises.filter(e => 
        !excluded.has(e.id) && 
        (e.goalTags.includes(goalTag) || e.goalTags.includes("通用")) &&
        e.contextTags.includes(contextTag)
      );
      const goalOnly = allExercises.filter(e => 
        !excluded.has(e.id) && 
        (e.goalTags.includes(goalTag) || e.goalTags.includes("通用"))
      );
      const pool = contextAndGoal.length > 0 ? contextAndGoal : goalOnly.length > 0 ? goalOnly : allExercises.filter(e => !excluded.has(e.id));

      if (pool.length === 0) {
        return res.json(null);
      }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      res.json({ ...pick, sets: pick.baseSets, reps: pick.baseReps });
    } catch (err) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.workouts.complete.path, async (req, res) => {
    try {
      const input = api.workouts.complete.input.parse(req.body);
      
      await storage.createWorkoutHistory({
        userId: input.userId,
        goalTag: input.goalTag,
        contextTag: input.contextTag,
        durationMinutes: input.durationMinutes,
        musclesTrained: req.body.musclesTrained || [],
        exerciseNames: req.body.exerciseNames || [],
        trainingTypes: req.body.trainingTypes || []
      });
      
      const muscles = req.body.musclesTrained || [];
      const types = req.body.trainingTypes || [];
      const typeSet = new Set(types);
      const strengthPct = types.filter((t: string) => t === "strength").length / Math.max(types.length, 1);
      const summary = `完成了 ${input.durationMinutes} 分钟的 ${input.goalTag} 训练！主要锻炼：${muscles.slice(0, 3).join(", ")}。力量 ${Math.round(strengthPct * 100)}% / 其他 ${Math.round((1 - strengthPct) * 100)}%`;

      await storage.createSocialPost({
        userId: input.userId,
        content: summary,
        workoutStats: { duration: input.durationMinutes, exercises: req.body.exerciseCount || 0, muscleGroups: muscles },
        likes: 0
      });

      const user = await storage.getUser(input.userId);
      if (user) {
        await storage.updateUserStreak(input.userId, user.currentStreak + 1);
      }
      
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.workouts.history.path, async (req, res) => {
    const history = await storage.getWorkoutHistory(Number(req.params.id));
    res.json(history);
  });

  app.get("/api/social/posts", async (_req, res) => {
    const posts = await storage.getSocialPosts();
    res.json(posts);
  });

  app.post("/api/social/posts", async (req, res) => {
    const post = await storage.createSocialPost({ ...req.body, userId: 1 });
    res.json(post);
  });

  app.post("/api/social/posts/:id/like", async (req, res) => {
    await storage.likePost(Number(req.params.id));
    res.json({ success: true });
  });

  app.get("/api/social/leaderboard", async (_req, res) => {
    const leaderboard = await storage.getLeaderboard();
    res.json(leaderboard);
  });

  app.get("/api/history", async (_req, res) => {
    const history = await storage.getWorkoutHistory(1);
    res.json(history);
  });

  app.get("/api/daily-summary", async (_req, res) => {
    const history = await storage.getWorkoutHistory(1);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todaySessions = history.filter(h => new Date(h.completedAt) >= today);
    
    const allMuscles = todaySessions.flatMap(h => h.musclesTrained || []);
    const allTypes = todaySessions.flatMap(h => h.trainingTypes || []);
    const totalMinutes = todaySessions.reduce((s, h) => s + h.durationMinutes, 0);
    const uniqueMuscles = [...new Set(allMuscles)];
    
    const typeCounts: Record<string, number> = {};
    allTypes.forEach(t => { typeCounts[t] = (typeCounts[t] || 0) + 1; });
    const totalTypeCount = allTypes.length || 1;
    const typeDistribution = Object.entries(typeCounts).map(([type, count]) => ({
      type,
      percentage: Math.round((count / totalTypeCount) * 100)
    }));

    res.json({
      sessions: todaySessions.length,
      totalMinutes,
      muscleGroups: uniqueMuscles,
      typeDistribution,
      exerciseNames: todaySessions.flatMap(h => h.exerciseNames || [])
    });
  });

  return httpServer;
}

async function seedDatabase() {
  let user = await storage.getUser(1);
  if (!user) {
    user = await storage.createUser({ username: "demo_user" });
  }

  try {
    const existingCount = await storage.getExerciseCount();
    if (existingCount < 50) {
      await storage.clearExercises();
      await storage.seedExercises(exerciseSeedData);
      console.log(`Seeded ${exerciseSeedData.length} exercises`);
    }
  } catch(e) {
    console.log("Seed error:", e);
  }
}
