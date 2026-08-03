import { useEffect, useRef, useState } from "react"
import { Play, RotateCcw } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { prefersReducedMotion } from "@/lib/rng"

const DENSE = [2, -1, 3, -5, 1, 2, -8, 1, 4, -10]
const SPARSE = [0, 0, 0, 0, 0, 0, 0, 0, 0, -50]
const N = DENSE.length

type Mode = "dense" | "sparse"

export function DenseSparseRewardViz({ isVisible }: { isVisible?: boolean }) {
  const [mode, setMode] = useState<Mode>("dense")
  const [visible, setVisible] = useState(N) // how many steps revealed
  const reduce = prefersReducedMotion()
  const timer = useRef<number | null>(null)

  const values = mode === "dense" ? DENSE : SPARSE

  const stop = () => {
    if (timer.current) {
      clearInterval(timer.current)
      timer.current = null
    }
  }

  useEffect(() => {
    return () => {
      if (timer.current) {
        clearInterval(timer.current)
        timer.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (isVisible === false) {
      stop()
    }
  }, [isVisible])

  const play = () => {
    stop()
    if (reduce) {
      setVisible(N)
      return
    }
    setVisible(0)
    let i = 0
    timer.current = window.setInterval(() => {
      i += 1
      setVisible(i)
      if (i >= N) stop()
    }, 320)
  }

  const switchMode = (m: Mode) => {
    stop()
    setMode(m)
    setVisible(N)
  }

  const cumulative = values.slice(0, visible).reduce((a, b) => a + b, 0)

  return (
    <VizFrame
      title="Phần thưởng thưa thớt vs dày đặc: bài toán gán công (credit assignment)"
      honestyLabel="Minh hoạ khái niệm — chuỗi phần thưởng ví dụ"
      controls={
        <>
          <Button size="sm" variant={mode === "dense" ? "default" : "outline"} onClick={() => switchMode("dense")}>
            Dày đặc (dense)
          </Button>
          <Button size="sm" variant={mode === "sparse" ? "default" : "outline"} onClick={() => switchMode("sparse")}>
            Thưa thớt (sparse)
          </Button>
          <Button size="sm" variant="outline" className="ml-auto" onClick={play}>
            <Play className="h-4 w-4" />
            Chạy chuỗi
          </Button>
          <Button size="sm" variant="ghost" onClick={() => { stop(); setVisible(N) }}>
            <RotateCcw className="h-4 w-4" />
          </Button>
        </>
      }
      textSummary={
        <span>
          Chế độ <span className="font-semibold text-foreground">{mode === "dense" ? "dày đặc" : "thưa thớt"}</span> —
          tổng phần thưởng sau {visible}/{N} bước ={" "}
          <span className="font-mono font-semibold" style={{ color: cumulative < 0 ? "var(--color-alert-coral)" : "var(--color-signal-teal)" }}>
            {cumulative > 0 ? "+" : ""}{cumulative}
          </span>
          .
        </span>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-end gap-1.5 sm:gap-2">
          {values.map((v, i) => {
            const shown = i < visible
            const isDone = i === N - 1
            const big = mode === "dense" && (i === 3 || i === 6) // steps a4, a7 penalised
            const h = 8 + Math.abs(v) * 4
            const pos = v > 0
            return (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-24 w-full flex-col justify-end">
                  <div
                    className={cn(
                      "w-full rounded-sm transition-all duration-300 motion-reduce:transition-none",
                      big && "ring-1 ring-alert-coral"
                    )}
                    style={{
                      height: shown ? `${h}px` : "2px",
                      opacity: shown ? 1 : 0.15,
                      backgroundColor: v === 0
                        ? "var(--color-border)"
                        : pos
                          ? "var(--color-signal-teal)"
                          : "var(--color-alert-coral)",
                    }}
                  />
                </div>
                <span
                  className={cn(
                    "font-mono text-[10px] font-semibold transition-opacity",
                    shown ? "opacity-100" : "opacity-20",
                    v === 0 ? "text-muted-foreground" : pos ? "text-signal-teal" : "text-alert-coral"
                  )}
                >
                  {v > 0 ? "+" : ""}{v}
                </span>
                <span className="font-mono text-[9px] text-muted-foreground">{isDone ? "done" : `a${i + 1}`}</span>
              </div>
            )
          })}
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {mode === "dense" ? (
            <>
              Mỗi bước có tín hiệu riêng. Tác nhân thấy ngay <span className="text-alert-coral">bước a4 và a7</span> bị
              phạt nặng → biết chính xác quyết định nào cần tránh. Học nhanh, rõ ràng.
            </>
          ) : (
            <>
              Chín bước đầu đều bằng 0, chỉ đến <span className="text-alert-coral">bước cuối</span> mới nhận −50. Tác
              nhân không biết mình sai ở đâu — đây chính là <span className="text-foreground">bài toán gán công</span>,
              khiến việc học rất chậm.
            </>
          )}
        </p>
      </div>
    </VizFrame>
  )
}
