import { useMemo, useRef, useState } from "react"
import { Target, Dices, RotateCcw } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Rng } from "@/lib/rng"

/**
 * PolicyDistributionViz — fixed fab dispatch logits (Lot_A/Lot_B/Lot_C/NO-OP)
 * run through softmax. Toggle between a Deterministic policy (argmax — the
 * "deploy" pattern) and a Stochastic policy (sample from the distribution —
 * the "train" pattern) to see why the same state can yield different actions.
 * Logits are the worked example from the lecture notes, not a real network.
 */

interface ActionDef {
  id: string
  label: string
  sub: string
  logit: number
}

const ACTIONS: ActionDef[] = [
  { id: "lotA", label: "Lot_A", sub: "CR = 0.8", logit: 2.1 },
  { id: "lotB", label: "Lot_B", sub: "CR = 1.2", logit: 0.5 },
  { id: "lotC", label: "Lot_C", sub: "CR = 0.4", logit: 3.8 },
  { id: "noop", label: "NO-OP", sub: "chờ", logit: 1.2 },
]

const BEST_ID = "lotC"
const SEED = 0xd15c0

function softmax(logits: number[]): number[] {
  const max = Math.max(...logits)
  const exps = logits.map((l) => Math.exp(l - max))
  const sum = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / sum)
}

type Mode = "deterministic" | "stochastic"

