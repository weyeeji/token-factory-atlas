# Qwen 2.5 → Qwen 4 Architectural Evolution 3D Lab

Interactive, museum-grade 3D architecture evolution workbench for the **Qwen (通义千问)** open-weight model family spanning **7 generations** (`Qwen 2.5 → Qwen 3 → Qwen 3-Next → Qwen 3.5 → Qwen 3.6 → Qwen 3.8 → Qwen 4`) across both **Dense (6 models)** and **MoE (10 models)** lineages.

> **100% Grounded Verification (`DIFF = 0`)**: Every single parameter count, tensor breakdown, KV cache rate, and recurrent SSM state size is sourced verbatim from [`data/qwen-evolution-verified.json`](../../data/qwen-evolution-verified.json) and matches HuggingFace `safetensors.total` with **0 parameter discrepancy** across all 16 audited models.

---

## Four Paradigm Leaps

| Era | Generations | Attention & Residual Paradigm | Flagship Dense | Flagship MoE | Key System Breakthrough |
| --- | --- | --- | --- | --- | --- |
| **Era 1** | **Qwen 2.5** (2024) | Pure Full GQA + QKV Bias | `Qwen2.5-72B-Instruct` (80L, 320 KiB/tok)<br>`Qwen2.5-32B-Instruct` (64L, 256 KiB/tok) | `Qwen2-57B-A14B-Instruct` (28L, 64E Top-8 + Shared)<br>*(Note: Qwen2.5 MoE was API-only)* | Classic dense GQA baseline; high linear KV cost at long context (320 GiB @ 1M BF16). |
| **Era 2** | **Qwen 3** (2025.04) | Full GQA + **QK-Norm** (no QKV bias, decoupled `hd=128`) | `Qwen3-32B` (64L, 256 KiB/tok) | `Qwen3-235B-A22B` (94L, 128E Top-8, 188 KiB/tok)<br>`Qwen3-30B-A3B` (48L, 128E Top-8, 96 KiB/tok) | Ultra-fine 128-expert MoE without shared expert; stable training via QK-Norm. |
| **Era 3** | **Qwen 3-Next → 3.5 / 3.6 / 3.8** (2025–2026) | **3:1 Gated DeltaNet Linear + Gated Full Attn** (`hd=256`, 25% RoPE) + **27L ViT** + **MTP** | `Qwen3.5/3.6/3.8-27B` (64L = 48 Lin + 16 Full, **64 KiB/tok**) | `Qwen3-Next-80B-A3B` (24 KiB/tok)<br>`Qwen3.5-397B-A17B` (30 KiB/tok)<br>**`Qwen3.8-2.4T-A95B`** (2.446T, **92 KiB/tok**) | **5× Dense KV collapse** (`320 → 64 KiB/tok`); **2.446T** open MoE uses **less than half** the KV of `Qwen3-235B` (`92` vs `188 KiB/tok`); early-fusion 27L ViT + 512E + shared expert. |
| **Era 4** | **Qwen 3.8-Flash-Next → Qwen 4** (late 2026) | **3:1 Gated DeltaNet + QSA Sparse (`budget=2048`)** + **Hyper-Connections (`hc=4`)** + **L2 N-gram PLE** | *(Qwen4-27B Dense not yet published on HF as of 2027-01-01)* | `Qwen3.8-Flash-Next` (180.00B incl. 51.20B PLE)<br>**`Qwen4-35B-A3B`** (**56.823B** incl. **20.48B PLE**, native **1M** ctx) | **9.1× MoE KV collapse** vs Qwen3-235B (`20.625 KiB/tok`), QSA caps decode KV reads to **≤ 2,048 tokens**, and Layer-2 N-gram PLE decouples static memory into an offloadable O(1) lookup table. |

---

## Complete 16-Model `DIFF = 0` Audited Table

