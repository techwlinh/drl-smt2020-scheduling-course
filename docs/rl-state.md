## 1. Tổng Quan: Bài Toán Scheduling Dưới Góc Nhìn DRL
---

Bài toán Scheduling (lập lịch) là một bài toán tối ưu tổ hợp (combinatorial optimization), trong đó mục tiêu là **phân bổ các tài nguyên (resources) cho các công việc (jobs/tasks)** sao cho tối ưu một hoặc nhiều tiêu chí (ví dụ: thời gian hoàn thành, chi phí, mức sử dụng tài nguyên). Bài toán này được phân loại là **NP-hard**, nghĩa là không có thuật toán nào có thể tìm lời giải tối ưu trong thời gian đa thức cho mọi trường hợp.

Để áp dụng DRL, bài toán Scheduling được mô hình hóa dưới dạng **Markov Decision Process (MDP)**, được định nghĩa bởi bộ năm:

$$\text{MDP} = (S, A, P, R, \gamma)$$

| Ký hiệu | Ý nghĩa |
|----------|---------|
| $S$ | Không gian trạng thái (State Space) |
| $A$ | Không gian hành động (Action Space) |
| $P$ | Hàm chuyển trạng thái (Transition Probability) |
| $R$ | Hàm thưởng (Reward Function) |
| $\gamma$ | Hệ số chiết khấu (Discount Factor, $0 \leq \gamma \leq 1$) |

Một **Agent** (tác nhân DRL) tương tác với **Environment** (môi trường) bằng cách quan sát **State**, thực hiện **Action**, nhận **Reward**, và cập nhật **Policy** để tối đa hóa tổng phần thưởng tích lũy kỳ vọng ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGKZMjwtdtnqdkaN1ISW3jFk_sJFLKAQdvKx6Mj08ejlp_Mh0m8hb8Npe4llYvKPm-fsIkbCSfuyhIJHEXyMcwQmo59YFcHnWiwR8Y4bt0hwfeKI22Mmc6d4P8DRK5s), [diva-portal.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEnG3onrNCMcxayXqlj5h044W4jKcb3dysS-CQTv9EqBsOSl9OL7nmuzNDEYu07VyraI0udWZ5f68bUC80V59uPNbRGCVqYJdXF_YTNJSc-pXLJJJeS586CdQB4JfeKj2Ln1aB5qAus2dO8avhjPKyoFhIlwIwdF0XDP7SQPA==)).

```
┌──────────────────────────────────────────────────────┐
│                   DRL Agent                          │
│  ┌─────────┐    ┌──────────┐    ┌─────────────────┐  │
│  │ Observe │───▶│  Policy  │───▶│ Select Action   │  │
│  │ State   │    │ π(a|s)   │    │                 │  │
│  └─────────┘    └──────────┘    └────────┬────────┘  │
│       ▲                                  │           │
│       │          ┌───────────┐            │           │
│       └──────────│  Reward   │◀───────────┘           │
│                  │  r(s,a)   │                       │
│                  └───────────┘                       │
└──────────────────────────────────────────────────────┘
                        │ Action
                        ▼
┌──────────────────────────────────────────────────────┐
│                  Environment                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐    │
│  │ Jobs     │  │ Machines │  │ Transition       │    │
│  │ Queue    │  │ Status   │  │ P(s'|s,a)        │    │
│  └──────────┘  └──────────┘  └──────────────────┘    │
└──────────────────────────────────────────────────────┘
```

---

### 2. Environment (Môi Trường)
---

Environment là **hệ thống mô phỏng** toàn bộ bài toán scheduling. Nó bao gồm tất cả các thực thể liên quan và trạng thái hiện tại của chúng. Môi trường nhận hành động từ Agent, chuyển sang trạng thái mới, và cung cấp tín hiệu phần thưởng ([preprints.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE7RUZCxFS_Z7SP6hpyGercazGRgFoA_mQzPQdOE2TEYDZxJOaOLWgQKpWK7Lt5EyHS-FduneNreHxLfss-5SC2wPhyzdcG8fjqOI7Te_Vbux6n0m9cqSK6ozm1yWh-bFWoqFRjzXsbw19rS4S17Zqd5pnQCcl0g7-9bymq-MhGWUvUBuX9yveYAvhQqLg0y7-2WGU-_Ns=)).

#### 2.1 Các thành phần của Environment

| Thành phần | Mô tả | Ví dụ |
|-----------|-------|-------|
| **Jobs/Tasks** | Tập hợp các công việc cần xử lý | Lot wafer trong nhà máy bán dẫn |
| **Machines/Resources** | Tập hợp tài nguyên có thể xử lý | Máy lithography, etching, deposition |
| **Queues/Buffers** | Hàng đợi chờ xử lý | Buffer trước mỗi work center |
| **Clock/Timer** | Đồng hồ mô phỏng | Simulation clock (discrete event) |
| **Rules/Constraints** | Ràng buộc vật lý & logic | Thứ tự công đoạn, tool dedication |

---

### 3. State (Trạng Thái) — $S$
---

State là **bức ảnh chụp nhanh** (snapshot) toàn diện về tình trạng hiện tại của môi trường scheduling tại bất kỳ thời điểm nào. Nó phải cung cấp đủ thông tin để Agent ra quyết định hợp lý ([mdpi.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHfn6tBR1YADlefLCwFnPy-_qSrYv2D6eNVJ3h-7_Chh0NSvcZ4yvGvXhsaUd84lm_mJkbafVS0i9td2zmskxECcpaTyNfenwoBYVGHZLAS8itNWPbK7Lo_5unTDSX76GUXutPz)).

#### 3.1 Các đặc trưng (features) thường có trong State

##### 📋 Thông tin cấp Job (Job-level)

| Feature | Mô tả | Kiểu dữ liệu |
|---------|-------|--------------|
| Processing status | Job đang được xử lý hay chưa | Boolean (0/1) |
| Remaining operations | Số công đoạn còn lại | Integer |
| Remaining processing time | Tổng thời gian xử lý còn lại | Float (normalized) |
| Current op remaining time | Thời gian xử lý còn lại của op hiện tại | Float |
| Waiting time | Thời gian job đã chờ trong queue | Float |
| Deadline urgency | Tỉ lệ thời gian xử lý / deadline | Float |
| Dependencies (DAG) | Quan hệ phụ thuộc giữa các task | Graph structure |

##### 🏭 Thông tin cấp Machine (Machine-level)

| Feature | Mô tả | Kiểu dữ liệu |
|---------|-------|--------------|
| Idle status | Máy đang rảnh hay bận | Boolean (0/1) |
| Utilization rate | Tỉ lệ sử dụng máy | Float [0,1] |
| Current load | Tải hiện tại | Float |
| Time until free | Thời gian đến khi máy rảnh | Float |

##### 🌐 Thông tin cấp Hệ thống (System-level)

| Feature | Mô tả | Kiểu dữ liệu |
|---------|-------|--------------|
| Overall system load | Tải tổng thể | Float |
| Queue lengths | Độ dài hàng đợi | Integer |
| Current simulation time | Thời gian mô phỏng hiện tại | Float |
| Energy availability | Năng lượng khả dụng (nếu cần) | Float |

#### 3.2 Cách biểu diễn State

Có nhiều cách biểu diễn state, tùy thuộc vào bài toán cụ thể ([mdpi.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGse0WkJlneUI7hTH-Aaf1YkprNOWI8A8rrljXmdo6pyBMym8MBYrOXXBchS0gESqtjKZ9RNsYducJ6cCg0McICMRt10sc0nstlJ6dWiWjYlvLwzWMjwsWKXAfxQhNgX7bSj_HK)):

| Cách biểu diễn | Mô tả | Ưu điểm | Nhược điểm |
|----------------|-------|---------|------------|
| **Feature Vector** | Vector số thực từ các đặc trưng handcraft | Đơn giản, dễ triển khai | Mất thông tin cấu trúc |
| **Matrix** | Ma trận biểu diễn quan hệ job-machine | Giữ cấu trúc 2D | Kích thước cố định |
| **Disjunctive Graph** | Đồ thị phân ly biểu diễn ràng buộc | Giữ đầy đủ ràng buộc | Phức tạp hơn |
| **Heterogeneous Graph** | Đồ thị không đồng nhất (node = op, machine, job) | Linh hoạt, mạnh mẽ | Cần GNN |

> **Điểm quan trọng:** Không gian trạng thái có thể rất **cao chiều** (high-dimensional), đây chính là lý do Deep Neural Networks trở nên thiết yếu — chúng có khả năng xử lý và trích xuất features từ không gian phức tạp này ([mdpi.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHfn6tBR1YADlefLCwFnPy-_qSrYv2D6eNVJ3h-7_Chh0NSvcZ4yvGvXhsaUd84lm_mJkbafVS0i9td2zmskxECcpaTyNfenwoBYVGHZLAS8itNWPbK7Lo_5unTDSX76GUXutPz)). **Graph Neural Networks (GNNs)** ngày càng được sử dụng rộng rãi để mã hóa các biểu diễn trạng thái dựa trên đồ thị ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFR0GsWzUA99SV7yvIPIAJhQ5HEYM7_7hHoLvN7QthuTG8_ABle_4X5DLeZDtjIeZrFBTQUwURgR_d75Ah5iOGF-M_1OR-ktaBCVIEgtvWVLTJCbbvftJHJ2llw)).

---

### 4. Action (Hành Động) — $A$
---

Action là **quyết định lập lịch** mà Agent đưa ra tại mỗi bước thời gian. Không gian action có thể là **rời rạc** (discrete) hoặc **liên tục** (continuous), nhưng trong scheduling truyền thống thường là rời rạc ([diva-portal.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGBgiFdsALYvblzoBW7X8hVV6rzwedTSy8csaD4iNw_O8pztnz5lRs5bXdL-bj0XEtf4SKJzem80gIkTcJxjUtZE4gyDFRTxwuaC4riHdAA_pis1deh3dhB8qMjyiAurglpoJpk5Cz-Ex0IRZa3FH4NjElutoIXjOTRVANRdg==)).

#### 4.1 Các loại Action phổ biến

| Loại Action | Mô tả | Ví dụ |
|------------|-------|-------|
| **Job-Machine Assignment** | Gán trực tiếp job vào machine rảnh | Gán Job 3 → Machine 2 |
| **Dispatching Rule Selection** | Chọn quy tắc dispatch phù hợp nhất | Chọn SPT, FIFO, EDD, hay LPT |
| **Task Prioritization** | Sắp xếp độ ưu tiên các task | Đặt priority cao cho lot gấp |
| **No-Operation (NO-OP)** | Không làm gì, chờ đợi chiến lược | Chờ khi không có action nào tốt |
| **Resource Provisioning** | Mở rộng/thu hẹp tài nguyên (cloud) | Thêm/bớt VM |

#### 4.2 Ví dụ chi tiết về Action Space

```python
# Cách 1: Gán job cho machine (Discrete)
# Action = job_index (chọn job nào để xử lý tiếp trên machine đang rảnh)
action_space = spaces.Discrete(num_eligible_jobs + 1)  # +1 cho NO-OP

# Cách 2: Chọn dispatching rule (Discrete)  
# Action = rule_index
DISPATCHING_RULES = ["SPT", "LPT", "FIFO", "EDD", "CR", "SLACK"]
action_space = spaces.Discrete(len(DISPATCHING_RULES))

# Cách 3: Multi-dimensional (cho bài toán phức tạp)
# Action = (machine_id, job_id)
action_space = spaces.MultiDiscrete([num_machines, num_jobs])
```

> **Thách thức:** Độ phức tạp của action space tăng **cấp số nhân** với số lượng jobs và machines, khiến việc khám phá (exploration) trở nên tốn kém hơn. Một số nghiên cứu đơn giản hóa bằng cách sử dụng **composite dispatching rules** hoặc **hierarchical action spaces** ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFR0GsWzUA99SV7yvIPIAJhQ5HEYM7_7hHoLvN7QthuTG8_ABle_4X5DLeZDtjIeZrFBTQUwURgR_d75Ah5iOGF-M_1OR-ktaBCVIEgtvWVLTJCbbvftJHJ2llw), [mdpi.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGse0WkJlneUI7hTH-Aaf1YkprNOWI8A8rrljXmdo6pyBMym8MBYrOXXBchS0gESqtjKZ9RNsYducJ6cCg0McICMRt10sc0nstlJ6dWiWjYlvLwzWMjwsWKXAfxQhNgX7bSj_HK)).

---

### 5. Reward (Phần Thưởng) — $R$
---

Reward function là **tín hiệu phản hồi** mà Agent nhận từ environment sau khi thực hiện action. Mục tiêu của Agent là học policy để **tối đa hóa tổng phần thưởng tích lũy kỳ vọng** (expected cumulative reward):

$$G_t = \sum_{k=0}^{\infty} \gamma^k \cdot r_{t+k+1}$$

Reward function cực kỳ quan trọng vì nó hướng dẫn Agent đi đúng hướng ([oaepublish.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFzUiYz9t17Et6XQK3QNqfU0GpMyz_67II4Y0JPHKoiVvjLwR2Z8gLJ6Xk5JghYczd23La_rrVpr3G3WtsMNUQ42AySB-eZYx9uzBgnA7RrHtiOmV9_OFekuQ-siraaK0Lcwns9YPhTvgW6atu6TQ==)).

#### 5.1 Các mục tiêu phổ biến và cách thiết kế Reward

| Mục tiêu | Cách thiết kế Reward | Ví dụ công thức |
|----------|---------------------|----------------|
| **Minimize Makespan** | Phạt khi tổng thời gian hoàn thành dài | $r = -C_{max}$ hoặc $r = C_{max}^{prev} - C_{max}^{curr}$ |
| **Minimize Tardiness** | Phạt khi job trễ deadline | $r = -\sum \max(0, C_j - d_j)$ |
| **Maximize Utilization** | Thưởng khi machine được sử dụng hiệu quả | $r = +\text{avg\_utilization}$ |
| **Minimize Cost** | Phạt khi chi phí vận hành cao | $r = -\text{energy\_cost}$ |
| **Balance Load** | Thưởng khi phân bổ đều | $r = -\text{std}(\text{machine\_loads})$ |


#### 5.3 Kỹ thuật Reward Shaping

**Reward Shaping** là kỹ thuật cung cấp **phần thưởng phụ trợ** (auxiliary rewards) để hướng dẫn Agent hiệu quả hơn, đặc biệt trong môi trường có **sparse reward** (phần thưởng thưa thớt — chỉ nhận ở cuối episode) ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGKZMjwtdtnqdkaN1ISW3jFk_sJFLKAQdvKx6Mj08ejlp_Mh0m8hb8Npe4llYvKPm-fsIkbCSfuyhIJHEXyMcwQmo59YFcHnWiwR8Y4bt0hwfeKI22Mmc6d4P8DRK5s)):

- **Dense reward:** Cho phần thưởng sau mỗi step → Agent học nhanh hơn nhưng cần thiết kế cẩn thận
- **Sparse reward:** Chỉ cho phần thưởng ở cuối episode → Đơn giản nhưng Agent học chậm
- **Potential-based shaping:** Thêm hàm tiềm năng $\Phi(s)$ để không thay đổi optimal policy

---

### 6. Policy (Chính Sách) — $\pi$
---

Policy là **chiến lược ra quyết định** của Agent — nó ánh xạ từ trạng thái quan sát được sang hành động. Policy quyết định **xác suất thực hiện một action cụ thể tại một state** nhất định, hoặc trực tiếp chỉ định action (deterministic policy) ([frontiersin.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFG6mqLzyPPSHLWxMMoUJcye2PHzrjZs4_FqyggA1Is4lTMOsYzB4qOXo28bir8g-lJqG9Bux6JCtCYG420_SJnCZYaCk6xKH-qBWa-oeqVfpBWobSGPP_mRoqT2umM06X577ow5Oc2q04zapkdLNu19UC_0dAYjbQ1Zgd0kabneAiNYwbLNlHJdVA1xMVQVilNn8vyFvQX-f3wNuFltPs=)):

$$\pi(a|s) = P(\text{Action} = a \mid \text{State} = s)$$

Mục tiêu cuối cùng của DRL là tìm **optimal policy** $\pi^*$ tối đa hóa tổng reward kỳ vọng.

#### 6.1 Hai paradigm chính trong DRL cho Scheduling

##### 🔵 Value-Based Methods (DQN và các biến thể)

| Thuật toán | Mô tả | Phù hợp khi |
|-----------|-------|-------------|
| **DQN** | Dùng neural network xấp xỉ Q-function $Q(s,a)$ | Action space rời rạc, nhỏ-vừa |
| **Double DQN** | Giảm overestimation bias | Cải thiện DQN |
| **Dueling DQN** | Tách value và advantage | State quan trọng hơn action |

DQN là **off-policy** — có thể học từ dữ liệu cũ thông qua **experience replay buffer** ([nih.gov](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHYOmd38BPCLT5XSF_uta7Yo2fEWTsrNeIm-6Ov6Vi9EeUEs8jrqx53q-cU22RM6jSpp1pmvUfsZE8nCsT4D6u90VSNAO2xgrWXicKZYblY7SDTk9A3PtdXLt6E8m1ewGM4hV0rRojh7EcMTA==)).

##### 🟢 Policy-Based Methods (PPO, A2C, A3C)

| Thuật toán | Mô tả | Phù hợp khi |
|-----------|-------|-------------|
| **PPO** (Proximal Policy Optimization) | Cập nhật policy ổn định bằng clipped surrogate | Phổ biến nhất, ổn định |
| **A2C** (Advantage Actor-Critic) | Actor + Critic đồng bộ | Cân bằng tốc độ & ổn định |
| **A3C** (Async A2C) | Nhiều worker song song | Tăng tốc training |

PPO là **on-policy** — cần dữ liệu mới cho mỗi lần cập nhật policy ([ijisrt.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHvm_QocCIbWt2hrYhvxSqST1KEd2U_2OCQO1JJeYWhL8Yre8spQCckJDh8NOfKMcHDHmJizqYGiSFs9Cnu7tHbZNh7lM4mDFhIxdLxdehJTIPQPYX9ikVsKpZDmDz7Uf6eFAXzlUiGokW4jpJ7bYnrFOTt8t1IIuE=)).

#### 6.2 Kiến trúc Actor-Critic (phổ biến nhất cho Scheduling)

```
         State s_t
            │
     ┌──────┴──────┐
     ▼              ▼
┌─────────┐   ┌──────────┐
│  Actor  │   │  Critic  │
│ Network │   │  Network │
│ π(a|s)  │   │  V(s)    │
└────┬────┘   └────┬─────┘
     │              │
     ▼              ▼
  Action a_t    Value V(s_t)
     │              │
     └──────┬───────┘
            │
      Advantage = R + γV(s') - V(s)
            │
     Policy Update: ∇_θ log π(a|s) · A(s,a)
```

- **Actor Network:** Học policy trực tiếp — quyết định action nào nên chọn
- **Critic Network:** Học value function — đánh giá action của Actor tốt hay xấu
- Critic giúp Actor cập nhật hiệu quả hơn bằng cách cung cấp **low-variance estimate** của policy gradient ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEZup3E1LB6kvW7hdEtPYZ-Hptr7BKq7s1mcf0Sw2rbKuD0NG4oafeH_NjDODIaVHfR6rNjR7Mr7GuapzYcw4FJ0FvUO2lFHUiz8kgze5ywsF61NgD3wOLgWquH1n0=), [geeksforgeeks.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHjJ8f9IW0mw8SfivBogvRw6ofke3GT5TxzPT3m6Nwqpgxwklk9l16giJupnIQQSsScKl4oPRJSWLJb_x5s4oj41z0if2DPJKfesQL83OfEb62dDXTPBxsfS7AsVMR4aoDnlsSi6DFGVoZPVECmnTntW2FbRCdQ3ZBxFqkG1dF4kf7MUciD3dhQA_IINfYmz6jv9e8uefX5MyMn)).

#### 6.3 So sánh PPO vs DQN cho Scheduling

| Tiêu chí | **DQN** | **PPO** |
|----------|---------|---------|
| Loại | Value-based | Policy-based (Actor-Critic) |
| On/Off Policy | Off-policy | On-policy |
| Action Space | Rời rạc (nhỏ-vừa) | Rời rạc & liên tục |
| Ổn định | Experience replay + target network | Clipped surrogate objective |
| Tái sử dụng data | ✅ Có (replay buffer) | ❌ Không (cần data mới) |
| Phù hợp | Discrete scheduling đơn giản | Scheduling phức tạp, multi-objective |

---

### 7. Tổng Kết: Vòng Lặp Tương Tác Đầy Đủ
---

```
╔══════════════════════════════════════════════════════════════╗
║                    TRAINING LOOP                             ║
╠══════════════════════════════════════════════════════════════╣
║                                                              ║
║  for episode in range(num_episodes):                         ║
║      state = env.reset()           # Khởi tạo state          ║
║                                                              ║
║      while not done:                                         ║
║          action = policy(state)     # Agent chọn action       ║
║          next_state, reward, done = env.step(action)          ║
║                                                              ║
║          # Lưu experience                                    ║
║          buffer.store(state, action, reward, next_state)      ║
║                                                              ║
║          # Cập nhật policy (DQN: từ buffer, PPO: từ batch)   ║
║          policy.update(buffer)                                ║
║                                                              ║
║          state = next_state                                  ║
║                                                              ║
║      # Episode kết thúc → đánh giá makespan, tardiness...    ║
║      evaluate(policy)                                        ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
```

