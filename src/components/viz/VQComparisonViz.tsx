import { useMemo, useState } from "react"
import { Target } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * VQComparisonViz — fixed fab scenario (Machine_3 idle, 3 lots + NO-OP) used
 * to show: (1) Q(s,a) per action with the argmax pick, and (2) how V(s) is a
 * policy-weighted average of those same Q-values: V(s) = Σ π(a|s)·Q(s,a).
 * Numbers are the worked example from the lecture notes, not a live agent.
 */

interface ActionDef {
  id: string
  label: string
  sub: string
  q: number
}

const ACTIONS: ActionDef[] = [
  { id: "lotA", label: "Lot_A", sub: "CR = 0.8", q: 45 },
  { id: "lotB", label: "Lot_B", sub: "CR = 1.2", q: 30 },
  { id: "lotC", label: "Lot_C", sub: "CR = 0.4", q: 65 },
  { id: "noop", label: "NO-OP", sub: "chờ", q: 10 },
]

const BEST_ID = "lotC"
const MAX_Q = 65

interface PolicyPreset {
  key: string
  label: string
  weights: Record<string, number>
  note: string
}

const PRESETS: PolicyPreset[] = [
  {
    key: "greedy",
    label: "Tham lam (greedy)",
    weights: { lotA: 0, lotB: 0, lotC: 1, noop: 0 },
    note: "Chọn chắc chắn argmax Q → V(s) = Q(s, π(s))",
  },
  {
    key: "example",
    label: "Ví dụ 20/30/50%",
    weights: { lotA: 0.2, lotB: 0.3, lotC: 0.5, noop: 0 },
    note: "π chọn Lot_A 20%, Lot_B 30%, Lot_C 50%",
  },
  {
    key: "uniform",
    label: "Đều nhau",
    weights: { lotA: 0.25, lotB: 0.25, lotC: 0.25, noop: 0.25 },
    note: "π chọn đều cả 4 lựa chọn (25% mỗi cái)",
  },
]

export function VQComparisonViz() {
  const [presetKey, setPresetKey] = useState("example")
  const preset = PRESETS.find((p) => p.key === presetKey) ?? PRESETS[1]

  const vValue = useMemo(
    () => ACTIONS.reduce((sum, a) => sum + preset.weights[a.id] * a.q, 0),
    [preset]
  )

  return (
    <VizFrame
      title="V(s) là trung bình có trọng số của Q(s,a)"
      honestyLabel="Minh hoạ khái niệm — số liệu cố định theo ví dụ trong bài, không phải huấn luyện thật"
      controls={
        <>
          <span className="font-mono text-[11px] text-muted-foreground">Chính sách π:</span>
          {PRESETS.map((p) => (
            <Button
              key={p.key}
              size="sm"
              variant={p.key === presetKey ? "default" : "outline"}
              onClick={() => setPresetKey(p.key)}
            >
              {p.label}
            </Button>
          ))}
        </>
      }
      textSummary={
        <span>
          {preset.note} → V(s) ={" "}
          <span className="font-mono font-semibold text-signal-teal">
            {vValue.toFixed(1)}
          </span>
          . Action tốt nhất theo Q: <span className="text-foreground">Lot_C</span> (Q = {MAX_Q}).
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="font-mono text-[11px] text-muted-foreground">
          State s: Machine_3 rảnh, queue = [Lot_A, Lot_B, Lot_C], hoặc NO-OP (chờ)
        </p>

        {/* Q-value bars per action */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ACTIONS.map((a) => {
            const w = preset.weights[a.id]
            const contribution = w * a.q
            const isBest = a.id === BEST_ID
            return (
              <div
                key={a.id}
                className={cn(
                  "flex flex-col gap-1.5 rounded-md border px-2.5 py-2",
                  isBest
                    ? "border-signal-teal bg-signal-teal/10"
                    : "border-border bg-card/40"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-foreground">
                    {a.label}
                  </span>
                  {isBest && <Target className="h-3.5 w-3.5 text-signal-teal" />}
                </div>
                <span className="font-mono text-[10px] text-muted-foreground">{a.sub}</span>
                <div className="relative h-16 w-full overflow-hidden rounded bg-muted/40">
                  <div
                    className={cn(
                      "absolute bottom-0 left-0 w-full rounded transition-all duration-300 motion-reduce:transition-none",
                      isBest ? "bg-signal-teal" : "bg-muted-foreground/40"
                    )}
                    style={{ height: `${(a.q / MAX_Q) * 100}%` }}
                  />
                </div>
                <span className="font-mono text-xs text-foreground">Q = {a.q}</span>
                <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                  <span>π = {(w * 100).toFixed(0)}%</span>
                  <span>w×Q = {contribution.toFixed(1)}</span>
                </div>
              </div>
            )
          })}
        </div>

        {/* V(s) computation */}
        <div className="rounded-md border border-signal-teal/30 bg-signal-teal/5 px-3 py-2">
          <p className="font-mono text-[11px] text-muted-foreground">
            V(s) = Σ π(a|s) · Q(s,a) ={" "}
            {ACTIONS.map((a, i) => (
              <span key={a.id}>
                {i > 0 && " + "}
                {preset.weights[a.id].toFixed(2)}×{a.q}
              </span>
            ))}{" "}
            = <span className="font-semibold text-signal-teal">{vValue.toFixed(1)}</span>
          </p>
        </div>

        {/* Reverse direction: Q from V */}
        <div className="rounded-md border border-border bg-muted/30 px-3 py-2">
          <p className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            Chiều ngược lại: Q(s,a) = r + γ·V(s′)
          </p>
          <p className="mt-1 font-mono text-[11px] text-foreground">
            Dispatch Lot_C → Machine_3: r ≈ 8, V(s′) ≈ 60, γ = 0.95 → Q = 8 + 0.95×60 = 8 + 57 ={" "}
            <span className="font-semibold text-signal-teal">65</span>
          </p>
        </div>
      </div>
    </VizFrame>
  )
}
