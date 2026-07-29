import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { Rng } from "@/lib/rng"
import { criticalRatio } from "@/lib/smt2020-data"

/**
 * SchedulingGantt — a bounded toy schedule using SMT2020-inspired processing
 * times. Toggle between three dispatching rules and compare cycle time / tardiness:
 *   - FIFO: earliest-arrived lot first
 *   - CR:   smallest Critical Ratio first (most urgent)
 *   - RL:   an ILLUSTRATIVE, PPO-inspired heuristic (NOT a trained policy)
 * Deterministic (seeded). Nothing here runs real PySCFabSim or PPO.
 */

type Rule = "fifo" | "cr" | "rl"

interface Job {
  id: string
  arrival: number
  proc: number
  due: number
  priority: number
}

interface Scheduled extends Job {
  start: number
  end: number
}

const ROW_H = 30
const PX_PER_MIN = 3
const LEFT = 60

// SMT2020-inspired lots (25-wafer, priorities 10/20/30, litho ~3 min/wafer scaled).
function makeJobs(seed: number): Job[] {
  const rng = new Rng(seed)
  const jobs: Job[] = []
  for (let i = 0; i < 6; i++) {
    const proc = rng.int(8, 26) // minutes (toy-scaled batch times)
    const arrival = i === 0 ? 0 : rng.int(0, 20)
    const priority = rng.next() < 0.25 ? 20 : 10 // ~hot-lot fraction
    const slack = priority === 20 ? rng.int(10, 25) : rng.int(20, 55)
    jobs.push({
      id: `Lot ${i + 1}${priority === 20 ? " (hot)" : ""}`,
      arrival,
      proc,
      due: arrival + proc + slack,
      priority,
    })
  }
  return jobs
}

function schedule(jobs: Job[], rule: Rule): Scheduled[] {
  const remaining = [...jobs]
  const result: Scheduled[] = []
  let now = 0

  while (remaining.length > 0) {
    const available = remaining.filter((j) => j.arrival <= now)
    const pool = available.length > 0 ? available : remaining
    if (available.length === 0) {
      now = Math.min(...remaining.map((j) => j.arrival))
      continue
    }

    let chosen: Job
    if (rule === "fifo") {
      chosen = [...pool].sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id))[0]
    } else if (rule === "cr") {
      chosen = [...pool].sort(
        (a, b) =>
          criticalRatio(a.due, now, a.proc) - criticalRatio(b.due, now, b.proc)
      )[0]
    } else {
      // Illustrative PPO-inspired heuristic: weight urgency (low CR) AND priority,
      // roughly what a trained policy tends to learn. NOT a trained policy.
      chosen = [...pool].sort((a, b) => {
        const scoreA = criticalRatio(a.due, now, a.proc) - a.priority / 40
        const scoreB = criticalRatio(b.due, now, b.proc) - b.priority / 40
        return scoreA - scoreB
      })[0]
    }

    const start = Math.max(now, chosen.arrival)
    const end = start + chosen.proc
    result.push({ ...chosen, start, end })
    now = end
    remaining.splice(remaining.indexOf(chosen), 1)
  }
  return result
}

function metrics(scheduled: Scheduled[]) {
  const cycleTimes = scheduled.map((s) => s.end - s.arrival)
  const avgCycle = cycleTimes.reduce((a, b) => a + b, 0) / scheduled.length
  const tardiness = scheduled.reduce((sum, s) => sum + Math.max(0, s.end - s.due), 0)
  const lateCount = scheduled.filter((s) => s.end > s.due).length
  return { avgCycle, tardiness, lateCount }
}

const RULE_LABELS: Record<Rule, string> = {
  fifo: "FIFO",
  cr: "Critical Ratio",
  rl: "RL (illustrative)",
}

export function SchedulingGantt({ seed = 11 }: { seed?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [rule, setRule] = useState<Rule>("fifo")

  const jobs = useMemo(() => makeJobs(seed), [seed])
  const scheduled = useMemo(() => schedule(jobs, rule), [jobs, rule])
  const m = useMemo(() => metrics(scheduled), [scheduled])
  const totalMin = Math.max(...scheduled.map((s) => s.end), 1)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const isDark = document.documentElement.classList.contains("dark")
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    scheduled.forEach((s, i) => {
      const y = i * (ROW_H + 6) + 4
      // row label
      ctx.fillStyle = isDark ? "#a1a1aa" : "#52525b"
      ctx.font = "11px ui-sans-serif, system-ui"
      ctx.textAlign = "left"
      ctx.textBaseline = "middle"
      ctx.fillText(s.id, 2, y + ROW_H / 2)

      // bar
      const bx = LEFT + s.start * PX_PER_MIN
      const bw = Math.max(2, s.proc * PX_PER_MIN)
      const late = s.end > s.due
      ctx.fillStyle = late ? "#ef4444" : s.priority === 20 ? "#f59e0b" : "#6366f1"
      ctx.fillRect(bx, y, bw, ROW_H)

      // due marker
      const dx = LEFT + s.due * PX_PER_MIN
      ctx.strokeStyle = isDark ? "#d4d4d8" : "#3f3f46"
      ctx.setLineDash([3, 3])
      ctx.beginPath()
      ctx.moveTo(dx, y - 2)
      ctx.lineTo(dx, y + ROW_H + 2)
      ctx.stroke()
      ctx.setLineDash([])

      // proc label
      ctx.fillStyle = "#ffffff"
      ctx.font = "10px ui-sans-serif, system-ui"
      ctx.fillText(`${s.proc}m`, bx + 4, y + ROW_H / 2)
    })
  }, [scheduled])

  useEffect(() => {
    draw()
  }, [draw])

  return (
    <VizFrame
      title="Dispatching schedule — FIFO vs CR vs RL"
      honestyLabel="Illustrative — RL is a PPO-inspired heuristic, not trained"
      controls={
        <div className="flex items-center gap-2">
          {(Object.keys(RULE_LABELS) as Rule[]).map((r) => (
            <Button
              key={r}
              size="sm"
              variant={rule === r ? "default" : "outline"}
              onClick={() => setRule(r)}
              aria-pressed={rule === r}
            >
              {RULE_LABELS[r]}
            </Button>
          ))}
        </div>
      }
      textSummary={
        <span>
          Rule: <strong>{RULE_LABELS[rule]}</strong> · Avg cycle time:{" "}
          <strong>{m.avgCycle.toFixed(1)} min</strong> · Total tardiness:{" "}
          <strong>{m.tardiness} min</strong> · Late lots: {m.lateCount}/
          {scheduled.length}. Dashed line = due date; amber = hot lot; red = finished late.
        </span>
      }
    >
      <div className="overflow-x-auto">
        <canvas
          ref={canvasRef}
          width={LEFT + totalMin * PX_PER_MIN + 20}
          height={scheduled.length * (ROW_H + 6) + 8}
          className="block"
          role="img"
          aria-label={`Gantt chart, ${RULE_LABELS[rule]} rule, average cycle time ${m.avgCycle.toFixed(1)} minutes, total tardiness ${m.tardiness} minutes`}
        />
      </div>
    </VizFrame>
  )
}