#### Tóm tắt 5 thành phần cốt lõi:

| Thành phần | Vai trò | Câu hỏi trả lời |
|-----------|---------|-----------------|
| **Environment** | Hệ thống mô phỏng scheduling | "Thế giới scheduling trông như thế nào?" |
| **State** | Snapshot môi trường tại thời điểm $t$ | "Tình trạng hiện tại ra sao?" |
| **Action** | Quyết định scheduling | "Agent nên làm gì bây giờ?" |
| **Reward** | Tín hiệu phản hồi chất lượng | "Quyết định vừa rồi tốt hay xấu?" |
| **Policy** | Chiến lược ánh xạ state → action | "Agent nên hành động theo quy tắc nào?" |

Hy vọng bài giảng này giúp bạn hiểu rõ cách mô hình hóa bài toán Scheduling trong framework DRL! Nếu bạn muốn tìm hiểu sâu hơn về bất kỳ thành phần nào (ví dụ: cách thiết kế reward cho bài toán cụ thể, hay cách triển khai GNN cho state representation), hãy cho tôi biết nhé. 🎓


## 2. State detail

Đây là phần **cốt lõi nhất** trong việc áp dụng DRL vào bài toán scheduling nhà máy bán dẫn (fab). State chính là "đôi mắt" của Agent — nó quyết định Agent hiểu được bao nhiêu về tình trạng hiện tại của nhà máy, và từ đó ảnh hưởng trực tiếp đến chất lượng quyết định scheduling.

---

### 1. Tại Sao State Trong Fab Đặc Biệt Phức Tạp?
---

Nhà máy bán dẫn (wafer fab) có những đặc trưng khiến bài toán state representation phức tạp hơn rất nhiều so với các bài toán scheduling thông thường:

| Đặc trưng Fab | Mô tả | Ảnh hưởng đến State |
|---------------|-------|---------------------|
| **Reentrant Flow** (Luồng tái nhập) | Wafer quay lại cùng workstation nhiều lần cho các bước khác nhau | Cùng 1 machine có thể xử lý lot ở step 5 lẫn step 25 → State phải phân biệt "lần ghé thăm" |
| **Hàng trăm bước công đoạn** | Một con chip có thể cần 300-700 bước xử lý | State space cực kỳ cao chiều |
| **Tool Dedication** (Phân công công cụ) | Một số tool chỉ xử lý được một số recipe/product nhất định | State cần mã hóa tính tương thích tool-recipe |
| **Queue Time Constraints** (Ràng buộc thời gian chờ) | Giữa một số bước, wafer không được chờ quá lâu (ví dụ: sau wet etch phải chạy bước tiếp trong 2 giờ) | State cần theo dõi "thời gian còn lại trước khi vi phạm" |
| **Batch Processing** | Một số tool (furnace, implanter) xử lý nhiều lot cùng lúc | State cần biết bao nhiêu lot đang chờ để quyết định có "đợi thêm" hay "chạy ngay" |
| **Stochastic Events** | Máy hỏng bất ngờ, maintenance, yield loss | State phải cập nhật real-time |

([nih.gov](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGeNCyOBLLRrLmDThyxIReTcu-NEjOw3B9dyMpKw6ATPxwxLdrjMpouwIO49PWuMBfxeaoiVOtA2CW7SOqBiETr9uXUUC5OZOimWi8eGyjfFa1urmnMS5ZD6jswgRvPBva4Njt7uQZMntb5NLlL), [mdpi.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGc1OnpI26eJKRHza58MEWQasXIlRT8X_xGImiuMF9YUDgmMFCwWB_4tnOndhoDFuYmS_50Elhw-iPxtjE7VHpBJna73VkqbURwToW3uflHWPHby1Gmg1-sHJ01aX3Xl1Q=))

Hãy hình dung fab như **một thành phố** với hàng trăm "ngã tư" (machines), hàng nghìn "chiếc xe" (lots) di chuyển theo các "lộ trình" (routes) khác nhau, có đèn giao thông (constraints), có tai nạn bất ngờ (machine breakdown). Agent cần "nhìn thấy" đủ thông tin để "điều phối giao thông" hiệu quả.

---

### 2. Phân Tầng Thông Tin State: Từ Micro Đến Macro
---

State trong fab được tổ chức theo **nhiều tầng** (hierarchical layers), từ chi tiết nhất (từng wafer) đến tổng quan nhất (toàn fab). Mỗi tầng cung cấp góc nhìn khác nhau cho Agent.

```
┌─────────────────────────────────────────────────────────────┐
│                    🏭 FAB-LEVEL STATE                       │
│  (Toàn cảnh nhà máy: WIP tổng, throughput, cycle time)     │
├─────────────────────────────────────────────────────────────┤
│              🔧 WORK CENTER / BAY-LEVEL STATE               │
│  (Từng khu vực: Litho bay, Etch bay, Diffusion bay)        │
├─────────────────────────────────────────────────────────────┤
│                ⚙️ MACHINE-LEVEL STATE                       │
│  (Từng máy: idle/busy, utilization, queue length)           │
├─────────────────────────────────────────────────────────────┤
│                📦 LOT-LEVEL STATE                           │
│  (Từng lot: step hiện tại, priority, CR, waiting time)      │
├─────────────────────────────────────────────────────────────┤
│                🔬 WAFER-LEVEL STATE                         │
│  (Từng wafer: recipe, process state, residency time)        │
└─────────────────────────────────────────────────────────────┘
```

---

### 3. Tầng 1: Lot-Level Features — Thông Tin Từng Lot (📦)
---

Đây là tầng **chi tiết nhất** mà Agent thường phải quan sát khi ra quyết định "lot nào nên được xử lý tiếp". Mỗi lot (lô wafer) mang theo một bộ đặc trưng riêng ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFN74GoFX9GDLUFCxs_AH15wfpoh4ltnk2HDEAy_n6dOVyF_IG4kpzqBsKkJaplxGUVUdc20xwlbn6U0QFojHgLs-tvFvqJKIQXdJbH1PozNAJOZyrZP079QUcm), [arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGn2JTxH2hYYiRVwoJFYaUQM9zPDSSwJklNmyNm0kt5RZmtC4gIFRU5CMhlddWsf4aoujx3V_a66wC9mgSND16US6x3SNb5A6U8n58jvRQx32O0l3KDQo5nnHtC)).

#### 3.1 Các features chính của mỗi lot

| Feature | Ký hiệu | Mô tả chi tiết | Cách tính / Ví dụ |
|---------|---------|----------------|-------------------|
| **Time to Fab Due Date** | $t_{due}^{fab}$ | Thời gian còn lại đến hạn giao hàng cuối cùng | $t_{due}^{fab} = \text{DueDate} - \text{CurrentTime}$ |
| **Time to Step Due Date** | $t_{due}^{step}$ | Thời gian còn lại đến hạn của bước hiện tại | Tính từ internal milestone |
| **Waiting Time** | $t_{wait}$ | Thời gian lot đã chờ tại queue hiện tại | $t_{wait} = \text{CurrentTime} - \text{ArrivalTimeAtQueue}$ |
| **Critical Ratio (CR)** | $CR$ | Tỉ lệ thời gian còn lại / thời gian cần xử lý | $CR = \frac{t_{due}^{fab}}{RPT}$ (RPT = Remaining Processing Time) |
| **Remaining Processing Time** | $RPT$ | Tổng thời gian xử lý còn lại qua tất cả các step | Tổng processing time từ step hiện tại đến cuối |
| **Current Step Processing Time** | $p_{curr}$ | Thời gian xử lý của step hiện tại | Tra từ recipe |
| **Number of Remaining Steps** | $n_{rem}$ | Số bước công đoạn còn lại | Đếm từ step hiện tại |
| **Number of Alternative Tools** | $n_{alt}$ | Số lượng máy có thể xử lý step này | Tra từ tool-step compatibility matrix |
| **Faster Tool Exists** | $f_{fast}$ | Có tồn tại máy xử lý nhanh hơn không? | Boolean (0/1) |
| **Lot Priority** | $\text{prio}$ | Mức ưu tiên (hot lot, normal, engineering) | Categorical: Hot=3, Warm=2, Normal=1 |
| **Number of Wafers** | $n_w$ | Số wafer trong lot | Integer (thường 25) |
| **Product Type** | $\text{prod}$ | Loại sản phẩm/technology | One-hot encoding |

#### 3.2 Deep Dive: Critical Ratio (CR) — Chỉ số quan trọng nhất

Critical Ratio là một trong những features **mạnh mẽ nhất** để Agent hiểu độ khẩn cấp của lot ([geeksforgeeks.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFPGlbAouyumOpAM5-3OlMgtxPoR1w_qz3MePvRk6TVHn5DgkxIZPY7fNrtqV8GvFaPxALtP7f_6L44NTbE1BQprGPZHgMlXmcwtUQ3zWmDbzDF15U8o69kIhQwzJ2bCTeC3NRwwmoDVPnuYSQBLfEMq3QKmaZtj2VRfKgJUuK5y99Ldf91otxrpbBe_PJlDA==)):

$$CR = \frac{\text{Time Remaining Until Due Date}}{\text{Remaining Processing Time}} = \frac{d_j - t_{now}}{\sum_{i=\text{current}}^{\text{last}} p_{ij}}$$

| Giá trị CR | Ý nghĩa | Agent nên? |
|-----------|---------|-----------|
| $CR > 1.0$ | Lot **đi trước** lịch, còn "dư" thời gian | Có thể hoãn lại, ưu tiên lot khác |
| $CR = 1.0$ | Lot **đúng tiến độ**, không có buffer time | Xử lý bình thường |
| $CR < 1.0$ | Lot **đi trễ**, cần tăng tốc | 🚨 **Ưu tiên cao!** |
| $CR \leq 0$ | Lot **đã trễ deadline** | Xử lý gấp hoặc đánh giá lại |

```python
def compute_critical_ratio(lot, current_time):
    """Tính Critical Ratio cho một lot"""
    time_remaining = lot.due_date - current_time
    remaining_processing_time = sum(
        step.processing_time 
        for step in lot.remaining_steps
    )
    
    if remaining_processing_time == 0:
        return float('inf')  # Lot đã hoàn thành
    
    cr = time_remaining / remaining_processing_time
    return cr
```

#### 3.3 Deep Dive: Queue Time Constraints — Ràng Buộc Thời Gian Chờ

Trong fab bán dẫn, một số bước **BẮT BUỘC** phải được xử lý liên tiếp trong khoảng thời gian nhất định. Nếu vi phạm, wafer bị hỏng (scrap) hoặc phải rework (làm lại) ([mdpi.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEUjy6BE6q9ab4v1pXL4II46hUjGPnyE_fQJK_uBJCH6Erp0Q3GuIdv5m-cw17s6UR5kk0LiM6ZwVEGB2R6i8mB6SuZL7IrUJn5Hd-lTNfI1D5ZpB_cwJ-Fnzu6iIKnZTvByNcYbw==)):

```
     Queue Time Constraint Example:
     
     Step 45: Wet Etch  ──── MAX 2 HOURS ────  Step 46: Rinse & Dry
     
     Nếu wafer chờ > 2 giờ giữa 2 bước → Hỏng!
     
     State features cần theo dõi:
     ┌──────────────────────────────────────────┐
     │ qt_remaining = 2h - time_since_step_45   │
     │ qt_ratio = time_since_step_45 / 2h       │
     │ qt_violation_risk = 1 if qt_ratio > 0.8  │
     └──────────────────────────────────────────┘
```

Các features liên quan đến queue time trong state:

| Feature | Mô tả | Tại sao quan trọng? |
|---------|-------|---------------------|
| `qt_remaining` | Thời gian còn lại trước khi vi phạm QT | Cho Agent biết "còn bao lâu để hành động" |
| `qt_ratio` | Tỉ lệ thời gian đã chờ / thời gian max | Normalized, dễ so sánh giữa các constraint |
| `qt_violation_flag` | Boolean: lot có đang gần vi phạm QT không? | Alert signal cho Agent |
| `qt_success_count` | Số lot đã pass QT constraint thành công | Feedback tổng thể |
| `qt_violation_count` | Số lot đã vi phạm QT | Agent học tránh lặp lại |

---

### 4. Tầng 2: Machine-Level Features — Thông Tin Từng Máy (⚙️)
---

Mỗi machine (tool) trong fab cũng có bộ features riêng mà Agent cần "nhìn thấy" ([nih.gov](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGeNCyOBLLRrLmDThyxIReTcu-NEjOw3B9dyMpKw6ATPxwxLdrjMpouwIO49PWuMBfxeaoiVOtA2CW7SOqBiETr9uXUUC5OZOimWi8eGyjfFa1urmnMS5ZD6jswgRvPBva4Njt7uQZMntb5NLlL)):

#### 4.1 Trạng thái vận hành

| Feature | Mô tả | Encoding |
|---------|-------|----------|
| **Operational Status** | Máy đang: Idle / Processing / Setup / Down / PM | One-hot: [1,0,0,0,0] = Idle |
| **Time Until Available** | Thời gian đến khi máy rảnh | Float (normalized) |
| **Current Lot Being Processed** | Lot nào đang được xử lý (nếu có) | Lot ID hoặc lot features |
| **Remaining Process Time** | Thời gian xử lý còn lại cho lot hiện tại | Float |
| **Setup State** | Recipe hiện tại đang được setup trên máy | Categorical |

#### 4.2 Thông tin queue (hàng đợi)

| Feature | Mô tả | Ý nghĩa |
|---------|-------|---------|
| **Queue Length** | Số lot đang chờ trong queue | Queue dài → máy đang **bottleneck** |
| **Queue Composition** | Breakdown theo priority/product | Bao nhiêu hot lot, bao nhiêu normal? |
| **Avg Wait Time in Queue** | Thời gian chờ trung bình | Queue chờ lâu → cần ưu tiên |
| **Max Wait Time in Queue** | Lot chờ lâu nhất | Lot nào "bị bỏ quên"? |

#### 4.3 Thông tin năng lực và hiệu suất

| Feature | Mô tả | Ý nghĩa |
|---------|-------|---------|
| **Utilization Rate** | $\frac{\text{Productive Time}}{\text{Total Time}}$ | Máy sử dụng hiệu quả hay không? |
| **Downtime Ratio** | $\frac{\text{Down Time}}{\text{Total Time}}$ | Máy hỏng nhiều hay ít? |
| **Setup Time Ratio** | $\frac{\text{Setup Time}}{\text{Total Time}}$ | Setup chiếm bao nhiêu? |
| **Health Indicator** | Thời gian kể từ lần PM gần nhất | Dự đoán khả năng hỏng |
| **Batch Size** (nếu batch tool) | Min/Max batch size | Có nên "đợi thêm lot" để chạy batch đầy? |

#### 4.4 Tool Dedication — Tính Tương Thích

Tool dedication là một đặc trưng rất riêng của fab bán dẫn: không phải tool nào cũng xử lý được mọi recipe ([nih.gov](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFbT-Mt9mTKA9W77SjuPWgc5ufBnXDrbtL41qrjE6AeOFH0IQTbm1TD5dvDHl2g1szkoRY2EK4AvCbRe-1XVIB5I9UUpPVyU9r2eOk164KqRvHi3JdHUs97Pm7dhXdleKMkHwEVH96I31yaIXkz)):

```
Tool Dedication Matrix (ví dụ cho Litho bay):

              Tool_1  Tool_2  Tool_3  Tool_4  Tool_5
Recipe_A        ✅      ✅      ❌      ❌      ✅
Recipe_B        ❌      ✅      ✅      ❌      ❌
Recipe_C        ✅      ❌      ❌      ✅      ✅
Recipe_D        ❌      ❌      ✅      ✅      ❌

State encoding cho lot với Recipe_A:
  → eligible_tools = [1, 1, 0, 0, 1]   (mask vector)
  → n_alt_tools = 3
  → dedicated_flag = False (vì có nhiều tool khả dụng)
```

Điều này ảnh hưởng trực tiếp đến state vì:
- Lot với **ít tool khả dụng** → rủi ro bottleneck cao → nên ưu tiên
- Lot với **nhiều tool** → linh hoạt hơn → có thể chờ

---

### 5. Tầng 3: Work Center / Bay-Level Features (🔧)
---

Work center (khu vực sản xuất) là nhóm các máy cùng loại (ví dụ: tất cả máy litho = "Litho bay"). Thông tin tầng này cho cái nhìn **trung gian** ([appliedsmartfactory.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFRCHCyZP921O953Rn6ZnFJ7qCnA-WiA7LtQvmSDWkwAj3VDAET1IFLNurtBzk-efMbN4yOErZ_9HBQM45zjXvA1oaDlv_nHx05605tsNu4Xam3c7dSZHWx8qkDWXbv-sW-0VQtcO9GGJw6XQJByVSjdEfL7MsI34Km--6S9o0gBQBlykdvyRfABTT3o5FqEgSsm3ba2vZELaSnBchZpZdr1T0HF8kug4p6ldemo97FhqaqLTuxWij0fvykqhQTCazQJgB3hJwC92VyULetSzDYGonZnQ==)):

| Feature | Mô tả | Ý nghĩa cho Agent |
|---------|-------|-------------------|
| **WC WIP** | Số lot đang trong khu vực | Khu vực "tắc" hay "trống"? |
| **WC Completed Wafers** | Số wafer đã hoàn thành gần đây | Throughput thực tế |
| **WC Avg Cycle Time** | Thời gian chu kỳ trung bình | So sánh với target |
| **WC Total Tardiness** | Tổng trễ tích lũy | Khu vực nào gây trễ? |
| **WC Avg Tardiness** | Trễ trung bình mỗi lot | Mức độ nghiêm trọng |
| **WC Tardy Lot Count** | Số lot bị trễ | Quy mô vấn đề |
| **WC Std Dev of Tardiness** | Độ lệch chuẩn của tardiness | Ổn định hay biến động? |

---

### 6. Tầng 4: Fab-Level Features — Toàn Cảnh Nhà Máy (🏭)
---

Tầng cao nhất cho Agent cái nhìn **toàn cảnh** — giống như "bản đồ nhiệt" của toàn bộ nhà máy ([appliedsmartfactory.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGATve5cV9CSRsZkTrgQ344iZCPknHQEKmZB_VkEKWMLyVueFzijfVY6lplnFUjsLfj9jJcPnpNK_s_5dXBtjDESCckNgphRa1Fz0MAhQcbON7QVvIHnj8cCV6CHw3CybQFoppcX3tTBhE5ahPMCpcIEAVBQ9aESlldcjSwszf0MbR96TjYiVYS010XDfjEtkAHkQPSrMpY5iWPt6I6yT96C2mhMB6WPPpMcYdp41lKVds7NJ2sFMd4vP_OzgxuAZ7UBeGV-3okng4RQyEP2Vc5XLGSOg==), [arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHQkfNrqobpdXgTrMVNpYL8iaV0UYwGErn3Jmf3H98BtlF4NvFNDi8OT6um8luz7miWdcn02E7CT7f_3vZu5JgCKYgBJKSu14rORvi-oSFBMRJO4pCEfbxV7295)):

#### 6.1 WIP (Work-In-Process) — "Mạch Máu" Của Fab

WIP là một trong những features **quan trọng nhất** ở cấp fab:

```
WIP Distribution Across Fab (Ví dụ):

     ┌─────┐   ┌─────┐   ┌─────┐   ┌─────┐   ┌─────┐
     │Litho│   │Etch │   │Depo │   │ CMP │   │Implant│
     │ 150 │   │ 80  │   │ 120 │   │ 45  │   │  95  │
     │lots │   │lots │   │lots │   │lots │   │ lots │
     └──┬──┘   └──┬──┘   └──┬──┘   └──┬──┘   └──┬───┘
        │         │         │         │         │
   ████████   ████       ███████    ██       ██████
   
   ↑ Bottleneck!                  ↑ Under-utilized
```

| WIP Feature | Mô tả | Tại sao Agent cần biết? |
|-------------|-------|------------------------|
| **Total Fab WIP** | Tổng lot/wafer đang trong fab | Fab "đầy" hay "trống"? |
| **WIP per Work Center** | WIP từng khu vực | Nơi nào đang "nghẽn"? |
| **WIP per Step** | WIP tại mỗi bước công đoạn | Chi tiết hơn → phát hiện bottleneck cụ thể |
| **WIP Trend** | WIP tăng hay giảm theo thời gian | Dự đoán tương lai |
| **Estimated Completion Time** | Thời gian ước tính hoàn thành tất cả WIP | Capacity planning |

#### 6.2 Bottleneck Detection Features

