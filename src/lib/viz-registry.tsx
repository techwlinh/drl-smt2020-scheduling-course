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
}

export function isInteractiveKey(id: string): id is InteractiveKey {
  return id in vizRegistry
}
