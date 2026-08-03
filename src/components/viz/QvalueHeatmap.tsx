import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { StepForward, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"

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
      title={`State values on a toy fab line — ${modeLabel}`}
      honestyLabel="Illustrative — seeded demo"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={step}>
            <StepForward className="h-4 w-4" />
            Update step
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
          <span className="text-xs text-muted-foreground">
            γ = {gamma} · iteration {iteration}
          </span>
        </>
      }
      textSummary={
        <span>
          Mode: {modeLabel}. Values:{" "}
          {values.map((v, i) => `S${i}=${v.toFixed(1)}`).join(", ")}. Each step
          propagates the shipping reward backward toward earlier states.
        </span>
      }
    >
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
    </VizFrame>
  )
}
