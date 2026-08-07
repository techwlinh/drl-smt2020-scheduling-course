import { useState, useEffect, useRef, useMemo } from "react"
import katex from "katex"
import "katex/dist/katex.min.css"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { Play, Pause, RotateCcw, SkipForward, HelpCircle, RefreshCw, CheckCircle2 } from "lucide-react"

function MathFormula({ math, className = "" }: { math: string; className?: string }) {
  try {
    const html = katex.renderToString(math, { throwOnError: false })
    return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
  } catch {
    return <span className={className}>{math}</span>
  }
}

type Mode = "none" | "replay" | "full"

interface TutorialStep {
  step: number
  title: string
  subtitle: string
  formula: string
  desc: string
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    step: 1,
    title: "1. Vấn đề Tương quan Chuỗi & Moving Target",
    subtitle: "Tại sao Q-learning kết hợp Mạng Nơ-ron bị sụp đổ",
    formula: "\\text{Loss}(\\theta) = \\Big( r + \\gamma \\max_{a'} Q(s', a'; \\theta) - Q(s, a; \\theta) \\Big)^2",
    desc: "Khi không có kỹ thuật ổn định, dữ liệu liên tiếp có tương quan cực cao và mục tiêu TD di động theo chính θ làm cho Loss dao động dữ dội.",
  },
  {
    step: 2,
    title: "2. Experience Replay (Bộ đệm Trải nghiệm)",
    subtitle: "Phá vỡ tương quan thời gian bằng lấy mẫu ngẫu nhiên",
    formula: "e_t = (s_t, a_t, r_t, s_{t+1}) \\implies \\text{Sample Mini-batch } \\mathcal{B}",
    desc: "Mọi trải nghiệm được lưu vào bộ đệm vòng (Ring Buffer). Khi huấn luyện, thuật toán lấy mẫu ngẫu nhiên Mini-batch để dữ liệu độc lập (i.i.d).",
  },
  {
    step: 3,
    title: "3. Target Network (Mạng Mục tiêu cố định)",
    subtitle: "Cố định bia bắn trong C bước",
    formula: "\\text{Loss}(\\theta) = \\Big( r + \\gamma \\max_{a'} Q(s', a'; \\theta^-) - Q(s, a; \\theta) \\Big)^2",
    desc: "Mạng mục tiêu θ⁻ được giữ cố định hoàn toàn trong C bước. Bia bắn đứng yên giúp Online Net θ học ổn định, rồi mới đồng bộ θ⁻ ← θ.",
  },
]

const STEP_MAX = 80
const LOSS_MAX = 100

const X0 = 44
const X1 = 344
const Y0 = 16
const Y1 = 176

const xFor = (step: number) => X0 + (step / STEP_MAX) * (X1 - X0)
const yFor = (loss: number) => Y1 - (Math.min(LOSS_MAX, Math.max(0, loss)) / LOSS_MAX) * (Y1 - Y0)

function lossNone(step: number): number {
  const base = 60 * Math.exp(-step / 40)
  const osc = (4 + step * 0.4) * Math.sin(step * 0.55)
  return Math.min(LOSS_MAX, Math.max(0, base + osc))
}

function lossReplay(step: number): number {
  const base = 60 * Math.exp(-step / 40)
  const osc = 8 * Math.sin(step * 0.55)
  return Math.min(LOSS_MAX, Math.max(0, base + osc))
}

function lossFull(step: number): number {
  return Math.min(LOSS_MAX, Math.max(0, 60 * Math.exp(-step / 28)))
}

const LOSS_FN: Record<Mode, (step: number) => number> = {
  none: lossNone,
  replay: lossReplay,
  full: lossFull,
}

const MODE_META: Record<Mode, { label: string; color: string; summary: string }> = {
  none: {
    label: "Không kỹ thuật ổn định",
    color: "#ef4444",
    summary: "dao động ngày càng lớn — mục tiêu di động khiến loss có nguy cơ phân kỳ (diverge)",
  },
  replay: {
    label: "+ Experience Replay",
    color: "#f59e0b",
    summary: "hết tương quan chuỗi nhờ lấy mẫu ngẫu nhiên, nhưng mục tiêu vẫn di động → còn dao động",
  },
  full: {
    label: "+ Target Network (DQN đầy đủ)",
    color: "#10b981",
    summary: "mục tiêu đứng yên trong C bước → loss giảm mượt, hội tụ ổn định",
  },
}

