/* ---------------------------------------------------------------------
 * Constraints tab — hard scheduling constraints described across §4
 * (FSP/HFSP/DFSP) and §5 (JSP/FJSP) of Zhang et al. (2025). Each entry
 * illustrates one recurring constraint type with a grounded citation
 * plus a small illustrative example (own construction, not from the
 * paper) showing both a valid schedule and — where useful — what an
 * INVALID placement would look like (dashed/hatched "🚫" overlay).
 * ------------------------------------------------------------------- */
window.VARIANTS.push({
  id: "con-precedence", family: "constraint", label: "Precedence",
  title: "Ràng buộc trình tự operation (Precedence)",
  tagline: "Operation sau của một job không được bắt đầu trước khi operation liền trước của CHÍNH job đó hoàn thành.",
  why: "Nếu bỏ ràng buộc này, lịch có thể xếp một công đoạn (VD: đóng gói) chạy trước công đoạn nó phụ thuộc (VD: gia công thô) — vô nghĩa về mặt vật lý vì bán thành phẩm chưa tồn tại ở dạng cần thiết. Đây là ràng buộc nền tảng nhất, lặp lại trong hầu hết mọi mô hình toán mà khảo sát trình bày: JSP, FJSP, FJSP mờ, và DFJSP.",
  formulas: [
    { label: "Dạng chuẩn — khớp ngữ nghĩa Eq. 68–69 (JSP, §5.1.1), Eq. 77 (FJSP, §5.2.1), Eq. 90 (FJSP, §5.2), Eq. 94 (DFJSP, §5.3) — Zhang et al. (2025)", tex: "C_{i,j} \\ge C_{i,j-1} + p_{i,j}, \\qquad S_{i,1} \\ge 0 \\quad \\forall i" }
  ],
  routingNote: "J1: O₁₁ trên M1 (t=0→3), O₁₂ trên M2 chỉ được phép bắt đầu từ t=3 trở đi vì O₁₁ vừa kết thúc. Khối viền đứt là một cách xếp KHÔNG hợp lệ: O₁₂ cố bắt đầu tại t=1, trước khi O₁₁ xong.",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3}, {job:"J2",machine:"M1",start:3,end:5}, {job:"J3",machine:"M1",start:5,end:7},
    {job:"J1",machine:"M2",start:3,end:6}, {job:"J2",machine:"M2",start:6,end:8}, {job:"J3",machine:"M2",start:8,end:10}
  ],
  ghostOps: [ {job:"J1",machine:"M2",start:1,end:3,label:"🚫 O₁₂ (chưa hợp lệ)"} ],
  ghostLegend: "Vi phạm precedence (không hợp lệ)",
  cmax: 10,
  readout: "✅ Lịch hợp lệ — mọi operation tôn trọng precedence",
  cmaxNote: "Nếu O₁₂ thực sự bắt đầu tại t=1 (khối viền đứt), bán thành phẩm của J1 chưa được gia công xong ở M1 (O₁₁ chạy tới t=3) — vi phạm Eq. 68–69/77/90/94, lịch bị coi là infeasible và bị loại khỏi không gian tìm kiếm ngay từ bước decode."
});

