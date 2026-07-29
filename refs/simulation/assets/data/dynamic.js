window.VARIANTS.push({
  id: "dynamic", family: "job", label: "Dyn. JSP · FJSP",
  title: "Dynamic JSP / FJSP",
  tagline: "Cùng mô hình JSP/FJSP, nhưng có sự kiện phát sinh trong lúc chạy: job mới đến, máy hỏng — buộc phải reschedule.",
  why: "Lịch tĩnh sẽ vô nghĩa khi có job khẩn cấp đến bất ngờ hoặc máy hỏng giữa chừng. Dynamic JSP/FJSP mô hình hoá các sự kiện runtime, đòi hỏi chiến lược phản ứng (rolling horizon) thay vì tính 1 lần offline.",
  formulas: [
    { label: "Mục tiêu 1: total weighted tardiness — Eq. 85 (Zhang et al., 2025)", tex: "\\min TWT = \\sum_{i=1}^{n} \\max(C_{i,n_i} - D_i,\\ 0)\\cdot Pr_i" },
    { label: "Mục tiêu 2: hiệu suất máy trung bình — Eq. 86", tex: "\\max \\bar{U}_{ave} = \\frac{1}{m}\\sum_{k=1}^{m} \\frac{\\sum_{i,j} t_{ijk} X_{ijk}}{\\max_i C_{i,n_i}}" },
    { label: "Job đến tuần tự, chọn máy khả thi", tex: "M_{ij} \\subseteq M, \\qquad A_i = \\text{thời điểm } J_i \\text{ đến}, \\quad D_i = \\text{hạn chót}" }
  ],
  routingNote: "Lịch nền giống JSP. Sự cố máy M3 trong khoảng rảnh t=2→5 (bảo trì ngoài kế hoạch); job khẩn J4 xuất hiện tại t=4 và được chèn vào M2 sau khi máy rảnh (t=7→9).",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"},{id:"M3",label:"M3"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3}, {job:"J2",machine:"M1",start:3,end:5}, {job:"J3",machine:"M1",start:5,end:7},
    {job:"J2",machine:"M2",start:0,end:2}, {job:"J3",machine:"M2",start:2,end:5}, {job:"J1",machine:"M2",start:5,end:7},
    {job:"J3",machine:"M3",start:0,end:2}, {job:"J2",machine:"M3",start:5,end:8}, {job:"J1",machine:"M3",start:8,end:10}
  ],
  newOps: [ {job:"J4",machine:"M2",start:7,end:9,label:"J4 (mới, t=4)"} ],
  breakdowns: [ {machine:"M3",start:2,end:5,label:"Sự cố máy"} ],
  cmax: 10,
  cmaxNote: "Khối gạch chéo đỏ = cửa sổ máy hỏng; khối viền đứt hồng = job khẩn cấp J4 vừa được chèn thêm."
});
