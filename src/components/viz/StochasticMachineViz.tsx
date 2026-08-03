import { useEffect, useRef, useState } from "react"
import { Play, StepForward, RotateCcw } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Rng, prefersReducedMotion } from "@/lib/rng"

/**
 * Animated stand-in for the `StochasticMachine` Python snippet: each lot's
 * processing time is Normal(nominal, ±10%), a breakdown may fire mid-run when
 * an Exponential(MTBF) time-to-failure lands inside the run, and the repair is
 * Log-Normal(MTTR). Utilisation emerges from the random downtime.
 */

interface Reliability {
  key: string
  label: string
  /** Mean time between failures, in (accelerated) hours. */
  mtbf: number
}

const RELIABILITY: Reliability[] = [
  { key: "stable", label: "Ổn định", mtbf: 15 },
  { key: "medium", label: "Trung bình", mtbf: 5 },
  { key: "fragile", label: "Hay hỏng", mtbf: 2 },
]

const NOMINAL_PT = 0.75 // giờ / lô (≈ 45 phút)
const MTTR = 2 // giờ, trung bình thời gian sửa
const MAX_SEGMENTS = 48
const AUTO_LOTS = 60
const SEED = 0x570c

// --- seeded distribution samplers built on Rng.next() ---
function gaussian(rng: Rng, mean: number, std: number): number {
  const u1 = Math.max(rng.next(), 1e-9)
  const u2 = rng.next()
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  return mean + std * z
}
function exponential(rng: Rng, mean: number): number {
  return -mean * Math.log(Math.max(rng.next(), 1e-9))
}
function lognormal(rng: Rng, mean: number, sigma: number): number {
  return Math.exp(gaussian(rng, Math.log(mean), sigma))
}

interface Segment {
  id: number
  processHrs: number
  repairHrs: number // 0 = không hỏng
}

interface Totals {
  lots: number
  breakdowns: number
  runHrs: number
  repairHrs: number
}

const ZERO: Totals = { lots: 0, breakdowns: 0, runHrs: 0, repairHrs: 0 }

