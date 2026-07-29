window.VARIANTS.push({
  id: "dfsp", family: "flow", label: "DFSP · DPFSP · DHFSP",
  title: "Distributed Flow-Shop (DFSP / DPFSP / DHFSP)",
  tagline: "Có F nhà máy giống nhau về cấu trúc (FSP/PFSP/HFSP), mỗi job được gán trọn vẹn cho đúng một nhà máy — không di chuyển giữa các nhà máy.",
  why: "Doanh nghiệp đa nhà máy phải quyết định \"job nào đi nhà máy nào\" trước khi lập lịch nội bộ. Bỏ qua bước này sẽ dẫn đến mất cân bằng tải nghiêm trọng giữa các nhà máy.",
  formulas: [
    { label: "Mục tiêu 1: makespan — Eq. 47 (Zhang et al., 2025)", tex: "\\min C_{\\max} = \\max\\{C_{i,\\pi_{k,j}}\\},\\quad j=1,\\ldots,N,\\ k=1,\\ldots,F" },
    { label: "Mục tiêu 2: tổng năng lượng — Eq. 63–64", tex: "\\min E_{total} = \\sum_{k=1}^{F} \\big(PEC_k + SEC_k\\big)" },
    { label: "Mỗi job thuộc đúng 1 nhà máy — Eq. 50", tex: "\\sum_{k=1}^{F} y_{j,k} = 1 \\qquad \\forall j" },
    { label: "Vị trí xử lý duy nhất trong nhà máy — Eq. 49", tex: "\\sum_{t=1,t\\ne j}^{N}\\sum_{k=1}^{F} x_{t,j,k} = 1 \\qquad \\forall j" }
  ],
  routingNote: "Nhà máy 1 nhận J1, J3 (2 máy nội bộ F1‑M1→F1‑M2); nhà máy 2 nhận J2 (F2‑M1→F2‑M2). Chú ý tải lệch giữa 2 nhà máy.",
  machines: [
    {id:"F1M1",label:"F1-M1",group:"Nhà máy 1"}, {id:"F1M2",label:"F1-M2",group:"Nhà máy 1"},
    {id:"F2M1",label:"F2-M1",group:"Nhà máy 2"}, {id:"F2M2",label:"F2-M2",group:"Nhà máy 2"}
  ],
  ops: [
    {job:"J1",machine:"F1M1",start:0,end:3}, {job:"J3",machine:"F1M1",start:3,end:6},
    {job:"J1",machine:"F1M2",start:3,end:5}, {job:"J3",machine:"F1M2",start:6,end:9},
    {job:"J2",machine:"F2M1",start:0,end:2},
    {job:"J2",machine:"F2M2",start:2,end:5}
  ],
  cmax: 9,
  cmaxNote: "Cmax nhà máy 1 = 9, nhà máy 2 = 5 → tổng thể Cmax = max(9,5) = 9 (mất cân bằng tải)."
});
