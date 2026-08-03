import { useState, type ReactNode } from "react"
import { ChevronRight, Code2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface CodeFoldProps {
  title?: string
  defaultOpen?: boolean
  children: ReactNode
}

/** Collapsible wrapper for a fenced code block — collapsed by default. */
export function CodeFold({ title = "Xem mã minh hoạ", defaultOpen = false, children }: CodeFoldProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="my-4 overflow-hidden rounded-md border border-border">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted/50",
          open && "border-b border-border"
        )}
      >
        <ChevronRight className={cn("h-4 w-4 shrink-0 text-signal-teal transition-transform", open && "rotate-90")} />
        <Code2 className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="flex-1">{title}</span>
        <span className="font-mono text-[10px] text-muted-foreground">{open ? "ẩn" : "xổ ra"}</span>
      </button>
      {open && <div className="[&>div]:my-0 [&>div]:rounded-none">{children}</div>}
    </div>
  )
}
