import { useState } from "react"
import { Clock, Sliders, ArrowRight, CheckCircle2, Sparkles, Activity } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface JobItem {
  id: string
  name: string
  machineId: string
  startTime: number
  duration: number
  color: string
}

export function KpiMakespanViz() {
  const [job1Dur, setJob1Dur] = useState<number>(25)
  const [job2Dur, setJob2Dur] = useState<number>(30)
  const [job3Dur, setJob3Dur] = useState<number>(35)

  // Calculations
  const c1 = job1Dur
  const c2 = job1Dur + job2Dur
  const c3 = job3Dur

  const maxC = Math.max(c1, c2, c3)
  const makespanJob = c2 >= c3 ? "Lô 2 (Machine 1)" : "Lô 3 (Machine 2)"

  return (
    <VizFrame
      title="Cách Tính KPI 1: Makespan (C_max) — Thời Gian Hoàn Thành Toàn Bộ Kế Hoạch"
      honestyLabel="Mô phỏng Gantt Chart tính Makespan C_max = max(C_i) dựa trên mốc kết thúc của lô muộn nhất"
      controls={
        <div className="flex w-full flex-wrap items-center justify-between gap-3 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Lô 1 (M1):</span>
              <input
                type="range"
                min={15}
                max={40}
                value={job1Dur}
                onChange={(e) => setJob1Dur(Number(e.target.value))}
                className="w-24 accent-amber-400 cursor-pointer"
              />
              <span className="font-bold text-amber-400">{job1Dur}m</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Lô 2 (M1):</span>
              <input
                type="range"
                min={15}
                max={50}
                value={job2Dur}
                onChange={(e) => setJob2Dur(Number(e.target.value))}
                className="w-24 accent-amber-400 cursor-pointer"
              />
              <span className="font-bold text-amber-400">{job2Dur}m</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Lô 3 (M2):</span>
              <input
                type="range"
                min={20}
                max={80}
                value={job3Dur}
                onChange={(e) => setJob3Dur(Number(e.target.value))}
                className="w-24 accent-signal-teal cursor-pointer"
              />
              <span className="font-bold text-signal-teal">{job3Dur}m</span>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setJob1Dur(25)
              setJob2Dur(30)
              setJob3Dur(35)
            }}
            className="gap-1 font-mono text-xs"
          >
            Đặt lại mặc định
          </Button>
        </div>
      }
      textSummary={
        <span>
          Makespan đo mốc kết thúc muộn nhất: <strong>C_max = {maxC} phút</strong> (xác định bởi lô hoàn thành sau cùng: <strong>{makespanJob}</strong>).
        </span>
      }
    >
      <div className="space-y-6">
        {/* MATH FORMULA OVERLAY */}
        <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 space-y-2 font-mono text-xs">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="font-bold text-amber-300 flex items-center gap-2 uppercase">
              <Activity className="h-4 w-4 text-amber-400" />
              Công thức đo đạc trực quan trên Gantt Chart:
            </span>
            <span className="rounded bg-amber-950 border border-amber-500/60 px-2 py-0.5 text-[11px] font-extrabold text-amber-300">
              C_max = max&#123;C_1, C_2, C_3&#125; = {maxC} phút
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-amber-500/30 text-[11px]">
            <div>• Lô 1 kết thúc tại: <strong>C_1 = {c1}m</strong></div>
            <div>• Lô 2 kết thúc tại: <strong>C_2 = {c2}m</strong></div>
            <div>• Lô 3 kết thúc tại: <strong>C_3 = {c3}m</strong></div>
          </div>
        </div>

        {/* GANTT CHART VISUALIZER WITH MAKESPAN BRACKET */}
        <div className="relative rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-2xl space-y-4 overflow-x-auto">
          <div className="min-w-[650px] relative space-y-4">
            {/* TIMELINE RULER */}
            <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground border-b border-border pb-2">
              <span>t = 0 min (Bắt đầu)</span>
              <span>t = 50 min</span>
              <span className="font-bold text-amber-400">t = {maxC} min (MAKESPAN C_MAX)</span>
            </div>

            {/* MACHINE 1 TRACK */}
            <div className="space-y-1.5 font-mono text-xs">
              <div className="text-[11px] font-bold text-amber-400">Trạm Machine 1 (M1)</div>
              <div className="relative h-12 w-full bg-slate-950/80 dark:bg-slate-950 rounded-lg border border-border flex items-center p-1">
                {/* Job 1 */}
                <div
                  className="absolute h-9 rounded bg-amber-500 text-amber-950 font-extrabold text-[10px] flex items-center justify-center shadow-md transition-all"
                  style={{ left: "0%", width: `${(c1 / 100) * 100}%` }}
                >
                  Lô 1 (C1 = {c1}m)
                </div>

                {/* Job 2 */}
                <div
                  className={cn(
                    "absolute h-9 rounded text-slate-950 font-extrabold text-[10px] flex items-center justify-center shadow-md transition-all",
                    c2 >= c3 ? "bg-amber-400 ring-2 ring-amber-300 animate-pulse" : "bg-amber-400/80"
                  )}
                  style={{ left: `${(c1 / 100) * 100}%`, width: `${(job2Dur / 100) * 100}%` }}
                >
                  Lô 2 (C2 = {c2}m)
                </div>
              </div>
            </div>

            {/* MACHINE 2 TRACK */}
            <div className="space-y-1.5 font-mono text-xs">
              <div className="text-[11px] font-bold text-signal-teal">Trạm Machine 2 (M2)</div>
              <div className="relative h-12 w-full bg-slate-950/80 dark:bg-slate-950 rounded-lg border border-border flex items-center p-1">
                {/* Job 3 */}
                <div
                  className={cn(
                    "absolute h-9 rounded text-slate-950 font-extrabold text-[10px] flex items-center justify-center shadow-md transition-all",
                    c3 > c2 ? "bg-signal-teal ring-2 ring-signal-teal animate-pulse" : "bg-signal-teal/80"
                  )}
                  style={{ left: "0%", width: `${(c3 / 100) * 100}%` }}
                >
                  Lô 3 (C3 = {c3}m)
                </div>
              </div>
            </div>

            {/* MAKESPAN DYNAMIC VERTICAL BRACKET LINE */}
            <div
              className="absolute top-8 bottom-0 w-0.5 bg-amber-400 border-r-2 border-dashed border-amber-400 z-20 pointer-events-none transition-all duration-300"
              style={{ left: `${(maxC / 100) * 100}%` }}
            >
              <div className="absolute -top-3 -translate-x-1/2 rounded bg-amber-400 text-slate-950 font-mono text-[9px] font-black px-1.5 py-0.5 shadow-lg whitespace-nowrap">
                🚩 C_MAX = {maxC}m
              </div>
            </div>
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
