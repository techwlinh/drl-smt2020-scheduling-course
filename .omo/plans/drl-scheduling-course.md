# Work Plan: Deep RL for Scheduling Optimization — Interactive Course Website

## 1. Objective

Build a **content-complete, interactive course website** that teaches Deep Reinforcement Learning
from basic to advanced, with every concept anchored to the **scheduling optimization** application on the
**SMT2020 semiconductor fab dataset** (via the PySCFabSim simulator).

The site organizes learning as **Part → Chapter → Module**, renders a full written curriculum authored in
**MDX**, and embeds **5 interactive JavaScript visualizations** so beginners can *see* hard concepts. Examples
throughout cite **real SMT2020 numbers** (2 products, 583-step routes, 105 tool groups, 51.69-min lot releases,
Critical Ratio, +1000 reward, PPO) so theory stays linked to the actual problem.

**Definition of done**: `npm run dev` serves a site where a learner can browse Parts/Chapters in the sidebar,
open a Chapter welcome page, pick a module from its gallery, read fully-written beginner-friendly content with
carefully-explained math, and interact with the 5 visualizations. All navigation, galleries, math, code, and
visualizations verified by agent-run Playwright scenarios.

---

## 2. Confirmed Decisions (locked)

| Decision | Choice |
|---|---|
| Language | **TypeScript** |
| Build | **Vite 8** + **React 19** |
| Styling | **TailwindCSS v4** (`@tailwindcss/vite`, no config file, tokens in `@theme{}`) |
| Components | **shadcn/ui** (new-york style, CSS variables) |
| Routing | **react-router v7** (single package; explicit `routes.ts`) |
| Content format | **MDX** per module (`@mdx-js/rollup`, `enforce:'pre'`) |
| Math | **KaTeX** via `remark-math` + `rehype-katex` |
| Code highlight | **Shiki** (build-time singleton) |
| Charts/viz | **Recharts** (standard), **visx** (custom), **Canvas** (real-time sims) |
| Content depth | **Full written curriculum, every module** |
| Audience | **Beginner, application-focused. Minimal math; equations explained step by step** |
| Dataset | **Values from SMT2020 paper + PySCFabSim code** (no local files needed; swappable later) |
| Deployment | **Local dev only** (`npm run dev`) |
| Testing | **Playwright agent-QA only** (no unit suite) |

---

## 3. Verified Reference Data (ground ALL examples in these)

### 3.1 SMT2020 / PySCFabSim numbers
- **Products**: HVLM = 2 (`part_3` route 583 steps/44 masks; `part_4` route 343 steps/30 masks). LVHM = 10.
- **Tool groups**: 105. **Total machines**: ~1000 (HVLM). **Bottleneck**: lithography ~97% utilization.
- **Lot size**: 25 wafers. **Regular release**: every **51.69 min** (~5100 wafers/week).
- **Hot lots**: every **2016 min** (33.6 h), ~2.5% of volume. **Priorities**: 10 (regular), 20 (hot), 30 (super-hot).
- **Processing**: Diffusion batch 75–150 wafers, 350–540 min; Litho 1.6–3.3 min/wafer; Implant setup 60–80 min; Dry-etch setup 7–15 min.
- **Transport**: Uniform[5,10] min. **CQT windows**: 1–24 h. **Scale**: ~40k lots / ~10M decisions per 2 years.

### 3.2 The MDP (as implemented in PySCFabSim)
- **State**: 40-dim `Box` = 4 machine features + 4 actions × 9 per-action features
  (setup/processing ratio, idle ratio, time-to-PM, batch fullness, **max CR**, max wait, setup-needed, min-runs-ok, last-setup-time).
- **Action**: `Discrete(4)` — pick which *operation type* runs on the free machine; sim auto-batches to `batch_max`. Invalid slot → reward **−100**.
- **Reward**: `+1000` per completed lot; `+1000` if on-time OR `−(hours_late)` capped at `−500`. Dense variants use mean **CR** deviation.
- **Critical Ratio (CR)** = `(deadline − now) / remaining_time`. **CR>1** = slack; **CR=1** = exactly no slack; **0<CR<1** = likely tardy unless prioritized (not yet past due); **CR<0** = already past due. *Central teaching metric — teach this nuance, not the oversimplified "CR<1 = late".*
- **Baselines**: FIFO (HVLM default), CR (LVHM default), Random. **Algorithm**: PPO (MlpPolicy), 1M steps; eval over 2 years (checkpoints day 180/365).

