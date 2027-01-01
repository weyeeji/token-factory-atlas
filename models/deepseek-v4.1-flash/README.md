# DeepSeek-V4.1-Flash · 3D Architecture & Systems Specification

> **Interactive 4-Chapter WebGL 3D & Systems Specification for [`deepseek-ai/DeepSeek-V4.1-Flash`](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash)** — 100% grounded in official HuggingFace `config.json`, `inference/model.py`, `inference/engram.py`, `inference/vision.py`, and `model.safetensors.index.json` (**0-parameter / 0-byte audit diff**, zero weight payloads downloaded).

---

## 1. Quick Start

Open [`index.html`](./index.html) directly in any browser (pure single-file, zero-CDN, offline-ready), or visit the live GitHub Pages deployment:
**https://weyeeji.github.io/glm-5.4-architecture/deepseek-v4.1-flash/**

1. **Ch.1 · 全景 3D 架构与 5 大子算子拆解**：支持全屏 (`⛶ 全屏 3D`) 与每块内部 `IN → 变形漏斗 → OUT` 实时 X-Ray 透视，配动画 SVG 原理图、3 段式逻辑讲解、官方 `inference/model.py` 等价 PyTorch 源码与 0-Byte 权重表。
2. **Ch.2 · CSA2 890 B/tok KV 与 43 层执行矩阵**：逐层拆解 `4` 个 KV 源层 (`L2, L8, L14, L20`)、`8` 个索引层 (`L2, 8, 14, 20, 24, 28, 32, 36`)、两级层次候选块 (`2048×8 = 16,384`) 与双层 Engram (`L1, L14`)，附 `1K → 1M` 三池显存计算器。
3. **Ch.3 · CED 8B/16B 非对称推理、SWA Bounded Replay 与 DSpark 解码**：对比 Prefill 仅跑 20L 编码器 (`7.90B`) vs Decode 全 40L (`15.47B`) + 3L DSpark 并行 5 词起草，含 400G RDMA PD 分离传输仿真。
4. **Ch.4 · 8× B200 / 8× H200 / 8× H100 单机集群切分与 Engram 卸载**：覆盖全驻 HBM (`DEP8+EP8` / `TP8`) 与 `8× H100 80G` CPU Host RAM 卸载方案。

---

## 2. 0-Parameter & 0-Byte Exact Audit (`DIFF = 0`)

经对照 HuggingFace 官方 `safetensors` API 汇总与 `model.safetensors.index.json`（`96,085` 个张量，48 个分片，`metadata.total_size = 510,286,023,000` Bytes），全部四类精度与总字节数均为 **0 误差**：

| 精度 / 类别 | 精确逻辑参数量 | 存储字节数（含缩放因子） | 等效体积 | 说明 |
|---|---:|---:|---:|---|
| **BF16** (`bfloat16`) | `1,976,441,856` (`1.976B`) | `3,952,883,712 B` | `3.68 GiB` | `embed` / `head` / 32L DeepSeek-ViT + 3×3 Aligner / 路由器权重 / 4 压缩器 / 索引器 `wk, weights_proj` / Markov + Confidence 头 / 全部 Norm |
| **F32** (`float32`) | `42,307,282` (`42.31M`) | `169,229,128 B` | `0.16 GiB` | 43 层 `Single-Pass mHC` (`42.273M`) + `attn_sink` (`2,752`) + 文本/视觉双路由偏置 (`31,488`) |
| **FP8 常规线性层** (`F8_E4M3`) | `7,401,373,696` (`7.401B`) | `7,408,601,600 B` | `6.90 GiB` | 43 层 CSA2 Attn (`wq_a/b, wkv, wo_a/b`) + 43 层 Shared Expert + 8 索引器 `wq_b` + 2 Engram `wkv` + `mtp.0.main_proj`（32×32 `UE8M0` 缩放） |
| **FP8 Engram 查表** (`F8_E4M3`) | `196,613,849,600` (`196.614B`) | `202,758,032,400 B` | `188.83 GiB` | `L1 (384,006,168 × 256)` + `L14 (384,016,682 × 256)` + 每 32 通道 1B `UE8M0` 缩放（**可卸载 CPU 内存**） |
| **FP4 路由专家** (`float4_e2m1fn_x2`) | `557,171,343,360` (`557.171B`) | `295,997,276,160 B` | `275.67 GiB` | `40L × 384` 主干专家 (`543.582B`) + `3L × 128` DSpark 专家 (`13.590B`) + 每 32 通道 1B `UE8M0` 缩放 |
| **全模型总计 (Total)** | **`763,205,315,794` (`763.205B`)** | **`510,286,023,000 B`** | **`475.24 GiB`** | 相对官方 `safetensors` 参数与 `metadata.total_size` **`DIFF = 0`** |

- **组件归类**：骨干 + 视觉 + Engram 投影 **`552.366B`**（官方标注 `552B`）+ Engram 巨表 **`196.614B`** + 3L DSpark MTP **`14.225B`** = **`763.205B`**。
- **非对称激活参数**：Prefill 阶段仅跑 20L Encoder + L20 投射 = **`7.901B`**（含 embed `8.563B`，官方标注 **`8B`**）；Decode 阶段跑全 40L = **`15.469B`**（含 `lm_head` `16.131B`，官方标注 **`16B`**）。

