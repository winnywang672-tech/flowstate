import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Seed initial data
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
      const matchedExercises = await storage.getExercisesByTags(input.goalTag, input.contextTag);
      
      // If none explicitly matched, just return all 4 default ones to ensure app works
      const pool = matchedExercises.length > 0 ? matchedExercises : await storage.getExercisesByTags("Work", "Office");
      
      // Select 2-4 exercises depending on duration (simplified logic)
      let numExercises = input.durationMinutes <= 10 ? 2 : (input.durationMinutes <= 30 ? 4 : 6);
      const selected = pool.slice(0, numExercises).map(e => ({
        ...e,
        sets: e.baseSets,
        reps: e.baseReps
      }));
      
      res.json(selected);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.workouts.complete.path, async (req, res) => {
    try {
      const input = api.workouts.complete.input.parse(req.body);
      
      // 1. Record history
      await storage.createWorkoutHistory({
        userId: input.userId,
        goalTag: input.goalTag,
        contextTag: input.contextTag,
        durationMinutes: input.durationMinutes
      });
      
      // 2. Update streak (simplified logic: just +1 for demo)
      const user = await storage.getUser(input.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const newStreak = user.currentStreak + 1;
      await storage.updateUserStreak(input.userId, newStreak);
      
      res.json({ success: true, newStreak });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.workouts.history.path, async (req, res) => {
    const history = await storage.getWorkoutHistory(Number(req.params.id));
    res.json(history);
  });

  return httpServer;
}

async function seedDatabase() {
  // Try to get a user
  let user = await storage.getUser(1);
  if (!user) {
    user = await storage.createUser({ username: "demo_user" });
  }

  // Check if exercises exist
  // By passing empty tags we can get all if our custom filter allows, but let's check directly
  try {
    // Seed initial pool of diverse exercises so any combination yields something
    await storage.seedExercises([
      {
        name: "颈椎深层肌群激活",
        goalTags: ["工作支持", "Work", "Life", "生活状态稳定"],
        contextTags: ["Work Break", "工作间隙", "Office", "通勤", "Commute"],
        primaryMuscles: "颈深屈肌群",
        secondaryMuscles: "斜方肌上束",
        benefits: "缓解长时间看屏幕带来的颈椎压力，重置头部重心。",
        lifeConnection: "你的身体正在为你早上的连续3小时会议买单，这是给它的带薪休假。",
        baseSets: 3,
        baseReps: 12,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "座椅深蹲",
        goalTags: ["工作支持", "Work", "Appearance", "外形管理"],
        contextTags: ["Work Break", "工作间隙", "Home Recovery", "回家恢复", "Office"],
        primaryMuscles: "股四头肌, 臀大肌",
        secondaryMuscles: "腘绳肌, 核心",
        benefits: "唤醒下肢血液循环，提升下午的精力。",
        lifeConnection: "久坐让下肢沉睡。每一次站起，都是在为你的心脏分担泵血的压力。",
        baseSets: 3,
        baseReps: 15,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1566241142559-40e1af2634AE?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "肩部环绕放松",
        goalTags: ["Life", "生活状态稳定", "Interest", "社交互动", "Social"],
        contextTags: ["Commute", "通勤", "Work Break", "工作间隙", "Outdoor", "户外"],
        primaryMuscles: "三角肌",
        secondaryMuscles: "肩袖肌群",
        benefits: "释放肩颈紧张，改善圆肩体态。",
        lifeConnection: "放下防御姿态。当你的肩膀沉下来，你会发现呼吸也能变得更深。",
        baseSets: 2,
        baseReps: 20,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "动态核心支撑",
        goalTags: ["Appearance", "外形管理", "Interest", "兴趣强化"],
        contextTags: ["Gym", "健身房", "Home Recovery", "回家恢复", "Outdoor"],
        primaryMuscles: "腹横肌, 腹直肌",
        secondaryMuscles: "背部肌群",
        benefits: "建立身体中段的力量，为其他所有运动提供基石。",
        lifeConnection: "核心是你身体的指挥中心。一个稳定的核心，能让你在生活中应对突发状况时不至于闪腰。",
        baseSets: 3,
        baseReps: 15,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=800"
      }
    ]);
  } catch(e) {
    console.log("Seed ignored or failed (normal if already exists):", e);
  }
}
