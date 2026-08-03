import { useEffect, useRef, useState } from "react"
import { Play, TriangleAlert } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { prefersReducedMotion } from "@/lib/rng"

const PENALTY_HEAVY = -100
const PENALTY_WARNING = -10
const R_MAX = 1.5
const P_MIN = -50

function penaltyAt(r: number): number {
  if (r > 1.0) return PENALTY_HEAVY * (r - 1.0)
  if (r > 0.8) return PENALTY_WARNING * (r - 0.8)
  return 0
}

// plot area
const X0 = 44
const X1 = 344
const Y0 = 20
const Y1 = 180

const xFor = (r: number) => X0 + (r / R_MAX) * (X1 - X0)
const yFor = (p: number) => Y0 + (-p / -P_MIN) * (Y1 - Y0)

const CURVE = (() => {
  const pts: string[] = []
  for (let i = 0; i <= 60; i++) {
    const r = (i / 60) * R_MAX
    pts.push(`${xFor(r).toFixed(1)},${yFor(penaltyAt(r)).toFixed(1)}`)
  }
  return `M ${pts.join(" L ")}`
})()

function zoneOf(r: number): { label: string; color: string } {
  if (r > 1.0) return { label: "VI PHẠM — wafer có thể hỏng", color: "var(--color-alert-coral)" }
  if (r > 0.8) return { label: "Cảnh báo — gần ngưỡng", color: "var(--color-signal-amber)" }
  return { label: "An toàn", color: "var(--color-signal-teal)" }
}

export function QtPenaltyCurveViz({ isVisible }: { isVisible?: boolean }) {
  const [ratio, setRatio] = useState(0.6)
  const reduce = prefersReducedMotion()
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (isVisible === false && rafRef.current) {
      cancelAnimationFrame(rafRef.current)
    }
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [isVisible])

  const play = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    if (reduce) {
      setRatio(1.3)
      return
    }
    const start = performance.now()
    const dur = 2000
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur)
      setRatio(t * R_MAX)
      if (t < 1) rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  const p = penaltyAt(ratio)
  const zone = zoneOf(ratio)

  return (
    <VizFrame
      title="Hình phạt vi phạm queue time theo tỷ lệ chờ"
      honestyLabel="Minh hoạ khái niệm — đường phạt ví dụ, hệ số tự chọn"
      controls={
        <>
          <span className="font-mono text-xs text-muted-foreground">Tỷ lệ chờ (t_wait / t_max):</span>
          <input
            type="range"
            min={0}
            max={150}
            value={Math.round(ratio * 100)}
            onChange={(e) => setRatio(Number(e.target.value) / 100)}
            className="w-40 cursor-pointer accent-signal-teal"
            aria-label="Tỷ lệ chờ queue time"
          />
          <span className="w-10 font-mono text-xs font-semibold text-foreground">{ratio.toFixed(2)}</span>
          <Button size="sm" variant="outline" className="ml-auto" onClick={play}>
            <Play className="h-4 w-4" />
            Chạy minh hoạ
          </Button>
        </>
      }
      textSummary={
        <span>
          qt_ratio = <span className="font-mono text-foreground">{ratio.toFixed(2)}</span> →{" "}
          <span className="font-semibold" style={{ color: zone.color }}>
            {zone.label}
          </span>
          . Hình phạt tức thời ={" "}
          <span className="font-mono font-semibold" style={{ color: p < 0 ? "var(--color-alert-coral)" : "var(--color-signal-teal)" }}>
            {p.toFixed(1)}
          </span>{" "}
          điểm.
        </span>
      }
    >
      <svg viewBox="0 0 360 200" className="w-full" role="img" aria-label="Đường cong hình phạt queue time">
        {/* warning + violation zone bands */}
        <rect x={xFor(0.8)} y={Y0} width={xFor(1.0) - xFor(0.8)} height={Y1 - Y0} fill="var(--color-signal-amber)" opacity="0.08" />
        <rect x={xFor(1.0)} y={Y0} width={X1 - xFor(1.0)} height={Y1 - Y0} fill="var(--color-alert-coral)" opacity="0.1" />

        {/* threshold lines */}
        <line x1={xFor(0.8)} y1={Y0} x2={xFor(0.8)} y2={Y1} stroke="var(--color-signal-amber)" strokeWidth="1" strokeDasharray="3 3" />
        <line x1={xFor(1.0)} y1={Y0} x2={xFor(1.0)} y2={Y1} stroke="var(--color-alert-coral)" strokeWidth="1" strokeDasharray="3 3" />
        <text x={xFor(0.8)} y={Y0 - 6} fontSize="8" textAnchor="middle" fill="var(--color-signal-amber)" className="font-mono">0.8</text>
        <text x={xFor(1.0)} y={Y0 - 6} fontSize="8" textAnchor="middle" fill="var(--color-alert-coral)" className="font-mono">1.0</text>

        {/* axes */}
        <line x1={X0} y1={Y0} x2={X0} y2={Y1} stroke="var(--color-border)" strokeWidth="1" />
        <line x1={X0} y1={Y1} x2={X1} y2={Y1} stroke="var(--color-border)" strokeWidth="1" />
        <text x={X0 - 6} y={Y0 + 3} fontSize="8" textAnchor="end" fill="var(--color-muted-foreground)" className="font-mono">0</text>
        <text x={X0 - 6} y={Y1} fontSize="8" textAnchor="end" fill="var(--color-muted-foreground)" className="font-mono">−50</text>
        <text x={(X0 + X1) / 2} y={Y1 + 15} fontSize="8" textAnchor="middle" fill="var(--color-muted-foreground)" className="font-mono">tỷ lệ chờ →</text>

        {/* penalty curve */}
        <path d={CURVE} fill="none" stroke="var(--color-foreground)" strokeWidth="1.5" opacity="0.7" />

        {/* current marker */}
        <line x1={xFor(ratio)} y1={Y0} x2={xFor(ratio)} y2={Y1} stroke={zone.color} strokeWidth="1" opacity="0.5" />
        <circle cx={xFor(ratio)} cy={yFor(p)} r="5" fill={zone.color}>
          {!reduce && <animate attributeName="r" values="5;7;5" dur="1.4s" repeatCount="indefinite" />}
        </circle>
      </svg>

      {ratio > 1.0 && (
        <div className="mt-2 flex items-center gap-2 rounded-md border border-alert-coral/40 bg-alert-coral/10 px-3 py-2 text-xs text-foreground/90">
          <TriangleAlert className="h-4 w-4 shrink-0 text-alert-coral" />
          Đã vượt ngưỡng queue time — mỗi bước vượt thêm bị phạt gấp bội, phản ánh thiệt hại thực tế khi wafer hỏng.
        </div>
      )}
    </VizFrame>
  )
}