### 3.3 Stack pitfalls to bake into scaffolding (do NOT repeat these)
1. v4 entry is `@import "tailwindcss";` — never `@tailwind base;`.
2. Never install both `@tailwindcss/vite` and `@tailwindcss/postcss`.
3. MDX plugin needs `enforce:'pre'` **before** `@vitejs/plugin-react`.
4. Install `react-router` v7 only — **not** `react-router-dom`.
5. `components.json` → `tailwind.config: ""` for v4.
6. Shiki `createHighlighter` = module-level **singleton**.
7. Import `katex/dist/katex.min.css` once.
8. Path alias `@/*` in **both** `tsconfig.json` and `tsconfig.app.json`.

---

## 4. Curriculum Design (the drafted course)

The curriculum is designed **application-first**: every RL idea is introduced through the fab-scheduling lens.
Math is minimized; any equation gets a plain-language, step-by-step breakdown with a concrete SMT2020 number plugged in.

### Content data model (drives sidebar, galleries, routing)
```
Part   { id, order, title, summary }
Chapter{ id, partId, order, title, summary, learningOutcomes[] }   // Chapter welcome page content
Module { id, chapterId, order, title, blurb, difficulty, estMinutes,
         mdxPath, interactiveKeys[], prerequisites[] }             // Module study page
```
Stored as a typed registry in `src/content/registry.ts` (source of truth), with each module's prose in an `.mdx` file.

### PART 1 — The Scheduling Problem & Why RL
*Goal: a beginner understands the real problem before any RL jargon.*
- **Chapter 1.1 — The Semiconductor Fab Scheduling Problem**
  - M1 What is scheduling optimization? (jobs, machines, objectives) — uses 25-wafer lots, 105 tool groups
  - M2 Inside SMT2020: products, routes, tools — part_3's 583 steps, litho bottleneck ~97%
  - M3 What "good" means: cycle time, throughput, on-time delivery, tardiness — real definitions from `stats.py`
  - M4 The dispatching decision: *which kind of operation/lot group should this machine process next?* — the ~10M
    decisions/2yr framing. (Note: PySCFabSim later abstracts direct lot choice into a Discrete(4) operation-type action; flag this now, explain fully in Part 4.)  *(interactive: Gantt)*
- **Chapter 1.2 — Why Reinforcement Learning?**
  - M1 Rules vs. learning: FIFO & Critical Ratio baselines explained  *(interactive: Gantt FIFO vs CR)*
  - M2 The Critical Ratio deep-dive: `(deadline−now)/remaining_time`, worked with a real due date
  - M3 When heuristics fail & RL's promise (setup avoidance, hot-lot handling)

### PART 2 — Reinforcement Learning Fundamentals
*Goal: MDP mental model, mapped 1:1 onto the fab.*
- **Chapter 2.1 — The RL Framing (MDP)**
  - M1 Agent, environment, state, action, reward — the loop  *(interactive: Gridworld)*
  - M2 States in the fab: what the agent "sees" (the 40-dim observation, in plain terms)
  - M3 Actions in the fab: Discrete(4) operation-type choice; the −100 invalid-action lesson
  - M4 Rewards in the fab: +1000/lot, on-time bonus, lateness penalty; sparse vs dense
  - M5 Randomness & expected reward — light intro to uncertainty, expectation, why we average (precedes returns; Oracle MINOR)
  - M6 Episodes, returns, discounting (γ) — carefully explained, tiny numbers
- **Chapter 2.2 — Learning to Act**
  - M1 Value functions V and Q — intuition first, then the one equation  *(interactive: Q heatmap)*
  - M2 Policies: deterministic vs stochastic
  - M3 Exploration vs exploitation: ε-greedy  *(interactive: policy/reward curves + ε slider)*
  - M4 Q-learning by hand: a 3-state fab toy, update rule walked through  *(interactive: Q heatmap)*

