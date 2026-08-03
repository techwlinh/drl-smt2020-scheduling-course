/**
 * Tiny shared scheduling instance used by the Chapter 1.2 metaheuristic demos.
 * A candidate solution is a permutation of job indices; quality is the makespan
 * of a 2-machine flow shop. Everything is deterministic so the animations are
 * reproducible and honest (illustrative, not a real optimizer).
 */

export interface DemoJob {
  id: number
  label: string
  /** Processing time on machine A (e.g. lithography). */
  a: number
  /** Processing time on machine B (e.g. etch). */
  b: number
  color: string
}

/** Six colored jobs — small enough to reason about, big enough to be non-trivial. */
export const DEMO_JOBS: DemoJob[] = [
  { id: 0, label: "L1", a: 4, b: 3, color: "#6366f1" },
  { id: 1, label: "L2", a: 2, b: 6, color: "#0ea5e9" },
  { id: 2, label: "L3", a: 5, b: 2, color: "#14b8a6" },
  { id: 3, label: "L4", a: 3, b: 5, color: "#f59e0b" },
  { id: 4, label: "L5", a: 6, b: 4, color: "#ec4899" },
  { id: 5, label: "L6", a: 2, b: 2, color: "#a855f7" },
]

/** Makespan (Cmax) of a permutation on a 2-machine flow shop. Lower is better. */
export function flowShopMakespan(perm: number[], jobs: DemoJob[] = DEMO_JOBS): number {
  let cA = 0
  let cB = 0
  for (const j of perm) {
    cA += jobs[j].a
    cB = Math.max(cB, cA) + jobs[j].b
  }
  return cB
}

/** The identity permutation [0, 1, ..., n-1]. */
export function identityPerm(n: number = DEMO_JOBS.length): number[] {
  return Array.from({ length: n }, (_, i) => i)
}

/** Best makespan achievable, found by brute force — used only to label the demos. */
export function optimalMakespan(jobs: DemoJob[] = DEMO_JOBS): number {
  const n = jobs.length
  let best = Infinity
  const perm = identityPerm(n)
  const permute = (k: number) => {
    if (k === n) {
      best = Math.min(best, flowShopMakespan(perm, jobs))
      return
    }
    for (let i = k; i < n; i++) {
      ;[perm[k], perm[i]] = [perm[i], perm[k]]
      permute(k + 1)
      ;[perm[k], perm[i]] = [perm[i], perm[k]]
    }
  }
  permute(0)
  return best
}
