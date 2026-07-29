window.VARIANTS.push({
  id: "fsp", family: "flow", label: "FSP",
  title: "FSP — Flow-Shop Scheduling",
  tagline: "Mọi job đi qua cùng một trình tự máy M₁→M₂→…→Mₘ, nhưng thứ tự xử lý job trên từng máy có thể khác nhau.",
  why: "Mô hình hoá dây chuyền sản xuất tuyến tính (mọi job qua đúng trình tự công đoạn). Nếu bỏ ràng buộc \"cùng trình tự máy\", bài toán rơi về job-shop tổng quát — khó hơn nhiều để giải và phân tích.",
  formulas: [
    { label: "Route cố định (mọi job)", tex: "M_1 \\to M_2 \\to \\cdots \\to M_m, \\qquad p_{ij} = \\text{thời gian xử lý } O_{ij} \\text{ trên } M_j" },
    { label: "Mục tiêu 1: makespan — Eq. 13 (Zhang et al., 2025)", tex: "\\min C_{\\max}(\\pi) = C^{m}_{\\pi(n)}" },
    { label: "Mục tiêu 2: total flow time — Eq. 14", tex: "\\min F(\\pi) = \\sum_{i=1}^{n} C^{m}_{\\pi(i)}" },
    { label: "Đệ quy completion time — Eq. 15–18", tex: "C^{1}_{\\pi(1)} = p_{\\pi(1),1}, \\qquad C^{j}_{\\pi(i)} = \\max\\{\\,C^{j}_{\\pi(i-1)},\\ C^{j-1}_{\\pi(i)}\\,\\} + p_{\\pi(i),j}" },
    { label: "Biến quyết định cho phép thứ tự khác nhau mỗi máy — Eq. 19–25", tex: "x_{ij} \\in \\{0,1\\}\\ (\\text{gán vị trí}), \\qquad y_{ijkh} \\in \\{0,1\\}\\ (O_{ij}\\ \\text{ngay trước}\\ O_{kh}\\ \\text{cùng máy})" }
  ],
  routingNote: "Route: <code>J1, J2, J3: M1 → M2 → M3</code> (giống nhau) — nhưng thứ tự xử lý trên mỗi máy có thể đảo, xem widget bên dưới.",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"},{id:"M3",label:"M3"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3},{job:"J2",machine:"M1",start:3,end:5},{job:"J3",machine:"M1",start:5,end:9},
    {job:"J1",machine:"M2",start:3,end:5},{job:"J2",machine:"M2",start:5,end:8},{job:"J3",machine:"M2",start:9,end:11},
    {job:"J1",machine:"M3",start:5,end:8},{job:"J2",machine:"M3",start:8,end:10},{job:"J3",machine:"M3",start:11,end:14}
  ],
  cmax: 14,
  chips: {
    caption: "Thứ tự xử lý job trên từng máy (FSP cho phép khác nhau):",
    rows: [ {m:"M1", order:["J1","J2","J3"]}, {m:"M2", order:["J2","J1","J3"]}, {m:"M3", order:["J1","J3","J2"]} ]
  }
});
