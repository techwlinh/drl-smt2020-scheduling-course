import { useState, useEffect } from "react"
import {
  AlertTriangle,
  Flame,
  Wrench,
  Zap,
  PlusCircle,
  Clock,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
  XCircle,
  Timer,
  ArrowRightLeft,
  MoveRight,
} from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type DynamicTabKey = "newjob" | "breakdown" | "maintenance" | "hotlot" | "variation"

interface ScheduledJob {
  id: string
  lotName: string
  machineId: string
  startTime: number
  duration: number
  color: string
  isHot?: boolean
  isDisrupted?: boolean
  isNew?: boolean
  isBreakdownBlock?: boolean
}

const BASE_SCHEDULE: ScheduledJob[] = [
  { id: "J1", lotName: "Lot-A1 (Layer 1)", machineId: "M_LITHO_01", startTime: 0, duration: 25, color: "bg-amber-500 text-amber-950 font-bold" },
  { id: "J2", lotName: "Lot-B2 (Layer 3)", machineId: "M_LITHO_01", startTime: 25, duration: 30, color: "bg-amber-400 text-amber-950 font-bold" },
  { id: "J3", lotName: "Lot-C3 (Layer 1)", machineId: "M_LITHO_02", startTime: 0, duration: 28, color: "bg-signal-teal text-slate-950 font-bold" },
  { id: "J4", lotName: "Lot-D4 (Layer 5)", machineId: "M_LITHO_02", startTime: 28, duration: 24, color: "bg-signal-teal/80 text-slate-950 font-bold" },
  { id: "J5", lotName: "Lot-E5 (Layer 2)", machineId: "M_ETCH_01", startTime: 0, duration: 22, color: "bg-cyan-500 text-cyan-950 font-bold" },
  { id: "J6", lotName: "Lot-F6 (Layer 4)", machineId: "M_ETCH_01", startTime: 22, duration: 26, color: "bg-cyan-400 text-cyan-950 font-bold" },
]

