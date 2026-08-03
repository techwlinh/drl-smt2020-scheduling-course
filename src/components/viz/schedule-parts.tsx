import { DEMO_JOBS, flowShopMakespan, type DemoJob } from "@/lib/scheduling-demo"
import { cn } from "@/lib/utils"

/** A 2-machine flow-shop Gantt chart for a permutation. Lane A above lane B. */
export function FlowShopGantt({
  perm,
  jobs = DEMO_JOBS,
  width = 300,
  scaleTo,
}: {
  perm: number[]
  jobs?: DemoJob[]
  width?: number
  /** Fixed makespan the width maps to, so charts stay comparable across renders. */
  scaleTo?: number
}) {
  const laneH = 26
  const gap = 8
  const labelW = 26
  const topPad = 4
  const height = topPad + laneH * 2 + gap + 16
  const span = scaleTo ?? flowShopMakespan(perm, jobs)
  const px = (t: number) => labelW + (t / span) * (width - labelW - 6)

  let cA = 0
  let cB = 0
  const blocks: Array<{ job: number; lane: 0 | 1; start: number; dur: number }> = []
  for (const j of perm) {
    const startA = cA
    cA += jobs[j].a
    blocks.push({ job: j, lane: 0, start: startA, dur: jobs[j].a })
    const startB = Math.max(cB, cA)
    cB = startB + jobs[j].b
    blocks.push({ job: j, lane: 1, start: startB, dur: jobs[j].b })
  }
  const makespan = cB

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Biểu đồ Gantt flow-shop">
      {(["A", "B"] as const).map((lbl, lane) => (
        <text
          key={lbl}
          x={0}
          y={topPad + lane * (laneH + gap) + laneH / 2 + 4}
          className="fill-muted-foreground font-mono"
          fontSize={10}
        >
          M{lbl}
        </text>
      ))}
      {blocks.map((b, i) => (
        <g key={i}>
          <rect
            x={px(b.start)}
            y={topPad + b.lane * (laneH + gap)}
            width={Math.max(1, px(b.start + b.dur) - px(b.start) - 1)}
            height={laneH}
            rx={2}
            fill={jobs[b.job].color}
          />
          <text
            x={(px(b.start) + px(b.start + b.dur)) / 2}
            y={topPad + b.lane * (laneH + gap) + laneH / 2 + 3}
            textAnchor="middle"
            className="fill-white font-mono font-semibold"
            fontSize={9}
          >
            {jobs[b.job].label}
          </text>
        </g>
      ))}
      <line
        x1={px(makespan)}
        x2={px(makespan)}
        y1={topPad}
        y2={topPad + laneH * 2 + gap}
        stroke="currentColor"
        className="text-foreground/50"
        strokeDasharray="2 2"
        strokeWidth={1}
      />
      <text
        x={px(makespan)}
        y={height - 3}
        textAnchor="end"
        className="fill-foreground font-mono font-semibold"
        fontSize={10}
      >
        Cmax = {makespan}
      </text>
    </svg>
  )
}

/** A permutation rendered as a row of colored, numbered job chips. */
export function PermChips({
  perm,
  jobs = DEMO_JOBS,
  highlight,
  dim,
  size = "md",
}: {
  perm: number[]
  jobs?: DemoJob[]
  /** Indices (positions in the perm) to outline, e.g. a swap or crossover cut. */
  highlight?: number[]
  dim?: boolean
  size?: "sm" | "md"
}) {
  return (
    <div className={cn("flex flex-wrap gap-1", dim && "opacity-40")}>
      {perm.map((j, pos) => (
        <span
          key={pos}
          className={cn(
            "inline-flex items-center justify-center rounded font-mono font-semibold text-white shadow-sm ring-offset-1 transition-all",
            size === "sm" ? "h-5 w-6 text-[10px]" : "h-7 w-8 text-xs",
            highlight?.includes(pos) && "ring-2 ring-foreground"
          )}
          style={{ backgroundColor: jobs[j].color }}
        >
          {jobs[j].label}
        </span>
      ))}
    </div>
  )
}

/** A tiny sparkline of "best objective so far" over iterations. */
export function Sparkline({
  values,
  width = 220,
  height = 48,
  color = "var(--color-signal-teal, #14b8a6)",
  optimal,
}: {
  values: number[]
  width?: number
  height?: number
  color?: string
  /** Optional reference line (e.g. brute-force optimum). */
  optimal?: number
}) {
  if (values.length === 0) {
    return <svg width={width} height={height} aria-hidden="true" />
  }
  const min = Math.min(...values, optimal ?? Infinity)
  const max = Math.max(...values)
  const span = Math.max(1, max - min)
  const pad = 4
  const innerW = width - pad * 2
  const innerH = height - pad * 2
  const x = (i: number) =>
    pad + (values.length === 1 ? innerW / 2 : (i / (values.length - 1)) * innerW)
  const y = (v: number) => pad + innerH - ((v - min) / span) * innerH
  const path = values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")

  return (
    <svg width={width} height={height} role="img" aria-label="Đường hội tụ của mục tiêu tốt nhất">
      {optimal !== undefined && (
        <line
          x1={pad}
          x2={width - pad}
          y1={y(optimal)}
          y2={y(optimal)}
          stroke="currentColor"
          className="text-muted-foreground/40"
          strokeDasharray="3 3"
          strokeWidth={1}
        />
      )}
      <path d={path} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r={3} fill={color} />
    </svg>
  )
}
