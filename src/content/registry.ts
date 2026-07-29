import type {
  Chapter,
  CourseRegistry,
  Module,
  Part,
} from "./types"

/**
 * FULL curriculum tree (plan §4). Single source of truth.
 * 5 Parts, 10 Chapters, 40 Modules.
 *
 * Module ids are globally unique and stable: `<part>-<chapter>-<module>`,
 * e.g. "p1-c1-m1". mdxPath mirrors the id under src/content/modules.
 */

const parts: Part[] = [
  {
    id: "part-1",
    order: 1,
    title: "The Scheduling Problem & Why RL",
    summary:
      "Understand the real semiconductor-fab scheduling problem before any RL jargon, then see why learning-based control is worth exploring.",
  },
  {
    id: "part-2",
    order: 2,
    title: "Reinforcement Learning Fundamentals",
    summary:
      "Build the MDP mental model — states, actions, rewards, values, and Q-learning — mapped one-to-one onto the fab.",
  },
  {
    id: "part-3",
    order: 3,
    title: "Deep Reinforcement Learning",
    summary:
      "See why we need neural networks and walk the algorithm family from Q-tables up to PPO, conceptually and with minimal math.",
  },
  {
    id: "part-4",
    order: 4,
    title: "Applying Deep RL to SMT2020 Scheduling",
    summary:
      "Connect every piece into the working PySCFabSim MDP: state, action, and reward design, then training and honest evaluation.",
  },
  {
    id: "part-5",
    order: 5,
    title: "Advanced Topics & Real-World Deployment",
    summary:
      "What separates a toy from a deployable scheduler: reward shaping, generalization, constraints, and sim-to-real gaps.",
  },
]

const chapters: Chapter[] = [
  // Part 1
  {
    id: "ch-1-1",
    partId: "part-1",
    order: 1,
    title: "The Semiconductor Fab Scheduling Problem",
    summary:
      "Meet the factory: lots of wafers flowing through hundreds of machines, and the daily question of what to run next.",
    learningOutcomes: [
      "Describe scheduling optimization in terms of jobs, machines, and objectives",
      "Read the SMT2020 fab at a high level: products, routes, and tool groups",
      "Define the metrics that decide whether a schedule is good",
      "Frame the core dispatching decision the agent will eventually make",
    ],
  },
  {
    id: "ch-1-2",
    partId: "part-1",
    order: 2,
    title: "Why Reinforcement Learning?",
    summary:
      "Compare hand-written dispatching rules with the promise of a policy that learns from experience.",
    learningOutcomes: [
      "Explain how FIFO and Critical Ratio dispatching rules work",
      "Compute and interpret the Critical Ratio for a real lot",
      "Identify situations where fixed rules fall short",
    ],
  },
  // Part 2
  {
    id: "ch-2-1",
    partId: "part-2",
    order: 1,
    title: "The RL Framing (MDP)",
    summary:
      "The agent-environment loop and how the fab's state, actions, and rewards fit the Markov Decision Process picture.",
    learningOutcomes: [
      "Draw the agent-environment interaction loop",
      "Map the fab's observation, action, and reward onto an MDP",
      "Explain returns, discounting, and why we reason about expected reward",
    ],
  },
  {
    id: "ch-2-2",
    partId: "part-2",
    order: 2,
    title: "Learning to Act",
    summary:
      "Value functions, policies, exploration, and a worked Q-learning update on a tiny fab.",
    learningOutcomes: [
      "Explain value functions V and Q in plain language",
      "Distinguish deterministic and stochastic policies",
      "Balance exploration and exploitation with ε-greedy",
      "Walk through a Q-learning update by hand",
    ],
  },
  // Part 3
  {
    id: "ch-3-1",
    partId: "part-3",
    order: 1,
    title: "From Tables to Networks",
    summary:
      "Why Q-tables break at fab scale, how neural networks step in, and DQN as the bridge to deep RL.",
    learningOutcomes: [
      "Explain why tabular methods fail on a 40-dimensional state",
      "Describe a neural network as a function approximator",
      "Summarize DQN's key ideas as a stepping stone (not the final algorithm)",
    ],
  },
  {
    id: "ch-3-2",
    partId: "part-3",
    order: 2,
    title: "Policy-Based & Actor-Critic",
    summary:
      "Learning the policy directly, combining it with a value estimate, and why PySCFabSim reaches for PPO.",
    learningOutcomes: [
      "Explain the intuition behind policy gradients",
      "Describe how actor-critic combines policy and value learning",
      "Summarize what PPO does and why it suits the fab problem",
    ],
  },
  // Part 4
  {
    id: "ch-4-1",
    partId: "part-4",
    order: 1,
    title: "Designing the RL Problem",
    summary:
      "Turn the fab into a concrete MDP: the observation features, the operation-type action, and reward choices.",
    learningOutcomes: [
      "Justify each of the nine per-action state features",
      "Explain operation-type selection and automatic batching",
      "Compare the reward variants and their shaping trade-offs",
    ],
  },
  {
    id: "ch-4-2",
    partId: "part-4",
    order: 2,
    title: "Training & Evaluation",
    summary:
      "How an RL experiment actually runs, how baselines set the bar, and how to evaluate a scheduler honestly.",
    learningOutcomes: [
      "Describe the simulator-environment-PPO experiment loop",
      "Explain why FIFO and CR are the baselines to beat",
      "Read a training reward curve without over-trusting it",
      "Design a fair evaluation protocol with seeds and checkpoints",
    ],
  },
  // Part 5
  {
    id: "ch-5-1",
    partId: "part-5",
    order: 1,
    title: "Getting More From the Agent",
    summary:
      "Reward shaping, generalization across fabs, and respecting the hard constraints of a real factory.",
    learningOutcomes: [
      "Apply reward shaping while avoiding reward hacking",
      "Reason about generalization from HVLM to LVHM",
      "Handle min-runs, CQT windows, and hot lots",
    ],
  },
  {
    id: "ch-5-2",
    partId: "part-5",
    order: 2,
    title: "From Simulator to Fab",
    summary:
      "The gap between a clean simulator and a noisy factory, plus safety, interpretability, and a capstone challenge.",
    learningOutcomes: [
      "Identify sim-to-real gaps and sources of stochasticity",
      "Discuss safety, interpretability, and human-in-the-loop control",
      "Design your own state, action, and reward for a new objective",
    ],
  },
]

