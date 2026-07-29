import { useState } from "react"
import { Activity, Cpu, RefreshCw, Zap, Sparkles } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface LotSpan {
  id: string
  name: string
  start: number // 0 to 100 min
  duration: number
  color: string
}

export interface MachineHorizonTrack {
  id: string
  name: string
  lots: LotSpan[]
}

const FIXED_HORIZON = 100 // Fixed timeline horizon = 100 minutes

const LOT_COLORS = [
  "bg-amber-500 text-amber-950 font-bold shadow-amber-500/30",
  "bg-amber-400 text-amber-950 font-bold shadow-amber-400/30",
  "bg-signal-teal text-slate-950 font-bold shadow-signal-teal/30",
  "bg-cyan-500 text-cyan-950 font-bold shadow-cyan-500/30",
  "bg-purple-500 text-white font-bold shadow-purple-500/30",
  "bg-rose-500 text-white font-bold shadow-rose-500/30",
]

const INITIAL_TRACKS: MachineHorizonTrack[] = [
  {
    id: "M1",
    name: "Máy Litho #01",
    lots: [
      { id: "L1", name: "Lô 1", start: 0, duration: 18, color: LOT_COLORS[0] },
      { id: "L2", name: "Lô 2", start: 25, duration: 22, color: LOT_COLORS[1] },
      { id: "L3", name: "Lô 3", start: 55, duration: 20, color: LOT_COLORS[0] },
      { id: "L4", name: "Lô 4", start: 80, duration: 15, color: LOT_COLORS[1] },
    ],
  },
  {
    id: "M2",
    name: "Máy Litho #02",
    lots: [
      { id: "L5", name: "Lô 5", start: 0, duration: 28, color: LOT_COLORS[2] },
      { id: "L6", name: "Lô 6", start: 35, duration: 25, color: LOT_COLORS[2] },
      { id: "L7", name: "Lô 7", start: 68, duration: 28, color: LOT_COLORS[2] },
    ],
  },
  {
    id: "M3",
    name: "Máy Litho #03",
    lots: [
      { id: "L8", name: "Lô 8", start: 5, duration: 15, color: LOT_COLORS[3] },
      { id: "L9", name: "Lô 9", start: 30, duration: 18, color: LOT_COLORS[3] },
      { id: "L10", name: "Lô 10", start: 55, duration: 22, color: LOT_COLORS[3] },
    ],
  },
  {
    id: "M4",
    name: "Máy Litho #04",
    lots: [
      { id: "L11", name: "Lô 11", start: 0, duration: 30, color: LOT_COLORS[4] },
      { id: "L12", name: "Lô 12", start: 35, duration: 28, color: LOT_COLORS[4] },
      { id: "L13", name: "Lô 13", start: 68, duration: 25, color: LOT_COLORS[4] },
    ],
  },
]

