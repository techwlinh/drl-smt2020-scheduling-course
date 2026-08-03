import { useState } from "react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"

/**
 * FunctionApproximatorViz — illustrates the core idea behind neural-net
 * generalization: a Q-table only remembers the exact sample points it was
 * trained on, while a neural net fits a smooth curve through those SAME
 * samples and can answer for any point in between. Purely conceptual
 * (deterministic curve, no real SMT2020 data).
 */

type Mode = "table" | "nn"

// Deterministic "ground truth" Q*(state) used only to generate sample points.
function trueCurve(x: number): number {
  return 50 + 30 * Math.sin(x * Math.PI * 1.3) + 10 * Math.sin(x * 7)
}

const SAMPLE_XS = [0.05, 0.23, 0.41, 0.59, 0.77, 0.95]
const SAMPLE_YS = SAMPLE_XS.map(trueCurve)
const KNOWN_TOLERANCE = 0.035

const X0 = 44
const X1 = 344
const Y0 = 16
const Y1 = 176
const Q_MIN = 0
const Q_MAX = 100

const xFor = (x: number) => X0 + x * (X1 - X0)
const yFor = (q: number) => Y1 - ((q - Q_MIN) / (Q_MAX - Q_MIN)) * (Y1 - Y0)

function catmullRomAt(x: number): number {
  const n = SAMPLE_XS.length
  let i = 0
  while (i < n - 2 && x > SAMPLE_XS[i + 1]) i++
  const x1 = SAMPLE_XS[i]
  const x2 = SAMPLE_XS[i + 1]
  const t = (x - x1) / (x2 - x1)
  const p0 = SAMPLE_YS[Math.max(0, i - 1)]
  const p1 = SAMPLE_YS[i]
  const p2 = SAMPLE_YS[i + 1]
  const p3 = SAMPLE_YS[Math.min(n - 1, i + 2)]
  const t2 = t * t
  const t3 = t2 * t
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
}

const NN_PATH = (() => {
  const pts: string[] = []
  for (let i = 0; i <= 80; i++) {
    const x = SAMPLE_XS[0] + (i / 80) * (SAMPLE_XS[SAMPLE_XS.length - 1] - SAMPLE_XS[0])
    pts.push(`${xFor(x).toFixed(1)},${yFor(catmullRomAt(x)).toFixed(1)}`)
  }
  return `M ${pts.join(" L ")}`
})()

function qTableLookup(x: number): { known: boolean; value: number } {
  let nearestIdx = 0
  let nearestDist = Infinity
  SAMPLE_XS.forEach((sx, i) => {
    const d = Math.abs(sx - x)
    if (d < nearestDist) {
      nearestDist = d
      nearestIdx = i
    }
  })
  if (nearestDist <= KNOWN_TOLERANCE) return { known: true, value: SAMPLE_YS[nearestIdx] }
  return { known: false, value: 0 }
}

export function FunctionApproximatorViz() {
  const [mode, setMode] = useState<Mode>("table")
  const [queryX, setQueryX] = useState(0.5)

  const tableResult = qTableLookup(queryX)
  const nnValue = catmullRomAt(queryX)
  const markerX = xFor(queryX)
  const markerY = mode === "table" ? yFor(tableResult.known ? tableResult.value : 50) : yFor(nnValue)

  return (
    <VizFrame
      title="Tra bảng và khái quát hoá: minh hoạ trực quan"
      honestyLabel="Đường cong minh hoạ khái niệm — không phải dữ liệu SMT2020 thật"
      controls={
        <>
          <Button size="sm" variant={mode === "table" ? "default" : "outline"} onClick={() => setMode("table")}>
            Bảng Q (chỉ nhớ điểm)
          </Button>
          <Button size="sm" variant={mode === "nn" ? "default" : "outline"} onClick={() => setMode("nn")}>
            Mạng nơ-ron (khái quát hoá)
          </Button>
          <span className="ml-2 font-mono text-xs text-muted-foreground">Truy vấn tại state:</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(queryX * 100)}
            onChange={(e) => setQueryX(Number(e.target.value) / 100)}
            className="w-32 cursor-pointer accent-signal-teal"
            aria-label="Vị trí truy vấn trên trục trạng thái"
          />
          <span className="w-10 font-mono text-xs font-semibold text-foreground">{queryX.toFixed(2)}</span>
        </>
      }
      textSummary={
        mode === "table" ? (
          <span>
            Bảng Q tại state={queryX.toFixed(2)}:{" "}
            {tableResult.known ? (
              <span className="font-mono font-semibold text-signal-teal">Q ≈ {tableResult.value.toFixed(1)} (đã học)</span>
            ) : (
              <span className="font-mono font-semibold text-alert-coral">chưa từng thấy → Q = 0, chọn bừa</span>
            )}
          </span>
        ) : (
          <span>
            Mạng nơ-ron tại state={queryX.toFixed(2)}: <span className="font-mono font-semibold text-signal-teal">Q ≈ {nnValue.toFixed(1)} (nội suy)</span> — luôn có câu trả lời, kể cả ở những state chưa từng huấn luyện.
          </span>
        )
      }
    >
      <svg viewBox={`0 0 ${X1 + 20} ${Y1 + 20}`} className="w-full" role="img" aria-label="Đồ thị so sánh bảng Q và mạng nơ-ron">
        <line x1={X0} y1={Y1} x2={X1} y2={Y1} stroke="currentColor" strokeOpacity={0.25} />
        <line x1={X0} y1={Y0} x2={X0} y2={Y1} stroke="currentColor" strokeOpacity={0.25} />
        <text x={(X0 + X1) / 2} y={Y1 + 16} textAnchor="middle" className="fill-muted-foreground font-mono text-[9px]">
          state (trừu tượng)
        </text>
        <text x={X0 - 8} y={Y0 + 4} textAnchor="end" className="fill-muted-foreground font-mono text-[9px]">
          Q
        </text>

        {mode === "table" &&
          SAMPLE_XS.slice(0, -1).map((sx, i) => {
            const nx = SAMPLE_XS[i + 1]
            const midY = yFor((SAMPLE_YS[i] + SAMPLE_YS[i + 1]) / 2)
            return (
              <line
                key={`gap-${sx}`}
                x1={xFor(sx)}
                y1={midY}
                x2={xFor(nx)}
                y2={midY}
                stroke="var(--color-alert-coral)"
                strokeOpacity={0.35}
                strokeDasharray="3 4"
              />
            )
          })}

        {mode === "nn" && <path d={NN_PATH} fill="none" stroke="var(--color-signal-teal)" strokeWidth={2} />}

        {SAMPLE_XS.map((sx, i) => (
          <circle key={sx} cx={xFor(sx)} cy={yFor(SAMPLE_YS[i])} r={4} className="fill-foreground" />
        ))}

        <line x1={markerX} y1={Y0} x2={markerX} y2={Y1} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="2 3" />
        <circle
          cx={markerX}
          cy={markerY}
          r={5}
          fill={mode === "table" && !tableResult.known ? "var(--color-alert-coral)" : "var(--color-signal-teal)"}
        />
      </svg>
    </VizFrame>
  )
}
