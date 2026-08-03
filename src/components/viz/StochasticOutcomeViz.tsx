import { useEffect, useRef, useState } from "react"
import { Dice5, Play, RotateCcw } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Rng, prefersReducedMotion } from "@/lib/rng"

interface Outcome {
  key: string
  label: string
  prob: number
  reward: number
  color: string
}

/** Cùng một hành động "Dispatch Lot_A → Machine_3" có 3 kết quả ngẫu nhiên. */
const OUTCOMES: Outcome[] = [
  { key: "ok", label: "Thành công", prob: 0.85, reward: 8, color: "var(--color-signal-teal)" },
  { key: "down", label: "Máy hỏng", prob: 0.1, reward: -30, color: "var(--color-alert-coral)" },
  { key: "rework", label: "Rework", prob: 0.05, reward: -15, color: "var(--color-signal-amber)" },
]

/** Kỳ vọng lý thuyết E[R] = Σ P·R = 0.85·8 + 0.10·(−30) + 0.05·(−15) = +3.05. */
const E_R = OUTCOMES.reduce((s, o) => s + o.prob * o.reward, 0)
const SEED = 0x5eed
const MAX_ROLLS = 200

// Convergence plot geometry (viewBox 360×140).
const VX0 = 40
const VX1 = 350
const VY0 = 12
const VY1 = 120
const Y_HI = 12
const Y_LO = -32
const yFor = (v: number) => VY0 + ((Y_HI - v) / (Y_HI - Y_LO)) * (VY1 - VY0)
const xFor = (k: number, len: number) =>
  len <= 1 ? VX0 : VX0 + (k / (len - 1)) * (VX1 - VX0)

function sample(rng: Rng): number {
  const u = rng.next()
  let acc = 0
  for (let i = 0; i < OUTCOMES.length; i++) {
    acc += OUTCOMES[i].prob
    if (u < acc) return i
  }
  return OUTCOMES.length - 1
}

