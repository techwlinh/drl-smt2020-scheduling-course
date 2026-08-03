import { Routes, Route, Link } from 'react-router'
import { CourseShell } from '@/layouts/CourseShell'
import { ChapterWelcome } from '@/components/course/ChapterWelcome'
import { ModuleReader } from '@/components/course/ModuleReader'
import { GlossaryPage } from '@/components/course/GlossaryPage'
import { HomePage } from '@/components/course/HomePage'

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-bold">404 — Not Found</h1>
      <Link to="/" className="mt-4 inline-block text-primary underline underline-offset-4">
        Back to home
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<CourseShell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/chapter/:chapterId" element={<ChapterWelcome />} />
        <Route path="/module/:moduleId" element={<ModuleReader />} />
        <Route path="/glossary" element={<GlossaryPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
