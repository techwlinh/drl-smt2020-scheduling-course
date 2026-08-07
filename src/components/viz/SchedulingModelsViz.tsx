import { useState, useEffect } from "react"
import { Play, Pause, RotateCcw, CheckCircle2, Sparkles, Layers, Clock, MousePointer, Hand, Check, AlertCircle, BookOpen, ChevronRight, HelpCircle } from "lucide-react"
import katex from "katex"
import "katex/dist/katex.min.css"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type ModelType = "fsp" | "jsp" | "fjsp"
export type InteractionMode = "auto" | "manual"

function MathFormula({ math }: { math: string }) {
  try {
    const html = katex.renderToString(math, { throwOnError: false })
    return <span dangerouslySetInnerHTML={{ __html: html }} />
  } catch {
    return <span>{math}</span>
  }
}

interface Job {
  id: string
  name: string
  color: string
  bgColor: string
  borderColor: string
  routeText: string
  ops: { opId: string; opName: string; allowedMachines: string[]; duration: number }[]
}

interface PlacedTask {
  jobId: string
  opId: string
  machineId: string
  start: number
  end: number
  bgColor: string
  color: string
  label: string
}

export function SchedulingModelsViz({ isVisible }: { isVisible?: boolean }) {
  const [tutMode, setTutMode] = useState<"tutorial" | "free">("tutorial")
  const [tutStep, setTutStep] = useState<1 | 2 | 3>(1)
  const [activeTab, setActiveTab] = useState<ModelType>("fsp")
  const [mode, setMode] = useState<InteractionMode>("auto")
  const [isPlaying, setIsPlaying] = useState(true)
  const [stepIndex, setStepIndex] = useState(0)
  const [feedbackMsg, setFeedbackMsg] = useState<string>("")
  const [feedbackType, setFeedbackType] = useState<"info" | "success" | "error">("info")

  // Drag State for Manual Mode
  const [draggedJobId, setDraggedJobId] = useState<string | null>(null)
  const [manualPlacedTasks, setManualPlacedTasks] = useState<PlacedTask[]>([])

  // Reset state when switching tab or mode
  const handleTabChange = (tab: ModelType) => {
    setActiveTab(tab)
    setStepIndex(0)
    setIsPlaying(true)
    setManualPlacedTasks([])
    setFeedbackMsg("")
  }

  const handleModeChange = (newMode: InteractionMode) => {
    setMode(newMode)
    setStepIndex(0)
    setIsPlaying(newMode === "auto")
    setManualPlacedTasks([])
    setFeedbackMsg("")
  }

  // Model Mathematical Definitions & Text Explanations
  const modelText: Record<ModelType, {
    title: string
    formula: string
    description: string
    example: string
    keyTakeaway: string
  }> = {
    fsp: {
      title: "1. Lập lịch dây chuyền (Flow-Shop Scheduling - FSP)",
      formula: "M_1 \\to M_2 \\to \\cdots \\to M_m",
      description: "Mọi công việc đều đi qua cùng một trình tự máy cố định. Trình tự này hoàn toàn tuyến tính và đồng nhất cho toàn bộ các sản phẩm xuất xưởng.",
      example: "Ví dụ: Mọi lô hàng (Lô A, B, C) đều bắt buộc đi từ Nhóm 1 (Quang khắc) → Nhóm 2 (Khắc) → Nhóm 3 (Cấy Ion). Thời gian xử lý công việc i trên máy j được ký hiệu là p_{ij}.",
      keyTakeaway: "Đặc điểm: Không có sự đan xen lộ trình. Quyết định duy nhất là sắp xếp thứ tự các lô hàng ở đầu dây chuyền.",
    },
    jsp: {
      title: "2. Lập lịch phân xưởng (Job-Shop Scheduling - JSP)",
      formula: "O_{i1}, O_{i2}, \\dots, O_{i,n_i} \\quad (\\mu(i,j))",
      description: "Mỗi công việc có một lộ trình (route) riêng biệt, không bắt buộc giống nhau. Mỗi công đoạn (operation) O_{ij} được gắn cứng vào một máy duy nhất \\mu(i,j).",
      example: "Ví dụ: Lô hàng A đi M1 → M2 → M3, nhưng Lô hàng B lại đi M2 → M1 → M3. Việc cắt ngang lộ trình này dễ tạo ra các khoảng thời gian chờ (Idle) và nút thắt cổ chai.",
      keyTakeaway: "Đặc điểm: Cần ưu tiên xếp lịch theo từng máy vì xảy ra xung đột khi các lô hàng đan xen lộ trình.",
    },
    fjsp: {
      title: "3. Lập lịch phân xưởng linh hoạt (Flexible Job-Shop - FJSP · SMT2020)",
      formula: "M_{ij} \\subseteq M \\quad (\\text{SMT2020})",
      description: "Đây là mô hình gần nhất với thực tế nhà máy bán dẫn SMT2020. Giống như JSP, mỗi sản phẩm có lộ trình riêng. Tuy nhiên, mỗi công đoạn O_{ij} không bị gắn cứng vào 1 máy duy nhất mà có thể chọn bất kỳ máy khả thi nào M_{ij} \\subseteq M trong cùng một nhóm thiết bị.",
      example: "Ví dụ: Công đoạn quang khắc của lô hàng có thể chạy trên M1a hoặc M1b. Nếu M1a bận, lô hàng lập tức được phân bổ linh hoạt sang M1b!",
      keyTakeaway: "Đặc điểm: Tăng tối đa độ linh hoạt nhưng đòi hỏi bài toán kép: Vừa gán máy (Machine Assignment) vừa sắp xếp thứ tự (Sequencing).",
    },
  }

  // Jobs Definitions
  const jobsData: Record<ModelType, Job[]> = {
    fsp: [
      {
        id: "JA",
        name: "Lô A (Quy trình FSP)",
        color: "text-signal-teal",
        bgColor: "bg-signal-teal",
        borderColor: "border-signal-teal",
        routeText: "M1 (Litho) → M2 (Etch) → M3 (Ion)",
        ops: [
          { opId: "JA-1", opName: "A: Op 1", allowedMachines: ["M1"], duration: 30 },
          { opId: "JA-2", opName: "A: Op 2", allowedMachines: ["M2"], duration: 30 },
          { opId: "JA-3", opName: "A: Op 3", allowedMachines: ["M3"], duration: 30 },
        ],
      },
      {
        id: "JB",
        name: "Lô B (Quy trình FSP)",
        color: "text-signal-amber",
        bgColor: "bg-signal-amber",
        borderColor: "border-signal-amber",
        routeText: "M1 (Litho) → M2 (Etch) → M3 (Ion)",
        ops: [
          { opId: "JB-1", opName: "B: Op 1", allowedMachines: ["M1"], duration: 30 },
          { opId: "JB-2", opName: "B: Op 2", allowedMachines: ["M2"], duration: 25 },
          { opId: "JB-3", opName: "B: Op 3", allowedMachines: ["M3"], duration: 15 },
        ],
      },
      {
        id: "JC",
        name: "Lô C (Quy trình FSP)",
        color: "text-alert-coral",
        bgColor: "bg-alert-coral",
        borderColor: "border-alert-coral",
        routeText: "M1 (Litho) → M2 (Etch) → M3 (Ion)",
        ops: [
          { opId: "JC-1", opName: "C: Op 1", allowedMachines: ["M1"], duration: 30 },
          { opId: "JC-2", opName: "C: Op 2", allowedMachines: ["M2"], duration: 15 },
        ],
      },
    ],
    jsp: [
      {
        id: "JA",
        name: "Lô A (Quy trình riêng A)",
        color: "text-signal-teal",
        bgColor: "bg-signal-teal",
        borderColor: "border-signal-teal",
        routeText: "M1 (Litho) → M2 (Etch) → M3 (Ion)",
        ops: [
          { opId: "JA-1", opName: "A: Op 1", allowedMachines: ["M1"], duration: 30 },
          { opId: "JA-2", opName: "A: Op 2", allowedMachines: ["M2"], duration: 30 },
          { opId: "JA-3", opName: "A: Op 3", allowedMachines: ["M3"], duration: 30 },
        ],
      },
      {
        id: "JB",
        name: "Lô B (Quy trình riêng B)",
        color: "text-signal-amber",
        bgColor: "bg-signal-amber",
        borderColor: "border-signal-amber",
        routeText: "M2 (Etch) → M1 (Litho) → M3 (Ion)",
        ops: [
          { opId: "JB-1", opName: "B: Op 1", allowedMachines: ["M2"], duration: 30 },
          { opId: "JB-2", opName: "B: Op 2", allowedMachines: ["M1"], duration: 30 },
          { opId: "JB-3", opName: "B: Op 3", allowedMachines: ["M3"], duration: 15 },
        ],
      },
      {
        id: "JC",
        name: "Lô C (Quy trình riêng C)",
        color: "text-alert-coral",
        bgColor: "bg-alert-coral",
        borderColor: "border-alert-coral",
        routeText: "M3 (Ion) → M2 (Etch) → M1 (Litho)",
        ops: [
          { opId: "JC-1", opName: "C: Op 1", allowedMachines: ["M3"], duration: 30 },
          { opId: "JC-2", opName: "C: Op 2", allowedMachines: ["M2"], duration: 25 },
          { opId: "JC-3", opName: "C: Op 3", allowedMachines: ["M1"], duration: 15 },
        ],
      },
    ],
    fjsp: [
      {
        id: "JA",
        name: "Lô A (Litho → Etch)",
        color: "text-signal-teal",
        bgColor: "bg-signal-teal",
        borderColor: "border-signal-teal",
        routeText: "Nhóm Litho (M1a/M1b) → Nhóm Etch (M2a/M2b)",
        ops: [
          { opId: "JA-1", opName: "A: Litho", allowedMachines: ["M1a", "M1b"], duration: 35 },
          { opId: "JA-2", opName: "A: Etch", allowedMachines: ["M2a", "M2b"], duration: 35 },
        ],
      },
      {
        id: "JB",
        name: "Lô B (Etch → Litho)",
        color: "text-signal-amber",
        bgColor: "bg-signal-amber",
        borderColor: "border-signal-amber",
        routeText: "Nhóm Etch (M2a/M2b) → Nhóm Litho (M1a/M1b)",
        ops: [
          { opId: "JB-1", opName: "B: Etch", allowedMachines: ["M2a", "M2b"], duration: 35 },
          { opId: "JB-2", opName: "B: Litho", allowedMachines: ["M1a", "M1b"], duration: 30 },
        ],
      },
      {
        id: "JC",
        name: "Lô C (Litho → Etch)",
        color: "text-alert-coral",
        bgColor: "bg-alert-coral",
        borderColor: "border-alert-coral",
        routeText: "Nhóm Litho (M1a/M1b) → Nhóm Etch (M2a/M2b)",
        ops: [
          { opId: "JC-1", opName: "C: Litho", allowedMachines: ["M1a", "M1b"], duration: 30 },
          { opId: "JC-2", opName: "C: Etch", allowedMachines: ["M2a", "M2b"], duration: 25 },
        ],
      },
    ],
  }

  // Sequential Step Placement Sequence for Auto Mode
  const autoSequence: Record<ModelType, PlacedTask[]> = {
    fsp: [
      { jobId: "JA", opId: "JA-1", machineId: "M1", start: 0, end: 30, bgColor: "bg-signal-teal", color: "text-white", label: "Lô A: Op 1 (Litho)" },
      { jobId: "JA", opId: "JA-2", machineId: "M2", start: 30, end: 60, bgColor: "bg-signal-teal", color: "text-white", label: "Lô A: Op 2 (Etch)" },
      { jobId: "JB", opId: "JB-1", machineId: "M1", start: 30, end: 60, bgColor: "bg-signal-amber", color: "text-white", label: "Lô B: Op 1 (Litho)" },
      { jobId: "JA", opId: "JA-3", machineId: "M3", start: 60, end: 90, bgColor: "bg-signal-teal", color: "text-white", label: "Lô A: Op 3 (Ion)" },
      { jobId: "JB", opId: "JB-2", machineId: "M2", start: 60, end: 85, bgColor: "bg-signal-amber", color: "text-white", label: "Lô B: Op 2 (Etch)" },
      { jobId: "JC", opId: "JC-1", machineId: "M1", start: 60, end: 90, bgColor: "bg-alert-coral", color: "text-white", label: "Lô C: Op 1 (Litho)" },
      { jobId: "JB", opId: "JB-3", machineId: "M3", start: 85, end: 100, bgColor: "bg-signal-amber", color: "text-white", label: "Lô B: Op 3 (Ion)" },
      { jobId: "JC", opId: "JC-2", machineId: "M2", start: 85, end: 100, bgColor: "bg-alert-coral", color: "text-white", label: "Lô C: Op 2 (Etch)" },
    ],
    jsp: [
      { jobId: "JA", opId: "JA-1", machineId: "M1", start: 0, end: 30, bgColor: "bg-signal-teal", color: "text-white", label: "Lô A: Op 1" },
      { jobId: "JB", opId: "JB-1", machineId: "M2", start: 0, end: 30, bgColor: "bg-signal-amber", color: "text-white", label: "Lô B: Op 1" },
      { jobId: "JC", opId: "JC-1", machineId: "M3", start: 0, end: 30, bgColor: "bg-alert-coral", color: "text-white", label: "Lô C: Op 1" },
      { jobId: "JA", opId: "JA-2", machineId: "M2", start: 30, end: 60, bgColor: "bg-signal-teal", color: "text-white", label: "Lô A: Op 2" },
      { jobId: "JB", opId: "JB-2", machineId: "M1", start: 30, end: 60, bgColor: "bg-signal-amber", color: "text-white", label: "Lô B: Op 2" },
      { jobId: "JC", opId: "JC-2", machineId: "M2", start: 60, end: 85, bgColor: "bg-alert-coral", color: "text-white", label: "Lô C: Op 2" },
      { jobId: "JA", opId: "JA-3", machineId: "M3", start: 60, end: 90, bgColor: "bg-signal-teal", color: "text-white", label: "Lô A: Op 3" },
      { jobId: "JC", opId: "JC-3", machineId: "M1", start: 85, end: 100, bgColor: "bg-alert-coral", color: "text-white", label: "Lô C: Op 3" },
    ],
    fjsp: [
      { jobId: "JA", opId: "JA-1", machineId: "M1a", start: 0, end: 35, bgColor: "bg-signal-teal", color: "text-white", label: "Lô A: Litho (M1a)" },
      { jobId: "JC", opId: "JC-1", machineId: "M1b", start: 0, end: 30, bgColor: "bg-alert-coral", color: "text-white", label: "Lô C: Litho (M1b linh hoạt!)" },
      { jobId: "JB", opId: "JB-1", machineId: "M2b", start: 0, end: 35, bgColor: "bg-signal-amber", color: "text-white", label: "Lô B: Etch (M2b)" },
      { jobId: "JA", opId: "JA-2", machineId: "M2a", start: 35, end: 70, bgColor: "bg-signal-teal", color: "text-white", label: "Lô A: Etch (M2a)" },
      { jobId: "JB", opId: "JB-2", machineId: "M1b", start: 35, end: 65, bgColor: "bg-signal-amber", color: "text-white", label: "Lô B: Litho (M1b)" },
      { jobId: "JC", opId: "JC-2", machineId: "M2a", start: 70, end: 95, bgColor: "bg-alert-coral", color: "text-white", label: "Lô C: Etch (M2a)" },
    ],
  }

  const currentSequence = autoSequence[activeTab]
  const currentText = modelText[activeTab]

  // Timer loop for Auto Mode
  useEffect(() => {
    if (mode !== "auto" || !isPlaying || isVisible === false) return
    const interval = setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= currentSequence.length) return 0
        return prev + 1
      })
    }, 1200)
    return () => clearInterval(interval)
  }, [mode, isPlaying, isVisible, currentSequence.length])

  // Get current active tasks for Auto Mode
  const activePlacedTasks = mode === "auto"
    ? currentSequence.slice(0, stepIndex)
    : manualPlacedTasks

  // Machines list based on model
  const machines = activeTab === "fsp"
    ? [
        { id: "M1", name: "Quang khắc (Litho M1)", group: "Group 1" },
        { id: "M2", name: "Khắc ăn mòn (Etch M2)", group: "Group 2" },
        { id: "M3", name: "Cấy Ion (Ion Imp M3)", group: "Group 3" },
      ]
    : activeTab === "jsp"
    ? [
        { id: "M1", name: "Quang khắc (Litho M1)", group: "Group 1" },
        { id: "M2", name: "Khắc ăn mòn (Etch M2)", group: "Group 2" },
        { id: "M3", name: "Cấy Ion (Ion Imp M3)", group: "Group 3" },
      ]
    : [
        { id: "M1a", name: "Quang khắc M1a", group: "Group Litho" },
        { id: "M1b", name: "Quang khắc M1b (Song song)", group: "Group Litho" },
        { id: "M2a", name: "Khắc ăn mòn M2a", group: "Group Etch" },
        { id: "M2b", name: "Khắc ăn mòn M2b (Song song)", group: "Group Etch" },
      ]

  // Manual Drag and Drop Handlers
  const handleDropOnMachine = (targetMachineId: string) => {
    if (!draggedJobId) return

    const jobs = jobsData[activeTab]
    const job = jobs.find((j) => j.id === draggedJobId)
    if (!job) return

    // Find next unplaced operation for this job
    const placedOpsForJob = manualPlacedTasks.filter((t) => t.jobId === draggedJobId)
    const nextOpIndex = placedOpsForJob.length

    if (nextOpIndex >= job.ops.length) {
      setFeedbackMsg(`Lô hàng ${job.id} đã hoàn tất mọi công đoạn!`)
      setFeedbackType("error")
      setDraggedJobId(null)
      return
    }

    const nextOp = job.ops[nextOpIndex]

    // Check if machine is allowed for this operation
    if (!nextOp.allowedMachines.includes(targetMachineId)) {
      setFeedbackMsg(`❌ Lỗi quy trình: Công đoạn ${nextOp.opName} không được phép chạy trên máy ${targetMachineId}! Máy cho phép: [${nextOp.allowedMachines.join(", ")}]`)
      setFeedbackType("error")
      setDraggedJobId(null)
      return
    }

    // Find latest end time on target machine and for this job
    const tasksOnMachine = manualPlacedTasks.filter((t) => t.machineId === targetMachineId)
    const lastMachineEndTime = tasksOnMachine.reduce((max, t) => Math.max(max, t.end), 0)
    const lastJobEndTime = placedOpsForJob.reduce((max, t) => Math.max(max, t.end), 0)

    const startTime = Math.max(lastMachineEndTime, lastJobEndTime)
    const endTime = Math.min(100, startTime + nextOp.duration)

    const newTask: PlacedTask = {
      jobId: job.id,
      opId: nextOp.opId,
      machineId: targetMachineId,
      start: startTime,
      end: endTime,
      bgColor: job.bgColor,
      color: "text-white",
      label: `${job.id}: ${nextOp.opName}`,
    }

    setManualPlacedTasks((prev) => [...prev, newTask])
    setFeedbackMsg(`✅ Đã gán thành công ${job.id} (${nextOp.opName}) vào máy ${targetMachineId} từ t=${startTime}%!`)
    setFeedbackType("success")
    setDraggedJobId(null)
  }

  return (
    <VizFrame
      title="Khám Phá & Kéo Thả 3 Họ Bài Toán Lập Lịch"
      honestyLabel="Minh họa trực quan lý thuyết + công thức toán học + kéo thả điều phối"
      controls={
        <div className="flex items-center justify-between w-full flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={tutMode === "tutorial" ? "default" : "outline"}
              onClick={() => {
                setTutMode("tutorial")
                setTutStep(1)
                handleTabChange("fsp")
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

            {/* Mode Switcher */}
            <div className="flex items-center gap-1 bg-muted p-1 rounded-lg border">
              <button
                onClick={() => handleModeChange("auto")}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-all",
                  mode === "auto" ? "bg-signal-teal text-white shadow-xs" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <MousePointer className="h-3.5 w-3.5" />
                Auto Kéo Thả
              </button>
              <button
                onClick={() => handleModeChange("manual")}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-all",
                  mode === "manual" ? "bg-signal-amber text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Hand className="h-3.5 w-3.5" />
                Tự Tay Kéo Thả
              </button>
            </div>

            {mode === "auto" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsPlaying(!isPlaying)}
                className="gap-1 font-mono text-xs"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5 text-signal-amber" /> : <Play className="h-3.5 w-3.5 text-signal-teal" />}
                {isPlaying ? "Tạm dừng" : "Tự động thả"}
              </Button>
            )}

            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setStepIndex(0)
                setManualPlacedTasks([])
                setFeedbackMsg("")
              }}
              className="gap-1 font-mono text-xs text-muted-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại
            </Button>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <span>Đã gán: <strong className="text-foreground">{activePlacedTasks.length}</strong> công đoạn</span>
          </div>
        </div>
      }
      textSummary={
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-signal-teal shrink-0" />
          <span>
            {mode === "auto"
              ? "Chế độ Auto Kéo Thả: Quan sát các lô hàng được tự động gán vào Gantt Chart theo mô hình đã chọn."
              : "Chế độ Tự Tay Kéo Thả: Kéo các lô hàng từ danh sách chờ bên trên thả vào các hàng máy bên dưới!"}
          </span>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Guided Tutorial Stepper Header */}
        {tutMode === "tutorial" && (
          <div className="rounded-xl border border-signal-teal/30 bg-signal-teal/5 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1">
              {[
                { step: 1, label: "1. Mô hình FSP (Dây chuyền)", tab: "fsp" },
                { step: 2, label: "2. Mô hình JSP (Phân xưởng)", tab: "jsp" },
                { step: 3, label: "3. Mô hình FJSP (Linh hoạt SMT2020)", tab: "fjsp" },
              ].map((s) => {
                const isActive = tutStep === s.step
                const isDone = tutStep > s.step
                return (
                  <button
                    key={s.step}
                    onClick={() => {
                      setTutStep(s.step as 1 | 2 | 3)
                      handleTabChange(s.tab as ModelType)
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
                    <strong>📌 Bước 1: Mô hình Lập lịch Dây chuyền (Flow-Shop - FSP)</strong>
                    <br />
                    Mọi lô hàng (A, B, C) di chuyển theo cùng 1 trình tự máy cố định \(M_1 \to M_2 \to M_3\). Lộ trình tuyến tính đồng nhất nên không bị cắt ngang hay đan xen.
                  </p>
                )}
                {tutStep === 2 && (
                  <p>
                    <strong>📌 Bước 2: Mô hình Lập lịch Phân xưởng (Job-Shop - JSP)</strong>
                    <br />
                    Mỗi lô có lộ trình riêng biệt (Lô A: \(M_1 \to M_2 \to M_3\), Lô B: \(M_2 \to M_1 \to M_3\)). Các lô đi ngược hướng nhau tạo ra xung đột tài nguyên và thời gian máy rảnh (Idle).
                  </p>
                )}
                {tutStep === 3 && (
                  <p>
                    <strong>📌 Bước 3: Mô hình Phân xưởng Linh hoạt (Flexible Job-Shop - FJSP · SMT2020)</strong>
                    <br />
                    Mô hình nhà máy bán dẫn SMT2020 thực tế! Khi M1a bị bận, công đoạn Litho của Lô C tự động được phân bổ sang máy rảnh M1b thuộc cùng Nhóm thiết bị (Tool Group).
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {tutStep > 1 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const prev = (tutStep - 1) as 1 | 2 | 3
                      setTutStep(prev)
                      handleTabChange(prev === 1 ? "fsp" : prev === 2 ? "jsp" : "fjsp")
                    }}
                  >
                    Quay lại
                  </Button>
                )}
                {tutStep < 3 ? (
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => {
                      const next = (tutStep + 1) as 1 | 2 | 3
                      setTutStep(next)
                      handleTabChange(next === 1 ? "fsp" : next === 2 ? "jsp" : "fjsp")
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
          {(["fsp", "jsp", "fjsp"] as ModelType[]).map((tab) => {
            const isActive = activeTab === tab
            return (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                className={cn(
                  "flex flex-col items-center justify-center px-4 py-2 rounded-md text-xs font-medium transition-all",
                  isActive
                    ? "bg-signal-teal/15 text-signal-teal border border-signal-teal/30"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground border border-transparent"
                )}
              >
                <span className="font-mono text-[0.7rem]">
                  {tab === "fsp" ? "1. FSP" : tab === "jsp" ? "2. JSP" : "3. FJSP (SMT2020)"}
                </span>
                <span className="text-[0.75rem] font-medium mt-0.5 truncate hidden sm:block">
                  {tab === "fsp" ? "Flow-Shop" : tab === "jsp" ? "Job-Shop" : "Flexible Job-Shop"}
                </span>
              </button>
            )
          })}
        </div>

        {/* Detailed Mathematical & Textual Explanation Box with KaTeX */}
        <div className="rounded-lg border border-border bg-card/90 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
            <h4 className="text-base font-semibold text-foreground flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-signal-teal shrink-0" />
              {currentText.title}
            </h4>
            <div className="font-mono text-xs font-semibold text-signal-amber bg-signal-amber/10 px-3 py-1 rounded-md border border-signal-amber/20 flex items-center gap-1.5">
              <span>Công thức:</span>
              <MathFormula math={currentText.formula} />
            </div>
          </div>

          <p className="text-xs text-foreground/90 leading-relaxed font-sans">
            {currentText.description}
          </p>

          <p className="text-xs text-muted-foreground leading-relaxed italic bg-muted/30 p-3 rounded-lg border border-border/40">
            {currentText.example}
          </p>

          <div className="pt-2 text-xs font-semibold text-signal-teal font-mono flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            {currentText.keyTakeaway}
          </div>
        </div>

        {/* Feedback Message Bar */}
        {feedbackMsg && (
          <div
            className={cn(
              "p-3 rounded-lg border text-xs font-mono flex items-center gap-2 transition-all",
              feedbackType === "success"
                ? "bg-signal-teal/10 border-signal-teal/40 text-signal-teal"
                : feedbackType === "error"
                ? "bg-alert-coral/10 border-alert-coral/40 text-alert-coral"
                : "bg-muted border-border text-foreground"
            )}
          >
            {feedbackType === "success" ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* JOB QUEUE BUFFER (Danh sách lô hàng chờ kéo thả) */}
        <div className="p-4 rounded-lg border border-border bg-card/80 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold text-foreground flex items-center gap-2">
              <Layers className="h-4 w-4 text-signal-amber" />
              Hàng Chờ Lô Hàng (Waiting Job Queue Buffer)
            </span>
            <span className="text-[0.65rem] font-mono text-muted-foreground">
              {mode === "manual" ? "Nhấp hoặc kéo thả lô hàng vào máy" : "Auto Dispatching..."}
            </span>
          </div>

          <div className="flex flex-wrap gap-3">
            {jobsData[activeTab].map((job) => {
              const placedOpsCount = activePlacedTasks.filter((t) => t.jobId === job.id).length
              const isFullyPlaced = placedOpsCount === job.ops.length
              const isSelectedForDrag = draggedJobId === job.id

              return (
                <div
                  key={job.id}
                  draggable={mode === "manual" && !isFullyPlaced}
                  onDragStart={() => setDraggedJobId(job.id)}
                  onClick={() => {
                    if (mode === "manual" && !isFullyPlaced) {
                      setDraggedJobId(isSelectedForDrag ? null : job.id)
                    }
                  }}
                  className={cn(
                    "p-3 rounded-lg border transition-all relative cursor-pointer select-none space-y-2 flex-1 min-w-[180px]",
                    job.borderColor,
                    isFullyPlaced
                      ? "opacity-50 bg-muted/40 border-dashed"
                      : isSelectedForDrag
                      ? "border-signal-amber bg-card"
                      : "bg-card hover:border-signal-teal/60"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className={cn("font-mono text-xs font-semibold", job.color)}>
                      {job.id}
                    </span>
                    {isFullyPlaced ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[0.65rem] text-signal-teal bg-signal-teal/10 px-1.5 py-0.5 rounded">
                        <CheckCircle2 className="h-3 w-3" /> Đã xếp xong
                      </span>
                    ) : (
                      <span className="font-mono text-[0.65rem] text-muted-foreground">
                        {placedOpsCount}/{job.ops.length} Op
                      </span>
                    )}
                  </div>

                  <p className="text-[0.75rem] font-semibold text-foreground truncate">
                    {job.name}
                  </p>

                  <div className="text-[0.65rem] font-mono text-muted-foreground bg-muted px-2 py-1 rounded">
                    Lộ trình: {job.routeText}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* GANTT CHART TARGET MACHINES (Khu vực nhận thả lô hàng) */}
        <div className="rounded-xl border border-border bg-card/90 p-5 space-y-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <span className="font-mono text-xs font-bold text-foreground flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-signal-teal" />
              Sơ Đồ Gantt Chart (Kéo Thả Công Việc Vào Máy)
            </span>
            <span className="font-mono text-[0.65rem] text-signal-teal bg-signal-teal/10 px-2 py-0.5 rounded border border-signal-teal/20">
              TARGET GANTT TRACKS
            </span>
          </div>

          {/* Time Axis Ruler */}
          <div className="grid grid-cols-12 gap-1 text-[0.65rem] font-mono text-muted-foreground border-b border-border/40 pb-1.5 pl-28">
            <span>t=0</span>
            <span>t=10</span>
            <span>t=20</span>
            <span>t=30</span>
            <span>t=40</span>
            <span>t=50</span>
            <span>t=60</span>
            <span>t=70</span>
            <span>t=80</span>
            <span>t=90</span>
            <span className="col-span-2 text-right">t=100</span>
          </div>

          {/* Machine Rows */}
          <div className="space-y-3">
            {machines.map((m) => {
              const tasksOnThisMachine = activePlacedTasks.filter((t) => t.machineId === m.id)
              const isTargetHovered = draggedJobId !== null

              return (
                <div key={m.id} className="flex items-center gap-2">
                  {/* Machine Y-Axis Label */}
                  <div className="w-28 shrink-0 flex flex-col justify-center">
                    <span className="font-mono text-xs font-bold text-foreground truncate">
                      {m.id}
                    </span>
                    <span className="text-[0.65rem] text-muted-foreground truncate">
                      {m.name}
                    </span>
                  </div>

                  {/* Machine Drop Track */}
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropOnMachine(m.id)}
                    onClick={() => {
                      if (draggedJobId) handleDropOnMachine(m.id)
                    }}
                    className={cn(
                      "flex-1 h-10 rounded-xl border transition-all relative overflow-hidden flex items-center",
                      isTargetHovered
                        ? "border-signal-amber border-dashed bg-signal-amber/5 hover:bg-signal-amber/15 cursor-pointer ring-1 ring-signal-amber/40"
                        : "border-border/60 bg-muted/30"
                    )}
                  >
                    <div className="absolute inset-0 bg-dispatch-grid opacity-20 pointer-events-none" />

                    {tasksOnThisMachine.length === 0 && (
                      <span className="font-mono text-[0.65rem] text-muted-foreground/50 italic px-3 pointer-events-none">
                        {isTargetHovered ? "Thả lô hàng vào đây..." : "Thả công đoạn vào máy này"}
                      </span>
                    )}

                    {/* Render Placed Gantt Task Bars */}
                    {tasksOnThisMachine.map((t, idx) => (
                      <div
                        key={idx}
                        className={cn(
                          "absolute top-1 bottom-1 rounded-md flex items-center justify-center text-[0.65rem] font-mono font-bold transition-all px-2 shadow-sm border animate-in zoom-in-95 duration-200",
                          t.bgColor,
                          t.color
                        )}
                        style={{
                          left: `${t.start}%`,
                          width: `${t.end - t.start}%`,
                        }}
                      >
                        <span className="truncate">{t.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Model Comparison Outcome Card */}
        <div className="rounded-xl border border-border bg-card/60 p-4 flex flex-col gap-2 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-signal-teal" /> Kết quả Phân tích Mô hình ({activeTab.toUpperCase()}):
            </span>
            <span className="font-mono text-[10px] text-muted-foreground uppercase">{activeTab} Model Summary</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
            <div className="p-2 rounded bg-background border border-border">
              <span className="text-[10px] text-muted-foreground block">Đặc điểm Lộ trình</span>
              <strong className="text-foreground">
                {activeTab === "fsp" ? "Đồng nhất (M1→M2→M3)" : activeTab === "jsp" ? "Cắt ngang riêng biệt" : "Linh hoạt nhóm máy (SMT2020)"}
              </strong>
            </div>
            <div className="p-2 rounded bg-background border border-border">
              <span className="text-[10px] text-muted-foreground block">Xung đột & Xử lý Nghẽn</span>
              <strong className={activeTab === "fjsp" ? "text-emerald-400" : activeTab === "fsp" ? "text-blue-400" : "text-amber-400"}>
                {activeTab === "fsp" ? "Không có đan xen" : activeTab === "jsp" ? "Dễ tắc nghẽn ở máy chung" : "Tự động phân bổ sang máy rảnh"}
              </strong>
            </div>
            <div className="p-2 rounded bg-background border border-border">
              <span className="text-[10px] text-muted-foreground block">Đánh giá Hiệu năng</span>
              <strong className="text-signal-teal">
                {activeTab === "fsp" ? "Tốt cho dây chuyền đơn" : activeTab === "jsp" ? "Phức tạp, thời gian chờ lớn" : "Tối ưu nhất cho Fab bán dẫn"}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