export function StochasticOutcomeViz({ isVisible }: { isVisible?: boolean }) {
  const [counts, setCounts] = useState<number[]>([0, 0, 0])
  const [sum, setSum] = useState(0)
  const [last, setLast] = useState<number | null>(null)
  const [history, setHistory] = useState<number[]>([])
  const [playing, setPlaying] = useState(false)

  const reduce = prefersReducedMotion()
  const rngRef = useRef<Rng>(new Rng(SEED))
  const countsRef = useRef<number[]>([0, 0, 0])
  const sumRef = useRef(0)
  const historyRef = useRef<number[]>([])
  const timer = useRef<number | null>(null)

  const total = counts[0] + counts[1] + counts[2]
  const mean = total > 0 ? sum / total : 0

  const stop = () => {
    if (timer.current) {
      clearInterval(timer.current)
      timer.current = null
    }
    setPlaying(false)
  }

  useEffect(() => {
    return () => {
      if (timer.current) {
        clearInterval(timer.current)
        timer.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (isVisible === false) {
      stop()
    }
  }, [isVisible])

  const commit = (flashLast: number | null) => {
    setCounts([...countsRef.current])
    setSum(sumRef.current)
    setHistory([...historyRef.current])
    setLast(flashLast)
  }

  const rollInto = () => {
    const i = sample(rngRef.current)
    countsRef.current[i] += 1
    sumRef.current += OUTCOMES[i].reward
    const t = countsRef.current[0] + countsRef.current[1] + countsRef.current[2]
    historyRef.current.push(sumRef.current / t)
    return i
  }

  const rollOnce = () => {
    stop()
    const i = rollInto()
    commit(i)
  }

  const reset = () => {
    stop()
    rngRef.current = new Rng(SEED)
    countsRef.current = [0, 0, 0]
    sumRef.current = 0
    historyRef.current = []
    setCounts([0, 0, 0])
    setSum(0)
    setHistory([])
    setLast(null)
  }

  const playMany = () => {
    stop()
    if (reduce) {
      for (let k = 0; k < MAX_ROLLS; k++) rollInto()
      commit(null)
      return
    }
    setPlaying(true)
    let done = 0
    timer.current = window.setInterval(() => {
      const i = rollInto()
      commit(i)
      done += 1
      if (done >= MAX_ROLLS) stop()
    }, 45)
  }

  const len = history.length
  const path =
    len > 0
      ? "M " + history.map((m, k) => `${xFor(k, len).toFixed(1)},${yFor(m).toFixed(1)}`).join(" L ")
      : ""

  return (
    <VizFrame
      title="Cùng một hành động, khác kết quả — hội tụ về kỳ vọng E[R]"
      honestyLabel="Minh hoạ khái niệm — mô phỏng Monte Carlo có seed cố định"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={rollOnce} disabled={playing}>
            <Dice5 className="h-4 w-4" />
            Tung 1 lần
          </Button>
          <Button size="sm" variant="default" onClick={playMany} disabled={playing}>
            <Play className="h-4 w-4" />
            Chạy {MAX_ROLLS} lần
          </Button>
          <Button size="sm" variant="ghost" className="ml-auto" onClick={reset} disabled={playing}>
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
        </>
      }
      textSummary={
        <span>
          Sau <span className="font-mono text-foreground">{total}</span> lần thử — trung bình thực nghiệm ={" "}
          <span
            className="font-mono font-semibold"
            style={{ color: mean < 0 ? "var(--color-alert-coral)" : "var(--color-signal-teal)" }}
          >
            {total > 0 ? (mean > 0 ? "+" : "") + mean.toFixed(2) : "—"}
          </span>{" "}
          , đang hội tụ về kỳ vọng lý thuyết{" "}
          <span className="font-mono font-semibold text-signal-teal">E[R] = +{E_R.toFixed(2)}</span>.
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="font-mono text-[11px] text-muted-foreground">
          Hành động: <span className="text-foreground">Dispatch Lot_A → Machine_3</span> — mỗi lần bấm là một
          "ngày" khác nhau trong nhà máy.
        </p>

        {/* three stochastic branches: theoretical marker vs empirical fill */}
        <div className="space-y-2.5">
          {OUTCOMES.map((o, i) => {
            const freq = total > 0 ? counts[i] / total : 0
            return (
              <div
                key={o.key}
                className={cn(
                  "rounded-md px-2 py-1.5 transition-colors",
                  last === i ? "bg-muted ring-1 ring-inset" : ""
                )}
                style={last === i ? { boxShadow: `inset 0 0 0 1px ${o.color}` } : undefined}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-foreground">
                    {o.label}{" "}
                    <span
                      className="font-mono font-semibold"
                      style={{ color: o.reward < 0 ? "var(--color-alert-coral)" : "var(--color-signal-teal)" }}
                    >
                      R = {o.reward > 0 ? "+" : ""}
                      {o.reward}
                    </span>
                  </span>
                  <span className="font-mono text-muted-foreground">
                    P = {o.prob.toFixed(2)} · thực nghiệm {(freq * 100).toFixed(1)}% ({counts[i]})
                  </span>
                </div>
                <div className="relative mt-1 h-3 w-full overflow-hidden rounded bg-muted">
                  <div
                    className="absolute left-0 top-0 h-full rounded transition-all duration-200 motion-reduce:transition-none"
                    style={{ width: `${freq * 100}%`, backgroundColor: o.color, opacity: 0.85 }}
                  />
                  {/* theoretical probability marker */}
                  <div
                    className="absolute top-0 h-full w-0.5 bg-foreground/60"
                    style={{ left: `${o.prob * 100}%` }}
                    title={`Xác suất lý thuyết ${(o.prob * 100).toFixed(0)}%`}
                  />
                </div>
              </div>
            )
          })}
        </div>

        {/* convergence chart: running mean vs E[R] */}
        <div>
          <p className="mb-1 font-mono text-[10px] text-muted-foreground">
            Trung bình tích luỹ hội tụ về E[R] khi số lần thử tăng
          </p>
          <svg viewBox="0 0 360 140" className="w-full" role="img" aria-label="Đường hội tụ về kỳ vọng">
            {/* E[R] target line */}
            <line
              x1={VX0}
              y1={yFor(E_R)}
              x2={VX1}
              y2={yFor(E_R)}
              stroke="var(--color-signal-teal)"
              strokeWidth="1"
              strokeDasharray="4 3"
            />
            <text x={VX1} y={yFor(E_R) - 4} fontSize="8" textAnchor="end" fill="var(--color-signal-teal)" className="font-mono">
              E[R] = +{E_R.toFixed(2)}
            </text>
            {/* zero line */}
            <line x1={VX0} y1={yFor(0)} x2={VX1} y2={yFor(0)} stroke="var(--color-border)" strokeWidth="1" />
            <text x={VX0 - 4} y={yFor(0) + 3} fontSize="8" textAnchor="end" fill="var(--color-muted-foreground)" className="font-mono">
              0
            </text>
            {/* axis */}
            <line x1={VX0} y1={VY0} x2={VX0} y2={VY1} stroke="var(--color-border)" strokeWidth="1" />
            {/* running-mean path */}
            {path && <path d={path} fill="none" stroke="var(--color-signal-amber)" strokeWidth="1.5" />}
            {/* last point marker */}
            {len > 0 && (
              <circle
                cx={xFor(len - 1, len)}
                cy={yFor(history[len - 1])}
                r="2.5"
                fill="var(--color-signal-amber)"
              />
            )}
            {len === 0 && (
              <text x={(VX0 + VX1) / 2} y={(VY0 + VY1) / 2} fontSize="9" textAnchor="middle" fill="var(--color-muted-foreground)" className="font-mono">
                Bấm "Tung 1 lần" hoặc "Chạy {MAX_ROLLS} lần"
              </text>
            )}
          </svg>
        </div>
      </div>
    </VizFrame>
  )
}