window.VARIANTS.push({
  id: "con-machine-capacity", family: "constraint", label: "Machine Capacity",
  title: "Ràng buộc năng lực máy (Machine Capacity / No-Overlap)",
  tagline: "Mỗi máy là một tài nguyên đơn (unary resource): chỉ xử lý được đúng MỘT operation tại một thời điểm.",
  why: "Đây là ràng buộc vật lý cơ bản nhất của mọi mô hình scheduling. Nếu bỏ qua, thuật toán tối ưu có thể 'chồng' nhiều job lên cùng một máy cùng lúc để giảm Cmax một cách giả tạo — kết quả không thể thực thi trong nhà máy thật. FSP liệt kê tường minh ràng buộc (1)+(2) này trong §4.1.1; JSP và FJSP mã hoá lại bằng biến quyết định nhị phân.",
  formulas: [
    { label: "FSP — ràng buộc (1)+(2), §4.1.1 (Zhang et al., 2025)", tex: "\\text{(1) mỗi máy xử lý 1 job/lúc} \\qquad \\text{(2) mỗi job dùng 1 máy/lúc}" },
    { label: "JSP — Eq. 73–74, §5.1.1; FJSP — Eq. 95, §5.2 (Zhang et al., 2025)", tex: "\\sum_{k=1}^{m} y_{i,j,k} = 1 \\ \\forall i,j, \\qquad \\nexists\\, (i,j) \\ne (k,h): [S_{ij}, C_{ij}) \\cap [S_{kh}, C_{kh}) \\ne \\emptyset \\ \\text{trên cùng máy}" }
  ],
  routingNote: "M1 xử lý J1 (t=0→3) rồi J2 (t=3→6) rồi J3 (t=6→8) — tuần tự, không chồng lấn. Khối viền đứt minh hoạ một cách xếp KHÔNG hợp lệ: J2 cố chạy từ t=1→4, chồng lên J1 đang xử lý.",
  machines: [{id:"M1",label:"M1"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3}, {job:"J2",machine:"M1",start:3,end:6}, {job:"J3",machine:"M1",start:6,end:8}
  ],
  ghostOps: [ {job:"J2",machine:"M1",start:1,end:4,label:"🚫 J2 (chồng lịch)"} ],
  ghostLegend: "Vi phạm machine-capacity (chồng lịch)",
  cmax: 8,
  readout: "✅ Không có 2 operation nào chồng thời gian trên cùng 1 máy",
  cmaxNote: "Khối viền đứt (t=1→4) chồng lấn cả với J1 (0→3) lẫn J2 thật (3→6) — một máy vật lý không thể đồng thời gia công 2 job, nên cách xếp này bị loại ngay ở bước kiểm tra tính khả thi."
});

window.VARIANTS.push({
  id: "con-no-preemption", family: "constraint", label: "No-Preemption",
  title: "Ràng buộc không được ngắt giữa chừng (No-Preemption)",
  tagline: "Một khi operation đã bắt đầu chạy trên máy, nó phải chạy liên tục tới khi hoàn thành — không được tạm dừng để nhường máy cho job khác rồi quay lại sau.",
  why: "Ràng buộc (4) 'No preemption is allowed' (§4.1.1, FSP) đảm bảo mô hình phản ánh đúng thực tế của nhiều dây chuyền vật lý: dừng nửa chừng một công đoạn gia công/hàn/sơn thường phá hỏng chi tiết hoặc tốn chi phí khởi động lại rất lớn. Eq. 70 (§5.1.1, JSP) mở rộng cùng ràng buộc này sang mô hình job-shop tổng quát.",
  formulas: [
    { label: "FSP — ràng buộc (4), §4.1.1; JSP — Eq. 70, §5.1.1 (Zhang et al., 2025)", tex: "\\text{operation bắt đầu tại } S_{ij} \\Rightarrow \\text{chạy liên tục, không ngắt quãng, tới } C_{ij} = S_{ij} + p_{ij}" }
  ],
  routingNote: "J1 chạy liên tục trên M1 từ t=0 đến t=5. Khối viền đứt ở giữa minh hoạ một cách xếp KHÔNG hợp lệ: J2 'chen ngang' vào khoảng t=2→3, tạm ngắt J1 rồi cho J1 chạy tiếp sau đó.",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:5}, {job:"J2",machine:"M2",start:0,end:2}, {job:"J3",machine:"M2",start:2,end:4},
    {job:"J1",machine:"M2",start:5,end:7}
  ],
  ghostOps: [ {job:"J2",machine:"M1",start:2,end:3,label:"🚫 J2 chen ngang"} ],
  ghostLegend: "Vi phạm no-preemption (chen ngang giữa chừng)",
  cmax: 7,
  readout: "✅ J1 chạy liên tục 5 đơn vị thời gian, không bị tách đoạn",
  cmaxNote: "Nếu J2 thực sự chen được vào t=2→3 (khối viền đứt), J1 sẽ bị tách thành 2 đoạn rời rạc [0,2) và [3,5) — vi phạm Eq. 70/ràng buộc (4). Với nhiều quy trình vật lý (nung, sơn, hàn), việc dừng giữa chừng như vậy đơn giản là bất khả thi."
});

