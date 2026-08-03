import { BookOpen } from "lucide-react"

export function EmptyGallery() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
      <BookOpen className="h-10 w-10 text-muted-foreground/50" aria-hidden="true" />
      <p className="mt-4 text-sm font-medium text-foreground">
        No modules here yet
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        This chapter's modules are being prepared. Check back soon.
      </p>
    </div>
  )
}
