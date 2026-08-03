import { useCallback, useEffect, useRef, useState } from "react"
import { Play, Pause, StepForward, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { PermChips, Sparkline } from "@/components/viz/schedule-parts"
import { Rng, prefersReducedMotion } from "@/lib/rng"
import { flowShopMakespan, identityPerm, optimalMakespan } from "@/lib/scheduling-demo"
import { cn } from "@/lib/utils"

/**
 * TabuSchedulingViz — Tabu Search on the 2-machine flow shop. Each step scans
 * the full swap neighborhood, forbids recently reversed moves via a tabu list
 * (short-term memory), and picks the best allowed neighbor — unless a tabu move
 * beats the global best, in which case the aspiration criterion overrides the
 * taboo. Deterministic (seeded) — illustrative only.
 */

const TENURE = 3
const OPT = optimalMakespan()

function shuffle(rng: Rng, base: number[]): number[] {
  const a = base.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng.int(0, i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

interface Candidate {
  i: number
  j: number
  perm: number[]
  fit: number
  tabu: boolean
  aspiration: boolean
  chosen: boolean
}

const moveKey = (i: number, j: number) => `${Math.min(i, j)}-${Math.max(i, j)}`

function buildCandidates(
  perm: number[],
  tabu: Record<string, number>,
  bestFit: number
): Candidate[] {
  const cands: Candidate[] = []
  for (let i = 0; i < perm.length; i++) {
    for (let j = i + 1; j < perm.length; j++) {
      const p = perm.slice()
      ;[p[i], p[j]] = [p[j], p[i]]
      const fit = flowShopMakespan(p)
      const isTabu = (tabu[moveKey(i, j)] ?? 0) > 0
      cands.push({ i, j, perm: p, fit, tabu: isTabu, aspiration: isTabu && fit < bestFit, chosen: false })
    }
  }
  return cands.sort((a, b) => a.fit - b.fit)
}

export function TabuSchedulingViz({ seed = 9, isVisible }: { seed?: number; isVisible?: boolean }) {
  const rngRef = useRef(new Rng(seed))
  const [cur, setCur] = useState<number[]>(() => shuffle(rngRef.current, identityPerm()))
  const [best, setBest] = useState<number[]>(cur)
  const [tabu, setTabu] = useState<Record<string, number>>({})
  const [iter, setIter] = useState(0)
  const [hist, setHist] = useState<number[]>(() => [flowShopMakespan(cur)])
  const [cands, setCands] = useState<Candidate[]>(() =>
    buildCandidates(cur, {}, flowShopMakespan(cur))
  )
  const [playing, setPlaying] = useState(false)

  const curFit = flowShopMakespan(cur)
  const bestFit = flowShopMakespan(best)

  const step = useCallback(() => {
    setCur((prevCur) => {
      const bFit = flowShopMakespan(best)
      const list = buildCandidates(prevCur, tabu, bFit)
      // Best allowed: non-tabu, or tabu-but-aspiration.
      const pick = list.find((c) => !c.tabu || c.aspiration) ?? list[0]
      pick.chosen = true
      setCands(list)

      const nextTabu: Record<string, number> = {}
      for (const [k, v] of Object.entries(tabu)) if (v - 1 > 0) nextTabu[k] = v - 1
      nextTabu[moveKey(pick.i, pick.j)] = TENURE
      setTabu(nextTabu)

      setBest((b) => (pick.fit < flowShopMakespan(b) ? pick.perm : b))
      setHist((h) => [...h, Math.min(pick.fit, flowShopMakespan(best))])
      setIter((k) => k + 1)
      return pick.perm
    })
  }, [tabu, best])

  const converged = iter > 0 && bestFit <= OPT

  useEffect(() => {
    if (!playing || converged || isVisible === false) return
    if (prefersReducedMotion()) {
      setPlaying(false)
      return
    }
    const t = window.setInterval(step, 850)
    return () => window.clearInterval(t)
  }, [playing, converged, isVisible, step])

  const reset = () => {
    rngRef.current = new Rng(seed)
    const c = shuffle(rngRef.current, identityPerm())
    setCur(c)
    setBest(c)
    setTabu({})
    setIter(0)
    setHist([flowShopMakespan(c)])
    setCands(buildCandidates(c, {}, flowShopMakespan(c)))
    setPlaying(false)
  }

  const tabuEntries = Object.entries(tabu).sort((a, b) => b[1] - a[1])
  const maxFit = Math.max(...cands.map((c) => c.fit))

  return (
    <VizFrame
      title="Tìm kiếm Tabu: bộ nhớ ngắn hạn chống lặp vòng"
      honestyLabel="Minh hoạ — Tabu Search có seed cố định trên flow-shop 6 lô, không phải optimizer thật"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={() => setPlaying((p) => !p)} disabled={converged}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? "Tạm dừng" : "Dò láng giềng"}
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
          Bước: <strong>{iter}</strong> · Cmax hiện tại: <strong>{curFit}</strong> · Tốt nhất:{" "}
          <strong>{bestFit}</strong> · Tối ưu: {OPT}
          {converged && " · Đã đạt tối ưu!"}
        </span>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="w-16 shrink-0 font-semibold text-muted-foreground">Hiện tại</span>
              <PermChips perm={cur} size="sm" />
              <span className="font-mono text-foreground">{curFit}</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="w-16 shrink-0 font-semibold text-signal-teal">Tốt nhất</span>
              <PermChips perm={best} size="sm" />
              <span className="font-mono text-foreground">{bestFit}</span>
            </div>
          </div>

          <div>
            <div className="mb-1 text-xs font-semibold text-muted-foreground">
              Danh sách Tabu (nước đi bị cấm · số bước còn lại)
            </div>
            {tabuEntries.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {tabuEntries.map(([k, v]) => (
                  <span
                    key={k}
                    className="inline-flex items-center gap-1 rounded border border-alert-coral/40 bg-alert-coral/10 px-1.5 py-0.5 font-mono text-[10px] text-alert-coral"
                  >
                    swap {k} · {v}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">Chưa có nước đi nào bị cấm.</p>
            )}
          </div>

          <div>
            <div className="mb-1 text-xs font-semibold text-muted-foreground">Hội tụ (best Cmax)</div>
            <Sparkline values={hist} optimal={OPT} />
          </div>
        </div>

        {/* Neighborhood candidates */}
        <div>
          <div className="mb-1 text-xs font-semibold text-muted-foreground">
            Láng giềng (đổi chỗ) — xếp theo Cmax
          </div>
          <div className="space-y-1">
            {cands.slice(0, 7).map((c) => (
              <div
                key={`${c.i}-${c.j}`}
                className={cn(
                  "flex items-center gap-2 rounded px-1.5 py-1",
                  c.chosen && "bg-signal-teal/10 ring-1 ring-signal-teal/40",
                  c.tabu && !c.aspiration && "opacity-55"
                )}
              >
                <span className="w-12 shrink-0 font-mono text-[10px] text-muted-foreground">
                  {moveKey(c.i, c.j)}
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", c.chosen ? "bg-signal-teal" : "bg-primary/50")}
                    style={{ width: `${(c.fit / maxFit) * 100}%` }}
                  />
                </div>
                <span className="w-6 text-right font-mono text-[10px] text-foreground">{c.fit}</span>
                <span className="w-16 shrink-0 text-right text-[9px] font-semibold">
                  {c.chosen && <span className="text-signal-teal">CHỌN</span>}
                  {!c.chosen && c.aspiration && <span className="text-signal-amber">aspiration</span>}
                  {!c.chosen && c.tabu && !c.aspiration && <span className="text-alert-coral">tabu</span>}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Chọn láng giềng tốt nhất <span className="text-foreground">không bị cấm</span>. Nếu một nước bị cấm lại
            phá kỷ lục toàn cục thì <span className="text-signal-amber">tiêu chí nguyện vọng (aspiration)</span> cho
            phép đi bất chấp lệnh cấm.
          </p>
        </div>
      </div>
    </VizFrame>
  )
}
