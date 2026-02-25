import { useQuery } from "@tanstack/react-query";
import { Calendar as CalendarIcon, CheckCircle2, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Plan() {
  const { data: history } = useQuery({ queryKey: ["/api/history"] });

  // Simple muscle group detection based on history
  const trainedMuscles = history?.flatMap((h: any) => h.musclesTrained || []) || [];
  const uniqueMuscles = Array.from(new Set(trainedMuscles));

  return (
    <div className="max-w-5xl mx-auto w-full px-6 py-12">
      <h1 className="text-4xl font-display font-bold mb-8">我的计划表</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card className="md:col-span-2 rounded-[2rem]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5" /> 最近锻炼
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {history?.map((session: any) => (
                <div key={session.id} className="flex items-center justify-between p-4 bg-secondary/30 rounded-2xl">
                  <div>
                    <h3 className="font-bold">{session.goalTag}</h3>
                    <p className="text-sm text-muted-foreground">
                      {new Date(session.completedAt).toLocaleDateString()} • {session.durationMinutes} 分钟
                    </p>
                  </div>
                  <CheckCircle2 className="w-6 h-6 text-green-500" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        
        <Card className="rounded-[2rem]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" /> 肌肉群覆盖
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {uniqueMuscles.map((muscle: any) => (
                <div key={muscle} className="flex items-center justify-between">
                  <span>{muscle}</span>
                  <div className="w-24 h-2 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-primary w-2/3" />
                  </div>
                </div>
              ))}
              <p className="text-xs text-muted-foreground mt-8">
                * 自动审核中：建议明天避开 {uniqueMuscles.slice(0, 2).join(", ")}，尝试锻炼其他部位以获得最佳恢复。
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
