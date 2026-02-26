import { Link } from "wouter";
import { useUser, useUserHistory } from "@/hooks/use-user";
import { useMuscleKnowledge, useWeeklyTrend } from "@/hooks/use-workouts";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { 
  ArrowRight, Flame, History, Clock, Zap, 
  Brain, Activity, Target, Dumbbell, ChevronRight,
  TrendingUp, AlertTriangle, BarChart3
} from "lucide-react";
import { motion } from "framer-motion";

const regionLabel: Record<string, string> = {
  lower_body: "下肢", upper_body: "上肢", core: "核心", full_body: "全身",
};
const intensityInfo: Record<string, { label: string; color: string }> = {
  R1: { label: "轻柔", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300" },
  R2: { label: "中等", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  R3: { label: "强化", color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" },
};

const QUICK_TIMES = [
  { min: 5, exercises: 2, label: "快速重置" },
  { min: 10, exercises: 3, label: "有效补偿" },
  { min: 15, exercises: 4, label: "完整循环" },
  { min: 30, exercises: 6, label: "系统方案" },
  { min: 60, exercises: 10, label: "全面攻略" },
];

export default function Home() {
  const { data: user, isLoading: loadingUser } = useUser();
  const { data: history, isLoading: loadingHistory } = useUserHistory();
  const { data: summary } = useQuery({ queryKey: ["/api/daily-summary"] });
  const { data: muscleKnowledge } = useMuscleKnowledge();
  const { data: weeklyTrend } = useWeeklyTrend();

  if (loadingUser || loadingHistory) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const todaySessions = (summary as any)?.sessions || 0;
  const todayMinutes = (summary as any)?.totalMinutes || 0;
  const todayMuscles = (summary as any)?.muscleGroups || [];

  return (
    <div className="max-w-5xl mx-auto w-full px-6 py-12 flex flex-col gap-12">
      
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-8 mt-4">
        <div className="max-w-xl">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-display font-bold leading-[1.1] text-balance"
          >
            运动操作系统
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-lg text-muted-foreground leading-relaxed"
          >
            把生活碎片变成身体复利。智能评分 · 时间驱动 · 肌群平衡。
          </motion.p>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Link 
            href="/wizard" 
            data-testid="link-start-session"
            className="inline-flex items-center gap-3 bg-primary text-primary-foreground px-8 py-5 rounded-2xl font-semibold text-lg shadow-xl shadow-primary/20 hover:shadow-2xl hover:-translate-y-1 active:translate-y-0 transition-all duration-300"
          >
            开始训练
            <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <Flame className="w-5 h-5 text-orange-500 mb-3" />
          <p className="text-3xl font-display font-bold" data-testid="text-streak">{user?.currentStreak || 0}</p>
          <p className="text-xs text-muted-foreground mt-1">连续天数</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <Activity className="w-5 h-5 text-blue-500 mb-3" />
          <p className="text-3xl font-display font-bold" data-testid="text-today-sessions">{todaySessions}</p>
          <p className="text-xs text-muted-foreground mt-1">今日训练</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <Clock className="w-5 h-5 text-emerald-500 mb-3" />
          <p className="text-3xl font-display font-bold" data-testid="text-today-minutes">{todayMinutes}</p>
          <p className="text-xs text-muted-foreground mt-1">今日分钟</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
          className="bg-card border border-border rounded-2xl p-6 shadow-sm">
          <Target className="w-5 h-5 text-violet-500 mb-3" />
          <p className="text-3xl font-display font-bold">{todayMuscles.length}</p>
          <p className="text-xs text-muted-foreground mt-1">肌群覆盖</p>
        </motion.div>
      </section>

      {todayMuscles.length > 0 && (
        <section>
          <h3 className="text-sm font-bold text-muted-foreground mb-3 flex items-center gap-2">
            <Dumbbell className="w-4 h-4" /> 今日肌群激活
          </h3>
          <div className="flex gap-2">
            {["upper_body", "lower_body", "core", "full_body"].map(r => {
              const active = todayMuscles.includes(r);
              return (
                <div key={r} className={`px-4 py-2 rounded-xl text-sm font-bold ${active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  {regionLabel[r]}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-lg font-display font-bold mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-primary" /> 快速开始
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {QUICK_TIMES.map((t) => (
            <Link
              key={t.min}
              href="/wizard"
              data-testid={`quick-${t.min}`}
              className="flex flex-col items-center p-5 rounded-2xl bg-card border border-border hover:border-primary/30 hover:bg-primary/5 transition-all duration-300 group"
            >
              <p className="text-2xl font-display font-bold group-hover:scale-110 transition-transform">{t.min}<span className="text-sm font-normal text-muted-foreground">分</span></p>
              <p className="text-xs text-muted-foreground mt-1">{t.exercises} 个动作</p>
              <p className="text-[10px] text-primary font-bold mt-0.5">{t.label}</p>
            </Link>
          ))}
        </div>
      </section>

      {weeklyTrend && (weeklyTrend as any).totalSessions > 0 && (
        <section>
          <h2 className="text-lg font-display font-bold mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" /> 7日趋势
          </h2>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-card border border-border rounded-2xl p-4 text-center">
              <p className="text-2xl font-display font-bold" data-testid="text-weekly-sessions">{(weeklyTrend as any).totalSessions}</p>
              <p className="text-[10px] text-muted-foreground">次训练</p>
            </div>
            <div className="bg-card border border-border rounded-2xl p-4 text-center">
              <p className="text-2xl font-display font-bold" data-testid="text-weekly-minutes">{(weeklyTrend as any).totalMinutes}</p>
              <p className="text-[10px] text-muted-foreground">总分钟</p>
            </div>
            <div className="bg-card border border-border rounded-2xl p-4 text-center">
              <p className="text-2xl font-display font-bold" data-testid="text-weekly-active-days">{(weeklyTrend as any).activeDays}</p>
              <p className="text-[10px] text-muted-foreground">活跃天</p>
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-5 mb-4">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" /> 肌群平衡
            </h3>
            <div className="space-y-2">
              {Object.entries((weeklyTrend as any).regionPercentages || {}).map(([region, pct]) => (
                <div key={region}>
                  <div className="flex justify-between mb-1">
                    <span className="text-xs font-medium">{regionLabel[region] || region}</span>
                    <span className="text-xs text-muted-foreground">{pct as number}%</span>
                  </div>
                  <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${
                        (pct as number) < 10 ? "bg-red-400" :
                        (pct as number) > 50 ? "bg-amber-400" :
                        "bg-emerald-400"
                      }`}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground">疲劳度</span>
              <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${
                    (weeklyTrend as any).fatigueStatus === "high" ? "bg-red-400" :
                    (weeklyTrend as any).fatigueStatus === "moderate" ? "bg-amber-400" :
                    "bg-emerald-400"
                  }`}
                  initial={{ width: 0 }}
                  animate={{ width: `${(weeklyTrend as any).fatigueLevel}%` }}
                  transition={{ duration: 0.8 }}
                />
              </div>
              <span className="text-[10px] font-bold text-muted-foreground" data-testid="text-fatigue-level">{(weeklyTrend as any).fatigueLevel}%</span>
            </div>
          </div>

          {((weeklyTrend as any).recommendations || []).length > 0 && (
            <div className="bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/50 dark:border-amber-800/30 rounded-2xl p-4">
              <h3 className="text-sm font-bold mb-2 flex items-center gap-2 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4" /> 智能建议
              </h3>
              <ul className="space-y-1">
                {((weeklyTrend as any).recommendations as string[]).map((rec: string, i: number) => (
                  <li key={i} className="text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                    <span className="text-amber-500 mt-0.5">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {muscleKnowledge && (
        <section>
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-primary/5 via-background to-violet-50/30 dark:to-violet-950/10 border border-primary/10 rounded-3xl p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <Brain className="w-5 h-5 text-primary" />
              <h3 className="font-display font-bold">今日身体知识</h3>
            </div>
            <h4 className="text-2xl font-display font-bold mb-2" data-testid="text-muscle-name">{(muscleKnowledge as any).muscle}</h4>
            <p className="text-muted-foreground text-sm leading-relaxed mb-3">{(muscleKnowledge as any).description}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-white/50 dark:bg-white/5 p-3 rounded-xl">
                <p className="text-xs font-bold text-primary mb-1">日常功能</p>
                <p className="text-sm text-muted-foreground">{(muscleKnowledge as any).dailyFunction}</p>
              </div>
              <div className="bg-white/50 dark:bg-white/5 p-3 rounded-xl">
                <p className="text-xs font-bold text-orange-600 dark:text-orange-400 mb-1">为什么重要</p>
                <p className="text-sm text-muted-foreground">{(muscleKnowledge as any).whyImportant}</p>
              </div>
            </div>
          </motion.div>
        </section>
      )}

      <section className="mb-20">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <History className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-display font-bold">最近训练</h2>
          </div>
          <span className="text-xs text-muted-foreground">{history?.length || 0} 条记录</span>
        </div>
        
        {history && history.length > 0 ? (
          <div className="grid gap-3">
            {history.slice(0, 5).map((session: any, i: number) => {
              const intI = intensityInfo[(session as any).intensityLevel] || intensityInfo.R2;
              return (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + (i * 0.08) }}
                  key={session.id}
                >
                  <Link
                    href={`/history/${session.id}`}
                    data-testid={`history-${session.id}`}
                    className="flex items-center justify-between p-5 bg-card border border-border rounded-2xl hover:border-primary/30 hover:bg-primary/5 transition-all duration-300 cursor-pointer group"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-base">{session.goalTag}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${intI.color}`}>
                          {(session as any).intensityLevel || "R2"}
                        </span>
                      </div>
                      <span className="text-muted-foreground text-xs flex items-center gap-2">
                        {session.contextTag} · {session.durationMinutes}分钟
                        {session.exerciseNames?.length > 0 && (
                          <> · {session.exerciseNames.slice(0, 2).join("、")}{session.exerciseNames.length > 2 ? `...` : ""}</>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-muted-foreground">
                        {format(new Date(session.completedAt), "MM/dd")}
                      </span>
                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 border-2 border-dashed border-border rounded-3xl">
            <p className="text-muted-foreground font-medium">还没有训练记录，开始你的第一次吧。</p>
          </div>
        )}
      </section>

    </div>
  );
}
