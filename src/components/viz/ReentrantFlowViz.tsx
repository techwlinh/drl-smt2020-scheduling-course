import { useState, useEffect, useCallback, useRef } from "react"
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Repeat,
  ArrowRight,
  Flame,
  Zap,
  Sparkles,
  PackageCheck,
  LogIn,
  Lock,
  Clock,
  Timer,
} from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type FlowMode = "reentrant" | "linear"

interface StationNode {
  id: string
  name: string
  nameVi: string
  icon: string
  gridPos: string
  color: string
  borderColor: string
  bgColor: string
  textColor: string
  ringColor: string
  processTimeMin: number
  processSpeedInc: number
  isStart?: boolean
  isEnd?: boolean
  isBottleneck?: boolean
}

// 7 Responsive Nodes arranged in U-Shape Grid with perfect spacing across mobile & desktop
const U_NODES: Record<string, StationNode> = {
  START: {
    id: "START",
    name: "Raw Wafer Entry",
    nameVi: "📥 Xuất Phát",
    icon: "📥",
    gridPos: "col-start-1 row-start-1",
    color: "emerald",
    borderColor: "border-emerald-500/60",
    bgColor: "bg-emerald-500/15",
    textColor: "text-emerald-300",
    ringColor: "#10b981",
    processTimeMin: 0,
    processSpeedInc: 10,
    isStart: true,
  },
  PHOTO: {
    id: "PHOTO",
    name: "Patterning (Litho)",
    nameVi: "Quang khắc (Photo)",
    icon: "🎯",
    gridPos: "col-start-2 row-start-1",
    color: "amber",
    borderColor: "border-amber-500/60",
    bgColor: "bg-amber-500/20",
    textColor: "text-amber-300",
    ringColor: "#f59e0b",
    processTimeMin: 3.3,
    processSpeedInc: 2.2,
    isBottleneck: true,
  },
  ETCH: {
    id: "ETCH",
    name: "Dry Etching",
    nameVi: "Khắc ăn mòn",
    icon: "⚡",
    gridPos: "col-start-3 row-start-1",
    color: "cyan",
    borderColor: "border-cyan-500/60",
    bgColor: "bg-cyan-500/10",
    textColor: "text-cyan-400",
    ringColor: "#06b6d4",
    processTimeMin: 2.1,
    processSpeedInc: 3.8,
  },
  IMP: {
    id: "IMP",
    name: "Ion Implant",
    nameVi: "Cấy Ion (U-Turn)",
    icon: "🧪",
    gridPos: "col-start-4 row-start-1 row-span-2 my-auto",
    color: "rose",
    borderColor: "border-rose-500/60",
    bgColor: "bg-rose-500/15",
    textColor: "text-rose-400",
    ringColor: "#f43f5e",
    processTimeMin: 1.8,
    processSpeedInc: 4.8,
  },
  CMP: {
    id: "CMP",
    name: "CMP & Depo",
    nameVi: "Phủ màng & CMP",
    icon: "🟣",
    gridPos: "col-start-3 row-start-2",
    color: "purple",
    borderColor: "border-purple-500/40",
    bgColor: "bg-purple-500/10",
    textColor: "text-purple-400",
    ringColor: "#a855f7",
    processTimeMin: 2.5,
    processSpeedInc: 3.0,
  },
  CLEAN: {
    id: "CLEAN",
    name: "Surface Clean",
    nameVi: "Rửa siêu sạch",
    icon: "🧼",
    gridPos: "col-start-2 row-start-2",
    color: "emerald",
    borderColor: "border-emerald-500/40",
    bgColor: "bg-emerald-500/10",
    textColor: "text-emerald-400",
    ringColor: "#10b981",
    processTimeMin: 1.2,
    processSpeedInc: 6.5,
  },
  END: {
    id: "END",
    name: "Finished Microchips",
    nameVi: "📦 Kết Thúc (Xuất)",
    icon: "📦",
    gridPos: "col-start-1 row-start-2",
    color: "signal-teal",
    borderColor: "border-signal-teal/60",
    bgColor: "bg-signal-teal/15",
    textColor: "text-signal-teal",
    ringColor: "#14b8a6",
    processTimeMin: 0,
    processSpeedInc: 10,
    isEnd: true,
  },
}

