import { useState } from "react"
import { Play, RotateCcw, ArrowRight, ShieldCheck, Sparkles, TrendingUp, TrendingDown, Layers, Activity, CheckCircle2, ChevronRight, HelpCircle } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * ActorCriticViz — Guided Step-by-Step Tutorial & Interactive Visualizer
 *
 * Provides a 4-step guided tutorial walkthrough explaining:
 *   Step 1: Input State vector s (40D) from SMT2020 fab
 *   Step 2: Dual-head outputs (Actor pi(a|s) & Critic V(s))
 *   Step 3: Action selection, environment response, & Advantage A(s,a) calculation
 *   Step 4: Gradient update showing probability changes (Before vs After)
 *
 * Also includes a "Free Exploration" mode after completing or skipping the tutorial.
 */

interface Scenario {
  id: string
  name: string
  desc: string
  wip: number
  cr: number
  machineStatus: "Ideal" | "Bottleneck" | "Breakdown"
  defaultV: number
  defaultProbs: Record<string, number>
}

const SCENARIOS: Scenario[] = [
  {
    id: "bottleneck",
    name: "Ùn tắc Khẩn cấp tại Máy Dán Chip",
    desc: "WIP bùng nổ (340 lô), CR = 0.6 (rất gấp), cần quy tắc CR gấp",
    wip: 340,
    cr: 0.6,
    machineStatus: "Bottleneck",
    defaultV: 32.0,
    defaultProbs: { FIFO: 0.10, SPT: 0.20, CR: 0.65, EDD: 0.05 },
  },
  {
    id: "normal",
    name: "Chế độ Vận hành Bình thường",
    desc: "WIP vừa phải (120 lô), CR = 1.1, máy chạy ổn định",
    wip: 120,
    cr: 1.1,
    machineStatus: "Ideal",
    defaultV: 58.5,
    defaultProbs: { FIFO: 0.20, SPT: 0.30, CR: 0.40, EDD: 0.10 },
  },
  {
    id: "breakdown",
    name: "Máy Dán Chip 01 bị Hỏng",
    desc: "Sự cố hỏng hóc máy, WIP = 210, chọn EDD để giảm trễ hạn",
    wip: 210,
    cr: 0.85,
    machineStatus: "Breakdown",
    defaultV: 24.5,
    defaultProbs: { FIFO: 0.15, SPT: 0.15, CR: 0.25, EDD: 0.45 },
  },
]

const ACTIONS = [
  { id: "FIFO", label: "FIFO", desc: "Đến trước làm trước" },
  { id: "SPT", label: "SPT", desc: "Thời gian ngắn nhất" },
  { id: "CR", label: "CR", desc: "Tỷ số tới hạn" },
  { id: "EDD", label: "EDD", desc: "Hạn giao sớm nhất" },
]

