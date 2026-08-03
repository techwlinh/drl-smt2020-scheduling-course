import { MDXProvider } from "@mdx-js/react"
import { mdxComponents } from "@/components/mdx-components"
import Glossary from "@/content/modules/glossary.mdx"

export function GlossaryPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <MDXProvider components={mdxComponents}>
        <Glossary />
      </MDXProvider>
    </div>
  )
}
