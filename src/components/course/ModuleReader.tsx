import { useEffect, useState, useRef, useMemo, lazy, Suspense } from "react"
import { useParams, Link } from "react-router"
import { MDXProvider } from "@mdx-js/react"
import { toast } from "sonner"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  BookOpen,
} from "lucide-react"

import { getModule, getChapter, getAdjacentModules } from "@/content/registry"
import { resolveModuleMdx } from "@/lib/mdx-loader"
import { mdxComponents } from "@/components/mdx-components"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { useProgress } from "@/lib/progress"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import type { Difficulty } from "@/content/types"

interface TocEntry {
  id: string
  text: string
  html: string
  level: number
}

function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const styles = {
    beginner: "bg-signal-teal/15 text-signal-teal border-signal-teal/30",
    intermediate: "bg-signal-amber/15 text-signal-amber border-signal-amber/30",
    advanced: "bg-alert-coral/15 text-alert-coral border-alert-coral/30",
  }
  const labels = {
    beginner: "Cơ bản",
    intermediate: "Trung cấp",
    advanced: "Nâng cao",
  }
  return (
    <span
      className={cn(
        "font-mono text-xs font-semibold px-2 py-0.5 rounded border uppercase tracking-wider",
        styles[difficulty]
      )}
    >
      {labels[difficulty]}
    </span>
  )
}

function ModuleNotFound({ moduleId }: { moduleId?: string }) {
  return (
    <div className="mx-auto max-w-3xl p-8 text-center space-y-4">
      <h2 className="text-2xl font-bold text-foreground">
        Không tìm thấy bài học ({moduleId})
      </h2>
      <p className="text-muted-foreground">
        Bài học này không tồn tại hoặc đường dẫn bị hỏng.
      </p>
      <Link
        to="/"
        className="inline-flex items-center justify-center rounded-md text-sm font-semibold border border-border px-4 py-2 hover:bg-muted"
      >
        Quay về trang chủ
      </Link>
    </div>
  )
}