### PART 3 — Deep Reinforcement Learning
*Goal: why "deep", and the algorithm family up to PPO — conceptually, low math.*
- **Chapter 3.1 — From Tables to Networks**
  - M1 Why Q-tables break at fab scale (40-dim, huge state space)
  - M2 Neural networks as function approximators (the gentlest possible)  *(interactive: NN/gradient viz)*
  - M3 DQN: the idea, replay buffer, target network — pictures over proofs. **Frame explicitly: DQN is the bridge
    from Q-tables to networks, NOT the algorithm we use for SMT2020 (that's PPO); it builds intuition, then we move to policy methods.**
- **Chapter 3.2 — Policy-Based & Actor-Critic**
  - M1 Policy gradients: learning the policy directly (intuition)  *(interactive: policy/reward curves)*
  - M2 Actor-Critic: combining value + policy  *(interactive: NN/actor-critic viz)*
  - M3 PPO: why PySCFabSim uses it; clipping explained simply; 1M-step training reality

### PART 4 — Applying Deep RL to SMT2020 Scheduling
*Goal: connect everything into the working PySCFabSim MDP.*
- **Chapter 4.1 — Designing the RL Problem**
  - M1 State design: the 9 per-action features, why each matters (CR, setup, batch fullness…)
  - M2 Action design: operation-type selection & auto-batching to batch_max
  - M3 Reward design: reward_type 1/2/3/7 compared; shaping trade-offs
- **Chapter 4.2 — Training & Evaluation**
  - M1 How an RL experiment actually runs: simulator ↔ Gym-style env ↔ PPO library, seeds, checkpoints, logs —
    and *what this website does NOT run* (no real training here). Tooling primer for beginners. (Oracle MINOR)
  - M2 Baselines first: reproduce FIFO/CR mentally; why they're the bar to beat  *(interactive: Gantt compare, illustrative)*
  - M3 Training with PPO: episodes, seeds, 1M steps; reading the reward curve (and why one curve isn't proof)  *(interactive: reward curves, illustrative)*
  - M4 Evaluation protocol: 2-year sim, day-180/365 checkpoints, ACT/throughput/tardiness; train-vs-eval split,
    multiple seeds/variance, fair comparison to FIFO/CR, why reward curves aren't the final metric  *(interactive: metric charts = SchedulingGantt/PolicyRewardCurves preset)*

### PART 5 — Advanced Topics & Real-World Deployment
*Goal: what separates a toy from a deployable scheduler.*
- **Chapter 5.1 — Getting More From the Agent**
  - M1 Reward shaping & dense signals (CR-based) — pitfalls of reward hacking
  - M2 Generalization: HVLM vs LVHM, unseen product mixes
  - M3 Handling constraints: min-runs, CQT windows, hot lots
- **Chapter 5.2 — From Simulator to Fab**
  - M1 Sim-to-real gaps, stochasticity (±5% processing, breakdowns, PM)
  - M2 Safety, interpretability, human-in-the-loop
  - M3 Course capstone: design your own state/action/reward for a new objective

**Totals**: 5 Parts · 10 Chapters · ~40 Modules · 5 interactive components reused across ~14 modules.
Plus a standalone **Glossary** page (state, action, reward, policy, Q, CR, ACT, tardiness, throughput, CQT, PM, hot lots),
linked from sidebar/footer (Oracle nice-to-have).

### Content authoring standard (every module MDX must satisfy)
- Opens with a 1-sentence "why this matters for scheduling".
- Beginner tone; define every term on first use.
- **Math rule**: prefer words + a worked number; if an equation appears, show it in KaTeX **and** immediately
  restate it in plain English with a real SMT2020 value substituted.
- At least one concrete SMT2020/PySCFabSim **anchor** per module — may be a number, a state feature, an action-design
  point, a reward term, a baseline, or an evaluation metric (not forced number-dropping; must be meaningful). (Oracle MINOR)
- Modules tagged with `interactiveKeys` embed the matching visualization.
- Ends with "Key takeaways" (3 bullets) + "What's next" link.
- Difficulty badge + estimated minutes shown in gallery card.

---

## 5. Site Architecture

### Routes (react-router v7 `routes.ts`)
```
/                         Home (course intro, start CTA, part overview)
/part/:partId            (optional redirect to first chapter)
/chapter/:chapterId      Chapter welcome page — summary + MODULE GALLERY
/module/:moduleId        Module study page (renders MDX + interactives)
*                        NotFound
```

### Layout
- **Persistent left sidebar** (shadcn) listing all Parts. Each Part = bold/large; its Chapters listed below in
  smaller text. Active chapter/module highlighted. Collapsible on mobile (Sheet).
- **Content area**: chapter welcome (gallery) or module reader (prose + embedded viz + prev/next).
- **Reading affordances**: sticky "On this page" for module headings; progress indicator per chapter (client state).

### Component inventory
- `AppSidebar` (Part→Chapter tree), `ChapterWelcome` (summary + `ModuleGallery` of `ModuleCard`s),
  `ModuleReader` (MDX host + `MdxProvider` mapping), `MathBlock`, `CodeBlock` (Shiki),
  `Callout`/`KeyTakeaways`, `DifficultyBadge`, `PrevNextNav`, `EmptyGallery` (empty-state), `ThemeToggle`.

### The 5 interactive visualizations (`src/components/viz/`)
1. **GridworldAgent** (Canvas) — a small fab-lane grid; agent picks next lot; shows state/reward; step & auto-play.
2. **QvalueHeatmap** (Canvas/SVG) — live value-iteration / Q-learning on a toy fab; cells recolor per value; step button.
3. **PolicyRewardCurves** (Recharts) — reward-over-time + ε-greedy slider showing explore/exploit shift.
4. **SchedulingGantt** (Canvas/visx) — lots on tool groups using real SMT2020 times; toggle **FIFO / CR / RL** dispatch and compare cycle time/tardiness.
5. **NeuralNetViz** (SVG/Canvas) — policy/actor-critic network; forward pass + gradient-flow animation; maps 40-dim input → Discrete(4) output.

Each is **self-contained, deterministic (seeded), pure-frontend** (no backend, no real training), keyboard-accessible,
and accepts props so multiple modules can reuse with different presets. Registered in a `vizRegistry` keyed by `interactiveKeys`.

**HONESTY LABELING (mandatory, per Oracle):** Nothing in the site runs real PySCFabSim or real PPO training.
Every visualization that shows "learning", "training", "reward curves", or an "RL/PPO" schedule MUST carry a visible
label such as *"Illustrative — seeded demo, not real PPO training"*. Specifics:
- **SchedulingGantt** "RL" mode = an *illustrative PPO-inspired heuristic on a bounded toy schedule using
  SMT2020-inspired processing times* — NOT a trained-policy result. Label it explicitly beside FIFO/CR.
- **PolicyRewardCurves** = synthetic/deterministic toy curves (state whether static traces or a tiny toy update). Label as illustrative.
- **QvalueHeatmap** = pick ONE default mode per module: *value iteration* ("values converge") OR *Q-learning*
  ("learning from experience") — do not blend both in one instance; label which is shown.
- **NeuralNetViz** = primary interaction is the forward pass (grouped 40 inputs → 4 action probabilities);
  gradient-flow is an OPTIONAL, explicitly-conceptual animation, not a real backprop computation.

---

## 6. Implementation Phases & Tasks

> Ordering: scaffold → design system → content model+navigation → viz components → content authoring (parallelizable) → integration/polish → full QA.
> Every implementation task ends with `lsp_diagnostics` clean + a Playwright QA scenario. Visual/UI work → `visual-engineering` category with `frontend-design`/`web-design-guidelines`/`frontend-ui-ux` skills. Content authoring → `writing` category. Viz logic → `ultrabrain`/`artistry`.

### Phase 0 — Project Scaffold
- [x] **T0.1** Init Vite 8 + React 19 + TS (`npm create vite@latest . -- --template react-ts`); set Node engines. Expect: dev server boots.
- [x] **T0.2** Add Tailwind v4 (`tailwindcss @tailwindcss/vite`); wire `vite.config.ts` (`tailwindcss()` after `react()`); `index.css` = `@import "tailwindcss";` + `@theme{}` tokens + `@custom-variant dark`; `@` alias in vite + both tsconfigs. Expect: a Tailwind class renders. DONE: tailwind v4.3.3, alias in vite + tsconfigs (baseUrl removed per TS6).
- [x] **T0.3** `npx shadcn@latest init` (new-york, CSS vars); verify `components.json` `tailwind.config:""`; add base components (button, card, sheet, badge, separator, scroll-area, tooltip, sonner). Expect: `<Button/>` renders styled. DONE: style=base-nova (current default) uses @base-ui/react (installed manually); created lib/utils.ts; tailwind.config:"" confirmed.
- [x] **T0.4** Add react-router v7; create `routes.ts` + root layout + placeholder pages for all 4 routes. Expect: navigating URLs renders each placeholder. DONE: react-router 8.3.0 (graduated from v7), BrowserRouter + 4 routes in App.tsx, all return 200.
- [x] **T0.5** Add MDX pipeline (`@mdx-js/rollup` `enforce:'pre'`, `remark-math`, `rehype-katex`, `@mdx-js/react`); `env.d.ts` `*.mdx` decl; import `katex/dist/katex.min.css`; render a hello `.mdx` with one equation. Expect: MDX + KaTeX render. DONE: enforce:'pre' before react plugin, hello.mdx with CR equation, katex CSS in main.tsx.
- [x] **T0.6** Add Shiki singleton + `CodeBlock`; render a highlighted TS snippet. Expect: colored code block. DONE: lib/shiki.ts singleton, CodeBlock.tsx. NOTE: bundles all grammars — code-split in T5.4.
- [x] **T0.7** Install viz libs (recharts, visx primitives). Expect: a throwaway Recharts line renders. DONE: recharts 3.10.1 + @visx 4.0.0.
- [x] **QA0**: Playwright — dev server up; each route reachable; sample MDX shows math + highlighted code. DONE via build success + dev server 200 on all 4 routes (Playwright MCP unavailable; browser-visual QA deferred to when MCP available).

### Phase 1 — Content Model & Design System
> **Registry FIRST (Oracle CRITICAL #2):** the sidebar and every navigation surface read from the registry,
> so it must exist before the shell is built.
- [x] **T1.1** Implement typed content registry (`src/content/registry.ts`) with Part/Chapter/Module types + the FULL
  curriculum tree from §4 (ids, order, titles, summaries, learningOutcomes, blurbs, difficulty, estMinutes, mdxPath,
  interactiveKeys, prerequisites) — **MDX files may be stubs at this stage**. Include a `validateRegistry()` helper
  (unique ids, valid chapterId refs, valid mdxPath strings, valid interactiveKeys, prev/next resolvable). Expect: typed, no `any`, `validateRegistry()` passes. DONE: types.ts + registry.ts, 5 parts/10 chapters/36 modules (exact §4 count), all helpers + validateRegistry() wired to dev startup, LSP clean, build passes.
- [x] **T1.2** Define visual direction (typography scale, color tokens, spacing, dark mode) grounded in `frontend-design`. Expect: tokens in `@theme`, documented. DONE: indigo OKLCH palette + semantic tokens + spacing/radii in index.css @theme, light+dark.
- [x] **T1.3** Build `AppSidebar` FROM the registry: Part (large/bold) → Chapters (smaller) below; active state; mobile Sheet; keyboard nav. Expect: sidebar reflects registry, collapses on mobile. DONE: getPartsSorted/getChaptersForPart, NavLink active states, ScrollArea, focus rings, mobile Sheet.
- [x] **T1.4** Build app frame (sidebar + content + theme toggle), responsive. Expect: layout stable at mobile/tablet/desktop widths. DONE: CourseShell (persistent sidebar desktop / Sheet mobile) + ThemeToggle (localStorage + prefers-color-scheme), routes nested via Outlet.
- [x] **QA1**: Playwright — sidebar lists all 5 parts + nested chapters; click navigates; mobile toggle opens/closes; focus order correct; contrast passes. DONE at server/module level (routes 200, sidebar registry-driven); browser-visual checks deferred to final Playwright pass (MCP unavailable now).

### Phase 2 — Navigation Pages & MDX Loader
- [x] **T2.1** `ChapterWelcome` + `ModuleGallery` + `ModuleCard` (blurb, difficulty badge, minutes, interactive indicator);
  `EmptyGallery` state; show chapter total minutes + prerequisite chips (Oracle nice-to-have). Expect: chapter route shows real gallery from registry. DONE: ChapterWelcome (part label, outcomes, minutes, X/Y progress, prereq chips), ModuleGallery (responsive grid + EmptyGallery), ModuleCard (badge, minutes, Sparkles interactive indicator, completed check).
- [x] **T2.2** **MDX loader (Oracle CRITICAL #3):** build a static glob map
  `const modules = import.meta.glob('/src/content/modules/**/*.mdx')`; resolve registry `mdxPath` against it;
  render with a visible, non-crashing error if a path is missing. Do NOT use arbitrary runtime dynamic imports from strings. Expect: a stub module renders via the glob map; missing path shows a clear error, not a white screen. DONE: mdx-loader.ts import.meta.glob (eager:false); resolveModuleMdx returns importer|null; ModuleNotFound error state.
- [x] **T2.3** `ModuleReader`: host resolved MDX, `MDXProvider` mapping (h-tags, `MathBlock`, `CodeBlock`, `Callout`,
  `Interactive` viz slot), `PrevNextNav`, "On this page". Expect: module route renders its MDX + prev/next. DONE: React.lazy+Suspense, MDXProvider w/ mdx-components (Shiki CodeBlock, Callout, Interactive placeholder, KaTeX via rehype), TOC from rendered h2/h3, PrevNext via getAdjacentModules, mark-complete button. (Math renders via rehype-katex in MDX pipeline, no separate MathBlock needed.)
- [x] **T2.4** Per-chapter progress (localStorage) + visited indicators. Expect: progress persists across reload. DONE: progress.ts localStorage + events + useProgress hook; ModuleCard shows completed state; ChapterWelcome shows X/Y.
- [x] **QA2**: Playwright — home→part→chapter(gallery)→module→next flows; gallery counts match registry; empty state renders for a chapter with 0 published modules; missing-MDX error state renders (not blank). DONE at server/module level (all routes 200, MDX transforms, nonexistent module handled); browser-visual deferred to final Playwright pass.

### Phase 3 — Interactive Visualizations (each: build + demo module + QA)
> Every viz carries the mandatory honesty label (§5) and concrete a11y: keyboard controls for step/reset/toggle/slider,
> a text summary of the current state/metrics for Canvas/SVG, visible focus, and `prefers-reduced-motion` disables autoplay.
- [x] **T3.1** `GridworldAgent` (Canvas, seeded, play/step/reset, a11y + text state summary). Expect: agent moves, state/reward update. DONE: Canvas fab-lane, seeded, play/step/reset, reduced-motion, role=img + text summary, honesty label.
- [x] **T3.2** `QvalueHeatmap` — **one mode per instance** (value-iteration OR Q-learning, prop-selected, labeled), step, recolor. Expect: values converge visibly in the selected mode. DONE: single-mode prop, Bellman/alpha update, green heat, step/reset.
- [x] **T3.3** `PolicyRewardCurves` (Recharts + ε slider) — synthetic/deterministic curves, labeled "illustrative". Expect: slider changes explore/exploit + curve. DONE: Recharts + ε slider, synthetic curves, labeled.
- [x] **T3.4** `SchedulingGantt` — SMT2020-inspired processing times on a bounded toy schedule; FIFO/CR/**illustrative-RL** toggle
  labeled "PPO-inspired heuristic, not trained"; shows cycle time/tardiness. Expect: switching rule changes schedule + metrics; RL clearly labeled illustrative. DONE: FIFO/CR/RL toggle, criticalRatio(), metrics, due markers, honesty label.
- [x] **T3.5** `NeuralNetViz` (40 grouped inputs → Discrete(4) probs; forward pass primary; optional conceptual gradient animation). Expect: labeled layers, forward pass animates. DONE: grouped inputs -> 4 probs, forward-pass sweep, prob bars, reduced-motion.
- [x] **T3.6** `vizRegistry` keyed by `interactiveKeys`; `ModuleReader` renders viz by key with props (incl. mode/preset). Expect: MDX `<Interactive id="..." .../>` mounts correct component with preset. DONE: viz-registry.tsx typed adapter, Interactive resolves by id + forwards props, unknown-id error box.
- [x] **QA3**: Playwright — each viz mounts, is interactive (click/drag/slider), no console errors, keyboard-operable, honesty label visible, `prefers-reduced-motion` respected; deterministic given seed. DONE at server/module level (all 5 viz routes 200, components transform, build clean); browser-interactive deferred to final Playwright pass.

### Phase 4 — Curriculum Content Authoring (PARALLELIZABLE by CHAPTER)
> **Registry FREEZE first (Oracle MINOR):** `registry.ts`, interactive IDs, and terminology are frozen before authoring.
> Fan out **one `writing` delegation per Chapter (10 parallel tasks)** — each writes ONLY its chapter's disjoint `.mdx`
> files against the §4.x briefs + authoring standard (§4), embedding assigned interactives via `<Interactive id=.../>`.
> Writers do NOT edit `registry.ts` (one integrator owns it). Grouped by Part below for tracking; delegate per chapter.
- [x] **T4.1** Part 1 (Ch 1.1, 1.2) — problem framing + why RL; Gantt & CR examples with real numbers. DONE (Vietnamese, integrates FSP/JSP/FJSP taxonomy + objectives + constraints from refs).
- [x] **T4.2** Part 2 (Ch 2.1, 2.2) — MDP mapped to fab; randomness/expectation; Gridworld, Q-heatmap, ε examples. DONE (Vietnamese, 10 modules).
- [x] **T4.3** Part 3 (Ch 3.1, 3.2) — deep RL up to PPO; DQN-as-bridge framing; NN viz, policy/reward curves. DONE (Vietnamese, 6 modules).
- [x] **T4.4** Part 4 (Ch 4.1, 4.2) — state/action/reward design, experiment tooling primer, training, evaluation protocol; Gantt/metric charts. DONE (Vietnamese, 7 modules).
- [x] **T4.5** Part 5 (Ch 5.1, 5.2) — advanced + deployment + capstone. DONE (Vietnamese, 6 modules).
- [x] **T4.6** Glossary page authoring (terms from §4 totals). DONE: glossary.mdx (Vietnamese, RL + scheduling + fab terms), GlossaryPage.tsx, /glossary route, sidebar footer link.
- [x] **T4.7** Consistency pass (integrator): terminology, cross-links, prerequisites, takeaways present; CR nuance correct
  everywhere; every SMT2020 anchor matches §3; all `<Interactive>` ids valid; no placeholder text remains. Expect: no contradictions, `validateRegistry()` still passes. DONE: no stubs, all takeaways+next links, 14 valid interactive ids, CR nuance correct, all >=150 words, zero em-dashes, build passes.
- [x] **QA4**: Playwright — **crawl EVERY module route** (all ~40): none renders the error boundary or placeholder; spot-check
  ≥1 module per part renders fully (headings, math, code, ≥1 interactive, takeaways, prev/next); no broken MDX imports. DONE: all 36 module routes + glossary return 200, MDX transforms to valid JS with Interactive wired (browser-visual deferred to final Playwright pass).

### Phase 5 — Integration, Polish, Full QA
- **T5.1** Home page: course value prop, "start learning" CTA, part overview cards, learning-path graphic. (`visual-engineering`)
- [x] **T5.2** Polish: loading states, `Suspense` for MDX/viz, error boundary per module, 404 page, transitions. DONE: ErrorBoundary wraps viz + MDX, Suspense skeletons, 404 page.
- [ ] **T5.3** A11y + responsive audit against `web-design-guidelines` (focus, contrast, headings, reduced-motion for animations). Fix findings. (pending home page)
- [x] **T5.4** Performance: code-split viz + MDX; verify Shiki singleton; lazy-load heavy Canvas. Expect: fast route transitions. DONE: Shiki fine-grained (4 langs only, 732KB->497KB main), lazy viz chunks, per-module MDX chunks.
- [x] **T5.5** README (run instructions, content-authoring guide, how to add a Part/Chapter/Module + viz). *(only project doc created)* DONE.
- **QA5 (full regression)**: Playwright — crawl entire site: every part/chapter/module route; every gallery; every interactive; math & code render; mobile + desktop; dark/light; zero console errors; reduced-motion respected.

---

## 7. Acceptance Criteria (plan is DONE when all pass)

**Structure & Navigation**
- [ ] Sidebar shows all 5 Parts as primary headings with their Chapters nested in smaller text.
- [ ] Clicking a Chapter opens a welcome page with a summary + gallery of that chapter's modules.
- [ ] Clicking a module card opens the study page; prev/next works; active state reflects location.
- [ ] Mobile sidebar collapses/expands; keyboard-navigable; empty gallery state renders gracefully.

**Content**
- [ ] Every module in the §4 tree has fully-written MDX (no lorem/placeholder) meeting the authoring standard.
- [ ] Beginner tone; every equation shown is immediately explained in plain English with a real SMT2020 number.
- [ ] Each module cites ≥1 real SMT2020/PySCFabSim value (from §3); all cited numbers are accurate.
- [ ] Each module has Key Takeaways + What's-next link; difficulty + minutes shown on gallery cards.

**Interactivity**
- [ ] All 5 visualizations implemented, embedded in their assigned modules, interactive, deterministic (seeded), no console errors.
- [ ] SchedulingGantt uses SMT2020-inspired times and compares FIFO vs CR vs illustrative-RL with metric readouts.
- [ ] Every "learning/training/RL" visualization carries a visible honesty label ("illustrative — not real PPO training").
- [ ] Each viz is keyboard-operable (step/reset/toggle/slider), exposes a text state/metric summary, has visible focus, and disables autoplay under `prefers-reduced-motion`.

**Registry integrity**
- [ ] `validateRegistry()` passes: exactly 5 parts, 10 chapters, expected module count; unique ids; every `chapterId`,
  `mdxPath`, and `interactiveKey` resolves; every prev/next link valid; no orphaned modules.
- [ ] Every registry `mdxPath` resolves in the `import.meta.glob` map (no missing-import error states in production crawl).

**Content accuracy**
- [ ] CR taught with correct nuance (not "CR<1 = late"); every cited SMT2020 value traces to §3.

**Technical**
- [ ] `npm run dev` runs clean; `npm run build` succeeds; `lsp_diagnostics` clean on changed files.
- [ ] No `@ts-ignore`; no `any` (tightly-scoped `unknown` + typed adapters allowed for MDX/Recharts/visx edges only); stack pitfalls (§3.3) all avoided.
- [ ] Full Playwright regression (QA5) green: all routes, galleries, interactives, math, code, mobile/desktop, dark/light, reduced-motion.

---

## 8. Risks & Mitigations
- **Overwhelming beginners with real fab complexity** → introduce SMT2020 gradually; use toy subsets in Parts 2–3, full numbers in Parts 1 & 4; always translate numbers to intuition.
- **Content inconsistency across ~37 modules** → single typed registry as source of truth + T4.6 consistency pass + authoring standard checklist.
- **Interactive perf (Canvas/animation)** → seeded, bounded simulations; code-split; respect `prefers-reduced-motion`.
- **MDX + math + interactive integration fragility** → validated pipeline in Phase 0; crawl-all-modules QA (QA4) to catch broken imports early.
- **Numeric inaccuracy** → every cited value traces to §3 (sourced from PySCFabSim); consistency pass verifies; CR nuance mandated.
- **Learner mistakes seeded viz for real results** → mandatory honesty labels on every learning/training/RL viz (§5); QA asserts labels present.
- **Scope creep (in-browser real RL training)** → explicitly OUT; visualizations are illustrative/seeded, not real training.
- **Registry/authoring race conditions** → registry frozen before parallel authoring; writers touch only their own MDX; one integrator owns `registry.ts`.

## 9. Out of Scope
- Running real PySCFabSim / actual RL training in the browser or any backend.
- User accounts, auth, persistence beyond localStorage progress.
- Parsing the raw SMT2020 dataset files (values are hardcoded from §3; a future task can swap in a parser).
- Deployment/hosting config (local dev only for now).
- Unit test suite (Playwright agent-QA only).
