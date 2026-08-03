import { useCallback, useEffect, useState } from "react"
import { Play, Pause, StepForward, RotateCcw, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { prefersReducedMotion } from "@/lib/rng"
import { cn } from "@/lib/utils"

/**
 * RlScheduleBoardViz — a side-by-side dispatch board. A fixed heuristic (FIFO)
 * builds one schedule; a learned RL policy builds another on the same lots,
 * grouping families to avoid setups and pulling the hot lot forward. Reveal it
 * step by step to see the RL schedule finish sooner and keep the hot lot on
 * time. Deterministic scenario — illustrative, not a real trained agent.
 */

const S = 3 // family-change setup time

interface Lot {
  id: number
  label: string
  fam: "A" | "B"
  p: number
  due: number
  color: string
  hot?: boolean
}

const LOTS: Lot[] = [
  { id: 0, label: "L1", fam: "A", p: 5, due: 25, color: "#6366f1" },
  { id: 1, label: "L2", fam: "A", p: 6, due: 30, color: "#0ea5e9" },
  { id: 2, label: "L3", fam: "A", p: 4, due: 33, color: "#14b8a6" },
  { id: 3, label: "L4", fam: "B", p: 4, due: 28, color: "#f59e0b" },
  { id: 4, label: "L5", fam: "B", p: 3, due: 36, color: "#ec4899" },
  { id: 5, label: "L6", fam: "B", p: 5, due: 40, color: "#a855f7" },
  { id: 6, label: "HOT", fam: "B", p: 3, due: 8, color: "#ef4444", hot: true },
]

// FIFO sees lots in their interleaved arrival order; the hot lot lands last.
const HEURISTIC_ORDER = [0, 3, 1, 4, 2, 5, 6]
// The learned policy pulls the hot lot forward, then batches by family.
const RL_ORDER = [6, 3, 4, 5, 0, 1, 2]

interface Block {
  type: "setup" | "proc"
  id?: number
  start: number
  dur: number
}

interface Schedule {
  blocks: Block[]
  comp: Record<number, number>
  makespan: number
  setups: number
}

function build(order: number[]): Schedule {
  let t = 0
  let prev: "A" | "B" | null = null
  let setups = 0
  const blocks: Block[] = []
  const comp: Record<number, number> = {}
  for (const id of order) {
    const lot = LOTS[id]
    if (prev !== null && lot.fam !== prev) {
      blocks.push({ type: "setup", start: t, dur: S })
      t += S
      setups++
    }
    blocks.push({ type: "proc", id, start: t, dur: lot.p })
    t += lot.p
    comp[id] = t
    prev = lot.fam
  }
  return { blocks, comp, makespan: t, setups }
}

function metrics(sched: Schedule, revealedIds: number[]) {
  let tardiness = 0
  let late = 0
  let hotDone: number | null = null
  for (const id of revealedIds) {
    const c = sched.comp[id]
    if (c === undefined) continue
    if (LOTS[id].hot) hotDone = c
    const t = Math.max(0, c - LOTS[id].due)
    tardiness += t
    if (t > 0) late++
  }
  return { tardiness, late, hotDone }
}

const FULL_H = build(HEURISTIC_ORDER)
const FULL_RL = build(RL_ORDER)
const SCALE = Math.max(FULL_H.makespan, FULL_RL.makespan)
const N = LOTS.length

// SVG geometry for one timeline
const VBW = 340
const LANE_H = 30
const LABEL_W = 4
const px = (t: number) => LABEL_W + (t / SCALE) * (VBW - LABEL_W - 6)

function Timeline({ order, reveal }: { order: number[]; reveal: number }) {
  const shown = order.slice(0, reveal)
  const sched = build(shown)
  return (
    <svg viewBox={`0 0 ${VBW} ${LANE_H + 18}`} className="h-auto w-full" role="img" aria-label="Dòng thời gian máy">
      <rect x={LABEL_W} y={0} width={VBW - LABEL_W - 6} height={LANE_H} rx={3} className="fill-muted/40" />
      {sched.blocks.map((b, i) =>
        b.type === "setup" ? (
          <g key={i}>
            <rect
              x={px(b.start)}
              y={0}
              width={Math.max(1, px(b.start + b.dur) - px(b.start))}
              height={LANE_H}
              className="fill-muted-foreground/25"
            />
            <text
              x={(px(b.start) + px(b.start + b.dur)) / 2}
              y={LANE_H / 2 + 3}
              textAnchor="middle"
              className="fill-muted-foreground font-mono"
              fontSize={8}
            >
              S
            </text>
          </g>
        ) : (
          <g key={i}>
            <rect
              x={px(b.start)}
              y={0}
              width={Math.max(1, px(b.start + b.dur!) - px(b.start) - 0.5)}
              height={LANE_H}
              rx={2}
              fill={LOTS[b.id!].color}
              stroke={LOTS[b.id!].hot ? "#fff" : "none"}
              strokeWidth={LOTS[b.id!].hot ? 2 : 0}
            />
            <text
              x={(px(b.start) + px(b.start + b.dur!)) / 2}
              y={LANE_H / 2 + 3}
              textAnchor="middle"
              className="fill-white font-mono font-semibold"
              fontSize={8}
            >
              {LOTS[b.id!].label}
            </text>
          </g>
        )
      )}
      {/* full-scale reference tick */}
      <line x1={px(SCALE)} x2={px(SCALE)} y1={0} y2={LANE_H} className="stroke-border" strokeWidth={1} />
      {reveal > 0 && (
        <text x={px(sched.makespan)} y={LANE_H + 13} textAnchor="middle" className="fill-foreground font-mono font-semibold" fontSize={9}>
          t = {sched.makespan}
        </text>
      )}
    </svg>
  )
}

function Board({
  title,
  subtitle,
  order,
  reveal,
  accent,
}: {
  title: string
  subtitle: string
  order: number[]
  reveal: number
  accent: "coral" | "teal"
}) {
  const shown = order.slice(0, reveal)
  const full = build(order)
  const m = metrics(full, shown)
  const partial = build(shown)
  return (
    <div
      className={cn(
        "rounded-lg border p-3",
        accent === "teal" ? "border-signal-teal/40 bg-signal-teal/5" : "border-alert-coral/40 bg-alert-coral/5"
      )}
    >
      <div className="mb-2 flex items-baseline justify-between">
        <span className={cn("text-sm font-semibold", accent === "teal" ? "text-signal-teal" : "text-alert-coral")}>
          {title}
        </span>
        <span className="text-[10px] text-muted-foreground">{subtitle}</span>
      </div>
      <Timeline order={order} reveal={reveal} />
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px]">
        <span>
          Cmax: <strong className="text-foreground">{partial.makespan}</strong>
        </span>
        <span>
          Setup: <strong className="text-foreground">{partial.setups}</strong>
        </span>
        <span>
          Trễ hạn: <strong className={m.late > 0 ? "text-alert-coral" : "text-foreground"}>{m.late}</strong>
        </span>
        <span>
          HOT xong lúc:{" "}
          <strong className={m.hotDone !== null && m.hotDone > LOTS[6].due ? "text-alert-coral" : "text-signal-teal"}>
            {m.hotDone ?? "—"}
          </strong>
        </span>
      </div>
    </div>
  )
}

