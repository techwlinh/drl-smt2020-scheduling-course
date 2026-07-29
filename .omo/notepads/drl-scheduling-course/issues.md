# Issues — drl-scheduling-course

## [2026-07-29] Session start — known pitfalls from plan §3.3
1. v4 entry = @import "tailwindcss"; — NEVER @tailwind base;
2. Never install both @tailwindcss/vite AND @tailwindcss/postcss
3. MDX plugin needs enforce:'pre' BEFORE @vitejs/plugin-react
4. Install react-router v7 only — NOT react-router-dom
5. components.json -> tailwind.config:"" for v4
6. Shiki createHighlighter = module-level singleton
7. Import katex/dist/katex.min.css once
8. Path alias @/* in BOTH tsconfig.json AND tsconfig.app.json

## [2026-07-29] Phase 0 issues resolved
- @base-ui/react not auto-installed by shadcn base-nova style -> manual install (RESOLVED)
- src/lib/utils.ts missing after shadcn add -> created manually (RESOLVED)
- TS6 baseUrl deprecation -> removed baseUrl, kept paths (RESOLVED)
- scroll-area unused React import -> removed (RESOLVED)
- OPEN (defer to T5.4): Shiki bundles all grammars, huge chunks. Code-split needed.

## [2026-07-29] T2 issue resolved
- Button asChild unsupported in base-nova -> buttonVariants on Link (RESOLVED). Watch for other base-ui API differences
  from standard shadcn/radix (e.g. SheetTrigger uses render prop not asChild per T1 findings).
