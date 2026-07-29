window.VARIANTS.push({
  id: "jsp", family: "job", label: "JSP",
  title: "JSP — Job-Shop Scheduling",
  tagline: "Mỗi job có route riêng (thứ tự máy khác nhau); mỗi operation gắn cứng với một máy cụ thể.",
  why: "Không phải job nào cũng cần cùng trình tự công đoạn (ví dụ linh kiện khác nhau cần xử lý khác nhau). JSP tổng quát hoá FSP bằng cách cho mỗi job route riêng — đổi lại bài toán NP-hard mạnh hơn nhiều.",
  formulas: [
    { label: "Route riêng theo job", tex: "O_{i1}, O_{i2}, \\ldots, O_{i,n_i}, \\quad \\mu(i,j) = \\text{máy cố định của } O_{ij}" },
    { label: "Mục tiêu 1: tổng overtime — Eq. 65 (Zhang et al., 2025)", tex: "\\min f_1 = \\sum_{i,j,q} x_{i,j,q}\\, P_{i,j,q}\\, o_q" },
    { label: "Mục tiêu 2: makespan — Eq. 66", tex: "\\min f_2 = C_{\\max}" },
    { label: "Disjunctive graph (ký hiệu kinh điển bổ sung)", tex: "C_{ij} \\ge C_{i,j-1} + p_{ij}\\ (\\text{conjunctive}), \\qquad C_{ij}\\ge C_{kl}+p_{ij} \\ \\lor\\ C_{kl}\\ge C_{ij}+p_{kl}\\ (\\text{disjunctive})" }
  ],
  routingNote: "Route rẽ nhánh khác nhau: <code>J1: M1→M2→M3</code>, <code>J2: M2→M1→M3</code>, <code>J3: M3→M2→M1</code>.",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"},{id:"M3",label:"M3"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3}, {job:"J2",machine:"M1",start:3,end:5}, {job:"J3",machine:"M1",start:5,end:7},
    {job:"J2",machine:"M2",start:0,end:2}, {job:"J3",machine:"M2",start:2,end:5}, {job:"J1",machine:"M2",start:5,end:7},
    {job:"J3",machine:"M3",start:0,end:2}, {job:"J2",machine:"M3",start:5,end:8}, {job:"J1",machine:"M3",start:8,end:10}
  ],
  cmax: 10
});
