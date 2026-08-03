import { useState } from "react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"

/**
 * StateSpaceExplosionViz — pure-formula explorer showing why a Q-table's memory
 * requirement (states = M^N, states × actions × 8 bytes) explodes exponentially
 * with the number of state dimensions N, while a small neural net's parameter
 * count (fixed 40→64→64→4 architecture, matching p3-c1-m2's own numbers) grows
 * only linearly in N. Two log-scaled bars plus a 16GB RAM reference line make
 * the gap visually undeniable as the user drags the N slider.
 */

const ACTIONS = 4
const M_PRESETS = [2, 5, 10] as const
const RAM_BYTES = 16 * 1024 ** 3
const LOG_MIN = 3 // ~1 KB floor, purely for bar-height scaling
const LOG_MAX = 42 // just above the largest possible case (N=40, M=10)
const BAR_MAX_HEIGHT = 160

function dqnParamsFor(n: number): number {
  // Fixed architecture n → 64 → 64 → 4, same as established in p3-c1-m2.mdx.
  return 64 * n + 64 * 64 + 64 * ACTIONS
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes.toFixed(0)} B`
  const units = ["KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"]
  let v = bytes / 1024
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  if (v >= 1024) return `${v.toExponential(2)} ${units[units.length - 1]}`
  return `${v < 10 ? v.toFixed(2) : v.toFixed(1)} ${units[i]}`
}

function formatCount(n: number): string {
  if (n < 1e12) return Math.round(n).toLocaleString("vi-VN")
  return n.toExponential(3)
}

function formatRatio(r: number): string {
  if (r < 1000) return r.toFixed(1)
  if (r < 1e9) return Math.round(r).toLocaleString("vi-VN")
  return r.toExponential(2)
}

function barHeight(bytes: number): number {
  const log10 = Math.log10(Math.max(bytes, 1))
  const t = Math.min(1, Math.max(0, (log10 - LOG_MIN) / (LOG_MAX - LOG_MIN)))
  return t * BAR_MAX_HEIGHT
}

export function StateSpaceExplosionViz() {
  const [n, setN] = useState(40)
  const [m, setM] = useState<(typeof M_PRESETS)[number]>(2)

  const states = Math.pow(m, n)
  const qTableBytes = states * ACTIONS * 8
  const dqnParams = dqnParamsFor(n)
  const dqnBytes = dqnParams * 4
  const ratio = qTableBytes / RAM_BYTES

  const ramLineOffset = barHeight(RAM_BYTES)

  return (
    <VizFrame
      title="Bùng nổ không gian trạng thái: bảng Q so với mạng nơ-ron"
      honestyLabel="Ước tính lý thuyết (M^N và kiến trúc mạng cố định 2 lớp ẩn 64 nơ-ron) — không phải số đo thực nghiệm từ SMT2020"
      controls={
        <>
          <span className="font-mono text-xs text-muted-foreground">Số chiều trạng thái N:</span>
          <input
            type="range"
            min={1}
            max={40}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="w-40 cursor-pointer accent-signal-teal"
            aria-label="Số chiều trạng thái N"
          />
          <span className="w-8 font-mono text-xs font-semibold text-foreground">{n}</span>
          <span className="ml-2 font-mono text-xs text-muted-foreground">M:</span>
          {M_PRESETS.map((preset) => (
            <Button key={preset} size="sm" variant={preset === m ? "default" : "outline"} onClick={() => setM(preset)}>
              {preset}
            </Button>
          ))}
        </>
      }
      textSummary={
        <span>
          N={n} chiều, M={m} giá trị/chiều → số state ≈{" "}
          <span className="font-mono text-foreground">{formatCount(states)}</span> → bảng Q cần ≈{" "}
          <span className="font-mono text-foreground">{formatBytes(qTableBytes)}</span> (gấp ≈
          <span className="font-mono text-foreground">{formatRatio(ratio)}</span> lần RAM 16GB) · mạng nơ-ron 40→64→64→4
          chỉ cần ≈ <span className="font-mono text-foreground">{formatBytes(dqnBytes)}</span>
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="relative flex h-40 items-end gap-10 pl-2">
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-muted-foreground/50"
            style={{ bottom: `${ramLineOffset}px` }}
          >
            <span className="absolute -top-4 right-0 font-mono text-[9px] text-muted-foreground">RAM 16GB</span>
          </div>

          <div className="flex flex-col items-center gap-1">
            <span className="font-mono text-[10px] font-semibold text-alert-coral">{formatBytes(qTableBytes)}</span>
            <div className="flex h-40 w-16 flex-col justify-end">
              <div
                className="rounded-t-md bg-alert-coral/70 transition-[height]"
                style={{ height: `${barHeight(qTableBytes)}px` }}
              />
            </div>
            <span className="font-mono text-[10px] text-muted-foreground">Bảng Q (M^N × 4 × 8B)</span>
          </div>

          <div className="flex flex-col items-center gap-1">
            <span className="font-mono text-[10px] font-semibold text-signal-teal">{formatBytes(dqnBytes)}</span>
            <div className="flex h-40 w-16 flex-col justify-end">
              <div
                className="rounded-t-md bg-signal-teal/70 transition-[height]"
                style={{ height: `${barHeight(dqnBytes)}px` }}
              />
            </div>
            <span className="font-mono text-[10px] text-muted-foreground">Mạng nơ-ron (N→64→64→4)</span>
          </div>
        </div>

        <div className="rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-[11px] text-foreground">
          <p>
            Số state = M<sup>N</sup> = {m}<sup>{n}</sup> ≈ {formatCount(states)}
          </p>
          <p>
            Bảng Q = state × {ACTIONS} action × 8 byte ≈{" "}
            <span className="text-alert-coral">{formatBytes(qTableBytes)}</span>
          </p>
          <p>
            Mạng nơ-ron {n}→64→64→4 ≈ {dqnParams.toLocaleString("vi-VN")} tham số × 4 byte ≈{" "}
            <span className="text-signal-teal">{formatBytes(dqnBytes)}</span>
          </p>
        </div>
      </div>
    </VizFrame>
  )
}