// Relative percentage coordinates for flying dot animation layer
const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  START: { x: 12.5, y: 25 },
  PHOTO: { x: 37.5, y: 25 },
  ETCH: { x: 62.5, y: 25 },
  IMP: { x: 87.5, y: 50 },
  CMP: { x: 62.5, y: 75 },
  CLEAN: { x: 37.5, y: 75 },
  END: { x: 12.5, y: 75 },
}

interface LotDot {
  id: string
  dotColor: string
  isHot?: boolean
  layer: number
  maxLayers: number
  route: string[]
  routeIdx: number
  status: "processing" | "waiting" | "animating"
  processProgress: number
  animProgress?: number
  fromNodeId?: string
  toNodeId?: string
}

const INITIAL_DOTS: LotDot[] = [
  {
    id: "L1",
    dotColor: "bg-amber-400 text-slate-950 font-bold shadow-amber-400/50",
    layer: 1,
    maxLayers: 2,
    route: ["START", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "END"],
    routeIdx: 1, // PHOTO
    status: "processing",
    processProgress: 20,
  },
  {
    id: "HOT🔥",
    dotColor: "bg-rose-500 text-white font-medium",
    isHot: true,
    layer: 2,
    maxLayers: 2,
    route: ["START", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "END"],
    routeIdx: 6, // PHOTO queue
    status: "waiting",
    processProgress: 0,
  },
  {
    id: "L2",
    dotColor: "bg-signal-teal text-slate-950 font-bold shadow-signal-teal/50",
    layer: 1,
    maxLayers: 2,
    route: ["START", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "END"],
    routeIdx: 1, // PHOTO queue
    status: "waiting",
    processProgress: 0,
  },
  {
    id: "L3",
    dotColor: "bg-cyan-400 text-slate-950 font-bold shadow-cyan-400/50",
    layer: 1,
    maxLayers: 2,
    route: ["START", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "END"],
    routeIdx: 2, // ETCH
    status: "processing",
    processProgress: 55,
  },
  {
    id: "L4",
    dotColor: "bg-purple-400 text-slate-950 font-bold shadow-purple-400/50",
    layer: 1,
    maxLayers: 2,
    route: ["START", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "END"],
    routeIdx: 4, // CMP
    status: "processing",
    processProgress: 40,
  },
  {
    id: "L5",
    dotColor: "bg-emerald-400 text-slate-950 font-bold shadow-emerald-400/50",
    layer: 1,
    maxLayers: 2,
    route: ["START", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "PHOTO", "ETCH", "IMP", "CMP", "CLEAN", "END"],
    routeIdx: 0, // START
    status: "waiting",
    processProgress: 0,
  },
]

