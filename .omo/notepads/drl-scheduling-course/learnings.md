# Learnings — drl-scheduling-course

## [2026-07-29] Session start
- Project is a fresh Vite 8 + React 19 + TS scaffold
- package.json: react ^19.2.7, @vitejs/plugin-react ^6.0.3, vite ^8.1.1, typescript ~6.0.2
- vite.config.ts is minimal (just react plugin, no alias, no tailwind)
- src/ has only App.css, App.tsx, assets/, index.css, main.tsx
- NO Tailwind, NO shadcn, NO router, NO MDX yet — T0.1 complete

## [2026-07-29] Phase 0 complete (T0.2-T0.7 + QA0 partial)
- Tailwind v4.3.3, react-router 8.3.0 (graduated from v7; API compatible), @mdx-js/rollup 3.1.1,
  shiki 4.3.1, recharts 3.10.1, @visx 4.0.0, katex 0.18.1, @base-ui/react 1.6.0
- shadcn style is "base-nova" (current default), NOT new-york. Uses @base-ui/react primitives (had to install manually).
- shadcn base-nova components import @base-ui/react — MUST npm install @base-ui/react or components won't compile.
- Created src/lib/utils.ts (cn helper) manually — shadcn add did not create it.
- TS6 deprecates baseUrl: REMOVED baseUrl from both tsconfigs; paths alone works in bundler mode.
- scroll-area.tsx had unused import * as React — removed (noUnusedLocals strict). card.tsx/sheet.tsx DO use React. — kept.
- BUILD PASSES, dev server returns 200.
- KNOWN ISSUE for T5.4: Shiki bundles ALL language grammars (wasm 622KB, cpp 626KB, emacs-lisp 779KB).
  Need code-splitting / dynamic lang loading in perf phase. Main index chunk 732KB.
- env.d.ts uses ComponentType<MDXProps> (not JSX.Element return) — cleaner for React 19.

## [2026-07-29] T1.1 complete — content registry
- src/content/types.ts + registry.ts: 5 parts, 10 chapters, 36 modules (plan said ~40; detailed §4 briefs sum to exactly 36).
- Per-chapter counts verified against plan §4: 4,3 / 6,4 / 3,3 / 3,4 / 3,3 = 36. ALL MATCH.
- Module id scheme: p<part>-c<chapter>-m<module> (globally unique, stable). mdxPath mirrors: partN/chN-N/id.mdx
- InteractiveKey union: gridworld-agent, qvalue-heatmap, policy-reward-curves, scheduling-gantt, neural-net-viz
- Helpers: getPart/Chapter/Module, getChaptersForPart, getModulesForChapter, getPartsSorted,
  getOrderedModules (global study order), getAdjacentModules (prev/next), getChapterMinutes.
- validateRegistry(): unique ids, valid refs, .mdx paths, known interactiveKeys, resolvable prereqs,
  no empty parts, no dup mdxPath. Wired into main.tsx dev-only startup check (console.info/error).
- ENV NOTE: vite-node NOT installed & npm registry blocked by SSL cert (UNABLE_TO_GET_ISSUER_CERT_LOCALLY).
  Could not run standalone TS scripts. Verified registry via: tsc build pass + LSP clean + regex counts + dev runtime check.
- Interactive assignments per plan §4: Gantt(p1-c1-m4,p1-c2-m1,p4-c2-m2,p4-c2-m4,p5-c2-m3),
  Gridworld(p2-c1-m1), Qheatmap(p2-c2-m1,p2-c2-m4), PolicyReward(p2-c2-m3,p3-c2-m1,p4-c2-m3),
  NeuralNet(p3-c1-m2,p3-c2-m2,p5-c2-m3).

