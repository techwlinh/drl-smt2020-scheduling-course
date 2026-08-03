import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Camera, RotateCcw, Cpu, ListChecks, AlertTriangle, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { Rng, prefersReducedMotion } from "@/lib/rng"
import { cn } from "@/lib/utils"

/**
 * StateVectorViz — an illustrative breakdown of the 40-dim SMT2020 observation:
 * 4 machine features + 4 actions x 9 per-action features = 40. Capturing a new
 * snapshot fills every cell with a staggered bar-fill animation; hovering any
 * feature reveals its plain-language meaning. Values are seeded (deterministic),
 * NOT sampled from a real simulator.
 */

interface StateVectorVizProps {
  seed?: number
  isVisible?: boolean
}

interface FeatureMeta {
  name: string
  short: string
  desc: string
  kind: "num" | "bool"
}

const MACHINE_FEATURES: FeatureMeta[] = [
  { name: "Trạng thái hoạt động", short: "state", kind: "num", desc: "Máy vừa trở nên rảnh và đang sẵn sàng nhận việc mới để điều độ." },
  { name: "Thời gian đến kỳ PM", short: "to-PM", kind: "num", desc: "Còn bao lâu nữa máy buộc phải dừng cho bảo trì phòng ngừa (Preventive Maintenance)." },
  { name: "Loại thiết lập hiện tại", short: "setup", kind: "num", desc: "Cấu hình / recipe đang được gắn trên máy ở thời điểm hiện tại." },
  { name: "Kích thước mẻ tối đa", short: "batch", kind: "num", desc: "Số lô tối đa mà máy có thể gộp và xử lý cùng lúc trong một mẻ." },
]

const ACTION_FEATURES: FeatureMeta[] = [
  { name: "Tỷ lệ setup / xử lý", short: "s/p", kind: "num", desc: "Thời gian thiết lập so với thời gian xử lý — càng cao thì thiết lập càng tốn kém so với công việc thực." },
  { name: "Tỷ lệ máy rảnh", short: "idle", kind: "num", desc: "Phần thời gian máy đang không làm gì — cao nghĩa là máy đang bị lãng phí công suất." },
  { name: "Thời gian đến kỳ PM", short: "to-PM", kind: "num", desc: "Nếu chọn hành động này, còn bao lâu tới lần bảo trì phòng ngừa tiếp theo." },
  { name: "Độ đầy của mẻ", short: "fill", kind: "num", desc: "Mẻ hàng hiện tại đầy bao nhiêu so với công suất tối đa — đầy hơn thì hiệu quả hơn." },
  { name: "Max CR (khẩn cấp)", short: "CR", kind: "num", desc: "Tỷ số tới hạn (Critical Ratio). CR < 0 nghĩa là lô đã quá hạn, cần ưu tiên xử lý ngay để tránh bị phạt điểm." },
  { name: "Chờ lâu nhất", short: "wait", kind: "num", desc: "Thời gian chờ đợi dài nhất của một lô trong hàng đợi của hành động này." },
  { name: "Cần thiết lập lại?", short: "setup?", kind: "bool", desc: "Chọn hành động này có buộc máy phải đổi cấu hình (mất thêm thời gian setup) hay không." },
  { name: "Đủ số lượt tối thiểu?", short: "min-run", kind: "bool", desc: "Điều kiện số lượt chạy tối thiểu của cấu hình đã được thỏa mãn hay chưa." },
  { name: "Từ lần setup cuối", short: "last", kind: "num", desc: "Thời gian đã trôi qua kể từ lần thiết lập cấu hình gần nhất trên máy." },
]

const ACTION_LABELS = ["Hành động A", "Hành động B", "Hành động C", "Hành động D"]

interface Snapshot {
  machine: number[]
  /** actions[a][f] normalized 0..1 bar value. */
  actions: number[][]
  /** raw critical ratio per action (can be negative = overdue). */
  cr: number[]
  /** recommended action index. */
  best: number
}

function buildSnapshot(seed: number): Snapshot {
  const rng = new Rng(seed)
  const machine = MACHINE_FEATURES.map(() => 0.25 + rng.next() * 0.7)

  const actions: number[][] = []
  const cr: number[] = []
  for (let a = 0; a < 4; a++) {
    const rawCr = rng.range(-0.6, 2.6)
    cr.push(rawCr)
    const crNorm = Math.max(0, Math.min(1, (rawCr + 0.6) / 3.2))
    const row = ACTION_FEATURES.map((f) => {
      if (f.short === "CR") return crNorm
      if (f.kind === "bool") return rng.next() > 0.5 ? 1 : 0
      return rng.next()
    })
    actions.push(row)
  }

  // Recommended action: reward urgency (low CR, long wait, min-runs ok, full batch),
  // penalize needing a fresh setup. Purely illustrative heuristic.
  let best = 0
  let bestScore = -Infinity
  for (let a = 0; a < 4; a++) {
    const row = actions[a]
    const urgency = 1 - row[4] // lower CR bar => more urgent
    const score =
      urgency * 0.5 + row[5] * 0.25 + row[3] * 0.1 + row[7] * 0.1 - row[6] * 0.2
    if (score > bestScore) {
      bestScore = score
      best = a
    }
  }
  return { machine, actions, cr, best }
}

