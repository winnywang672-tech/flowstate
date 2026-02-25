import { Link } from "wouter";
import { useUser, useUserHistory } from "@/hooks/use-user";
import { format } from "date-fns";
import { ArrowRight, Flame, Trophy, PlayCircle, History } from "lucide-react";
import { motion } from "framer-motion";

export default function Home() {
  const { data: user, isLoading: loadingUser } = useUser();
  const { data: history, isLoading: loadingHistory } = useUserHistory();

  if (loadingUser || loadingHistory) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const isQuietMode = user?.feedbackMode === 'quiet';

  return (
    <div className="max-w-5xl mx-auto w-full px-6 py-12 flex flex-col gap-16">
      
      {/* Hero Section */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-8 mt-8">
        <div className="max-w-xl">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-6xl font-display font-bold leading-[1.1] text-balance"
          >
            你想做的事，<br />身体准备好了吗？
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-6 text-lg text-muted-foreground leading-relaxed"
          >
            Stop training for a generic ideal. Train for the life you actually live. 
            Choose your context, pick your time, and we'll bridge the gap.
          </motion.p>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Link 
            href="/wizard" 
            className="inline-flex items-center gap-3 bg-primary text-primary-foreground px-8 py-5 rounded-2xl font-semibold text-lg shadow-xl shadow-primary/20 hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 transition-all duration-300"
          >
            Start Session
            <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </section>

      {/* Stats Overview */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-card border border-border rounded-3xl p-8 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center mb-6">
            <Flame className="w-6 h-6" />
          </div>
          <h3 className="text-muted-foreground font-medium mb-1">Current Streak</h3>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-display font-bold">{user?.currentStreak || 0}</span>
            <span className="text-muted-foreground font-medium">days</span>
          </div>
        </motion.div>

        {!isQuietMode && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-card border border-border rounded-3xl p-8 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="text-muted-foreground font-medium mb-1">Feedback Mode</h3>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-display font-bold capitalize">{user?.feedbackMode}</span>
            </div>
          </motion.div>
        )}

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-card border border-border rounded-3xl p-8 shadow-sm hover:shadow-md transition-shadow md:col-span-1"
        >
           <div className="w-12 h-12 bg-zinc-100 text-zinc-600 rounded-2xl flex items-center justify-center mb-6">
            <PlayCircle className="w-6 h-6" />
          </div>
          <h3 className="text-muted-foreground font-medium mb-1">Total Sessions</h3>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-display font-bold">{history?.length || 0}</span>
            <span className="text-muted-foreground font-medium">completed</span>
          </div>
        </motion.div>
      </section>

      {/* History */}
      <section className="mb-20">
        <div className="flex items-center gap-3 mb-8">
          <History className="w-6 h-6 text-primary" />
          <h2 className="text-2xl font-display font-bold">Recent History</h2>
        </div>
        
        {history && history.length > 0 ? (
          <div className="grid gap-4">
            {history.slice(0, 5).map((session, i) => (
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + (i * 0.1) }}
                key={session.id} 
                className="flex items-center justify-between p-6 bg-card border border-border rounded-2xl hover:border-primary/30 transition-colors"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-semibold text-lg">{session.goalTag}</span>
                  <span className="text-muted-foreground text-sm flex items-center gap-2">
                    {session.contextTag} • {session.durationMinutes} mins
                  </span>
                </div>
                <div className="text-sm font-medium text-muted-foreground">
                  {format(new Date(session.completedAt), "MMM d, yyyy")}
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border-2 border-dashed border-border rounded-3xl">
            <p className="text-muted-foreground font-medium">No sessions yet. Time to start moving.</p>
          </div>
        )}
      </section>

    </div>
  );
}
