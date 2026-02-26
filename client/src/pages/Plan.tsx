import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Calendar as CalendarIcon, CheckCircle2, Target, Activity, TrendingUp, AlertTriangle, Dumbbell, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const regionLabel: Record<string, string> = {
  lower_body: "下肢",
  upper_body: "上肢",
  core: "核心",
  full_body: "全身",
};

const categoryLabel: Record<string, string> = {
  strength: "力量",
  cardio: "有氧",
  stretch: "拉伸",
  yoga: "瑜伽",
  rehab: "康复",
  sport: "专项",
};

export default function Plan() {
  const { data: history, isLoading: historyLoading } = useQuery({ queryKey: ["/api/history"] });
  const { data: summary, isLoading: summaryLoading } = useQuery({ queryKey: ["/api/daily-summary"] });

  const allRegions = ["lower_body", "upper_body", "core", "full_body"];
  const trainedToday = summary?.muscleGroups || [];
  const untrained = allRegions.filter(r => !trainedToday.includes(r));

  return (
    <div className="max-w-5xl mx-auto w-full px-6 py-12">
      <h1 className="text-4xl font-display font-bold mb-8" data-testid="text-plan-title">我的计划表</h1>
      
      {/* Daily Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
          <Card className="rounded-[1.5rem]">
            <CardContent className="p-6 text-center">
              <Activity className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-3xl font-display font-bold" data-testid="text-session-count">{summary?.sessions || 0}</p>
              <p className="text-sm text-muted-foreground">今日训练</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="rounded-[1.5rem]">
            <CardContent className="p-6 text-center">
              <TrendingUp className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
              <p className="text-3xl font-display font-bold" data-testid="text-total-minutes">{summary?.totalMinutes || 0}</p>
              <p className="text-sm text-muted-foreground">总分钟</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="rounded-[1.5rem]">
            <CardContent className="p-6 text-center">
              <Dumbbell className="w-6 h-6 text-blue-500 mx-auto mb-2" />
              <p className="text-3xl font-display font-bold" data-testid="text-muscles-count">{trainedToday.length}</p>
              <p className="text-sm text-muted-foreground">肌群覆盖</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="rounded-[1.5rem]">
            <CardContent className="p-6 text-center">
              <Target className="w-6 h-6 text-orange-500 mx-auto mb-2" />
              <p className="text-3xl font-display font-bold" data-testid="text-exercise-count">{summary?.exerciseNames?.length || 0}</p>
              <p className="text-sm text-muted-foreground">完成动作</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Training Type Distribution */}
        <Card className="rounded-[2rem]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" /> 训练类型分布
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summaryLoading && <p className="text-muted-foreground">加载中...</p>}
            {!summaryLoading && (!summary?.typeDistribution || summary.typeDistribution.length === 0) && (
              <p className="text-muted-foreground text-sm">今天还没有训练记录</p>
            )}
            <div className="space-y-4">
              {summary?.typeDistribution?.map((td: any) => (
                <div key={td.type} data-testid={`type-dist-${td.type}`}>
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-sm">{categoryLabel[td.type] || td.type}</span>
                    <span className="text-sm text-muted-foreground">{td.percentage}%</span>
                  </div>
                  <div className="w-full h-2 bg-secondary rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-primary rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${td.percentage}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Muscle Group Audit */}
        <Card className="rounded-[2rem]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" /> 肌肉群审核
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {allRegions.map((region) => {
                const trained = trainedToday.includes(region);
                return (
                  <div key={region} className="flex items-center justify-between" data-testid={`muscle-region-${region}`}>
                    <span className="font-medium">{regionLabel[region]}</span>
                    {trained ? (
                      <span className="flex items-center gap-1 text-green-500 text-sm font-bold">
                        <CheckCircle2 className="w-4 h-4" /> 已训练
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-muted-foreground text-sm">
                        未训练
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            {trainedToday.length > 0 && untrained.length > 0 && (
              <div className="mt-6 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-2xl">
                <div className="flex items-start gap-2 text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <p className="text-xs leading-relaxed">
                    建议下次训练覆盖：{untrained.map(r => regionLabel[r]).join("、")}，让肌群恢复更均衡。
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Sessions */}
        <Card className="rounded-[2rem]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5" /> 最近锻炼
            </CardTitle>
          </CardHeader>
          <CardContent>
            {historyLoading && <p className="text-muted-foreground">加载中...</p>}
            {!historyLoading && (!history || history.length === 0) && (
              <p className="text-muted-foreground text-sm">还没有锻炼记录</p>
            )}
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {history?.slice(0, 10).map((session: any) => (
                <Link key={session.id} href={`/history/${session.id}`} className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl hover:bg-secondary/50 transition-colors cursor-pointer" data-testid={`session-${session.id}`}>
                  <div>
                    <h3 className="font-bold text-sm">{session.goalTag}</h3>
                    <p className="text-xs text-muted-foreground">
                      {new Date(session.completedAt).toLocaleDateString("zh-CN")} • {session.durationMinutes}分钟
                    </p>
                    {session.exerciseNames?.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {session.exerciseNames.slice(0, 2).join("、")}
                        {session.exerciseNames.length > 2 ? ` +${session.exerciseNames.length - 2}` : ""}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
