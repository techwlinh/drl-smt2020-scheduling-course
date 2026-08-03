import { useState, useMemo } from "react"
import { StepForward, PlayCircle, RotateCcw, Sparkles, Dna, Zap, Layers } from "lucide-react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Rng } from "@/lib/rng"

/**
 * QLearningSimulatorViz — full interactive Q-learning loop on a parallel-machine
 * dispatching problem: customizable 2 to 5 lots (each with processing time, due date,
 * priority) dispatched onto 2 identical machines (M1/M2).
 * Allows users to observe state-space growth and compare RL inference against FIFO/SPT/EDD/CR, GA, and SSO.
 */

type LotId = "L1" | "L2" | "L3" | "L4" | "L5"
type MachineId = "M1" | "M2"
type Priority = "hot" | "normal"

interface LotDef {
  id: LotId
  duration: number
  due: number
  prio: Priority
  color: string
}

const MASTER_LOTS: LotDef[] = [
  { id: "L1", duration: 2, due: 20, prio: "normal", color: "border border-signal-teal/60 bg-signal-teal/25 text-signal-teal" },
  { id: "L2", duration: 5, due: 6, prio: "hot", color: "border border-signal-amber/60 bg-signal-amber/25 text-signal-amber" },
  { id: "L3", duration: 3, due: 15, prio: "normal", color: "border border-alert-coral/60 bg-alert-coral/25 text-alert-coral" },
  { id: "L4", duration: 4, due: 8, prio: "hot", color: "border border-purple-500/60 bg-purple-500/25 text-purple-400" },
  { id: "L5", duration: 3, due: 12, prio: "normal", color: "border border-sky-500/60 bg-sky-500/25 text-sky-400" },
]

type QTable = Record<string, Record<LotId, number>>
type PickFn = (remaining: LotId[], currentTime: number, machine: MachineId) => LotId

const GAMMA = 0.9
const AUTOPLAY_EPISODES = 60
const AUTOPLAY_EPSILON = 0.2
const AUTOPLAY_SEED = 0xa17e
const GA_SEED = 0x6a5aad
const SSO_SEED = 0x5a17c0
const TARDINESS_WEIGHT = 2
const MACHINES: MachineId[] = ["M1", "M2"]

const ALPHAS = [
  { key: "small", value: 0.1, label: "Nhỏ (0.1)" },
  { key: "medium", value: 0.5, label: "Vừa (0.5)" },
  { key: "large", value: 1.0, label: "Lớn (1.0)" },
] as const

/** Generate all non-empty subsets of active lots */
function subsetsOf(lots: LotId[]): LotId[][] {
  const result: LotId[][] = [[]]
  for (const lot of lots) {
    const len = result.length
    for (let i = 0; i < len; i++) result.push([...result[i], lot])
  }
  return result
    .filter((subset) => subset.length > 0)
    .sort((a, b) => b.length - a.length || a.join("").localeCompare(b.join("")))
}

function encodeState(remaining: LotId[], machine: MachineId): string {
  return `${remaining.slice().sort().join("")}@${machine}`
}

function requestingMachine(machineFreeAt: Record<MachineId, number>): MachineId {
  return machineFreeAt.M1 <= machineFreeAt.M2 ? "M1" : "M2"
}

function getLotDef(lot: LotId): LotDef {
  return MASTER_LOTS.find((l) => l.id === lot) || MASTER_LOTS[0]
}

function liveCr(lot: LotId, currentTime: number): number {
  const def = getLotDef(lot)
  return (def.due - currentTime) / def.duration
}

interface Assignment {
  lot: LotId
  machine: MachineId
  start: number
  finish: number
}

function tardinessOf(assignments: Assignment[]): {
  tardinessByLot: Partial<Record<LotId, number>>
  totalTardiness: number
} {
  const tardinessByLot: Partial<Record<LotId, number>> = {}
  let totalTardiness = 0
  for (const a of assignments) {
    const def = getLotDef(a.lot)
    const t = Math.max(0, a.finish - def.due)
    tardinessByLot[a.lot] = t
    totalTardiness += t
  }
  return { tardinessByLot, totalTardiness }
}

interface Transition {
  stateKey: string
  remaining: LotId[]
  machine: MachineId
  action: LotId
  reward: number
  qOld: number
  maxNext: number
  tdTarget: number
  tdError: number
  qNew: number
  terminal: boolean
  startTime: number
  finishTime: number
  makespan: number | null
  totalTardiness: number
  nextRemaining: LotId[]
  nextMachineFreeAt: Record<MachineId, number>
  nextAssignments: Assignment[]
}