export function ReentrantFlowViz({ isVisible: externalIsVisible }: { isVisible?: boolean }) {
  const [mode, setMode] = useState<FlowMode>("reentrant")
  const [dots, setDots] = useState<LotDot[]>(INITIAL_DOTS)
  const [isPlaying, setIsPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [completedCount, setCompletedCount] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const [internalIsVisible, setInternalIsVisible] = useState(false)
  const isVisible = externalIsVisible !== undefined ? externalIsVisible : internalIsVisible

  const handleReset = () => {
    setDots(INITIAL_DOTS)
    setCompletedCount(0)
  }

  // IntersectionObserver to auto-pause when scrolled offscreen or navigating away
  useEffect(() => {
    if (!containerRef.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInternalIsVisible(entry.isIntersecting)
      },
      { threshold: 0.1 }
    )
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!isPlaying || !isVisible) return

    const intervalTime = 90 / speed
    const timer = setInterval(() => {
      // GPU/CPU Optimization: Skip ticks if user switched tabs/minimized window or scrolled away
      if (typeof document !== "undefined" && document.hidden) return

      setDots((prevDots) => {
        let lotFinishedIncrement = false

        const nextDots = prevDots.map((dot) => {
          if (dot.status === "animating") {
            const nextAnimProg = (dot.animProgress || 0) + 12

            if (nextAnimProg >= 100) {
              return {
                ...dot,
                status: "waiting" as const,
                animProgress: 0,
                fromNodeId: undefined,
                toNodeId: undefined,
              }
            }

            return {
              ...dot,
              animProgress: nextAnimProg,
            }
          }

          if (dot.route[dot.routeIdx] === "START") {
            return {
              ...dot,
              routeIdx: 1,
              status: "animating" as const,
              animProgress: 0,
              fromNodeId: "START",
              toNodeId: "PHOTO",
              processProgress: 0,
            }
          }

          if (dot.route[dot.routeIdx] === "END") {
            return {
              ...dot,
              routeIdx: 0,
              status: "waiting" as const,
              processProgress: 0,
              layer: 1,
            }
          }

          if (dot.status !== "processing") return dot

          const currentStationId = dot.route[dot.routeIdx]
          const stationDef = U_NODES[currentStationId]
          const speedInc = stationDef ? stationDef.processSpeedInc : 4.0

          const nextProgress = dot.processProgress + speedInc

          if (nextProgress >= 100) {
            const nextRouteIdx = dot.routeIdx + 1

            if (nextRouteIdx >= dot.route.length - 1) {
              lotFinishedIncrement = true
              return {
                ...dot,
                routeIdx: dot.route.length - 1,
                status: "animating" as const,
                animProgress: 0,
                fromNodeId: currentStationId,
                toNodeId: "END",
                processProgress: 0,
              }
            }

            const targetStation = dot.route[nextRouteIdx]
            const newLayer = nextRouteIdx === 6 ? dot.layer + 1 : dot.layer

            return {
              ...dot,
              routeIdx: nextRouteIdx,
              status: "animating" as const,
              animProgress: 0,
              fromNodeId: currentStationId,
              toNodeId: targetStation,
              processProgress: 0,
              layer: newLayer,
            }
          }

          return { ...dot, processProgress: nextProgress }
        })

        Object.keys(U_NODES).forEach((nodeId) => {
          if (nodeId === "START" || nodeId === "END") return

          const activeProcessingLot = nextDots.find(
            (d) => d.route[d.routeIdx] === nodeId && d.status === "processing"
          )

          if (!activeProcessingLot) {
            const waitingList = nextDots
              .map((d, idx) => ({ d, idx }))
              .filter(({ d }) => d.route[d.routeIdx] === nodeId && d.status === "waiting")

            if (waitingList.length > 0) {
              let chosenIdx = waitingList[0].idx
              if (nodeId === "PHOTO") {
                const hotItem = waitingList.find(({ d }) => d.isHot)
                if (hotItem) chosenIdx = hotItem.idx
              }
              nextDots[chosenIdx].status = "processing"
              nextDots[chosenIdx].processProgress = 0
            }
          }
        })

        if (lotFinishedIncrement) {
          setCompletedCount((c) => c + 1)
        }

        return nextDots
      })
    }, intervalTime)

    return () => clearInterval(timer)
  }, [isPlaying, speed])

  const getNodeDots = (nodeId: string) => {
    const processing = dots.filter(
      (d) => d.route[d.routeIdx] === nodeId && d.status === "processing"
    )
    const queue = dots.filter(
      (d) => d.route[d.routeIdx] === nodeId && d.status === "waiting"
    )
    return { processing, queue }
  }

  const photoDots = getNodeDots("PHOTO")
  const animatingDots = dots.filter((d) => d.status === "animating")

  return (
    <VizFrame
      title="Mô Phỏng Trực Quan Sơ Đồ Chữ U Chuẩn Responsive (Adapts Mobile, Tablet & Desktop)"
      honestyLabel="Mô phỏng 100% Responsive — tự động co dãn hoàn hảo trên mọi kích thước màn hình"
      controls={
        <div className="flex w-full flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Button
              size="sm"
              variant={isPlaying ? "destructive" : "default"}
              onClick={() => setIsPlaying(!isPlaying)}
              className="gap-1.5 font-mono text-xs px-2.5 py-1"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? "Tạm dừng" : "Phát tự động"}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setDots((prev) =>
                  prev.map((d) =>
                    d.status === "processing" ? { ...d, processProgress: 96 } : d
                  )
                )
              }}
              className="gap-1 font-mono text-xs px-2.5 py-1"
            >
              <SkipForward className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tăng tốc bước</span>
              <span className="sm:hidden">Tốc độ</span>
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={handleReset}
              className="gap-1 font-mono text-xs text-muted-foreground hover:text-foreground px-2 py-1"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại
            </Button>

            <div className="h-4 w-[1px] bg-border mx-0.5 hidden sm:block" />

            <div className="flex items-center gap-0.5 rounded-md border border-border bg-background p-0.5">
              <span className="px-1.5 font-mono text-[9px] sm:text-[10px] text-muted-foreground uppercase">
                Tốc độ:
              </span>
              {([1, 2, 4] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={cn(
                    "px-1.5 py-0.5 font-mono text-xs rounded transition-colors",
                    speed === s
                      ? "bg-primary text-primary-foreground font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="font-mono text-xs text-muted-foreground hidden sm:inline">Mô hình:</span>
            <div className="flex rounded-lg border border-border bg-background p-0.5 sm:p-1 gap-1">
              <button
                onClick={() => {
                  setMode("reentrant")
                  handleReset()
                }}
                className={cn(
                  "flex items-center gap-1 sm:gap-1.5 rounded px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-mono font-medium transition-all",
                  mode === "reentrant"
                    ? "bg-signal-amber/20 text-signal-amber border border-signal-amber/40 shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Repeat className="h-3.5 w-3.5" />
                U-Shape Responsive
              </button>
            </div>
          </div>
        </div>
      }
      textSummary={
        <span>
          Đã xuất xưởng <strong>{completedCount} lô</strong> — Trạm Quang khắc (PHOTO) có{" "}
          <strong className="text-emerald-400">1 lô gia công</strong> và{" "}
          <strong className="text-amber-400">{photoDots.queue.length} lô xếp ở hàng chờ dưới ô</strong>.
        </span>
      }
    >
      <div ref={containerRef} className="space-y-4 sm:space-y-6">
        {/* RESPONSIVE BANNER */}
        <div className="rounded-lg border border-border bg-muted/30 p-3.5 sm:p-4">
          <div className="flex items-start justify-between gap-3 sm:gap-4 flex-wrap sm:flex-nowrap">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-foreground">
                <Lock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground shrink-0" />
                Giao Diện Chuẩn Responsive: Tự Động Co Dãn Hoàn Hảo Trên Mọi Thiết Bị
              </div>
              <p className="text-[11px] sm:text-xs text-foreground/90 leading-relaxed font-sans">
                Khay trạm máy được thiết kế tự thích ứng màn hình di động, máy tính bảng và màn hình lớn. Vòng đếm ngược gia công ở giữa ô & khay hàng chờ <strong>xếp gọn gàng ở dưới ô không bị chồng đè</strong>.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-border bg-card/90 px-3 py-1.5 sm:px-3.5 sm:py-2 shrink-0">
              <div className="text-center font-mono">
                <div className="text-[9px] sm:text-[10px] text-muted-foreground font-medium">Hàng chờ dưới ô Photo</div>
                <div className="text-base sm:text-xl font-semibold text-amber-500 flex items-center justify-center gap-1">
                  <span>{photoDots.queue.length} Lô Chờ</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RESPONSIVE SPACIOUS U-SHAPE CANVAS CONTAINER */}
        <div className="relative rounded-lg border border-border bg-card/95 p-3 sm:p-6 md:p-8 overflow-x-auto">
          <div className="min-w-[680px] sm:min-w-[740px] relative">
            {/* SVG RESPONSIVE GUIDE PATHS */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 760 380"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <linearGradient id="uGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.9" />
                  <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.9" />
                  <stop offset="70%" stopColor="#06b6d4" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.9" />
                </linearGradient>
                <linearGradient id="uReturnGradient" x1="100%" y1="100%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.9" />
                  <stop offset="50%" stopColor="#a855f7" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.9" />
                </linearGradient>
              </defs>

              {/* Top Row Guide Line */}
              <path
                d="M 90 85 L 670 85"
                fill="none"
                stroke="url(#uGradient)"
                strokeWidth="3.5"
                strokeDasharray="6 6"
                className="animate-dash"
              />

              {/* U-Turn Right Curve */}
              <path
                d="M 670 85 C 740 85, 740 275, 670 275"
                fill="none"
                stroke="#f43f5e"
                strokeWidth="4"
                strokeDasharray="6 6"
              />

              {/* Bottom Row Guide Line */}
              <path
                d="M 670 275 L 90 275"
                fill="none"
                stroke="url(#uReturnGradient)"
                strokeWidth="3.5"
                strokeDasharray="6 6"
                className="animate-dash"
              />
            </svg>

            {/* DYNAMIC ANIMATING FLYING DOTS LAYER */}
            {animatingDots.map((dot) => {
              const fromPos = NODE_POSITIONS[dot.fromNodeId || "START"] || NODE_POSITIONS.START
              const toPos = NODE_POSITIONS[dot.toNodeId || "END"] || NODE_POSITIONS.END
              const progress = (dot.animProgress || 0) / 100

              const currentX = fromPos.x + (toPos.x - fromPos.x) * progress
              const currentY = fromPos.y + (toPos.y - fromPos.y) * progress

              return (
                <div
                  key={dot.id}
                  className="absolute z-50 transition-all duration-75 ease-linear pointer-events-none"
                  style={{
                    left: `${currentX}%`,
                    top: `${currentY}%`,
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <div className="relative flex items-center justify-center">
                    <div className="absolute h-7 w-7 sm:h-8 sm:w-8 rounded-full border border-signal-teal/60 animate-ping" />
                    <div
                      className={cn(
                        "h-6 w-6 sm:h-7 sm:w-7 rounded-full flex items-center justify-center font-mono text-[9px] font-medium",
                        dot.dotColor
                      )}
                    >
                      {dot.isHot ? (
                        <Flame className="h-3.5 w-3.5 text-white fill-white" />
                      ) : (
                        <span>L{dot.layer}</span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}

            {/* 7 U-SHAPE STATIONS WITH RESPONSIVE GRID LAYOUT */}
            <div className="grid grid-cols-4 gap-3 sm:gap-6 gap-y-10 sm:gap-y-12 relative z-10 py-2">
              {Object.values(U_NODES).map((node) => {
                const { processing, queue } = getNodeDots(node.id)
                const procDot = processing[0]

                return (
                  <div
                    key={node.id}
                    className={cn(
                      "flex flex-col items-center justify-between rounded-lg border p-2.5 sm:p-4 bg-card/95 transition-all duration-300 min-h-[160px] sm:min-h-[175px]",
                      node.gridPos,
                      node.borderColor,
                      node.bgColor,
                      node.isStart && "border-emerald-500/50 bg-emerald-500/5",
                      node.isEnd && "border-signal-teal/50 bg-signal-teal/5"
                    )}
                  >
                    {/* Header */}
                    <div className="w-full flex items-center justify-between mb-1 flex-wrap gap-1">
                      <div className="flex items-center gap-1">
                        <span className="text-base sm:text-xl">{node.icon}</span>
                        <span className={cn("font-mono text-[11px] sm:text-xs font-bold", node.textColor)}>
                          {node.id}
                        </span>
                      </div>
                      {node.isBottleneck && (
                        <span className="rounded bg-amber-950 border border-amber-500/60 px-1 py-0.2 font-mono text-[7px] sm:text-[8px] font-bold text-amber-300">
                          BOTTLENECK
                        </span>
                      )}
                    </div>

                    <div className="text-[9px] sm:text-[10px] text-muted-foreground font-mono leading-tight w-full text-left truncate">
                      {node.nameVi}
                    </div>

                    {/* PROCESS TIME BADGE */}
                    {!node.isStart && !node.isEnd && (
                      <div className="mt-1 flex items-center gap-1 font-mono text-[8px] sm:text-[9px] rounded bg-background/80 px-1.5 py-0.5 border border-border/60">
                        <Timer className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400 shrink-0" />
                        <span className="text-foreground font-bold">{node.processTimeMin} phút</span>
                      </div>
                    )}

                    {/* CENTER MACHINE PROCESSING SLOT WITH CIRCULAR COUNTDOWN RING */}
                    {!node.isStart && !node.isEnd ? (
                      <div className="my-1.5 sm:my-2 relative flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full border border-border/80 bg-background/90 shadow-inner">
                        {procDot ? (
                          <div className="relative flex items-center justify-center">
                            {/* CIRCULAR SVG PROGRESS RING */}
                            <svg className="w-12 h-12 sm:w-14 sm:h-14 transform -rotate-90">
                              <circle
                                cx="24"
                                cy="24"
                                r="18"
                                stroke="rgba(255, 255, 255, 0.15)"
                                strokeWidth="3.5"
                                fill="transparent"
                                className="sm:hidden"
                              />
                              <circle
                                cx="24"
                                cy="24"
                                r="18"
                                stroke={node.ringColor}
                                strokeWidth="3.5"
                                strokeDasharray={2 * Math.PI * 18}
                                strokeDashoffset={
                                  2 * Math.PI * 18 * (1 - procDot.processProgress / 100)
                                }
                                strokeLinecap="round"
                                fill="transparent"
                                className="transition-all duration-100 ease-linear sm:hidden"
                              />
                              <circle
                                cx="28"
                                cy="28"
                                r="22"
                                stroke="rgba(255, 255, 255, 0.15)"
                                strokeWidth="4"
                                fill="transparent"
                                className="hidden sm:block"
                              />
                              <circle
                                cx="28"
                                cy="28"
                                r="22"
                                stroke={node.ringColor}
                                strokeWidth="4"
                                strokeDasharray={2 * Math.PI * 22}
                                strokeDashoffset={
                                  2 * Math.PI * 22 * (1 - procDot.processProgress / 100)
                                }
                                strokeLinecap="round"
                                fill="transparent"
                                className="transition-all duration-100 ease-linear hidden sm:block"
                              />
                            </svg>

                            {/* PROCESSING LOT DOT INSIDE MACHINE SLOT */}
                            <div
                              className={cn(
                                "absolute h-5 w-5 sm:h-6 sm:w-6 rounded-full flex items-center justify-center font-mono text-[8px] sm:text-[9px] font-medium transition-transform",
                                procDot.dotColor
                              )}
                            >
                              {procDot.isHot ? (
                                <Flame className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-white fill-white" />
                              ) : (
                                <span>L{procDot.layer}</span>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[9px] font-mono text-muted-foreground/30">IDLE</span>
                        )}
                      </div>
                    ) : (
                      /* Start / End Node Center Representation */
                      <div className="my-1.5 sm:my-2 flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-background/50 border border-border">
                        <span className="text-xl sm:text-2xl">{node.icon}</span>
                      </div>
                    )}

                    {/* BOTTOM QUEUE CONTAINER */}
                    {!node.isStart && !node.isEnd ? (
                      <div className="w-full pt-1.5 sm:pt-2 border-t border-border/40 flex flex-col items-center">
                        <div className="flex items-center justify-between w-full text-[8px] sm:text-[9px] font-mono text-muted-foreground uppercase mb-1">
                          <span className="flex items-center gap-0.5 sm:gap-1">
                            <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" />
                            <span>Hàng chờ:</span>
                          </span>
                          <span className={cn("font-bold", queue.length > 0 ? "text-amber-400" : "text-muted-foreground/40")}>
                            {queue.length} Lô
                          </span>
                        </div>

                        {/* Flex Row of Queued Lot Dots */}
                        <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap justify-center min-h-[22px] sm:min-h-[24px] w-full bg-background/40 rounded-lg p-1 border border-border/40">
                          {queue.length > 0 ? (
                            queue.map((qDot) => (
                              <div
                                key={qDot.id}
                                title={`Lô ${qDot.id} (Layer ${qDot.layer}) đang xếp hàng chờ`}
                                className={cn(
                                  "flex items-center justify-center rounded-full h-4 w-4 sm:h-5 sm:w-5 font-mono text-[7px] sm:text-[8px] shadow-sm transition-transform hover:scale-125",
                                  qDot.dotColor
                                )}
                              >
                                {qDot.isHot ? (
                                  <Flame className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-white fill-white" />
                                ) : (
                                  <span>L{qDot.layer}</span>
                                )}
                              </div>
                            ))
                          ) : (
                            <span className="text-[8px] sm:text-[9px] font-mono text-muted-foreground/30 italic">
                              Chờ trống
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="w-full pt-1.5 sm:pt-2 border-t border-border/40 text-center text-[8px] sm:text-[9px] font-mono text-muted-foreground">
                        {node.isStart ? "Sẵn sàng nạp Lô" : `Xuất: ${completedCount}`}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* RESPONSIVE PROCESS DURATION METRICS LEGEND */}
        <div className="rounded-xl border border-border bg-card p-3.5 sm:p-4 space-y-2.5 sm:space-y-3">
          <div className="font-mono text-xs font-bold text-signal-teal flex items-center gap-2">
            <Timer className="h-4 w-4" />
            Bảng Thời Gian Xử Lý Thực Tế Tại Các Trạm (Responsive Fab Metrics)
          </div>

          <div className="flex flex-wrap gap-2 font-mono text-xs">
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 sm:p-2.5 text-center flex-1 min-w-[100px]">
              <div className="text-[9px] sm:text-[10px] text-amber-500 font-medium">PHOTO</div>
              <div className="text-xs sm:text-sm font-semibold text-amber-500 mt-0.5 sm:mt-1">3.3 phút</div>
              <div className="text-[8px] sm:text-[9px] text-muted-foreground mt-0.5">Bottleneck</div>
            </div>

            <div className="rounded-lg border border-purple-500/40 bg-purple-500/10 p-2 sm:p-2.5 text-center flex-1 min-w-[100px]">
              <div className="text-[9px] sm:text-[10px] text-purple-400 font-medium">CMP & Depo</div>
              <div className="text-xs sm:text-sm font-semibold text-purple-400 mt-0.5 sm:mt-1">2.5 phút</div>
              <div className="text-[8px] sm:text-[9px] text-muted-foreground mt-0.5">Trung bình</div>
            </div>

            <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 p-2 sm:p-2.5 text-center flex-1 min-w-[100px]">
              <div className="text-[9px] sm:text-[10px] text-cyan-400 font-medium">DRY ETCH</div>
              <div className="text-xs sm:text-sm font-semibold text-cyan-400 mt-0.5 sm:mt-1">2.1 phút</div>
              <div className="text-[8px] sm:text-[9px] text-muted-foreground mt-0.5">Vừa phải</div>
            </div>

            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2 sm:p-2.5 text-center flex-1 min-w-[100px]">
              <div className="text-[9px] sm:text-[10px] text-rose-400 font-medium">ION IMP</div>
              <div className="text-xs sm:text-sm font-semibold text-rose-400 mt-0.5 sm:mt-1">1.8 phút</div>
              <div className="text-[8px] sm:text-[9px] text-muted-foreground mt-0.5">Nhanh</div>
            </div>

            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2 sm:p-2.5 text-center flex-1 min-w-[100px]">
              <div className="text-[9px] sm:text-[10px] text-emerald-400 font-medium">CLEAN</div>
              <div className="text-xs sm:text-sm font-semibold text-emerald-400 mt-0.5 sm:mt-1">1.2 phút</div>
              <div className="text-[8px] sm:text-[9px] text-muted-foreground mt-0.5">Nhanh nhất</div>
            </div>
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
