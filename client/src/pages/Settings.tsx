import { useUser, useUpdatePreferences } from "@/hooks/use-user";
import { motion } from "framer-motion";
import { BellOff, TrendingUp, Crosshair, CheckCircle2 } from "lucide-react";

const MODES = [
  { 
    id: "quiet", 
    title: "安静模式 (Quiet)", 
    desc: "Focus purely on consistency. No rankings, no pressure. Just show up.",
    icon: BellOff
  },
  { 
    id: "growth", 
    title: "成长模式 (Growth)", 
    desc: "Track your personal capability curve and unlock progressive badges.",
    icon: TrendingUp
  },
  { 
    id: "competitive", 
    title: "竞技模式 (Competitive)", 
    desc: "Enable leaderboards and see how you stack up against others.",
    icon: Crosshair
  }
] as const;

export default function Settings() {
  const { data: user, isLoading } = useUser();
  const { mutate: updatePreferences, isPending } = useUpdatePreferences();

  if (isLoading || !user) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto w-full px-6 py-12">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-4xl font-display font-bold mb-4">Feedback System</h1>
        <p className="text-lg text-muted-foreground mb-12 max-w-2xl">
          The system's core philosophy is choice. Adjust how intensely the app gamifies your progress based on your current psychological needs.
        </p>

        <div className="space-y-4">
          {MODES.map((mode) => {
            const isActive = user.feedbackMode === mode.id;
            
            return (
              <button
                key={mode.id}
                disabled={isPending}
                onClick={() => updatePreferences({ feedbackMode: mode.id })}
                className={`w-full flex items-start sm:items-center gap-6 p-6 rounded-3xl border-2 transition-all duration-300 text-left ${
                  isActive 
                    ? "border-primary bg-primary/5 shadow-md" 
                    : "border-border bg-card hover:border-primary/30"
                }`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                  isActive ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                }`}>
                  <mode.icon className="w-6 h-6" />
                </div>
                
                <div className="flex-1">
                  <h3 className="text-xl font-bold mb-1">{mode.title}</h3>
                  <p className="text-muted-foreground">{mode.desc}</p>
                </div>

                <div className="shrink-0 pt-1 sm:pt-0">
                  {isActive && (
                    <CheckCircle2 className="w-8 h-8 text-primary" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
