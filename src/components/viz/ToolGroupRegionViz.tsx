import { useState, useEffect, useRef } from "react"
import { MapPin, Truck, Zap, Info } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface MachineIconItem {
  id: string
  name: string
  icon: string
  status: "busy" | "idle" | "maintenance"
  utilizationPct: number
}

export interface WSGGroup {
  id: string
  code: string
  nameVi: string
  icon: string
  machines: MachineIconItem[]
}

export interface BayArea {
  id: string
  code: string
  nameVi: string
  borderColor: string
  bgColor: string
  textColor: string
  wsgGroups: WSGGroup[]
}

export interface FabRegionMap {
  id: string
  code: string
  nameVi: string
  borderColor: string
  bgColor: string
  textColor: string
  bays: BayArea[]
}

// Minimalist Spatial Fab Floor Map Data with Light & Dark Theme Adaptability
const FAB_MAP_DATA: FabRegionMap[] = [
  {
    id: "REG_NORTH",
    code: "REGION 1 (Phòng Sạch Quang Khắc & Khắc Khô)",
    nameVi: "Khu Vực Phân Xưởng Phía Bắc",
    borderColor: "border-amber-500/60 shadow-amber-500/10",
    bgColor: "bg-amber-500/10 dark:bg-amber-500/5",
    textColor: "text-amber-700 dark:text-amber-300",
    bays: [
      {
        id: "BAY_LITHO",
        code: "BAY A (LITHO ZONE)",
        nameVi: "Litho Bay",
        borderColor: "border-amber-500/50 bg-amber-500/10 dark:bg-amber-500/10",
        bgColor: "bg-amber-500/10 dark:bg-amber-500/10",
        textColor: "text-amber-800 dark:text-amber-300",
        wsgGroups: [
          {
            id: "WSG_LITHO_SCAN",
            code: "WSG-01",
            nameVi: "Litho Scanners",
            icon: "🎯",
            machines: [
              { id: "M1", name: "Litho #01", icon: "🎯", status: "busy", utilizationPct: 98 },
              { id: "M2", name: "Litho #02", icon: "🎯", status: "busy", utilizationPct: 97 },
              { id: "M3", name: "Litho #03", icon: "🎯", status: "busy", utilizationPct: 96 },
              { id: "M4", name: "Litho #04", icon: "🎯", status: "idle", utilizationPct: 94 },
              { id: "M5", name: "Litho #05", icon: "🎯", status: "maintenance", utilizationPct: 99 },
            ],
          },
          {
            id: "WSG_COATER",
            code: "WSG-02",
            nameVi: "Coater/Dev",
            icon: "🖌️",
            machines: [
              { id: "M6", name: "Coater #01", icon: "🖌️", status: "busy", utilizationPct: 85 },
              { id: "M7", name: "Coater #02", icon: "🖌️", status: "idle", utilizationPct: 80 },
              { id: "M8", name: "Coater #03", icon: "🖌️", status: "busy", utilizationPct: 88 },
            ],
          },
        ],
      },
      {
        id: "BAY_ETCH",
        code: "BAY B (DRY ETCH ZONE)",
        nameVi: "Etch Bay",
        borderColor: "border-cyan-500/50 bg-cyan-500/10 dark:bg-cyan-500/10",
        bgColor: "bg-cyan-500/10 dark:bg-cyan-500/10",
        textColor: "text-cyan-800 dark:text-cyan-400",
        wsgGroups: [
          {
            id: "WSG_PLASMA_ETCH",
            code: "WSG-03",
            nameVi: "Plasma Etch",
            icon: "⚡",
            machines: [
              { id: "M9", name: "Etch #01", icon: "⚡", status: "busy", utilizationPct: 78 },
              { id: "M10", name: "Etch #02", icon: "⚡", status: "idle", utilizationPct: 75 },
              { id: "M11", name: "Etch #03", icon: "⚡", status: "busy", utilizationPct: 82 },
              { id: "M12", name: "Etch #04", icon: "⚡", status: "idle", utilizationPct: 70 },
            ],
          },
          {
            id: "WSG_WET_CLEAN",
            code: "WSG-04",
            nameVi: "Wet Clean",
            icon: "🧼",
            machines: [
              { id: "M13", name: "Clean #01", icon: "🧼", status: "busy", utilizationPct: 65 },
              { id: "M14", name: "Clean #02", icon: "🧼", status: "idle", utilizationPct: 60 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "REG_SOUTH",
    code: "REGION 2 (Khu Vực Cấy Ion & Phủ Màng CMP)",
    nameVi: "Khu Vực Phân Xưởng Phía Nam",
    borderColor: "border-purple-500/60 shadow-purple-500/10",
    bgColor: "bg-purple-500/10 dark:bg-purple-500/5",
    textColor: "text-purple-700 dark:text-purple-300",
    bays: [
      {
        id: "BAY_CMP",
        code: "BAY D (DEPO & CMP ZONE)",
        nameVi: "CMP & Depo Bay",
        borderColor: "border-purple-500/50 bg-purple-500/10 dark:bg-purple-500/10",
        bgColor: "bg-purple-500/10 dark:bg-purple-500/10",
        textColor: "text-purple-800 dark:text-purple-300",
        wsgGroups: [
          {
            id: "WSG_CVD_DEPO",
            code: "WSG-05",
            nameVi: "CVD Depo",
            icon: "🟣",
            machines: [
              { id: "M15", name: "CVD #01", icon: "🟣", status: "busy", utilizationPct: 81 },
              { id: "M16", name: "CVD #02", icon: "🟣", status: "idle", utilizationPct: 77 },
            ],
          },
          {
            id: "WSG_CMP_POLISH",
            code: "WSG-06",
            nameVi: "CMP Polish",
            icon: "✨",
            machines: [
              { id: "M17", name: "CMP #01", icon: "✨", status: "busy", utilizationPct: 70 },
              { id: "M18", name: "CMP #02", icon: "✨", status: "idle", utilizationPct: 65 },
            ],
          },
        ],
      },
      {
        id: "BAY_IMP",
        code: "BAY C (ION IMPLANT ZONE)",
        nameVi: "Implant Bay",
        borderColor: "border-rose-500/50 bg-rose-500/10 dark:bg-rose-500/10",
        bgColor: "bg-rose-500/10 dark:bg-rose-500/10",
        textColor: "text-rose-800 dark:text-rose-400",
        wsgGroups: [
          {
            id: "WSG_ION_IMP",
            code: "WSG-07",
            nameVi: "Ion Implant",
            icon: "🧪",
            machines: [
              { id: "M19", name: "Implant #01", icon: "🧪", status: "busy", utilizationPct: 72 },
              { id: "M20", name: "Implant #02", icon: "🧪", status: "idle", utilizationPct: 68 },
              { id: "M21", name: "Implant #03", icon: "🧪", status: "idle", utilizationPct: 65 },
            ],
          },
        ],
      },
    ],
  },
]

export function ToolGroupRegionViz({ isVisible: externalIsVisible }: { isVisible?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [internalIsVisible, setInternalIsVisible] = useState(false)
  const isVisible = externalIsVisible !== undefined ? externalIsVisible : internalIsVisible
  const [agvProgress, setAgvProgress] = useState(0)
  const [hoveredMachine, setHoveredMachine] = useState<MachineIconItem | null>(null)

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

  // AGV transport vehicle animation along AMHS route (Optimized for low GPU/CPU usage)
  useEffect(() => {
    if (!isVisible) return
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return
      setAgvProgress((prev) => (prev + 2.5) % 100)
    }, 250)
    return () => clearInterval(timer)
  }, [isVisible])

  return (
    <VizFrame
      title="Sơ Đồ Bản Đồ Phân Xưởng Tối Giản: Tương Thích Hoàn Hảo Light & Dark Theme"
      honestyLabel="Mô phỏng bản đồ 100% Light/Dark mode — khung bao Region/Bay/WSG và icon máy"
      controls={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              <strong className="text-foreground">BUSY</strong> (Đang chạy)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500 dark:bg-amber-400" />
              <strong className="text-foreground">IDLE</strong> (Rảnh)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              <strong className="text-foreground">MAINT</strong> (Bảo trì)
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-signal-teal">
            <Truck className="h-3.5 w-3.5" />
            <span>Tuyến xe AGV vận chuyển Wafer tự hành</span>
          </div>
        </div>
      }
      textSummary={
        <span>
          {hoveredMachine ? (
            <>
              Đang chọn máy: <strong>{hoveredMachine.name}</strong> — Trạng thái:{" "}
              <strong className="text-emerald-600 dark:text-emerald-400">{hoveredMachine.status.toUpperCase()}</strong> (Hiệu suất: {hoveredMachine.utilizationPct}%)
            </>
          ) : (
            <>Rê chuột hoặc chạm vào bất kỳ icon máy để xem nhanh trạng thái máy trong WSG / Bay.</>
          )}
        </span>
      }
    >
      <div ref={containerRef} className="space-y-6">
        {/* LIGHT & DARK THEME ADAPTIVE FAB MAP BLUEPRINT */}
        <div className="relative rounded-lg border border-border bg-background dark:bg-slate-950 p-4 sm:p-6 overflow-x-auto">
          <div className="min-w-[720px] space-y-6 relative">
            {/* AMHS CENTRAL TRANSPORT HALLWAY ROUTE */}
            <div className="relative h-10 w-full rounded-lg border border-signal-teal/40 bg-signal-teal/10 dark:bg-signal-teal/5 flex items-center justify-between px-4 my-2">
              <span className="font-mono text-[10px] text-signal-teal font-medium">
                Tuyến Xe AGV Vận Chuyển Tự Động (AMHS Corridor)
              </span>

              {/* MOVING AGV ROBOT ICON */}
              <div
                className="absolute top-1/2 -translate-y-1/2 flex items-center gap-1 rounded-md bg-signal-teal text-slate-950 px-2 py-0.5 font-mono text-[9px] font-medium transition-all duration-75"
                style={{ left: `${agvProgress}%`, transform: "translate(-50%, -50%)" }}
              >
                <Truck className="h-3.5 w-3.5" />
                <span>AGV</span>
              </div>

              <span className="font-mono text-[10px] text-signal-teal font-medium">
                Fab Main Track
              </span>
            </div>

            {/* 2 LARGE REGION BOUNDARY FRAMES */}
            {FAB_MAP_DATA.map((region) => (
              <div
                key={region.id}
                className={cn(
                  "rounded-lg border p-4 transition-all space-y-3 relative",
                  region.borderColor,
                  region.bgColor
                )}
              >
                {/* REGION BOUNDARY LABEL */}
                <div className="flex items-center justify-between">
                  <span className={cn("font-mono text-xs font-medium", region.textColor)}>
                    {region.code} — {region.nameVi}
                  </span>
                </div>

                {/* BAYS GRID INSIDE REGION (spatial floor-plan layout) */}
                <div className="grid grid-cols-2 gap-4">
                  {region.bays.map((bay) => (
                    <div
                      key={bay.id}
                      className={cn(
                        "rounded-lg border p-3 space-y-3 relative",
                        bay.borderColor,
                        bay.bgColor
                      )}
                    >
                      {/* BAY AREA BOUNDARY LABEL */}
                      <div className="flex items-center justify-between">
                        <span className={cn("font-mono text-[11px] font-medium", bay.textColor)}>
                          {bay.code}
                        </span>
                      </div>

                      {/* WSG GROUPS INSIDE BAY */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {bay.wsgGroups.map((wsg) => (
                          <div
                            key={wsg.id}
                            className="rounded-md border border-border/80 bg-card p-2.5 space-y-2 shadow-sm hover:border-signal-teal/60 transition-all"
                          >
                            {/* WSG BOUNDARY BOX LABEL */}
                            <div className="flex items-center justify-between border-b border-border/60 pb-1">
                              <span className="font-mono text-[10px] font-bold text-foreground flex items-center gap-1">
                                <span>{wsg.icon}</span>
                                <span>{wsg.code} ({wsg.nameVi})</span>
                              </span>
                            </div>

                            {/* MACHINE ICONS GRID INSIDE WSG */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {wsg.machines.map((m) => (
                                <div
                                  key={m.id}
                                  onMouseEnter={() => setHoveredMachine(m)}
                                  onMouseLeave={() => setHoveredMachine(null)}
                                  className={cn(
                                    "relative flex items-center justify-center h-8 w-8 rounded-md border text-base cursor-pointer transition-all hover:scale-110",
                                    m.status === "busy"
                                      ? "border-emerald-500/70 bg-emerald-500/20 text-emerald-950 dark:text-emerald-200"
                                      : m.status === "idle"
                                      ? "border-amber-500/70 bg-amber-500/20 text-amber-950 dark:text-amber-200"
                                      : "border-rose-500/70 bg-rose-500/20 text-rose-950 dark:text-rose-200"
                                  )}
                                >
                                  <span>{m.icon}</span>

                                  {/* Minimalist Status Indicator Light */}
                                  <span
                                    className={cn(
                                      "absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-background",
                                      m.status === "busy"
                                        ? "bg-emerald-500 dark:bg-emerald-400"
                                        : m.status === "idle"
                                        ? "bg-amber-500 dark:bg-amber-400"
                                        : "bg-rose-500"
                                    )}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
