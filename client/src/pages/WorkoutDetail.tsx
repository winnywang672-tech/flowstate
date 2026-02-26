import { useRoute, Link } from "wouter";
import { useWorkoutDetail } from "@/hooks/use-workouts";
import { motion } from "framer-motion";
import { 
  ArrowLeft, Clock, Dumbbell, Activity, Flame, Brain, Heart, 
  CheckCircle2, Tag, Zap, BarChart3
} from "lucide-react";

const categoryLabel: Record<string, string> = {
  strength: "力量", cardio: "有氧", stretch: "拉伸", yoga: "瑜伽", rehab: "康复", sport: "专项",
};
const regionLabel: Record<string, string> = {
  lower_body: "下肢", upper_body: "上肢", core: "核心", full_body: "全身",
};
const regionColor: Record<string, string> = {
  lower_body: "bg-green-400", upper_body: "bg-blue-400", core: "bg-orange-400", full_body: "bg-violet-400",
};
const intensityInfo: Record<string, { label: string; color: string }> = {
  R1: { label: "轻柔恢复", color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-300" },
  R2: { label: "中等训练", color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300" },
  R3: { label: "强化挑战", color: "text-orange-600 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-300" },
};

export default function WorkoutDetail() {
  const [, params] = useRoute("/history/:id");
  const workoutId = params?.id ? Number(params.id) : null;
  const { data: workout, isLoading } = useWorkoutDetail(workoutId);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!workout) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-muted-foreground">训练记录未找到</p>
        <Link href="/" className="text-primary font-bold">返回首页</Link>
      </div>
    );
  }

  const exercises = workout.exerciseData || [];
  const intInfo = intensityInfo[workout.intensityLevel] || intensityInfo.R2;
  const muscleDistribution = workout.muscleDistribution || {};

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-50 glass px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-secondary transition-colors" data-testid="button-back-home">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="font-display font-bold text-lg">训练详情</h1>
        </div>
      </div>

      <div className="max-w-4xl mx-auto w-full px-4 py-8 flex flex-col gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-2">
            <h2 className="text-3xl font-display font-bold" data-testid="text-workout-goal">{workout.goalTag}</h2>
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${intInfo.color}`}>
              {workout.intensityLevel} · {intInfo.label}
            </span>
          </div>
          <p className="text-muted-foreground">
            {new Date(workout.completedAt).toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" })}
            {" · "}{workout.contextTag}
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-card border border-border rounded-2xl p-5 text-center">
            <Clock className="w-5 h-5 text-primary mx-auto mb-2" />
            <p className="text-3xl font-display font-bold" data-testid="text-detail-duration">{workout.durationMinutes}</p>
            <p className="text-xs text-muted-foreground">分钟</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            className="bg-card border border-border rounded-2xl p-5 text-center">
            <Activity className="w-5 h-5 text-blue-500 mx-auto mb-2" />
            <p className="text-3xl font-display font-bold">{exercises.length}</p>
            <p className="text-xs text-muted-foreground">动作</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-card border border-border rounded-2xl p-5 text-center">
            <BarChart3 className="w-5 h-5 text-orange-500 mx-auto mb-2" />
            <p className="text-3xl font-display font-bold">{workout.totalSets || 0}</p>
            <p className="text-xs text-muted-foreground">总组数</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
            className="bg-card border border-border rounded-2xl p-5 text-center">
            <Dumbbell className="w-5 h-5 text-violet-500 mx-auto mb-2" />
            <p className="text-3xl font-display font-bold">{Object.keys(muscleDistribution).length}</p>
            <p className="text-xs text-muted-foreground">肌群</p>
          </motion.div>
        </div>

        {Object.keys(muscleDistribution).length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="bg-card border border-border rounded-2xl p-5">
            <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-500" /> 肌群分布
            </h3>
            <div className="space-y-3">
              {Object.entries(muscleDistribution).map(([region, pct]) => (
                <div key={region}>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-medium">{regionLabel[region] || region}</span>
                    <span className="text-sm text-muted-foreground">{pct}%</span>
                  </div>
                  <div className="w-full h-3 bg-secondary rounded-full overflow-hidden">
                    <motion.div 
                      className={`h-full rounded-full ${regionColor[region] || "bg-primary"}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        <div className="space-y-4">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-green-500" /> 完成的动作 ({exercises.length})
          </h3>
          {exercises.map((e: any, i: number) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.08 }}
              className="bg-card border border-border rounded-2xl p-5"
              data-testid={`detail-exercise-${i}`}
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-display font-bold text-sm">
                    {i + 1}
                  </div>
                  <div>
                    <h4 className="font-bold">{e.name}</h4>
                    <div className="flex gap-2 mt-1">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold">
                        {categoryLabel[e.category] || e.category}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 font-bold">
                        {regionLabel[e.bodyRegion] || e.bodyRegion}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold">{e.sets}组 × {e.reps}{e.durationTypeTag === "time_based" ? "秒" : "次"}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-blue-50/50 dark:bg-blue-950/20 p-3 rounded-xl">
                  <div className="flex items-center gap-1 mb-1 text-blue-600 dark:text-blue-400">
                    <Dumbbell className="w-3 h-3" />
                    <span className="text-xs font-bold">肌肉激活</span>
                  </div>
                  <p className="text-xs text-muted-foreground">主要: {e.primaryMuscles}</p>
                  <p className="text-xs text-muted-foreground">辅助: {e.secondaryMuscles}</p>
                </div>
                <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-3 rounded-xl">
                  <div className="flex items-center gap-1 mb-1 text-emerald-600 dark:text-emerald-400">
                    <Brain className="w-3 h-3" />
                    <span className="text-xs font-bold">生理机制</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{e.benefits}</p>
                </div>
              </div>

              {e.lifeConnection && (
                <div className="mt-3 bg-violet-50/50 dark:bg-violet-950/20 p-3 rounded-xl">
                  <div className="flex items-center gap-1 mb-1 text-violet-600 dark:text-violet-400">
                    <Heart className="w-3 h-3" />
                    <span className="text-xs font-bold">生活连接</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{e.lifeConnection}</p>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
