import { useState, useEffect, useRef } from "react"
import katex from "katex"
import "katex/dist/katex.min.css"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { Play, Pause, RotateCcw, SkipForward, HelpCircle, CheckCircle2, Zap } from "lucide-react"

function MathFormula({ math, className = "" }: { math: string; className?: string }) {
  try {
    const html = katex.renderToString(math, { throwOnError: false })
    return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
  } catch {
    return <span className={className}>{math}</span>
  }
}

interface StepDetail {
  step: number
  title: string
  subtitle: string
  formula: string
  desc: string
}

const FLOW_STEPS: StepDetail[] = [
  {
    step: 1,
    title: "1. Tương tác & Ghi nhớ Trải nghiệm",
    subtitle: "Environment ➔ Sample Memory",
    formula: "e_n = \\{ s_n, a_n, r_n, s_{n+1} \\}",
    desc: "Tác nhân thực thi hành động a_n (quy tắc Dispatching) vào Environment nhà máy SMT2020. Bộ 4 trải nghiệm thu được được lưu vào bộ đệm Replay Buffer (Sample Memory).",
  },
  {
    step: 2,
    title: "2. Nhánh Diễn viên (Actor NN)",
    subtitle: "Tỷ lệ Chính sách & Clipped Loss L_clip",
    formula: "b_n(\\theta) = \\frac{\\pi_\\theta(a_n | s_n)}{\\pi_{\\theta_{old}}(a_n | s_n)} \\implies \\mathcal{L}^{clip}(\\theta)",
    desc: "Actor NN nhận mẫu trạng thái s_n, xuất phân phối chính sách mới và tính tỷ lệ b_n(θ) so với chính sách cũ. Tỷ lệ này kết hợp với Lợi thế A_n để tạo ra hàm Loss bị xén L_clip(θ).",
  },
  {
    step: 3,
    title: "3. Nhánh Nhà phê bình (Critic NN)",
    subtitle: "Tính Lợi thế A_n & Loss Giá trị L_VF",
    formula: "A_n = Q(s_n, a_n) - V(s_n) \\quad \\text{và } \\mathcal{L}^{VF}(\\theta_v)",
    desc: "Critic NN nhận s_n để tính sai số TD Error δ_n và đại lượng Lợi thế A_n. Đồng thời Critic tính Loss giá trị L_VF để tinh chỉnh khả năng dự đoán V(s).",
  },
  {
    step: 4,
    title: "4. Vòng lặp Cập nhật Trọng số Gradient",
    subtitle: "Gradient Ascent (Actor) & SGD (Critic)",
    formula: "\\theta \\leftarrow \\theta + \\alpha \\nabla \\mathcal{L}^{clip} \\quad \\text{và } \\theta_v \\leftarrow \\theta_v - \\beta \\nabla \\mathcal{L}^{VF}",
    desc: "Hai vòng lặp tối ưu độc lập: Actor áp dụng Stochastic Gradient Ascent trên L_clip(θ) để tăng chọn hành động tốt; Critic áp dụng SGD trên L_VF để chuẩn hóa đánh giá.",
  },
]

