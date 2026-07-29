window.VARIANTS.push({
  id: "hfsp", family: "flow", label: "HFSP",
  title: "HFSP — Hybrid (Flexible) Flow-Shop",
  tagline: "Mỗi stage có nhiều máy song song; job chỉ cần xử lý trên đúng một máy tại mỗi stage.",
  why: "Thực tế nhà máy hiếm khi mỗi công đoạn chỉ có 1 máy. HFSP thêm parallel machines mỗi stage để sát thực tế hơn, nhưng sinh thêm bài toán con \"chọn máy nào trong stage\".",
  formulas: [
    { label: "Cấu trúc (worker-constrained HFSP)", tex: "s\\ \\text{stage},\\quad m\\ \\text{máy/stage},\\quad w\\ \\text{worker/máy}" },
    { label: "Mục tiêu 1: makespan — Eq. 34 (Zhang et al., 2025)", tex: "\\min f_1 = \\max_i C_i" },
    { label: "Mục tiêu 2: chi phí lao động — Eq. 35", tex: "\\min f_2 = \\sum_{i,j,m,w} L_{ijmw}\\, y_{ijmw}" },
    { label: "Ràng buộc precedence giữa các stage — Eq. 36", tex: "C_{i(j+1)} - C_{ij} \\ge P_{i(j+1)mw}\\, y_{i(j+1)mw}" }
  ],
  routingNote: "Stage 1: máy <code>M1a, M1b</code> — Stage 2: máy <code>M2a, M2b</code>. J1 chọn M1a rồi M2b; J2 chọn M1b rồi M2a; J3 chọn M1a rồi M2b.",
  machines: [
    {id:"M1a",label:"M1a",group:"Stage 1"}, {id:"M1b",label:"M1b",group:"Stage 1"},
    {id:"M2a",label:"M2a",group:"Stage 2"}, {id:"M2b",label:"M2b",group:"Stage 2"}
  ],
  ops: [
    {job:"J1",machine:"M1a",start:0,end:3}, {job:"J3",machine:"M1a",start:3,end:5},
    {job:"J2",machine:"M1b",start:0,end:2},
    {job:"J2",machine:"M2a",start:2,end:5},
    {job:"J1",machine:"M2b",start:3,end:5}, {job:"J3",machine:"M2b",start:5,end:7}
  ],
  cmax: 7
});
