import { useCallback, useEffect, useRef, useState } from "react"
import { Play, Pause, StepForward, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { Sparkline } from "@/components/viz/schedule-parts"
import { Rng, prefersReducedMotion } from "@/lib/rng"

/**
 * SsoSchedulingViz — Social Spider Optimization. Spiders share a web; each one
 * emits a vibration whose intensity grows with its fitness and decays with
 * distance (Vib = I·e^{-r²}). Every spider moves toward the strongest vibration
 * it receives. Deterministic (seeded) — illustrative projection of the schedule
 * space, not a production optimizer.
 */

const N_SPIDERS = 12
const SIGMA = 7 // vibration decay rate
const ALPHA = 0.55 // step fraction toward the strongest source
const TARGET = { x: 0.34, y: 0.68 }

interface Spider {
  x: number
  y: number
}

function cost(x: number, y: number): number {
  return Math.hypot(x - TARGET.x, y - TARGET.y)
}
// Intensity of the vibration a spider emits — better (lower cost) = louder.
function intensity(x: number, y: number): number {
  return 1 / (1 + cost(x, y))
}

function initSpiders(rng: Rng): Spider[] {
  return Array.from({ length: N_SPIDERS }, () => ({ x: rng.next(), y: rng.next() }))
}

function bestSpider(s: Spider[]): { x: number; y: number; f: number } {
  let best = { x: s[0].x, y: s[0].y, f: cost(s[0].x, s[0].y) }
  for (const p of s) {
    const f = cost(p.x, p.y)
    if (f < best.f) best = { x: p.x, y: p.y, f }
  }
  return best
}

const VB = 300
const PAD = 16
const toX = (x: number) => PAD + x * (VB - 2 * PAD)
const toY = (y: number) => PAD + y * (VB - 2 * PAD)

export function SsoSchedulingViz({ seed = 5, isVisible }: { seed?: number; isVisible?: boolean }) {
  const rngRef = useRef(new Rng(seed))
  const [spiders, setSpiders] = useState<Spider[]>(() => initSpiders(rngRef.current))
  const [iter, setIter] = useState(0)
  const [hist, setHist] = useState<number[]>(() => [bestSpider(spiders).f])
  const [links, setLinks] = useState<Array<[number, number]>>([])
  const [playing, setPlaying] = useState(false)

  const best = bestSpider(spiders)
  const converged = best.f < 0.02

  const step = useCallback(() => {
    const rng = rngRef.current
    setSpiders((prev) => {
      const jitter = Math.max(0.005, 0.05 * Math.exp(-iter / 12))
      const newLinks: Array<[number, number]> = []
      const next = prev.map((p, i) => {
        // Find the source whose vibration reaches spider i most strongly.
        let bestVib = -1
        let src = i
        prev.forEach((q, j) => {
          if (j === i) return
          const r2 = (p.x - q.x) ** 2 + (p.y - q.y) ** 2
          const vib = intensity(q.x, q.y) * Math.exp(-SIGMA * r2)
          if (vib > bestVib) {
            bestVib = vib
            src = j
          }
        })
        newLinks.push([i, src])
        const target = prev[src]
        const x = Math.max(0, Math.min(1, p.x + ALPHA * (target.x - p.x) + rng.range(-jitter, jitter)))
        const y = Math.max(0, Math.min(1, p.y + ALPHA * (target.y - p.y) + rng.range(-jitter, jitter)))
        return { x, y }
      })
      setLinks(newLinks)
      setIter((k) => k + 1)
      setHist((h) => [...h, bestSpider(next).f])
      return next
    })
  }, [iter])

  useEffect(() => {
    if (!playing || converged || isVisible === false) return
    if (prefersReducedMotion()) {
      setPlaying(false)
      return
    }
    const t = window.setInterval(step, 700)
    return () => window.clearInterval(t)
  }, [playing, converged, isVisible, step])

  const reset = () => {
    rngRef.current = new Rng(seed)
    const s = initSpiders(rngRef.current)
    setSpiders(s)
    setIter(0)
    setHist([bestSpider(s).f])
    setLinks([])
    setPlaying(false)
  }

  return (
    <VizFrame
      title="Tối ưu Nhện Xã hội (SSO): rung động lan trên mạng nhện"
      honestyLabel="Minh hoạ — không gian lịch trình chiếu về 2D, mạng nhện có seed cố định"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={() => setPlaying((p) => !p)} disabled={converged}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? "Tạm dừng" : "Lan rung động"}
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
          Vòng lặp: <strong>{iter}</strong> · Khoảng cách nhện tốt nhất tới tối ưu:{" "}
          <strong>{best.f.toFixed(3)}</strong>
          {converged && " · Cả đàn đã tụ về nguồn rung mạnh nhất!"}
        </span>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
        <div className="overflow-hidden rounded-lg border border-border bg-muted/20">
          <svg viewBox={`0 0 ${VB} ${VB}`} className="h-auto w-full" role="img" aria-label="Đàn nhện SSO trên mạng">
            {/* web links: each spider to its strongest vibration source */}
            {links.map(([i, j], k) => (
              <line
                key={k}
                x1={toX(spiders[i].x)}
                y1={toY(spiders[i].y)}
                x2={toX(spiders[j].x)}
                y2={toY(spiders[j].y)}
                stroke="currentColor"
                className="text-muted-foreground/30"
                strokeWidth={0.75}
              />
            ))}
            {/* vibration ripples from the best spider */}
            {[0.14, 0.09, 0.05].map((r, i) => (
              <circle
                key={i}
                cx={toX(best.x)}
                cy={toY(best.y)}
                r={r * (VB - 2 * PAD)}
                fill="none"
                stroke="currentColor"
                className="text-signal-teal/30"
                strokeWidth={1}
              />
            ))}
            {/* hidden optimum */}
            <path
              d={`M${toX(TARGET.x) - 6},${toY(TARGET.y)} L${toX(TARGET.x) + 6},${toY(TARGET.y)} M${toX(TARGET.x)},${toY(TARGET.y) - 6} L${toX(TARGET.x)},${toY(TARGET.y) + 6}`}
              stroke="currentColor"
              className="text-signal-teal"
              strokeWidth={1.5}
            />
            {/* spiders */}
            {spiders.map((p, i) => {
              const isBest = p.x === best.x && p.y === best.y
              return (
                <circle
                  key={i}
                  cx={toX(p.x)}
                  cy={toY(p.y)}
                  r={isBest ? 6 : 4}
                  fill={isBest ? "var(--color-signal-teal, #14b8a6)" : "var(--color-primary, #6366f1)"}
                />
              )
            })}
          </svg>
        </div>

        <div className="space-y-4">
          <div>
            <div className="mb-1 text-xs font-semibold text-muted-foreground">Hội tụ (khoảng cách nhện tốt nhất)</div>
            <Sparkline values={hist} />
          </div>
          <div className="rounded-lg border border-border bg-muted/20 p-3 text-[11px] leading-relaxed text-muted-foreground">
            <p className="mb-2 font-semibold text-foreground">Cường độ rung động nhận được</p>
            <p className="font-mono text-[10px] text-foreground">Vib = I · e^(−r²)</p>
            <p className="mt-2">
              Nhện có nghiệm tốt (chấm teal) rung <span className="text-foreground">mạnh</span> hơn. Rung động{" "}
              <span className="text-foreground">tắt dần theo bình phương khoảng cách</span>, nên mỗi nhện lần theo nguồn
              rung mạnh nhất mà nó cảm nhận được và tiến lại gần.
            </p>
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