window.VARIANTS.push({
  id: "con-blocking", family: "constraint", label: "Blocking",
  title: "Ràng buộc Blocking (buffer giới hạn/không có giữa các công đoạn)",
  tagline: "Khi công đoạn kế tiếp chưa rảnh và không còn chỗ chứa tạm (buffer), job đã xử lý xong vẫn phải 'ở lại' máy hiện tại — máy đó bị khoá (blocked) dù không còn xử lý gì.",
  why: "Blocking phản ánh giới hạn không gian thực tế trên sàn nhà máy (không đủ chỗ chứa bán thành phẩm giữa 2 trạm). Nếu bỏ qua, thuật toán sẽ tính Cmax thấp hơn thực tế vì ngầm giả định job có thể 'biến mất' khỏi máy ngay khi xử lý xong, dù trạm sau chưa kịp nhận. Khảo sát ghi nhận nhiều nghiên cứu năng lượng-hiệu quả gắn liền với blocking: Boufellouh và Belkaid (2023) — FSP tiết kiệm năng lượng có blocking và vận chuyển không va chạm; Öztop et al. — thuật toán thích ứng cho cả 'idle-free FSP' lẫn 'blocking FSP'; Lu et al. (2022) — DPFSP tiết kiệm năng lượng với buffer hữu hạn; Zhao et al. (2024) — DFSP tiết kiệm năng lượng có blocking.",
  formulas: [
    { label: "Dạng chuẩn của ràng buộc blocking (job chỉ thực sự 'rời' máy khi trạm sau sẵn sàng)", tex: "C_{i,j}^{\\text{rời máy}} = \\max\\big(C_{i,j}^{\\text{xử lý xong}},\\ S_{i,j+1}\\big)" }
  ],
  routingNote: "M2 đang bận với một job trước đó tới t=5. J1 xử lý xong trên M1 tại t=3, nhưng vì M2 chưa rảnh và không có buffer chứa tạm, J1 vẫn phải 'nằm' trên M1 tới t=5 (khối bán trong suốt) trước khi thực sự chuyển sang M2.",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"}],
  ops: [
    {job:"J2",machine:"M2",start:0,end:5}, {job:"J1",machine:"M1",start:0,end:3}, {job:"J1",machine:"M2",start:5,end:8}
  ],
  holdOverlays: [ {machine:"M1", start:3, end:5, label:"Bị block (chờ M2 rảnh)", colorVar:"var(--danger)"} ],
  holdLegend: "Blocked — máy giữ job dù đã xử lý xong",
  holdColorVar: "var(--danger)",
  cmax: 8,
  cmaxNote: "Không có blocking, J1 lẽ ra 'giải phóng' M1 ngay tại t=3. Vì buffer giữa M1→M2 bằng 0 (hoặc đã đầy) và M2 bận tới t=5, M1 bị chiếm dụng thêm 2 đơn vị thời gian một cách không sinh sản — makespan thực tế cao hơn so với mô hình bỏ qua blocking."
});