Agent cần "cảm nhận" được **nơi nào đang là bottleneck** để phân bổ tài nguyên hợp lý ([philipp-andelfinger.net](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHel_l0qhOxUrmJ-eCWFUxPQfhDM0KC3ZKhEgZyoxFuG_gT3Qh3nL3q3cGdi2DsjK6U9VNsyAupEWHFnj3PTZJO74iBaEOpxT6u2Y8hMbV_D5rFFad0xcISRGEuWSUNc_GEsbf54-OwUs_uw3FzAo-EQmKe__YNBClH3NA=)):

| Feature | Cách phát hiện bottleneck | Logic |
|---------|--------------------------|-------|
| **Dispatch Queue Length** | Queue dài bất thường | Queue > threshold → bottleneck |
| **Utilization > 95%** | Máy gần 100% tải | Không còn capacity buffer |
| **Increasing Cycle Time** | CT tại work center tăng | Dấu hiệu nghẽn |
| **WIP Accumulation** | WIP tích tụ tại một điểm | "Dam" đang hình thành |

#### 6.3 KPI Tổng Thể

| Feature | Công thức | Mục đích |
|---------|-----------|----------|
| **Avg Cycle Time** | $\bar{CT} = \frac{\sum CT_i}{n}$ | So sánh với target |
| **Throughput** | Wafers out / time period | Output hiện tại |
| **On-Time Delivery %** | $\frac{\text{Lots on time}}{\text{Total lots}} \times 100\%$ | Chất lượng scheduling |
| **Avg Tardiness** | $\bar{T} = \frac{\sum \max(0, C_i - d_i)}{n}$ | Mức trễ trung bình |

---

### 7. Kỹ Thuật Biểu Diễn State — Cách "Đóng Gói" Thông Tin
---

Sau khi xác định **cần nhìn thấy gì**, câu hỏi tiếp theo là **đóng gói thông tin theo dạng nào** để neural network xử lý được. Có 3 cách tiếp cận chính ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFW2lp8opDcnQsvoQ0kJUG5a5C-iVc53-76tPCRl9OADeN1Jdv92DXIOew2riTxhTJsXhIHySZFwSMqyIl1nAYD01F55hHVBac5Ky6DbhH5YhSEBXTcKGvp6AsC), [sciopen.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGkLvHGZvaTwzyOItOj1mujaRF41IJ-sr-kMF7R58JeLWQ2hakfINQeYX7jzQQjI8_Msi96JoaAJD5TJx85wUwdnhsTu6QSjQ_ZSPtNubDW-aAtvTuzc9esfXlXqPcKyv8YpGVty4na1wq4XjV1YW2DOZ1KOg==)):

#### 7.1 Phương pháp 1: Feature Vector (Phẳng)

Tất cả features được **nối thành một vector dài**:

```python
# Ví dụ: Observation vector cho 1 scheduling decision
state_vector = np.concatenate([
    # --- Lot features (cho lot đang xem xét) ---
    [lot.cr_normalized],           # Critical Ratio           [1]
    [lot.rpt_normalized],          # Remaining Process Time   [1]
    [lot.wait_time_normalized],    # Waiting Time             [1]
    [lot.priority_onehot],         # Priority (one-hot)       [3]
    [lot.qt_remaining_normalized], # Queue Time Remaining     [1]
    [lot.n_alt_tools_normalized],  # Alt Tools Available      [1]
    [lot.faster_tool_exists],      # Faster Tool Flag         [1]
    
    # --- Machine features (cho machine đang xem xét) ---
    machine.status_onehot,         # Status (one-hot)         [5]
    [machine.utilization],         # Utilization Rate         [1]
    [machine.queue_length_norm],   # Queue Length             [1]
    [machine.time_to_available],   # Time Until Free          [1]
    
    # --- Work Center features ---
    [wc.wip_normalized],           # WC WIP                   [1]
    [wc.avg_ct_normalized],        # WC Avg Cycle Time        [1]
    [wc.avg_tardiness_norm],       # WC Avg Tardiness         [1]
    
    # --- Fab-level features ---
    [fab.total_wip_normalized],    # Total Fab WIP            [1]
    [fab.throughput_normalized],   # Throughput               [1]
    [fab.otd_percentage],          # On-Time Delivery %       [1]
])
# Total dimension: ~23 features
```

> **Ưu điểm:** Đơn giản, dễ triển khai, tương thích mọi DRL algorithm
> **Nhược điểm:** Mất thông tin cấu trúc (quan hệ giữa lot và machine)

#### 7.2 Phương pháp 2: Matrix Representation

Biểu diễn dưới dạng **ma trận 2D**, giống "ảnh" của trạng thái fab:

```
         Machine_1  Machine_2  Machine_3  ...  Machine_M
Lot_1  [  0.8,       0.0,       0.5,     ...    0.3   ]
Lot_2  [  0.0,       0.6,       0.0,     ...    0.7   ]
Lot_3  [  0.4,       0.2,       0.9,     ...    0.0   ]
 ...   [  ...        ...        ...      ...    ...   ]
Lot_N  [  0.1,       0.0,       0.3,     ...    0.8   ]

Giá trị = "mức độ phù hợp" hoặc "ưu tiên" khi gán lot i cho machine j
```

> **Ưu điểm:** Giữ cấu trúc quan hệ lot-machine, có thể dùng CNN
> **Nhược điểm:** Kích thước cố định, khó xử lý khi số lot thay đổi

#### 7.3 Phương pháp 3: Graph-Based Representation (Tiên tiến nhất)

Biểu diễn state dưới dạng **đồ thị** — cách tiếp cận ngày càng phổ biến vì nắm bắt được cấu trúc phức tạp của fab ([techrxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEFAmBQUWiAuXg4oukZLP6ACNLPCY7uaVbw5exInEA9z0WCuwAxxTPOir8vjbG6PpHtqOIxnqzpOLS0JKdXMS_QOo8v9pPOOC37uumDzgtKjx7fWA7MKOzLmioYXWjpjpbmxeNDyA9FnikZMogzc0ZdY0HC_X3wRzw6u32cZodXUw==)):

```
Heterogeneous Graph cho Fab State:

  🟢 Operation Nodes (công đoạn)
     Features: processing_time, status, lower_bound_CT
  
  🔵 Machine Nodes (máy)
     Features: utilization, queue_length, batch_size, status
  
  🟡 Job/Lot Nodes (lot)
     Features: CR, priority, RPT, product_type
  
  Edges:
  ─── Precedence (thứ tự công đoạn)    : Op_i → Op_{i+1}
  ═══ Resource (máy có thể xử lý)      : Op_i ↔ Machine_j  
  ··· Reentrant (quay lại cùng machine) : Op_5 ···→ Machine_2 ←··· Op_25
  
  ┌─────────────────────────────────────────────────────┐
  │                                                     │
  │  🟡Lot1 ─→ 🟢Op1 ═══ 🔵M1                          │
  │              │                                      │
  │              ↓                                      │
  │             🟢Op2 ═══ 🔵M2 ═══ 🟢Op5(Lot2)          │
  │              │         ↑                            │
  │              ↓         │ (Reentrant!)               │
  │             🟢Op3 ═══ 🔵M3                          │
  │              │                                      │
  │              ↓                                      │
  │             🟢Op4 ═══ 🔵M2 ← quay lại M2!           │
  │                                                     │
  └─────────────────────────────────────────────────────┘
```

Đồ thị phân biệt rõ ràng giữa:
- **Static elements:** Equipment, routes, step assignments (ít thay đổi)
- **Dynamic elements:** WIP positions, lot-to-equipment allocation, CR values (thay đổi liên tục)

Graph được xử lý bằng **Graph Neural Network (GNN)** để trích xuất embedding cho từng node trước khi đưa vào policy network.

---

### 8. State Normalization — Chuẩn Hóa Dữ Liệu
---

Vì các features có **đơn vị và scale rất khác nhau** (ví dụ: processing time tính bằng phút, WIP tính bằng số lot, utilization tính bằng %), **normalization là BẮT BUỘC** để neural network học tốt ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHQkfNrqobpdXgTrMVNpYL8iaV0UYwGErn3Jmf3H98BtlF4NvFNDi8OT6um8luz7miWdcn02E7CT7f_3vZu5JgCKYgBJKSu14rORvi-oSFBMRJO4pCEfbxV7295), [mdpi.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEmzpBR-AWzHaKy8kloB-VdhgbI4_t28b8WZF9XNhj7BAV4TAbLsrhKKKZZ7dfQdlxKJU-Z7znuNOKjSm4pyBpqeW7zY1GpHyGWtySBkjMAtcUWUbxUbcz0IXRkY7Lob2gCYenf)):

#### 8.1 Các kỹ thuật normalization phổ biến

| Kỹ thuật | Công thức | Khi nào dùng |
|----------|-----------|-------------|
| **Min-Max Scaling** | $x' = \frac{x - x_{min}}{x_{max} - x_{min}}$ | Khi biết range, output $[0, 1]$ |
| **Z-Score** | $x' = \frac{x - \mu}{\sigma}$ | Khi phân bố gần Gaussian |
| **Reference-Based** | $x' = \frac{x - x_{ref}}{x_{ref}}$ | So sánh với baseline/reference run |
| **Log Transform** | $x' = \log(1 + x)$ | Khi dữ liệu lệch phải (skewed) |

#### 8.2 Ví dụ normalization trong fab

```python
def normalize_state(raw_state, fab_config):
    """Chuẩn hóa state features cho DRL agent"""
    normalized = {}
    
    # Processing time: chia cho max known processing time
    normalized['rpt'] = raw_state['rpt'] / fab_config['max_total_processing_time']
    
    # Critical Ratio: clip và scale
    cr = raw_state['critical_ratio']
    normalized['cr'] = np.clip(cr, 0, 3.0) / 3.0  # Scale [0, 3] → [0, 1]
    
    # Queue length: chia cho capacity
    normalized['queue_len'] = raw_state['queue_length'] / fab_config['max_queue_capacity']
    
    # Utilization: đã là % → giữ nguyên hoặc chia 100
    normalized['utilization'] = raw_state['utilization'] / 100.0
    
    # WIP: so sánh với reference run
    normalized['wip_diff'] = (
        (raw_state['wip'] - fab_config['reference_wip']) 
        / fab_config['reference_wip']
    )
    
    # Waiting time: chia cho max allowed queue time
    normalized['wait_ratio'] = (
        raw_state['wait_time'] 
        / raw_state['max_queue_time_constraint']
    )
    
    return normalized
```

> **Lưu ý đặc biệt:** Trong fab scheduling, một kỹ thuật phổ biến là so sánh giá trị hiện tại với **reference run** (kết quả từ dispatching rule cơ bản như FIFO) và biểu diễn dưới dạng **hiệu số** (difference). Điều này giúp Agent hiểu "mình đang làm tốt hơn hay tệ hơn so với baseline" ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGn2JTxH2hYYiRVwoJFYaUQM9zPDSSwJklNmyNm0kt5RZmtC4gIFRU5CMhlddWsf4aoujx3V_a66wC9mgSND16US6x3SNb5A6U8n58jvRQx32O0l3KDQo5nnHtC)).

---

### 9. Tổng Hợp: Observation Vector Hoàn Chỉnh Trong Fab
---

Dưới đây là **blueprint** tổng hợp cho observation vector trong một fab scheduling DRL system:

```
╔══════════════════════════════════════════════════════════════════╗
║             COMPLETE FAB STATE OBSERVATION VECTOR                ║
╠══════════════════════════════════════════════════════════════════╣
║                                                                  ║
║  📦 LOT FEATURES (per eligible lot, ~12 features each)          ║
║  ├── Critical Ratio (normalized)             [0.0 - 1.0]        ║
║  ├── Remaining Processing Time (normalized)  [0.0 - 1.0]        ║
║  ├── Waiting Time at Queue (normalized)      [0.0 - 1.0]        ║
║  ├── Time to Fab Due Date (normalized)       [-1.0 - 1.0]       ║
║  ├── Time to Step Due Date (normalized)      [-1.0 - 1.0]       ║
║  ├── Queue Time Remaining (normalized)       [0.0 - 1.0]        ║
║  ├── Number of Alternative Tools (normalized) [0.0 - 1.0]       ║
║  ├── Faster Tool Exists (boolean)            {0, 1}             ║
║  ├── Lot Priority (one-hot)                  [0,0,1] etc.       ║
║  ├── Product Type (encoded)                  [0.0 - 1.0]        ║
║  ├── Number of Wafers (normalized)           [0.0 - 1.0]        ║
║  └── Batch Compatibility (boolean)           {0, 1}             ║
║                                                                  ║
║  ⚙️ MACHINE FEATURES (per machine, ~10 features each)           ║
║  ├── Status (one-hot: idle/busy/setup/down/PM) [5-dim]          ║
║  ├── Utilization Rate                        [0.0 - 1.0]        ║
║  ├── Queue Length (normalized)               [0.0 - 1.0]        ║
║  ├── Time Until Available (normalized)       [0.0 - 1.0]        ║
║  ├── Current Setup Recipe (encoded)          categorical        ║
║  ├── Health Indicator                        [0.0 - 1.0]        ║
║  └── Batch Fullness (if batch tool)          [0.0 - 1.0]        ║
║                                                                  ║
║  🔧 WORK CENTER FEATURES (~7 features per WC)                   ║
║  ├── WC WIP (vs reference)                   [-1.0 - 1.0]       ║
║  ├── WC Completed Wafers (normalized)        [0.0 - 1.0]        ║
║  ├── WC Avg Cycle Time (vs target)           [-1.0 - 1.0]       ║
║  ├── WC Total Tardiness (normalized)         [0.0 - 1.0]        ║
║  ├── WC Tardy Lot Count (normalized)         [0.0 - 1.0]        ║
║  ├── WC Avg Tardiness (normalized)           [0.0 - 1.0]        ║
║  └── WC Std Dev Tardiness (normalized)       [0.0 - 1.0]        ║
║                                                                  ║
║  🏭 FAB-LEVEL FEATURES (~6 features)                            ║
║  ├── Total Fab WIP (vs reference)            [-1.0 - 1.0]       ║
║  ├── Fab Throughput (normalized)             [0.0 - 1.0]        ║
║  ├── Fab Avg Cycle Time (vs target)          [-1.0 - 1.0]       ║
║  ├── On-Time Delivery %                     [0.0 - 1.0]        ║
║  ├── Estimated WIP Completion Time           [0.0 - 1.0]        ║
║  └── Current Simulation Time (normalized)    [0.0 - 1.0]        ║
║                                                                  ║
╚══════════════════════════════════════════════════════════════════╝
```

---

### 10. Trade-offs Quan Trọng Trong Thiết Kế State
---

| Trade-off | Cân nhắc |
|-----------|----------|
| **Đầy đủ vs. Gọn nhẹ** | State quá đầy đủ → chiều cao → khó học. State quá gọn → thiếu thông tin → quyết định kém |
| **Global vs. Local** | Chỉ nhìn local (lot + machine) → nhanh nhưng thiếu context. Thêm global → chậm hơn nhưng quyết định tốt hơn |
| **Static vs. Dynamic** | Static features (route, recipe) ít thay đổi → có thể encode trước. Dynamic features (WIP, queue) cần cập nhật real-time |
| **Raw vs. Engineered** | Raw data (thời gian thực) vs Engineered features (CR, utilization) — Engineered features thường giúp Agent học nhanh hơn |
| **Fixed-size vs. Variable-size** | Vector phẳng yêu cầu kích thước cố định. Graph-based linh hoạt hơn khi số lot/machine thay đổi |

> **Nguyên tắc vàng:** State phải đủ thông tin để Agent **dự đoán** được hậu quả của mỗi action và **phân biệt** được giữa các tình huống cần hành động khác nhau. Nếu hai tình huống khác nhau nhưng cùng state → Agent sẽ bối rối! ([appliedsmartfactory.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGATve5cV9CSRsZkTrgQ344iZCPknHQEKmZB_VkEKWMLyVueFzijfVY6lplnFUjsLfj9jJcPnpNK_s_5dXBtjDESCckNgphRa1Fz0MAhQcbON7QVvIHnj8cCV6CHw3CybQFoppcX3tTBhE5ahPMCpcIEAVBQ9aESlldcjSwszf0MbR96TjYiVYS010XDfjEtkAHkQPSrMpY5iWPt6I6yT96C2mhMB6WPPpMcYdp41lKVds7NJ2sFMd4vP_OzgxuAZ7UBeGV-3okng4RQyEP2Vc5XLGSOg==))

Nếu bạn muốn đi sâu hơn vào bất kỳ phần nào — ví dụ cách triển khai GNN cho graph-based state, hoặc cách thiết kế state cho batch processing tools cụ thể — hãy cho tôi biết nhé! 🎓

## 3. Action space

Nếu State là "đôi mắt" của Agent, thì Action chính là "đôi tay" — nó quyết định Agent **can thiệp vào nhà máy như thế nào**. Thiết kế Action Space trong fab bán dẫn là bài toán tinh tế, vì một quyết định sai có thể gây ra hiệu ứng domino ảnh hưởng toàn bộ dây chuyền.

---

### 1. Khi Nào Agent Hành Động? — Decision Points (Điểm Ra Quyết Định)
---

Khác với game Atari (agent hành động mỗi frame), trong fab scheduling Agent **KHÔNG hành động liên tục**. Thay vào đó, Agent hoạt động theo cơ chế **event-driven** (hướng sự kiện) — chỉ ra quyết định khi có sự kiện cụ thể xảy ra ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGD1hcdmQkwnyXQNwIq2Ol8E6BdqbvO4DSSlz0sT3IYVAx3W4fHyBejBNWvghNUQLSWfuXgUHwroBwTPi1_X10dYOc52RGxhceFwJ6SUNifSuJLAvkvmbebzHxBvxm7), [smu.edu.sg](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGjkUpf-xvGr8CnAq4qIy-tC37iUMSyb6IP7Dji52Papumgb4abbO4MdagcsD28BaLVUtxPyXQUw03a3zf6YHuNSMm9jkTdAX52vo7SSA0SSX9dd7uIbehasxpeMOM0A8IUef7SxYuAggGNs-9RvO4xThdUJdwpN2JCSuVlkg8UzbI_fVm_0tl8rr0aAr7e1SOXiIbY8ay8IK9JCBg=)):

```
Timeline nhà máy:
═══════╤══════════╤═══════════╤════════════╤══════════╤═══▶ Thời gian
       │          │           │            │          │
    Machine     Lot mới    Machine     Machine    Queue Time
    rảnh        đến        hỏng        rảnh       sắp vi phạm
       │          │           │            │          │
       ▼          ▼           ▼            ▼          ▼
    🤖 Agent   🤖 Agent    🤖 Agent    🤖 Agent   🤖 Agent
    quyết định  quyết định  quyết định  quyết định quyết định
```

#### 1.1 Các Trigger (Sự Kiện Kích Hoạt) Chính

| Trigger | Mô tả | Câu hỏi Agent phải trả lời |
|---------|-------|---------------------------|
| 🟢 **Machine Idle** | Máy hoàn thành xử lý, trở nên rảnh | "Lot nào nên được chạy tiếp trên máy này?" |
| 📥 **New Lot Arrival** | Lot mới đến fab hoặc đến queue | "Lot này nên vào queue nào? Ưu tiên ra sao?" |
| 🔴 **Machine Breakdown** | Máy hỏng bất ngờ | "Phân bổ lại lot cho máy khác thế nào?" |
| ⏰ **Queue Time Alert** | Lot sắp vi phạm ràng buộc queue time | "Phải xử lý lot này ngay hay lot nào khác?" |
| 🔄 **Batch Formation** | Đủ lot cho batch hoặc hết thời gian chờ batch | "Chạy batch ngay hay đợi thêm lot?" |
| 🔧 **PM Scheduled** | Lịch bảo trì preventive bắt đầu | "Sắp xếp lot cho máy khác ra sao?" |

> **Điểm quan trọng:** Cơ chế event-driven giúp Agent **chỉ tập trung vào thời điểm cần thiết**, giảm số lượng quyết định không cần thiết và tăng hiệu quả học ([mdpi.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE90zVzimFu0qJ1h-vTa5N4wZsPb8X5WpFDR4E3UF6BxHyGK7qZS-3JMJ4-Ccy909AHLcdwSrQIrGixebX4VRHeP1QMA9kEMVfWCVXOqYPOht76GaiaWAIsr1Rbu9ymZHQ=)).

---

### 2. Phân Loại Các Kiểu Action Trong Fab
---

Action trong fab scheduling có nhiều "cấp độ trừu tượng" (levels of abstraction). Tùy vào bài toán cụ thể, Agent có thể ra quyết định **rất chi tiết** (gán lot cụ thể cho máy cụ thể) hoặc **ở mức cao** (chọn chiến lược dispatching).

```
Mức Trừu Tượng Của Action:

  ┌────────────────────────────────────────────────┐
  │  Level 4: LOT RELEASE CONTROL                  │  🔼 Cao (Chiến lược)
  │  "Có nên thả thêm lot vào fab không?"          │
  ├────────────────────────────────────────────────┤
  │  Level 3: DISPATCHING RULE SELECTION            │
  │  "Dùng quy tắc SPT, CR, hay FIFO?"            │
  ├────────────────────────────────────────────────┤
  │  Level 2: LOT SELECTION (Lot Prioritization)    │
  │  "Chọn lot nào trong queue để chạy tiếp?"      │
  ├────────────────────────────────────────────────┤
  │  Level 1: LOT-MACHINE ASSIGNMENT                │  🔽 Thấp (Chi tiết)
  │  "Gán lot X cho máy Y"                         │
  └────────────────────────────────────────────────┘
```

