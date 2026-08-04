import { useState } from "react"
import { VizFrame } from "@/components/viz/VizFrame"

type LrType = "low" | "high" | "optimal"

interface LearningRateCard {
  id: LrType
  title: string
  subtitle: string
  badgeColor: string
  borderAccent: string
  dots: { w: number; loss: number }[]
  hasRedArrow?: boolean
  arrowStart?: { x: number; y: number }
  arrowEnd?: { x: number; y: number }
  explanation: string
  bulletPoints: string[]
}

const CARDS: LearningRateCard[] = [
  {
    id: "low",
    title: "Low learning rate",
    subtitle: "Tốc độ học quá nhỏ",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800",
    borderAccent: "border-amber-200 dark:border-amber-800/60 hover:border-amber-400",
    dots: [
      { w: 3.4, loss: 11.56 },
      { w: 3.0, loss: 9.0 },
      { w: 2.6, loss: 6.76 },
      { w: 2.2, loss: 4.84 },
      { w: 1.8, loss: 3.24 },
      { w: 1.4, loss: 1.96 },
      { w: 1.0, loss: 1.0 },
      { w: 0.6, loss: 0.36 },
      { w: 0.3, loss: 0.09 },
    ],
    explanation: "Các bước nhảy $\\Delta w = -\\eta \\frac{\\partial L}{\\partial w}$ cực kỳ nhỏ (các chấm xanh đứng rất gần nhau).",
    bulletPoints: [
      "Quá trình huấn luyện diễn ra cực kỳ chậm chạp.",
      "Cần hàng nghìn Epochs mới hạ được sai số về 0.",
      "Dễ bị mắc kẹt ở các điểm dừng địa phương (Local Minima).",
    ],
  },
  {
    id: "high",
    title: "High learning rate",
    subtitle: "Tốc độ học quá lớn",
    badgeColor: "bg-red-100 text-red-800 border-red-300 dark:bg-red-950 dark:text-red-300 dark:border-red-800",
    borderAccent: "border-red-200 dark:border-red-800/60 hover:border-red-400",
    dots: [
      { w: 3.2, loss: 10.24 },
      { w: -2.7, loss: 7.29 },
      { w: 2.2, loss: 4.84 },
      { w: -1.7, loss: 2.89 },
    ],
    hasRedArrow: true,
    arrowStart: { x: 3.2, y: 10.24 },
    arrowEnd: { x: -2.7, y: 7.29 },
    explanation: "Bước nhảy quá rộng làm trọng số bị văng qua lại giữa 2 sườn dốc vượt qua đáy thung lũng (Overshooting).",
    bulletPoints: [
      "Sai số Loss dao động dữ dội ở mức cao.",
      "KHÔNG BAO GIỜ có thể hạ xuống được điểm Loss minimum.",
      "Có thể khiến sai số phát nổ (Exploding Gradient) và sụp đổ mô hình.",
    ],
  },
  {
    id: "optimal",
    title: "Optimal learning rate",
    subtitle: "Tốc độ học tối ưu",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800",
    borderAccent: "border-emerald-200 dark:border-emerald-800/60 hover:border-emerald-400",
    dots: [
      { w: 3.4, loss: 11.56 },
      { w: 2.4, loss: 5.76 },
      { w: 1.5, loss: 2.25 },
      { w: 0.8, loss: 0.64 },
      { w: 0.2, loss: 0.04 },
    ],
    explanation: "Bước nhảy được tính toán vừa đủ để các chấm xanh trượt mượt mà trực tiếp xuống điểm Loss minimum.",
    bulletPoints: [
      "Hội tụ nhanh chóng chỉ sau số ít Epochs.",
      "Đạt sai số Loss tối thiểu (Loss ≈ 0) một cách ổn định.",
      "Đây là mục tiêu điều chỉnh siêu tham số (Hyperparameter Tuning).",
    ],
  },
]