window.VARIANTS.push({
  id: "con-sequence-setup", family: "constraint", label: "Sequence-Dependent Setup",
  title: "Ràng buộc thời gian chuyển đổi phụ thuộc trình tự (Sequence-Dependent Setup Time)",
  tagline: "Khi hai job liên tiếp trên cùng một máy thuộc loại/khuôn khác nhau, máy cần thêm thời gian setup (đổi khuôn/công cụ) — độ dài setup phụ thuộc vào CẶP job (job trước → job sau), không phải hằng số cố định.",
  why: "Bỏ qua setup time khiến makespan tính toán thấp hơn thực tế và có thể khiến thuật toán xếp liên tiếp các job đòi hỏi đổi khuôn liên tục, gây lãng phí thời gian chuyển đổi trong sản xuất thật. Khảo sát ghi nhận đây là một trong các ràng buộc thực tế được nghiên cứu nhiều nhất, xuất hiện xuyên suốt cả 4 họ bài toán: FSP (Anjana et al., 2020), PFSP (Xin et al., 2021), HFSP (Behnamian et al., 2009), và FJSP (Basiri et al., 2020) — luôn đi kèm mục tiêu makespan hoặc năng lượng.",
  formulas: [
    { label: "Dạng chuẩn của ràng buộc setup phụ thuộc trình tự", tex: "S_{i,j} \\ge C_{h,j} + t_{h \\to i,\\,j}, \\qquad t_{h \\to i,\\,j} = \\text{thời gian chuyển đổi từ job } h \\text{ sang job } i \\text{ trên máy } j" }
  ],
  routingNote: "J1 (loại A) và J2 (loại B) chạy liên tiếp trên M1: sau khi J1 xong tại t=3, máy cần 1 đơn vị thời gian setup (đổi khuôn A→B) trước khi J2 bắt đầu tại t=4. J3 cũng thuộc loại B nên chạy tiếp ngay sau J2 mà KHÔNG cần setup.",
  machines: [{id:"M1",label:"M1"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3}, {job:"J2",machine:"M1",start:4,end:7}, {job:"J3",machine:"M1",start:7,end:9}
  ],
  holdOverlays: [ {machine:"M1", start:3, end:4, label:"Setup (đổi khuôn A→B)", colorVar:"var(--job-2)"} ],
  holdLegend: "Setup time (phụ thuộc trình tự)",
  holdColorVar: "var(--job-2)",
  cmax: 9,
  cmaxNote: "J2→J3 không cần setup vì cùng loại B — minh hoạ đúng tính chất 'phụ thuộc trình tự' (sequence-dependent): độ dài setup (hoặc có/không setup) phụ thuộc vào CẶP job liền kề trên máy, chứ không phải một hằng số cố định áp dụng cho mọi lượt chuyển đổi."
});

window.VARIANTS.push({
  id: "con-hard-deadline", family: "constraint", label: "Hard Deadline",
  title: "Ràng buộc hạn chót cứng (No-Tardiness / Hard Deadline)",
  tagline: "Mọi job PHẢI hoàn thành trước hạn chót dᵢ. Khác với mục tiêu Tardiness (tab Objectives), ở đây trễ hạn không bị 'phạt điểm' mà khiến toàn bộ lịch trở thành KHÔNG khả thi (infeasible).",
  why: "Trong hợp đồng có điều khoản phạt cứng hoặc giao hàng just-in-time nghiêm ngặt (linh kiện y tế, hàng không...), một lịch trễ hạn dù chỉ 1 đơn vị thời gian là vô giá trị — không thể bù bằng cách tối ưu tốt các mục tiêu khác. Eq. 67 (§5.1.1, JSP, Zhang et al., 2025) biến due date từ một thành phần trong hàm mục tiêu (soft, có thể vi phạm và bị phạt) thành một ràng buộc cứng (hard) phải thoả mãn tuyệt đối.",
  formulas: [
    { label: "Eq. 67 (Zhang et al., 2025), §5.1.1 JSP — no-tardiness constraint", tex: "C_i - d_i < 0, \\qquad \\forall i" }
  ],
  routingNote: "Vạch đứt đỏ xuyên suốt biểu đồ là hạn chót dᵢ của từng job. Cả 3 job đều hoàn thành TRƯỚC vạch của mình (Cᵢ < dᵢ) nên lịch khả thi. Nếu bất kỳ Cᵢ nào chạm hoặc vượt vạch, lịch bị loại ngay lập tức, không phân biệt mức độ vi phạm.",
  machines: [{id:"M1",label:"M1"},{id:"M2",label:"M2"}],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3}, {job:"J2",machine:"M1",start:3,end:5}, {job:"J3",machine:"M1",start:5,end:7},
    {job:"J1",machine:"M2",start:3,end:5}, {job:"J2",machine:"M2",start:5,end:7}, {job:"J3",machine:"M2",start:7,end:9}
  ],
  markers: [
    {t:6, kind:"deadline", label:"d₁=6"},
    {t:8, kind:"deadline", label:"d₂=8"},
    {t:10, kind:"deadline", label:"d₃=10"}
  ],
  cmax: 9,
  readout: "✅ C₁=5<6, C₂=7<8, C₃=9<10 → mọi Cᵢ − dᵢ < 0 (lịch khả thi)",
  cmaxNote: "So với tab Objectives → Tardiness: ở đó lịch VẪN được chấp nhận dù trễ hạn (chỉ cộng dồn phạt Σwᵢ·max{0,Cᵢ−dᵢ} vào hàm mục tiêu); ở đây bất kỳ Cᵢ ≥ dᵢ nào cũng khiến lịch bị loại thẳng khỏi tập nghiệm khả thi, bất kể các mục tiêu khác (makespan, năng lượng, ...) tốt đến đâu."
});

