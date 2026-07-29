/* ---------------------------------------------------------------------
 * Algorithms tab — metaheuristics for multi-objective scheduling, ordered
 * from basic to advanced: GA (foundation) → VEGA (first MO attempt) →
 * NSGA-II (dominance-based, most cited) → NSGA-III (many-objective) →
 * MOEA/D (decomposition-based alternative) → PSO/MOPSO (swarm
 * intelligence paradigm) → Metaheuristic+RL (current research trend).
 * Grounded in §2.1 (MOEA taxonomy, Eq. 1–6) and §6 (Eq. 98) of
 * Zhang et al. (2025). Where the survey only names an algorithm/table
 * entry without giving its internal equations (PSO, MOPSO), the
 * mechanics shown are standard textbook concepts, explicitly marked as
 * such rather than presented as verbatim extracted equations.
 * ------------------------------------------------------------------- */
window.VARIANTS.push({
  id: "algo-ga", family: "algo", label: "GA cơ bản",
  title: "Giải thuật di truyền (GA) — nền tảng của mọi Evolutionary Algorithm",
  tagline: "Duy trì một quần thể (population) các lời giải mã hoá dạng 'chromosome', lặp lại chọn lọc → lai ghép → đột biến để dần 'tiến hoá' về lời giải tốt hơn.",
  why: "Không gian lời giải của scheduling (hoán vị thứ tự job, gán máy...) thường lớn tới mức không thể duyệt vét cạn hay giải chính xác bằng quy hoạch toán học trong thời gian hợp lý. GA mô phỏng chọn lọc tự nhiên: tổ hợp 'gen tốt' từ nhiều cá thể qua nhiều thế hệ để tìm lời giải gần-tối-ưu mà không cần đạo hàm hay cấu trúc bài toán đặc biệt. Gen et al. (2008) tổng hợp vai trò nền tảng này (§2.1.2, Zhang et al., 2025) — hầu hết MOEA trong khảo sát (NSGA-II, NSGA-III, MOEA/D...) đều kế thừa đúng vòng lặp 6 bước bên dưới, chỉ khác nhau ở bước 'Chọn lọc'.",
  formulas: [
    { label: "Mã hoá lời giải dạng hoán vị (permutation encoding) — khái niệm chung, không phải trích nguyên văn từ khảo sát", tex: "\\text{chromosome } = (\\pi(1), \\pi(2), \\dots, \\pi(n)) \\ \\text{— một thứ tự gia công } n \\text{ job}" }
  ],
  flow: {
    steps: ["Khởi tạo quần thể (mã hoá lời giải)", "Đánh giá fitness từng cá thể", "Chọn lọc cá thể tốt (selection)", "Lai ghép (crossover)", "Đột biến (mutation)", "Quần thể thế hệ mới"],
    loopBackIndex: 1,
    loopLabel: "Lặp lại cho thế hệ tiếp theo, đến khi hội tụ / đủ số thế hệ"
  },
  chips: {
    caption: "Ví dụ: 1 chromosome mã hoá thứ tự gia công 3 job dạng hoán vị (permutation encoding)",
    rows: [ { m: "NST", order: ["J2","J1","J3"] } ]
  },
  readout: "Mỗi cá thể = 1 lời giải khả thi; quần thể = nhiều lời giải song song",
  cmaxNote: "Với bài toán chỉ 1 mục tiêu (VD: chỉ tối thiểu Cmax), bước 'Chọn lọc' đơn giản là giữ lại cá thể có fitness tốt nhất. Khi có NHIỀU mục tiêu xung đột (Cmax vs năng lượng...), 'tốt nhất' không còn là một con số duy nhất — đây chính là vấn đề mà VEGA, NSGA-II, NSGA-III, MOEA/D (các tab kế tiếp) giải quyết theo những cách khác nhau."
});

