import { useState, useMemo, useEffect, useRef } from "react"
import katex from "katex"
import "katex/dist/katex.min.css"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { Play, Pause, RotateCcw, SkipForward, FastForward, HelpCircle, CheckCircle2 } from "lucide-react"

// Component to render LaTeX formulas via KaTeX
function MathFormula({ math, className = "" }: { math: string; className?: string }) {
  try {
    const html = katex.renderToString(math, { throwOnError: false })
    return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
  } catch {
    return <span className={className}>{math}</span>
  }
}

// Guided Tutorial Step Definition
interface StepInfo {
  step: number
  title: string
  subtitle: string
  formula: string
  explanationMath: {
    textBefore: string
    math1?: string
    textMid?: string
    math2?: string
    textAfter?: string
  }
  color: string
  badgeBg: string
}

const TUTORIAL_STEPS: StepInfo[] = [
  {
    step: 1,
    title: "1. Lan truyền xuôi (Forward Pass)",
    subtitle: "Dự đoán giá trị Q hiện tại từ mạng nơ-ron",
    formula: "Q(s, a; \\theta) = \\theta_0 + \\theta_1 \\cdot s",
    explanationMath: {
      textBefore: "Mạng nơ-ron nhận trạng thái hiện tại ",
      math1: "s",
      textMid: " (ví dụ: CR=1.5) và bộ trọng số ",
      math2: "\\theta",
      textAfter: " hiện tại để tính điểm Q dự đoán cho hành động a.",
    },
    color: "border-blue-500 text-blue-700 dark:text-blue-400",
    badgeBg: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  },
  {
    step: 2,
    title: "2. Tính mục tiêu TD (TD Target)",
    subtitle: "Xác định 'nhãn đúng' tạm thời dựa trên phương trình Bellman",
    formula: "y = r + \\gamma \\max_{a'} Q(s', a'; \\theta)",
    explanationMath: {
      textBefore: "Kết hợp phần thưởng ",
      math1: "r",
      textMid: " nhận được ngay lập tức và giá trị tương lai ước tính ",
      math2: "\\gamma \\cdot \\max_{a'} Q(s', a')",
      textAfter: " để làm mục tiêu học tập (TD Target y).",
    },
    color: "border-purple-500 text-purple-700 dark:text-purple-400",
    badgeBg: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300",
  },
  {
    step: 3,
    title: "3. Sai số TD (TD Error) & Loss",
    subtitle: "Đo lường độ lệch giữa dự đoán và mục tiêu",
    formula: "\\delta = y - Q(s, a; \\theta) \\implies Loss = \\frac{1}{2} \\delta^2",
    explanationMath: {
      textBefore: "Sai số TD ",
      math1: "\\delta",
      textMid: " chính là độ chênh lệch giữa mục tiêu TD Target y và dự đoán Q. Hàm mất mát ",
      math2: "L(\\theta) = \\frac{1}{2}\\delta^2",
      textAfter: " đo lường bình phương sai số.",
    },
    color: "border-amber-500 text-amber-700 dark:text-amber-400",
    badgeBg: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
  {
    step: 4,
    title: "4. Cập nhật Gradient Descent",
    subtitle: "Chỉnh sửa trọng số θ để giảm sai số Loss",
    formula: "\\theta \\leftarrow \\theta + \\alpha \\cdot \\delta \\cdot \\nabla_{\\theta} Q(s, a; \\theta)",
    explanationMath: {
      textBefore: "Bộ trọng số ",
      math1: "\\theta",
      textMid: " được cập nhật theo hướng gradient làm giảm Loss với tốc độ học ",
      math2: "\\alpha",
      textAfter: ". Lần sau gặp s, dự đoán Q sẽ tiến gần TD Target hơn!",
    },
    color: "border-emerald-500 text-emerald-700 dark:text-emerald-400",
    badgeBg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
]

// Preset Scenarios
const SCENARIOS = [
  {
    label: "Kịch bản 1: Thưởng lớn r=+10 (Học tăng Q)",
    r: 10,
    gamma: 0.9,
    alpha: 0.1,
    initialTheta0: 1.0,
    initialTheta1: 0.5,
    note: "Phần thưởng dương lớn kéo mục tiêu TD Target lên cao, thúc đẩy trọng số θ tăng để nâng Q-value.",
  },
  {
    label: "Kịch bản 2: Phạt trễ hạn r=-5 (Hạ Q-value)",
    r: -5,
    gamma: 0.9,
    alpha: 0.1,
    initialTheta0: 8.0,
    initialTheta1: 2.0,
    note: "Phần thưởng âm đẩy mục tiêu TD xuống thấp, mạng điều chỉnh trọng số giảm xuống để tránh hành động xấu.",
  },
  {
    label: "Kịch bản 3: Tốc độ học nhỏ α=0.02 (Học mịn)",
    r: 6,
    gamma: 0.9,
    alpha: 0.02,
    initialTheta0: 2.0,
    initialTheta1: 1.0,
    note: "Tốc độ học nhỏ giúp quá trình hội tụ diễn ra rất mịn màng, không bị dao động mạnh.",
  },
]

interface HistoryPoint {
  iteration: number
  qVal: number
  tdTarget: number
  loss: number
  theta0: number
  theta1: number
}

export function TdGradientDescentViz() {
  // State variables for environmental sample (s, a, r, s')
  const stateVal = 1.5 // s feature (e.g. Normalized CR)
  const nextMaxQ = 4.0 // max Q(s', a')

  // Hyperparameters
  const [alpha, setAlpha] = useState<number>(0.1) // Learning rate α
  const [gamma, setGamma] = useState<number>(0.9) // Discount factor γ
  const [reward, setReward] = useState<number>(10) // Immediate reward r

  // Neural network weights (Linear model Q = theta0 + theta1 * s)
  const [theta0, setTheta0] = useState<number>(1.0)
  const [theta1, setTheta1] = useState<number>(0.5)

  // Simulation step state (1 to 4)
  const [activeStep, setActiveStep] = useState<number>(1)
  const [iteration, setIteration] = useState<number>(0)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [showGuide, setShowGuide] = useState<boolean>(true)

  // History for convergence line charts
  const [history, setHistory] = useState<HistoryPoint[]>([
    {
      iteration: 0,
      qVal: 1.0 + 0.5 * 1.5,
      tdTarget: 10 + 0.9 * 4.0,
      loss: 0.5 * Math.pow(10 + 0.9 * 4.0 - (1.0 + 0.5 * 1.5), 2),
      theta0: 1.0,
      theta1: 0.5,
    },
  ])

  // Calculated values for current state
  const currentQ = useMemo(() => theta0 + theta1 * stateVal, [theta0, theta1])
  const tdTarget = useMemo(() => reward + gamma * nextMaxQ, [reward, gamma])
  const tdError = useMemo(() => tdTarget - currentQ, [tdTarget, currentQ])
  const loss = useMemo(() => 0.5 * Math.pow(tdError, 2), [tdError])

  // Timer ref for auto-play loop
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Single step execution inside simulation
  const advanceSubstep = () => {
    if (activeStep < 4) {
      setActiveStep((prev) => prev + 1)
    } else {
      // Step 4 complete -> Apply gradient update to theta
      const grad0 = -tdError * 1.0
      const grad1 = -tdError * stateVal

      const newTheta0 = theta0 - alpha * grad0
      const newTheta1 = theta1 - alpha * grad1

      const newQ = newTheta0 + newTheta1 * stateVal
      const newTdError = tdTarget - newQ
      const newLoss = 0.5 * Math.pow(newTdError, 2)

      setTheta0(newTheta0)
      setTheta1(newTheta1)
      setIteration((prev) => prev + 1)
      setActiveStep(1)

      setHistory((prev) => [
        ...prev.slice(-30), // keep last 30 points
        {
          iteration: iteration + 1,
          qVal: newQ,
          tdTarget: tdTarget,
          loss: newLoss,
          theta0: newTheta0,
          theta1: newTheta1,
        },
      ])
    }
  }

  // Run full iteration (all 4 steps at once)
  const runFullIteration = () => {
    const grad0 = -tdError * 1.0
    const grad1 = -tdError * stateVal

    const newTheta0 = theta0 - alpha * grad0
    const newTheta1 = theta1 - alpha * grad1

    const newQ = newTheta0 + newTheta1 * stateVal
    const newTdError = tdTarget - newQ
    const newLoss = 0.5 * Math.pow(newTdError, 2)

    setTheta0(newTheta0)
    setTheta1(newTheta1)
    setIteration((prev) => prev + 1)
    setActiveStep(1)

    setHistory((prev) => [
      ...prev.slice(-30),
      {
        iteration: iteration + 1,
        qVal: newQ,
        tdTarget: tdTarget,
        loss: newLoss,
        theta0: newTheta0,
        theta1: newTheta1,
      },
    ])
  }

  // Fast forward 10 iterations
  const runTenSteps = () => {
    let t0 = theta0
    let t1 = theta1
    const newHistory = [...history]

    for (let i = 1; i <= 10; i++) {
      const q = t0 + t1 * stateVal
      const err = tdTarget - q
      const g0 = -err * 1.0
      const g1 = -err * stateVal
      t0 = t0 - alpha * g0
      t1 = t1 - alpha * g1

      const updatedQ = t0 + t1 * stateVal
      const updatedErr = tdTarget - updatedQ
      const updatedLoss = 0.5 * Math.pow(updatedErr, 2)

      newHistory.push({
        iteration: iteration + i,
        qVal: updatedQ,
        tdTarget: tdTarget,
        loss: updatedLoss,
        theta0: t0,
        theta1: t1,
      })
    }

    setTheta0(t0)
    setTheta1(t1)
    setIteration((prev) => prev + 10)
    setActiveStep(1)
    setHistory(newHistory.slice(-30))
  }

  // Reset simulation
  const handleReset = () => {
    setIsPlaying(false)
    if (timerRef.current) clearInterval(timerRef.current)
    setTheta0(1.0)
    setTheta1(0.5)
    setIteration(0)
    setActiveStep(1)
    const initQ = 1.0 + 0.5 * stateVal
    const initTarget = reward + gamma * nextMaxQ
    setHistory([
      {
        iteration: 0,
        qVal: initQ,
        tdTarget: initTarget,
        loss: 0.5 * Math.pow(initTarget - initQ, 2),
        theta0: 1.0,
        theta1: 0.5,
      },
    ])
  }

  // Apply scenario preset
  const applyScenario = (sc: (typeof SCENARIOS)[0]) => {
    setIsPlaying(false)
    if (timerRef.current) clearInterval(timerRef.current)
    setReward(sc.r)
    setGamma(sc.gamma)
    setAlpha(sc.alpha)
    setTheta0(sc.initialTheta0)
    setTheta1(sc.initialTheta1)
    setIteration(0)
    setActiveStep(1)

    const initQ = sc.initialTheta0 + sc.initialTheta1 * stateVal
    const initTarget = sc.r + sc.gamma * nextMaxQ
    setHistory([
      {
        iteration: 0,
        qVal: initQ,
        tdTarget: initTarget,
        loss: 0.5 * Math.pow(initTarget - initQ, 2),
        theta0: sc.initialTheta0,
        theta1: sc.initialTheta1,
      },
    ])
  }

  // Auto-play effect
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        runFullIteration()
      }, 400)
    } else if (timerRef.current) {
      clearInterval(timerRef.current)
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [isPlaying, theta0, theta1, alpha, gamma, reward, iteration, history])

  const activeTutorialStep = TUTORIAL_STEPS[activeStep - 1]

  return (
    <VizFrame
      title="Interactive Simulation: TD Learning + Gradient Descent Step-by-Step"
      honestyLabel="Mô phỏng toán học thực tế — Tính toán lan truyền xuôi, TD Target, sai số TD Error và cập nhật Gradient Descent"
    >
      {/* Outer Fixed Layout Container */}
      <div className="space-y-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-slate-900 dark:text-slate-100 min-h-[720px] flex flex-col justify-between">
        
        {/* Top Control Bar & Scenario Presets */}
        <div className="space-y-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Kịch bản thử nghiệm:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {SCENARIOS.map((sc, idx) => (
                  <Button
                    key={idx}
                    variant="outline"
                    size="sm"
                    className="text-xs h-7 px-2.5 bg-slate-50 hover:bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-700"
                    onClick={() => applyScenario(sc)}
                  >
                    {sc.label}
                  </Button>
                ))}
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7 px-2 text-purple-600 dark:text-purple-400 font-semibold hover:bg-purple-50 dark:hover:bg-purple-950/40"
              onClick={() => setShowGuide(!showGuide)}
            >
              <HelpCircle className="w-3.5 h-3.5 mr-1" />
              {showGuide ? "Ẩn hướng dẫn" : "Hiện hướng dẫn Tutorial"}
            </Button>
          </div>

          {/* Action Execution Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                className="h-8 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
                onClick={advanceSubstep}
              >
                <SkipForward className="w-3.5 h-3.5 mr-1" />
                Bước tiếp (Bước {activeStep}/4)
              </Button>

              <Button
                size="sm"
                variant={isPlaying ? "destructive" : "default"}
                className={`h-8 text-xs font-semibold ${
                  !isPlaying ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""
                }`}
                onClick={() => setIsPlaying(!isPlaying)}
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5 mr-1" /> Tạm dừng
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 mr-1" /> Tự động chạy
                  </>
                )}
              </Button>

              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs border-slate-300 dark:border-slate-700"
                onClick={runTenSteps}
              >
                <FastForward className="w-3.5 h-3.5 mr-1" /> +10 Bước học
              </Button>

              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-xs text-slate-600 dark:text-slate-400"
                onClick={handleReset}
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1" /> Đặt lại
              </Button>
            </div>

            <div className="flex items-center gap-3 font-mono text-xs">
              <span className="text-slate-500">Vòng lặp (Epoch): <b className="text-slate-900 dark:text-slate-100 font-bold">{iteration}</b></span>
              <span className="text-purple-600 dark:text-purple-400 font-bold">
                <MathFormula math={`Q(s,a) = ${currentQ.toFixed(2)}`} />
              </span>
              <span className="text-amber-600 dark:text-amber-400 font-bold">
                <MathFormula math={`Loss = ${loss.toFixed(3)}`} />
              </span>
            </div>
          </div>
        </div>

        {/* Guided Tutorial Step Cards */}
        {showGuide && (
          <div className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 space-y-2.5 transition-all shadow-sm">
            <div className="flex items-center justify-between border-b border-purple-100 dark:border-purple-900/40 pb-1.5">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-600 text-white">
                  TUTORIAL HƯỚNG DẪN TƯƠNG TÁC
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  4 Bước cốt lõi của TD Learning + Gradient Descent
                </span>
              </div>
              <span className="text-[11px] font-mono text-purple-700 dark:text-purple-300 font-bold">
                Đang ở: Bước {activeStep} / 4
              </span>
            </div>

            {/* 4 Step Progress Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TUTORIAL_STEPS.map((s) => {
                const isActive = activeStep === s.step
                return (
                  <div
                    key={s.step}
                    onClick={() => setActiveStep(s.step)}
                    className={`cursor-pointer p-2 rounded-lg border transition-all text-xs font-medium ${
                      isActive
                        ? `${s.color} bg-white dark:bg-slate-900 ring-2 ring-purple-500 font-bold shadow-sm`
                        : "border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-slate-500 opacity-80"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`px-1.5 py-0.2 rounded text-[10px] ${s.badgeBg}`}>Bước {s.step}</span>
                      {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />}
                    </div>
                    <p className="truncate text-[11px]">{s.title.split(". ")[1]}</p>
                  </div>
                )
              })}
            </div>

            {/* Active Step Detailed Explanation with rendered KaTeX formulas */}
            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-purple-200 dark:border-purple-900/50 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                  {activeTutorialStep.title} — <span className="text-slate-500 font-normal">{activeTutorialStep.subtitle}</span>
                </span>
                <span className="font-mono text-purple-700 dark:text-purple-300 font-bold bg-purple-100 dark:bg-purple-950/80 px-2 py-0.5 rounded text-[11px]">
                  <MathFormula math={activeTutorialStep.formula} />
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                {activeTutorialStep.explanationMath.textBefore}
                {activeTutorialStep.explanationMath.math1 && (
                  <MathFormula math={activeTutorialStep.explanationMath.math1} className="font-semibold text-blue-600 dark:text-blue-400 px-0.5" />
                )}
                {activeTutorialStep.explanationMath.textMid}
                {activeTutorialStep.explanationMath.math2 && (
                  <MathFormula math={activeTutorialStep.explanationMath.math2} className="font-semibold text-purple-600 dark:text-purple-400 px-0.5" />
                )}
                {activeTutorialStep.explanationMath.textAfter}
              </p>
            </div>
          </div>
        )}

        {/* Central Visualization Grid: Computational Diagram + Live Curves */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          
          {/* Left Panel: Computational Flow & Diagram (7 cols) */}
          <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 p-3.5 flex flex-col justify-between h-[270px] shadow-sm">
            <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1 flex items-center justify-between">
              <span>Sơ đồ Luồng Cập nhật Mạng Nơ-ron (TD + Gradient Descent)</span>
              <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400 font-bold">
                Trạng thái <MathFormula math={`s = ${stateVal}`} />
              </span>
            </div>

            {/* Interactive SVG Computational Graph with Clean Rendered Math Labels */}
            <div className="relative my-1">
              <svg className="w-full h-44 bg-slate-50/60 dark:bg-slate-900/50 rounded-lg" viewBox="0 0 360 170" fill="none">
                {/* State Input Node s */}
                <g>
                  <rect x="15" y="60" width="55" height="40" rx="8" fill="#eff6ff" stroke="#3b82f6" strokeWidth="2" />
                  <text x="42" y="76" textAnchor="middle" fill="#1d4ed8" className="text-[10px] font-bold">Trạng thái s</text>
                  <text x="42" y="91" textAnchor="middle" fill="#1e40af" className="text-[9px] font-mono font-bold">s = {stateVal}</text>
                </g>

                {/* Arrow s -> Q-Net */}
                <line x1="70" y1="80" x2="105" y2="80" stroke="#3b82f6" strokeWidth="2" strokeDasharray={activeStep === 1 ? "4 2" : undefined} />
                <polygon points="105,76 112,80 105,84" fill="#3b82f6" />

                {/* Neural Network Block (Forward Pass) */}
                <g className={activeStep === 1 ? "animate-pulse" : ""}>
                  <rect
                    x="112"
                    y="45"
                    width="85"
                    height="70"
                    rx="10"
                    fill={activeStep === 1 ? "#dbeafe" : "#f8fafc"}
                    stroke={activeStep === 1 ? "#2563eb" : "#94a3b8"}
                    strokeWidth={activeStep === 1 ? "3" : "1.8"}
                  />
                  <text x="154" y="63" textAnchor="middle" fill="#0f172a" className="text-[10px] font-bold">Mạng Q(s,a; θ)</text>
                  <text x="154" y="78" textAnchor="middle" fill="#475569" className="text-[8px] font-mono">θ₀ = {theta0.toFixed(2)}</text>
                  <text x="154" y="91" textAnchor="middle" fill="#475569" className="text-[8px] font-mono">θ₁ = {theta1.toFixed(2)}</text>
                  <text x="154" y="106" textAnchor="middle" fill="#2563eb" className="text-[9px] font-mono font-bold">Q = {currentQ.toFixed(2)}</text>
                </g>

                {/* Arrow Q -> Comparator */}
                <line x1="197" y1="80" x2="235" y2="80" stroke="#2563eb" strokeWidth="2" />
                <polygon points="235,76 242,80 235,84" fill="#2563eb" />

                {/* TD Target Box (Top right) */}
                <g className={activeStep === 2 ? "animate-pulse" : ""}>
                  <rect
                    x="235"
                    y="10"
                    width="110"
                    height="42"
                    rx="8"
                    fill={activeStep === 2 ? "#f3e8ff" : "#faf5ff"}
                    stroke={activeStep === 2 ? "#7c3aed" : "#c084fc"}
                    strokeWidth={activeStep === 2 ? "2.5" : "1.5"}
                  />
                  <text x="290" y="25" textAnchor="middle" fill="#6b21a8" className="text-[9px] font-bold">TD Target (y)</text>
                  <text x="290" y="41" textAnchor="middle" fill="#7e22ce" className="text-[9.5px] font-mono font-bold">
                    r + γ·maxQ = {tdTarget.toFixed(2)}
                  </text>
                </g>

                {/* Arrow Target -> Comparator */}
                <line x1="290" y1="52" x2="290" y2="68" stroke="#7c3aed" strokeWidth="1.8" />
                <polygon points="286,68 290,75 294,68" fill="#7c3aed" />

                {/* Comparator / Loss Node (Step 3) */}
                <g className={activeStep === 3 ? "animate-pulse" : ""}>
                  <circle
                    cx="290"
                    cy="95"
                    r="22"
                    fill={activeStep === 3 ? "#fef3c7" : "#fffbeb"}
                    stroke={activeStep === 3 ? "#d97706" : "#f59e0b"}
                    strokeWidth={activeStep === 3 ? "3" : "2"}
                  />
                  <text x="290" y="91" textAnchor="middle" fill="#b45309" className="text-[9px] font-bold">TD Error δ</text>
                  <text x="290" y="103" textAnchor="middle" fill="#92400e" className="text-[9px] font-mono font-bold">
                    {tdError >= 0 ? `+${tdError.toFixed(2)}` : tdError.toFixed(2)}
                  </text>
                </g>

                {/* Backprop Arrow (Gradient update) -> Step 4 */}
                <g className={activeStep === 4 ? "animate-pulse" : ""}>
                  <path
                    d="M 268 95 C 220 145, 170 145, 154 118"
                    fill="none"
                    stroke={activeStep === 4 ? "#10b981" : "#a7f3d0"}
                    strokeWidth={activeStep === 4 ? "3" : "1.8"}
                    strokeDasharray="4 2"
                  />
                  <polygon points="150,123 154,115 160,121" fill="#10b981" />
                  <rect x="175" y="132" width="100" height="22" rx="4" fill="#ecfdf5" stroke="#10b981" strokeWidth="1" />
                  <text x="225" y="146" textAnchor="middle" fill="#047857" className="text-[8.5px] font-mono font-bold">
                    Gradient Δθ = α·δ·∇Q
                  </text>
                </g>
              </svg>
            </div>

            {/* Bottom Status note inside card */}
            <div className="text-[10px] text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-1 flex items-center justify-between">
              <span>Độ chênh lệch <MathFormula math="\delta = y - Q" />: <b className="font-mono text-purple-600">{tdError.toFixed(3)}</b></span>
              <span>Mất mát <MathFormula math="L(\theta)" />: <b className="font-mono text-amber-600">{loss.toFixed(3)}</b></span>
            </div>
          </div>

          {/* Right Panel: Live Loss & Target Convergence Chart (5 cols) */}
          <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 p-3.5 flex flex-col justify-between h-[270px] shadow-sm">
            <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1 flex items-center justify-between">
              <span>Đường cong Hội tụ Loss & Q Target</span>
              <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                <MathFormula math={`Q \\to \\text{Target } (${tdTarget.toFixed(1)})`} />
              </span>
            </div>

            {/* SVG Live Convergence Curves Chart */}
            <div className="relative my-1 flex justify-center items-center">
              <svg className="w-full h-44 bg-slate-50/50 dark:bg-slate-900/40 rounded-lg p-1" viewBox="0 0 240 160" fill="none">
                {/* Axes */}
                <line x1="25" y1="15" x2="25" y2="135" stroke="#94a3b8" strokeWidth="1.5" />
                <line x1="25" y1="135" x2="225" y2="135" stroke="#94a3b8" strokeWidth="1.5" />

                {/* Y-axis Labels */}
                <text x="5" y="22" fill="#64748b" className="text-[8px] font-mono font-bold">Loss/Q</text>
                <text x="5" y="138" fill="#64748b" className="text-[8px] font-mono font-bold">0</text>
                <text x="210" y="148" fill="#64748b" className="text-[8px] font-mono font-bold">Epoch</text>

                {/* Target Dashed Line */}
                {(() => {
                  const maxVal = Math.max(
                    tdTarget * 1.2,
                    ...history.map((h) => Math.max(h.qVal, h.loss))
                  )
                  const targetY = 135 - (tdTarget / maxVal) * 115
                  return (
                    <g>
                      <line x1="25" y1={targetY} x2="225" y2={targetY} stroke="#7c3aed" strokeWidth="1.5" strokeDasharray="3 3" />
                      <text x="135" y={targetY - 3} fill="#7c3aed" className="text-[8px] font-mono font-bold">TD Target ({tdTarget.toFixed(1)})</text>
                    </g>
                  )
                })()}

                {/* Plot Q-value Curve (Blue) & Loss Curve (Amber) */}
                {(() => {
                  if (history.length < 2) return null
                  const maxVal = Math.max(
                    tdTarget * 1.2,
                    ...history.map((h) => Math.max(h.qVal, h.loss))
                  )

                  const qPts: string[] = []
                  const lossPts: string[] = []

                  history.forEach((pt, idx) => {
                    const x = 25 + (idx / Math.max(1, history.length - 1)) * 195
                    const yQ = 135 - (Math.max(0, pt.qVal) / maxVal) * 115
                    const yL = 135 - (Math.max(0, pt.loss) / maxVal) * 115
                    qPts.push(`${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${yQ.toFixed(1)}`)
                    lossPts.push(`${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${yL.toFixed(1)}`)
                  })

                  return (
                    <g>
                      {/* Q Curve */}
                      <path d={qPts.join(" ")} stroke="#2563eb" strokeWidth="2.5" fill="none" />
                      {/* Loss Curve */}
                      <path d={lossPts.join(" ")} stroke="#f59e0b" strokeWidth="2" strokeDasharray="2 2" fill="none" />
                    </g>
                  )
                })()}
              </svg>
            </div>

            {/* Legend */}
            <div className="flex items-center justify-around text-[10px] font-medium border-t border-slate-100 dark:border-slate-800 pt-1">
              <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400 font-bold">
                <span className="w-2.5 h-2.5 bg-blue-600 rounded-full inline-block"></span> <MathFormula math="Q(s,a)" /> Dự đoán
              </span>
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                <span className="w-2.5 h-0.5 bg-amber-500 inline-block"></span> <MathFormula math="L(\theta)" /> Loss
              </span>
              <span className="flex items-center gap-1 text-purple-600 dark:text-purple-400 font-bold">
                <span className="w-2.5 h-0.5 bg-purple-600 border-b border-dashed inline-block"></span> TD Target
              </span>
            </div>
          </div>
        </div>

        {/* Hyperparameter Adjustments Sliders */}
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
          <div className="font-bold text-xs border-b border-slate-100 dark:border-slate-800 pb-1 text-slate-900 dark:text-slate-100 flex items-center justify-between">
            <span>Tùy chỉnh Siêu tham số Huấn luyện (Hyperparameters)</span>
            <span className="text-emerald-600 font-mono text-[10px]">Tự động tính toán lại luồng học</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-medium">
            {/* Learning Rate Alpha */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">
                  Tốc độ học (<MathFormula math="\alpha" />):
                </span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{alpha.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.5"
                step="0.01"
                value={alpha}
                onChange={(e) => setAlpha(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>

            {/* Discount Factor Gamma */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">
                  Hệ số chiết khấu (<MathFormula math="\gamma" />):
                </span>
                <span className="font-bold text-purple-600 dark:text-purple-400">{gamma.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="0.99"
                step="0.01"
                value={gamma}
                onChange={(e) => setGamma(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>

            {/* Reward r */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">
                  Phần thưởng (<MathFormula math="r" />):
                </span>
                <span className="font-bold text-amber-600 dark:text-amber-400">{reward}</span>
              </div>
              <input
                type="range"
                min="-10"
                max="15"
                step="1"
                value={reward}
                onChange={(e) => setReward(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>
          </div>
        </div>

      </div>
    </VizFrame>
  )
}