export function DynamicEventsViz() {
  const [activeTab, setActiveTab] = useState<DynamicTabKey>("newjob")
  const [schedule, setSchedule] = useState<ScheduledJob[]>(BASE_SCHEDULE)

  // Tab 1 (Insert Job) States
  const [targetMachine, setTargetMachine] = useState<string>("M_LITHO_01")
  const [insertTime, setInsertTime] = useState<number>(10)
  const [insertDuration, setInsertDuration] = useState<number>(15)

  // Tab 2 (Breakdown) States
  const [breakdownMachine, setBreakdownMachine] = useState<string>("M_LITHO_01")
  const [breakdownTime, setBreakdownTime] = useState<number>(15)
  const [breakdownDuration, setBreakdownDuration] = useState<number>(30)

  const [statusLog, setStatusLog] = useState<string>(
    "Chọn một Tab biến động bên dưới và tùy chỉnh thông số để quan sát sự thay đổi trên sơ đồ tiến độ Gantt."
  )

  const handleReset = () => {
    setSchedule(BASE_SCHEDULE)
    setStatusLog("Đã đặt lại lịch trình gốc ban đầu.")
  }

  // Effect to reset schedule state when switching tabs
  useEffect(() => {
    setSchedule(BASE_SCHEDULE)
    if (activeTab === "newjob") {
      setStatusLog("Tab 1: Chèn Lô Mới Vào Vị Trí Bất Kỳ — Chọn mốc thời gian t để tự động đẩy lùi các lô phía sau.")
    } else if (activeTab === "breakdown") {
      setStatusLog("Tab 2: Mô Phỏng Sự Cố Máy Hỏng — Chọn máy hỏng & thời điểm t để lùi lịch trình phía sau.")
    } else if (activeTab === "maintenance") {
      setStatusLog("Tab 3: Mô phỏng lịch ngưng máy bảo trì và tráng keo mới.")
    } else if (activeTab === "hotlot") {
      setStatusLog("Tab 4: Mô phỏng đơn hàng khẩn VIP Hot Lot chen ngang hàng chờ.")
    } else if (activeTab === "variation") {
      setStatusLog("Tab 5: Mô phỏng dao động thời gian gia công thực tế (+/- 15%) và rework.")
    }
  }, [activeTab])

  // TAB 1: Arbitrary Position Job Insertion with Ripple Effect
  const handleArbitraryInsert = () => {
    const newLotId = `LOT_NEW_${Math.floor(100 + Math.random() * 900)}`
    const newJob: ScheduledJob = {
      id: newLotId,
      lotName: `✨ ${newLotId} (Mới)`,
      machineId: targetMachine,
      startTime: insertTime,
      duration: insertDuration,
      color: "bg-purple-500 text-white font-extrabold shadow-purple-500/60 ring-2 ring-purple-300 animate-pulse",
      isNew: true,
    }

    setSchedule((prev) => {
      const updatedJobs = prev.map((job) => {
        if (job.machineId === targetMachine && job.startTime >= insertTime) {
          return {
            ...job,
            startTime: job.startTime + insertDuration,
            isDisrupted: true,
          }
        }
        return job
      })
      return [...updatedJobs, newJob].sort((a, b) => a.startTime - b.startTime)
    })

    setStatusLog(
      `📥 [Chèn Lô Mới Thành Công]: Đã chèn \`${newJob.lotName}\` (${insertDuration}m) vào \`${targetMachine}\` tại t=${insertTime}m. Các lô phía sau tự động bị đẩy lùi sang phải +${insertDuration} phút!`
    )
  }

  // TAB 2: Arbitrary Machine Breakdown with Downstream Shifting
  const handleArbitraryBreakdown = () => {
    const breakdownId = `BREAKDOWN_${Date.now()}`
    const breakdownBlock: ScheduledJob = {
      id: breakdownId,
      lotName: `💥 MÁY HỎNG (DỪNG ${breakdownDuration}M)`,
      machineId: breakdownMachine,
      startTime: breakdownTime,
      duration: breakdownDuration,
      color: "bg-rose-600 text-white font-black shadow-rose-600/70 border-2 border-white ring-2 ring-rose-400 animate-pulse",
      isDisrupted: true,
      isBreakdownBlock: true,
    }

    setSchedule((prev) => {
      // Push all jobs on breakdownMachine starting at or after breakdownTime by breakdownDuration
      const updatedJobs = prev.map((job) => {
        if (job.machineId === breakdownMachine && job.startTime >= breakdownTime && !job.isBreakdownBlock) {
          return {
            ...job,
            startTime: job.startTime + breakdownDuration,
            isDisrupted: true,
          }
        }
        return job
      })
      return [...updatedJobs, breakdownBlock].sort((a, b) => a.startTime - b.startTime)
    })

    setStatusLog(
      `💥 [Máy Hỏng Đột Xuất]: Trạm \`${breakdownMachine}\` bị hỏng đột xuất tại mốc t=${breakdownTime}m (sửa chữa ${breakdownDuration}m). Toàn bộ các lô xếp phía sau bị tự động đẩy lùi lỡ dở +${breakdownDuration} phút!`
    )
  }

  // TAB 3: Maintenance
  const handleSimulateMaintenance = () => {
    setSchedule((prev) =>
      prev.map((j) => {
        if (j.machineId === "M_ETCH_01" && j.startTime >= 22) {
          return {
            ...j,
            startTime: j.startTime + 18,
            isDisrupted: true,
          }
        }
        return j
      })
    )
    setStatusLog(
      "🛠️ [Maintenance Window]: Máy M_ETCH_01 tạm dừng 18 phút để lau rửa bồn axit và căn chỉnh ống kính. Lịch trình tự động dịch chuyển mượt mà."
    )
  }

  // TAB 4: Hot Lot Preemption
  const handleSimulateHotLot = () => {
    const hotJob: ScheduledJob = {
      id: `HOT_${Date.now()}`,
      lotName: "HOT LOT-VIP🔥",
      machineId: "M_LITHO_02",
      startTime: 12,
      duration: 20,
      color: "bg-rose-500 text-white font-extrabold shadow-rose-500/60 ring-2 ring-rose-300 animate-pulse",
      isHot: true,
    }

    setSchedule((prev) => [hotJob, ...prev])
    setStatusLog(
      "🔥 [Hot Lot Preemption]: Lô khẩn cấp VIP Hot Lot xuất hiện và được chen ngang ưu tiên tại trạm máy rảnh rỗi!"
    )
  }

  // TAB 5: Process Variation & Rework
  const handleSimulateVariation = () => {
    setSchedule((prev) =>
      prev.map((j) => {
        const delta = Math.floor(Math.random() * 10) - 5
        return {
          ...j,
          duration: Math.max(15, j.duration + delta),
        }
      })
    )
    setStatusLog(
      "⏱️ [Process Variation]: Dao động thời gian gia công thực tế do độ ẩm/nhiệt độ phòng sạch thay đổi. Thời gian gia công tăng giảm +/- 5 phút."
    )
  }

  return (
    <VizFrame
      title="Mô Phỏng Lập Lịch Động: Chèn Lô & Sự Cố Máy Hỏng Đột Xuất Đẩy Lùi Lịch Trình"
      honestyLabel="Mô phỏng 100% linh hoạt: Tùy chỉnh vị trí chèn lô & máy hỏng để tự kéo lùi tiến độ"
      controls={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-signal-teal font-bold">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Mô hình Lập lịch Động Thời gian thực (Dynamic Event-Driven Rescheduling)</span>
          </div>

          <Button
            size="sm"
            variant="ghost"
            onClick={handleReset}
            className="gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại lịch gốc
          </Button>
        </div>
      }
      textSummary={
        <span>
          Đang xem Tab: <strong className="text-signal-teal">{activeTab.toUpperCase()}</strong>.
        </span>
      }
    >
      <div className="space-y-6">
        {/* 5 DEDICATED TABS HEADER NAVIGATION */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-border/80 scrollbar-none">
          <button
            onClick={() => setActiveTab("newjob")}
            className={cn(
              "flex items-center gap-2 rounded-t-lg px-3.5 py-2.5 font-mono text-xs font-bold transition-all border-b-2 shrink-0",
              activeTab === "newjob"
                ? "border-purple-500 text-purple-400 bg-purple-500/10 shadow-sm"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
            )}
          >
            <PlusCircle className="h-4 w-4 text-purple-400" />
            1. Chèn Lô Mới Vị Trí Bất Kỳ
          </button>

          <button
            onClick={() => setActiveTab("breakdown")}
            className={cn(
              "flex items-center gap-2 rounded-t-lg px-3.5 py-2.5 font-mono text-xs font-bold transition-all border-b-2 shrink-0",
              activeTab === "breakdown"
                ? "border-rose-500 text-rose-400 bg-rose-500/10 shadow-sm"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
            )}
          >
            <AlertTriangle className="h-4 w-4 text-rose-400" />
            2. Sự Cố Máy Hỏng Đột Xuất
          </button>

          <button
            onClick={() => setActiveTab("maintenance")}
            className={cn(
              "flex items-center gap-2 rounded-t-lg px-3.5 py-2.5 font-mono text-xs font-bold transition-all border-b-2 shrink-0",
              activeTab === "maintenance"
                ? "border-amber-500 text-amber-400 bg-amber-500/10 shadow-sm"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
            )}
          >
            <Wrench className="h-4 w-4 text-amber-400" />
            3. Bảo Trì Máy & Mask
          </button>

          <button
            onClick={() => setActiveTab("hotlot")}
            className={cn(
              "flex items-center gap-2 rounded-t-lg px-3.5 py-2.5 font-mono text-xs font-bold transition-all border-b-2 shrink-0",
              activeTab === "hotlot"
                ? "border-rose-500 text-rose-400 bg-rose-500/10 shadow-sm"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
            )}
          >
            <Flame className="h-4 w-4 text-rose-400 fill-current" />
            4. Lô Khẩn HOT LOT
          </button>

          <button
            onClick={() => setActiveTab("variation")}
            className={cn(
              "flex items-center gap-2 rounded-t-lg px-3.5 py-2.5 font-mono text-xs font-bold transition-all border-b-2 shrink-0",
              activeTab === "variation"
                ? "border-emerald-500 text-emerald-400 bg-emerald-500/10 shadow-sm"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
            )}
          >
            <Timer className="h-4 w-4 text-emerald-400" />
            5. Dao Động Thời Gian & Rework
          </button>
        </div>

        {/* TAB 1: ARBITRARY JOB INSERTION */}
        {activeTab === "newjob" && (
          <div className="rounded-xl border border-purple-500/50 bg-purple-500/10 p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <h4 className="font-mono text-xs font-bold text-purple-300 flex items-center gap-2 uppercase">
                <PlusCircle className="h-4 w-4 text-purple-400" />
                Chèn Lô Hàng Mới Vào Vị Trí Bất Kỳ (Arbitrary Slot Job Insertion)
              </h4>
              <p className="text-xs text-foreground/90 font-sans leading-relaxed">
                Tùy chọn trạm máy và thời điểm <strong className="text-purple-400 font-mono">t</strong> để chèn lô mới. Khi chèn, <strong>toàn bộ các lô hàng xếp phía sau trạm đó sẽ tự động bị đẩy lùi sang phải</strong> theo thời lượng của lô mới!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end pt-2 border-t border-purple-500/30 font-mono text-xs">
              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground font-bold uppercase">
                  1. Chọn Trạm Máy:
                </label>
                <select
                  value={targetMachine}
                  onChange={(e) => setTargetMachine(e.target.value)}
                  className="w-full rounded border border-border bg-background px-3 py-1.5 font-mono text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-purple-400"
                >
                  <option value="M_LITHO_01">M_LITHO_01 (Quang khắc #1)</option>
                  <option value="M_LITHO_02">M_LITHO_02 (Quang khắc #2)</option>
                  <option value="M_ETCH_01">M_ETCH_01 (Khắc khô Etch)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground font-bold uppercase">
                  2. Mốc Thời Điểm (t):
                </label>
                <select
                  value={insertTime}
                  onChange={(e) => setInsertTime(Number(e.target.value))}
                  className="w-full rounded border border-border bg-background px-3 py-1.5 font-mono text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-purple-400"
                >
                  <option value={0}>t = 0 min (Bắt đầu dây chuyền)</option>
                  <option value={10}>t = 10 min (Ở giữa Lô A1)</option>
                  <option value={25}>t = 25 min (Chèn trước Lô B2)</option>
                  <option value={40}>t = 40 min (Ở giữa Lô B2)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground font-bold uppercase">
                  3. Thời Lượng Lô (Phút):
                </label>
                <select
                  value={insertDuration}
                  onChange={(e) => setInsertDuration(Number(e.target.value))}
                  className="w-full rounded border border-border bg-background px-3 py-1.5 font-mono text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-purple-400"
                >
                  <option value={10}>10 phút</option>
                  <option value={15}>15 phút</option>
                  <option value={20}>20 phút</option>
                  <option value={30}>30 phút</option>
                </select>
              </div>

              <Button
                onClick={handleArbitraryInsert}
                className="w-full gap-1.5 font-mono text-xs bg-purple-600 hover:bg-purple-700 text-white font-extrabold shadow-lg shadow-purple-500/20"
              >
                <PlusCircle className="h-4 w-4" />
                Chèn Lô & Đẩy Lùi Lịch
              </Button>
            </div>
          </div>
        )}

        {/* TAB 2: ARBITRARY MACHINE BREAKDOWN */}
        {activeTab === "breakdown" && (
          <div className="rounded-xl border border-rose-500/50 bg-rose-500/10 p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <h4 className="font-mono text-xs font-bold text-rose-300 flex items-center gap-2 uppercase">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                Sự Cố Máy Hỏng Hóc Đột Xuất (Arbitrary Machine Breakdown)
              </h4>
              <p className="text-xs text-foreground/90 font-sans leading-relaxed">
                Tùy chọn máy hỏng, thời điểm xảy ra sự cố <strong className="text-rose-400 font-mono">t</strong> và thời gian sửa chữa. Khi máy bị hỏng, <strong>toàn bộ các lô hàng xếp phía sau máy đó sẽ bị đẩy lùi sang phải qua khoảng thời gian sửa máy</strong>!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end pt-2 border-t border-rose-500/30 font-mono text-xs">
              {/* Select Machine */}
              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground font-bold uppercase">
                  1. Chọn Máy Bị Hỏng:
                </label>
                <select
                  value={breakdownMachine}
                  onChange={(e) => setBreakdownMachine(e.target.value)}
                  className="w-full rounded border border-border bg-background px-3 py-1.5 font-mono text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-rose-400"
                >
                  <option value="M_LITHO_01">M_LITHO_01 (Quang khắc #1)</option>
                  <option value="M_LITHO_02">M_LITHO_02 (Quang khắc #2)</option>
                  <option value="M_ETCH_01">M_ETCH_01 (Khắc khô Etch)</option>
                </select>
              </div>

              {/* Select Breakdown Time */}
              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground font-bold uppercase">
                  2. Thời Điểm Hỏng (t):
                </label>
                <select
                  value={breakdownTime}
                  onChange={(e) => setBreakdownTime(Number(e.target.value))}
                  className="w-full rounded border border-border bg-background px-3 py-1.5 font-mono text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-rose-400"
                >
                  <option value={10}>t = 10 min (Khi đang làm Lô 1)</option>
                  <option value={20}>t = 20 min (Cuối Lô 1)</option>
                  <option value={30}>t = 30 min (Khi đang làm Lô 2)</option>
                </select>
              </div>

              {/* Select Repair Duration */}
              <div className="space-y-1">
                <label className="text-[10px] text-muted-foreground font-bold uppercase">
                  3. Thời Gian Sửa Khắc Phục:
                </label>
                <select
                  value={breakdownDuration}
                  onChange={(e) => setBreakdownDuration(Number(e.target.value))}
                  className="w-full rounded border border-border bg-background px-3 py-1.5 font-mono text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-rose-400"
                >
                  <option value={20}>20 phút</option>
                  <option value={30}>30 phút</option>
                  <option value={40}>40 phút</option>
                  <option value={50}>50 phút</option>
                </select>
              </div>

              {/* Action Button */}
              <Button
                variant="destructive"
                onClick={handleArbitraryBreakdown}
                className="w-full gap-1.5 font-mono text-xs font-extrabold shadow-lg shadow-rose-600/30"
              >
                <AlertTriangle className="h-4 w-4" />
                Tạo Sự Cố Máy Hỏng 💥
              </Button>
            </div>
          </div>
        )}

        {/* OTHER TABS */}
        {activeTab === "maintenance" && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h4 className="font-mono text-xs font-bold text-amber-300 flex items-center gap-2 uppercase">
                  <Wrench className="h-4 w-4 text-amber-400" />
                  Yếu Tố 3: Lịch Bảo Trì Máy & Swapping Photomask
                </h4>
                <p className="text-xs text-foreground/90 mt-1 font-sans">
                  Máy móc phải tạm dừng định kỳ để lau vệ sinh bồn axit và thay mặt nạ khắc Photomask. Nhấn nút để mô phỏng khoảng dừng bảo trì:
                </p>
              </div>

              <Button
                size="sm"
                onClick={handleSimulateMaintenance}
                className="gap-1.5 font-mono text-xs bg-amber-600 hover:bg-amber-700 text-slate-950 font-bold shrink-0"
              >
                <Wrench className="h-3.5 w-3.5" />
                Mô Phỏng Lịch Bảo Trì 🛠️
              </Button>
            </div>
          </div>
        )}

        {activeTab === "hotlot" && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h4 className="font-mono text-xs font-bold text-rose-300 flex items-center gap-2 uppercase">
                  <Flame className="h-4 w-4 text-rose-400 fill-current" />
                  Yếu Tố 4: Lô Khẩn Chen Ngang (Hot Lot Preemption)
                </h4>
                <p className="text-xs text-foreground/90 mt-1 font-sans">
                  Đơn hàng VIP khẩn cấp (HOT LOT 🔥) xuất hiện bất ngờ với độ ưu tiên tuyệt đối. Nhấn nút để xem quy tắc ưu tiên chen ngang:
                </p>
              </div>

              <Button
                size="sm"
                onClick={handleSimulateHotLot}
                className="gap-1.5 font-mono text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold shrink-0"
              >
                <Flame className="h-3.5 w-3.5 fill-current" />
                Mô Phỏng Lô Khẩn HOT LOT 🔥
              </Button>
            </div>
          </div>
        )}

        {activeTab === "variation" && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h4 className="font-mono text-xs font-bold text-emerald-300 flex items-center gap-2 uppercase">
                  <Timer className="h-4 w-4 text-emerald-400" />
                  Yếu Tố 5: Dao Động Thời Gian Gia Công & Wafer Rework
                </h4>
                <p className="text-xs text-foreground/90 mt-1 font-sans">
                  Thời gian gia công thực tế luôn biến động (+/- 15%) do độ ẩm phòng sạch hoặc lô wafer bị lỗi phải chạy lại. Nhấn nút để thử nghiệm dao động:
                </p>
              </div>

              <Button
                size="sm"
                onClick={handleSimulateVariation}
                className="gap-1.5 font-mono text-xs bg-emerald-600 hover:bg-emerald-700 text-slate-950 font-bold shrink-0"
              >
                <Timer className="h-3.5 w-3.5" />
                Mô Phỏng Dao Động Thời Gian ⏱️
              </Button>
            </div>
          </div>
        )}

        {/* DYNAMIC SCHEDULING GANTT TIMELINE */}
        <div className="relative rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-foreground uppercase tracking-wider">
              <Clock className="h-4 w-4 text-signal-teal" />
              Sơ Đồ Tiến Độ Lập Lịch Động (Dynamic Gantt Chart Timeline)
            </div>
            <div className="flex items-center gap-3 font-mono text-[10px] text-muted-foreground">
              <span>Trục thời gian: 0 ➔ 160 phút</span>
            </div>
          </div>

          {/* GANTT BARS PER MACHINE */}
          <div className="space-y-3 font-mono text-xs bg-slate-950/80 dark:bg-slate-950 p-4 rounded-xl border border-border">
            {["M_LITHO_01", "M_LITHO_02", "M_ETCH_01"].map((mId) => {
              const machineJobs = schedule.filter((j) => j.machineId === mId)

              return (
                <div key={mId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-amber-400 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      {mId} {mId === "M_LITHO_01" ? "(Quang Khắc Bottleneck)" : ""}
                    </span>
                    <span className="text-muted-foreground text-[10px]">
                      {machineJobs.length} Khối đã xếp lịch
                    </span>
                  </div>

                  {/* TIMELINE CONTAINER */}
                  <div className="relative h-10 w-full bg-background/60 rounded-lg border border-border/80 overflow-hidden flex items-center">
                    {/* Time grid ticks */}
                    <div className="absolute inset-0 grid grid-cols-10 pointer-events-none opacity-10">
                      {Array.from({ length: 10 }).map((_, i) => (
                        <div key={i} className="border-r border-foreground h-full" />
                      ))}
                    </div>

                    {/* RENDER JOBS ON MACHINE */}
                    {machineJobs.map((job) => (
                      <div
                        key={job.id}
                        className={cn(
                          "absolute h-7 rounded flex items-center justify-center text-[10px] px-2 shadow-md transition-all duration-300 truncate",
                          job.color,
                          job.isDisrupted && "ring-2 ring-rose-500 animate-pulse"
                        )}
                        style={{
                          left: `${(job.startTime / 160) * 100}%`,
                          width: `${(job.duration / 160) * 100}%`,
                        }}
                        title={`${job.lotName} (Start: ${job.startTime}m, Duration: ${job.duration}m)`}
                      >
                        {job.lotName}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          {/* DYNAMIC LOG SUMMARY */}
          <div className="rounded-lg border border-border bg-muted/30 p-3 font-mono text-xs leading-relaxed text-foreground/90">
            {statusLog}
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
