window.VARIANTS.push({
  id: "distjob", family: "job", label: "Dist. JSP · FJSP",
  title: "Distributed JSP / FJSP (Dist.FJSP)",
  tagline: "Kết hợp cả hai thách thức: mỗi job có route riêng (job-shop) VÀ phải được phân bổ vào đúng một nhà máy trước khi lập lịch nội bộ.",
  why: "Đây là biến thể phức tạp nhất trong taxonomy — gần với thực tế multi-plant manufacturing, nơi mỗi nhà máy có cấu trúc máy khác nhau và mỗi job có routing riêng bên trong nhà máy được gán.",
  formulas: [
    { label: "Mục tiêu 1: makespan — Eq. 92 (Zhang et al., 2025)", tex: "\\min f_1 = \\max\\{T_i \\mid i=1,\\ldots,n\\}" },
    { label: "Mục tiêu 2: tổng năng lượng — Eq. 93", tex: "\\min f_2 = E^{AH} + E^{AF} + E^{AM}" },
    { label: "3 bài toán con lồng nhau", tex: "\\text{(1) gán job}\\to\\text{nhà máy} \\ +\\ \\text{(2) gán operation}\\to\\text{máy} \\ +\\ \\text{(3) sắp thứ tự nội bộ}" },
    { label: "Ví dụ 4 mục tiêu (Xu et al., 2021)", tex: "\\min\\{\\, C_{\\max},\\ \\text{Cost},\\ -\\text{Quality},\\ \\text{Carbon} \\,\\}" }
  ],
  routingNote: "Nhà máy 1 (F1‑Ma, F1‑Mb) nhận J1 (route Ma→Mb) và J3 (route Mb→Ma, ngược chiều J1). Nhà máy 2 (F2‑Ma, F2‑Mb) nhận J2.",
  machines: [
    {id:"F1Ma",label:"F1-Ma",group:"Nhà máy 1"}, {id:"F1Mb",label:"F1-Mb",group:"Nhà máy 1"},
    {id:"F2Ma",label:"F2-Ma",group:"Nhà máy 2"}, {id:"F2Mb",label:"F2-Mb",group:"Nhà máy 2"}
  ],
  ops: [
    {job:"J1",machine:"F1Ma",start:0,end:3}, {job:"J3",machine:"F1Ma",start:3,end:6},
    {job:"J3",machine:"F1Mb",start:0,end:2}, {job:"J1",machine:"F1Mb",start:3,end:5},
    {job:"J2",machine:"F2Ma",start:0,end:2},
    {job:"J2",machine:"F2Mb",start:2,end:5}
  ],
  cmax: 6,
  cmaxNote: "Cmax nhà máy 1 = 6 (J3 hoàn tất sau cùng), nhà máy 2 = 5 → tổng thể Cmax = 6."
});