## [2026-07-29] T1.2-T1.4 complete - app shell
- Defined visual design system in src/index.css using Tailwind v4 @theme block with OKLCH colors (deep indigo brand).
- Built ThemeToggle component using lucide-react icons, persisting to localStorage and respecting prefers-color-scheme.
- Built AppSidebar rendering Part -> Chapter tree from registry, using NavLink for active state highlighting.
- Built CourseShell layout composing sidebar (persistent on desktop, Sheet on mobile), header, and main content area.
- Updated App.tsx to use CourseShell with nested routes.
- Fixed SheetTrigger usage for @base-ui/react (uses render prop instead of asChild).
- Build passes, LSP clean.


## [2026-07-29] T2.1-T2.4 complete — nav pages + MDX loader
- shadcn base-nova Button does NOT support asChild (tsc error TS2322). Use buttonVariants({className}) on a <Link> instead.
  LSP was lenient and missed it; tsc -b caught it. ALWAYS run npm run build to catch base-ui API mismatches.
- MDX loader: import.meta.glob('/src/content/modules/**/*.mdx', {eager:false}); resolveModuleMdx returns importer|null.
  ModuleReader uses React.lazy(importer) + Suspense; null importer -> ModuleNotFound visible error (Oracle CRITICAL #3 satisfied).
- mdx-components.tsx: maps h1/h2/h3 (slugified ids for TOC), p/ul/ol/a/blockquote/table, pre->Shiki CodeBlock, inline code,
  plus Callout + Interactive custom components. MDXProvider applies via providerImportSource:'@mdx-js/react'.
- TOC built by querying rendered h2/h3 [id] after mount (useEffect + setTimeout 50ms + ref).
- progress.ts: localStorage 'drl-progress' + custom 'drl-progress-updated' event + storage event; useProgress() hook.
- ChapterWelcome: part label, title, summary, learning outcomes grid, total minutes, X/Y completed, ModuleGallery, prereq chips.
- ModuleCard: DifficultyBadge, minutes, Interactive indicator (Sparkles), completed checkmark; links to /module/:id.
- EmptyGallery: graceful empty state (no blank screen).
- Delegation to visual-engineering aborted twice mid-run; built T2.1/T2.3/mdx-components/cards myself. Agent had done
  mdx-loader, progress, Interactive, Callout, DifficultyBadge before abort — all good quality, kept them.

## [2026-07-29] IMPORTANT: refs/simulation/ reference material discovered (user-provided)
- refs/simulation/scheduling_type.html + assets/data/*.js = rich scheduling taxonomy, ALL IN VIETNAMESE (lang=vi).
- Source: Zhang W, Bao X, Hao X, Gen M (2025), Frontiers in Industrial Engineering 3:1540022, cited equations Eq.1-98.
- COVERAGE (use for Part 1 scheduling basics content in Phase 4):
  * Problem families: FSP (flow-shop, Eq.13-25), PFSP, HFSP, DFSP, JSP (Eq.65-74), FJSP (Eq.75-97), Dynamic JSP/FJSP (Eq.85-86), Distributed.
  * Objectives (Eq.7-12): makespan Cmax, total weighted completion time, energy (proc+idle+setup), worker balance/idle, tardiness max{0,Ci-di}, fuzzy Cmax.
  * Constraints: precedence (Eq.68-69/77/90/94), machine capacity/no-overlap (Eq.73-74/95), no-preemption (Eq.70), blocking, sequence-dependent setup, hard deadline (Eq.67), dual resource (machine+worker, Eq.39/42/45).
  * Algorithms: GA -> VEGA -> NSGA-II (Pareto dominance Eq.1-2) -> NSGA-III (reference points) -> MOEA/D (decomposition Eq.4-6) -> PSO/MOPSO -> Metaheuristic+RL (Q-learning Eq.98).
- Each data entry has: definition, why-it-matters, cited formula (KaTeX tex), 3-job Gantt example, valid/invalid schedule overlays.
- DECISION IMPLICATION: Course content language should be VIETNAMESE to match reference + user context.
  Part 1 (Ch1.1 especially) should teach this scheduling taxonomy + objectives + constraints, grounding SMT2020 as a
  dynamic FJSP-like problem. Formulas already in KaTeX-ready tex strings — reuse them.
- The Gantt examples (FSP/JSP job orders + times) can seed additional interactive presets later.

## [2026-07-29] Phase 3 complete — 5 interactive visualizations + registry
- Foundation: src/lib/rng.ts (mulberry32 seeded Rng + prefersReducedMotion), src/components/viz/VizFrame.tsx
  (shared shell: mandatory honesty label + control bar + text summary + role=group), src/lib/smt2020-data.ts
  (TOY_TOOL_GROUPS, SMT2020_FACTS, criticalRatio() with correct CR nuance).
- T3.1 GridworldAgent: Canvas fab-lane grid, seeded reward grid, play/step/reset, reduced-motion disables autoplay,
  role=img aria-label, text summary. Honesty label "Illustrative — seeded demo".
- T3.2 QvalueHeatmap: ONE mode per instance (value-iteration OR q-learning via prop), Bellman/alpha update,
  green heat by value, step/reset, aria. Modes NOT blended (Oracle CRITICAL #4).
- T3.3 PolicyRewardCurves: Recharts, epsilon slider (0..1), synthetic deterministic curves (higher eps -> lower plateau
  + more noise), isAnimationActive=false, "Illustrative — synthetic curve".
- T3.4 SchedulingGantt: SMT2020-inspired times, FIFO/CR/RL toggle, RL="illustrative PPO-inspired heuristic not trained",
  metrics (avg cycle time, tardiness, late count), due-date markers, hot-lot amber, late red. Uses criticalRatio().
- T3.5 NeuralNetViz: grouped inputs -> 4 action probs (Discrete 4), forward-pass sweep animation (rAF), reduced-motion
  jumps to end, prob bars + action labels. "Illustrative — conceptual, not a trained network".
- T3.6 viz-registry.tsx: Record<InteractiveKey, ComponentType<Record<string,unknown>>> (typed adapter, no any);
  Interactive.tsx resolves viz by id, unknown id -> visible error box. Extra MDX props forwarded (e.g. mode).
- Embedded all 5 viz in stub MDX for QA. Build passes, all routes 200, all viz transform.
- NOTE: viz-registry is .tsx (harmless). Interactive component replaced the Phase 2 placeholder.

## [2026-07-29] Part 5 Content Authoring Complete
- Authored 6 fully-written MDX module files in Vietnamese for Part 5 (Advanced Topics & Real-World Deployment).
- Ensured strict compliance with anti-AI-slop rules (no em/en dashes, no corporate jargon, plain Vietnamese words).
- Grounded all content in SMT2020 anchors (HVLM vs LVHM, CQT windows, hot lots, sim-to-real noise, PM, guardrails).
- Integrated Zhang et al. (2025) scheduling taxonomy and formulas from refs/simulation/assets/data/constraints.js.
- Resolved all KaTeX warnings by using English subscripts and variables instead of Vietnamese characters inside math blocks.
- Embedded both `scheduling-gantt` and `neural-net-viz` interactives in the Capstone module.
- Verified successful compilation with `npm run build` (tsc -b && vite build) with zero errors or warnings.

## [2026-07-29] Phase 4 — Part 3 Content Authoring Complete
- Authored 6 fully-written MDX module files in Vietnamese under `src/content/modules/part3/`.
- Grounded all modules in SMT2020 scheduling context with key anchors:
  * State = 40 chiều (why Q-tables fail — combinatorial explosion).
  * Action = Discrete(4).
  * PPO (MlpPolicy) trained 1,000,000 steps; PySCFabSim uses PPO.
  * Reward +1000/lot.
  * FIFO/CR baselines.
  * DQN uses replay buffer + target network.
  * Actor-critic = actor (policy) + critic (value).
- Embedded interactives: `<Interactive id="neural-net-viz" />` in p3-c1-m2 and p3-c2-m2, and `<Interactive id="policy-reward-curves" />` in p3-c2-m1.
- Strictly followed anti-ai-slop rules: no em/en dashes, no corporate jargon, varied sentence lengths, and no consecutive sentences starting with the same word.
- Verified build successfully with `npm run build`.

## [2026-07-29] Phase 4 complete — Part 1 course content authored
- Authored 7 MDX files for Part 1 in Vietnamese, fully replacing the stubs.
- Integrated the scheduling taxonomy from refs/simulation/ (FSP, JSP, FJSP, objectives, constraints) with cited Zhang et al. (2025) equations.
- Grounded SMT2020 as a dynamic FJSP-like problem with 2 products, 583-step and 343-step routes, 105 tool groups, and ~1000 machines.
- Explained the Critical Ratio (CR) formula with a real due date example and taught the correct 4-case nuance (CR > 1, CR = 1, 0 < CR < 1, CR < 0).
- Embedded the "scheduling-gantt" interactive visualization in p1-c1-m4 and p1-c2-m1.
- Followed all anti-AI-slop rules, including the strict ban on em/en dashes (replaced with commas, colons, or parentheses).
- Verified that the build compiles successfully with zero errors.

## [2026-07-29] Phase 4 complete — Part 4 course content authored
- Authored 7 MDX files for Part 4 in Vietnamese, fully replacing the stubs.
- Grounded all modules in SMT2020/PySCFabSim MDP design, training, and evaluation facts:
  * State 40-dim: 4 machine features + 4 actions × 9 per-action features.
  * Action Discrete(4): operation type selection with auto-batching to batch_max and -100 invalid action penalty.
  * Reward variants: Type 1, 2, 3, 7 compared, along with min-run violation penalty of -10.
  * Training: PPO MlpPolicy, 1,000,000 timesteps, seed increments per episode.
  * Evaluation: 2-year (730 days) simulation, checkpoints at day 180 & 365, eval seed 777, train-vs-eval split, multiple seeds/variance, and fair comparison to FIFO/CR.
  * Metrics: ACT (done_at - release_at), throughput, tardiness (max(0, done - deadline)), and waiting time.
- Embedded interactives: `<Interactive id="scheduling-gantt" />` in p4-c2-m2 and p4-c2-m4, and `<Interactive id="policy-reward-curves" />` in p4-c2-m3.
- Strictly followed all anti-AI-slop rules, including the strict ban on em/en dashes (replaced with commas, colons, or parentheses).
- Verified that the build compiles successfully with zero errors.

## [2026-07-29] Phase 4 complete — Part 2 course content authored
- Authored 10 MDX files for Part 2 in Vietnamese, fully replacing the stubs.
- Grounded all modules in SMT2020/PySCFabSim MDP fundamentals:
  * State 40-dim: 4 machine features + 4 actions × 9 per-action features.
  * Action Discrete(4): operation type selection with auto-batching to batch_max and -100 invalid action penalty.
  * Reward: +1000 per completed lot, on-time bonus, lateness penalty, sparse vs dense.
  * Randomness: ±5% processing time, breakdowns, PM, expected reward.
  * Episodes, returns, and discounting: 2-year simulation, discounted return equation.
  * Value functions: V and Q, Bellman equation.
  * Policies: deterministic vs stochastic.
  * Exploration vs exploitation: epsilon-greedy.
  * Q-learning by hand: 3-state fab toy, update rule.
- Embedded interactives:
  * `<Interactive id="gridworld-agent" />` in p2-c1-m1.
  * `<Interactive id="qvalue-heatmap" mode="value-iteration" />` in p2-c2-m1.
  * `<Interactive id="policy-reward-curves" />` in p2-c2-m3.
  * `<Interactive id="qvalue-heatmap" mode="q-learning" />` in p2-c2-m4.
- Strictly followed all anti-AI-slop rules, including the strict ban on em/en dashes (replaced with commas, colons, or parentheses).
- Verified that the build compiles successfully with zero errors.

## [2026-07-29] T4.7 consistency pass + QA4 complete
- All 36 modules authored in Vietnamese. Verification results:
  * NO stub/placeholder/lorem/TODO text anywhere (grep clean)
  * All 36 have "## Điểm chính" (Key Takeaways) + "## Tiếp theo" (next link)
  * All 14 <Interactive> embeds use valid ids matching registry interactiveKeys
  * CR nuance CORRECT everywhere (4-case), never "CR<1=late"
  * All 36 modules >=150 words (substantial content)
  * ZERO em/en-dashes (anti-slop followed by writers)
  * Full build passes; all 36 module routes + glossary return 200; MDX transforms to valid JS
- Writers auto-loaded remove-ai-slops discipline (no em-dash, no AI cliches) - good quality.
- Glossary uses U+2212 minus in code span (math, fine - not prose dash).

## [2026-07-29] Phase 5 partial: T5.2, T5.4, T5.5 done
- T5.4 PERF (big win): Shiki switched from default bundle (ALL ~200 grammars, cpp/emacs-lisp/wolfram etc.)
  to fine-grained createHighlighterCore + explicit dynamic imports of only 4 langs (ts/python/bash/json) + 2 themes
  + createOnigurumaEngine(import('shiki/wasm')). Main index chunk 732KB -> 497KB. Junk grammar chunks gone.
  Viz components now lazy() in viz-registry -> each code-split (PolicyRewardCurves+Recharts=365KB its own chunk).
  Each MDX module is its own 16-65KB chunk. WASM (622KB, Oniguruma) lazy-loads only when a code block renders.
- T5.2: ErrorBoundary.tsx (class component, Vietnamese fallback) wraps Interactive viz + ModuleReader MDX.
  Suspense fallback (skeleton) for lazy viz + MDX. 404 page already existed.
- T5.5: README rewritten (run instructions, structure, 5 viz table, full authoring guide: add module/part/chapter/viz).
- Home page (T5.1) delegated to visual-engineering bg_81c9aa48 (in progress).

 # #   [ 2 0 2 6 - 0 7 - 2 9 ]   P h a s e   5   c o m p l e t e   -   H o m e   P a g e   R e d e s i g n 
 -   E x t r a c t e d   H o m e P a g e   t o   s r c / c o m p o n e n t s / c o u r s e / H o m e P a g e . t s x   a n d   u p d a t e d   A p p . t s x . 
 -   C r e a t e d   a   c o m p e l l i n g   h e r o   s e c t i o n   w i t h   V i e t n a m e s e   c o p y   a n d   a   C T A   l i n k i n g   t o   t h e   f i r s t   c h a p t e r . 
 -   B u i l t   a n   o v e r v i e w   s e c t i o n   w i t h   5   P a r t   c a r d s   d y n a m i c a l l y   r e a d   f r o m   t h e   r e g i s t r y . 
 -   I m p l e m e n t e d   a   p u r e   C S S / S V G   l e a r n i n g   p a t h   v i s u a l   ( v e r t i c a l   t i m e l i n e   o n   m o b i l e ,   a l t e r n a t i n g   l e f t / r i g h t   o n   d e s k t o p ) . 
 -   A d d e d   a   s e c t i o n   h i g h l i g h t i n g   t h e   S M T 2 0 2 0   d a t a s e t   ( 2   s �n   p h �m ,   1 0 5   n h � m   t h i �t   b �,   ~ 1 0 0 0   m � y ,   P P O )   w i t h   a   d e c o r a t i v e   v i s u a l . 
 -   E n s u r e d   f u l l y   r e s p o n s i v e   d e s i g n ,   l i g h t / d a r k   m o d e   s u p p o r t ,   a n d   s e m a n t i c   H T M L . 
 -   U s e d   s h a d c n   c o m p o n e n t s   ( C a r d ,   S e p a r a t o r ,   B a d g e )   a n d   l u c i d e - r e a c t   i c o n s   w i t h   a r i a - h i d d e n . 
 -   B u i l d   p a s s e s   w i t h   0   e r r o r s . 
  
 