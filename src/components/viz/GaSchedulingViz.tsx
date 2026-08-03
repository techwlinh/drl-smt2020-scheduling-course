import { useCallback, useEffect, useRef, useState } from "react"
import { Play, Pause, StepForward, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { PermChips, Sparkline } from "@/components/viz/schedule-parts"
import { Rng, prefersReducedMotion } from "@/lib/rng"
import { flowShopMakespan, identityPerm, optimalMakespan } from "@/lib/scheduling-demo"
import { cn } from "@/lib/utils"

/**
 * GaSchedulingViz — a Genetic Algorithm evolving a population of candidate
 * schedules (job permutations) toward a lower 2-machine makespan. Each step is
 * one generation: elitism + tournament selection + order crossover + swap
 * mutation. Deterministic (seeded) — illustrative, not a production optimizer.
 */

const POP = 6
const OPT = optimalMakespan()

function shuffle(rng: Rng, base: number[]): number[] {
  const a = base.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng.int(0, i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function orderCrossover(rng: Rng, p1: number[], p2: number[]): { child: number[]; cut: [number, number] } {
  const n = p1.length
  let c1 = rng.int(0, n - 1)
  let c2 = rng.int(0, n - 1)
  if (c1 > c2) [c1, c2] = [c2, c1]
  const child = new Array<number>(n).fill(-1)
  for (let i = c1; i <= c2; i++) child[i] = p1[i]
  const taken = new Set(child.filter((x) => x >= 0))
  let k = 0
  for (let i = 0; i < n; i++) {
    if (child[i] === -1) {
      while (taken.has(p2[k])) k++
      child[i] = p2[k]
      taken.add(p2[k])
    }
  }
  return { child, cut: [c1, c2] }
}

function swapMutate(rng: Rng, perm: number[]): number[] {
  const a = perm.slice()
  const i = rng.int(0, a.length - 1)
  let j = rng.int(0, a.length - 1)
  if (i === j) j = (j + 1) % a.length
  ;[a[i], a[j]] = [a[j], a[i]]
  return a
}

interface CrossInfo {
  pa: number[]
  pb: number[]
  child: number[]
  cut: [number, number]
  mutated: boolean
}

function initialPopulation(rng: Rng): number[][] {
  const base = identityPerm()
  const pop = Array.from({ length: POP }, () => shuffle(rng, base))
  return pop.sort((a, b) => flowShopMakespan(a) - flowShopMakespan(b))
}

export function GaSchedulingViz({ seed = 7, isVisible }: { seed?: number; isVisible?: boolean }) {
  const rngRef = useRef(new Rng(seed))
  const [pop, setPop] = useState<number[][]>(() => initialPopulation(rngRef.current))
  const [gen, setGen] = useState(0)
  const [bestHist, setBestHist] = useState<number[]>(() => [flowShopMakespan(pop[0])])
  const [cross, setCross] = useState<CrossInfo | null>(null)
  const [playing, setPlaying] = useState(false)

  const best = pop[0]
  const bestFit = flowShopMakespan(best)
  const converged = bestFit <= OPT

  const step = useCallback(() => {
    const rng = rngRef.current
    setPop((prev) => {
      const sorted = [...prev].sort((a, b) => flowShopMakespan(a) - flowShopMakespan(b))
      const tournament = () => {
        const a = sorted[rng.int(0, sorted.length - 1)]
        const b = sorted[rng.int(0, sorted.length - 1)]
        return flowShopMakespan(a) <= flowShopMakespan(b) ? a : b
      }
      const elites = sorted.slice(0, 2)
      const offspring: number[][] = []
      let last: CrossInfo | null = null
      while (elites.length + offspring.length < POP) {
        const pa = tournament()
        const pb = tournament()
        const { child: c0, cut } = orderCrossover(rng, pa, pb)
        let child = c0
        let mutated = false
        if (rng.next() < 0.4) {
          child = swapMutate(rng, child)
          mutated = true
        }
        offspring.push(child)
        last = { pa, pb, child, cut, mutated }
      }
      const next = [...elites, ...offspring].sort((a, b) => flowShopMakespan(a) - flowShopMakespan(b))
      setGen((g) => g + 1)
      setBestHist((h) => [...h, flowShopMakespan(next[0])])
      setCross(last)
      return next
    })
  }, [])

  useEffect(() => {
    if (!playing || converged || isVisible === false) return
    if (prefersReducedMotion()) {
      setPlaying(false)
      return
    }
    const t = window.setInterval(step, 900)
    return () => window.clearInterval(t)
  }, [playing, converged, isVisible, step])

  const reset = () => {
    rngRef.current = new Rng(seed)
    const p = initialPopulation(rngRef.current)
    setPop(p)
    setGen(0)
    setBestHist([flowShopMakespan(p[0])])
    setCross(null)
    setPlaying(false)
  }

  const maxFit = Math.max(...pop.map((p) => flowShopMakespan(p)))

  return (
    <VizFrame
      title="Giải thuật Di truyền (GA): tiến hóa quần thể lịch trình"
      honestyLabel="Minh hoạ — GA có seed cố định trên flow-shop 6 lô, không phải optimizer thật"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={() => setPlaying((p) => !p)} disabled={converged}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? "Tạm dừng" : "Tiến hóa"}
          </Button>
          <Button size="sm" variant="outline" onClick={step} disabled={converged}>
            <StepForward className="h-4 w-4" />
            Thế hệ kế
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </>
      }
      textSummary={
        <span>
          Thế hệ: <strong>{gen}</strong> · Makespan tốt nhất: <strong>{bestFit}</strong> · Tối ưu (brute-force):{" "}
          {OPT}
          {converged && " · Đã đạt tối ưu!"}
        </span>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Quần thể hiện tại */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-muted-foreground">Quần thể (xếp theo makespan tăng dần)</div>
          {pop.map((ind, i) => {
            const f = flowShopMakespan(ind)
            return (
              <div key={i} className="flex items-center gap-3">
                <span
                  className={cn(
                    "w-5 shrink-0 text-center font-mono text-[10px]",
                    i < 2 ? "font-bold text-signal-teal" : "text-muted-foreground"
                  )}
                >
                  {i < 2 ? "★" : i + 1}
                </span>
                <PermChips perm={ind} size="sm" />
                <div className="flex flex-1 items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", i === 0 ? "bg-signal-teal" : "bg-primary/50")}
                      style={{ width: `${(f / maxFit) * 100}%` }}
                    />
                  </div>
                  <span className="w-6 text-right font-mono text-[11px] text-foreground">{f}</span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Sinh sản gần nhất + hội tụ */}
        <div className="space-y-4">
          <div>
            <div className="mb-1 text-xs font-semibold text-muted-foreground">Đường hội tụ (best makespan)</div>
            <Sparkline values={bestHist} optimal={OPT} />
          </div>
          <div className="rounded-lg border border-border bg-muted/20 p-3">
            <div className="mb-2 text-xs font-semibold text-muted-foreground">
              Lai ghép & đột biến gần nhất
            </div>
            {cross ? (
              <div className="space-y-2 text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="w-14 shrink-0 text-muted-foreground">Cha</span>
                  <PermChips perm={cross.pa} size="sm" highlight={rangeIdx(cross.cut)} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-14 shrink-0 text-muted-foreground">Mẹ</span>
                  <PermChips perm={cross.pb} size="sm" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-14 shrink-0 font-semibold text-signal-teal">Con</span>
                  <PermChips perm={cross.child} size="sm" highlight={rangeIdx(cross.cut)} />
                </div>
                <p className="pt-1 text-muted-foreground">
                  Đoạn tô đậm được sao chép nguyên từ Cha; phần còn lại lấy theo thứ tự từ Mẹ.
                  {cross.mutated ? " Sau đó một đột biến hoán vị (swap) được áp dụng." : " Lần này không đột biến."}
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">Bấm “Thế hệ kế” để xem một phép lai ghép.</p>
            )}
          </div>
        </div>
      </div>
    </VizFrame>
  )
}

function rangeIdx([a, b]: [number, number]): number[] {
  const out: number[] = []
  for (let i = a; i <= b; i++) out.push(i)
  return out
}
