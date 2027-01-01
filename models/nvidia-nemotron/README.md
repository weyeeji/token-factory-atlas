# NVIDIA Nemotron 3 Triad · 3D Architecture & Systems Lab

> **Interactive, zero-CDN WebGL 3D Architecture & Systems Lab for the NVIDIA Nemotron 3 Triad** — Flagship **Ultra (`550B-A55B`)**, **Super (`120B-A12B`)**, and **Nano (`30B-A3B`)** — 100% grounded in official HuggingFace `config.json` and `safetensors` metadata (**`DIFF = 0` exact parameter verification** against `data/nvidia-nemotron-verified.json`).

---

## 1. Quick Start

Open [`index.html`](./index.html) directly in any browser (pure single-file WebGL 3D with Canvas 2D fallback, works locally and on GitHub Pages):

1. **Interactive 3D Layer-Stack Visualizer**: Live tier switching (`Ultra 108L+MTP` | `Super 88L+MTP` | `Nano 52L`), exact layer-by-layer rendering of `hybrid_override_pattern` (`M` Mamba-2 SSM, `E` LatentMoE/MoE, `*` NoPE GQA-2 Attention, `*E` MTP Head), mouse orbit/pan/zoom, Explode slider, layer-type filtering, and live per-layer Inspector math.
2. **LatentMoE 4× Bottleneck Deep-Dive**: Animated SVG dataflow contrasting Ultra (`8192 → 2048`), Super (`4096 → 1024`), and Nano (direct `2688` standard MoE), `relu²` 2-matrix expert FFNs, and full-dimension shared expert math.
3. **KV Cache vs O(1) Mamba-2 State Comparator**: Interactive `32K → 1M` context slider + `BF16 / FP8 / NVFP4` precision toggle + `FP32 / FP16` SSM cache toggle comparing Hybrid state against pure GQA-8 Transformers (`34.89×` / `43.14×` / `34.40×` reduction at 1M BF16).
4. **Real HF Weights & GPU Deployment Matrix**: Verified HuggingFace BF16, FP8, and Real HF NVFP4 (`328.13` / `74.82` / `18.02 GiB`) footprints mapped across `8× B200`, `8× H200`, `1× B200`, and `1× RTX PRO 6000D`.

---

## 2. Exact `DIFF = 0` Parameter Audit (`EXACT_ZERO_DIFF`)

Cross-checked against HuggingFace `safetensors.total`, `safetensors.parameters` by dtype, and `model.safetensors.index.json` (`+0` parameter diff across all three models):

| Tier | HuggingFace BF16 Repo | Trainable Params (`DIFF = 0`) | Backbone + MTP Split | F32 Router Buffers | Active / Token (incl. `lm_head`) |
|---|---|---:|---:|---:|---:|
| **Ultra (`550B-A55B`)** | `nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B-BF16` | **`560,524,578,816`** (`560.52B`) | `549.31B` + `11.22B` MTP (`*E`) | `25,088` | **`54.99B`** (`53.91B` non-embed · `10.01%`) |
| **Super (`120B-A12B`)** | `nvidia/NVIDIA-Nemotron-3-Super-120B-A12B-BF16` | **`123,611,012,096`** (`123.61B`) | `120.67B` + `2.94B` MTP (`*E`) | `20,992` | **`12.23B`** (`11.70B` non-embed · `10.14%`) |
| **Nano (`30B-A3B`)** | `nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-BF16` | **`31,577,937,344`** (`31.58B`) | `31.58B` + `0` MTP | `2,944` | **`3.23B`** (`2.88B` non-embed · `10.22%`) |

- **Nemotron 3.5 Evolution (`Nemotron-3.5-Super-VL`)**: `nvidia/NVIDIA-Nemotron-3.5-Super-VL-120B-A12B-BF16` (`124,453,395,976` / **`124.45B`** params, Oct 2026) reuses the **identical 88-layer Nemotron 3 Super** LatentMoE + Mamba-2 backbone (`40M / 40E / 8*`, `H=4096`, `latent=1024`) plus a **`~0.84B` RADIO ViT-Huge** vision encoder, with default `max_position_embeddings` raised to `1,048,576`.
- **Nemotron-4 Audit Note**: No next-gen Nemotron-4 hybrid MoE open weights exist on HuggingFace as of Jan 2027 (legacy June 2024 dense `Nemotron-4-340B` is older); Nemotron 3 Triad + Nemotron 3.5 are NVIDIA's frontier open-weight architectures.

