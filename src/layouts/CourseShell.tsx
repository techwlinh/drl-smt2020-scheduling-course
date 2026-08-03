import { useState, useEffect } from "react"
import { Outlet, useLocation, Link } from "react-router"
import { Menu, Search, ChevronRight, CheckCircle2 } from "lucide-react"
import { AppSidebar } from "@/components/AppSidebar"
import { ThemeToggle } from "@/components/ThemeToggle"
import { CommandSearch } from "@/components/CommandSearch"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet"
import { useProgress } from "@/lib/progress"
import { getModule, getChapter, getOrderedModules } from "@/content/registry"

export function CourseShell() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [scrollProgress, setScrollProgress] = useState(0)
  const location = useLocation()
  const { progress } = useProgress()

  const allModules = getOrderedModules()
  const completedCount = Object.keys(progress).length
  const progressPct = Math.round((completedCount / allModules.length) * 100)

  // Scroll to top on navigation change
  useEffect(() => {
    const mainEl = document.getElementById("main-scroll-area")
    if (mainEl) {
      mainEl.scrollTop = 0
    }
  }, [location.pathname])

  // Track scroll position for reading progress bar
  useEffect(() => {
    const handleScroll = () => {
      const mainEl = document.getElementById("main-scroll-area")
      if (!mainEl) return
      const totalHeight = mainEl.scrollHeight - mainEl.clientHeight
      if (totalHeight > 0) {
        const current = (mainEl.scrollTop / totalHeight) * 100
        setScrollProgress(Math.min(100, Math.max(0, current)))
      }
    }

    const mainEl = document.getElementById("main-scroll-area")
    if (mainEl) {
      mainEl.addEventListener("scroll", handleScroll)
      return () => mainEl.removeEventListener("scroll", handleScroll)
    }
  }, [location.pathname])

  // Derive breadcrumb info
  const pathParts = location.pathname.split("/").filter(Boolean)
  let breadcrumbItem = null
  if (pathParts[0] === "chapter" && pathParts[1]) {
    const chap = getChapter(pathParts[1])
    if (chap) breadcrumbItem = { label: chap.title, type: "Chương" }
  } else if (pathParts[0] === "module" && pathParts[1]) {
    const mod = getModule(pathParts[1])
    if (mod) breadcrumbItem = { label: mod.title, type: `Module ${mod.order}` }
  } else if (pathParts[0] === "glossary") {
    breadcrumbItem = { label: "Thuật ngữ (Glossary)", type: "Tra cứu" }
  }

  return (
    <div className="flex min-h-screen w-full bg-background font-sans">
      {/* Search Modal */}
      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />

      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-72 shrink-0 h-screen overflow-hidden border-r border-border bg-card/40">
        <AppSidebar onOpenSearch={() => setSearchOpen(true)} />
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0 h-screen overflow-hidden">
        {/* Top Reading Scroll Progress Bar */}
        <div
          className="h-1 bg-signal-teal transition-all duration-150 ease-out z-50 shrink-0"
          style={{ width: `${scrollProgress}%` }}
        />

        {/* Mobile & Desktop Header Bar */}
        <header className="tick-rule glass-header flex items-center justify-between px-4 py-3 border-b border-border z-40 shrink-0 h-16">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Sidebar Trigger */}
            <div className="md:hidden">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger render={
                  <Button variant="ghost" size="icon" aria-label="Open navigation menu">
                    <Menu className="h-5 w-5" />
                  </Button>
                } />
                <SheetContent side="left" className="p-0 w-72">
                  <span className="sr-only">
                    <SheetTitle>Navigation Menu</SheetTitle>
                  </span>
                  <AppSidebar
                    onNavigate={() => setMobileOpen(false)}
                    onOpenSearch={() => {
                      setMobileOpen(false)
                      setSearchOpen(true)
                    }}
                  />
                </SheetContent>
              </Sheet>
            </div>

            {/* Breadcrumb Links */}
            <nav className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
              <Link to="/" className="hover:text-foreground font-medium transition-colors">
                Trang chủ
              </Link>
              {breadcrumbItem && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-50" />
                  <span className="truncate text-foreground font-semibold">
                    {breadcrumbItem.label}
                  </span>
                </>
              )}
            </nav>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Command Search Trigger Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:flex items-center gap-2 h-9 text-xs text-muted-foreground hover:text-foreground border-border bg-card/60"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Tìm kiếm...</span>
              <kbd className="font-mono text-[0.65rem] bg-muted px-1.5 py-0.5 rounded border border-border">
                ⌘K
              </kbd>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              className="sm:hidden text-muted-foreground"
              aria-label="Search modules"
            >
              <Search className="h-5 w-5" />
            </Button>

            {/* Overall Course Progress Badge */}
            <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card/80 text-xs font-mono">
              <CheckCircle2 className="h-3.5 w-3.5 text-signal-teal" />
              <span>{completedCount}/40 ({progressPct}%)</span>
            </div>

            <ThemeToggle />
          </div>
        </header>

        {/* Scrollable Page Content */}
        <main id="main-scroll-area" className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