export function RlScheduleBoardViz({ isVisible }: { isVisible?: boolean }) {
  const [reveal, setReveal] = useState(0)
  const [playing, setPlaying] = useState(false)
  const done = reveal >= N

  const step = useCallback(() => setReveal((r) => Math.min(N, r + 1)), [])

  useEffect(() => {
    if (!playing || done || isVisible === false) return
    if (prefersReducedMotion()) {
      setPlaying(false)
      return
    }
    const t = window.setInterval(step, 900)
    return () => window.clearInterval(t)
  }, [playing, done, isVisible, step])

  const reset = () => {
    setReveal(0)
    setPlaying(false)
  }

  const hotRevealedRL = RL_ORDER.slice(0, reveal).includes(6)
  const hotRevealedH = HEURISTIC_ORDER.slice(0, reveal).includes(6)

  return (
    <VizFrame
      title="Bảng lập lịch: Heuristic cố định so với Chính sách RL"
      honestyLabel="Minh hoạ — kịch bản tất định, không phải agent RL đã huấn luyện thật"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={() => setPlaying((p) => !p)} disabled={done}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? "Tạm dừng" : "Chạy mô phỏng"}
          </Button>
          <Button size="sm" variant="outline" onClick={step} disabled={done}>
            <StepForward className="h-4 w-4" />
            Điều phối lô kế
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </>
      }
      textSummary={
        <span>
          Đã điều phối <strong>{reveal}</strong>/{N} lô · RL Cmax cuối = <strong>{FULL_RL.makespan}</strong> vs
          Heuristic <strong>{FULL_H.makespan}</strong> ({FULL_H.makespan - FULL_RL.makespan} đơn vị nhanh hơn)
        </span>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 lg:grid-cols-2">
          <Board
            title="Heuristic (FIFO)"
            subtitle="luật cố định · theo thứ tự đến"
            order={HEURISTIC_ORDER}
            reveal={reveal}
            accent="coral"
          />
          <Board
            title="Chính sách RL"
            subtitle="gom họ · ưu tiên hot lot"
            order={RL_ORDER}
            reveal={reveal}
            accent="teal"
          />
        </div>

        {(hotRevealedRL || hotRevealedH) && (
          <div className="flex items-start gap-2 rounded-lg border border-signal-amber/40 bg-signal-amber/10 p-3 text-[11px] leading-relaxed">
            <Zap className="mt-0.5 h-4 w-4 shrink-0 text-signal-amber" />
            <p className="text-foreground/80">
              <strong>Lô khẩn cấp (HOT, hạn chót t=8).</strong>{" "}
              {hotRevealedRL && !hotRevealedH
                ? "Chính sách RL xử lý HOT ngay từ đầu → đúng hạn. Heuristic FIFO vẫn xếp nó cuối hàng và sẽ trễ nặng."
                : "RL đã đưa HOT lên đầu (đúng hạn), trong khi FIFO để HOT tới tận cuối lịch → trễ hạn."}
            </p>
          </div>
        )}

        <div className="grid gap-2 text-[11px] leading-relaxed text-muted-foreground sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-muted/20 p-3">
            <p className="mb-1 font-semibold text-foreground">Nhanh hơn</p>
            RL gom các lô cùng họ nên chỉ tốn <span className="text-foreground">{FULL_RL.setups}</span> lần setup thay
            vì <span className="text-foreground">{FULL_H.setups}</span> → makespan ngắn hơn{" "}
            <span className="text-signal-teal">{FULL_H.makespan - FULL_RL.makespan}</span> đơn vị.
          </div>
          <div className="rounded-lg border border-border bg-muted/20 p-3">
            <p className="mb-1 font-semibold text-foreground">Linh hoạt hơn</p>
            Khi lô HOT xuất hiện, RL tự tái ưu tiên để kịp hạn chót; luật cố định không có cơ chế phản ứng.
          </div>
          <div className="rounded-lg border border-border bg-muted/20 p-3">
            <p className="mb-1 font-semibold text-foreground">Tức thời</p>
            RL ra quyết định bằng một lần suy luận của mạng (~mili-giây), không phải chạy lại toàn bộ tìm kiếm như
            metaheuristic cho mỗi tình huống mới.
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
