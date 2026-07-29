/* ---------------------------------------------------------------------
 * Objectives tab — §3 "Classification of scheduling optimization
 * objectives" (Zhang et al., 2025), Eq. 7–12. Each entry visualizes one
 * class of objective function with a grounded, cited formula plus a
 * small illustrative example (own construction, not from the paper).
 * ------------------------------------------------------------------- */
window.VARIANTS.push({
  id: "obj-makespan", family: "obj", label: "Makespan",
  title: "Makespan (Cmax) — mục tiêu time-based cơ bản nhất",
  tagline: "Cực tiểu hoá thời điểm hoàn thành của job kết thúc sau cùng trong toàn bộ lịch.",
  why: "Makespan ngắn đồng nghĩa dây chuyền/nhà máy giải phóng tài nguyên sớm hơn để nhận đơn hàng mới, nên đây gần như là mục tiêu \"mặc định\" mà mọi bài toán scheduling đều cực tiểu hoá kèm hoặc trước các mục tiêu khác. Theo khảo sát của Zhang et al. (2025), makespan và năng lượng là hai mục tiêu được nghiên cứu nhiều nhất.",
  formulas: [
    { label: "Định nghĩa — Eq. 7 (Zhang et al., 2025), §3.1", tex: "C_{\\max} = \\min\\Big\\{\\max_{i \\in \\mathcal{J}} C_i\\Big\\}" }
  ],
  routingNote: "C<sub>i</sub> = thời điểm hoàn thành job i. Trong ví dụ dưới, J3 hoàn tất sau cùng tại t=9 nên Cmax = 9 (đường kẻ đứt xuyên suốt biểu đồ).",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3}, {job:"J2",machine:"M1",start:3,end:5}, {job:"J3",machine:"M1",start:5,end:6},
    {job:"J1",machine:"M2",start:3,end:5}, {job:"J2",machine:"M2",start:5,end:7}, {job:"J3",machine:"M2",start:7,end:9}
  ],
  cmax: 9,
  markers: [ {t:9, kind:"cmax", label:"Cmax = 9"} ]
});

window.VARIANTS.push({
  id: "obj-wct", family: "obj", label: "Weighted Completion",
  title: "Total Weighted Completion Time — ưu tiên job quan trọng",
  tagline: "Thay vì chỉ quan tâm job hoàn thành sau cùng, mục tiêu này cộng dồn completion time của MỌI job, có trọng số ưu tiên wᵢ cho từng job.",
  why: "Cmax chỉ nhìn vào job chậm nhất và bỏ qua việc một job quan trọng (khách VIP, đơn gấp) có thể hoàn thành khá trễ dù không phải job cuối cùng. Trọng số wᵢ cho phép ưu tiên rõ ràng: job càng quan trọng thì càng cần Cᵢ nhỏ — nếu không có cơ chế này, thuật toán có thể tối ưu Cmax mà vẫn để job VIP trễ.",
  formulas: [
    { label: "Định nghĩa — Eq. 8 (Zhang et al., 2025), §3.1", tex: "\\sum_{i=1}^{n} w_i C_i \\ \\longrightarrow\\ \\min" }
  ],
  routingNote: "J1 (w=3, ưu tiên cao) được xếp chạy trước nên hoàn thành sớm (C=6); J2, J3 (w=1) hoàn thành muộn hơn. Nhãn phía trên mỗi thanh cho biết C<sub>i</sub> và w<sub>i</sub>.",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3}, {job:"J2",machine:"M1",start:3,end:5}, {job:"J3",machine:"M1",start:5,end:7},
    {job:"J1",machine:"M2",start:3,end:6}, {job:"J2",machine:"M2",start:6,end:8}, {job:"J3",machine:"M2",start:8,end:9}
  ],
  completionLabels: [
    {machine:"M2", t:6, label:"C=6, w=3"},
    {machine:"M2", t:8, label:"C=8, w=1"},
    {machine:"M2", t:9, label:"C=9, w=1"}
  ],
  cmax: 9,
  readout: "Σ w·C = <b>35</b> (=3·6+1·8+1·9)",
  cmaxNote: "So sánh với mục tiêu Makespan: cùng Cmax=9, nhưng thứ tự job đổi chỗ để job trọng số cao (J1) hoàn thành sớm — làm giảm Σwᵢ·Cᵢ dù Cmax không đổi."
});

