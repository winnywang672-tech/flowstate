import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useGenerateWorkout } from "@/hooks/use-workouts";
import { useWorkoutStore } from "@/store/workout-store";
import { 
  Briefcase, Heart, Star, Sparkles, Users, Coffee, Train, Home, 
  Dumbbell, TreePine, ArrowLeft, Loader2, Zap, Moon, RefreshCw, 
  ArrowUp, Wind, Sun 
} from "lucide-react";

const GOALS = [
  { id: "Work", title: "职业支持", desc: "针对不同职业（白领、工地、厨师等）的专项修复。", icon: Briefcase },
  { id: "Interest", title: "兴趣强化", desc: "为钢琴、球类等爱好提供专项动力与灵活性。", icon: Star },
  { id: "Life", title: "生活习惯", desc: "改善睡眠、缓解疲劳、优化体态与长高潜力。", icon: Heart },
  { id: "Appearance", title: "外形管理", desc: "雕刻身形，提升身体结构的整体质感。", icon: Sparkles },
  { id: "Social", title: "社交能量", desc: "提升社交耐力，保持充沛的精神状态。", icon: Users },
];

const SUB_GOALS: Record<string, { id: string, title: string, desc: string, icon: any }[]> = {
  "Work": [
    { id: "白领", title: "白领/办公室", desc: "针对久坐引起的颈椎压力、圆肩驼背及屏幕导致的视觉疲劳。", icon: Coffee },
    { id: "工地", title: "建筑/工地", desc: "针对重体力劳动后的腰椎挤压、关节高负荷及肌肉酸痛恢复。", icon: Dumbbell },
    { id: "厨师", title: "厨师/餐饮", desc: "针对长时间站立的下肢沉重感及频繁握紧导致的筋膜劳损。", icon: Sparkles },
    { id: "程序员", title: "程序员/IT", desc: "针对深度专注后的精神疲劳、手腕腱鞘压力及腰部僵硬。", icon: Briefcase },
    { id: "教师", title: "教师/讲师", desc: "针对长时间站立及持续说话带来的下肢静脉压力与呼吸道疲劳。", icon: Users },
  ],
  "Interest": [
    { id: "钢琴", title: "钢琴/乐器", desc: "强化手指独立性、前臂耐力及演奏时的脊柱中轴稳定。", icon: Star },
    { id: "乒乓球", title: "乒乓球", desc: "提升步法启动速度与手眼协调。", icon: Zap },
    { id: "网球", title: "网球/羽球", desc: "强化动力链传导、核心转体爆发力及肩袖肌群稳定性。", icon: Dumbbell },
    { id: "书法", title: "书法/绘画", desc: "调节悬腕耐力、肩部稳定性及长时间伏案的颈椎重置。", icon: Sparkles },
    { id: "电竞", title: "电竞/游戏", desc: "提升神经反应速度、手指微操灵活性及坐姿下的核心唤醒。", icon: Zap },
  ],
  "Life": [
    { id: "改善睡眠", title: "深度助眠", desc: "通过迷走神经调节与节律呼吸，引导身体从亢奋转入休眠。", icon: Moon },
    { id: "改善肌肉疲劳", title: "疲劳重置", desc: "针对全身性僵硬的筋膜级松解，加速乳酸代谢，找回通透感。", icon: RefreshCw },
    { id: "长高", title: "潜力延展", desc: "科学延展椎间隙，纠正骨盆与脊柱体态，找回被压缩的视觉高度。", icon: ArrowUp },
    { id: "呼吸调节", title: "呼吸重塑", desc: "优化膈肌功能，增加肺活量，缓解焦虑并提升血液含氧量。", icon: Wind },
    { id: "晨间唤醒", title: "活力泵感", desc: "快速激活神经系统与血液循环，消除晨起僵硬，开启高效一天。", icon: Sun },
  ],
};

