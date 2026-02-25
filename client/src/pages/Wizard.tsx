import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useGenerateWorkout } from "@/hooks/use-workouts";
import { useWorkoutStore } from "@/store/workout-store";
import { 
  Briefcase, Heart, Star, Sparkles, Coffee, Train, Home, 
  Dumbbell, TreePine, ArrowLeft, Loader2, Zap, Moon, RefreshCw, 
  ArrowUp, Wind, Sun, Laptop, Music, Brush, Trophy, Activity, Target
} from "lucide-react";

const GOALS = [
  { id: "Work", title: "职业支持", desc: "50+ 专项职业生理补偿方案。", icon: Briefcase },
  { id: "Interest", title: "兴趣强化", desc: "50+ 运动与艺术爱好的动力强化。", icon: Star },
  { id: "Life", title: "生活习惯", desc: "20+ 睡眠与压力管理微习惯。", icon: Heart },
  { id: "Appearance", title: "外形管理", desc: "20+ 针对性体态与增肌减脂方案。", icon: Sparkles },
];

const SUB_GOALS: Record<string, { id: string, title: string, desc: string, icon: any }[]> = {
  "Work": [
    { id: "程序员", title: "程序员/IT", desc: "解决逻辑疲劳与‘终端僵死’。", icon: Laptop },
    { id: "设计师", title: "设计师/创意", desc: "针对颈部侧弯与视觉色彩钝化。", icon: Brush },
    { id: "医生", title: "医生/护理", desc: "针对长时间手术站立或巡房走动。", icon: Activity },
    { id: "教师", title: "教师/讲师", desc: "缓解下肢静脉压力与嗓音劳损。", icon: Sun },
    { id: "金融", title: "金融/分析师", desc: "释放高压决策后的交感神经亢奋。", icon: Target },
    { id: "白领", title: "白领/行政", desc: "纠正圆肩驼背与腕管压力。", icon: Coffee },
    { id: "厨师", title: "厨师/餐饮", desc: "针对手腕筋膜劳损与重心倾斜。", icon: Sparkles },
    { id: "建筑", title: "建筑/工地", desc: "针对重体力负重后的脊柱卸载。", icon: Dumbbell },
    { id: "主播", title: "主播/网红", desc: "针对长时间坐姿与表情肌疲劳。", icon: Star },
    { id: "司机", title: "司机/驾驶", desc: "激活长期制动下的腰背深层肌。", icon: Train },
    { id: "更多职业", title: "更多职业...", desc: "系统将根据您的行业深度匹配。", icon: Briefcase },
  ],
  "Interest": [
    { id: "电竞", title: "电竞/游戏", desc: "提升神经反应速度与手指微操。", icon: Zap },
    { id: "钢琴", title: "钢琴/乐器", desc: "强化手指独立性与前臂耐力。", icon: Music },
    { id: "绘画", title: "绘画/艺术", desc: "调节悬腕稳定与脊柱中轴。", icon: Brush },
    { id: "乒乓球", title: "乒乓球", desc: "提升步法启动与手眼耦合。", icon: Trophy },
    { id: "网球", title: "网球/羽球", desc: "强化动力链传导与肩袖稳定。", icon: Target },
    { id: "滑板", title: "滑板/极限", desc: "提升本体感受与落地缓冲能力。", icon: Activity },
    { id: "摄影", title: "摄影/运镜", desc: "强化负重持机稳定与腰部支撑。", icon: Briefcase },
    { id: "阅读", title: "深度阅读", desc: "重置长时间俯首后的眼周与颈部。", icon: Moon },
    { id: "更多兴趣", title: "更多兴趣...", desc: "系统正扫描您的热爱维度。", icon: Star },
  ],
  "Life": [
    { id: "改善睡眠", title: "深度助眠", desc: "引导大脑从高频放电转入深度修复。", icon: Moon },
    { id: "肌肉疲劳", title: "疲劳重置", desc: "全身性筋膜松解，找回身体通透感。", icon: RefreshCw },
    { id: "呼吸调节", title: "呼吸重塑", desc: "优化膈肌功能，提升血液含氧量。", icon: Wind },
    { id: "晨间唤醒", title: "活力泵感", desc: "快速激活神经系统，消除晨起僵硬。", icon: Sun },
    { id: "久坐排毒", title: "久坐疏通", desc: "激活下肢淋巴循环，缓解腿部水肿。", icon: RefreshCw },
    { id: "情绪压力", title: "焦虑释放", desc: "通过节奏性运动平复边缘系统亢奋。", icon: Wind },
  ],
  "Appearance": [
    { id: "有氧", title: "高效有氧", desc: "提升心肺效率，加速全身代谢循环。", icon: Activity },
    { id: "HIIT", title: "高强度间歇", desc: "极致燃脂，挑战心血管适应极限。", icon: Zap },
    { id: "腰腹", title: "腰腹雕刻", desc: "无氧核心强化，构建强悍身体中轴。", icon: Target },
    { id: "臀腿", title: "下肢力量", desc: "无氧深层激活，重塑腿部与臀部曲线。", icon: Dumbbell },
    { id: "背部", title: "挺拔背部", desc: "纠正体态，强化背部深层支撑肌群。", icon: ArrowUp },
    { id: "长高", title: "潜力延展", desc: "科学延展间隙，找回被压缩的视觉高度。", icon: ArrowUp },
  ],
};

