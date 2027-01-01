# Kimi-K3.1-Pro · 3D Architecture & Systems Specification

> **Interactive 4-Chapter WebGL 3D & Systems Specification for [`moonshotai/Kimi-K3.1-Pro`](https://huggingface.co/moonshotai/Kimi-K3.1-Pro)** — 100% grounded in official HuggingFace configuration files (`hf_config/`) and live `.safetensors` binary header inspection (zero weight payload downloaded, **0-parameter / 0-byte audit diff**).

---

## 1. Quick Start

Open [`index.html`](./index.html) directly in any modern browser (Chrome / Edge / Safari / Firefox). It is a **single-file, zero-CDN, offline-ready** interactive specification suite featuring:

1. **Ch.1 · 全景 3D 架构与块内变形 X-Ray**：支持全屏 (`⛶ 全屏 3D`) 的 3D 横向爆炸图，每一块内部可视化展示 `输入端口 (IN) → 内部变形漏斗与张量切片 → 输出端口 (OUT)`，配合底部实时张量 X-Ray 透视条、动画 SVG 原理图、3 段式逻辑拆解卡片（设计动机 / 内部计算流 / KV-State 联动）与 IDE 级等价 PyTorch 代码。
2. **Ch.2 · 93 层 × 8 Block AttnRes 深度拓扑与三池 KV/State 调试器**：覆盖 `69L KDA + 24L Gated DSA`、`Block AttnRes (block_size=12)` 跨块深度注意力与 `1K → 1M` 上下文下三池显存精确核算器。
3. **Ch.3 · Prefill / Decode 分离与算子瓶颈剖析**：直观对比 KDA 块状分块并行 (Chunkwise WY) 与解码 $O(1)$ 状态更新、Gated DSA Lightning Indexer (`Top-2048`) 稀疏检索、以及 LatentMoE (`7168→3584`) 对通信与显存带宽的影响。
4. **Ch.4 · 16× B200 & 8× B300 集群切分与显存预算**：针对 `1,454.12 GiB` MXFP4 权重的 `DP4×TP4 + EP16`、`PP2 × TP8` 与单机 `8× B300 (288 GiB) TP8` 实战切分方案。

---

## 2. 0-Byte Exact Parameter Audit (`DIFF = 0`)

通过解析 HuggingFace `safetensors` API 汇总与 96 个分片中代表性 `.safetensors` 文件的 HTTP `Range` 头部元数据，在不下载任何权重字节的前提下完成了精确到单个参数的 0 误差核对：

| 精度 / 类别 | 精确参数量 | 等效体积 | 说明 |
|---|---:|---:|---|
| **BF16** (`bfloat16`) | `57,358,410,752` (`57.358B`) | `106.84 GiB` | Embed / `lm_head` / 69L KDA / 24L Gated DSA / Layer 0 Dense MLP / 92L Shared Experts + Latent Down/Up Proj + Router / Block AttnRes / MoonViT-V2 |
| **F32** (`float32`) | `11,122,432` (`11.122M`) | `0.04 GiB` | KDA 深度可分离 `conv1d` / `A_log` / `dt_bias` / `o_norm`、DSA `k_norm`、LatentMoE `e_score_correction_bias` |
| **MXFP4 路由专家** (`uint8` packed 4-bit) | `2,722,740,830,208` (`2.723T`) | `1,267.87 GiB` (packed) + `79.24 GiB` (E8M0 scales) | `92` 层 × `896` 专家 × `3 × 3072 × 3584` (`33.03M`/专家)，每 `32` 个权重共享 `1B` E8M0 `uint8` scale |
| **总逻辑参数量 (Total)** | **`2,780,110,363,392` (`2.780110T`)** | **`1,454.12 GiB` (`1.420 TiB`, 96 shards)** | 相对 HF 官方 safetensors 统计 **`DIFF = 0`** |
| **单 Token 激活参数量 (Active)** | **`103,193,735,936` (`103.194B`)**（含 `lm_head` 为 **`104.368B`**） | — | 与官方 Model Card 标注 **`104B` Active** 精确一致 |

---

## 3. Macro Architecture Overview

```mermaid
flowchart LR
  IMG["Image / Video<br/>MoonViT-V2 (27L, d=1024)<br/>401.21M BF16"] --> PM["PatchMergerV2<br/>2x2 sd2_tpool + MLP<br/>4096 -> 7168 (46.14M)"]
  TOK["Text Tokens<br/>vocab=163,840"] --> EMB["Token Embedding<br/>[163840, 7168]<br/>1.174B BF16"]
  PM --> L0
  EMB --> L0

  subgraph BACKBONE["93-Layer Hybrid Backbone (hidden=7168, Global NoPE, 1M Context, 8 Block AttnRes Groups)"]
    direction LR
    L0["Layer 0 (Dense)<br/>KDA + Dense SiTU-GLU<br/>inter=33792 (1.170B)"] --> Q["23 Hybrid Quartets (Layers 1..92)<br/>3x KDA (69L total) + 1x Gated DSA (24L total)<br/>+ Stable LatentMoE (896 MXFP4 Top-16, 3584d + 2 BF16 Shared)<br/>+ Block AttnRes (block_size=12, 8 Depth Blocks)"]
  end

  Q --> OUTRES["Output Block AttnRes<br/>+ Final RMSNorm [7168]"]
  OUTRES --> HEAD["Untied LM Head<br/>[163840, 7168]<br/>1.174B BF16"]
```

---

## 4. Core Architectural Modules

### 4.1 69L KDA (Kimi Delta Attention) — $O(1)$ Constant-State Linear Attention
- **分布**：除 24 个 Gated DSA 层外全部 69 层（0-indexed，整体呈 `3 KDA : 1 DSA` 交错，末尾 `91, 92` 连续为 Gated DSA）。
- **核心张量维度**：`96` heads × `128` head_dim (`12,288`)；`q/k/v_proj [12288, 7168]` + 深度可分离 `q/k/v_conv1d [12288, 1, 4]` (F32, `kernel=4`)；低秩通道衰减 `f_a_proj [128, 7168] → f_b_proj [12288, 128]` + `A_log [128]` + `dt_bias [12288]` (`gate_lower_bound = -5.0`)；Delta 步长 `b_proj [96, 7168]`；全秩输出门控 `g_proj [12288, 7168]` + `o_norm [128]` + `o_proj [7168, 12288]`（`443.74M`/层）。
- **状态更新方程**（每个 head 维护固定大小状态矩阵 $S_t \in \mathbb{R}^{128 \times 128}$）：
  $$S_t = \left(I - \beta_t k_t k_t^\top\right) \operatorname{Diag}(\alpha_t) S_{t-1} + \beta_t k_t v_t^\top, \qquad o_t = \operatorname{RMSNorm}(q_t^\top S_t) \odot \sigma(g_t)$$
- **工程意义**：无论上下文是 `1K` 还是 `1,048,576` tokens，69 层 KDA 状态总计恒定为 **`428.6 MB` (FP32) / `221.6 MB` (BF16)**，彻底消除 74.2% 网络层的 KV 线性膨胀。

### 4.2 24L Gated DSA (DeepSeek Sparse MLA + Output Gate + Global NoPE)
- **分布**：1-indexed `[4, 8, 12, ..., 88, 92, 93]`（0-indexed `[3, 7, 11, ..., 87, 91, 92]`），共 `24` 层。
- **核心张量维度** (`239.63M`/层)：
  - **MLA 低秩主干**：`q_lora_rank=1536` (`q_a_proj [1536, 7168]`, `q_b_proj [18432, 1536]` = `96H × 192d`)，`kv_lora_rank=512` + `qk_rope_head_dim=64` (`kv_a_proj_with_mqa [576, 7168]`, `kv_b_proj [24576, 512]` = `96H × (128+128)`)，并开启 **`mla_use_nope=true`**（全局 NoPE，依赖 KDA 隐式位置偏置实现 1M 长度零退化外推）与 **`mla_use_output_gate=true`** (`g_proj [12288, 7168]`)。
  - **DSA Lightning Indexer**：独立 `32` heads × `128` dim 轻量检索器（`wq_b [4096, 1536]`, `wk [128, 7168]`, `k_norm [128]`, `weights_proj [32, 7168]`, `index_rope_dim=0`），在 1M 上下文中快速筛出 **`index_topk = 2048`** 个关键 token，将注意力计算量从 $O(S^2)$ 压缩到固定 $O(S \cdot 2048)$。

### 4.3 Block AttnRes (`attn_res_block_size = 12`)
- **机制**：将 93 层划分为 **8 个深度块** (`B0..B7`，每 12 层封存一个块表征 $b_k \in \mathbb{R}^{7168}$)。在每个 Attn 子层、每个 MLP 子层与最终输出层，均配置 1 个可学习伪查询向量 $w_\ell \in \mathbb{R}^{7168}$（共 `187` 组 `res_norm/res_proj`，总参数仅 `2.68M` BF16），对「已完成的历史块向量 + 当前块内局部累加和」执行深度维 Softmax Attention：
  $$h_\ell^{\text{in}} = \sum_{j \in \text{blocks} \cup \{\text{partial}\}} \operatorname{softmax}_j\!\left(w_\ell^\top \operatorname{RMSNorm}(v_j)\right)\, v_j$$
- **工程意义**：解决超深模型标准残差流导致的范数稀释与深层梯度消失，使深层模块能直接按需聚合浅层视觉/词法特征，且仅需缓存至多 `8` 个历史块摘要向量。

### 4.4 Stable LatentMoE (`7168 → 3584`) + SiTU-GLU
- **路由专家子空间压缩** (`layers.1..92`，共 `92` 层)：
  - 先通过 `routed_expert_down_proj [3584, 7168]` + `routed_expert_norm [3584]` (BF16) 将隐藏状态压缩 2× 至 `3584` 维潜空间。
  - 在 `3584` 维潜空间中路由 **`896` 个 MXFP4 专家**（`Top-16` 激活，`1.78%` 稀疏度，`noaux_tc` Sigmoid + F32 `e_score_correction_bias [896]`），单专家 `w1/w3 [3072, 3584]`, `w2 [3584, 3072]` (`33.03M`)，汇总后再由 `routed_expert_up_proj [7168, 3584]` 升维回 `7168`。
  - **EP All-to-All 通信减半**：潜空间 Dispatch/Combine 仅传输 `3584d` 而非 `7168d`，跨卡通信量直接下降 **50%**。
- **双共享专家 (Full-Width `7168d`)**：`2` 个融合共享专家直接在原始 `7168` 维运行（`gate/up/down [6144 ↔ 7168]`, `132.1M`/层 BF16），保留全维度高频通用表达。
- **SiTU-GLU 有界激活**（$\beta_1=4.0, \beta_2=25.0$）：
  $$\operatorname{SiTU-GLU}(g, u) = \left(\beta_1 \tanh\!\left(\frac{g}{\beta_1}\right) \sigma(g)\right) \cdot \left(\beta_2 \tanh\!\left(\frac{u}{\beta_2}\right)\right)$$
  由于门控分支严格满足 $|\beta_1 \tanh(g/\beta_1)\sigma(g)| < 4.0$、线性分支满足 $|\beta_2 \tanh(u/\beta_2)| < 25.0$，乘积严格有界于 $|\operatorname{SiTU-GLU}| \le 100.0$，从数学上根除超大规模 MoE + MXFP4 低比特推理中的激活尖峰 (Outlier Spikes) 与溢出问题。

### 4.5 MoonViT-V2 + PatchMergerV2 (`447.36M` BF16)
- **视觉编码器**：`27` 层 Vision Transformer (`hidden=1024`, `qkv_hidden_size=1536` = `12H × 128d`, `MLP=4096`, `GELU-tanh`, `401.21M`)。
- **空间压缩投射**：`2×2 sd2_tpool` 拼接为 `4096d` → `mm_projector.proj.{0,2}` (`4096 → 4096 → 7168`) → `post_norm [7168]` (`46.14M`)，原生对齐 `7168` 维文本主干。

---

## 5. 1M (`1,048,576`) Context Three-Pool Cache Accounting

| 缓存池 | 覆盖层数 | 单 Token 维度 / 状态形状 | 精度配置 | @ 1M Context 占用 |
|---|---:|---|---|---:|
| **Pool 1 · KDA Constant State** | `69` 层 | `[96, 128, 128]` 状态矩阵 + `3 × 12288 × 3` Conv1D | FP32 状态 + BF16 Conv1D | **`0.42 GB`** (`428.6 MB`, 恒定 $O(1)$) |
| **Pool 2 · Gated DSA MLA KV** | `24` 层 | `[576]` (`512` latent + `64` key) | NVFP4 / FP8 / BF16 | **`6.75 GB`** / `13.50 GB` / `27.00 GB` |
| **Pool 3 · DSA Indexer Key** | `24` 层 | `[128]` (Lightning Indexer Key) | FP8 / BF16 | **`3.00 GB`** / `6.00 GB` |
| **合计 (Kimi-K3.1-Pro)** | **93 层** | 三池联合 | **NVFP4 + FP8 Idx + FP32 KDA** | **`10.17 GB`** (`FP8`: `16.92 GB` / `BF16`: `33.42 GB`) |
| *对比：朴素 93L MHA (BF16)* | *93 层* | *`2 × 96 × 128 = 24,576`* | *BF16* | *`4,464.00 GB`（**压缩 438.9×**）* |

---

## 6. Deployment & Parallelism Sharding (`1,454.12 GiB` MXFP4 Weights)

由于 `1,454.12 GiB` 权重略微超出单台 `8× B200` (`1,440 GiB` HBM) 的物理显存上限，官方及推理框架推荐三种主力部署拓扑：

| 部署形态 | 集群显存 | 并行策略 | 单卡权重 | 适用场景 |
|---|---:|---|---:|---|
| **16× B200 (2×8 节点)** | `2,880 GiB` | **DP4×TP4 Attn + EP16** (`56` 完整专家/卡，`26.7 GiB` BF16 + `84.2 GiB` MXFP4，Latent `3584d` 通信减半) | `~110.9 GiB` | 高吞吐、长上下文 (1M) 生产推理主力（4 组无重复 KV 池 ~`13.5M` FP8 tokens） |
| **16× B200 (2×8 节点)** | `2,880 GiB` | **PP2 × TP8** (vLLM 官方低延迟配置，Node0 `46L` / Node1 `47L`) | `~90.9 GiB` | 低并发、极低 TTFT / TPOT 交互场景（~`9.5M` FP8 tokens） |
| **8× B300 (单机 8 卡)** | `2,304 GiB` (`288 GiB`/卡) | **TP8**（全 93 层直装单个 NVSwitch 5 域） | `~181.8 GiB` | 单机免跨机 RDMA，SGLang 原生高并发部署（~`5.5M` FP8 tokens） |

---

## 7. Repository Structure

本目录与 `../glm-5.4-architecture/` 严格分离，独立维护 `moonshotai/Kimi-K3.1-Pro` 的全部配置审计与可视化资产：

```text
kimi-k3.1-pro-architecture/
├── index.html          # 单文件交互式 3D 架构 + 动画 SVG + IDE PyTorch + 1M 显存与集群调试器
├── README.md           # 本文档（0 字节精确参数审计、模块方程与部署指南）
├── assets/             # 预留静态资源目录
└── hf_config/          # 官方 HuggingFace 轻量化配置与源码元数据（不含任何 .safetensors 权重）
    ├── config.json
    ├── configuration_kimi_k3.py
    ├── README.md
    ├── preprocessor_config.json
    ├── generation_config.json
    ├── tokenizer_config.json
    ├── tokenization_kimi.py
    ├── encoding_k3.py
    ├── kimi_k3_processor.py
    ├── kimi_k3_vision_processing.py
    └── media_utils.py
```
