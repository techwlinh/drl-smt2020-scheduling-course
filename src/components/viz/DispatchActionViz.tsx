import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Cpu, Camera, RotateCcw, Ban, Check, X, PauseCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { VizFrame } from "@/components/viz/VizFrame"
import { Rng, prefersReducedMotion } from "@/lib/rng"
import { cn } from "@/lib/utils"

/**
 * DispatchActionViz — illustrates how the agent turns a state into an action
 * on an idle machine: an action MASK removes invalid lots (tool dedication /
 * status), then a chosen DISPATCHING RULE picks one valid lot — or the agent
 * chooses NO-OP (wait). Values are seeded (deterministic), NOT from a real
 * simulator.
 */

interface DispatchActionVizProps {
  seed?: number
  isVisible?: boolean
}

type Status = "waiting" | "processing" | "hold"
type RecipeId = "A" | "B" | "C"

interface Lot {
  id: string
  recipe: RecipeId
  status: Status
  compatible: boolean
  cr: number
  proc: number
  wait: number
  due: number
}

interface Rule {
  id: string
  short: string
  name: string
  desc: string
  metric: (l: Lot) => number
  fmt: (l: Lot) => string
}

const RULES: Rule[] = [
  {
    id: "fifo",
    short: "FIFO",
    name: "First-In-First-Out",
    desc: "chọn lô đã chờ lâu nhất trong hàng đợi",
    metric: (l) => -l.wait,
    fmt: (l) => `chờ ${l.wait} phút`,
  },
  {
    id: "spt",
    short: "SPT",
    name: "Shortest Processing Time",
    desc: "chọn lô có thời gian xử lý ngắn nhất",
    metric: (l) => l.proc,
    fmt: (l) => `xử lý ${l.proc} phút`,
  },
  {
    id: "edd",
    short: "EDD",
    name: "Earliest Due Date",
    desc: "chọn lô có hạn giao sớm nhất",
    metric: (l) => l.due,
    fmt: (l) => `còn ${l.due} phút đến hạn`,
  },
  {
    id: "cr",
    short: "CR",
    name: "Critical Ratio",
    desc: "chọn lô khẩn cấp nhất (CR nhỏ nhất)",
    metric: (l) => l.cr,
    fmt: (l) => `CR = ${l.cr.toFixed(2)}`,
  },
]

const RECIPE_STYLE: Record<RecipeId, string> = {
  A: "bg-signal-teal/15 text-signal-teal border-signal-teal/30",
  B: "bg-signal-amber/15 text-signal-amber border-signal-amber/30",
  C: "bg-alert-coral/15 text-alert-coral border-alert-coral/30",
}

const STATUS_LABEL: Record<Status, string> = {
  waiting: "Đang chờ",
  processing: "Đang chạy",
  hold: "Bị giữ",
}

function buildQueue(seed: number): { machineRecipe: RecipeId; lots: Lot[] } {
  const rng = new Rng(seed)
  const recipes: RecipeId[] = ["A", "B", "C"]
  const machineRecipe = recipes[rng.int(0, 2)]
  const n = 6
  const lots: Lot[] = Array.from({ length: n }, (_, i) => {
    const recipe = recipes[rng.int(0, 2)]
    const roll = rng.next()
    const status: Status = roll < 0.68 ? "waiting" : roll < 0.84 ? "processing" : "hold"
    return {
      id: `L${i + 1}`,
      recipe,
      status,
      compatible: rng.next() < 0.72,
      cr: 0.25 + rng.next() * 1.35,
      proc: rng.int(20, 90),
      wait: rng.int(5, 120),
      due: rng.int(30, 300),
    }
  })
  // Guarantee at least two valid lots so the demo is always meaningful.
  const isValid = (l: Lot) => l.compatible && l.status === "waiting"
  const valid = lots.filter(isValid)
  for (let i = 0; valid.length + i < 2 && i < lots.length; i++) {
    if (!isValid(lots[i])) {
      lots[i].compatible = true
      lots[i].status = "waiting"
    }
  }
  return { machineRecipe, lots }
}