const SUB_GOAL_DIAGNOSIS: Record<string, string> = {
  "白领": "久坐导致颈椎生理曲线变直，核心肌群处于‘休眠’状态。您需要通过‘肌肉重置’来唤醒支撑力。",
  "工地": "高强度负重让脊柱和关节间隙受压严重。重点在于‘卸载式拉伸’与深层筋膜的放松。",
  "厨师": "重心长期偏向一侧且手腕高频劳损。系统将为您匹配‘左右平衡’与‘远端肢体疏通’方案。",
  "程序员": "代码逻辑的严密需要大脑高频放电，但身体却陷入了‘终端僵死’。需要深层脊柱唤醒。",
  "教师": "重心在双腿间频繁切换且伴随骨盆前倾。诊断方案：下肢静脉减压与呼吸节奏优化。",
  "钢琴": "细微动作的精准度取决于近端（肩部）的稳定。我们将为您构建‘稳如泰山，灵如指尖’的动力系统。",
  "乒乓球": "竞技状态需要极高的神经肌肉耦合。方案：强化横向制动与反应链条。",
  "改善睡眠": "大脑处于持续放电状态。诊断方案：强制性副交感神经介入，通过体温调节诱导深睡。",
  "长高": "重力是高度的敌人。通过纠正骨盆倾角和打开胸廓，您的身体结构将迎来‘垂直重塑’。",
};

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
        setStep(1.5);
      } else {
        setStep(2);
      }
    } else if (step === 1.5) {
      setSubGoal(val as string);
      setStep(1.7);
    } else if (step === 1.7) {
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
    else if (step === 1.7) setStep(1.5);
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
          initial={{ width: "20%" }}
          animate={{ width: `${(step / 3) * 100}%` }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-5xl mx-auto w-full">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div 
              key="step1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full text-center"
            >
              <h1 className="text-4xl md:text-6xl font-display font-bold mb-4">
                你想做的事，身体准备好了吗？
              </h1>
              <p className="text-muted-foreground text-lg mb-12">选择一个核心维度开启您的身体诊断</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {GOALS.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => handleNext(g.id)}
                    className="flex flex-col items-start p-8 text-left rounded-[2rem] bg-card border-2 border-transparent hover:border-primary/20 hover:bg-secondary/30 transition-all duration-500 group"
                  >
                    <div className="w-14 h-14 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform">
                      <g.icon className="w-7 h-7" />
                    </div>
                    <h3 className="text-2xl font-bold mb-3">{g.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{g.desc}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 1.5 && (
            <motion.div 
              key="step1.5"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="w-full"
            >
              <h1 className="text-4xl md:text-5xl font-display font-bold text-center mb-12">
                告诉我更多细节...
              </h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SUB_GOALS[goal]?.map((sg) => (
                  <button
                    key={sg.id}
                    onClick={() => handleNext(sg.id)}
                    className="flex items-center p-8 text-left rounded-[2rem] bg-card border-2 border-transparent hover:border-primary/20 hover:bg-secondary/30 transition-all duration-300"
                  >
                    <div className="w-12 h-12 bg-primary/5 text-primary rounded-xl flex items-center justify-center mr-6">
                      <sg.icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold mb-1">{sg.title}</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">{sg.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 1.7 && (
            <motion.div 
              key="step1.7"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-3xl text-center"
            >
              <div className="w-20 h-20 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-8">
                <Sparkles className="w-10 h-10 animate-pulse" />
              </div>
              <h2 className="text-3xl font-display font-bold mb-6">系统诊断结果</h2>
              <div className="p-10 rounded-[3rem] bg-primary/5 border border-primary/10 mb-12">
                <p className="text-2xl leading-relaxed font-medium">
                  “{SUB_GOAL_DIAGNOSIS[subGoal] || "根据您的选择，系统正在构建专属的运动补偿逻辑。"}”
                </p>
              </div>
              <button
                onClick={() => handleNext("done")}
                className="px-12 py-5 bg-primary text-primary-foreground rounded-full text-xl font-bold hover:scale-105 transition-transform"
              >
                确认并开始场景配置
              </button>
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
                当前身处什么环境？
              </h1>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {CONTEXTS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleNext(c.id)}
                    className="flex flex-col items-center p-10 text-center rounded-[3rem] bg-card border-2 border-transparent hover:border-primary/20 hover:bg-secondary/30 transition-all duration-300 group"
                  >
                    <div className="w-16 h-16 bg-primary/5 text-primary rounded-full flex items-center justify-center mb-6 group-hover:rotate-12 transition-transform">
                      <c.icon className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-bold mb-2">{c.title}</h3>
                    <p className="text-muted-foreground">{c.desc}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div 
              key="step3"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="w-full max-w-3xl mx-auto"
            >
              <h1 className="text-4xl md:text-5xl font-display font-bold text-center mb-12">
                最后，您愿意投入多少时间？
              </h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {DURATIONS.map((d) => (
                  <button
                    key={d.id}
                    disabled={isPending}
                    onClick={() => handleNext(d.id)}
                    className="flex flex-col items-center justify-center p-12 rounded-[3rem] bg-card border-2 border-transparent hover:border-primary hover:bg-primary/5 transition-all duration-500 group"
                  >
                    {isPending && duration === d.id ? (
                      <Loader2 className="w-12 h-12 animate-spin text-primary" />
                    ) : (
                      <>
                        <h3 className="text-5xl font-display font-bold mb-4 group-hover:scale-110 transition-transform">{d.title}</h3>
                        <p className="text-muted-foreground text-xl">{d.desc}</p>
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
