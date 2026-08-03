import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Factory, Layers, Cpu, Package, CircleDot, Camera, RotateCcw, AlertTriangle } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { Rng, prefersReducedMotion } from "@/lib/rng"
import { cn } from "@/lib/utils"

/**
 * StateLayersViz — an illustrative walk through the hierarchical fab state:
 * Fab → Work Center → Machine → Lot → Wafer (macro to micro). Capturing a
 * snapshot fills each layer's representative features with a staggered
 * top-down sweep; clicking a layer or feature reveals its meaning. Values are
 * seeded (deterministic), NOT sampled from a real simulator.
 */

interface StateLayersVizProps {
  seed?: number
  isVisible?: boolean
}

interface Feature {
  short: string
  name: string
  desc: string
}

interface LayerMeta {
  id: string
  icon: LucideIcon
  name: string
  en: string
  desc: string
  features: Feature[]
}

const LAYERS: LayerMeta[] = [
  {
    id: "fab",
    icon: Factory,
    name: "Nhà máy",
    en: "Fab-level",
    desc: "Toàn cảnh nhà máy — như một bản đồ nhiệt: tổng WIP, sản lượng, thời gian chu kỳ và nơi đang nghẽn.",
    features: [
      { short: "WIP", name: "Tổng WIP", desc: "Tổng số lô/wafer đang trôi trong toàn nhà máy." },
      { short: "thru", name: "Throughput", desc: "Số wafer hoàn thành trên một đơn vị thời gian." },
      { short: "CT", name: "Cycle time TB", desc: "Thời gian chu kỳ trung bình so với mục tiêu." },
      { short: "bneck", name: "Điểm nghẽn", desc: "Mức tắc nghẽn tại khu vực bận nhất của nhà máy." },
    ],
  },
  {
    id: "wc",
    icon: Layers,
    name: "Khu vực",
    en: "Work center / Bay",
    desc: "Nhóm các máy cùng loại (ví dụ Litho bay): WIP khu vực, cycle time và thống kê trễ hạn.",
    features: [
      { short: "WIP", name: "WIP khu vực", desc: "Số lô đang có trong khu vực — tắc hay trống?" },
      { short: "done", name: "Wafer hoàn thành", desc: "Số wafer khu vực vừa hoàn thành gần đây." },
      { short: "tard", name: "Tổng trễ hạn", desc: "Tổng độ trễ tích lũy của các lô trong khu vực." },
      { short: "CT", name: "Cycle time", desc: "Thời gian chu kỳ trung bình của khu vực." },
    ],
  },
  {
    id: "machine",
    icon: Cpu,
    name: "Máy",
    en: "Machine-level",
    desc: "Từng tool: trạng thái vận hành, tỷ lệ sử dụng, hàng đợi và sức khỏe (thời gian đến kỳ bảo trì).",
    features: [
      { short: "state", name: "Trạng thái vận hành", desc: "Idle / Processing / Setup / Down / PM." },
      { short: "util", name: "Utilization", desc: "Tỷ lệ thời gian máy được sử dụng hiệu quả." },
      { short: "queue", name: "Độ dài hàng đợi", desc: "Số lô đang chờ — dài nghĩa là máy đang bottleneck." },
      { short: "toPM", name: "Đến kỳ PM", desc: "Thời gian còn lại đến kỳ bảo trì phòng ngừa." },
    ],
  },
  {
    id: "lot",
    icon: Package,
    name: "Lô hàng",
    en: "Lot-level",
    desc: "Tầng chi tiết nhất khi quyết định lô nào xử lý tiếp: CR, thời gian chờ, độ ưu tiên, bước còn lại.",
    features: [
      { short: "CR", name: "Critical Ratio", desc: "Tỷ số thời gian còn lại / thời gian xử lý còn lại. CR < 1 nghĩa là lô đang trễ, cần ưu tiên." },
      { short: "wait", name: "Thời gian chờ", desc: "Thời gian lô đã chờ trong hàng đợi hiện tại." },
      { short: "steps", name: "Bước còn lại", desc: "Số công đoạn còn lại đến khi hoàn thành lô." },
      { short: "prio", name: "Độ ưu tiên", desc: "Hot lot / thường — mức ưu tiên của lô hàng." },
    ],
  },
  {
    id: "wafer",
    icon: CircleDot,
    name: "Wafer",
    en: "Wafer-level",
    desc: "Chi tiết nhất — từng tấm wafer: recipe, trạng thái xử lý và thời gian lưu trong tool.",
    features: [
      { short: "recipe", name: "Recipe", desc: "Công thức/quy trình đang áp dụng cho wafer." },
      { short: "proc", name: "Trạng thái xử lý", desc: "Wafer đang ở giai đoạn xử lý nào." },
      { short: "resid", name: "Thời gian lưu", desc: "Thời gian wafer đã lưu trong tool hiện tại." },
    ],
  },
]

const CR_LAYER = LAYERS.findIndex((l) => l.id === "lot")
const CR_FEAT = LAYERS[CR_LAYER].features.findIndex((f) => f.short === "CR")
const TOTAL_FEATURES = LAYERS.reduce((n, l) => n + l.features.length, 0)

function buildSnapshot(seed: number): number[][] {
  const rng = new Rng(seed)
  return LAYERS.map((layer) => layer.features.map(() => 0.15 + rng.next() * 0.8))
}

interface Selection {
  layer: number
  feat: number | null
}

