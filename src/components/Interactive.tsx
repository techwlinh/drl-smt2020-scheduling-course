import { Suspense, useEffect, useRef, useState } from "react"
import { vizRegistry, isInteractiveKey } from "@/lib/viz-registry"
import { ErrorBoundary } from "@/components/ErrorBoundary"

interface InteractiveProps {
  id: string
  // Extra props (mode, seed, states, gamma, ...) forwarded to the viz component.
  [key: string]: unknown
}

/**
 * Renders an interactive visualization by key inside MDX:
 *   <Interactive id="scheduling-gantt" />
 *   <Interactive id="qvalue-heatmap" mode="q-learning" />
 * Lazy-loaded + error-isolated so a broken viz never blanks the module.
 */
export function Interactive({ id, ...props }: InteractiveProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    let isIntersecting = false
    let isDocumentVisible = typeof document !== "undefined" ? !document.hidden : true

    const updateVisibility = () => {
      setIsVisible(isIntersecting && isDocumentVisible)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        isIntersecting = entry.isIntersecting
        updateVisibility()
      },
      { threshold: 0.05, rootMargin: "100px 0px" }
    )

    const handleVisibilityChange = () => {
      isDocumentVisible = !document.hidden
      updateVisibility()
    }

    observer.observe(el)
    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      observer.disconnect()
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [])

  if (!isInteractiveKey(id)) {
    return (
      <div className="my-8 rounded-xl border-2 border-dashed border-destructive/40 bg-destructive/5 p-6 text-center text-sm text-destructive">
        Unknown interactive visualization: <code>{id}</code>
      </div>
    )
  }

  const VizComponent = vizRegistry[id]
  return (
    <div ref={containerRef} className="my-8 min-h-[120px]">
      <ErrorBoundary>
        <Suspense
          fallback={
            <div
              className="h-48 animate-pulse rounded-xl border bg-muted/40"
              aria-label="Đang tải minh hoạ"
            />
          }
        >
          <VizComponent isVisible={isVisible} {...props} />
        </Suspense>
      </ErrorBoundary>
    </div>
  )
}

