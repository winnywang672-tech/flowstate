import { useEffect } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useUser } from "@/hooks/use-user";
import { useWorkoutStore } from "@/store/workout-store";
import { Trophy, ArrowRight, Flame } from "lucide-react";

export default function WorkoutComplete() {
  const { data: user } = useUser();
  const { clearWorkout } = useWorkoutStore();

  useEffect(() => {
    // Cleanup store when leaving
    return () => clearWorkout();
  }, [clearWorkout]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", bounce: 0.5 }}
        className="w-24 h-24 bg-primary text-primary-foreground rounded-full flex items-center justify-center mb-8 shadow-2xl shadow-primary/30"
      >
        <Trophy className="w-12 h-12" />
      </motion.div>

      <motion.h1 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="text-5xl font-display font-bold text-center mb-4"
      >
        Session Complete
      </motion.h1>

      <motion.p 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-xl text-muted-foreground text-center max-w-md mb-12"
      >
        You showed up. You did the work. Your body is ready for what's next.
      </motion.p>

      {user && (
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex items-center gap-4 bg-orange-50 border border-orange-100 px-8 py-4 rounded-3xl mb-12"
        >
          <Flame className="w-8 h-8 text-orange-500" />
          <div>
            <p className="text-sm font-bold text-orange-600 uppercase tracking-wider">Current Streak</p>
            <p className="text-3xl font-display font-bold text-orange-950">{user.currentStreak} Days</p>
          </div>
        </motion.div>
      )}

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4 }}
      >
        <Link 
          href="/"
          className="inline-flex items-center gap-2 bg-secondary text-foreground px-8 py-4 rounded-2xl font-bold hover:bg-secondary/80 transition-colors"
        >
          Back to Dashboard <ArrowRight className="w-5 h-5" />
        </Link>
      </motion.div>
    </div>
  );
}
