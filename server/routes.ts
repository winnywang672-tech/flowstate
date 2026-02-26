import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { exerciseSeedData } from "./seedData";
import type { Exercise } from "@shared/schema";

const DURATION_EXERCISE_MAP: Record<number, number> = {
  5: 2, 10: 3, 15: 4, 20: 5, 30: 6, 45: 8, 60: 10
};

const INTENSITY_CONFIG = {
  R1: { setsMultiplier: 0.7, repsMultiplier: 0.8, restSeconds: 60, categoryWeights: { stretch: 1.5, yoga: 1.5, rehab: 1.3, strength: 0.5, cardio: 0.6, sport: 0.7 }, difficultyPref: "beginner" },
  R2: { setsMultiplier: 1.0, repsMultiplier: 1.0, restSeconds: 45, categoryWeights: { stretch: 1.0, yoga: 1.0, rehab: 1.0, strength: 1.0, cardio: 1.0, sport: 1.0 }, difficultyPref: "beginner" },
  R3: { setsMultiplier: 1.3, repsMultiplier: 1.2, restSeconds: 30, categoryWeights: { stretch: 0.5, yoga: 0.6, rehab: 0.5, strength: 1.5, cardio: 1.3, sport: 1.2 }, difficultyPref: "intermediate" },
};

function estimateExerciseSeconds(e: Exercise, sets: number, reps: number, restSeconds: number): number {
  if (e.durationTypeTag === "time_based") {
    return sets * reps + (sets - 1) * restSeconds;
  }
  const timePerRep = 3;
  return sets * (reps * timePerRep) + (sets - 1) * restSeconds;
}

