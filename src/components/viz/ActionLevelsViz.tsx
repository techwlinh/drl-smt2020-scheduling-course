import { useEffect, useMemo, useState, type ComponentType } from "react"
import { Layers, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { prefersReducedMotion } from "@/lib/rng"
import { cn } from "@/lib/utils"

/**
 * ActionLevelsViz — an animated ladder of the four action-abstraction levels
 * (L1 lot–machine assignment → L4 lot release control). Selecting a level
 * plays a small illustrative SVG animation of that decision. Conceptual
 * illustration, NOT real simulator data.
 */

const TEAL = "var(--color-signal-teal)"
const AMBER = "var(--color-signal-amber)"
const CORAL = "var(--color-alert-coral)"
const FG = "var(--color-foreground)"
const MUTED = "var(--color-muted-foreground)"
const BORDER = "var(--color-border)"

interface LevelMeta {
  n: number
  name: string
  tag: string
  space: string
  desc: string
}

const LEVELS: LevelMeta[] = [
  {
    n: 1,
    name: "Gán lô cho máy",
    tag: "Chi tiết nhất",
    space: "N_lô × N_máy",
    desc: "Chỉ định trực tiếp lô nào chạy trên máy nào. Kiểm soát tối đa nhưng không gian hành động bùng nổ khi nhà máy lớn.",
  },
  {
    n: 2,
    name: "Chọn lô từ hàng đợi",
    tag: "Chi tiết",
    space: "độ dài hàng đợi + 1",
    desc: "Máy đã xác định; tác nhân chỉ cần xếp hạng và chọn một lô trong hàng đợi. Máy tự lấy lô hạng cao nhất.",
  },
  {
    n: 3,
    name: "Chọn quy tắc điều phối",
    tag: "Trừu tượng",
    space: "≈ 8–12 quy tắc",
    desc: "Chọn một quy tắc (FIFO, SPT, CR…) để hàng đợi tự xác định lô. Gọn, dễ mở rộng và dễ giải thích.",
  },
  {
    n: 4,
    name: "Điều khiển thả lô",
    tag: "Chiến lược nhất",
    space: "nhị phân / rời rạc",
    desc: "Quyết định khi nào và bao nhiêu lô được thả vào nhà máy; cân bằng WIP và sản lượng.",
  },
]

function draw(phase: boolean, reduce: boolean, len: number, delay = 0) {
  return {
    strokeDasharray: len,
    strokeDashoffset: phase ? 0 : len,
    transition: reduce ? "none" : `stroke-dashoffset 700ms ease ${delay}ms`,
  } as const
}

function fade(phase: boolean, reduce: boolean, delay = 0, dy = 0) {
  return {
    opacity: phase ? 1 : 0,
    transform: phase ? "translate(0,0)" : `translate(0,${dy}px)`,
    transition: reduce ? "none" : `opacity 500ms ease ${delay}ms, transform 500ms ease ${delay}ms`,
  } as const
}

interface SceneProps {
  phase: boolean
  reduce: boolean
}

function Scene1({ phase, reduce }: SceneProps) {
  const lots = [
    { y: 45, label: "L_A", cr: "CR 1.2", color: TEAL },
    { y: 90, label: "L_B", cr: "CR 0.7", color: AMBER },
    { y: 135, label: "L_C", cr: "CR 0.4", color: CORAL },
  ]
  const machines = [45, 90, 135]
  return (
    <svg viewBox="0 0 340 170" className="w-full">
      {/* faint candidate connections */}
      {lots.map((l, li) =>
        machines.map((my, mi) => (
          <line
            key={`${li}-${mi}`}
            x1={105}
            y1={l.y}
            x2={235}
            y2={my}
            stroke={BORDER}
            strokeWidth={1}
            opacity={0.35}
          />
        ))
      )}
      {/* highlighted assignment L_C -> M2 */}
      <line x1={105} y1={135} x2={235} y2={90} stroke={TEAL} strokeWidth={2.5} style={draw(phase, reduce, 150)} />
      <circle cx={235} cy={90} r={phase ? 6 : 0} fill={TEAL} style={{ transition: reduce ? "none" : "r 300ms ease 650ms" }} />

      {lots.map((l) => (
        <g key={l.label}>
          <rect x={25} y={l.y - 15} width={80} height={30} rx={6} fill="var(--color-card)" stroke={l.color} strokeWidth={1.5} />
          <text x={65} y={l.y - 2} textAnchor="middle" fontSize={12} fontWeight={600} fill={FG}>{l.label}</text>
          <text x={65} y={l.y + 10} textAnchor="middle" fontSize={9} fill={l.color}>{l.cr}</text>
        </g>
      ))}
      {machines.map((my, i) => (
        <g key={i}>
          <rect x={235} y={my - 15} width={80} height={30} rx={6} fill="var(--color-card)" stroke={BORDER} strokeWidth={1.5} />
          <text x={275} y={my + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill={FG}>{`M${i + 1}`}</text>
        </g>
      ))}
      <text x={65} y={165} textAnchor="middle" fontSize={9} fill={MUTED}>Lô</text>
      <text x={275} y={165} textAnchor="middle" fontSize={9} fill={MUTED}>Máy</text>
    </svg>
  )
}

function Scene2({ phase, reduce }: SceneProps) {
  const queue = [
    { label: "L1", score: 0.4 },
    { label: "L2", score: 0.6 },
    { label: "L3", score: 0.95, best: true },
    { label: "L4", score: 0.3 },
  ]
  return (
    <svg viewBox="0 0 340 170" className="w-full">
      <rect x={250} y={62} width={72} height={46} rx={8} fill="var(--color-card)" stroke={TEAL} strokeWidth={1.5} />
      <text x={286} y={82} textAnchor="middle" fontSize={11} fontWeight={600} fill={FG}>Máy</text>
      <text x={286} y={97} textAnchor="middle" fontSize={9} fill={MUTED}>rảnh</text>

      {queue.map((q, i) => {
        const y = 20 + i * 34
        const moving = q.best
        const style = moving
          ? {
              transform: phase ? "translate(150px,60px) scale(0.6)" : "translate(0,0) scale(1)",
              opacity: phase ? 0.15 : 1,
              transition: reduce ? "none" : "transform 800ms cubic-bezier(0.5,0,0.2,1) 200ms, opacity 800ms ease 400ms",
            }
          : { opacity: phase ? 0.4 : 1, transition: reduce ? "none" : "opacity 400ms ease" }
        return (
          <g key={q.label} style={style}>
            <rect x={20} y={y} width={120} height={26} rx={6} fill="var(--color-card)" stroke={q.best ? TEAL : BORDER} strokeWidth={q.best ? 2 : 1} />
            <text x={32} y={y + 17} fontSize={11} fontWeight={600} fill={FG}>{q.label}</text>
            {/* priority score bar */}
            <rect x={58} y={y + 9} width={70} height={7} rx={3} fill="var(--color-muted)" />
            <rect
              x={58}
              y={y + 9}
              height={7}
              rx={3}
              fill={q.best ? TEAL : MUTED}
              width={phase ? q.score * 70 : 0}
              style={{ transition: reduce ? "none" : `width 600ms ease ${i * 60}ms` }}
            />
          </g>
        )
      })}
      <text x={80} y={162} textAnchor="middle" fontSize={9} fill={MUTED}>Xếp hạng hàng đợi → chọn lô hạng cao nhất</text>
    </svg>
  )
}

function Scene3({ phase, reduce }: SceneProps) {
  const rules = ["FIFO", "SPT", "CR", "EDD"]
  const picked = 2 // CR
  const lots = [
    { label: "L1", cr: "0.9" },
    { label: "L2", cr: "0.3", best: true },
    { label: "L3", cr: "1.4" },
  ]
  return (
    <svg viewBox="0 0 340 170" className="w-full">
      {rules.map((r, i) => {
        const x = 20 + i * 78
        const active = i === picked
        return (
          <g key={r} style={active ? { transition: reduce ? "none" : "transform 300ms ease 200ms", transform: phase ? "scale(1.06)" : "scale(1)", transformOrigin: `${x + 32}px 30px` } : undefined}>
            <rect x={x} y={16} width={64} height={28} rx={6} fill={active && phase ? TEAL : "var(--color-card)"} stroke={active ? TEAL : BORDER} strokeWidth={active ? 2 : 1} opacity={active || !phase ? 1 : 0.45} style={{ transition: reduce ? "none" : "fill 300ms ease 200ms, opacity 300ms ease" }} />
            <text x={x + 32} y={34} textAnchor="middle" fontSize={11} fontWeight={600} fill={active && phase ? "var(--color-signal-teal-foreground)" : FG}>{r}</text>
          </g>
        )
      })}
      {/* arrow from CR rule down to queue */}
      <line x1={192} y1={46} x2={192} y2={92} stroke={TEAL} strokeWidth={2} markerEnd="" style={draw(phase, reduce, 50, 500)} />
      <polygon points="192,98 188,90 196,90" fill={TEAL} style={fade(phase, reduce, 700)} />

      {lots.map((l, i) => {
        const x = 20 + i * 108
        return (
          <g key={l.label} style={l.best ? fade(phase, reduce, 900) : undefined}>
            <rect x={x} y={110} width={96} height={40} rx={6} fill="var(--color-card)" stroke={l.best ? TEAL : BORDER} strokeWidth={l.best ? 2 : 1} opacity={l.best || !phase ? 1 : 0.5} />
            <text x={x + 48} y={128} textAnchor="middle" fontSize={11} fontWeight={600} fill={FG}>{l.label}</text>
            <text x={x + 48} y={142} textAnchor="middle" fontSize={9} fill={l.best ? CORAL : MUTED}>{`CR ${l.cr}`}</text>
          </g>
        )
      })}
    </svg>
  )
}

function Scene4({ phase, reduce }: SceneProps) {
  const backlog = [0, 1, 2, 3]
  const flow = [0, 1, 2]
  return (
    <svg viewBox="0 0 340 170" className="w-full">
      {/* backlog */}
      {backlog.map((i) => (
        <rect key={i} x={16} y={30 + i * 24} width={40} height={18} rx={3} fill="var(--color-card)" stroke={BORDER} strokeWidth={1} />
      ))}
      <text x={36} y={150} textAnchor="middle" fontSize={9} fill={MUTED}>Chờ vào</text>

      {/* gate */}
      <rect x={140} y={40} width={10} height={90} rx={2} fill={AMBER} opacity={0.85} />
      <text x={145} y={150} textAnchor="middle" fontSize={9} fill={MUTED}>Cổng thả</text>

      {/* fab floor */}
      <rect x={236} y={26} width={90} height={104} rx={8} fill="var(--color-card)" stroke={BORDER} strokeWidth={1.5} />
      {/* target line */}
      <line x1={240} y1={44} x2={322} y2={44} stroke={MUTED} strokeWidth={1} strokeDasharray="4 3" />
      <text x={318} y={40} textAnchor="end" fontSize={8} fill={MUTED}>mục tiêu</text>
      {/* WIP fill */}
      <rect
        x={240}
        width={82}
        rx={4}
        fill={TEAL}
        opacity={0.35}
        y={phase ? 48 : 126}
        height={phase ? 78 : 0}
        style={{ transition: reduce ? "none" : "y 900ms ease 300ms, height 900ms ease 300ms" }}
      />
      <text x={281} y={150} textAnchor="middle" fontSize={9} fill={MUTED}>Nhà máy (WIP)</text>

      {/* flowing lots */}
      {flow.map((i) => (
        <circle
          key={i}
          cy={64 + i * 20}
          r={6}
          fill={TEAL}
          cx={phase ? 280 : 60}
          style={{
            transition: reduce ? "none" : `cx 900ms cubic-bezier(0.5,0,0.2,1) ${i * 180}ms`,
            opacity: phase ? 0.9 : 0.5,
          }}
        />
      ))}
    </svg>
  )
}

const SCENES = [Scene1, Scene2, Scene3, Scene4]

/** Remounts on key change so CSS transitions replay reliably from phase=false. */
function AnimatedScene({ Scene, reduce, isVisible }: { Scene: ComponentType<SceneProps>; reduce: boolean; isVisible?: boolean }) {
  const [phase, setPhase] = useState(reduce)
  useEffect(() => {
    if (reduce || isVisible === false) return
    let frame1: number | null = null
    let frame2: number | null = null
    frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => setPhase(true))
    })
    return () => {
      if (frame1) cancelAnimationFrame(frame1)
      if (frame2) cancelAnimationFrame(frame2)
    }
  }, [reduce, isVisible])
  return <Scene phase={phase} reduce={reduce} />
}

