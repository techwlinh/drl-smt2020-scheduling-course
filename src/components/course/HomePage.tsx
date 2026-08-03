import { Link } from "react-router"
import {
  ArrowRight,
  Factory,
  Cpu,
  BarChart3,
  Layers,
  Play,
  Sparkles,
  Clock,
  BookOpen,
  Target,
  CheckCircle2,
} from "lucide-react"
import {
  getPartsSorted,
  getChaptersForPart,
  getModulesForChapter,
  getOrderedModules,
} from "@/content/registry"
import { buttonVariants } from "@/components/ui/button"
import { useProgress } from "@/lib/progress"
import { cn } from "@/lib/utils"

const BAR_WEIGHT = [1, 1.3, 1, 1.3, 1]

const PART_ICONS = [Factory, Cpu, Layers, Target, Sparkles]

export function HomePage() {
  const parts = getPartsSorted()
  const orderedModules = getOrderedModules()
  const totalModules = orderedModules.length
  const totalWeight = BAR_WEIGHT.reduce((a, b) => a + b, 0)
  const { progress } = useProgress()

  const completedCount = orderedModules.filter((m) => progress[m.id]).length
  const overallPct =
    totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0

  // Resume target: first module the learner hasn't completed yet.
  const nextModule = orderedModules.find((m) => !progress[m.id]) ?? null
  const totalMinutes = orderedModules.reduce((a, m) => a + m.estMinutes, 0)
  const hasStarted = completedCount > 0

  const firstChapter = getChaptersForPart(parts[0].id)[0]
  const startTarget = nextModule
    ? `/module/${nextModule.id}`
    : firstChapter
      ? `/chapter/${firstChapter.id}`
      : "/"

  // Progress ring geometry
  const R = 26
  const C = 2 * Math.PI * R
  const dash = (overallPct / 100) * C

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 sm:py-14 space-y-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl border border-border/80 bg-card/60 p-8 sm:p-12 glass-panel shadow-xl">
        {/* Background Grid Pattern & Ambient Glow */}
        <div className="absolute inset-0 bg-dispatch-grid opacity-30 pointer-events-none" />
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-signal-teal/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-signal-amber/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-start text-left max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-signal-teal/30 bg-signal-teal/10 px-3.5 py-1 text-xs font-mono text-signal-teal font-semibold">
            <span className="h-2 w-2 rounded-full bg-signal-teal animate-pulse-dot" />
            DISPATCH SIMULATION · SMT2020 FAB DATASET
          </div>

          <h1 className="mt-4 font-display text-4xl uppercase leading-[0.95] tracking-tight sm:text-6xl md:text-7xl text-foreground font-extrabold">
            Học Tối Ưu Hóa Lập Lịch <br />
            Bằng <span className="text-signal-teal gradient-title">Deep RL</span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-muted-foreground leading-relaxed">
            Khóa học chuyên sâu &amp; trực quan về{" "}
            <strong className="text-foreground font-semibold">
              Deep Reinforcement Learning
            </strong>{" "}
            giải quyết bài toán điều phối quy trình sản xuất thực tế tại nhà máy
            bán dẫn SMT2020 với 105 nhóm thiết bị &amp; hàng ngàn lô bán dẫn.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to={startTarget}
              className={cn(
                buttonVariants({ size: "lg" }),
                "gap-2 font-semibold bg-signal-teal hover:bg-signal-teal/90 text-signal-teal-foreground shadow-lg shadow-signal-teal/20 transition-all hover:scale-[1.02]"
              )}
            >
              <Play className="h-4 w-4 fill-current" />
              {hasStarted ? "Tiếp tục học tập" : "Bắt đầu học ngay"}
            </Link>

            <a
              href="#roadmap"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "gap-2 font-medium border-border")}
            >
              <Layers className="h-4 w-4 text-signal-amber" />
              Xem lộ trình 5 phần
            </a>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-border/60 pt-8">
          <div className="space-y-1">
            <span className="font-mono text-2xl sm:text-3xl font-extrabold text-foreground">{totalModules}</span>
            <p className="text-xs text-muted-foreground font-medium">Modules Học tập</p>
          </div>
          <div className="space-y-1">
            <span className="font-mono text-2xl sm:text-3xl font-extrabold text-signal-amber">105</span>
            <p className="text-xs text-muted-foreground font-medium">Nhóm thiết bị SMT2020</p>
          </div>
          <div className="space-y-1">
            <span className="font-mono text-2xl sm:text-3xl font-extrabold text-signal-teal">1,000,000</span>
            <p className="text-xs text-muted-foreground font-medium">PPO Training Steps</p>
          </div>
          <div className="space-y-1">
            <span className="font-mono text-2xl sm:text-3xl font-extrabold text-foreground">5</span>
            <p className="text-xs text-muted-foreground font-medium">Visualizations Tương tác</p>
          </div>
        </div>
      </section>

      {/* Resume / Progress Panel */}
      <section className="grid gap-5 md:grid-cols-[1fr_auto] items-stretch">
        {/* Next-up card */}
        <Link
          to={startTarget}
          className="group relative flex items-center gap-5 overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm transition-all hover:border-signal-teal/50 hover:shadow-md hover:-translate-y-0.5"
        >
          <div className="absolute inset-0 bg-dispatch-grid opacity-20 pointer-events-none" />
          <div className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-signal-teal/15 text-signal-teal border border-signal-teal/30">
            {nextModule ? (
              <Play className="h-6 w-6 fill-current" />
            ) : (
              <CheckCircle2 className="h-6 w-6" />
            )}
          </div>
          <div className="relative z-10 min-w-0 flex-1">
            <span className="font-mono text-xs uppercase tracking-wider text-signal-amber font-semibold">
              {nextModule
                ? hasStarted
                  ? "Tiếp tục · Bài học tiếp theo"
                  : "Bắt đầu · Bài học đầu tiên"
                : "Hoàn thành khóa học"}
            </span>
            <h3 className="mt-1 text-lg font-semibold text-foreground group-hover:text-signal-teal transition-colors truncate">
              {nextModule ? nextModule.title : "Bạn đã hoàn thành tất cả modules!"}
            </h3>
            {nextModule && (
              <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground font-mono">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {nextModule.estMinutes} phút
                </span>
                <span className="flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5" />~{totalMinutes} phút tổng cộng
                </span>
              </div>
            )}
          </div>
          <ArrowRight className="relative z-10 h-5 w-5 shrink-0 text-muted-foreground group-hover:text-signal-teal group-hover:translate-x-1 transition-all" />
        </Link>

        {/* Progress ring */}
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm md:w-64">
          <div className="relative shrink-0">
            <svg width="64" height="64" viewBox="0 0 64 64" className="-rotate-90">
              <circle
                cx="32"
                cy="32"
                r={R}
                fill="none"
                strokeWidth="6"
                className="stroke-muted"
              />
              <circle
                cx="32"
                cy="32"
                r={R}
                fill="none"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${dash} ${C}`}
                className="stroke-signal-teal transition-all duration-500"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center font-mono text-sm font-extrabold text-foreground">
              {overallPct}%
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Tiến độ của bạn</p>
            <p className="font-mono text-xs text-muted-foreground">
              {completedCount}/{totalModules} modules
            </p>
          </div>
        </div>
      </section>

      {/* Signature Dispatch Roadmap Section */}
      <section id="roadmap" className="space-y-6 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-signal-amber font-semibold">
              Lộ trình 5 phần · Interactive Dispatch Board
            </span>
            <h2 className="font-display text-3xl uppercase tracking-tight font-bold text-foreground">
              Sơ Đồ Học Tập Lập Lịch
            </h2>
          </div>
          <span className="font-mono text-xs text-muted-foreground bg-muted px-3 py-1 rounded-full border">
            {totalModules} Modules hoàn chỉnh
          </span>
        </div>

        <ol className="space-y-4">
          {parts.map((part, index) => {
            const firstChap = getChaptersForPart(part.id)[0]
            const chapters = getChaptersForPart(part.id)
            const PartIcon = PART_ICONS[index] ?? Layers
            let partModulesCount = 0
            let partDoneCount = 0

            chapters.forEach((c) => {
              const mods = getModulesForChapter(c.id)
              partModulesCount += mods.length
              mods.forEach((m) => {
                if (progress[m.id]) partDoneCount++
              })
            })

            const widthPct = (BAR_WEIGHT[index] / totalWeight) * 100
            const donePct =
              partModulesCount > 0
                ? Math.round((partDoneCount / partModulesCount) * 100)
                : 0
            const isPartComplete =
              partDoneCount === partModulesCount && partModulesCount > 0

            return (
              <li key={part.id}>
                <Link
                  to={firstChap ? `/chapter/${firstChap.id}` : "/"}
                  className="group relative flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-xl border border-border/70 bg-card p-5 transition-all hover:border-signal-teal/50 hover:shadow-md hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-3 shrink-0 sm:w-52">
                    <span
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-lg border shrink-0",
                        isPartComplete
                          ? "bg-signal-teal/15 text-signal-teal border-signal-teal/30"
                          : "bg-signal-amber/10 text-signal-amber border-signal-amber/20"
                      )}
                    >
                      {isPartComplete ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <PartIcon className="h-5 w-5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-bold text-signal-amber">
                        PART {part.order}
                      </span>
                      <p className="text-xs font-mono text-muted-foreground">
                        {partDoneCount > 0
                          ? `${partDoneCount}/${partModulesCount} bài`
                          : `${partModulesCount} bài · ${chapters.length} chương`}
                      </p>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-semibold text-foreground group-hover:text-signal-teal transition-colors">
                      {part.title}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                      {part.summary}
                    </p>
                  </div>

                  {/* Gantt Bar Visualization for Part */}
                  <div className="w-full sm:w-48 shrink-0">
                    <div className="h-3 rounded-full bg-muted/60 overflow-hidden relative">
                      <div
                        className="h-full bg-gradient-to-r from-signal-teal/60 to-signal-teal rounded-full transition-all group-hover:brightness-110"
                        style={{ width: `${donePct > 0 ? donePct : widthPct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-right font-mono text-[0.65rem] text-muted-foreground">
                      {donePct > 0 ? `${donePct}% hoàn thành` : "Chưa bắt đầu"}
                    </p>
                  </div>

                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-signal-teal group-hover:translate-x-1 transition-all hidden sm:block" />
                </Link>
              </li>
            )
          })}
        </ol>
      </section>

      {/* SMT2020 Highlight Feature Section */}
      <section className="grid gap-8 md:grid-cols-2 items-center rounded-2xl border border-border bg-card p-8 sm:p-10 shadow-lg relative overflow-hidden">
        <div className="space-y-4">
          <span className="font-mono text-xs tracking-[0.2em] uppercase text-signal-amber font-semibold">
            Grounded in Real Semiconductor Fab Data
          </span>
          <h2 className="font-display text-3xl uppercase tracking-tight font-bold">
            Bài Toán Sản Xuất SMT2020
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Khóa học không sử dụng dữ liệu giả định. Mọi nguyên lý và mô hình RL đều được xây dựng dựa trên thông số kỹ thuật thực tế của nhà máy SMT2020:
          </p>

          <ul className="space-y-3 pt-2">
            <li className="flex items-center gap-3.5 text-sm font-medium">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-signal-amber/15 text-signal-amber border border-signal-amber/30">
                <Factory className="h-4 w-4" />
              </div>
              <span>2 Dòng sản phẩm, 105 nhóm thiết bị (~1,000 máy)</span>
            </li>
            <li className="flex items-center gap-3.5 text-sm font-medium">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-signal-teal/15 text-signal-teal border border-signal-teal/30">
                <Cpu className="h-4 w-4" />
              </div>
              <span>Thuật toán Proximal Policy Optimization (PPO)</span>
            </li>
            <li className="flex items-center gap-3.5 text-sm font-medium">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary border border-primary/30">
                <BarChart3 className="h-4 w-4" />
              </div>
              <span>5 Mô hình Gantt, Q-Table, Policy &amp; Neural Net tương tác</span>
            </li>
          </ul>
        </div>

        {/* Live Graphic Box */}
        <div className="bg-dispatch-grid relative aspect-video overflow-hidden rounded-xl border border-border bg-muted/40 p-6 flex flex-col justify-center gap-4 shadow-inner">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground border-b border-border/60 pb-2">
            <span className="flex items-center gap-1.5 text-signal-teal">
              <span className="h-2 w-2 rounded-full bg-signal-teal animate-pulse-dot" />
              SMT2020 Dispatching Status
            </span>
            <span>Litho Utilization: 97%</span>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[0.7rem] font-mono text-muted-foreground mb-1">
                <span>Rule: FIFO (Baseline)</span>
                <span>Tardiness: High</span>
              </div>
              <div className="h-3 w-full rounded-md bg-signal-amber/20 overflow-hidden">
                <div className="h-full w-2/3 rounded-md bg-signal-amber animate-pulse" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[0.7rem] font-mono text-muted-foreground mb-1">
                <span>Rule: Critical Ratio (CR)</span>
                <span>Tardiness: Medium</span>
              </div>
              <div className="h-3 w-full rounded-md bg-signal-teal/20 overflow-hidden">
                <div className="h-full w-4/5 rounded-md bg-signal-teal" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[0.7rem] font-mono text-muted-foreground mb-1">
                <span>RL Agent: PPO Policy</span>
                <span>Tardiness: Minimized (-34%)</span>
              </div>
              <div className="h-3 w-full rounded-md bg-primary/20 overflow-hidden">
                <div className="h-full w-[92%] rounded-md bg-primary" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}

    </div>
  )
}