window.VARIANTS.push({
  id: "algo-vega", family: "algo", label: "VEGA",
  title: "VEGA (Vector Evaluated GA, 1985) — GA đa mục tiêu đầu tiên",
  tagline: "Chia quần thể thành m nhóm con theo số mục tiêu; mỗi nhóm chỉ chọn lọc theo DUY NHẤT một hàm mục tiêu, rồi gộp lại để lai ghép chung.",
  why: "Trước VEGA, GA chỉ tối ưu 1 mục tiêu. Scheduling thực tế luôn có nhiều mục tiêu xung đột (makespan vs năng lượng...), cần cách 'phân công' áp lực chọn lọc cho từng mục tiêu. Nhưng Schaffer (1985) — trích trong §2.1.2, Zhang et al. (2025) — chỉ ra hạn chế cố hữu: VEGA không thể cân đối các thuộc tính giữa các mục tiêu con, chỉ tìm được các điểm cực trị (extreme point) trên biên tối ưu, và các nghiệm không trội (non-dominated) mà VEGA tạo ra không nhất thiết là không-trội-toàn-cục. Quần thể bị kéo hẳn về 2 cực trị, gần như bỏ trống vùng thoả hiệp ở giữa Pareto front — đây chính là động lực ra đời của MOGA và các MOEA dựa trên dominance sau này.",
  formulas: [
    { label: "Cơ chế chọn lọc VEGA (Schaffer, 1985), trích dẫn qua §2.1.2 — Zhang et al. (2025)", tex: "\\text{Population} \\to m \\text{ nhóm con}, \\quad \\text{nhóm } k \\text{ chọn lọc chỉ theo } f_k(x)" }
  ],
  scatter: {
    xLabel: "f1 — Makespan", yLabel: "f2 — Total energy", xMax: 10, yMax: 10,
    ariaLabel: "Minh hoạ thiên lệch chọn lọc của VEGA trong không gian mục tiêu",
    points: [
      { x: 1, y: 8, colorVar: "var(--job-1)", label: "A1" },
      { x: 1.6, y: 7.2, colorVar: "var(--job-1)", label: "A2" },
      { x: 8, y: 1, colorVar: "var(--job-3)", label: "B1" },
      { x: 7.2, y: 1.6, colorVar: "var(--job-3)", label: "B2" },
      { x: 4.6, y: 4.6, colorVar: "var(--text-faint)", dashed: true, label: "? (thoả hiệp)" }
    ]
  },
  readout: "Nhóm A dồn về trục f1 thấp, nhóm B dồn về trục f2 thấp — vùng giữa gần như trống",
  cmaxNote: "Điểm mờ viền đứt ở giữa biểu diễn một lời giải THOẢ HIỆP tốt (không cực đoan ở mục tiêu nào) mà VEGA hiếm khi tạo ra được, vì mỗi nhóm con chỉ 'nhìn thấy' và chọn lọc theo đúng 1 mục tiêu của riêng nó, không có cơ chế nào đánh giá cá thể theo CẢ HAI mục tiêu đồng thời."
});