---

### 3. Level 1: Lot-Machine Assignment — Gán Trực Tiếp
---

Đây là action **chi tiết nhất**: Agent trực tiếp chỉ định lot nào sẽ được xử lý trên máy nào ([d-nb.info](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQG4tFxE-qV5vn3na6lvjOf-Fv5PfevUWbmWimhWjjaArqKeoOqwmv5-puNToH_flBdOWNsq5XjrTKzhR8NEN1hozliwAsHpDNEzTxPybig9rOo0wySddHSpANw=), [arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGVpixXLWwlJag7vDrh_Bphei4QyM63Yu9RgNWakVbC5TeEIAM_Nsyv-Xqw5Vu_3c_q-QARyCqUZ8foSN516SEIQgvxprAuRLXRygnMzYoXxl3T_BpiSMWsC-A=)).

#### 3.1 Cách thiết kế

```python
# Cách 1: Action = index của lot trong queue
# Khi machine M rảnh → Agent chọn 1 lot từ queue của M
action_space = spaces.Discrete(max_queue_size + 1)  # +1 cho NO-OP

# Ví dụ: Queue có 5 lots: [Lot_12, Lot_7, Lot_23, Lot_45, Lot_3]
# action = 0 → chọn Lot_12
# action = 1 → chọn Lot_7
# action = 2 → chọn Lot_23
# ...
# action = 5 → NO-OP (không chọn lot nào, để máy chờ)
```

```python
# Cách 2: Action = (machine_id, lot_id) — Multi-dimensional
# Agent đồng thời chọn machine VÀ lot
action_space = spaces.MultiDiscrete([num_machines, max_lots])

# Ví dụ: action = (2, 7) → gán Lot 7 cho Machine 2
```

#### 3.2 Khi nào dùng?

| Ưu điểm | Nhược điểm |
|---------|------------|
| ✅ Kiểm soát tối đa, quyết định chi tiết | ❌ Action space **bùng nổ** khi fab lớn |
| ✅ Có thể tìm lời giải rất tốt | ❌ Khó scale: $|A| = O(N_{lots} \times N_{machines})$ |
| ✅ Không phụ thuộc dispatching rule sẵn có | ❌ Cần training rất lâu |

#### 3.3 Ví dụ thực tế trong fab

```
Tình huống: Machine Litho_03 vừa rảnh
Queue trước Litho_03: [Lot_A(CR=0.7), Lot_B(CR=1.2), Lot_C(CR=0.4)]

Action Options:
  ┌─────────────────────────────────────────────────────┐
  │ action=0: Chọn Lot_A (CR=0.7, đang trễ nhẹ)       │
  │ action=1: Chọn Lot_B (CR=1.2, đi trước lịch)      │
  │ action=2: Chọn Lot_C (CR=0.4, đang trễ NẶNG!) 🚨  │
  │ action=3: NO-OP (để máy chờ)                       │
  └─────────────────────────────────────────────────────┘

Agent thông minh → chọn action=2 (Lot_C) vì CR thấp nhất
```

---

### 4. Level 2: Lot Selection / Lot Prioritization — Chọn Lot Từ Queue
---

Thay vì gán cặp (lot, machine), Agent chỉ cần **xếp hạng (rank) các lot** trong queue. Máy sẽ tự động lấy lot có rank cao nhất.

#### 4.1 Cách thiết kế

```python
# Agent output: priority score cho mỗi lot
# Neural network output layer: num_lots neurons → softmax → probabilities
# Lot có probability cao nhất được chọn

class LotPriorityAgent:
    def select_action(self, state, eligible_lots):
        """
        Input: state observation + danh sách lots hợp lệ
        Output: index của lot được chọn
        """
        # Neural network tính score cho mỗi lot
        scores = self.policy_network(state)  # shape: [max_lots]
        
        # Áp action mask: chỉ giữ lot hợp lệ
        masked_scores = scores.clone()
        masked_scores[~eligible_lots] = float('-inf')
        
        # Chọn lot có score cao nhất
        action = torch.argmax(masked_scores)
        return action
```

#### 4.2 Khi nào dùng?

Phù hợp khi **machine đã xác định** (trigger là machine rảnh) và Agent chỉ cần quyết định **chọn lot nào** từ queue.

---

### 5. Level 3: Dispatching Rule Selection — Chọn Quy Tắc Dispatching
---

Đây là cách tiếp cận **rất phổ biến và thực tế** trong fab bán dẫn: thay vì chọn lot cụ thể, Agent **chọn dispatching rule phù hợp nhất** cho tình huống hiện tại ([qucosa.de](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQF_hIEi0MsomFDNM5SWGKbNN6ATNgh2dhb9o8dAhyBmaTsPYeDcHMg-01IdUXBd9wV2vo8VgmdoNuA6ZTyBJEYwXxK_luUISbuYcL5LMDVlOQfigRi7MTyCv98tYxPtMa4FYRjjI6u9Ug50Z--4V4OO5sfi_mk=), [meta-intelligence.tech](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFoAyUk1WfZ72D7caQp1wrk2QljKcFTvfpVN1ifiF9hmV3wOAdSOSTa5Laxg24lRy3YYAjaKvdl7B5cq17AkxmM-qSfIxjJR7PEM721WrzunwtsuCQJcvGRnVPcD0fCl-im_q5Ku6chRyjK_hNO4iqE4pgsLKHSwsbj)).

#### 5.1 Các Dispatching Rules Phổ Biến Trong Fab

| Rule | Tên đầy đủ | Logic | Tối ưu cho |
|------|-----------|-------|-----------|
| **FIFO** | First-In-First-Out | Lot đến trước xử lý trước | Công bằng, đơn giản |
| **SPT** | Shortest Processing Time | Lot có thời gian xử lý ngắn nhất | Giảm avg cycle time |
| **LPT** | Longest Processing Time | Lot có thời gian xử lý dài nhất | Cân bằng tải |
| **EDD** | Earliest Due Date | Lot có deadline sớm nhất | Giảm tardiness |
| **CR** | Critical Ratio | Lot có CR nhỏ nhất (khẩn cấp nhất) | On-time delivery |
| **ODD** | Operation Due Date | Operation có deadline sớm nhất | Tiến độ từng step |
| **SRPT** | Shortest Remaining Processing Time | Lot còn ít bước nhất | Throughput |
| **LWNQ** | Least Work in Next Queue | Lot hướng đến queue ít tải nhất | Giảm bottleneck |
| **LWT** | Longest Waiting Time | Lot chờ lâu nhất | Tránh "starvation" |
| **SA** | Setup Avoidance | Lot cùng recipe với batch trước | Giảm setup time |

#### 5.2 Cách Agent Chọn Rule

```python
# Action space = {0, 1, 2, ..., N_rules - 1}
DISPATCHING_RULES = {
    0: "FIFO",      # First In First Out
    1: "SPT",       # Shortest Processing Time
    2: "EDD",       # Earliest Due Date
    3: "CR",        # Critical Ratio
    4: "ODD",       # Operation Due Date
    5: "SRPT",      # Shortest Remaining Processing Time
    6: "LWNQ",      # Least Work in Next Queue
    7: "SA",         # Setup Avoidance
}

action_space = spaces.Discrete(len(DISPATCHING_RULES))

# Khi machine rảnh:
# 1. Agent quan sát state → chọn action (rule index)
# 2. Rule được áp dụng lên queue → xác định lot
# 3. Lot được gán vào machine
```

#### 5.3 Dynamic Rule Weighting — Kết Hợp Nhiều Rules

Phiên bản nâng cao: Agent không chỉ chọn **1 rule** mà **gán trọng số (weights) cho nhiều rules đồng thời** ([appliedsmartfactory.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEyjVtLbCDw9eaHmN5AaPpn6UfHwe7AGnlWOA1YFiL9QBzwEKQZgZYocqxGvMPOz6UGmsHOavzKUZRhVgoib9iKHkYFT4cOyQrtfwjj-Q9UKObJ8kQz0D5bNEbe2Dcx-Ec6Xiq_-MI3MpjP-iq_FCbCpYWRBrVxlIAN2lxG7jmqAZYiAweYTVTf79tAGQjsg1lzcm97v_7Zb3zhf1TR7LuivpISo8EuAVh7owRuP3ObuLuqORTlp2i5Bd9suFuq_F1SAIi3XnbMJCe_NIaFHJqU47S1cQ==)):

```
Composite Dispatching Score cho mỗi lot:

  Score(lot_i) = w₁ × FIFO(lot_i) + w₂ × CR(lot_i) + w₃ × SA(lot_i) + ...

  Trong đó [w₁, w₂, w₃, ...] do Agent quyết định!

  ┌─────────────────────────────────────────────────┐
  │         Neural Network (Actor)                   │
  │                                                  │
  │  State ──→ [hidden layers] ──→ [w₁, w₂, ..., wK]│
  │                                  (softmax)       │
  │                                                  │
  │  Ví dụ output: [0.1, 0.5, 0.3, 0.05, 0.05]     │
  │                 FIFO  CR   SA   SPT   EDD        │
  │                                                  │
  │  → Agent "pha trộn" 50% CR + 30% SA + ...        │
  └─────────────────────────────────────────────────┘
```

#### 5.4 Tại sao Rule Selection phổ biến hơn Direct Assignment?

| Tiêu chí | Direct Assignment | Rule Selection |
|----------|------------------|----------------|
| Action space size | $O(N_{lots})$ — rất lớn | $O(N_{rules})$ — nhỏ, cố định (~8-12) |
| Scalability | ❌ Khó scale khi fab lớn | ✅ Không phụ thuộc kích thước fab |
| Interpretability | ❌ "Tại sao chọn lot này?" khó giải thích | ✅ "Vì Agent đang dùng CR rule" — dễ hiểu |
| Transfer Learning | ❌ Phải retrain khi fab thay đổi | ✅ Rules vẫn applicable |
| Tối ưu tuyệt đối | ✅ Tiềm năng tốt hơn (nếu train đủ) | ⚠️ Bị giới hạn bởi set rules |

---

### 6. Level 4: Lot Release Control — Quyết Định Thả Lot
---

Đây là action **ở mức chiến lược cao nhất**: Agent quyết định **khi nào và bao nhiêu lot** được đưa vào fab ([appliedsmartfactory.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH5rGMf7mLWPqpXcF4w_d2BagUUtfGUiWnSixMbSqzCv-RnHjZ1Q8EMbOK1qfFakgiKu3J4u6oBNzO83XD6EY_p35cU4rkueHjug1XHWoNsNofQDCr0j8p9dlrIOZCGaZoIpVZvUO5Rhq5xmocwlnoMEYZSgdGRB1FFKyOLT9I6SsitSXt2SvgPCaYheo1V2wQsWwdr2E7Pc-vQlmA3fQrfaWMnFU5JLTToWoUtHVZ12ry0pFKUjm5-f6gIvK8VQz1fFI8nZbdWWszSDtdatpm0D-yx)):

```
Lot Release Pipeline:

  🏭 Fab Backlog           🚪 Release Gate          🔄 Fab Floor
  (Lots chờ vào fab)    (Agent quyết định)     (Lots đang xử lý)
  
  ┌──────────────┐      ┌─────────────┐      ┌──────────────────┐
  │ Lot_101 (A)  │      │             │      │ WIP = 350 lots   │
  │ Lot_102 (B)  │─────▶│  RELEASE?   │─────▶│                  │
  │ Lot_103 (A)  │      │  YES / NO   │      │ Target = 400     │
  │ Lot_104 (C)  │      │  HOW MANY?  │      │                  │
  │ ...          │      │             │      │ Bottleneck @ Litho│
  └──────────────┘      └─────────────┘      └──────────────────┘
```

#### 6.1 Các loại action cho Lot Release

| Action Type | Mô tả | Encoding |
|-------------|-------|----------|
| **Binary Release** | Thả hay không thả (mỗi lot type) | `{0: Don't Release, 1: Release}` |
| **Quantity Control** | Chọn số lượng lot thả vào | `Discrete(0, 1, 2, ..., max_release)` |
| **Type Selection** | Chọn product type nào được thả | `Discrete(num_product_types)` |
| **Rate Control** | Điều chỉnh tốc độ release (lots/giờ) | `Continuous [0.0 - max_rate]` |

#### 6.2 Tại sao Release Control quan trọng?

Thả **quá nhiều lot** → WIP tăng → queue dài → cycle time tăng → bottleneck nghiêm trọng

Thả **quá ít lot** → máy rảnh → throughput giảm → lãng phí capacity

→ Agent phải **cân bằng** giữa WIP level và throughput!

---

### 7. Actions Đặc Thù Cho Batch Tools — Quyết Định Batching
---

Batch tools (furnace, wet bench, implanter) có action space riêng biệt vì chúng xử lý **nhiều lot cùng lúc** ([inficon.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEmLp-2xIxoMl1QBSFvtsYMpvYEi0XtY0BRPogFWduVLYxxCdW2lNqIV4e99V2Tdm5VUeDZlkdEsR0FCR3j_a4HBNxTgLfTrFL0ZewadNGQoNhArYSZ44N_cVH3lQ1Pbyd4cJsBi9z-x48fNpFK3RL6UDsebu6QmNcT4Tt38-gtmnzRYLnOSBKA0VEi)):

#### 7.1 Thách thức của Batch Tool

```
Batch Tool Dilemma (Furnace, batch size = 4-6 lots):

Tình huống: Furnace rảnh, queue có 3 lots cùng recipe

  Option A: Chạy ngay (batch size = 3/6 = 50% full)
    ✅ Lots được xử lý nhanh → giảm waiting time
    ❌ Machine utilization thấp (chạy nửa batch)
    ❌ "Lãng phí" capacity cho lot tiếp theo

  Option B: Đợi thêm lots (target full batch = 6)
    ✅ Machine utilization tối đa
    ❌ Lots hiện tại phải chờ → tăng cycle time
    ❌ Rủi ro: lot mới có thể không đến kịp

  Option C: Đợi thêm 1 lot (batch size = 4)
    ⚖️ Cân bằng giữa A và B

  → Agent phải quyết định: Chạy ngay? Đợi bao lâu?
```

#### 7.2 Action Space cho Batch Tools

```python
# Action cho batch tool decision
class BatchToolAction:
    actions = {
        0: "START_NOW",           # Chạy batch ngay với lots hiện có
        1: "WAIT_SHORT",          # Đợi thêm 15 phút
        2: "WAIT_MEDIUM",         # Đợi thêm 30 phút
        3: "WAIT_LONG",           # Đợi thêm 60 phút
        4: "START_PARTIAL",       # Chạy batch với lots cùng recipe (bỏ qua lot khác recipe)
    }
```

---

### 8. Actions Cho Setup Avoidance — Tránh Chuyển Đổi Công Cụ
---

Setup change (chuyển đổi recipe/công cụ trên máy) thường **tốn rất nhiều thời gian** (30 phút - vài giờ). Agent cần quyết định có nên tránh setup hay không ([inficon.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEmLp-2xIxoMl1QBSFvtsYMpvYEi0XtY0BRPogFWduVLYxxCdW2lNqIV4e99V2Tdm5VUeDZlkdEsR0FCR3j_a4HBNxTgLfTrFL0ZewadNGQoNhArYSZ44N_cVH3lQ1Pbyd4cJsBi9z-x48fNpFK3RL6UDsebu6QmNcT4Tt38-gtmnzRYLnOSBKA0VEi)):

```
Setup Avoidance Dilemma:

Machine đang setup cho Recipe A. Queue:
  ┌──────────────────────────────────────────────────────┐
  │ Lot_1: Recipe A (CR=1.1)  ← Không cần setup change  │
  │ Lot_2: Recipe A (CR=0.9)  ← Không cần setup change  │
  │ Lot_3: Recipe B (CR=0.3)  ← CẦN setup change! 🔧    │
  │ Lot_4: Recipe A (CR=1.5)  ← Không cần setup change  │
  └──────────────────────────────────────────────────────┘

  Lot_3 có CR thấp nhất (khẩn cấp nhất) NHƯNG cần setup change (45 phút)

  Action Options:
  ┌─────────────────────────────────────────────────────────┐
  │ (a) Chạy Lot_1 (Recipe A, no setup) → nhanh nhưng      │
  │     Lot_3 phải chờ thêm                                │
  │                                                         │
  │ (b) Chạy Lot_3 (Recipe B, cần setup 45') → Lot_3       │
  │     được xử lý sớm nhưng mất 45' setup                 │
  │                                                         │
  │ (c) Chạy Lot_1 rồi Lot_2 (cùng Recipe A) → tối ưu     │
  │     setup nhưng Lot_3 chờ lâu hơn                      │
  └─────────────────────────────────────────────────────────┘
```

→ Agent phải học cân bằng giữa **urgency** (CR thấp → cần gấp) và **efficiency** (tránh setup → tiết kiệm thời gian).

---

### 9. Action Masking — Lọc Bỏ Hành Động Không Hợp Lệ
---

Đây là kỹ thuật **cực kỳ quan trọng** trong fab scheduling: trong mỗi state, **không phải action nào cũng hợp lệ** ([nih.gov](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHPGEAPJn2hPkh1cA8ajIYD-rOHN7yauyMQCDUtAaEaoGVNm-vjN7TG5Cttj3YGhewdqmTu-wfEcHSd0Ga6sur5mzCh87GP8Nya1oO9cdUtC5pbFkC3zOm4T6w2bex4u7Gp-VPz-PCR0IW3vQZJ), [oup.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHMV3u8IWH-zLoW0Zk8yMBY98sY3I4T9XSOUIBImAqj8H3mx1ned2Z0gG1WF5cO6W665fQ3KxSarJZxliD2VgzNfE1h52MueWy8zz2YCpsBazTOuw8RIKAVBQelT_vGCv2tJ8e0KtFf6b-28TIeqG0oxw==)).

#### 9.1 Tại sao cần Action Masking?

| Tình huống Invalid Action | Hậu quả nếu không mask |
|--------------------------|----------------------|
| Gán lot Recipe B cho máy chỉ hỗ trợ Recipe A | ❌ Lỗi sản phẩm |
| Chọn lot từ queue trống | ❌ Crash simulation |
| Gán lot cho máy đang bận/hỏng | ❌ Deadlock |
| Chạy batch trên single-wafer tool | ❌ Bất khả thi |
| Vi phạm tool dedication constraint | ❌ Contamination risk |

#### 9.2 Cách Triển Khai Action Masking

```python
class FabSchedulingEnv:
    def get_action_mask(self, state):
        """
        Trả về binary mask: 1 = action hợp lệ, 0 = không hợp lệ
        """
        mask = np.zeros(self.action_space.n, dtype=np.float32)
        
        idle_machine = state['trigger_machine']
        queue = state['machine_queue'][idle_machine]
        
        for i, lot in enumerate(queue):
            if i >= self.max_queue_display:
                break
            
            # Kiểm tra tool dedication
            if not self.is_compatible(lot, idle_machine):
                mask[i] = 0  # ❌ Không tương thích
                continue
            
            # Kiểm tra lot có sẵn sàng không
            if lot.status != 'WAITING':
                mask[i] = 0  # ❌ Lot đang bận
                continue
            
            # Kiểm tra recipe compatibility
            if lot.recipe not in idle_machine.supported_recipes:
                mask[i] = 0  # ❌ Machine không hỗ trợ recipe này
                continue
            
            mask[i] = 1  # ✅ Action hợp lệ
        
        # NO-OP luôn hợp lệ (trừ khi bắt buộc phải chọn)
        mask[-1] = 1  # NO-OP
        
        return mask


class MaskedPolicyNetwork(nn.Module):
    def forward(self, state, action_mask):
        """Policy network với action masking"""
        logits = self.network(state)  # Raw scores
        
        # Đặt logit của invalid actions = -∞
        # → Sau softmax, probability = 0
        masked_logits = logits.clone()
        masked_logits[action_mask == 0] = float('-inf')
        
        # Softmax chỉ trên valid actions
        action_probs = F.softmax(masked_logits, dim=-1)
        
        return action_probs
```

#### 9.3 Minh họa Action Masking

```
Ví dụ: Machine Etch_02 rảnh, queue có 6 lots

  Lot    Recipe    Tool Compat?   Status     Mask
  ───    ──────    ────────────   ──────     ────
  L_1    Recipe A     ✅           WAITING     1  ← Valid ✅
  L_2    Recipe B     ❌           WAITING     0  ← Invalid (tool dedication)
  L_3    Recipe A     ✅           PROCESSING  0  ← Invalid (đang chạy rồi)
  L_4    Recipe C     ✅           WAITING     1  ← Valid ✅
  L_5    Recipe A     ✅           HOLD        0  ← Invalid (đang hold)
  L_6    Recipe A     ✅           WAITING     1  ← Valid ✅
  NO-OP    -           -            -          1  ← Always valid

  Action Mask = [1, 0, 0, 1, 0, 1, 1]
  
  Neural Network output (logits): [2.1, 3.5, 1.0, 1.8, 0.5, 2.5, 0.3]
  After masking:                  [2.1, -∞,  -∞,  1.8, -∞,  2.5, 0.3]
  After softmax:                  [0.28, 0,  0,  0.21, 0,  0.42, 0.09]
  
  → Agent chọn L_6 (probability cao nhất = 0.42)
```