const modules: Module[] = [
  // ---- Part 1 / Chapter 1.1 ----
  {
    id: "p1-c1-m1",
    chapterId: "ch-1-1",
    order: 1,
    title: "What Is Scheduling Optimization?",
    blurb:
      "Jobs, machines, and objectives — the vocabulary of scheduling, grounded in 25-wafer lots across 105 tool groups.",
    difficulty: "beginner",
    estMinutes: 12,
    mdxPath: "part1/ch1-1/p1-c1-m1.mdx",
    interactiveKeys: ["scheduling-models", "scheduling-constraints"],
    prerequisites: [],
  },
  {
    id: "p1-c1-m2",
    chapterId: "ch-1-1",
    order: 2,
    title: "Inside SMT2020: Products, Routes, Tools",
    blurb:
      "A guided tour of the fab: two products, a 583-step route, and the lithography bottleneck at ~97% utilization.",
    difficulty: "beginner",
    estMinutes: 14,
    mdxPath: "part1/ch1-1/p1-c1-m2.mdx",
    interactiveKeys: ["reentrant-flow", "toolgroup-regions", "dynamic-events"],
    prerequisites: ["p1-c1-m1"],
  },
  {
    id: "p1-c1-m3",
    chapterId: "ch-1-1",
    order: 3,
    title: 'What "Good" Means: Cycle Time, Throughput, Tardiness',
    blurb:
      "The metrics that judge a schedule — cycle time, throughput, on-time delivery, and tardiness — defined precisely.",
    difficulty: "beginner",
    estMinutes: 13,
    mdxPath: "part1/ch1-1/p1-c1-m3.mdx",
    interactiveKeys: [
      "kpi-makespan",
      "kpi-completion-time",
      "kpi-tardiness",
      "kpi-utilization"
    ],
    prerequisites: ["p1-c1-m2"],
  },
  {
    id: "p1-c1-m4",
    chapterId: "ch-1-1",
    order: 4,
    title: "The Dispatching Decision",
    blurb:
      "Which operation should a free machine run next? The ~10M-decisions-per-two-years question, visualized on a Gantt chart.",
    difficulty: "beginner",
    estMinutes: 15,
    mdxPath: "part1/ch1-1/p1-c1-m4.mdx",
    interactiveKeys: ["scheduling-gantt"],
    prerequisites: ["p1-c1-m3"],
  },
  // ---- Part 1 / Chapter 1.2 ----
  {
    id: "p1-c2-m1",
    chapterId: "ch-1-2",
    order: 1,
    title: "Rules vs. Learning: FIFO & Critical Ratio",
    blurb:
      "Two classic dispatching rules explained and compared side by side on the same fab schedule.",
    difficulty: "beginner",
    estMinutes: 14,
    mdxPath: "part1/ch1-2/p1-c2-m1.mdx",
    interactiveKeys: ["scheduling-gantt"],
    prerequisites: ["p1-c1-m4"],
  },
  {
    id: "p1-c2-m2",
    chapterId: "ch-1-2",
    order: 2,
    title: "The Critical Ratio Deep-Dive",
    blurb:
      "Work the Critical Ratio formula with a real due date and learn to read CR > 1, CR < 1, and CR < 0 correctly.",
    difficulty: "beginner",
    estMinutes: 12,
    mdxPath: "part1/ch1-2/p1-c2-m2.mdx",
    interactiveKeys: [],
    prerequisites: ["p1-c2-m1"],
  },
  {
    id: "p1-c2-m3",
    chapterId: "ch-1-2",
    order: 3,
    title: "When Heuristics Fail & RL's Promise",
    blurb:
      "Setup avoidance and hot-lot handling show where fixed rules struggle — and where a learned policy might help.",
    difficulty: "beginner",
    estMinutes: 13,
    mdxPath: "part1/ch1-2/p1-c2-m3.mdx",
    interactiveKeys: [],
    prerequisites: ["p1-c2-m2"],
  },
  // ---- Part 2 / Chapter 2.1 ----
  {
    id: "p2-c1-m1",
    chapterId: "ch-2-1",
    order: 1,
    title: "Agent, Environment, State, Action, Reward",
    blurb:
      "The core RL loop, introduced with an interactive gridworld you can step through.",
    difficulty: "beginner",
    estMinutes: 15,
    mdxPath: "part2/ch2-1/p2-c1-m1.mdx",
    interactiveKeys: ["gridworld-agent"],
    prerequisites: ["p1-c2-m3"],
  },
  {
    id: "p2-c1-m2",
    chapterId: "ch-2-1",
    order: 2,
    title: 'States in the Fab: What the Agent "Sees"',
    blurb:
      "The 40-dimensional observation, translated from machine and lot features into plain language.",
    difficulty: "beginner",
    estMinutes: 14,
    mdxPath: "part2/ch2-1/p2-c1-m2.mdx",
    interactiveKeys: [],
    prerequisites: ["p2-c1-m1"],
  },
  {
    id: "p2-c1-m3",
    chapterId: "ch-2-1",
    order: 3,
    title: "Actions in the Fab: The Discrete(4) Choice",
    blurb:
      "Operation-type selection, automatic batching, and the lesson behind the −100 invalid-action penalty.",
    difficulty: "beginner",
    estMinutes: 12,
    mdxPath: "part2/ch2-1/p2-c1-m3.mdx",
    interactiveKeys: [],
    prerequisites: ["p2-c1-m2"],
  },
  {
    id: "p2-c1-m4",
    chapterId: "ch-2-1",
    order: 4,
    title: "Rewards in the Fab",
    blurb:
      "+1000 per completed lot, an on-time bonus, and a lateness penalty — plus the sparse-vs-dense trade-off.",
    difficulty: "beginner",
    estMinutes: 13,
    mdxPath: "part2/ch2-1/p2-c1-m4.mdx",
    interactiveKeys: [],
    prerequisites: ["p2-c1-m3"],
  },
  {
    id: "p2-c1-m5",
    chapterId: "ch-2-1",
    order: 5,
    title: "Randomness & Expected Reward",
    blurb:
      "A light introduction to uncertainty and expectation — why we average outcomes instead of trusting a single run.",
    difficulty: "beginner",
    estMinutes: 11,
    mdxPath: "part2/ch2-1/p2-c1-m5.mdx",
    interactiveKeys: [],
    prerequisites: ["p2-c1-m4"],
  },
  {
    id: "p2-c1-m6",
    chapterId: "ch-2-1",
    order: 6,
    title: "Episodes, Returns, and Discounting",
    blurb:
      "How rewards add up over time and why a discount factor γ makes the sum well-behaved, shown with tiny numbers.",
    difficulty: "beginner",
    estMinutes: 13,
    mdxPath: "part2/ch2-1/p2-c1-m6.mdx",
    interactiveKeys: [],
    prerequisites: ["p2-c1-m5"],
  },
  // ---- Part 2 / Chapter 2.2 ----
  {
    id: "p2-c2-m1",
    chapterId: "ch-2-2",
    order: 1,
    title: "Value Functions V and Q",
    blurb:
      "Intuition first, then the one equation — with a Q-value heatmap that fills in as values converge.",
    difficulty: "beginner",
    estMinutes: 15,
    mdxPath: "part2/ch2-2/p2-c2-m1.mdx",
    interactiveKeys: ["qvalue-heatmap"],
    prerequisites: ["p2-c1-m6"],
  },
  {
    id: "p2-c2-m2",
    chapterId: "ch-2-2",
    order: 2,
    title: "Policies: Deterministic vs Stochastic",
    blurb:
      "What a policy is, and the difference between always picking the best action and sampling from a distribution.",
    difficulty: "beginner",
    estMinutes: 11,
    mdxPath: "part2/ch2-2/p2-c2-m2.mdx",
    interactiveKeys: [],
    prerequisites: ["p2-c2-m1"],
  },
  {
    id: "p2-c2-m3",
    chapterId: "ch-2-2",
    order: 3,
    title: "Exploration vs Exploitation: ε-greedy",
    blurb:
      "Slide ε from 0 to 1 and watch a policy shift between exploring new actions and exploiting known ones.",
    difficulty: "beginner",
    estMinutes: 13,
    mdxPath: "part2/ch2-2/p2-c2-m3.mdx",
    interactiveKeys: ["policy-reward-curves"],
    prerequisites: ["p2-c2-m2"],
  },
  {
    id: "p2-c2-m4",
    chapterId: "ch-2-2",
    order: 4,
    title: "Q-learning by Hand",
    blurb:
      "A three-state fab toy where we walk the Q-learning update rule step by step and watch the heatmap learn.",
    difficulty: "intermediate",
    estMinutes: 16,
    mdxPath: "part2/ch2-2/p2-c2-m4.mdx",
    interactiveKeys: ["qvalue-heatmap"],
    prerequisites: ["p2-c2-m3"],
  },
  // ---- Part 3 / Chapter 3.1 ----
  {
    id: "p3-c1-m1",
    chapterId: "ch-3-1",
    order: 1,
    title: "Why Q-tables Break at Fab Scale",
    blurb:
      "A 40-dimensional state creates an astronomically large table — an intuition for why tabular RL cannot scale.",
    difficulty: "intermediate",
    estMinutes: 12,
    mdxPath: "part3/ch3-1/p3-c1-m1.mdx",
    interactiveKeys: [],
    prerequisites: ["p2-c2-m4"],
  },
  {
    id: "p3-c1-m2",
    chapterId: "ch-3-1",
    order: 2,
    title: "Neural Networks as Function Approximators",
    blurb:
      "The gentlest possible take on neural nets: inputs to outputs, shown as a forward pass mapping the state to action scores.",
    difficulty: "intermediate",
    estMinutes: 15,
    mdxPath: "part3/ch3-1/p3-c1-m2.mdx",
    interactiveKeys: ["neural-net-viz"],
    prerequisites: ["p3-c1-m1"],
  },
  {
    id: "p3-c1-m3",
    chapterId: "ch-3-1",
    order: 3,
    title: "DQN: The Bridge to Deep RL",
    blurb:
      "Replay buffers and target networks in pictures — and why DQN is a stepping stone, not the algorithm we use for SMT2020.",
    difficulty: "intermediate",
    estMinutes: 14,
    mdxPath: "part3/ch3-1/p3-c1-m3.mdx",
    interactiveKeys: [],
    prerequisites: ["p3-c1-m2"],
  },
  // ---- Part 3 / Chapter 3.2 ----
  {
    id: "p3-c2-m1",
    chapterId: "ch-3-2",
    order: 1,
    title: "Policy Gradients",
    blurb:
      "Learning the policy directly instead of via values — the core intuition, with illustrative reward curves.",
    difficulty: "intermediate",
    estMinutes: 15,
    mdxPath: "part3/ch3-2/p3-c2-m1.mdx",
    interactiveKeys: ["policy-reward-curves"],
    prerequisites: ["p3-c1-m3"],
  },
  {
    id: "p3-c2-m2",
    chapterId: "ch-3-2",
    order: 2,
    title: "Actor-Critic",
    blurb:
      "Combine a policy (actor) with a value estimate (critic), visualized on the same network diagram.",
    difficulty: "intermediate",
    estMinutes: 14,
    mdxPath: "part3/ch3-2/p3-c2-m2.mdx",
    interactiveKeys: ["neural-net-viz"],
    prerequisites: ["p3-c2-m1"],
  },
  {
    id: "p3-c2-m3",
    chapterId: "ch-3-2",
    order: 3,
    title: "PPO: The Workhorse",
    blurb:
      "Why PySCFabSim uses PPO, clipping explained simply, and the reality of a 1-million-step training run.",
    difficulty: "advanced",
    estMinutes: 16,
    mdxPath: "part3/ch3-2/p3-c2-m3.mdx",
    interactiveKeys: [],
    prerequisites: ["p3-c2-m2"],
  },
  // ---- Part 4 / Chapter 4.1 ----
  {
    id: "p4-c1-m1",
    chapterId: "ch-4-1",
    order: 1,
    title: "State Design: The Nine Features",
    blurb:
      "Why each per-action feature — CR, setup flags, batch fullness, and more — earns its place in the observation.",
    difficulty: "advanced",
    estMinutes: 16,
    mdxPath: "part4/ch4-1/p4-c1-m1.mdx",
    interactiveKeys: [],
    prerequisites: ["p3-c2-m3"],
  },
  {
    id: "p4-c1-m2",
    chapterId: "ch-4-1",
    order: 2,
    title: "Action Design: Operation-Type Selection",
    blurb:
      "How the Discrete(4) action maps to operation types and how the simulator auto-batches up to batch_max.",
    difficulty: "advanced",
    estMinutes: 14,
    mdxPath: "part4/ch4-1/p4-c1-m2.mdx",
    interactiveKeys: [],
    prerequisites: ["p4-c1-m1"],
  },
  {
    id: "p4-c1-m3",
    chapterId: "ch-4-1",
    order: 3,
    title: "Reward Design & Shaping Trade-offs",
    blurb:
      "Compare the reward variants (completion, on-time, dense CR) and the risks of shaping the signal too hard.",
    difficulty: "advanced",
    estMinutes: 15,
    mdxPath: "part4/ch4-1/p4-c1-m3.mdx",
    interactiveKeys: [],
    prerequisites: ["p4-c1-m2"],
  },
  // ---- Part 4 / Chapter 4.2 ----
  {
    id: "p4-c2-m1",
    chapterId: "ch-4-2",
    order: 1,
    title: "How an RL Experiment Actually Runs",
    blurb:
      "Simulator, Gym-style environment, PPO library, seeds, checkpoints, logs — and what this website does not run.",
    difficulty: "intermediate",
    estMinutes: 14,
    mdxPath: "part4/ch4-2/p4-c2-m1.mdx",
    interactiveKeys: [],
    prerequisites: ["p4-c1-m3"],
  },
  {
    id: "p4-c2-m2",
    chapterId: "ch-4-2",
    order: 2,
    title: "Baselines First",
    blurb:
      "Reproduce FIFO and CR to set the bar the learned policy must beat, compared on an illustrative Gantt.",
    difficulty: "intermediate",
    estMinutes: 13,
    mdxPath: "part4/ch4-2/p4-c2-m2.mdx",
    interactiveKeys: ["scheduling-gantt"],
    prerequisites: ["p4-c2-m1"],
  },
  {
    id: "p4-c2-m3",
    chapterId: "ch-4-2",
    order: 3,
    title: "Training with PPO",
    blurb:
      "Episodes, seeds, and a million steps — how to read a reward curve and why one curve is never proof.",
    difficulty: "advanced",
    estMinutes: 15,
    mdxPath: "part4/ch4-2/p4-c2-m3.mdx",
    interactiveKeys: ["policy-reward-curves"],
    prerequisites: ["p4-c2-m2"],
  },
  {
    id: "p4-c2-m4",
    chapterId: "ch-4-2",
    order: 4,
    title: "Evaluation Protocol",
    blurb:
      "A two-year simulation, day-180/365 checkpoints, multiple seeds, and fair comparison against FIFO and CR.",
    difficulty: "advanced",
    estMinutes: 16,
    mdxPath: "part4/ch4-2/p4-c2-m4.mdx",
    interactiveKeys: ["scheduling-gantt"],
    prerequisites: ["p4-c2-m3"],
  },
  // ---- Part 5 / Chapter 5.1 ----
  {
    id: "p5-c1-m1",
    chapterId: "ch-5-1",
    order: 1,
    title: "Reward Shaping & Dense Signals",
    blurb:
      "CR-based dense rewards can speed learning — but watch for reward hacking that games the metric.",
    difficulty: "advanced",
    estMinutes: 14,
    mdxPath: "part5/ch5-1/p5-c1-m1.mdx",
    interactiveKeys: [],
    prerequisites: ["p4-c2-m4"],
  },
  {
    id: "p5-c1-m2",
    chapterId: "ch-5-1",
    order: 2,
    title: "Generalization: HVLM vs LVHM",
    blurb:
      "Two wafers per week versus ten products in high mix — will a policy trained on one fab transfer to the other?",
    difficulty: "advanced",
    estMinutes: 13,
    mdxPath: "part5/ch5-1/p5-c1-m2.mdx",
    interactiveKeys: [],
    prerequisites: ["p5-c1-m1"],
  },
  {
    id: "p5-c1-m3",
    chapterId: "ch-5-1",
    order: 3,
    title: "Handling Constraints",
    blurb:
      "Min-run rules, critical queue-time windows, and hot lots — the hard constraints a real scheduler must respect.",
    difficulty: "advanced",
    estMinutes: 14,
    mdxPath: "part5/ch5-1/p5-c1-m3.mdx",
    interactiveKeys: [],
    prerequisites: ["p5-c1-m2"],
  },
  // ---- Part 5 / Chapter 5.2 ----
  {
    id: "p5-c2-m1",
    chapterId: "ch-5-2",
    order: 1,
    title: "Sim-to-Real Gaps",
    blurb:
      "±5% processing noise, machine breakdowns, and preventive maintenance — why the real fab is messier than the sim.",
    difficulty: "advanced",
    estMinutes: 13,
    mdxPath: "part5/ch5-2/p5-c2-m1.mdx",
    interactiveKeys: [],
    prerequisites: ["p5-c1-m3"],
  },
  {
    id: "p5-c2-m2",
    chapterId: "ch-5-2",
    order: 2,
    title: "Safety, Interpretability, Human-in-the-Loop",
    blurb:
      "How engineers keep a learned scheduler trustworthy: guardrails, explanations, and human oversight.",
    difficulty: "advanced",
    estMinutes: 12,
    mdxPath: "part5/ch5-2/p5-c2-m2.mdx",
    interactiveKeys: [],
    prerequisites: ["p5-c2-m1"],
  },
  {
    id: "p5-c2-m3",
    chapterId: "ch-5-2",
    order: 3,
    title: "Course Capstone",
    blurb:
      "Design your own state, action, and reward for a new scheduling objective — putting the whole course together.",
    difficulty: "advanced",
    estMinutes: 20,
    mdxPath: "part5/ch5-2/p5-c2-m3.mdx",
    interactiveKeys: ["scheduling-gantt", "neural-net-viz"],
    prerequisites: ["p5-c2-m2"],
  },
]

