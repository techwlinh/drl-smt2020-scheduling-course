import { useState, useId } from "react"
import katex from "katex"
import "katex/dist/katex.min.css"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { HelpCircle, CheckCircle2, ShieldCheck, Zap, TrendingUp, TrendingDown } from "lucide-react"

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
  presetAt: number
}

const TUTO_STEPS: StepDetail[] = [
  {
    step: 1,
    title: "1. Lợi thế Dương (A_t > 0) & Giới hạn Cắt cụp Trên",
    subtitle: "Hành động mang lại kết quả tốt hơn kỳ vọng",
    formula: "A_t > 0 \\implies L^{CLIP} = \\min(r_t A_t, (1+\\epsilon)A_t)",
    desc: "Khi hành động mang lại lợi thế dương, Actor muốn tăng xác suất r_t. Tuy nhiên nếu r_t > 1+ε, hàm Loss bị xén bằng (1+ε)A_t. Gradient bằng 0 ở vùng này, ngăn Actor tự tin thái quá chỉ qua một bước cập nhật.",
    presetAt: 1.5,
  },
  {
    step: 2,
    title: "2. Lợi thế Âm (A_t < 0) & Giới hạn Cắt cụp Dưới",
    subtitle: "Hành động mang lại kết quả tệ hơn kỳ vọng",
    formula: "A_t < 0 \\implies L^{CLIP} = \\min(r_t A_t, (1-\\epsilon)A_t)",
    desc: "Khi hành động bị phạt (A_t < 0), Actor muốn giảm xác suất r_t. Nếu r_t < 1-ε, hàm Loss bị xén bằng (1-ε)A_t, ngăn chặn việc triệt hạ quá mức chính sách cũ.",
    presetAt: -1.5,
  },
  {
    step: 3,
    title: "3. Tổng hợp Hàm Tổn thất PPO Total Loss",
    subtitle: "Policy Loss + Value Loss + Entropy Bonus",
    formula: "L^{PPO}(\\theta) = L^{CLIP}(\\theta) - c_1 L^{VF}(\\theta) + c_2 S[\\pi_\\theta](s_t)",
    desc: "Tối ưu đồng thời 3 thành phần: Clipped Policy Loss giúp học chính sách an toàn, Value Loss tinh chỉnh Critic, và Entropy Bonus ngăn tác nhân sớm mắc kẹt vào cực trị cục bộ.",
    presetAt: 1.2,
  },
  {
    step: 4,
    title: "4. Ứng dụng Huấn luyện 1.000.000 bước SMT2020",
    subtitle: "Ổn định bền bỉ trên nhà máy bán dẫn phức tạp",
    formula: "\\text{PPO (Hyperparameters: } \\epsilon=0.2, \\gamma=0.99, \\lambda=0.95)",
    desc: "Nhờ cơ chế xén an toàn, tác nhân PPO có thể học liên tục qua 1M bước trong PySCFabSim mà không sợ sụp đổ chính sách, đạt được sự cân bằng tối ưu giữa Makespan và Tardiness.",
    presetAt: 1.0,
  },
]