window.VARIANTS.push({
  id: "algo-nsga2", family: "algo", label: "NSGA-II",
  title: "NSGA-II — Fast Non-dominated Sorting + Crowding Distance",
  tagline: "Phân tầng (sort) quần thể thành các 'front' theo quan hệ trội Pareto thực sự, rồi trong cùng 1 front ưu tiên cá thể nằm ở vùng THƯA (crowding distance lớn) để giữ đa dạng.",
  why: "VEGA chọn lọc theo từng mục tiêu riêng lẻ nên dễ lệch và không đảm bảo tính tối ưu Pareto toàn cục. NSGA-II (Deb et al., 2002) — trích trong §2.1.2, Zhang et al. (2025) — giải quyết bằng cách xếp hạng cá thể theo đúng quan hệ TRỘI (Definition 2) giữa các lời giải: cá thể không bị bất kỳ lời giải nào khác trội hơn được xếp Front 1 (ưu tiên cao nhất), phần còn lại xếp tiếp Front 2, 3... Cơ chế crowding distance sau đó ngăn quần thể 'dồn cục' vào một vùng của front, giữ đa dạng để cung cấp nhiều lựa chọn đánh đổi cho người ra quyết định.",
  formulas: [
    { label: "Quan hệ trội Pareto (Definition 2, Eq. 1) — Zhang et al. (2025)", tex: "x \\prec y \\iff \\forall i: f_i(x) \\le f_i(y) \\ \\text{và} \\ \\exists j: f_j(x) < f_j(y)" },
    { label: "Tập nghiệm Pareto tối ưu / Non-dominated Set (Definition 3, Eq. 2)", tex: "POS = \\{x \\in \\Omega \\mid \\nexists\\, y \\in \\Omega,\\ y \\prec x\\}" }
  ],
  scatter: {
    xLabel: "f1 — Makespan", yLabel: "f2 — Total energy", xMax: 10, yMax: 10,
    ariaLabel: "Phân tầng quần thể NSGA-II thành các front theo quan hệ trội",
    frontLine: [ {x:1,y:7}, {x:3,y:4}, {x:5,y:2.5}, {x:8,y:1.5} ],
    points: [
      { x: 1, y: 7, colorVar: "var(--accent)", label: "F1" },
      { x: 3, y: 4, colorVar: "var(--accent)", label: "F1" },
      { x: 5, y: 2.5, colorVar: "var(--accent)", label: "F1" },
      { x: 8, y: 1.5, colorVar: "var(--accent)", label: "F1" },
      { x: 2, y: 8, colorVar: "var(--job-2)", label: "F2" },
      { x: 4, y: 6, colorVar: "var(--job-2)", label: "F2" },
      { x: 7, y: 3, colorVar: "var(--job-2)", label: "F2" },
      { x: 5, y: 8, colorVar: "var(--job-4)", label: "F3" },
      { x: 8, y: 6, colorVar: "var(--job-4)", label: "F3" }
    ],
    legend: [
      { colorVar: "var(--accent)", label: "Front 1 (không ai trội — Pareto tốt nhất)" },
      { colorVar: "var(--job-2)", label: "Front 2 (bị Front 1 trội)" },
      { colorVar: "var(--job-4)", label: "Front 3 (bị Front 1, 2 trội)" }
    ]
  },
  readout: "4 điểm Front 1 nối liền nhau tạo thành đường Pareto front xấp xỉ tốt nhất",
  cmaxNote: "Với cùng ngân sách quần thể, NSGA-II luôn ưu tiên giữ lại toàn bộ Front 1 trước, rồi mới lấy thêm từ Front 2, 3... theo crowding distance — khác hẳn VEGA vốn không phân biệt được front nào 'tốt hơn' vì mỗi nhóm con chỉ nhìn theo 1 mục tiêu."
});