---

### 10. Hierarchical Actions — Multi-Agent Architecture
---

Trong fab thực tế, không thể dùng **1 agent duy nhất** cho toàn bộ nhà máy. Kiến trúc **hierarchical multi-agent** phân chia quyết định theo cấp bậc ([nih.gov](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHRWxn26iNz5OV3mF1JSKow4fkMDAc_6Js974bCnJwQcZPCSehc-Uuin2RnlBvFbTGW5GF48CDeB7PChZPZ3nKGABcsfJtKxkPdUABQa1hUam33qSNZ37WaIX0WdJ26F6qFAiJiEZM0pDmpmA==), [tandfonline.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQF6D83hbtUf9dcUHd5tI8v-HVQZsaWI3X0IVy1OeNy_V7rqkA6jchjY2yGaLyAwEgLk1A8sGWMKrT6yKu231j2kz1S-71QLQwDUbsqUMZo_iViGxZUfloM-0ZsUjmadXNbXkgOyAs0EE_h0o_peTLg0c9VjQ-zIpctaS464)):

```
╔════════════════════════════════════════════════════════════════╗
║              HIERARCHICAL MULTI-AGENT ARCHITECTURE             ║
╠════════════════════════════════════════════════════════════════╣
║                                                                ║
║  ┌──────────────────────────────────────────────────────────┐  ║
║  │  🌐 HIGH-LEVEL AGENT (Global Coordinator)                │  ║
║  │  Actions:                                                 │  ║
║  │    • Set lot release rate                                │  ║
║  │    • Set optimization objective (CT vs OTD vs Throughput)│  ║
║  │    • Allocate capacity across work centers               │  ║
║  │  Frequency: Every 4-8 hours (shift-level)                │  ║
║  └──────────────────┬───────────────────────────────────────┘  ║
║                     │ "Directives"                              ║
║        ┌────────────┼────────────┐                              ║
║        ▼            ▼            ▼                              ║
║  ┌──────────┐ ┌──────────┐ ┌──────────┐                       ║
║  │ 🔧 Agent │ │ 🔧 Agent │ │ 🔧 Agent │  MID-LEVEL AGENTS     ║
║  │ Litho Bay│ │ Etch Bay │ │ Diff Bay │  (Work Center Level)   ║
║  │          │ │          │ │          │                         ║
║  │ Actions: │ │ Actions: │ │ Actions: │                        ║
║  │ • Select │ │ • Select │ │ • Select │                        ║
║  │   dispatch│ │  dispatch│ │  dispatch│                       ║
║  │   rule   │ │   rule   │ │   rule   │                        ║
║  │ • Batch  │ │          │ │ • Batch  │                        ║
║  │   decision│ │         │ │  decision│                        ║
║  └──────────┘ └──────────┘ └──────────┘                        ║
║        │            │            │                              ║
║        ▼            ▼            ▼                              ║
║  ┌──────────┐ ┌──────────┐ ┌──────────┐                       ║
║  │ ⚙️ Agent │ │ ⚙️ Agent │ │ ⚙️ Agent │  LOW-LEVEL AGENTS     ║
║  │ per Tool │ │ per Tool │ │ per Tool │  (Machine Level)       ║
║  │          │ │          │ │          │                         ║
║  │ Actions: │ │ Actions: │ │ Actions: │                        ║
║  │ • Select │ │ • Select │ │ • Select │                        ║
║  │   lot    │ │   lot    │ │   lot    │                        ║
║  │ • Setup  │ │ • Setup  │ │ • Setup  │                        ║
║  │   decision│ │ decision│ │ decision │                        ║
║  └──────────┘ └──────────┘ └──────────┘                        ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝
```

---

### 11. NO-OP: Hành Động "Không Làm Gì" — Thông Minh Hơn Bạn Nghĩ
---

NO-OP (No Operation) có vẻ vô nghĩa nhưng thực ra **rất quan trọng** trong fab scheduling ([d-nb.info](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE4dehf-ZT5P7XBRu7g8OAbNo7ph-YQjSH7H2Uauy7kpjnKNnB04inICsbaGtaRFiaHz32v-YdtOtNA3snnX_cp2Kjm7_UTlY6gzrfvKz1PIDbpKHi-76w4KQ==)):

| Khi nào NO-OP là tốt? | Giải thích |
|----------------------|-----------|
| **Đợi batch đầy** | Chờ thêm lots cùng recipe cho batch tool → hiệu quả hơn |
| **Tránh setup** | Chờ lot cùng recipe đến thay vì switch recipe → tiết kiệm setup time |
| **Queue Time Strategy** | Chờ lot khẩn cấp hơn đến → ưu tiên đúng đối tượng |
| **Load Balancing** | Không chạy để giảm tải downstream → tránh tạo bottleneck mới |
| **Tránh WIP Build-up** | Không release thêm lot khi fab đang quá tải |

> **Bài học:** Đôi khi quyết định tốt nhất là **không làm gì cả**. Agent cần học được khi nào nên hành động và khi nào nên **chờ đợi chiến lược**.

---

### 12. Tổng Kết: Action Space Blueprint Cho Fab Scheduling
---

| Level | Action Type | Kích thước | Trigger | Phù hợp cho |
|-------|------------|-----------|---------|-------------|
| **L1** | Lot-Machine Assignment | $O(N_{lots} \times N_{machines})$ | Machine idle | Fab nhỏ, cần kiểm soát tối đa |
| **L2** | Lot Selection | $O(N_{queue} + 1)$ | Machine idle | Cân bằng linh hoạt & kiểm soát |
| **L3** | Rule Selection | $O(N_{rules})$ ≈ 8-12 | Machine idle | Fab lớn, cần scalability & giải thích |
| **L3+** | Dynamic Rule Weighting | Continuous $[0,1]^K$ | Machine idle / Periodic | Tối ưu hóa cao cấp |
| **L4** | Lot Release | Binary / Discrete | Periodic / WIP threshold | Quản lý WIP & capacity |
| **Batch** | Batch Decision | Start/Wait/Partial | Batch tool idle | Furnace, wet bench, implanter |
| **Setup** | Setup Avoidance | Run same / Change recipe | Machine idle + queue mix | Litho, etch (setup-intensive) |
| **NO-OP** | Không làm gì | Always available | Any trigger | Chiến lược chờ đợi |

> **Nguyên tắc thiết kế Action Space:**
> 1. **Nhỏ nhất có thể** — Càng ít action → Agent học nhanh hơn
> 2. **Đủ lớn để expressive** — Phải cover được các quyết định cần thiết
> 3. **Luôn có Action Masking** — Ngăn Agent chọn hành động bất hợp lệ
> 4. **Luôn có NO-OP** — Cho Agent quyền "chờ đợi chiến lược"
> 5. **Event-driven** — Chỉ yêu cầu Agent quyết định khi cần thiết

Nếu bạn muốn đi sâu vào phần tiếp theo — **Reward Function** (Agent được thưởng/phạt thế nào) hoặc muốn xem chi tiết hơn về một action type cụ thể, hãy cho tôi biết nhé! 🎓

## 4. Reward
---


Nếu **State** là "đôi mắt", **Action** là "đôi tay", thì **Reward** chính là "người thầy" — nó dạy Agent phân biệt quyết định tốt và quyết định xấu. Trong fab bán dẫn, thiết kế reward function là **nghệ thuật** hơn là khoa học, vì phải cân bằng nhiều mục tiêu mâu thuẫn nhau.

---

### 1. Reward Là Gì Và Tại Sao Nó Quan Trọng?
---

Reward function $R(s, a, s')$ là tín hiệu số mà Agent nhận từ environment sau mỗi action. Mục tiêu cuối cùng của Agent là tối đa hóa **tổng phần thưởng tích lũy có chiết khấu** ([d-nb.info](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQG9AtjplGdsr-SLEVq1GcIHIZkyWw6IFheUmbb-Ckw45nwA-HnddTqrg7puL1nxpzI3aivF8mZYamNTFRY0NWQvWUkcnO2-NPUma3J4u5dKiUzTyWiUOV4dB2k=)):

$$G_t = \sum_{k=0}^{T} \gamma^k \cdot r_{t+k+1}$$

Trong đó $\gamma \in [0, 1]$ là **discount factor** (hệ số chiết khấu):
- $\gamma \to 0$: Agent **cận thị** (chỉ quan tâm reward ngay lập tức)
- $\gamma \to 1$: Agent **viễn thị** (quan tâm đến reward dài hạn)

> **Ví von:** Reward giống như "bảng lương" của nhân viên scheduling. Nếu bảng lương thiết kế sai → nhân viên tối ưu cho bản thân (ví dụ: chạy nhiều lot dễ, bỏ qua lot khó) thay vì tối ưu cho nhà máy!

```
        Agent thực hiện action
              │
              ▼
    ┌──────────────────┐
    │   ENVIRONMENT    │
    │   (Fab Floor)    │
    └────────┬─────────┘
             │
             ▼
    ┌──────────────────────────────────────────┐
    │        REWARD FUNCTION                    │
    │                                          │
    │  "Lot hoàn thành đúng hạn?"  → +reward  │
    │  "Lot trễ deadline?"         → -penalty  │
    │  "Queue time vi phạm?"       → -penalty  │
    │  "Setup change không cần?"   → -penalty  │
    │  "Machine idle lâu?"         → -penalty  │
    │  "Throughput tăng?"          → +reward   │
    │                                          │
    └──────────────────────────────────────────┘
             │
             ▼
        Agent học: "À, hành động này TỐT/XẤU"
```

---

### 2. Các KPI Chính Của Fab Và Reward Tương Ứng
---

Fab bán dẫn có **nhiều mục tiêu (objectives)** cần tối ưu đồng thời, và mỗi mục tiêu sẽ được "dịch" thành một thành phần reward ([semanticscholar.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHwPH1w0W3_uc_HNRe-6RwO-j0nVnizSOjhNTfjgOESsOmnWWUtM-AKTBacab5ULQAxOcaXeU6eNPEQV7mPqkeb4cAj2Fq1edu7r0e4L8MeFUimC63fAGyIDj2siFaio_KFWlsfLF9ZOXPXX9FPo1g90icKOPdV9D2VlN4sYBfKKP9q96S1Tnmomg==), [appliedsmartfactory.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFGRsFUEK4hNSXeEeYctvdqkOtBPl8BnYYfxm4dEKF2uA9fagn83atOzlXQI5pIl2Ze66_OqK2qAn-PbWOrY98XXesN4gdXYx3Qt6dHYKmFgNwg_j2FDUkVdj4cL9k3CM4L6TBJ94GYhuWeU4aX5xyJ-H9xPhHq83VY7L10cC3F5jO7n_tkc_lOasfO92Iy02bx6eVfyNRB62G-HOlVk1_Wl29DOuiTVlYv1f47TIWKO4v0-mS06CsolmeP0Ehiw221nDHo3eWybMQWshy5BvLoSONDww==)):

| KPI Nhà Máy | Mục tiêu | Reward Signal | Ai quan tâm? |
|-------------|---------|--------------|--------------|
| **Cycle Time (CT)** | Minimize | Phạt khi CT dài | Production Manager |
| **Throughput (TP)** | Maximize | Thưởng khi output tăng | Factory Director |
| **On-Time Delivery (OTD)** | Maximize % | Thưởng khi lot đúng hạn | Customer / Sales |
| **Tardiness** | Minimize | Phạt khi lot trễ | Planning Team |
| **Machine Utilization** | Maximize | Thưởng khi máy chạy nhiều | Equipment Team |
| **WIP Level** | Target range | Phạt khi WIP quá cao/thấp | Fab Management |
| **Queue Time Violations** | Minimize | Phạt **nặng** khi vi phạm | Quality Team |
| **Setup Time** | Minimize | Phạt khi setup nhiều | Efficiency Team |
| **Makespan** | Minimize | Phạt khi tổng thời gian dài | Overall |

> **Mâu thuẫn cố hữu:** Maximize Utilization ↔ Minimize Cycle Time. Chạy máy 100% tải → queue dài → CT tăng! Agent phải học cách **cân bằng**.

---

### 3. Reward Components Chi Tiết — Từng Thành Phần
---

#### 3.1 🕐 Cycle Time Reward

Cycle time = tổng thời gian lot ở trong fab (từ lúc release đến lúc ship)

$$R_{CT} = -\frac{CT_{actual} - CT_{target}}{CT_{target}}$$

| Giá trị | Ý nghĩa |
|---------|---------|
| $R_{CT} = 0$ | Lot đạt đúng target CT |
| $R_{CT} < 0$ | Lot chậm hơn target → **PHẠT** |
| $R_{CT} > 0$ | Lot nhanh hơn target → **THƯỞNG** |

```python
def reward_cycle_time(lot, target_ct):
    """Reward dựa trên cycle time vs target"""
    actual_ct = lot.completion_time - lot.release_time
    
    # Normalized deviation from target
    ct_deviation = (actual_ct - target_ct) / target_ct
    
    # Negative = over target (bad), Positive = under target (good)
    return -ct_deviation
```

#### 3.2 📦 Tardiness Reward

Tardiness = mức độ trễ so với due date (chỉ tính khi trễ, không tính khi sớm)

$$T_j = \max(0, \ C_j - d_j)$$
$$R_{tardiness} = -C_{delay} \times \sum_{j \in \text{completed lots}} T_j$$

```python
def reward_tardiness(completed_lots, penalty_coefficient=1.0):
    """Phạt cho mỗi lot hoàn thành sau deadline"""
    total_tardiness = 0
    for lot in completed_lots:
        tardiness = max(0, lot.completion_time - lot.due_date)
        total_tardiness += tardiness
    
    return -penalty_coefficient * total_tardiness
```

Ngoài ra có thể phạt **phi tuyến** (exponential) cho lot trễ rất nhiều:

$$R_{tardiness}^{exp} = -\sum_j \begin{cases} 0 & \text{if } C_j \leq d_j \\ \alpha \cdot e^{\beta \cdot T_j} & \text{if } C_j > d_j \end{cases}$$

→ Lot trễ 1 giờ: phạt nhẹ. Lot trễ 1 ngày: phạt **cực nặng**.

#### 3.3 🚨 Queue Time Violation Penalty

Đây là reward **quan trọng bậc nhất** trong fab bán dẫn vì vi phạm queue time = wafer hỏng = **tiền mất**!

$$R_{QT} = -C_{qt} \times \sum_{j \in \text{lots}} \max\big(0, \ t_{wait,j} - t_{max\_queue,j}\big)$$

```python
def reward_queue_time(lots_in_process, penalty_heavy=-100.0, penalty_warning=-10.0):
    """
    Phạt vi phạm queue time constraint
    - Phạt nhẹ khi gần ngưỡng (cảnh báo sớm)
    - Phạt NẶNG khi thực sự vi phạm
    """
    reward = 0
    for lot in lots_in_process:
        if not lot.has_qt_constraint:
            continue
        
        qt_ratio = lot.current_wait / lot.max_queue_time
        
        if qt_ratio > 1.0:
            # VI PHẠM! Phạt rất nặng
            reward += penalty_heavy * (qt_ratio - 1.0)
        elif qt_ratio > 0.8:
            # CẢNH BÁO: gần ngưỡng → phạt nhẹ, khuyến khích hành động
            reward += penalty_warning * (qt_ratio - 0.8)
    
    return reward
```

```
Queue Time Penalty Curve:

  Penalty
    │
    │                                    ╱ Violation zone
    │                                   ╱  (phạt rất nặng!)
    │                                  ╱
    │                          ╱──────╱
    │                  Warning╱
    │               zone     ╱
    │              (phạt nhẹ)╱
    │─────────────╱─────────┼──────────────▶ qt_ratio
    0           0.8         1.0
               ↑             ↑
          Bắt đầu         VI PHẠM!
          cảnh báo
```

#### 3.4 🔧 Setup Time Penalty

Mỗi setup change tốn thời gian (30 phút - vài giờ) và giảm productive time:

$$R_{setup} = -C_{setup} \times \sum_{m \in \text{machines}} N_{setups,m} \times T_{setup,m}$$

```python
def reward_setup(machines, setup_penalty_per_minute=0.5):
    """Phạt cho setup changes không cần thiết"""
    reward = 0
    for machine in machines:
        if machine.just_performed_setup:
            setup_time = machine.last_setup_duration  # phút
            reward -= setup_penalty_per_minute * setup_time
    return reward
```

#### 3.5 📊 Machine Utilization Reward

$$R_{util} = C_{util} \times \frac{1}{|M|}\sum_{m \in M} U_m$$

Trong đó $U_m = \frac{\text{Productive Time}_m}{\text{Total Time}_m}$

```python
def reward_utilization(machines, util_coefficient=1.0):
    """Thưởng cho utilization cao"""
    avg_util = np.mean([m.utilization for m in machines])
    return util_coefficient * avg_util
```

> **Cảnh báo:** Không nên thưởng utilization **quá mạnh** → Agent sẽ "nhồi" lot vào máy liên tục → WIP tăng → CT tăng!

#### 3.6 📈 Throughput Reward

$$R_{TP} = C_{tp} \times N_{completed}$$

```python
def reward_throughput(num_lots_completed_this_step, tp_coefficient=5.0):
    """Thưởng khi lot hoàn thành"""
    return tp_coefficient * num_lots_completed_this_step
```

#### 3.7 📦 WIP Control Reward

WIP quá cao = tắc nghẽn. WIP quá thấp = máy rảnh. Cần giữ trong **target range** ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE4PlWC33DMekrJRTtYsbVJf7OMf_g5eJqHCxZUnpPN8IDDtUq4Lfbh7nWkwYaGbf17o1qOdzN5nRdqGzTBHQpDpUzOUg8Xd-zm802AHWkD8yi7SsAdakFFesQM)):

$$R_{WIP} = -C_{high} \cdot \max(0, WIP - WIP_{max}) \;-\; C_{low} \cdot \max(0, WIP_{min} - WIP)$$

```python
def reward_wip_control(current_wip, wip_target_min=300, wip_target_max=400,
                       penalty_high=2.0, penalty_low=1.0):
    """Phạt khi WIP ra ngoài target range"""
    reward = 0
    if current_wip > wip_target_max:
        reward -= penalty_high * (current_wip - wip_target_max)
    elif current_wip < wip_target_min:
        reward -= penalty_low * (wip_target_min - current_wip)
    # Trong range → reward = 0 (neutral) hoặc +bonus nhỏ
    return reward
```

```
WIP Control Reward Landscape:

  Reward
    │
    │           ┌────────────────┐
  0 ┤───────────│  TARGET ZONE   │───────────
    │          ╱│  (WIP OK ✅)   │╲
    │         ╱ │                │ ╲
    │        ╱  └────────────────┘  ╲
    │       ╱                        ╲
    │      ╱  ❌ WIP quá thấp    WIP quá cao ❌
    │     ╱   (máy rảnh)         (tắc nghẽn)
    │────╱───────────────────────────────╲────▶ WIP
         WIP_min              WIP_max
         (300)                (400)
```

---

### 4. Composite Reward — Kết Hợp Tất Cả
---

Trong thực tế, KHÔNG BAO GIỜ dùng 1 reward component duy nhất. Luôn kết hợp bằng **weighted sum** ([semanticscholar.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHwPH1w0W3_uc_HNRe-6RwO-j0nVnizSOjhNTfjgOESsOmnWWUtM-AKTBacab5ULQAxOcaXeU6eNPEQV7mPqkeb4cAj2Fq1edu7r0e4L8MeFUimC63fAGyIDj2siFaio_KFWlsfLF9ZOXPXX9FPo1g90icKOPdV9D2VlN4sYBfKKP9q96S1Tnmomg==)):

$$\boxed{R_t = w_1 R_{CT} + w_2 R_{tardiness} + w_3 R_{QT} + w_4 R_{setup} + w_5 R_{util} + w_6 R_{TP} + w_7 R_{WIP}}$$

#### 4.1 Code Tổng Hợp

```python
class FabRewardFunction:
    def __init__(self, weights=None):
        # Default weights — cần tuning theo mục tiêu cụ thể
        self.weights = weights or {
            'cycle_time':     0.15,
            'tardiness':      0.20,
            'queue_time':     0.25,  # Cao nhất vì vi phạm = hỏng wafer
            'setup':          0.10,
            'utilization':    0.10,
            'throughput':     0.10,
            'wip_control':    0.10,
        }
    
    def compute(self, state, action, next_state, info):
        """Tính tổng reward"""
        rewards = {}
        
        # 1. Cycle Time
        rewards['cycle_time'] = self._reward_ct(info)
        
        # 2. Tardiness
        rewards['tardiness'] = self._reward_tardiness(info)
        
        # 3. Queue Time Violations (PHẠT NẶNG NHẤT)
        rewards['queue_time'] = self._reward_qt(info)
        
        # 4. Setup Penalty
        rewards['setup'] = self._reward_setup(info)
        
        # 5. Machine Utilization
        rewards['utilization'] = self._reward_util(info)
        
        # 6. Throughput
        rewards['throughput'] = self._reward_throughput(info)
        
        # 7. WIP Control
        rewards['wip_control'] = self._reward_wip(info)
        
        # Weighted sum
        total_reward = sum(
            self.weights[key] * rewards[key] 
            for key in rewards
        )
        
        return total_reward, rewards  # Trả về cả detail để debug
```