---

## 3. Macro Architecture Overview

```mermaid
flowchart LR
  IMG["Image<br/>DeepSeek-ViT (32L, 2D-RoPE)<br/>+ 3x3 Unshuffle (485.3M)"] --> EMB
  TOK["Tokens<br/>vocab=129,280"] --> EMB["Embed -> 4x mHC Streams<br/>[B, T, 4, 5120]"]

  EMB --> ENC["CED Causal Encoder (L0..L19, 20L)<br/>Prefill ONLY 7.90B Active!<br/>L0-1 SWA · L2/8/14 2:1 FP4 KV<br/>L1 & L14 Engram (196.6B O(1))"]
  ENC --> L20["L20 Decoder KV & Candidate Hub<br/>1:1 FP4 KV (shared by L20..L39)<br/>2048x8 Candidate Blocks (16K)"]
  L20 --> DEC["CED Decoder (L21..L39, 19L)<br/>Decode 15.47B Active<br/>L24/28/32/36 O(16K) Reindex<br/>Top-512 + 128-SWA + 384+1 MoE"]
  DEC --> DSP["DSpark 3L MTP (mtp.0..2)<br/>128 MoE (Top-3) · 5-Token Draft<br/>Markov(256) + Confidence Head"]
  DEC --> HEAD["RMSNorm + Untied LM Head<br/>[129280, 5120]"]
```

---

## 4. Exact `890 Bytes/Token` Global KV Derivation (`DIFF = 0`)

- **仅 4 个全局 KV 源层 (`kv_source_layer_ids = [2, 8, 14, 20]`)**：
  - Encoder `L2, L8, L14`（`compress_ratio = 2`）：每 `2` 个连续 Token 经 Softmax 门控池化为 `1` 槽 → $3 \times 0.5 = 1.5$ 槽/词。
  - Decoder `L20`（`compress_ratio = 1`）：直接从 `L19` 末态投射 `1` 槽供全部 20 层解码器共享 → $1 \times 1.0 = 1.0$ 槽/词。
  - **合计**：每个原始 Token 仅产生 **`2.5` 个压缩槽**！
- **每压缩槽精确字节数**：
  - **Pool 1 主 KV (`512d`, K 与 V 合一 + 输出逆 RoPE)**：FP4 E2M1 (`256 B`) + 每 16 通道 1B E4M3 缩放 (`32 B`) = **`288 B/槽`**（`× 2.5 = 720 B/tok`）。
  - **Pool 2 索引器 Key (`128d`)**：FP4 E2M1 (`64 B`) + 每 32 通道 1B UE8M0 缩放 (`4 B`) = **`68 B/槽`**（`× 2.5 = 170 B/tok`）。
  - **总计**：$2.5 \times (288 + 68) = \mathbf{890\text{ Bytes/token}}$！
- **1M (`1,048,576`) 上下文总占用**：
  - 全局 KV + Indexer K = **`890.00 MiB` (`0.869 GiB`)**
  - 40L 独立 `128-token` FP8 滑窗环（`528 B/tok`）= **`2.58 MiB`**（含 3L MTP 为 `2.77 MiB`；落盘 SSD 通过 **SWA Bounded Replay** 免存！）
  - **1M 单请求总显存 = `0.872 GiB` (`892.6 MiB`)**（较朴素 40L 64H×128d MHA BF16 `640 GiB` 省 **`734×`**，较 DeepSeek-V1 省 **`437×`**！）。

---

## 5. Single-Node Hardware Sharding (`475.24 GiB` Total = `286.41 GiB` Compute + `188.83 GiB` Engram)

| 集群配置 | 整机显存 | 并行策略 | 单卡权重 | 单卡 KV 池 & 1M 并发能力 |
|---|---:|---|---:|---|
| **8× NVIDIA B200 (180 GiB)** | `1,440 GiB` | **DEP8 + EP8**（全驻 HBM：Attn `10.74G` + 48+16 专家 `34.46G` + 1/8 Engram `23.60G`） | **`68.8 GiB`** | `100 GiB/卡 × 8 = 800 GiB` 无重复池 → **`~918` 路并发 1M** |
| **8× NVIDIA H200 (141 GiB)** | `1,128 GiB` | **TP8**（低延迟）或 **DEP8 + EP8**（高并发，全驻 HBM） | **`59.4 / 68.8 GiB`** | `70 GiB/卡`（TP8 **`~80` 路 1M** / DEP8 **`~580` 路 1M**） |
| **8× NVIDIA H100 (80 GiB)** | `640 GiB` | **EP8 + Engram CPU Host Offload**（PCIe 5 异步预取 `12.3 KB/词`） | **`45.2 GiB`** | `26 GiB/卡 × 8 = 208 GiB` 无重复池 → **`~238` 路并发 1M** |