const ZERO: Snapshot = {
  machine: [0, 0, 0, 0],
  actions: [Array(9).fill(0), Array(9).fill(0), Array(9).fill(0), Array(9).fill(0)],
  cr: [0, 0, 0, 0],
  best: 0,
}

type Selection =
  | { kind: "machine"; f: number }
  | { kind: "action"; a: number; f: number }
  | null

export function StateVectorViz({ seed = 7, isVisible }: StateVectorVizProps) {
  const [captureIx, setCaptureIx] = useState(1)
  const [filled, setFilled] = useState(false)
  const [sel, setSel] = useState<Selection>(null)
  const [count, setCount] = useState(40)
  const rafRef = useRef<number>(0)

  const snap = useMemo(() => buildSnapshot(seed * 101 + captureIx * 977), [seed, captureIx])
  const reduce = prefersReducedMotion()

  const capture = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    setSel(null)
    setCaptureIx((n) => n + 1)
    if (reduce) {
      setFilled(true)
      setCount(40)
      return
    }
    setFilled(false)
    setCount(0)
    // Next frame: flip to filled so bar widths transition from 0.
    requestAnimationFrame(() => requestAnimationFrame(() => setFilled(true)))
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900)
      setCount(Math.round(t * 40))
      if (t < 1) rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [reduce])

  const reset = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    setCaptureIx(1)
    setFilled(true)
    setCount(40)
    setSel(null)
  }, [])

  // Reveal the initial snapshot on mount.
  useEffect(() => {
    let id: number | null = null
    if (isVisible !== false) {
      id = requestAnimationFrame(() => setFilled(true))
    } else {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
    return () => {
      if (id) cancelAnimationFrame(id)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [isVisible])

  const view = filled ? snap : ZERO

  const activeMeta: FeatureMeta | null =
    sel?.kind === "machine"
      ? MACHINE_FEATURES[sel.f]
      : sel?.kind === "action"
      ? ACTION_FEATURES[sel.f]
      : null

  const activeValueText = useMemo(() => {
    if (!sel) return null
    if (sel.kind === "machine") return snap.machine[sel.f].toFixed(2)
    const f = ACTION_FEATURES[sel.f]
    if (f.short === "CR") return snap.cr[sel.a].toFixed(2)
    if (f.kind === "bool") return snap.actions[sel.a][sel.f] > 0.5 ? "Có" : "Không"
    return snap.actions[sel.a][sel.f].toFixed(2)
  }, [sel, snap])

  const delay = (i: number) => (reduce ? 0 : i * 22)

  return (
    <VizFrame
      title="Vectơ quan sát 40 chiều của agent"
      honestyLabel="Minh hoạ — giá trị mô phỏng có seed, không phải dữ liệu thật"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={capture}>
            <Camera className="h-4 w-4" />
            Chụp trạng thái mới
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
          <span className="ml-auto font-mono text-xs text-muted-foreground">
            <span className="tabular-nums text-signal-teal font-semibold">{count}</span> / 40 chiều
          </span>
        </>
      }
      textSummary={
        activeMeta ? (
          <span>
            <span className="text-foreground font-semibold">{activeMeta.name}</span>
            {activeValueText != null && (
              <span className="text-signal-teal"> = {activeValueText}</span>
            )}
            {" — "}
            {activeMeta.desc}
          </span>
        ) : (
          <span>Di chuột (hoặc chạm) vào một ô bất kỳ để xem ý nghĩa của đặc trưng đó.</span>
        )
      }
    >
      <div className="space-y-5">
        {/* Machine features: 4 dims */}
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-mono font-semibold text-foreground/80">
            <Cpu className="h-3.5 w-3.5 text-signal-teal" />
            Máy đang rảnh — 4 đặc trưng
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MACHINE_FEATURES.map((f, i) => {
              const active = sel?.kind === "machine" && sel.f === i
              return (
                <button
                  key={f.short}
                  type="button"
                  onMouseEnter={() => setSel({ kind: "machine", f: i })}
                  onFocus={() => setSel({ kind: "machine", f: i })}
                  onClick={() => setSel({ kind: "machine", f: i })}
                  className={cn(
                    "group rounded-md border bg-card/60 px-2.5 py-2 text-left transition-colors",
                    active
                      ? "border-signal-teal ring-1 ring-signal-teal/40"
                      : "border-border hover:border-signal-teal/50"
                  )}
                >
                  <div className="truncate font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                    {f.short}
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-signal-teal"
                      style={{
                        width: `${view.machine[i] * 100}%`,
                        transition: "width 700ms cubic-bezier(0.22,1,0.36,1)",
                        transitionDelay: `${delay(i)}ms`,
                      }}
                    />
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Per-action features: 4 x 9 = 36 dims */}
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-mono font-semibold text-foreground/80">
            <ListChecks className="h-3.5 w-3.5 text-signal-amber" />
            4 hành động khả thi × 9 đặc trưng = 36 đặc trưng
          </div>

          {/* Column headers */}
          <div className="grid grid-cols-[minmax(72px,1fr)_repeat(9,minmax(0,1fr))] gap-1 text-center">
            <div />
            {ACTION_FEATURES.map((f, fi) => {
              const active = sel?.kind === "action" && sel.f === fi
              return (
                <button
                  key={f.short}
                  type="button"
                  onMouseEnter={() => setSel({ kind: "action", a: snap.best, f: fi })}
                  onFocus={() => setSel({ kind: "action", a: snap.best, f: fi })}
                  onClick={() => setSel({ kind: "action", a: snap.best, f: fi })}
                  className={cn(
                    "rounded px-0.5 py-1 font-mono text-[9px] leading-tight transition-colors sm:text-[10px]",
                    active ? "bg-signal-amber/15 text-signal-amber" : "text-muted-foreground hover:text-foreground"
                  )}
                  title={f.name}
                >
                  {f.short}
                </button>
              )
            })}
          </div>

          {/* Action rows */}
          <div className="mt-1 space-y-1">
            {ACTION_LABELS.map((label, a) => {
              const isBest = snap.best === a && filled
              return (
                <div
                  key={label}
                  className={cn(
                    "grid grid-cols-[minmax(72px,1fr)_repeat(9,minmax(0,1fr))] items-stretch gap-1 rounded-md py-1 transition-colors",
                    isBest ? "bg-signal-teal/10 ring-1 ring-signal-teal/30" : ""
                  )}
                >
                  <div className="flex items-center gap-1 px-1 font-mono text-[10px] text-foreground/80 sm:text-xs">
                    <span className="truncate">{label}</span>
                    {isBest && (
                      <span className="hidden shrink-0 rounded bg-signal-teal/20 px-1 text-[8px] font-semibold uppercase text-signal-teal sm:inline">
                        chọn
                      </span>
                    )}
                  </div>
                  {ACTION_FEATURES.map((f, fi) => {
                    const raw = view.actions[a][fi]
                    const overdue = f.short === "CR" && filled && snap.cr[a] < 0
                    const active =
                      sel?.kind === "action" && sel.a === a && sel.f === fi
                    const order = a * 9 + fi
                    if (f.kind === "bool") {
                      const on = raw > 0.5
                      return (
                        <button
                          key={f.short}
                          type="button"
                          onMouseEnter={() => setSel({ kind: "action", a, f: fi })}
                          onFocus={() => setSel({ kind: "action", a, f: fi })}
                          onClick={() => setSel({ kind: "action", a, f: fi })}
                          className={cn(
                            "flex items-center justify-center rounded border transition-all",
                            active ? "border-signal-amber ring-1 ring-signal-amber/40" : "border-transparent",
                            filled ? "opacity-100" : "opacity-0"
                          )}
                          style={{ transition: "opacity 500ms ease", transitionDelay: `${delay(order)}ms` }}
                        >
                          {on ? (
                            <Check className="h-3 w-3 text-signal-teal" />
                          ) : (
                            <X className="h-3 w-3 text-muted-foreground/50" />
                          )}
                        </button>
                      )
                    }
                    return (
                      <button
                        key={f.short}
                        type="button"
                        onMouseEnter={() => setSel({ kind: "action", a, f: fi })}
                        onFocus={() => setSel({ kind: "action", a, f: fi })}
                        onClick={() => setSel({ kind: "action", a, f: fi })}
                        className={cn(
                          "relative flex min-h-6.5 items-end overflow-hidden rounded border transition-colors",
                          active
                            ? "border-signal-amber ring-1 ring-signal-amber/40"
                            : overdue
                            ? "border-alert-coral/50"
                            : "border-border/60"
                        )}
                        title={f.name}
                      >
                        <span
                          className={cn(
                            "block w-full rounded-sm",
                            overdue ? "bg-alert-coral animate-pulse-dot" : "bg-signal-amber/70"
                          )}
                          style={{
                            height: `${Math.max(6, raw * 100)}%`,
                            transition: "height 700ms cubic-bezier(0.22,1,0.36,1)",
                            transitionDelay: `${delay(order)}ms`,
                          }}
                        />
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>

          {/* Overdue hint */}
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm bg-signal-amber/70" /> giá trị đặc trưng
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm bg-alert-coral" /> lô quá hạn (CR &lt; 0)
            </span>
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="h-3 w-3 text-signal-teal" /> hàng nền xanh = hành động agent có xu hướng chọn
            </span>
          </div>
        </div>
      </div>
    </VizFrame>
  )
}