export function DqnStabilityViz() {
  const [mode, setMode] = useState<Mode>("full")
  const [step, setStep] = useState<number>(40)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [showGuide, setShowGuide] = useState<boolean>(true)
  const [tutStep, setTutStep] = useState<number>(3)

  // Experience Replay Ring Buffer items
  const [bufferItems, setBufferItems] = useState<{ id: number; s: string; a: string; r: number; sampled: boolean }[]>([
    { id: 1, s: "CR=1.2", a: "Rule CR", r: 10, sampled: true },
    { id: 2, s: "WIP=18", a: "FIFO", r: 5, sampled: false },
    { id: 3, s: "Avail=0%", a: "NO-OP", r: -2, sampled: true },
    { id: 4, s: "Hot=3", a: "Rule CR", r: 12, sampled: false },
    { id: 5, s: "CR=0.8", a: "SPT", r: 8, sampled: true },
    { id: 6, s: "WIP=5", a: "FIFO", r: 2, sampled: false },
  ])

  // Target net sync counter
  const [syncCountdown, setSyncCountdown] = useState<number>(10)
  const [justSynced, setJustSynced] = useState<boolean>(false)

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const activeLoss = LOSS_FN[mode](step)
  const meta = MODE_META[mode]

  // Step simulation loop
  const advanceStep = () => {
    setStep((prev) => (prev >= STEP_MAX ? 0 : prev + 1))

    // Randomize replay sampling highlights
    setBufferItems((prev) =>
      prev.map((item) => ({
        ...item,
        sampled: Math.random() > 0.5,
      }))
    )

    // Target network sync countdown
    if (mode === "full") {
      setSyncCountdown((prev) => {
        if (prev <= 1) {
          setJustSynced(true)
          setTimeout(() => setJustSynced(false), 800)
          return 10
        }
        return prev - 1
      })
    }
  }

  // Auto-play timer
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        advanceStep()
      }, 350)
    } else if (timerRef.current) {
      clearInterval(timerRef.current)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [isPlaying, mode, step])

  const handleModeChange = (m: Mode) => {
    setMode(m)
    if (m === "none") setTutStep(1)
    if (m === "replay") setTutStep(2)
    if (m === "full") setTutStep(3)
  }

  const activeTutorial = TUTORIAL_STEPS[tutStep - 1]

  const pathNone = useMemo(() => {
    const pts: string[] = []
    for (let i = 0; i <= 160; i++) {
      const s = (i / 160) * STEP_MAX
      pts.push(`${xFor(s).toFixed(1)},${yFor(lossNone(s)).toFixed(1)}`)
    }
    return `M ${pts.join(" L ")}`
  }, [])

  const pathReplay = useMemo(() => {
    const pts: string[] = []
    for (let i = 0; i <= 160; i++) {
      const s = (i / 160) * STEP_MAX
      pts.push(`${xFor(s).toFixed(1)},${yFor(lossReplay(s)).toFixed(1)}`)
    }
    return `M ${pts.join(" L ")}`
  }, [])

  const pathFull = useMemo(() => {
    const pts: string[] = []
    for (let i = 0; i <= 160; i++) {
      const s = (i / 160) * STEP_MAX
      pts.push(`${xFor(s).toFixed(1)},${yFor(lossFull(s)).toFixed(1)}`)
    }
    return `M ${pts.join(" L ")}`
  }, [])

  return (
    <VizFrame
      title="Hoạt ảnh Mô phỏng: Nguyên lý Ổn định của DQN (Experience Replay & Target Network)"
      honestyLabel="Mô phỏng minh họa nguyên lý kỹ thuật — Lấy mẫu Replay Buffer & Đồng bộ Mạng Mục tiêu θ⁻"
    >
      {/* Main Layout Container */}
      <div className="space-y-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-slate-900 dark:text-slate-100 min-h-[700px] flex flex-col justify-between">
        
        {/* Top Control Bar */}
        <div className="space-y-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Chế độ ổn định:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {(["none", "replay", "full"] as Mode[]).map((m) => (
                  <Button
                    key={m}
                    size="sm"
                    variant={mode === m ? "default" : "outline"}
                    className={`text-xs h-7 px-2.5 ${
                      mode === m ? "font-bold shadow-sm" : "border-slate-300 dark:border-slate-700"
                    }`}
                    onClick={() => handleModeChange(m)}
                  >
                    {MODE_META[m].label}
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

          {/* Player controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                className="h-8 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
                onClick={advanceStep}
              >
                <SkipForward className="w-3.5 h-3.5 mr-1" /> Bước tiếp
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
                  setStep(0)
                  setIsPlaying(false)
                }}
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1" /> Đặt lại
              </Button>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-slate-600 dark:text-slate-400">
                Bước huấn luyện: <b className="text-slate-900 dark:text-slate-100 font-bold">{step} / {STEP_MAX}</b>
              </span>
              <span className="font-bold" style={{ color: meta.color }}>
                <MathFormula math={`\\text{Loss} \\approx ${activeLoss.toFixed(1)}`} />
              </span>
            </div>
          </div>
        </div>

        {/* Guided Tutorial Section */}
        {showGuide && (
          <div className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 space-y-2.5 transition-all shadow-sm">
            <div className="flex items-center justify-between border-b border-purple-100 dark:border-purple-900/40 pb-1.5">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-600 text-white">
                  TUTORIAL HƯỚNG DẪN TƯƠNG TÁC
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tại sao DQN cần Experience Replay & Target Network?
                </span>
              </div>
              <span className="text-[11px] font-mono text-purple-700 dark:text-purple-300 font-bold">
                Thẻ {tutStep} / 3
              </span>
            </div>

            {/* 3 Step Tabs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {TUTORIAL_STEPS.map((s) => {
                const isActive = tutStep === s.step
                return (
                  <div
                    key={s.step}
                    onClick={() => {
                      setTutStep(s.step)
                      if (s.step === 1) setMode("none")
                      if (s.step === 2) setMode("replay")
                      if (s.step === 3) setMode("full")
                    }}
                    className={`cursor-pointer p-2 rounded-lg border transition-all text-xs ${
                      isActive
                        ? "border-purple-500 bg-white dark:bg-slate-900 ring-2 ring-purple-500 font-bold shadow-sm"
                        : "border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-slate-500 opacity-80"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="px-1.5 py-0.2 rounded text-[10px] bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300">
                        Bước {s.step}
                      </span>
                      {isActive && <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />}
                    </div>
                    <p className="truncate text-[11px]">{s.title.split(". ")[1]}</p>
                  </div>
                )
              })}
            </div>

            {/* Active Tutorial Details */}
            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-purple-200 dark:border-purple-900/50 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                  {activeTutorial.title} — <span className="text-slate-500 font-normal">{activeTutorial.subtitle}</span>
                </span>
                <span className="font-mono text-purple-700 dark:text-purple-300 font-bold bg-purple-100 dark:bg-purple-950/80 px-2 py-0.5 rounded text-[11px]">
                  <MathFormula math={activeTutorial.formula} />
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                {activeTutorial.desc}
              </p>
            </div>
          </div>
        )}

        {/* Central Visualization Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          
          {/* Left Panel: Loss Curve Comparison Chart (7 cols) */}
          <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 p-3.5 flex flex-col justify-between h-[280px] shadow-sm">
            <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1 flex items-center justify-between">
              <span>Đồ thị So sánh Loss qua 3 Chế độ Ổn định</span>
              <span className="text-[10px] font-mono font-bold" style={{ color: meta.color }}>
                {meta.label}
              </span>
            </div>

            {/* SVG Plot */}
            <div className="relative my-1">
              <svg viewBox={`0 0 ${X1 + 20} ${Y1 + 20}`} className="w-full h-48 bg-slate-50/50 dark:bg-slate-900/40 rounded-lg p-1">
                {/* Axes */}
                <line x1={X0} y1={Y1} x2={X1} y2={Y1} stroke="#94a3b8" strokeWidth="1.5" />
                <line x1={X0} y1={Y0} x2={X0} y2={Y1} stroke="#94a3b8" strokeWidth="1.5" />
                <text x={(X0 + X1) / 2} y={Y1 + 16} textAnchor="middle" className="fill-slate-500 font-mono text-[9px]">
                  Bước huấn luyện (Step)
                </text>
                <text x={X0 - 8} y={Y0 + 4} textAnchor="end" className="fill-slate-500 font-mono text-[9px]">
                  Loss
                </text>

                {/* 3 Curves */}
                <path d={pathNone} fill="none" stroke="#ef4444" strokeWidth={mode === "none" ? 2.8 : 1.2} opacity={mode === "none" ? 1 : 0.25} />
                <path d={pathReplay} fill="none" stroke="#f59e0b" strokeWidth={mode === "replay" ? 2.8 : 1.2} opacity={mode === "replay" ? 1 : 0.25} />
                <path d={pathFull} fill="none" stroke="#10b981" strokeWidth={mode === "full" ? 2.8 : 1.2} opacity={mode === "full" ? 1 : 0.25} />

                {/* Vertical Step Cursor */}
                <line x1={xFor(step)} y1={Y0} x2={xFor(step)} y2={Y1} stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 3" />
                <circle cx={xFor(step)} cy={yFor(activeLoss)} r={5.5} fill={meta.color} stroke="#ffffff" strokeWidth="1.5" />
              </svg>
            </div>

            <div className="text-[10px] text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-1">
              💡 {meta.summary}
            </div>
          </div>

          {/* Right Panel: Replay Buffer & Target Network Sync Animations (5 cols) */}
          <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 p-3.5 flex flex-col justify-between h-[280px] shadow-sm">
            <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1 flex items-center justify-between">
              <span>Trực quan Cơ chế Kỹ thuật DQN</span>
              <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400 font-bold">
                Buffer 100k + Target Sync
              </span>
            </div>

            {/* Replay Buffer Ring Section */}
            <div className="space-y-1.5 my-1">
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="text-slate-700 dark:text-slate-300">1. Replay Ring Buffer (Lấy mẫu Ngẫu nhiên):</span>
                <span className="text-amber-600 font-mono text-[9px]">Lấy mẫu Mini-batch (vd: 64)</span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {bufferItems.map((item) => (
                  <div
                    key={item.id}
                    className={`p-1.5 rounded border text-[9px] font-mono text-center transition-all ${
                      item.sampled && mode !== "none"
                        ? "bg-amber-100 dark:bg-amber-950 border-amber-400 font-bold scale-105 shadow-sm text-amber-900 dark:text-amber-200"
                        : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <div className="truncate font-bold">{item.s}</div>
                    <div className="text-[8px] opacity-80">{item.a}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Target Network Sync Box */}
            <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 space-y-1 text-[10px]">
              <div className="flex items-center justify-between font-bold">
                <span className="text-slate-700 dark:text-slate-300">2. Target Network (<MathFormula math="\theta^-" />):</span>
                {mode === "full" ? (
                  <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded ${justSynced ? "bg-emerald-500 text-white font-bold animate-pulse" : "text-emerald-600"}`}>
                    {justSynced ? "✓ ĐỒNG BỘ θ⁻ ← θ!" : `Đồng bộ sau: ${syncCountdown} bước`}
                  </span>
                ) : (
                  <span className="text-slate-400 text-[9px] font-normal">(Chưa kích hoạt)</span>
                )}
              </div>

              <div className="flex items-center justify-between text-[9px] font-mono pt-1">
                <span className="text-blue-600 font-bold">Online Net (<MathFormula math="\theta" />): Cập nhật liên tục</span>
                <RefreshCw className={`w-3.5 h-3.5 ${justSynced ? "animate-spin text-emerald-500" : "text-slate-400"}`} />
                <span className="text-purple-600 font-bold">Target Net (<MathFormula math="\theta^-" />): Cố định C bước</span>
              </div>
            </div>

          </div>
        </div>

      </div>
    </VizFrame>
  )
}
