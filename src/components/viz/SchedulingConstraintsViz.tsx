import { useState, useEffect } from "react"
import { Play, Pause, RotateCcw, Sparkles, Clock, AlertTriangle, ShieldCheck, Wrench, Timer, Lock, ChevronRight, HelpCircle, CheckCircle2 } from "lucide-react"
import katex from "katex"
import "katex/dist/katex.min.css"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type ConstraintType = "precedence" | "capacity" | "setup" | "timewindow"

function MathFormula({ math }: { math: string }) {
  try {
    const html = katex.renderToString(math, { throwOnError: false })
    return <span dangerouslySetInnerHTML={{ __html: html }} />
  } catch {
    return <span>{math}</span>
  }
}

export function SchedulingConstraintsViz({ isVisible }: { isVisible?: boolean }) {
  const [tutMode, setTutMode] = useState<"tutorial" | "free">("tutorial")
  const [tutStep, setTutStep] = useState<1 | 2 | 3 | 4>(1)
  const [activeTab, setActiveTab] = useState<ConstraintType>("precedence")
  const [isPlaying, setIsPlaying] = useState(true)
  const [progress, setProgress] = useState(0)

  // Timer loop for constraint animation
  useEffect(() => {
    if (!isPlaying || isVisible === false) return
    const interval = setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 2))
    }, 100)
    return () => clearInterval(interval)
  }, [isPlaying, isVisible])

  const handleTabChange = (tab: ConstraintType) => {
    setActiveTab(tab)
    setProgress(0)
    setIsPlaying(true)
  }

  const constraintInfo: Record<ConstraintType, {
    title: string
    formula: string
    description: string
    fabExample: string
    statusNote: string
    icon: typeof ShieldCheck
  }> = {
    precedence: {
      title: "1. Ràng buộc Trình tự / Tiền đề (Precedence Constraint)",
      formula: "S_{i, j+1} \\ge S_{i, j} + p_{i, j}",
      description: "Công đoạn sau (j+1) của lô hàng i chỉ được phép bắt đầu SAU KHI công đoạn trước (j) đã hoàn thành xong và được giải phóng.",
      fabExample: "Trong SMT2020: Lô hàng A phải làm xong bước Quang khắc (Op 1) rồi mới được chuyển sang bước Khắc ăn mòn (Op 2). Không thể làm Op 2 trước Op 1!",
      statusNote: "Quan sát: Op 2 bị Khóa 🔒 và chỉ Mở khi Op 1 chạy xong t >= 40%!",
      icon: Lock,
    },
    capacity: {
      title: "2. Ràng buộc Năng lực Máy / Không chồng lấp (Machine Capacity / No-Overlap)",
      formula: "[S_a, E_a] \\cap [S_b, E_b] = \\emptyset",
      description: "Mỗi máy đơn tại một thời điểm t chỉ có thể xử lý tối đa 1 công đoạn duy nhất. Hai công việc khác nhau không được đè lên nhau trên cùng một máy.",
      fabExample: "Trong SMT2020: Máy Quang khắc M1a đang rọi tia UV cho Lô A thì Lô B không thể chen ngang vào. Lô B phải đứng chờ ở bộ nhớ đệm (Buffer).",
      statusNote: "Quan sát: Lô B bị chặn 🛑 và xếp hàng chờ đến khi Lô A rời máy M1a tại t = 50%!",
      icon: AlertTriangle,
    },
    setup: {
      title: "3. Ràng buộc Thời gian Setup / Chuyển đổi (Sequence-Dependent Setup Time)",
      formula: "S_b \\ge E_a + s_{a \\to b}",
      description: "Khi máy chuyển đổi giữa 2 loại sản phẩm khác nhau (hoặc đổi mặt nạ Photomask), máy cần một khoảng thời gian chuẩn bị (Setup Time) s_{a \\to b} trước khi bắt đầu công việc tiếp theo.",
      fabExample: "Trong SMT2020: Khi máy M1 đổi từ sản xuất part_3 sang part_4, kỹ sư phải dừng máy 15 phút để thay đổi ống khí hóa chất và căn chỉnh tiêu cự rọi tia.",
      statusNote: "Quan sát: Khối màu xám 🛠️ Setup Time xuất hiện ngăn cách giữa Lô part_3 và Lô part_4!",
      icon: Wrench,
    },
    timewindow: {
      title: "4. Ràng buộc Thời gian Chờ Tối đa (Max Waiting Time / Time Window)",
      formula: "S_{i, j+1} - E_{i, j} \\le W_{\\max}",
      description: "Một số công đoạn hóa chất nghiêm ngặt yêu cầu thời gian chờ giữa 2 bước không được vượt quá W_{max}. Nếu để chờ quá lâu, bề mặt phiến wafer sẽ bị oxy hóa và hỏng.",
      fabExample: "Trong SMT2020: Sau bước Rửa axit hóa chất, lô wafer phải được đưa vào lò Nung nhiệt trong vòng 30 phút. Nếu quá 30 phút, lô wafer bị phế phẩm (Scrap).",
      statusNote: "Quan sát: Đồng hồ đếm ngược ⏱️ W_max. Lô hàng được đưa vào lò trước khi hết giờ!",
      icon: Timer,
    },
  }

  const current = constraintInfo[activeTab]

  return (
    <VizFrame
      title="Mô Phỏng Trực Quan Các Ràng Buộc (Constraints) Trong Lập Lịch"
      honestyLabel="Quan sát cách các quy tắc kỹ thuật điều khiển luồng gán máy trong phân xưởng"
      controls={
        <div className="flex items-center justify-between w-full flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={tutMode === "tutorial" ? "default" : "outline"}
              onClick={() => {
                setTutMode("tutorial")
                setTutStep(1)
                handleTabChange("precedence")
              }}
              className="text-xs"
            >
              <HelpCircle className="h-4 w-4" />
              Hướng dẫn từng bước
            </Button>
            <Button
              size="sm"
              variant={tutMode === "free" ? "default" : "outline"}
              onClick={() => setTutMode("free")}
              className="text-xs"
            >
              Tự do thử nghiệm
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsPlaying(!isPlaying)}
              className="gap-1 font-mono text-xs"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5 text-signal-amber" /> : <Play className="h-3.5 w-3.5 text-signal-teal" />}
              {isPlaying ? "Tạm dừng" : "Phát mô phỏng"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setProgress(0)}
              className="gap-1 font-mono text-xs text-muted-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại
            </Button>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <span>Tiến trình mô phỏng: <strong className="text-foreground">{Math.round(progress)}%</strong></span>
          </div>
        </div>
      }
      textSummary={
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-signal-teal shrink-0" />
          <span>Khám phá 4 loại ràng buộc thực tế phổ biến nhất trong bài toán lập lịch phân xưởng bán dẫn SMT2020.</span>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Guided Tutorial Stepper Header */}
        {tutMode === "tutorial" && (
          <div className="rounded-xl border border-signal-teal/30 bg-signal-teal/5 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1">
              {[
                { step: 1, label: "1. Trình tự (Precedence)", tab: "precedence" },
                { step: 2, label: "2. Năng lực máy (Capacity)", tab: "capacity" },
                { step: 3, label: "3. Thời gian Setup", tab: "setup" },
                { step: 4, label: "4. Chờ tối đa (Time Window)", tab: "timewindow" },
              ].map((s) => {
                const isActive = tutStep === s.step
                const isDone = tutStep > s.step
                return (
                  <button
                    key={s.step}
                    onClick={() => {
                      setTutStep(s.step as 1 | 2 | 3 | 4)
                      handleTabChange(s.tab as ConstraintType)
                    }}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-medium transition-all whitespace-nowrap",
                      isActive && "bg-signal-teal text-background font-bold shadow-md",
                      isDone && "bg-signal-teal/20 text-signal-teal border border-signal-teal/40",
                      !isActive && !isDone && "bg-muted/40 text-muted-foreground hover:bg-muted/60"
                    )}
                  >
                    {isDone ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span>{s.step}</span>}
                    <span>{s.label.split(". ")[1]}</span>
                  </button>
                )
              })}
            </div>

            <div className="rounded-md border border-signal-teal/20 bg-background/80 p-3 text-xs text-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                {tutStep === 1 && (
                  <p>
                    <strong>📌 Bước 1: Ràng buộc Trình tự (Precedence Constraint)</strong>
                    <br />
                    Công đoạn Op 2 bị Khóa 🔒 và chỉ được mở khi Op 1 chạy xong. Nếu vi phạm trình tự, sản phẩm sẽ bị hỏng!
                  </p>
                )}
                {tutStep === 2 && (
                  <p>
                    <strong>📌 Bước 2: Ràng buộc Năng lực Máy (Machine Capacity)</strong>
                    <br />
                    Mỗi máy đơn chỉ xử lý 1 lô tại một thời điểm. Lô B bị chặn 🛑 và phải đứng chờ ở bộ nhớ đệm cho đến khi Lô A rời máy.
                  </p>
                )}
                {tutStep === 3 && (
                  <p>
                    <strong>📌 Bước 3: Ràng buộc Thời gian Setup / Chuyển đổi</strong>
                    <br />
                    Khi máy chuyển sang sản xuất loại part mới, một khoảng nghỉ Setup 🛠️ xuất hiện để căn chỉnh máy trước khi bắt đầu lô tiếp theo.
                  </p>
                )}
                {tutStep === 4 && (
                  <p>
                    <strong>📌 Bước 4: Ràng buộc Thời gian Chờ Tối đa (Time Window / Q-Time)</strong>
                    <br />
                    Đồng hồ ⏱️ đếm ngược W_max. Lô hàng bắt buộc phải chuyển sang công đoạn nung nhiệt trước khi hết giờ để không bị phế phẩm!
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {tutStep > 1 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const prev = (tutStep - 1) as 1 | 2 | 3 | 4
                      setTutStep(prev)
                      handleTabChange(prev === 1 ? "precedence" : prev === 2 ? "capacity" : prev === 3 ? "setup" : "timewindow")
                    }}
                  >
                    Quay lại
                  </Button>
                )}
                {tutStep < 4 ? (
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => {
                      const next = (tutStep + 1) as 1 | 2 | 3 | 4
                      setTutStep(next)
                      handleTabChange(next === 1 ? "precedence" : next === 2 ? "capacity" : next === 3 ? "setup" : "timewindow")
                    }}
                  >
                    Bước tiếp <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setTutMode("free")}
                  >
                    Chuyển sang Tự do thử nghiệm
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Interactive Tabs Header */}
        <div className="flex flex-wrap gap-2 p-1.5 rounded-lg border border-border bg-card/60">
          {(["precedence", "capacity", "setup", "timewindow"] as ConstraintType[]).map((tab) => {
            const isActive = activeTab === tab
            const item = constraintInfo[tab]
            const Icon = item.icon

            return (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all",
                  isActive
                    ? "bg-signal-teal/15 text-signal-teal border border-signal-teal/30"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground border border-transparent"
                )}
              >
                <Icon className={cn("h-4 w-4", isActive ? "text-signal-teal" : "text-muted-foreground")} />
                <span className="font-mono text-[0.65rem]">
                  {tab === "precedence" ? "1. Trình tự" : tab === "capacity" ? "2. Máy đơn" : tab === "setup" ? "3. Setup" : "4. Chờ Max"}
                </span>
              </button>
            )
          })}
        </div>

        {/* Detailed Constraint Explanation Box */}
        <div className="rounded-lg border border-border bg-card/90 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
            <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
              <current.icon className="h-4 w-4 text-signal-teal shrink-0" />
              {current.title}
            </h4>
            <div className="font-mono text-xs font-semibold text-signal-amber bg-signal-amber/10 px-3 py-1 rounded-md border border-signal-amber/20 flex items-center gap-1.5">
              <span>Công thức:</span>
              <MathFormula math={current.formula} />
            </div>
          </div>

          <p className="text-xs text-foreground/90 leading-relaxed font-sans">
            {current.description}
          </p>

          <p className="text-xs text-muted-foreground leading-relaxed italic bg-muted/30 p-3 rounded-lg border border-border/40">
            {current.fabExample}
          </p>
        </div>

        {/* CONSTRAINT ANIMATION DISPLAY CANVAS */}
        <div className="rounded-lg border border-border bg-card/90 p-5 space-y-4 relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <span className="font-mono text-xs font-bold text-foreground flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-signal-teal" />
              Mô Phỏng Trực Quan Ràng Buộc Trực Tiếp
            </span>
            <span className="font-mono text-xs text-signal-teal bg-signal-teal/10 px-2.5 py-0.5 rounded border border-signal-teal/20">
              {current.statusNote}
            </span>
          </div>

          {/* Time Scrubber Cursor Line */}
          <div
            className="absolute top-14 bottom-4 w-0.5 bg-alert-coral/80 z-20 transition-all pointer-events-none"
            style={{ left: `calc(7rem + ${progress * 0.75}%)` }}
          >
            <span className="absolute -top-3 -left-3 font-mono text-[0.6rem] font-bold text-white bg-alert-coral px-1 rounded">
              t
            </span>
          </div>

          {/* TAB 1: PRECEDENCE ANIMATION */}
          {activeTab === "precedence" && (
            <div className="space-y-4 font-mono text-xs">
              <div className="flex items-center gap-3">
                <span className="w-28 shrink-0 font-bold text-foreground">Máy M1 (Op 1)</span>
                <div className="flex-1 h-10 rounded-xl border border-border bg-muted/30 relative flex items-center overflow-hidden">
                  <div
                    className={cn(
                      "absolute top-1 bottom-1 left-0 rounded-md bg-signal-teal text-white flex items-center justify-center font-bold text-xs transition-all",
                      progress < 40 ? "animate-pulse" : ""
                    )}
                    style={{ width: "40%" }}
                  >
                    Lô A: Bước 1 (Litho) {progress >= 40 && "✓ xong"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="w-28 shrink-0 font-bold text-foreground">Máy M2 (Op 2)</span>
                <div className="flex-1 h-10 rounded-xl border border-border bg-muted/30 relative flex items-center overflow-hidden">
                  {progress < 40 ? (
                    <div className="absolute inset-0 bg-muted/80 flex items-center justify-center text-muted-foreground/70 italic text-xs gap-1.5">
                      <Lock className="h-4 w-4 text-alert-coral" />
                      Khóa 🔒 — Đang chờ Lô A hoàn thành Bước 1 tại M1...
                    </div>
                  ) : (
                    <div
                      className="absolute top-1 bottom-1 rounded-md bg-signal-teal text-white flex items-center justify-center font-bold text-xs transition-all animate-in zoom-in-95"
                      style={{
                        left: "40%",
                        width: `${Math.min(40, (progress - 40) * 1.5)}%`,
                      }}
                    >
                      Lô A: Bước 2 (Etch) Đang chạy...
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MACHINE CAPACITY / NO OVERLAP ANIMATION */}
          {activeTab === "capacity" && (
            <div className="space-y-4 font-mono text-xs">
              <div className="flex items-center gap-3">
                <span className="w-28 shrink-0 font-bold text-foreground">Máy M1a</span>
                <div className="flex-1 h-10 rounded-xl border border-border bg-muted/30 relative flex items-center overflow-hidden">
                  {/* Job A running */}
                  <div
                    className="absolute top-1 bottom-1 left-0 rounded-md bg-signal-teal text-white flex items-center justify-center font-bold text-xs"
                    style={{ width: "50%" }}
                  >
                    Lô A: Đang chạy
                  </div>

                  {/* Job B placed after Job A */}
                  {progress >= 50 && (
                    <div
                      className="absolute top-1 bottom-1 rounded-md bg-signal-amber text-foreground flex items-center justify-center font-bold text-xs transition-all animate-in zoom-in-95"
                      style={{
                        left: "50%",
                        width: `${Math.min(40, (progress - 50) * 2)}%`,
                      }}
                    >
                      Lô B: Được vào máy
                    </div>
                  )}
                </div>
              </div>

              {/* Waiting Buffer */}
              <div className="flex items-center gap-3">
                <span className="w-28 shrink-0 font-bold text-signal-amber">Hàng Chờ (Buffer)</span>
                <div className="flex-1 h-10 rounded-xl border border-signal-amber/40 bg-signal-amber/5 relative flex items-center px-3">
                  {progress < 50 ? (
                    <div className="flex items-center gap-2 text-signal-amber font-medium">
                      <AlertTriangle className="h-4 w-4" />
                      Lô B đang xếp hàng chờ (Máy M1a bị chiếm chỗ bởi Lô A!)
                    </div>
                  ) : (
                    <span className="text-muted-foreground italic text-xs">Hàng chờ trống — Lô B đã vào máy M1a.</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SETUP TIME ANIMATION */}
          {activeTab === "setup" && (
            <div className="space-y-4 font-mono text-xs">
              <div className="flex items-center gap-3">
                <span className="w-28 shrink-0 font-bold text-foreground">Máy Quang Khắc M1</span>
                <div className="flex-1 h-10 rounded-xl border border-border bg-muted/30 relative flex items-center overflow-hidden">
                  {/* Lot Part_3 */}
                  <div
                    className="absolute top-1 bottom-1 left-0 rounded-md bg-signal-teal text-white flex items-center justify-center font-bold text-xs"
                    style={{ width: "35%" }}
                  >
                    Lô Part 3
                  </div>

                  {/* Setup Time Block */}
                  {progress >= 35 && (
                    <div
                      className="absolute top-1 bottom-1 rounded-md bg-muted border border-signal-amber text-signal-amber flex items-center justify-center font-bold text-[0.65rem] gap-1 px-1 transition-all animate-pulse"
                      style={{ left: "35%", width: "25%" }}
                    >
                      <Wrench className="h-3 w-3 shrink-0" />
                      Setup / Đổi khuôn (15 ph)
                    </div>
                  )}

                  {/* Lot Part_4 */}
                  {progress >= 60 && (
                    <div
                      className="absolute top-1 bottom-1 rounded-md bg-signal-amber text-foreground flex items-center justify-center font-bold text-xs transition-all animate-in zoom-in-95"
                      style={{ left: "60%", width: `${Math.min(35, (progress - 60) * 2.5)}%` }}
                    >
                      Lô Part 4
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: MAX WAITING TIME ANIMATION */}
          {activeTab === "timewindow" && (
            <div className="space-y-4 font-mono text-xs">
              <div className="flex items-center gap-3">
                <span className="w-28 shrink-0 font-bold text-foreground">Bước 1: Rửa Hóa Chất</span>
                <div className="flex-1 h-10 rounded-xl border border-border bg-muted/30 relative flex items-center overflow-hidden">
                  <div
                    className="absolute top-1 bottom-1 left-0 rounded-md bg-signal-teal text-white flex items-center justify-center font-bold text-xs"
                    style={{ width: "30%" }}
                  >
                    Lô A: Xử lý xong t=30%
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="w-28 shrink-0 font-bold text-foreground">Bước 2: Lò Nung</span>
                <div className="flex-1 h-10 rounded-xl border border-border bg-muted/30 relative flex items-center overflow-hidden">
                  {/* Max Wait Window indicator */}
                  <div
                    className="absolute top-1 bottom-1 bg-signal-amber/20 border-x border-signal-amber/60 flex items-center justify-center text-[0.65rem] font-bold text-signal-amber"
                    style={{ left: "30%", width: "40%" }}
                  >
                    ⏱️ Khung giờ cho phép (W_max = 30 phút)
                  </div>

                  {progress >= 50 && (
                    <div
                      className="absolute top-1 bottom-1 rounded-md bg-signal-teal text-white flex items-center justify-center font-bold text-xs transition-all animate-in zoom-in-95 z-10"
                      style={{ left: "50%", width: "40%" }}
                    >
                      Lô A: Vào lò kịp lúc! (An toàn ✓)
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </VizFrame>
  )
}
