import { lazy, type ComponentType, type LazyExoticComponent } from "react"
import type { InteractiveKey } from "@/content/types"

/**
 * Maps an InteractiveKey to a LAZY-loaded visualization component so each viz
 * (and its Canvas/Recharts/visx deps) is code-split into its own chunk and only
 * downloaded when a module that uses it is opened.
 *
 * MDX embeds a viz with <Interactive id="scheduling-gantt" ... /> and the
 * Interactive component resolves it here, forwarding any extra props.
 */
type LazyViz = LazyExoticComponent<ComponentType<Record<string, unknown>>>

export const vizRegistry: Record<InteractiveKey, LazyViz> = {
  "gridworld-agent": lazy(() =>
    import("@/components/viz/GridworldAgent").then((m) => ({ default: m.GridworldAgent }))
  ),
  "qvalue-heatmap": lazy(() =>
    import("@/components/viz/QvalueHeatmap").then((m) => ({ default: m.QvalueHeatmap }))
  ),
  "v-q-comparison": lazy(() =>
    import("@/components/viz/VQComparisonViz").then((m) => ({ default: m.VQComparisonViz }))
  ),
  "advantage-function": lazy(() =>
    import("@/components/viz/AdvantageFunctionViz").then((m) => ({ default: m.AdvantageFunctionViz }))
  ),
  "policy-distribution": lazy(() =>
    import("@/components/viz/PolicyDistributionViz").then((m) => ({ default: m.PolicyDistributionViz }))
  ),
  "qlearning-simulator": lazy(() =>
    import("@/components/viz/QLearningSimulatorViz").then((m) => ({ default: m.QLearningSimulatorViz }))
  ),
  "state-space-explosion": lazy(() =>
    import("@/components/viz/StateSpaceExplosionViz").then((m) => ({ default: m.StateSpaceExplosionViz }))
  ),
  "function-approximator": lazy(() =>
    import("@/components/viz/FunctionApproximatorViz").then((m) => ({ default: m.FunctionApproximatorViz }))
  ),
  "dqn-stability": lazy(() =>
    import("@/components/viz/DqnStabilityViz").then((m) => ({ default: m.DqnStabilityViz }))
  ),
  "basic-neuron": lazy(() =>
    import("@/components/viz/BasicNeuronViz").then((m) => ({ default: m.BasicNeuronViz }))
  ),
  "nn-training": lazy(() =>
    import("@/components/viz/NeuralNetTrainingViz").then((m) => ({ default: m.NeuralNetTrainingViz }))
  ),
  "policy-reward-curves": lazy(() =>
    import("@/components/viz/PolicyRewardCurves").then((m) => ({ default: m.PolicyRewardCurves }))
  ),
  "scheduling-gantt": lazy(() =>
    import("@/components/viz/SchedulingGantt").then((m) => ({ default: m.SchedulingGantt }))
  ),
  "neural-net-viz": lazy(() =>
    import("@/components/viz/NeuralNetViz").then((m) => ({ default: m.NeuralNetViz }))
  ),
  "scheduling-models": lazy(() =>
    import("@/components/viz/SchedulingModelsViz").then((m) => ({ default: m.SchedulingModelsViz }))
  ),
  "scheduling-constraints": lazy(() =>
    import("@/components/viz/SchedulingConstraintsViz").then((m) => ({ default: m.SchedulingConstraintsViz }))
  ),
  "reentrant-flow": lazy(() =>
    import("@/components/viz/ReentrantFlowViz").then((m) => ({ default: m.ReentrantFlowViz }))
  ),
  "toolgroup-regions": lazy(() =>
    import("@/components/viz/ToolGroupRegionViz").then((m) => ({ default: m.ToolGroupRegionViz }))
  ),
  "dynamic-events": lazy(() =>
    import("@/components/viz/DynamicEventsViz").then((m) => ({ default: m.DynamicEventsViz }))
  ),
  "kpi-makespan": lazy(() =>
    import("@/components/viz/KpiMakespanViz").then((m) => ({ default: m.KpiMakespanViz }))
  ),
  "kpi-completion-time": lazy(() =>
    import("@/components/viz/KpiWeightedCompletionViz").then((m) => ({ default: m.KpiWeightedCompletionViz }))
  ),
  "kpi-tardiness": lazy(() =>
    import("@/components/viz/KpiTardinessViz").then((m) => ({ default: m.KpiTardinessViz }))
  ),
  "kpi-utilization": lazy(() =>
    import("@/components/viz/KpiUtilizationViz").then((m) => ({ default: m.KpiUtilizationViz }))
  ),
  "ga-scheduling": lazy(() =>
    import("@/components/viz/GaSchedulingViz").then((m) => ({ default: m.GaSchedulingViz }))
  ),
  "pso-scheduling": lazy(() =>
    import("@/components/viz/PsoSchedulingViz").then((m) => ({ default: m.PsoSchedulingViz }))
  ),
  "sso-scheduling": lazy(() =>
    import("@/components/viz/SsoSchedulingViz").then((m) => ({ default: m.SsoSchedulingViz }))
  ),
  "sa-scheduling": lazy(() =>
    import("@/components/viz/SaSchedulingViz").then((m) => ({ default: m.SaSchedulingViz }))
  ),
  "tabu-scheduling": lazy(() =>
    import("@/components/viz/TabuSchedulingViz").then((m) => ({ default: m.TabuSchedulingViz }))
  ),
  "rl-schedule-board": lazy(() =>
    import("@/components/viz/RlScheduleBoardViz").then((m) => ({ default: m.RlScheduleBoardViz }))
  ),
  "state-vector": lazy(() =>
    import("@/components/viz/StateVectorViz").then((m) => ({ default: m.StateVectorViz }))
  ),
  "state-layers": lazy(() =>
    import("@/components/viz/StateLayersViz").then((m) => ({ default: m.StateLayersViz }))
  ),
  "dispatch-action": lazy(() =>
    import("@/components/viz/DispatchActionViz").then((m) => ({ default: m.DispatchActionViz }))
  ),
  "action-levels": lazy(() =>
    import("@/components/viz/ActionLevelsViz").then((m) => ({ default: m.ActionLevelsViz }))
  ),
  "reward-weights": lazy(() =>
    import("@/components/viz/RewardWeightsViz").then((m) => ({ default: m.RewardWeightsViz }))
  ),
  "qt-penalty-curve": lazy(() =>
    import("@/components/viz/QtPenaltyCurveViz").then((m) => ({ default: m.QtPenaltyCurveViz }))
  ),
  "dense-sparse-reward": lazy(() =>
    import("@/components/viz/DenseSparseRewardViz").then((m) => ({ default: m.DenseSparseRewardViz }))
  ),
  "stochastic-outcomes": lazy(() =>
    import("@/components/viz/StochasticOutcomeViz").then((m) => ({ default: m.StochasticOutcomeViz }))
  ),
  "stochastic-machine": lazy(() =>
    import("@/components/viz/StochasticMachineViz").then((m) => ({ default: m.StochasticMachineViz }))
  ),
  "actor-critic": lazy(() =>
    import("@/components/viz/ActorCriticViz").then((m) => ({ default: m.ActorCriticViz }))
  ),
  "td-gradient-descent": lazy(() =>
    import("@/components/viz/TdGradientDescentViz").then((m) => ({ default: m.TdGradientDescentViz }))
  ),
  "dqn-algorithm-masking": lazy(() =>
    import("@/components/viz/DqnAlgorithmMaskingViz").then((m) => ({ default: m.DqnAlgorithmMaskingViz }))
  ),
  "actor-critic-ppo-flow": lazy(() =>
    import("@/components/viz/ActorCriticPpoFlowViz").then((m) => ({ default: m.ActorCriticPpoFlowViz }))
  ),
  "ppo-clipping": lazy(() =>
    import("@/components/viz/PpoClippingViz").then((m) => ({ default: m.PpoClippingViz }))
  ),
}

export function isInteractiveKey(id: string): id is InteractiveKey {
  return id in vizRegistry
}