window.VARIANTS.push({
  id: "obj-energy", family: "obj", label: "Energy",
  title: "Energy Consumption — mục tiêu resource-based",
  tagline: "Tổng năng lượng tiêu thụ trên toàn bộ máy, tách thành 3 thành phần: năng lượng xử lý, năng lượng khi máy rảnh, và năng lượng setup/chuyển đổi.",
  why: "Sản xuất hiện đại (Industry 4.0/5.0) ngày càng chú trọng hiệu quả năng lượng và phát thải, không chỉ tốc độ. Nếu chỉ tối ưu makespan, thuật toán có thể chọn lịch chạy nhanh nhưng tốn nhiều điện (chạy máy công suất cao, bật/tắt liên tục gây tốn setup) — Eq. 9 buộc phải tính đúng cả phần năng lượng phát sinh khi máy không xử lý gì (idle) và khi chuyển đổi cấu hình (setup).",
  formulas: [
    { label: "Định nghĩa — Eq. 9 (Zhang et al., 2025), §3.2", tex: "E_{total} = \\sum_{i=1}^{n}\\sum_{j=1}^{m} \\big( E_{proc}^{ij} + E_{idle}^{ij} + E_{setup}^{ij} \\big)" }
  ],
  routingNote: "E<sub>proc</sub> = năng lượng xử lý job trên máy, E<sub>idle</sub> = năng lượng tiêu thụ khi máy rảnh (vẫn bật), E<sub>setup</sub> = năng lượng đổi khuôn/chuyển đổi giữa các job.",
  bar: {
    orientation: "h",
    unit: "kWh",
    groups: [
      { id:"M1", label:"M1", segments:[ {key:"proc",value:6,colorVar:"var(--job-1)"}, {key:"idle",value:2,colorVar:"var(--text-faint)"}, {key:"setup",value:1,colorVar:"var(--job-2)"} ] },
      { id:"M2", label:"M2", segments:[ {key:"proc",value:4,colorVar:"var(--job-1)"}, {key:"idle",value:4,colorVar:"var(--text-faint)"}, {key:"setup",value:1,colorVar:"var(--job-2)"} ] },
      { id:"M3", label:"M3", segments:[ {key:"proc",value:7,colorVar:"var(--job-1)"}, {key:"idle",value:1,colorVar:"var(--text-faint)"}, {key:"setup",value:1,colorVar:"var(--job-2)"} ] }
    ],
    legend: [
      { label:"E_proc (xử lý)", colorVar:"var(--job-1)" },
      { label:"E_idle (máy rảnh)", colorVar:"var(--text-faint)" },
      { label:"E_setup (chuyển đổi)", colorVar:"var(--job-2)" }
    ]
  },
  readout: "E_total = <b>27</b> kWh",
  cmaxNote: "M2 có E_idle cao nhất (4 kWh) dù tổng năng lượng bằng M1, M3 — gợi ý cơ hội tắt máy/hạ công suất khi rảnh để giảm E_total mà không đổi makespan."
});

window.VARIANTS.push({
  id: "obj-worker", family: "obj", label: "Worker Balance",
  title: "Worker-related Objectives — cân bằng khối lượng & idle time",
  tagline: "Nhóm mục tiêu human-centric: cực tiểu độ lệch workload giữa các worker (balance) và tổng thời gian rảnh của họ (idle).",
  why: "Nếu chỉ tối ưu makespan/năng lượng máy, một lịch có thể dồn phần lớn công việc thủ công cho 1-2 worker trong khi người khác gần như rảnh cả ca — gây mất công bằng, mệt mỏi và bất mãn. Xu hướng human-centric manufacturing (Industry 5.0) đưa yếu tố này thành mục tiêu tường minh thay vì chỉ là ràng buộc ngầm.",
  formulas: [
    { label: "Cân bằng workload — Eq. 10 (Zhang et al., 2025), §3.2", tex: "W_{balance} = \\max_k \\{\\, |L_k - \\bar{L}|\\, \\} \\ \\longrightarrow\\ \\min" },
    { label: "Tổng thời gian rảnh của worker — Eq. 10", tex: "W_{idle} = \\sum_{k \\in \\mathcal{W}} T_{idle}^{k} \\ \\longrightarrow\\ \\min" }
  ],
  routingNote: "L<sub>k</sub> = workload (giờ công) của worker k; L̄ = workload trung bình. Đường kẻ đứt ngang là mức trung bình L̄ — worker càng lệch xa đường này càng mất cân bằng.",
  bar: {
    orientation: "v",
    unit: "giờ",
    avgValue: 6.33,
    avgLabel: "L̄",
    groups: [
      { id:"W1", label:"Worker 1", value:8, colorVar:"var(--job-3)" },
      { id:"W2", label:"Worker 2", value:5, colorVar:"var(--job-3)" },
      { id:"W3", label:"Worker 3", value:6, colorVar:"var(--job-3)" }
    ]
  },
  readout: "W_balance = <b>1.67</b> giờ (Worker 1 lệch nhiều nhất)",
  cmaxNote: "L̄ = (8+5+6)/3 ≈ 6.33 giờ. |L1−L̄|≈1.67, |L2−L̄|≈1.33, |L3−L̄|≈0.33 → W_balance = max = 1.67 giờ (do Worker 1)."
});

