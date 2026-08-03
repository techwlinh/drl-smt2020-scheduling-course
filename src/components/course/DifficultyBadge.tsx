import { cn } from "@/lib/utils";

interface DifficultyBadgeProps {
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  className?: string;
}

const LABEL: Record<DifficultyBadgeProps["difficulty"], string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

// Status-dot treatment, matching the amber/teal/coral signal vocabulary used
// across nav + viz rather than generic traffic-light green/yellow/red pills.
const DOT: Record<DifficultyBadgeProps["difficulty"], string> = {
  beginner: "bg-signal-teal",
  intermediate: "bg-signal-amber",
  advanced: "bg-alert-coral",
};

export function DifficultyBadge({ difficulty, className }: DifficultyBadgeProps) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-mono text-[0.7rem] uppercase tracking-wide text-muted-foreground", className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", DOT[difficulty])} aria-hidden="true" />
      {LABEL[difficulty]}
    </span>
  );
}