export function NeuralNetTrainingViz() {
  const [selectedId, setSelectedId] = useState<LrType>("high")
  const activeCard = CARDS.find((c) => c.id === selectedId) || CARDS[1]

  // SVG Parabola Canvas Geometry (Canvas 260x170)
  const canvasW = 260
  const canvasH = 170
  const padX = 32
  const padY = 24
  const drawW = canvasW - 2 * padX
  const drawH = canvasH - 2 * padY

  const wMin = -4.5
  const wMax = 4.5
  const lossMax = 14.0

  const toSvgX = (wVal: number) => padX + ((wVal - wMin) / (wMax - wMin)) * drawW
  const toSvgY = (lossVal: number) => padY + drawH - (Math.min(lossVal, lossMax) / lossMax) * drawH

  // Generate Green U-shaped Parabola path
  const generateUCurvePath = () => {
    const pts: string[] = []
    const steps = 50
    for (let i = 0; i <= steps; i++) {
      const cw = wMin + (i / steps) * (wMax - wMin)
      const cLoss = Math.pow(cw, 2)
      const px = toSvgX(cw).toFixed(1)
      const py = toSvgY(cLoss).toFixed(1)
      pts.push(`${i === 0 ? "M" : "L"} ${px} ${py}`)
    }
    return pts.join(" ")
  }

  return (
    <VizFrame
      title="So sánh Trực quan: Tác động của Tốc độ học (Learning Rate) trong Gradient Descent"
      honestyLabel="Mô phỏng minh họa tĩnh — Trực quan hóa chính xác 3 trạng thái hội tụ theo lý thuyết Machine Learning"
    >
      {/* Outer Fixed Layout Container (Min-h 580px to prevent layout shift) */}
      <div className="space-y-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-slate-900 dark:text-slate-100 min-h-[580px] flex flex-col justify-between">
        
        {/* Header Instruction Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              3 Kịch bản Tốc độ học (Low vs High vs Optimal Learning Rate)
            </h4>
            <p className="text-[11px] text-slate-500">
              Bấm chọn vào từng thẻ đồ thị bên dưới để xem phân tích chi tiết tác động lên quá trình cập nhật trọng số.
            </p>
          </div>
        </div>

        {/* 3-Panel Side-by-Side Diagram Grid (Matching the User's Concept Image) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {CARDS.map((card) => {
            const isSelected = selectedId === card.id
            return (
              <div
                key={card.id}
                onClick={() => setSelectedId(card.id)}
                className={`cursor-pointer rounded-xl p-3 border transition-all flex flex-col justify-between h-[270px] bg-white dark:bg-slate-950 ${
                  card.borderAccent
                } ${isSelected ? "ring-2 ring-blue-500 shadow-md bg-blue-50/10 dark:bg-blue-950/20" : "opacity-90 hover:opacity-100 shadow-sm"}`}
              >
                {/* Panel Subtitle / Badge */}
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${card.badgeColor}`}>
                    {card.title}
                  </span>
                  <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">
                    {card.subtitle}
                  </span>
                </div>

                {/* SVG Graph Plot (Exact style as user image: Green U-curve, Red Loss minimum badge, Blue dots, Red arrow) */}
                <div className="relative my-1 flex justify-center items-center">
                  <svg className="w-full h-44 bg-slate-50/50 dark:bg-slate-900/40 rounded-lg p-1" viewBox={`0 0 ${canvasW} ${canvasH}`} fill="none">
                    {/* Y-axis Arrow & Label (loss) */}
                    <line x1={padX} y1={padY - 10} x2={padX} y2={padY + drawH} stroke="#0f172a" strokeWidth="2" />
                    <path d={`M ${padX - 4} ${padY - 4} L ${padX} ${padY - 12} L ${padX + 4} ${padY - 4}`} fill="#0f172a" />
                    <text x={padX - 22} y={padY - 2} fill="#0f172a" className="text-xs italic font-serif font-bold">loss</text>

                    {/* X-axis Arrow & Labels (w, -5, 5) */}
                    <line x1={padX} y1={padY + drawH} x2={canvasW - padX + 12} y2={padY + drawH} stroke="#0f172a" strokeWidth="2" />
                    <path d={`M ${canvasW - padX + 8} ${padY + drawH - 4} L ${canvasW - padX + 16} ${padY + drawH} L ${canvasW - padX + 8} ${padY + drawH + 4}`} fill="#0f172a" />
                    <text x={canvasW - padX + 10} y={padY + drawH + 16} fill="#0f172a" className="text-xs italic font-serif font-bold">w</text>

                    {/* X-axis Ticks (-5 and 5) */}
                    <line x1={padX + 8} y1={padY + drawH - 3} x2={padX + 8} y2={padY + drawH + 5} stroke="#0f172a" strokeWidth="1.5" />
                    <text x={padX + 3} y={padY + drawH + 16} fill="#0f172a" className="text-[11px] font-mono font-bold">-5</text>

                    <line x1={canvasW - padX - 8} y1={padY + drawH - 3} x2={canvasW - padX - 8} y2={padY + drawH + 5} stroke="#0f172a" strokeWidth="1.5" />
                    <text x={canvasW - padX - 12} y={padY + drawH + 16} fill="#0f172a" className="text-[11px] font-mono font-bold">5</text>

                    {/* Green U-shaped Parabola Curve */}
                    <path d={generateUCurvePath()} stroke="#22c55e" strokeWidth="3" fill="none" />

                    {/* Red Minimum Dot at Bottom (w=0, Loss=0) */}
                    <circle cx={toSvgX(0)} cy={toSvgY(0)} r="5.5" fill="#ef4444" />

                    {/* Red Minimum Label Badge */}
                    <g>
                      <rect x={toSvgX(0) - 40} y={toSvgY(0) - 34} width="80" height="20" rx="3" fill="#ef4444" />
                      <text x={toSvgX(0)} y={toSvgY(0) - 20} textAnchor="middle" fill="#ffffff" className="text-[10px] font-bold">
                        Loss minimum
                      </text>
                    </g>

                    {/* Red Jump Arrow for High Learning Rate */}
                    {card.hasRedArrow && card.arrowStart && card.arrowEnd && (
                      <g>
                        <line
                          x1={toSvgX(card.arrowStart.x)}
                          y1={toSvgY(card.arrowStart.y)}
                          x2={toSvgX(card.arrowEnd.x)}
                          y2={toSvgY(card.arrowEnd.y)}
                          stroke="#ef4444"
                          strokeWidth="2"
                        />
                        {/* Red Arrowhead pointing to left dot */}
                        <polygon
                          points={`${toSvgX(card.arrowEnd.x)},${toSvgY(card.arrowEnd.y)} ${toSvgX(card.arrowEnd.x) + 8},${toSvgY(card.arrowEnd.y) - 5} ${toSvgX(card.arrowEnd.x) + 8},${toSvgY(card.arrowEnd.y) + 5}`}
                          fill="#ef4444"
                        />
                      </g>
                    )}

                    {/* Blue Dots Trajectory */}
                    {card.dots.map((dot, idx) => (
                      <circle
                        key={idx}
                        cx={toSvgX(dot.w)}
                        cy={toSvgY(dot.loss)}
                        r="4.5"
                        fill="#3b82f6"
                        stroke="#ffffff"
                        strokeWidth="1"
                      />
                    ))}
                  </svg>
                </div>

                {/* Panel Title Footer matching User Image */}
                <div className="text-center pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-serif italic font-bold text-slate-800 dark:text-slate-200">
                    {card.title}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Selected Card Explanation Panel (Fixed Min Height 130px) */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 min-h-[130px] flex flex-col justify-between shadow-sm">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-1.5 flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${activeCard.badgeColor}`}>
                {activeCard.title}
              </span>
              <span>Chi tiết Hiện tượng Kỹ thuật</span>
            </h4>
            <span className="text-[11px] font-mono text-slate-500">Thẻ đang chọn: {activeCard.title}</span>
          </div>

          <div className="my-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              💡 {activeCard.explanation}
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-medium text-[11px]">
              {activeCard.bulletPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-1.5 bg-white dark:bg-slate-950 p-2 rounded border border-slate-200 dark:border-slate-800">
                  <span className="text-blue-500 font-bold">•</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

      </div>
    </VizFrame>
  )
}
