import { useState, useEffect, useMemo, useRef } from "react"
import { useNavigate } from "react-router"
import { Search, BookOpen, Layers, ArrowRight, X } from "lucide-react"
import { getOrderedModules, registry } from "@/content/registry"
import type { Module } from "@/content/types"
import { DifficultyBadge } from "@/components/course/DifficultyBadge"

interface CommandSearchProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandSearch({ open, onOpenChange }: CommandSearchProps) {
  const [query, setQuery] = useState("")
  const [selectedIndex, setSelectedIndex] = useState(0)
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  // Listen for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, onOpenChange])

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50)
    } else {
      setQuery("")
      setSelectedIndex(0)
    }
  }, [open])

  const modules = useMemo(() => getOrderedModules(), [])

  // Filter modules and chapters based on query
  const results = useMemo(() => {
    if (!query.trim()) {
      // Show initial featured/recommended modules
      return modules.slice(0, 8)
    }
    const q = query.toLowerCase().trim()
    return modules.filter((m) => {
      const chapter = registry.chapters.find((c) => c.id === m.chapterId)
      return (
        m.title.toLowerCase().includes(q) ||
        m.blurb.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        (chapter && chapter.title.toLowerCase().includes(q))
      )
    })
  }, [query, modules])

  // Reset selected index when results change
  useEffect(() => {
    setSelectedIndex(0)
  }, [results])

  const handleSelect = (mod: Module) => {
    onOpenChange(false)
    navigate(`/module/${mod.id}`)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, results.length))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + results.length) % Math.max(1, results.length))
    } else if (e.key === "Enter" && results[selectedIndex]) {
      e.preventDefault()
      handleSelect(results[selectedIndex])
    } else if (e.key === "Escape") {
      onOpenChange(false)
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-background/80 backdrop-blur-md transition-opacity animate-in fade-in duration-150"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-xl border border-border bg-card shadow-2xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center border-b border-border px-4 py-3 bg-muted/20">
          <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tìm kiếm module, bài học, thuật toán (nhấn Esc để đóng)..."
            className="flex-1 bg-transparent px-3 py-1 text-sm outline-none placeholder:text-muted-foreground text-foreground"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="p-1 rounded hover:bg-muted text-muted-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <span className="ml-2 font-mono text-[0.65rem] px-1.5 py-0.5 rounded border border-border bg-muted text-muted-foreground">
            ESC
          </span>
        </div>

        {/* Search Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Không tìm thấy module phù hợp với "<span className="font-semibold text-foreground">{query}</span>"
            </div>
          ) : (
            results.map((item, index) => {
              const isSelected = index === selectedIndex
              const chapter = registry.chapters.find((c) => c.id === item.chapterId)

              return (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`group flex items-start justify-between gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                    isSelected
                      ? "bg-primary/10 border-l-2 border-l-primary text-foreground"
                      : "hover:bg-muted/50 text-muted-foreground"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`mt-0.5 p-1.5 rounded-md ${isSelected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                      <BookOpen className="h-4 w-4 shrink-0" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[0.65rem] text-signal-amber font-semibold">
                          {item.id.toUpperCase()}
                        </span>
                        {chapter && (
                          <span className="inline-flex items-center gap-1 text-[0.7rem] text-muted-foreground truncate">
                            <Layers className="h-3 w-3" />
                            {chapter.title}
                          </span>
                        )}
                      </div>
                      <h4 className={`text-sm font-semibold truncate mt-0.5 ${isSelected ? "text-foreground" : "text-foreground/90"}`}>
                        {item.order}. {item.title}
                      </h4>
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                        {item.blurb}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <DifficultyBadge difficulty={item.difficulty} />
                    <ArrowRight className={`h-4 w-4 transition-transform ${isSelected ? "translate-x-0.5 text-primary" : "opacity-0"}`} />
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex items-center justify-between border-t border-border px-4 py-2 text-[0.7rem] text-muted-foreground bg-muted/30">
          <div className="flex items-center gap-3">
            <span><kbd className="font-mono bg-muted px-1 rounded border">↑</kbd> <kbd className="font-mono bg-muted px-1 rounded border">↓</kbd> Di chuyển</span>
            <span><kbd className="font-mono bg-muted px-1 rounded border">↵</kbd> Chọn</span>
          </div>
          <span>Deep RL for Scheduling</span>
        </div>
      </div>
    </div>
  )
}