export function ActorCriticPpoFlowViz() {
  const [activeStep, setActiveStep] = useState<number>(1)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [showGuide, setShowGuide] = useState<boolean>(true)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Step advancement
  const advanceStep = () => {
    setActiveStep((prev) => (prev >= 4 ? 1 : prev + 1))
  }

  // Auto-play loop
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        advanceStep()
      }, 2500)
    } else if (timerRef.current) {
      clearInterval(timerRef.current)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [isPlaying, activeStep])

  const activeStepInfo = FLOW_STEPS[activeStep - 1]

  // Helper to determine node opacity based on current step
  const isNodeActive = (nodes: number[]) => nodes.includes(activeStep)

  return (
    <VizFrame
      title="Sơ đồ Luồng Động Kiến trúc Actor-Critic PPO (KaTeX Math Rendering & Căn chỉnh Chuẩn)"
      honestyLabel="Sơ đồ vector trực quan hóa luồng tương tác — Đã điều chỉnh khối Environment căn giữa hoàn hảo với Actor NN"
    >
      {/* Main Transparent Container */}
      <div className="space-y-4 bg-transparent p-2 sm:p-4 rounded-xl text-slate-900 dark:text-slate-100 min-h-[660px] flex flex-col justify-between">
        
        {/* Top Control Bar */}
        <div className="space-y-3 border-b border-slate-200/60 dark:border-slate-800/60 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                PPO FLOW DIAGRAM
              </span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mô phỏng Luồng Học Actor & Critic
              </span>
            </div>

            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7 px-2 text-purple-600 dark:text-purple-400 font-semibold hover:bg-purple-50 dark:hover:bg-purple-950/40"
              onClick={() => setShowGuide(!showGuide)}
            >
              <HelpCircle className="w-3.5 h-3.5 mr-1" />
              {showGuide ? "Ẩn hướng dẫn" : "Hiện hướng dẫn Step"}
            </Button>
          </div>

          {/* Action execution buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 dark:bg-slate-950/80 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                className="h-8 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
                onClick={advanceStep}
              >
                <SkipForward className="w-3.5 h-3.5 mr-1" />
                Bước tiếp (Bước {activeStep}/4)
              </Button>

              <Button
                size="sm"
                variant={isPlaying ? "destructive" : "default"}
                className={`h-8 text-xs font-semibold ${!isPlaying ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""}`}
                onClick={() => setIsPlaying(!isPlaying)}
              >
                {isPlaying ? <><Pause className="w-3.5 h-3.5 mr-1" /> Tạm dừng</> : <><Play className="w-3.5 h-3.5 mr-1" /> Tự động chạy</>}
              </Button>

              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-xs text-slate-600 dark:text-slate-400"
                onClick={() => {
                  setActiveStep(1)
                  setIsPlaying(false)
                }}
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1" /> Đặt lại (Bước 1)
              </Button>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-slate-500">Bước hiện tại:</span>
              <span className="px-2 py-0.5 rounded font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
                Bước {activeStep}: {activeStepInfo.title.split(". ")[1]}
              </span>
            </div>
          </div>
        </div>

        {/* Guided Step Walkthrough Cards */}
        {showGuide && (
          <div className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 space-y-2.5 transition-all shadow-sm">
            <div className="flex items-center justify-between border-b border-purple-100 dark:border-purple-900/40 pb-1.5">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-600 text-white">
                  HƯỚNG DẪN TỪNG BƯỚC (SƠ ĐỒ CĂN CHUẨN PIXEL)
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Bấm nút "Bước tiếp" hoặc bấm vào từng thẻ bên dưới
                </span>
              </div>
              <span className="text-[11px] font-mono text-purple-700 dark:text-purple-300 font-bold">
                Bước {activeStep} / 4
              </span>
            </div>

            {/* 4 Step Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {FLOW_STEPS.map((s) => {
                const isActive = activeStep === s.step
                return (
                  <div
                    key={s.step}
                    onClick={() => {
                      setActiveStep(s.step)
                      setIsPlaying(false)
                    }}
                    className={`cursor-pointer p-2 rounded-lg border transition-all text-xs ${
                      isActive
                        ? "border-purple-500 bg-white dark:bg-slate-900 ring-2 ring-purple-500 font-bold shadow-md text-purple-700 dark:text-purple-300 scale-[1.02]"
                        : "border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-slate-500 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`px-1.5 py-0.2 rounded text-[10px] ${isActive ? "bg-purple-600 text-white font-bold" : "bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300"}`}>
                        Bước {s.step}
                      </span>
                      {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />}
                    </div>
                    <p className="truncate text-[11px]">{s.title.split(". ")[1]}</p>
                  </div>
                )
              })}
            </div>

            {/* Active Step Details */}
            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-purple-200 dark:border-purple-900/50 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                  {activeStepInfo.title} — <span className="text-slate-500 font-normal">{activeStepInfo.subtitle}</span>
                </span>
                <span className="font-mono text-purple-700 dark:text-purple-300 font-bold bg-purple-100 dark:bg-purple-950/80 px-2 py-0.5 rounded text-[11px]">
                  <MathFormula math={activeStepInfo.formula} />
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                {activeStepInfo.desc}
              </p>
            </div>
          </div>
        )}

        {/* Central Transparent Animated SVG Diagram with Pixel-Perfect Alignment */}
        <div className="relative my-2 w-full overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-950/40 p-2 shadow-inner">
          <style>{`
            @keyframes flowDash {
              0% { stroke-dashoffset: 24; }
              100% { stroke-dashoffset: 0; }
            }
            @keyframes pulseGlow {
              0%, 100% { opacity: 0.5; }
              50% { opacity: 1; }
            }
            .flow-line-anim {
              stroke-dasharray: 6 4;
              animation: flowDash 1.2s linear infinite;
            }
            .pulse-anim {
              animation: pulseGlow 1.6s ease-in-out infinite;
            }
            .dimmed-element {
              opacity: 0.22;
              filter: grayscale(80%);
              transition: all 0.4s ease;
            }
            .highlighted-element {
              opacity: 1;
              filter: none;
              transition: all 0.4s ease;
            }
          `}</style>

          <svg viewBox="0 0 840 450" className="w-full h-auto" fill="none">
            <defs>
              <marker id="flow-arrow-gray" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" className="fill-slate-400 dark:fill-slate-500" />
              </marker>
              <marker id="flow-arrow-green" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#10b981" />
              </marker>
              <marker id="flow-arrow-pink" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#ec4899" />
              </marker>
              <marker id="flow-arrow-blue" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#3b82f6" />
              </marker>
            </defs>

            {/* Outer Actor-Critic PPO Box */}
            <g className={isNodeActive([2, 3, 4]) ? "highlighted-element" : "dimmed-element"}>
              <rect x="200" y="115" width="200" height="215" rx="12" className="stroke-indigo-500/80 dark:stroke-indigo-400/80" strokeWidth="2" strokeDasharray="6 4" fill="none" />
              <text x="215" y="135" className="fill-indigo-600 dark:fill-indigo-400 font-bold" fontSize="11">Actor-Critic PPO</text>
            </g>

            {/* 1. ENVIRONMENT BOX (Centered at x=300 directly above Actor NN) */}
            <g className={`transition-all ${isNodeActive([1]) ? "highlighted-element scale-105" : "dimmed-element"}`}>
              <rect x="220" y="25" width="160" height="52" rx="10" className="fill-white dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-600" strokeWidth={isNodeActive([1]) ? "2.5" : "1.8"} />
              <text x="300" y="48" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 font-bold" fontSize="14">Environment</text>
              <text x="300" y="65" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400" fontSize="10">(Môi trường Fab SMT2020)</text>
            </g>

            {/* 2. SAMPLE MEMORY BOX */}
            <g className={`transition-all ${isNodeActive([1, 2, 3]) ? "highlighted-element" : "dimmed-element"}`}>
              <rect x="25" y="160" width="125" height="120" rx="10" className="fill-white dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-600" strokeWidth={isNodeActive([1]) ? "2.5" : "1.8"} />
              <text x="87" y="215" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 font-bold" fontSize="13">Sample</text>
              <text x="87" y="235" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 font-bold" fontSize="13">Memory</text>
              <text x="87" y="255" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400" fontSize="9">(Replay Buffer)</text>
            </g>

            {/* 3. ACTOR NN BOX (Centered at x=300) */}
            <g className={`transition-all ${isNodeActive([1, 2, 4]) ? "highlighted-element" : "dimmed-element"}`}>
              <rect x="220" y="150" width="160" height="52" rx="10" className="fill-blue-50 dark:fill-blue-950/80 stroke-blue-500 dark:stroke-blue-400" strokeWidth={isNodeActive([2, 4]) ? "3" : "2"} />
              <text x="300" y="171" textAnchor="middle" className="fill-blue-900 dark:fill-blue-100 font-bold" fontSize="13">Actor NN</text>
              <foreignObject x="225" y="176" width="150" height="22" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-[10px] text-blue-600 dark:text-blue-300 font-bold">
                  <MathFormula math="\pi_\theta(a|s)" />
                </div>
              </foreignObject>
            </g>

            {/* 4. CRITIC NN BOX (Centered at x=300) */}
            <g className={`transition-all ${isNodeActive([3, 4]) ? "highlighted-element" : "dimmed-element"}`}>
              <rect x="220" y="255" width="160" height="52" rx="10" className="fill-emerald-50 dark:fill-emerald-950/80 stroke-emerald-500 dark:stroke-emerald-400" strokeWidth={isNodeActive([3, 4]) ? "3" : "2"} />
              <text x="300" y="276" textAnchor="middle" className="fill-emerald-900 dark:fill-emerald-100 font-bold" fontSize="13">Critic NN</text>
              <foreignObject x="225" y="281" width="150" height="22" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-[10px] text-emerald-600 dark:text-emerald-300 font-bold">
                  <MathFormula math="V_{\theta_v}(s)" />
                </div>
              </foreignObject>
            </g>

            {/* 5. b_n(theta) Box with KaTeX */}
            <g className={`transition-all ${isNodeActive([2]) ? "highlighted-element" : "dimmed-element"}`}>
              <rect x="475" y="150" width="95" height="52" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth={isNodeActive([2]) ? "2.5" : "1.5"} />
              <foreignObject x="475" y="150" width="95" height="52" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-900 dark:text-slate-100 font-bold">
                  <MathFormula math="b_n(\theta)" />
                </div>
              </foreignObject>
            </g>

            {/* 6. Advantage A_n Box with KaTeX */}
            <g className={`transition-all ${isNodeActive([2, 3]) ? "highlighted-element" : "dimmed-element"}`}>
              <rect x="475" y="225" width="95" height="45" rx="8" className="fill-white dark:fill-slate-900 stroke-sky-400 dark:stroke-sky-600" strokeWidth={isNodeActive([3]) ? "2.5" : "1.5"} />
              <foreignObject x="475" y="225" width="95" height="45" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-xs text-sky-600 dark:text-sky-400 font-bold">
                  <MathFormula math="A_n" />
                </div>
              </foreignObject>
            </g>

            {/* 7. L_VF Box with KaTeX */}
            <g className={`transition-all ${isNodeActive([3, 4]) ? "highlighted-element" : "dimmed-element"}`}>
              <rect x="475" y="295" width="95" height="45" rx="8" className="fill-white dark:fill-slate-900 stroke-blue-400 dark:stroke-blue-600" strokeWidth={isNodeActive([3, 4]) ? "2.5" : "1.5"} />
              <foreignObject x="475" y="295" width="95" height="45" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-xs text-blue-600 dark:text-blue-400 font-bold">
                  <MathFormula math="\mathcal{L}^{VF}" />
                </div>
              </foreignObject>
            </g>

            {/* 8. L_clip(theta) Box with KaTeX */}
            <g className={`transition-all ${isNodeActive([2, 3, 4]) ? "highlighted-element" : "dimmed-element"}`}>
              <rect x="670" y="195" width="130" height="70" rx="12" className="fill-pink-50 dark:fill-pink-950/80 stroke-pink-500 dark:stroke-pink-400" strokeWidth={isNodeActive([2, 4]) ? "3" : "2"} />
              <foreignObject x="670" y="195" width="130" height="70" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-sm text-pink-700 dark:text-pink-200 font-bold">
                  <MathFormula math="\mathcal{L}^{clip}(\theta)" />
                </div>
              </foreignObject>
            </g>

            {/* CONNECTIONS & FLOW ANIMATIONS (Perfectly Aligned) */}

            {/* Flow 1: Env (220,51) -> Sample Memory (87.5, 160) */}
            <g className={isNodeActive([1]) ? "highlighted-element" : "dimmed-element"}>
              <path d="M 220 51 L 87.5 51 L 87.5 160" className={`stroke-slate-400 dark:stroke-slate-500 ${isNodeActive([1]) ? "flow-line-anim" : ""}`} strokeWidth="2.2" fill="none" markerEnd="url(#flow-arrow-gray)" />
              <foreignObject x="65" y="34" width="175" height="28" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-800 dark:text-slate-200 font-bold bg-slate-100/90 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 rounded px-1 shadow-sm">
                  <MathFormula math="e_n = \{s_n, a_n, r_n, s_{n+1}\}" />
                </div>
              </foreignObject>
            </g>

            {/* Action: Actor NN (300, 150) -> Environment (300, 77) (Straight Up Vector) */}
            <g className={isNodeActive([1]) ? "highlighted-element" : "dimmed-element"}>
              <path d="M 300 150 L 300 77" className={`stroke-emerald-500 ${isNodeActive([1]) ? "flow-line-anim" : ""}`} strokeWidth="2.5" fill="none" markerEnd="url(#flow-arrow-green)" />
              <rect x="277.5" y="98" width="45" height="20" rx="4" fill="#064e3b" stroke="#10b981" strokeWidth="1" />
              <text x="300" y="112" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontWeight="bold" fontStyle="italic">action</text>
            </g>

            {/* Sample Memory (150, 220) -> Split to Actor (220, 176) & Critic (220, 281) */}
            <g className={isNodeActive([2, 3]) ? "highlighted-element" : "dimmed-element"}>
              <path d="M 150 220 L 180 220 L 180 176 L 220 176" className={`stroke-slate-400 dark:stroke-slate-500 ${isNodeActive([2]) ? "flow-line-anim" : ""}`} strokeWidth="2" fill="none" markerEnd="url(#flow-arrow-gray)" />
              <path d="M 180 220 L 180 281 L 220 281" className={`stroke-slate-400 dark:stroke-slate-500 ${isNodeActive([3]) ? "flow-line-anim" : ""}`} strokeWidth="2" fill="none" markerEnd="url(#flow-arrow-gray)" />
            </g>

            {/* Actor NN (380, 176) -> b_n(theta) (475, 176) */}
            <g className={isNodeActive([2]) ? "highlighted-element" : "dimmed-element"}>
              <path d="M 380 176 L 475 176" className={`stroke-slate-400 dark:stroke-slate-500 ${isNodeActive([2]) ? "flow-line-anim" : ""}`} strokeWidth="2.2" fill="none" markerEnd="url(#flow-arrow-gray)" />
              <foreignObject x="375" y="146" width="100" height="28" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-[9px] text-rose-600 dark:text-rose-400 font-bold">
                  <MathFormula math="\frac{\pi_\theta(a_n|s_n)}{\pi_{\theta_{old}}(a_n|s_n)}" />
                </div>
              </foreignObject>
            </g>

            {/* b_n(theta) (570, 176) -> L_clip (670, 215) */}
            <g className={isNodeActive([2]) ? "highlighted-element" : "dimmed-element"}>
              <path d="M 570 176 L 620 176 L 620 215 L 670 215" className={`stroke-slate-400 dark:stroke-slate-500 ${isNodeActive([2]) ? "flow-line-anim" : ""}`} strokeWidth="2.2" fill="none" markerEnd="url(#flow-arrow-gray)" />
            </g>

            {/* Critic NN (380, 281) -> A_n (475, 247) & L_VF (475, 317) */}
            <g className={isNodeActive([3]) ? "highlighted-element" : "dimmed-element"}>
              <path d="M 380 281 L 430 281 L 430 247.5 L 475 247.5" className={`stroke-slate-400 dark:stroke-slate-500 ${isNodeActive([3]) ? "flow-line-anim" : ""}`} strokeWidth="2.2" fill="none" markerEnd="url(#flow-arrow-gray)" />
              <foreignObject x="405" y="222" width="45" height="25" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-xs text-sky-600 dark:text-sky-400 font-bold">
                  <MathFormula math="\delta_n" />
                </div>
              </foreignObject>

              <path d="M 430 281 L 430 317.5 L 475 317.5" className={`stroke-slate-400 dark:stroke-slate-500 ${isNodeActive([3]) ? "flow-line-anim" : ""}`} strokeWidth="2.2" fill="none" markerEnd="url(#flow-arrow-gray)" />
              <foreignObject x="385" y="322" width="85" height="25" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-[9px] text-slate-500 font-bold">
                  <MathFormula math="\frac{V(s_n)}{V(s_{n+1})}" />
                </div>
              </foreignObject>
            </g>

            {/* A_n (570, 247) -> L_clip (670, 247) */}
            <g className={isNodeActive([2, 3]) ? "highlighted-element" : "dimmed-element"}>
              <path d="M 570 247.5 L 670 247.5" className={`stroke-slate-400 dark:stroke-slate-500 ${isNodeActive([3]) ? "flow-line-anim" : ""}`} strokeWidth="2" fill="none" markerEnd="url(#flow-arrow-gray)" />
            </g>

            {/* BACKPROP LOOPS WITH GLOW PULSE AND KATEX */}

            {/* Pink Loop: L_clip (735, 195) -> Actor NN (300, 150) */}
            <g className={isNodeActive([4]) ? "highlighted-element" : "dimmed-element"}>
              <path d="M 735 195 C 735 90, 390 90, 315 150" className={`stroke-pink-500 ${isNodeActive([4]) ? "flow-line-anim pulse-anim" : ""}`} strokeWidth="3" fill="none" markerEnd="url(#flow-arrow-pink)" />
              <foreignObject x="380" y="74" width="320" height="28" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-[10px] text-pink-600 dark:text-pink-300 font-bold bg-slate-900/90 border border-pink-500 rounded px-2 shadow-md">
                  <MathFormula math="\text{Gradient Ascent trên } \mathcal{L}^{clip} \text{ (Cập nhật } \theta)" />
                </div>
              </foreignObject>
            </g>

            {/* Blue Loop: L_VF (522, 340) -> Critic NN (300, 307) */}
            <g className={isNodeActive([4]) ? "highlighted-element" : "dimmed-element"}>
              <path d="M 522 340 C 522 415, 330 415, 300 307" className={`stroke-blue-500 ${isNodeActive([4]) ? "flow-line-anim pulse-anim" : ""}`} strokeWidth="3" fill="none" markerEnd="url(#flow-arrow-blue)" />
              <foreignObject x="300" y="396" width="270" height="26" className="overflow-visible pointer-events-none">
                <div className="w-full h-full flex items-center justify-center text-[10px] text-blue-400 font-bold bg-slate-900/90 border border-blue-500 rounded px-2 shadow-md">
                  <MathFormula math="\text{SGD trên } \mathcal{L}^{VF} \text{ (Cập nhật } \theta_v)" />
                </div>
              </foreignObject>
            </g>
          </svg>
        </div>

        {/* Dynamic Formula Display Bar */}
        <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 space-y-2 backdrop-blur-sm shadow-sm">
          <div className="font-bold text-xs border-b border-slate-100 dark:border-slate-800 pb-1 text-slate-900 dark:text-slate-100 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              Công thức Toán học Cốt lõi của Sơ đồ PPO:
            </span>
            <span className="text-indigo-600 dark:text-indigo-400 font-mono text-[10px]">Render KaTeX</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
            <div className={`p-2 rounded-lg transition-all border ${isNodeActive([2, 4]) ? "bg-pink-100/70 dark:bg-pink-950/60 border-pink-400 ring-2 ring-pink-400/50" : "bg-pink-50/50 dark:bg-pink-950/30 border-pink-200 dark:border-pink-900/40 opacity-70"}`}>
              <div className="text-[10px] text-pink-600 dark:text-pink-400 font-sans font-bold mb-1">Actor Loss (Clipped):</div>
              <MathFormula math="\mathcal{L}^{clip}(\theta) = \hat{\mathbb{E}}_t \big[ \min(r_t(\theta)\hat{A}_t, \text{clip}(r_t(\theta), 1-\varepsilon, 1+\varepsilon)\hat{A}_t) \big]" />
            </div>

            <div className={`p-2 rounded-lg transition-all border ${isNodeActive([3, 4]) ? "bg-blue-100/70 dark:bg-blue-950/60 border-blue-400 ring-2 ring-blue-400/50" : "bg-blue-50/50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/40 opacity-70"}`}>
              <div className="text-[10px] text-blue-600 dark:text-blue-400 font-sans font-bold mb-1">Critic Value Loss:</div>
              <MathFormula math="\mathcal{L}^{VF}(\theta_v) = \frac{1}{2} \big( V_{\theta_v}(s_t) - V_t^{target} \big)^2" />
            </div>

            <div className={`p-2 rounded-lg transition-all border ${isNodeActive([3]) ? "bg-emerald-100/70 dark:bg-emerald-950/60 border-emerald-400 ring-2 ring-emerald-400/50" : "bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/40 opacity-70"}`}>
              <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-sans font-bold mb-1">Advantage Function:</div>
              <MathFormula math="\hat{A}_t = \delta_t + (\gamma \lambda) \delta_{t+1} + \dots = R_t - V(s_t)" />
            </div>
          </div>
        </div>

      </div>
    </VizFrame>
  )
}
