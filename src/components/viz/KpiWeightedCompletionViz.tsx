import { useState } from "react"
import { Flame, Sliders, ArrowRight, Activity, RotateCcw } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function KpiWeightedCompletionViz() {
  const [order, setOrder] = useState<"regular_first" | "hot_first">("hot_first")

  // Times
  const regDur = 20
  const hotDur = 30

  // Order A: Regular first
  const cRegA = regDur // 20
  const cHotA = regDur + hotDur // 50
  const costA = 10 * cRegA + 30 * cHotA // 10*20 + 30*50 = 200 + 1500 = 1700

  // Order B: Hot Lot first
  const cHotB = hotDur // 30
  const cRegB = hotDur + regDur // 50
  const costB = 30 * cHotB + 10 * cRegB // 30*30 + 10*50 = 900 + 500 = 1400

  const currentCost = order === "regular_first" ? costA : costB

  return (
    <VizFrame
      title="Cách Tính KPI 2: Tổng Thời Gian Hoàn Thành Có Trọng Số (Σ w_i C_i)"
      honestyLabel="Mô phỏng Gantt Chart tính Σ w_i C_i: Nhân trọng số ưu tiên w_i (Hot Lot=30 vs Regular=10) với mốc hoàn thành C_i"
      controls={
        <div className="flex w-full flex-wrap items-center justify-between gap-3 font-mono text-xs">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground font-bold">Đổi Thứ Tự Lập Lịch:</span>
            <Button
              size="sm"
              variant={order === "regular_first" ? "destructive" : "outline"}
              onClick={() => setOrder("regular_first")}
              className="gap-1 font-mono text-xs"
            >
              Thứ Tự A: Lô Tiêu Chuẩn Chạy Trước
            </Button>
            <Button
              size="sm"
              variant={order === "hot_first" ? "default" : "outline"}
              onClick={() => setOrder("hot_first")}
              className="gap-1 font-mono text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold"
            >
              <Flame className="h-3.5 w-3.5 fill-current" />
              Thứ Tự B (Ưu Tiên Hot Lot🔥 Chạy Trước)
            </Button>
          </div>
        </div>
      }
      textSummary={
        <span>
          Tổng chi phí trọng số: <strong className={order === "hot_first" ? "text-emerald-400" : "text-rose-400"}>{currentCost} điểm</strong> —{" "}
          {order === "hot_first" ? "Ưu tiên Hot Lot giúp giảm 300 điểm phạt!" : "Để Lô tiêu chuẩn chạy trước làm tăng 300 điểm phạt!"}
        </span>
      }
    >
      <div className="space-y-6">
        {/* STEP BY STEP FORMULA BREAKDOWN */}
        <div className={cn(
          "rounded-xl border p-4 font-mono text-xs space-y-2 transition-all",
          order === "hot_first" ? "border-emerald-500/50 bg-emerald-500/10" : "border-rose-500/50 bg-rose-500/10"
        )}>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="font-bold flex items-center gap-2 uppercase text-foreground">
              <Activity className="h-4 w-4 text-signal-teal" />
              Công thức tính toán từng bước trên Gantt Chart:
            </span>
            <span className="rounded bg-card border border-border px-3 py-1 text-xs font-black text-foreground">
              Σ (w_i × C_i) = {currentCost}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/60 text-[11px]">
            <div>
              • <strong>Lô Tiêu Chuẩn (w_reg = 10)</strong>: C = {order === "regular_first" ? cRegA : cRegB}m ➔ Chi phí = 10 × {order === "regular_first" ? cRegA : cRegB} = <strong>{10 * (order === "regular_first" ? cRegA : cRegB)}</strong>
            </div>
            <div>
              • <strong>Lô Khẩn HOT LOT🔥 (w_hot = 30)</strong>: C = {order === "regular_first" ? cHotA : cHotB}m ➔ Chi phí = 30 × {order === "regular_first" ? cHotA : cHotB} = <strong>{30 * (order === "regular_first" ? cHotA : cHotB)}</strong>
            </div>
          </div>
        </div>

        {/* GANTT CHART VISUALIZER */}
        <div className="relative rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-2xl space-y-4 overflow-x-auto">
          <div className="min-w-[600px] space-y-4">
            <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground border-b border-border pb-2">
              <span>t = 0 min</span>
              <span>t = 20 min</span>
              <span>t = 30 min</span>
              <span className="font-bold text-foreground">t = 50 min (Makespan C_max)</span>
            </div>

            {/* SINGLE MACHINE TRACK */}
            <div className="space-y-1.5 font-mono text-xs">
              <div className="text-[11px] font-bold text-amber-400">Trạm Máy Quang Khắc Litho</div>
              <div className="relative h-14 w-full bg-slate-950/80 dark:bg-slate-950 rounded-xl border border-border flex items-center p-1.5">
                {order === "regular_first" ? (
                  <>
                    {/* Regular First */}
                    <div
                      className="absolute h-10 rounded-lg bg-amber-500 text-amber-950 font-extrabold text-[11px] flex items-center justify-center shadow-md transition-all"
                      style={{ left: "0%", width: "40%" }}
                    >
                      Lô Tiêu Chuẩn (w=10, C=20m)
                    </div>
                    <div
                      className="absolute h-10 rounded-lg bg-rose-500 text-white font-extrabold text-[11px] flex items-center justify-center shadow-md transition-all border-2 border-white animate-pulse"
                      style={{ left: "40%", width: "60%" }}
                    >
                      HOT LOT-VIP🔥 (w=30, C=50m)
                    </div>
                  </>
                ) : (
                  <>
                    {/* Hot First */}
                    <div
                      className="absolute h-10 rounded-lg bg-rose-500 text-white font-extrabold text-[11px] flex items-center justify-center shadow-md transition-all border-2 border-white"
                      style={{ left: "0%", width: "60%" }}
                    >
                      HOT LOT-VIP🔥 (w=30, C=30m)
                    </div>
                    <div
                      className="absolute h-10 rounded-lg bg-amber-500 text-amber-950 font-extrabold text-[11px] flex items-center justify-center shadow-md transition-all"
                      style={{ left: "60%", width: "40%" }}
                    >
                      Lô Tiêu Chuẩn (w=10, C=50m)
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
