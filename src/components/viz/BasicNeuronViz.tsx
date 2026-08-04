import { useState, useMemo } from "react"
import { VizFrame } from "@/components/viz/VizFrame"
import { Button } from "@/components/ui/button"

type ActivationType = "relu" | "sigmoid" | "tanh" | "leaky_relu" | "linear"
type LayerMode = "single" | "hidden1" | "hidden2"

interface SelectedNode {
  layer: number // 0: Input, 1: Hidden1, 2: Hidden2, 3: Output
  index: number
}

// Preset weights matrix for multi-layer simulation
const W_H1 = [
  [1.2, -0.4], // Hidden 1 Node 0
  [-0.8, 1.0], // Hidden 1 Node 1
  [0.5, 0.5],  // Hidden 1 Node 2
]
const B_H1 = [0.5, -0.2, -0.5]

const W_H2 = [
  [0.8, -0.6, 0.4], // Hidden 2 Node 0
  [-0.5, 0.9, -0.3], // Hidden 2 Node 1
]
const B_H2 = [0.1, -0.1]

const W_OUT_H1 = [1.0, -0.7, 0.6] // Output from H1 (3 nodes)
const W_OUT_H2 = [1.1, -0.9]      // Output from H2 (2 nodes)
const B_OUT = 0.2

