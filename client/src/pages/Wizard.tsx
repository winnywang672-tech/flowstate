import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useGenerateWorkout } from "@/hooks/use-workouts";
import { useWorkoutStore } from "@/store/workout-store";
import { Briefcase, Heart, Star, Sparkles, Users, Coffee, Train, Home, Dumbbell, TreePine, ArrowLeft, Loader2 } from "lucide-react";

const GOALS = [
  { id: "Work", title: "职业支持", desc: "针对不同职业（白领、工地、厨师等）的专项修复。", icon: Briefcase },
  { id: "Interest", title: "兴趣强化", desc: "为钢琴、球类等爱好提供专项动力与灵活性。", icon: Star },
  { id: "Life", title: "生活状态", desc: "改善睡眠、缓解疲劳、优化体态与长高潜力。", icon: Heart },
  { id: "Appearance", title: "外形管理", desc: "雕刻身形，提升身体结构的整体质感。", icon: Sparkles },
  { id: "Social", title: "社交能量", desc: "提升社交耐力，保持充沛的精神状态。", icon: Users },
];

const CONTEXTS = [
  { id: "Commute", title: "通勤", desc: "Minimal space, standing or sitting.", icon: Train },
  { id: "Work Break", title: "工作间隙", desc: "Desk-friendly, no sweat.", icon: Coffee },
  { id: "Home Recovery", title: "回家恢复", desc: "Living room floor, deep relaxation.", icon: Home },
  { id: "Gym", title: "健身房", desc: "Full equipment available.", icon: Dumbbell },
  { id: "Outdoor", title: "户外", desc: "Park or street, dynamic space.", icon: TreePine },
];

const DURATIONS = [
  { id: 5, title: "5 Min", desc: "Quick reset" },
  { id: 15, title: "15 Min", desc: "Solid break" },
  { id: 30, title: "30 Min", desc: "Full session" },
  { id: 60, title: "60 Min", desc: "Deep dive" },
];

const SUB_GOALS: Record<string, { id: string, title: string, desc: string }[]> = {
  "Work": [
    { id: "白领", title: "白领/办公室", desc: "针对久坐、颈椎压力和屏幕眼疲劳。" },
    { id: "工地", title: "建筑/工地", desc: "针对重体力劳动后的腰椎和关节负荷。" },
    { id: "厨师", title: "厨师/餐饮", desc: "针对长时间站立和手腕高频使用。" },
  ],
  "Interest": [
    { id: "钢琴", title: "钢琴/乐器", desc: "强化手指灵活性与前臂耐力。" },
    { id: "乒乓球", title: "乒乓球", desc: "提升步法启动速度与手眼协调。" },
    { id: "网球", title: "网球/羽球", desc: "强化核心转体爆发力与肩部稳定。" },
  ],
  "Life": [
    { id: "改善睡眠", title: "改善睡眠", desc: "调节神经系统，引导身体进入深度休眠。" },
    { id: "改善肌肉疲劳", title: "缓解疲劳", desc: "筋膜级松解，让身体重新通透。" },
    { id: "长高", title: "体态/增高", desc: "脊柱潜力延展，找回被压缩的高度。" },
  ],
};

export default function Wizard() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  
  const [goal, setGoal] = useState("");
  const [subGoal, setSubGoal] = useState("");
  const [context, setContext] = useState("");
  const [duration, setDuration] = useState(0);

  const { mutateAsync: generateWorkout, isPending } = useGenerateWorkout();
  const { setWorkout } = useWorkoutStore();

  const handleNext = async (val: string | number) => {
    if (step === 1) {
      const g = val as string;
      setGoal(g);
      if (SUB_GOALS[g]) {
        setStep(1.5); // Move to sub-goal selection
      } else {
        setStep(2);
      }
    } else if (step === 1.5) {
      setSubGoal(val as string);
      setStep(2);
    } else if (step === 2) {
      setContext(val as string);
      setStep(3);
    } else if (step === 3) {
      setDuration(val as number);
      try {
        const exercises = await generateWorkout({
          goalTag: subGoal || goal,
          contextTag: context,
          durationMinutes: val as number
        });
        
        setWorkout(exercises, subGoal || goal, context, val as number);
        setLocation("/session");
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleBack = () => {
    if (step === 1.5) setStep(1);
    else if (step > 1) setStep(Math.floor(step));
    else setLocation("/");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="absolute top-6 left-6 z-10">
        <button 
          onClick={handleBack}
          className="p-3 rounded-full hover:bg-secondary transition-colors group"
        >
          <ArrowLeft className="w-6 h-6 text-muted-foreground group-hover:text-foreground transition-colors" />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="h-1 w-full bg-secondary fixed top-0 left-0 z-20">
        <motion.div 
          className="h-full bg-primary"
          initial={{ width: "25%" }}
          animate={{ width: `${(step / 3) * 100}%` }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-4xl mx-auto w-full">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div 
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="w-full"
            >
              <h1 className="text-4xl md:text-5xl font-display font-bold text-center mb-12">
                你想做的事，身体准备好了吗？
              </h1>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {GOALS.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => handleNext(g.id)}
                    className="flex flex-col items-start p-6 text-left rounded-3xl bg-card border-2 border-transparent hover:border-primary/20 hover:bg-secondary/50 hover:-translate-y-1 transition-all duration-300"
                  >
                    <div className="w-12 h-12 bg-primary/5 text-primary rounded-2xl flex items-center justify-center mb-6">
                      <g.icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{g.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{g.desc}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 1.5 && (
            <motion.div 
              key="step1.5"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="w-full"
            >
              <h1 className="text-4xl md:text-5xl font-display font-bold text-center mb-12">
                告诉我更多关于你的 {GOALS.find(g => g.id === goal)?.title}
              </h1>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {SUB_GOALS[goal]?.map((sg) => (
                  <button
                    key={sg.id}
                    onClick={() => handleNext(sg.id)}
                    className="flex flex-col items-start p-6 text-left rounded-3xl bg-card border-2 border-transparent hover:border-primary/20 hover:bg-secondary/50 hover:-translate-y-1 transition-all duration-300"
                  >
                    <h3 className="text-xl font-bold mb-2">{sg.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{sg.desc}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div 
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="w-full"
            >
              <h1 className="text-4xl md:text-5xl font-display font-bold text-center mb-12">
                Where are you right now?
              </h1>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {CONTEXTS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleNext(c.id)}
                    className="flex flex-col items-start p-6 text-left rounded-3xl bg-card border-2 border-transparent hover:border-primary/20 hover:bg-secondary/50 hover:-translate-y-1 transition-all duration-300"
                  >
                    <div className="w-12 h-12 bg-primary/5 text-primary rounded-2xl flex items-center justify-center mb-6">
                      <c.icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{c.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{c.desc}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div 
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="w-full max-w-2xl mx-auto"
            >
              <h1 className="text-4xl md:text-5xl font-display font-bold text-center mb-12">
                How much time do you have?
              </h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {DURATIONS.map((d) => (
                  <button
                    key={d.id}
                    disabled={isPending}
                    onClick={() => handleNext(d.id)}
                    className="flex flex-col items-center justify-center p-8 rounded-3xl bg-card border-2 border-transparent hover:border-primary hover:bg-primary/5 hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 disabled:hover:transform-none"
                  >
                    {isPending && duration === d.id ? (
                      <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
                    ) : (
                      <>
                        <h3 className="text-3xl font-display font-bold mb-2">{d.title}</h3>
                        <p className="text-muted-foreground">{d.desc}</p>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
