import { useCallback, useEffect, useRef, useState } from "react"
import { Play, Pause, StepForward, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { Rng, prefersReducedMotion } from "@/lib/rng"

/**
 * GridworldAgent — the classic RL intro visual, themed as a fab lane.
 * An agent moves across a small grid toward a "shipping" goal, collecting the
 * reward signal. Deterministic given a seed. Illustrative only.
 */

interface GridworldAgentProps {
  seed?: number
  cols?: number
  rows?: number
}

interface Cell {
  reward: number
}

const CELL = 56
const GAP = 4

export function GridworldAgent({ seed = 42, cols = 6, rows = 4 }: GridworldAgentProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [pos, setPos] = useState({ x: 0, y: Math.floor(rows / 2) })
  const [total, setTotal] = useState(0)
  const [steps, setSteps] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [done, setDone] = useState(false)

  const goal = { x: cols - 1, y: Math.floor(rows / 2) }

  // Build a deterministic reward grid: small step penalty, big goal reward.
  const gridRef = useRef<Cell[][]>([])
  if (gridRef.current.length === 0) {
    const rng = new Rng(seed)
    gridRef.current = Array.from({ length: rows }, (_, y) =>
      Array.from({ length: cols }, (_, x) => {
        if (x === goal.x && y === goal.y) return { reward: 100 }
        // occasional "scrap" cells with negative reward
        return { reward: rng.next() < 0.18 ? -10 : -1 }
      })
    )
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const styles = getComputedStyle(document.documentElement)
    const isDark = document.documentElement.classList.contains("dark")

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const cell = gridRef.current[y][x]
        const px = x * (CELL + GAP)
        const py = y * (CELL + GAP)

        // color by reward
        if (x === goal.x && y === goal.y) {
          ctx.fillStyle = "#22c55e"
        } else if (cell.reward <= -10) {
          ctx.fillStyle = isDark ? "#7f1d1d" : "#fecaca"
        } else {
          ctx.fillStyle = isDark ? "#27272a" : "#f4f4f5"
        }
        ctx.fillRect(px, py, CELL, CELL)

        // reward label
        ctx.fillStyle = isDark ? "#a1a1aa" : "#71717a"
        ctx.font = "11px ui-sans-serif, system-ui"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        const label = x === goal.x && y === goal.y ? "SHIP +100" : String(cell.reward)
        ctx.fillText(label, px + CELL / 2, py + CELL / 2)
      }
    }

    // agent
    const ax = pos.x * (CELL + GAP)
    const ay = pos.y * (CELL + GAP)
    ctx.fillStyle = styles.getPropertyValue("--color-primary")?.trim() || "#6366f1"
    ctx.beginPath()
    ctx.arc(ax + CELL / 2, ay + CELL / 2, CELL / 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = "#ffffff"
    ctx.font = "bold 10px ui-sans-serif, system-ui"
    ctx.fillText("LOT", ax + CELL / 2, ay + CELL / 2)
  }, [pos, cols, rows, goal.x, goal.y])

  useEffect(() => {
    draw()
  }, [draw])

  const step = useCallback(() => {
    setPos((prev) => {
      if (prev.x === goal.x && prev.y === goal.y) {
        setDone(true)
        setPlaying(false)
        return prev
      }
      // greedy-ish policy: move toward the goal, deterministic
      let nx = prev.x
      let ny = prev.y
      if (prev.x < goal.x) nx = prev.x + 1
      else if (prev.y < goal.y) ny = prev.y + 1
      else if (prev.y > goal.y) ny = prev.y - 1

      const reward = gridRef.current[ny][nx].reward
      setTotal((t) => t + reward)
      setSteps((s) => s + 1)
      if (nx === goal.x && ny === goal.y) {
        setDone(true)
        setPlaying(false)
      }
      return { x: nx, y: ny }
    })
  }, [goal.x, goal.y])

  // auto-play loop (respects reduced-motion by disabling autoplay)
  useEffect(() => {
    if (!playing || done) return
    if (prefersReducedMotion()) {
      setPlaying(false)
      return
    }
    const timer = window.setInterval(step, 600)
    return () => window.clearInterval(timer)
  }, [playing, done, step])

  const reset = () => {
    setPos({ x: 0, y: Math.floor(rows / 2) })
    setTotal(0)
    setSteps(0)
    setDone(false)
    setPlaying(false)
  }

  return (
    <VizFrame
      title="Gridworld: an agent learning to ship a lot"
      honestyLabel="Illustrative — seeded demo"
      controls={
        <>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPlaying((p) => !p)}
            disabled={done}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? "Pause" : "Play"}
          </Button>
          <Button size="sm" variant="outline" onClick={step} disabled={done}>
            <StepForward className="h-4 w-4" />
            Step
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </>
      }
      textSummary={
        <span>
          Position: ({pos.x}, {pos.y}) · Steps: {steps} · Cumulative reward:{" "}
          <strong>{total}</strong>
          {done && " · Reached the shipping goal!"}
        </span>
      }
    >
      <div className="overflow-x-auto">
        <canvas
          ref={canvasRef}
          width={cols * (CELL + GAP)}
          height={rows * (CELL + GAP)}
          className="mx-auto block"
          role="img"
          aria-label={`Gridworld ${cols} by ${rows}. Agent at column ${pos.x}, row ${pos.y}. Cumulative reward ${total}.`}
        />
      </div>
    </VizFrame>
  )
}
