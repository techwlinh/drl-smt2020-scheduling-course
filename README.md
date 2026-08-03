# Deep RL for Scheduling Optimization — Interactive Course

An interactive course website that teaches Deep Reinforcement Learning from basic to
advanced, focused on the **scheduling optimization** application and grounded in the
**SMT2020** semiconductor fab dataset (via the PySCFabSim simulator).

Course content is written in **Vietnamese**. The site is organized as
**Part → Chapter → Module**, renders a full curriculum authored in MDX, and embeds
5 interactive JavaScript visualizations so beginners can *see* hard concepts.

## Tech stack

- **Vite 8** + **React 19** + **TypeScript**
- **TailwindCSS v4** (`@tailwindcss/vite`, tokens in `@theme` in `src/index.css`, no config file)
- **shadcn/ui** (base-nova style, built on `@base-ui/react`)
- **react-router v8** (single `react-router` package)
- **MDX** (`@mdx-js/rollup`) for course content, with **KaTeX** math (`remark-math` + `rehype-katex`)
- **Shiki** for code highlighting (fine-grained: only TS/Python/Bash/JSON grammars bundled)
- **Recharts** + **visx** + Canvas for the interactive visualizations

## Running locally

Requires Node `^20.19` or `>=22.12`.

```bash
npm install
npm run dev      # start the dev server (http://localhost:5173)
npm run build    # type-check (tsc -b) + production build
npm run preview  # preview the production build
npm run lint     # oxlint
```

## Project structure

```
src/
├── App.tsx                     # routes (/, /chapter/:id, /module/:id, /glossary, *)
├── main.tsx                    # entry: BrowserRouter, KaTeX CSS, dev registry validation
├── index.css                   # Tailwind v4 entry + @theme design tokens + dark variant
├── content/
│   ├── types.ts                # Part / Chapter / Module / InteractiveKey types
│   ├── registry.ts             # SINGLE SOURCE OF TRUTH: full curriculum tree + helpers + validateRegistry()
│   └── modules/                # MDX course content, mirrors registry mdxPath
│       ├── partN/chN-N/pX-cY-mZ.mdx
│       └── glossary.mdx
├── layouts/CourseShell.tsx     # sidebar + content + theme toggle, responsive
├── components/
│   ├── AppSidebar.tsx          # Part → Chapter navigation (reads registry)
│   ├── ThemeToggle.tsx         # light/dark toggle (localStorage + prefers-color-scheme)
│   ├── CodeBlock.tsx           # Shiki-highlighted code
│   ├── Interactive.tsx         # resolves <Interactive id=.../> to a lazy viz
│   ├── ErrorBoundary.tsx       # isolates render errors
│   ├── mdx-components.tsx      # MDX element → styled component map
│   ├── course/                 # ChapterWelcome, ModuleGallery, ModuleCard, ModuleReader, ...
│   └── viz/                    # the 5 interactive visualizations + VizFrame
└── lib/
    ├── registry helpers, mdx-loader.ts (import.meta.glob), viz-registry.tsx (lazy),
    ├── shiki.ts (singleton), rng.ts (seeded RNG), progress.ts (localStorage), smt2020-data.ts
```

## The 5 interactive visualizations

All are **pure-frontend, seeded (deterministic), and illustrative** — nothing runs real
PySCFabSim or PPO training. Each carries a visible honesty label.

| Interactive key | Component | Shows |
|---|---|---|
| `gridworld-agent` | `GridworldAgent` | The RL loop as a fab-lane grid |
| `qvalue-heatmap` | `QvalueHeatmap` | Value-iteration OR Q-learning convergence (one mode per instance) |
| `policy-reward-curves` | `PolicyRewardCurves` | Reward over episodes with an ε-greedy slider |
| `scheduling-gantt` | `SchedulingGantt` | FIFO vs CR vs illustrative-RL dispatch + metrics |
| `neural-net-viz` | `NeuralNetViz` | Policy network forward pass (state → 4 action probs) |

## Authoring guide

### Adding / editing a module

1. **Register it** in `src/content/registry.ts` — add a `Module` to the `modules` array with a
   unique `id`, its `chapterId`, `order`, `title`, `blurb`, `difficulty`, `estMinutes`,
   `mdxPath`, `interactiveKeys`, and `prerequisites`.
2. **Create the MDX file** at `src/content/modules/<mdxPath>` (the loader uses
   `import.meta.glob`, so the path must live under `src/content/modules/`).
3. The dev server runs `validateRegistry()` on startup and logs `[registry] validation OK`
   (or the specific errors) to the console.

### Module authoring standard

- Open with a one-sentence "why this matters for scheduling".
- Beginner tone; define every term on first use.
- Minimal math. When an equation appears, render it in KaTeX (`$...$` inline, `$$...$$` block)
  and immediately restate it in plain language with a concrete SMT2020 number.
- Include at least one concrete SMT2020/PySCFabSim anchor.
- Embed a visualization with `<Interactive id="scheduling-gantt" />`
  (pass props like `mode="q-learning"` where supported).
- End with `## Điểm chính` (3 key-takeaway bullets) and a `## Tiếp theo` link to the next module.

### Adding a Part or Chapter

Add a `Part` / `Chapter` object to the corresponding array in `registry.ts`. The sidebar,
galleries, and routing update automatically. Run the dev server and confirm
`validateRegistry()` still passes.

### Adding a new interactive visualization

1. Create the component under `src/components/viz/` (wrap it in `VizFrame` for the honesty
   label + a11y controls; use the seeded `Rng` from `src/lib/rng.ts`).
2. Add its key to the `InteractiveKey` union in `src/content/types.ts`.
3. Register a lazy import in `src/lib/viz-registry.tsx`.
4. Reference the key from a module's `interactiveKeys` and embed `<Interactive id="..." />`.

## Notes

- **Local dev only** — no deployment config is included.
- **No real training** — every "learning"/"training"/"RL" visualization is a seeded
  illustration and is labeled as such.
- Dataset values are grounded in the SMT2020 paper + PySCFabSim source; a future task could
  parse the raw dataset files into JSON for exact values.
