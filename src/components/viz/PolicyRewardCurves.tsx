import { useMemo, useState } from "react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"
import { VizFrame } from "@/components/viz/VizFrame"
import { Rng } from "@/lib/rng"

/**
 * PolicyRewardCurves — an illustrative reward-over-time curve with an ε-greedy
 * slider. Higher ε = more exploration = noisier, slower-rising reward; lower ε =
 * more exploitation = smoother, faster convergence to a plateau.
 * Curves are SYNTHETIC and deterministic (seeded). Not real training.
 */

interface PolicyRewardCurvesProps {
  seed?: number
  episodes?: number
}

function makeCurve(epsilon: number, episodes: number, seed: number) {
  const rng = new Rng(seed + Math.round(epsilon * 100))
  const data: { episode: number; reward: number }[] = []
  const plateau = 100 - epsilon * 35 // more exploration -> lower plateau
  const rate = 0.03 + (1 - epsilon) * 0.04 // less exploration -> faster rise
  for (let e = 0; e < episodes; e++) {
    const base = plateau * (1 - Math.exp(-rate * e))
    const noise = (rng.next() - 0.5) * 2 * (10 + epsilon * 40)
    data.push({ episode: e, reward: Math.round(base + noise) })
  }
  return data
}

export function PolicyRewardCurves({
  seed = 7,
  episodes = 80,
}: PolicyRewardCurvesProps) {
  const [epsilon, setEpsilon] = useState(0.2)

  const data = useMemo(
    () => makeCurve(epsilon, episodes, seed),
    [epsilon, episodes, seed]
  )

  const finalReward = data[data.length - 1]?.reward ?? 0
  const behavior =
    epsilon > 0.6
      ? "mostly exploring — noisy, slow to settle"
      : epsilon < 0.15
        ? "mostly exploiting — smooth, may miss better options"
        : "balanced exploration and exploitation"

  return (
    <VizFrame
      title="Reward over training episodes — the ε-greedy trade-off"
      honestyLabel="Illustrative — synthetic curve"
      controls={
        <label className="flex items-center gap-3 text-sm">
          <span className="font-medium">ε (exploration)</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={epsilon}
            onChange={(e) => setEpsilon(Number(e.target.value))}
            className="w-48 accent-[var(--color-primary)]"
            aria-label="Epsilon exploration rate"
          />
          <span className="w-10 font-mono tabular-nums">{epsilon.toFixed(2)}</span>
        </label>
      }
      textSummary={
        <span>
          ε = {epsilon.toFixed(2)} → {behavior}. Final-episode reward ≈{" "}
          <strong>{finalReward}</strong>. Higher ε explores more actions but earns
          noisier reward; lower ε converges faster but can get stuck.
        </span>
      }
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
            <XAxis
              dataKey="episode"
              tick={{ fontSize: 11 }}
              label={{ value: "Episode", position: "insideBottom", offset: -4, fontSize: 11 }}
            />
            <YAxis tick={{ fontSize: 11 }} width={40} />
            <Tooltip
              contentStyle={{ fontSize: 12, borderRadius: 8 }}
              labelFormatter={(l) => `Episode ${l}`}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="reward"
              name="Episode reward"
              stroke="#6366f1"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </VizFrame>
  )
}