#### 4.2 Ví Dụ Trọng Số Theo Chiến Lược Nhà Máy

| Chiến lược | $w_{CT}$ | $w_{tard}$ | $w_{QT}$ | $w_{setup}$ | $w_{util}$ | $w_{TP}$ | $w_{WIP}$ |
|-----------|----------|-----------|----------|-----------|----------|---------|---------|
| **Customer-First** (ưu tiên delivery) | 0.10 | **0.35** | 0.25 | 0.05 | 0.05 | 0.10 | 0.10 |
| **Throughput-Max** (ưu tiên output) | 0.10 | 0.10 | 0.20 | 0.10 | 0.15 | **0.25** | 0.10 |
| **Quality-First** (ưu tiên chất lượng) | 0.10 | 0.10 | **0.40** | 0.05 | 0.05 | 0.10 | 0.20 |
| **Balanced** (cân bằng) | 0.15 | 0.15 | 0.20 | 0.10 | 0.15 | 0.15 | 0.10 |

---

### 5. Dense vs Sparse Reward — Khi Nào Cho Thưởng?
---

Đây là một trong những **quyết định thiết kế quan trọng nhất** ([mdpi.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFZXtiMP-t2PpMNXQ2Bh3_glEb18GnJgCC_lFoB4rcLCo4A0P3Rok1fOFJXnqOVsWCpDc8PIsFetD0nSxUJ4VGexW2yIsgOjHHdtQHXCax2zhH5fePfJ6ZCEYsYhqAclzKvnqL1), [sciopen.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQETzlc1VJLoiqSBVbZJ9CTV2MzCKwBkfa8uKYj1r25eoaQuq7IFpQHjXk17V75PXqc6DTzUGk2W4xxhbsWTDmOa9dqfvpivaKTNohRIS5O5WezTNNh3iKvbOxAXgH0UHpM-VPYaImsgv8jVNeFLklvm9VDIyQ==)):

```
SPARSE REWARD:
═══════════════════════════════════════════════════▶
  0    0    0    0    0    0    0    0    0    -50
  │    │    │    │    │    │    │    │    │     │
  ▼    ▼    ▼    ▼    ▼    ▼    ▼    ▼    ▼     ▼
 a1   a2   a3   a4   a5   a6   a7   a8   a9   done
                                              (trễ!)
Agent: "Tôi đã sai ở bước nào...? 🤷"  ← Credit Assignment Problem!


DENSE REWARD:
═══════════════════════════════════════════════════▶
 +2   -1   +3   -5   +1   +2   -8   +1   +4   -10
  │    │    │    │    │    │    │    │    │     │
  ▼    ▼    ▼    ▼    ▼    ▼    ▼    ▼    ▼     ▼
 a1   a2   a3   a4   a5   a6   a7   a8   a9   done

Agent: "Bước 4 và 7 bị phạt nặng → tránh lặp lại!" ✅
```

| | **Sparse Reward** | **Dense Reward** |
|---|---|---|
| **Khi nào cho** | Chỉ ở cuối episode | Mỗi step / decision point |
| **Ưu điểm** | Đơn giản, đúng mục tiêu cuối cùng | Agent học nhanh, tín hiệu rõ ràng |
| **Nhược điểm** | Học rất chậm, credit assignment khó | Cần thiết kế cẩn thận, có thể gây bias |
| **Ví dụ Fab** | $R = -C_{max}$ chỉ ở cuối | Thưởng/phạt mỗi lần dispatch |
| **Phù hợp** | Bài toán nhỏ, offline | Fab scheduling thực tế |

> **Trong fab: LUÔN dùng Dense Reward** vì mỗi episode (chạy hết tất cả lots) có thể kéo dài **hàng nghìn bước** quyết định. Sparse reward sẽ khiến Agent không thể học.
>

Sparse reward là một trong những **thách thức lớn nhất** trong DRL: Agent thực hiện hàng trăm, hàng nghìn hành động nhưng chỉ nhận được phản hồi **rất ít lần** (hoặc chỉ ở cuối episode). Điều này khiến Agent không biết "sai ở bước nào" — gọi là **Credit Assignment Problem** ([geeksforgeeks.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEd_JpyEo0ao8N8RSo0_Cl76gXz7pW42-DiM38pIxqtI_DZKWdMVjFNJppHzUVG95AR-yWV2iHSoxnBhZnjWE2xXHaIQxDsbuVCdCTL8rOCBNN5Hdh9GOPrP_yLUmPvhVLe4he_FDGB-rmv9prn360tqDBN6HjP7zGQQHwzI_7W4HjFShYRuLVrt0BWC2YEVi_deVA=), [arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFqZtTpPhq5rhlRZFxFgYSDrSwNjmKIFIo1iZ3Vtl7_IyhrmkMGkWYoDIwwukQVx8kZ5lJCql1YKTd33DuCey4ZrwnB4UT2C7Jeh35VtRGlpcPRcE-EFsouKIXQ)).

```
SPARSE REWARD trong Fab Scheduling:

  ═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╗
  a₁  a₂  a₃  a₄  a₅  ...  a₉₈  a₉₉  a₁₀₀  ...  aₙ  ║ R = -50
  ═══╧═══╧═══╧═══╧═══╧═══╧════╧════╧═════╧═══╧═══╧═══╝
   0   0   0   0   0   0    0    0     0    0   0
   ↑                                            ↑
   Không biết sai                          Chỉ biết KẾT QUẢ XẤU
   ở đâu! 🤷                              ở cuối cùng

   Agent: "1000 quyết định, cái nào gây ra kết quả xấu?"
```

Dưới đây là **7 chiến lược chính** để giải quyết vấn đề này, sắp xếp từ đơn giản đến phức tạp.

---

#### Chiến Lược 1: Reward Shaping — "Thêm Biển Báo Dọc Đường"
---

Ý tưởng: Thay vì chỉ cho reward ở cuối, **thêm reward phụ trợ** (auxiliary reward) ở các bước trung gian để "gợi ý" cho Agent đi đúng hướng ([geeksforgeeks.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFaulKC5Sc01hjxeNBCH3obQcRx9n_m__yj7X32XSDiWbcdzpo1Rt7U2W3QTM-p6LPO5_RbSFBlesNLyf3gUGt9nqLlg6cHIoaR1GW5NJ22s6CeH9MAfJZxBv2-e-PZJZWe0gt7f-LwSPqsORjfdc8ApPapQ3dTOT7h6jD5xVzYaC_5yRlrWdtHMU5KDlmWQ5T2uQ==)):

```
TRƯỚC (Sparse):
  ═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╗
   0   0   0   0   0   0   0   0   0   R  ║
  ═══╧═══╧═══╧═══╧═══╧═══╧═══╧═══╧═══╧═══╝
  
SAU khi Reward Shaping (Dense):
  ═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╤═══╗
  +2  -1  +3  -5  +1  +2  -8  +1  +4   R  ║
  ═══╧═══╧═══╧═══╧═══╧═══╧═══╧═══╧═══╧═══╝
  
  Agent: "A ha! Bước 4 và 7 bị phạt nặng → tránh lặp lại!" ✅
```

##### 1.1 Potential-Based Reward Shaping (PBRS)

Đây là cách **an toàn nhất** vì đảm bảo **không thay đổi optimal policy** ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHUfemInCvVL16aERD69_Ogs-HVczGPzQWRQ5WC4aUIiwzn-Boy_-Zim9mBqxCUbQnVDgUoxPdynOEkhSY_xiHpRFz7yFK2csh_hztAcSvzJ4dsALJ65zhHrWKVFeg=), [github.io](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEILIlmOE_RVAIUVQ3HGTSVdwQIxILRaePTR28VFTHsH1IQaIka16-y44YjNgt04HmuvIjKzUE0OKF-6WLJb1JfoyvqZNX7QtIp2XMOUKZJMoOd6tqznDOh_N34wleafpCT97-gNPH5npzyhIvdyVLC-eJmiimV5t00MwlP9iBYMA==)):

$$R'(s, a, s') = \underbrace{R(s, a, s')}_{\text{reward gốc}} + \underbrace{\gamma \cdot \Phi(s') - \Phi(s)}_{\text{shaping bonus}}$$

Trong đó $\Phi(s)$ là **hàm tiềm năng** (potential function):
- $\Phi(s)$ cao → state "tốt", gần mục tiêu
- $\Phi(s)$ thấp → state "xấu", xa mục tiêu

```python
# Ví dụ Fab: Potential function dựa trên tiến triển lot
def potential(state):
    """State càng gần hoàn thành → potential càng cao"""
    total_progress = sum(
        lot.completed_steps / lot.total_steps 
        for lot in state.active_lots
    )
    wip_penalty = -abs(state.wip - state.wip_target) * 0.1
    qt_risk = -sum(1 for lot in state.lots if lot.qt_ratio > 0.8) * 5
    
    return total_progress + wip_penalty + qt_risk

def shaped_reward(s, a, s_next, original_reward, gamma=0.99):
    return original_reward + gamma * potential(s_next) - potential(s)
```

> **Tính chất toán học:** PBRS **đảm bảo** policy tối ưu không thay đổi (policy invariance). Agent vẫn converge đến cùng optimal policy, nhưng **nhanh hơn nhiều**!

##### 1.2 Handcrafted Intermediate Rewards

Cách **thực dụng** hơn: tự thiết kế reward trung gian dựa trên domain knowledge:

```python
def intermediate_reward(event_type, info):
    """Thêm reward phụ tại các event quan trọng"""
    reward = 0
    
    if event_type == 'lot_step_complete':
        reward += 1.0               # Tiến triển: +1 mỗi step
        
    if event_type == 'lot_exit_fab':
        if info['on_time']:
            reward += 20.0           # Đúng hạn: thưởng lớn
        else:
            reward -= 10.0 * info['tardiness_hours']  # Trễ: phạt
    
    if event_type == 'qt_near_violation':
        reward -= 5.0               # Cảnh báo sớm: phạt nhẹ
    
    if event_type == 'qt_violation':
        reward -= 100.0             # Vi phạm thật: phạt CỰC NẶNG
    
    return reward
```

| | PBRS | Handcrafted |
|---|---|---|
| **Đảm bảo optimal policy** | ✅ Có (toán học chứng minh) | ⚠️ Không (có thể gây bias) |
| **Dễ thiết kế** | ⚠️ Cần thiết kế $\Phi(s)$ phù hợp | ✅ Trực quan, dễ hiểu |
| **Hiệu quả** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ (nếu thiết kế đúng) |
| **Rủi ro** | Thấp | Có thể khiến Agent "hack" reward |

---

#### Chiến Lược 2: Curiosity-Driven Exploration — "Tò Mò Để Khám Phá"
---

Ý tưởng: Agent tự tạo **intrinsic reward** (phần thưởng nội tại) dựa trên "mức độ ngạc nhiên" khi gặp state mới. Agent được thưởng khi khám phá **vùng chưa biết** của environment ([geeksforgeeks.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH5hY8xzZB1W3rLUB451SS6LABonKbsHEzNReDpC6RkuvS2mtbI-eXdoX_xc_ixrk30s1Dhz3kFPu2wmHY142wt0iD7ZTaeXgAD72ouRr_yR7Pyt5RJG45nO098A2SE22X5gNdMBe9t86y9gSCeAEtcepnQzTv9wkTCAYrPCBIJ1T0qQAibEBFlxHWfMwqFejcbzuDss8LwAmLF29SWMw==), [milvus.io](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFvnSyd-oZB3Fmtxe-pvSIM2NuTgeVWAps41N2jAqNbn41no132UWi1YVhE25MM4361H_dIWT42PkXtlWjQZ9-pTIbzEuIG2ReahLdJ2f1NsPQHAfhQ6jy-09h0W9vG8k205DGYbW6izTK_YqXjZzIO4-iby150LlEtllL6qlVBOURNvKpD5WgfEQkZakMIlUfm19RXxmA=)):

```
Intrinsic Curiosity Module (ICM):

  State s ──→ ┌───────────────────┐
              │ Forward Model:    │
  Action a ──→│ Predict s_next    │──→ ŝ_next (predicted)
              └───────────────────┘
                                        │
                                        ▼
                              ┌─────────────────┐
  Actual s_next ─────────────▶│ Prediction Error │──→ Intrinsic Reward
                              │ ‖s_next - ŝ_next‖│    r_intrinsic
                              └─────────────────┘

  r_total = r_extrinsic + β × r_intrinsic
  
  Prediction error CAO → State "mới lạ" → Agent "tò mò" → Khám phá!
  Prediction error THẤP → State "quen rồi" → Không hấp dẫn nữa
```

```python
class IntrinsicCuriosityModule:
    def __init__(self, state_dim, action_dim, beta=0.1):
        self.forward_model = ForwardModel(state_dim, action_dim)
        self.beta = beta  # Cân bằng extrinsic vs intrinsic
    
    def compute_intrinsic_reward(self, state, action, next_state):
        """Reward = prediction error → khuyến khích khám phá"""
        predicted_next = self.forward_model(state, action)
        prediction_error = F.mse_loss(predicted_next, next_state)
        return self.beta * prediction_error.item()
    
    def total_reward(self, extrinsic_reward, state, action, next_state):
        intrinsic = self.compute_intrinsic_reward(state, action, next_state)
        return extrinsic_reward + intrinsic
```

**Ứng dụng trong fab:** Khuyến khích Agent thử **dispatch rules khác nhau** ở các tình huống mới, thay vì mãi dùng FIFO.

---

#### Chiến Lược 3: Hindsight Experience Replay (HER) — "Học Từ Thất Bại"
---

Ý tưởng tuyệt vời: Khi Agent **thất bại** trong việc đạt mục tiêu, HER **đổi mục tiêu** thành cái Agent thực sự đạt được → biến thất bại thành bài học thành công ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHuytLy4UuL8iGOIbbYSK1aux9p4Sjkx7l1bbdpjaxAcHXLKPP_rGSD6mQzgzN0NeZo-f1d2Bgh6aqqZmvVZyUcF8XJRV8NQD1xBGQ4oDaj5p3Lnl9xnozGAsOh), [neurips.cc](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHnczal25dCkD3UyZp4tg7CkxaKI_NHiNMds1Z5IL6KagYPqiuDbSRtlgL8givu5Fl5Q_Sk9Kp_7gbiPEoz85F6djxUcLLhfbwnsWI_vB8vssU_1GGLQz6fMWRzOsPv9v9vZNkg6BO0FCi7OklUvtW5R7vE122of6Cc2r31918cUIaaKsLfP3gQFjMYf0DfCM=)):

```
HER Concept:

  Mục tiêu gốc: "Hoàn thành tất cả lots trước deadline"
  Kết quả thực tế: "Chỉ hoàn thành 80% lots đúng hạn"  → THẤT BẠI

  ❌ Cách thường: Reward = -50, Agent không học được gì nhiều

  ✅ HER: Đổi mục tiêu → "Hoàn thành 80% lots đúng hạn"
          → Reward = SUCCESS! Agent học được policy cho mục tiêu này!

  Lần sau, tăng dần mục tiêu: 80% → 85% → 90% → 95% → 100%
```

```python
class HindsightExperienceReplay:
    def __init__(self, replay_buffer, strategy='future'):
        self.buffer = replay_buffer
        self.strategy = strategy  # 'future', 'final', 'episode'
    
    def store_episode(self, episode_transitions, original_goal):
        """Lưu episode gốc + tạo episodes với mục tiêu mới"""
        
        # 1. Lưu episode với mục tiêu gốc
        for transition in episode_transitions:
            self.buffer.add(transition, goal=original_goal)
        
        # 2. HER: Tạo thêm experience với mục tiêu thay thế
        for i, transition in enumerate(episode_transitions):
            if self.strategy == 'future':
                # Chọn state tương lai trong episode làm mục tiêu mới
                future_idx = np.random.randint(i, len(episode_transitions))
                new_goal = episode_transitions[future_idx].achieved_state
                
            elif self.strategy == 'final':
                # Dùng state cuối cùng làm mục tiêu
                new_goal = episode_transitions[-1].achieved_state
            
            # Tính reward mới với mục tiêu mới
            new_reward = compute_reward(transition.achieved_state, new_goal)
            
            # Lưu vào buffer với mục tiêu mới
            self.buffer.add(transition, goal=new_goal, reward=new_reward)
```

> **Ưu điểm:** Biến **mỗi episode thất bại** thành nhiều bài học thành công → tăng data efficiency đáng kể!

---

#### Chiến Lược 4: Curriculum Learning — "Học Từ Dễ Đến Khó"
---

Ý tưởng: Bắt đầu với bài toán **đơn giản** (reward dày), dần dần tăng độ khó đến bài toán **thực tế** (reward thưa) ([geeksforgeeks.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEVk3fslGga6Vxe-8P99AyPaIi8BfEvq1ImML5GrkAHiqw8WqSK5ylzkiGOT9xQ8hEPK7Vh85q-mSJwyurZ1Cc6fC3pmG-SX5IWC0cXxokRlNzg563kqYbP54-De6DHJw8QFUxl8mhTYV27_Ny_Zc53C4V5k4ea6kwJR91lY741IY4z_wa0ftGG)):

```
Curriculum cho Fab Scheduling:

  LEVEL 1 (Dễ):                    LEVEL 2 (Trung bình):
  ┌───────────────────────┐        ┌───────────────────────┐
  │ • 5 lots, 3 machines  │        │ • 20 lots, 8 machines │
  │ • 1 product type      │   →    │ • 3 product types     │
  │ • Không có QT constr. │        │ • Có QT constraints   │
  │ • Dense reward/step   │        │ • Reward mỗi 5 steps  │
  └───────────────────────┘        └───────────────────────┘
           │                                │
           ▼                                ▼
  LEVEL 3 (Khó):                    LEVEL 4 (Thực tế):
  ┌───────────────────────┐        ┌───────────────────────┐
  │ • 50 lots, 15 machines│        │ • 200+ lots, 50+ tools│
  │ • 5 product types     │   →    │ • 10+ product types   │
  │ • QT + tool dedication│        │ • Full constraints    │
  │ • Reward mỗi lot exit │        │ • Sparse: end of day  │
  └───────────────────────┘        └───────────────────────┘
```

```python
class CurriculumScheduler:
    def __init__(self):
        self.level = 1
        self.performance_threshold = 0.8  # 80% target → lên level
    
    def get_env_config(self):
        configs = {
            1: {'num_lots': 5,   'num_machines': 3,  'reward_freq': 'every_step',
                'qt_constraints': False, 'breakdown_prob': 0.0},
            2: {'num_lots': 20,  'num_machines': 8,  'reward_freq': 'every_5_steps',
                'qt_constraints': True,  'breakdown_prob': 0.02},
            3: {'num_lots': 50,  'num_machines': 15, 'reward_freq': 'lot_exit',
                'qt_constraints': True,  'breakdown_prob': 0.05},
            4: {'num_lots': 200, 'num_machines': 50, 'reward_freq': 'end_of_shift',
                'qt_constraints': True,  'breakdown_prob': 0.08},
        }
        return configs[self.level]
    
    def check_promotion(self, avg_performance):
        if avg_performance >= self.performance_threshold:
            self.level = min(self.level + 1, 4)
            print(f"🎓 Promoted to Level {self.level}!")
```

---

#### Chiến Lược 5: Hierarchical RL (HRL) — "Chia Để Trị"
---

Ý tưởng: Phân tách bài toán lớn (sparse reward) thành **nhiều bài toán con** (sub-goals), mỗi bài con có reward riêng (dense hơn) ([wikipedia.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEpMj-gJsqJACFVLDnJ0V1ZAS4aEwt3x4Ct4bOocvdf5UD_FcPilW4X3FcOocHGF_fka2-eKzfNrXZRGAND0g_r-h1grltqXCvWzpEvbFsl9LCdrWpsr55-efThaGmmwbe7vVz9ea8Fhu838g7Xqw==), [arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHQNt_KEGxrAeTks9bBXEp4zJu0GskVdquz6E-Zjizs8z82HKmfyh0E5OxG61oUqe2BK2XhZAqZnnoho9yhu-r2iBydN9xlN24XmlMgC4_2INoUWPP8JdAVsKj45E4=)):