window.VARIANTS.push({
  id: "obj-tardiness", family: "obj", label: "Tardiness",
  title: "Tardiness-related Objectives — mục tiêu quality-based",
  tagline: "Cực tiểu tổng độ trễ có trọng số so với hạn chót (due date) dᵢ của từng job — chỉ tính phần VƯỢT quá hạn, không phạt job xong sớm.",
  why: "Makespan không phân biệt được job xong đúng hạn hay trễ hạn — một lịch có Cmax nhỏ vẫn có thể khiến nhiều job giao trễ nếu due date được đặt gần nhau. Tardiness gắn trực tiếp với chất lượng dịch vụ khách hàng (SLA), nên hàm max{0, Cᵢ−dᵢ} đảm bảo chỉ phạt phần vượt hạn, không phạt job hoàn thành sớm.",
  formulas: [
    { label: "Định nghĩa — Eq. 11 (Zhang et al., 2025), §3.3", tex: "\\sum_{i=1}^{n} w_i \\max\\{0,\\ C_i - d_i\\} \\ \\longrightarrow\\ \\min" }
  ],
  routingNote: "Vạch đứt xám mảnh trên mỗi hàng là due date d<sub>i</sub> của job vừa hoàn thành ở đó. Phần thanh có gạch chéo đỏ là đoạn VƯỢT quá due date (tardy).",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3}, {job:"J2",machine:"M1",start:3,end:5}, {job:"J3",machine:"M1",start:5,end:7},
    {job:"J1",machine:"M2",start:3,end:5}, {job:"J2",machine:"M2",start:5,end:8}, {job:"J3",machine:"M2",start:8,end:10}
  ],
  dueDates: [
    {machine:"M2", t:6, label:"d₁=6"},
    {machine:"M2", t:7, label:"d₂=7"},
    {machine:"M2", t:9, label:"d₃=9"}
  ],
  tardyOverlays: [
    {machine:"M2", start:7, end:8},
    {machine:"M2", start:9, end:10}
  ],
  cmax: 10,
  readout: "Σ w·T = <b>2</b> (J1 đúng hạn, J2 trễ 1, J3 trễ 1)",
  cmaxNote: "J1: C=5 ≤ d1=6 → đúng hạn (không phạt). J2: C=8 > d2=7 → trễ 1. J3: C=10 > d3=9 → trễ 1. Tổng tardiness (w=1 mỗi job) = 2."
});

window.VARIANTS.push({
  id: "obj-fuzzy", family: "obj", label: "Fuzzy",
  title: "Fuzzy Objectives — mục tiêu cho môi trường bất định",
  tagline: "Khi thời gian xử lý không biết chính xác (chỉ ước lượng khoảng), Cmax cũng trở thành một số mờ (fuzzy number) thay vì một giá trị đơn.",
  why: "Trong thực tế, thời gian xử lý hiếm khi cố định tuyệt đối — máy có thể nhanh/chậm hơn dự kiến do biến động nguyên liệu, tay nghề công nhân, v.v. Nếu ép buộc dùng một con số duy nhất (crisp), mô hình sẽ đánh mất thông tin về độ bất định này. Số mờ tam giác biểu diễn cả kịch bản lạc quan, khả dĩ nhất, và bi quan trong cùng một đối tượng toán học.",
  formulas: [
    { label: "Định nghĩa — Eq. 12 (Zhang et al., 2025), §3.3", tex: "\\tilde{C}_{\\max} = (\\underline{c},\\ c,\\ \\bar{c})" }
  ],
  routingNote: "(c̲, c, c̄) là bộ ba số mờ tam giác: c̲ = kịch bản lạc quan (Cmax nhỏ nhất có thể), c = giá trị khả dĩ nhất (thường dùng làm ước lượng chính), c̄ = kịch bản bi quan (Cmax lớn nhất có thể).",
  fuzzy: { lower: 6, mode: 9, upper: 14, label: "C̃max" },
  readout: "C̃max = (6, 9, 14)",
  cmaxNote: "Độ \"nhọn\" của tam giác thể hiện độ chắc chắn: đáy càng hẹp (c̲ gần c̄) thì thời gian xử lý càng ít bất định."
});