export function ActionLevelsViz({ isVisible }: { isVisible?: boolean }) {
  const [level, setLevel] = useState(1)
  const [playKey, setPlayKey] = useState(0)
  const reduce = prefersReducedMotion()

  const meta = LEVELS[level - 1]
  const Scene = SCENES[level - 1]

  const summary = useMemo(
    () => (
      <span>
        <span className="font-mono text-signal-teal font-semibold">Cấp {meta.n}</span> —{" "}
        <span className="text-foreground font-semibold">{meta.name}</span>. {meta.desc}{" "}
        Không gian hành động: <span className="font-mono text-signal-teal">{meta.space}</span>.
      </span>
    ),
    [meta]
  )

  return (
    <VizFrame
      title="Bốn cấp độ trừu tượng của hành động"
      honestyLabel="Minh hoạ khái niệm — không phải dữ liệu thật"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={() => setPlayKey((k) => k + 1)}>
            <Play className="h-4 w-4" />
            Chạy lại minh hoạ
          </Button>
          <span className="ml-auto flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
            <Layers className="h-3.5 w-3.5 text-signal-teal" />
            chi tiết → chiến lược
          </span>
        </>
      }
      textSummary={summary}
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        {/* ladder selector: detailed (L1) on top → strategic (L4) at bottom, matching the text order */}
        <div className="flex shrink-0 flex-col gap-1.5 sm:w-48">
          {LEVELS.map((l) => {
            const active = l.n === level
            return (
              <button
                key={l.n}
                type="button"
                onClick={() => setLevel(l.n)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left transition-colors",
                  active
                    ? "border-signal-teal bg-signal-teal/10 ring-1 ring-signal-teal/30"
                    : "border-border hover:border-signal-teal/40"
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[10px] font-bold",
                      active ? "bg-signal-teal text-signal-teal-foreground" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {l.n}
                  </span>
                  <span className="text-sm font-semibold text-foreground">{l.name}</span>
                </div>
                <div className="mt-0.5 pl-7 font-mono text-[10px] text-muted-foreground">{l.tag}</div>
              </button>
            )
          })}
        </div>

        {/* animation stage */}
        <div className="flex min-h-44 flex-1 items-center rounded-lg border border-border bg-card/40 p-2">
          <AnimatedScene key={`${level}-${playKey}`} Scene={Scene} reduce={reduce} isVisible={isVisible} />
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Từ <span className="text-foreground">Cấp 1</span> (chi tiết, không gian hành động khổng lồ) đến{" "}
        <span className="text-foreground">Cấp 4</span> (chiến lược, gọn), càng xuống dưới tác nhân càng ra
        quyết định trừu tượng hơn và dễ mở rộng hơn. Bấm từng cấp để xem minh hoạ.
      </p>
    </VizFrame>
  )
}
