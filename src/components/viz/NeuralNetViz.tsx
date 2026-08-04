import { useState, useMemo } from "react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"

interface SelectedNode {
  layer: number // 0: Input, 1: Hidden, 2: Logit Output, 3: Softmax Prob
  index: number
}

// Action definition
const ACTIONS = [
  { id: "cr", name: "Rule CR", desc: "Ưu tiên Critical Ratio" },
  { id: "fifo", name: "Rule FIFO", desc: "Ưu tiên hàng đợi trước" },
  { id: "spt", name: "Rule SPT", desc: "Ưu tiên thời gian ngắn" },
  { id: "noop", name: "NO-OP", desc: "Chờ / Tạm dừng" },
]

// Preset Fab State scenarios
const SCENARIOS = [
  {
    label: "Kịch bản 1: Lô khẩn cấp (CR cao)",
    cr: 2.8,
    queue: 4,
    avail: 90,
    hot: 3,
    note: "Tác nhân đẩy xác suất cao nhất cho Rule CR để xử lý lô trễ hạn.",
  },
  {
    label: "Kịch bản 2: Hàng đợi dồn ứ",
    cr: 1.0,
    queue: 18,
    avail: 85,
    hot: 0,
    note: "Tác nhân ưu tiên Rule FIFO / SPT để xả nhanh hàng đợi 18 lô.",
  },
  {
    label: "Kịch bản 3: Máy bảo trì (Avail 0%)",
    cr: 1.2,
    queue: 6,
    avail: 0,
    hot: 1,
    note: "Máy không sẵn sàng, tác nhân chọn NO-OP để tránh nghẽn.",
  },
]

// Weight matrices for network simulation
const W_HIDDEN = [
  [1.2, -0.2, 0.4, 0.8],  // Hidden 0
  [-0.6, 0.9, -0.3, -0.1], // Hidden 1
  [0.4, 0.3, 0.8, -0.4],  // Hidden 2
  [-0.9, 0.1, -0.8, 0.7],  // Hidden 3
]
const B_HIDDEN = [0.2, -0.1, 0.1, -0.3]

const W_OUTPUT = [
  [1.4, -0.5, 0.3, -0.8], // Action 0: CR
  [-0.3, 1.2, 0.4, -0.5], // Action 1: FIFO
  [0.2, 0.6, 0.9, -0.6],  // Action 2: SPT
  [-1.0, -0.8, -0.9, 1.5], // Action 3: NO-OP
]
const B_OUTPUT = [0.1, 0.2, 0.0, -0.2]

