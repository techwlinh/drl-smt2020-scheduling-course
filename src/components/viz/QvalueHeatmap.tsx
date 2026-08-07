import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { StepForward, RotateCcw, ChevronRight, HelpCircle, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { cn } from "@/lib/utils"

/**
 * QvalueHeatmap — shows state values filling in on a small "toy fab" line.
 * ONE mode per instance (Oracle CRITICAL #4):
 *   - "value-iteration": values converge via the Bellman update (planning)
 *   - "q-learning": values learned from simulated experience
 * Illustrative, deterministic. Not real training.
 */

type Mode = "value-iteration" | "q-learning"

interface QvalueHeatmapProps {
  mode?: Mode
  states?: number
  gamma?: number
}

const CELL_W = 88
const CELL_H = 64

export function QvalueHeatmap({
  mode = "value-iteration",
  states = 5,
  gamma = 0.9,
}: QvalueHeatmapProps) {
  const [tutMode, setTutMode] = useState<"tutorial" | "free">("tutorial")
  const [tutStep, setTutStep] = useState<1 | 2 | 3>(1)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Each state has a value; last state is the "shipped" terminal with reward 100.
  const [values, setValues] = useState<number[]>(() => Array(states).fill(0))
  const [iteration, setIteration] = useState(0)

  const rewards = useMemo(() => {
    const r = Array(states).fill(-1)
    r[states - 1] = 100 // terminal: lot shipped
    return r
  }, [states])

  const maxV = Math.max(100, ...values.map((v) => Math.abs(v)))

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const isDark = document.documentElement.classList.contains("dark")
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    for (let s = 0; s < states; s++) {
      const px = s * (CELL_W + 6)
      const v = values[s]
      // heat: green intensity ∝ value
      const t = Math.max(0, Math.min(1, v / maxV))
      const g = Math.round(80 + t * 150)
      ctx.fillStyle =
        s === states - 1
          ? "#22c55e"
          : `rgb(${Math.round(60 + (1 - t) * 40)}, ${g}, ${Math.round(90 + t * 60)})`
      ctx.fillRect(px, 0, CELL_W, CELL_H)

      ctx.fillStyle = isDark || t > 0.4 ? "#ffffff" : "#18181b"
      ctx.font = "bold 13px ui-sans-serif, system-ui"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      const label = s === states - 1 ? "SHIP" : `S${s}`
      ctx.fillText(label, px + CELL_W / 2, CELL_H / 2 - 10)
      ctx.font = "12px ui-mono, monospace"
      ctx.fillText(`V=${v.toFixed(1)}`, px + CELL_W / 2, CELL_H / 2 + 10)

      // arrow to next state
      if (s < states - 1) {
        ctx.strokeStyle = isDark ? "#71717a" : "#a1a1aa"
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(px + CELL_W, CELL_H / 2)
        ctx.lineTo(px + CELL_W + 6, CELL_H / 2)
        ctx.stroke()
      }
    }
  }, [values, states, maxV])

  useEffect(() => {
    draw()
  }, [draw])

  // One update step. Both modes converge V(s) -> reward[s] + gamma*V(s+1).
  const step = useCallback(() => {
    setValues((prev) => {
      const next = [...prev]
      for (let s = 0; s < states - 1; s++) {
        const target = rewards[s] + gamma * prev[s + 1]
        if (mode === "value-iteration") {
          // full Bellman backup
          next[s] = target
        } else {
          // q-learning style: move a fraction (alpha) toward the target
          const alpha = 0.5
          next[s] = prev[s] + alpha * (target - prev[s])
        }
      }
      next[states - 1] = rewards[states - 1]
      return next
    })
    setIteration((i) => i + 1)
  }, [states, rewards, gamma, mode])

  const reset = () => {
    setValues(Array(states).fill(0))
    setIteration(0)
  }

  const modeLabel =
    mode === "value-iteration" ? "Value iteration (planning)" : "Q-learning (from experience)"

  return (
    <VizFrame
      title={`Bản Đồ Nhiệt Giá Trị Trạng Thái (Q-Value Heatmap) — ${modeLabel}`}
      honestyLabel="Minh họa trực quan sự lan truyền và hội tụ của giá trị Bellman qua từng bước"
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
              if (iteration === 0) setTutStep(2)
              else setTutStep(3)
            }
          }}>
            <StepForward className="h-4 w-4" />
            Bước cập nhật (Step)
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
          <span className="text-xs font-mono text-muted-foreground">
            γ = {gamma} · Lần lặp #{iteration}
          </span>
        </>
      }
      textSummary={
        <span>
          Bản đồ nhiệt: {values.map((v, i) => `S${i}=${v.toFixed(1)}`).join(", ")}. Mỗi bước cập nhật Bellman sẽ lan truyền phần thưởng từ ô xuất xưởng (SHIP) ngược về các trạng thái ban đầu.
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Guided Tutorial Stepper Header */}
        {tutMode === "tutorial" && (
          <div className="rounded-xl border border-signal-teal/30 bg-signal-teal/5 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1">
              {[
                { step: 1, label: "1. Khởi tạo (V = 0)" },
                { step: 2, label: "2. Lan truyền Bellman (Step)" },
                { step: 3, label: "3. Hội tụ Giá trị" },
              ].map((s) => {
                const isActive = tutStep === s.step
                const isDone = tutStep > s.step
                return (
                  <button
                    key={s.step}
                    onClick={() => setTutStep(s.step as 1 | 2 | 3)}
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
                    <strong>📌 Bước 1: Khởi tạo Giá trị Trạng thái Ban đầu</strong>
                    <br />
                    Mọi trạng thái ban đầu có \(V(S_i) = 0\) ngoại trừ ô xuất xưởng cuối cùng (SHIP) có phần thưởng \(R = +100\).
                  </p>
                )}
                {tutStep === 2 && (
                  <p>
                    <strong>📌 Bước 2: Lan truyền Bellman (Step Backup)</strong>
                    <br />
                    Nhấn nút **"Bước cập nhật (Step)"** ở thanh trên. Giá trị \(V(S_3)\) kề ô SHIP được cập nhật trước, rồi lan dần về phía sau qua công thức {"\\(V(S_{i+1}) = R + \\gamma V(S_{i+2})\\)"}.
                  </p>
                )}
                {tutStep === 3 && (
                  <p>
                    <strong>📌 Bước 3: Hội tụ Giá trị & Bản đồ Nhiệt</strong>
                    <br />
                    Bấm **"Step"** liên tục 5–10 lần. Bản đồ nhiệt chuyển dần sang màu lục đậm chứng tỏ các giá trị \(V(S_i)\) đã hội tụ về nghiệm tối ưu!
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
                    Bước cập nhật tiếp <ChevronRight className="h-4 w-4" />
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

        <div className="overflow-x-auto">
          <canvas
            ref={canvasRef}
            width={states * (CELL_W + 6)}
            height={CELL_H}
            className="mx-auto block"
            role="img"
            aria-label={`State value heatmap, ${modeLabel}, iteration ${iteration}`}
          />
        </div>

        {/* Outcome Card */}
        <div className="rounded-xl border border-border bg-card/60 p-3 flex flex-col gap-1 font-mono text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Trạng thái Giá trị hiện tại (Lần lặp #{iteration}):
            </span>
            <span className="text-[10px] text-muted-foreground">Discount factor γ = {gamma}</span>
          </div>
          <p className="text-muted-foreground mt-1 text-[11px]">
            {values.map((v, i) => `[S${i}: ${v.toFixed(1)}]`).join(" → ")}
          </p>
        </div>
      </div>
    </VizFrame>
  )
}
