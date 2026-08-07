import type { ComponentProps, ReactNode } from "react"
import { CodeBlock } from "@/components/CodeBlock"
import { Callout } from "@/components/course/Callout"
import { CodeFold } from "@/components/course/CodeFold"
import { Interactive } from "@/components/Interactive"

/** Slugify heading text into a stable id for the "On this page" TOC. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
}

function headingText(children: ReactNode): string {
  if (typeof children === "string") return children
  if (Array.isArray(children)) return children.map(headingText).join("")
  if (
    children &&
    typeof children === "object" &&
    "props" in children &&
    children.props
  ) {
    const props = children.props as { className?: string; children?: ReactNode }
    if (typeof props.className === "string" && props.className.includes("katex-mathml")) {
      return ""
    }
    return headingText(props.children)
  }
  return ""
}

function H2({ children, ...props }: ComponentProps<"h2">) {
  const id = slugify(headingText(children))
  return (
    <h2
      id={id}
      className="scroll-mt-24 mt-10 mb-4 text-2xl font-semibold tracking-tight"
      {...props}
    >
      {children}
    </h2>
  )
}

function H3({ children, ...props }: ComponentProps<"h3">) {
  const id = slugify(headingText(children))
  return (
    <h3
      id={id}
      className="scroll-mt-24 mt-8 mb-3 text-xl font-semibold tracking-tight"
      {...props}
    >
      {children}
    </h3>
  )
}

function H1({ children, ...props }: ComponentProps<"h1">) {
  return (
    <h1 className="mb-6 font-display text-4xl uppercase tracking-tight" {...props}>
      {children}
    </h1>
  )
}

function Paragraph(props: ComponentProps<"p">) {
  return <p className="my-4 leading-7 text-foreground/90" {...props} />
}

function UnorderedList(props: ComponentProps<"ul">) {
  return <ul className="my-4 ml-6 list-disc space-y-2 text-foreground/90" {...props} />
}

function OrderedList(props: ComponentProps<"ol">) {
  return <ol className="my-4 ml-6 list-decimal space-y-2 text-foreground/90" {...props} />
}

import { Link } from "react-router"

function Anchor({ href, children, ...props }: ComponentProps<"a">) {
  if (href && (href.startsWith("/") || href.startsWith("#"))) {
    if (href.startsWith("#")) {
      return (
        <a href={href} className="text-primary underline underline-offset-4 hover:opacity-80" {...props}>
          {children}
        </a>
      )
    }
    return (
      <Link to={href} className="text-primary underline underline-offset-4 hover:opacity-80" {...props}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4 hover:opacity-80" {...props}>
      {children}
    </a>
  )
}

function Blockquote(props: ComponentProps<"blockquote">) {
  return (
    <blockquote
      className="my-6 border-l-4 border-primary/40 pl-4 italic text-muted-foreground"
      {...props}
    />
  )
}

function Table(props: ComponentProps<"table">) {
  return (
    <div className="my-6 overflow-x-auto">
      <table className="w-full border-collapse text-sm" {...props} />
    </div>
  )
}

function Th(props: ComponentProps<"th">) {
  return <th className="border-b px-3 py-2 text-left font-semibold" {...props} />
}

function Td(props: ComponentProps<"td">) {
  return <td className="border-b px-3 py-2 align-top" {...props} />
}

/**
 * Map MDX intrinsic elements to styled components + expose custom components
 * (Callout, Interactive). `pre`/`code` route fenced code blocks to Shiki.
 */
function Pre({ children }: ComponentProps<"pre">) {
  // MDX renders fenced blocks as <pre><code class="language-xxx">...</code></pre>.
  // Extract the inner code element's text + className and hand to Shiki CodeBlock.
  if (
    children &&
    typeof children === "object" &&
    "props" in children &&
    children.props
  ) {
    const codeProps = children.props as { className?: string; children?: ReactNode }
    const text =
      typeof codeProps.children === "string" ? codeProps.children : ""
    if (text) {
      return <CodeBlock className={codeProps.className}>{text}</CodeBlock>
    }
  }
  return <pre className="my-4 overflow-x-auto rounded-md bg-zinc-900 p-4 text-sm">{children}</pre>
}

function InlineCode(props: ComponentProps<"code">) {
  return (
    <code
      className="rounded bg-muted px-1.5 py-0.5 text-sm font-mono text-foreground"
      {...props}
    />
  )
}

function Img({ src, alt, ...props }: ComponentProps<"img">) {
  const base = import.meta.env.BASE_URL || "/"
  let resolvedSrc = src
  if (src && src.startsWith("/") && !src.startsWith(base)) {
    resolvedSrc = `${base.replace(/\/$/, "")}${src}`
  }
  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className="my-6 max-w-full rounded-xl border border-slate-200 dark:border-slate-800 shadow-md mx-auto block"
      {...props}
    />
  )
}

export const mdxComponents = {
  h1: H1,
  h2: H2,
  h3: H3,
  p: Paragraph,
  ul: UnorderedList,
  ol: OrderedList,
  a: Anchor,
  blockquote: Blockquote,
  table: Table,
  th: Th,
  td: Td,
  pre: Pre,
  code: InlineCode,
  img: Img,
  Callout,
  CodeFold,
  Interactive,
}