export function ActorCriticViz() {
  const [mode, setMode] = useState<"tutorial" | "free">("tutorial")
  const [currentTutorialStep, setCurrentTutorialStep] = useState<1 | 2 | 3 | 4>(1)

  const [selectedScenarioIdx, setSelectedScenarioIdx] = useState(0)
  const currentScenario = SCENARIOS[selectedScenarioIdx]

  const [probs, setProbs] = useState<Record<string, number>>(currentScenario.defaultProbs)
  const [vValue, setVValue] = useState<number>(currentScenario.defaultV)
  const [selectedAction, setSelectedAction] = useState<string>("CR")
  
  const [lastStepResult, setLastStepResult] = useState<{
    action: string
    reward: number
    vNext: number
    tdTarget: number
    advantage: number
  } | null>(null)

  const [updatePopup, setUpdatePopup] = useState<{
    action: string
    advantage: number
    probBefore: number
    probAfter: number
    vBefore: number
    vAfter: number
  } | null>(null)

  const switchScenario = (idx: number) => {
    setSelectedScenarioIdx(idx)
    const sc = SCENARIOS[idx]
    setProbs(sc.defaultProbs)
    setVValue(sc.defaultV)
    setSelectedAction("CR")
    setLastStepResult(null)
    setUpdatePopup(null)
    if (mode === "tutorial") setCurrentTutorialStep(1)
  }

  const resetAll = () => {
    switchScenario(selectedScenarioIdx)
  }

  const simulateStep = (actId?: string) => {
    const act = actId || selectedAction || "CR"
    setSelectedAction(act)

    let reward = 0
    if (act === "CR" && currentScenario.id === "bottleneck") reward = 18.0
    else if (act === "EDD" && currentScenario.id === "breakdown") reward = 15.0
    else if (act === "SPT" && currentScenario.id === "normal") reward = 12.0
    else if (act === "FIFO") reward = 5.0
    else reward = -4.0

    const gamma = 0.95
    const vNext = vValue + (reward > 0 ? 3.5 : -2.5)
    const tdTarget = Number((reward + gamma * vNext).toFixed(1))
    const advantage = Number((tdTarget - vValue).toFixed(1))

    setLastStepResult({
      action: act,
      reward,
      vNext,
      tdTarget,
      advantage,
    })

    if (mode === "tutorial" && currentTutorialStep === 3) {
      // Automatic progression to step 4 suggestion after step is simulated
    }
  }

  const applyGradientUpdate = () => {
    if (!lastStepResult) return

    const act = lastStepResult.action
    const adv = lastStepResult.advantage
    const learningRate = 0.10

    const probBefore = probs[act]
    const vBefore = vValue

    const newProbs = { ...probs }
    if (adv > 0) {
      newProbs[act] = Math.min(0.90, newProbs[act] + learningRate)
    } else {
      newProbs[act] = Math.max(0.05, newProbs[act] - learningRate)
    }

    const sum = Object.values(newProbs).reduce((a, b) => a + b, 0)
    ACTIONS.forEach((a) => {
      newProbs[a.id] = Number((newProbs[a.id] / sum).toFixed(2))
    })

    const newV = Number((vValue + 0.25 * (lastStepResult.tdTarget - vValue)).toFixed(1))

    setProbs(newProbs)
    setVValue(newV)

    setUpdatePopup({
      action: act,
      advantage: adv,
      probBefore,
      probAfter: newProbs[act],
      vBefore,
      vAfter: newV,
    })

    setLastStepResult(null)
  }

  return (
    <VizFrame
      title="Hướng dẫn Trực quan: Mô hình Actor-Critic từng bước"
      honestyLabel="Mô phỏng tương tác hướng dẫn từng bước kiến trúc Actor-Critic cho SMT2020"
      controls={
        <>
          <Button
            size="sm"
            variant={mode === "tutorial" ? "default" : "outline"}
            onClick={() => {
              setMode("tutorial")
              setCurrentTutorialStep(1)
              resetAll()
            }}
          >
            <HelpCircle className="h-4 w-4" />
            Hướng dẫn từng bước (Tutorial)
          </Button>
          <Button
            size="sm"
            variant={mode === "free" ? "default" : "outline"}
            onClick={() => setMode("free")}
          >
            Tự do thử nghiệm
          </Button>
          <Button size="sm" variant="ghost" className="ml-auto" onClick={resetAll}>
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
        </>
      }
      textSummary={
        mode === "tutorial" ? (
          <span>
            Đang ở <strong>Bước {currentTutorialStep}/4</strong> hướng dẫn. Xem giải thích chi tiết trong hộp hướng dẫn màu xanh bên dưới.
          </span>
        ) : (
          <span>
            Chế độ tự do thử nghiệm: Chọn kịch bản nhà máy, thực thi hành động và nhấn cập nhật trọng số.
          </span>
        )
      }
    >
      <div className="flex flex-col gap-4">
        {/* Tutorial Stepper Header */}
        {mode === "tutorial" && (
          <div className="rounded-lg border border-signal-teal/30 bg-signal-teal/5 p-4 flex flex-col gap-3">
            {/* Steps indicator */}
            <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1">
              {[
                { step: 1, label: "1. Trạng thái SMT2020" },
                { step: 2, label: "2. Phân nhánh 2 Đầu" },
                { step: 3, label: "3. Thực thi & Lợi thế" },
                { step: 4, label: "4. Cập nhật Gradient" },
              ].map((s) => {
                const isActive = currentTutorialStep === s.step
                const isDone = currentTutorialStep > s.step
                return (
                  <button
                    key={s.step}
                    onClick={() => setCurrentTutorialStep(s.step as 1 | 2 | 3 | 4)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-medium transition-all whitespace-nowrap",
                      isActive && "bg-signal-teal text-background font-bold shadow-md",
                      isDone && "bg-signal-teal/20 text-signal-teal border border-signal-teal/40",
                      !isActive && !isDone && "bg-muted/40 text-muted-foreground hover:bg-muted/60"
                    )}
                  >
                    {isDone ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span>{s.step}</span>}
                    <span>{s.label.split(". ")[1]}</span>
                  </button>
                )
              })}
            </div>

            {/* Current Step Instruction Banner */}
            <div className="rounded-md border border-signal-teal/20 bg-background/80 p-3 text-xs text-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                {currentTutorialStep === 1 && (
                  <p>
                    <strong>📌 Bước 1: Quan sát Trạng thái Đầu vào (Input State s)</strong>
                    <br />
                    Mạng nơ-ron nhận vectơ 40 chiều gồm số lô đang chờ (WIP), Tỷ số tới hạn CR... Hãy chọn thử kịch bản <em>"Ùn tắc Khẩn cấp"</em> bên dưới để xem dữ liệu thay đổi.
                  </p>
                )}
                {currentTutorialStep === 2 && (
                  <p>
                    <strong>📌 Bước 2: Quan sát 2 Đầu xuất dữ liệu (Dual Heads)</strong>
                    <br />
                    - <strong>Actor Head</strong> xuất phân phối xác suất chọn 4 quy tắc. Tỷ lệ `CR` cao nhất (65%) vì nhà máy đang ùn tắc.
                    <br />- <strong>Critic Head</strong> đưa ra giá trị kỳ vọng dài hạn \(V(s) = {vValue}\).
                  </p>
                )}
                {currentTutorialStep === 3 && (
                  <p>
                    <strong>📌 Bước 3: Thực thi Bước & Tính toán Lợi thế Advantage</strong>
                    <br />
                    Nhấn nút <strong>"Lấy mẫu & Thực thi Bước"</strong> bên dưới để Actor ra quyết định chọn quy tắc điều độ và để Critic đánh giá Lợi thế \(A(s,a) = Q(s,a) - V(s) = r + \gamma V(s') - V(s)\).
                  </p>
                )}
                {currentTutorialStep === 4 && (
                  <p>
                    <strong>📌 Bước 4: Cập nhật Gradient Trọng số (Học tập)</strong>
                    <br />
                    Nếu Lợi thế \(A &gt; 0\), Critic khen thưởng \(\to\) Nhấn <strong>"Cập nhật Trọng số"</strong> để thấy xác suất của Actor tăng lên và giá trị dự đoán của Critic được nâng cao!
                  </p>
                )}
              </div>

              {/* Navigation buttons */}
              <div className="flex items-center gap-2 shrink-0">
                {currentTutorialStep > 1 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCurrentTutorialStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                  >
                    Quay lại
                  </Button>
                )}
                {currentTutorialStep < 4 ? (
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => setCurrentTutorialStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                  >
                    Bước tiếp <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setMode("free")
                    }}
                  >
                    Chuyển sang Tự do thử nghiệm
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Scenario Selector */}
        <div className="rounded-md border border-border bg-card/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground">Kịch bản Fab:</span>
            {SCENARIOS.map((sc, i) => (
              <Button
                key={sc.id}
                size="sm"
                variant={selectedScenarioIdx === i ? "default" : "outline"}
                onClick={() => switchScenario(i)}
                className="text-xs"
              >
                {sc.name.split(" ")[0]} {sc.name.split(" ")[1]}
              </Button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground font-mono">{currentScenario.desc}</p>
        </div>

        {/* Dual-Head Architecture Visualization Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Input Layer (Highlighted in Step 1) */}
          <div
            className={cn(
              "md:col-span-3 rounded-lg border p-3 flex flex-col gap-2 transition-all duration-300",
              mode === "tutorial" && currentTutorialStep === 1
                ? "border-signal-teal bg-signal-teal/10 ring-2 ring-signal-teal"
                : "border-border bg-muted/20"
            )}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Activity className="h-4 w-4 text-blue-400" />
              <span>Input State s (40D)</span>
            </div>
            <div className="space-y-1 font-mono text-[10px] bg-background/70 p-2 rounded border border-border/50">
              <div className="flex justify-between"><span>WIP (Lô chờ):</span><span className="text-foreground font-semibold">{currentScenario.wip}</span></div>
              <div className="flex justify-between"><span>Critical Ratio:</span><span className="text-foreground font-semibold">{currentScenario.cr}</span></div>
              <div className="flex justify-between"><span>Machine State:</span><span className="text-foreground font-semibold">{currentScenario.machineStatus}</span></div>
              <div className="flex justify-between"><span>Vectơ chuẩn hóa:</span><span className="text-blue-400 font-semibold">[0.85, 0.60, ...]</span></div>
            </div>
          </div>

          <div className="hidden md:flex md:col-span-1 justify-center">
            <ArrowRight className="h-5 w-5 text-muted-foreground/60" />
          </div>

          {/* Shared Backbone */}
          <div className="md:col-span-3 rounded-lg border border-border bg-muted/30 p-3 flex flex-col gap-2 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-foreground">
              <Layers className="h-4 w-4 text-purple-400" />
              <span>Shared Backbone</span>
            </div>
            <p className="text-[10px] text-muted-foreground font-mono">2 Lớp ẩn (64-64 nơ-ron)</p>
            <div className="h-12 rounded bg-purple-500/10 border border-purple-500/20 flex items-center justify-center font-mono text-[10px] text-purple-300">
              Trích xuất Đặc trưng φ(s)
            </div>
          </div>

          <div className="hidden md:flex md:col-span-1 justify-center">
            <ArrowRight className="h-5 w-5 text-muted-foreground/60" />
          </div>

          {/* Dual Output Heads (Highlighted in Step 2) */}
          <div className="md:col-span-4 flex flex-col gap-3">
            {/* Actor Head */}
            <div
              className={cn(
                "rounded-lg border p-3 flex flex-col gap-2 transition-all duration-300",
                mode === "tutorial" && currentTutorialStep === 2
                  ? "border-signal-teal bg-signal-teal/15 ring-2 ring-signal-teal"
                  : "border-signal-teal/30 bg-signal-teal/5"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-signal-teal flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" /> Actor Head: Policy π(a|s)
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">Softmax (4 quy tắc)</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {ACTIONS.map((a) => {
                  const p = probs[a.id] ?? 0
                  const isSelected = selectedAction === a.id
                  return (
                    <button
                      key={a.id}
                      onClick={() => {
                        setSelectedAction(a.id)
                        simulateStep(a.id)
                      }}
                      className={cn(
                        "flex flex-col items-center justify-between p-1.5 rounded border transition-all text-center",
                        isSelected
                          ? "border-signal-teal bg-signal-teal/20 ring-1 ring-signal-teal font-bold"
                          : "border-border/60 bg-background/50 hover:bg-muted/60"
                      )}
                    >
                      <span className="font-mono text-[11px]">{a.label}</span>
                      <div className="w-full bg-muted/40 h-8 rounded relative my-1 overflow-hidden">
                        <div
                          className="absolute bottom-0 left-0 right-0 bg-signal-teal transition-all duration-300"
                          style={{ height: `${p * 100}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-foreground">
                        {(p * 100).toFixed(0)}%
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Critic Head */}
            <div
              className={cn(
                "rounded-lg border p-3 flex items-center justify-between transition-all duration-300",
                mode === "tutorial" && currentTutorialStep === 2
                  ? "border-signal-amber bg-signal-amber/15 ring-2 ring-signal-amber"
                  : "border-signal-amber/30 bg-signal-amber/5"
              )}
            >
              <div>
                <span className="text-xs font-semibold text-signal-amber flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" /> Critic Head: Value V(s)
                </span>
                <p className="text-[10px] text-muted-foreground">Dự đoán phần thưởng kỳ vọng</p>
              </div>
              <div className="font-mono text-lg font-bold text-signal-amber bg-signal-amber/10 px-3 py-1 rounded border border-signal-amber/30">
                {vValue.toFixed(1)}
              </div>
            </div>
          </div>
        </div>

        {/* Step 3 & Step 4 Interactive Control Panel */}
        <div
          className={cn(
            "rounded-lg border p-4 flex flex-col gap-3 transition-all duration-300",
            mode === "tutorial" && (currentTutorialStep === 3 || currentTutorialStep === 4)
              ? "border-signal-teal bg-card ring-2 ring-signal-teal"
              : "border-border bg-card"
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold text-foreground">Thực thi Bước & Đánh giá Lợi thế Advantage</h4>
              <p className="text-[11px] text-muted-foreground">
                Nhấn nút bên dưới để Actor chọn quy tắc điều độ và Critic đưa ra phán quyết Lợi thế \(A(s,a)\).
              </p>
            </div>
            <Button size="sm" variant="default" onClick={() => simulateStep()}>
              <Play className="h-4 w-4" />
              Lấy mẫu & Thực thi Bước
            </Button>
          </div>

          {/* Result Card when a step is simulated */}
          {lastStepResult && (
            <div className="rounded-md border border-signal-teal/40 bg-signal-teal/5 p-3 flex flex-col gap-3 animate-in fade-in duration-300">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs text-center">
                <div className="p-2 rounded bg-background border border-border">
                  <span className="text-[10px] text-muted-foreground block">Hành động Actor chọn</span>
                  <strong className="text-signal-teal text-sm">{lastStepResult.action}</strong>
                </div>
                <div className="p-2 rounded bg-background border border-border">
                  <span className="text-[10px] text-muted-foreground block">Phần thưởng thực tế r</span>
                  <strong className={lastStepResult.reward >= 0 ? "text-emerald-400" : "text-rose-400"}>
                    {lastStepResult.reward > 0 ? `+${lastStepResult.reward}` : lastStepResult.reward}
                  </strong>
                </div>
                <div className="p-2 rounded bg-background border border-border">
                  <span className="text-[10px] text-muted-foreground block">TD Target (r + γV')</span>
                  <strong className="text-foreground">{lastStepResult.tdTarget.toFixed(1)}</strong>
                </div>
                <div className={cn(
                  "p-2 rounded border font-semibold",
                  lastStepResult.advantage >= 0
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-400"
                )}>
                  <span className="text-[10px] block opacity-80">Lợi thế A(s,a)</span>
                  <span className="text-sm">
                    {lastStepResult.advantage >= 0 ? `+${lastStepResult.advantage.toFixed(1)}` : lastStepResult.advantage.toFixed(1)}
                  </span>
                </div>
              </div>

              {/* Feedback and Gradient Step button */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-border/50">
                <div className="flex items-center gap-2 text-xs">
                  {lastStepResult.advantage >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-rose-400 shrink-0" />
                  )}
                  <span className="text-muted-foreground">
                    {lastStepResult.advantage >= 0 ? (
                      <span>
                        <strong className="text-emerald-400">Critic Khen thưởng!</strong> Kết quả vượt kỳ vọng (\(A = +{lastStepResult.advantage.toFixed(1)}\)). Bấm Cập nhật để tăng xác suất chọn <strong>{lastStepResult.action}</strong>.
                      </span>
                    ) : (
                      <span>
                        <strong className="text-rose-400">Critic Xử phạt!</strong> Kết quả kém kỳ vọng (\(A = {lastStepResult.advantage.toFixed(1)}\)). Bấm Cập nhật để giảm xác suất chọn <strong>{lastStepResult.action}</strong>.
                      </span>
                    )}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    applyGradientUpdate()
                    if (mode === "tutorial") setCurrentTutorialStep(4)
                  }}
                  className="shrink-0 bg-signal-teal text-background font-semibold hover:bg-signal-teal/90"
                >
                  Cập nhật Trọng số (Gradient Step)
                </Button>
              </div>
            </div>
          )}

          {/* Popup Result Overlay after Gradient Step */}
          {updatePopup && (
            <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 flex flex-col gap-2 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Kết quả Thay đổi sau Cập nhật Gradient:
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">Chu kỳ học thành công</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2 rounded bg-background/80 border border-border">
                  <span className="text-[10px] text-muted-foreground block">Xác suất Actor cho {updatePopup.action}:</span>
                  <span className="text-foreground font-semibold">
                    {(updatePopup.probBefore * 100).toFixed(0)}% →{" "}
                    <strong className={updatePopup.advantage >= 0 ? "text-emerald-400" : "text-rose-400"}>
                      {(updatePopup.probAfter * 100).toFixed(0)}%
                    </strong>
                  </span>
                </div>
                <div className="p-2 rounded bg-background/80 border border-border">
                  <span className="text-[10px] text-muted-foreground block">Giá trị dự đoán Critic V(s):</span>
                  <span className="text-foreground font-semibold">
                    {updatePopup.vBefore.toFixed(1)} → <strong className="text-signal-amber">{updatePopup.vAfter.toFixed(1)}</strong>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </VizFrame>
  )
}
