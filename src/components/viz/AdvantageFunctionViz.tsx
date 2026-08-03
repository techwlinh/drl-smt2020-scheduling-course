import { useState } from "react"
import { StepForward, Eye, RotateCcw } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { prefersReducedMotion } from "@/lib/rng"

/**
 * AdvantageFunctionViz — A(s,a) = Q(s,a) - V(s), revealed one action at a
 * time against a fixed V(s) baseline. Same fab scenario as the V/Q worked
 * example (V(s) = 50.5). Fixed numbers from the lecture notes, not learned.
 */

interface ActionDef {
  id: string
  label: string
  q: number
}

const V_S = 50.5
const MAX_SCALE = 70

const ACTIONS: ActionDef[] = [
  { id: "lotA", label: "Lot_A", q: 45 },
  { id: "lotB", label: "Lot_B", q: 30 },
  { id: "lotC", label: "Lot_C", q: 65 },
  { id: "noop", label: "NO-OP", q: 12 },
]

const BEST_ID = "lotC"

export function AdvantageFunctionViz() {
  const reduce = prefersReducedMotion()
  const [revealed, setRevealed] = useState(reduce ? ACTIONS.length : 0)

  const step = () => setRevealed((n) => Math.min(ACTIONS.length, n + 1))
  const showAll = () => setRevealed(ACTIONS.length)
  const reset = () => setRevealed(reduce ? ACTIONS.length : 0)

  const done = revealed >= ACTIONS.length

  return (
    <VizFrame
      title="Advantage: A(s,a) = Q(s,a) − V(s)"
      honestyLabel="Minh hoạ khái niệm — số liệu cố định theo ví dụ trong bài, không phải huấn luyện thật"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={step} disabled={done}>
            <StepForward className="h-4 w-4" />
            Bước tiếp
          </Button>
          <Button size="sm" variant="default" onClick={showAll} disabled={done}>
            <Eye className="h-4 w-4" />
            Hiện tất cả
          </Button>
          <Button size="sm" variant="ghost" className="ml-auto" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
        </>
      }
      textSummary={
        done ? (
          <span>
            Advantage cao nhất: <span className="text-foreground">Lot_C</span> (A = +14.5) →
            đây là action π* nên chọn nhiều hơn; Lot_A/Lot_B/NO-OP đều có A &lt; 0 → giảm xác
            suất chọn.
          </span>
        ) : (
          <span>Bấm "Bước tiếp" để tính A(s,a) = Q(s,a) − V(s) cho từng action.</span>
        )
      }
    >
      <div className="flex flex-col gap-4">
        <p className="font-mono text-[11px] text-muted-foreground">
          State s: V(s) ={" "}
          <span className="font-semibold text-foreground">{V_S}</span> — đường nét đứt bên dưới
          là baseline; phần vượt lên (xanh) hoặc hụt xuống (đỏ) chính là A(s,a).
        </p>

        <div className="relative h-40 w-full">
          {/* baseline at V(s) */}
          <div
            className="absolute left-0 right-0 z-10 border-t border-dashed border-signal-amber"
            style={{ bottom: `${(V_S / MAX_SCALE) * 100}%` }}
          >
            <span className="absolute -top-4 right-0 font-mono text-[10px] text-signal-amber">
              V(s) = {V_S}
            </span>
          </div>

          <div className="flex h-full items-end gap-3 px-1">
            {ACTIONS.map((a, i) => {
              const isRevealed = i < revealed
              const advantage = a.q - V_S
              const positive = advantage >= 0
              const qPct = (a.q / MAX_SCALE) * 100
              const vPct = (V_S / MAX_SCALE) * 100
              const advBottom = positive ? vPct : qPct
              const advHeight = Math.abs(qPct - vPct)
              const isBest = a.id === BEST_ID

              return (
                <div key={a.id} className="relative h-full flex-1">
                  {/* Q bar (always visible) */}
                  <div
                    className="absolute bottom-0 w-full rounded-t bg-muted-foreground/30 transition-all duration-300 motion-reduce:transition-none"
                    style={{ height: `${qPct}%` }}
                  />
                  {/* Advantage overlay (revealed step by step) */}
                  {isRevealed && (
                    <div
                      className={cn(
                        "absolute w-full rounded-t transition-all duration-300 motion-reduce:transition-none",
                        positive ? "bg-signal-teal" : "bg-alert-coral"
                      )}
                      style={{ bottom: `${advBottom}%`, height: `${advHeight}%` }}
                    />
                  )}
                  {isRevealed && (
                    <span
                      className={cn(
                        "absolute left-1/2 -translate-x-1/2 font-mono text-[10px] font-semibold",
                        positive ? "text-signal-teal" : "text-alert-coral"
                      )}
                      style={{ bottom: `calc(${Math.max(qPct, vPct)}% + 4px)` }}
                    >
                      {advantage > 0 ? "+" : ""}
                      {advantage.toFixed(1)}
                    </span>
                  )}
                  <div
                    className={cn(
                      "absolute -bottom-6 w-full text-center font-mono text-[11px]",
                      isBest ? "font-semibold text-signal-teal" : "text-muted-foreground"
                    )}
                  >
                    {a.label}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 font-mono text-[10px] text-muted-foreground sm:grid-cols-4">
          {ACTIONS.map((a, i) => (
            <div
              key={a.id}
              className={cn(
                "rounded border px-2 py-1",
                i < revealed
                  ? a.q - V_S >= 0
                    ? "border-signal-teal/40 bg-signal-teal/10"
                    : "border-alert-coral/40 bg-alert-coral/10"
                  : "border-border bg-card/40"
              )}
            >
              Q({a.label}) = {a.q}, A = {i < revealed ? (a.q - V_S).toFixed(1) : "?"}
            </div>
          ))}
        </div>
      </div>
    </VizFrame>
  )
}
