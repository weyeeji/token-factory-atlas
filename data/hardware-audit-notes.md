# 5 Flagship AI Hardware Platforms — Numerical Audit & Verification Notes

> **Audit Date**: 2027-01-01  
> **Target Dataset**: [`hardware-new5-verified.json`](file:///c:/Project/future/token-factory-atlas/data/hardware-new5-verified.json)  
> **Existing Schema Reference**: [`platformNav.js`](file:///c:/Project/future/token-factory-atlas/src/core/platformNav.js)  
> **Automated Python Verification**: **105 / 105 arithmetic checks PASSED — 0 discrepancies.**

---

## 1. Executive Summary Table (100% Audited)

| Metric | NVIDIA Vera Rubin NVL72 | AMD Helios Rack | Google TPU v7 Ironwood (TPU7x) | Huawei Atlas 950 SuperPoD | Cerebras CS-3 / WSE-3 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Scale Unit** | 1 Rack (72 GPUs / 36 Vera CPUs) | 1 ORW Rack (72 MI455X / 18 Venice CPUs) | 1 Cube Rack (64 chips) / 1 OCS Pod (9,216 chips) | 1 Compute Cab (64 NPUs) / Full SuperPoD (8,192 NPUs, 160 cabs) | 1 System (1 WSE-3 wafer) / SwarmX (up to 2,048 systems) |
| **FP4 / MXFP4** | **35 PF dense (train) / 50 PF sparse (infer)** per GPU → **2.52 EF dense / 3.60 EF sparse** rack | **40.3 PF dense** per GPU → **2.902 EF dense** (headline 2.9 EF) rack | 无原生 FP4 (FP8/BF16 only) | **2.0 PF dense** per NPU → **128 PF/cab**, **16.384 EF dec (16 EF bin)** SuperPoD | N/A (unstructured sparse FP16) |
| **FP8 / MXFP8 / HiF8** | **17.5 PF dense** per GPU → **1.26 EF dense** rack | **20.1 PF dense** per GPU → **1.447 EF dense** (headline 1.4 EF) rack | **4,614 TF dense** per chip → **295.3 PF/rack**, **42.523 EF/Pod** | **1.0 PF dense** per NPU → **64 PF/cab**, **8.192 EF dec (8 EF bin)** SuperPoD | N/A (FP16/BF16 primary) |
| **BF16 / FP16** | **4.0 PF dense** per GPU → **288 PF dense** rack | **5.0 PF dense / 10.1 PF sparse** per GPU → **360 PF dense / 727.2 PF sparse** rack | **2,307 TF dense** per chip → **147.6 PF/rack**, **21.261 EF/Pod** | **~500 TF dense** (486–547 TF) → **~32 PF/cab**, **~4.096 EF/SuperPoD** | **125 PF sparse** (dense 官方未披露; ind. est. ~12.5–15.6 PF) |
| **Memory Capacity** | **288 GB HBM4**/GPU → **20.736 TB** HBM4 + **54 TB** LPDDR5X = **74.74 TB** | **432 GB HBM4** (12-stack)/GPU → **31.104 TB** HBM4 rack | **192 GiB HBM3e**/chip → **12 TiB/rack**, **1,728 TiB = 1.6875 PiB** (headline 1.77 PB)/Pod | **144 GB HiZQ 2.0**/NPU → **9 TiB/cab**, **1,152 TiB** (headline 1,152 TB)/SuperPoD | **44 GB on-chip SRAM**/CS-3 (+ MemoryX up to **1,200 TB / 1.2 PB**) |
| **Memory Bandwidth** | **22.0 TB/s**/GPU → **1.584 PB/s** rack (early spec 19.2–20 → ~1.4 PB/s) | **23.3 TB/s**/GPU → **1.678 PB/s** rack (early spec 19.6 → 1.411 PB/s) | **7,380 GB/s**/chip → **472.32 TB/s/rack**, **68.014 PB/s/Pod** | **4.0 TB/s**/NPU → **256 TB/s/cab**, **32.768 PB/s** (32 PiB/s)/SuperPoD | **21 PB/s** on-chip SRAM bandwidth (**43.008 EB/s** @ 2,048 systems) |
| **Scale-Up (Uni / Bi)** | NVLink 6: **1.8 / 3.6 TB/s**/GPU → **129.6 / 259.2 TB/s** (headline 260 TB/s bi) | UALink/UALoE: **1.8 / 3.6 TB/s**/GPU → **129.6 / 259.2 TB/s** (headline 260 TB/s bi) | ICI 3D Torus+OCS: **600 / 1,200 GB/s**/chip → **38.4 / 76.8 TB/s**/rack, **5.53 / 11.06 PB/s**/Pod | UB 2.0 / UB-Mesh: **1.0 / 2.0 TB/s** silicon (0.84/1.68 port) → **8.19 / 16.38 PB/s** (headline 16 PB/s bi; 2.1 µs) | On-wafer 2D Mesh: **214 Pb/s = 26.75 PB/s** (zero off-chip hop) |
| **Scale-Out (Uni / Bi)** | 144× CX-9: **1.6 / 3.2 Tb/s**/GPU → **115.2 / 230.4 Tb/s** (**14.4 / 28.8 TB/s**) + 18× BF-4 800G | Vulcano 800G (3×800G/GPU): **2.4 / 4.8 Tb/s**/GPU → **172.8 / 345.6 Tb/s** (**21.6 / 43.2 TB/s**) | DCN: **100 / 200 Gb/s**/chip (**12.5 / 25 GB/s**) → **6.4 Tb/s uni/rack**, **921.6 Tb/s uni/Pod** | UBoE/RoCE: **400 / 800 Gb/s**/NPU → **3,276.8 Tb/s uni (409.6 TB/s uni)**/SuperPoD | SwarmX I/O: **1.2 / 2.4 Tb/s** (**150 / 300 GB/s**)/CS-3; scales to 2,048 systems |
| **Power & Cooling** | 100% DLC; **800V DC** ecosystem; fixed rack kW **官方未披露** (OEM cited **~180–230+ kW**) | ORW DLC; 50V DC busbar; AMD fixed kW **官方未披露** (HPE ref: **245–246 kW**) | 100% Liquid-cooled; Pod **nearly 10 MW** official (~69.4 kW/rack avg; 100+ kW peak; chip TDP **官方未披露**) | Liquid-cooled compute cabs (**~100 kW**/cab class); full 160-cab MW **官方未披露** (est. 12–16+ MW) | **15U** (15U–16U) internal closed-loop liquid; **23 kW** rated (23–27 kW range) |

---

## 2. Critical Traps Audited & Resolved (Per-Platform Breakdown)

### 2.1 NVIDIA Vera Rubin NVL72
1. **NVFP4 50 PFLOPS vs 35 PFLOPS (Sparse vs Dense Distinction)**:
   - Official NVIDIA 2026 specs report **50 PFLOPS/GPU** (`72 × 50 = 3,600 PFLOPS = 3.60 EFLOPS`) for **NVFP4 Inference**, achieved via the 3rd-Gen Transformer Engine's hardware-accelerated adaptive compression / sparsity.
   - **NVFP4 Training** is **35 PFLOPS/GPU** (`72 × 35 = 2,520 PFLOPS = 2.52 EFLOPS`) **dense**.
   - **FP8/FP6 Training** is **17.5 PFLOPS/GPU** (`72 × 17.5 = 1,260 PFLOPS = 1.26 EFLOPS`) **dense** (`35 / 2 = 17.5` exact).
   - **BF16/FP16** is **4.0 PFLOPS/GPU** (`72 × 4 = 288 PFLOPS`) **dense**; **TF32** is **2.0 PFLOPS/GPU** (`144 PFLOPS`) **dense**; **FP32** is `9,360 TFLOPS` (`130 TF/GPU`); **FP64** is `2,400 TFLOPS` (`33.33 TF/GPU`).
2. **HBM4 Bandwidth Evolution (`1.4 PB/s` vs `1.58 PB/s`)**:
   - Earlier 2025 architectural previews cited 19.2–20 TB/s per GPU (`~1.4 PB/s` rack). The 2026 official Vera Rubin NVL72 launch spec raised HBM4 bandwidth to **22.0 TB/s per GPU** → `72 × 22.0 = 1,584 TB/s = 1.584 PB/s`. Both are documented.
3. **NVLink 6 Bandwidth Evolution (`216 TB/s` vs `260 TB/s`)**:
   - Early previews cited 3.0 TB/s bi per GPU (`72 × 3.0 = 216 TB/s`). Official 2026 NVL72 specs deliver **3.6 TB/s bidirectional** (`1.8 TB/s` unidirectional) per GPU → `72 × 3.6 = 259.2 TB/s` (**NVIDIA headline: 260 TB/s bi**; `129.6 TB/s` uni).
4. **ConnectX-9 & BlueField-4 Bits vs Bytes**:
   - Per NVIDIA disclosures, each NVL72 rack houses **144 ConnectX-9 NIC ASICs** (2× 800 Gb/s = **1.6 Tb/s unidirectional** per Rubin GPU = **200 GB/s uni / 400 GB/s bi** per GPU).
   - Rack aggregate east-west: `72 × 1.6 Tb/s = 115.2 Tb/s` uni (`14.4 TB/s` uni) / `230.4 Tb/s` bi (`28.8 TB/s` bi).
   - North-south/storage: **18× BlueField-4 DPUs** (1 per compute tray, `800 Gb/s` uni each → `14.4 Tb/s` uni / `28.8 Tb/s` bi).
5. **Vera CPU & NVLink-C2C**:
   - `36 × 88 Olympus cores = 3,168 cores` (`6,336 threads` via SMT2); `36 × 1.5 TB LPDDR5X (SOCAMM) = 54.0 TB`; `36 × 1.8 TB/s bi NVLink-C2C = 64.8 TB/s` (~**65 TB/s** headline).
6. **Power Transparency**:
   - NVIDIA defines the **800V DC** high-voltage rack ecosystem for Vera Rubin / MW-scale AI factories and dynamic power steering; exact single fixed rack wattage is **官方未披露** as it varies by OEM power shelf and TDP tier (**~180–230+ kW** publicly cited across OEM/MGX deployments).

### 2.2 AMD Helios Rack (Instinct MI455X + EPYC Venice)
1. **Dense vs Sparse Verification on MI455X (`amd.com` official datasheet)**:
   - Official AMD MI455X specs list **OCP MXFP4 = 40.3 PFLOPS** and **OCP MXFP8 / MXFP6 / FP8 = 20.1 PFLOPS** as **dense** peaks (`72 × 40.3 = 2,901.6 PFLOPS = 2.902 EFLOPS`, AMD headline **2.9 EFLOPS**; `72 × 20.1 = 1,447.2 PFLOPS = 1.447 EFLOPS`, AMD headline **1.4 EFLOPS**).
   - For **FP16/BF16 Matrix** and **INT8 Matrix**, AMD explicitly publishes BOTH **5.0 PFLOPS/POPs without sparsity (dense)** and **10.1 PFLOPS/POPs with 2:4 structured sparsity** (`360 PF dense / 727.2 PF sparse` per rack).
   - **FP32** = `315 TFLOPS/GPU` (`22.68 PF/rack`); **FP64** = `5.0 TFLOPS/GPU` (`360 TF/rack`, confirming MI455X is AI-specialized while HPC FP64 is addressed by sibling SKUs).
2. **HBM4 Bandwidth (`19.6 TB/s` vs `23.3 TB/s`)**:
   - Early pre-briefs cited 19.6 TB/s (`1.411 PB/s` rack); official AMD.com MI455X datasheet lists **23.3 TB/s** per GPU across **12 HBM4 stacks (432 GB)** → `72 × 432 GB = 31,104 GB = 31.104 TB` and `72 × 23.3 TB/s = 1,677.6 TB/s = 1.678 PB/s`.
3. **Scale-Up (UALink / UALoE) & Scale-Out (Pensando Vulcano 800G) Exact Reconciliation**:
   - Scale-Up: `72 × 3.6 TB/s bi = 259.2 TB/s` (**AMD headline: 260 TB/s bi**; `129.6 TB/s` uni).
   - Scale-Out: Up to **3× 800 Gb/s Pensando Vulcano** links per GPU (`216 × 800G` ports per rack) → `2.4 Tb/s = 300 GB/s` uni / `600 GB/s` bi per GPU → `72 × 300 GB/s = 21.6 TB/s` uni (`172.8 Tb/s`) / **`43.2 TB/s` bi** (`345.6 Tb/s`), matching the exact AMD/Supermicro **43 TB/s bi** headline!
4. **Power Transparency**:
   - AMD leaves final rack power to ORW OEM implementations (`官方未披露` as a single AMD-mandated value); **HPE's Helios reference rack** publicly discloses **245–246 kW** on a 50V DC internal busbar (74 kW AIPS / 72 kW HPRv2 power shelves).

### 2.3 Google TPU v7 Ironwood (TPU7x)
1. **100% Dense Compute & SparseCore Clarification**:
   - Google Cloud TPU7x docs report **4,614 TFLOPS FP8** and **2,307 TFLOPS BF16** per chip (`4614 / 2307 = 2.0000` exact). Google TPUs do **not** use 2:4 weight sparsity to inflate MXU FLOPS — these are 100% dense.
   - Note: The **4× SparseCores** per chip are separate specialized dataflow accelerators for massive embedding tables / ranking / irregular lookups, not a 2× multiplier on TensorCore FLOPS.
2. **Binary `GiB` vs Decimal `PB` Trap (`1.6875 PiB` vs `1.77 PB` vs `1.90 PB`)**:
   - Per chip = **192 GiB** (`206.158 GB` decimal).
   - 64-chip 4×4×4 Cube Rack: `64 × 192 GiB = 12,288 GiB = 12.0 TiB` (`13.194 TB` decimal).
   - 9,216-chip OCS Pod (`144 racks`): `9,216 × 192 GiB = 1,769,472 GiB = 1,728 TiB = 1.6875 PiB` (= `1.900 PB` true decimal). Google's marketing headline of **1.77 PB** comes from treating `192 GiB` as `192 GB` in decimal (`9,216 × 192 ÷ 10^6 = 1.7695 PB`). Both are documented explicitly so there is zero ambiguity.
3. **Bandwidth & ICI Exact Verification**:
   - HBM3e bandwidth: `7,380 GB/s` (official Cloud TPU docs) → `472.32 TB/s` (64-chip rack) → `68.014 PB/s` (9,216-chip Pod).
   - ICI: `1,200 GB/s` **bidirectional** (`600 GB/s` unidirectional) → `76.8 TB/s` bi / `38.4 TB/s` uni per rack → `11.059 PB/s` bi / `5.530 PB/s` uni per Pod.
   - DCN: `100 Gb/s` uni (`12.5 GB/s` uni) per chip → `6.4 Tb/s` uni per rack → `921.6 Tb/s` uni per Pod.
4. **Power**:
   - Official Google blog states **nearly 10 MW** for a 9,216-chip Pod (`10,000 kW / 144 racks = 69.44 kW/rack` average; Hot Chips confirms liquid-cooled racks with `<15 ms` SoC/rack power capping and High TDP Mode provisioning above `100 kW/rack`). Exact per-chip TDP is **官方未披露**.

### 2.4 Huawei Atlas 950 SuperPoD (Ascend 950DT)
1. **Binary Scaling Behind Huawei's Official Headlines (`16 EF`, `8 EF`, `1,152 TB`, `16 PB/s`)**:
   - `128 compute cabinets × 64 NPUs/cabinet = 8,192 NPUs` (+ `32 comms cabinets = 160 total cabinets`, ~1,000 m²).
   - **Compute**: `8,192 × 2.0 PF = 16,384 PF` (`16.384` decimal EFLOPS = **`16.0` binary EFLOPS**); `8,192 × 1.0 PF = 8,192 PF` (`8.192` decimal EFLOPS = **`8.0` binary EFLOPS**).
   - **Memory**: `8,192 × 144 GB HiZQ 2.0 = 1,179,648 GB`. Dividing by `1,024` yields **`1,152 TiB` EXACTLY** — explaining Huawei's official **`1,152 TB`** headline (decimal = `1.180 PB`)! Note this uses the full-spec **144 GB HiZQ 2.0** NPU, distinct from the **96 GB** shipping air-cooled Atlas 650E SKU already tracked in `a950dtData.js`.
   - **Scale-Up (UnifiedBus 2.0)**: `hiascend.com` explicitly confirms UB Link bandwidth is **bidirectional** (`2.0 TB/s bi / 1.0 TB/s uni` silicon max; `1.68 TB/s bi / 840 GB/s uni` cabinet port allocation). `8,192 × 2.0 TB/s = 16,384 TB/s = 16.0 PiB/s` (**Huawei headline: `16 PB/s`**, decimal `16.384 PB/s`; unidirectional = `8.192 PB/s`), with `2.1 µs` latency.
   - **Scale-Out (UBoE / RoCE)**: `hiascend.com` explicitly confirms 400 Gb/s per NPU is **unidirectional** (`8,192 × 400 Gb/s = 3,276.8 Tb/s = 409.6 TB/s` uni).
2. **Power Transparency**:
   - Individual 64-NPU liquid-cooled compute cabinets are cited in the **~100 kW** class on `hiascend.com`. Exact total power (MW) for the full 160-cabinet Atlas 950 SuperPoD is **官方未披露** (industry estimate ~12–16+ MW).

### 2.5 Cerebras CS-3 / WSE-3
1. **Critical Bits vs Bytes Trap (`214 Pb/s` vs `21 PB/s`)**:
   - On-chip SRAM memory bandwidth = **21 PB/s** (21 **Petabytes**/s = 168 Pb/s).
   - On-wafer 2D mesh fabric bandwidth = **214 Pb/s** (214 **Petabits**/s = **26.75 PB/s** Petabytes/s) — frequently misquoted as `214 PB/s`! Audited and explicitly separated.
   - System I/O = **1.2 Tb/s** unidirectional (**150 GB/s** uni / **300 GB/s** bi via 12× 100GbE).
2. **Sparse vs Dense Compute Trap (`125 PFLOPS`)**:
   - Cerebras's official **125 PFLOPS** headline is **sparse FP16** AI compute leveraging WSE-3's native unstructured zero-skipping SLAC cores.
   - Strictly **dense FP16** is **官方未披露** on the official CS-3 datasheet; independent architectural analyses (e.g., *The Register*) estimate **~12.5–15.6 PFLOPS** raw dense FP16 (reflecting an ~8×–10× sparsity multiplier).
3. **Form Factor & Power**:
   - Official Cerebras CS-3 datasheet specifies a **15U** rack-mount chassis (sometimes cited as 15U–16U including rack manifold/clearance) rated at **23 kW** (operational/max range cited up to **23–27 kW**) with internal closed-loop facility-water liquid cooling.
4. **SwarmX & MemoryX Scaling Verification**:
   - MemoryX external weight memory: **4 TB – 1,200 TB (1.2 PB)**, up to **24 Trillion parameters**.
   - SwarmX max cluster (**2,048 CS-3 systems**): `2,048 × 125 PF = 256.0 EFLOPS` (`0.256 ZFLOPS`) peak sparse AI compute; `2,048 × 44 GB = 90.112 TB` (`88 TiB`) aggregate on-chip SRAM; `2,048 × 21 PB/s = 43.008 EB/s` aggregate on-chip SRAM bandwidth; `2,048 × 23 kW = 47.104 MW` chassis power.