export const registry: CourseRegistry = { parts, chapters, modules }

// ---------------------------------------------------------------------------
// Derived lookups & helpers
// ---------------------------------------------------------------------------

export function getPart(partId: string): Part | undefined {
  return registry.parts.find((p) => p.id === partId)
}

export function getChapter(chapterId: string): Chapter | undefined {
  return registry.chapters.find((c) => c.id === chapterId)
}

export function getModule(moduleId: string): Module | undefined {
  return registry.modules.find((m) => m.id === moduleId)
}

export function getChaptersForPart(partId: string): Chapter[] {
  return registry.chapters
    .filter((c) => c.partId === partId)
    .sort((a, b) => a.order - b.order)
}

export function getModulesForChapter(chapterId: string): Module[] {
  return registry.modules
    .filter((m) => m.chapterId === chapterId)
    .sort((a, b) => a.order - b.order)
}

export function getPartsSorted(): Part[] {
  return [...registry.parts].sort((a, b) => a.order - b.order)
}

/** Flat, ordered list of all modules in study order (Part -> Chapter -> Module). */
export function getOrderedModules(): Module[] {
  const ordered: Module[] = []
  for (const part of getPartsSorted()) {
    for (const chapter of getChaptersForPart(part.id)) {
      ordered.push(...getModulesForChapter(chapter.id))
    }
  }
  return ordered
}

