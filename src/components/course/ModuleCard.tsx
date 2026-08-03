import { Link } from "react-router"
import { Clock, Sparkles, CheckCircle2, ArrowRight } from "lucide-react"
import type { Module } from "@/content/types"
import { Card } from "@/components/ui/card"
import { DifficultyBadge } from "@/components/course/DifficultyBadge"
import { useProgress } from "@/lib/progress"
import { cn } from "@/lib/utils"

interface ModuleCardProps {
  module: Module
}

export function ModuleCard({ module }: ModuleCardProps) {
  const { isComplete } = useProgress()
  const completed = isComplete(module.id)
  const hasInteractive = module.interactiveKeys.length > 0

  return (
    <Link
      to={`/module/${module.id}`}
      className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      aria-label={`Study module: ${module.title}`}
    >
      <Card
        size="sm"
        className={cn(
          "relative h-full border p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg bg-card/80 backdrop-blur-xs overflow-hidden",
          completed
            ? "border-signal-teal/40 bg-signal-teal/5"
            : "border-border hover:border-signal-teal/50"
        )}
      >
        {/* Left Status Bar Indicator */}
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-1 transition-all",
            completed
              ? "bg-signal-teal"
              : "bg-transparent group-hover:bg-signal-amber"
          )}
        />

        <div className="flex items-start justify-between gap-2">
          <span className="font-mono text-xs font-bold text-signal-amber">
            {module.id.toUpperCase()}
          </span>
          {completed ? (
            <span
              className="inline-flex items-center gap-1 text-xs font-semibold text-signal-teal bg-signal-teal/10 px-2 py-0.5 rounded-full border border-signal-teal/20"
              aria-label="Completed"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Đã học
            </span>
          ) : hasInteractive ? (
            <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-signal-amber bg-signal-amber/10 px-2 py-0.5 rounded-full border border-signal-amber/20">
              <Sparkles className="h-3 w-3" />
              Viz Interactive
            </span>
          ) : null}
        </div>

        <h3 className="mt-3 text-base font-bold tracking-tight text-foreground group-hover:text-signal-teal transition-colors">
          {module.order}. {module.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground line-clamp-3">
          {module.blurb}
        </p>

        <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <DifficultyBadge difficulty={module.difficulty} />
          
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 font-mono text-[0.7rem]">
              <Clock className="h-3.5 w-3.5 text-muted-foreground/70" />
              {module.estMinutes} phút
            </span>
            <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all text-signal-teal" />
          </div>
        </div>
      </Card>
    </Link>
  )
}
