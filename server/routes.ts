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
      const pool = await storage.getExercisesByTags(input.goalTag, input.contextTag);
      
      // If none explicitly matched, just return default pool
      const finalPool = pool.length > 0 ? pool : await storage.getExercisesByTags("Work", "Office");
      
      // Randomly pick exercises from the pool
      const shuffled = [...finalPool].sort(() => 0.5 - Math.random());
      
      // Select 2-4 exercises depending on duration (simplified logic)
      let numExercises = input.durationMinutes <= 10 ? 2 : (input.durationMinutes <= 30 ? 3 : 4);
      
      // Choose intensity (sets/reps) based on duration or a simple toggle logic
      // In a real app this might come from input.intensity
      const isHighIntensity = input.durationMinutes >= 30;
      
      const selected = shuffled.slice(0, numExercises).map(e => ({
        ...e,
        sets: isHighIntensity ? 3 : e.baseSets,
        reps: isHighIntensity ? 10 : e.baseReps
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
      // --- 职业维度 (Occupational) ---
      {
        name: "工地搬运后的腰部拉伸",
        goalTags: ["工作支持", "工地", "职业"],
        contextTags: ["Outdoor", "户外", "Home Recovery"],
        primaryMuscles: "竖脊肌",
        secondaryMuscles: "臀大肌",
        benefits: "缓解长时间搬运对腰椎的挤压。",
        lifeConnection: "重体力劳动后，你的腰椎需要一次彻底的‘卸载’。",
        baseSets: 2,
        baseReps: 15,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "白领颈椎重置",
        goalTags: ["工作支持", "白领", "办公室", "职业"],
        contextTags: ["Work Break", "Office", "工作间隙"],
        primaryMuscles: "颈深屈肌",
        secondaryMuscles: "斜方肌",
        benefits: "纠正长时间看电脑导致的‘头前引’。",
        lifeConnection: "别让电脑屏幕偷走你的颈椎曲线。",
        baseSets: 3,
        baseReps: 12,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=800"
      },
      // --- 兴趣爱好 (Interests) ---
      {
        name: "钢琴家手指灵活性训练",
        goalTags: ["兴趣强化", "钢琴", "爱好"],
        contextTags: ["Home Recovery", "回家恢复"],
        primaryMuscles: "前臂伸肌群",
        secondaryMuscles: "掌骨间肌",
        benefits: "提升手指独立性与弹奏耐力。",
        lifeConnection: "灵巧的手指是灵魂与琴键的桥梁。",
        baseSets: 2,
        baseReps: 20,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1520529611124-d2c746bc1a76?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "乒乓球步法模拟",
        goalTags: ["兴趣强化", "乒乓球", "爱好"],
        contextTags: ["Outdoor", "Gym", "户外"],
        primaryMuscles: "股四头肌",
        secondaryMuscles: "腓肠肌",
        benefits: "增强横向移动的爆发力与协调性。",
        lifeConnection: "场上的每一次快速侧跳，都源于场下的每一次精准模拟。",
        baseSets: 3,
        baseReps: 15,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1534158914592-062992fbe900?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "网球挥拍核心旋转",
        goalTags: ["兴趣强化", "网球", "爱好"],
        contextTags: ["Gym", "Outdoor", "户外"],
        primaryMuscles: "腹外斜肌",
        secondaryMuscles: "背阔肌",
        benefits: "强化转体力量，增加击球深度。",
        lifeConnection: "强大的击球力量不只来自手臂，更来自核心的爆发。",
        baseSets: 3,
        baseReps: 12,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1595435064222-495203774888?auto=format&fit=crop&q=80&w=800"
      },
      // --- 生活状态 (Life) ---
      {
        name: "睡前呼吸冥想",
        goalTags: ["生活状态稳定", "改善睡眠", "生活"],
        contextTags: ["Home Recovery", "回家恢复"],
        primaryMuscles: "膈肌",
        secondaryMuscles: "核心",
        benefits: "降低交感神经兴奋度，加速入睡。",
        lifeConnection: "深呼吸，是身体进入休息状态的开关。",
        baseSets: 1,
        baseReps: 20,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "长高潜力伸展",
        goalTags: ["生活状态稳定", "长高", "体态"],
        contextTags: ["Home Recovery", "回家恢复"],
        primaryMuscles: "脊柱深层肌肉",
        secondaryMuscles: "全身韧带",
        benefits: "拉开椎间隙，通过改善体态获得视觉增高。",
        lifeConnection: "通过拉伸找回被重力‘压缩’的高度。",
        baseSets: 3,
        baseReps: 10,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1510894347713-fc3ed6fdf539?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "全身疲劳重置",
        goalTags: ["生活状态稳定", "改善肌肉疲劳", "生活"],
        contextTags: ["Home Recovery", "回家恢复", "Gym"],
        primaryMuscles: "全身主要肌群",
        secondaryMuscles: "淋巴循环",
        benefits: "促进代谢产物排出，加速身体恢复。",
        lifeConnection: "给自己一个5分钟的‘清屏’键，让疲劳随血液流走。",
        baseSets: 2,
        baseReps: 15,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "大厨手臂抗疲劳",
        goalTags: ["工作支持", "厨师", "餐饮"],
        contextTags: ["Work Break", "Office", "工作间隙"],
        primaryMuscles: "前臂屈肌",
        secondaryMuscles: "肱桡肌",
        benefits: "缓解长时间握刀、颠勺带来的肌肉劳损。",
        lifeConnection: "美味背后的双手，也需要温柔的呵护。",
        baseSets: 2,
        baseReps: 15,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=800"
      }
    ]);
  } catch(e) {
    console.log("Seed ignored or failed (normal if already exists):", e);
  }
}
