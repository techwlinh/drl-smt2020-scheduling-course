import { Component, type ErrorInfo, type ReactNode } from "react"

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

/**
 * Catches render errors (e.g. a broken MDX module or viz) so one bad page
 * never blanks the whole app. Shows a friendly, visible message instead.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, message: "" }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary]", error, info)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback
      return (
        <div className="mx-auto my-8 max-w-2xl rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-center">
          <h2 className="text-lg font-semibold text-destructive">
            Đã xảy ra lỗi khi hiển thị nội dung
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {this.state.message || "Vui lòng tải lại trang."}
          </p>
        </div>
      )
    }
    return this.props.children
  }
}