export function NeuralNetViz() {
  // Fab State inputs
  const [cr, setCr] = useState<number>(2.5)       // x1: Critical Ratio
  const [queue, setQueue] = useState<number>(6)     // x2: Queue length
  const [avail, setAvail] = useState<number>(85)   // x3: Tool availability %
  const [hot, setHot] = useState<number>(2)       // x4: Hot lot count
  const [temp, setTemp] = useState<number>(1.0)   // Softmax temperature

  // Node inspection selection
  const [selectedNode, setSelectedNode] = useState<SelectedNode>({ layer: 3, index: 0 })

  // Normalized inputs
  const normX1 = cr / 3.0
  const normX2 = queue / 20.0
  const normX3 = avail / 100.0
  const normX4 = hot / 5.0
  const inputs = [normX1, normX2, normX3, normX4]

  // Network Forward Pass computations
  const networkData = useMemo(() => {
    // 1. Hidden Layer (ReLU)
    const hiddenZ: number[] = []
    const hiddenA: number[] = []
    W_HIDDEN.forEach((wRow, i) => {
      const z = wRow[0] * normX1 + wRow[1] * normX2 + wRow[2] * normX3 + wRow[3] * normX4 + B_HIDDEN[i]
      hiddenZ.push(z)
      hiddenA.push(Math.max(0, z))
    })

    // 2. Output Logits (z)
    const logits: number[] = []
    W_OUTPUT.forEach((wRow, k) => {
      const z = wRow[0] * hiddenA[0] + wRow[1] * hiddenA[1] + wRow[2] * hiddenA[2] + wRow[3] * hiddenA[3] + B_OUTPUT[k]
      logits.push(z)
    })

    // 3. Softmax Action Probabilities with Temperature T
    const expZ = logits.map((z) => Math.exp(z / temp))
    const sumExp = expZ.reduce((a, b) => a + b, 0)
    const probs = expZ.map((ez) => ez / sumExp)

    const bestActionIdx = probs.indexOf(Math.max(...probs))

    return { hiddenZ, hiddenA, logits, probs, bestActionIdx }
  }, [normX1, normX2, normX3, normX4, temp])

  // Apply Fab Scenario Presets
  const applyScenario = (sc: typeof SCENARIOS[0]) => {
    setCr(sc.cr)
    setQueue(sc.queue)
    setAvail(sc.avail)
    setHot(sc.hot)
    setSelectedNode({ layer: 3, index: networkData.bestActionIdx })
  }

  // Node details text for current inspection
  const nodeDetails = useMemo(() => {
    const { layer, index } = selectedNode

    if (layer === 0) {
      const labels = ["Critical Ratio (CR)", "Queue Length (Lô chờ)", "Tool Group Avail (%)", "Hot Lot Count"]
      const rawVals = [cr.toFixed(1), queue.toString(), `${avail}%`, hot.toString()]
      const normVal = inputs[index] ?? 0
      return {
        title: `Đầu vào Trạng thái: ${labels[index]}`,
        type: "Fab State Observation Feature",
        math: `Giá trị thô: ${rawVals[index]} ➔ Chuẩn hóa [0,1]: x${index + 1} = ${normVal.toFixed(2)}`,
        zVal: normVal,
        aVal: normVal,
        desc: "Đầu vào đặc trưng trạng thái từ môi trường nhà máy bán dẫn SMT2020.",
      }
    }

    if (layer === 1) {
      const z = networkData.hiddenZ[index] ?? 0
      const a = networkData.hiddenA[index] ?? 0
      return {
        title: `Lớp Ẩn: Nơ-ron H${index + 1}`,
        type: "Hidden Feature Extraction Neuron",
        math: `z = Σ (w_i × x_i) + b = ${z.toFixed(2)} ➔ a = ReLU(z) = ${a.toFixed(2)}`,
        zVal: z,
        aVal: a,
        desc: a > 0 ? "Nơ-ron ẩn kích hoạt (ReLU giữ nguyên dương)." : "Nơ-ron ẩn bị triệt tiêu (ReLU dập về 0).",
      }
    }

    if (layer === 2) {
      const z = networkData.logits[index] ?? 0
      const action = ACTIONS[index]
      return {
        title: `Logit Đầu ra: ${action.name}`,
        type: "Raw Action Score (Logit)",
        math: `Logit điểm số z_${action.id} = ${z.toFixed(2)}`,
        zVal: z,
        aVal: z,
        desc: `Điểm số đánh giá thô trước khi nén Softmax cho hành động ${action.desc}.`,
      }
    }

    // Layer 3: Softmax Prob
    const p = networkData.probs[index] ?? 0
    const action = ACTIONS[index]
    const isBest = index === networkData.bestActionIdx
    return {
      title: `Xác suất Hành động: ${action.name} (${(p * 100).toFixed(1)}%)`,
      type: "Softmax Action Probability P(a|s)",
      math: `P(${action.name}) = e^(z/T) / Σ e^(z/T) = ${(p * 100).toFixed(1)}%`,
      zVal: networkData.logits[index] ?? 0,
      aVal: p,
      desc: isBest
        ? `★ HÀNH ĐỘNG ĐƯỢC CHỌN (Tác nhân ưu tiên nhất với xác suất ${(p * 100).toFixed(1)}%).`
        : `Xác suất được chọn: ${(p * 100).toFixed(1)}%.`,
    }
  }, [selectedNode, cr, queue, avail, hot, inputs, networkData])

  return (
    <VizFrame
      title="Policy Network: Fab State Observation ➔ Action Probabilities"
      honestyLabel="Mô phỏng minh họa — Tín hiệu truyền qua mạng nơ-ron biến đổi trạng thái fab thành xác suất hành động"
    >
      {/* Outer Fixed Layout Container for Zero Layout Shift */}
      <div className="space-y-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-slate-900 dark:text-slate-100 min-h-[660px] flex flex-col justify-between">
        
        {/* Scenario Presets Bar */}
        <div className="space-y-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Kịch bản Môi trường Fab:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {SCENARIOS.map((sc, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  size="sm"
                  className="text-xs h-7 px-2 bg-slate-50 hover:bg-slate-100 border-slate-300 dark:bg-slate-800 dark:border-slate-700"
                  onClick={() => applyScenario(sc)}
                >
                  {sc.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Middle Grid: Interactive Neural Network Diagram + Softmax Probabilities Bar Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          
          {/* Left Panel: SVG Network Diagram (Fixed Height 220px) */}
          <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 p-3 flex flex-col justify-between h-[220px] shadow-sm">
            <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1 flex items-center justify-between">
              <span>Mạng Nơ-ron Policy (Forward Pass)</span>
              <span className="font-mono text-purple-700 dark:text-purple-400">Selected: {nodeDetails.title}</span>
            </div>

            <svg className="w-full h-44 bg-slate-50/50 dark:bg-slate-900/40 rounded-lg" viewBox="0 0 350 170" fill="none">
              {/* Edges Layer 0 -> Layer 1 */}
              {[40, 75, 110, 145].map((y1, i) =>
                [35, 70, 105, 140].map((y2, j) => (
                  <line
                    key={`e01-${i}-${j}`}
                    x1="60"
                    y1={y1}
                    x2="175"
                    y2={y2}
                    stroke={selectedNode.layer === 1 && selectedNode.index === j ? "#8b5cf6" : "#cbd5e1"}
                    strokeWidth={selectedNode.layer === 1 && selectedNode.index === j ? 2.5 : 1}
                  />
                ))
              )}

              {/* Edges Layer 1 -> Layer 2 (Output Logits) */}
              {[35, 70, 105, 140].map((y1, i) =>
                [35, 70, 105, 140].map((y2, j) => (
                  <line
                    key={`e12-${i}-${j}`}
                    x1="175"
                    y1={y1}
                    x2="290"
                    y2={y2}
                    stroke={selectedNode.layer === 2 && selectedNode.index === j ? "#16a34a" : "#cbd5e1"}
                    strokeWidth={selectedNode.layer === 2 && selectedNode.index === j ? 2.5 : 1}
                  />
                ))
              )}

              {/* Layer 0: Input Nodes (Fab State) */}
              {[40, 75, 110, 145].map((y, idx) => {
                const isSelected = selectedNode.layer === 0 && selectedNode.index === idx
                const labels = ["CR", "Queue", "Avail", "Hot"]
                return (
                  <g key={`in-${idx}`} className="cursor-pointer" onClick={() => setSelectedNode({ layer: 0, index: idx })}>
                    <circle
                      cx="60"
                      cy={y}
                      r={isSelected ? "16" : "13"}
                      fill="#ffffff"
                      stroke={isSelected ? "#2563eb" : "#93c5fd"}
                      strokeWidth={isSelected ? "3" : "1.8"}
                    />
                    <text x="60" y={y + 3} textAnchor="middle" fill="#1d4ed8" className="text-[8px] font-bold">
                      {labels[idx]}
                    </text>
                  </g>
                )
              })}

              {/* Layer 1: Hidden Layer Nodes */}
              {[35, 70, 105, 140].map((y, idx) => {
                const isSelected = selectedNode.layer === 1 && selectedNode.index === idx
                const aVal = networkData.hiddenA[idx] ?? 0
                return (
                  <g key={`hid-${idx}`} className="cursor-pointer" onClick={() => setSelectedNode({ layer: 1, index: idx })}>
                    <circle
                      cx="175"
                      cy={y}
                      r={isSelected ? "16" : "13"}
                      fill={aVal > 0 ? "#faf5ff" : "#f8fafc"}
                      stroke={isSelected ? "#7c3aed" : aVal > 0 ? "#c084fc" : "#cbd5e1"}
                      strokeWidth={isSelected ? "3" : "1.8"}
                    />
                    <text x="175" y={y - 1} textAnchor="middle" fill="#6b21a8" className="text-[8px] font-bold">
                      H{idx + 1}
                    </text>
                    <text x="175" y={y + 7} textAnchor="middle" fill="#0f172a" className="text-[7px] font-mono font-bold">
                      {aVal.toFixed(1)}
                    </text>
                  </g>
                )
              })}

              {/* Layer 2: Output Logit Nodes */}
              {[35, 70, 105, 140].map((y, idx) => {
                const isSelected = (selectedNode.layer === 2 || selectedNode.layer === 3) && selectedNode.index === idx
                const isBest = idx === networkData.bestActionIdx
                const pVal = networkData.probs[idx] ?? 0
                return (
                  <g key={`out-${idx}`} className="cursor-pointer" onClick={() => setSelectedNode({ layer: 3, index: idx })}>
                    <circle
                      cx="290"
                      cy={y}
                      r={isSelected ? "17" : "14"}
                      fill={isBest ? "#f0fdf4" : "#ffffff"}
                      stroke={isSelected ? "#15803d" : isBest ? "#22c55e" : "#94a3b8"}
                      strokeWidth={isSelected ? "3.2" : "1.8"}
                    />
                    <text x="290" y={y - 1} textAnchor="middle" fill={isBest ? "#15803d" : "#334155"} className="text-[8px] font-bold">
                      {ACTIONS[idx].id.toUpperCase()}
                    </text>
                    <text x="290" y={y + 7} textAnchor="middle" fill="#0f172a" className="text-[7px] font-mono font-bold">
                      {(pVal * 100).toFixed(0)}%
                    </text>
                  </g>
                )
              })}

              {/* Layer Labels */}
              <g className="text-[9px] font-bold fill-slate-400">
                <text x="60" y="16" textAnchor="middle">State (4)</text>
                <text x="175" y="16" textAnchor="middle">Hidden (4)</text>
                <text x="290" y="16" textAnchor="middle">Actions (4)</text>
              </g>
            </svg>
          </div>

          {/* Right Panel: Action Probabilities Softmax Output Bars (Fixed Height 220px) */}
          <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 p-3 flex flex-col justify-between h-[220px] shadow-sm">
            <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1 flex items-center justify-between">
              <span>Phân bố Xác suất Hành động P(a|s)</span>
              <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                ★ Best: {ACTIONS[networkData.bestActionIdx].name}
              </span>
            </div>

            {/* Bars */}
            <div className="space-y-2 my-1">
              {ACTIONS.map((act, idx) => {
                const p = networkData.probs[idx] ?? 0
                const isBest = idx === networkData.bestActionIdx
                const isSelected = selectedNode.index === idx
                return (
                  <div
                    key={act.id}
                    className={`p-1.5 rounded-lg cursor-pointer transition-all border ${
                      isSelected
                        ? "bg-slate-100 dark:bg-slate-800 border-purple-400"
                        : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                    }`}
                    onClick={() => setSelectedNode({ layer: 3, index: idx })}
                  >
                    <div className="flex justify-between items-center text-[10px] font-bold mb-1">
                      <span className={isBest ? "text-emerald-700 dark:text-emerald-400" : "text-slate-700 dark:text-slate-300"}>
                        {act.name} {isBest && "★ (Tốt nhất)"}
                      </span>
                      <span className="font-mono text-slate-900 dark:text-slate-100 font-bold">
                        {(p * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isBest ? "bg-emerald-500" : "bg-blue-500"
                        }`}
                        style={{ width: `${Math.max(3, p * 100)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Temperature Slider */}
            <div className="flex items-center justify-between text-[10px] font-medium pt-1 border-t border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400">Nhiệt độ Softmax (T): <b className="text-purple-600 font-mono">{temp.toFixed(1)}</b></span>
              <input
                type="range"
                min="0.2"
                max="2.0"
                step="0.1"
                value={temp}
                onChange={(e) => setTemp(parseFloat(e.target.value))}
                className="w-24 h-1.5 bg-slate-200 rounded appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>
          </div>
        </div>

        {/* Detailed Inspection Panel for Selected Node (Fixed Min Height 160px) */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 min-h-[160px] flex flex-col justify-between text-xs font-mono shadow-sm">
          <div className="font-sans font-bold text-xs text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-1 flex items-center justify-between">
            <span className="text-purple-700 dark:text-purple-400 font-bold">{nodeDetails.title}</span>
            <span className="text-slate-500 font-normal text-[11px]">{nodeDetails.type}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-1">
            <div className="space-y-0.5">
              <span className="text-slate-500 font-sans text-[10px] block font-semibold">Công thức tính toán:</span>
              <p className="text-blue-700 dark:text-blue-400 font-bold text-[11px]">{nodeDetails.math}</p>
            </div>
            <div className="space-y-0.5">
              <span className="text-slate-500 font-sans text-[10px] block font-semibold">Ý nghĩa Q-Policy trong Fab:</span>
              <p className="text-slate-700 dark:text-slate-300 font-sans text-[11px] font-medium">
                {nodeDetails.desc}
              </p>
            </div>
          </div>

          <div className="text-[10px] font-sans text-slate-500 border-t border-slate-200 dark:border-slate-800 pt-1 flex items-center justify-between">
            <span>Tín hiệu z: <b>{nodeDetails.zVal.toFixed(2)}</b></span>
            <span>Kết quả đầu ra: <b className="text-emerald-700 dark:text-emerald-400">{nodeDetails.aVal.toFixed(3)}</b></span>
          </div>
        </div>

        {/* Interactive Sliders for Fab State Observation Inputs */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
          <div className="font-bold text-xs border-b border-slate-100 dark:border-slate-800 pb-1 text-slate-900 dark:text-slate-100 flex items-center justify-between">
            <span>Thay đổi Đặc trưng Trạng thái Fab (Fab State Observation)</span>
            <span className="text-blue-600 font-mono text-[10px]">Tự động tính toán luồng Policy Network</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs font-medium">
            {/* Input 1: CR */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">Critical Ratio (CR):</span>
                <span className="font-bold text-blue-700 dark:text-blue-400">{cr.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.1"
                value={cr}
                onChange={(e) => setCr(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>

            {/* Input 2: Queue */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">Queue Length (Lô chờ):</span>
                <span className="font-bold text-blue-700 dark:text-blue-400">{queue}</span>
              </div>
              <input
                type="range"
                min="1"
                max="20"
                step="1"
                value={queue}
                onChange={(e) => setQueue(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>

            {/* Input 3: Tool Avail */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">Tool Avail (%):</span>
                <span className="font-bold text-blue-700 dark:text-blue-400">{avail}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={avail}
                onChange={(e) => setAvail(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>

            {/* Input 4: Hot Lot */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">Hot Lot Count:</span>
                <span className="font-bold text-blue-700 dark:text-blue-400">{hot}</span>
              </div>
              <input
                type="range"
                min="0"
                max="5"
                step="1"
                value={hot}
                onChange={(e) => setHot(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>
          </div>
        </div>

      </div>
    </VizFrame>
  )
}