function computeStep(
  table: QTable,
  remaining: LotId[],
  machineFreeAt: Record<MachineId, number>,
  assignments: Assignment[],
  action: LotId,
  alpha: number
): Transition {
  const machine = requestingMachine(machineFreeAt)
  const stateKey = encodeState(remaining, machine)
  const startTime = machineFreeAt[machine]
  const def = getLotDef(action)
  const finishTime = startTime + def.duration
  const nextMachineFreeAt = { ...machineFreeAt, [machine]: finishTime }
  const nextRemaining = remaining.filter((lot) => lot !== action)
  const nextAssignments = [...assignments, { lot: action, machine, start: startTime, finish: finishTime }]
  const terminal = nextRemaining.length === 0
  const makespan = terminal ? Math.max(nextMachineFreeAt.M1, nextMachineFreeAt.M2) : null
  const totalTardiness = terminal ? tardinessOf(nextAssignments).totalTardiness : 0
  const reward = terminal ? -((makespan as number) + TARDINESS_WEIGHT * totalTardiness) : 0
  const qOld = table[stateKey]?.[action] ?? 0

  let maxNext = 0
  if (!terminal) {
    const nextMachine = requestingMachine(nextMachineFreeAt)
    const nextStateKey = encodeState(nextRemaining, nextMachine)
    maxNext = Math.max(...nextRemaining.map((lot) => table[nextStateKey]?.[lot] ?? 0))
  }
  const tdTarget = reward + (terminal ? 0 : GAMMA * maxNext)
  const tdError = tdTarget - qOld
  const qNew = qOld + alpha * tdError

  return {
    stateKey,
    remaining,
    machine,
    action,
    reward,
    qOld,
    maxNext,
    tdTarget,
    tdError,
    qNew,
    terminal,
    startTime,
    finishTime,
    makespan,
    totalTardiness,
    nextRemaining,
    nextMachineFreeAt,
    nextAssignments,
  }
}

interface SimResult {
  assignments: Assignment[]
  machineFreeAt: Record<MachineId, number>
  makespan: number
  tardinessByLot: Partial<Record<LotId, number>>
  totalTardiness: number
  score: number
}

function runGreedyPolicy(pickFn: PickFn, activeLots: LotId[]): SimResult {
  let remaining: LotId[] = [...activeLots]
  let free: Record<MachineId, number> = { M1: 0, M2: 0 }
  const assignments: Assignment[] = []
  while (remaining.length > 0) {
    const machine = requestingMachine(free)
    const currentTime = free[machine]
    const action = pickFn(remaining, currentTime, machine)
    const def = getLotDef(action)
    const finish = currentTime + def.duration
    assignments.push({ lot: action, machine, start: currentTime, finish })
    free = { ...free, [machine]: finish }
    remaining = remaining.filter((lot) => lot !== action)
  }
  const makespan = Math.max(free.M1, free.M2)
  const { tardinessByLot, totalTardiness } = tardinessOf(assignments)
  const score = -(makespan + TARDINESS_WEIGHT * totalTardiness)
  return { assignments, machineFreeAt: free, makespan, tardinessByLot, totalTardiness, score }
}

function pickFifo(remaining: LotId[], activeLots: LotId[]): LotId {
  return activeLots.find((lot) => remaining.includes(lot)) as LotId
}
function pickSpt(remaining: LotId[]): LotId {
  return remaining.reduce((best, lot) => (getLotDef(lot).duration < getLotDef(best).duration ? lot : best), remaining[0])
}
function pickEdd(remaining: LotId[]): LotId {
  return remaining.reduce((best, lot) => (getLotDef(lot).due < getLotDef(best).due ? lot : best), remaining[0])
}
function pickCr(remaining: LotId[], currentTime: number): LotId {
  return remaining.reduce(
    (best, lot) => (liveCr(lot, currentTime) < liveCr(best, currentTime) ? lot : best),
    remaining[0]
  )
}

function followPermutation(perm: LotId[]): PickFn {
  return (remaining) => perm.find((lot) => remaining.includes(lot)) as LotId
}

function generatePermutations(lots: LotId[]): LotId[][] {
  if (lots.length <= 1) return [lots]
  const result: LotId[][] = []
  for (let i = 0; i < lots.length; i++) {
    const current = lots[i]
    const remainingLots = [...lots.slice(0, i), ...lots.slice(i + 1)]
    const subPerms = generatePermutations(remainingLots)
    for (const sub of subPerms) {
      result.push([current, ...sub])
    }
  }
  return result
}

function findOptimalReference(activeLots: LotId[]): SimResult {
  const perms = generatePermutations(activeLots)
  let bestSim = runGreedyPolicy(followPermutation(perms[0]), activeLots)
  for (let i = 1; i < perms.length; i++) {
    const sim = runGreedyPolicy(followPermutation(perms[i]), activeLots)
    if (sim.score > bestSim.score) {
      bestSim = sim
    }
  }
  return bestSim
}