```
TRƯỚC (Flat RL — Sparse):

  Goal: "Minimize makespan cho 200 lots"
  Reward: Chỉ nhận 1 lần ở cuối → SPARSE!

  ═══════════════════════════════════════════════▶ R

SAU (Hierarchical RL — Dense sub-goals):

  ┌─────────────────────────────────────────────────┐
  │ HIGH-LEVEL AGENT                                 │
  │ Goal: "Minimize makespan"                        │
  │ Sub-goals: [Giảm WIP Litho] [Tăng TP Etch] ...  │
  │ Reward: Khi sub-goal đạt → +reward              │
  └───────┬──────────────┬──────────────┬────────────┘
          │              │              │
          ▼              ▼              ▼
  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
  │ LOW-LEVEL   │ │ LOW-LEVEL   │ │ LOW-LEVEL   │
  │ Agent Litho │ │ Agent Etch  │ │ Agent Diff  │
  │             │ │             │ │             │
  │ Sub-goal:   │ │ Sub-goal:   │ │ Sub-goal:   │
  │ "WIP < 50"  │ │ "TP > 100"  │ │ "QT ok"     │
  │             │ │             │ │             │
  │ Reward:     │ │ Reward:     │ │ Reward:     │
  │ mỗi dispatch│ │ mỗi dispatch│ │ mỗi dispatch│
  │ (DENSE!)    │ │ (DENSE!)    │ │ (DENSE!)    │
  └─────────────┘ └─────────────┘ └─────────────┘
```

→ **Sparse global reward** → được phân rã thành **Dense local rewards** cho từng sub-agent!

---

#### Chiến Lược 6: Self-Imitation Learning — "Nhớ Lại Thời Đỉnh Cao"
---

Ý tưởng: Agent **lưu lại các episode tốt nhất** và học lại từ chúng, thay vì chỉ học từ experience gần nhất:

```python
class SelfImitationLearning:
    def __init__(self, buffer_size=10000):
        self.good_buffer = PriorityBuffer(buffer_size)
    
    def store_if_good(self, episode_transitions, total_return):
        """Chỉ lưu episode có return tốt"""
        if total_return > self.good_buffer.min_return:
            self.good_buffer.add(episode_transitions, priority=total_return)
    
    def train_step(self, policy, regular_batch, sil_ratio=0.25):
        """Kết hợp training thường + imitation từ good episodes"""
        # 75% training bình thường (on-policy hoặc off-policy)
        regular_loss = policy.compute_loss(regular_batch)
        
        # 25% imitation learning từ best episodes
        good_batch = self.good_buffer.sample()
        imitation_loss = policy.compute_imitation_loss(good_batch)
        
        total_loss = (1 - sil_ratio) * regular_loss + sil_ratio * imitation_loss
        return total_loss
```

> **Đặc biệt hữu ích trong fab:** Khi Agent "may mắn" tìm được schedule tốt 1 lần → nhớ lại và **tái tạo** hành vi đó!

---

#### Chiến Lược 7: Reward Redistribution & Temporal Credit Assignment
---

Ý tưởng: Sau khi nhận sparse reward ở cuối, **phân bổ ngược** (redistribute) reward cho các bước trước đó dựa trên mức đóng góp:

```
TRƯỚC redistribution:
  a₁   a₂   a₃   a₄   a₅   a₆   a₇   a₈
   0    0    0    0    0    0    0   R=+100

SAU redistribution (ví dụ: RUDDER, Attention-based):
  a₁   a₂   a₃   a₄   a₅   a₆   a₇   a₈
  +5   +2   +30  +8   +1   +40  +4   +10
   ↑                    ↑
   "đóng góp           "đóng góp
   nhẹ"                lớn nhất!"

  → Agent biết: bước 3 và 6 quan trọng nhất cho kết quả tốt
```

```python
class RewardRedistribution:
    def __init__(self, sequence_model):
        # LSTM hoặc Transformer để phân tích chuỗi actions
        self.model = sequence_model  
    
    def redistribute(self, trajectory, final_reward):
        """Phân bổ reward cuối cùng về từng bước"""
        states = [t.state for t in trajectory]
        actions = [t.action for t in trajectory]
        
        # Model học "contribution" của mỗi bước
        contributions = self.model.predict_contributions(states, actions)
        
        # Normalize contributions sao cho tổng = final_reward
        total = sum(contributions)
        redistributed = [
            (c / total) * final_reward for c in contributions
        ]
        
        return redistributed
```

---

#### Tổng Kết: So Sánh Tất Cả Chiến Lược
---

| Chiến lược | Ý tưởng cốt lõi | Ưu điểm | Nhược điểm | Phù hợp cho |
|-----------|-----------------|---------|------------|-------------|
| **1. Reward Shaping** | Thêm reward phụ trợ | Đơn giản, hiệu quả cao | Cần domain knowledge; risk bias | ⭐ Mọi bài toán scheduling |
| **2. Curiosity** | Thưởng khám phá state mới | Tự động, không cần domain | Noisy TV problem; chậm | Exploration-heavy |
| **3. HER** | Đổi mục tiêu từ thất bại | Data-efficient; elegant | Chỉ cho goal-conditioned RL | Goal-based scheduling |
| **4. Curriculum** | Dễ → khó dần | Ổn định; natural | Cần thiết kế curriculum | ⭐ Fab scaling up |
| **5. Hierarchical RL** | Chia bài toán lớn thành nhỏ | Scalable; dense sub-rewards | Phức tạp; cần design | ⭐ Fab lớn, multi-WC |
| **6. Self-Imitation** | Nhớ & lặp lại episode tốt | Đơn giản; hiệu quả | Có thể overfit vào local optima | Bổ sung cho mọi method |
| **7. Reward Redistribution** | Phân bổ reward ngược | Giải quyết credit assignment | Cần sequence model phức tạp | Long-horizon scheduling |

> **Trong thực tế fab scheduling:** Thường kết hợp **Reward Shaping (PBRS) + Curriculum Learning + Hierarchical RL** là combo mạnh nhất. Reward Shaping giải quyết dense signal, Curriculum giúp scale up dần, HRL phân chia trách nhiệm cho multi-agent.

Nếu bạn muốn đi sâu vào bất kỳ chiến lược nào — ví dụ triển khai HER cho fab, hoặc thiết kế curriculum cụ thể — hãy cho tôi biết nhé! 🎓

---

### 6. Reward Shaping — Kỹ Thuật "Gợi Ý" Cho Agent
---

**Reward shaping** = thêm tín hiệu phụ trợ (auxiliary reward) để Agent học nhanh hơn, mà **không thay đổi optimal policy** ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHIPknvwY3jW61SKrTAtxaU40AWBmyM__IqL2XtnWzKpKjV7rPpMCwyjJ8C97ghXXqAagh_Zcl4R_jMTU9jIhOAlVVgXvyDLsPTyuE6h5YwJqcXqdYvDDQf3s6to0E6), [mdpi.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGekLcqzhfXsK1E2XgTlZ18BxD_NmT3jeu9Oytol1rcaKgSsuCZrh1qBGdcoIeLtWLxtpGz4PxiRDtQcbAyiiv5yFOaFwymNeSjTauu_oIVwSJkGjgvLkLH4Lkg_dmm1BLDW-yS)):

#### 6.1 Potential-Based Reward Shaping (PBRS)

$$R'(s, a, s') = R(s, a, s') + \gamma \cdot \Phi(s') - \Phi(s)$$

Trong đó $\Phi(s)$ là **hàm tiềm năng** (potential function). PBRS đảm bảo optimal policy **không thay đổi** dù có thêm shaping reward.

```python
def potential_function(state):
    """
    Potential function cho fab scheduling
    Ý tưởng: state "gần mục tiêu hơn" → potential cao hơn
    """
    # Potential cao khi WIP gần target
    wip_potential = -abs(state['wip'] - state['wip_target'])
    
    # Potential cao khi ít lot gần vi phạm QT
    qt_risk_count = sum(1 for lot in state['lots'] 
                       if lot.qt_ratio > 0.8)
    qt_potential = -qt_risk_count * 10
    
    # Potential cao khi avg CR gần 1.0
    avg_cr = np.mean([lot.cr for lot in state['lots']])
    cr_potential = -abs(avg_cr - 1.0) * 5
    
    return wip_potential + qt_potential + cr_potential

def shaped_reward(state, action, next_state, base_reward, gamma=0.99):
    """Reward sau khi shaping"""
    shaping = gamma * potential_function(next_state) - potential_function(state)
    return base_reward + shaping
```

#### 6.2 Các Chiến Lược Shaping Phổ Biến Trong Fab

| Chiến lược | Mô tả | Ví dụ |
|-----------|-------|-------|
| **Progress Reward** | Thưởng khi lot tiến gần đến mục tiêu | Lot hoàn thành 1 step → +1 |
| **Urgency Bonus** | Thưởng thêm khi xử lý lot khẩn cấp | Xử lý lot CR < 0.5 → +5 bonus |
| **QT Prevention** | Thưởng khi tránh được vi phạm QT | Lot gần QT threshold được xử lý → +10 |
| **Bottleneck Relief** | Thưởng khi giảm tải bottleneck | Lot rời bottleneck WC → +3 |
| **Setup Avoidance Bonus** | Thưởng khi tránh setup change | Chạy lot cùng recipe → +2 |

---

### 7. Các Bẫy (Pitfalls) Khi Thiết Kế Reward Trong Fab
---

Thiết kế reward **sai** có thể dẫn đến hành vi **rất không mong muốn**. Dưới đây là các bẫy phổ biến ([ibm.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEg4A8JPB9g07AH-Ut533t_-EIfCFAqBZ561YA0RxSiH6y3qFi7qDyhDOKw_jX8jAIb63zBTbL2tIkl3dDsabnyR-fSvNDTB-PWF0m86jbs2Y-23dXWj8V47SZk0e5zAiA48FjvVw==)):

#### ⚠️ Bẫy 1: Reward Hacking

```
Vấn đề: Thưởng utilization quá mạnh

  R = +10 × utilization

  Agent học: "Cứ nhồi lot vào máy liên tục!"
  Hậu quả: WIP tăng vọt → queue dài → cycle time tăng gấp 3
  
  ✅ Fix: Kết hợp utilization reward với WIP penalty
```

#### ⚠️ Bẫy 2: Reward Conflict

```
Vấn đề: Minimize CT vs Maximize Utilization mâu thuẫn

  Minimize CT → muốn queue ngắn → máy đôi khi rảnh
  Max Utilization → muốn máy chạy liên tục → queue dài

  ✅ Fix: Cân nhắc trọng số, hoặc dùng Pareto optimization
```

#### ⚠️ Bẫy 3: Starvation

```
Vấn đề: Thưởng throughput quá mạnh

  Agent: "Chạy lot dễ (processing time ngắn) thật nhiều!"
  Hậu quả: Lot khó (processing time dài) bị bỏ quên → tardiness cao
  
  ✅ Fix: Thêm tardiness penalty hoặc fairness reward
```

#### ⚠️ Bẫy 4: Scale Mismatch

```
Vấn đề: Các reward components có scale khác nhau

  R_throughput = +100 (mỗi lot hoàn thành)
  R_setup = -0.5 (mỗi phút setup)

  → Agent hoàn toàn bỏ qua setup vì reward nhỏ quá!
  
  ✅ Fix: Normalize tất cả components về cùng scale [-1, +1]
```

---

### 8. Reward Schedule — Tần Suất Và Timing
---

| Timing | Khi nào tính reward? | Components thường dùng |
|--------|---------------------|----------------------|
| **Per-dispatch** | Mỗi lần dispatch lot lên machine | Immediate: QT check, setup cost, urgency |
| **Per-completion** | Mỗi lần lot hoàn thành 1 step | CT contribution, tardiness update |
| **Per-lot-exit** | Lot rời khỏi fab | Final CT, tardiness, OTD |
| **Periodic** | Mỗi shift / mỗi ngày | WIP level, utilization, throughput |
| **Per-episode** | Cuối simulation run | Overall makespan, total metrics |

```python
class FabRewardSchedule:
    def on_dispatch(self, lot, machine, state):
        """Reward khi dispatch event"""
        r = 0
        r += self.check_qt_penalty(lot)           # QT violation?
        r += self.setup_penalty(machine)           # Setup change?
        r += self.urgency_bonus(lot)               # Lot khẩn cấp?
        return r
    
    def on_step_completion(self, lot, step, state):
        """Reward khi lot hoàn thành 1 step"""
        r = 0
        r += self.progress_reward(lot, step)       # Tiến triển
        r += self.ct_contribution(lot, step)       # CT interim
        return r
    
    def on_lot_exit(self, lot, state):
        """Reward khi lot rời fab"""
        r = 0
        r += self.final_ct_reward(lot)             # CT cuối cùng
        r += self.otd_reward(lot)                  # Đúng hạn?
        r += self.tardiness_penalty(lot)           # Trễ?
        r += self.throughput_reward()               # +1 output
        return r
    
    def on_periodic(self, state, period='shift'):
        """Reward theo chu kỳ"""
        r = 0
        r += self.wip_control_reward(state)        # WIP level
        r += self.utilization_reward(state)         # Avg utilization
        return r
```

---

### 9. Tổng Kết: Reward Design Checklist Cho Fab
---

```
╔════════════════════════════════════════════════════════════════╗
║              FAB REWARD DESIGN CHECKLIST ✅                    ║
╠════════════════════════════════════════════════════════════════╣
║                                                                ║
║  □ 1. Xác định KPIs ưu tiên với stakeholders                 ║
║       (CT? OTD? Throughput? Quality?)                         ║
║                                                                ║
║  □ 2. Thiết kế TỪNG reward component riêng biệt              ║
║       → Dễ debug, dễ tune                                     ║
║                                                                ║
║  □ 3. Normalize tất cả components về CÙNG SCALE              ║
║       → Tránh 1 component dominate                            ║
║                                                                ║
║  □ 4. Dùng DENSE reward (mỗi decision point)                 ║
║       → Agent học nhanh hơn nhiều so với sparse               ║
║                                                                ║
║  □ 5. QT violation penalty phải MẠNH NHẤT                    ║
║       → Vi phạm QT = hỏng wafer = không chấp nhận            ║
║                                                                ║
║  □ 6. Kiểm tra REWARD HACKING                                ║
║       → Agent có "cheat" để kiếm reward không?                ║
║                                                                ║
║  □ 7. Cân bằng SHORT-TERM vs LONG-TERM                       ║
║       → Tuning discount factor γ phù hợp                     ║
║                                                                ║
║  □ 8. Log TẤT CẢ reward components riêng biệt               ║
║       → Debug khi training không converge                     ║
║                                                                ║
║  □ 9. So sánh với BASELINE (FIFO, SPT, CR rule)              ║
║       → Agent phải ít nhất bằng baseline                      ║
║                                                                ║
║  □ 10. Reward shaping NẾU CẦN (PBRS)                         ║
║       → Tăng tốc learning mà không thay đổi optimal policy   ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝
```

> **Nguyên tắc vàng:** *"Reward function phải phản ánh chính xác điều bạn THỰC SỰ muốn Agent làm — không phải điều bạn NGHĨ bạn muốn."* Hãy luôn tự hỏi: "Nếu Agent tìm mọi cách maximize reward này, kết quả có thực sự tốt cho nhà máy không?" ([stanford.edu](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFC4mW43ap7UzMbBYnQVZBrpD2fbwt8diW49wjOkfVwKBi6q4mwSjjpzIyC4B_NejRuMlPoW5UC4CRFaIr8KCN-YobQpkaYeVOYclb2pBKmnde3dhVDGAyIPLDCougJfMPLFYldFbJwIub2DZ1a7E4zjPdrNa3R_8EKZdGTVhPMiSU53I8e9wc=))

Nếu bạn muốn tiếp tục với phần **Policy & Training** hoặc đi sâu vào một reward component cụ thể, hãy cho tôi biết nhé! 🎓


## 5. Randomness

Fab bán dẫn là một trong những môi trường sản xuất **ngẫu nhiên nhất (stochastic)** trên thế giới — máy hỏng bất ngờ, thời gian xử lý biến động, lot đến không đều, yield thay đổi. Agent không thể "biết chắc" kết quả của mỗi action, nên nó phải học cách **tối ưu hóa kỳ vọng** (expected reward) thay vì kết quả cố định.

---

### 1. Tại Sao Fab "Ngẫu Nhiên"? — Nguồn Gốc Của Randomness
---

Hãy hình dung: Agent ra cùng 1 quyết định (gán Lot A cho Machine 3) vào 2 ngày khác nhau — kết quả có thể **hoàn toàn khác nhau** ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHpfv9I7SM4kmC1l88JVdhdNCPPPD0fpwQfkFlIEMYLqi_rIpkwsE3VxR5RNPsZggObJr-RXiFT3c5lONc-IIm_jphVI_m71kJcSljh4sYyuBomO8gIbNiaG4OnWD_O), [tandfonline.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEQqwM3k0co1QafuFa4kCvQyNAY6mDCPDGmu44dQ0fLM4NUvW2icfI9GEk8iukIBOM9eae-CyBrwvbgZiO-cG8bJ3UAqzN3lax4uXK9eemW7LFMzrqVQKyxPp8Nr8Yg9iU8FkcUpdaKsWw-nHkCKTU6mdRCbD9oUip5_au5Gg==)):

```
Cùng 1 action: "Dispatch Lot_A → Machine_3"

  Ngày 1 (may mắn):                  Ngày 2 (xui xẻo):
  ┌─────────────────────┐            ┌─────────────────────┐
  │ Machine 3 chạy tốt  │            │ Machine 3 hỏng giữa │
  │ Processing = 45 phút │            │ chừng! → Down 4 giờ  │
  │ Lot_A hoàn thành ✅  │            │ Lot_A phải chờ 😱   │
  │ Reward = +10         │            │ Reward = -50         │
  └─────────────────────┘            └─────────────────────┘
  
  → Cùng state, cùng action nhưng reward KHÁC NHAU!
```

#### 1.1 Bảng Tổng Hợp Các Nguồn Randomness Trong Fab

| Nguồn Randomness | Mô tả | Phân phối thường dùng | Mức độ ảnh hưởng |
|-------------------|-------|----------------------|------------------|
| 🔴 **Machine Breakdown** | Máy hỏng bất ngờ (unplanned down) | Exponential / Weibull | ⭐⭐⭐⭐⭐ Cực cao |
| 🟠 **Repair Time** | Thời gian sửa máy khác nhau | Log-Normal / Gamma | ⭐⭐⭐⭐ |
| 🟡 **Processing Time Variation** | Thời gian xử lý dao động ±10-20% | Normal / Uniform | ⭐⭐⭐ |
| 🟢 **Lot Arrival** | Lot mới đến fab không đều | Poisson Process | ⭐⭐⭐ |
| 🔵 **Yield Variation** | Tỉ lệ wafer tốt thay đổi | Beta distribution | ⭐⭐⭐ |
| 🟣 **Operator Variability** | Hiệu suất operator khác nhau | Normal | ⭐⭐ |
| ⚪ **Rework/Scrap** | Wafer phải làm lại hoặc bỏ | Bernoulli (xác suất p) | ⭐⭐⭐ |
| 🔘 **PM Duration** | Preventive maintenance kéo dài hơn dự kiến | Log-Normal | ⭐⭐ |

---

### 2. Stochastic Transition — "Bước Đi" Không Chắc Chắn
---

Trong MDP, khi Agent ở state $s$ và thực hiện action $a$, state tiếp theo $s'$ **KHÔNG CỐ ĐỊNH** mà tuân theo xác suất chuyển trạng thái ([appliedsmartfactory.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFGhgy_o-Hq3kU0WVvsHNkbsnEPx3a3_njPcUn3CEcBnoaDy8PIj0lnq4cQ4P9-Cazlh6hWSe_dYCoN8-Upw7WG7txn9oyOGc2b0hgG-FlVqt2F05K4ijDMjOjimIBFSGXE4WC7PR2eT5aL4EEA9FxprbzwWFsQwE7dbl9y8gmFluIGA9ZIYN4RyVsDgUko1TnoQdSlc7OLcclSKzQj5pCQg1-Jhg5HZoThYcVJlx-r3qvAIYm5nAtPLLH2b0o1Mbx-gadIpCPIIe_1JW_xtD57psAY)):

