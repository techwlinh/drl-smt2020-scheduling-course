import { useCallback, useEffect, useRef, useState } from "react"
import { Play, Pause, StepForward, RotateCcw, ArrowRight, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { Rng, prefersReducedMotion } from "@/lib/rng"
import { cn } from "@/lib/utils"

/**
 * GridworldAgent — vòng lặp Agent–Environment kinh điển của RL, minh hoạ bằng
 * một "lane" trong fab: agent (lô hàng) di chuyển trên lưới tới đích "giao hàng".
 * Mỗi lần bấm "Bước" chỉ tiến MỘT nửa vòng lặp (Action hoặc State+Reward) để
 * người học thấy rõ Agent và Environment trao đổi với nhau ra sao.
 * Xác định (deterministic) theo seed — chỉ mang tính minh hoạ.
 */

interface GridworldAgentProps {
  seed?: number
  cols?: number
  rows?: number
  isVisible?: boolean
}

interface Cell {
  reward: number
}

type Phase = "action" | "response"
type Direction = "right" | "down" | "up" | "none"

interface Move {
  dx: number
  dy: number
  direction: Direction
}

const CELL = 52
const GAP = 4

const DIRECTION_LABEL: Record<Direction, string> = {
  right: "Sang phải →",
  down: "Xuống dưới ↓",
  up: "Lên trên ↑",
  none: "Đứng yên",
}

function LoopNode({
  title,
  subtitle,
  active,
}: {
  title: string
  subtitle: string
  active: boolean
}) {
  return (
    <div
      className={cn(
        "min-w-30 rounded-lg border px-3 py-2.5 text-center transition-colors sm:min-w-36",
        active ? "border-primary bg-primary/5" : "border-border bg-transparent"
      )}
    >
      <div className={cn("text-sm font-semibold", active ? "text-primary" : "text-foreground")}>
        {title}
      </div>
      <div className="text-[11px] text-muted-foreground">{subtitle}</div>
    </div>
  )
}

function LoopArrow({
  reverse,
  active,
  label,
}: {
  reverse?: boolean
  active: boolean
  label: string
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span
        className={cn(
          "whitespace-nowrap font-mono text-[10px] transition-colors",
          active ? "font-semibold text-primary" : "text-muted-foreground/70"
        )}
      >
        {label}
      </span>
      <div className="flex items-center gap-1">
        {reverse && (
          <ArrowLeft
            className={cn("h-3.5 w-3.5 shrink-0 transition-colors", active ? "text-primary" : "text-muted-foreground/40")}
          />
        )}
        <span
          className={cn("h-px w-8 transition-colors sm:w-14", active ? "bg-primary" : "bg-border")}
        />
        {!reverse && (
          <ArrowRight
            className={cn("h-3.5 w-3.5 shrink-0 transition-colors", active ? "text-primary" : "text-muted-foreground/40")}
          />
        )}
      </div>
    </div>
  )
}

export function GridworldAgent({ seed = 42, cols = 6, rows = 4, isVisible }: GridworldAgentProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [pos, setPos] = useState({ x: 0, y: Math.floor(rows / 2) })
  const [total, setTotal] = useState(0)
  const [steps, setSteps] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [done, setDone] = useState(false)

  // Vòng lặp được chia làm 2 nửa-bước: agent gửi Action, rồi environment trả
  // về State + Reward. `phase` quyết định nửa-bước SẮP xảy ra khi bấm "Bước".
  const [phase, setPhase] = useState<Phase>("action")
  const [activeArrow, setActiveArrow] = useState<"action" | "response" | null>(null)
  const [actionCaption, setActionCaption] = useState("Action")
  const [responseCaption, setResponseCaption] = useState("State, Reward")
  const [log, setLog] = useState<string[]>([])
  const pendingMoveRef = useRef<Move | null>(null)

  const goal = { x: cols - 1, y: Math.floor(rows / 2) }

  // Build a deterministic reward grid: small step penalty, big goal reward.
  const gridRef = useRef<Cell[][]>([])
  if (gridRef.current.length === 0) {
    const rng = new Rng(seed)
    gridRef.current = Array.from({ length: rows }, (_, y) =>
      Array.from({ length: cols }, (_, x) => {
        if (x === goal.x && y === goal.y) return { reward: 100 }
        // occasional "scrap" cells with negative reward
        return { reward: rng.next() < 0.18 ? -10 : -1 }
      })
    )
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const styles = getComputedStyle(document.documentElement)
    const isDark = document.documentElement.classList.contains("dark")

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const cell = gridRef.current[y][x]
        const px = x * (CELL + GAP)
        const py = y * (CELL + GAP)

        // color by reward
        if (x === goal.x && y === goal.y) {
          ctx.fillStyle = "#22c55e"
        } else if (cell.reward <= -10) {
          ctx.fillStyle = isDark ? "#7f1d1d" : "#fecaca"
        } else {
          ctx.fillStyle = isDark ? "#27272a" : "#f4f4f5"
        }
        ctx.fillRect(px, py, CELL, CELL)

        // reward label
        ctx.fillStyle = isDark ? "#a1a1aa" : "#71717a"
        ctx.font = "11px ui-sans-serif, system-ui"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        const label = x === goal.x && y === goal.y ? "SHIP +100" : String(cell.reward)
        ctx.fillText(label, px + CELL / 2, py + CELL / 2)
      }
    }

    // agent
    const ax = pos.x * (CELL + GAP)
    const ay = pos.y * (CELL + GAP)
    ctx.fillStyle = styles.getPropertyValue("--color-primary")?.trim() || "#6366f1"
    ctx.beginPath()
    ctx.arc(ax + CELL / 2, ay + CELL / 2, CELL / 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = "#ffffff"
    ctx.font = "bold 10px ui-sans-serif, system-ui"
    ctx.fillText("LOT", ax + CELL / 2, ay + CELL / 2)
  }, [pos, cols, rows, goal.x, goal.y])

  useEffect(() => {
    draw()
  }, [draw])

  const pushLog = useCallback((line: string) => {
    setLog((prev) => [line, ...prev].slice(0, 4))
  }, [])

  // Chính sách greedy đơn giản, xác định: luôn tiến một ô về phía đích.
  const decideMove = useCallback(
    (p: { x: number; y: number }): Move => {
      if (p.x < goal.x) return { dx: 1, dy: 0, direction: "right" }
      if (p.y < goal.y) return { dx: 0, dy: 1, direction: "down" }
      if (p.y > goal.y) return { dx: 0, dy: -1, direction: "up" }
      return { dx: 0, dy: 0, direction: "none" }
    },
    [goal.x, goal.y]
  )

  // Mỗi lần gọi chỉ thực hiện MỘT nửa vòng lặp: nửa "action" (agent quyết
  // định & gửi hành động) hoặc nửa "response" (environment chuyển trạng thái
  // & trả reward) — để hai mũi tên trong sơ đồ sáng lên tuần tự, dễ theo dõi.
  const advance = useCallback(() => {
    if (done) return

    if (phase === "action") {
      const move = decideMove(pos)
      pendingMoveRef.current = move
      setActiveArrow("action")
      setActionCaption(`Action: ${DIRECTION_LABEL[move.direction]}`)
      pushLog(`Bước ${steps + 1} · Agent quan sát (${pos.x}, ${pos.y}) → chọn hành động: ${DIRECTION_LABEL[move.direction]}`)
      setPhase("response")
      return
    }

    // phase === "response": environment nhận action, chuyển state & trả reward
    const move = pendingMoveRef.current ?? decideMove(pos)
    const nx = pos.x + move.dx
    const ny = pos.y + move.dy
    const reward = gridRef.current[ny][nx].reward
    const reachedGoal = nx === goal.x && ny === goal.y

    setPos({ x: nx, y: ny })
    setTotal((t) => t + reward)
    setSteps((s) => s + 1)
    setActiveArrow("response")
    setResponseCaption(`State (${nx}, ${ny}) · Reward ${reward > 0 ? "+" : ""}${reward}`)
    pushLog(
      `Environment phản hồi · Trạng thái mới (${nx}, ${ny}) · Reward ${reward > 0 ? "+" : ""}${reward}${
        reachedGoal ? " · Đã giao lô! 🎉" : ""
      }`
    )
    pendingMoveRef.current = null
    if (reachedGoal) {
      setDone(true)
      setPlaying(false)
    }
    setPhase("action")
  }, [done, phase, pos, decideMove, goal.x, goal.y, steps, pushLog])

  // auto-play loop (respects reduced-motion by disabling autoplay)
  useEffect(() => {
    if (!playing || done || isVisible === false) return
    if (prefersReducedMotion()) {
      setPlaying(false)
      return
    }
    const timer = window.setInterval(advance, 500)
    return () => window.clearInterval(timer)
  }, [playing, done, isVisible, advance])

  const reset = () => {
    setPos({ x: 0, y: Math.floor(rows / 2) })
    setTotal(0)
    setSteps(0)
    setDone(false)
    setPlaying(false)
    setPhase("action")
    setActiveArrow(null)
    setActionCaption("Action")
    setResponseCaption("State, Reward")
    setLog([])
    pendingMoveRef.current = null
  }

  const statusText = done
    ? "Agent đã tới đích — bấm Reset để chạy lại vòng lặp."
    : phase === "action"
      ? "Nhấn “Bước” để Agent quan sát state hiện tại và chọn Action."
      : "Nhấn “Bước” để Environment nhận Action, đổi state mới và trả Reward."

  return (
    <VizFrame
      title="Vòng lặp Agent – Environment: Action & Reward, từng bước một"
      honestyLabel="Minh hoạ — demo có seed cố định, không phải huấn luyện DRL thật"
      controls={
        <>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPlaying((p) => !p)}
            disabled={done}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? "Tạm dừng" : "Chạy tự động"}
          </Button>
          <Button size="sm" variant="outline" onClick={advance} disabled={done}>
            <StepForward className="h-4 w-4" />
            Bước
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </>
      }
      textSummary={
        <span>
          Vị trí: ({pos.x}, {pos.y}) · Số bước: {steps} · Tổng reward:{" "}
          <strong>{total}</strong>
          {done && " · Đã tới đích giao hàng!"}
        </span>
      }
    >
      <div className="space-y-6">
        {/* Sơ đồ vòng lặp Agent <-> Environment: 2 mũi tên = 2 nửa-bước */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center justify-center gap-3 sm:gap-6">
            <LoopNode title="Tác nhân" subtitle="Agent · bộ điều độ" active={phase === "action" && !done} />
            <div className="flex flex-col gap-4">
              <LoopArrow active={activeArrow === "action"} label={actionCaption} />
              <LoopArrow reverse active={activeArrow === "response"} label={responseCaption} />
            </div>
            <LoopNode title="Môi trường" subtitle="Nhà máy SMT2020" active={phase === "response" && !done} />
          </div>
          <p className="text-center text-xs text-muted-foreground" aria-live="polite">
            {statusText}
          </p>
        </div>

        <div className="overflow-x-auto">
          <canvas
            ref={canvasRef}
            width={cols * (CELL + GAP)}
            height={rows * (CELL + GAP)}
            className="mx-auto block"
            role="img"
            aria-label={`Lưới ${cols} cột x ${rows} hàng. Agent ở cột ${pos.x}, hàng ${pos.y}. Tổng reward ${total}.`}
          />
        </div>

        {log.length > 0 && (
          <ul className="space-y-1 border-t border-border/70 pt-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
            {log.map((line, i) => (
              <li key={`${i}-${line}`} className={i === 0 ? "text-foreground" : undefined}>
                {line}
              </li>
            ))}
          </ul>
        )}
      </div>
    </VizFrame>
  )
}
