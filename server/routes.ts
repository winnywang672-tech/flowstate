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

type ExerciseRole = "activation" | "primary" | "finisher";

const STRUCTURE_TEMPLATES: Record<number, ExerciseRole[]> = {
  2: ["activation", "primary"],
  3: ["activation", "primary", "finisher"],
  4: ["activation", "primary", "primary", "finisher"],
  5: ["activation", "primary", "primary", "primary", "finisher"],
  6: ["activation", "activation", "primary", "primary", "primary", "finisher"],
  8: ["activation", "activation", "primary", "primary", "primary", "primary", "primary", "finisher"],
  10: ["activation", "activation", "primary", "primary", "primary", "primary", "primary", "primary", "primary", "finisher"],
};

function getStructureTemplate(count: number): ExerciseRole[] {
  if (STRUCTURE_TEMPLATES[count]) return STRUCTURE_TEMPLATES[count];
  const template: ExerciseRole[] = ["activation"];
  for (let i = 1; i < count - 1; i++) template.push("primary");
  template.push("finisher");
  return template;
}

function deriveExerciseRole(e: Exercise): ExerciseRole {
  if (e.category === "stretch" || e.category === "yoga") {
    if (e.difficulty === "beginner" && (e.fatigueImpact || 3) <= 2) return "finisher";
    return "activation";
  }
  if (e.category === "rehab") {
    if ((e.fatigueImpact || 3) <= 2) return "activation";
    return "primary";
  }
  if (e.category === "cardio") {
    if (e.subtype === "aerobic" && e.difficulty === "beginner") return "activation";
    return "primary";
  }
  if (e.category === "strength") {
    if (e.difficulty === "advanced" || (e.intensityScore || 5) >= 7) return "primary";
    if (e.difficulty === "beginner" && (e.fatigueImpact || 3) <= 2) return "activation";
    return "primary";
  }
  return "primary";
}

function computeFatigueState(
  recentBodyRegions: string[],
  recentExerciseIds: number[],
  history: { musclesTrained: string[]; exerciseData: any[]; completedAt: Date | string }[]
): {
  regionFatigue: Record<string, number>;
  cumulativeFatigue: number;
  consecutiveCoreDays: number;
  shouldAutoRecover: boolean;
} {
  const regionFatigue: Record<string, number> = {};

  const regionDecay = [1.0, 0.7, 0.4, 0.2];
  for (let i = 0; i < Math.min(recentBodyRegions.length, 20); i++) {
    const r = recentBodyRegions[i];
    const decayIdx = Math.min(Math.floor(i / 5), regionDecay.length - 1);
    regionFatigue[r] = (regionFatigue[r] || 0) + regionDecay[decayIdx];
  }

  let cumulativeFatigue = 0;
  const now = Date.now();
  const last3Days = history.filter(h => {
    const t = new Date(h.completedAt).getTime();
    return now - t < 3 * 24 * 60 * 60 * 1000;
  });

  for (const h of last3Days) {
    const age = (now - new Date(h.completedAt).getTime()) / (24 * 60 * 60 * 1000);
    const decay = Math.max(0, 1 - age / 3);
    const sessionFatigue = (h.exerciseData || []).reduce((s: number, e: any) => s + (e.fatigueImpact || 3), 0);
    cumulativeFatigue += sessionFatigue * decay;
  }

  let consecutiveCoreDays = 0;
  const dayBuckets: Record<string, Set<string>> = {};
  for (const h of history.slice(0, 20)) {
    const d = new Date(h.completedAt).toDateString();
    if (!dayBuckets[d]) dayBuckets[d] = new Set();
    (h.musclesTrained || []).forEach((m: string) => dayBuckets[d].add(m));
  }
  const today = new Date();
  for (let d = 1; d <= 7; d++) {
    const checkDate = new Date(today);
    checkDate.setDate(checkDate.getDate() - d);
    const key = checkDate.toDateString();
    if (dayBuckets[key]?.has("core")) {
      consecutiveCoreDays++;
    } else {
      break;
    }
  }

  const shouldAutoRecover = cumulativeFatigue > 30 || consecutiveCoreDays >= 3;

  return { regionFatigue, cumulativeFatigue, consecutiveCoreDays, shouldAutoRecover };
}