window.VARIANTS.push({
  id: "con-dual-resource", family: "constraint", label: "Dual Resource",
  title: "Ràng buộc tài nguyên kép: Máy + Nhân công (Dual Resource Constraint)",
  tagline: "Một operation chỉ chạy được khi CẢ máy phù hợp lẫn một worker rảnh cùng lúc đảm nhiệm — thiếu một trong hai tài nguyên thì operation không thể bắt đầu.",
  why: "HFSP truyền thống chỉ ràng buộc máy là tài nguyên đơn, bỏ qua việc máy vẫn cần người vận hành. Nếu không mô hình hoá worker như một tài nguyên độc lập, lịch có thể phân bổ nhiều máy chạy song song trong khi thực tế không đủ nhân công để đứng máy — không thể thực thi. Geng et al. (2020) mô hình hoá HFSP với ràng buộc tài nguyên kép (dual resource), khai thác tính linh hoạt kép của cả máy lẫn worker (§4.3, Zhang et al., 2025).",
  formulas: [
    { label: "Eq. 39, 42, 45 (Zhang et al., 2025), §4.3.1 HFSP với worker constraints", tex: "\\sum_{w=1}^{n_w}\\sum_{m=1}^{n_m} y_{ijmw} = 1, \\quad \\forall i,j" }
  ],
  routingNote: "Mỗi operation 'tô màu' đồng thời 2 hàng: một hàng Máy và một hàng Nhân công, cho cùng khoảng thời gian — biểu thị việc chiếm dụng CẢ HAI tài nguyên cùng lúc. Worker 1 được tái sử dụng cho J3 sau khi rảnh tại t=3.",
  machines: [
    {id:"M1",label:"M1",group:"Máy"}, {id:"M2",label:"M2",group:"Máy"},
    {id:"W1",label:"Worker 1",group:"Nhân công"}, {id:"W2",label:"Worker 2",group:"Nhân công"}
  ],
  ops: [
    {job:"J1",machine:"M1",start:0,end:3}, {job:"J1",machine:"W1",start:0,end:3},
    {job:"J2",machine:"M2",start:0,end:4}, {job:"J2",machine:"W2",start:0,end:4},
    {job:"J3",machine:"M1",start:3,end:6}, {job:"J3",machine:"W1",start:3,end:6}
  ],
  cmax: 6,
  readout: "✅ Mỗi operation luôn khớp đôi (1 máy + 1 worker) trong cùng khung giờ",
  cmaxNote: "Worker 1 xử lý J1 (0→3) rồi J3 (3→6) — tuần tự, không chồng lấn, minh hoạ ràng buộc 'mỗi worker xử lý ≤1 operation/thời điểm' (Eq. 43). Nếu chỉ kiểm tra máy mà bỏ qua worker, thuật toán có thể (sai) cho rằng J3 có thể bắt đầu ngay từ t=0 trên M1 miễn máy rảnh — thực tế Worker 1 phải xong J1 trước đã."
});