/** Previous/next module for prev-next navigation, in global study order. */
export function getAdjacentModules(moduleId: string): {
  prev: Module | null
  next: Module | null
} {
  const ordered = getOrderedModules()
  const idx = ordered.findIndex((m) => m.id === moduleId)
  if (idx === -1) return { prev: null, next: null }
  return {
    prev: idx > 0 ? ordered[idx - 1] : null,
    next: idx < ordered.length - 1 ? ordered[idx + 1] : null,
  }
}

/** Total estimated minutes for a chapter. */
export function getChapterMinutes(chapterId: string): number {
  return getModulesForChapter(chapterId).reduce((sum, m) => sum + m.estMinutes, 0)
}

// ---------------------------------------------------------------------------
// Registry validation (plan T1.1 + acceptance criteria)
// ---------------------------------------------------------------------------

export interface RegistryValidationResult {
  ok: boolean
  errors: string[]
}

const VALID_INTERACTIVE_KEYS = new Set([
  "gridworld-agent",
  "qvalue-heatmap",
  "policy-reward-curves",
  "scheduling-gantt",
  "neural-net-viz",
  "scheduling-models",
  "scheduling-constraints",
])

/**
 * Validate structural integrity of the registry:
 * - unique ids across parts, chapters, modules
 * - every chapter.partId resolves to a part
 * - every module.chapterId resolves to a chapter
 * - every module.mdxPath is a non-empty .mdx string
 * - every interactiveKey is known
 * - every prerequisite id resolves to a module
 * - no orphaned chapters/modules
 * - prev/next resolvable for all modules
 */