$$P(s' | s, a) = \text{Xác suất chuyển từ state } s \text{ sang } s' \text{ khi thực hiện action } a$$

#### 2.1 Ví Dụ Cụ Thể: Dispatch Lot Lên Machine

```
State hiện tại s:
  - Machine_3: IDLE (rảnh)
  - Lot_A: đang chờ trong queue, CR = 0.8
  - Machine_3 health: 85% (khá tốt)

Action a: "Dispatch Lot_A → Machine_3"

Các kết quả có thể xảy ra (stochastic transitions):

                         ┌── P = 0.85 ──→ s₁': Machine xử lý thành công
                         │                 Processing time = 45±5 phút
                         │                 Reward ≈ +8
                         │
  (s, a) ────────────────┼── P = 0.10 ──→ s₂': Machine hỏng giữa chừng
                         │                 Downtime = 2-6 giờ
                         │                 Reward ≈ -30
                         │
                         └── P = 0.05 ──→ s₃': Wafer cần rework
                                           Quay lại step trước
                                           Reward ≈ -15
```

#### 2.2 Mô Hình Hóa Machine Breakdown

Machine breakdown là nguồn randomness **ảnh hưởng lớn nhất** ([arxiv.org](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHFSLgvdRGChPXQ99qiaShqeJjR5_T3Kts1KCpwr5JSAUSM2YlIGrhGCwz02xzs2az0K-10xDidXZ-XLgdLvonG7TW4WOwRe_fXjXh2vMtXCase07BYLYN5fq4H)):

```python
import numpy as np

class StochasticMachine:
    def __init__(self, mtbf_hours=200, mttr_hours=4):
        """
        MTBF: Mean Time Between Failures (trung bình giữa 2 lần hỏng)
        MTTR: Mean Time To Repair (trung bình thời gian sửa)
        """
        self.mtbf = mtbf_hours
        self.mttr = mttr_hours
        self.time_since_last_failure = 0
        self.status = 'IDLE'
    
    def will_breakdown_during(self, processing_time):
        """
        Mô hình hỏng máy: Exponential distribution
        P(hỏng trong t giờ) = 1 - e^(-t/MTBF)
        """
        # Thời gian đến lần hỏng tiếp theo
        time_to_failure = np.random.exponential(self.mtbf)
        
        if time_to_failure < processing_time:
            return True, time_to_failure
        return False, None
    
    def get_repair_time(self):
        """Thời gian sửa: Log-Normal distribution"""
        repair = np.random.lognormal(
            mean=np.log(self.mttr), 
            sigma=0.5  # Biến động
        )
        return max(1.0, repair)  # Ít nhất 1 giờ
    
    def get_processing_time(self, nominal_time):
        """Processing time: Normal distribution ±10%"""
        actual = np.random.normal(
            loc=nominal_time,
            scale=nominal_time * 0.10  # 10% variation
        )
        return max(nominal_time * 0.8, actual)  # Tối thiểu 80%
```

#### 2.3 Minh Họa: Cùng Action, Khác Outcome

```
Monte Carlo Simulation: 1000 lần thực hiện cùng action

  Reward Distribution:
  
  Frequency
     │
  250│          ┌────┐
     │          │    │
  200│       ┌──┤    ├──┐
     │       │  │ +8 │  │              Phần lớn lần: thành công
  150│    ┌──┤  │    │  ├──┐           (reward ≈ +5 đến +10)
     │    │  │  │    │  │  │
  100│ ┌──┤  │  │    │  │  ├──┐
     │ │  │  │  │    │  │  │  │
   50│─┤  │  │  │    │  │  │  ├──┐
     │ │  │  │  │    │  │  │  │  │
     │─┤  │  │  │    │  │  │  │  ├──┐──────── Ít lần: hỏng máy
     └─┴──┴──┴──┴────┴──┴──┴──┴──┴──┴───▶ Reward
     -50 -30 -15  0  +5  +8  +10 +12
     
  E[R] = Expected Reward ≈ +5.3  ← Agent tối ưu con số NÀY!
```

---

### 3. Expected Reward — Giá Trị Kỳ Vọng
---

Vì reward **ngẫu nhiên**, Agent không tối ưu reward "may mắn nhất" hay "xui nhất", mà tối ưu **giá trị kỳ vọng** (expected value) ([uni-muenchen.de](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQETL60pkny75u7TOvaz80aTrspb4iQbY3tlgCnsfqSmYuAlKLkoxgzanxItJDddU6IejWeCeTysduVfbIRTDsDjx7pY6PlgR6wPQRXdtpfeVwHnWKtSnaw5Malgbf8_z6-8Xs7yeRFqrVcSUGPX1zw=)):

#### 3.1 Immediate Expected Reward

Tại mỗi bước, expected reward cho action $a$ tại state $s$ là:

$$\mathbb{E}[R | s, a] = \sum_{s'} P(s'|s,a) \cdot R(s, a, s')$$

```
Ví dụ tính toán cụ thể:

Action: Dispatch Lot_A → Machine_3

  Outcome        P(s'|s,a)     R(s,a,s')     P × R
  ─────────────  ──────────    ──────────    ──────
  Thành công       0.85          +8           +6.80
  Máy hỏng         0.10         -30           -3.00
  Rework needed    0.05         -15           -0.75
                                              ──────
                              E[R|s,a]  =     +3.05
```

→ **Trung bình**, action này mang lại +3.05. Dù đôi khi -30, đôi khi +8, nhưng **kỳ vọng** là dương!

#### 3.2 Expected Cumulative Return — $G_t$

Agent không chỉ tối ưu reward **một bước** mà tối ưu **tổng reward từ bây giờ đến tương lai** ([nih.gov](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH-xgZYZ4nYp5FAhUyYi3DjuhACMjCcKH6dwaIAVuIHvAeyuyV5Svb_DgqUwcZDuqQa7NmY64PvY5L28FHGKNo5tdd8CTRWMTq18rmKyZCY66Q_P6KdpkVqQO0uvMz3GRoZPG_S1WiYS2Jj9Q==)):

$$G_t = \mathbb{E}\left[\sum_{k=0}^{T} \gamma^k \cdot r_{t+k+1}\right]$$

```
Expected Cumulative Return theo thời gian (γ = 0.95):

  Bước 0     Bước 1     Bước 2     Bước 3     ...
  E[r₁]      γ·E[r₂]   γ²·E[r₃]  γ³·E[r₄]
  ─────      ────────   ────────   ────────
  +3.05      +2.85      +2.60      +2.40      ...
  × 1.00     × 0.95     × 0.9025   × 0.857
  ─────      ────────   ────────   ────────
  +3.05      +2.71      +2.35      +2.06      ...
  
  G₀ = 3.05 + 2.71 + 2.35 + 2.06 + ... = tổng kỳ vọng dài hạn
```

#### 3.3 Discount Factor $\gamma$ — Tầm Nhìn Của Agent

$\gamma$ quyết định Agent **nhìn xa hay nhìn gần** ([mdpi.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQH8uQtLZeQEpsiqTCjGdo-sTHIj0QeVjupwk2wEYksJrxkwqb1di3O_3FxKk3vqzNzM3AKPjtMlQTVInHwDnk-q11VzMKZW8KsYGly4ShOcGdPZ8XHrRexVhm-tqGKHqSBN_PY=)):

| $\gamma$ | Tầm nhìn | Hành vi Agent | Ví dụ Fab |
|----------|---------|--------------|----------|
| **0.0** | Chỉ bước hiện tại | Tham lam cực đoan: chạy lot nhanh nhất | Chọn SPT mọi lúc → lot dài bị bỏ rơi |
| **0.5** | Vài bước tới | Cân bằng ngắn-trung hạn | Xem xét 2-3 quyết định tiếp |
| **0.9** | Trung hạn | Cân bằng tốt cho hầu hết bài toán | **Phổ biến nhất trong fab** |
| **0.95** | Dài hạn | Quan tâm hậu quả xa | Tốt cho lot release, WIP control |
| **0.99** | Rất dài hạn | Gần như coi mọi reward ngang nhau | Chỉ dùng khi episode ngắn |
| **1.0** | Vô hạn | Không chiết khấu | ⚠️ Có thể không hội tụ nếu episode vô hạn |

```
Ảnh hưởng của γ lên "trọng lượng" reward tương lai:

  γ = 0.5:  1.00 → 0.50 → 0.25 → 0.125 → 0.063 → ... (mờ nhanh)
  γ = 0.9:  1.00 → 0.90 → 0.81 → 0.729 → 0.656 → ... (mờ chậm)
  γ = 0.99: 1.00 → 0.99 → 0.98 → 0.970 → 0.961 → ... (gần như ngang)
  
  Reward:    r₁     r₂     r₃     r₄      r₅
  ──────────────────────────────────────────────▶ Thời gian
  
  γ = 0.5: ████   ██     █      ▌       ▏   (chỉ thấy gần)
  γ = 0.9: ████   ███    ███    ██      ██   (thấy xa hơn)
  γ = 0.99:████   ████   ████   ████    ████ (thấy rất xa)
```

> **Trong fab:** $\gamma = 0.9$ đến $0.99$ thường được dùng, vì quyết định dispatch hiện tại **ảnh hưởng lan tỏa** đến queue downstream, WIP, và cycle time trong nhiều giờ/ngày tới.

---

### 4. Tại Sao "Expected" Chứ Không Phải "Deterministic"?
---

Đây là câu hỏi triết học quan trọng. So sánh 2 cách tiếp cận:

#### 4.1 Deterministic Optimization (Tối ưu hóa tất định)

```
Giả sử: "Máy KHÔNG BAO GIỜ hỏng, processing time CHÍNH XÁC"

  → Tìm schedule tối ưu duy nhất (Gantt chart hoàn hảo)
  → VẤN ĐỀ: Khi thực tế xảy ra sai lệch → schedule sụp đổ!

  Planned:  [Lot_A: 45min][Lot_B: 30min][Lot_C: 60min]
                                                        
  Actual:   [Lot_A: 45min][💥BREAKDOWN 4h💥][Lot_B: 30min][Lot_C:...]
                          ↑
                     Không có plan B!
```

#### 4.2 Stochastic Optimization (Tối ưu hóa ngẫu nhiên = RL)

```
Agent học: "Trung bình, action này mang lại kết quả tốt nhất,
           KỂ CẢ KHI máy có thể hỏng"

  → Policy ROBUST: hoạt động tốt trong MỌI tình huống
  → Tự động thích nghi khi sự cố xảy ra

  RL Policy: "Nếu machine health < 70% 
              → ưu tiên lot ngắn (rủi ro thấp)
              Nếu machine health > 90%
              → có thể chạy lot dài (reward cao hơn)"
```

| | Deterministic | Stochastic (RL) |
|---|---|---|
| **Giả định** | Mọi thứ xảy ra đúng kế hoạch | Có xác suất sai lệch |
| **Tối ưu cho** | Trường hợp **tốt nhất** | Trường hợp **trung bình** |
| **Khi sự cố** | Cần reschedule toàn bộ | Tự động adapt |
| **Phù hợp** | Bài toán nhỏ, ít biến động | Fab thực tế, nhiều biến động |

---

### 5. Value Function — "Bản Đồ Giá Trị" Của Agent
---

Để tối ưu expected reward, Agent xây dựng **value function** — ước tính "từ state này, trung bình tôi sẽ nhận bao nhiêu reward tổng cộng":

#### 5.1 State-Value Function $V^\pi(s)$

$$V^\pi(s) = \mathbb{E}_\pi\left[\sum_{k=0}^{T} \gamma^k r_{t+k+1} \;\Big|\; s_t = s\right]$$

> "Nếu tôi đang ở state $s$ và tuân theo policy $\pi$, **kỳ vọng** tổng reward tích lũy là bao nhiêu?"

```
Ví dụ Value Function trong fab:

  State A: "WIP thấp, không lot nào sắp vi phạm QT"
  V(A) = +150  ← Tình huống TỐT, kỳ vọng nhiều reward

  State B: "WIP cao, 3 lot sắp vi phạm QT, 1 máy đang hỏng"  
  V(B) = -80   ← Tình huống XẤU, kỳ vọng bị phạt nhiều

  State C: "WIP trung bình, tất cả máy chạy tốt"
  V(C) = +50   ← Tình huống BÌNH THƯỜNG
```

#### 5.2 Action-Value Function $Q^\pi(s, a)$

$$Q^\pi(s, a) = \mathbb{E}_\pi\left[\sum_{k=0}^{T} \gamma^k r_{t+k+1} \;\Big|\; s_t = s, a_t = a\right]$$

> "Nếu tôi ở state $s$, thực hiện action $a$, rồi tuân theo policy $\pi$, **kỳ vọng** tổng reward là bao nhiêu?"

```
Ví dụ Q-values cho 1 state cụ thể:

  State: Machine_3 rảnh, queue = [Lot_A(CR=0.8), Lot_B(CR=1.2), Lot_C(CR=0.4)]

  Q(s, "chọn Lot_A") = +45    ← Khá tốt
  Q(s, "chọn Lot_B") = +30    ← Bình thường (lot không khẩn)
  Q(s, "chọn Lot_C") = +65    ← TỐT NHẤT (lot khẩn cấp, xử lý sớm → tránh phạt)
  Q(s, "NO-OP")      = +10    ← Không tốt (lot C ngày càng trễ)

  → Agent chọn Lot_C vì Q cao nhất!
  → Nhưng Q = +65 là KỲ VỌNG, không phải chắc chắn!
     Có thể máy hỏng → reward thực = -30
     Nhưng TRUNG BÌNH, action này tốt nhất
```

---

### 6. Randomness Ảnh Hưởng Đến Training Như Thế Nào?
---

#### 6.1 Variance Cao = Học Chậm

```
Ví dụ: Action A có E[R] = +5 nhưng variance rất cao

  Episode 1:  R = +50   (may mắn, máy không hỏng)
  Episode 2:  R = -40   (xui, máy hỏng)
  Episode 3:  R = +8    (bình thường)
  Episode 4:  R = -35   (xui)
  Episode 5:  R = +22   (may mắn)
  
  Agent: "Action này tốt hay xấu? Tôi không chắc..." 😵
  → Cần RẤT NHIỀU episodes để estimate E[R] chính xác
```

#### 6.2 Kỹ Thuật Giảm Variance

| Kỹ thuật | Mô tả | Hiệu quả |
|----------|-------|-----------|
| **Baseline subtraction** | Trừ baseline $b(s)$ khỏi return: $R_t - b(s)$ | ⭐⭐⭐⭐ Phổ biến nhất |
| **Advantage function** | $A(s,a) = Q(s,a) - V(s)$ thay cho raw return | ⭐⭐⭐⭐⭐ Rất hiệu quả |
| **Multiple rollouts** | Chạy nhiều episode từ cùng state, lấy trung bình | ⭐⭐⭐ Tốn thời gian |
| **GAE** (Generalized Advantage Estimation) | Kết hợp nhiều bước TD-error | ⭐⭐⭐⭐⭐ State-of-the-art |
| **Reward normalization** | Chuẩn hóa reward để mean≈0, std≈1 | ⭐⭐⭐ Đơn giản & hiệu quả |

```python
# Advantage Function: A(s,a) = Q(s,a) - V(s)
# "Action này TỐT HƠN hay TỆ HƠN so với trung bình?"

# Ví dụ:
V(s) = +5.0        # Trung bình, từ state s được +5
Q(s, a₁) = +8.0    # Action a₁ → expected +8
Q(s, a₂) = +3.0    # Action a₂ → expected +3
Q(s, a₃) = +5.5    # Action a₃ → expected +5.5

A(s, a₁) = +8.0 - 5.0 = +3.0   # Tốt hơn trung bình → khuyến khích
A(s, a₂) = +3.0 - 5.0 = -2.0   # Tệ hơn trung bình → giảm xác suất
A(s, a₃) = +5.5 - 5.0 = +0.5   # Hơi tốt hơn → khuyến khích nhẹ
```

---

### 7. Domain Randomization — Training Agent "Chống Sốc"
---

Để Agent **robust** (bền vững) trước randomness, khi training ta cố tình **thay đổi mức độ ngẫu nhiên** qua các episode:

```python
class FabEnvironmentWithRandomization:
    def reset(self, randomization_level='medium'):
        """
        Reset env với mức randomness khác nhau
        → Agent học xử lý MỌI tình huống
        """
        if randomization_level == 'low':
            # Fab ổn định: ít hỏng máy, PT ít biến động
            self.mtbf_range = (300, 500)           # Hiếm hỏng
            self.pt_variation = 0.05               # ±5%
            self.breakdown_prob = 0.02             # 2%
            
        elif randomization_level == 'medium':
            # Fab bình thường
            self.mtbf_range = (150, 300)
            self.pt_variation = 0.10               # ±10%
            self.breakdown_prob = 0.05             # 5%
            
        elif randomization_level == 'high':
            # Fab hỗn loạn: máy hỏng nhiều, biến động lớn
            self.mtbf_range = (50, 150)            # Hỏng thường xuyên
            self.pt_variation = 0.20               # ±20%
            self.breakdown_prob = 0.10             # 10%
            
        elif randomization_level == 'extreme':
            # Stress test!
            self.mtbf_range = (20, 80)
            self.pt_variation = 0.30
            self.breakdown_prob = 0.15
```

```
Training Schedule (Curriculum):

  Episode 1-1000:     LOW randomness     → Agent học cơ bản
  Episode 1000-3000:  MEDIUM randomness  → Agent học thích nghi
  Episode 3000-5000:  HIGH randomness    → Agent học xử lý sự cố
  Episode 5000-6000:  MIXED (random)     → Agent tổng hợp
  
  ───────────────────────────────────────────────▶ Training
  ░░░░░░░░░░▓▓▓▓▓▓▓▓▓▓▓▓████████████████░▓█░▓█░
  LOW        MEDIUM       HIGH            MIXED
```

---

### 8. Risk-Sensitive RL — Quan Tâm Đến Rủi Ro, Không Chỉ Kỳ Vọng
---

Expected reward chỉ là **trung bình**. Nhưng trong fab, đôi khi cần tránh **worst-case** (trường hợp xấu nhất):

```
So sánh 2 actions:

  Action A: E[R] = +10, nhưng range = [-100, +50]
            ↑ Reward trung bình tốt, nhưng CÓ THỂ mất -100!

  Action B: E[R] = +8, range = [+2, +15]
            ↑ Reward trung bình hơi thấp hơn, nhưng AN TOÀN!

  Standard RL: Chọn A (vì E[R] cao hơn)
  Risk-Sensitive RL: Có thể chọn B (vì ít rủi ro hơn)
```

#### 8.1 Các Phương Pháp Risk-Sensitive

| Phương pháp | Công thức | Ý nghĩa |
|-------------|-----------|---------|
| **CVaR** (Conditional Value at Risk) | $\text{CVaR}_\alpha = \mathbb{E}[R \mid R \leq \text{VaR}_\alpha]$ | Trung bình reward trong α% trường hợp **xấu nhất** |
| **Mean-Variance** | $\max_\pi \mathbb{E}[G] - \lambda \cdot \text{Var}[G]$ | Tối đa kỳ vọng, phạt variance |
| **Worst-Case** | $\max_\pi \min_{s'} R(s,a,s')$ | Tối ưu cho trường hợp xấu nhất |

> **Trong fab:** CVaR đặc biệt hữu ích cho quyết định liên quan đến **queue time violations** — vì vi phạm QT (worst case) = hỏng wafer = chi phí rất lớn, nên Agent cần quan tâm đến **worst 5%** chứ không chỉ trung bình.

---

### 9. Tổng Kết: Randomness & Expected Reward Blueprint
---

```
╔═══════════════════════════════════════════════════════════════╗
║        RANDOMNESS & EXPECTED REWARD TRONG FAB                 ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║  📌 1. FAB = MÔI TRƯỜNG NGẪU NHIÊN (Stochastic)             ║
║     • Máy hỏng bất ngờ (Exponential/Weibull)                 ║
║     • Processing time biến động (Normal ±10-20%)              ║
║     • Lot arrival không đều (Poisson)                         ║
║     • Yield, rework, scrap (Bernoulli)                        ║
║                                                               ║
║  📌 2. CÙNG ACTION → KHÁC REWARD                             ║
║     • P(s'|s,a) ≠ deterministic                              ║
║     • Reward là biến ngẫu nhiên, không cố định               ║
║                                                               ║
║  📌 3. AGENT TỐI ƯU KỲ VỌNG E[R], không phải 1 lần cụ thể  ║
║     • E[R|s,a] = Σ P(s'|s,a) × R(s,a,s')                    ║
║     • G_t = E[Σ γᵏ rₜ₊ₖ₊₁]                                  ║
║                                                               ║
║  📌 4. DISCOUNT FACTOR γ = TẦM NHÌN                          ║
║     • γ = 0.9 - 0.99 phổ biến trong fab                      ║
║     • Quyết định hôm nay ảnh hưởng queue ngày mai            ║
║                                                               ║
║  📌 5. VARIANCE CAO = HỌC CHẬM                               ║
║     • Dùng Advantage function, GAE để giảm variance           ║
║     • Reward normalization giúp ổn định training              ║
║                                                               ║
║  📌 6. DOMAIN RANDOMIZATION = AGENT ROBUST                    ║
║     • Training với nhiều mức randomness                       ║
║     • Curriculum: Low → Medium → High → Mixed                 ║
║                                                               ║
║  📌 7. RISK-SENSITIVE khi cần thiết                           ║
║     • CVaR cho quyết định liên quan QT violation              ║
║     • Mean-Variance cho cân bằng return & rủi ro              ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
```

> **Tóm lại:** Fab là thế giới **không chắc chắn**. Agent RL **không cần biết chính xác** điều gì sẽ xảy ra — nó chỉ cần biết **trung bình** hành động nào tốt nhất. Bằng cách tương tác hàng triệu lần với môi trường mô phỏng (simulator), Agent xây dựng được "bản đồ kỳ vọng" (value function) cho phép ra quyết định tối ưu **bất chấp** sự ngẫu nhiên.

Nếu bạn muốn tiếp tục với **Policy & Training** hoặc đi sâu vào CVaR, domain randomization, hoặc cách tuning $\gamma$ cho fab cụ thể, hãy cho tôi biết nhé! 🎓