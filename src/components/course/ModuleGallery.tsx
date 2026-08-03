import type { Module } from "@/content/types"
import { ModuleCard } from "@/components/course/ModuleCard"
import { EmptyGallery } from "@/components/course/EmptyGallery"

interface ModuleGalleryProps {
  modules: Module[]
}

export function ModuleGallery({ modules }: ModuleGalleryProps) {
  if (modules.length === 0) {
    return <EmptyGallery />
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {modules.map((module) => (
        <ModuleCard key={module.id} module={module} />
      ))}
    </div>
  )
}