function randomPermutation(lots: LotId[], rng: Rng): LotId[] {
  const arr = [...lots]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rng.int(0, i)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function orderCrossover(a: LotId[], b: LotId[], rng: Rng): LotId[] {
  const cut = rng.int(1, a.length - 1)
  const head = a.slice(0, cut)
  const tail = b.filter((lot) => !head.includes(lot))
  return [...head, ...tail]
}

function swapMutate(perm: LotId[], rng: Rng): LotId[] {
  const arr = [...perm]
  const i = rng.int(0, arr.length - 1)
  const j = (i + 1 + rng.int(0, arr.length - 2)) % arr.length
  ;[arr[i], arr[j]] = [arr[j], arr[i]]
  return arr
}

function tournamentSelect(pop: LotId[][], scores: number[], rng: Rng): LotId[] {
  const i = rng.int(0, pop.length - 1)
  const j = (i + 1 + rng.int(0, pop.length - 2)) % pop.length
  return scores[i] >= scores[j] ? pop[i] : pop[j]
}

interface SearchResult {
  bestPerm: LotId[]
  bestScore: number
  foundAtStep: number
}

function runGa(activeLots: LotId[], seed: number): SearchResult {
  const rng = new Rng(seed)
  const POP = 4
  const GENS = 6
  const MUTATION_RATE = 0.3
  const permScore = (perm: LotId[]) => runGreedyPolicy(followPermutation(perm), activeLots).score

  let population = Array.from({ length: POP }, () => randomPermutation(activeLots, rng))
  let scores = population.map(permScore)
  let bestPerm = population[0]
  let bestScore = scores[0]
  let foundAtStep = 0

  for (let gen = 1; gen <= GENS; gen++) {
    const eliteIdx = scores.reduce((best, s, i) => (s > scores[best] ? i : best), 0)
    const nextPop: LotId[][] = [population[eliteIdx]]
    while (nextPop.length < POP) {
      const parentA = tournamentSelect(population, scores, rng)
      const parentB = tournamentSelect(population, scores, rng)
      let child = orderCrossover(parentA, parentB, rng)
      if (rng.next() < MUTATION_RATE) child = swapMutate(child, rng)
      nextPop.push(child)
    }
    population = nextPop
    scores = population.map(permScore)
    for (let i = 0; i < POP; i++) {
      if (scores[i] > bestScore) {
        bestScore = scores[i]
        bestPerm = population[i]
        foundAtStep = gen
      }
    }
  }
  return { bestPerm, bestScore, foundAtStep }
}

function decodeSpider(keys: number[], activeLots: LotId[]): LotId[] {
  const idx = keys.map((_, i) => i).sort((a, b) => keys[a] - keys[b])
  return idx.map((i) => activeLots[i])
}

function runSso(activeLots: LotId[], seed: number): SearchResult {
  const rng = new Rng(seed)
  const N = 3
  const ITERS = 8
  const SIGMA = 7
  const MOVE_FRACTION = 0.55
  const costOf = (keys: number[]) => -runGreedyPolicy(followPermutation(decodeSpider(keys, activeLots)), activeLots).score

  let spiders: number[][] = Array.from({ length: N }, () => activeLots.map(() => rng.next()))
  let costs = spiders.map(costOf)
  let bestSpider = spiders[0]
  let bestCost = costs[0]
  let foundAtStep = 0

  for (let iter = 1; iter <= ITERS; iter++) {
    const intensities = costs.map((c) => 1 / (1 + c))
    spiders = spiders.map((spider, i) => {
      let bestJ = i
      let bestPerceived = -Infinity
      for (let j = 0; j < N; j++) {
        const dist = Math.sqrt(spider.reduce((s, v, d) => s + (v - spiders[j][d]) ** 2, 0))
        const perceived = intensities[j] * Math.exp(-SIGMA * dist * dist)
        if (perceived > bestPerceived) {
          bestPerceived = perceived
          bestJ = j
        }
      }
      const target = spiders[bestJ]
      return spider.map((v, d) => {
        const moved = v + MOVE_FRACTION * (target[d] - v) + (rng.next() - 0.5) * 0.1
        return Math.min(1, Math.max(0, moved))
      })
    })
    costs = spiders.map(costOf)
    for (let i = 0; i < N; i++) {
      if (costs[i] < bestCost) {
        bestCost = costs[i]
        bestSpider = spiders[i]
        foundAtStep = iter
      }
    }
  }
  return { bestPerm: decodeSpider(bestSpider, activeLots), bestScore: -bestCost, foundAtStep }
}

function MachineGanttRow({
  machine,
  freeAt,
  blocks,
  totalDuration,
}: {
  machine: MachineId
  freeAt: number
  blocks: Assignment[]
  totalDuration: number
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-8 shrink-0 font-mono text-[11px] text-muted-foreground">{machine}</span>
      <div className="relative h-7 flex-1 overflow-hidden rounded-md border border-border bg-muted/30">
        {blocks
          .filter((a) => a.machine === machine)
          .map((a, i) => {
            const def = getLotDef(a.lot)
            return (
              <div
                key={i}
                className={cn(
                  "absolute top-0 flex h-full items-center justify-center rounded-sm font-mono text-[10px] font-semibold",
                  def.color
                )}
                style={{
                  left: `${(a.start / Math.max(1, totalDuration)) * 100}%`,
                  width: `${((a.finish - a.start) / Math.max(1, totalDuration)) * 100}%`,
                }}
                title={`${a.lot}: ${a.start} → ${a.finish}`}
              >
                {a.lot}
              </div>
            )
          })}
      </div>
      <span className="w-10 shrink-0 text-right font-mono text-[10px] text-muted-foreground">t={freeAt}</span>
    </div>
  )
}

function QTableView({
  qTable,
  currentStateKey,
  activeLots,
  stateKeys,
}: {
  qTable: QTable
  currentStateKey: string | null
  activeLots: LotId[]
  stateKeys: string[]
}) {
  return (
    <div className="max-h-80 overflow-auto rounded-md border border-border">
      <table className="w-full border-collapse font-mono text-[11px]">
        <thead>
          <tr className="bg-muted/50">
            <th className="sticky top-0 border border-border bg-muted/50 px-2 py-1 text-left text-muted-foreground">
              state (lô còn lại @ máy) ({stateKeys.length} trạng thái)
            </th>
            {activeLots.map((lot) => (
              <th key={lot} className="sticky top-0 border border-border bg-muted/50 px-2 py-1 text-foreground">
                {lot}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {stateKeys.map((key) => {
            const [subsetPart, machine] = key.split("@") as [string, MachineId]
            const subsetLots = activeLots.filter((lot) => subsetPart.includes(lot))
            const isCurrent = key === currentStateKey
            const rowArgmax = subsetLots.reduce<LotId | null>(
              (best, lot) => (best === null || (qTable[key]?.[lot] ?? 0) > (qTable[key]?.[best] ?? 0) ? lot : best),
              null
            )
            return (
              <tr key={key} className={cn(isCurrent && "bg-signal-amber/10")}>
                <td
                  className={cn(
                    "border border-border px-2 py-1",
                    isCurrent ? "font-semibold text-signal-amber" : "text-foreground"
                  )}
                >
                  {`{${subsetLots.join(",")}} @ ${machine}`}
                </td>
                {activeLots.map((lot) => {
                  const valid = subsetLots.includes(lot)
                  const val = qTable[key]?.[lot] ?? 0
                  return (
                    <td
                      key={lot}
                      className={cn(
                        "border border-border px-2 py-1 text-center",
                        !valid && "text-muted-foreground/30",
                        valid && rowArgmax === lot
                          ? "bg-signal-teal/15 font-semibold text-signal-teal"
                          : valid && "text-muted-foreground"
                      )}
                    >
                      {valid ? val.toFixed(3) : "—"}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function StrategyResultCard({
  label,
  sim,
  totalDuration,
}: {
  label: string
  sim: SimResult
  totalDuration: number
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-md border border-border bg-muted/20 px-3 py-2">
      <p className="font-mono text-[11px] font-semibold text-foreground">
        {label} — Makespan={sim.makespan.toFixed(1)} · Tổng trễ={sim.totalTardiness.toFixed(1)} · Score=
        {sim.score.toFixed(1)}
      </p>
      {MACHINES.map((m) => (
        <MachineGanttRow
          key={m}
          machine={m}
          freeAt={sim.machineFreeAt[m]}
          blocks={sim.assignments}
          totalDuration={totalDuration}
        />
      ))}
    </div>
  )
}

export function QLearningSimulatorViz() {
  const [activeTab, setActiveTab] = useState<"train" | "inference">("train")

  // Dynamic Lot Selection: 2, 3, 4, or 5 lots
  const [lotCount, setLotCount] = useState<number>(3)

  const activeLotDefs = useMemo(() => MASTER_LOTS.slice(0, lotCount), [lotCount])
  const activeLots = useMemo(() => activeLotDefs.map((l) => l.id), [activeLotDefs])
  const totalDuration = useMemo(() => activeLotDefs.reduce((sum, l) => sum + l.duration, 0), [activeLotDefs])

  const subsets = useMemo(() => subsetsOf(activeLots), [activeLots])
  const stateKeys = useMemo(
    () => subsets.flatMap((subset) => MACHINES.map((m) => encodeState(subset, m))),
    [subsets]
  )

  const initialZeroQ = useMemo(() => {
    const table: QTable = {}
    stateKeys.forEach((key) => {
      table[key] = {} as Record<LotId, number>
      activeLots.forEach((lot) => {
        table[key][lot] = 0
      })
    })
    return table
  }, [stateKeys, activeLots])

  // Simulator state
  const [qTable, setQTable] = useState<QTable>(initialZeroQ)
  const [remaining, setRemaining] = useState<LotId[]>(activeLots)
  const [machineFreeAt, setMachineFreeAt] = useState<Record<MachineId, number>>({ M1: 0, M2: 0 })
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [episodeReward, setEpisodeReward] = useState(0)
  const [episodeCount, setEpisodeCount] = useState(0)
  const [lastTransition, setLastTransition] = useState<Transition | null>(null)

  const [alphaKey, setAlphaKey] = useState<(typeof ALPHAS)[number]["key"]>("medium")
  const [autoPlaySummary, setAutoPlaySummary] = useState<{ episodes: number; avgFirst: number; avgLast: number } | null>(null)
  const [ruleKey, setRuleKey] = useState<"fifo" | "spt" | "edd" | "cr">("fifo")
  const [rlResult, setRlResult] = useState<SimResult | null>(null)
  const [heuristicResult, setHeuristicResult] = useState<{ rule: string; sim: SimResult } | null>(null)
  const [gaResult, setGaResult] = useState<{ sim: SimResult; search: SearchResult } | null>(null)
  const [ssoResult, setSsoResult] = useState<{ sim: SimResult; search: SearchResult } | null>(null)

  const alpha = ALPHAS.find((a) => a.key === alphaKey)?.value ?? 0.5
  const optimalRef = useMemo(() => findOptimalReference(activeLots), [activeLots])

  // Reset simulator when lot count changes
  const handleLotCountChange = (newCount: number) => {
    setLotCount(newCount)
    const newDefs = MASTER_LOTS.slice(0, newCount)
    const newLots = newDefs.map((l) => l.id)
    const newSubsets = subsetsOf(newLots)
    const newKeys = newSubsets.flatMap((sub) => MACHINES.map((m) => encodeState(sub, m)))
    const newZeroQ: QTable = {}
    newKeys.forEach((key) => {
      newZeroQ[key] = {} as Record<LotId, number>
      newLots.forEach((lot) => {
        newZeroQ[key][lot] = 0
      })
    })

    setQTable(newZeroQ)
    setRemaining(newLots)
    setMachineFreeAt({ M1: 0, M2: 0 })
    setAssignments([])
    setEpisodeReward(0)
    setEpisodeCount(0)
    setLastTransition(null)
    setAutoPlaySummary(null)
    setRlResult(null)
    setHeuristicResult(null)
    setGaResult(null)
    setSsoResult(null)
  }

  const done = remaining.length === 0
  const currentMachine = done ? null : requestingMachine(machineFreeAt)
  const currentStateKey = currentMachine ? encodeState(remaining, currentMachine) : null

  function handleAction(action: LotId) {
    if (done || !currentStateKey) return
    const t = computeStep(qTable, remaining, machineFreeAt, assignments, action, alpha)
    setQTable((prev) => ({ ...prev, [t.stateKey]: { ...prev[t.stateKey], [action]: t.qNew } }))
    setAssignments(t.nextAssignments)
    setMachineFreeAt(t.nextMachineFreeAt)
    setRemaining(t.nextRemaining)
    setLastTransition(t)
    if (t.terminal) {
      setEpisodeReward(t.reward)
      setEpisodeCount((prev) => prev + 1)
    }
  }

  function newEpisode() {
    setRemaining(activeLots)
    setMachineFreeAt({ M1: 0, M2: 0 })
    setAssignments([])
    setEpisodeReward(0)
    setLastTransition(null)
  }

  function resetAll() {
    setQTable(initialZeroQ)
    newEpisode()
    setEpisodeCount(0)
    setAutoPlaySummary(null)
    setRlResult(null)
    setHeuristicResult(null)
    setGaResult(null)
    setSsoResult(null)
  }

  function autoPlay() {
    const rng = new Rng(AUTOPLAY_SEED)
    let table = qTable
    const makespans: number[] = []
    for (let ep = 0; ep < AUTOPLAY_EPISODES; ep++) {
      let rem: LotId[] = [...activeLots]
      let free: Record<MachineId, number> = { M1: 0, M2: 0 }
      let epAssignments: Assignment[] = []
      while (rem.length > 0) {
        const machine = requestingMachine(free)
        const stateKey = encodeState(rem, machine)
        let action: LotId
        if (rng.next() < AUTOPLAY_EPSILON) {
          action = rng.pick(rem)
        } else {
          action = rem.reduce(
            (best, lot) => ((table[stateKey]?.[lot] ?? 0) > (table[stateKey]?.[best] ?? 0) ? lot : best),
            rem[0]
          )
        }
        const t = computeStep(table, rem, free, epAssignments, action, alpha)
        table = { ...table, [t.stateKey]: { ...table[t.stateKey], [action]: t.qNew } }
        rem = t.nextRemaining
        free = t.nextMachineFreeAt
        epAssignments = t.nextAssignments
        if (t.terminal) makespans.push(t.makespan as number)
      }
    }
    setQTable(table)
    setEpisodeCount((prev) => prev + AUTOPLAY_EPISODES)
    newEpisode()
    const firstFive = makespans.slice(0, 5)
    const lastFive = makespans.slice(-5)
    setAutoPlaySummary({
      episodes: AUTOPLAY_EPISODES,
      avgFirst: firstFive.reduce((a, b) => a + b, 0) / Math.max(1, firstFive.length),
      avgLast: lastFive.reduce((a, b) => a + b, 0) / Math.max(1, lastFive.length),
    })
  }

  function runRlInference() {
    const frozen = qTable
    const pick: PickFn = (rem, _t, machine) => {
      const key = encodeState(rem, machine)
      return rem.reduce((best, lot) => ((frozen[key]?.[lot] ?? 0) > (frozen[key]?.[best] ?? 0) ? lot : best), rem[0])
    }
    setRlResult(runGreedyPolicy(pick, activeLots))
  }

  function runHeuristic(key: "fifo" | "spt" | "edd" | "cr") {
    setRuleKey(key)
    let pickFn: PickFn
    if (key === "fifo") pickFn = (rem) => pickFifo(rem, activeLots)
    else if (key === "spt") pickFn = pickSpt
    else if (key === "edd") pickFn = pickEdd
    else pickFn = pickCr

    const labelMap = { fifo: "FIFO", spt: "SPT", edd: "EDD", cr: "CR" }
    setHeuristicResult({ rule: labelMap[key], sim: runGreedyPolicy(pickFn, activeLots) })
  }

  function runGaSearch() {
    const search = runGa(activeLots, GA_SEED)
    setGaResult({ sim: runGreedyPolicy(followPermutation(search.bestPerm), activeLots), search })
  }

  function runSsoSearch() {
    const search = runSso(activeLots, SSO_SEED)
    setSsoResult({ sim: runGreedyPolicy(followPermutation(search.bestPerm), activeLots), search })
  }

  return (
    <VizFrame
      title="Mô Phỏng Q-learning & So Sánh Thuật Toán Điều Độ"
      honestyLabel="Mô phỏng tương tác giúp thấu hiểu Q-table, TD math và bùng nổ không gian trạng thái khi tăng số lượng lô"
      controls={
        <div className="flex flex-wrap items-center gap-2">
          {/* Selector for number of lots */}
          <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg border border-border">
            <span className="font-mono text-[11px] text-muted-foreground font-semibold px-1 flex items-center gap-1">
              <Layers className="h-3.5 w-3.5 text-signal-teal" /> Số lô:
            </span>
            {[2, 3, 4, 5].map((count) => (
              <Button
                key={count}
                size="sm"
                variant={lotCount === count ? "default" : "outline"}
                onClick={() => handleLotCountChange(count)}
                className="h-6 px-2 text-[11px] font-mono"
              >
                {count} Lô {count === 3 && "(Mặc định)"}
              </Button>
            ))}
          </div>

          <div className="h-4 w-[1px] bg-border mx-1 hidden sm:block" />

          {/* Mode Switch Tabs */}
          <Button size="sm" variant={activeTab === "train" ? "default" : "outline"} onClick={() => setActiveTab("train")}>
            Huấn luyện
          </Button>
          <Button
            size="sm"
            variant={activeTab === "inference" ? "default" : "outline"}
            onClick={() => setActiveTab("inference")}
          >
            Suy luận
          </Button>

          {activeTab === "train" && (
            <>
              <span className="ml-1 font-mono text-[11px] text-muted-foreground font-semibold">α:</span>
              {ALPHAS.map((a) => (
                <Button
                  key={a.key}
                  size="sm"
                  variant={a.key === alphaKey ? "default" : "outline"}
                  onClick={() => setAlphaKey(a.key)}
                  className="h-7 text-xs"
                >
                  {a.label}
                </Button>
              ))}
              <Button size="sm" variant="ghost" onClick={autoPlay} className="h-7 text-xs">
                <PlayCircle className="h-3.5 w-3.5" />
                Chạy {AUTOPLAY_EPISODES} episode tự động
              </Button>
            </>
          )}
          <Button size="sm" variant="ghost" className="ml-auto h-7 text-xs" onClick={resetAll}>
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại
          </Button>
        </div>
      }
      textSummary={
        activeTab === "train" ? (
          done ? (
            <span>
              Episode {episodeCount} vừa xong · Reward ={" "}
              <span className="font-mono text-foreground font-bold">{episodeReward.toFixed(1)}</span>. (Kịch bản: {lotCount} lô, {stateKeys.length} trạng thái).
            </span>
          ) : (
            <span>
              Kịch bản <span className="font-semibold text-foreground">{lotCount} Lô</span> ({stateKeys.length} trạng thái Q-table) · Máy rảnh:{" "}
              <span className="font-mono text-foreground font-semibold">{currentMachine}</span> (t=
              {machineFreeAt[currentMachine as MachineId]}) · Lô còn lại: {remaining.join(", ")} · Episode: {episodeCount}
            </span>
          )
        ) : (
          <span>Q-table ({lotCount} lô) đã huấn luyện {episodeCount} episode — chạy từng chiến lược để so sánh.</span>
        )
      }
    >
      {activeTab === "train" ? (
        <div className="flex flex-col gap-4">
          {/* Active Lot Parameter Summary Cards */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/80 bg-muted/20 p-2 font-mono text-[11px]">
            <span className="text-muted-foreground font-semibold">Danh sách {lotCount} lô mô phỏng:</span>
            {activeLotDefs.map((def) => (
              <div key={def.id} className={cn("px-2 py-0.5 rounded flex items-center gap-1.5 font-mono text-[10px]", def.color)}>
                <span className="font-bold">{def.id}</span>
                <span>(p={def.duration}, due={def.due})</span>
                {def.prio === "hot" && <span className="text-[9px] uppercase font-bold text-alert-coral">Hot</span>}
              </div>
            ))}
            <span className="ml-auto text-xs text-muted-foreground font-semibold">
              Kích thước Q-table: <strong className="text-signal-teal">{stateKeys.length} x {lotCount} = {stateKeys.length * lotCount} ô</strong>
            </span>
          </div>

          {/* Gantt: one row per machine */}
          <div className="flex flex-col gap-2">
            {MACHINES.map((m) => (
              <MachineGanttRow
                key={m}
                machine={m}
                freeAt={machineFreeAt[m]}
                blocks={assignments}
                totalDuration={totalDuration}
              />
            ))}
          </div>

          {done && (
            <div className="rounded-md border border-signal-teal/40 bg-signal-teal/10 px-3 py-2 font-mono text-[11px] text-foreground">
              🎉 Xong episode! M1 kết thúc t={machineFreeAt.M1}, M2 kết thúc t={machineFreeAt.M2} → Reward ={" "}
              {episodeReward.toFixed(1)}
            </div>
          )}

          {done && (
            <Button size="sm" variant="default" onClick={newEpisode} className="w-fit">
              <StepForward className="h-4 w-4" />
              Episode mới (giữ nguyên Q-table)
            </Button>
          )}

          {/* Decision panel: choose which lot goes to the requesting machine */}
          {!done && currentStateKey && (
            <div className="flex flex-col gap-2 rounded-md border border-signal-amber/40 bg-signal-amber/10 px-3 py-2">
              <span className="font-mono text-[11px] text-foreground">
                Máy <span className="font-semibold text-signal-amber">{currentMachine}</span> đang trống (t=
                {machineFreeAt[currentMachine as MachineId]}) — chọn lô để nạp:
              </span>
              <div className="flex flex-wrap gap-2">
                {remaining.map((lot) => {
                  const def = getLotDef(lot)
                  return (
                    <button
                      key={lot}
                      onClick={() => handleAction(lot)}
                      className="flex flex-col items-start gap-0.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-left font-mono text-[10px] transition hover:border-signal-amber/60"
                    >
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                        {lot}
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[9px] font-semibold",
                            def.prio === "hot" ? "bg-alert-coral/20 text-alert-coral" : "bg-muted text-muted-foreground"
                          )}
                        >
                          {def.prio === "hot" ? "Hot" : "Normal"}
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        proc={def.duration} · due={def.due} · CR=
                        {liveCr(lot, machineFreeAt[currentMachine as MachineId]).toFixed(2)}
                      </span>
                      <span className="text-signal-teal">Q={(qTable[currentStateKey]?.[lot] ?? 0).toFixed(2)}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Q-table — rows = state (lô còn lại @ máy đang chờ), columns = lô được chọn */}
          <div>
            <p className="mb-1 font-mono text-[11px] text-muted-foreground">
              Q-table Q(s, a): {lotCount} lô hàng, {stateKeys.length} trạng thái s = (lô còn lại, máy đang chờ), a = chọn lô nào để nạp:
            </p>
            <QTableView
              qTable={qTable}
              currentStateKey={currentStateKey}
              activeLots={activeLots}
              stateKeys={stateKeys}
            />
          </div>

          {/* Last transition math breakdown */}
          <div className="rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-[11px]">
            {lastTransition ? (
              <>
                <p className="font-semibold text-foreground">
                  Bước vừa qua: {`{${lastTransition.remaining.join(",")}}`} @ {lastTransition.machine} → chọn{" "}
                  {lastTransition.action} · R = {lastTransition.reward.toFixed(2)}{" "}
                  {lastTransition.terminal ? "(terminal — R = −(makespan + 2×tổng trễ))" : "(chưa xong, R = 0)"}
                </p>
                <p>
                  TD Target = R + γ·max Q(s') = {lastTransition.reward.toFixed(2)} +{" "}
                  {lastTransition.terminal ? "0 (không có s' tiếp theo)" : `${GAMMA}×${lastTransition.maxNext.toFixed(3)}`} ={" "}
                  {lastTransition.tdTarget.toFixed(3)}
                </p>
                <p>
                  TD Error = TD Target − Q_cũ = {lastTransition.tdTarget.toFixed(3)} − {lastTransition.qOld.toFixed(3)} ={" "}
                  {lastTransition.tdError.toFixed(3)}
                </p>
                <p className="text-signal-teal">
                  Q_mới = Q_cũ + α×TD Error = {lastTransition.qOld.toFixed(3)} + {alpha}×{lastTransition.tdError.toFixed(3)} ={" "}
                  {lastTransition.qNew.toFixed(3)}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">Chọn một lô để nạp vào máy đang chờ, xem phép tính TD cập nhật Q-value.</p>
            )}
          </div>

          {autoPlaySummary && (
            <div className="rounded-md border border-signal-amber/40 bg-signal-amber/10 px-3 py-2 font-mono text-[11px] text-foreground">
              Đã chạy {autoPlaySummary.episodes} episode tự động (ε-greedy): makespan trung bình giảm từ{" "}
              {autoPlaySummary.avgFirst.toFixed(2)} (5 episode đầu) xuống {autoPlaySummary.avgLast.toFixed(2)} (5
              episode cuối) — agent học được cách vừa cân bằng máy vừa tránh trễ lô Hot trong kịch bản {lotCount} lô.
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {episodeCount === 0 && (
            <div className="rounded-md border border-alert-coral/40 bg-alert-coral/10 px-3 py-2 font-mono text-[11px] text-foreground">
              Q-table ({lotCount} lô) chưa được huấn luyện — sang tab "Huấn luyện" và chạy vài episode (hoặc bấm auto-play) trước khi suy luận.
            </div>
          )}

          <div>
            <p className="mb-1 font-mono text-[11px] text-muted-foreground">Q-table hiện tại (chỉ xem, đóng băng để suy luận):</p>
            <QTableView
              qTable={qTable}
              currentStateKey={null}
              activeLots={activeLots}
              stateKeys={stateKeys}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="default" onClick={runRlInference}>
              <Sparkles className="h-4 w-4" />
              Chạy suy luận (RL)
            </Button>
            <span className="ml-2 font-mono text-[11px] text-muted-foreground">Heuristic:</span>
            {(["fifo", "spt", "edd", "cr"] as const).map((rule) => (
              <Button
                key={rule}
                size="sm"
                variant={rule === ruleKey ? "default" : "outline"}
                onClick={() => runHeuristic(rule)}
              >
                {rule.toUpperCase()}
              </Button>
            ))}
            <Button size="sm" variant="outline" onClick={runGaSearch}>
              <Dna className="h-4 w-4" />
              Chạy GA
            </Button>
            <Button size="sm" variant="outline" onClick={runSsoSearch}>
              <Zap className="h-4 w-4" />
              Chạy SSO
            </Button>
          </div>

          {(rlResult || heuristicResult || gaResult || ssoResult) && (
            <div className="overflow-auto rounded-md border border-border">
              <table className="w-full border-collapse font-mono text-[11px]">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="border border-border px-2 py-1 text-left text-muted-foreground">Chiến lược</th>
                    <th className="border border-border px-2 py-1 text-muted-foreground">Makespan</th>
                    <th className="border border-border px-2 py-1 text-muted-foreground">Tổng trễ</th>
                    <th className="border border-border px-2 py-1 text-muted-foreground">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {rlResult && (
                    <tr>
                      <td className="border border-border px-2 py-1 text-foreground">RL (Q-table)</td>
                      <td className="border border-border px-2 py-1 text-center">{rlResult.makespan.toFixed(1)}</td>
                      <td className="border border-border px-2 py-1 text-center">{rlResult.totalTardiness.toFixed(1)}</td>
                      <td className="border border-border px-2 py-1 text-center">{rlResult.score.toFixed(1)}</td>
                    </tr>
                  )}
                  {heuristicResult && (
                    <tr>
                      <td className="border border-border px-2 py-1 text-foreground">Heuristic ({heuristicResult.rule})</td>
                      <td className="border border-border px-2 py-1 text-center">{heuristicResult.sim.makespan.toFixed(1)}</td>
                      <td className="border border-border px-2 py-1 text-center">
                        {heuristicResult.sim.totalTardiness.toFixed(1)}
                      </td>
                      <td className="border border-border px-2 py-1 text-center">{heuristicResult.sim.score.toFixed(1)}</td>
                    </tr>
                  )}
                  {gaResult && (
                    <tr>
                      <td className="border border-border px-2 py-1 text-foreground">
                        GA (tìm thấy ở thế hệ {gaResult.search.foundAtStep})
                      </td>
                      <td className="border border-border px-2 py-1 text-center">{gaResult.sim.makespan.toFixed(1)}</td>
                      <td className="border border-border px-2 py-1 text-center">{gaResult.sim.totalTardiness.toFixed(1)}</td>
                      <td className="border border-border px-2 py-1 text-center">{gaResult.sim.score.toFixed(1)}</td>
                    </tr>
                  )}
                  {ssoResult && (
                    <tr>
                      <td className="border border-border px-2 py-1 text-foreground">
                        SSO (tìm thấy ở vòng lặp {ssoResult.search.foundAtStep})
                      </td>
                      <td className="border border-border px-2 py-1 text-center">{ssoResult.sim.makespan.toFixed(1)}</td>
                      <td className="border border-border px-2 py-1 text-center">{ssoResult.sim.totalTardiness.toFixed(1)}</td>
                      <td className="border border-border px-2 py-1 text-center">{ssoResult.sim.score.toFixed(1)}</td>
                    </tr>
                  )}
                  <tr className="bg-signal-teal/10">
                    <td className="border border-border px-2 py-1 font-semibold text-signal-teal">Tối ưu (tham chiếu)</td>
                    <td className="border border-border px-2 py-1 text-center">{optimalRef.makespan.toFixed(1)}</td>
                    <td className="border border-border px-2 py-1 text-center">{optimalRef.totalTardiness.toFixed(1)}</td>
                    <td className="border border-border px-2 py-1 text-center">{optimalRef.score.toFixed(1)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {rlResult && <StrategyResultCard label="RL (Q-table)" sim={rlResult} totalDuration={totalDuration} />}
            {heuristicResult && (
              <StrategyResultCard
                label={`Heuristic (${heuristicResult.rule})`}
                sim={heuristicResult.sim}
                totalDuration={totalDuration}
              />
            )}
            {gaResult && <StrategyResultCard label="GA" sim={gaResult.sim} totalDuration={totalDuration} />}
            {ssoResult && <StrategyResultCard label="SSO" sim={ssoResult.sim} totalDuration={totalDuration} />}
            <StrategyResultCard label="Tối ưu (tham chiếu)" sim={optimalRef} totalDuration={totalDuration} />
          </div>
        </div>
      )}
    </VizFrame>
  )
}