function scoreExercise(
  e: Exercise,
  goalTag: string,
  contextTag: string,
  recentExerciseIds: number[],
  recentBodyRegions: string[],
  intensityMode: string,
  selectedRegions: Set<string>
): number {
  let score = 0;

  if (e.goalTags.includes(goalTag)) {
    score += 0.4;
  } else if (e.goalTags.includes("通用")) {
    score += 0.15;
  }

  if (e.contextTags.includes(contextTag)) {
    score += 0.2;
  } else {
    score += 0.05;
  }

  const regionCounts: Record<string, number> = {};
  for (const r of recentBodyRegions) {
    regionCounts[r] = (regionCounts[r] || 0) + 1;
  }
  const totalRegionCount = recentBodyRegions.length || 1;
  const regionPct = (regionCounts[e.bodyRegion] || 0) / totalRegionCount;
  score += (1 - regionPct) * 0.2;

  const config = INTENSITY_CONFIG[intensityMode as keyof typeof INTENSITY_CONFIG] || INTENSITY_CONFIG.R2;
  if (e.difficulty === config.difficultyPref) {
    score += 0.1;
  } else if (e.difficulty === "beginner") {
    score += 0.06;
  } else {
    score += 0.03;
  }

  const categoryWeight = (config.categoryWeights as any)[e.category] || 1.0;
  score *= categoryWeight;

  if (!recentExerciseIds.includes(e.id)) {
    score += 0.1;
  }

  if (!selectedRegions.has(e.bodyRegion)) {
    score += 0.15;
  }

  score += Math.random() * 0.05;

  return score;
}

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
      const user = await storage.getUser(1);

      const intensityMode = input.intensityMode || "R2";
      const config = INTENSITY_CONFIG[intensityMode as keyof typeof INTENSITY_CONFIG] || INTENSITY_CONFIG.R2;

      const recentExerciseIds = user?.recentExerciseIds || [];
      const recentBodyRegions = user?.recentBodyRegions || [];

      const closestDuration = Object.keys(DURATION_EXERCISE_MAP)
        .map(Number)
        .reduce((prev, curr) => Math.abs(curr - input.durationMinutes) < Math.abs(prev - input.durationMinutes) ? curr : prev);
      let targetCount = DURATION_EXERCISE_MAP[closestDuration] || 3;

      if (intensityMode === "R3") targetCount = Math.max(targetCount, Math.ceil(targetCount * 1.1));
      if (intensityMode === "R1") targetCount = Math.max(2, Math.floor(targetCount * 0.9));

      const pool = allExercises.filter(e =>
        e.goalTags.includes(input.goalTag) || e.goalTags.includes("通用") || e.contextTags.includes(input.contextTag)
      );
      const candidatePool = pool.length >= targetCount ? pool : allExercises;

      const selected: Exercise[] = [];
      const selectedRegions = new Set<string>();
      const usedIds = new Set<number>();
      const timeBudget = input.durationMinutes * 60;
      let totalTime = 0;

      while (selected.length < targetCount && totalTime < timeBudget * 1.1) {
        const remaining = candidatePool.filter(e => !usedIds.has(e.id));
        if (remaining.length === 0) break;

        const scored = remaining.map(e => ({
          exercise: e,
          score: scoreExercise(e, input.goalTag, input.contextTag, recentExerciseIds, recentBodyRegions, intensityMode, selectedRegions)
        }));
        scored.sort((a, b) => b.score - a.score);

        const pick = scored[0];
        const sets = Math.max(1, Math.round(pick.exercise.baseSets * config.setsMultiplier));
        const reps = Math.max(1, Math.round(pick.exercise.baseReps * config.repsMultiplier));
        const estTime = estimateExerciseSeconds(pick.exercise, sets, reps, config.restSeconds);

        if (selected.length >= 2 && totalTime + estTime > timeBudget * 1.2) break;

        selected.push(pick.exercise);
        selectedRegions.add(pick.exercise.bodyRegion);
        usedIds.add(pick.exercise.id);
        totalTime += estTime;
      }

      const result = selected.map(e => {
        const sets = Math.max(1, Math.round(e.baseSets * config.setsMultiplier));
        const reps = Math.max(1, Math.round(e.baseReps * config.repsMultiplier));
        const estimatedSeconds = estimateExerciseSeconds(e, sets, reps, config.restSeconds);
        const s = scoreExercise(e, input.goalTag, input.contextTag, recentExerciseIds, recentBodyRegions, intensityMode, selectedRegions);
        return { ...e, sets, reps, estimatedSeconds, score: Math.round(s * 100) / 100 };
      });
      
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      console.error("Generate error:", err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/workouts/reroll", async (req, res) => {
    try {
      const { excludeIds, goalTag, contextTag, intensityMode } = req.body;
      const allExercises = await storage.getAllExercises();
      const excluded = new Set(excludeIds || []);
      const config = INTENSITY_CONFIG[(intensityMode || "R2") as keyof typeof INTENSITY_CONFIG] || INTENSITY_CONFIG.R2;

      const pool = allExercises.filter(e =>
        !excluded.has(e.id) &&
        (e.goalTags.includes(goalTag) || e.goalTags.includes("通用") || e.contextTags.includes(contextTag))
      );
      const fallback = allExercises.filter(e => !excluded.has(e.id));
      const candidates = pool.length > 0 ? pool : fallback;

      if (candidates.length === 0) {
        return res.json(null);
      }
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      const sets = Math.max(1, Math.round(pick.baseSets * config.setsMultiplier));
      const reps = Math.max(1, Math.round(pick.baseReps * config.repsMultiplier));
      const estimatedSeconds = estimateExerciseSeconds(pick, sets, reps, config.restSeconds);
      res.json({ ...pick, sets, reps, estimatedSeconds, score: 0.5 });
    } catch (err) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/exercises/:id/related", async (req, res) => {
    try {
      const exerciseId = Number(req.params.id);
      const allExercises = await storage.getAllExercises();
      const target = allExercises.find(e => e.id === exerciseId);
      if (!target) return res.json([]);

      const targetMuscles = target.primaryMuscles.split(/[,，、]/).map(m => m.trim()).filter(Boolean);

      const scored = allExercises
        .filter(e => e.id !== exerciseId)
        .map(e => {
          let sim = 0;
          if (e.bodyRegion === target.bodyRegion) sim += 3;
          if (e.category === target.category) sim += 2;
          if (e.movementPattern === target.movementPattern) sim += 2;
          const eMuscles = e.primaryMuscles.split(/[,，、]/).map(m => m.trim());
          const overlap = targetMuscles.filter(m => eMuscles.includes(m)).length;
          sim += overlap * 2;
          if (e.difficulty === target.difficulty) sim += 1;
          return { exercise: e, similarity: sim };
        })
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 5);

      res.json(scored.map(s => s.exercise));
    } catch (err) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.workouts.complete.path, async (req, res) => {
    try {
      const input = api.workouts.complete.input.parse(req.body);
      
      const exerciseNames = req.body.exerciseNames || [];
      const musclesTrained = req.body.musclesTrained || [];
      const trainingTypes = req.body.trainingTypes || [];
      const exerciseData = req.body.exerciseData || [];
      const intensityLevel = req.body.intensityLevel || "R2";
      const totalSets = req.body.totalSets || 0;

      if (exerciseNames.length === 0) {
        return res.status(400).json({ error: "No exercises to complete" });
      }
      
      await storage.createWorkoutHistory({
        userId: input.userId,
        goalTag: input.goalTag,
        contextTag: input.contextTag,
        durationMinutes: input.durationMinutes,
        intensityLevel,
        totalSets,
        musclesTrained,
        exerciseNames,
        trainingTypes,
        exerciseData,
      });

      const user = await storage.getUser(input.userId);
      if (user) {
        await storage.updateUserStreak(input.userId, user.currentStreak + 1);

        const exerciseIds = exerciseData.map((e: any) => e.id).filter(Boolean);
        const bodyRegions = exerciseData.map((e: any) => e.bodyRegion).filter(Boolean);
        const recentIds = [...exerciseIds, ...(user.recentExerciseIds || [])].slice(0, 30);
        const recentRegions = [...bodyRegions, ...(user.recentBodyRegions || [])].slice(0, 20);
        await storage.updateUserRecentData(input.userId, recentIds, recentRegions);
      }

      const muscles = musclesTrained;
      const types = trainingTypes;
      const strengthPct = types.filter((t: string) => t === "strength").length / Math.max(types.length, 1);
      const summary = `完成了 ${input.durationMinutes} 分钟的 ${input.goalTag} 训练（${intensityLevel}）！主要锻炼：${muscles.slice(0, 3).join(", ")}。共 ${exerciseNames.length} 个动作 ${totalSets} 组。`;

      await storage.createSocialPost({
        userId: input.userId,
        content: summary,
        workoutStats: { duration: input.durationMinutes, exercises: exerciseNames.length, muscleGroups: muscles },
        likes: 0
      });
      
      res.json({ success: true });
    } catch (err) {
      console.error("Complete error:", err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.workouts.history.path, async (req, res) => {
    const history = await storage.getWorkoutHistory(Number(req.params.id));
    res.json(history);
  });

  app.get("/api/workouts/:id", async (req, res) => {
    try {
      const workoutId = Number(req.params.id);
      const workout = await storage.getWorkoutById(workoutId);
      if (!workout) {
        return res.status(404).json({ message: "Workout not found" });
      }

      const bodyRegions = (workout.exerciseData || []).map((e: any) => e.bodyRegion).filter(Boolean);
      const regionCounts: Record<string, number> = {};
      bodyRegions.forEach((r: string) => { regionCounts[r] = (regionCounts[r] || 0) + 1; });
      const total = bodyRegions.length || 1;
      const muscleDistribution: Record<string, number> = {};
      Object.entries(regionCounts).forEach(([k, v]) => {
        muscleDistribution[k] = Math.round((v / total) * 100);
      });

      res.json({
        ...workout,
        muscleDistribution,
      });
    } catch (err) {
      res.status(500).json({ message: "Internal server error" });
    }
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

  app.get("/api/daily-muscle-map", async (_req, res) => {
    const history = await storage.getWorkoutHistory(1);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todaySessions = history.filter(h => new Date(h.completedAt) >= today);
    const allRegions = todaySessions.flatMap(h => h.musclesTrained || []);
    const regionSet = new Set(allRegions);
    res.json({
      upper_body: regionSet.has("upper_body"),
      lower_body: regionSet.has("lower_body"),
      core: regionSet.has("core"),
      full_body: regionSet.has("full_body"),
    });
  });

  app.get("/api/muscle-knowledge", async (_req, res) => {
    const knowledge = [
      { muscle: "腹横肌", description: "位于腹部最深层的肌肉，像天然的腰带一样环绕腰部。", dailyFunction: "维持腹内压、保护脊柱、控制排泄。", whyImportant: "核心稳定的真正基石，所有大动作都从它开始。" },
      { muscle: "腓肠肌", description: "小腿后侧最显眼的肌肉，分内外两个头。", dailyFunction: "行走时的推进力、跳跃的弹性、站立的稳定。", whyImportant: "被称为'第二心脏'，帮助血液从下肢回流到心脏。" },
      { muscle: "菱形肌", description: "位于肩胛骨内侧的深层肌肉。", dailyFunction: "收缩肩胛骨、维持上背部姿态。", whyImportant: "圆肩驼背的克星，它弱了肩膀就会前扣。" },
      { muscle: "髂腰肌", description: "连接脊柱和大腿的深层肌肉，是唯一穿过骨盆的肌肉。", dailyFunction: "抬腿走路、从椅子上站起。", whyImportant: "久坐让它缩短变紧，是腰痛和骨盆前倾的主因。" },
      { muscle: "膈肌", description: "穹顶形的呼吸主肌，分隔胸腔和腹腔。", dailyFunction: "控制每一次呼吸，每天运动约20000次。", whyImportant: "浅呼吸让大脑缺氧，训练膈肌能改善睡眠和焦虑。" },
      { muscle: "臀中肌", description: "位于臀部外侧的扇形肌肉。", dailyFunction: "单腿站立时保持骨盆水平，走路不摇晃。", whyImportant: "它弱了会导致膝盖内扣、骨盆倾斜、步态异常。" },
      { muscle: "斜方肌", description: "从后脑到肩膀再到中背的大面积肌肉。", dailyFunction: "耸肩、转头、稳定肩胛骨。", whyImportant: "压力大时不自觉耸肩就是它在代偿，长期会引发头痛。" },
      { muscle: "竖脊肌", description: "沿脊柱两侧纵向排列的长条肌群。", dailyFunction: "维持直立姿态，弯腰后帮你站直。", whyImportant: "脊柱的守护者，它弱了腰就容易闪。" },
      { muscle: "前锯肌", description: "肋骨外侧的锯齿状肌肉，连接到肩胛骨内缘。", dailyFunction: "推门、出拳、举手过头。", whyImportant: "翼状肩胛和肩部受限的隐形凶手。" },
      { muscle: "腹外斜肌", description: "腹部两侧的对角线肌纤维。", dailyFunction: "转身拿东西、弯腰侧身、稳定躯干。", whyImportant: "所有旋转动作的发力源，球类运动的核心引擎。" },
    ];
    const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 24)) % knowledge.length;
    res.json(knowledge[dayIndex]);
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
