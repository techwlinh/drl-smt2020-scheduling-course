import { useMemo, useState } from "react"
import { Scale, Sliders } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type CompKey = "CT" | "tard" | "QT" | "setup" | "util" | "TP" | "WIP"

const COMPONENTS: { key: CompKey; label: string; symbol: string; kind: "reward" | "penalty" }[] = [
  { key: "CT", label: "Thời gian chu kỳ", symbol: "R_CT", kind: "penalty" },
  { key: "tard", label: "Trễ hạn", symbol: "R_tard", kind: "penalty" },
  { key: "QT", label: "Vi phạm queue time", symbol: "R_QT", kind: "penalty" },
  { key: "setup", label: "Đổi thiết lập", symbol: "R_setup", kind: "penalty" },
  { key: "util", label: "Sử dụng máy", symbol: "R_util", kind: "reward" },
  { key: "TP", label: "Sản lượng", symbol: "R_TP", kind: "reward" },
  { key: "WIP", label: "Kiểm soát WIP", symbol: "R_WIP", kind: "penalty" },
]

type Weights = Record<CompKey, number>

const STRATEGIES: { id: string; name: string; desc: string; weights: Weights }[] = [
  {
    id: "customer",
    name: "Ưu tiên khách hàng",
    desc: "Đặt trọng số lớn nhất vào trễ hạn — tác nhân dồn sức giao đúng cam kết, chấp nhận đổi thiết lập nhiều hơn.",
    weights: { CT: 0.1, tard: 0.35, QT: 0.25, setup: 0.05, util: 0.05, TP: 0.1, WIP: 0.1 },
  },
  {
    id: "throughput",
    name: "Tối đa sản lượng",
    desc: "Nhấn mạnh sản lượng và sử dụng máy — chạy càng nhiều lô càng tốt, nhưng phải giữ queue time trong tầm kiểm soát.",
    weights: { CT: 0.1, tard: 0.1, QT: 0.2, setup: 0.1, util: 0.15, TP: 0.25, WIP: 0.1 },
  },
  {
    id: "quality",
    name: "Ưu tiên chất lượng",
    desc: "Trọng số vi phạm queue time áp đảo — mọi quyết định đều nhằm tránh làm hỏng wafer, kể cả khi sản lượng giảm.",
    weights: { CT: 0.1, tard: 0.1, QT: 0.4, setup: 0.05, util: 0.05, TP: 0.1, WIP: 0.2 },
  },
  {
    id: "balanced",
    name: "Cân bằng",
    desc: "Phân bổ đều các mục tiêu — điểm khởi đầu an toàn khi chưa rõ nên nghiêng về đâu.",
    weights: { CT: 0.15, tard: 0.15, QT: 0.2, setup: 0.1, util: 0.15, TP: 0.15, WIP: 0.1 },
  },
]

const MAX_W = 0.4

export function RewardWeightsViz() {
  const [stratId, setStratId] = useState("balanced")
  const strat = useMemo(() => STRATEGIES.find((s) => s.id === stratId)!, [stratId])
  const dominant = useMemo(
    () => COMPONENTS.reduce((a, b) => (strat.weights[b.key] > strat.weights[a.key] ? b : a)),
    [strat]
  )

  return (
    <VizFrame
      title="Phần thưởng tổng hợp: trọng số định hình hành vi"
      honestyLabel="Minh hoạ khái niệm — trọng số ví dụ, không phải cấu hình PPO thật"
      controls={
        <>
          <span className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
            <Sliders className="h-3.5 w-3.5 text-signal-teal" />
            Chọn chiến lược nhà máy:
          </span>
          {STRATEGIES.map((s) => (
            <Button
              key={s.id}
              size="sm"
              variant={s.id === stratId ? "default" : "outline"}
              onClick={() => setStratId(s.id)}
            >
              {s.name}
            </Button>
          ))}
        </>
      }
      textSummary={
        <span>
          Chiến lược <span className="font-semibold text-foreground">{strat.name}</span> — thành phần nặng
          nhất là <span className="font-mono text-signal-teal">{dominant.label}</span> (w ={" "}
          {strat.weights[dominant.key].toFixed(2)}). Tổng trọng số ={" "}
          {Object.values(strat.weights).reduce((a, b) => a + b, 0).toFixed(2)}.
        </span>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          {COMPONENTS.map((c) => {
            const w = strat.weights[c.key]
            const isDom = c.key === dominant.key
            const color = c.kind === "reward" ? "var(--color-signal-teal)" : "var(--color-signal-amber)"
            return (
              <div key={c.key} className="flex items-center gap-3">
                <div className="w-36 shrink-0 text-right">
                  <span className="text-sm font-medium text-foreground">{c.label}</span>
                  <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                    {c.kind === "reward" ? "+" : "−"}
                  </span>
                </div>
                <div className="relative h-5 flex-1 overflow-hidden rounded bg-muted">
                  <div
                    className={cn("h-full rounded transition-[width] duration-500 ease-out motion-reduce:transition-none", isDom && "ring-1 ring-inset ring-foreground/40")}
                    style={{ width: `${(w / MAX_W) * 100}%`, backgroundColor: color }}
                  />
                </div>
                <span className="w-10 shrink-0 text-right font-mono text-xs font-semibold text-foreground">
                  {w.toFixed(2)}
                </span>
              </div>
            )
          })}
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-signal-teal/30 bg-signal-teal/5 p-3">
          <Scale className="mt-0.5 h-4 w-4 shrink-0 text-signal-teal" />
          <p className="text-xs leading-relaxed text-foreground/80">{strat.desc}</p>
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Cùng một công thức tổng hợp <span className="font-mono text-foreground">R_t = Σ wᵢ·Rᵢ</span>, nhưng
          chỉ cần đổi bộ trọng số là hành vi của tác nhân thay đổi hoàn toàn. Thanh xanh = thành phần{" "}
          <span className="text-foreground">thưởng</span>; thanh vàng = thành phần{" "}
          <span className="text-foreground">phạt</span>.
        </p>
      </div>
    </VizFrame>
  )
}
