import type { ReactNode } from "react"
import { Info, Activity } from "lucide-react"
import { cn } from "@/lib/utils"

interface VizFrameProps {
  title: string
  /** Mandatory honesty label — e.g. "Illustrative — seeded demo, not real PPO training". */
  honestyLabel: string
  /** Interactive controls (buttons, sliders) rendered in the control bar. */
  controls?: ReactNode
  /** Screen-reader/text summary of the current state or metrics. */
  textSummary?: ReactNode
  children: ReactNode
  className?: string
}

export function VizFrame({
  title,
  honestyLabel,
  controls,
  textSummary,
  children,
  className,
}: VizFrameProps) {
  return (
    <figure
      className={cn(
        "my-8 overflow-hidden rounded-lg border border-border bg-card glass-panel",
        className
      )}
      role="group"
      aria-label={title}
    >
      <figcaption className="tick-rule flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-signal-teal animate-pulse-dot" />
          <span className="font-mono text-xs text-foreground font-semibold flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-signal-teal" />
            {title}
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-signal-amber/30 bg-signal-amber/10 px-3 py-0.5 text-xs font-mono font-medium text-signal-amber">
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {honestyLabel}
        </span>
      </figcaption>

      <div className="p-4 sm:p-6">{children}</div>

      {controls && (
        <div className="flex flex-wrap items-center gap-3 border-t border-border bg-muted/30 px-4 py-3">
          {controls}
        </div>
      )}

      {textSummary && (
        <div className="border-t border-border/80 px-4 py-2.5 text-xs text-muted-foreground font-mono bg-card/40" aria-live="polite">
          {textSummary}
        </div>
      )}
    </figure>
  )
}
