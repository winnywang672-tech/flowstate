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
      
      // 1. Record history with muscle groups
      await storage.createWorkoutHistory({
        userId: input.userId,
        goalTag: input.goalTag,
        contextTag: input.contextTag,
        durationMinutes: input.durationMinutes,
        musclesTrained: req.body.musclesTrained || []
      });
      
      // 2. Create social post
      await storage.createSocialPost({
        userId: input.userId,
        content: `我完成了 ${input.durationMinutes} 分钟的 ${input.goalTag} 训练！身体感觉充满活力。`,
        workoutStats: { duration: input.durationMinutes, exercises: req.body.exerciseCount || 0 },
        likes: 0
      });

      // 3. Update streak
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

  return httpServer;
}

async function seedDatabase() {
  // Try to get a user
  let user = await storage.getUser(1);
  if (!user) {
    user = await storage.createUser({ username: "demo_user" });
  }

  // Check if exercises exist
  try {
    await storage.seedExercises([
      // --- 职业维度 (Occupational) ---
      {
        name: "工地搬运后的腰部卸载拉伸",
        goalTags: ["职业支持", "工地", "职业"],
        contextTags: ["Outdoor", "户外", "Home Recovery"],
        primaryMuscles: "竖脊肌, 核心深层",
        secondaryMuscles: "臀大肌, 腘绳肌",
        benefits: "通过拉伸竖脊肌缓解重体力劳动后的椎间盘压力，预防腰肌劳损。",
        lifeConnection: "重体力劳动让腰椎长时间承压。这个动作能像卸货一样，把脊柱间的压力‘卸载’掉，保护你的腰部健康。",
        baseSets: 3,
        baseReps: 15,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "白领/办公室颈椎重置术",
        goalTags: ["职业支持", "白领", "办公室", "职业"],
        contextTags: ["Work Break", "Office", "工作间隙"],
        primaryMuscles: "颈深屈肌, 肩胛提肌",
        secondaryMuscles: "中下斜方肌",
        benefits: "精准针对‘头前引’（手机颈），恢复颈椎生理曲线，消除由于久坐带来的视觉疲劳和头晕感。",
        lifeConnection: "长时间注视屏幕会让颈椎处于防御性的‘僵直’状态。这个动作是在告诉你的大脑：现在可以放下屏幕，重新找回身体的重心。",
        baseSets: 3,
        baseReps: 12,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "厨师/手工业者前臂抗劳损",
        goalTags: ["职业支持", "厨师", "手工", "职业"],
        contextTags: ["Work Break", "工作间隙"],
        primaryMuscles: "指伸肌群, 指屈肌群",
        secondaryMuscles: "旋前圆肌",
        benefits: "缓解频繁握紧、旋转腕部带来的筋膜紧张，预防‘网球肘’或‘高尔夫球肘’。",
        lifeConnection: "无论是颠勺、切菜还是精细手工，前臂都在承受高频微动带来的劳损。这是给双手的‘能量补给’。",
        baseSets: 2,
        baseReps: 15,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=800"
      },
      // --- 兴趣爱好 (Interests) ---
      {
        name: "钢琴/乐手手指灵巧度重塑",
        goalTags: ["兴趣强化", "钢琴", "乐器", "爱好"],
        contextTags: ["Home Recovery", "回家恢复"],
        primaryMuscles: "前臂伸肌, 蚓状肌",
        secondaryMuscles: "骨间肌",
        benefits: "提升手指间的独立性与爆发力，增加掌心支撑感，让快速跑动更加颗粒清晰。",
        lifeConnection: "灵巧的手指源于神经对小肌群的精准控制。在琴键之外训练它们，能让你的音乐表达更具动态范围。",
        baseSets: 2,
        baseReps: 25,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1520529611124-d2c746bc1a76?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "乒乓球极速步法模拟器",
        goalTags: ["兴趣强化", "乒乓球", "球类", "爱好"],
        contextTags: ["Outdoor", "Gym", "户外"],
        primaryMuscles: "股四头肌, 腓肠肌",
        secondaryMuscles: "比目鱼肌, 核心",
        benefits: "模拟实战中的左右横跨与交叉步，提升下肢的瞬时启动速度和制动能力。",
        lifeConnection: "乒乓球是速度的游戏。场下的肌肉记忆，决定了你面对侧身暴冲时的反应时间。",
        baseSets: 4,
        baseReps: 20,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1534158914592-062992fbe900?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "网球/高尔夫核心旋转链强化",
        goalTags: ["兴趣强化", "网球", "高尔夫", "爱好"],
        contextTags: ["Gym", "Outdoor", "户外"],
        primaryMuscles: "腹外斜肌, 腹内斜肌",
        secondaryMuscles: "背阔肌, 臀中肌",
        benefits: "通过强化‘动力链’的传递，将地面的力量高效转化为挥拍/击球的爆发力，同时保护腰椎。",
        lifeConnection: "强大的击球不是靠手臂‘抡’出来的，而是靠核心的‘转’带出来的。练好转体，让你的击球更具穿透力。",
        baseSets: 3,
        baseReps: 12,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1595435064222-495203774888?auto=format&fit=crop&q=80&w=800"
      },
      // --- 生活状态 (Life) ---
      {
        name: "深度睡眠迷走神经激活",
        goalTags: ["生活状态", "改善睡眠", "生活"],
        contextTags: ["Home Recovery", "回家恢复"],
        primaryMuscles: "膈肌, 辅助呼吸肌",
        secondaryMuscles: "骨盆底肌",
        benefits: "通过特定节律呼吸激活副交感神经，降低心率与应激激素，营造完美的入睡前置状态。",
        lifeConnection: "失眠往往源于大脑的‘关机程序’失效。这个动作就像是给身体按下‘强制休眠’键，引导你进入深度修复。",
        baseSets: 1,
        baseReps: 30,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "脊柱潜力延展（科学增高/体态）",
        goalTags: ["生活状态", "长高", "体态", "生活"],
        contextTags: ["Home Recovery", "回家恢复"],
        primaryMuscles: "脊柱深层肌肉, 竖脊肌",
        secondaryMuscles: "髂腰肌",
        benefits: "纠正骨盆前倾与圆肩驼背，拉开被日常重力压缩的椎间隙，从结构上找回原生高度。",
        lifeConnection: "你可能比自己想象的要高 2-3 厘米。找回被体态‘偷走’的高度，重塑挺拔自信的轮廓。",
        baseSets: 3,
        baseReps: 10,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1510894347713-fc3ed6fdf539?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "筋膜级肌肉疲劳重置",
        goalTags: ["生活状态", "改善肌肉疲劳", "生活"],
        contextTags: ["Home Recovery", "回家恢复", "Gym"],
        primaryMuscles: "全身主要大肌群",
        secondaryMuscles: "浅层筋膜",
        benefits: "通过动态牵拉促进乳酸代谢，缓解训练后的酸痛或长期静止导致的‘僵硬感’。",
        lifeConnection: "肌肉疲劳本质上是组织的‘垃圾堆积’。这个动作通过物理泵感，加速废物排出，让身体重新变得通透。",
        baseSets: 2,
        baseReps: 15,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&q=80&w=800"
      },
      // --- 通用动作填充库 (General Pool for Randomness) ---
      {
        name: "弹性足弓强化",
        goalTags: ["职业支持", "外形管理", "通用"],
        contextTags: ["Outdoor", "Commute", "户外", "通勤"],
        primaryMuscles: "胫骨后肌",
        secondaryMuscles: "足底筋膜",
        benefits: "提升足弓支撑力，预防扁平足带来的膝盖和腰部代偿。",
        lifeConnection: "双脚是你连接地面的唯一根基。强健的足弓，让你走路带风且不伤膝盖。",
        baseSets: 2,
        baseReps: 20,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=800"
      },
      {
        name: "动态胸廓打开",
        goalTags: ["生活状态", "职业支持", "通用"],
        contextTags: ["Office", "Home Recovery", "工作间隙"],
        primaryMuscles: "胸大肌, 胸小肌",
        secondaryMuscles: "前锯肌",
        benefits: "逆转久坐导致的胸廓塌陷，增加摄氧量，提升大脑清醒度。",
        lifeConnection: "呼吸受限是疲劳的隐形推手。打开胸廓，让氧气真正进入肺泡深处。",
        baseSets: 2,
        baseReps: 15,
        videoPlaceholderUrl: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&q=80&w=800"
      }
    ]);
  } catch(e) {
    console.log("Seed ignored or failed (normal if already exists):", e);
  }
}
