import { useCallback, useEffect, useRef, useState } from "react"
import { Play, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { Rng, prefersReducedMotion } from "@/lib/rng"

/**
 * NeuralNetViz — an illustrative policy network mapping the fab observation
 * (shown grouped, standing in for the 40-dim state) to 4 action probabilities
 * (Discrete(4)). The PRIMARY interaction is the forward pass: values flow left
 * to right and light up. A gradient-flow animation is optional and purely
 * conceptual (NOT a real backprop computation).
 */

interface NeuralNetVizProps {
  seed?: number
  isVisible?: boolean
}

const LAYERS = [6, 5, 4] // grouped inputs, hidden, 4 actions (Discrete(4))
const LAYER_LABELS = ["State (grouped)", "Hidden", "Action probs"]
const ACTION_LABELS = ["Op A", "Op B", "Op C", "Op D"]

const W = 460
const H = 260
const PAD_X = 70

export function NeuralNetViz({ seed = 3, isVisible }: NeuralNetVizProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [progress, setProgress] = useState(1) // 0..1 forward-pass sweep
  const [probs, setProbs] = useState<number[]>([0.4, 0.25, 0.2, 0.15])
  const rafRef = useRef<number>(0)

  const nodePositions = useCallback(() => {
    const positions: { x: number; y: number }[][] = []
    LAYERS.forEach((count, li) => {
      const x = PAD_X + (li * (W - 2 * PAD_X)) / (LAYERS.length - 1)
      const col: { x: number; y: number }[] = []
      for (let n = 0; n < count; n++) {
        const y = (H * (n + 1)) / (count + 1)
        col.push({ x, y })
      }
      positions.push(col)
    })
    return positions
  }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const isDark = document.documentElement.classList.contains("dark")
    ctx.clearRect(0, 0, W, H)

    const pos = nodePositions()

    // edges (light up based on forward-pass progress)
    for (let li = 0; li < pos.length - 1; li++) {
      const layerProgress = Math.max(0, Math.min(1, progress * (pos.length - 1) - li))
      for (const a of pos[li]) {
        for (const b of pos[li + 1]) {
          ctx.strokeStyle = layerProgress > 0
            ? `rgba(99,102,241,${0.15 + layerProgress * 0.5})`
            : isDark ? "rgba(113,113,122,0.15)" : "rgba(161,161,170,0.2)"
          ctx.lineWidth = layerProgress > 0 ? 1.5 : 1
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }
    }

    // nodes
    pos.forEach((col, li) => {
      const layerProgress = Math.max(0, Math.min(1, progress * (pos.length - 1) - li + 0.5))
      col.forEach((node, ni) => {
        const active = layerProgress > 0.3
        ctx.fillStyle = active ? "#6366f1" : isDark ? "#3f3f46" : "#e4e4e7"
        ctx.beginPath()
        ctx.arc(node.x, node.y, li === pos.length - 1 ? 12 : 9, 0, Math.PI * 2)
        ctx.fill()

        // output layer: show probability + action label
        if (li === pos.length - 1) {
          ctx.fillStyle = isDark ? "#e4e4e7" : "#18181b"
          ctx.font = "10px ui-sans-serif, system-ui"
          ctx.textAlign = "left"
          ctx.textBaseline = "middle"
          const p = probs[ni] ?? 0
          ctx.fillText(`${ACTION_LABELS[ni]}  ${(p * 100).toFixed(0)}%`, node.x + 18, node.y)
          // probability bar
          ctx.fillStyle = "#22c55e"
          ctx.fillRect(node.x + 18, node.y + 6, p * 60, 4)
        }
      })
    })

    // layer labels
    ctx.fillStyle = isDark ? "#a1a1aa" : "#71717a"
    ctx.font = "11px ui-sans-serif, system-ui"
    ctx.textAlign = "center"
    ctx.textBaseline = "top"
    pos.forEach((col, li) => {
      ctx.fillText(LAYER_LABELS[li], col[0].x, 4)
    })
  }, [progress, probs, nodePositions])

  useEffect(() => {
    draw()
  }, [draw])

  const runForwardPass = useCallback(() => {
    // deterministic new probabilities from seed + a nonce
    const rng = new Rng(seed + Math.floor(Math.random() * 1000))
    const raw = [rng.next(), rng.next(), rng.next(), rng.next()]
    const sum = raw.reduce((a, b) => a + b, 0)
    const normalized = raw.map((r) => r / sum)

    if (prefersReducedMotion()) {
      setProbs(normalized)
      setProgress(1)
      return
    }

    setProbs(normalized)
    setProgress(0)
    const start = performance.now()
    const animate = (now: number) => {
      const t = Math.min(1, (now - start) / 1200)
      setProgress(t)
      if (t < 1) rafRef.current = requestAnimationFrame(animate)
    }
    rafRef.current = requestAnimationFrame(animate)
  }, [seed])

  useEffect(() => {
    if (isVisible === false && rafRef.current) {
      cancelAnimationFrame(rafRef.current)
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [isVisible])

  const reset = () => {
    cancelAnimationFrame(rafRef.current)
    setProbs([0.4, 0.25, 0.2, 0.15])
    setProgress(1)
  }

  const best = probs.indexOf(Math.max(...probs))

  return (
    <VizFrame
      title="Policy network: fab state → action probabilities"
      honestyLabel="Illustrative — conceptual, not a trained network"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={runForwardPass}>
            <Play className="h-4 w-4" />
            Run forward pass
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </>
      }
      textSummary={
        <span>
          The network maps the (grouped) fab observation to 4 action
          probabilities. Current best action:{" "}
          <strong>{ACTION_LABELS[best]}</strong> at {(probs[best] * 100).toFixed(0)}%.
          The real agent's input is the 40-dimensional state; shown grouped here
          for clarity.
        </span>
      }
    >
      <div className="overflow-x-auto">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="mx-auto block"
          role="img"
          aria-label={`Policy network diagram. Best action ${ACTION_LABELS[best]} at ${(probs[best] * 100).toFixed(0)} percent.`}
        />
      </div>
    </VizFrame>
  )
}