export function StateLayersViz({ seed = 5, isVisible }: StateLayersVizProps) {
  const [captureIx, setCaptureIx] = useState(1)
  const [filled, setFilled] = useState(false)
  const [sel, setSel] = useState<Selection>({ layer: CR_LAYER, feat: null })
  const rafRef = useRef<number>(0)

  const snap = useMemo(() => buildSnapshot(seed * 131 + captureIx * 733), [seed, captureIx])
  const reduce = prefersReducedMotion()

  const crUrgent = filled && snap[CR_LAYER][CR_FEAT] < 0.42

  const capture = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    setCaptureIx((n) => n + 1)
    if (reduce) {
      setFilled(true)
      return
    }
    setFilled(false)
    requestAnimationFrame(() => requestAnimationFrame(() => setFilled(true)))
  }, [reduce])

  const reset = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    setCaptureIx(1)
    setFilled(true)
    setSel({ layer: CR_LAYER, feat: null })
  }, [])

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

  const delay = (order: number) => (reduce ? 0 : order * 45)

  const activeFeature: Feature | null =
    sel.feat != null ? LAYERS[sel.layer].features[sel.feat] : null
  const activeLayer = LAYERS[sel.layer]

  const summary = useMemo(() => {
    if (activeFeature) {
      const raw = snap[sel.layer][sel.feat as number]
      return (
        <span>
          <span className="text-foreground font-semibold">{activeFeature.name}</span>
          <span className="text-signal-teal"> = {(raw * 100).toFixed(0)}%</span>
          {" — "}
          {activeFeature.desc}
        </span>
      )
    }
    return (
      <span>
        <span className="text-foreground font-semibold">
          {activeLayer.name} ({activeLayer.en})
        </span>
        {" — "}
        {activeLayer.desc}
      </span>
    )
  }, [activeFeature, activeLayer, snap, sel])

  let order = 0
  const view = filled ? snap : LAYERS.map((l) => l.features.map(() => 0))

  return (
    <VizFrame
      title="Trạng thái phân tầng của nhà máy"
      honestyLabel="Minh hoạ — giá trị mô phỏng có seed, không phải dữ liệu thật"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={capture}>
            <Camera className="h-4 w-4" />
            Chụp trạng thái
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
          <span className="ml-auto font-mono text-xs text-muted-foreground">
            5 tầng · <span className="text-signal-teal font-semibold">{TOTAL_FEATURES}</span> đặc trưng
          </span>
        </>
      }
      textSummary={summary}
    >
      <div className="flex gap-2">
        {/* macro → micro axis label */}
        <div className="hidden shrink-0 flex-col items-center justify-between py-1 sm:flex">
          <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Vĩ mô</span>
          <span className="my-1 w-px flex-1 bg-linear-to-b from-signal-teal/40 to-signal-amber/40" />
          <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Vi mô</span>
        </div>

        <div className="flex-1 space-y-1.5">
          {LAYERS.map((layer, li) => {
            const Icon = layer.icon
            const layerSelected = sel.layer === li
            return (
              <div
                key={layer.id}
                className={cn(
                  "rounded-lg border bg-card/60 transition-colors",
                  layerSelected ? "border-signal-teal/60 ring-1 ring-signal-teal/30" : "border-border"
                )}
                style={{ marginLeft: `${li * 10}px` }}
              >
                <button
                  type="button"
                  onClick={() => setSel({ layer: li, feat: null })}
                  onMouseEnter={() => setSel((s) => (s.feat == null ? { layer: li, feat: null } : s))}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left"
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-md",
                      layerSelected ? "bg-signal-teal/20 text-signal-teal" : "bg-muted text-muted-foreground"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-sm font-semibold text-foreground">{layer.name}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">{layer.en}</span>
                </button>

                {/* feature chips */}
                <div className="grid grid-cols-2 gap-1.5 px-3 pb-2.5 sm:grid-cols-4">
                  {layer.features.map((f, fi) => {
                    const raw = view[li][fi]
                    const isCr = li === CR_LAYER && fi === CR_FEAT
                    const overdue = isCr && crUrgent
                    const active = sel.layer === li && sel.feat === fi
                    const myOrder = order++
                    return (
                      <button
                        key={f.short}
                        type="button"
                        onMouseEnter={() => setSel({ layer: li, feat: fi })}
                        onFocus={() => setSel({ layer: li, feat: fi })}
                        onClick={() => setSel({ layer: li, feat: fi })}
                        className={cn(
                          "group rounded-md border px-2 py-1 text-left transition-colors",
                          active
                            ? "border-signal-teal ring-1 ring-signal-teal/40"
                            : overdue
                            ? "border-alert-coral/50"
                            : "border-border/60 hover:border-signal-teal/40"
                        )}
                        title={f.name}
                      >
                        <div className="flex items-center gap-1 truncate font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                          {overdue && <AlertTriangle className="h-3 w-3 shrink-0 text-alert-coral" />}
                          {f.short}
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn("h-full rounded-full", overdue ? "bg-alert-coral animate-pulse-dot" : "bg-signal-teal")}
                            style={{
                              width: `${raw * 100}%`,
                              transition: "width 650ms cubic-bezier(0.22,1,0.36,1)",
                              transitionDelay: `${delay(myOrder)}ms`,
                            }}
                          />
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Tác nhân <span className="text-foreground">tổng hợp cả năm tầng</span> thành một quan sát duy nhất ở mỗi thời điểm
        ra quyết định. Đặc trưng <span className="font-mono text-signal-teal">CR</span> chuyển đỏ khi lô hàng đang trễ
        (CR &lt; 1) — tín hiệu khẩn cấp cho tác nhân.
      </p>
    </VizFrame>
  )
}
