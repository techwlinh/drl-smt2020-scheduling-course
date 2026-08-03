/**
 * SMT2020-inspired constants used by the interactive visualizations.
 * Values are drawn from the SMT2020 paper + PySCFabSim source (plan §3) and are
 * used to make illustrative toy schedules feel grounded in the real problem.
 * These are NOT the full dataset — they are a bounded, teachable subset.
 */

export interface ToyToolGroup {
  id: string
  name: string
  /** Nominal processing time in minutes (SMT2020-inspired). */
  procMin: number
  /** Setup time in minutes when switching operation type. */
  setupMin: number
}

/** A small, representative set of tool groups (real SMT2020 areas + times). */
export const TOY_TOOL_GROUPS: ToyToolGroup[] = [
  { id: "litho", name: "Lithography", procMin: 3, setupMin: 8 },
  { id: "etch", name: "Dry Etch", procMin: 12, setupMin: 12 },
  { id: "implant", name: "Implant", procMin: 2, setupMin: 72 },
  { id: "diffusion", name: "Diffusion", procMin: 45, setupMin: 0 },
]

export interface ToyLot {
  id: string
  /** Priority: 10 regular, 20 hot, 30 super-hot (SMT2020 values). */
  priority: 10 | 20 | 30
  /** Minutes until due (relative to schedule start). */
  dueInMin: number
  /** Total remaining processing time (minutes). */
  remainingMin: number
  /** Which tool group this lot's next operation needs. */
  toolGroupId: string
}

/** Lot size and release facts (SMT2020 HVLM). */
export const SMT2020_FACTS = {
  wafersPerLot: 25,
  regularReleaseMin: 51.69,
  hotLotReleaseMin: 2016,
  toolGroups: 105,
  totalMachines: 1000,
  route3Steps: 583,
  route4Steps: 343,
  lithoUtilizationPct: 97,
} as const

/**
 * Critical Ratio — the central scheduling metric.
 * CR = (deadline - now) / remaining_time.
 *   CR > 1  : slack
 *   CR = 1  : exactly no slack
 *   0<CR<1  : likely tardy unless prioritized (not yet past due)
 *   CR < 0  : already past due
 */
export function criticalRatio(
  deadline: number,
  now: number,
  remainingTime: number
): number {
  if (remainingTime <= 0) return 1
  return (deadline - now) / remainingTime
}
