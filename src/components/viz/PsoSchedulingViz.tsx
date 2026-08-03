import { useCallback, useEffect, useRef, useState } from "react"
import { Play, Pause, StepForward, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { Sparkline } from "@/components/viz/schedule-parts"
import { Rng, prefersReducedMotion } from "@/lib/rng"

/**
 * PsoSchedulingViz — Particle Swarm Optimization shown as a swarm drifting over
 * a 2D projection of the schedule space toward the best-known solution. Each
 * particle follows the canonical velocity update pulled between its personal
 * best and the global best. Deterministic (seeded) — illustrative only.
 */

const N_PARTICLES = 14
const W = 0.62 // inertia
const C1 = 1.5 // cognitive (personal best)
const C2 = 1.5 // social (global best)
const VMAX = 0.14
const TARGET = { x: 0.72, y: 0.33 } // hidden optimum of the projected landscape

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  px: number // personal best
  py: number
  pf: number // personal best fitness (distance; lower is better)
}

// "Cost" = distance to the hidden optimum (lower is better).
function cost(x: number, y: number): number {
  return Math.hypot(x - TARGET.x, y - TARGET.y)
}

function initSwarm(rng: Rng): Particle[] {
  return Array.from({ length: N_PARTICLES }, () => {
    const x = rng.next()
    const y = rng.next()
    return { x, y, vx: rng.range(-0.05, 0.05), vy: rng.range(-0.05, 0.05), px: x, py: y, pf: cost(x, y) }
  })
}

function globalBest(swarm: Particle[]): { x: number; y: number; f: number } {
  let best = { x: swarm[0].px, y: swarm[0].py, f: swarm[0].pf }
  for (const p of swarm) if (p.pf < best.f) best = { x: p.px, y: p.py, f: p.pf }
  return best
}

// SVG geometry
const VB = 300
const PAD = 16
const toX = (x: number) => PAD + x * (VB - 2 * PAD)
const toY = (y: number) => PAD + y * (VB - 2 * PAD)