export function StochasticMachineViz({ isVisible }: { isVisible?: boolean }) {
  const [reliability, setReliability] = useState<Reliability>(RELIABILITY[1])
  const [segments, setSegments] = useState<Segment[]>([])
  const [totals, setTotals] = useState<Totals>(ZERO)
  const [playing, setPlaying] = useState(false)

  const reduce = prefersReducedMotion()
  const rngRef = useRef<Rng>(new Rng(SEED))
  const idRef = useRef(0)
  const totalsRef = useRef<Totals>(ZERO)
  const segRef = useRef<Segment[]>([])
  const timer = useRef<number | null>(null)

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

  const runOneLot = () => {
    const rng = rngRef.current
    const processHrs = Math.max(NOMINAL_PT * 0.8, gaussian(rng, NOMINAL_PT, NOMINAL_PT * 0.1))
    const ttf = exponential(rng, reliability.mtbf)
    let repairHrs = 0
    if (ttf < processHrs) {
      repairHrs = Math.max(1, lognormal(rng, MTTR, 0.5))
    }
    idRef.current += 1
    const seg: Segment = { id: idRef.current, processHrs, repairHrs }
    segRef.current = [...segRef.current, seg].slice(-MAX_SEGMENTS)
    totalsRef.current = {
      lots: totalsRef.current.lots + 1,
      breakdowns: totalsRef.current.breakdowns + (repairHrs > 0 ? 1 : 0),
      runHrs: totalsRef.current.runHrs + processHrs,
      repairHrs: totalsRef.current.repairHrs + repairHrs,
    }
    return seg
  }

  const commit = () => {
    setSegments([...segRef.current])
    setTotals({ ...totalsRef.current })
  }

  const step = () => {
    stop()
    runOneLot()
    commit()
  }

  const reset = () => {
    stop()
    rngRef.current = new Rng(SEED)
    idRef.current = 0
    segRef.current = []
    totalsRef.current = ZERO
    setSegments([])
    setTotals(ZERO)
  }

  const play = () => {
    stop()
    if (reduce) {
      for (let k = 0; k < AUTO_LOTS; k++) runOneLot()
      commit()
      return
    }
    setPlaying(true)
    let done = 0
    timer.current = window.setInterval(() => {
      runOneLot()
      commit()
      done += 1
      if (done >= AUTO_LOTS) stop()
    }, 320)
  }

  const pickReliability = (r: Reliability) => {
    stop()
    setReliability(r)
    reset()
  }

  const util =
    totals.runHrs + totals.repairHrs > 0
      ? totals.runHrs / (totals.runHrs + totals.repairHrs)
      : 0
  const breakdownRate = totals.lots > 0 ? totals.breakdowns / totals.lots : 0
  const theoRate = 1 - Math.exp(-NOMINAL_PT / reliability.mtbf)

  return (
    <VizFrame
      title="Máy ngẫu nhiên — hỏng máy, sửa máy & thời gian xử lý biến động"
      honestyLabel="Minh hoạ khái niệm — seed cố định, thời gian đã tăng tốc để dễ quan sát"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={step} disabled={playing}>
            <StepForward className="h-4 w-4" />
            Chạy 1 lô
          </Button>
          <Button size="sm" variant="default" onClick={play} disabled={playing}>
            <Play className="h-4 w-4" />
            Chạy {AUTO_LOTS} lô
          </Button>
          <Button size="sm" variant="ghost" className="ml-auto" onClick={reset} disabled={playing}>
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
        </>
      }
      textSummary={
        <span>
          Sau <span className="font-mono text-foreground">{totals.lots}</span> lô — hỏng máy{" "}
          <span className="font-mono font-semibold text-alert-coral">
            {totals.breakdowns}
          </span>{" "}
          lần (thực nghiệm {(breakdownRate * 100).toFixed(1)}% · lý thuyết{" "}
          {(theoRate * 100).toFixed(1)}%), hiệu suất máy{" "}
          <span
            className="font-mono font-semibold"
            style={{ color: "var(--color-signal-teal)" }}
          >
            {(util * 100).toFixed(1)}%
          </span>
          .
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        {/* reliability presets — ties into domain randomization */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] text-muted-foreground">Độ tin cậy máy:</span>
          {RELIABILITY.map((r) => (
            <button
              key={r.key}
              onClick={() => pickReliability(r)}
              disabled={playing}
              className={cn(
                "rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors disabled:opacity-50",
                reliability.key === r.key
                  ? "border-signal-teal bg-signal-teal/10 text-foreground"
                  : "border-border text-muted-foreground hover:bg-muted"
              )}
            >
              {r.label}{" "}
              <span className="text-muted-foreground">MTBF={r.mtbf}h</span>
            </button>
          ))}
        </div>

        {/* stat cards */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Lô hoàn thành" value={String(totals.lots)} />
          <Stat label="Số lần hỏng" value={String(totals.breakdowns)} tone="coral" />
          <Stat label="Giờ chạy" value={`${totals.runHrs.toFixed(1)}h`} tone="teal" />
          <Stat label="Giờ sửa" value={`${totals.repairHrs.toFixed(1)}h`} tone="coral" />
        </div>

        {/* utilization bar */}
        <div>
          <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-muted-foreground">
            <span>Hiệu suất máy = giờ chạy / (giờ chạy + giờ sửa)</span>
            <span className="text-foreground">{(util * 100).toFixed(1)}%</span>
          </div>
          <div className="relative h-3 w-full overflow-hidden rounded bg-alert-coral/25">
            <div
              className="absolute left-0 top-0 h-full rounded bg-signal-teal transition-all duration-200 motion-reduce:transition-none"
              style={{ width: `${util * 100}%` }}
            />
          </div>
        </div>

        {/* event timeline: green = processing, red = repair */}
        <div>
          <p className="mb-1 font-mono text-[10px] text-muted-foreground">
            Dòng thời gian máy — mỗi khối là một lô (xanh = xử lý, đỏ = sửa chữa)
          </p>
          <div className="flex min-h-10 flex-wrap gap-0.5 rounded-md border border-border bg-muted/30 p-1.5">
            {segments.length === 0 && (
              <span className="px-1 py-2 font-mono text-[10px] text-muted-foreground">
                Bấm "Chạy 1 lô" hoặc "Chạy {AUTO_LOTS} lô" để bắt đầu…
              </span>
            )}
            {segments.map((s) => (
              <div key={s.id} className="flex items-end gap-px" title={`Lô #${s.id}`}>
                <div
                  className="w-1.5 rounded-sm bg-signal-teal transition-all motion-reduce:transition-none"
                  style={{ height: `${8 + s.processHrs * 20}px` }}
                />
                {s.repairHrs > 0 && (
                  <div
                    className="w-1.5 rounded-sm bg-alert-coral transition-all motion-reduce:transition-none"
                    style={{ height: `${8 + s.repairHrs * 12}px` }}
                    title={`Sửa ${s.repairHrs.toFixed(1)}h`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* distribution legend */}
        <div className="grid grid-cols-1 gap-1.5 font-mono text-[10px] text-muted-foreground sm:grid-cols-3">
          <span>
            <span className="text-foreground">Xử lý</span> ~ Normal({NOMINAL_PT}h, ±10%)
          </span>
          <span>
            <span className="text-foreground">Hỏng máy</span> ~ Exponential(MTBF=
            {reliability.mtbf}h)
          </span>
          <span>
            <span className="text-foreground">Sửa máy</span> ~ Log-Normal(MTTR={MTTR}h)
          </span>
        </div>
      </div>
    </VizFrame>
  )
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone?: "teal" | "coral"
}) {
  const color =
    tone === "teal"
      ? "var(--color-signal-teal)"
      : tone === "coral"
        ? "var(--color-alert-coral)"
        : "var(--color-foreground)"
  return (
    <div className="rounded-md border border-border bg-card/40 px-2.5 py-1.5">
      <div className="font-mono text-[9px] uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="font-mono text-sm font-semibold" style={{ color }}>
        {value}
      </div>
    </div>
  )
}
