import { useParams, Link } from "react-router"
import { Clock, CheckCircle2, BookOpen, Sparkles, Check } from "lucide-react"
import {
  getChapter,
  getModulesForChapter,
  getChapterMinutes,
  getPart,
} from "@/content/registry"
import { ModuleGallery } from "@/components/course/ModuleGallery"
import { Badge } from "@/components/ui/badge"
import { useProgress } from "@/lib/progress"

export function ChapterWelcome() {
  const { chapterId } = useParams<{ chapterId: string }>()
  const { getChapterProgress } = useProgress()

  const chapter = chapterId ? getChapter(chapterId) : undefined

  if (!chapter) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <h1 className="text-2xl font-bold text-destructive">Chapter not found</h1>
        <p className="mt-2 text-muted-foreground">
          We couldn't find a chapter with id "{chapterId}".
        </p>
        <Link to="/" className="mt-4 inline-block text-primary underline underline-offset-4">
          Back to home
        </Link>
      </div>
    )
  }

  const part = getPart(chapter.partId)
  const modules = getModulesForChapter(chapter.id)
  const totalMinutes = getChapterMinutes(chapter.id)
  const progress = getChapterProgress(chapter.id)
  const progressPct = Math.round((progress.completed / Math.max(1, progress.total)) * 100)

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 space-y-10">
      {/* Chapter Banner */}
      <header className="relative overflow-hidden rounded-2xl border border-border/80 bg-card/60 p-8 glass-panel shadow-md space-y-4">
        {part && (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-[0.2em] font-bold text-signal-amber px-2 py-0.5 rounded bg-signal-amber/10 border border-signal-amber/20">
              P{part.order}.{chapter.order}
            </span>
            <span className="text-xs font-mono text-muted-foreground">
              {part.title}
            </span>
          </div>
        )}

        <h1 className="font-display text-4xl uppercase tracking-tight sm:text-5xl font-extrabold text-foreground">
          {chapter.title}
        </h1>

        <p className="max-w-3xl text-base sm:text-lg leading-relaxed text-muted-foreground">
          {chapter.summary}
        </p>

        {/* Progress Bar & Metadata */}
        <div className="pt-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-muted-foreground">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 bg-muted px-2.5 py-1 rounded-md">
              <Clock className="h-3.5 w-3.5 text-signal-teal" />
              {totalMinutes} phút học
            </span>
            <span className="inline-flex items-center gap-1.5 bg-muted px-2.5 py-1 rounded-md">
              <CheckCircle2 className="h-3.5 w-3.5 text-signal-amber" />
              {progress.completed}/{progress.total} hoàn thành ({progressPct}%)
            </span>
          </div>

          <div className="w-full sm:w-48 h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-signal-teal transition-all duration-300 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </header>

      {/* Learning Outcomes Checklist */}
      {chapter.learningOutcomes.length > 0 && (
        <section className="rounded-xl border border-signal-teal/30 bg-signal-teal/5 p-6 shadow-xs">
          <h2 className="text-xs font-bold font-mono uppercase tracking-wider text-signal-teal flex items-center gap-2 mb-4">
            <Sparkles className="h-4 w-4" />
            Mục tiêu bài học (What you'll learn)
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {chapter.learningOutcomes.map((outcome) => (
              <li key={outcome} className="flex items-start gap-3 text-sm text-foreground/90 bg-card/60 p-3 rounded-lg border border-border/60">
                <div className="mt-0.5 p-0.5 rounded-full bg-signal-teal/20 text-signal-teal shrink-0">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </div>
                <span>{outcome}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Modules Gallery List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-signal-teal" />
            Danh sách Modules ({modules.length})
          </h2>
        </div>
        <ModuleGallery modules={modules} />
      </section>

      {/* Prerequisites */}
      {modules.length > 0 && modules[0].prerequisites.length > 0 && (
        <section className="rounded-lg border border-border bg-card/40 p-4">
          <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
            Điều kiện tiên quyết (Prerequisites)
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {modules[0].prerequisites.map((pre) => (
              <Badge key={pre} variant="outline" className="font-mono text-xs">
                {pre}
              </Badge>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
