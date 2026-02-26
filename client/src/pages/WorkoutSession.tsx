import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkoutStore } from "@/store/workout-store";
import { useCompleteWorkout, useRerollExercise, useRelatedExercises } from "@/hooks/use-workouts";
import { 
  Play, Pause, Volume2, VolumeX, FastForward, CheckCircle2, ChevronRight, 
  Dumbbell, Activity, Link as LinkIcon, RefreshCw, Tag, Zap, 
  Brain, Heart, Shield, Flame, Clock, BarChart3, ArrowRight, ArrowLeft, X
} from "lucide-react";

const categoryLabel: Record<string, string> = {
  strength: "力量", cardio: "有氧", stretch: "拉伸", yoga: "瑜伽", rehab: "康复", sport: "专项",
};
const regionLabel: Record<string, string> = {
  lower_body: "下肢", upper_body: "上肢", core: "核心", full_body: "全身",
};
const difficultyLabel: Record<string, string> = {
  beginner: "入门", intermediate: "进阶", advanced: "挑战",
};
const patternLabel: Record<string, string> = {
  push: "推", pull: "拉", squat: "蹲", hinge: "髋铰链", rotate: "旋转", stabilize: "稳定", gait: "步态",
};
const intensityLabel: Record<string, { label: string; color: string }> = {
  R1: { label: "轻柔恢复", color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-300" },
  R2: { label: "中等训练", color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300" },
  R3: { label: "强化挑战", color: "text-orange-600 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-300" },
};

export default function WorkoutSession() {
  const [, setLocation] = useLocation();
  const { generatedExercises, goalTag, contextTag, durationMinutes, intensityMode, clearWorkout, replaceExercise } = useWorkoutStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showRelated, setShowRelated] = useState(false);
  
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const { mutateAsync: completeWorkout, isPending } = useCompleteWorkout();
  const { mutateAsync: rerollExercise, isPending: isRerolling } = useRerollExercise();

  useEffect(() => {
    if (!generatedExercises.length) {
      setLocation("/");
    }
  }, [generatedExercises, setLocation]);

  const activeExercise = generatedExercises[currentIndex];
  const { data: relatedExercises } = useRelatedExercises(activeExercise?.id || null);

  if (!generatedExercises.length || !activeExercise) return null;

  const isLast = currentIndex === generatedExercises.length - 1;
  const intInfo = intensityLabel[intensityMode] || intensityLabel.R2;

  const handleNext = async () => {
    if (isLast) {
      const totalSets = generatedExercises.reduce((s, e) => s + e.sets, 0);
      await completeWorkout({
        goalTag,
        contextTag,
        durationMinutes,
        intensityLevel: intensityMode,
        totalSets,
        musclesTrained: [...new Set(generatedExercises.map(e => e.bodyRegion))],
        exerciseNames: generatedExercises.map(e => e.name),
        trainingTypes: generatedExercises.map(e => e.category),
        exerciseCount: generatedExercises.length,
        exerciseData: generatedExercises.map(e => ({
          id: e.id,
          name: e.name,
          category: e.category,
          bodyRegion: e.bodyRegion,
          difficulty: e.difficulty,
          primaryMuscles: e.primaryMuscles,
          secondaryMuscles: e.secondaryMuscles,
          benefits: e.benefits,
          lifeConnection: e.lifeConnection,
          movementPattern: e.movementPattern,
          intensityScore: e.intensityScore,
          sets: e.sets,
          reps: e.reps,
          durationTypeTag: e.durationTypeTag,
        })),
      });
      setLocation("/complete");
    } else {
      setCurrentIndex(prev => prev + 1);
      setShowRelated(false);
    }
  };

  const handleReroll = async () => {
    try {
      const newExercise = await rerollExercise({
        excludeIds: generatedExercises.map(e => e.id),
        goalTag,
        contextTag,
        intensityMode,
      });
      if (newExercise) {
        replaceExercise(currentIndex, newExercise);
      }
    } catch (err) {
      console.error("Reroll failed:", err);
    }
  };

  const cycleSpeed = () => {
    setSpeed(s => s === 1 ? 1.25 : s === 1.25 ? 0.75 : 1);
  };

  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const handleExit = () => {
    setShowExitConfirm(true);
  };

  const confirmExit = () => {
    setShowExitConfirm(false);
    setLocation("/wizard");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {showExitConfirm && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full shadow-xl"
          >
            <h3 className="text-lg font-bold mb-2">退出训练?</h3>
            <p className="text-sm text-muted-foreground mb-6">当前训练进度将不会保存</p>
            <div className="flex gap-3">
              <button
                data-testid="button-cancel-exit"
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 py-3 rounded-xl font-bold bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
              >
                继续训练
              </button>
              <button
                data-testid="button-confirm-exit"
                onClick={confirmExit}
                className="flex-1 py-3 rounded-xl font-bold bg-destructive text-destructive-foreground hover:bg-destructive/80 transition-colors"
              >
                退出
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <div className="sticky top-0 z-50 glass px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <button
            data-testid="button-exit-session"
            onClick={handleExit}
            className="p-2 rounded-full hover:bg-secondary/80 transition-colors flex-shrink-0"
          >
            <ArrowLeft className="w-5 h-5 text-muted-foreground" />
          </button>
          <div className="flex-1 bg-secondary rounded-full h-2 overflow-hidden">
            <motion.div 
              className="h-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${((currentIndex + 1) / generatedExercises.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <span className={`text-xs font-bold px-2 py-1 rounded-full ${intInfo.color}`}>
            {intensityMode}
          </span>
          <span className="text-sm font-bold font-display tracking-widest text-muted-foreground">
            {currentIndex + 1} / {generatedExercises.length}
          </span>
        </div>
      </div>

      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-8 flex flex-col gap-6 pb-32">
        
        <AnimatePresence mode="wait">
          <motion.div 
            key={activeExercise.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full aspect-video bg-zinc-100 dark:bg-zinc-800 rounded-3xl relative overflow-hidden flex items-center justify-center border border-border"
          >
            <div className="absolute inset-0 flex items-center justify-center text-zinc-300 dark:text-zinc-600">
              <Play className="w-24 h-24" />
            </div>
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between bg-black/40 backdrop-blur-md rounded-2xl p-2 px-4 text-white">
              <button data-testid="button-play-pause" onClick={() => setIsPlaying(!isPlaying)} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
              <div className="flex items-center gap-2">
                <button data-testid="button-speed" onClick={cycleSpeed} className="px-3 py-1 font-mono text-sm font-bold hover:bg-white/20 rounded-full transition-colors flex items-center gap-1">
                  <FastForward className="w-4 h-4" /> {speed}x
                </button>
                <div className="w-px h-4 bg-white/20" />
                <button data-testid="button-sound" onClick={() => setSoundEnabled(!soundEnabled)} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                  {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              {(activeExercise as any).roleLabel && (
                <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                  (activeExercise as any).roleLabel === "激活" ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300" :
                  (activeExercise as any).roleLabel === "收尾恢复" ? "bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300" :
                  "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
                }`} data-testid="text-exercise-role">
                  {(activeExercise as any).roleLabel}
                </span>
              )}
            </div>
            <h1 data-testid="text-exercise-name" className="text-3xl md:text-4xl font-display font-bold">{activeExercise.name}</h1>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                <Tag className="w-3 h-3" /> {categoryLabel[activeExercise.category] || activeExercise.category}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                <Zap className="w-3 h-3" /> {regionLabel[activeExercise.bodyRegion] || activeExercise.bodyRegion}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">
                {patternLabel[activeExercise.movementPattern] || activeExercise.movementPattern}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300">
                {difficultyLabel[activeExercise.difficulty] || activeExercise.difficulty}
              </span>
              {activeExercise.equipment !== "none" && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                  <Dumbbell className="w-3 h-3" /> {activeExercise.equipment}
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-3">
            <div className="bg-secondary px-5 py-3 rounded-2xl text-center">
              <span className="block text-xs text-muted-foreground font-medium mb-1">组数</span>
              <span data-testid="text-sets" className="text-2xl font-display font-bold">{activeExercise.sets}</span>
            </div>
            <div className="bg-secondary px-5 py-3 rounded-2xl text-center">
              <span className="block text-xs text-muted-foreground font-medium mb-1">{activeExercise.durationTypeTag === "time_based" ? "秒" : "次数"}</span>
              <span data-testid="text-reps" className="text-2xl font-display font-bold">{activeExercise.reps}</span>
            </div>
            <div className="bg-secondary px-5 py-3 rounded-2xl text-center">
              <span className="block text-xs text-muted-foreground font-medium mb-1">预估</span>
              <span className="text-2xl font-display font-bold">{Math.round((activeExercise.estimatedSeconds || 0) / 60)}<span className="text-sm">分</span></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className={`w-3 h-6 rounded-sm transition-colors ${
                  i < (activeExercise.intensityScore || 5)
                    ? i < 3 ? "bg-emerald-400" : i < 6 ? "bg-yellow-400" : i < 8 ? "bg-orange-400" : "bg-red-400"
                    : "bg-secondary"
                }`}
              />
            ))}
          </div>
          <span className="text-sm text-muted-foreground">强度 {activeExercise.intensityScore}/10</span>
          <span className="text-sm text-muted-foreground ml-2">疲劳指数 {activeExercise.fatigueImpact}/5</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30 p-5 rounded-3xl">
            <div className="flex items-center gap-2 mb-3 text-blue-600 dark:text-blue-400">
              <Dumbbell className="w-5 h-5" />
              <h3 className="font-bold text-sm">L1 · 结构层 — 肌肉激活</h3>
            </div>
            <p className="text-foreground font-medium text-sm mb-1">主要: <span className="text-muted-foreground">{activeExercise.primaryMuscles}</span></p>
            <p className="text-foreground font-medium text-sm mb-1">辅助: <span className="text-muted-foreground">{activeExercise.secondaryMuscles}</span></p>
            <p className="text-foreground font-medium text-sm">动作模式: <span className="text-muted-foreground">{patternLabel[activeExercise.movementPattern] || activeExercise.movementPattern}</span></p>
          </div>

          <div className="bg-orange-50/50 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30 p-5 rounded-3xl">
            <div className="flex items-center gap-2 mb-3 text-orange-600 dark:text-orange-400">
              <Flame className="w-5 h-5" />
              <h3 className="font-bold text-sm">L2 · 强度层 — 负荷参数</h3>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-2xl font-display font-bold">{activeExercise.sets}</p>
                <p className="text-xs text-muted-foreground">组数</p>
              </div>
              <div>
                <p className="text-2xl font-display font-bold">{activeExercise.reps}</p>
                <p className="text-xs text-muted-foreground">{activeExercise.durationTypeTag === "time_based" ? "秒/组" : "次/组"}</p>
              </div>
              <div>
                <p className="text-2xl font-display font-bold">{intensityMode === "R1" ? 60 : intensityMode === "R3" ? 30 : 45}</p>
                <p className="text-xs text-muted-foreground">休息秒</p>
              </div>
            </div>
          </div>

          <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 p-5 rounded-3xl">
            <div className="flex items-center gap-2 mb-3 text-emerald-600 dark:text-emerald-400">
              <Brain className="w-5 h-5" />
              <h3 className="font-bold text-sm">L3 · 生理机制层</h3>
            </div>
            <p className="text-muted-foreground leading-relaxed text-sm">{activeExercise.benefits}</p>
          </div>

          <div className="bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/30 p-5 rounded-3xl">
            <div className="flex items-center gap-2 mb-3 text-violet-600 dark:text-violet-400">
              <Heart className="w-5 h-5" />
              <h3 className="font-bold text-sm">L4 · 生活连接层</h3>
            </div>
            <p className="text-foreground/80 leading-relaxed text-sm font-medium">{activeExercise.lifeConnection}</p>
          </div>
        </div>

        <div className="bg-card border border-border p-5 rounded-3xl">
          <button
            data-testid="button-toggle-related"
            onClick={() => setShowRelated(!showRelated)}
            className="flex items-center justify-between w-full"
          >
            <div className="flex items-center gap-2 text-primary">
              <LinkIcon className="w-5 h-5" />
              <h3 className="font-bold text-sm">L5 · 补偿建议 — 关联动作</h3>
            </div>
            <ChevronRight className={`w-5 h-5 text-muted-foreground transition-transform ${showRelated ? "rotate-90" : ""}`} />
          </button>
          
          <AnimatePresence>
            {showRelated && relatedExercises && relatedExercises.length > 0 && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-4 space-y-2">
                  {relatedExercises.slice(0, 4).map((re: any) => (
                    <div key={re.id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-xl" data-testid={`related-${re.id}`}>
                      <div>
                        <p className="font-bold text-sm">{re.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {categoryLabel[re.category]} · {regionLabel[re.bodyRegion]} · {patternLabel[re.movementPattern] || re.movementPattern}
                        </p>
                      </div>
                      <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary font-bold">
                        {re.difficulty === "beginner" ? "入门" : re.difficulty === "intermediate" ? "进阶" : "挑战"}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="bg-card border border-border p-5 rounded-3xl">
          <div className="flex items-center gap-2 mb-3 text-muted-foreground">
            <BarChart3 className="w-5 h-5" />
            <h3 className="font-bold text-sm">L6 · 训练结构 — 当前方案概览</h3>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {generatedExercises.map((e, i) => (
              <div
                key={e.id}
                className={`flex-shrink-0 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-default ${
                  i === currentIndex
                    ? "bg-primary text-primary-foreground scale-105"
                    : i < currentIndex
                    ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
                    : "bg-secondary text-muted-foreground"
                }`}
              >
                {i < currentIndex && <CheckCircle2 className="w-3 h-3 inline mr-1" />}
                {(e as any).roleLabel && <span className="text-[9px] opacity-60 mr-1">[{(e as any).roleLabel}]</span>}
                {e.name.slice(0, 6)}
              </div>
            ))}
          </div>
        </div>

      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background/90 to-transparent flex flex-col gap-2">
        <div className="max-w-4xl mx-auto w-full flex gap-3">
          <button 
            data-testid="button-reroll"
            onClick={handleReroll}
            disabled={isRerolling}
            className="flex items-center justify-center gap-2 px-6 py-5 bg-secondary text-secondary-foreground rounded-2xl font-bold text-lg hover:bg-secondary/80 transition-all duration-300 disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${isRerolling ? "animate-spin" : ""}`} />
            换一个
          </button>
          <button 
            data-testid="button-next"
            disabled={isPending}
            onClick={handleNext}
            className="flex-1 bg-primary text-primary-foreground py-5 rounded-2xl font-bold text-xl shadow-xl shadow-primary/20 hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70 disabled:transform-none"
          >
            {isPending ? (
              "保存中..."
            ) : isLast ? (
              <>完成锻炼 <CheckCircle2 className="w-6 h-6" /></>
            ) : (
              <>下一个动作 <ChevronRight className="w-6 h-6" /></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
