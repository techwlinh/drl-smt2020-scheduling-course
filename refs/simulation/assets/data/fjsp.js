window.VARIANTS.push({
  id: "fjsp", family: "job", label: "FJSP",
  title: "FJSP — Flexible Job-Shop",
  tagline: "Như JSP, nhưng mỗi operation có thể chọn 1 trong nhiều máy khả thi — thêm lớp quyết định \"gán máy\" trước khi sắp thứ tự.",
  why: "Trong JSP, mỗi operation gắn cứng với 1 máy — không phản ánh việc nhiều máy có thể cùng làm một công đoạn. FJSP thêm tính linh hoạt này, tận dụng tài nguyên tốt hơn nhưng nhân đôi độ phức tạp (assignment × sequencing).",
  formulas: [
    { label: "Tập máy khả thi cho mỗi operation", tex: "M_{ij} \\subseteq M, \\qquad p_{ijk}\\ \\text{phụ thuộc máy } k \\in M_{ij}" },
    { label: "Mục tiêu 1: makespan — Eq. 75 (Zhang et al., 2025)", tex: "\\min f_1: C_{\\max} = \\max_{1\\le i \\le N} c_{i,N_i}" },
    { label: "Mục tiêu 2: tổng trễ máy — Eq. 76", tex: "\\min f_2: T_d = \\sum_{j=1}^{M} \\big[\\text{thời gian máy } j \\text{ rảnh trước operation đầu tiên}\\big]" },
    { label: "Chọn đúng 1 máy khả thi — Eq. 78", tex: "\\sum_{j \\in A(i,k)} x_{ikj} = 1 \\qquad \\forall i,k" },
    { label: "Ví dụ 3 mục tiêu khác (Li et al., 2014)", tex: "f_1 = C_{\\max},\\quad f_2 = \\sum_k W_k,\\quad f_3 = \\max_k W_k" }
  ],
  routingNote: "Cùng lịch nền JSP; riêng operation thứ 2 của J1 (đang ở M2, t=5→7) còn có lựa chọn thay thế: chạy trên M3 với thời gian xử lý khác (đường nét đứt).",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"},{id:"M3",label:"M3"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3}, {job:"J2",machine:"M1",start:3,end:5}, {job:"J3",machine:"M1",start:5,end:7},
    {job:"J2",machine:"M2",start:0,end:2}, {job:"J3",machine:"M2",start:2,end:5}, {job:"J1",machine:"M2",start:5,end:7},
    {job:"J3",machine:"M3",start:0,end:2}, {job:"J2",machine:"M3",start:5,end:8}, {job:"J1",machine:"M3",start:8,end:10}
  ],
  ghostOps: [ {job:"J1",machine:"M3",start:5,end:8,label:"J1 (lựa chọn khác)"} ],
  cmax: 10,
  cmaxNote: "Đường nét đứt trên M3 (t=5→8) là phương án thay thế cho O(J1,2): chọn M3 thay vì M2, với thời gian xử lý dài hơn."
});