| # | Model | Gen | Track | Release | HF Safetensors Total (`DIFF = 0`) | Active (no-embed / w/embed) | Layers (Lin:Full) | KV BF16 (KiB/tok) | O(1) SSM (MiB) | 1M BF16 (GiB) | Native Ctx |
| - | --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| 1 | `Qwen2.5-72B-Instruct` | Qwen 2.5 | Dense | 2024-09-19 | `72,706,203,648` (72.706B) | 70.21B / 72.71B | 80L (0:80) | 320.0 | 0.00 | 320.00 | 32K |
| 2 | `Qwen2.5-32B-Instruct` | Qwen 2.5 | Dense | 2024-09-19 | `32,763,876,352` (32.764B) | 31.21B / 32.76B | 64L (0:64) | 256.0 | 0.00 | 256.00 | 32K |
| 3 | `Qwen2-57B-A14B-Instruct` | Qwen 2.5 | MoE | 2024-06-07 | `57,408,658,944` (57.409B) | 13.16B / 14.25B | 28L (0:28) | 56.0 | 0.00 | 56.00 | 32K |
| 4 | `Qwen3-32B` | Qwen 3 | Dense | 2025-04-29 | `32,762,123,264` (32.762B) | 31.21B / 32.76B | 64L (0:64) | 256.0 | 0.00 | 256.00 | 40K |
| 5 | `Qwen3-235B-A22B` | Qwen 3 | MoE | 2025-04-29 | `235,093,634,560` (235.094B) | 20.95B / 22.19B | 94L (0:94) | 188.0 | 0.00 | 188.00 | 40K |
| 6 | `Qwen3-30B-A3B` | Qwen 3 | MoE | 2025-04-29 | `30,532,122,624` (30.532B) | 2.73B / 3.35B | 48L (0:48) | 96.0 | 0.00 | 96.00 | 40K |
| 7 | `Qwen3-Next-80B-A3B-Instruct` | Qwen 3-Next | MoE | 2025-09-11 | `81,324,862,720` (81.325B) | 3.25B / 3.88B | 48L (36:12) | 24.0 | 74.25 | 24.07 | 262K |
| 8 | `Qwen3.5-27B` | Qwen 3.5 | Dense | 2026-02-24 | `27,781,427,952` (27.781B) | 24.35B / 26.90B | 64L (48:16) | 64.0 | 147.75 | 64.14 | 262K |
| 9 | `Qwen3.5-397B-A17B` | Qwen 3.5 | MoE | 2026-02-16 | `403,397,928,944` (403.398B) | 15.32B / 17.35B | 60L (45:15) | 30.0 | 184.22 | 30.18 | 262K |
| 10 | `Qwen3.5-35B-A3B` | Qwen 3.5 | MoE | 2026-02-24 | `35,951,822,704` (35.952B) | 2.44B / 3.46B | 40L (30:10) | 20.0 | 61.88 | 20.06 | 262K |
| 11 | `Qwen3.6-27B` | Qwen 3.6 | Dense | 2026-04-21 | `27,781,427,952` (27.781B) | 24.35B / 26.90B | 64L (48:16) | 64.0 | 147.75 | 64.14 | 262K |
| 12 | `Qwen3.6-35B-A3B` | Qwen 3.6 | MoE | 2026-04-15 | `35,951,822,704` (35.952B) | 2.44B / 3.46B | 40L (30:10) | 20.0 | 61.88 | 20.06 | 262K |
| 13 | `Qwen3.8-27B` | Qwen 3.8 | Dense | 2026-08-14 | `27,781,427,952` (27.781B) | 24.35B / 26.90B | 64L (48:16) | 64.0 | 147.75 | 64.14 | 262K |
| 14 | `Qwen3.8-2.4T-A95B` | Qwen 3.8 | MoE | 2026-08-12 | `2,446,182,725,504` (2.446T) | 91.22B / 95.29B | 92L (69:23) | 92.0 | 562.78 | 92.55 | 262K |
| 15 | `Qwen3.8-Flash-Next` | Qwen 3.8 | MoE | 2026-08-26 | `179,999,981,459` (180.000B) | 6.04B / 7.31B | 48L (36:12 QSA) | 24.75 | 110.89 | 24.86 | 262K |
| 16 | `Qwen4-35B-A3B` | Qwen 4 | MoE | 2026-12-03 | `56,823,261,843` (56.823B) | 2.82B / 3.83B | 40L (30:10 QSA) | 20.625 | 61.94 | 20.69 | **1M** |

---

## Interactive Features in `index.html`

1. **Unified Top Navigation Bar**: Direct links to Token Factory Home, Model Atlas, Hardware Museum, and Co-Design Simulator, plus Light/Dark theme switcher (synced with Three.js scene lighting/fog) and `DIFF = 0 (16/16 HF Safetensors Verified)` badge.
2. **Hero, 4 Paradigm Leap Cards & Dual-Track Genealogy Matrix**: Interactive Dense vs MoE swimlane map across all 7 generations (click to assign Model A, `Shift+Click` to assign Model B), with explicit annotations for closed/unreleased references (`Qwen2.5-Turbo/Plus`, `Qwen3.6-Plus`, `Qwen4-Max`, `Qwen4-27B`).
3. **Dual-Tower 3D Side-by-Side Architecture Comparator (Three.js r172 WebGL)**:
   - 12 curated one-click comparison presets (Dense lineage, MoE lineage, Same-Gen Dense vs MoE, and Qwen 4 New Trio spotlight `Qwen3.5-35B-A3B vs Qwen4-35B-A3B`).
   - Free selection of any 2 of the 16 models (`A` vs `B`) with Swap, Orbit/Zoom/Pan, smooth Explode slider, animated token pulse, Auto-Rotate, Fullscreen 3D, and clickable per-layer / PLE / ViT / MTP / HC4 inspector.
   - Semantic 3D color legend: Blue (`Full GQA/QK-Norm`), Teal (`Gated DeltaNet`), Purple (`QSA Sparse`), Orange (`MoE/Dense FFN`), Gold (`Layer-2 N-gram PLE`), Cyan (`27L ViT`), Amber (`MTP Head`), Emerald (`HC×4 Rails`).
4. **KV Cache Collapse & Memory Scaling Lab**: Interactive context slider (`32K → 1M`), `BF16 / FP8` precision toggle, track filter (`All / Dense / MoE`), animated stacked bars (Attn KV + QSA Indexer + O(1) SSM), 32K–1M scaling SVG line chart, and dedicated O(1) DeltaNet SSM state chart.
5. **Parameter Anatomy Breakdown & Full 16-Model Audited Table**: 100% Share / Log / Linear stacked parameter breakdown exposing exact Core Text vs ViT vs PLE vs MTP composition, plus searchable, filterable, sortable 16-model registry with one-click `Set A` / `Set B` 3D loading.