const SUB_GOAL_DIAGNOSIS: Record<string, string> = {
  "程序员": "代码逻辑的严密需要大脑高频放电，但身体却陷入了‘终端僵死’。诊断结果：需要深层脊柱唤醒。",
  "设计师": "长期侧重一侧画板导致脊柱侧倾。系统将为您匹配‘左右平衡’与‘色彩感知激活’方案。",
  "医生": "长时间高度专注与静力性站立。方案：下肢静脉减压与腰椎深层肌肉‘微动’重置。",
  "教师": "重心在双腿间频繁切换且伴随嗓音过载。方案：下肢静脉疏通与呼吸节奏同步优化。",
  "电竞": "竞技状态需要极高的神经肌肉耦合。方案：强化横向制动与视觉反应链条。",
  "钢琴": "细微动作的精准度取决于近端（肩部）的稳定。我们将构建‘稳如泰山，灵如指尖’的动力系统。",
  "有氧": "心肺系统是身体的引擎。诊断：需要阶梯式负荷，通过增加线粒体活性来提升持久能量。",
  "腰腹": "核心不稳是百病之源。方案：通过无氧静态支撑与多维旋转，构建‘刚性中轴’。",
  "改善睡眠": "大脑处于持续放电状态。诊断：强制性副交感神经介入，通过体温调节诱导深睡。",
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
                你的身体，需要哪种维度的进化？
              </h1>
              <p className="text-muted-foreground text-lg mb-12">从 100+ 细分场景中精准定位您的需求</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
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
                精准定位
              </h1>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto max-h-[60vh] pr-2 custom-scrollbar">
                {SUB_GOALS[goal]?.map((sg) => (
                  <button
                    key={sg.id}
                    onClick={() => handleNext(sg.id)}
                    className="flex items-center p-6 text-left rounded-[1.5rem] bg-card border-2 border-transparent hover:border-primary/20 hover:bg-secondary/30 transition-all duration-300"
                  >
                    <div className="w-10 h-10 bg-primary/5 text-primary rounded-lg flex items-center justify-center mr-4">
                      <sg.icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold mb-0.5">{sg.title}</h3>
                      <p className="text-muted-foreground text-xs leading-relaxed">{sg.desc}</p>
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
              <h2 className="text-3xl font-display font-bold mb-6">生理学补偿诊断</h2>
              <div className="p-10 rounded-[3rem] bg-primary/5 border border-primary/10 mb-12">
                <p className="text-2xl leading-relaxed font-medium">
                  “{SUB_GOAL_DIAGNOSIS[subGoal] || `系统已锁定${subGoal}场景下的生理特征，正在通过运动重塑您的身体动力链。`}”
                </p>
              </div>
              <button
                onClick={() => handleNext("done")}
                className="px-12 py-5 bg-primary text-primary-foreground rounded-full text-xl font-bold hover:scale-105 transition-transform"
              >
                确认并继续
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
                环境限制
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
                时间投入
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