window.VARIANTS.push({
  id: "algo-nsga3", family: "algo", label: "NSGA-III",
  title: "NSGA-III — chọn lọc dựa trên điểm/đường tham chiếu (Reference Point)",
  tagline: "Rải một lưới đường tham chiếu đều khắp không gian mục tiêu đã chuẩn hoá, rồi ưu tiên giữ cá thể gần MỖI đường — đảm bảo phủ đều dù có rất nhiều mục tiêu (many-objective).",
  why: "Khi số mục tiêu tăng lên (4, 5, ...), gần như mọi cá thể trong quần thể trở thành không-trội lẫn nhau — áp lực chọn lọc thuần dominance của NSGA-II gần như mất tác dụng, và crowding distance không mở rộng tốt cho không gian nhiều chiều. Jain và Deb (2014) — trích trong §2.1.2, Zhang et al. (2025) — đề xuất NSGA-III dùng các điểm tham chiếu rải có chủ đích (structured reference points) để duy trì áp lực chọn lọc và độ phủ đồng đều ngay cả với bài toán many-objective; khảo sát ghi nhận NSGA-III phù hợp hơn NSGA-II khi số mục tiêu cần tối ưu lớn.",
  formulas: [
    { label: "Chuẩn hoá mục tiêu & liên kết đường tham chiếu gần nhất — khái niệm chung theo Jain và Deb (2014), trích qua §2.1.2 Zhang et al. (2025)", tex: "\\hat f_i(x) = \\frac{f_i(x) - z_i^{min}}{z_i^{max} - z_i^{min}}, \\quad x \\ \\text{liên kết với đường tham chiếu gần nhất}" }
  ],
  scatter: {
    xLabel: "f1 — Makespan", yLabel: "f2 — Total energy", xMax: 10, yMax: 10,
    ariaLabel: "Điểm tham chiếu NSGA-III rải khắp không gian mục tiêu, mỗi cá thể liên kết đường gần nhất",
    idealPoint: { x: 0, y: 0 },
    lines: [
      { x2: 10, y2: 1, label: "ref₁" },
      { x2: 7, y2: 4, label: "ref₂" },
      { x2: 4, y2: 7, label: "ref₃" },
      { x2: 1, y2: 10, label: "ref₄" }
    ],
    points: [
      { x: 9, y: 1.3, colorVar: "var(--accent)", label: "x₁" },
      { x: 6.5, y: 4.2, colorVar: "var(--job-2)", label: "x₂" },
      { x: 4.3, y: 6.8, colorVar: "var(--job-3)", label: "x₃" },
      { x: 1.3, y: 9, colorVar: "var(--job-4)", label: "x₄" }
    ],
    legend: [
      { colorVar: "var(--accent)", label: "Cá thể liên kết ref₁" },
      { colorVar: "var(--job-2)", label: "Cá thể liên kết ref₂" },
      { colorVar: "var(--job-3)", label: "Cá thể liên kết ref₃" },
      { colorVar: "var(--job-4)", label: "Cá thể liên kết ref₄" }
    ]
  },
  readout: "Mỗi đường tham chiếu 'kéo' về đúng 1 cá thể — không đường nào bị bỏ trống",
  cmaxNote: "So với NSGA-II (tab trước): NSGA-II ưu tiên vùng THƯA bằng crowding distance (một đại lượng cục bộ, dễ mất tác dụng khi mọi cá thể đều không-trội lẫn nhau ở nhiều chiều); NSGA-III thay bằng lưới tham chiếu CỐ ĐỊNH trước, ép quần thể phải phủ đều theo đúng cấu trúc lưới đó — ổn định hơn khi số mục tiêu lớn."
});