export function PpoClippingViz() {
  const atSliderId = useId()
  const epsSliderId = useId()
  const rtSliderId = useId()

  const [activeStep, setActiveStep] = useState<number>(1)
  const [advantage, setAdvantage] = useState<number>(1.5)
  const [epsilon, setEpsilon] = useState<number>(0.20)
  const [currentRt, setCurrentRt] = useState<number>(1.35)
  const [showGuide, setShowGuide] = useState<boolean>(true)

  const activeStepInfo = TUTO_STEPS[activeStep - 1]

  const applyStepPreset = (stepNum: number) => {
    setActiveStep(stepNum)
    const st = TUTO_STEPS[stepNum - 1]
    setAdvantage(st.presetAt)
    if (st.presetAt > 0) {
      setCurrentRt(1.35)
    } else {
      setCurrentRt(0.70)
    }
  }

  // Generate SVG curve points for r_t from 0.5 to 1.5
  const svgWidth = 600
  const svgHeight = 280
  const paddingLeft = 60
  const paddingRight = 30
  const paddingTop = 30
  const paddingBottom = 40

  const rMin = 0.5
  const rMax = 1.5

  // Y axis bounds depending on Advantage
  const maxAbsA = Math.max(0.5, Math.abs(advantage))
  const yMinVal = -maxAbsA * 1.6
  const yMaxVal = maxAbsA * 1.6

  const mapX = (r: number) => paddingLeft + ((r - rMin) / (rMax - rMin)) * (svgWidth - paddingLeft - paddingRight)
  const mapY = (val: number) => svgHeight - paddingBottom - ((val - yMinVal) / (yMaxVal - yMinVal)) * (svgHeight - paddingTop - paddingBottom)

  // Compute points along r_t axis
  const stepsCount = 100
  const unclippedPoints: string[] = []
  const clippedPoints: string[] = []
  const minObjectivePoints: string[] = []

  for (let i = 0; i <= stepsCount; i++) {
    const r = rMin + (i / stepsCount) * (rMax - rMin)
    const unclipped = r * advantage
    const clippedVal = Math.min(1 + epsilon, Math.max(1 - epsilon, r)) * advantage
    const minVal = Math.min(unclipped, clippedVal)

    const cx = mapX(r)
    const cyUnclip = mapY(unclipped)
    const cyClip = mapY(clippedVal)
    const cyMin = mapY(minVal)

    unclippedPoints.push(`${cx},${cyUnclip}`)
    clippedPoints.push(`${cx},${cyClip}`)
    minObjectivePoints.push(`${cx},${cyMin}`)
  }

  // Current probe point calculations
  const probeUnclipped = currentRt * advantage
  const probeClipped = Math.min(1 + epsilon, Math.max(1 - epsilon, currentRt)) * advantage
  const probeMin = Math.min(probeUnclipped, probeClipped)
  const isClippedHere = Math.abs(probeMin - probeUnclipped) > 0.001

  return (
    <VizFrame
      title="Đồ thị Động Tương tác Hàm Mục tiêu PPO Clipping (Clipped Policy Objective)"
      honestyLabel="Mô phỏng đường cong PPO Min Objective theo Tỷ lệ chính sách r_t(θ), Lợi thế A_t và Hệ số xén ε"
    >
      <div className="space-y-4 bg-transparent p-2 sm:p-4 rounded-xl text-slate-900 dark:text-slate-100 min-h-[660px] flex flex-col justify-between">
        
        {/* Top Header Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-800/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              PPO CLIPPING SIMULATOR
            </span>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mô phỏng Cơ chế Xén An toàn PPO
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

        {/* Guided Step Walkthrough Header */}
        {showGuide && (
          <div className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 space-y-2.5 transition-all shadow-sm">
            <div className="flex items-center justify-between border-b border-purple-100 dark:border-purple-900/40 pb-1.5">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-600 text-white">
                  TUTORIAL HƯỚNG DẪN 4 BƯỚC
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Bấm chọn từng kịch bản để xem đường cong PPO Clipping tương ứng
                </span>
              </div>
              <span className="text-[11px] font-mono text-purple-700 dark:text-purple-300 font-bold">
                Bước {activeStep} / 4
              </span>
            </div>

            {/* 4 Step Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TUTO_STEPS.map((s) => {
                const isActive = activeStep === s.step
                return (
                  <div
                    key={s.step}
                    onClick={() => applyStepPreset(s.step)}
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

        {/* Sliders & Controls Panel */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50/80 dark:bg-slate-950/80 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
          
          {/* Slider 1: Advantage A_t */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <label htmlFor={atSliderId} className="font-semibold flex items-center gap-1">
                {advantage >= 0 ? <TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> : <TrendingDown className="w-3.5 h-3.5 text-rose-500" />}
                Lợi thế Advantage <MathFormula math="A_t" />:
              </label>
              <span className={`font-mono font-bold px-2 py-0.5 rounded text-xs ${advantage >= 0 ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300" : "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300"}`}>
                {advantage > 0 ? `+${advantage.toFixed(2)}` : advantage.toFixed(2)}
              </span>
            </div>
            <input
              id={atSliderId}
              type="range"
              min={-2.0}
              max={2.0}
              step={0.1}
              value={advantage}
              onChange={(e) => setAdvantage(parseFloat(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg"
            />
            <div className="flex gap-1 pt-1">
              <Button size="sm" variant="outline" className="h-6 text-[10px] px-2" onClick={() => setAdvantage(1.5)}>
                A_t = +1.5 (Tốt)
              </Button>
              <Button size="sm" variant="outline" className="h-6 text-[10px] px-2" onClick={() => setAdvantage(-1.5)}>
                A_t = -1.5 (Phạt)
              </Button>
            </div>
          </div>

          {/* Slider 2: Epsilon */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <label htmlFor={epsSliderId} className="font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-purple-500" />
                Hệ số Cắt cụp <MathFormula math="\epsilon" />:
              </label>
              <span className="font-mono font-bold px-2 py-0.5 rounded text-xs bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                {epsilon.toFixed(2)}
              </span>
            </div>
            <input
              id={epsSliderId}
              type="range"
              min={0.05}
              max={0.35}
              step={0.01}
              value={epsilon}
              onChange={(e) => setEpsilon(parseFloat(e.target.value))}
              className="w-full accent-purple-600 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg"
            />
            <p className="text-[10px] text-slate-500">
              Khoảng an toàn: <MathFormula math={`[${(1-epsilon).toFixed(2)}, ${(1+epsilon).toFixed(2)}]`} />
            </p>
          </div>

          {/* Slider 3: Current Policy Ratio r_t */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <label htmlFor={rtSliderId} className="font-semibold flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                Tỷ lệ chính sách <MathFormula math="r_t(\theta)" />:
              </label>
              <span className="font-mono font-bold px-2 py-0.5 rounded text-xs bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                {currentRt.toFixed(2)}
              </span>
            </div>
            <input
              id={rtSliderId}
              type="range"
              min={0.50}
              max={1.50}
              step={0.01}
              value={currentRt}
              onChange={(e) => setCurrentRt(parseFloat(e.target.value))}
              className="w-full accent-amber-600 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg"
            />
            <p className="text-[10px] text-slate-500">
              Trạng thái: <strong className={isClippedHere ? "text-amber-600 dark:text-amber-400 font-bold" : "text-emerald-600 dark:text-emerald-400"}>
                {isClippedHere ? "Đang bị Cắt cụp (Clipped)" : "Trong khoảng An toàn"}
              </strong>
            </p>
          </div>

        </div>

        {/* Central Interactive SVG Plot */}
        <div className="relative w-full overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/50 p-2 shadow-inner">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto" fill="none">
            {/* Background Grid */}
            <line x1={paddingLeft} y1={mapY(0)} x2={svgWidth - paddingRight} y2={mapY(0)} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 3" />
            <line x1={mapX(1.0)} y1={paddingTop} x2={mapX(1.0)} y2={svgHeight - paddingBottom} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 3" />

            {/* Clipping boundary vertical lines (1 - epsilon) and (1 + epsilon) */}
            <line x1={mapX(1 - epsilon)} y1={paddingTop} x2={mapX(1 - epsilon)} y2={svgHeight - paddingBottom} stroke="#a855f7" strokeWidth="1.2" strokeDasharray="4 4" />
            <line x1={mapX(1 + epsilon)} y1={paddingTop} x2={mapX(1 + epsilon)} y2={svgHeight - paddingBottom} stroke="#a855f7" strokeWidth="1.2" strokeDasharray="4 4" />

            <rect x={mapX(1 - epsilon)} y={paddingTop} width={mapX(1 + epsilon) - mapX(1 - epsilon)} height={svgHeight - paddingTop - paddingBottom} fill="#a855f7" fillOpacity="0.06" />

            {/* Curve 1: Unclipped Objective (Dashed Blue-gray) */}
            <polyline points={unclippedPoints.join(" ")} stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 3" fill="none" />

            {/* Curve 2: Clipped Objective (Dashed Purple) */}
            <polyline points={clippedPoints.join(" ")} stroke="#c084fc" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />

            {/* Curve 3: PPO Min Objective (Solid Bold Curve) */}
            <polyline points={minObjectivePoints.join(" ")} stroke={advantage >= 0 ? "#10b981" : "#e11d48"} strokeWidth="3.5" strokeLinecap="round" fill="none" />

            {/* Current Probe Marker Point */}
            <g transform={`translate(${mapX(currentRt)}, ${mapY(probeMin)})`}>
              <circle r="7" fill={isClippedHere ? "#f59e0b" : "#10b981"} stroke="#ffffff" strokeWidth="2" className="animate-pulse" />
              <circle r="12" fill={isClippedHere ? "#f59e0b" : "#10b981"} fillOpacity="0.2" />
            </g>

            {/* Labels and Axis Text */}
            <text x={mapX(1.0)} y={svgHeight - 12} textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 font-mono" fontSize="11">r_t = 1.0</text>
            <text x={mapX(1 - epsilon)} y={svgHeight - 12} textAnchor="middle" className="fill-purple-600 dark:fill-purple-400 font-mono font-bold" fontSize="10">1-ε</text>
            <text x={mapX(1 + epsilon)} y={svgHeight - 12} textAnchor="middle" className="fill-purple-600 dark:fill-purple-400 font-mono font-bold" fontSize="10">1+ε</text>
            <text x={svgWidth - paddingRight} y={svgHeight - 12} textAnchor="end" className="fill-slate-500 font-bold" fontSize="11">Tỷ lệ r_t(θ)</text>

            <text x={15} y={paddingTop - 10} className="fill-slate-500 font-bold" fontSize="11">Loss L^CLIP</text>

            {/* Legend */}
            <g transform={`translate(${paddingLeft + 10}, ${paddingTop + 10})`}>
              <rect x="0" y="0" width="220" height="60" rx="6" className="fill-white/90 dark:fill-slate-900/90 stroke-slate-200 dark:stroke-slate-800" strokeWidth="1" />
              
              <line x1="10" y1="15" x2="30" y2="15" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 2" />
              <text x="36" y="18" className="fill-slate-600 dark:fill-slate-400" fontSize="10">Unclipped Loss (r_t * A_t)</text>

              <line x1="10" y1="32" x2="30" y2="32" stroke="#c084fc" strokeWidth="1.5" strokeDasharray="3 3" />
              <text x="36" y="35" className="fill-purple-600 dark:fill-purple-400" fontSize="10">Clipped Loss (clip * A_t)</text>

              <line x1="10" y1="49" x2="30" y2="49" stroke={advantage >= 0 ? "#10b981" : "#e11d48"} strokeWidth="3" />
              <text x="36" y="52" className="fill-slate-900 dark:fill-slate-100 font-bold" fontSize="10">PPO Min Objective L^CLIP</text>
            </g>
          </svg>
        </div>

        {/* Dynamic Probe Calculation Box */}
        <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/70 space-y-2 backdrop-blur-sm shadow-sm">
          <div className="font-bold text-xs border-b border-slate-100 dark:border-slate-800 pb-1 text-slate-900 dark:text-slate-100 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              Giá trị Tính toán thực tế tại điểm <MathFormula math={`r_t = ${currentRt.toFixed(2)}`} />:
            </span>
            <span className="text-indigo-600 dark:text-indigo-400 font-mono text-[10px]">Render KaTeX</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
            <div className="p-2 rounded-lg bg-slate-100/60 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 font-sans font-bold mb-1">Unclipped Loss:</div>
              <div className="font-bold text-slate-800 dark:text-slate-200">
                {probeUnclipped.toFixed(3)}
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                <MathFormula math={`r_t A_t = ${currentRt.toFixed(2)} \\times ${advantage.toFixed(2)}`} />
              </div>
            </div>

            <div className="p-2 rounded-lg bg-purple-50/50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/40">
              <div className="text-[10px] text-purple-600 dark:text-purple-400 font-sans font-bold mb-1">Clipped Loss:</div>
              <div className="font-bold text-purple-700 dark:text-purple-300">
                {probeClipped.toFixed(3)}
              </div>
              <div className="text-[10px] text-purple-400 mt-1">
                <MathFormula math={`\\text{clip}(r_t) = ${Math.min(1 + epsilon, Math.max(1 - epsilon, currentRt)).toFixed(2)}`} />
              </div>
            </div>

            <div className={`p-2 rounded-lg border font-bold transition-all ${isClippedHere ? "bg-amber-100/70 dark:bg-amber-950/60 border-amber-400 text-amber-700 dark:text-amber-300" : "bg-emerald-100/70 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-300"}`}>
              <div className="text-[10px] font-sans mb-1 flex items-center justify-between">
                <span>PPO Objective L^CLIP:</span>
                {isClippedHere ? <span className="px-1.5 py-0.2 rounded text-[9px] bg-amber-500 text-white font-bold">CLIPPED</span> : <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-600 text-white font-bold">SAFE</span>}
              </div>
              <div className="text-sm">
                {probeMin.toFixed(3)}
              </div>
              <div className="text-[10px] opacity-80 mt-1 font-sans font-normal">
                {isClippedHere ? "Đã xén để bảo vệ chính sách" : "Hành động cập nhật an toàn"}
              </div>
            </div>
          </div>
        </div>

      </div>
    </VizFrame>
  )
}
