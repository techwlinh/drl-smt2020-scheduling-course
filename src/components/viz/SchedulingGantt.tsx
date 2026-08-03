import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Shuffle, Star, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Rng } from "@/lib/rng"
import { criticalRatio } from "@/lib/smt2020-data"

/**
 * SchedulingGantt — the SAME lot list, dispatched on ONE machine, replayed
 * under 7 classic dispatching rules (one row per rule) so their resulting
 * job sequence can be compared directly:
 *   FIFO/FCFS, LIFO, SPT, LPT, EDD, Critical Ratio (CR), Hot Lot First.
 * All lots are assumed ready in the queue from time 0 (no arrival delay) —
 * the only differences between lots are processing time, due date, and
 * priority, so the effect of each dispatching rule is isolated. `order` is
 * the lot's fixed position in the incoming queue (used by FIFO/LIFO and as
 * a tiebreaker). This is 7 independent simulations of the same single
 * machine — not 7 machines running in parallel. Deterministic (seeded) toy
 * data.
 */

interface Job {
  id: string
  shortId: string
  color: string
  order: number
  proc: number
  due: number
  priority: number
}

interface Scheduled extends Job {
  start: number
  end: number
}

type RuleId = "fifo" | "lifo" | "spt" | "lpt" | "edd" | "cr" | "hotlot"

interface RuleDef {
  id: RuleId
  abbrev: string
  label: string
  select: (pool: Job[], now: number) => Job
}

const JOB_PALETTE = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6"]

const LANE_H = 46
const BAR_H = 26
const LANE_GAP = 6
const LEFT = 96
const RIGHT_PAD = 24
const RIGHT_RESULT_W = 84 // reserved column for the per-rule tardiness result
const MIN_PX_PER_MIN = 1.5
const TOP_AXIS_H = 26
const GRID_STEP = 20 // minutes

// SMT2020-inspired lots (25-wafer, priorities 10/20/30, litho ~3 min/wafer scaled).
// All lots are already queued and ready at t=0 — only proc/due/priority vary.
function makeJobs(seed: number): Job[] {
  const rng = new Rng(seed)
  const jobs: Job[] = []
  for (let i = 0; i < 7; i++) {
    const proc = rng.int(8, 26) // minutes (toy-scaled batch times)
    const priority = rng.next() < 0.25 ? 20 : 10 // ~hot-lot fraction
    const slack = priority === 20 ? rng.int(5, 20) : rng.int(15, 50)
    jobs.push({
      id: `Lot ${i + 1}${priority === 20 ? " (khẩn)" : ""}`,
      shortId: `L${i + 1}`,
      color: JOB_PALETTE[i % JOB_PALETTE.length],
      order: i,
      proc,
      due: proc + slack,
      priority,
    })
  }
  return jobs
}

const RULES: RuleDef[] = [
  {
    id: "fifo",
    abbrev: "FIFO",
    label: "FIFO / FCFS — vào hàng chờ trước phục vụ trước",
    select: (pool) => [...pool].sort((a, b) => a.order - b.order)[0],
  },
  {
    id: "lifo",
    abbrev: "LIFO",
    label: "LIFO — vào hàng chờ sau phục vụ trước",
    select: (pool) => [...pool].sort((a, b) => b.order - a.order)[0],
  },
  {
    id: "spt",
    abbrev: "SPT",
    label: "SPT — thời gian xử lý ngắn nhất trước",
    select: (pool) => [...pool].sort((a, b) => a.proc - b.proc || a.order - b.order)[0],
  },
  {
    id: "lpt",
    abbrev: "LPT",
    label: "LPT — thời gian xử lý dài nhất trước",
    select: (pool) => [...pool].sort((a, b) => b.proc - a.proc || a.order - b.order)[0],
  },
  {
    id: "edd",
    abbrev: "EDD",
    label: "EDD — hạn chót gần nhất trước",
    select: (pool) => [...pool].sort((a, b) => a.due - b.due || a.order - b.order)[0],
  },
  {
    id: "cr",
    abbrev: "CR",
    label: "Critical Ratio — tỉ số khẩn cấp thấp nhất trước",
    select: (pool, now) =>
      [...pool].sort(
        (a, b) => criticalRatio(a.due, now, a.proc) - criticalRatio(b.due, now, b.proc)
      )[0],
  },
  {
    id: "hotlot",
    abbrev: "HOT LOT",
    label: "Hot Lot First — ưu tiên lô khẩn cấp trước",
    select: (pool) => [...pool].sort((a, b) => b.priority - a.priority || a.order - b.order)[0],
  },
]

// All lots are ready from t=0, so every decision picks from the full
// remaining pool — no waiting for arrivals.
function scheduleWithRule(jobs: Job[], select: RuleDef["select"]): Scheduled[] {
  const remaining = [...jobs]
  const result: Scheduled[] = []
  let now = 0

  while (remaining.length > 0) {
    const chosen = select(remaining, now)
    const end = now + chosen.proc
    result.push({ ...chosen, start: now, end })
    now = end
    remaining.splice(remaining.indexOf(chosen), 1)
  }
  return result
}