export function ModuleReader() {
  const { moduleId } = useParams<{ moduleId: string }>()
  const { isComplete, setComplete } = useProgress()
  const contentRef = useRef<HTMLDivElement>(null)
  const [toc, setToc] = useState<TocEntry[]>([])
  const [activeTocId, setActiveTocId] = useState<string>("")

  const module = moduleId ? getModule(moduleId) : undefined
  const importer = module ? resolveModuleMdx(module.mdxPath) : null

  // Scroll to top helper
  const scrollToTop = () => {
    const mainEl = document.getElementById("main-scroll-area")
    if (mainEl) {
      mainEl.scrollTop = 0
    }
    window.scrollTo({ top: 0, behavior: "instant" })
  }

  // Scroll to top when module changes
  useEffect(() => {
    scrollToTop()
  }, [moduleId])

  // Lazily load MDX component
  const MdxComponent = useMemo(() => {
    if (!importer) return null
    return lazy(importer as () => Promise<{ default: React.ComponentType }>)
  }, [importer])

  // MutationObserver & Dynamic TOC scanner
  useEffect(() => {
    if (!contentRef.current) return

    const isSameToc = (a: TocEntry[], b: TocEntry[]) => {
      if (a.length !== b.length) return false
      return a.every(
        (item, i) =>
          item.id === b[i].id &&
          item.text === b[i].text &&
          item.html === b[i].html
      )
    }

    const buildToc = () => {
      const nodes = contentRef.current?.querySelectorAll("h2, h3") ?? []
      const entries: TocEntry[] = []
      nodes.forEach((node) => {
        if (node.id) {
          entries.push({
            id: node.id,
            text: node.textContent ?? "",
            html: node.innerHTML,
            level: node.tagName === "H2" ? 2 : 3,
          })
        }
      })
      setToc((prev) => (isSameToc(prev, entries) ? prev : entries))
    }

    // Run buildToc immediately and after short delay for Suspense
    buildToc()
    const timer = setTimeout(buildToc, 150)

    // Observe DOM mutations inside MDX content container
    const observer = new MutationObserver(buildToc)
    observer.observe(contentRef.current, { childList: true, subtree: true })

    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [moduleId, MdxComponent])

  // Intersection Observer for scrollspy highlight
  useEffect(() => {
    if (toc.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveTocId(entry.target.id)
          }
        })
      },
      { rootMargin: "-80px 0px -70% 0px" }
    )

    toc.forEach((entry) => {
      const el = document.getElementById(entry.id)
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [toc])

  if (!module || !importer || !MdxComponent) {
    return <ModuleNotFound moduleId={moduleId} />
  }

  const chapter = getChapter(module.chapterId)
  const { prev, next } = getAdjacentModules(module.id)
  const completed = isComplete(module.id)

  const handleToggleComplete = () => {
    const nextState = !completed
    setComplete(module.id, nextState)
    if (nextState) {
      toast.success("Đã hoàn thành module! 🎉", {
        description: module.title,
      })
    } else {
      toast("Đã đánh dấu chưa học", {
        description: module.title,
      })
    }
  }

  return (
    <div key={moduleId} className="mx-auto flex w-full max-w-[1500px] gap-8 sm:gap-10 px-8 sm:px-10 py-8 sm:py-10">
      <article className="min-w-0 flex-1">
        {/* Article Breadcrumb & Metadata Header */}
        <header className="space-y-4 mb-8">
          {chapter && (
            <Link
              to={`/chapter/${chapter.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-signal-teal transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {chapter.title}
            </Link>
          )}

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-bold text-signal-amber px-2 py-0.5 rounded bg-signal-amber/10 border border-signal-amber/20">
              {module.id.toUpperCase()}
            </span>
            <DifficultyBadge difficulty={module.difficulty} />
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-mono">
              <Clock className="h-3.5 w-3.5" />
              {module.estMinutes} phút đọc
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            {module.order}. {module.title}
          </h1>

          <p className="text-base text-muted-foreground leading-relaxed border-l-2 border-signal-teal/40 pl-4 py-1 italic bg-muted/20 rounded-r-md">
            {module.blurb}
          </p>
        </header>

        <Separator className="my-6" />

        {/* MDX Body Content */}
        <div ref={contentRef} className="w-full max-w-none prose dark:prose-invert">
          <MDXProvider components={mdxComponents}>
            <ErrorBoundary>
              <Suspense
                fallback={
                  <div className="animate-pulse space-y-4 py-8">
                    <div className="h-8 w-2/3 rounded bg-muted" />
                    <div className="h-4 w-full rounded bg-muted" />
                    <div className="h-4 w-5/6 rounded bg-muted" />
                  </div>
                }
              >
                <MdxComponent />
              </Suspense>
            </ErrorBoundary>
          </MDXProvider>
        </div>

        <Separator className="my-10" />

        {/* Complete Module Button Action */}
        <div className="w-full flex items-center justify-between gap-4 p-5 rounded-xl border border-border bg-card/60 glass-panel">
          <div>
            <h4 className="text-sm font-semibold text-foreground">
              {completed ? "Bạn đã hoàn thành module này" : "Đã tiếp thu xong bài học này?"}
            </h4>
            <p className="text-xs text-muted-foreground">
              Đánh dấu để lưu lại tiến độ học tập trên lộ trình DRL.
            </p>
          </div>

          <Button
            variant={completed ? "outline" : "default"}
            onClick={handleToggleComplete}
            className={cn(
              "gap-2 shrink-0 font-semibold transition-all",
              completed
                ? "border-signal-teal text-signal-teal hover:bg-signal-teal/10"
                : "bg-signal-teal text-signal-teal-foreground hover:bg-signal-teal/90 shadow-md shadow-signal-teal/20"
            )}
          >
            {completed ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Đã hoàn thành
              </>
            ) : (
              <>
                <Circle className="h-4 w-4" />
                Đánh dấu hoàn thành
              </>
            )}
          </Button>
        </div>

        {/* Previous / Next Module Navigation */}
        <nav
          className="mt-8 flex w-full items-stretch justify-between gap-4"
          aria-label="Module navigation"
        >
          {prev ? (
            <Link
              to={`/module/${prev.id}`}
              className="group flex flex-1 flex-col rounded-xl border border-border p-4 transition-all hover:border-signal-teal/50 hover:bg-card/80 bg-card/40"
            >
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-mono">
                <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-1 transition-transform text-signal-teal" />
                Bài trước
              </span>
              <span className="mt-1 text-sm font-semibold text-foreground group-hover:text-signal-teal transition-colors line-clamp-1">
                {prev.title}
              </span>
            </Link>
          ) : (
            <div className="flex-1" />
          )}

          {next ? (
            <Link
              to={`/module/${next.id}`}
              className="group flex flex-1 flex-col items-end rounded-xl border border-border p-4 text-right transition-all hover:border-signal-teal/50 hover:bg-card/80 bg-card/40"
            >
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-mono">
                Bài tiếp theo <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform text-signal-teal" />
              </span>
              <span className="mt-1 text-sm font-semibold text-foreground group-hover:text-signal-teal transition-colors line-clamp-1">
                {next.title}
              </span>
            </Link>
          ) : (
            <div className="flex-1" />
          )}
        </nav>
      </article>

      {/* Sticky Table of Contents (TOC) */}
      {toc.length > 0 && (
        <aside className="hidden lg:block w-56 shrink-0">
          <div className="sticky top-20 flex max-h-[calc(100vh-6rem)] flex-col space-y-3 p-4 rounded-xl border border-border bg-card/40 glass-panel">
            <h4 className="shrink-0 font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-signal-teal" />
              Mục lục bài học
            </h4>
            <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto text-xs">
              {toc.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={cn(
                    "block py-1 leading-snug transition-colors line-clamp-2",
                    item.level === 3 && "pl-3",
                    activeTocId === item.id
                      ? "font-semibold text-signal-teal"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  dangerouslySetInnerHTML={{ __html: item.html }}
                />
              ))}
            </nav>
          </div>
        </aside>
      )}
    </div>
  )
}