window.VARIANTS.push({
  id: "algo-moead", family: "algo", label: "MOEA/D",
  title: "MOEA/D — phân rã thành các bài toán đơn mục tiêu (Decomposition)",
  tagline: "Biến 1 bài toán đa mục tiêu thành N bài toán đơn mục tiêu con (subproblem); mỗi subproblem gắn với 1 vector trọng số λ hướng về một phần khác nhau của Pareto front, cùng tiến hoá song song.",
  why: "Cách tiếp cận dominance-based (NSGA-II/III) chọn lọc gián tiếp qua quan hệ trội. Zhang và Li (2007) — trích trong §2.1.1, Zhang et al. (2025) — đề xuất hướng khác rõ ràng và trực tiếp hơn: mỗi vector trọng số λ định nghĩa MỘT hướng ưu tiên cụ thể trong không gian mục tiêu, biến bài toán đa mục tiêu thành nhiều bài toán đơn mục tiêu độc lập nhưng có thể giải song song và trao đổi thông tin qua các 'hàng xóm' gần nhau về không gian trọng số (đồng tiến hoá / co-evolution).",
  formulas: [
    { label: "Weighted Sum approach (Eq. 4, §2.1.1) — Hillermeier (2001), trích qua Zhang et al. (2025)", tex: "\\min g^{ws}(x|\\lambda) = \\sum_{i=1}^{m} \\lambda_i f_i(x)" },
    { label: "Tchebycheff approach (Eq. 5, §2.1.1)", tex: "\\min g^{te}(x|\\lambda,z^{*}) = \\max_{i}\\{\\lambda_i |f_i(x) - z_i^{*}|\\}, \\ x \\in \\Omega" },
    { label: "Penalty-based Boundary Intersection — PBI (Eq. 6, §2.1.1) — Zhang và Li (2007)", tex: "g^{pbi}(x|\\lambda,z^{*}) = d_1 + \\theta d_2" }
  ],
  scatter: {
    xLabel: "f1 — Makespan", yLabel: "f2 — Total energy", xMax: 10, yMax: 10,
    ariaLabel: "Các vector trọng số MOEA/D phân rã bài toán thành subproblem, mỗi subproblem hội tụ về 1 nghiệm",
    idealPoint: { x: 0, y: 0 },
    lines: [
      { x2: 9, y2: 2, label: "λ₁=(0.8,0.2)" },
      { x2: 5, y2: 5, label: "λ₂=(0.5,0.5)" },
      { x2: 2, y2: 9, label: "λ₃=(0.2,0.8)" }
    ],
    points: [
      { x: 8.5, y: 2.3, colorVar: "var(--accent)", label: "x₁*" },
      { x: 5, y: 5.2, colorVar: "var(--job-2)", label: "x₂*" },
      { x: 2.2, y: 8.6, colorVar: "var(--job-3)", label: "x₃*" }
    ],
    legend: [
      { colorVar: "var(--accent)", label: "Subproblem λ₁ → nghiệm x₁*" },
      { colorVar: "var(--job-2)", label: "Subproblem λ₂ → nghiệm x₂*" },
      { colorVar: "var(--job-3)", label: "Subproblem λ₃ → nghiệm x₃*" }
    ]
  },
  readout: "Mỗi vector trọng số λ ứng với đúng 1 subproblem đơn mục tiêu, hội tụ về 1 điểm trên front",
  cmaxNote: "Trực quan trông giống tab NSGA-III (cũng có các 'đường toả ra từ gốc'), nhưng bản chất khác nhau: đường của NSGA-III chỉ dùng để LIÊN KẾT/đếm mật độ cá thể không-trội đã có; đường λ của MOEA/D trực tiếp ĐỊNH NGHĨA một hàm mục tiêu đơn (Eq. 4/5/6) mà subproblem đó phải tối ưu — quần thể MOEA/D không cần khái niệm 'trội' để chọn lọc."
});

window.VARIANTS.push({
  id: "algo-pso", family: "algo", label: "PSO / MOPSO",
  title: "Particle Swarm Optimization (PSO) & MOPSO — trí tuệ bầy đàn",
  tagline: "Mỗi lời giải là một 'hạt' (particle) có vị trí + vận tốc; hạt di chuyển dựa theo kinh nghiệm tốt nhất CỦA CHÍNH NÓ (pbest) và tốt nhất của CẢ ĐÀN (gbest), dần hội tụ về vùng lời giải tốt.",
  why: "Khác với GA (tạo cá thể mới bằng lai ghép/đột biến ngẫu nhiên), PSO di chuyển các hạt có định hướng theo 'quán tính + bị kéo về 2 điểm tốt đã biết', thường hội tụ nhanh cho không gian liên tục/rời rạc đơn giản. Bảng thống kê của khảo sát (Zhang et al., 2025) ghi nhận PSO/MOPSO được dùng rộng rãi cho FSP/PFSP/HFSP (Anjana et al., 2020; Hassanzadeh et al., 2016; Wang et al., 2024 — multi-objective discrete PSO) như một nhánh 'Swarm Intelligence' (SI) song song với các Evolutionary Algorithm (EA). Với đa mục tiêu, MOPSO cần thêm một 'external archive' lưu các leader không-trội để mỗi hạt có nhiều lựa chọn gbest khác nhau thay vì chỉ một.",
  formulas: [
    { label: "Công thức cập nhật PSO chuẩn — khái niệm phổ biến (không trích nguyên văn; khảo sát chỉ liệt kê PSO/MOPSO như một nhóm thuật toán SI trong bảng thống kê §4–5)", tex: "v_{t+1} = w\\,v_t + c_1 r_1 (p_{best}-x_t) + c_2 r_2 (g_{best}-x_t), \\quad x_{t+1} = x_t + v_{t+1}" }
  ],
  scatter: {
    xLabel: "f1 — Makespan", yLabel: "f2 — Total energy", xMax: 10, yMax: 10,
    ariaLabel: "Một hạt PSO di chuyển từ vị trí hiện tại về phía pbest và gbest",
    lines: [
      { x1: 7, y1: 7, x2: 6, y2: 6, label: "→ pbest" },
      { x1: 7, y1: 7, x2: 2, y2: 2, label: "→ gbest" }
    ],
    arrows: [ { x1: 7, y1: 7, x2: 4, y2: 4 } ],
    points: [
      { x: 2, y: 2, star: true, colorVar: "var(--accent)", label: "gbest (cả đàn)" },
      { x: 6, y: 6, colorVar: "var(--text-faint)", dashed: true, label: "pbestᵢ" },
      { x: 7, y: 7, colorVar: "var(--job-2)", label: "xᵢ(t)" },
      { x: 4, y: 4, colorVar: "var(--job-2)", label: "xᵢ(t+1)" }
    ],
    legend: [
      { colorVar: "var(--accent)", label: "gbest — tốt nhất toàn đàn (ngôi sao)" },
      { colorVar: "var(--text-faint)", label: "pbest — tốt nhất của riêng hạt i" },
      { colorVar: "var(--job-2)", label: "Vị trí hạt i trước/sau khi cập nhật" }
    ]
  },
  readout: "Hạt i di chuyển từ (7,7) đến (4,4) — bị kéo bởi cả pbest lẫn gbest",
  cmaxNote: "Với MOPSO (bản đa mục tiêu), không có 1 gbest duy nhất mà có cả một 'external archive' các leader không-trội; mỗi hạt chọn ngẫu nhiên 1 leader trong archive làm gbest tạm thời cho bước cập nhật đó, giúp cả đàn lan toả theo nhiều hướng của Pareto front thay vì dồn về 1 điểm."
});