function metrics(scheduled: Scheduled[]) {
  const cycleTimes = scheduled.map((s) => s.end)
  const avgCycle = cycleTimes.reduce((a, b) => a + b, 0) / scheduled.length
  const tardiness = scheduled.reduce((sum, s) => sum + Math.max(0, s.end - s.due), 0)
  const lateCount = scheduled.filter((s) => s.end > s.due).length
  return { avgCycle, tardiness, lateCount }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

export function SchedulingGantt({ seed = 11 }: { seed?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [currentSeed, setCurrentSeed] = useState(seed)
  const [wrapWidth, setWrapWidth] = useState(0)

  // Track the frame's available width so the chart always stretches to fill it.
  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width
      if (w) setWrapWidth(Math.round(w))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const jobs = useMemo(() => makeJobs(currentSeed), [currentSeed])
  const results = useMemo(
    () =>
      RULES.map((rule) => {
        const scheduled = scheduleWithRule(jobs, rule.select)
        return { rule, scheduled, m: metrics(scheduled) }
      }),
    [jobs]
  )
  const totalMin = Math.max(...results.flatMap((r) => r.scheduled.map((s) => s.end)), 1)
  const pxPerMin = Math.max(
    MIN_PX_PER_MIN,
    (wrapWidth - LEFT - RIGHT_PAD - RIGHT_RESULT_W) / totalMin || 0
  )
  const chartW = wrapWidth > 0 ? wrapWidth : LEFT + totalMin * pxPerMin + RIGHT_PAD + RIGHT_RESULT_W
  const chartH = TOP_AXIS_H + results.length * (LANE_H + LANE_GAP)

  const best = results.reduce((a, b) => (b.m.tardiness < a.m.tardiness ? b : a))
  const worst = results.reduce((a, b) => (b.m.tardiness > a.m.tardiness ? b : a))

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const isDark = document.documentElement.classList.contains("dark")
    const gridColor = isDark ? "#27272a" : "#e4e4e7"
    const axisTextColor = isDark ? "#a1a1aa" : "#71717a"
    ctx.clearRect(0, 0, chartW, chartH)

    // alternating lane backgrounds
    results.forEach((_, i) => {
      const y = TOP_AXIS_H + i * (LANE_H + LANE_GAP)
      ctx.fillStyle = i % 2 === 0 ? (isDark ? "#18181b" : "#fafafa") : "transparent"
      ctx.fillRect(0, y, chartW, LANE_H)
    })

    // vertical time gridlines + axis labels
    ctx.font = "10px ui-monospace, monospace"
    ctx.fillStyle = axisTextColor
    ctx.textAlign = "center"
    for (let t = 0; t <= totalMin; t += GRID_STEP) {
      const x = LEFT + t * pxPerMin
      ctx.strokeStyle = gridColor
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(x, TOP_AXIS_H - 4)
      ctx.lineTo(x, chartH)
      ctx.stroke()
      ctx.fillText(`${t}m`, x, TOP_AXIS_H - 10)
    }

    // rule lanes
    results.forEach(({ rule, scheduled, m }, i) => {
      const y = TOP_AXIS_H + i * (LANE_H + LANE_GAP)
      const barY = y + (LANE_H - BAR_H) / 2

      // left label block
      ctx.textAlign = "left"
      ctx.textBaseline = "alphabetic"
      ctx.font = "bold 11px ui-monospace, monospace"
      ctx.fillStyle = isDark ? "#e4e4e7" : "#27272a"
      ctx.fillText(rule.abbrev, 6, y + 17)
      ctx.font = "9px ui-sans-serif, system-ui"
      ctx.fillStyle = axisTextColor
      ctx.fillText(`⌀${m.avgCycle.toFixed(0)}m · trễ ${m.tardiness}m`, 6, y + 30)

      ctx.strokeStyle = gridColor
      ctx.beginPath()
      ctx.moveTo(LEFT - 6, y)
      ctx.lineTo(LEFT - 6, y + LANE_H)
      ctx.stroke()

      scheduled.forEach((s) => {
        const bx = LEFT + s.start * pxPerMin
        const bw = Math.max(3, s.proc * pxPerMin)
        const late = s.end > s.due
        const hot = s.priority === 20

        // due marker (dashed tick) — colored like its own lot, so it's traceable at a glance
        const dx = LEFT + s.due * pxPerMin
        ctx.setLineDash([2, 2])
        ctx.strokeStyle = s.color
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(dx, barY - 5)
        ctx.lineTo(dx, barY + BAR_H + 5)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.lineWidth = 1

        // bar
        roundRect(ctx, bx, barY, bw, BAR_H, 6)
        ctx.fillStyle = s.color
        ctx.fill()

        if (late) {
          ctx.save()
          roundRect(ctx, bx, barY, bw, BAR_H, 6)
          ctx.clip()
          ctx.strokeStyle = "rgba(239,68,68,0.65)"
          ctx.lineWidth = 3
          for (let sx = bx - BAR_H; sx < bx + bw; sx += 6) {
            ctx.beginPath()
            ctx.moveTo(sx, barY + BAR_H)
            ctx.lineTo(sx + BAR_H, barY)
            ctx.stroke()
          }
          ctx.restore()
        }

        roundRect(ctx, bx, barY, bw, BAR_H, 6)
        ctx.lineWidth = hot ? 2.5 : late ? 2 : 0
        ctx.strokeStyle = hot ? "#fbbf24" : "#ef4444"
        if (hot || late) ctx.stroke()

        // short id label
        ctx.fillStyle = "#ffffff"
        ctx.font = "bold 10px ui-sans-serif, system-ui"
        ctx.textAlign = "left"
        ctx.textBaseline = "middle"
        if (bw > 20) ctx.fillText(s.shortId, bx + 4, barY + BAR_H / 2)

        // hot badge
        if (hot) {
          ctx.beginPath()
          ctx.fillStyle = "#fbbf24"
          ctx.arc(bx + bw - 2, barY - 2, 5, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = "#78350f"
          ctx.font = "bold 8px ui-sans-serif, system-ui"
          ctx.textAlign = "center"
          ctx.textBaseline = "middle"
          ctx.fillText("★", bx + bw - 2, barY - 1)
        }
      })

      // right-side result: this rule's total tardiness, at a glance
      const resultX = chartW - RIGHT_PAD
      ctx.strokeStyle = gridColor
      ctx.beginPath()
      ctx.moveTo(resultX - RIGHT_RESULT_W + 12, y)
      ctx.lineTo(resultX - RIGHT_RESULT_W + 12, y + LANE_H)
      ctx.stroke()
      ctx.textAlign = "right"
      ctx.textBaseline = "middle"
      ctx.font = "bold 12px ui-monospace, monospace"
      ctx.fillStyle = m.tardiness > 0 ? "#ef4444" : isDark ? "#4ade80" : "#16a34a"
      ctx.fillText(`trễ ${m.tardiness}m`, resultX, y + LANE_H / 2 - 7)
      ctx.font = "9px ui-sans-serif, system-ui"
      ctx.fillStyle = axisTextColor
      ctx.fillText(`${m.lateCount}/${scheduled.length} lô trễ`, resultX, y + LANE_H / 2 + 8)
    })
  }, [results, totalMin, pxPerMin, chartW, chartH])

  useEffect(() => {
    draw()
  }, [draw])

  return (
    <VizFrame
      title="1 máy, 7 luật điều phối — cùng lô hàng, khác thứ tự xử lý"
      honestyLabel="Minh hoạ — 1 máy được mô phỏng lại 7 lần (không phải 7 máy chạy song song); dữ liệu lô hàng có seed cố định"
      controls={
        <div className="flex w-full flex-wrap items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setCurrentSeed((s) => s + 1 + Math.floor(Math.random() * 1000))}
          >
            <Shuffle className="h-4 w-4" />
            Lô hàng mới
          </Button>
          <span className="font-mono text-xs text-muted-foreground">
            <Star className="mr-1 inline h-3 w-3 fill-amber-400 text-amber-400" />
            lô khẩn · nét đứt cùng màu lô = hạn chót của lô đó ·{" "}
            <TriangleAlert className="mr-1 inline h-3 w-3 text-red-500" />
            gạch chéo đỏ = hoàn thành trễ hạn
          </span>
        </div>
      }
      textSummary={
        <span>
          Cùng {jobs.length} lô hàng, 7 luật cho 7 thứ tự xử lý khác nhau. Tardiness thấp nhất:{" "}
          <strong>{best.rule.abbrev}</strong> ({best.m.tardiness} phút trễ) · cao nhất:{" "}
          <strong>{worst.rule.abbrev}</strong> ({worst.m.tardiness} phút trễ).
        </span>
      }
    >
      <div className="space-y-4">
        {/* Lot characteristics — hoverable blocks, detail on hover/focus */}
        <TooltipProvider>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {jobs.map((j) => (
              <Tooltip key={j.id}>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      className="relative flex flex-col items-center justify-center gap-1 rounded-lg py-3 font-mono text-xs font-bold text-white shadow-sm ring-1 ring-inset ring-black/10 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      style={{ backgroundColor: j.color }}
                    />
                  }
                >
                  <span>{j.shortId}</span>
                  {j.priority === 20 && (
                    <Star className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 fill-amber-400 text-amber-400 drop-shadow" />
                  )}
                </TooltipTrigger>
                <TooltipContent>
                  <span className="font-mono">
                    {j.id} · xử lý {j.proc}m · hạn {j.due}m · hàng chờ #{j.order + 1}
                  </span>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </TooltipProvider>

        <div ref={wrapRef} className="w-full overflow-hidden">
          <canvas
            ref={canvasRef}
            width={chartW}
            height={chartH}
            className="block w-full"
            role="img"
            aria-label={`Gantt chart comparing 7 dispatching rules (${RULES.map((r) => r.label).join("; ")}) on a single machine for the same ${jobs.length} lots. Lowest tardiness: ${best.rule.abbrev} at ${best.m.tardiness} minutes. Highest tardiness: ${worst.rule.abbrev} at ${worst.m.tardiness} minutes.`}
          />
        </div>
      </div>
    </VizFrame>
  )
}