export function PsoSchedulingViz({ seed = 11, isVisible }: { seed?: number; isVisible?: boolean }) {
  const rngRef = useRef(new Rng(seed))
  const [swarm, setSwarm] = useState<Particle[]>(() => initSwarm(rngRef.current))
  const [iter, setIter] = useState(0)
  const gbest0 = globalBest(swarm)
  const [hist, setHist] = useState<number[]>(() => [gbest0.f])
  const [playing, setPlaying] = useState(false)

  const gbest = globalBest(swarm)
  const converged = gbest.f < 0.02

  const step = useCallback(() => {
    const rng = rngRef.current
    setSwarm((prev) => {
      const g = globalBest(prev)
      const next = prev.map((p) => {
        const r1 = rng.next()
        const r2 = rng.next()
        let vx = W * p.vx + C1 * r1 * (p.px - p.x) + C2 * r2 * (g.x - p.x)
        let vy = W * p.vy + C1 * r1 * (p.py - p.y) + C2 * r2 * (g.y - p.y)
        vx = Math.max(-VMAX, Math.min(VMAX, vx))
        vy = Math.max(-VMAX, Math.min(VMAX, vy))
        const x = Math.max(0, Math.min(1, p.x + vx))
        const y = Math.max(0, Math.min(1, p.y + vy))
        const f = cost(x, y)
        const better = f < p.pf
        return { x, y, vx, vy, px: better ? x : p.px, py: better ? y : p.py, pf: better ? f : p.pf }
      })
      setIter((i) => i + 1)
      setHist((h) => [...h, globalBest(next).f])
      return next
    })
  }, [])

  useEffect(() => {
    if (!playing || converged || isVisible === false) return
    if (prefersReducedMotion()) {
      setPlaying(false)
      return
    }
    const t = window.setInterval(step, 650)
    return () => window.clearInterval(t)
  }, [playing, converged, isVisible, step])

  const reset = () => {
    rngRef.current = new Rng(seed)
    const s = initSwarm(rngRef.current)
    setSwarm(s)
    setIter(0)
    setHist([globalBest(s).f])
    setPlaying(false)
  }

  return (
    <VizFrame
      title="Tối ưu bầy hạt (PSO): bầy hạt hội tụ về nghiệm tốt nhất"
      honestyLabel="Minh hoạ — không gian lịch trình chiếu về 2D, bầy hạt có seed cố định"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={() => setPlaying((p) => !p)} disabled={converged}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? "Tạm dừng" : "Bay bầy"}
          </Button>
          <Button size="sm" variant="outline" onClick={step} disabled={converged}>
            <StepForward className="h-4 w-4" />
            Bước kế
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </>
      }
      textSummary={
        <span>
          Vòng lặp: <strong>{iter}</strong> · Khoảng cách gbest tới tối ưu: <strong>{gbest.f.toFixed(3)}</strong>
          {converged && " · Bầy hạt đã hội tụ!"}
        </span>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
        <div className="overflow-hidden rounded-lg border border-border bg-muted/20">
          <svg viewBox={`0 0 ${VB} ${VB}`} className="h-auto w-full" role="img" aria-label="Bầy hạt PSO trong không gian 2D">
            {/* target / global optimum */}
            {[0.16, 0.11, 0.06].map((r, i) => (
              <circle
                key={i}
                cx={toX(TARGET.x)}
                cy={toY(TARGET.y)}
                r={r * (VB - 2 * PAD)}
                fill="none"
                stroke="currentColor"
                className="text-signal-teal/25"
                strokeWidth={1}
              />
            ))}
            <path
              d={`M${toX(TARGET.x) - 6},${toY(TARGET.y)} L${toX(TARGET.x) + 6},${toY(TARGET.y)} M${toX(TARGET.x)},${toY(TARGET.y) - 6} L${toX(TARGET.x)},${toY(TARGET.y) + 6}`}
              stroke="currentColor"
              className="text-signal-teal"
              strokeWidth={1.5}
            />
            {/* gbest marker */}
            <circle cx={toX(gbest.x)} cy={toY(gbest.y)} r={7} fill="none" stroke="var(--color-signal-amber, #f59e0b)" strokeWidth={2} />
            {/* particles */}
            {swarm.map((p, i) => (
              <g key={i}>
                <line
                  x1={toX(p.x)}
                  y1={toY(p.y)}
                  x2={toX(Math.max(0, Math.min(1, p.x + p.vx * 2)))}
                  y2={toY(Math.max(0, Math.min(1, p.y + p.vy * 2)))}
                  stroke="currentColor"
                  className="text-muted-foreground/50"
                  strokeWidth={1}
                />
                <circle cx={toX(p.x)} cy={toY(p.y)} r={4} fill="var(--color-primary, #6366f1)" />
              </g>
            ))}
          </svg>
        </div>

        <div className="space-y-4">
          <div>
            <div className="mb-1 text-xs font-semibold text-muted-foreground">Hội tụ (khoảng cách gbest)</div>
            <Sparkline values={hist} />
          </div>
          <div className="rounded-lg border border-border bg-muted/20 p-3 text-[11px] leading-relaxed text-muted-foreground">
            <p className="mb-2 font-semibold text-foreground">Cập nhật vận tốc</p>
            <p className="font-mono text-[10px] text-foreground">
              v ← w·v + c₁r₁(p−x) + c₂r₂(g−x)
            </p>
            <p className="mt-2">
              Mỗi hạt (chấm xanh) bị kéo về <span className="text-foreground">ký ức tốt nhất của chính nó</span> và
              về <span className="text-signal-amber">gbest</span> (vòng cam) — nghiệm tốt nhất cả bầy từng thấy.
              Dấu cộng teal là tối ưu ẩn của không gian.
            </p>
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
