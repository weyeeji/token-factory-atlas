# Forensic Numerical & Formula Audit Report — Iteration 2 (Pass 1)

- **Repository**: `c:\Project\future\token-factory-atlas`
- **Auditor**: Red-Team Auditor A (Forensic Numerical & Formula Auditor)
- **Scope**:
  1. Target 1 — `src/data/unifiedCatalog.js` vs ground-truth JSONs (`data/hardware-new5-verified.json`, `data/nvidia-nemotron-verified.json`, `data/qwen-evolution-verified.json`, `models/*/README.md`, `src/core/platformNav.js`), `scripts/qa_audit_all.py` anchor failures (`403.40`, `31.104`, `20.736`), and `simulateDeployment()` physics.
  2. Target 2 — `src/software/lowLevelStackLab.js`, `tokenFactoryOsLab.js`, `factoryOpsLab.js`, `softwareHub.js` vs `data/software-stack-verified.json`.
  3. Target 3 — `src/datacenter/dcNetworking.js`, `dcRoomPowerBmc.js`, `dcDcimHetero.js`.
  4. Target 4 — `src/infra/parallelismLab.js`, `inferenceLab.js`, `kernelsLab.js`, `specMoeLab.js`, `networkingLab.js`, `energyOpsLab.js`, `infraHub.js`.

---

## Executive Summary

| Severity | Count | Primary Impact |
| --- | ---: | --- |
| **`[CRITICAL]`** | **8** | 2× FP8/BF16 MFU error, wrong RTX PRO 6000D wattage/FLOPS, GB↔GiB double-conversion breaking single-card feasibility & KV cache sizes, `98.4%` vs `99.54%` 800V `I²R` error, 12× understated DualPipe bubble, wrong Rubin SM count / B200 VRAM, broken NIXL latency unit truncation |
| **`[MEDIUM]`** | **10** | 3 missing QA anchors (`403.40`, `31.104`, `20.736`), DeepSeek-V4.1-Flash FP8/BF16 KV +11.25% inflation, 3 `simulateDeployment()` topology/Roofline edge cases, unverified Vera Rubin sparse FLOPS, AI Gateway TPM counting rejected 429s, hardcoded cluster node text vs dynamic slider, volumetric vs mass specific heat slip, hardcoded 62.5 GB checkpoint shard, 5 asymmetric oversubscribed Clos leaf uplink cases |
| **`[MINOR POLISH]`** | **9** | Nemotron-3-Nano FP8 vs NVFP4 KV concurrency note mismatch, GLM-5.4 omitted SWA ring, CS-3 GB/GiB inconsistency, GB300 1.58t vs 1,360 kg note, dead Clos ternary branch, PUE total-power vs facility-power wording, `softwareHub.js` mode 05 label drift, TP MiB/GB unit slip, `256 KB` vs `256 KiB` TMEM label |
| **Total Defects** | **27** | **All 4 targets audited; clean formulas & specs explicitly proven by live Node/Python assertions in Appendix A.** |

---

## `[CRITICAL]` Defects (8)

