import { useState } from "react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"

/**
 * DqnStabilityViz — illustrates why Experience Replay + Target Network make
 * DQN training stable. Three deterministic, illustrative loss-vs-step curves:
 * no stabilization (growing oscillation, divergence risk), replay only
 * (bounded oscillation — correlation broken but target still "moves"), and
 * replay + target network (smooth, monotonic decay — the real DQN recipe).
 * Purely conceptual — not a real training log.
 */

type Mode = "none" | "replay" | "full"

const STEP_MAX = 80
const LOSS_MAX = 100

const X0 = 44
const X1 = 344
const Y0 = 16
const Y1 = 176

const xFor = (step: number) => X0 + (step / STEP_MAX) * (X1 - X0)
const yFor = (loss: number) => Y1 - (clamp(loss, 0, LOSS_MAX) / LOSS_MAX) * (Y1 - Y0)

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

function lossNone(step: number): number {
  const base = 60 * Math.exp(-step / 40)
  const osc = (4 + step * 0.4) * Math.sin(step * 0.55)
  return clamp(base + osc, 0, LOSS_MAX)
}

function lossReplay(step: number): number {
  const base = 60 * Math.exp(-step / 40)
  const osc = 8 * Math.sin(step * 0.55)
  return clamp(base + osc, 0, LOSS_MAX)
}

function lossFull(step: number): number {
  return clamp(60 * Math.exp(-step / 28), 0, LOSS_MAX)
}

const LOSS_FN: Record<Mode, (step: number) => number> = {
  none: lossNone,
  replay: lossReplay,
  full: lossFull,
}

function pathFor(fn: (step: number) => number): string {
  const pts: string[] = []
  for (let i = 0; i <= 160; i++) {
    const step = (i / 160) * STEP_MAX
    pts.push(`${xFor(step).toFixed(1)},${yFor(fn(step)).toFixed(1)}`)
  }
  return `M ${pts.join(" L ")}`
}

const PATH_NONE = pathFor(lossNone)
const PATH_REPLAY = pathFor(lossReplay)
const PATH_FULL = pathFor(lossFull)

const MODE_META: Record<Mode, { label: string; color: string; summary: string }> = {
  none: {
    label: "Không kỹ thuật ổn định",
    color: "var(--color-alert-coral)",
    summary: "dao động ngày càng lớn — mục tiêu di động khiến loss có nguy cơ phân kỳ (diverge)",
  },
  replay: {
    label: "+ Experience Replay",
    color: "var(--color-signal-amber)",
    summary: "hết tương quan chuỗi nhờ lấy mẫu ngẫu nhiên, nhưng mục tiêu vẫn di động → còn dao động",
  },
  full: {
    label: "+ Target Network (DQN đầy đủ)",
    color: "var(--color-signal-teal)",
    summary: "mục tiêu đứng yên trong C bước → loss giảm mượt, ổn định",
  },
}

export function DqnStabilityViz() {
  const [mode, setMode] = useState<Mode>("full")
  const [step, setStep] = useState(40)

  const activeLoss = LOSS_FN[mode](step)
  const meta = MODE_META[mode]

  return (
    <VizFrame
      title="Vì sao Experience Replay + Target Network giúp DQN ổn định"
      honestyLabel="Đường cong minh hoạ khái niệm — không phải log huấn luyện thật"
      controls={
        <>
          {(["none", "replay", "full"] as Mode[]).map((m) => (
            <Button key={m} size="sm" variant={mode === m ? "default" : "outline"} onClick={() => setMode(m)}>
              {MODE_META[m].label}
            </Button>
          ))}
          <span className="ml-2 font-mono text-xs text-muted-foreground">Bước huấn luyện:</span>
          <input
            type="range"
            min={0}
            max={STEP_MAX}
            value={step}
            onChange={(e) => setStep(Number(e.target.value))}
            className="w-32 cursor-pointer accent-signal-teal"
            aria-label="Bước huấn luyện"
          />
          <span className="w-8 font-mono text-xs font-semibold text-foreground">{step}</span>
        </>
      }
      textSummary={
        <span>
          Tại bước {step}, loss ({meta.label}) ≈{" "}
          <span className="font-mono font-semibold" style={{ color: meta.color }}>
            {activeLoss.toFixed(1)}
          </span>{" "}
          — {meta.summary}.
        </span>
      }
    >
      <svg viewBox={`0 0 ${X1 + 20} ${Y1 + 20}`} className="w-full" role="img" aria-label="Đồ thị loss theo bước huấn luyện cho 3 mức độ ổn định">
        <line x1={X0} y1={Y1} x2={X1} y2={Y1} stroke="currentColor" strokeOpacity={0.25} />
        <line x1={X0} y1={Y0} x2={X0} y2={Y1} stroke="currentColor" strokeOpacity={0.25} />
        <text x={(X0 + X1) / 2} y={Y1 + 16} textAnchor="middle" className="fill-muted-foreground font-mono text-[9px]">
          bước huấn luyện
        </text>
        <text x={X0 - 8} y={Y0 + 4} textAnchor="end" className="fill-muted-foreground font-mono text-[9px]">
          loss
        </text>

        <path d={PATH_NONE} fill="none" stroke="var(--color-alert-coral)" strokeWidth={mode === "none" ? 2.5 : 1.25} opacity={mode === "none" ? 1 : 0.3} />
        <path d={PATH_REPLAY} fill="none" stroke="var(--color-signal-amber)" strokeWidth={mode === "replay" ? 2.5 : 1.25} opacity={mode === "replay" ? 1 : 0.3} />
        <path d={PATH_FULL} fill="none" stroke="var(--color-signal-teal)" strokeWidth={mode === "full" ? 2.5 : 1.25} opacity={mode === "full" ? 1 : 0.3} />

        <line x1={xFor(step)} y1={Y0} x2={xFor(step)} y2={Y1} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="2 3" />
        <circle cx={xFor(step)} cy={yFor(activeLoss)} r={5} fill={meta.color} />
      </svg>
    </VizFrame>
  )
}
