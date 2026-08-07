import { useMemo, useState } from "react"
import { Target, GitBranch, ArrowRight, TrendingUp, TrendingDown, Layers, Zap, ChevronRight, HelpCircle, CheckCircle2, RotateCcw } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * VQComparisonViz — Interactive Animation demonstrating the two-way relationship
 * between State-Value V(s) and Action-Value Q(s,a) in a Fab Scheduling context:
 * Mode 1 (Q -> V): Policy weighting V(s) = Σ π(a|s) Q(s,a) & Advantage A(s,a) = Q - V
 * Mode 2 (V -> Q): Bellman 1-Step Lookahead Q(s,a) = r + γ V(s')
 */

interface ActionDef {
  id: string
  label: string
  sub: string
  qDefault: number
  rDefault: number
  vNextDefault: number
}

const ACTIONS: ActionDef[] = [
  { id: "lotA", label: "Lot_A", sub: "CR = 0.8", qDefault: 45, rDefault: 4, vNextDefault: 43.1 },
  { id: "lotB", label: "Lot_B", sub: "CR = 1.2", qDefault: 30, rDefault: -2, vNextDefault: 33.7 },
  { id: "lotC", label: "Lot_C", sub: "CR = 0.4", qDefault: 65, rDefault: 8, vNextDefault: 60.0 },
  { id: "noop", label: "NO-OP", sub: "chờ", qDefault: 10, rDefault: -10, vNextDefault: 21.0 },
]

const BEST_ID = "lotC"

interface PolicyPreset {
  key: string
  label: string
  weights: Record<string, number>
  note: string
}

const PRESETS: PolicyPreset[] = [
  {
    key: "greedy",
    label: "Tham lam (Greedy)",
    weights: { lotA: 0, lotB: 0, lotC: 1.0, noop: 0 },
    note: "Tác nhân luôn chọn action tốt nhất → V(s) = max Q(s,a) = 65.0",
  },
  {
    key: "example",
    label: "Ví dụ (20/30/50%)",
    weights: { lotA: 0.2, lotB: 0.3, lotC: 0.5, noop: 0 },
    note: "Chính sách hỗn hợp: π(Lot_A)=20%, π(Lot_B)=30%, π(Lot_C)=50%",
  },
  {
    key: "uniform",
    label: "Đều nhau (25%)",
    weights: { lotA: 0.25, lotB: 0.25, lotC: 0.25, noop: 0.25 },
    note: "Khám phá hoàn toàn ngẫu nhiên → V(s) bằng trung bình cộng 4 giá trị Q",
  },
  {
    key: "bad",
    label: "Tệ (100% NO-OP)",
    weights: { lotA: 0, lotB: 0, lotC: 0, noop: 1.0 },
    note: "Chính sách kém chọn nhầm NO-OP làm trì trệ nhà máy → V(s) sụt xuống 10.0",
  },
]

export function VQComparisonViz() {
  const [tutMode, setTutMode] = useState<"tutorial" | "free">("tutorial")
  const [tutStep, setTutStep] = useState<1 | 2>(1)
  // Mode switch: "q-to-v" or "v-to-q"
  const [activeTab, setActiveTab] = useState<"q-to-v" | "v-to-q">("q-to-v")

  // TAB 1 state: Policy weights
  const [presetKey, setPresetKey] = useState<string>("example")
  const [customWeights, setCustomWeights] = useState<Record<string, number>>({
    lotA: 0.2,
    lotB: 0.3,
    lotC: 0.5,
    noop: 0,
  })

  // TAB 2 state: Bellman 1-step lookahead parameters for selected action
  const [selectedActionId, setSelectedActionId] = useState<string>("lotC")
  const [reward, setReward] = useState<number>(8)
  const [gamma, setGamma] = useState<number>(0.95)
  const [vNext, setVNext] = useState<number>(60)

  // Current active preset (if matched)
  const activePreset = PRESETS.find((p) => p.key === presetKey)

  // Select preset helper
  const handleSelectPreset = (key: string) => {
    setPresetKey(key)
    const p = PRESETS.find((item) => item.key === key)
    if (p) {
      setCustomWeights(p.weights)
    }
  }

  // Handle manual weight slider changes with automatic normalization
  const handleWeightChange = (id: string, newVal: number) => {
    setPresetKey("custom")
    const oldVal = customWeights[id]
    const diff = newVal - oldVal
    const otherKeys = ACTIONS.map((a) => a.id).filter((k) => k !== id)
    const otherSum = otherKeys.reduce((sum, k) => sum + customWeights[k], 0)

    const updated = { ...customWeights, [id]: newVal }

    if (otherSum > 0 && diff !== 0) {
      otherKeys.forEach((k) => {
        const ratio = customWeights[k] / otherSum
        updated[k] = Math.max(0, customWeights[k] - diff * ratio)
      })
    } else if (diff !== 0) {
      otherKeys.forEach((k) => {
        updated[k] = Math.max(0, (1 - newVal) / otherKeys.length)
      })
    }

    const total = Object.values(updated).reduce((a, b) => a + b, 0)
    if (total > 0) {
      Object.keys(updated).forEach((k) => {
        updated[k] = updated[k] / total
      })
    }
    setCustomWeights(updated)
  }

  // Compute V(s) dynamically in Tab 1
  const vValue = useMemo(() => {
    return ACTIONS.reduce((sum, a) => sum + (customWeights[a.id] || 0) * a.qDefault, 0)
  }, [customWeights])

  // Select action for Tab 2
  const selectedAction = ACTIONS.find((a) => a.id === selectedActionId) ?? ACTIONS[2]

  const handleSelectActionForTab2 = (id: string) => {
    setSelectedActionId(id)
    const target = ACTIONS.find((a) => a.id === id)
    if (target) {
      setReward(target.rDefault)
      setVNext(target.vNextDefault)
    }
  }

  // Computed Q in Tab 2
  const computedQ = useMemo(() => reward + gamma * vNext, [reward, gamma, vNext])

  return (
    <VizFrame
      title="Mối Quan Hệ 2 Chiều Giữa V(s) và Q(s,a)"
      honestyLabel="Mô phỏng tương tác giúp thấu hiểu 2 chiều liên kết V-Q qua phương trình Bellman"
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={tutMode === "tutorial" ? "default" : "outline"}
            onClick={() => {
              setTutMode("tutorial")
              setTutStep(1)
              setActiveTab("q-to-v")
            }}
            className="text-xs"
          >
            <HelpCircle className="h-4 w-4" />
            Hướng dẫn từng bước
          </Button>
          <Button
            size="sm"
            variant={tutMode === "free" ? "default" : "outline"}
            onClick={() => setTutMode("free")}
            className="text-xs"
          >
            Tự do thử nghiệm
          </Button>

          <div className="flex rounded-lg bg-muted/60 p-0.5 border border-border">
            <button
              onClick={() => setActiveTab("q-to-v")}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors",
                activeTab === "q-to-v"
                  ? "bg-background text-foreground shadow-sm font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <GitBranch className="h-3.5 w-3.5 text-signal-teal" />
              <span>Chiều 1: Q → V (Policy Backup)</span>
            </button>
            <button
              onClick={() => setActiveTab("v-to-q")}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors",
                activeTab === "v-to-q"
                  ? "bg-background text-foreground shadow-sm font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Zap className="h-3.5 w-3.5 text-signal-amber" />
              <span>Chiều 2: V → Q (Bellman Lookahead)</span>
            </button>
          </div>
        </div>
      }
      textSummary={
        activeTab === "q-to-v" ? (
          <span>
            {activePreset?.note || "Chính sách tùy chỉnh"} → Tình huống có V(s) ={" "}
            <span className="font-mono font-bold text-signal-teal">{vValue.toFixed(1)}</span>. Action tốt nhất:{" "}
            <span className="font-semibold text-foreground">Lot_C</span> (Q = 65).
          </span>
        ) : (
          <span>
            Chọn <span className="font-semibold text-foreground">{selectedAction.label}</span>: Q(s,a) = r + γ·V(s′) ={" "}
            {reward.toFixed(1)} + {gamma.toFixed(2)} × {vNext.toFixed(1)} ={" "}
            <span className="font-mono font-bold text-signal-teal">{computedQ.toFixed(1)}</span>.
          </span>
        )
      }
    >
      <div className="flex flex-col gap-5">
        {/* Guided Tutorial Stepper Header */}
        {tutMode === "tutorial" && (
          <div className="rounded-xl border border-signal-teal/30 bg-signal-teal/5 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1">
              {[
                { step: 1, label: "1. Chiều 1: Q → V (Policy Backup)", tab: "q-to-v" },
                { step: 2, label: "2. Chiều 2: V → Q (Bellman Lookahead)", tab: "v-to-q" },
              ].map((s) => {
                const isActive = tutStep === s.step
                const isDone = tutStep > s.step
                return (
                  <button
                    key={s.step}
                    onClick={() => {
                      setTutStep(s.step as 1 | 2)
                      setActiveTab(s.tab as "q-to-v" | "v-to-q")
                    }}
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

            <div className="rounded-md border border-signal-teal/20 bg-background/80 p-3 text-xs text-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                {tutStep === 1 && (
                  <p>
                    <strong>📌 Bước 1: Từ Q sang V — \(V(s) = \sum \pi(a|s) Q(s,a)\)</strong>
                    <br />
                    Giá trị trạng thái \(V(s)\) là trung bình có trọng số của các \(Q(s,a)\) theo tỷ trọng chính sách \(\pi\). Hãy thử chọn các chính sách mẫu (Tham lam, Đều nhau, Tệ) bên dưới để xem \(V(s)\) thay đổi!
                  </p>
                )}
                {tutStep === 2 && (
                  <p>
                    <strong>📌 Bước 2: Từ V sang Q — Bellman 1-Step Lookahead \(Q(s,a) = r + \gamma V(s')\)</strong>
                    <br />
                    Giá trị hành động \(Q(s,a)\) bằng phần thưởng tức thì \(r\) cộng giá trị chiết khấu của trạng thái tiếp theo \(\gamma V(s')\). Hãy thử chọn các lô hàng khác nhau bên dưới!
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {tutStep > 1 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setTutStep(1)
                      setActiveTab("q-to-v")
                    }}
                  >
                    Quay lại
                  </Button>
                )}
                {tutStep < 2 ? (
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => {
                      setTutStep(2)
                      setActiveTab("v-to-q")
                    }}
                  >
                    Bước tiếp <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setTutMode("free")}
                  >
                    Chuyển sang Tự do thử nghiệm
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "q-to-v" ? (
          <div className="flex flex-col gap-5">
            {/* Preset buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
            <span className="font-mono text-xs font-medium text-muted-foreground">
              Chọn chính sách π(a|s):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <Button
                  key={p.key}
                  size="sm"
                  variant={p.key === presetKey ? "default" : "outline"}
                  onClick={() => handleSelectPreset(p.key)}
                  className="h-7 text-xs"
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Root State V(s) Card */}
          <div className="relative flex flex-col items-center justify-center rounded-xl border border-signal-teal/40 bg-gradient-to-b from-signal-teal/10 to-transparent p-4 text-center shadow-sm">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-signal-teal" />
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                Trạng Thái Hiện Tại s (Machine_3 rảnh, Queue=[A,B,C])
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-xs text-muted-foreground font-mono">Giá trị trạng thái V(s):</span>
              <span className="font-mono text-3xl font-extrabold text-signal-teal">
                {vValue.toFixed(1)}
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
              V(s) = Σ π(a|s) · Q(s,a) — Trung bình cộng có trọng số theo chính sách π
            </p>
          </div>

          {/* Tree Flow Visualizer & Action Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ACTIONS.map((a) => {
              const weight = customWeights[a.id] || 0
              const contribution = weight * a.qDefault
              const adv = a.qDefault - vValue
              const isBest = a.id === BEST_ID
              const isPosAdv = adv >= 0

              return (
                <div
                  key={a.id}
                  className={cn(
                    "relative flex flex-col gap-2 rounded-xl border p-3 transition-all duration-200",
                    isBest
                      ? "border-signal-teal/60 bg-signal-teal/5 shadow-sm"
                      : "border-border/80 bg-card/60"
                  )}
                >
                  {/* Top indicator line matching weight */}
                  <div
                    className={cn(
                      "absolute -top-[1px] left-0 right-0 h-1 rounded-t-xl transition-all duration-300",
                      isBest ? "bg-signal-teal" : "bg-muted-foreground/30"
                    )}
                    style={{ opacity: Math.max(0.2, weight) }}
                  />

                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono text-sm font-bold text-foreground">
                        {a.label}
                      </span>
                      <span className="ml-2 font-mono text-[10px] text-muted-foreground">
                        {a.sub}
                      </span>
                    </div>
                    {isBest && (
                      <span className="flex items-center gap-1 rounded bg-signal-teal/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-signal-teal">
                        <Target className="h-3 w-3" /> BEST
                      </span>
                    )}
                  </div>

                  {/* Q-Value Display */}
                  <div className="flex items-baseline justify-between font-mono">
                    <span className="text-xs text-muted-foreground">Q(s,a):</span>
                    <span
                      className={cn(
                        "text-base font-bold",
                        isBest ? "text-signal-teal" : "text-foreground"
                      )}
                    >
                      {a.qDefault}
                    </span>
                  </div>

                  {/* Policy probability slider */}
                  <div className="flex flex-col gap-1 rounded-lg bg-muted/40 p-2">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-muted-foreground">Xác suất π(a|s):</span>
                      <span className="font-bold text-foreground">
                        {(weight * 100).toFixed(0)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={weight}
                      onChange={(e) => handleWeightChange(a.id, parseFloat(e.target.value))}
                      className="h-1.5 w-full cursor-pointer accent-signal-teal"
                    />
                    <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                      <span>Đóng góp:</span>
                      <span className="font-semibold text-foreground">
                        +{contribution.toFixed(1)}
                      </span>
                    </div>
                  </div>

                  {/* Advantage A(s,a) = Q - V */}
                  <div
                    className={cn(
                      "flex items-center justify-between rounded-lg px-2 py-1.5 font-mono text-[11px] border",
                      isPosAdv
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    )}
                  >
                    <span className="flex items-center gap-1">
                      {isPosAdv ? (
                        <TrendingUp className="h-3.5 w-3.5" />
                      ) : (
                        <TrendingDown className="h-3.5 w-3.5" />
                      )}
                      <span>Advantage A:</span>
                    </span>
                    <span className="font-bold">
                      {adv > 0 ? `+${adv.toFixed(1)}` : adv.toFixed(1)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Equation Breakdown Box */}
          <div className="rounded-xl border border-border bg-card p-3 font-mono text-xs text-muted-foreground leading-relaxed">
            <div className="font-semibold text-foreground mb-1">
              💡 Đúc kết toán học chiều Q → V:
            </div>
            <div className="my-1 text-center font-bold text-foreground">
              V(s) = Σ π(a|s) · Q(s,a) ={" "}
              {ACTIONS.map((a, i) => (
                <span key={a.id}>
                  {i > 0 && " + "}
                  {(customWeights[a.id] || 0).toFixed(2)}×{a.qDefault}
                </span>
              ))}{" "}
              = <span className="text-signal-teal">{vValue.toFixed(1)}</span>
            </div>
            <p className="mt-2 text-[11px]">
              Khi chính sách π ưu tiên action có Q cao (ví dụ Lot_C), giá trị trạng thái V(s) sẽ tăng mạnh lên tới <strong className="text-foreground">65.0</strong>. Ngược lại, nếu chọn sai lầm (như NO-OP), V(s) bị kéo sụt xuống.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* ==================== TAB 2: V -> Q (BELLMAN LOOKAHEAD) ==================== */}
          {/* Action selector */}
          <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
            <span className="font-mono text-xs font-medium text-muted-foreground">
              Chọn hành động a để mô phỏng 1-step lookahead:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ACTIONS.map((a) => (
                <Button
                  key={a.id}
                  size="sm"
                  variant={a.id === selectedActionId ? "default" : "outline"}
                  onClick={() => handleSelectActionForTab2(a.id)}
                  className="h-7 text-xs"
                >
                  {a.label} ({a.sub})
                </Button>
              ))}
            </div>
          </div>

          {/* Interactive Bellman Component Controls & Flow Graphic */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Control Sliders */}
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card/60 p-4">
              <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">
                Thông Số Đầu Vào 1-Step Lookahead
              </h4>

              {/* Slider 1: Immediate Reward r */}
              <div className="flex flex-col gap-1 rounded-lg bg-muted/30 p-2.5">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-muted-foreground">Thưởng tức thời r:</span>
                  <span
                    className={cn(
                      "font-bold",
                      reward >= 0 ? "text-emerald-500" : "text-rose-500"
                    )}
                  >
                    {reward > 0 ? `+${reward}` : reward}
                  </span>
                </div>
                <input
                  type="range"
                  min="-20"
                  max="20"
                  step="1"
                  value={reward}
                  onChange={(e) => setReward(parseFloat(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-signal-teal"
                />
                <span className="font-mono text-[10px] text-muted-foreground">
                  Ví dụ: Thưởng hoàn thành đúng hạn hoặc phạt do lãng phí máy
                </span>
              </div>

              {/* Slider 2: Discount Factor gamma */}
              <div className="flex flex-col gap-1 rounded-lg bg-muted/30 p-2.5">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-muted-foreground">Hệ số chiết khấu γ:</span>
                  <span className="font-bold text-signal-teal">{gamma.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.00"
                  max="0.99"
                  step="0.05"
                  value={gamma}
                  onChange={(e) => setGamma(parseFloat(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-signal-teal"
                />
                <span className="font-mono text-[10px] text-muted-foreground">
                  γ quyết định tầm nhìn xa: γ → 1 coi trọng tương lai dài hạn
                </span>
              </div>

              {/* Slider 3: Next State Value V(s') */}
              <div className="flex flex-col gap-1 rounded-lg bg-muted/30 p-2.5">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-muted-foreground">Giá trị trạng thái sau V(s′):</span>
                  <span className="font-bold text-signal-teal">{vNext.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="2"
                  value={vNext}
                  onChange={(e) => setVNext(parseFloat(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-signal-teal"
                />
                <span className="font-mono text-[10px] text-muted-foreground">
                  V(s′) ước lượng chất lượng tình huống nhà máy sau khi thực hiện action
                </span>
              </div>
            </div>

            {/* Visual Step-by-Step Flow Chart */}
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-signal-amber/40 bg-gradient-to-br from-signal-amber/5 via-transparent to-transparent p-4 lg:col-span-2">
              <div className="flex items-center justify-between border-b border-border/40 pb-2">
                <span className="font-mono text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="h-4 w-4 text-signal-amber" /> Sơ Đồ Chuyển Trạng Thái Bellman
                </span>
                <span className="font-mono text-xs text-muted-foreground">
                  Action: <strong className="text-foreground">{selectedAction.label}</strong>
                </span>
              </div>

              {/* Flow Steps Graphic */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center my-2 text-center">
                {/* Node 1: Current State */}
                <div className="flex flex-col items-center rounded-lg border border-border bg-card p-3 shadow-xs">
                  <span className="font-mono text-[10px] text-muted-foreground uppercase">
                    Trạng Thái Hiện Tại
                  </span>
                  <span className="font-mono text-sm font-bold text-foreground mt-0.5">
                    State s
                  </span>
                  <span className="font-mono text-xs text-signal-teal font-semibold mt-1">
                    Hành động a: {selectedAction.label}
                  </span>
                </div>

                {/* Transition Arrow with Reward */}
                <div className="flex flex-col items-center gap-1">
                  <div className="flex items-center gap-1 text-emerald-500 font-mono text-xs font-bold bg-emerald-500/10 px-2 py-1 rounded-full border border-emerald-500/20">
                    Reward r = {reward > 0 ? `+${reward}` : reward}
                  </div>
                  <ArrowRight className="h-5 w-5 text-signal-amber animate-pulse hidden sm:block" />
                  <span className="font-mono text-[10px] text-muted-foreground">
                    Chuyển sang s′
                  </span>
                </div>

                {/* Node 2: Next State */}
                <div className="flex flex-col items-center rounded-lg border border-border bg-card p-3 shadow-xs">
                  <span className="font-mono text-[10px] text-muted-foreground uppercase">
                    Trạng Thái Tiếp Theo
                  </span>
                  <span className="font-mono text-sm font-bold text-foreground mt-0.5">
                    State s′
                  </span>
                  <span className="font-mono text-xs text-signal-teal font-semibold mt-1">
                    V(s′) = {vNext.toFixed(1)}
                  </span>
                </div>
              </div>

              {/* Result Calculation Card */}
              <div className="rounded-xl border border-signal-teal/40 bg-card/80 p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-muted-foreground">Tính toán Bellman 1-Step Lookahead:</span>
                  <span className="font-mono text-base font-extrabold text-signal-teal">
                    Q(s,a) = {computedQ.toFixed(1)}
                  </span>
                </div>
                <div className="font-mono text-xs text-foreground bg-muted/50 rounded-lg p-2 flex flex-wrap items-center gap-2 justify-center">
                  <span>Q(s,a)</span>
                  <span>=</span>
                  <span className="text-emerald-500 font-bold">{reward > 0 ? `+${reward}` : reward} (Reward)</span>
                  <span>+</span>
                  <span className="text-signal-teal font-bold">{gamma.toFixed(2)} × {vNext.toFixed(1)} (γ·V(s′))</span>
                  <span>=</span>
                  <span className="text-signal-teal font-extrabold">{computedQ.toFixed(1)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Summary Box */}
          <div className="rounded-xl border border-border bg-card p-3 font-mono text-xs text-muted-foreground leading-relaxed">
            <div className="font-semibold text-foreground mb-1">
              💡 Đúc kết toán học chiều V → Q:
            </div>
            <p className="text-[11px]">
              Giá trị hành động Q(s,a) chính là tổng của <strong>phần thưởng tức thời r</strong> nhận được ngay lập tức cộng với <strong>giá trị chiết khấu của tương lai γ·V(s′)</strong>. Đây chính là trái tim của Dynamic Programming và Temporal Difference (TD) Learning!
            </p>
          </div>
        </div>
      )}
      </div>
    </VizFrame>
  )
}
