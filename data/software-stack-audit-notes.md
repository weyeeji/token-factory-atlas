# AI Token Factory Full Software & Operations Stack — Audit & Verification Notes

> **Audit Date**: 2027-01-01  
> **Target Dataset**: [`software-stack-verified.json`](file:///c:/Project/future/token-factory-atlas/data/software-stack-verified.json)  
> **Scope**: Low-Level GPU/NPU Kernels (CUDA/Blackwell & CANN/Da Vinci) → Distributed KV/Inference OS (NVIDIA Dynamo, Mooncake, LMCache) → Cluster Scheduling, AI Gateway, Observability & DCIM Facility Standards.

---

## 1. Executive Summary Table (6 Audited Domains)

| Domain | Verified Core Stack | Key Audited Numbers / Specs | Critical Audit Caveats Resolved |
| :--- | :--- | :--- | :--- |
| **1. NVIDIA Dynamo** (`ai-dynamo/dynamo`) | Rust core + Python SDK; `etcd` + `NATS`; Smart Router + Planner + Disaggregated P/D + **NIXL** + **KVBM** (G1–G4); vLLM / SGLang / TRT-LLM | NIXL IB NDR 4K KV: `<1 ms`; RoCE/UCX: `1–3 ms`; NVMe GDS: `2–10 ms`. GTC '25: up to `30×` (composite); GTC '26: up to `7×` (same-rack GB200 NVL72 DeepSeek-R1 P/D+EP vs monolithic); `~2×` & `40–60%` P95 TTFT drop on Llama 3.1 70B | **Zero hallucinated multipliers**: explicitly separated GTC '25's `30×` (Blackwell + FP4 + wide EP + Dynamo vs prior-gen baseline) from same-hardware Dynamo P/D gains (`2×–7×`). |
| **2. Mooncake** (`kvcache-ai/Mooncake`) | **Conductor** + **Transfer Engine** (multi-NIC RDMA/NVLink/TCP/NVMe-oF) + **Mooncake Store** (cluster CPU DRAM/SSD pool) + **CPP** + **Early Rejection** | **FAST '25 Erik Riedel Best Paper** (Moonshot AI Kimi & Tsinghua): up to **`525%`** simulated long-context throughput gain; **`75%`** more requests handled in Kimi production | Clearly separated simulated trace-driven gain (`525%`) from live Kimi production workload gain (`75%`). |
| **3. LMCache** (`LMCache/LMCache`) | 4-tier KV hierarchy: **L1 HBM → L2 CPU DRAM → L3 NVMe (GDS) → L4 Remote** (Redis/Valkey/3FS/S3/InfiniStore/Mooncake/WEKA); **CacheGen** + **CacheBlend** | **CacheGen** (SIGCOMM '24): layer-wise quant + entropy coding; **CacheBlend** (EuroSys '25 Best Paper): non-prefix RAG KV reuse via selective **`~15%`** token recomputation | Clarified that CacheBlend solves non-prefix RAG reuse (unlike standard prefix-only RadixAttention) and integrates with vLLM, SGLang, and NVIDIA Dynamo via NIXL. |
| **4. NVIDIA CUDA / Blackwell** | Python (PyTorch/Triton/TileLang/CuTe DSL) → PTX → `ptxas` → SASS; CUTLASS 3.x/4.x, cuBLASLt, cuDNN, FlashInfer; NCCL 2.24–2.26+, NVSHMEM, IBGDA, DeepEP | Hopper `WGMMA`: 4 warps = `128 threads`, `228 KB` SMEM, `0` TMEM. Blackwell `tcgen05`/`UMMA`: single-thread issue (`cta_group::1/2`), **`228 KB` SMEM + `256 KiB` TMEM** (`128 × 512 × 4B = 262,144 B`), TMA 2.0. NCCL `LL`=`50.0%` (`4/8B`), `LL128`=`93.75%` (`120/128B`), `Simple`=`100%` | Verified exact TMEM geometry (`128 lanes × 512 cols × 32-bit`, allocated in 32-column steps) and confirmed **NVLS SHARP requires Simple protocol** (incompatible with inline LL/LL128 flags). |
| **5. Huawei CANN & Da Vinci** | Driver/Firmware → **AscendCL** → **GE** / `torch_npu` / MindSpore → `aclnn` / AOE / BiSheng / **AscendC** → **HCCL** (Ring/HD/NHR/NB/UB-Mesh) → **MindIE** / `vllm-ascend` | Cube: `16×16×16` (`4,096` FP16/BF16 MACs = `8,192` FLOPs/cycle); INT8: `16×32×16` (`8,192` MACs/cycle). 910B/910C decoupled CV: **`1 AIC : 2 AIV`**. 950DT: Da Vinci v3 **SIMD + SIMT** (`2 PF` MXFP4 / `1 PF` FP8·HiF8) | **Fixed classic MTE1/MTE2 web error**: verified against official Huawei AscendC docs that **`MTE2`** is `GM → L1/L0/UB`, **`MTE1`** is `L1 → L0A/L0B`, **`MTE3`** is `UB → GM`, and **`Fixpipe`** drains `L0C → GM/L1`. Marked 950DT internal SRAM sizes as `官方未披露`. |
| **6. Ops, Scheduling & DCIM** | K8s + **Kueue** + **Volcano** / **NVIDIA KAI** + **HAMi** + **Slurm**; Tidal Hybrid; Envoy AI Gateway / GIE `llm-d`; DCGM + `npu-exporter` + OTel; ASHRAE TC 9.9 & NFPA 2001 | ASHRAE air: **`18–27°C`**, RH `≤ 60%`; FWS: `W17–W45/W+`. Floor load: **`1,200–2,000+ kg/m²`** (GB300 NVL72 `~1,360 kg` / `3,000 lbs` ≈ `2,125 kg/m²` local). IG-541: `52% N₂ / 40% Ar / 8% CO₂` (`GWP=0`); FK-5-1-12 (`GWP≈1`); HFC-227ea (`GWP≈3,220`) | Noted **3M discontinued Novec 1230** production at end of 2025 (generic FK-5-1-12 remains supplied) and HFC-227ea/FM-200 phase-down under Kigali/AIM Act. Verified exact Prompt Cache discounts (Anthropic 90% read + 1.25×/2× write; OpenAI 50–90%; DeepSeek 90%). |

---

## 2. High-Severity Technical Traps Audited & Caught

### 2.1 Huawei Da Vinci MTE1 vs MTE2 Direction Trap (RESOLVED)
Many third-party blog summaries erroneously invert `MTE1` and `MTE2`. Cross-referencing official **Huawei CANN AscendC documentation (`hiascend.com`)** confirms the exact hardware pipelines:
- **Vector Pipeline**: `GM` $\xrightarrow{\text{MTE2}}$ `UB` $\rightarrow$ `[Vector Unit]` $\rightarrow$ `UB` $\xrightarrow{\text{MTE3}}$ `GM`
- **Cube Pipeline (Decoupled 910B/910C+)**: `GM` $\xrightarrow{\text{MTE2}}$ `L1` $\xrightarrow{\text{MTE1}}$ `L0A/L0B` $\rightarrow$ `[Cube Unit]` $\rightarrow$ `L0C` $\xrightarrow{\text{Fixpipe}}$ `GM / L1`
- **`MTE1`**: Moves data from **L1 → L0A/L0B** (and `L1 → BT` BiasTable; `L1 → UB` only on legacy coupled cores).
- **`MTE2`**: Moves data from **GM (HBM/DDR) → L1, L0A/L0B, or UB** (optimized for 512-byte cache-line / fractal transfers).
- **`MTE3`**: Writes Vector outputs from **UB → GM**.
- **`Fixpipe`**: Drains Cube accumulators from **L0C → GM or L1** with hardware on-the-fly quantization/dequantization, ReLU, and dtype conversion.
- **Decoupled CV Ratio**: Ascend 910B and 910C physically decouple Cube and Vector into **`1 AIC : 2 AIV`** with independent Scalar units, allowing Cube GEMMs to overlap with Vector Softmax/LayerNorm/activations.

### 2.2 NVIDIA Blackwell TMEM & `tcgen05` Exact Geometry (VERIFIED)
- **Hopper (`sm_90a`)**: `WGMMA` (`wgmma.mma_async`) is warpgroup-issued (`4 warps × 32 threads = 128 threads`) and writes accumulators into the **SM Register File (RMEM)**, causing severe register pressure on large FlashAttention/GEMM tiles. Max SMEM = **228 KB/SM**; TMEM = **0**.
- **Blackwell (`sm_100a` / `sm_103`)**: 5th-Gen Tensor Cores (`tcgen05` / `UMMA`) allow **single-thread asynchronous issue** and **`cta_group::2`** 2-SM cooperative pair execution across adjacent CTAs in a cluster. Accumulators reside in a brand-new dedicated **256 KiB TMEM per SM** (`128 lanes × 512 columns × 4 bytes = 262,144 bytes = 256 KiB`, allocated in 32-column increments via `tcgen05.alloc`), **in addition to** up to **228 KB SMEM/SM** (`227 KB` usable when reserved).

### 2.3 NCCL Protocol Bit-Level Efficiency & NVLS Constraint (VERIFIED)
- **`LL`**: `4 B data + 4 B flag = 8 B` atomic slot → exact peak payload efficiency = **`50.0%`**.
- **`LL128`**: `120 B data + 8 B flag = 128 B` atomic cache-line store → exact peak payload efficiency = **`93.75%`** (commonly cited as ~94–95%).
- **`Simple`**: `100%` data payload with separate barrier/counter sync; **mandatory for NVLS (NVLink SHARP)** because NVSwitch in-network reduction ALUs operate on raw tensor payloads, not inline flag words.

### 2.4 NVIDIA Dynamo Multiplier Hygiene (VERIFIED)
- **GTC 2025 "up to 30×"**: Explicitly attributed to **platform-level generational scaling** (GB200 NVL72 + NVFP4 + wide EP + Dynamo disaggregated serving on DeepSeek-R1 vs older Hopper monolithic setups).
- **Same-hardware Dynamo disaggregated gains**: Up to **`7×`** throughput on GB200 NVL72 DeepSeek-R1 (combining wide EP + P/D disaggregation vs monolithic serving in GTC 2026 / InferenceX evaluations) and **`~2×`** throughput with **`40%–60%`** P95 TTFT reduction on high-concurrency Llama 3.1 70B multi-node clusters.

### 2.5 DCIM Regulatory & Structural Precision (VERIFIED)
- **GB300 NVL72 Weight & Floor Loading**: `~1,360 kg` (`~3,000 lbs`) over `~0.64 m²` yields `~2,125 kg/m²` localized static load (`20.8–24 kN/m²` at casters/feet), far exceeding legacy `500–800 kg/m²` air-cooled raised floors and requiring **`1,200–2,000+ kg/m²`** reinforced floors or slab-on-grade construction.
- **Clean-Agent Fire Suppression (NFPA 2001)**: Never use water sprinklers on live AI racks. **IG-541** (`52% N₂ + 40% Ar + 8% CO₂ = 100%`, ODP=0, GWP=0) is PFAS-free and zero-GWP. **FK-5-1-12** (`GWP ≈ 1`) remains widely available from generic manufacturers even though **3M exited Novec 1230 manufacturing at the end of 2025**. **HFC-227ea (FM-200)** (`GWP ≈ 3,220`) is phasing down globally under Kigali/AIM Act regulations.

---

## 3. Explicit Vendor-Undisclosed Items (`官方未披露`)
1. **Ascend 950PR / 950DT Internal Microarchitectural Buffer Sizes**: Exact byte capacities of L1, L0A/L0B/L0C, UB, and SIMT wavefront/warp width on Da Vinci v3 (Ascend 950 series) are **`官方未披露`** as of HC 2025–2026 public documentation.
2. **Exact Proprietary cuBLASLt / cuDNN Internal Kernel Heuristics**: Closed-source autotuning tables and internal SASS instruction schedules are vendor-private.
3. **Exact Single Global PUE/WUE Mandate**: PUE (`Total Facility / IT Power`) and WUE (`Annual Water Liters / IT kWh`) depend on local climate, wet-bulb temperature, and ASHRAE W-class selection (`W17–W45`); typical modern liquid AI factories target `PUE 1.08–1.20`.