export function PolicyDistributionViz() {
  const [mode, setMode] = useState<Mode>("deterministic")
  const [tally, setTally] = useState<Record<string, number>>({})
  const [lastPick, setLastPick] = useState<string | null>(null)
  const rngRef = useRef(new Rng(SEED))

  const probs = useMemo(() => {
    const p = softmax(ACTIONS.map((a) => a.logit))
    return Object.fromEntries(ACTIONS.map((a, i) => [a.id, p[i]]))
  }, [])

  const totalDraws = Object.values(tally).reduce((a, b) => a + b, 0)

  const drawSample = () => {
    const roll = rngRef.current.next()
    let cumulative = 0
    let picked = ACTIONS[ACTIONS.length - 1].id
    for (const a of ACTIONS) {
      cumulative += probs[a.id]
      if (roll < cumulative) {
        picked = a.id
        break
      }
    }
    setLastPick(picked)
    setTally((prev) => ({ ...prev, [picked]: (prev[picked] ?? 0) + 1 }))
  }

  const resetTally = () => {
    rngRef.current = new Rng(SEED)
    setTally({})
    setLastPick(null)
  }

  const pickMode = (m: Mode) => {
    setMode(m)
    resetTally()
  }

  return (
    <VizFrame
      title="Softmax: từ logits sang xác suất hành động"
      honestyLabel="Minh hoạ khái niệm — logits cố định theo ví dụ trong bài, không phải suy luận từ mạng nơ-ron thật"
      controls={
        <>
          <span className="font-mono text-[11px] text-muted-foreground">Chính sách:</span>
          <Button
            size="sm"
            variant={mode === "deterministic" ? "default" : "outline"}
            onClick={() => pickMode("deterministic")}
          >
            Xác định · triển khai (argmax)
          </Button>
          <Button
            size="sm"
            variant={mode === "stochastic" ? "default" : "outline"}
            onClick={() => pickMode("stochastic")}
          >
            Ngẫu nhiên · huấn luyện (lấy mẫu)
          </Button>
          {mode === "stochastic" && (
            <>
              <Button size="sm" variant="secondary" onClick={drawSample}>
                <Dices className="h-4 w-4" />
                Lấy mẫu
              </Button>
              <Button size="sm" variant="ghost" className="ml-auto" onClick={resetTally}>
                <RotateCcw className="h-4 w-4" />
                Đặt lại
              </Button>
            </>
          )}
        </>
      }
      textSummary={
        mode === "deterministic" ? (
          <span>
            Chế độ xác định (triển khai): luôn chọn{" "}
            <span className="font-mono font-semibold text-signal-teal">Lot_C</span> (argmax,
            bất kể logits các hành động khác).
          </span>
        ) : (
          <span>
            Chế độ ngẫu nhiên (huấn luyện): đã lấy mẫu{" "}
            <span className="font-mono text-foreground">{totalDraws}</span> lần —{" "}
            {ACTIONS.map((a, i) => (
              <span key={a.id}>
                {i > 0 && ", "}
                {a.label}: <span className="font-mono text-foreground">{tally[a.id] ?? 0}</span>
              </span>
            ))}
            .
          </span>
        )
      }
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-md border border-info/30 bg-info/5 p-3 text-xs text-muted-foreground">
          <p className="font-semibold text-foreground mb-1">💡 Hướng dẫn thử nghiệm:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li><strong>Chế độ Triển khai (Argmax):</strong> Tác nhân luôn chọn 100% lô có xác suất cao nhất (<span className="font-mono text-signal-teal font-semibold">Lot_C</span>).</li>
            <li><strong>Chế độ Huấn luyện (Lấy mẫu):</strong> Bấm nút <strong>"Lấy mẫu"</strong> nhiều lần để quan sát tác nhân thỉnh thoảng lấy mẫu chọn các lô khác (<span className="font-mono text-foreground font-semibold">Lot_A</span>, <span className="font-mono text-foreground font-semibold">NO-OP</span>) theo tỷ lệ xác suất Softmax.</li>
          </ul>
        </div>

        <p className="font-mono text-[11px] text-muted-foreground">
          State s: máy rảnh, logits = [Lot_A 2.1, Lot_B 0.5, Lot_C 3.8, NO-OP 1.2]
        </p>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ACTIONS.map((a) => {
            const isBest = a.id === BEST_ID
            const isDeterministicPick = mode === "deterministic" && isBest
            const isLastPick = mode === "stochastic" && lastPick === a.id
            const highlighted = isDeterministicPick || isLastPick
            return (
              <div
                key={a.id}
                className={cn(
                  "flex flex-col gap-1.5 rounded-md border px-2.5 py-2 transition-colors motion-reduce:transition-none",
                  highlighted
                    ? "border-signal-teal bg-signal-teal/10"
                    : "border-border bg-card/40"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-foreground">
                    {a.label}
                  </span>
                  {isBest && <Target className="h-3.5 w-3.5 text-signal-teal" />}
                </div>
                <span className="font-mono text-[10px] text-muted-foreground">{a.sub}</span>
                <div className="relative h-16 w-full overflow-hidden rounded bg-muted/40">
                  <div
                    className={cn(
                      "absolute bottom-0 left-0 w-full rounded transition-all duration-300 motion-reduce:transition-none",
                      highlighted ? "bg-signal-teal" : "bg-muted-foreground/40"
                    )}
                    style={{ height: `${probs[a.id] * 100}%` }}
                  />
                </div>
                <span className="font-mono text-xs text-foreground">
                  logit = {a.logit.toFixed(1)}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  π(a|s) = {(probs[a.id] * 100).toFixed(0)}%
                </span>
                {mode === "stochastic" && (
                  <span className="font-mono text-[10px] text-signal-teal">
                    lấy mẫu: {tally[a.id] ?? 0}
                  </span>
                )}
              </div>
            )
          })}
        </div>

        <div className="rounded-md border border-border bg-muted/30 px-3 py-2">
          <p className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            Softmax: π(a|s) = exp(logit_a) / Σ exp(logit_i)
          </p>
          <p className="mt-1 font-mono text-[11px] text-foreground">
            [2.1, 0.5, 3.8, 1.2] → [15%, 3%, 75%, 7%] — deploy luôn chọn Lot_C (argmax), train
            thường chọn Lot_C nhưng thỉnh thoảng thử Lot_A hoặc NO-OP.
          </p>
        </div>
      </div>
    </VizFrame>
  )
}
