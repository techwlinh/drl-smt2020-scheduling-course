import { useCallback, useEffect, useRef, useState } from "react"
import { Play, Pause, StepForward, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { FlowShopGantt, Sparkline } from "@/components/viz/schedule-parts"
import { Rng, prefersReducedMotion } from "@/lib/rng"
import { flowShopMakespan, identityPerm, optimalMakespan } from "@/lib/scheduling-demo"
import { cn } from "@/lib/utils"

/**
 * SaSchedulingViz — Simulated Annealing on the 2-machine flow shop. One
 * incumbent schedule; each step proposes a swap neighbor and accepts it with
 * the Metropolis criterion P = exp(-ΔE/T), while the temperature cools
 * geometrically. Deterministic (seeded) — illustrative only.
 */

const T0 = 8
const ALPHA = 0.9 // cooling factor
const TMIN = 0.05
const OPT = optimalMakespan()
const SCALE = 34 // fixed Gantt scale so charts stay comparable

function shuffle(rng: Rng, base: number[]): number[] {
  const a = base.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng.int(0, i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function swapNeighbor(rng: Rng, perm: number[]): { next: number[]; i: number; j: number } {
  const a = perm.slice()
  const i = rng.int(0, a.length - 1)
  let j = rng.int(0, a.length - 1)
  if (i === j) j = (j + 1) % a.length
  ;[a[i], a[j]] = [a[j], a[i]]
  return { next: a, i, j }
}

interface LastMove {
  deltaE: number
  prob: number
  accepted: boolean
  worse: boolean
}

export function SaSchedulingViz({ seed = 3, isVisible }: { seed?: number; isVisible?: boolean }) {
  const rngRef = useRef(new Rng(seed))
  const [cur, setCur] = useState<number[]>(() => shuffle(rngRef.current, identityPerm()))
  const [best, setBest] = useState<number[]>(cur)
  const [temp, setTemp] = useState(T0)
  const [iter, setIter] = useState(0)
  const [hist, setHist] = useState<number[]>(() => [flowShopMakespan(cur)])
  const [last, setLast] = useState<LastMove | null>(null)
  const [playing, setPlaying] = useState(false)

  const curFit = flowShopMakespan(cur)
  const bestFit = flowShopMakespan(best)
  const frozen = temp <= TMIN

  const step = useCallback(() => {
    const rng = rngRef.current
    setCur((prevCur) => {
      const { next } = swapNeighbor(rng, prevCur)
      const eCur = flowShopMakespan(prevCur)
      const eNext = flowShopMakespan(next)
      const deltaE = eNext - eCur
      const prob = deltaE <= 0 ? 1 : Math.exp(-deltaE / temp)
      const accepted = deltaE <= 0 || rng.next() < prob
      const chosen = accepted ? next : prevCur
      setLast({ deltaE, prob, accepted, worse: deltaE > 0 })
      setBest((b) => (flowShopMakespan(chosen) < flowShopMakespan(b) ? chosen : b))
      setHist((h) => [...h, flowShopMakespan(chosen)])
      return chosen
    })
    setTemp((t) => Math.max(TMIN * 0.999, t * ALPHA))
    setIter((k) => k + 1)
  }, [temp])

  useEffect(() => {
    if (!playing || frozen || isVisible === false) return
    if (prefersReducedMotion()) {
      setPlaying(false)
      return
    }
    const t = window.setInterval(step, 600)
    return () => window.clearInterval(t)
  }, [playing, frozen, isVisible, step])

  const reset = () => {
    rngRef.current = new Rng(seed)
    const c = shuffle(rngRef.current, identityPerm())
    setCur(c)
    setBest(c)
    setTemp(T0)
    setIter(0)
    setHist([flowShopMakespan(c)])
    setLast(null)
    setPlaying(false)
  }

  return (
    <VizFrame
      title="Luyện kim mô phỏng (SA): làm nguội dần để thoát cực trị cục bộ"
      honestyLabel="Minh hoạ — SA có seed cố định trên flow-shop 6 lô, không phải optimizer thật"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={() => setPlaying((p) => !p)} disabled={frozen}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? "Tạm dừng" : "Làm nguội"}
          </Button>
          <Button size="sm" variant="outline" onClick={step} disabled={frozen}>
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
          Bước: <strong>{iter}</strong> · Nhiệt độ T: <strong>{temp.toFixed(2)}</strong> · Cmax hiện tại:{" "}
          <strong>{curFit}</strong> · Tốt nhất: <strong>{bestFit}</strong> · Tối ưu: {OPT}
          {frozen && " · Đã đông cứng."}
        </span>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_0.85fr]">
        <div className="space-y-3">
          <div>
            <div className="mb-1 text-xs font-semibold text-muted-foreground">Lịch hiện tại (incumbent)</div>
            <FlowShopGantt perm={cur} scaleTo={SCALE} />
          </div>
          <div>
            <div className="mb-1 text-xs font-semibold text-signal-teal">Lịch tốt nhất từng thấy</div>
            <FlowShopGantt perm={best} scaleTo={SCALE} />
          </div>
        </div>

        <div className="space-y-4">
          {/* Temperature bar */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>Nhiệt độ</span>
              <span className="font-mono text-foreground">{temp.toFixed(2)}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-linear-to-r from-signal-teal via-signal-amber to-alert-coral transition-all"
                style={{ width: `${(temp / T0) * 100}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 text-xs font-semibold text-muted-foreground">Năng lượng (Cmax hiện tại)</div>
            <Sparkline values={hist} optimal={OPT} />
          </div>

          <div className="rounded-lg border border-border bg-muted/20 p-3 text-[11px] leading-relaxed">
            <p className="mb-1 font-semibold text-foreground">Tiêu chuẩn Metropolis</p>
            <p className="font-mono text-[10px] text-foreground">P = exp(−ΔE / T)</p>
            {last ? (
              <p className="mt-2 text-muted-foreground">
                ΔE = <span className="text-foreground">{last.deltaE > 0 ? "+" : ""}{last.deltaE}</span>
                {last.worse ? (
                  <>
                    {" "}· P chấp nhận ={" "}
                    <span className="text-foreground">{(last.prob * 100).toFixed(0)}%</span> ·{" "}
                    <span className={cn(last.accepted ? "text-signal-amber" : "text-muted-foreground")}>
                      {last.accepted ? "vẫn NHẬN nước đi xấu hơn" : "từ chối"}
                    </span>
                  </>
                ) : (
                  <> · nước đi tốt hơn → <span className="text-signal-teal">luôn nhận</span></>
                )}
              </p>
            ) : (
              <p className="mt-2 text-muted-foreground">Bấm “Bước kế” để đề xuất một nước đổi chỗ.</p>
            )}
            <p className="mt-2 text-muted-foreground">
              T cao lúc đầu → dễ nhận nước xấu để thoát bẫy cục bộ; T giảm dần (T ← α·T) → ngày càng “kén”.
            </p>
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