---

## 3. Macro Architecture & Hybrid Pattern

```mermaid
flowchart LR
  TOK["Tokens<br/>vocab=131,072<br/>NoPE"] --> EMB["Untied Embed<br/>[131072, H]"]
  EMB --> MAMBA["Mamba-2 SSM (M)<br/>Ultra: 48L · Super: 40L · Nano: 23L<br/>O(1) Constant State"]
  MAMBA --> MOE["LatentMoE / MoE (E)<br/>Ultra: 8192->2048 (512E Top-22)<br/>Super: 4096->1024 (512E Top-22)<br/>Nano: Direct 2688 (128E Top-6)<br/>relu2 2-Matrix FFN + 1 Shared"]
  MOE --> ATTN["NoPE GQA-2 Attn (*)<br/>Ultra: 12L (11.11%)<br/>Super: 8L (9.09%)<br/>Nano: 6L (11.54%)"]
  ATTN --> HEAD["RMSNorm + Untied LM Head<br/>+ MTP (*E) Speculative Head"]
```

- **Ultra `hybrid_override_pattern` (108L + `*E` MTP)**:
  `MEMEMEM*EMEMEM*EMEMEMEM*EMEMEMEM*EMEMEM*EMEMEMEM*EMEMEMEM*EMEMEM*EMEMEMEM*EMEMEMEM*EMEMEM*EMEMEMEM*EMEMEMEME`
- **Super `hybrid_override_pattern` (88L + `*E` MTP)**:
  `MEMEMEM*EMEMEMEM*EMEMEMEM*EMEMEMEMEM*EMEMEMEMEM*EMEMEMEMEM*EMEMEMEMEM*EMEMEMEM*EMEMEMEME`
- **Nano `hybrid_override_pattern` (52L)**:
  `MEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEMEM*EMEMEMEME`

---

## 4. Long-Context State (`1M` Context) & Real HF NVFP4 Deployment

| Metric | Ultra (`550B-A55B`) | Super (`120B-A12B`) | Nano (`30B-A3B`) |
|---|---:|---:|---:|
| **O(1) Mamba-2 State (FP32 SSM / FP16 SSM)** | `390.75 MiB` / `198.75 MiB` | `163.12 MiB` / `83.12 MiB` | `47.08 MiB` / `24.08 MiB` |
| **Backbone KV / Token (BF16 / FP8 / NVFP4)** | `12,288` / `6,144` / `3,456 B` | `8,192` / `4,096` / `2,304 B` | `6,144` / `3,072` / `1,728 B` |
| **1M Context Total State (BF16 + FP32 SSM)** | **`12.382 GiB`** (`34.89×` vs `432 GiB`) | **`8.159 GiB`** (`43.14×` vs `352 GiB`) | **`6.046 GiB`** (`34.40×` vs `208 GiB`) |
| **Real HF BF16 / FP8 Weights** | `1,044.07 GiB` / `524.03 GiB` | `230.25 GiB` / `116.12 GiB` | `58.82 GiB` / `30.07 GiB` |
| **Real HF NVFP4 Checkpoint (`bits/param`)** | **`328.13 GiB`** (`5.03 b/p`) | **`74.82 GiB`** (`5.20 b/p`) | **`18.02 GiB`** (`4.90 b/p`) |
| **8× B200 (1,440 GB) NVFP4 Concurrency** | `947` × 128K / `167` × 1M | `2,009` × 128K / `318` × 1M | `3,282` × 128K / `453` × 1M |
| **1× RTX PRO 6000D (84 GB) NVFP4** | OOM (`-247.63 GiB`) | **✓ Fits (`5.68 GiB` free: `8`×128K / `1`×1M)** | **✓ Fits (`62.48 GiB` free: `148`×128K / `20`×1M)** |

---

## 5. Archived Official HuggingFace Configs

Stored in [`./hf_config/`](./hf_config/):
- [`nemotron-3-ultra-550b-a55b-bf16.config.json`](./hf_config/nemotron-3-ultra-550b-a55b-bf16.config.json)
- [`nemotron-3-super-120b-a12b-bf16.config.json`](./hf_config/nemotron-3-super-120b-a12b-bf16.config.json)
- [`nemotron-3-nano-30b-a3b-bf16.config.json`](./hf_config/nemotron-3-nano-30b-a3b-bf16.config.json)
