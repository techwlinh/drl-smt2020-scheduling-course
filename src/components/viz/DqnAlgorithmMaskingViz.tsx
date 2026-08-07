import { useState, useEffect, useRef, useMemo } from "react"
import katex from "katex"
import "katex/dist/katex.min.css"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { Play, Pause, RotateCcw, SkipForward, FastForward, HelpCircle, CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react"

function MathFormula({ math, className = "" }: { math: string; className?: string }) {
  try {
    const html = katex.renderToString(math, { throwOnError: false })
    return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
  } catch {
    return <span className={className}>{math}</span>
  }
}

interface StepInfo {
  step: number
  title: string
  subtitle: string
  formula: string
  desc: string
  color: string
}

const ALGORITHM_STEPS: StepInfo[] = [
  {
    step: 1,
    title: "1. Quan sát Trạng thái (Fab State Observation)",
    subtitle: "Trích xuất vectơ 40 chiều từ nhà máy SMT2020",
    formula: "s_t = \\big( \\text{CR}, \\text{Queue}, \\text{Avail}, \\text{Tardiness}, \\dots \\big)",
    desc: "Tác nhân RL nhận thông tin nhà máy theo thời gian thực: tỷ số CR=1.4, 8 lô đang chờ, máy khả dụng 85%, độ trễ trung bình 2.5h.",
    color: "border-blue-500 text-blue-700 dark:text-blue-400",
  },
  {
    step: 2,
    title: "2. Action Masking (Lọc Hành động Không hợp lệ)",
    subtitle: "Gán -∞ cho các quy tắc không khả thi",
    formula: "Q(s, a) \\leftarrow -\\infty \\quad \\text{nếu } \\text{mask}(a) = 0",
    desc: "Nếu công cụ hỏng hoặc thiếu linh kiện, Action Masking đặt điểm Q của quy tắc đó về -∞ để loại bỏ hoàn toàn khỏi lựa chọn.",
    color: "border-red-500 text-red-700 dark:text-red-400",
  },
  {
    step: 3,
    title: "3. Chọn Hành động (ε-Greedy Selection)",
    subtitle: "Cân bằng giữa Khám phá và Khai thác trên các quy tắc hợp lệ",
    formula: "a_t = \\arg\\max_{a \\in \\text{Valid}} Q(s_t, a; \\theta) \\quad (1-\\varepsilon)",
    desc: "Tác nhân chọn quy tắc Dispatching hợp lệ có điểm Q cao nhất (hoặc chọn ngẫu nhiên quy tắc hợp lệ với xác suất ε).",
    color: "border-purple-500 text-purple-700 dark:text-purple-400",
  },
  {
    step: 4,
    title: "4. Tương tác Môi trường Fab (Environment Step)",
    subtitle: "Thực thi quy tắc, nhận phần thưởng r_t và trạng thái s_{t+1}",
    formula: "a_t \\xrightarrow{\\text{Fab Sim}} r_t, s_{t+1}, \\text{done}",
    desc: "Quy tắc được áp dụng để gán lô hàng vào máy. Hệ thống trả về phần thưởng r_t (dựa trên giảm Tardiness) và trạng thái kế tiếp s_{t+1}.",
    color: "border-emerald-500 text-emerald-700 dark:text-emerald-400",
  },
  {
    step: 5,
    title: "5. Lưu trữ Trải nghiệm (Buffer Push)",
    subtitle: "Đưa bộ 4 vào Replay Buffer vòng (Ring Buffer)",
    formula: "e_t = (s_t, a_t, r_t, s_{t+1}, \\text{done}) \\to \\mathcal{D}",
    desc: "Trải nghiệm sản xuất được lưu trữ vào Replay Buffer có dung lượng lớn (100.000 mẫu) để tái sử dụng nhiều lần.",
    color: "border-amber-500 text-amber-700 dark:text-amber-400",
  },
  {
    step: 6,
    title: "6. Lấy mẫu Mini-batch (Random Sampling)",
    subtitle: "Rút ngẫu nhiên 64 trải nghiệm để phá vỡ tương quan",
    formula: "\\mathcal{B} = \\text{Sample}_{64}(\\mathcal{D}) \\sim \\text{i.i.d}",
    desc: "Rút ngẫu nhiên một mini-batch 64 mẫu từ Buffer giúp dữ liệu huấn luyện độc lập phân phối đều (i.i.d), không bị phụ thuộc chuỗi thời gian.",
    color: "border-indigo-500 text-indigo-700 dark:text-indigo-400",
  },
  {
    step: 7,
    title: "7. Tính TD Target bằng Mạng Mục tiêu θ⁻",
    subtitle: "Cố định bia bắn để tính mục tiêu học tập",
    formula: "y_i = r_i + \\gamma \\max_{a'} Q(s'_i, a'; \\theta^-)",
    desc: "Mạng mục tiêu θ⁻ (được giữ cố định C bước) tính giá trị TD Target y_i cho mỗi mẫu trong mini-batch mà không bị dao động.",
    color: "border-cyan-500 text-cyan-700 dark:text-cyan-400",
  },
  {
    step: 8,
    title: "8. Cập nhật Gradient Descent & Đồng bộ θ⁻",
    subtitle: "Tối ưu hóa hàm Loss MSE và đồng bộ Target Net sau C bước",
    formula: "\\theta \\leftarrow \\theta - \\alpha \\nabla_{\\theta} \\text{Loss}(\\theta) \\quad \\text{và } \\theta^- \\leftarrow \\theta",
    desc: "Mạng chính θ được cập nhật bằng Adam Optimizer. Sau mỗi C bước (vd: 1000 steps), trọng số được sao chép sang Mạng mục tiêu θ⁻.",
    color: "border-teal-500 text-teal-700 dark:text-teal-400",
  },
]

// Dispatching Actions definition
const ACTIONS = [
  { id: "cr", name: "Rule CR", desc: "Ưu tiên Critical Ratio nhỏ nhất", valid: true },
  { id: "fifo", name: "Rule FIFO", desc: "Vào trước ra trước", valid: true },
  { id: "spt", name: "Rule SPT", desc: "Thời gian gia công ngắn nhất", valid: false }, // Invalid scenario
  { id: "noop", name: "NO-OP", desc: "Tạm dừng / Chờ máy bảo trì", valid: true },
]

export function DqnAlgorithmMaskingViz() {
  const [activeStep, setActiveStep] = useState<number>(1)
  const [iteration, setIteration] = useState<number>(0)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [showGuide, setShowGuide] = useState<boolean>(true)

  // Simulation variables
  const [epsilon, setEpsilon] = useState<number>(0.2)
  const [cr, setCr] = useState<number>(1.4)
  const [queue, setQueue] = useState<number>(8)
  const [avail, setAvail] = useState<number>(85)

  // Mask status
  const [actionMask, setActionMask] = useState<boolean[]>([true, true, false, true])
  const [selectedAction, setSelectedAction] = useState<number>(0) // CR selected
  const [reward, setReward] = useState<number>(8.5)
  const [loss, setLoss] = useState<number>(0.42)
  const [targetSynced, setTargetSynced] = useState<boolean>(false)

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Raw logits before and after mask
  const rawLogits = [3.2, 2.1, 4.5, -0.8] // SPT has highest raw logit (4.5) but is INVALID
  const maskedLogits = useMemo(() => {
    return rawLogits.map((val, idx) => (actionMask[idx] ? val : -Infinity))
  }, [actionMask])

  // Advance 1 substep
  const advanceSubstep = () => {
    if (activeStep < 8) {
      setActiveStep((prev) => prev + 1)
      if (activeStep === 2) {
        // Step 2: Action Masking
        setSelectedAction(0) // Best valid action is CR (logit 3.2)
      }
      if (activeStep === 4) {
        // Step 4: Env step
        setReward(+(Math.random() * 5 + 6).toFixed(1))
      }
      if (activeStep === 8) {
        // Step 8: Sync check
        if (iteration % 5 === 0) {
          setTargetSynced(true)
          setTimeout(() => setTargetSynced(false), 800)
        }
      }
    } else {
      setActiveStep(1)
      setIteration((prev) => prev + 1)
      setLoss((prev) => Math.max(0.01, +(prev * 0.92).toFixed(3)))
    }
  }

  // Fast forward 10 iterations
  const runTenIterations = () => {
    setIteration((prev) => prev + 10)
    setLoss((prev) => Math.max(0.01, +(prev * 0.6).toFixed(3)))
    setActiveStep(1)
  }

  // Reset
  const handleReset = () => {
    setIsPlaying(false)
    if (timerRef.current) clearInterval(timerRef.current)
    setActiveStep(1)
    setIteration(0)
    setLoss(0.42)
    setReward(8.5)
    setSelectedAction(0)
  }

  // Auto-play timer
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        advanceSubstep()
      }, 450)
    } else if (timerRef.current) {
      clearInterval(timerRef.current)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [isPlaying, activeStep, iteration])

  const activeInfo = ALGORITHM_STEPS[activeStep - 1]

  return (
    <VizFrame
      title="Thuật toán DQN Đầy đủ & Action Masking trong Điều độ SMT2020"
      honestyLabel="Mô phỏng chu trình huấn luyện DQN 8 bước kết hợp Action Masking loại bỏ hành động không hợp lệ"
    >
      {/* Outer Fixed Layout Container */}
      <div className="space-y-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-slate-900 dark:text-slate-100 min-h-[720px] flex flex-col justify-between">
        
        {/* Top Controls Bar */}
        <div className="space-y-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Chu trình Huấn luyện DQN Fab SMT2020:
              </span>
              <span className="text-xs font-mono text-blue-600 dark:text-blue-400 font-bold">
                (8 Bước chuẩn RL)
              </span>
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

          {/* Action execution buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                className="h-8 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
                onClick={advanceSubstep}
              >
                <SkipForward className="w-3.5 h-3.5 mr-1" />
                Bước tiếp (Bước {activeStep}/8)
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
                variant="outline"
                className="h-8 text-xs border-slate-300 dark:border-slate-700"
                onClick={runTenIterations}
              >
                <FastForward className="w-3.5 h-3.5 mr-1" /> +10 Vòng lặp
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

            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-slate-500">Epoch: <b className="text-slate-900 dark:text-slate-100 font-bold">{iteration}</b></span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                <MathFormula math={`r_t = +${reward}`} />
              </span>
              <span className="text-amber-600 dark:text-amber-400 font-bold">
                <MathFormula math={`\\text{Loss} = ${loss.toFixed(3)}`} />
              </span>
            </div>
          </div>
        </div>

        {/* Guided Tutorial Steps Section */}
        {showGuide && (
          <div className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 space-y-2.5 transition-all shadow-sm">
            <div className="flex items-center justify-between border-b border-purple-100 dark:border-purple-900/40 pb-1.5">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-600 text-white">
                  TUTORIAL HƯỚNG DẪN 8 BƯỚC THUẬT TOÁN DQN
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Quy trình Huấn luyện & Action Masking trong Nhà máy SMT2020
                </span>
              </div>
              <span className="text-[11px] font-mono text-purple-700 dark:text-purple-300 font-bold">
                Đang ở: Bước {activeStep} / 8
              </span>
            </div>

            {/* 8 Step Progress Pills */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
              {ALGORITHM_STEPS.map((s) => {
                const isActive = activeStep === s.step
                return (
                  <div
                    key={s.step}
                    onClick={() => setActiveStep(s.step)}
                    className={`cursor-pointer p-1.5 rounded-lg border transition-all text-center text-[10px] ${
                      isActive
                        ? "border-purple-500 bg-white dark:bg-slate-900 ring-2 ring-purple-500 font-bold shadow-sm text-purple-700 dark:text-purple-300"
                        : "border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 text-slate-500 opacity-80"
                    }`}
                  >
                    <div className="font-bold">B{s.step}</div>
                    <div className="truncate text-[8.5px] opacity-80">{s.title.split(". ")[1]}</div>
                  </div>
                )
              })}
            </div>

            {/* Active Step Detailed Explanation with rendered KaTeX formulas */}
            <div className="p-3 rounded-lg bg-white dark:bg-slate-950 border border-purple-200 dark:border-purple-900/50 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                  {activeInfo.title} — <span className="text-slate-500 font-normal">{activeInfo.subtitle}</span>
                </span>
                <span className="font-mono text-purple-700 dark:text-purple-300 font-bold bg-purple-100 dark:bg-purple-950/80 px-2 py-0.5 rounded text-[11px]">
                  <MathFormula math={activeInfo.formula} />
                </span>
              </div>
              <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                {activeInfo.desc}
              </p>
            </div>
          </div>
        )}

        {/* Central Visualization Grid: Action Masking & Logit Filter + Neural Flow */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          
          {/* Left Panel: Action Masking Mechanism (6 cols) */}
          <div className="lg:col-span-6 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 p-3.5 flex flex-col justify-between h-[280px] shadow-sm">
            <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1 flex items-center justify-between">
              <span>Cơ chế Action Masking cho Fab Rules</span>
              <span className="text-[10px] font-mono text-red-600 dark:text-red-400 font-bold">
                Q-Masking: Invalid ➔ <MathFormula math="-\\infty" />
              </span>
            </div>

            {/* Actions list with mask bits */}
            <div className="space-y-1.5 my-1">
              {ACTIONS.map((act, idx) => {
                const isMaskedValid = actionMask[idx]
                const rawLogit = rawLogits[idx]
                const finalLogit = maskedLogits[idx]
                const isSelected = selectedAction === idx && activeStep >= 3

                return (
                  <div
                    key={act.id}
                    className={`p-2 rounded-lg border flex items-center justify-between text-xs transition-all ${
                      isSelected
                        ? "bg-purple-100 dark:bg-purple-950/80 border-purple-500 ring-2 ring-purple-400 font-bold"
                        : !isMaskedValid
                        ? "bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900/40 opacity-70"
                        : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {isMaskedValid ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-red-500" />
                      )}
                      <div>
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {act.name} {isSelected && "★ (Selected)"}
                        </div>
                        <div className="text-[10px] text-slate-500">{act.desc}</div>
                      </div>
                    </div>

                    <div className="text-right font-mono text-[11px]">
                      <div className="text-slate-400 text-[10px]">Raw: {rawLogit.toFixed(1)}</div>
                      <div className={isMaskedValid ? "text-emerald-600 font-bold" : "text-red-600 font-bold"}>
                        {isMaskedValid ? `Q = ${finalLogit.toFixed(1)}` : <MathFormula math="Q = -\\infty" />}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="text-[10px] text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-1 flex items-center justify-between">
              <span>Rule SPT bị loại vì máy bảo trì</span>
              <span className="font-bold text-emerald-600">Rule CR được gán xử lý lô khẩn cấp</span>
            </div>
          </div>

          {/* Right Panel: DQN Training Loop & Target Sync SVG Flow (6 cols) */}
          <div className="lg:col-span-6 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 p-3.5 flex flex-col justify-between h-[280px] shadow-sm">
            <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1 flex items-center justify-between">
              <span>Sơ đồ Luồng Thuật toán DQN 8 Bước</span>
              <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400 font-bold">
                Online Net <MathFormula math="\\theta" /> vs Target Net <MathFormula math="\\theta^-" />
              </span>
            </div>

            {/* SVG Computational Flow Diagram */}
            <div className="relative my-1">
              <svg className="w-full h-44 bg-slate-50/60 dark:bg-slate-900/50 rounded-lg viewBox='0 0 320 170'" viewBox="0 0 320 170" fill="none">
                {/* Step 1 Box */}
                <rect x="10" y="15" width="85" height="35" rx="6" fill={activeStep === 1 ? "#dbeafe" : "#ffffff"} stroke={activeStep === 1 ? "#2563eb" : "#cbd5e1"} strokeWidth="1.5" />
                <text x="52" y="32" textAnchor="middle" fill="#1e40af" className="text-[9px] font-bold">1. State Vector s_t</text>
                <text x="52" y="44" textAnchor="middle" fill="#475569" className="text-[8px] font-mono">CR=1.4, WIP=8</text>

                {/* Arrow Step 1 -> Step 2 */}
                <line x1="95" y1="32" x2="125" y2="32" stroke="#94a3b8" strokeWidth="1.5" />
                <polygon points="125,29 130,32 125,35" fill="#94a3b8" />

                {/* Step 2 Box (Action Masking) */}
                <rect x="130" y="15" width="85" height="35" rx="6" fill={activeStep === 2 ? "#fee2e2" : "#ffffff"} stroke={activeStep === 2 ? "#ef4444" : "#cbd5e1"} strokeWidth="1.5" />
                <text x="172" y="32" textAnchor="middle" fill="#991b1b" className="text-[9px] font-bold">2. Action Masking</text>
                <text x="172" y="44" textAnchor="middle" fill="#7f1d1d" className="text-[8px] font-mono">Mask: [1,1,0,1]</text>

                {/* Arrow Step 2 -> Step 3 */}
                <line x1="215" y1="32" x2="245" y2="32" stroke="#94a3b8" strokeWidth="1.5" />
                <polygon points="245,29 250,32 245,35" fill="#94a3b8" />

                {/* Step 3 Box (Selection) */}
                <rect x="250" y="15" width="60" height="35" rx="6" fill={activeStep === 3 ? "#f3e8ff" : "#ffffff"} stroke={activeStep === 3 ? "#7c3aed" : "#cbd5e1"} strokeWidth="1.5" />
                <text x="280" y="32" textAnchor="middle" fill="#6b21a8" className="text-[9px] font-bold">3. Action a_t</text>
                <text x="280" y="44" textAnchor="middle" fill="#581c87" className="text-[8px] font-mono">Rule CR</text>

                {/* Arrow Step 3 -> Step 4 */}
                <line x1="280" y1="50" x2="280" y2="70" stroke="#94a3b8" strokeWidth="1.5" />
                <polygon points="277,70 280,75 283,70" fill="#94a3b8" />

                {/* Step 4 Box (Fab Sim) */}
                <rect x="235" y="75" width="75" height="35" rx="6" fill={activeStep === 4 ? "#dcfce7" : "#ffffff"} stroke={activeStep === 4 ? "#16a34a" : "#cbd5e1"} strokeWidth="1.5" />
                <text x="272" y="92" textAnchor="middle" fill="#15803d" className="text-[9px] font-bold">4. Fab Sim</text>
                <text x="272" y="104" textAnchor="middle" fill="#166534" className="text-[8px] font-mono">r_t=+8.5</text>

                {/* Arrow Step 4 -> Step 5 */}
                <line x1="235" y1="92" x2="205" y2="92" stroke="#94a3b8" strokeWidth="1.5" />
                <polygon points="205,89 200,92 205,95" fill="#94a3b8" />

                {/* Step 5 Box (Buffer Push) */}
                <rect x="115" y="75" width="85" height="35" rx="6" fill={activeStep === 5 ? "#fef3c7" : "#ffffff"} stroke={activeStep === 5 ? "#d97706" : "#cbd5e1"} strokeWidth="1.5" />
                <text x="157" y="92" textAnchor="middle" fill="#b45309" className="text-[9px] font-bold">5. Replay Buffer</text>
                <text x="157" y="104" textAnchor="middle" fill="#92400e" className="text-[8px] font-mono">Push (s,a,r,s')</text>

                {/* Arrow Step 5 -> Step 6 */}
                <line x1="115" y1="92" x2="85" y2="92" stroke="#94a3b8" strokeWidth="1.5" />
                <polygon points="85,89 80,92 85,95" fill="#94a3b8" />

                {/* Step 6 Box (Sampling) */}
                <rect x="10" y="75" width="70" height="35" rx="6" fill={activeStep === 6 ? "#e0e7ff" : "#ffffff"} stroke={activeStep === 6 ? "#4338ca" : "#cbd5e1"} strokeWidth="1.5" />
                <text x="45" y="92" textAnchor="middle" fill="#3730a3" className="text-[9px] font-bold">6. Sample 64</text>
                <text x="45" y="104" textAnchor="middle" fill="#312e81" className="text-[8px] font-mono">Mini-batch</text>

                {/* Arrow Step 6 -> Step 7 & 8 */}
                <line x1="45" y1="110" x2="45" y2="125" stroke="#94a3b8" strokeWidth="1.5" />
                <polygon points="42,125 45,130 48,125" fill="#94a3b8" />

                {/* Step 7 & 8 Box (Target Net & Gradient Update) */}
                <rect x="10" y="130" width="300" height="32" rx="6" fill={activeStep >= 7 ? "#ccfbf1" : "#ffffff"} stroke={activeStep >= 7 ? "#0d9488" : "#cbd5e1"} strokeWidth="1.5" />
                <text x="160" y="145" textAnchor="middle" fill="#0f766e" className="text-[9.5px] font-bold">
                  7&8. Compute Target y_i (Target Net θ⁻) ➔ Adam Gradient Descent (Online Net θ)
                </text>
                <text x="160" y="157" textAnchor="middle" fill="#115e59" className="text-[8px] font-mono">
                  {targetSynced ? "★ SYNCHRONIZED θ⁻ ← θ!" : "Sync Target Net θ⁻ every C steps"}
                </text>
              </svg>
            </div>

            <div className="text-[10px] text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-1 flex items-center justify-between">
              <span>Nhiệt độ Exploration <MathFormula math="\varepsilon = 0.20" /></span>
              <span>Optimizer: <b className="font-mono text-purple-600">Adam (lr=1e-4)</b></span>
            </div>
          </div>

        </div>

        {/* Hyperparameter adjustments sliders */}
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
          <div className="font-bold text-xs border-b border-slate-100 dark:border-slate-800 pb-1 text-slate-900 dark:text-slate-100 flex items-center justify-between">
            <span>Tùy chỉnh Tham số Môi trường & Tác nhân RL SMT2020</span>
            <span className="text-emerald-600 font-mono text-[10px]">Tự động cập nhật luồng xử lý</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-medium">
            {/* Epsilon */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">
                  Hệ số Khám phá (<MathFormula math="\varepsilon" />):
                </span>
                <span className="font-bold text-purple-600 dark:text-purple-400">{epsilon.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.5"
                step="0.01"
                value={epsilon}
                onChange={(e) => setEpsilon(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>

            {/* Critical Ratio */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">Critical Ratio (CR):</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{cr.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.1"
                value={cr}
                onChange={(e) => setCr(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>

            {/* Queue Length */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">Queue Length (Số lô chờ):</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{queue}</span>
              </div>
              <input
                type="range"
                min="1"
                max="25"
                step="1"
                value={queue}
                onChange={(e) => setQueue(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>
          </div>
        </div>

      </div>
    </VizFrame>
  )
}