const TRANSITION_TIME = 45;

function estimateExerciseSeconds(e: Exercise, sets: number, reps: number, restSeconds: number): number {
  let workTime: number;
  if (e.durationTypeTag === "time_based") {
    workTime = sets * reps + (sets - 1) * restSeconds;
  } else {
    const timePerRep = 4;
    workTime = sets * (reps * timePerRep) + (sets - 1) * restSeconds;
  }
  return workTime + TRANSITION_TIME;
}

function scoreExercise(
  e: Exercise,
  goalTag: string,
  contextTag: string,
  recentExerciseIds: number[],
  regionFatigue: Record<string, number>,
  intensityMode: string,
  selectedRegions: Set<string>,
  targetRole: ExerciseRole,
  cumulativeFatigue: number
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

  const myRegionFatigue = regionFatigue[e.bodyRegion] || 0;
  const maxFatigue = Math.max(1, ...Object.values(regionFatigue));
  const fatiguePenalty = myRegionFatigue / maxFatigue;
  score += (1 - fatiguePenalty) * 0.2;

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

  if (recentExerciseIds.includes(e.id)) {
    score *= 0.5;
  } else {
    score += 0.1;
  }

  if (!selectedRegions.has(e.bodyRegion)) {
    score += 0.15;
  }

  const exerciseRole = deriveExerciseRole(e);
  if (exerciseRole === targetRole) {
    score *= 1.3;
  } else if (
    (targetRole === "activation" && exerciseRole === "finisher") ||
    (targetRole === "finisher" && exerciseRole === "activation")
  ) {
    score *= 0.9;
  } else {
    score *= 0.7;
  }

  if (cumulativeFatigue > 20) {
    const fatigueMultiplier = Math.max(0.5, 1 - (cumulativeFatigue - 20) / 40);
    if (e.category === "strength" || e.category === "cardio") {
      score *= fatigueMultiplier;
    }
    if (e.category === "stretch" || e.category === "yoga" || e.category === "rehab") {
      score *= (2 - fatigueMultiplier);
    }
  }

  score += Math.random() * 0.03;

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
      const history = await storage.getWorkoutHistory(1);

      let intensityMode = input.intensityMode || "R2";
      const recentExerciseIds = user?.recentExerciseIds || [];
      const recentBodyRegions = user?.recentBodyRegions || [];

      const fatigueState = computeFatigueState(recentBodyRegions, recentExerciseIds, history);

      if (fatigueState.shouldAutoRecover && intensityMode === "R3") {
        intensityMode = "R2";
      }
      if (fatigueState.shouldAutoRecover && intensityMode === "R2" && fatigueState.cumulativeFatigue > 35) {
        intensityMode = "R1";
      }

      const config = INTENSITY_CONFIG[intensityMode as keyof typeof INTENSITY_CONFIG] || INTENSITY_CONFIG.R2;

      const closestDuration = Object.keys(DURATION_EXERCISE_MAP)
        .map(Number)
        .reduce((prev, curr) => Math.abs(curr - input.durationMinutes) < Math.abs(prev - input.durationMinutes) ? curr : prev);
      let targetCount = DURATION_EXERCISE_MAP[closestDuration] || 3;

      if (intensityMode === "R3") targetCount = Math.max(targetCount, Math.ceil(targetCount * 1.1));
      if (intensityMode === "R1") targetCount = Math.max(2, Math.floor(targetCount * 0.9));

      const structureTemplate = getStructureTemplate(targetCount);

      const pool = allExercises.filter(e =>
        e.goalTags.includes(input.goalTag) || e.goalTags.includes("通用") || e.contextTags.includes(input.contextTag)
      );
      const candidatePool = pool.length >= targetCount ? pool : allExercises;

      const selected: (Exercise & { role: ExerciseRole })[] = [];
      const selectedRegions = new Set<string>();
      const usedIds = new Set<number>();
      const timeBudget = input.durationMinutes * 60;
      let totalTime = 0;

      for (const targetRole of structureTemplate) {
        const remaining = candidatePool.filter(e => !usedIds.has(e.id));
        if (remaining.length === 0) break;

        const scored = remaining.map(e => ({
          exercise: e,
          score: scoreExercise(
            e, input.goalTag, input.contextTag,
            recentExerciseIds, fatigueState.regionFatigue,
            intensityMode, selectedRegions, targetRole,
            fatigueState.cumulativeFatigue
          )
        }));
        scored.sort((a, b) => b.score - a.score);

        const pick = scored[0];
        const sets = Math.max(1, Math.round(pick.exercise.baseSets * config.setsMultiplier));
        const reps = Math.max(1, Math.round(pick.exercise.baseReps * config.repsMultiplier));
        const estTime = estimateExerciseSeconds(pick.exercise, sets, reps, config.restSeconds);

        if (selected.length >= 2 && totalTime + estTime > timeBudget * 1.2) break;

        selected.push({ ...pick.exercise, role: targetRole });
        selectedRegions.add(pick.exercise.bodyRegion);
        usedIds.add(pick.exercise.id);
        totalTime += estTime;
      }

      const roleLabel: Record<ExerciseRole, string> = {
        activation: "激活",
        primary: "主训练",
        finisher: "收尾恢复",
      };

      let exercisePlan = selected.map(e => {
        const sets = Math.max(1, Math.round(e.baseSets * config.setsMultiplier));
        const reps = Math.max(1, Math.round(e.baseReps * config.repsMultiplier));
        const estimatedSeconds = estimateExerciseSeconds(e, sets, reps, config.restSeconds);
        return { ...e, sets, reps, estimatedSeconds };
      });

      let planTotalTime = exercisePlan.reduce((s, e) => s + e.estimatedSeconds, 0);

      if (planTotalTime < timeBudget * 0.8 && exercisePlan.length > 0) {
        const deficit = timeBudget - planTotalTime;
        const primaryExercises = exercisePlan.filter(e => e.role === "primary");
        const scalable = primaryExercises.length > 0 ? primaryExercises : exercisePlan;

        let remaining = deficit;
        for (const ex of scalable) {
          if (remaining <= 0) break;
          const originalSets = ex.sets;
          const maxAddSets = Math.min(3, Math.ceil(remaining / (estimateExerciseSeconds(ex, 1, ex.reps, config.restSeconds))));
          const addSets = Math.max(1, maxAddSets);
          ex.sets = originalSets + addSets;
          ex.estimatedSeconds = estimateExerciseSeconds(ex, ex.sets, ex.reps, config.restSeconds);
          const gained = ex.estimatedSeconds - estimateExerciseSeconds(ex, originalSets, ex.reps, config.restSeconds);
          remaining -= gained;
        }

        planTotalTime = exercisePlan.reduce((s, e) => s + e.estimatedSeconds, 0);

        if (planTotalTime < timeBudget * 0.7) {
          const stillNeeded = timeBudget - planTotalTime;
          const availableExtra = candidatePool.filter(e => !usedIds.has(e.id));
          if (availableExtra.length > 0) {
            const scored = availableExtra.map(e => ({
              exercise: e,
              score: scoreExercise(
                e, input.goalTag, input.contextTag,
                recentExerciseIds, fatigueState.regionFatigue,
                intensityMode, selectedRegions, "primary" as ExerciseRole,
                fatigueState.cumulativeFatigue
              )
            }));
            scored.sort((a, b) => b.score - a.score);

            let extraTime = 0;
            for (const s of scored) {
              if (extraTime >= stillNeeded) break;
              const sets = Math.max(1, Math.round(s.exercise.baseSets * config.setsMultiplier));
              const reps = Math.max(1, Math.round(s.exercise.baseReps * config.repsMultiplier));
              const est = estimateExerciseSeconds(s.exercise, sets, reps, config.restSeconds);
              const insertIdx = exercisePlan.length - 1;
              exercisePlan.splice(insertIdx, 0, { ...s.exercise, role: "primary" as ExerciseRole, sets, reps, estimatedSeconds: est });
              usedIds.add(s.exercise.id);
              extraTime += est;
            }
          }
        }
      }

      if (planTotalTime > timeBudget * 1.3 && exercisePlan.length > 0) {
        for (const ex of exercisePlan) {
          if (ex.sets > 2 && ex.role === "primary") {
            ex.sets = Math.max(2, ex.sets - 1);
            ex.estimatedSeconds = estimateExerciseSeconds(ex, ex.sets, ex.reps, config.restSeconds);
          }
        }
      }

      const result = exercisePlan.map(e => {
        const s = scoreExercise(
          e, input.goalTag, input.contextTag,
          recentExerciseIds, fatigueState.regionFatigue,
          intensityMode, selectedRegions, e.role,
          fatigueState.cumulativeFatigue
        );
        return {
          ...e,
          score: Math.round(s * 100) / 100,
          roleLabel: roleLabel[e.role],
        };
      });

      const responseExtra: any = {};
      if (fatigueState.shouldAutoRecover) {
        responseExtra.fatigueWarning = fatigueState.cumulativeFatigue > 35
          ? "身体累积疲劳较高，系统已自动切换为恢复模式"
          : "近期训练较密集，系统已适当降低强度";
        responseExtra.adjustedIntensity = intensityMode;
      }
      
      res.json({ exercises: result, ...responseExtra });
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
      const user = await storage.getUser(1);
      const recentExerciseIds = user?.recentExerciseIds || [];

      const pool = allExercises.filter(e =>
        !excluded.has(e.id) &&
        (e.goalTags.includes(goalTag) || e.goalTags.includes("通用") || e.contextTags.includes(contextTag))
      );
      const fallback = allExercises.filter(e => !excluded.has(e.id));
      let candidates = pool.length > 0 ? pool : fallback;

      candidates = candidates.filter(e => !recentExerciseIds.includes(e.id));
      if (candidates.length === 0) {
        candidates = pool.length > 0 ? pool : fallback;
      }

      if (candidates.length === 0) {
        return res.json(null);
      }

      const scored = candidates.map(e => {
        let s = 0;
        if (e.goalTags.includes(goalTag)) s += 0.4;
        if (e.contextTags.includes(contextTag)) s += 0.2;
        if (!recentExerciseIds.includes(e.id)) s += 0.3;
        s += Math.random() * 0.1;
        return { exercise: e, score: s };
      });
      scored.sort((a, b) => b.score - a.score);

      const pick = scored[0].exercise;
      const sets = Math.max(1, Math.round(pick.baseSets * config.setsMultiplier));
      const reps = Math.max(1, Math.round(pick.baseReps * config.repsMultiplier));
      const estimatedSeconds = estimateExerciseSeconds(pick, sets, reps, config.restSeconds);
      const role = deriveExerciseRole(pick);
      const roleLabel: Record<ExerciseRole, string> = { activation: "激活", primary: "主训练", finisher: "收尾恢复" };
      res.json({ ...pick, sets, reps, estimatedSeconds, score: 0.5, role, roleLabel: roleLabel[role] });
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

  app.get("/api/weekly-trend", async (_req, res) => {
    try {
      const history = await storage.getWorkoutHistory(1);
      const now = new Date();
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 7);
      const weekSessions = history.filter(h => new Date(h.completedAt) >= weekAgo);

      const regionMinutes: Record<string, number> = { upper_body: 0, lower_body: 0, core: 0, full_body: 0 };
      const typeCounts: Record<string, number> = {};
      let totalMinutes = 0;
      let totalSessions = weekSessions.length;

      const dailyData: Record<string, { minutes: number; sessions: number }> = {};
      for (let d = 6; d >= 0; d--) {
        const date = new Date(now);
        date.setDate(date.getDate() - d);
        const key = date.toISOString().slice(0, 10);
        dailyData[key] = { minutes: 0, sessions: 0 };
      }

      for (const s of weekSessions) {
        totalMinutes += s.durationMinutes;
        const dayKey = new Date(s.completedAt).toISOString().slice(0, 10);
        if (dailyData[dayKey]) {
          dailyData[dayKey].minutes += s.durationMinutes;
          dailyData[dayKey].sessions += 1;
        }

        const regions = s.musclesTrained || [];
        const perRegionShare = s.durationMinutes / Math.max(regions.length, 1);
        regions.forEach((r: string) => {
          if (regionMinutes[r] !== undefined) regionMinutes[r] += perRegionShare;
        });

        (s.trainingTypes || []).forEach((t: string) => {
          typeCounts[t] = (typeCounts[t] || 0) + 1;
        });
      }

      const totalRegionMinutes = Object.values(regionMinutes).reduce((a, b) => a + b, 0) || 1;
      const regionPercentages: Record<string, number> = {};
      Object.entries(regionMinutes).forEach(([k, v]) => {
        regionPercentages[k] = Math.round((v / totalRegionMinutes) * 100);
      });

      const regionLabels: Record<string, string> = {
        upper_body: "上肢", lower_body: "下肢", core: "核心", full_body: "全身"
      };

      const imbalances: string[] = [];
      const recommendations: string[] = [];

      Object.entries(regionPercentages).forEach(([region, pct]) => {
        if (pct < 10 && totalSessions >= 3) {
          imbalances.push(`${regionLabels[region] || region}训练不足（仅${pct}%）`);
          recommendations.push(`建议增加${regionLabels[region] || region}训练，补强薄弱环节`);
        }
        if (pct > 50 && totalSessions >= 3) {
          imbalances.push(`${regionLabels[region] || region}训练偏重（${pct}%）`);
          recommendations.push(`${regionLabels[region] || region}已充分训练，可以分配更多时间给其他部位`);
        }
      });

      const typeTotal = Object.values(typeCounts).reduce((a, b) => a + b, 0) || 1;
      const stretchPct = ((typeCounts["stretch"] || 0) + (typeCounts["yoga"] || 0)) / typeTotal * 100;
      const strengthPct = ((typeCounts["strength"] || 0)) / typeTotal * 100;
      
      if (stretchPct < 15 && totalSessions >= 3) {
        recommendations.push("拉伸和柔韧性训练不足，建议增加拉伸类动作");
      }
      if (strengthPct < 15 && totalSessions >= 5) {
        recommendations.push("力量训练比例偏低，建议适当增加无氧训练");
      }

      const activeDays = Object.values(dailyData).filter(d => d.sessions > 0).length;
      if (activeDays <= 2 && totalSessions > 0) {
        recommendations.push("训练天数较少，建议分散到更多天，每次时间可以短一些");
      }

      const user = await storage.getUser(1);
      const fatigueState = computeFatigueState(
        user?.recentBodyRegions || [],
        user?.recentExerciseIds || [],
        history
      );

      res.json({
        totalSessions,
        totalMinutes: Math.round(totalMinutes),
        activeDays,
        regionPercentages,
        typeDistribution: Object.entries(typeCounts).map(([type, count]) => ({
          type,
          count,
          percentage: Math.round((count / typeTotal) * 100)
        })),
        dailyData: Object.entries(dailyData).map(([date, data]) => ({
          date,
          ...data,
        })),
        imbalances,
        recommendations,
        fatigueLevel: Math.min(100, Math.round(fatigueState.cumulativeFatigue * 2)),
        fatigueStatus: fatigueState.shouldAutoRecover ? "high" : fatigueState.cumulativeFatigue > 15 ? "moderate" : "low",
      });
    } catch (err) {
      console.error("Weekly trend error:", err);
      res.status(500).json({ message: "Internal server error" });
    }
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
