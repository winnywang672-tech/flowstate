import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkoutStore } from "@/store/workout-store";
import { useCompleteWorkout, useRerollExercise } from "@/hooks/use-workouts";
import { Play, Pause, Volume2, VolumeX, FastForward, CheckCircle2, ChevronRight, Dumbbell, Activity, Link as LinkIcon, RefreshCw, Tag, Zap } from "lucide-react";

export default function WorkoutSession() {
  const [, setLocation] = useLocation();
  const { generatedExercises, goalTag, contextTag, durationMinutes, clearWorkout, replaceExercise } = useWorkoutStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  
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

  if (!generatedExercises.length) return null;

  const activeExercise = generatedExercises[currentIndex];
  const isLast = currentIndex === generatedExercises.length - 1;

  const handleNext = async () => {
    if (isLast) {
      await completeWorkout({
        goalTag,
        contextTag,
        durationMinutes,
        musclesTrained: [...new Set(generatedExercises.map(e => e.bodyRegion))],
        exerciseNames: generatedExercises.map(e => e.name),
        trainingTypes: generatedExercises.map(e => e.category),
        exerciseCount: generatedExercises.length
      });
      setLocation("/complete");
    } else {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handleReroll = async () => {
    try {
      const newExercise = await rerollExercise({
        excludeIds: generatedExercises.map(e => e.id),
        goalTag,
        contextTag,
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

  const categoryLabel: Record<string, string> = {
    strength: "力量",
    cardio: "有氧",
    stretch: "拉伸",
    yoga: "瑜伽",
    rehab: "康复",
    sport: "专项",
  };

  const regionLabel: Record<string, string> = {
    lower_body: "下肢",
    upper_body: "上肢",
    core: "核心",
    full_body: "全身",
  };

  const difficultyLabel: Record<string, string> = {
    beginner: "入门",
    intermediate: "进阶",
    advanced: "挑战",
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="sticky top-0 z-50 glass px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <div className="flex-1 bg-secondary rounded-full h-2 overflow-hidden">
            <motion.div 
              className="h-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${((currentIndex + 1) / generatedExercises.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <span className="text-sm font-bold font-display tracking-widest text-muted-foreground">
            {currentIndex + 1} / {generatedExercises.length}
          </span>
        </div>
      </div>

      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-8 flex flex-col gap-8 pb-32">
        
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
                  <FastForward className="w-4 h-4" />
                  {speed}x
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
            <h1 data-testid="text-exercise-name" className="text-3xl md:text-4xl font-display font-bold">{activeExercise.name}</h1>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                <Tag className="w-3 h-3" /> {categoryLabel[activeExercise.category] || activeExercise.category}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                <Zap className="w-3 h-3" /> {regionLabel[activeExercise.bodyRegion] || activeExercise.bodyRegion}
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
          <div className="flex gap-4">
            <div className="bg-secondary px-6 py-3 rounded-2xl text-center">
              <span className="block text-sm text-muted-foreground font-medium mb-1">组数</span>
              <span data-testid="text-sets" className="text-2xl font-display font-bold">{activeExercise.sets}</span>
            </div>
            <div className="bg-secondary px-6 py-3 rounded-2xl text-center">
              <span className="block text-sm text-muted-foreground font-medium mb-1">{activeExercise.durationTypeTag === "time_based" ? "秒" : "次数"}</span>
              <span data-testid="text-reps" className="text-2xl font-display font-bold">{activeExercise.reps}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div className="bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30 p-6 rounded-3xl">
            <div className="flex items-center gap-2 mb-3 text-blue-600 dark:text-blue-400">
              <Dumbbell className="w-5 h-5" />
              <h3 className="font-bold">肌肉激活</h3>
            </div>
            <p className="text-foreground font-medium mb-1">主要: <span className="text-muted-foreground">{activeExercise.primaryMuscles}</span></p>
            <p className="text-foreground font-medium">辅助: <span className="text-muted-foreground">{activeExercise.secondaryMuscles}</span></p>
          </div>

          <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 p-6 rounded-3xl">
            <div className="flex items-center gap-2 mb-3 text-emerald-600 dark:text-emerald-400">
              <Activity className="w-5 h-5" />
              <h3 className="font-bold">功能收益</h3>
            </div>
            <p className="text-muted-foreground leading-relaxed">{activeExercise.benefits}</p>
          </div>

          <div className="bg-orange-50/50 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30 p-6 rounded-3xl md:col-span-2">
            <div className="flex items-center gap-2 mb-3 text-orange-600 dark:text-orange-400">
              <LinkIcon className="w-5 h-5" />
              <h3 className="font-bold">生活连接</h3>
            </div>
            <p className="text-lg font-medium leading-relaxed text-foreground/80">{activeExercise.lifeConnection}</p>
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
