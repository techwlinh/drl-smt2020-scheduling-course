import { useState } from "react"
import { StepForward, Eye, RotateCcw, ChevronRight, HelpCircle, CheckCircle2 } from "lucide-react"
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
  const [tutMode, setTutMode] = useState<"tutorial" | "free">("tutorial")
  const [tutStep, setTutStep] = useState<1 | 2 | 3>(1)
  const [revealed, setRevealed] = useState(reduce ? ACTIONS.length : 0)

  const step = () => setRevealed((n) => Math.min(ACTIONS.length, n + 1))
  const showAll = () => setRevealed(ACTIONS.length)
  const reset = () => {
    setRevealed(reduce ? ACTIONS.length : 0)
    setTutStep(1)
  }

  const done = revealed >= ACTIONS.length

  return (
    <VizFrame
      title="Mô Phỏng Trực Quan Hàm Lợi Thế: A(s,a) = Q(s,a) − V(s)"
      honestyLabel="So sánh giá trị từng hành động Q(s,a) với đường mốc baseline V(s)"
      controls={
        <>
          <Button
            size="sm"
            variant={tutMode === "tutorial" ? "default" : "outline"}
            onClick={() => {
              setTutMode("tutorial")
              setTutStep(1)
              reset()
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
          <Button size="sm" variant="outline" onClick={() => {
            step()
            if (tutMode === "tutorial") {
              if (revealed === 0) setTutStep(2)
              else if (revealed >= 2) setTutStep(3)
            }
          }} disabled={done}>
            <StepForward className="h-4 w-4" />
            Bước tiếp
          </Button>
          <Button size="sm" variant="default" onClick={() => {
            showAll()
            if (tutMode === "tutorial") setTutStep(3)
          }} disabled={done}>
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
        {/* Guided Tutorial Stepper Header */}
        {tutMode === "tutorial" && (
          <div className="rounded-xl border border-signal-teal/30 bg-signal-teal/5 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1">
              {[
                { step: 1, label: "1. Mốc Baseline V(s)" },
                { step: 2, label: "2. Tính Lợi thế A(s,a)" },
                { step: 3, label: "3. So sánh & Đánh giá" },
              ].map((s) => {
                const isActive = tutStep === s.step
                const isDone = tutStep > s.step
                return (
                  <button
                    key={s.step}
                    onClick={() => {
                      setTutStep(s.step as 1 | 2 | 3)
                      if (s.step === 3) showAll()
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
                    <strong>📌 Bước 1: Quan sát Mốc Baseline \(V(s) = 50.5\)</strong>
                    <br />
                    Đường nét đứt màu cam đại diện cho giá trị trung bình kỳ vọng \(V(s) = 50.5\) của trạng thái nhà máy hiện tại.
                  </p>
                )}
                {tutStep === 2 && (
                  <p>
                    <strong>📌 Bước 2: Tính Lợi thế \(A(s,a) = Q(s,a) - V(s)\)</strong>
                    <br />
                    Nhấn **"Bước tiếp"** để mở lộ từng hành động. Phần cột màu xanh (vượt lên \(V(s)\)) là \(A &gt; 0\), phần màu đỏ (hụt xuống) là \(A &lt; 0\).
                  </p>
                )}
                {tutStep === 3 && (
                  <p>
                    <strong>📌 Bước 3: So sánh & Quyết định Chính sách</strong>
                    <br />
                    Hành động `Lot_C` có Lợi thế cao nhất (\(A = +14.5\)) \(\to\) Tác nhân sẽ tăng xác suất chọn `Lot_C`. Các hành động có \(A &lt; 0\) sẽ bị giảm xác suất.
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {tutStep > 1 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setTutStep((s) => (s - 1) as 1 | 2 | 3)}
                  >
                    Quay lại
                  </Button>
                )}
                {tutStep < 3 ? (
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => {
                      step()
                      setTutStep((s) => (s + 1) as 1 | 2 | 3)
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
