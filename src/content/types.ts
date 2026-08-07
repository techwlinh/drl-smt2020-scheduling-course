/**
 * Content data model for the Deep RL for Scheduling course.
 *
 * Hierarchy: Part -> Chapter -> Module.
 * This registry is the SINGLE SOURCE OF TRUTH that drives the sidebar,
 * chapter galleries, routing, and prev/next navigation.
 */

/** The five interactive visualization keys. Must match the vizRegistry keys (T3.6). */
export type InteractiveKey =
  | "gridworld-agent"
  | "qvalue-heatmap"
  | "policy-reward-curves"
  | "scheduling-gantt"
  | "neural-net-viz"
  | "scheduling-models"
  | "scheduling-constraints"
  | "reentrant-flow"
  | "toolgroup-regions"
  | "dynamic-events"
  | "kpi-makespan"
  | "kpi-completion-time"
  | "kpi-tardiness"
  | "kpi-utilization"
  | "ga-scheduling"
  | "pso-scheduling"
  | "sso-scheduling"
  | "sa-scheduling"
  | "tabu-scheduling"
  | "rl-schedule-board"
  | "state-vector"
  | "state-layers"
  | "dispatch-action"
  | "action-levels"
  | "reward-weights"
  | "qt-penalty-curve"
  | "dense-sparse-reward"
  | "stochastic-outcomes"
  | "stochastic-machine"
  | "v-q-comparison"
  | "advantage-function"
  | "policy-distribution"
  | "qlearning-simulator"
  | "state-space-explosion"
  | "function-approximator"
  | "dqn-stability"
  | "basic-neuron"
  | "nn-training"
  | "actor-critic"
  | "td-gradient-descent"
  | "dqn-algorithm-masking"
  | "actor-critic-ppo-flow"
  | "ppo-clipping"

export type Difficulty = "beginner" | "intermediate" | "advanced"

export interface Part {
  id: string
  order: number
  title: string
  summary: string
}

export interface Chapter {
  id: string
  partId: string
  order: number
  title: string
  summary: string
  learningOutcomes: string[]
}

export interface Module {
  id: string
  chapterId: string
  order: number
  title: string
  blurb: string
  difficulty: Difficulty
  estMinutes: number
  /** Path relative to src/content/modules, e.g. "part1/ch1-1/m1-what-is-scheduling.mdx" */
  mdxPath: string
  /** Interactive visualizations embedded in this module. */
  interactiveKeys: InteractiveKey[]
  /** Module ids that should be studied before this one. */
  prerequisites: string[]
}

export interface CourseRegistry {
  parts: Part[]
  chapters: Chapter[]
  modules: Module[]
}
