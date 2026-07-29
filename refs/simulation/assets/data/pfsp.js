window.VARIANTS.push({
  id: "pfsp", family: "flow", label: "PFSP",
  title: "PFSP — Permutation Flow-Shop",
  tagline: "Giống FSP, nhưng bắt buộc dùng đúng một permutation σ cho mọi máy: thứ tự job giống hệt nhau ở mọi công đoạn.",
  why: "Ràng buộc permutation thu hẹp search space từ \\((n!)^m\\) xuống \\(n!\\), giúp bài toán khả thi hơn khi m lớn — đánh đổi là có thể bỏ sót một số lịch (non-permutation) tốt hơn.",
  formulas: [
    { label: "Mục tiêu 1: makespan — Eq. 26 (Zhang et al., 2025)", tex: "\\min f_1 = C_{\\max}" },
    { label: "Mục tiêu 2: năng lượng — Eq. 27", tex: "\\min f_2 = \\sum_{k=1}^{m} P_k\\, T_k" },
    { label: "Thời gian rảnh của máy k — Eq. 28", tex: "T_k = \\text{tổng thời gian máy } M_k \\text{ rảnh trong toàn bộ lịch}" },
    { label: "Đệ quy completion time — Eq. 29–33", tex: "C(J_1,1) = p(J_1,1), \\qquad C(J_i,j) = \\max\\{\\,C(J_{i-1},j),\\ C(J_i,j-1)\\,\\} + p(J_i,j), \\qquad C_{\\max} = C(J_n,m)" }
  ],
  routingNote: "Ví dụ σ = (J1, J2, J3): áp dụng đúng thứ tự này trên cả M1, M2, M3 — xem Gantt: mỗi hàng bar đi theo cùng thứ tự màu.",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"},{id:"M3",label:"M3"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3},{job:"J2",machine:"M1",start:3,end:5},{job:"J3",machine:"M1",start:5,end:9},
    {job:"J1",machine:"M2",start:3,end:5},{job:"J2",machine:"M2",start:5,end:8},{job:"J3",machine:"M2",start:9,end:11},
    {job:"J1",machine:"M3",start:5,end:8},{job:"J2",machine:"M3",start:8,end:10},{job:"J3",machine:"M3",start:11,end:14}
  ],
  cmax: 14,
  chips: {
    caption: "Thứ tự xử lý job — giống hệt nhau trên mọi máy (permutation σ):",
    rows: [ {m:"M1", order:["J1","J2","J3"]}, {m:"M2", order:["J1","J2","J3"]}, {m:"M3", order:["J1","J2","J3"]} ]
  }
});