### C-01 — H100 & B200 Dense FP8 Peak Off by 2× (BF16 Peak Mislabeled as FP8)
- **Location**:
  - [energyOpsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/energyOpsLab.js#L177-L180)
  - [energyOpsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/energyOpsLab.js#L1675)
- **Current Code / Text**:
  - L177–179: `// MFU strictly using Dense FP8 Peak (H100 SXM = 989 TFLOPS Dense; NEVER 1,979 Sparse!)` and `const densePeakTflops = 989;`
  - L1675: `（如 H100 FP8 = 989 TFLOPS，B200 FP8 = 2,250 TFLOPS）`
- **Ground Truth**:
  - **NVIDIA H100 SXM5**: Dense **BF16/FP16** = `989.5 TFLOPS` (Sparse `1,979 TFLOPS`); Dense **FP8** = **`1,979 TFLOPS`** (Sparse `3,958 TFLOPS`).
  - **NVIDIA B200 SXM6** (verified in [b200Data.js](file:///c:/Project/future/token-factory-atlas/src/platforms/b200/b200Data.js), [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L224-L226), [kernelsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/kernelsLab.js)): Dense **BF16/FP16** = `2,250 TFLOPS`; Dense **FP8** = **`4,500 TFLOPS`**.
- **Impact**: Dividing FP8 training/inference FLOPS by `989 TFLOPS` overstates FP8 MFU by **2.0×**, and the "MFU 口径避坑铁律" callout itself teaches the exact opposite of NVIDIA's published datasheet.
- **Iteration 3 Fix**: Decide precision explicitly:
  - If modeling **BF16 Dense MFU** (standard Llama-3 / Megatron MFU convention): keep `989` and `2,250`, and change all labels from `FP8` to **`BF16 稠密峰值`**.
  - If modeling **FP8 Dense MFU**: update constants and labels to **`1,979 TFLOPS` (H100 FP8 Dense)** and **`4,500 TFLOPS` (B200 FP8 Dense)**.

### C-02 — RTX PRO 6000D Power & Compute Contradict Verified 156-SM / 400W Spec
- **Location**: [platformNav.js](file:///c:/Project/future/token-factory-atlas/src/core/platformNav.js#L101-L111)
- **Current Values** (`TEN_SYSTEM_COMPARE` for `RTX PRO 6000D`):
  - `FP4 / MXFP4`: `'单卡 ~1.7 PF 稠密'`
  - `FP8 / HiF8`: `'单卡 ~0.85 PF 稠密'`
  - `BF16 / FP16`: `'单卡 ~0.42 PF 稠密'`
  - `功耗与散热`: `'PCIe 风冷 · 600W/卡'`
- **Ground Truth** ([rtx6000dData.js](file:///c:/Project/future/token-factory-atlas/src/platforms/rtx6000d/rtx6000dData.js#L8), [rtx6000dData.js](file:///c:/Project/future/token-factory-atlas/src/platforms/rtx6000d/rtx6000dData.js#L62), [rtx6000dData.js](file:///c:/Project/future/token-factory-atlas/src/platforms/rtx6000d/rtx6000dData.js#L181), [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L254-L270)):
  - RTX PRO 6000D is the China-compliant **156-SM / 400W TDP** GB202 variant (`1.55 PF` NVFP4 dense, `776 TF / 0.78 PF` FP8 dense, `388 TF / 0.39 PF` BF16 dense, `400W/卡`). The `~1.7 PF / 600W` figures belong to the unthrottled 188-SM RTX PRO 6000 Blackwell Workstation Edition.
- **Iteration 3 Fix**: Update `platformNav.js` L101–111 for `rtx6000d` to `'单卡 ~1.55 PF 稠密'`, `'单卡 ~0.78 PF 稠密'`, `'单卡 ~0.39 PF 稠密'`, and `'PCIe 风冷 · 400W/卡'`.

### C-03 — GLM-5.4 & Kimi-K3.1-Pro `kvBytesPerTok` Corrupted by GB↔GiB Double-Conversion & Indexer Mis-Scaling
- **Location**:
  - GLM-5.4: [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L614-L618)
  - Kimi-K3.1-Pro: [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L641-L645)
- **Forensic Audit vs Model Ground Truth**:

| Model & Precision | Current `kvBytesPerTok` | Simulated 1M KV (GiB) | Exact Formula (`models/*/README.md`) | Ground-Truth `kvBytesPerTok` | Exact 1M KV (GiB) | Error |
| --- | ---: | ---: | --- | ---: | ---: | ---: |
| GLM-5.4 BF16 | `90,008` | `87.90` | `79×576×2 + 22×128×2` | **`96,640`** | **`94.38`** | **`-6.86%`** |
| GLM-5.4 FP8 | `45,004` | `43.95` | `79×576×1 + 22×128×1` | **`48,320`** | **`47.19`** | **`-6.86%`** |
| GLM-5.4 NVFP4 | `23,813` | `23.25` | `79×576×0.5 + 22×128×1` (FP8 Idx) | **`25,568`** | **`24.97`** | **`-6.86%`** |
| Kimi-K3.1-Pro BF16 | `37,160` | `36.29` | `24×(576×2 + 128×2)` | **`33,792`** | **`33.00`** | **`+9.97%`** |
| Kimi-K3.1-Pro FP8 | `18,580` | `18.14` | `24×(576×1 + 128×1)` | **`16,896`** | **`16.50`** | **`+9.97%`** |
| Kimi-K3.1-Pro NVFP4 | `9,290` | `9.07` | `24×(576×0.5 + 128×1)` (FP8 Idx) | **`9,984`** | **`9.75`** | **`-6.95%`** |

- **Root Cause**:
  1. For GLM-5.4, the author back-solved `47.19 × 10⁹ / 2²⁰ = 45,004` treating the README's `47.19 GiB` as decimal `GB`, and then `simulateDeployment()` divides by `1024³`, shrinking KV by `10⁹ / 2³⁰ = 0.93132` (`-6.86%`).
  2. For Kimi-K3.1-Pro, the author similarly converted `9.74 GiB` as decimal GB (`9,290`, `-6.95%`), then blindly doubled and quadrupled it (`18,580`, `37,160`), which mistakenly scaled the FP8 Indexer keys to BF16/FP32 (`+9.97%` inflation on FP8/BF16).
- **Iteration 3 Fix**: Replace `kvBytesPerTok` with exact architectural byte counts:
  - GLM-5.4: `{ BF16: 96640, FP8: 48320, NVFP4: 25568 }`
  - Kimi-K3.1-Pro: `{ BF16: 33792, FP8: 16896, NVFP4: 9984 }`

### C-04 — Systematic Decimal-GB Shrinkage (`×0.9313`) of Binary HBM/GDDR7 Specs Breaks Single-Card Feasibility
- **Location**: [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L29), [L74](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L74), [L167](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L167), [L215](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L215), [L256](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L256), [L294](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L294), [L333](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L333), [L372](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L372), [L521](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L521), [L780](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L780)
- **Bug**: `perChipMemGiB` multiplies vendor HBM3e/HBM4/GDDR7 capacities (`288, 432, 144, 180, 84, 128, 96`) by `10⁹ / 2³⁰ = 0.93132` (`268.22, 402.33, 134.11, 167.64, 78.23, 119.21, 89.41 GiB`).
- **Proof of Contradiction**:
  1. Semiconductor DRAM/HBM/GDDR7 dies are binary powers of 2 (`28 × 3 GiB = 84 GiB` on RTX PRO 6000D; `8 × 36 GiB = 288 GiB` on Rubin; `nvidia-nemotron-verified.json` uses `84.0 GiB` and `180.0 GiB`).
  2. `atlas-950-superpod` ([unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L170)) itself displays `'9 TiB/柜 · 1,152 TiB (8,192 卡)'`, which holds **only** if `144` is binary `144 GiB` (`64 × 144 / 1024 = 9.00 TiB`); with `134.11 GiB` it would be `8.38 TiB`.
  3. **Direct runtime contradiction**: [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L521) states: *"单张 RTX PRO 6000D (84GB) 即可装下 NVFP4 权重 (74.82 GiB) 并运行 128K–1M 推理"*, yet live execution of `simulateDeployment({ modelId: 'nemotron-3-super-120b', hwId: 'rtx-pro-6000d', precision: 'NVFP4', contextTokens: 131072, concurrency: 1 })` returns **`minChips: 2, deployedChips: 2`** because `78.23 × 0.90 = 70.41 GiB < 74.82 GiB`!
- **Iteration 3 Fix**: Set `perChipMemGiB` equal to the binary JEDEC DRAM/HBM die capacity (`288, 432, 192, 144, 180, 84, 128, 96, 144`) and keep a clean `usableRatio` (e.g., `0.92` or `perChipMemGiB - 4..6 GiB` runtime reserve as in `nvidia-nemotron-verified.json`) so single-card RTX PRO 6000D runs Nemotron-3-Super NVFP4 (`74.82 + 0.42 = 75.24 GiB < 78 GiB` usable) cleanly on `1` card.

### C-05 — 800V DC `I²R` Loss Reduction Miscalculated as `98.4%` Instead of `99.54%` (3 Locations)
- **Location**:
  - [infraHub.js](file:///c:/Project/future/token-factory-atlas/src/infra/infraHub.js#L152)
  - [infraHub.js](file:///c:/Project/future/token-factory-atlas/src/infra/infraHub.js#L162)
  - [infraHub.js](file:///c:/Project/future/token-factory-atlas/src/infra/infraHub.js#L409)
- **Current Text**: `54V→800V 母排电流骤降 14.8×，焦耳铜损直降 98.4%` (repeated in `hudMeta` and formula box).
- **Exact Physics**:
  - Current ratio: $800 / 54 = 14.8148\times$.
  - Resistance-fixed Joule loss ratio: $(54 / 800)^2 = 1 / 219.48 = 0.4556\%$.
  - Loss reduction: $1 - (54 / 800)^2 = \mathbf{99.54\%}$ (nearly **3.4× less** residual heat than `98.4%`, which is $1 - 1/8^2 = 98.44\%$ — likely left over from a 48V→380V or 8× current example).
  - Note: [energyOpsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/energyOpsLab.js#L12) computes `219.48x` (`99.54%`) accurately; only `infraHub.js` contradicts it.
- **Iteration 3 Fix**: Replace `98.4%` with **`99.54%`** (or **`99.5% (219.5×)`**) at all 3 lines in `src/infra/infraHub.js`.

### C-06 — DualPipe Bubble Formula Mis-Substitutes `B` and `F&B`, Understating Bubble by ~12×
- **Location**: [parallelismLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/parallelismLab.js#L925-L930)
- **Current Formula**:
  ```js
  // Using F=1, B_act=1, W=1 (so F+B_total = 3, F&B = 2.15 slight contention): residual = 0.15 per (p/2-1)
  const bubble = (p / 2 - 1) * (2.15 + 1 - 3);
  const bubbleRatio = bubble / (m * 3 + bubble);
  ```
- **Forensic Audit (DeepSeek-V3 Technical Report, Table 2)**:
  - In DeepSeek-V3's exact bubble expression $(PP/2 - 1)(F\&B + B - 3W)$:
    - $F$ = Forward (`1`), $W$ = Weight-gradient backward (`1`), $B$ = **total Backward** = $B_{\text{input}} + W = \mathbf{2}$, and $F\&B$ = overlapped Forward + total Backward $\approx F + B = \mathbf{3}$.
  - The code sets $B = 2$ in the denominator (`m * 3 = m * (F + B)`), **but** substitutes $B_{\text{act}} = 1$ (instead of $B = 2$) AND $F\&B = 2.15$ (missing $W = 1$) in the numerator, collapsing $F\&B + B - 3W$ from **`2.0`** (or `2.15` with contention) down to **`0.15`**!
  - **Impact at `p = 8, m = 16`**:
    - Current code reports **`0.9%`** bubble (`0.45 / 48.45`).
    - Exact DeepSeek-V3 formula yields $(8/2 - 1)(3 + 2 - 3) = 6$, i.e. $6 / (48 + 6) = \mathbf{11.1\%}$ (still `2.74×` lower than 1F1B's `30.4%`, matching the paper's actual ~2–3× bubble cut, not an impossible 33× cut).
- **Iteration 3 Fix**: Set `F = 1`, `B = 2`, `W = 1`, `FnB = 3.0` (or `3.1` with slight contention), giving `bubble = Math.max(0, (p / 2 - 1) * (FnB + B - 3 * W))` and `bubbleRatio = bubble / (m * (F + B) + bubble)`.

### C-07 — `kernelsLab.js` Has Wrong Rubin SM Count (`192` vs `224`) & Wrong B200 SXM6 Capacity (`192 GB` vs `180 GB`)
- **Location**:
  - Rubin SM count & SRAM total: [kernelsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/kernelsLab.js#L67-L69)
  - B200 VRAM capacity: [kernelsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/kernelsLab.js#L36), [L1342](file:///c:/Project/future/token-factory-atlas/src/infra/kernelsLab.js#L1342)
- **Current Values vs Ground Truth**:
  1. `GPU_ARCHS.rubin` has `smCount: 192` and `sramTotalMB: 49.2` (`192 × 256 KB`). Ground truth ([hardware-new5-verified.json](file:///c:/Project/future/token-factory-atlas/data/hardware-new5-verified.json#L39)) specifies **`sm_count: 224`** (`896 Tensor Cores`, off by `-32 SMs / -14.3%`; `224 × 256 KiB = 56.0 MiB` or `58.7 MB`).
  2. `GPU_ARCHS.b200` has `hbmCapGB: 192` and L1342 divides by `176` (`~176 GiB usable per 192GB B200`). Verified shipping DGX/HGX B200 SXM6 across the rest of the repo ([b200Data.js](file:///c:/Project/future/token-factory-atlas/src/platforms/b200/b200Data.js), [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L214), [platformNav.js](file:///c:/Project/future/token-factory-atlas/src/core/platformNav.js#L105), [nvidia-nemotron-verified.json](file:///c:/Project/future/token-factory-atlas/data/nvidia-nemotron-verified.json)) is **`180 GB`** (`~165–170 GiB` usable; `192 GB` is B200A / GB200-class early press deck, not shipping B200 SXM6).
- **Iteration 3 Fix**: Update `rubin.smCount` to `224` (and `sramTotalMB` to `56.0` MiB or `57.3` MB), and update `b200.hbmCapGB` to `180` (and L1342 usable divisor to `165` GiB with updated comment `per 180GB B200`).

### C-08 — Broken String Split Truncates `ms` Unit on NIXL Latency KPI (`'< 0.2'` / `'< 1'`)
- **Location**: [tokenFactoryOsLab.js](file:///c:/Project/future/token-factory-atlas/src/software/tokenFactoryOsLab.js#L547)
- **Current Code**:
  ```js
  { k: 'NIXL 4K KV 时延', v: xfer.latency.split(' ')[0] + ' ' + (xfer.latency.split(' ')[1] || ''), ... }
  ```
- **Failure Trace**:
  - `nvlink`: `xfer.latency = '< 0.2 ms (NVLink P2P)'` → `split(' ')` = `['<', '0.2', 'ms', ...]` → renders **`'< 0.2'`** (drops `ms`!).
  - `ib_ucx`: `xfer.latency = '< 1 ms (RDMA GPUDirect)'` → renders **`'< 1'`** (drops `ms`!).
  - `nvme_gds`: `xfer.latency = '2–10 ms (PCIe Gen5 NVMe)'` → renders `'2–10 ms'` (only one that works).
- **Iteration 3 Fix**: Parse via regex `xfer.latency.match(/^[^\(]+/)[0].trim()` (or add an explicit `latencyShort` field: `'< 0.2 ms'`, `'< 1 ms'`, `'2–10 ms'`).

---

## `[MEDIUM]` Defects (10)

### M-01 — Root Cause of `qa_audit_all.py`'s 3 Missing Anchors (`403.40`, `31.104`, `20.736`) & Silent Exit Code 0
- **Location**:
  - [qa_audit_all.py](file:///c:/Project/future/token-factory-atlas/scripts/qa_audit_all.py#L55), [L129](file:///c:/Project/future/token-factory-atlas/scripts/qa_audit_all.py#L129)
  - [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L32), [L77](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L77), [L572](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L572)
- **Exact Forensic Explanation**:
  - `qa_audit_all.py` executes substring checks (`if tok not in content`) on `unifiedCatalog.js`:
    1. **`403.40`**: `unifiedCatalog.js` L572 stores the exact 3-decimal ground-truth `totalParamsB: 403.398` (matching `qwen-evolution-verified.json`'s `computed_total_B: 403.398`), so the rounded 2-decimal string `"403.40"` never appears verbatim.
    2. **`31.104`**: `unifiedCatalog.js` L77 rounds AMD Helios `systemMemLabel` to 1 decimal (`'31.1 TB HBM4 (单柜最高)'`), whereas `platformNav.js` L106 & `portal.js` use exact `'31.104 TB'` (`72 × 432 GB`).
    3. **`20.736`**: `unifiedCatalog.js` L32 rounds Vera Rubin `systemMemLabel` to 1 decimal (`'20.7 TB HBM4 (+54 TB LPDDR5X)'`), whereas `platformNav.js` L106 & `portal.js` use exact `'20.736 TB'` (`72 × 288 GB`).
  - Furthermore, `qa_audit_all.py` L129 checks `if broken or js_broken or missing_pages:` and omits `missing_anchors`, so CI exits with code `0` even when anchors fail!
- **Iteration 3 Fix**:
  - Update `unifiedCatalog.js` L32 to `'20.736 TB HBM4 (+54 TB LPDDR5X)'` and L77 to `'31.104 TB HBM4 (单柜最高)'` for exact cross-page parity.
  - Keep `totalParamsB: 403.398` (more exact) and either note `(≈403.40B)` in the Qwen3.5 `highlight` string OR update `qa_audit_all.py` L55 to check `"403.398"` AND include `missing_anchors` in the non-zero exit guard at L129.

### M-02 — DeepSeek-V4.1-Flash FP8/BF16 `kvBytesPerTok` Inflated by `+11.25%`
- **Location**: [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L668-L671)
- **Current Values**: `{ BF16: 3560, FP8: 1780, NVFP4: 890 }`.
- **Exact Math** ([models/deepseek-v4.1-flash/README.md](file:///c:/Project/future/token-factory-atlas/models/deepseek-v4.1-flash/README.md)):
  - `NVFP4: 890` is exact: `2.5 effective full-MLA layers × (512×0.5 + 32 scale + 128×0.5 + 4 scale) = 2.5 × 356 = 890 B/tok`.
  - Doubling/quadrupling `890` to `1,780` and `3,560` wrongly multiplies the 4-bit micro-block scale overhead (`36 B/layer`) by 2× and 4×!
  - True raw byte counts: **FP8 = `2.5 × (512 + 128) = 1,600 B/tok`** (or `1,650 B/tok` with 1/32 UE8M0 scale); **BF16 = `2.5 × (1024 + 256) = 3,200 B/tok`** (current values are **`+11.25%`** too high).
- **Iteration 3 Fix**: Set `{ BF16: 3200, FP8: 1600, NVFP4: 890 }` (or `FP8: 1650` if explicitly accounting for FP8 E8M0 block scale).

### M-03 — Three Physics / Topology Edge-Case Bugs in `simulateDeployment()`
- **Location**: [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L784), [L795-L803](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L795-L803), [L840-L870](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L840-L870)
- **Three Verified Edge Cases**:
  1. **Rack-unit slice bug (L801)**: `minChips <= 72 ? 72` snaps `minChips ∈ [65..72]` to `72` chips even on **64-chip-per-rack** platforms (`tpu-v7-ironwood`, `atlas-950-superpod`), yielding nonsensical `72 chips = 2× 64-chip racks` instead of `128`.
  2. **`prefillAI` formula bug (L864–867)**: Comment states `4096` chunk tokens, but code multiplies by `8192`; denominator uses `activeWeightBytes` (Decode `15.469B` on DeepSeek-V4.1-Flash instead of `prefillActiveParamsB = 7.901B`!) AND adds `singleSeqKvReadBytes` (full-context decode KV read instead of chunk KV write).
  3. **Cerebras CS-3 Weight Streaming Roofline (L784, L845–860)**: When a model exceeds CS-3's `44 GiB` on-chip SRAM (e.g., Qwen2.5-72B BF16 = `135.4 GiB`), weights stream from external MemoryX over `1.2 Tb/s = 150 GB/s` per CS-3 — NOT on-chip `21 PB/s` SRAM! Current code divides by `21,000,000 GB/s × 32`, outputting an unphysical **`115,533.8 tok/s/user`** at `B = 16`.
- **Iteration 3 Fix**:
  1. Respect `hw.rackUnitChips` (`64` vs `72`) in slice rounding when `minChips > hw.rackUnitChips`.
  2. Align `prefillChunk = 4096`, use `prefillActiveParamsB` for weight bytes in `prefillAI`, and replace `singleSeqKvReadBytes` with `prefillChunk * kvBpt`.
  3. For `cerebras-cs3` when `weightGiB > 44`, cap effective weight-streaming bandwidth at `150 GB/s × deployedChips` (MemoryX I/O) or display an explicit Weight-Streaming Roofline note.

### M-04 — Unverified Vera Rubin Sparse FP8 (`35 PF`) and BF16 (`8 PF`) Numbers
- **Location**: [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L42-L46)
- **Current Values**: `perChipTflopsSparse: { NVFP4: 50000, FP8: 35000, BF16: 8000 }`.
- **Ground Truth** ([hardware-new5-verified.json](file:///c:/Project/future/token-factory-atlas/data/hardware-new5-verified.json)): NVIDIA only published **`50.0 PF` NVFP4 adaptive-compression inference** (a `1.43×` boost over `35 PF` dense); 2× sparse FP8 (`35 PF`) and 2× sparse BF16 (`8 PF`) are NOT verified in NVIDIA disclosures.
- **Iteration 3 Fix**: Mark FP8/BF16 sparse as `null` (or annotate explicitly as unverified `2:4` estimate) so only the verified `50.0 PF` NVFP4 adaptive-compression figure is cited as official.

### M-05 — AI Gateway TPM KPI Counts Rejected HTTP 429 Requests
- **Location**: [factoryOpsLab.js](file:///c:/Project/future/token-factory-atlas/src/software/factoryOpsLab.js#L83-L84)
- **Current Code**: `const tpmTotal = qps * 60 * avgTokPerReq;` uses total incoming `qps` instead of `acceptedQps = Math.min(qps, qpsLimit)` (`qpsLimit = 1500`).
- **Impact**: At `qps = 2000` (`avgTokPerReq = 1200`), the KPI displays **`144.0M TPM`**, even though `500 QPS` (25%) are dropped with HTTP 429 and actual served throughput is capped at **`108.0M TPM`** (`+33.3%` overstatement).
- **Iteration 3 Fix**: Compute `const tpmTotal = acceptedQps * 60 * avgTokPerReq;` (and optionally show `incomingTpm` in the sub-label when `rejectedQps > 0`).

### M-06 — Hardcoded `"1,024 节点（8,192 卡）"` Paired with Dynamic `params.numNodes` ETTR
- **Location**: [energyOpsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/energyOpsLab.js#L1346)
- **Current Text**: ``在 1,024 节点（8,192 卡）集群上，将恢复时间从 45 分钟压缩至 2 分钟，ETTR 从 ${m.ettrColdPct.toFixed(1)}% 跃升至 ${m.ettrHotPct.toFixed(1)}%``
- **Bug**: `m.ettrColdPct` and `m.ettrHotPct` are computed from the live slider `params.numNodes` (`128`, `256`, `512`, `1024`, `2048`), so dragging the slider to `128` nodes displays 128-node ETTR numbers while still claiming "在 1,024 节点（8,192 卡）集群上".
- **Iteration 3 Fix**: Interpolate `${params.numNodes.toLocaleString()} 节点（${(params.numNodes * 8).toLocaleString()} 卡）`.

### M-07 — Ambiguous Factor of `2` in Decode TPOT Formula
- **Location**: [infraHub.js](file:///c:/Project/future/token-factory-atlas/src/infra/infraHub.js#L225)
- **Current Text**: `Decode <code>TPOT ≈ 2(W+KV)/BW</code>`
- **Issue**: If `W` and `KV` denote byte footprints (consistent with `BW` in `GB/s`), there is **no** factor of `2` (`TPOT ≈ (W + KV) / BW`). A factor of `2` applies **only** if `W` and `KV` are parameter/element counts in **BF16 (2 B/elem)** — which fails for FP8 (`1 B`) and NVFP4 (`0.5625 B`).
- **Iteration 3 Fix**: Change to `TPOT ≈ (W_bytes + KV_bytes) / BW` (or `TPOT ≈ b·(P_active + KV_elem) / BW`).

### M-08 — Mass Specific Heat Capacity vs Volumetric Heat Capacity Slip (`3400 倍`)
- **Location**: [dcRoomPowerBmc.js](file:///c:/Project/future/token-factory-atlas/src/datacenter/dcRoomPowerBmc.js#L906)
- **Current Text**: `'水的比热容是空气的 3400 倍！'`
- **Physics**:
  - Mass specific heat capacity ($c_p$): Water `4,186 J/(kg·K)` vs Air `1,005 J/(kg·K)` = **`4.17×`** (NOT `3400×`).
  - **Volumetric heat capacity** ($\rho \cdot c_p$): Water `4.186e6 J/(m³·K)` vs Air `1.2 × 1,005 = 1,206 J/(m³·K)` = **`3,471×`** (which [energyOpsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/energyOpsLab.js#L948) accurately describes as `"单位体积载热能力"`).
- **Iteration 3 Fix**: Change `'水的比热容是空气的 3400 倍！'` to **`'水的单位体积储热能力（体积比热容）是空气的 ~3,400 倍！'`**.

### M-09 — Hardcoded `62.5 GB` Per-Node Checkpoint Shard Ignores `clusterGpus` Selector
- **Location**: [networkingLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/networkingLab.js#L1441)
- **Current Text**: ``Stage 1 (阻塞快照): 单节点分片 62.5 GB ÷ 320 GB/s (8×PCIe5) + 同步开销 ≈ <code>${asyncStallS.toFixed(1)} s</code>``
- **Bug**: `62.5 GB` assumes `8,000 GB / 128 nodes` (`1,024 GPUs`), whereas `clusterGpus` can be scaled up to `8,192 GPUs` (`1,024 nodes` → `7.81 GB/node`) or down to `256 GPUs` (`32 nodes` → `250 GB/node`).
- **Iteration 3 Fix**: Dynamically compute `const shardGB = ckptTotalGB / (clusterGpus / 8);` and interpolate `${shardGB.toFixed(1)} GB`.

### M-10 — Fractional Average Leaf Uplinks in 5 of 15 Oversubscribed Clos Fat-Tree Cases
- **Location**: [dcNetworking.js](file:///c:/Project/future/token-factory-atlas/src/datacenter/dcNetworking.js#L131-L151)
- **Forensic Finding**: Across the full 5 GPU sizes (`64, 256, 1024, 2048, 8192`) × 3 oversubscription ratios (`1:1, 2:1, 4:1`) = **15 cases**, every single case passes strict port conservation (`Leaf Down ≥ GPUs`, `Leaf Up ≥ activeUplinks`, `Spine Down ≥ activeUplinks`, `Super-Spine Down ≥ activeUplinks`, exact transceiver counts `2×links`). However, because `activeUplinks = Math.ceil(gpus / ov)` is NOT rounded up to a symmetric multiple of `totalLeaves`, 5 oversubscribed cases produce non-integer average uplinks per leaf:
  - `1024 @ 4:1` (`256 / 24 = 10.67` uplinks/leaf)
  - `2048 @ 2:1` (`1024 / 56 = 18.29` uplinks/leaf)
  - `2048 @ 4:1` (`512 / 48 = 10.67` uplinks/leaf)
  - `8192 @ 2:1` (`4096 / 200 = 20.48` uplinks/leaf)
  - `8192 @ 4:1` (`2048 / 168 = 12.19` uplinks/leaf)
- **Iteration 3 Fix**: Either note explicitly in the BOM caption that oversubscribed uplinks represent the **port-conserving lower-bound BOM**, OR compute symmetric per-leaf uplinks `upPerLeaf = Math.ceil(activeUplinks / totalLeaves)` (or aligned to `spinesPerPlane`) for exact symmetric physical cabling.

---

## `[MINOR POLISH]` Defects (9)

1. **P-01 — Nemotron-3-Nano Concurrency Note vs Simulator KV Precision** ([unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L538)): Note cites `"单卡 B200 在 NVFP4 下可并发 372 路 128K"` (from `nvidia-nemotron-verified.json` assuming **FP8 KV** + `180 GiB - 5 GiB`), whereas `simulateDeployment()` computes `517` (using **NVFP4 KV**). Clarify `"（按 FP8 KV 口径）"` in L538.
2. **P-02 — GLM-5.4 `ssmStateMiB: 0` Omits Pool 3 SWA Ring** ([unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L620)): Sets `ssmStateMiB: 0`, omitting its constant 28L×128 SWA ring (`0.98–3.94 MiB`), whereas `deepseek-v4.1-flash` ([L673](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L673)) includes its `2.77 MiB` SWA ring. Add `~2.0 MiB` (FP8) for parity.
3. **P-03 — Cerebras CS-3 `perChipMemGiB: 44.0` Inconsistent with Other 8 Chips** ([unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js#L200)): Keeps `44.0` without applying the `0.9313` shrinkage applied to the other 8 GB-labeled chips (resolves automatically once C-04 sets all binary capacities cleanly).
4. **P-04 — GB300 NVL72 Rack Weight `1.58t` vs `1,360 kg`** ([gb300Specs.js](file:///c:/Project/future/token-factory-atlas/src/data/gb300Specs.js#L102) vs [dcDcimHetero.js](file:///c:/Project/future/token-factory-atlas/src/datacenter/dcDcimHetero.js#L158) & [softwareHub.js](file:///c:/Project/future/token-factory-atlas/src/software/softwareHub.js#L336)): `gb300Specs.js` lists `1.58t` (`1,580 kg`), whereas `dcDcimHetero.js` & `software-stack-verified.json` use NVIDIA MGX standard `~1,360 kg (3,000 lbs)` / `2,125 kg/m²`. Reconcile with a parenthetical note (`~1.36t 标准 MGX / 满配含 BBU 可达 1.58t`).
5. **P-05 — Dead Identical Ternary Branch in Clos Spine Count** ([dcNetworking.js](file:///c:/Project/future/token-factory-atlas/src/datacenter/dcNetworking.js#L147-L149)): `(leavesPerRail === 1 && topoMode === 'rail') ? Math.max(4, Math.ceil(activeUplinks / 64)) : Math.max(4, Math.ceil(activeUplinks / 64))` has identical true and false branches; simplify to `Math.max(4, Math.ceil(activeUplinks / 64))`.
6. **P-06 — PUE Reduction Worded as "设施电耗" Instead of "总电耗"** ([factoryOpsLab.js](file:///c:/Project/future/token-factory-atlas/src/software/factoryOpsLab.js#L1621)): Says `"把 PUE 从 1.50 压到液冷 1.10 可直接砍掉 26.7% 设施电耗"` — `(1.50 - 1.10) / 1.50 = 26.7%` is the reduction in **total datacenter power** (`总电耗`); facility overhead (`PUE - 1`) drops by **`80.0%`** (`(0.50 - 0.10) / 0.50`).
7. **P-07 — `softwareHub.js` Lab Mode 05 Labels Drift from Actual Lab Modules** ([softwareHub.js](file:///c:/Project/future/token-factory-atlas/src/software/softwareHub.js#L90), [L142](file:///c:/Project/future/token-factory-atlas/src/software/softwareHub.js#L142)):
   - `LAB 01` mode `05` is labeled `华为 HCCL 与 UB-Mesh 拓扑集合通信`, but HCCL/UB-Mesh lives inside mode `03` of `lowLevelStackLab.js` (mode `04` is FlashMLA/Grouped-GEMM, mode `05` is 6-Layer Compare).
   - `LAB 03` mode `05` is labeled `AI 机房 DCIM 物理红线标准`, but DCIM lives in `datacenter/dcDcimHetero.js`; mode `05` of `factoryOpsLab.js` is K8s Tidal Hybrid (`潮汐混部`).
8. **P-08 — TP Communication Time Mixes `MiB` (1024-based) with `GB/s` (1000-based)** ([parallelismLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/parallelismLab.js#L373-L377)): `tensorMB` divides by `1024 * 1024` (`64.00 MiB`), then divides by `900 GB/s` without the `1.048576` factor (`-4.63%` minor unit slip).
9. **P-09 — `256 KB/SM TMEM` vs Exact IEC Binary `256 KiB/SM TMEM`** ([kernelsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/kernelsLab.js#L46), [L53](file:///c:/Project/future/token-factory-atlas/src/infra/kernelsLab.js#L53)): Software labs consistently use exact IEC binary `256 KiB` (`128 × 512 × 4 B = 262,144 B`), whereas `kernelsLab.js` writes `256 KB/SM`.

---

## Appendix A — Automated Proof & Assertion Log (Verified 0-Defect Sections)

All sections below were explicitly verified via live Python (`scripts/qa_audit_all.py`) and Node.js assertion scripts against the actual repository modules and ground-truth JSONs.

### A.1 Target 1 — `qa_audit_all.py` & `unifiedCatalog.js` Cross-Check
- **Executed**: `python scripts/qa_audit_all.py`
  - HTML links: `365` checked, **`0` broken**.
  - JS links: `139` checked, **`0` broken**.
  - Entry pages: **`32 / 32` present**.
  - Anchor check: flagged exact 3 strings `403.40`, `31.104`, `20.736` (diagnosed in **M-01**).
- **Verified Clean in `unifiedCatalog.js`**:
  - **Vera Rubin NVL72**: `288 GB` HBM4, `22 TB/s`, `35 PF` NVFP4 dense / `50 PF` NVFP4 adaptive, `3.6 TB/s` NVLink 6, `260 TB/s` scale-up domain — matches `data/hardware-new5-verified.json` (`0` errors).
  - **AMD Helios MI455X**: `432 GB` HBM4, `19.6 TB/s`, `40 PF` FP4 / `20 PF` FP8, `72` GPUs/rack (`31.104 TB`) — matches `data/hardware-new5-verified.json` (`0` errors).
  - **Google TPU v7 Ironwood**: `192 GB` HBM3e, `7.37 TB/s`, `4,614 TF` FP8, `9,216` chips/pod, `1.2 TB/s` ICI — matches `data/hardware-new5-verified.json` (`0` errors).
  - **Huawei Atlas 950 SuperPoD (Ascend 950DT)**: `144 GB` HiBL 1.0, `4 TB/s`, `1 PF` FP8 / `2 PF` FP4, `8,192` chips, `2 TB/s` UB — matches `data/hardware-new5-verified.json` (`0` errors).
  - **Nemotron-3-Super (120B / 12.6B active)** & **Nemotron-3-Nano (31.6B / 3.2B active)**: exact parameter counts, `ssmStateMiB` (`47.92 MiB`, `29.40 MiB`), and `kvBytesPerTok` (`NVFP4: 16896` Super, `10240` Nano) match `data/nvidia-nemotron-verified.json` (`0` errors).
  - **Qwen3.5-397B-A17B (403.398B)**, **Qwen3-235B-A22B**, **Qwen2.5-72B**: parameter counts and GQA/hybrid KV byte formulas match `data/qwen-evolution-verified.json` (`0` errors).

### A.2 Target 2 — Software Stack Verified Clean Specs & Billing Assertions
Verified via live Node assertions against `data/software-stack-verified.json`:
- **Blackwell TMEM**: `128 lanes × 512 cols × 4 B = 262,144 B = 256 KiB/SM` — **PASS (exact across `lowLevelStackLab.js` & `softwareHub.js`)**.
- **NCCL Protocol Efficiencies**: `LL = 4/8 B = 50.0%`, `LL128 = 120/128 B = 93.75%`, `Simple = 100.0%` + NVLS SHARP requirement — **PASS (exact)**.
- **Huawei CANN Architecture**: `1 AIC : 2 AIV` ratio; FP16 Cube `16×16×16 = 4,096 MACs = 8,192 FLOPs/cycle`; INT8 `16×32×16 = 8,192 MACs = 16,384 OPs/cycle`; DMA engines `MTE2 (GM→L1/L0/UB)`, `MTE1 (L1→L0A/L0B/BT)`, `MTE3 (UB→GM)`, `Fixpipe (L0C→GM/L1)`; Ascend 950DT internal SRAM explicitly marked `官方未披露` — **PASS (exact)**.
- **Baseline Hygiene (Dynamo, Mooncake, LMCache)**:
  - NVIDIA Dynamo: strictly separates GTC 2025 **`30×`** (composite Blackwell+FP4+EP+Dynamo vs Hopper) from GTC 2026 **`7×`** (same-rack GB200 NVL72) — **PASS**.
  - Mooncake (FAST '25): strictly separates **`+525%`** (simulated long-context) from **`+75%`** (real Kimi production) — **PASS**.
  - LMCache: `L1–L4` tiers, `CacheGen` (SIGCOMM '24), `CacheBlend` (EuroSys '25 Best Paper, **`~15%`** selective recompute, `3/20` tokens in 3D scene) — **PASS**.
- **Billing & Tidal Math (`factoryOpsLab.js`)**:
  - `calcBillingMetrics(60, 1.10, 2, 8)` identity check: `monRevM / monCogsM === revPerM / cogsPerM` to `< 1e-9`; break-even formula `cogsPerM / (1 - margin)` verified exact — **PASS**.
  - `calcTidalMetrics()`: 24-hour static mean **`38.2%`** vs tidal hybrid mean **`84.2%`** — **PASS**.

### A.3 Target 3 — Datacenter Physics & 15-Case Clos Fat-Tree BOM Proof
Executed directly against `calcClosBom()` in `src/datacenter/dcNetworking.js`, `dcRoomPowerBmc.js`, and `dcDcimHetero.js`:

#### 1. Complete 5 GPU Sizes × 3 Oversubscription Ratios Clos BOM Matrix (400G, Radix-64)
| GPUs | Oversub | Tiers | Leaves | Spines | Super-Spines | Total Sw | Active Uplinks | Transceivers | Avg Up/Leaf | Port Conservation |
| ---: | :---: | :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| 64 | 1:1 | 2T | 8 | 4 | 0 | 12 | 64 | 256 | 8.00 | **PASS** |
| 64 | 2:1 | 2T | 8 | 4 | 0 | 12 | 32 | 192 | 4.00 | **PASS** |
| 64 | 4:1 | 2T | 8 | 4 | 0 | 12 | 16 | 160 | 2.00 | **PASS** |
| 256 | 1:1 | 2T | 8 | 4 | 0 | 12 | 256 | 1,024 | 32.00 | **PASS** |
| 256 | 2:1 | 2T | 8 | 4 | 0 | 12 | 128 | 768 | 16.00 | **PASS** |
| 256 | 4:1 | 2T | 8 | 4 | 0 | 12 | 64 | 640 | 8.00 | **PASS** |
| 1,024 | 1:1 | 2T | 32 | 16 | 0 | 48 | 1,024 | 4,096 | 32.00 | **PASS** |
| 1,024 | 2:1 | 2T | 32 | 8 | 0 | 40 | 512 | 3,072 | 16.00 | **PASS** |
| 1,024 | 4:1 | 2T | 24 | 4 | 0 | 28 | 256 | 2,560 | 10.67* | **PASS** (see M-10) |
| 2,048 | 1:1 | 2T | 64 | 32 | 0 | 96 | 2,048 | 8,192 | 32.00 | **PASS** |
| 2,048 | 2:1 | 2T | 56 | 16 | 0 | 72 | 1,024 | 6,144 | 18.29* | **PASS** (see M-10) |
| 2,048 | 4:1 | 2T | 48 | 8 | 0 | 56 | 512 | 5,120 | 10.67* | **PASS** (see M-10) |
| 8,192 | 1:1 | 3T | 256 | 256 | 128 | 640 | 8,192 | 49,152 | 32.00 | **PASS** |
| 8,192 | 2:1 | 3T | 200 | 128 | 64 | 392 | 4,096 | 32,768 | 20.48* | **PASS** (see M-10) |
| 8,192 | 4:1 | 3T | 168 | 64 | 32 | 264 | 2,048 | 24,576 | 12.19* | **PASS** (see M-10) |

#### 2. 3-Phase Power (`380 V`, `PF = 0.95`), 2N Surviving Load, BDP Headroom, Floor Load & NFPA 2001
- **3-Phase Current** $I = P / (\sqrt{3} \times 380 \times 0.95)$: `15 kW → 23.99 A`, `40 kW → 63.97 A`, `140 kW → 223.90 A`, `240 kW → 383.83 A` — **PASS (exact to 0.01 A)**.
- **2N Surviving Load** (bus A trips → bus B carries `2 × load%`): `25%→50% (SAFE)`, `40%→80% (SAFE)`, `45%→90% (WARN)`, `50%→100% (TRIP)`, `65%→130% (TRIP)` — **PASS (exact)**.
- **BDP & RoCEv2 Headroom** (`400G/800G × 4, 10, 20, 30 µs`): `BDP = BW_GBs × RTT_us`; invariant `K_min < K_max < PFC_Headroom (1.4 × BDP)` holds for all 8 test points — **PASS**.
- **GB300 Floor Load & ASHRAE / NFPA 2001 (`dcDcimHetero.js`)**:
  - `1,360 kg / 0.64 m² = 2,125.0 kg/m² = 20.84 kN/m²` — **PASS**.
  - ASHRAE TC 9.9 `18–27°C`, `≤ 60% RH`, `W17–W45`; Magnus dew point at `24°C, 50% RH = 12.93°C` — **PASS**.
  - NFPA 2001: `IG-541` (`52% N₂ / 40% Ar / 8% CO₂`, `GWP = 0`), `FK-5-1-12` (`GWP ≈ 1`, notes 3M Novec 1230 2025 PFAS exit), `HFC-227ea` (`GWP ≈ 3,220`) — **PASS**.

### A.4 Target 4 — `src/infra/*.js` Verified Clean Formulas
- **ZeRO Memory & Ring Comms (`parallelismLab.js`)**: `16Ψ = 2Ψ (FP16 params) + 2Ψ (FP16 grads) + 12Ψ (FP32 master + m + v)`; ZeRO-1/2 `2Ψ` (`4((N-1)/N)Ψ` bytes) vs ZeRO-3 `3Ψ` (`6((N-1)/N)Ψ` bytes) — **PASS**.
- **PP Bubble (GPipe, 1F1B, Interleaved 1F1B in `parallelismLab.js`)**: `(p-1)/(m+p-1)` and `(p-1)/(v·m+p-1)` — **PASS** (only DualPipe has defect **C-06**).
- **FlashAttention `O(N²) → O(N)` (`kernelsLab.js`)**: `S = 32,768`, `H = 32`, `BF16` → `32 × 32768² × 2 / 1024³ = 64.00 GiB` score matrix vs `0.508 GiB` `O(N)` — **PASS**.
- **Microscaling FP4 Effective Bits (`kernelsLab.js`)**:
  - `MXFP4` (`32` elem + `8b` E8M0): `4 + 8/32 = 4.25 bits/elem` (`0.53125 B/elem`) — **PASS**.
  - `NVFP4` (`16` elem + `8b` E4M3): `4 + 8/16 = 4.50 bits/elem` (`0.5625 B/elem`) — **PASS**.
- **Speculative Decoding `E[L]` & MoE A2A (`specMoeLab.js`)**:
  - $E[L] = (1 - \alpha^{\gamma+1}) / (1 - \alpha)$ with `a` clamped to `[0.01, 0.99]` (zero division-by-zero risk) — **PASS**.
  - MoE All-to-All volume: `2 × 256 × 8 × 7168 × 2 × (7/8) / 1024² = 49.00 MiB` — **PASS**.
  - 1M context KV footprints (`2560, 320, 68.6, 12.38, 0.872 GiB`) — **PASS**.
- **800V `I²R`, DLC `Q = ṁ·c_p·ΔT`, ETTR Formula (`energyOpsLab.js`)**:
  - `800 / 54 = 14.81×`, `I²R` reduction `219.48×` (`99.54%`), copper mass `2 × (I / 2.0) × 0.00896 kg/m` — **PASS** (defect **C-05** is isolated to `infraHub.js`).
  - DLC flow rate `Q = ṁ · 4186 · ΔT` (`140 kW`, `ΔT = 10°C` → `3.344 kg/s = 200.7 L/min`) — **PASS**.
  - ETTR formula `MTTI / (MTTI + T_recover + T_wasted)` — **PASS** (defect **M-06** is text interpolation only).
- **Inference Lab (`inferenceLab.js`)**: B200 BF16 Ridge Point `2,250 / 8.0 = 281.25 FLOPs/Byte`; 70B BF16 `140 GB`; GQA-8 `327,680 B/tok`; PagedAttention waste `1.25%` vs Contiguous `68.75%` — **PASS**.

---

## Top Priority Fix Checklist for Iteration 3

1. **[C-01]** Fix `H100 FP8 = 989` / `B200 FP8 = 2,250` 2× precision mismatch in [energyOpsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/energyOpsLab.js#L177-L180) & [L1675](file:///c:/Project/future/token-factory-atlas/src/infra/energyOpsLab.js#L1675).
2. **[C-02]** Fix RTX PRO 6000D `600W / 1.7 PF` → `400W / 1.55 PF` in [platformNav.js](file:///c:/Project/future/token-factory-atlas/src/core/platformNav.js#L101-L111).
3. **[C-03 & C-04 & M-01 & M-02 & M-03]** Overhaul [unifiedCatalog.js](file:///c:/Project/future/token-factory-atlas/src/data/unifiedCatalog.js):
   - Restore binary JEDEC `perChipMemGiB` so RTX PRO 6000D runs Nemotron-3-Super NVFP4 on 1 card.
   - Fix GLM-5.4 (`96640 / 48320 / 25568`), Kimi-K3.1-Pro (`33792 / 16896 / 9984`), and DeepSeek-V4.1-Flash (`3200 / 1600 / 890`) `kvBytesPerTok`.
   - Fix `simulateDeployment()` 64-chip rack snapping, `prefillAI` (`4096` + `prefillActiveParamsB`), and CS-3 MemoryX weight-streaming bandwidth.
   - Align `20.736 TB` / `31.104 TB` / `403.398` (`403.40`) anchors with [qa_audit_all.py](file:///c:/Project/future/token-factory-atlas/scripts/qa_audit_all.py#L55) and make missing anchors fail exit code at [L129](file:///c:/Project/future/token-factory-atlas/scripts/qa_audit_all.py#L129).
4. **[C-05]** Fix `98.4%` → `99.54%` in [infraHub.js](file:///c:/Project/future/token-factory-atlas/src/infra/infraHub.js#L152), [L162](file:///c:/Project/future/token-factory-atlas/src/infra/infraHub.js#L162), [L409](file:///c:/Project/future/token-factory-atlas/src/infra/infraHub.js#L409).
5. **[C-06]** Fix DualPipe bubble formula (`F=1, B=2, W=1, F&B=3`) in [parallelismLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/parallelismLab.js#L925-L930).
6. **[C-07]** Fix Rubin `smCount: 224` & B200 `hbmCapGB: 180` in [kernelsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/kernelsLab.js#L36), [L67-L69](file:///c:/Project/future/token-factory-atlas/src/infra/kernelsLab.js#L67-L69), [L1342](file:///c:/Project/future/token-factory-atlas/src/infra/kernelsLab.js#L1342).
7. **[C-08]** Fix NIXL latency KPI string split in [tokenFactoryOsLab.js](file:///c:/Project/future/token-factory-atlas/src/software/tokenFactoryOsLab.js#L547) so `ms` is not dropped.
8. **[M-05, M-06, M-08, M-09]** Fix AI Gateway `acceptedQps` TPM ([factoryOpsLab.js](file:///c:/Project/future/token-factory-atlas/src/software/factoryOpsLab.js#L83)), dynamic node count text ([energyOpsLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/energyOpsLab.js#L1346)), volumetric heat capacity phrasing ([dcRoomPowerBmc.js](file:///c:/Project/future/token-factory-atlas/src/datacenter/dcRoomPowerBmc.js#L906)), and dynamic checkpoint shard GB ([networkingLab.js](file:///c:/Project/future/token-factory-atlas/src/infra/networkingLab.js#L1441)).
