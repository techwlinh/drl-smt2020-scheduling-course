import { Suspense } from "react"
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
  if (!isInteractiveKey(id)) {
    return (
      <div className="my-8 rounded-xl border-2 border-dashed border-destructive/40 bg-destructive/5 p-6 text-center text-sm text-destructive">
        Unknown interactive visualization: <code>{id}</code>
      </div>
    )
  }

  const VizComponent = vizRegistry[id]
  return (
    <ErrorBoundary>
      <Suspense
        fallback={
          <div
            className="my-8 h-48 animate-pulse rounded-xl border bg-muted/40"
            aria-label="Đang tải minh hoạ"
          />
        }
      >
        <VizComponent {...props} />
      </Suspense>
    </ErrorBoundary>
  )
}
