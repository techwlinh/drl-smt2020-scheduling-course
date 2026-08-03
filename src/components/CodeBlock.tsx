import { useEffect, useState } from "react"
import { getHighlighter } from "@/lib/shiki"

interface CodeBlockProps {
  children: string
  className?: string
}

export function CodeBlock({ children, className }: CodeBlockProps) {
  const [html, setHtml] = useState<string>("")
  const lang = className?.replace("language-", "") ?? "text"
  const code = children.trimEnd()

  useEffect(() => {
    let cancelled = false
    getHighlighter().then((hl) => {
      if (cancelled) return
      const supported = hl.getLoadedLanguages()
      const useLang = supported.includes(lang) ? lang : "text"
      const out = hl.codeToHtml(code, { lang: useLang, theme: "github-dark" })
      setHtml(out)
    })
    return () => {
      cancelled = true
    }
  }, [code, lang])

  if (!html) {
    return (
      <pre className="rounded-md bg-zinc-900 p-4 text-sm text-zinc-100 overflow-x-auto">
        <code>{code}</code>
      </pre>
    )
  }

  return (
    <div
      className="rounded-md overflow-x-auto text-sm [&_pre]:p-4 [&_pre]:overflow-x-auto"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
