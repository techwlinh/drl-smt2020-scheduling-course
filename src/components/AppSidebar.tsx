import { useState } from "react"
import { NavLink } from "react-router"
import { Search, CheckCircle2, Cpu, HelpCircle, ChevronRight, ChevronDown, BookOpen, Eye, EyeOff } from "lucide-react"
import { getPartsSorted, getChaptersForPart, getModulesForChapter, getOrderedModules } from "@/content/registry"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useProgress } from "@/lib/progress"
import { cn } from "@/lib/utils"

interface AppSidebarProps {
  className?: string
  onNavigate?: () => void
  onOpenSearch?: () => void
}

export function AppSidebar({ className, onNavigate, onOpenSearch }: AppSidebarProps) {
  const parts = getPartsSorted()
  const { progress } = useProgress()

  // Default: hide modules (show only chapters)
  const [showModules, setShowModules] = useState(false)
  // Per-chapter expansion override
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({})

  const toggleChapter = (chapterId: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setExpandedChapters((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }))
  }

  const allModules = getOrderedModules()
  const totalCompleted = Object.keys(progress).length
  const overallPct = Math.round((totalCompleted / allModules.length) * 100)

  return (
    <div className={cn("flex flex-col h-full min-h-0 bg-card/60 border-r border-border backdrop-blur-md", className)}>
      {/* Header Logo */}
      <div className="p-4 border-b border-border bg-muted/20 space-y-3">
        <NavLink
          to="/"
          className="group flex flex-col gap-1.5 hover:opacity-95 transition-opacity"
          onClick={onNavigate}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs tracking-[0.18em] uppercase text-signal-teal font-semibold flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-signal-teal animate-pulse-dot" />
              SMT2020 · FAB DISPATCH
            </span>
            <span className="font-mono text-xs text-muted-foreground">v1.0</span>
          </div>
          <span className="font-display text-xl uppercase tracking-wide leading-tight text-foreground group-hover:text-primary transition-colors">
            Deep RL for Scheduling
          </span>
        </NavLink>

        {/* Quick Search Bar Trigger */}
        {onOpenSearch && (
          <button
            onClick={onOpenSearch}
            className="flex items-center justify-between w-full px-3 py-2 text-xs rounded-lg border border-border bg-background/80 hover:bg-muted text-muted-foreground transition-all shadow-2xs"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-signal-amber" />
              <span>Tìm kiếm khóa học...</span>
            </span>
            <kbd className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded border border-border">
              ⌘K
            </kbd>
          </button>
        )}
      </div>

      {/* Global Module Toggle Control Bar */}
      <div className="px-4 py-2.5 border-b border-border/50 flex items-center justify-between bg-card/30">
        <span className="text-xs font-mono font-bold text-muted-foreground tracking-wider uppercase">
          LỘ TRÌNH HỌC TẬP
        </span>
        <button
          onClick={() => setShowModules(!showModules)}
          className="flex items-center gap-1.5 text-xs font-mono text-signal-teal hover:bg-signal-teal/15 px-2.5 py-1 rounded-md border border-signal-teal/25 transition-all shadow-2xs"
        >
          {showModules ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{showModules ? "Thu gọn bài" : "Xem bài học"}</span>
        </button>
      </div>

      {/* Navigation List */}
      <ScrollArea className="flex-1 min-h-0">
        <nav className="p-4 space-y-7" aria-label="Course Navigation">
          {parts.map((part) => {
            const chapters = getChaptersForPart(part.id)
            
            // Count total and completed modules in this part
            let partTotal = 0
            let partCompleted = 0
            chapters.forEach((chap) => {
              const mods = getModulesForChapter(chap.id)
              partTotal += mods.length
              mods.forEach((m) => {
                if (progress[m.id]) partCompleted++
              })
            })

            return (
              <div key={part.id} className="space-y-3">
                {/* Part Header */}
                <div className="flex items-center justify-between px-1">
                  <h2 className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs font-bold text-signal-amber px-2 py-0.5 bg-signal-amber/10 rounded-md border border-signal-amber/20 shrink-0">
                      PART {part.order}
                    </span>
                    <span className="text-xs font-extrabold tracking-wider uppercase text-foreground/90 truncate">
                      {part.title}
                    </span>
                  </h2>
                  <span className="font-mono text-xs text-muted-foreground shrink-0 pl-2">
                    {partCompleted}/{partTotal}
                  </span>
                </div>

                {/* Chapter & Module Tree */}
                <div className="space-y-2 border-l-2 border-border/50 ml-3 pl-3">
                  {chapters.map((chapter) => {
                    const chapterMods = getModulesForChapter(chapter.id)
                    const chapterDoneCount = chapterMods.filter((m) => progress[m.id]).length
                    const isChapterComplete = chapterDoneCount === chapterMods.length && chapterMods.length > 0
                    
                    // Determine if modules for this chapter should be visible
                    const isExpanded = expandedChapters[chapter.id] ?? showModules

                    return (
                      <div key={chapter.id} className="space-y-1.5">
                        {/* Chapter Row */}
                        <div className="flex items-center justify-between group rounded-lg px-2.5 py-2 hover:bg-accent/60 transition-all border border-transparent hover:border-border/40">
                          <NavLink
                            to={`/chapter/${chapter.id}`}
                            onClick={onNavigate}
                            className={({ isActive }) =>
                              cn(
                                "flex-1 flex items-center gap-2 min-w-0 text-sm font-semibold transition-colors leading-snug",
                                isActive
                                  ? "text-signal-teal font-extrabold"
                                  : "text-foreground/90 group-hover:text-foreground"
                              )
                            }
                          >
                            <BookOpen className="h-4 w-4 shrink-0 text-signal-amber" />
                            <span className="truncate">Chương {part.order}.{chapter.order}: {chapter.title}</span>
                          </NavLink>

                          <div className="flex items-center gap-2 shrink-0 ml-2">
                            {isChapterComplete ? (
                              <CheckCircle2 className="h-4 w-4 text-signal-teal" />
                            ) : chapterDoneCount > 0 ? (
                              <span className="font-mono text-xs text-signal-amber bg-signal-amber/10 px-1.5 py-0.5 rounded-md border border-signal-amber/20">
                                {chapterDoneCount}/{chapterMods.length}
                              </span>
                            ) : null}

                            {/* Individual Expand Toggle Button */}
                            <button
                              onClick={(e) => toggleChapter(chapter.id, e)}
                              className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                              aria-label={isExpanded ? "Collapse modules" : "Expand modules"}
                            >
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4 text-signal-teal" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Nested Module Items List (shown only if expanded) */}
                        {isExpanded && (
                          <ul className="space-y-1.5 border-l border-border/40 ml-3 pl-3 py-1 animate-in fade-in-50 duration-200">
                            {chapterMods.map((m) => (
                              <li key={m.id}>
                                <NavLink
                                  to={`/module/${m.id}`}
                                  onClick={onNavigate}
                                  className={({ isActive }) =>
                                    cn(
                                      "group flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium transition-all",
                                      isActive
                                        ? "bg-signal-teal/15 text-signal-teal font-extrabold border-l-2 border-l-signal-teal -ml-[1px] shadow-2xs"
                                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                    )
                                  }
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground/60 group-hover:translate-x-0.5 transition-transform" />
                                    <span className="truncate">{m.order}. {m.title}</span>
                                  </div>

                                  {progress[m.id] && (
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-signal-teal ml-1" />
                                  )}
                                </NavLink>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </nav>
      </ScrollArea>

      {/* Footer Progress & Glossary */}
      <div className="border-t border-border p-4 bg-muted/20 space-y-3.5">
        {/* Overall Completion Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-muted-foreground flex items-center gap-1.5 font-semibold">
              <Cpu className="h-3.5 w-3.5 text-signal-teal" /> Tiến độ học tập
            </span>
            <span className="text-foreground font-bold">{totalCompleted}/40 ({overallPct}%)</span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-signal-teal transition-all duration-300 rounded-full"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        {/* Glossary Link */}
        <NavLink
          to="/glossary"
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-all border border-border/50",
              "hover:bg-accent hover:text-accent-foreground shadow-2xs",
              isActive ? "bg-primary/10 text-primary border-primary/30" : "text-muted-foreground bg-card/40"
            )
          }
        >
          <HelpCircle className="h-4 w-4 text-signal-amber shrink-0" />
          <span>Thuật ngữ (Glossary)</span>
        </NavLink>
      </div>
    </div>
  )
}
