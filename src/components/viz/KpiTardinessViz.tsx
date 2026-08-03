import { useState } from "react"
import { AlertCircle, CheckCircle2, Flame, Sliders, Timer } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function KpiTardinessViz() {
  const [dueDate1, setDueDate1] = useState<number>(40)
  const [dueDate2, setDueDate2] = useState<number>(25)

  // Completion times
  const c1 = 30
  const c2 = 55

  // Weights
  const w1 = 10
  const w2 = 30 // Hot lot

  // Tardiness calculations: max(0, C_i - d_i)
  const t1 = Math.max(0, c1 - dueDate1)
  const t2 = Math.max(0, c2 - dueDate2)

  const weightedTardiness1 = w1 * t1
  const weightedTardiness2 = w2 * t2
  const totalWeightedTardiness = weightedTardiness1 + weightedTardiness2

  return (
    <VizFrame
      title="Cách Tính KPI 3: Độ Trễ Có Trọng Số (Σ w_i max{0, C_i - d_i})"
      honestyLabel="Mô phỏng Gantt Chart đo độ trễ: So sánh thời điểm hoàn thành C_i với Hạn chót Due Date d_i"
      controls={
        <div className="flex w-full flex-wrap items-center justify-between gap-3 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Hạn chót Lô 1 (d1):</span>
              <input
                type="range"
                min={20}
                max={50}
                value={dueDate1}
                onChange={(e) => setDueDate1(Number(e.target.value))}
                className="w-24 accent-amber-400 cursor-pointer"
              />
              <span className="font-bold text-amber-400">{dueDate1}m</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Hạn chót HOT LOT🔥 (d2):</span>
              <input
                type="range"
                min={20}
                max={60}
                value={dueDate2}
                onChange={(e) => setDueDate2(Number(e.target.value))}
                className="w-24 accent-rose-500 cursor-pointer"
              />
              <span className="font-bold text-rose-400">{dueDate2}m</span>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setDueDate1(40)
              setDueDate2(25)
            }}
            className="gap-1 font-mono text-xs"
          >
            Đặt lại mặc định
          </Button>
        </div>
      }
      textSummary={
        <span>
          Tổng độ trễ có trọng số: <strong className={totalWeightedTardiness > 0 ? "text-rose-400" : "text-emerald-400"}>{totalWeightedTardiness} điểm phạt</strong>.
        </span>
      }
    >
      <div className="space-y-6">
        {/* MATH FORMULA OVERLAY */}
        <div className="rounded-xl border border-rose-500/50 bg-rose-500/10 p-4 space-y-2 font-mono text-xs">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="font-bold text-rose-300 flex items-center gap-2 uppercase">
              <Timer className="h-4 w-4 text-rose-400" />
              Công thức tính toán từng bước trên Gantt Chart:
            </span>
            <span className="rounded bg-rose-950 border border-rose-500/60 px-2 py-0.5 text-[11px] font-extrabold text-rose-300">
              Phạt độ trễ = {totalWeightedTardiness} điểm
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-rose-500/30 text-[11px]">
            <div className="flex items-center justify-between">
              <span>Lô 1 (w=10, C1=30m, d1={dueDate1}m):</span>
              {t1 === 0 ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Đúng hạn (T1 = 0m)
                </span>
              ) : (
                <span className="text-rose-400 font-bold flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" /> Trễ {t1}m ➔ Phạt {weightedTardiness1}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between">
              <span>HOT LOT🔥 (w=30, C2=55m, d2={dueDate2}m):</span>
              {t2 === 0 ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Đúng hạn (T2 = 0m)
                </span>
              ) : (
                <span className="text-rose-400 font-bold flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" /> Trễ {t2}m ➔ Phạt {weightedTardiness2}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* GANTT CHART VISUALIZER WITH DUE DATE FLAGPOLES AND TARDINESS RED STRIPES */}
        <div className="relative rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-2xl space-y-4 overflow-x-auto">
          <div className="min-w-[650px] relative space-y-5">
            {/* TIMELINE RULER */}
            <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground border-b border-border pb-2">
              <span>t = 0 min</span>
              <span>t = 25 min</span>
              <span>t = 40 min</span>
              <span className="font-bold text-foreground">t = 60 min</span>
            </div>

            {/* MACHINE TRACK */}
            <div className="space-y-2 font-mono text-xs">
              <div className="text-[11px] font-bold text-foreground">Trạm Máy Quang Khắc Litho</div>
              <div className="relative h-14 w-full bg-slate-950/80 dark:bg-slate-950 rounded-xl border border-border flex items-center p-1.5">
                {/* Job 1 */}
                <div
                  className="absolute h-10 rounded-md bg-amber-500 text-amber-950 font-semibold text-[11px] flex items-center justify-center transition-all"
                  style={{ left: "0%", width: "50%" }}
                >
                  Lô 1 (C1 = 30m)
                </div>

                {/* Job 2 */}
                <div
                  className="absolute h-10 rounded-md bg-rose-500 text-white font-semibold text-[11px] flex items-center justify-center transition-all"
                  style={{ left: "50%", width: "41.6%" }}
                >
                  Hot Lot (C2 = 55m)
                </div>

                {/* OVERDUE RED STRIPE FOR JOB 1 IF TARDY */}
                {t1 > 0 && (
                  <div
                    className="absolute h-10 rounded-r-md bg-rose-500/20 border-y border-r-2 border-rose-500 flex items-center justify-center text-[9px] font-semibold text-rose-500"
                    style={{ left: `${(dueDate1 / 60) * 100}%`, width: `${(t1 / 60) * 100}%` }}
                  >
                    Trễ {t1}m
                  </div>
                )}

                {/* OVERDUE RED STRIPE FOR JOB 2 IF TARDY */}
                {t2 > 0 && (
                  <div
                    className="absolute h-10 rounded-r-md bg-rose-500/20 border-y border-r-2 border-rose-500 flex items-center justify-center text-[9px] font-semibold text-rose-500"
                    style={{ left: `${(dueDate2 / 60) * 100}%`, width: `${(t2 / 60) * 100}%` }}
                  >
                    Trễ {t2}m
                  </div>
                )}
              </div>
            </div>

            {/* DUE DATE FLAGPOLE 1 */}
            <div
              className="absolute top-8 bottom-0 w-0.5 bg-amber-400 border-r-2 border-dashed border-amber-400 z-20 pointer-events-none transition-all duration-300"
              style={{ left: `${(dueDate1 / 60) * 100}%` }}
            >
              <div className="absolute -top-3 -translate-x-1/2 rounded bg-amber-400 text-slate-950 font-mono text-[9px] font-medium px-1.5 py-0.5 whitespace-nowrap">
                Hạn Lô 1 (d1={dueDate1}m)
              </div>
            </div>

            {/* DUE DATE FLAGPOLE 2 */}
            <div
              className="absolute top-8 bottom-0 w-0.5 bg-rose-400 border-r-2 border-dashed border-rose-400 z-20 pointer-events-none transition-all duration-300"
              style={{ left: `${(dueDate2 / 60) * 100}%` }}
            >
              <div className="absolute -top-3 -translate-x-1/2 rounded bg-rose-500 text-white font-mono text-[9px] font-medium px-1.5 py-0.5 whitespace-nowrap">
                Hạn Hot Lot (d2={dueDate2}m)
              </div>
            </div>
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