export function DispatchActionViz({ seed = 7, isVisible }: DispatchActionVizProps) {
  const [scenarioIx, setScenarioIx] = useState(1)
  const [ruleId, setRuleId] = useState<string>("cr")
  const [filled, setFilled] = useState(false)
  const rafRef = useRef<number>(0)

  const { machineRecipe, lots } = useMemo(
    () => buildQueue(seed * 197 + scenarioIx * 911),
    [seed, scenarioIx]
  )
  const reduce = prefersReducedMotion()

  const rule = RULES.find((r) => r.id === ruleId)
  const validLots = lots.filter((l) => l.compatible && l.status === "waiting")

  const chosenId = useMemo(() => {
    if (ruleId === "noop" || !rule || validLots.length === 0) return null
    let best = validLots[0]
    for (const l of validLots) if (rule.metric(l) < rule.metric(best)) best = l
    return best.id
  }, [ruleId, rule, validLots])

  const invalidReason = (l: Lot): string | null => {
    if (!l.compatible) return "tool dedication"
    if (l.status !== "waiting") return STATUS_LABEL[l.status].toLowerCase()
    return null
  }

  const newScenario = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    setScenarioIx((n) => n + 1)
    if (reduce) {
      setFilled(true)
      return
    }
    setFilled(false)
    requestAnimationFrame(() => requestAnimationFrame(() => setFilled(true)))
  }, [reduce])

  const reset = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    setScenarioIx(1)
    setRuleId("cr")
    setFilled(true)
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

  const summary = useMemo(() => {
    if (ruleId === "noop") {
      return (
        <span>
          <span className="text-foreground font-semibold">NO-OP (chờ)</span> — tác nhân chọn không
          xử lý lô nào lúc này, ví dụ để đợi đủ lô cho một mẻ hoặc tránh một lần đổi thiết lập tốn kém.
        </span>
      )
    }
    if (validLots.length === 0) {
      return (
        <span>
          Không có lô nào <span className="text-signal-teal font-semibold">hợp lệ</span> trong hàng đợi
          — mọi hành động đều bị che, tác nhân buộc phải chọn <span className="text-foreground font-semibold">NO-OP</span>.
        </span>
      )
    }
    const chosen = lots.find((l) => l.id === chosenId)
    if (!rule || !chosen) return <span>Chọn một quy tắc điều phối để xem tác nhân sẽ lấy lô nào.</span>
    return (
      <span>
        Quy tắc <span className="font-mono text-signal-teal font-semibold">{rule.short}</span> ({rule.name})
        {" "}{rule.desc} → chọn <span className="text-foreground font-semibold">{chosen.id}</span>{" "}
        (<span className="text-signal-teal">{rule.fmt(chosen)}</span>). Các lô bị che không được xét đến.
      </span>
    )
  }, [ruleId, rule, validLots, lots, chosenId])

  return (
    <VizFrame
      title="Từ trạng thái đến hành động: che & chọn lô"
      honestyLabel="Minh hoạ — hàng đợi mô phỏng có seed, không phải dữ liệu thật"
      controls={
        <>
          <Button size="sm" variant="outline" onClick={newScenario}>
            <Camera className="h-4 w-4" />
            Tình huống mới
          </Button>
          <Button size="sm" variant="ghost" onClick={reset}>
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
          <span className="ml-auto flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
            <Cpu className="h-3.5 w-3.5 text-signal-teal" />
            Máy rảnh · recipe{" "}
            <span className={cn("rounded border px-1 font-semibold", RECIPE_STYLE[machineRecipe])}>
              {machineRecipe}
            </span>
          </span>
        </>
      }
      textSummary={summary}
    >
      {/* rule selector */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {RULES.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setRuleId(r.id)}
            className={cn(
              "rounded-md border px-2.5 py-1 font-mono text-xs transition-colors",
              ruleId === r.id
                ? "border-signal-teal bg-signal-teal/10 text-signal-teal font-semibold"
                : "border-border text-muted-foreground hover:border-signal-teal/40"
            )}
            title={r.name}
          >
            {r.short}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setRuleId("noop")}
          className={cn(
            "flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-xs transition-colors",
            ruleId === "noop"
              ? "border-signal-amber bg-signal-amber/10 text-signal-amber font-semibold"
              : "border-border text-muted-foreground hover:border-signal-amber/40"
          )}
        >
          <PauseCircle className="h-3.5 w-3.5" />
          NO-OP
        </button>
      </div>

      {/* queue */}
      <div className="space-y-1.5">
        {lots.map((l, i) => {
          const reason = invalidReason(l)
          const valid = reason == null
          const chosen = l.id === chosenId
          return (
            <div
              key={l.id}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3 py-2 transition-all",
                chosen
                  ? "border-signal-teal bg-signal-teal/10 ring-1 ring-signal-teal/40"
                  : valid
                  ? "border-border bg-card/60"
                  : "border-dashed border-border/60 bg-muted/30 opacity-70"
              )}
              style={{
                transitionDelay: filled && !reduce ? `${i * 40}ms` : "0ms",
                transform: filled ? "translateX(0)" : "translateX(-6px)",
                opacity: filled ? undefined : 0,
              }}
            >
              <span className="w-7 shrink-0 font-mono text-sm font-semibold text-foreground">{l.id}</span>
              <span
                className={cn("shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold", RECIPE_STYLE[l.recipe])}
              >
                {l.recipe}
              </span>
              <span className="hidden w-16 shrink-0 font-mono text-[10px] text-muted-foreground sm:inline">
                {STATUS_LABEL[l.status]}
              </span>
              <span
                className={cn(
                  "w-16 shrink-0 font-mono text-xs",
                  l.cr < 1 ? "text-alert-coral font-semibold" : "text-muted-foreground"
                )}
              >
                CR {l.cr.toFixed(2)}
              </span>
              <span className="ml-auto flex shrink-0 items-center gap-1.5">
                {chosen && (
                  <span className="font-mono text-[10px] font-semibold text-signal-teal">được chọn</span>
                )}
                {valid ? (
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-signal-teal/15 text-signal-teal"
                    title="Hành động hợp lệ"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                ) : (
                  <span className="flex items-center gap-1 rounded-full bg-alert-coral/10 px-1.5 py-0.5 font-mono text-[10px] text-alert-coral">
                    <X className="h-3 w-3" />
                    {reason}
                  </span>
                )}
              </span>
            </div>
          )
        })}

        {/* NO-OP row */}
        <div
          className={cn(
            "flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 transition-colors",
            ruleId === "noop" ? "border-signal-amber bg-signal-amber/10" : "border-border/60"
          )}
        >
          <Ban className="h-4 w-4 shrink-0 text-signal-amber" />
          <span className="text-sm font-medium text-foreground">NO-OP</span>
          <span className="font-mono text-[10px] text-muted-foreground">chờ đợi chiến lược</span>
          <span className="ml-auto font-mono text-[10px] text-signal-amber">luôn hợp lệ</span>
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        <span className="text-foreground">Che hành động (action masking)</span> loại bỏ các lô không tương
        thích tool hoặc chưa sẵn sàng; <span className="text-foreground">quy tắc điều phối</span> chỉ chọn
        trong số các lô còn hợp lệ. Đổi quy tắc để thấy tác nhân lấy lô khác nhau ra sao.
      </p>
    </VizFrame>
  )
}
