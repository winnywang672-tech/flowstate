import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkoutStore } from "@/store/workout-store";
import { useCompleteWorkout } from "@/hooks/use-workouts";
import { Play, Pause, Volume2, VolumeX, FastForward, CheckCircle2, ChevronRight, BrainCircuit, Dumbbell, Activity, Link as LinkIcon } from "lucide-react";

export default function WorkoutSession() {
  const [, setLocation] = useLocation();
  const { generatedExercises, goalTag, contextTag, durationMinutes, clearWorkout } = useWorkoutStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const { mutateAsync: completeWorkout, isPending } = useCompleteWorkout();

  // Redirect if no workout loaded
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
        musclesTrained: generatedExercises.map(e => e.primaryMuscles),
        exerciseCount: generatedExercises.length
      });
      setLocation("/complete");
    } else {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handleSkip = () => {
    // Skip current exercise and move forward (simulating "re-drawing" by showing next)
    if (!isLast) {
      setCurrentIndex(prev => prev + 1);
    } else {
      handleNext();
    }
  };

  const cycleSpeed = () => {
    setSpeed(s => s === 1 ? 1.25 : s === 1.25 ? 0.75 : 1);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Header & Progress */}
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
        
        {/* Main Video/Media Area */}
        <AnimatePresence mode="wait">
          <motion.div 
            key={activeExercise.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full aspect-video bg-zinc-100 rounded-3xl relative overflow-hidden flex items-center justify-center border border-border"
          >
            {/* Fallback mock video area */}
            <div className="absolute inset-0 flex items-center justify-center text-zinc-300">
              <Play className="w-24 h-24" />
            </div>

            {/* Video Controls Overlay */}
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between bg-black/40 backdrop-blur-md rounded-2xl p-2 px-4 text-white">
              <button onClick={() => setIsPlaying(!isPlaying)} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
              
              <div className="flex items-center gap-2">
                <button onClick={cycleSpeed} className="px-3 py-1 font-mono text-sm font-bold hover:bg-white/20 rounded-full transition-colors flex items-center gap-1">
                  <FastForward className="w-4 h-4" />
                  {speed}x
                </button>
                <div className="w-px h-4 bg-white/20" />
                <button onClick={() => setSoundEnabled(!soundEnabled)} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                  {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Title and Reps */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-display font-bold">{activeExercise.name}</h1>
          </div>
          <div className="flex gap-4">
            <div className="bg-secondary px-6 py-3 rounded-2xl text-center">
              <span className="block text-sm text-muted-foreground font-medium mb-1">SETS</span>
              <span className="text-2xl font-display font-bold">{activeExercise.sets}</span>
            </div>
            <div className="bg-secondary px-6 py-3 rounded-2xl text-center">
              <span className="block text-sm text-muted-foreground font-medium mb-1">REPS / TIME</span>
              <span className="text-2xl font-display font-bold">{activeExercise.reps}</span>
            </div>
          </div>
        </div>

        {/* Educational Info Layer (The core value prop) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div className="bg-blue-50/50 border border-blue-100 p-6 rounded-3xl">
            <div className="flex items-center gap-2 mb-3 text-blue-600">
              <Dumbbell className="w-5 h-5" />
              <h3 className="font-bold">Muscles Engaged</h3>
            </div>
            <p className="text-foreground font-medium mb-1">Primary: <span className="text-muted-foreground">{activeExercise.primaryMuscles}</span></p>
            <p className="text-foreground font-medium">Secondary: <span className="text-muted-foreground">{activeExercise.secondaryMuscles}</span></p>
          </div>

          <div className="bg-emerald-50/50 border border-emerald-100 p-6 rounded-3xl">
            <div className="flex items-center gap-2 mb-3 text-emerald-600">
              <Activity className="w-5 h-5" />
              <h3 className="font-bold">Functional Benefit</h3>
            </div>
            <p className="text-muted-foreground leading-relaxed">{activeExercise.benefits}</p>
          </div>

          <div className="bg-orange-50/50 border border-orange-100 p-6 rounded-3xl md:col-span-2">
            <div className="flex items-center gap-2 mb-3 text-orange-600">
              <LinkIcon className="w-5 h-5" />
              <h3 className="font-bold">Life Connection</h3>
            </div>
            <p className="text-lg font-medium leading-relaxed text-foreground/80">{activeExercise.lifeConnection}</p>
          </div>
        </div>

      </div>

      {/* Fixed Bottom Action */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background/90 to-transparent flex flex-col gap-2">
        <div className="max-w-4xl mx-auto w-full flex gap-4">
          <button 
            onClick={handleSkip}
            className="flex-1 bg-secondary text-secondary-foreground py-5 rounded-2xl font-bold text-xl hover:bg-secondary/80 transition-all duration-300"
          >
            跳过此动作
          </button>
          <button 
            disabled={isPending}
            onClick={handleNext}
            className="flex-[2] bg-primary text-primary-foreground py-5 rounded-2xl font-bold text-xl shadow-xl shadow-primary/20 hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70 disabled:transform-none"
          >
            {isPending ? (
              "Saving..."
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
