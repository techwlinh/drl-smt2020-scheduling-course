# Decisions — drl-scheduling-course

## [2026-07-29] Session start
- All decisions locked in plan §2 (TypeScript, Vite 8, React 19, Tailwind v4, shadcn new-york, react-router v7, MDX, KaTeX, Shiki, Recharts/visx/canvas)
- Local dev only, Playwright QA only
- Registry MUST be created before sidebar (Oracle CRITICAL #2)
- MDX loading via import.meta.glob (Oracle CRITICAL #3)
- All viz carry honesty labels (Oracle CRITICAL #4)
- CR nuance: CR>1 slack, CR=1 no slack, 0<CR<1 likely tardy, CR<0 past due

## [2026-07-29] Content language decision
- Course MDX content will be authored in VIETNAMESE (refs/simulation is Vietnamese; user context is Vietnamese).
- UI chrome (sidebar labels, buttons) can stay as-is (English acceptable) OR be VN — keep registry titles as authored;
  Phase 4 writers author MDX body in Vietnamese. Interactive viz honesty labels: keep bilingual-safe/short.
- Part 1 scheduling basics grounded in Zhang et al. 2025 taxonomy from refs/simulation (FSP/JSP/FJSP, objectives, constraints).

## [2026-07-29] CONFIRMED content decisions (user)
- CONTENT LANGUAGE: Vietnamese (all 36 module MDX bodies + glossary).
- UI/registry titles: keep as-is (mixed OK); module BODY is Vietnamese.
- Part 1 INTEGRATES the refs/simulation taxonomy: FSP/JSP/FJSP problem families, objectives
  (makespan Eq.7, weighted completion Eq.8, energy Eq.9, worker Eq.10, tardiness Eq.11, fuzzy Eq.12),
  constraints (precedence, machine capacity, no-preemption, blocking, sequence-dependent setup, hard deadline, dual resource),
  with cited Zhang et al. (2025) equations. Then frame SMT2020 as a dynamic FJSP-like problem.
- Reuse KaTeX tex strings from refs/simulation/assets/data/*.js verbatim where relevant.
- CR nuance MUST be correct everywhere (CR>1 slack, =1 no slack, 0<CR<1 likely tardy, CR<0 past due).
- Authoring standard (plan §4): each module opens with 1-sentence why-it-matters, beginner tone, minimal math
  (equations explained step-by-step with a real SMT2020 number), >=1 SMT2020 anchor, Key Takeaways (3 bullets) + What's next.