window.VARIANTS.push({
  id: "algo-hybrid-rl", family: "algo", label: "Metaheuristic + RL",
  title: "Kết hợp Metaheuristic với Reinforcement Learning (Q-learning)",
  tagline: "Một agent RL (thường là Q-learning) 'bọc ngoài' vòng lặp tiến hoá gốc: ở mỗi bước, nó quan sát trạng thái quần thể rồi CHỌN toán tử/tham số cho metaheuristic nền chạy độc lập vài bước, thay vì cố định trước — giúp thuật toán tự thích nghi theo tình huống hiện tại. Khảo sát đánh giá đây là hướng bổ trợ nổi bật nhất cho dynamic scheduling (§7).",
  why: "Zhang et al. (2025, mở đầu §6) chỉ ra 2 hạn chế cố hữu của metaheuristic thuần tuý: (1) <b>không 'nhớ' được kinh nghiệm giữa các lần chạy</b> — do tính toán nặng và không lưu lại tham số tối ưu, mỗi problem instance mới đều phải khởi tạo và dò tham số lại từ đầu, response time cao; (2) <b>khả năng tổng quát hoá hạn chế</b> — tham số tối ưu cho quy mô bài toán này thường không còn tối ưu khi đổi quy mô khác, khó transfer. Tích hợp Q-learning giải quyết cả hai bằng cách coi 'trạng thái quần thể hiện tại' là state, 'chọn toán tử/tham số nào tiếp theo' là action, và 'mức cải thiện fitness' là reward — bảng Q chính là bộ 'nhớ' kinh nghiệm mà metaheuristic thuần tuý không có, tự động cân bằng exploration/exploitation và hội tụ nhanh hơn bản gốc. Đổi lại, cần thiết kế thêm state/action space và bảng Q cần thời gian 'khởi động' trước khi khai thác hiệu quả — chưa có bằng chứng rộng rãi rằng chính sách học được transfer tốt sang quy mô bài toán khác (gap còn tồn tại, §7.2).",
  formulas: [
    { label: "Q-learning update rule (Eq. 98, §6.1) — Clifton và Laber (2020), trích qua Zhang et al. (2025)", tex: "Q(s_t,a_t) \\leftarrow Q(s_t,a_t) + \\alpha\\big[r_t + \\gamma \\max_a Q(s_{t+1},a) - Q(s_t,a_t)\\big]" }
  ],
  routingNote: "Ví dụ số minh hoạ (tự xây dựng để trực quan hoá Eq. 98, không lấy từ bài báo): α=0.1, γ=0.9. Agent ở trạng thái s₀ (quần thể đa dạng cao) chọn a₁ (crossover-nặng); sau 1 bước GA, fitness cải thiện cho thưởng r₀=5, quần thể chuyển sang s₁ nơi max Q(s₁,·)=0. Cập nhật: Q(s₀,a₁) ← 0 + 0.1×[5 + 0.9×0 − 0] = 0.5. Lần sau gặp lại s₀, agent ưu tiên chọn lại a₁ vì Q-table đã 'nhớ' tổ hợp này từng cải thiện fitness — điều mà metaheuristic thuần tuý không có.",
  nestedFlow: {
    before: ["Quan sát trạng thái sₜ (đặc trưng quần thể hiện tại)", "Chọn hành động aₜ (toán tử/tham số) bằng ε-greedy"],
    inner: {
      title: "Metaheuristic nền (GA/PSO/VNS...) chạy độc lập theo aₜ vừa chọn",
      steps: ["Selection", "Crossover", "Mutation"],
      loopLabel: "vài thế hệ/bước nội bộ, không cần RL can thiệp"
    },
    after: ["Nhận thưởng rₜ (Δ fitness / Pareto front)", "Cập nhật Q(sₜ,aₜ) theo Eq. 98"],
    outerLoopLabel: "Sang trạng thái sₜ₊₁ → agent chọn lại aₜ₊₁ cho vòng tiếp theo"
  },
  readout: "Vòng lặp Q-learning (viền cam nét đứt) 'bọc ngoài' vòng lặp metaheuristic gốc (viền xanh lá, GA/PSO/VNS...)",
  cmaxNote: "So với GA cơ bản (tab đầu tiên): khối giữa của sơ đồ bên trên (viền nét đứt) chính là bước 'Chọn lọc/Lai ghép/Đột biến' của GA chạy y nguyên như cũ — Q-learning không thay thế metaheuristic, mà đóng vai trò 'bộ điều khiển' quyết định NÊN dùng toán tử/tham số nào trước khi giao lại cho vòng trong tự chạy. Ba mẫu hình tích hợp lặp lại trong khảo sát (§6.1–6.2):" +
    '<div class="compare-wrap" style="margin-top:8px"><table class="compare">' +
    '<thead><tr><th>Mẫu hình tích hợp</th><th>Q-learning điều khiển gì</th><th>Ví dụ nghiên cứu (§6.1–6.2)</th></tr></thead>' +
    '<tbody>' +
    '<tr><td>Guide VNS</td><td>Chọn cấu trúc lân cận (neighbourhood structure) cho Variable Neighbourhood Search</td><td>Zhang et al. (2024b); Zhang et al. (2023a); Li et al. (2022)</td></tr>' +
    '<tr><td>Adaptive parameter/operator tuning</td><td>Điều chỉnh động tham số, hoặc chọn giữa nhiều thuật toán nền (ABC/GA/PSO/IG/Jaya)</td><td>Tao et al. (2023); Yu H. et al. (2024); Tang et al. (2024) — double Q-learning tinh chỉnh NSGA-III</td></tr>' +
    '<tr><td>Guide quần thể con (population-level)</td><td>Định hướng cả một nhóm cá thể, hoặc phân chia vai trò exploration/exploitation giữa 2 cơ chế học</td><td>Zhang và Cai (2023) — dual-population GA; Chen et al. (2023) — clone selection + Q-learning</td></tr>' +
    '</tbody></table></div>' +
    '<div class="routing-note" style="margin-top:8px">Lưu ý phạm vi: He et al. (2021, Jaya+opposition learning) và Kamali et al. (2023, bio-immune multi-agent) xuất hiện gần các nghiên cứu RL trong §6.2 nhưng KHÔNG tích hợp RL trực tiếp; Abedi et al. (2020) dùng một Artificial Neural Network đã huấn luyện (học có giám sát), không phải Q-learning.</div>'
});

