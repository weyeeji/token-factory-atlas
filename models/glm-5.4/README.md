# GLM-5.4 模型架构、张量形状、KV Cache 与 4× B200 并行切分

> **`753,985,860,610` 参数（0-Byte 校验通过）** · **`78L` 主干 + `1L` `MTP` → `106 + 1` 步推理深度** · **`1M` 上下文（`NVFP4` KV 仅 `24.97 GB`）** · **SGLang `4× B200` 实测配置与通信估算**

**快速导航**：[核心架构速览](#核心架构速览3-key-takeaways) · [仓库目录与交互视图](#仓库目录与交互页面六章结构) · [Part I 宏观拓扑与 0-Byte 审计](#part-i--宏观拓扑各段层数与-0-byte-参数审计) · [Part II 五大子模块算子拆解](#part-ii--五大子模块算子拆解与张量形状) · [Part III Three-Bank KV Cache 与 1M 显存](#part-iii--three-bank-kv-cachematrix-absorption-与-1m-显存核算) · [Part IV 四卡 B200 切分与通信](#part-iv--四卡-b200-模型切分与通信) · [References](#references--参考资料与真值来源)

---

## 核心架构速览（3 Key Takeaways）

1. **计算深度扩展（`Loop Core` 权重复用）**：语言主干物理仅 **78 层**（`744.033B`）+ **1 层 `MTP`**（`9.953B`），通过 `Prelude (26L) → Loop Core (28L × 2 Passes = 56 Steps) → Coda (24L)` 跑出 **106 步串行推理深度**（单 Token 物理激活 `40.299B`，106 步等效计算激活 **`54.477B`**）。两轮循环出口各由逐词标量 **`Damping Gate (β₁, β₂)`** 抑制残差范数发散，且 `Pass 2` 基于更新后的隐状态由 `NoAux-TC Router` 动态重选不同的 `MoE` Top-8 专家。
2. **1M 上下文显存与算力压缩（`Sparse MLA` + `DSA Lightning Indexer` + `Two-Bank Attention`）**：`Sparse MLA` 将单 Token KV 潜向量压至 `576d`（`512d c_KV + 64d k_pe`，较标准 64H MHA 省 `56.9×`）；`DSA Lightning Indexer` 仅在 **22 个 `Full` 层**用 `32H × 128d` 轻量打分筛出 `Top-2048` 位置下标，供 **57 个 `Shared` 层**与 `Loop Pass 2` 直接复用；`Pass 2` 不改写全局 KV，仅维护定长 `128-token SWA` 与 `Pass-1 Sparse Prefix` 做单次融合 Softmax，使单请求 `1M (1,048,576)` 上下文 KV Cache 仅需 **`24.97 GB`（`nvfp4_ds_mla`）** / **`47.19 GB`（`fp8_e4m3`）**。
3. **四卡推理切分**。E00 基线采用 TP4，每卡计算 16 个注意力头和 256 个路由专家的 512 维分片。页面还提供 AttnDP2、AttnDP4 和 EP4 的实测配置对照。

---

## 仓库目录与交互页面六章结构

| 路径 | 内容定位与结构说明 |
| :--- | :--- |
| [`index.html`](./index.html) | **零依赖单文件交互架构工作台**（按六章递进组织，右上角常驻 **`官方架构原图`** 灯箱与 **`8 幕交互讲演`** 导览）：<br>• **`01 宏观架构与算子`**：3D 拓扑透视、`Loop Core` 双轮展开与五大核心子模块算子级拆解（含等价 PyTorch 代码与 Safetensors 权重表）<br>• **`02 KV Cache 与 107 步追踪`**：`Pool 1 / 2 / 3` 三大物理缓存池与 Step 1–107 逐层读写状态机调试器<br>• **`03 Prefill/Decode 与 PD 分离`**：Prefill 显式升维 vs Decode `Matrix Absorption (W_UK, W_UV)` 及 `400G RDMA` PD 分离传输仿真<br>• **`04 四卡 B200 并行与通信`**：五组实测配置、四卡显存预算、通信时序和 63 条 AgentX 记录<br>• [**05 并行切分课**](./index.html#parallel) 沿着 GLM-5.4 的模型结构讲解 18 个主题，含切分比例图、四卡推演台、随堂练习与 3D 联动<br>• [**06 权重显存图**](./index.html#weights) 单卡整模驻留，按字节面积查看结构、算子与存储类型，逐张量导出 CSV |
| [`assets/glm-5.4-architecture.png`](./assets/glm-5.4-architecture.png) | Z.ai 官方技术博客 GLM-5.4 Loop Transformer 架构原图（`1280×960`） |
| [`hf_config/config.json`](./hf_config/config.json) | HuggingFace [`zai-org/GLM-5.4`](https://huggingface.co/zai-org/GLM-5.4) 顶层多模态模型结构与默认 `MXFP8` 量化配置（含 `893` 项不量化模块清单） |
| [`hf_config/processor_config.json`](./hf_config/processor_config.json) | 多模态预处理器配置（`Glm5NextProcessor`，`patch_size=14`，`temporal_patch_size=2`，`merge_size=2`） |
| [`hf_config/generation_config.json`](./hf_config/generation_config.json) | 默认推理采样参数（`temperature=1.0`，`top_p=0.95`）与 EOS/PAD Token ID |
| [`hf_config/README.md`](./hf_config/README.md) | `GLM-5.4` (MXFP8) vs `GLM-5.4-BF16` 配置差异、79 层物理层逐层排布表与单层/全量 0-Byte 字节级推导 |

---

## Part I · 宏观拓扑、各段层数与 0-Byte 参数审计

### 1.1 官方架构原图与全模型各段层数总览

![GLM-5.4 官方 Loop Transformer 架构图](./assets/glm-5.4-architecture.png)

> *图源：[Z.ai GLM-5.4 Blog](https://z.ai/blog/glm-5.4)。官方图采用 **1-indexed** 标注（`L1–26`、`L27–54`、`L55–78`），对应 Safetensors 权重中的 **0-indexed** `layers.0..77`；连同内置 `MTP` 层 `layers.78`，语言模型物理层共 **`79L`**，单次前向串行执行 **`106 + 1 = 107` 步**。*

| 架构分段 | 官方图编号 (1-indexed) | 权重键名 (0-indexed) | 物理层数 | 执行步数 | FFN 结构 | `DSA Indexer` 分布 (`22 Full` + `57 Shared`) |
| :--- | :--- | :--- | ---: | ---: | :--- | :--- |
| **`Vision Encoder`** | ViT + Merger | `model.visual.*` | **24L** ViT | 仅多模态 Prefill | ViT MLP `4096` → `Conv2d 2×2` → SwiGLU `Merger 10240` | 独立 16H×64d 全注意力（无 Indexer） |
| **`Prelude` (Dense)** | `L1–L3` | `layers.0..2` | **3L** | Step 1–3 (**3 步**) | `Dense MLP` (`intermediate=12288`) | **3 个 `Full`** (`L0, L1, L2`) |
| **`Prelude` (MoE)** | `L4–L26` | `layers.3..25` | **23L** | Step 4–26 (**23 步**) | `256` Routed (Top-8, `2048`) + `1` Shared (`2048`) | **5 个 `Full`** (`L6,10,14,18,22`) + 18 `Shared` |
| **`Loop Core` (Pass 1)** | `L27–L54` *(Cycle 1)* | `layers.26..53` + `gate_1_0` | **28L** | Step 27–54 (**28 步**) | 同上 `256+1` MoE；出口经 `Damping Gate 1 (β₁)` | **7 个 `Full`** (`L26,30,34,38,42,46,50`) + 21 `Shared` |
| **`Loop Core` (Pass 2)** | `L27–L54` *(Cycle 2)* | **复用 `layers.26..53`** + `gate_1_1` | *(0 新增)* | Step 55–82 (**28 步**) | **同组 28L MoE 重路由 Top-8**；出口经 `Damping Gate 2 (β₂)` | **全部 28 步跳过 Indexer**（复用 Pass 1 `topk_idx`） |
| **`Coda`** | `L55–L78` | `layers.54..77` | **24L** | Step 83–106 (**24 步**) | 同上 `256+1` MoE → `Final RMSNorm` + `LM Head` | **6 个 `Full`** (`L54,58,62,66,70,74`) + 18 `Shared` |
| **`MTP` (EAGLE NextN)** | NextN Draft Layer | `layers.78` | **1L** | Step 107 (**1 步**) | `eh_proj` 融合层 + `256+1` MoE → 共享 `LM Head` | **1 个 `Full`** (`L78`) |
| **语言模型合计** | `L1–L78` + `MTP` | `layers.0..78` | **`78 + 1 = 79L`** | **`106 + 1 = 107` 步** | **`3L` Dense + `76L` (`256+1` MoE)** | **`22` 个物理 `Full` 层 + `57` 个 `Shared` 层** |

---

### 1.2 端到端主干 `Input / Mid / Output` 张量形状总表

记 `B` 为 Batch Size，`T` 为当前步输入序列长度（Prefill `T = S`，自回归 Decode `T = 1`，`MTP` 并行校验 `T = 1 + K`），视觉合并后 Token 数 `N_vis = N_patch / 4`：

| 阶段 | 物理层 | 执行步 | 输入张量形状 | 关键中间张量形状 | 输出张量形状 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`Vision Encoder`** | 24L ViT + `Merger` | Prefill | `[N_patch, 3, 2, 14, 14]` | ViT `[N_patch, 1024]` → `Conv2d` `[N_vis, 6144]` → `Merger` `[N_vis, 10240]` | `[N_vis, 6144]` |
| **`Embed` + `M-RoPE`** | `embed_tokens` | Step 0 | `input_ids [B, T]` | 词表 `[154880, 6144]`；3D `position_ids [3, B, T]` | `H_0 [B, T, 6144]` |
| **`Prelude` Dense** | `layers.0..2` (`3` `Full`) | 1–3 | `[B, T, 6144]` | `c_Q [B, T, 2048]`, KV `[B, T, 576]`, `k_idx [B, T, 128]`, `topk_idx [B, T, ≤2048]`, MLP `[B, T, 12288]` | `[B, T, 6144]` |
| **`Prelude` MoE** | `layers.3..25` (`5` `Full`) | 4–26 | `[B, T, 6144]` | `c_Q [B, T, 2048]`, KV `[B, T, 576]`, Router `[B, T, 256]` → Top-8+1 `[·, 2048]` | `x_0 [B, T, 6144]` |
| **`Loop Core` Pass 1** | `layers.26..53` (`7` `Full`) | 27–54 | `x_0 [B, T, 6144]` | 写 `Pool 1` `[B, T, 576]`；`topk_idx [B, T, ≤2048]`；`Damping Gate` `β_1 [B, T, 1]` | `x_1 [B, T, 6144]` |
| **`Loop Core` Pass 2** | **同 `28L`** *(跳 Indexer)* | 55–82 | `x_1 [B, T, 6144]` | `Two-Bank Sparse Attention` (`≤2048` + `≤128` SWA)；重路由 Top-8+1；`β_2 [B, T, 1]` | `x_2 [B, T, 6144]` |
| **`Coda`** | `layers.54..77` (`6` `Full`) | 83–106 | `x_2 [B, T, 6144]` | `c_Q [B, T, 2048]`, KV `[B, T, 576]`, `topk_idx [B, T, ≤2048]`, Top-8+1 `[·, 2048]` | `h_final [B, T, 6144]` |
| **`Output Head`** | `norm` + `lm_head` | 106 出口 | `h_final [B, T, 6144]` | `RMSNorm [6144]` → 解绑 `Linear [154880, 6144]` | `logits [B, T, 154880]` |
| **`MTP`** | `layers.78` (`1` `Full`) | 107 | `h_final, e_next [B, T, 6144]` | `concat [B, T, 12288]` → `eh_proj [B, T, 6144]` → `Sparse MLA` + MoE | `draft [B, T, 154880]` |

---

### 1.3 端到端数据流与 `Damping Gate (β₁, β₂)` 数学定义

```mermaid
flowchart LR
  subgraph IN["多模态输入对齐"]
    V["Vision Encoder + Merger<br/>[N_patch, 3, 2, 14, 14] → [N_vis, 6144]"]
    E["Embed + 3D M-RoPE<br/>input_ids [B, T] → H_0 [B, T, 6144]"]
    V -->|"替换视觉占位符"| E
  end

  subgraph S1["Prelude (layers.0..25 · 26L · Step 1–26)"]
    D["layers.0..2 (3L Dense 12288)<br/>3 Full Indexer → topk_idx [B, T, 2048]"]
    M1["layers.3..25 (23L MoE)<br/>5 Full + 18 Shared Indexer → x_0 [B, T, 6144]"]
    D --> M1
  end

  subgraph S2["Loop Core (layers.26..53 · 28L × 2 Passes = 56 Steps)"]
    C1["Pass 1 (Step 27–54)<br/>7 Full Indexer · 写 Pool 1 KV → h_1"]
    G1["Damping Gate 1 (loop_region_gate_1_0)<br/>x_1 = x_0 + β_1 ⊙ (h_1 - x_0)"]
    C2["Pass 2 (Step 55–82 · 复用同 28L 权重)<br/>跳过 Indexer · Two-Bank Sparse Attention → h_2"]
    G2["Damping Gate 2 (loop_region_gate_1_1)<br/>x_2 = x_1 + β_2 ⊙ (h_2 - x_1)"]
    KV[("Pool 1: Pass-1 全局 KV [28, S_kv, 576]<br/>Pool 3: Pass-2 SWA [28, 128, 576]")]
    C1 --> G1 --> C2 --> G2
    C1 -->|"写入 KV + topk_idx"| KV
    KV -->|"Pass-1 Sparse Prefix (≤2048) + Pass-2 SWA (≤128)"| C2
  end

  subgraph S3["Coda + Output + MTP"]
    CD["Coda layers.54..77 (24L · Step 83–106)<br/>6 Full + 18 Shared Indexer → h_final"]
    HD["Final RMSNorm + LM Head<br/>logits [B, T, 154880]"]
    MTP["MTP layers.78 (1L · Step 107)<br/>concat(h_final, e_next) → draft_logits"]
    CD --> HD
    CD --> MTP
  end

  E --> D
  M1 -->|"x_0"| C1
  G2 -->|"x_2"| CD
```

**`Loop Core` 出口阻尼门控（`loop_region_gate_1_0`、`loop_region_gate_1_1`）**：
- **数学公式**：记第 $k \in \{1, 2\}$ 轮循环入口状态为 $x_{k-1} \in \mathbb{R}^{B \times T \times 6144}$、穿过 28 层后的输出为 $h_k \in \mathbb{R}^{B \times T \times 6144}$，门控先做无缩放权重的 `RMSNorm`，再投影出逐 Token 标量阻尼系数 $\beta_k$ 做凸组合插值：
  $$u_{k-1} = \text{RMSNorm}_{\text{no-weight}}(x_{k-1}), \qquad \beta_k = \sigma(u_{k-1} W_{\text{gate},k}^\top + b_{\text{gate},k}) \in (0,1)^{B \times T \times 1}, \qquad x_k = x_{k-1} + \beta_k \odot (h_k - x_{k-1})$$
- **架构作用**：① 防止同一组 28 层权重连续叠加两次导致残差流范数爆炸；② 因 $x_1 \neq x_0$，`Pass 2` 再次进入 `layers.26..53` 时，各层 `NoAux-TC Router` 会根据精细化后的隐状态**动态激活不同的 Top-8 专家组合**，实现“参数共享、计算路径分化”。

---

### 1.4 核心超参数与 `753.986B` 0-Byte 参数审计

以下全部数值均与本地 [`hf_config/config.json`](./hf_config/config.json) 及官方 `zai-org/GLM-5.4-BF16/model.safetensors.index.json`（共 **`59,936`** 个权重张量，总字节数 **`1,507,971,760,132` Bytes**）逐字节吻合（详见 [`hf_config/README.md`](./hf_config/README.md)）。

| 配置维度 | 核心键值（源自 `hf_config/config.json`） |
| :--- | :--- |
| **语言主干** | `GlmLoopForConditionalGeneration` · `hidden_size=6144` · `vocab_size=154880` (`tie_word_embeddings=false`) · `max_position_embeddings=1048576` (`1M`) · `rms_norm_eps=1e-5` |
| **`Sparse MLA`** | `num_attention_heads=64` · `q_lora_rank=2048` · `kv_lora_rank=512` · `qk_nope_head_dim=192` · `qk_rope_head_dim=64` · `v_head_dim=256` · `3D M-RoPE` `mrope_section=[8,12,12]` (`rope_theta=8e6`) |
| **`DSA Lightning Indexer`** | `index_n_heads=32` · `index_head_dim=128` · `index_topk=2048` · `indexer_types="full"|"shared"` (`22 Full` / `57 Shared`) · `loop_swa_window=128` |
| **`NoAux-TC MoE`** | `layers.0..2` Dense (`12288`)；`layers.3..78` (`76L`) 含 `n_routed_experts=256` (`num_experts_per_tok=8`, `moe_intermediate_size=2048`) + `n_shared_experts=1` · `sigmoid` 评分 × `routed_scaling_factor=2.5` + FP32 `e_score_correction_bias` |
| **`MXFP8` 官方量化** | `zai-org/GLM-5.4` 默认采用 `MXFP8`（`e4m3` 权重 + `[1,32]` `ue8m0` 块缩放，总计 `~726.64 GiB`）；ViT、Embed、LM Head、全部 RMSNorm、Router、`Damping Gate`、Indexer `k_norm`/`weights_proj` 等共 **`893`** 项模块保持 BF16/FP32 |

#### 全模型 `753.986B` 0-Byte 参数与激活量审计表

| 模块 / 阶段 | 物理层 (0-indexed) | 执行步 | 核心结构摘要 | 存储参数量 | 单 Token 物理激活 | 106 步计算激活 |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: |
| **`Vision Encoder`** | `visual.*` (24L) | Prefill | `Conv3d` + 24L ViT + `Conv2d` + `Merger(10240)` | `655,907,840` (`0.656B`) | 仅多模态 Prefill | 仅多模态 Prefill |
| **`Embed`** | `embed_tokens` | Step 0 | `[154880, 6144]` 词表查表 | `951,582,720` (`0.952B`) | $O(1)$ | $O(1)$ |
| **`Prelude` Dense** | `layers.0..2` (3L) | 1–3 | 64H `Sparse MLA` + `3` `Full` + Dense `12288` | `1,202,696,448` (`1.203B`) | `1.203B` | `1.203B` |
| **`Prelude` MoE** | `layers.3..25` (23L) | 4–26 | 64H `Sparse MLA` + `5` `Full` + `256+1` MoE | `227,011,613,184` (`227.012B`) | `11.693B` | `11.693B` |
| **`Loop Core`** | `layers.26..53` (28L) | **27–54 / 55–82** | 64H `Sparse MLA` + `7` `Full` (仅 Pass 1) + MoE | `276,370,520,832` (`276.371B`) | `14.243B` | **`28.421B`** |
| **`Damping Gate`** | `loop_region_gate_1_{0,1}` | Pass 1/2 出口 | 无参 `RMSNorm` + `Linear(6144→1, bias)` ×2 | `12,290` | `12.3K` | `12.3K` |
| **`Coda`** | `layers.54..77` (24L) | 83–106 | 64H `Sparse MLA` + `6` `Full` + `256+1` MoE | `236,889,017,856` (`236.889B`) | `12.209B` | `12.209B` |
| **`Norm` + `LM Head`** | `norm` + `lm_head` | 106 出口 | `RMSNorm [6144]` + `Linear [154880, 6144]` | `951,588,864` (`0.952B`) | `0.952B` | `0.952B` |
| **`MTP`** | `layers.78` (1L) | 107 | `eh_proj` + `Sparse MLA` + `1` `Full` + MoE | `9,952,920,576` (`9.953B`) | `0.591B`/draft | 并行校验摊薄 |
| **合计 (`78+1`L)** | **`59,936` 张量** | **106 + MTP** | **主干 `744.033B` + `MTP` `9.953B`** | **`753,985,860,610` (`753.986B`)** | **`40.299B`** | **`54.477B`** |

> **0-Byte 字节级恒等校验**：全模型 BF16 基准字节 + 76 层 FP32 路由校正偏置额外字节 = `753,985,860,610 × 2 B + 76 × 256 × 2 B = 1,507,971,760,132 Bytes`（与官方 `GLM-5.4-BF16` Safetensors `metadata.total_size` 误差为 **0 Byte**）。

---

## Part II · 五大子模块算子拆解与张量形状

### 2.1 `Sparse MLA` + `DSA Lightning Indexer` (`layers.0..78`)

**核心定位**：以 `576d` 低秩潜向量压缩 KV Cache，并用超轻量 `DSA Lightning Indexer` 从百万级历史上下文中预筛 `Top-2048` 稀疏下标 · **模块总输入 → 输出**：`x [B, T, 6144]`（连同 `Pool 1/2/3` 缓存）→ `x' [B, T, 6144]`（同时产出或复用 `topk_idx [B, T, ≤2048]`）。

> [!NOTE]
> **3 步看懂 `DSA Lightning Indexer`（权重路径 `self_attn.indexer`）**
> 1. **为什么需要**：在 `1M (1,048,576)` 上下文下，让 `64H Sparse MLA` 扫描全量历史过慢。`DSA Lightning Indexer` 是主注意力前的**超轻量硬件友好预筛选器**（单层仅 `9.37M` 参数，占整层 MoE 的 `0.095%`）。
> 2. **怎么打分**：复用 MLA 的 Query 低秩潜向量 `c_Q [B, T, 2048]` 投影出 32 头 `q_idx [B, T, 32, 128]`，并将输入 `u [B, T, 6144]` 投影为单头 `k_idx [B, T, 128]`（经 `LayerNorm` + `3D M-RoPE` + `Hadamard` 变换后存入 `Pool 2`）；再用 `weights_proj` 预测头权重 `w [B, T, 32]`，按 $\text{Score}(t,s) = \sum_{h=1}^{32} w_{t,h}\,\text{ReLU}\!\left(\frac{1}{\sqrt{128}}\langle q_{\text{idx},t,h}, k_{\text{idx},s}\rangle\right)$ 对全历史快速打分，选出 **`Top-2048` 位置下标 `topk_idx [B, T, 2048]`** 供主 `Sparse MLA` Gather。
> 3. **为什么只有 22 层实例化权重（`Full` vs `Shared` `Index Sharing`）**：相邻层稀疏注意力分布高度相关，`config.json`（`indexer_types`）仅在 **22 层**（主干 21 层 `L0,1,2` 与 `L6,10..74` 每 4 层 1 个 + `MTP` `L78`）设为 `"full"` 并实例化 `self_attn.indexer`；其余 **57 层**设为 `"shared"`（**无 `indexer` 权重、无 `k_idx` 缓存**，直接复用最近一个 `"full"` 层的 `topk_idx`，但仍读写本层独立的 `576d` MLA KV Cache）。此外，`Loop Core Pass 2` 全部 28 步跳过 Indexer，直接复用 `Pass 1` 对应层的 `topk_idx`。

| 步骤 | 算子 / 权重键名 | 权重形状 | 输入形状 | 输出形状 | 计算要点 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `input_layernorm` | `[6144]` | `x: [B, T, 6144]` | `u: [B, T, 6144]` | Pre-RMSNorm (`eps=1e-5`) |
| 2 | `q_a_proj` → `q_a_layernorm` | `[2048, 6144]` / `[2048]` | `u: [B, T, 6144]` | `c_Q: [B, T, 2048]` | Query 低秩潜向量，主注意力与 Indexer 共用 |
| 3 | `q_b_proj` + Split | `[16384, 2048]` | `c_Q: [B, T, 2048]` | `q_nope [B, T, 64, 192]`<br>`q_pe [B, T, 64, 64]` | `q_pe` 施加 `3D M-RoPE` (`[8,12,12]`) |
| 4 | `kv_a_proj_with_mqa` + Split | `[576, 6144]` | `u: [B, T, 6144]` | `c_KV [B, T, 512]`<br>`k_pe [B, T, 1, 64]` | `kv_a_layernorm(c_KV)` + M-RoPE(`k_pe`) → 写入 `Pool 1` (`576d`) |
| 5a | `indexer.wq_b` *(仅 22 个 `Full` 层)* | `[4096, 2048]` | `c_Q: [B, T, 2048]` | `q_idx: [B, T, 32, 128]` | M-RoPE (`64d`) + Hadamard (`128^-0.5`) |
| 5b | `indexer.wk` + `k_norm` *(22 `Full`)* | `[128, 6144]` / `LN[128]` | `u: [B, T, 6144]` | `k_idx: [B, T, 128]` | LN + M-RoPE (`64d`) + Hadamard → 写入 `Pool 2` (`128d`) |
| 5c | `indexer.weights_proj` + Top-K | `[32, 6144]` | `u`, `q_idx`, `k_idx [B, S_kv, 128]` | `topk_idx: [B, T, ≤2048]` | 加权 ReLU 点积 + 因果掩码 → 选 `Top-2048` |
| 6-P | **Prefill**：`kv_b_proj` 显式升维 | `[28672, 512]` | Gather `c_KV [B, K_sel, 512]` | `K_nope [·,64,192]`, `V [·,64,256]` → `O [B, T, 64, 256]` | 大 `T` 下一次解压提升 Tensor Core 算术强度 |
| 6-D | **Decode**：`Matrix Absorption` | `W_UK [64, 192, 512]`<br>`W_UV [64, 256, 512]` | `q_nope [B, T, 64, 192]`<br>`c_KV_sel [B, K_sel, 512]` | `q_abs [B, T, 64, 512]` → `O_lat` → `O [B, T, 64, 256]` | 权重吸收至 Query/Output，免解压直读 `576d` 潜向量 |
| 7 | `o_proj` + 残差相加 | `[6144, 16384]` | `O: [B, T, 16384]` | `x': [B, T, 6144]` | `x' = x + o_proj(O)` |

---

### 2.2 `Dense MLP` (`layers.0..2`) 与 `256+1 NoAux-TC MoE` (`layers.3..78`)

**核心定位**：前 3 层用稠密 SwiGLU 稳定浅层表征，后 76 层以无辅助损失 `NoAux-TC Router` 按 `3.52%` 稀疏度激活 `1 Shared + Top-8 Routed` 专家 · **模块总输入 → 输出**：`x' [B, T, 6144] → y [B, T, 6144]`。

| 分支 / 步骤 | 算子 / 权重键名 | 权重形状 | 输入形状 | 中间 / 输出形状 | 计算规则 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Pre-Norm** | `post_attention_layernorm` | `[6144]` | `x' [B, T, 6144]` | `h [B, T, 6144]` | Pre-FFN RMSNorm (`eps=1e-5`) |
| **`Dense MLP`** (`layers.0..2`) | `gate_proj`, `up_proj`, `down_proj` | `[12288, 6144]` ×2, `[6144, 12288]` | `h [B, T, 6144]` | `[B, T, 12288]` → `y [B, T, 6144]` | `y = x' + down(SiLU(gate(h)) ⊙ up(h))` |
| **`NoAux-TC Router`** (`layers.3..78`) | `mlp.gate.weight`<br>`e_score_correction_bias` | `[256, 6144]` (BF16)<br>`[256]` (**FP32**) | `h [B, T, 6144]` | `top8_idx [B, T, 8]`<br>`top8_w [B, T, 8]` | 选 Top-8 用 $\sigma(hW^\top) + b_{\text{corr}}$；聚合权重用原始 $\sigma(hW^\top)$ 归一化后 × `2.5` |
| **`Shared Expert (1)`** | `mlp.shared_experts.{gate,up,down}_proj` | `[2048, 6144]` ×2, `[6144, 2048]` | `h [B, T, 6144]` | `[B, T, 2048]` → `y_sh [B, T, 6144]` | 所有 Token 常驻激活，无路由系数缩放 |
| **`Routed Experts (256)`** | `mlp.experts.{0..255}.{gate,up,down}_proj` | `256 ×` (`[2048, 6144]` ×2, `[6144, 2048]`) | 分发子集 `[N_e, 6144]` | `[N_e, 2048]` → `y_rt [B, T, 6144]` | 单层 `9.703B` 参数；单 Token 激活 `1+8=9` 专家（`341.3M`，激活率 `3.52%`），`y = x' + y_sh + y_rt` |

---

### 2.3 `Loop Core` 双轮状态演进与 `Damping Gate` (`layers.26..53`)

**核心定位**：复用同一组 28 层权重连续执行两轮 56 步推理，通过隔离两轮 KV 池与阻尼门控实现零额外存储成本的深度倍增 · **模块总输入 → 输出**：`x_0 [B, T, 6144] → x_1 [B, T, 6144] → x_2 [B, T, 6144]`。

| 循环轮次 | 执行步 | 权重键名 | 输入 → 输出 | Indexer 与 KV Cache 行为 | MoE 路由与出口门控行为 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`Pass 1` + `Gate 1`** | Step 27–54 | `layers.26..53` + `loop_region_gate_1_0` | `x_0 → h_1 → x_1 [B, T, 6144]` | 7 个 `Full` 层计算 `topk_idx` 并写 `Pool 2`；全部 28 层追加写入 `Pool 1` 全局 `576d` KV | 按输入 `x_0` 逐层选 Top-8 专家；出口 `x_1 = x_0 + β_1 ⊙ (h_1 - x_0)` |
| **`Pass 2` + `Gate 2`** | Step 55–82 | **同 `layers.26..53`** + `loop_region_gate_1_1` | `x_1 → h_2 → x_2 [B, T, 6144]` | **全部 28 层跳过 Indexer**（复用 `Pass 1` `topk_idx`）；不写 `Pool 1`，只读 `Pool 1` (`≤2048`) + 环形读写 `Pool 3` (`≤128` SWA) | 因 $x_1 \neq x_0$，`NoAux-TC Router` **动态重选不同 Top-8 专家**；出口 `x_2 = x_1 + β_2 ⊙ (h_2 - x_1)` |

---

### 2.4 `24L Vision Encoder` + `2×2 Downsample` + `Merger` (`model.visual.*`)

**核心定位**：将图像或视频时空 Patch 编码并做 `2×2` 空间四合一压缩后对齐至语言主干 `6144` 维语义空间 · **模块总输入 → 输出**：`pixel_values [N_patch, 3, 2, 14, 14] → vis_embeds [N_vis, 6144]`（其中 `N_vis = N_patch / 4`）。

| 步骤 | 算子 / 权重键名 | 权重形状（全量保持 BF16） | 输入 → 输出形状 | 计算要点 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `patch_embed.proj` (`Conv3d`) | `[1024, 3, 2, 14, 14]` + bias `[1024]` | `[N_patch, 3, 2, 14, 14] → [N_patch, 1024]` | `kernel=stride=[2,14,14]`，统一处理静态图与 `2 fps` 视频帧对 |
| 2 | `blocks.0..23` + `post_layernorm` | `qkv [3072, 1024]`, SwiGLU MLP `4096` | `[N_patch, 1024] → [N_patch, 1024]` | 24 层 16H×64d ViT + QK-RMSNorm + 2D Vision RoPE |
| 3 | `downsample` (`Conv2d 2×2`) | `[6144, 1024, 2, 2]` + bias `[6144]` | `[1, 1024, H_p, W_p] → [N_vis, 6144]` | `2×2` 邻域 Patch 合并，视觉 Token 序列长度缩减 `4×` |
| 4 | `merger` (`proj` + LN + SwiGLU) | `proj [6144, 6144]`, SwiGLU `10240` | `[N_vis, 6144] → [N_vis, 6144]` | Post-LayerNorm + SwiGLU 对齐，Prefill 阶段替换 `<image/video_token>` |

---

### 2.5 `L78 EAGLE MTP` (`Multi-Token Prediction`, `layers.78`)

**核心定位**：融合主干末层隐状态与下一词 Embedding 的原生单层 MoE 投机采样起草头（SGLang 通过 `--speculative-algorithm EAGLE` 原生驱动） · **模块总输入 → 输出**：`(h_final, e_{t+1}) [B, T, 6144] → draft_logits [B, T, 154880]`。

| 步骤 | 算子 / 权重键名 | 权重形状 | 输入 → 输出形状 | 计算要点 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `hnorm` + `enorm` → `eh_proj` | `[6144]` ×2, `[6144, 12288]` | `(h_final, e_{t+1}) → z_0 [B, T, 6144]` | 分别 RMSNorm 后拼接为 `12288d`，线性降维回 `6144d` |
| 2 | `Sparse MLA` + `Full Indexer` + MoE | 标准 `Full Indexer` `256+1` MoE 层 | `z_0 → z_out [B, T, 6144]` | 拥有独立的第 79 层 `Pool 1` (`576d`) 与第 22 层 `Pool 2` (`128d`) |
| 3 | `shared_head.norm` + 共享 `lm_head` | `[6144]` → `[154880, 6144]` | `z_out → draft_logits [B, T, 154880]` | SGLang `EAGLE` 连续起草 $K$ 个候选词，交由主干 `T = 1 + K` 单步并行校验 |

---

## Part III · Three-Bank KV Cache、`Matrix Absorption` 与 `1M` 显存核算

**核心设计结论**：尽管模型单次前向执行 `106 + 1 = 107` 步，GLM-5.4 **绝不存储 107 份全长 KV**——而是将运行时 HBM 拆分为 **3 个各司其职的物理缓存池**：随序列长度 `S_kv` 线性增长的仅有 **79 层 `576d` MLA 潜向量池（`Pool 1`）** 与 **22 层 `128d` Indexer Key 池（`Pool 2`）**；`Loop Core Pass 2` 的 28 层则完全复用 `Pool 1` 稀疏前缀，并仅额外维护一个**长度恒定为 `128` 的环形滑动窗（`Pool 3`，单请求 `< 4 MB`）**。

### 3.1 运行时 HBM 三大物理缓存池

| 物理缓存池 | 覆盖层数 | HBM 张量形状 | 写入阶段 | 读取阶段 | 随上下文 `S_kv` 增长 |
| :--- | ---: | :--- | :--- | :--- | :--- |
| **`Pool 1` · 全局 `Sparse MLA` 潜向量池** | **79 层** (`L0–77` + `MTP L78`) | `[79, B, S_kv, 576]` (`512d c_KV + 64d k_pe`) | `Prelude`、`Loop Pass 1`、`Coda`、`MTP` | 全部 107 步 Gather `≤2048` 项（`Pass 2` 只读） | **线性增长**（占每 Token 字节数的 `94.2%`–`88.9%`） |
| **`Pool 2` · `DSA Indexer` Key 池** | **22 层** (21 主干 `Full` + `MTP L78`) | `[22, B, S_kv, 128]` | 仅 22 个 `Full` 层追加 `[B, T, 128]` | 仅 22 个 `Full` 层全历史扫描打分算 `topk_idx` | **线性增长**（57 个 `Shared` 层与 `Pass 2` 零占用） |
| **`Pool 3` · `Loop Pass-2` SWA 环形窗** | **28 层** (`layers.26..53` `Pass 2`) | `[28, B, 128, 576]` | 仅 `Loop Pass 2` 环形覆写最近 `128` 位 | 仅 `Loop Pass 2` 读取最近 `≤128` 个局部键 | **常数 $O(1)$**（`NVFP4` 下仅 `0.98 MB`） |

```mermaid
flowchart TB
  P1["Prelude (L0–25) · Loop Pass 1 (L26–53) · Coda (L54–77) · MTP (L78)"]
  P2["Loop Pass 2 (L26–53 重入 · Step 55–82)"]

  subgraph POOLS["HBM 三大物理 KV Cache Pools"]
    B1[("Pool 1 · 全局 Sparse MLA 潜向量池<br/>[79, B, S_kv, 576] (512d c_KV + 64d k_pe)")]
    B2[("Pool 2 · DSA Lightning Indexer Key 池<br/>[22, B, S_kv, 128] (21 主干 Full 层 + 1 MTP 层)")]
    B3[("Pool 3 · Loop Pass-2 128-token SWA 环形窗<br/>[28, B, 128, 576] (长度恒定 ≤128)")]
  end

  P1 -->|"追加 [B, T, 576]"| B1
  P1 -->|"22 个 Full 层追加 [B, T, 128] 并算 topk_idx"| B2
  B1 -->|"Gather ≤2048 KV"| P1
  B2 -.->|"复用 Pass-1 topk_idx"| P2
  B1 -->|"Bank 1: 只读 Pass-1 Sparse Prefix (≤2048)"| P2
  P2 <-->|"Bank 2: 环形读写 Pass-2 128-token SWA (≤128)"| B3
```

---

### 3.2 `Two-Bank Sparse Attention` 与 `Matrix Absorption (W_UK, W_UV)`

- **`Two-Bank Sparse Attention`（双库单次融合 Softmax）**：`Loop Core Pass 2` 既不覆盖 `Pool 1`（否则会污染后续新 Token 在 `Pass 1` 看到的历史分布），也不另建 1M 长度的第二套全局 KV；而是将 **`Bank 1: Pass-1 Sparse Prefix`（从 `Pool 1` 按 `topk_idx` 只读 `≤2048` 个远距离潜向量）** 与 **`Bank 2: Pass-2 128-token SWA`（从 `Pool 3` 读取最近 `≤128` 个第二轮深度潜向量）** 拼接进**同一次注意力 Softmax**（单步最多 `2048 + 128 = 2176` 个键；近期窗口内的重叠位置不去重，使模型能同时对比同一近期 Token 的浅轮与深轮表征）。
- **`Matrix Absorption`（Decode 免解压矩阵吸收）**：利用结合律 $q_{\text{nope},h}(W_{UK,h} c_{KV}^\top) = (q_{\text{nope},h} W_{UK,h}) c_{KV}^\top$，Decode 阶段将 `kv_b_proj [28672, 512]` 拆为 `W_UK [64, 192, 512]` 与 `W_UV [64, 256, 512]`，先把 `W_UK` 吸收到单步 Query 上得到 `q_abs [B, T, 64, 512]`，直接与 HBM 中 Gather 出的 `512d` 压缩潜向量 `c_KV` 做注意力加权，最后再乘 `W_UV^T` 恢复 `256d`，彻底免除 KV 显式升维的 HBM 带宽开销；Prefill 阶段因 `T` 大，显式执行一次 `kv_b_proj` 可获得更高的 Tensor Core 算术强度。

---

### 3.3 `1M (1,048,576)` 上下文单请求 KV Cache 显存与 RDMA 传输核算表

记 `Pool 1` 每元素字节数为 $b_{\text{mla}}$、`Pool 2` 每元素字节数为 $b_{\text{idx}}$，单 Token 跨全模型总 KV 字节数为：

$$\text{Bytes / Token} = 79 \times 576 \times b_{\text{mla}} + 22 \times 128 \times b_{\text{idx}}$$

| KV Cache 精度方案 | Bytes / Token | `S = 32K` | `S = 128K` | **`S = 1M (1,048,576)`** | `Pool 3` (28L×128 SWA) | 400G RDMA (`45 GB/s`) 传 32K |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| 对照基线：106L 64H BF16 MHA (`d=256`) | `6,946,816 B` | `212.00 GB` | `848.00 GB` | `6,784.00 GB` | — | `4,711 ms` |
| **GLM-5.4 BF16** (`b_mla=2, b_idx=2`) | `96,640 B` | `2.95 GB` | `11.80 GB` | **`94.38 GB`** *(省 71.9×)* | `3.94 MB` | `65.5 ms` |
| **GLM-5.4 `fp8_e4m3`** (`b_mla=1, b_idx=1`) | `48,320 B` | `1.47 GB` | `5.90 GB` | **`47.19 GB`** *(省 143.8×)* | `1.97 MB` | `32.8 ms` |
| **GLM-5.4 `nvfp4_ds_mla`** (`b_mla=0.5, b_idx=1`) | **`25,568 B`** | **`799.0 MB`** | **`3.12 GB`** | **`24.97 GB`** *(省 271.7×)* | **`0.98 MB`** | **`17.8 ms`** |

---

## Part IV · 四卡 B200 模型切分与通信

[打开第五章](./index.html#parallel) · [对比注意力分组](./index.html#parallel/adp) · [观察专家路由](./index.html#parallel/ep) · [切换长序列分配](./index.html#parallel/pcp) · [比较循环层数与步数](./index.html#parallel/pp)

第五章按矩阵与权重、请求与专家、长序列与层、多模态与服务组织。四卡记录来自第四章内嵌的 AgentX 数据。异平台配方、数学示例与待核对的通用选项分别标注。参数片段仅供理解各维度，部署前请核对 [GLM-5.4 官方配方](https://docs.sglang.io/cookbook/autoregressive/GLM/GLM-5.4)、[SGLang 参数说明](https://docs.sglang.io/docs/advanced_features/server_arguments) 和 [DCP 适配范围](https://docs.sglang.io/docs/advanced_features/dcp)。

[进入四卡交互页面](./index.html#b200) · [查看历史记录](./index.html#b200-history)

### 四卡拓扑读图说明

选择「正视比例」可消除视角倾斜。四卡采用相同的正交投影比例。青色网格共 64 格，每格对应一个注意力头。紫色网格横向 16 列、每列 16 个专家，纵向 8 行、每行 256 维。TP4 的亮区占两行，EP4 的亮区占四列，均为该层路由专家参数的四分之一。不同网格之间的面积不用于比较字节数。编号按连续分片示意，实际映射由引擎确定。

卡底显存条按单卡预算绘制。选择卡片可查看当前阶段的预计发送量。组间汇集按直接对等交换估算，EP4 按均匀路由期望值估算。图中蓝色为发往交换机，金色为返回 GPU。卡体、链路与光点速度只表示拓扑和方向。顶部 AgentX 状态来自历史记录，与模拟批量独立。

### 4.1 实测配置与 KV 池

2026-12-24 至 27 日，gxeng 的物理 GPU 3、4、5、6 对应逻辑 rank 0–3。五个示例均为 SGLang `0.0.0.dev1+g2e64d25d1`、NVFP4 权重、FP8 E4M3 KV、TP4、PP1。下表的 Full 槽位取自运行记录，去重容量按注意力分组计算。

| 配置 | AttnDP / AttnTP / EP | 每卡头数 | 每卡 KV 池（原标 GB） | Full 槽 / 组 | 全机去重槽位 | HiCache GiB / rank | EAGLE |
|---|---|---:|---:|---:|---:|---:|---|
| E00 | 1 / 4 / 1 | 16 | 34.25 | 745,600 | 745,600 | 0 | 关 |
| 24-h25 | 1 / 4 / 1 | 16 | 47.2 | 1,040,256 | 1,040,256 | 144 | 2/1/3 |
| 07-h3 | 2 / 2 / 1 | 32 | 36.6 | 795,968 | 1,591,936 | 147 | 3/1/4 |
| 06-h2a | 4 / 1 / 1 | 64 | 35.2 | 766,528 | 3,066,112 | 144 | 关 |
| 31-h16a | 4 / 1 / 4 | 64 | 35.7 | 795,520 | 3,182,080 | 144 | 关 |

每卡可见 183,359 MiB，合计 716.25 GiB。MXFP8 权重约 726.64 GiB，四卡无法完整驻留。NVFP4 文件约 434.1 GiB，均分约 108.53 GiB/卡。参考服务器留存的 SGLang 1.0.0 源码 `mem_cache/swa_memory_pool.py`，GB 按 2³⁰ 字节解读。历史引擎版本不同，单位为推断。E00 每卡预算为 179.06 − 108.525 − 34.25 ≈ 36.29 GiB，涵盖复制、打包差异、激活、图与空闲空间。没有单卡权重驻留或峰值占用的独立采样。HiCache 使用主机内存。

同一注意力组镜像保存压缩 KV。AttnDP 增加独立请求容量，单个请求只能使用所属组的池。E00 另有 74,560 个 SWA 槽。五组配置的 Full 池均小于 1,048,576 槽，页面的 Prefill 1M 仅估算流量。第三章的单请求理论字节数与本节整池分配量分别计量。

### 4.2 模型切分

- 设 D = AttnDP，A = 4/D。每卡有 64/A 个头。q_b、kv_b、o_proj 分别为 [16384/A, 2048]、[28672/A, 512]、[6144, 16384/A]。E00 对应 [4096, 2048]、[7168, 512]、[6144, 4096]。低秩投影和索引器按复制建模。
- 词表按四卡切为每卡 38,720 行。EP1 的 Dense 中间维为 3,072，共享和路由专家的中间维均为 512。每卡保存 256 个专家的 gate/up [512, 6144] 与 down [6144, 512]。
- EP4 的每卡路由专家为 64 个完整专家，rank r 负责编号 64r 至 64r+63。Dense 与共享分支按本地复制估算。逻辑形状不含量化打包和对齐。
- 每层每卡路由专家共有 2,415,919,104 个参数。主干按 75 个物理 MoE 层存权重，按 103 个 MoE 步计流量。MTP 的一层单独计量。

### 4.3 通信估算

以 N 个位置的 BF16 激活 M = N × 6,144 × 2 字节为基准。Decode 取批量乘每次校验位置数，Prefill 按单请求的全部输入位置累计。下列数值为平均每卡发送量，不重复加接收量。

1. E00 和 24-h25 的 o_proj、FFN 输出分别做一次四卡环形 AllReduce，每次发送 2 × 3/4 × M。106 步合计 318 × M。E00 的 B=16 对应 192 KiB 激活，每次发送 288 KiB，每卡合计 59.625 MiB。
2. AttnDP2/4 且 EP1 时，参考路径依次为组内 AllReduce、组间 AllGather、全局 FFN AllReduce 和本地取回所属请求。每步发送量为 2(A−1)/A × M/D + (D−1)/D × M + 1.5 × M。
3. AttnDP4 + EP4 使用本地注意力。按 Top-8 逐专家分发 BF16、均匀路由和等宽回收，每次派发或回收发送 M/4 × 8 × 3/4，主干共 103 对。

带宽项按单卡单向 900 GB/s 计算。未计协议、启动延迟、嵌入、采样、MTP 起草和调度填充。实际分组、规约融合、重复目的地合并及通信精度会改变物理流量。参考 [NCCL 集合通信](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html) 和 [NVIDIA B200 互联规格](https://www.nvidia.com/en-us/data-center/dgx-b200/)。

### 4.4 历史结果

`gxeng-测试总表.csv` 中 AgentX P03 共 63 次，10 次有效，其中 5 次达标。E00 并发 2 的三次复测输出中位数为 5,410 TPM。24-h25 并发 16 的 17,104 TPM 有效但超出 SLA。07-h3、06-h2a、31-h16a 的并发 16 记录均无效。会话树并发与模拟 Decode 批量分开计量。

`glm54_cqzs_summary.md` 中 SpeedSpec 200 的 E00 四卡稳态吞吐分别为 832.31、1,156.74、1,414.06 tok/s，对应并发 16、32、64。该负载为单轮混合任务，独立于 AgentX 多轮回放。

---

## References · 参考资料与真值来源

1. **官方模型权重与配置**：[`zai-org/GLM-5.4`](https://huggingface.co/zai-org/GLM-5.4)（默认 MXFP8）、[`zai-org/GLM-5.4-BF16`](https://huggingface.co/zai-org/GLM-5.4-BF16)、[`RadixArk/GLM-5.4-NVFP4`](https://huggingface.co/RadixArk/GLM-5.4-NVFP4) 及本仓库 [`hf_config/`](./hf_config/)。
2. **SGLang 官方部署手册**：*GLM-5.4 SGLang Cookbook*, [`https://cookbook.sglang.io/autoregressive/GLM/GLM-5.4`](https://cookbook.sglang.io/autoregressive/GLM/GLM-5.4)。
3. **官方技术博客与报告**：Z.ai Team, [*GLM-5.4: Toward Generalized Coding with Our First Loop Transformer*](https://z.ai/blog/glm-5.4) 与 [*GLM-5 Technical Report* (`arXiv:2602.15763`)](https://arxiv.org/abs/2602.15763)。
4. **开源推理与训练实现**：[SGLang](https://github.com/sgl-project/sglang)、[TokenSpeed `glm_loop.py`](https://github.com/lightseekorg/tokenspeed)、[NVIDIA NeMo Automodel](https://github.com/NVIDIA-NeMo/Automodel)。