export function BasicNeuronViz() {
  const [x1, setX1] = useState<number>(2.0)
  const [x2, setX2] = useState<number>(5.0)
  const [w1Custom, setW1Custom] = useState<number>(1.2)
  const [w2Custom, setW2Custom] = useState<number>(-0.4)
  const [bCustom, setBCustom] = useState<number>(0.5)
  const [activation, setActivation] = useState<ActivationType>("relu")
  const [mode, setMode] = useState<LayerMode>("single")

  // Currently inspected node in diagram
  const [selectedNode, setSelectedNode] = useState<SelectedNode>({ layer: 1, index: 0 })

  // Activation function evaluator
  const calcActivation = (val: number, type: ActivationType): number => {
    if (type === "relu") return Math.max(0, val)
    if (type === "sigmoid") return 1 / (1 + Math.exp(-val))
    if (type === "tanh") return Math.tanh(val)
    if (type === "leaky_relu") return val >= 0 ? val : 0.01 * val
    return val
  }

  // Multi-layer forward pass calculation
  const networkData = useMemo(() => {
    const inputs = [x1, x2]

    // Layer 1
    const h1Z: number[] = []
    const h1A: number[] = []

    if (mode === "single") {
      const z = w1Custom * x1 + w2Custom * x2 + bCustom
      h1Z.push(z)
      h1A.push(calcActivation(z, activation))
    } else {
      W_H1.forEach((weights, i) => {
        const z = weights[0] * x1 + weights[1] * x2 + B_H1[i]
        h1Z.push(z)
        h1A.push(calcActivation(z, activation))
      })
    }

    // Layer 2
    const h2Z: number[] = []
    const h2A: number[] = []
    if (mode === "hidden2") {
      W_H2.forEach((weights, i) => {
        const z = weights[0] * h1A[0] + weights[1] * h1A[1] + weights[2] * h1A[2] + B_H2[i]
        h2Z.push(z)
        h2A.push(calcActivation(z, activation))
      })
    }

    // Output Layer
    let outZ = 0
    let outA = 0

    if (mode === "single") {
      outZ = h1Z[0]
      outA = h1A[0]
    } else if (mode === "hidden1") {
      outZ = W_OUT_H1[0] * h1A[0] + W_OUT_H1[1] * h1A[1] + W_OUT_H1[2] * h1A[2] + B_OUT
      outA = calcActivation(outZ, activation)
    } else {
      outZ = W_OUT_H2[0] * h2A[0] + W_OUT_H2[1] * h2A[1] + B_OUT
      outA = calcActivation(outZ, activation)
    }

    return { inputs, h1Z, h1A, h2Z, h2A, outZ, outA }
  }, [x1, x2, w1Custom, w2Custom, bCustom, activation, mode])

  // Presets
  const applyPreset = (presetType: string) => {
    if (presetType === "single_relu") {
      setMode("single")
      setX1(2.0)
      setX2(5.0)
      setW1Custom(1.2)
      setW2Custom(-0.4)
      setBCustom(0.5)
      setActivation("relu")
      setSelectedNode({ layer: 1, index: 0 })
    } else if (presetType === "h1_sigmoid") {
      setMode("hidden1")
      setX1(1.5)
      setX2(-2.0)
      setActivation("sigmoid")
      setSelectedNode({ layer: 1, index: 0 })
    } else if (presetType === "h2_relu") {
      setMode("hidden2")
      setX1(3.0)
      setX2(4.0)
      setActivation("relu")
      setSelectedNode({ layer: 2, index: 0 })
    }
  }

  // Coordinates mapping for SVG nodes (Fixed Layout Canvas W=340, H=200)
  const layerCoords = useMemo(() => {
    const coords: { x: number; y: number }[][] = []

    // Layer 0: Inputs
    coords.push([
      { x: 45, y: 60 },
      { x: 45, y: 140 },
    ])

    if (mode === "single") {
      coords.push([{ x: 260, y: 100 }])
    } else if (mode === "hidden1") {
      coords.push([
        { x: 160, y: 45 },
        { x: 160, y: 100 },
        { x: 160, y: 155 },
      ])
      coords.push([{ x: 285, y: 100 }])
    } else {
      coords.push([
        { x: 135, y: 45 },
        { x: 135, y: 100 },
        { x: 135, y: 155 },
      ])
      coords.push([
        { x: 225, y: 65 },
        { x: 225, y: 135 },
      ])
      coords.push([{ x: 305, y: 100 }])
    }

    return coords
  }, [mode])

  // Get details of currently selected node
  const nodeDetails = useMemo(() => {
    const { layer, index } = selectedNode

    if (layer === 0) {
      const val = index === 0 ? x1 : x2
      return {
        title: `Đầu vào Input x${index + 1}`,
        type: "Input Node",
        inputsText: "Nhận trực tiếp đặc trưng môi trường",
        mathFormula: `x${index + 1} = ${val.toFixed(2)}`,
        zVal: val,
        aVal: val,
        statusText: "Dữ liệu trạng thái chưa qua biến đổi",
      }
    }

    if (mode === "single" && layer === 1) {
      return {
        title: "Nơ-ron Đầu ra (Single Neuron)",
        type: "Output Node",
        inputsText: `(w₁ × x₁) + (w₂ × x₂) + b`,
        mathFormula: `z = (${w1Custom.toFixed(1)} × ${x1.toFixed(1)}) + (${w2Custom.toFixed(1)} × ${x2.toFixed(1)}) + ${bCustom.toFixed(1)} = ${networkData.outZ.toFixed(2)}`,
        zVal: networkData.outZ,
        aVal: networkData.outA,
        statusText: networkData.outA > 0 ? "Kích hoạt (Signal Fired)" : "Bị dập về 0 (Suppressed)",
      }
    }

    if (layer === 1) {
      const z = networkData.h1Z[index] ?? 0
      const a = networkData.h1A[index] ?? 0
      const w = W_H1[index] ?? [1, 1]
      const b = B_H1[index] ?? 0
      return {
        title: `Lớp Ẩn 1 - Nơ-ron H1,${index + 1}`,
        type: "Hidden Layer 1 Node",
        inputsText: `(${w[0]} × x₁) + (${w[1]} × x₂) + (${b})`,
        mathFormula: `z = (${w[0]} × ${x1.toFixed(1)}) + (${w[1]} × ${x2.toFixed(1)}) + (${b}) = ${z.toFixed(2)}`,
        zVal: z,
        aVal: a,
        statusText: a > 0 ? `Đầu ra kích hoạt a = ${a.toFixed(3)}` : "Tín hiệu bị triệt tiêu (0)",
      }
    }

    if (layer === 2 && mode === "hidden2") {
      const z = networkData.h2Z[index] ?? 0
      const a = networkData.h2A[index] ?? 0
      const w = W_H2[index] ?? [1, 1, 1]
      const b = B_H2[index] ?? 0
      return {
        title: `Lớp Ẩn 2 - Nơ-ron H2,${index + 1}`,
        type: "Hidden Layer 2 Node",
        inputsText: `kết hợp từ 3 đầu ra của Lớp Ẩn 1`,
        mathFormula: `z = (${w[0]}×${networkData.h1A[0].toFixed(2)}) + (${w[1]}×${networkData.h1A[1].toFixed(2)}) + (${w[2]}×${networkData.h1A[2].toFixed(2)}) + (${b}) = ${z.toFixed(2)}`,
        zVal: z,
        aVal: a,
        statusText: a > 0 ? `Đầu ra kích hoạt a = ${a.toFixed(3)}` : "Tín hiệu bị triệt tiêu (0)",
      }
    }

    // Output Node
    const z = networkData.outZ
    const a = networkData.outA
    return {
      title: "Lớp Đầu ra (Final Output Node)",
      type: "Final Output Node",
      inputsText: "Tổng hợp từ các lớp phía trước",
      mathFormula: `z_out = ${z.toFixed(2)} ➔ a_out = f(${z.toFixed(2)}) = ${a.toFixed(3)}`,
      zVal: z,
      aVal: a,
      statusText: `Kết quả dự đoán cuối cùng: ${a.toFixed(3)}`,
    }
  }, [selectedNode, mode, x1, x2, w1Custom, w2Custom, bCustom, networkData])

  // Curve points for activation function plot (z from -6 to +6) with 16px inner padding
  const plotWidth = 240
  const plotHeight = 150
  const padX = 16
  const padY = 16
  const drawW = plotWidth - 2 * padX
  const drawH = plotHeight - 2 * padY
  const zMin = -6
  const zMax = 6
  let yMin = -1.2
  let yMax = 1.2
  if (activation === "relu" || activation === "linear") {
    yMin = -2
    yMax = 6
  }

  const toPlotX = (val: number) => padX + ((val - zMin) / (zMax - zMin)) * drawW
  const toPlotY = (val: number) => padY + drawH - ((val - yMin) / (yMax - yMin)) * drawH

  const generateCurvePath = () => {
    const pts: string[] = []
    const steps = 50
    for (let i = 0; i <= steps; i++) {
      const cz = zMin + (i / steps) * (zMax - zMin)
      const ca = calcActivation(cz, activation)
      const px = toPlotX(cz).toFixed(1)
      const py = toPlotY(ca).toFixed(1)
      pts.push(`${i === 0 ? "M" : "L"} ${px} ${py}`)
    }
    return pts.join(" ")
  }

  const activeDotZ = nodeDetails.zVal
  const activeDotA = nodeDetails.aVal
  const activeDotX = toPlotX(Math.max(zMin, Math.min(zMax, activeDotZ)))
  const activeDotY = toPlotY(Math.max(yMin, Math.min(yMax, activeDotA)))

  return (
    <VizFrame
      title="Mô phỏng Trực quan: Mạng Nơ-ron Nhiều Lớp & Đồ thị Hàm Kích hoạt"
      honestyLabel="Mô phỏng minh họa — Tương tác trực quan luồng tín hiệu & đồ thị hàm kích hoạt 2D"
    >
      {/* Outer Fixed Layout Container to eliminate layout shifting */}
      <div className="space-y-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-slate-900 dark:text-slate-100 min-h-[660px] flex flex-col justify-between">
        
        {/* Controls Bar (Fixed Height) */}
        <div className="space-y-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Hidden Layer Mode Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Cấu trúc Mạng:</span>
              <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                    mode === "single"
                      ? "bg-white text-blue-700 shadow-sm dark:bg-slate-900 dark:text-blue-400"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                  onClick={() => {
                    setMode("single")
                    setSelectedNode({ layer: 1, index: 0 })
                  }}
                >
                  1 Nơ-ron
                </button>
                <button
                  className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                    mode === "hidden1"
                      ? "bg-white text-blue-700 shadow-sm dark:bg-slate-900 dark:text-blue-400"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                  onClick={() => {
                    setMode("hidden1")
                    setSelectedNode({ layer: 1, index: 0 })
                  }}
                >
                  1 Lớp Ẩn
                </button>
                <button
                  className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                    mode === "hidden2"
                      ? "bg-white text-blue-700 shadow-sm dark:bg-slate-900 dark:text-blue-400"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                  onClick={() => {
                    setMode("hidden2")
                    setSelectedNode({ layer: 2, index: 0 })
                  }}
                >
                  2 Lớp Ẩn
                </button>
              </div>
            </div>

            {/* Presets */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-xs font-semibold text-slate-500 mr-0.5">Mẫu:</span>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7 px-2"
                onClick={() => applyPreset("single_relu")}
              >
                1 Nơ-ron ReLU
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7 px-2"
                onClick={() => applyPreset("h1_sigmoid")}
              >
                1 Lớp Ẩn Sigmoid
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7 px-2"
                onClick={() => applyPreset("h2_relu")}
              >
                2 Lớp Ẩn ReLU
              </Button>
            </div>
          </div>

          {/* Activation Function Selector Tabs */}
          <div className="flex items-center gap-2 pt-0.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 min-w-[110px]">Hàm Kích hoạt:</span>
            <div className="flex flex-wrap gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 flex-1">
              {(["relu", "sigmoid", "tanh", "leaky_relu", "linear"] as ActivationType[]).map((act) => (
                <button
                  key={act}
                  className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                    activation === act
                      ? "bg-white text-purple-700 shadow-sm dark:bg-slate-900 dark:text-purple-400"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                  onClick={() => setActivation(act)}
                >
                  {act === "relu"
                    ? "ReLU max(0,z)"
                    : act === "sigmoid"
                    ? "Sigmoid σ(z)"
                    : act === "tanh"
                    ? "Tanh"
                    : act === "leaky_relu"
                    ? "Leaky ReLU"
                    : "Linear (z)"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Middle Grid: Neural Network Diagram (Left) + Activation Function 2D Curve Plot (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Left Panel: Neural Network Diagram (Fixed Height 210px) */}
          <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 p-3 flex flex-col justify-between h-[210px] shadow-sm">
            <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1 flex items-center justify-between">
              <span>Sơ đồ Luồng Tín hiệu Mạng Nơ-ron</span>
              <span className="font-mono text-purple-700 dark:text-purple-400">Selected: {nodeDetails.title}</span>
            </div>

            <svg className="w-full h-40 bg-slate-50/50 dark:bg-slate-900/40 rounded-lg" viewBox="0 0 350 170" fill="none">
              {/* Render Edges Layer 0 -> Layer 1 */}
              {layerCoords[0]?.map((src, i) =>
                layerCoords[1]?.map((tgt, j) => (
                  <line
                    key={`e-0-1-${i}-${j}`}
                    x1={src.x}
                    y1={src.y}
                    x2={tgt.x}
                    y2={tgt.y}
                    stroke={selectedNode.layer === 1 && selectedNode.index === j ? "#8b5cf6" : "#cbd5e1"}
                    strokeWidth={selectedNode.layer === 1 && selectedNode.index === j ? 2.5 : 1.2}
                  />
                ))
              )}

              {/* Render Edges Layer 1 -> Layer 2 */}
              {mode === "hidden2" &&
                layerCoords[1]?.map((src, i) =>
                  layerCoords[2]?.map((tgt, j) => (
                    <line
                      key={`e-1-2-${i}-${j}`}
                      x1={src.x}
                      y1={src.y}
                      x2={tgt.x}
                      y2={tgt.y}
                      stroke={selectedNode.layer === 2 && selectedNode.index === j ? "#8b5cf6" : "#cbd5e1"}
                      strokeWidth={selectedNode.layer === 2 && selectedNode.index === j ? 2.5 : 1.2}
                    />
                  ))
                )}

              {/* Render Edges to Output */}
              {(() => {
                const lastHiddenIdx = mode === "single" ? 0 : mode === "hidden1" ? 1 : 2
                const outLayerIdx = mode === "single" ? 1 : mode === "hidden1" ? 2 : 3
                return layerCoords[lastHiddenIdx]?.map((src, i) =>
                  layerCoords[outLayerIdx]?.map((tgt, j) => (
                    <line
                      key={`e-out-${i}-${j}`}
                      x1={src.x}
                      y1={src.y}
                      x2={tgt.x}
                      y2={tgt.y}
                      stroke={selectedNode.layer === outLayerIdx ? "#16a34a" : "#cbd5e1"}
                      strokeWidth={selectedNode.layer === outLayerIdx ? 2.5 : 1.2}
                    />
                  ))
                )
              })()}

              {/* Layer 0: Inputs */}
              {layerCoords[0]?.map((pt, idx) => {
                const isSelected = selectedNode.layer === 0 && selectedNode.index === idx
                const val = idx === 0 ? x1 : x2
                return (
                  <g key={`n-0-${idx}`} className="cursor-pointer" onClick={() => setSelectedNode({ layer: 0, index: idx })}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? "18" : "15"}
                      fill="#ffffff"
                      stroke={isSelected ? "#2563eb" : "#93c5fd"}
                      strokeWidth={isSelected ? "3" : "1.8"}
                    />
                    <text x={pt.x} y={pt.y - 2} textAnchor="middle" fill="#1d4ed8" className="text-[9px] font-bold">
                      x{idx + 1}
                    </text>
                    <text x={pt.x} y={pt.y + 8} textAnchor="middle" fill="#0f172a" className="text-[8px] font-mono font-bold">
                      {val.toFixed(1)}
                    </text>
                  </g>
                )
              })}

              {/* Layer 1 Nodes */}
              {layerCoords[1]?.map((pt, idx) => {
                const isSelected = selectedNode.layer === 1 && selectedNode.index === idx
                const aVal = networkData.h1A[idx] ?? 0
                return (
                  <g key={`n-1-${idx}`} className="cursor-pointer" onClick={() => setSelectedNode({ layer: 1, index: idx })}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? "18" : "15"}
                      fill={aVal > 0 ? "#faf5ff" : "#f8fafc"}
                      stroke={isSelected ? "#7c3aed" : aVal > 0 ? "#c084fc" : "#cbd5e1"}
                      strokeWidth={isSelected ? "3" : "1.8"}
                    />
                    <text x={pt.x} y={pt.y - 2} textAnchor="middle" fill="#6b21a8" className="text-[8px] font-bold">
                      {mode === "single" ? "Neuron" : `H1,${idx + 1}`}
                    </text>
                    <text x={pt.x} y={pt.y + 8} textAnchor="middle" fill="#0f172a" className="text-[8px] font-mono font-bold">
                      {aVal.toFixed(2)}
                    </text>
                  </g>
                )
              })}

              {/* Layer 2 Nodes (if hidden2) */}
              {mode === "hidden2" &&
                layerCoords[2]?.map((pt, idx) => {
                  const isSelected = selectedNode.layer === 2 && selectedNode.index === idx
                  const aVal = networkData.h2A[idx] ?? 0
                  return (
                    <g key={`n-2-${idx}`} className="cursor-pointer" onClick={() => setSelectedNode({ layer: 2, index: idx })}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? "18" : "15"}
                        fill={aVal > 0 ? "#faf5ff" : "#f8fafc"}
                        stroke={isSelected ? "#7c3aed" : aVal > 0 ? "#c084fc" : "#cbd5e1"}
                        strokeWidth={isSelected ? "3" : "1.8"}
                      />
                      <text x={pt.x} y={pt.y - 2} textAnchor="middle" fill="#6b21a8" className="text-[8px] font-bold">
                        H2,{idx + 1}
                      </text>
                      <text x={pt.x} y={pt.y + 8} textAnchor="middle" fill="#0f172a" className="text-[8px] font-mono font-bold">
                        {aVal.toFixed(2)}
                      </text>
                    </g>
                  )
                })}

              {/* Output Node */}
              {(() => {
                const outLayerIdx = mode === "single" ? 1 : mode === "hidden1" ? 2 : 3
                const pt = layerCoords[outLayerIdx]?.[0]
                if (!pt) return null
                const isSelected = selectedNode.layer === outLayerIdx
                const aVal = networkData.outA
                return (
                  <g key="n-out" className="cursor-pointer" onClick={() => setSelectedNode({ layer: outLayerIdx, index: 0 })}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? "20" : "16"}
                      fill={aVal > 0 ? "#f0fdf4" : "#f8fafc"}
                      stroke={isSelected ? "#15803d" : aVal > 0 ? "#22c55e" : "#94a3b8"}
                      strokeWidth={isSelected ? "3" : "1.8"}
                    />
                    <text x={pt.x} y={pt.y - 2} textAnchor="middle" fill="#15803d" className="text-[9px] font-bold">
                      Out
                    </text>
                    <text x={pt.x} y={pt.y + 8} textAnchor="middle" fill="#0f172a" className="text-[8px] font-mono font-bold">
                      {aVal.toFixed(2)}
                    </text>
                  </g>
                )
              })()}
            </svg>
          </div>

          {/* Right Panel: Activation Function 2D Curve Plot (Fixed Height 210px) */}
          <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-950 p-3 flex flex-col justify-between h-[210px] shadow-sm">
            <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 pb-1 flex items-center justify-between">
              <span>Đồ thị Hàm Kích hoạt: {activation.toUpperCase()}</span>
              <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                Point: ({activeDotZ.toFixed(2)}, {activeDotA.toFixed(2)})
              </span>
            </div>

            <div className="relative flex justify-center items-center my-1">
              <svg className="w-full h-32 bg-slate-50/50 dark:bg-slate-900/40 rounded-lg p-1" viewBox={`0 0 ${plotWidth} ${plotHeight}`} fill="none">
                {/* Grid lines */}
                <line x1="0" y1={toPlotY(0)} x2={plotWidth} y2={toPlotY(0)} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />
                <line x1={toPlotX(0)} y1="0" x2={toPlotX(0)} y2={plotHeight} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 3" />

                {/* Function Curve */}
                <path d={generateCurvePath()} stroke="#2563eb" strokeWidth="2.5" fill="none" />

                {/* Active Point glowing dot */}
                <circle cx={activeDotX} cy={activeDotY} r="6" fill="#dc2626" className="animate-pulse" />
                <circle cx={activeDotX} cy={activeDotY} r="2.5" fill="#ffffff" />
              </svg>
            </div>

            <div className="text-[10px] text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 p-1.5 rounded border border-slate-200 dark:border-slate-800 font-medium">
              {activation === "relu" && "ReLU: max(0, z). Dập âm về 0, giữ nguyên dương."}
              {activation === "sigmoid" && "Sigmoid: 1/(1+e^-z). Nén z về khoảng xác suất (0, 1)."}
              {activation === "tanh" && "Tanh: tanh(z). Nén z về khoảng đối xứng (-1, 1)."}
              {activation === "leaky_relu" && "Leaky ReLU: max(0.01z, z). Tránh chết nơ-ron."}
              {activation === "linear" && "Linear: f(z) = z. Giữ nguyên tổng tuyến tính z."}
            </div>
          </div>
        </div>

        {/* Detailed Calculation Panel for Currently Inspected Node (Fixed Min Height 160px) */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 min-h-[160px] flex flex-col justify-between text-xs font-mono shadow-sm">
          <div className="font-sans font-bold text-xs text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-1 flex items-center justify-between">
            <span className="text-purple-700 dark:text-purple-400 font-bold">{nodeDetails.title}</span>
            <span className="text-slate-500 font-normal text-[11px]">Loại: {nodeDetails.type}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-1">
            <div className="space-y-0.5">
              <span className="text-slate-500 font-sans text-[10px] block font-semibold">Công thức & Phép tính:</span>
              <p className="text-blue-700 dark:text-blue-400 font-bold text-[11px]">{nodeDetails.inputsText}</p>
              <p className="text-slate-800 dark:text-slate-200 font-semibold text-[11px]">{nodeDetails.mathFormula}</p>
            </div>
            <div className="space-y-0.5">
              <span className="text-slate-500 font-sans text-[10px] block font-semibold">Kết quả Kích hoạt a = f(z):</span>
              <p className="text-emerald-700 dark:text-emerald-400 font-bold text-[11px]">
                a = {activation.toUpperCase()}({nodeDetails.zVal.toFixed(2)}) = {nodeDetails.aVal.toFixed(3)}
              </p>
              <p className="text-slate-600 dark:text-slate-300 font-sans font-medium text-[10px]">
                {nodeDetails.statusText}
              </p>
            </div>
          </div>

          <div className="text-[10px] font-sans text-slate-500 border-t border-slate-200 dark:border-slate-800 pt-1 flex items-center justify-between">
            <span>Tín hiệu tổng z: <b>{nodeDetails.zVal.toFixed(2)}</b></span>
            <span>Đầu ra kích hoạt a: <b className="text-emerald-700 dark:text-emerald-400">{nodeDetails.aVal.toFixed(3)}</b></span>
          </div>
        </div>

        {/* Input Sliders & Custom Weights Controls */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
          <div className="font-bold text-xs border-b border-slate-100 dark:border-slate-800 pb-1 text-slate-900 dark:text-slate-100 flex items-center justify-between">
            <span>Điều chỉnh Trực tiếp Đầu vào (Inputs) & Trọng số</span>
            {mode === "single" && <span className="text-purple-600 font-mono text-[10px]">Tùy chỉnh w₁, w₂, b</span>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs font-medium">
            {/* Input X1 */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">Đầu vào x₁ (Critical Ratio):</span>
                <span className="font-bold text-blue-700 dark:text-blue-400">{x1.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="-4"
                max="5"
                step="0.1"
                value={x1}
                onChange={(e) => setX1(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>

            {/* Input X2 */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono">
                <span className="text-slate-700 dark:text-slate-300">Đầu vào x₂ (Queue Length):</span>
                <span className="font-bold text-blue-700 dark:text-blue-400">{x2.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="-4"
                max="5"
                step="0.1"
                value={x2}
                onChange={(e) => setX2(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
              />
            </div>

            {/* Custom Weight W1 in Single Mode */}
            {mode === "single" ? (
              <div className="space-y-1">
                <div className="flex justify-between font-mono">
                  <span className="text-slate-700 dark:text-slate-300">Trọng số w₁:</span>
                  <span className="font-bold text-blue-700 dark:text-blue-400">{w1Custom.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="-3"
                  max="3"
                  step="0.1"
                  value={w1Custom}
                  onChange={(e) => setW1Custom(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer dark:bg-slate-700"
                />
              </div>
            ) : (
              <div className="space-y-1 text-slate-500 text-[10px] flex flex-col justify-center">
                <span>Ma trận trọng số W các Hidden Layer được cố định sẵn để tính toán tự động.</span>
              </div>
            )}
          </div>
        </div>

      </div>
    </VizFrame>
  )
}