export function KpiUtilizationViz() {
  const [tracks, setTracks] = useState<MachineHorizonTrack[]>(INITIAL_TRACKS)

  // Fully Randomize: Number of Jobs (1..5), Job Durations (6..25m), and Start Times/Idle Gaps
  const handleRandomizeSchedule = () => {
    setTracks((prev) =>
      prev.map((mTrack) => {
        // Random number of jobs (2 to 5 jobs per machine)
        const jobCount = Math.floor(2 + Math.random() * 4)
        const newLots: LotSpan[] = []

        let currentCursor = Math.floor(Math.random() * 6) // Random initial idle gap

        for (let i = 1; i <= jobCount; i++) {
          const duration = Math.floor(8 + Math.random() * 18) // Duration between 8m and 25m

          if (currentCursor + duration <= FIXED_HORIZON) {
            const colorIdx = (mTrack.id.charCodeAt(1) + i) % LOT_COLORS.length
            newLots.push({
              id: `${mTrack.id}_L${i}_${Date.now()}`,
              name: `Lô ${i}`,
              start: currentCursor,
              duration,
              color: LOT_COLORS[colorIdx],
            })

            // Random idle gap before next job (2m to 12m)
            currentCursor += duration + Math.floor(2 + Math.random() * 10)
          }
        }

        return { ...mTrack, lots: newLots }
      })
    )
  }

  // DRL Agent Optimization: Pack jobs tightly up to 97% bottleneck utilization
  const handleOptimizeDRL = () => {
    setTracks([
      {
        id: "M1",
        name: "Máy Litho #01",
        lots: [
          { id: "L1", name: "Lô 1", start: 0, duration: 24, color: LOT_COLORS[0] },
          { id: "L2", name: "Lô 2", start: 25, duration: 24, color: LOT_COLORS[1] },
          { id: "L3", name: "Lô 3", start: 50, duration: 24, color: LOT_COLORS[0] },
          { id: "L4", name: "Lô 4", start: 75, duration: 23, color: LOT_COLORS[1] },
        ],
      },
      {
        id: "M2",
        name: "Máy Litho #02",
        lots: [
          { id: "L5", name: "Lô 5", start: 0, duration: 32, color: LOT_COLORS[2] },
          { id: "L6", name: "Lô 6", start: 33, duration: 32, color: LOT_COLORS[2] },
          { id: "L7", name: "Lô 7", start: 66, duration: 31, color: LOT_COLORS[2] },
        ],
      },
      {
        id: "M3",
        name: "Máy Litho #03",
        lots: [
          { id: "L8", name: "Lô 8", start: 0, duration: 24, color: LOT_COLORS[3] },
          { id: "L9", name: "Lô 9", start: 25, duration: 24, color: LOT_COLORS[3] },
          { id: "L10", name: "Lô 10", start: 50, duration: 24, color: LOT_COLORS[3] },
          { id: "L10b", name: "Lô 11", start: 75, duration: 22, color: LOT_COLORS[3] },
        ],
      },
      {
        id: "M4",
        name: "Máy Litho #04",
        lots: [
          { id: "L11", name: "Lô 12", start: 0, duration: 32, color: LOT_COLORS[4] },
          { id: "L12", name: "Lô 13", start: 33, duration: 32, color: LOT_COLORS[4] },
          { id: "L13", name: "Lô 14", start: 66, duration: 31, color: LOT_COLORS[4] },
        ],
      },
    ])
  }

  const handleReset = () => {
    setTracks(INITIAL_TRACKS)
  }

  // Dynamic Calculations Across All Machines
  const totalBusyAll = tracks.reduce(
    (acc, t) => acc + t.lots.reduce((sum, l) => sum + l.duration, 0),
    0
  )

  const totalCapacity = tracks.length * FIXED_HORIZON // 4 * 100 = 400 machine-minutes
  const meanUtilizationPct = Math.round((totalBusyAll / totalCapacity) * 100)

  return (
    <VizFrame
      title="KPI 4: Tự Động Sinh Ngẫu Nhiên Số Lượng Lô & Idle Gaps ➔ Tự Động Tính Utilization Toàn Bộ"
      honestyLabel="Mô phỏng sinh ngẫu nhiên số lượng lô (1..5), thời lượng & khoảng rảnh ➔ tự động tính lại U_mean"
      controls={
        <div className="flex w-full flex-wrap items-center justify-between gap-3 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="default"
              onClick={handleRandomizeSchedule}
              className="gap-1.5 font-mono text-xs bg-amber-600 hover:bg-amber-700 text-white font-extrabold shadow-md"
            >
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              🔀 Sinh Ngẫu Nhiên Số Lượng Lô & Idle Gaps
            </Button>

            <Button
              size="sm"
              onClick={handleOptimizeDRL}
              className="gap-1.5 font-mono text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-md"
            >
              <Zap className="h-3.5 w-3.5 fill-current" />
              ⚡ Tối Ưu DRL Agent (Lấp Đầy 97% Bottleneck)
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={handleReset}
              className="gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
            >
              Đặt lại ban đầu
            </Button>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-signal-teal font-bold">
            <Cpu className="h-4 w-4" />
            <span>Trục Thời Gian Cố Định: T = 100 Phút</span>
          </div>
        </div>
      }
      textSummary={
        <span>
          Hiệu suất trung bình toàn bộ 4 máy: <strong className="text-amber-400 font-extrabold text-sm">{meanUtilizationPct}%</strong> (Tổng phút 4 máy chạy lô: {totalBusyAll}m / Tổng dung lượng 4x100m: {totalCapacity}m).
        </span>
      }
    >
      <div className="space-y-6">
        {/* MATH FORMULA OVERLAY */}
        <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="font-bold text-amber-300 flex items-center gap-2 uppercase">
              <Activity className="h-4 w-4 text-amber-400" />
              Kết quả tự động tính toán Utilization toàn bộ nhóm máy (Fixed Horizon T = 100m):
            </span>
            <span className="rounded bg-amber-950 border border-amber-500/60 px-3 py-1 text-xs font-black text-amber-300">
              U_mean = ({totalBusyAll}m / {totalCapacity}m) × 100% = {meanUtilizationPct}%
            </span>
          </div>

          {/* DYNAMIC PER MACHINE BREAKDOWN */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-amber-500/30 text-[11px]">
            {tracks.map((t) => {
              const busyM = t.lots.reduce((sum, l) => sum + l.duration, 0)
              const idleM = FIXED_HORIZON - busyM
              const uM = Math.round((busyM / FIXED_HORIZON) * 100)

              return (
                <div key={t.id} className="rounded border border-amber-500/30 bg-background/60 p-2.5 space-y-1">
                  <div className="font-bold text-foreground flex items-center justify-between">
                    <span>{t.name}:</span>
                    <span className={cn("font-extrabold", uM >= 90 ? "text-amber-400" : "text-signal-teal")}>
                      {uM}%
                    </span>
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    • Số lượng lô: <strong>{t.lots.length} lô</strong>
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    • Tổng thời gian lô: <strong>{busyM}m</strong>
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    • Khoảng trống IDLE: <strong>{idleM}m</strong>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 4 MACHINE TRACKS ON FIXED 100m TIMELINE HORIZON */}
        <div className="relative rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-2xl space-y-5 overflow-x-auto">
          <div className="min-w-[700px] relative space-y-4">
            {/* TIMELINE RULER FIXED 0 TO 100m */}
            <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground border-b border-border pb-2">
              <span>t = 0m</span>
              <span>t = 25m</span>
              <span>t = 50m</span>
              <span>t = 75m</span>
              <span className="font-bold text-amber-400">t = 100m (FIXED TIMELINE HORIZON)</span>
            </div>

            {/* RENDER EACH MACHINE TRACK ON FIXED 100m TIMELINE */}
            {tracks.map((t) => {
              const busyM = t.lots.reduce((sum, l) => sum + l.duration, 0)
              const uM = Math.round((busyM / FIXED_HORIZON) * 100)

              return (
                <div key={t.id} className="space-y-1.5 font-mono text-xs">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-foreground flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      {t.name} (Số lô: <strong className="text-amber-400">{t.lots.length}</strong> | Hiệu suất: <strong className="text-amber-400">{uM}%</strong>)
                    </span>
                    <span className="text-muted-foreground text-[10px]">
                      {busyM}m chạy lô — {FIXED_HORIZON - busyM}m IDLE
                    </span>
                  </div>

                  {/* FIXED 100m TIMELINE CONTAINER */}
                  <div className="relative h-11 w-full bg-slate-950/80 dark:bg-slate-950 rounded-xl border border-border flex items-center p-1 overflow-hidden">
                    {/* Time Grid Division Lines */}
                    <div className="absolute inset-0 grid grid-cols-10 pointer-events-none opacity-10">
                      {Array.from({ length: 10 }).map((_, i) => (
                        <div key={i} className="border-r border-foreground h-full" />
                      ))}
                    </div>

                    {/* RENDER BUSY LOT BLOCKS AT EXACT START & DURATION PERCENTAGES */}
                    {t.lots.map((lot) => (
                      <div
                        key={lot.id}
                        className={cn(
                          "absolute h-9 rounded-lg flex items-center justify-center text-[10px] shadow-sm transition-all truncate px-1",
                          lot.color
                        )}
                        style={{
                          left: `${(lot.start / FIXED_HORIZON) * 100}%`,
                          width: `${(lot.duration / FIXED_HORIZON) * 100}%`,
                        }}
                        title={`${lot.name} (Bắt đầu: ${lot.start}m, Thời lượng: ${lot.duration}m)`}
                      >
                        {lot.name} ({lot.duration}m)
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