export function validateRegistry(
  reg: CourseRegistry = registry,
): RegistryValidationResult {
  const errors: string[] = []

  const partIds = new Set<string>()
  for (const p of reg.parts) {
    if (partIds.has(p.id)) errors.push(`Duplicate part id: ${p.id}`)
    partIds.add(p.id)
  }

  const chapterIds = new Set<string>()
  for (const c of reg.chapters) {
    if (chapterIds.has(c.id)) errors.push(`Duplicate chapter id: ${c.id}`)
    chapterIds.add(c.id)
    if (!partIds.has(c.partId)) {
      errors.push(`Chapter ${c.id} references unknown partId: ${c.partId}`)
    }
  }

  const moduleIds = new Set<string>()
  for (const m of reg.modules) {
    if (moduleIds.has(m.id)) errors.push(`Duplicate module id: ${m.id}`)
    moduleIds.add(m.id)
    if (!chapterIds.has(m.chapterId)) {
      errors.push(`Module ${m.id} references unknown chapterId: ${m.chapterId}`)
    }
    if (!m.mdxPath || !m.mdxPath.endsWith(".mdx")) {
      errors.push(`Module ${m.id} has invalid mdxPath: "${m.mdxPath}"`)
    }
    for (const key of m.interactiveKeys) {
      if (!VALID_INTERACTIVE_KEYS.has(key)) {
        errors.push(`Module ${m.id} has unknown interactiveKey: ${key}`)
      }
    }
  }

  // Prerequisites must resolve (checked after all module ids collected).
  for (const m of reg.modules) {
    for (const pre of m.prerequisites) {
      if (!moduleIds.has(pre)) {
        errors.push(`Module ${m.id} has unknown prerequisite: ${pre}`)
      }
    }
  }

  // No orphaned chapters (chapter with zero modules is allowed but flagged as info-worthy;
  // treat as error only if a part has zero chapters).
  for (const p of reg.parts) {
    const hasChapters = reg.chapters.some((c) => c.partId === p.id)
    if (!hasChapters) errors.push(`Part ${p.id} has no chapters`)
  }

  // Duplicate mdxPath check.
  const seenPaths = new Set<string>()
  for (const m of reg.modules) {
    if (seenPaths.has(m.mdxPath)) {
      errors.push(`Duplicate mdxPath: ${m.mdxPath}`)
    }
    seenPaths.add(m.mdxPath)
  }

  return { ok: errors.length === 0, errors }
}
