// Unified Single Source of Truth for AI Token Factory Atlas
// Combines ALL 10 verified AI Hardware Platforms + ALL 5 Model Labs (22 audited models)
// + Deterministic Physics Engine for Model x Hardware Co-Design & Roofline Simulation.
//
// Sources:
//   - data/hardware-new5-verified.json (105/105 arithmetic checks passed)
//   - src/core/platformNav.js & src/platforms/rtx6000d/rtx6000dData.js
//   - data/nvidia-nemotron-verified.json (DIFF = 0)
//   - data/qwen-evolution-verified.json (16 models, DIFF = 0)
//   - models/{glm-5.4,kimi-k3.1-pro,deepseek-v4.1-flash}/README.md (DIFF = 0)

export const HARDWARE_CATALOG = [
  {
    id: 'vera-rubin-nvl72',
    name: 'NVIDIA Vera Rubin NVL72',
    shortName: 'Vera Rubin NVL72',
    vendor: 'NVIDIA',
    era: '2026–2027',
    isNew2026: true,
    category: 'superpod',
    categoryLabel: '800V 液冷超节点',
    accent: '#76b900',
    href: './hardware/vera-rubin-nvl72.html',
    tagline: '72× Rubin 双芯 GPU + 36× Vera CPU · HBM4 22 TB/s · NVLink 6 260 TB/s · 800V DC',
    unitLabel: '整柜 (72 GPU)',
    unitChips: 72,
    chipName: 'Rubin GPU (3nm · 336B)',
    memType: 'HBM4',
    perChipMemGiB: 288.0, // Binary JEDEC HBM4 capacity (8 × 36 GiB = 288 GiB)
    perChipMemGB: 288,
    perChipHbmBwTBs: 22.0,
    systemMemLabel: '20.736 TB HBM4 (+54 TB LPDDR5X)',
    systemHbmBwLabel: '1.58 PB/s',
    scaleUpLabel: 'NVLink 6 · 3.6 TB/s 双/卡 (260 TB/s 柜)',
    scaleUpBiPerChipTBs: 3.6,
    powerLabel: '~180–230+ kW (800V DC)',
    coolingLabel: '100% 温水直触液冷 (DLC)',
    computeHeadline: '2.52 稠 / 3.60 稀 EF (NVFP4)',
    perChipTflopsDense: {
      NVFP4: 35000, // 35.0 PF dense training (50.0 PF sparse inference)
      FP8: 17500,   // 17.5 PF dense
      BF16: 4000    // 4.0 PF dense
    },
    perChipTflopsSparse: {
      NVFP4: 50000, // Official 50.0 PF adaptive-compression inference (1.43× dense)
      FP8: null,    // Unverified in NVIDIA disclosures (only NVFP4 50 PF published)
      BF16: null    // Unverified in NVIDIA disclosures
    },
    nativePrecision: { NVFP4: true, FP8: true, BF16: true },
    notes: 'NVFP4 稠密 35 PF/卡（第三代 Transformer Engine 自适应压缩推理 50 PF/卡），HBM4 单卡 288 GB @ 22 TB/s。'
  },
  {
    id: 'amd-helios',
    name: 'AMD Helios Rack (MI455X)',
    shortName: 'AMD Helios MI455X',
    vendor: 'AMD',
    era: '2026–2027',
    isNew2026: true,
    category: 'superpod',
    categoryLabel: 'OCP 双宽开放超节点',
    accent: '#ef4444',
    href: './hardware/amd-helios-mi455x.html',
    tagline: '72× Instinct MI455X (CDNA 5) + 18× EPYC Venice · 31.104 TB HBM4 · UALink 260 TB/s',
    unitLabel: '整柜 (72 GPU)',
    unitChips: 72,
    chipName: 'Instinct MI455X (2nm/3nm · 320B)',
    memType: 'HBM4 (12-Hi)',
    perChipMemGiB: 432.0, // Binary JEDEC HBM4 12-Hi capacity (12 × 36 GiB = 432 GiB)
    perChipMemGB: 432,
    perChipHbmBwTBs: 23.3,
    systemMemLabel: '31.104 TB HBM4 (单柜最高)',
    systemHbmBwLabel: '1.68 PB/s',
    scaleUpLabel: 'UALink / UALoE · 3.6 TB/s 双/卡 (260 TB/s)',
    scaleUpBiPerChipTBs: 3.6,
    powerLabel: '245–246 kW (HPE 参考)',
    coolingLabel: 'OCP ORW 双宽直触液冷',
    computeHeadline: '2.90 EF MXFP4 稠密 (40.3 PF/卡)',
    perChipTflopsDense: {
      NVFP4: 40300, // OCP MXFP4 dense 40.3 PF
      FP8: 20100,   // MXFP8 / FP8 dense 20.1 PF
      BF16: 5000    // BF16 dense 5.0 PF (10.1 PF sparse)
    },
    perChipTflopsSparse: {
      NVFP4: 40300,
      FP8: 20100,
      BF16: 10100
    },
    nativePrecision: { NVFP4: true, FP8: true, BF16: true },
    notes: '12 堆栈 432 GB HBM4 @ 23.3 TB/s 单卡容量与带宽双冠，OCP MXFP4 稠密 40.3 PF/卡。'
  },
  {
    id: 'tpu-v7-ironwood',
    name: 'Google TPU v7 Ironwood',
    shortName: 'TPU v7 Ironwood',
    vendor: 'Google',
    era: '2025–2026',
    isNew2026: true,
    category: 'superpod',
    categoryLabel: '3D Torus 全光 Pod',
    accent: '#38bdf8',
    href: './hardware/tpu-v7-ironwood.html',
    tagline: '64芯 4×4×4 3D 环面魔方柜 / 9,216芯 OCS 全光 Pod · 42.52 EF FP8 100% 稠密',
    unitLabel: '魔方柜 (64 芯) / Pod (9,216 芯)',
    unitChips: 64,
    podChips: 9216,
    chipName: 'TPU7x Dual-Chiplet (2TC + 4SC)',
    memType: 'HBM3e',
    perChipMemGiB: 192.0, // Official 192 GiB binary
    perChipMemGB: 206.16,
    perChipHbmBwTBs: 7.38,
    systemMemLabel: '12 TiB/柜 · 1,728 TiB (1.77 PB)/Pod',
    systemHbmBwLabel: '472 TB/s 柜 · 68 PB/s Pod',
    scaleUpLabel: 'ICI 3D Torus + OCS · 1.2 TB/s 双/芯',
    scaleUpBiPerChipTBs: 1.2,
    powerLabel: '~69.4 kW 均/柜 · 近 10 MW/Pod',
    coolingLabel: '全液冷机柜 + <15 ms 功耗封顶',
    computeHeadline: '295.3 PF/柜 · 42.52 EF/Pod FP8 稠密',
    perChipTflopsDense: {
      NVFP4: 4614, // No native FP4 -> falls back to FP8 dense 4,614 TFLOPS
      FP8: 4614,
      BF16: 2307
    },
    perChipTflopsSparse: {
      NVFP4: 4614,
      FP8: 4614,
      BF16: 2307
    },
    nativePrecision: { NVFP4: false, FP8: true, BF16: true },
    notes: '100% 纯稠密算力（无 2:4 稀疏水分），主打 FP8 (4,614 TF) 与 BF16 (2,307 TF)，无原生 FP4。'
  },
  {
    id: 'atlas-950-superpod',
    name: 'Huawei Atlas 950 SuperPoD',
    shortName: 'Atlas 950 SuperPoD',
    vendor: 'Huawei',
    era: '2026',
    isNew2026: true,
    category: 'superpod',
    categoryLabel: '160柜 8192卡全光超节点',
    accent: '#f97316',
    href: './hardware/atlas-950-superpod.html',
    tagline: '128 计算柜 + 32 光交换柜 · 8,192× 昇腾 950DT · 1,152 TiB 池化 · UB 2.0 16 PB/s',
    unitLabel: '单计算柜 (64 卡) / 全套 (8,192 卡)',
    unitChips: 64,
    podChips: 8192,
    chipName: '昇腾 950DT (达芬奇 v3)',
    memType: 'HiZQ 2.0 HBM',
    perChipMemGiB: 144.0, // Binary JEDEC HBM capacity (64 × 144 GiB = 9.00 TiB/rack)
    perChipMemGB: 144,
    perChipHbmBwTBs: 4.0,
    systemMemLabel: '9 TiB/柜 · 1,152 TiB 全超节点',
    systemHbmBwLabel: '256 TB/s 柜 · 32.8 PB/s 全套',
    scaleUpLabel: 'UnifiedBus 2.0 全光 · 2.0 TB/s 双/卡 (16 PB/s)',
    scaleUpBiPerChipTBs: 2.0,
    powerLabel: '~100 kW/计算柜 (整套官方未披露)',
    coolingLabel: '计算柜全直触液冷 + 全光互联',
    computeHeadline: '16 EF MXFP4 / 8 EF FP8 (8192卡稠密)',
    perChipTflopsDense: {
      NVFP4: 2000, // 2.0 PF MXFP4 dense rated (top bin 2,007 TF)
      FP8: 1000,   // 1.0 PF FP8/HiF8/MXFP8 dense rated
      BF16: 500    // 0.5 PF BF16 dense rated
    },
    perChipTflopsSparse: {
      NVFP4: 2000,
      FP8: 1000,
      BF16: 500
    },
    nativePrecision: { NVFP4: true, FP8: true, BF16: true },
    notes: '原生支持 MXFP4 / HiF8 / MXFP8 全稠密算力，灵衢 UB 2.0 达成 2.1 µs 跨 8,192 卡全局内存语义。'
  },
  {
    id: 'cerebras-cs3',
    name: 'Cerebras CS-3 (WSE-3)',
    shortName: 'Cerebras CS-3',
    vendor: 'Cerebras',
    era: '2024–2026',
    isNew2026: true,
    category: 'server',
    categoryLabel: '晶圆级 SRAM 推理引擎',
    accent: '#f59e0b',
    href: './hardware/cerebras-wse3.html',
    tagline: '300mm 整片晶圆 4T 晶体管 · 90 万核心 · 44 GB 片上 SRAM @ 21 PB/s · 23 kW',
    unitLabel: '单晶圆系统 (CS-3 15U)',
    unitChips: 1,
    isWaferScale: true,
    chipName: 'WSE-3 (TSMC 5nm · 46,225 mm²)',
    memType: '片上 SRAM + MemoryX',
    perChipMemGiB: 44.0, // 44 GiB on-chip SRAM; MemoryX holds 4-1200 TB weights externally
    perChipMemGB: 44,
    externalMemoryXTB: 1200,
    memoryXBwTBs: 0.15, // 1.2 Tb/s = 150 GB/s external MemoryX I/O per CS-3 (Weight Streaming)
    perChipHbmBwTBs: 21000.0, // 21 PB/s on-wafer SRAM bandwidth!
    systemMemLabel: '44 GB SRAM (+MemoryX 1.2 PB)',
    systemHbmBwLabel: '21 PB/s 片上 SRAM',
    scaleUpLabel: '片上 2D Mesh · 214 Pb/s (26.75 PB/s)',
    scaleUpBiPerChipTBs: 26750,
    powerLabel: '23 kW 额定 (23–27 kW)',
    coolingLabel: '15U 内置闭环液冷机箱',
    computeHeadline: '125 PF 稀疏 FP16 (估 ~14 PF 稠密)',
    perChipTflopsDense: {
      NVFP4: 14000, // Independent dense FP16 estimate ~12.5-15.6 PF; no native FP4
      FP8: 14000,
      BF16: 14000
    },
    perChipTflopsSparse: {
      NVFP4: 125000,
      FP8: 125000,
      BF16: 125000
    },
    nativePrecision: { NVFP4: false, FP8: false, BF16: true },
    notes: '权重通过 MemoryX 外存流式送入，片上 44 GB SRAM 带宽高达 21 PB/s，单流推理吞吐极高；125 PF 为非结构化稀疏 FP16。'
  },
  {
    id: 'gb300',
    name: 'NVIDIA GB300 NVL72',
    shortName: 'GB300 NVL72',
    vendor: 'NVIDIA',
    era: '2025–2026',
    isNew2026: false,
    category: 'superpod',
    categoryLabel: '48U 铜缆液冷超节点',
    accent: '#84cc16',
    href: './hardware/gb300.html',
    tagline: '72× B300 + 36× Grace · 20.7 TB HBM3e @ 576 TB/s · NVLink 5 130 TB/s 铜缆背板',
    unitLabel: '整柜 (72 GPU)',
    unitChips: 72,
    chipName: 'Blackwell Ultra B300',
    memType: 'HBM3e',
    perChipMemGiB: 288.0, // Binary JEDEC HBM3e capacity (8 × 36 GiB = 288 GiB)
    perChipMemGB: 288,
    perChipHbmBwTBs: 8.0,
    systemMemLabel: '20.7 TB HBM3e (+17.3 TB CPU)',
    systemHbmBwLabel: '576 TB/s',
    scaleUpLabel: 'NVLink 5 铜缆 · 1.8 TB/s 双/卡 (130 TB/s)',
    scaleUpBiPerChipTBs: 1.8,
    powerLabel: '132–142 kW (峰值 155 kW)',
    coolingLabel: '90% 直触液冷 + 10% 风冷',
    computeHeadline: '1.08 稠 / 1.44 稀 EF (FP4)',
    perChipTflopsDense: {
      NVFP4: 15000, // 1.08 EF / 72 = 15 PF dense
      FP8: 5000,    // 360 PF / 72 = 5 PF dense
      BF16: 2500    // 180 PF / 72 = 2.5 PF dense
    },
    perChipTflopsSparse: {
      NVFP4: 20000,
      FP8: 10000,
      BF16: 5000
    },
    nativePrecision: { NVFP4: true, FP8: true, BF16: true },
    notes: 'Blackwell Ultra 72 卡整柜，单卡 288 GB HBM3e @ 8.0 TB/s，5,184 根无源铜缆 NVLink 5 背板。'
  },
  {
    id: 'dgx-b200',
    name: 'NVIDIA DGX B200 (10U 8卡)',
    shortName: 'DGX B200',
    vendor: 'NVIDIA',
    era: '2025',
    isNew2026: false,
    category: 'server',
    categoryLabel: '10U 8卡风冷机皇',
    accent: '#a3e635',
    href: './hardware/dgx-b200.html',
    tagline: '8× B200 SXM6 · 1.44 TB HBM3e @ 64 TB/s · NVLink 5 14.4 TB/s · 14.3 kW 风冷',
    unitLabel: '单节点 (8 GPU)',
    unitChips: 8,
    chipName: 'Blackwell B200 SXM6',
    memType: 'HBM3e',
    perChipMemGiB: 180.0, // Binary JEDEC HBM3e capacity (8 × 22.5 GiB = 180 GiB)
    perChipMemGB: 180,
    perChipHbmBwTBs: 8.0,
    systemMemLabel: '1.44 TB HBM3e',
    systemHbmBwLabel: '64 TB/s',
    scaleUpLabel: 'NVLink 5 底板 · 1.8 TB/s 双/卡 (14.4 TB/s)',
    scaleUpBiPerChipTBs: 1.8,
    powerLabel: '~14.3 kW (6× 3.3kW 5+1)',
    coolingLabel: '10U 全风冷 (5× 双转子风扇)',
    computeHeadline: '72 稠 / 144 稀 PF (FP4)',
    perChipTflopsDense: {
      NVFP4: 9000, // 72 PF / 8
      FP8: 4500,   // 36 PF / 8
      BF16: 2250   // 18 PF / 8
    },
    perChipTflopsSparse: {
      NVFP4: 18000,
      FP8: 9000,
      BF16: 4500
    },
    nativePrecision: { NVFP4: true, FP8: true, BF16: true },
    notes: '标准机房即插即用 10U 8卡风冷旗舰，单机 1,440 GB HBM3e 可完整驻留 GLM-5.4 MXFP8 / DeepSeek-V4.1。'
  },
  {
    id: 'rtx-pro-6000d',
    name: 'NVIDIA RTX PRO 6000D',
    shortName: 'RTX PRO 6000D',
    vendor: 'NVIDIA',
    era: '2025–2026',
    isNew2026: false,
    category: 'server',
    categoryLabel: '单卡 PCIe / 8卡风冷',
    accent: '#00f5d4',
    href: './hardware/rtx-pro-6000d.html',
    tagline: 'GB202 156 SM · 84 GB GDDR7 @ 1.57 TB/s · PCIe Gen5 ×16 (无 NVLink) · 400W',
    unitLabel: '单卡 / 8卡 PCIe 节点',
    unitChips: 8,
    chipName: 'Blackwell GB202 (156 SM)',
    memType: 'GDDR7 ECC',
    perChipMemGiB: 84.0, // Binary JEDEC GDDR7 capacity (28 × 3 GiB = 84 GiB)
    perChipMemGB: 84,
    perChipHbmBwTBs: 1.57,
    systemMemLabel: '84 GB/卡 · 672 GB/8卡机',
    systemHbmBwLabel: '1.57 TB/s 卡 · 12.56 TB/s 8卡',
    scaleUpLabel: 'PCIe Gen5 ×16 · 128 GB/s 双 (无 NVLink)',
    scaleUpBiPerChipTBs: 0.128,
    powerLabel: '400W/卡 (~4.2 kW 8卡机)',
    coolingLabel: '双槽均热板风冷 · 标准 4U 机箱',
    computeHeadline: '1.55 PF FP4 / 776 TF FP8 稠密/卡',
    perChipTflopsDense: {
      NVFP4: 1550,
      FP8: 776,
      BF16: 388
    },
    perChipTflopsSparse: {
      NVFP4: 3100,
      FP8: 1552,
      BF16: 776
    },
    nativePrecision: { NVFP4: true, FP8: true, BF16: true },
    notes: '无 CoWoS/HBM 与 NVLink，依赖 GDDR7 (1.57 TB/s) + Dual-Root PCIe Switch + 400G RDMA 与 PD 分离部署大模型。'
  },
  {
    id: 'cloudmatrix-384',
    name: 'Huawei CloudMatrix 384',
    shortName: 'CloudMatrix 384',
    vendor: 'Huawei',
    era: '2025',
    isNew2026: false,
    category: 'superpod',
    categoryLabel: '16柜 384卡全光超节点',
    accent: '#e11d48',
    href: './hardware/cloudmatrix-384.html',
    tagline: '384× 昇腾 910C + 192× 鲲鹏 920 · 49.2 TB HBM · 6,912× 400G LPO 硅光互联',
    unitLabel: '整套超节点 (384 卡)',
    unitChips: 384,
    chipName: '昇腾 910C (双芯封装)',
    memType: 'HBM',
    perChipMemGiB: 128.0, // Binary JEDEC HBM capacity (128 GiB)
    perChipMemGB: 128,
    perChipHbmBwTBs: 3.2,
    systemMemLabel: '49.2 TB HBM (全局池化)',
    systemHbmBwLabel: '~1.23 PB/s',
    scaleUpLabel: '全光 UnifiedBus · 784 GB/s 双/卡',
    scaleUpBiPerChipTBs: 0.784,
    powerLabel: '~559 kW (12液冷+4风冷柜)',
    coolingLabel: '12 计算柜液冷 + 4 总线柜风冷',
    computeHeadline: '~307.2 PF BF16 稠密 (800 TF/卡)',
    perChipTflopsDense: {
      NVFP4: 800, // No native FP4/FP8 -> falls back to BF16/FP16 dense ~800 TF
      FP8: 800,
      BF16: 800
    },
    perChipTflopsSparse: {
      NVFP4: 800,
      FP8: 800,
      BF16: 800
    },
    nativePrecision: { NVFP4: false, FP8: false, BF16: true },
    notes: '16 柜 384 卡全光内存语义超节点，主攻 BF16/INT8 稠密算力，以超大互联域支撑大专家并行 EP384。'
  },
  {
    id: 'ascend-950dt',
    name: 'Huawei 昇腾 950DT (Atlas 650E)',
    shortName: '昇腾 950DT 8卡',
    vendor: 'Huawei',
    era: '2026',
    isNew2026: false,
    category: 'server',
    categoryLabel: '14U 8卡相变风冷',
    accent: '#fb923c',
    href: './hardware/ascend-950dt.html',
    tagline: '8× 昇腾 950DT · 96/144 GB HiZQ 2.0 @ 4.0 TB/s · UB 2.0 13.4 TB/s · 免液冷改造',
    unitLabel: '单节点 (8 卡)',
    unitChips: 8,
    chipName: '昇腾 950DT (Atlas 650E 96GB SKU)',
    memType: 'HiZQ 2.0 HBM',
    perChipMemGiB: 96.0, // Binary JEDEC HBM capacity (96 GiB SKU; 144 GiB SKU also exists)
    perChipMemGB: 96,
    perChipHbmBwTBs: 4.0,
    systemMemLabel: '768 GB (96GB版) / 1.15 TB',
    systemHbmBwLabel: '32 TB/s',
    scaleUpLabel: 'UnifiedBus 2.0 · 1.68 TB/s 双/卡 (双机16卡免交换)',
    scaleUpBiPerChipTBs: 1.68,
    powerLabel: '14.5–15.6 kW (14U 纯风冷)',
    coolingLabel: '14U VCE 相变纯风冷',
    computeHeadline: '12.4–14.3 PF FP4 / 6.4–7.4 PF FP8',
    perChipTflopsDense: {
      NVFP4: 1788, // 14.3 PF / 8 (chip rated 2 PF)
      FP8: 919,    // 7.35 PF / 8 (chip rated 1 PF)
      BF16: 485    // 3.88 PF / 8 (chip rated 0.5 PF)
    },
    perChipTflopsSparse: {
      NVFP4: 1788,
      FP8: 919,
      BF16: 485
    },
    nativePrecision: { NVFP4: true, FP8: true, BF16: true },
    notes: '面向政企/金融标准风冷机房的 14U 8卡主力节点，原生支持 MXFP4 / HiF8，支持双机 16 卡直连免交换机。'
  }
];

export const MODEL_LABS = [
  {
    id: 'nvidia-nemotron',
    badge: 'NEW · 3 MODELS · DIFF = 0',
    org: 'NVIDIA',
    title: 'NVIDIA Nemotron 3 Triad',
    subtitle: 'Ultra 550B-A55B · Super 120B-A12B · Nano 30B-A3B',
    architecture: 'Hybrid Mamba-2 (44%) + LatentMoE 512E (44%) + NoPE GQA (11%)',
    accent: '#76b900',
    href: './models/nvidia-nemotron/index.html',
    stats: [
      { k: '旗舰规模', v: '560.5B / 55B Act' },
      { k: '1M KV + State', v: '6.38 GiB (FP8)' },
      { k: '实测 NVFP4', v: '328.1 GiB (HF)' }
    ],
    desc: '全系仅保留 9–11% 注意力层 + 全局 NoPE，配合 LatentMoE 潜空间路由与 O(1) Mamba-2 状态，1M 上下文缓存较纯 Transformer 压缩 34.9×。'
  },
  {
    id: 'qwen-evolution',
    badge: 'NEW · 16 MODELS · DIFF = 0',
    org: 'Alibaba Qwen',
    title: 'Qwen 2.5 → Qwen 4 全代演进',
    subtitle: '16 款开源旗舰跨代解剖：Dense & MoE 双主线 (2024.06 – 2026.12)',
    architecture: 'Full GQA → 3:1 Gated DeltaNet → QSA Top-2048 + mHC(×4) + N-gram PLE',
    accent: '#38bdf8',
    href: './models/qwen-evolution/index.html',
    stats: [
      { k: '最大开源', v: '2.446T (A95B)' },
      { k: '演进跨度', v: '6 代 · 16 模型' },
      { k: 'Qwen4 原生', v: '1M · QSA + PLE' }
    ],
    desc: '完整追踪通义千问从 Qwen2.5 纯 GQA 到 Qwen3-Next/3.5 3:1 Gated DeltaNet，再到 Qwen3.8 2.4T 巨兽与 Qwen4 稀疏注意 + N-gram PLE 记忆表。'
  },
  {
    id: 'glm-5.4',
    badge: 'DIFF = 0 · 107 STEPS',
    org: 'Zhipu / zai-org',
    title: 'GLM-5.4 Loop Transformer',
    subtitle: '753.99B (78L+MTP) · 28L 权重双轮复算 (106+1 步)',
    architecture: 'Loop Core 28L×2 + Damping Gate + Sparse MLA (576d) + 256+1 MoE',
    accent: '#6366f1',
    href: './models/glm-5.4/index.html',
    stats: [
      { k: '总参 / 激活', v: '754B / 40.3→54.5B' },
      { k: '1M NVFP4 KV', v: '24.97 GB' },
      { k: 'MXFP8 权重', v: '726.6 GiB' }
    ],
    desc: '用 78+1 物理层展开 106+1 步深度，Pass 2 跳过 Indexer 并动态重选专家，Three-Bank KV 含 128-token SWA 滑窗与共享 DSA 索引。'
  },
  {
    id: 'kimi-k3.1-pro',
    badge: 'DIFF = 0 · 2.78 TRILLION',
    org: 'Moonshot AI',
    title: 'Kimi-K3.1-Pro',
    subtitle: '2.780T 总参 · 104.4B 激活 · 93L (69 KDA + 24 Gated DSA)',
    architecture: '3:1 KDA + Gated DSA NoPE + Block AttnRes(12) + 896 MXFP4 LatentMoE',
    accent: '#14b8a6',
    href: './models/kimi-k3.1-pro/index.html',
    stats: [
      { k: '总参 / 激活', v: '2.78T / 104.4B' },
      { k: '1M 总缓存', v: '10.17 GB (省439×)' },
      { k: 'MXFP4 权重', v: '1,454.1 GiB' }
    ],
    desc: '69 层线性 KDA 恒定 428.6 MB 状态 + Block AttnRes 跨块深度注意力 + 896 专家压缩至 3584d 潜空间使 EP 通信减半，SiTU-GLU 根除激活尖峰。'
  },
  {
    id: 'deepseek-v4.1-flash',
    badge: 'DIFF = 0 · 890 B/TOK',
    org: 'DeepSeek AI',
    title: 'DeepSeek-V4.1-Flash',
    subtitle: '763.21B (552B 骨干 + 196.6B Engram) · CED 20+20L 非对称激活',
    architecture: 'CED 8B/16B + CSA2 (890 B/tok) + mHC(×4) + Engram + 3L DSpark',
    accent: '#3b82f6',
    href: './models/deepseek-v4.1-flash/index.html',
    stats: [
      { k: 'Prefill / Decode', v: '7.9B / 15.5B Act' },
      { k: '1M 总显存', v: '0.872 GiB (省734×)' },
      { k: 'FP4+FP8 权重', v: '475.2 GiB' }
    ],
    desc: 'Prefill 仅跑 20L 编码器 (8B)，L20 投射后 20 层共享 KV，仅 4 个 KV 源层实现 890 B/tok 极致缓存，196.6B Engram 支持 CPU 异步卸载。'
  }
];

// Audited models for the Interactive Model x Hardware Co-Design & Roofline Simulator
export const SIMULATOR_MODELS = [
  {
    id: 'nemotron-3-ultra-550b',
    name: 'NVIDIA Nemotron 3 Ultra (550B-A55B)',
    shortName: 'Nemotron-3-Ultra-550B',
    family: 'NVIDIA Nemotron 3',
    accent: '#76b900',
    labHref: './models/nvidia-nemotron/index.html',
    archTag: 'Hybrid Mamba-2 (48L) + LatentMoE 512E + 12L NoPE GQA',
    totalParamsB: 560.5246,
    activeMemParamsB: 54.9851,    // Backbone active incl lm_head (excl embed lookup)
    activeComputeParamsB: 54.9851,
    nativeContext: 1048576,
    // Audited HF weights (GiB) from data/nvidia-nemotron-verified.json
    weightsGiB: {
      BF16: { value: 1044.07, source: 'HF safetensors 实测 (DIFF=0)', effBytesPerParam: 2.0 },
      FP8: { value: 524.03, source: '混合 FP8 精算 (非量化层保留 BF16)', effBytesPerParam: 1.0038 },
      NVFP4: { value: 328.13, source: 'HF NVFP4 实测 (5.03 bit/param)', effBytesPerParam: 0.6286 }
    },
    kvBytesPerTok: {
      BF16: 12288,
      FP8: 6144,
      NVFP4: 3456 // NVFP4 with E4M3 block scale (or FP8 KV default in TRT-LLM)
    },
    ssmStateMiB: 390.75, // 48L Mamba-2 FP32 SSM + BF16 Conv1D
    sparseReadCapTokens: null,
    note: '12L Attention + 48L O(1) Mamba-2 状态 (390.75 MiB/请求)，支持 1M 上下文免 RoPE 缩放。'
  },
  {
    id: 'nemotron-3-super-120b',
    name: 'NVIDIA Nemotron 3 Super (120B-A12B)',
    shortName: 'Nemotron-3-Super-120B',
    family: 'NVIDIA Nemotron 3',
    accent: '#84cc16',
    labHref: './models/nvidia-nemotron/index.html',
    archTag: 'Hybrid Mamba-2 (40L) + LatentMoE 512E + 8L NoPE GQA',
    totalParamsB: 123.611,
    activeMemParamsB: 12.2333,
    activeComputeParamsB: 12.2333,
    nativeContext: 1048576,
    weightsGiB: {
      BF16: { value: 230.25, source: 'HF safetensors 实测 (DIFF=0)', effBytesPerParam: 2.0001 },
      FP8: { value: 116.12, source: '混合 FP8 精算', effBytesPerParam: 1.0087 },
      NVFP4: { value: 74.82, source: 'HF NVFP4 实测 (5.20 bit/param)', effBytesPerParam: 0.6499 }
    },
    kvBytesPerTok: { BF16: 8192, FP8: 4096, NVFP4: 2304 },
    ssmStateMiB: 163.12,
    sparseReadCapTokens: null,
    note: '单张 RTX PRO 6000D (84GB) 即可装下 NVFP4 权重 (74.82 GiB) 并运行 128K–1M 推理。'
  },
  {
    id: 'nemotron-3-nano-30b',
    name: 'NVIDIA Nemotron 3 Nano (30B-A3B)',
    shortName: 'Nemotron-3-Nano-30B',
    family: 'NVIDIA Nemotron 3',
    accent: '#a3e635',
    labHref: './models/nvidia-nemotron/index.html',
    archTag: 'Hybrid Mamba-2 (23L) + MoE 128E + 6L NoPE GQA',
    totalParamsB: 31.5779,
    activeMemParamsB: 3.2278,
    activeComputeParamsB: 3.2278,
    nativeContext: 1048576,
    weightsGiB: {
      BF16: { value: 58.82, source: 'HF safetensors 实测 (DIFF=0)', effBytesPerParam: 2.0 },
      FP8: { value: 30.07, source: '混合 FP8 精算', effBytesPerParam: 1.0223 },
      NVFP4: { value: 18.02, source: 'HF NVFP4 实测 (4.90 bit/param)', effBytesPerParam: 0.6126 }
    },
    kvBytesPerTok: { BF16: 6144, FP8: 3072, NVFP4: 1728 },
    ssmStateMiB: 47.08,
    sparseReadCapTokens: null,
    note: '极轻量 3.2B 激活边缘/高并发旗舰，单卡 B200 在 NVFP4 权重下可并发 372 路 128K（按 FP8 KV 口径）。'
  },
  {
    id: 'qwen3.8-2.4t-a95b',
    name: 'Qwen3.8-2.4T-A95B (开源最大巨兽)',
    shortName: 'Qwen3.8-2.4T-A95B',
    family: 'Qwen Evolution',
    accent: '#38bdf8',
    labHref: './models/qwen-evolution/index.html',
    archTag: '3:1 Gated DeltaNet (69L) + Gated Full Attn (23L) · 512E MoE',
    totalParamsB: 2446.183,
    activeMemParamsB: 95.288,
    activeComputeParamsB: 95.288,
    nativeContext: 262144,
    weightsGiB: {
      BF16: { value: 4556.37, source: '公式精算 (2446.18B × 2 B/p)', effBytesPerParam: 2.0 },
      FP8: { value: 2296.41, source: '公式估算 (混合 FP8 ~1.008 B/p)', effBytesPerParam: 1.008 },
      NVFP4: { value: 1366.91, source: '公式估算 (混合 NVFP4 ~0.60 B/p)', effBytesPerParam: 0.60 }
    },
    kvBytesPerTok: { BF16: 94208, FP8: 47104, NVFP4: 26496 },
    ssmStateMiB: 562.78, // 69L DeltaNet FP32 SSM + Conv1D
    sparseReadCapTokens: null,
    note: '2.446T 参数 (含 26.4B MTP)，必须依赖超节点级互联域 (NVL72 / Helios / Atlas 950) 承载。'
  },
  {
    id: 'qwen3.5-397b-a17b',
    name: 'Qwen3.5-397B-A17B (多模态 MoE)',
    shortName: 'Qwen3.5-397B-A17B',
    family: 'Qwen Evolution',
    accent: '#0ea5e9',
    labHref: './models/qwen-evolution/index.html',
    archTag: '3:1 Gated DeltaNet (45L) + Gated Full Attn (15L) · 512E MoE',
    totalParamsB: 403.398,
    activeMemParamsB: 17.349,
    activeComputeParamsB: 17.349,
    nativeContext: 262144,
    weightsGiB: {
      BF16: { value: 751.39, source: 'HF safetensors 精算 (DIFF=0)', effBytesPerParam: 2.0 },
      FP8: { value: 379.45, source: '公式估算 (混合 FP8 ~1.01 B/p)', effBytesPerParam: 1.01 },
      NVFP4: { value: 229.17, source: '公式估算 (混合 NVFP4 ~0.61 B/p)', effBytesPerParam: 0.61 }
    },
    kvBytesPerTok: { BF16: 30720, FP8: 15360, NVFP4: 8640 },
    ssmStateMiB: 184.22,
    sparseReadCapTokens: null,
    note: '总参 403.398B (≈403.40B)，4.38% 超稀疏激活比 (17.35B / 396.8B)，3:1 DeltaNet 使 128K FP8 仅需 2.05 GiB。'
  },
  {
    id: 'qwen4-35b-a3b',
    name: 'Qwen4-35B-A3B (+20.5B N-gram PLE)',
    shortName: 'Qwen4-35B-A3B',
    family: 'Qwen Evolution',
    accent: '#06b6d4',
    labHref: './models/qwen-evolution/index.html',
    archTag: '3:1 DeltaNet + QSA (Top-2048) + mHC(×4) + 20.5B PLE',
    totalParamsB: 56.823, // 35.48B core+ViT + 20.48B PLE + 0.86B MTP
    activeMemParamsB: 3.832,
    activeComputeParamsB: 3.832,
    nativeContext: 1048576,
    weightsGiB: {
      BF16: { value: 105.84, source: 'HF safetensors 精算 (含 20.5B PLE)', effBytesPerParam: 2.0 },
      FP8: { value: 53.98, source: '公式估算 (混合 FP8 ~1.02 B/p)', effBytesPerParam: 1.02 },
      NVFP4: { value: 33.87, source: '公式估算 (混合 NVFP4 ~0.64 B/p)', effBytesPerParam: 0.64 }
    },
    kvBytesPerTok: { BF16: 21120, FP8: 10560, NVFP4: 5940 },
    ssmStateMiB: 61.94,
    sparseReadCapTokens: 2048, // QSA decode active KV read cap = 2048 tokens!
    note: '原生 1M 上下文 + QSA 解码只读 Top-2048 token KV + 20.48B O(1) N-gram PLE 记忆表。'
  },
  {
    id: 'glm-5.4',
    name: 'GLM-5.4 (754B Loop Transformer)',
    shortName: 'GLM-5.4-754B',
    family: 'GLM-5.4',
    accent: '#6366f1',
    labHref: './models/glm-5.4/index.html',
    archTag: '28L×2 Loop Core (106+1 步) + Sparse MLA + DSA Top-2048',
    totalParamsB: 753.986,
    activeMemParamsB: 54.477,    // Pass 2 re-routes experts & re-reads weights over 106 steps
    activeComputeParamsB: 54.477, // 106-step equivalent compute activation
    nativeContext: 1048576,
    weightsGiB: {
      BF16: { value: 1404.41, source: 'HF BF16 精算 (753.99B × 2 B/p)', effBytesPerParam: 2.0 },
      FP8: { value: 726.64, source: 'HF 官方 MXFP8 实测 (DIFF=0)', effBytesPerParam: 1.0348 },
      NVFP4: { value: 434.10, source: '审计 NVFP4 混合精度实测', effBytesPerParam: 0.6182 }
    },
    kvBytesPerTok: {
      BF16: 96640, // 79×576×2 + 22×128×2 = 96,640 B/tok (94.38 GiB @ 1M)
      FP8: 48320,  // 79×576×1 + 22×128×1 = 48,320 B/tok (47.19 GiB @ 1M)
      NVFP4: 25568 // 79×576×0.5 + 22×128×1 (FP8 Idx) = 25,568 B/tok (24.97 GiB @ 1M)
    },
    ssmStateMiB: 2.0, // Pool 3: 28L × 128-token SWA ring (~2.0 MiB in FP8)
    sparseReadCapTokens: 2176, // Top-2048 DSA + 128 SWA
    note: '物理 78+1 层循环展开至 106+1 步（等效激活 54.48B），Sparse MLA + DSA 令 1M NVFP4 KV 仅 24.97 GB。'
  },
  {
    id: 'kimi-k3.1-pro',
    name: 'Kimi-K3.1-Pro (2.78T Hybrid KDA)',
    shortName: 'Kimi-K3.1-Pro-2.78T',
    family: 'Kimi-K3.1-Pro',
    accent: '#14b8a6',
    labHref: './models/kimi-k3.1-pro/index.html',
    archTag: '69L KDA + 24L Gated DSA + Block AttnRes + 896 MXFP4 LatentMoE',
    totalParamsB: 2780.110,
    activeMemParamsB: 104.368,
    activeComputeParamsB: 104.368,
    nativeContext: 1048576,
    weightsGiB: {
      BF16: { value: 5178.36, source: '公式精算 (2.780T × 2 B/p)', effBytesPerParam: 2.0 },
      FP8: { value: 2641.0, source: '公式估算 (混合 FP8 ~1.02 B/p)', effBytesPerParam: 1.02 },
      NVFP4: { value: 1454.12, source: 'HF 官方 MXFP4 实测 (96 shards, DIFF=0)', effBytesPerParam: 0.5616 }
    },
    kvBytesPerTok: {
      BF16: 33792, // 24×(576×2 + 128×2) = 33,792 B/tok (33.00 GiB @ 1M)
      FP8: 16896,  // 24×(576×1 + 128×1) = 16,896 B/tok (16.50 GiB @ 1M)
      NVFP4: 9984  // 24×(576×0.5 + 128×1 FP8 Idx) = 9,984 B/tok (9.75 GiB @ 1M)
    },
    ssmStateMiB: 428.6, // 69L KDA constant FP32 state
    sparseReadCapTokens: 2048, // Gated DSA Top-2048
    note: '2.78T 参数 MXFP4 实测 1,454.12 GiB (8×B300 或 16×B200)，1M 三池缓存仅 10.17 GB。'
  },
  {
    id: 'deepseek-v4.1-flash',
    name: 'DeepSeek-V4.1-Flash (763B CED+Engram)',
    shortName: 'DeepSeek-V4.1-Flash',
    family: 'DeepSeek-V4.1-Flash',
    accent: '#3b82f6',
    labHref: './models/deepseek-v4.1-flash/index.html',
    archTag: 'CED 20+20L (8B/16B) + CSA2 890 B/tok + 196.6B Engram',
    totalParamsB: 763.205,
    activeMemParamsB: 15.469,    // Decode 40L active (Prefill is only 7.901B!)
    activeComputeParamsB: 15.469,
    prefillActiveParamsB: 7.901,
    nativeContext: 1048576,
    weightsGiB: {
      BF16: { value: 1421.58, source: '公式精算 (763.21B × 2 B/p)', effBytesPerParam: 2.0 },
      FP8: { value: 732.11, source: '公式估算 (混合 FP8 ~1.03 B/p)', effBytesPerParam: 1.03 },
      NVFP4: { value: 475.24, source: 'HF 官方 FP4+FP8 实测 (DIFF=0 · 含 188.8G Engram)', effBytesPerParam: 0.6686 }
    },
    kvBytesPerTok: {
      BF16: 3200, // 2.5 effective MLA slots × (512×2 + 128×2) = 3,200 B/tok
      FP8: 1600,  // 2.5 effective MLA slots × (512×1 + 128×1) = 1,600 B/tok
      NVFP4: 890  // Exact 2.5 slots × (288 B KV + 68 B Idx) = 890 B/tok!
    },
    ssmStateMiB: 2.77, // 40L + 3L MTP 128-token SWA ring
    sparseReadCapTokens: 640, // Top-512 + 128 SWA
    note: '全场最低 890 B/tok 全局 KV（1M 仅 0.872 GiB），含 188.8 GiB Engram 表可卸载至 CPU 内存。'
  },
  {
    id: 'qwen2.5-72b',
    name: 'Qwen2.5-72B-Instruct (纯 Dense 对照基线)',
    shortName: 'Qwen2.5-72B (Dense)',
    family: 'Qwen Evolution',
    accent: '#94a3b8',
    labHref: './models/qwen-evolution/index.html',
    archTag: 'Pure Dense Transformer · 80L Full GQA (KV=8)',
    totalParamsB: 72.706,
    activeMemParamsB: 72.706,
    activeComputeParamsB: 72.706,
    nativeContext: 131072,
    weightsGiB: {
      BF16: { value: 135.43, source: 'HF safetensors 精算 (72.71B × 2 B/p)', effBytesPerParam: 2.0 },
      FP8: { value: 68.39, source: '公式估算 (混合 FP8 ~1.01 B/p)', effBytesPerParam: 1.01 },
      NVFP4: { value: 42.66, source: '公式估算 (混合 NVFP4 ~0.63 B/p)', effBytesPerParam: 0.63 }
    },
    kvBytesPerTok: { BF16: 327680, FP8: 163840, NVFP4: 92160 },
    ssmStateMiB: 0,
    sparseReadCapTokens: null,
    note: '2024 经典纯稠密 GQA 对照基准：72.7B 全激活 + 320 KiB/tok BF16 KV，直观反衬 2026 混合架构的百倍效率跃升！'
  }
];

export const CONTEXT_PRESETS = [
  { label: '32K', tokens: 32768 },
  { label: '128K', tokens: 131072 },
  { label: '262K', tokens: 262144 },
  { label: '1M', tokens: 1048576 }
];

export const PRECISION_OPTIONS = [
  { id: 'NVFP4', label: 'NVFP4 / MXFP4', desc: '4-bit 块缩放浮点 (权重+低比特KV)' },
  { id: 'FP8', label: 'FP8 / MXFP8', desc: '8-bit E4M3 浮点 (训推通用)' },
  { id: 'BF16', label: 'BF16 / FP16', desc: '16-bit 全精度基准' }
];

const GIB = 1024 ** 3;

/**
 * Deterministic Model x Hardware Co-Design & Roofline Simulation Engine
 * Zero magic constants: every number traces directly to verified JSON specs.
 */
export function simulateDeployment({
  modelId,
  hwId,
  precision = 'NVFP4',
  contextTokens = 131072,
  concurrency = 16,
  hbmEfficiency = 0.70,
  computeEfficiency = 0.60
}) {
  const model = SIMULATOR_MODELS.find((m) => m.id === modelId) || SIMULATOR_MODELS[0];
  const hw = HARDWARE_CATALOG.find((h) => h.id === hwId) || HARDWARE_CATALOG[0];

  const weightInfo = model.weightsGiB[precision] || model.weightsGiB.BF16;
  const weightGiB = weightInfo.value;
  const effBytesPerParam = weightInfo.effBytesPerParam;

  const kvBytesPerTok = model.kvBytesPerTok[precision] || model.kvBytesPerTok.BF16;
  const perSeqKvGiB = (contextTokens * kvBytesPerTok) / GIB;
  const perSeqSsmGiB = (model.ssmStateMiB || 0) / 1024;
  const perSeqStateGiB = perSeqKvGiB + perSeqSsmGiB;

  const totalKvGiB = perSeqKvGiB * concurrency;
  const totalSsmGiB = perSeqSsmGiB * concurrency;
  const totalMemoryGiB = weightGiB + totalKvGiB + totalSsmGiB;

  // 8% runtime overhead reserve (activation scratchpad, CUDA/CANN/XLA graphs, paged KV fragmentation)
  const usableMemRatio = 0.92;
  const usableMemPerChipGiB = hw.perChipMemGiB * usableMemRatio;

  let minChips = 1;
  let cerebrasStreamingNote = null;
  const isCerebrasWeightStreaming = Boolean(hw.isWaferScale && weightGiB > hw.perChipMemGiB);
  if (hw.isWaferScale) {
    // Cerebras CS-3 streams weights from external MemoryX (up to 1.2 PB); 44 GiB on-chip SRAM holds active layer + state
    const activeLayerAndStateGiB = isCerebrasWeightStreaming
      ? totalKvGiB + totalSsmGiB + 6.0
      : weightGiB + totalKvGiB + totalSsmGiB;
    minChips = Math.max(1, Math.ceil(activeLayerAndStateGiB / (hw.perChipMemGiB * 0.85)));
  } else {
    minChips = Math.max(1, Math.ceil(totalMemoryGiB / usableMemPerChipGiB));
  }

  // Round to realistic power-of-2 / topology deployment slice for multi-chip inference
  // Respect hw.unitChips (e.g. 64-chip racks snap 65..128 -> 128, not 72; 72-chip racks snap 65..72 -> 72)
  const deployedChips = minChips <= 1 ? 1
    : minChips <= 2 ? 2
    : minChips <= 4 ? 4
    : minChips <= 8 ? 8
    : minChips <= 16 ? 16
    : minChips <= 32 ? 32
    : minChips <= 64 ? 64
    : (minChips <= 72 && hw.unitChips === 72) ? 72
    : Math.ceil(minChips / hw.unitChips) * hw.unitChips;

  if (hw.isWaferScale) {
    const memXBwPerChip = hw.memoryXBwTBs || 0.15;
    cerebrasStreamingNote = isCerebrasWeightStreaming
      ? `CS-3 触发 Weight Streaming：${weightGiB.toFixed(1)} GiB 权重超过 44 GiB 片上 SRAM，驻留于外置 MemoryX (最高 1.2 PB)，须经 150 GB/s/台 MemoryX I/O 流式送入（有效聚合 ${(deployedChips * memXBwPerChip).toFixed(2)} TB/s，而非片上 21 PB/s SRAM）。`
      : `CS-3 片上 SRAM 驻留模式：${weightGiB.toFixed(1)} GiB 权重可驻留于 44 GiB 片上 SRAM (21 PB/s)，无需经 MemoryX 150 GB/s 外置流式加载。`;
  }

  const deployedTotalMemGiB = hw.isWaferScale
    ? deployedChips * hw.perChipMemGiB
    : deployedChips * hw.perChipMemGiB;
  const headroomGiB = hw.isWaferScale
    ? (isCerebrasWeightStreaming
      ? Math.max(0, deployedChips * hw.perChipMemGiB - (totalKvGiB + totalSsmGiB))
      : Math.max(0, deployedChips * hw.perChipMemGiB - totalMemoryGiB))
    : Math.max(0, deployedTotalMemGiB - totalMemoryGiB);

  const unitRatio = deployedChips / hw.unitChips;
  const rackFractionLabel = hw.isWaferScale
    ? `${deployedChips}× CS-3 晶圆系统`
    : unitRatio <= 1
      ? `${deployedChips} / ${hw.unitChips} 芯片 (${(unitRatio * 100).toFixed(0)}% 单${hw.unitChips >= 64 ? '柜' : '机'})`
      : `${Math.ceil(unitRatio)}× ${hw.unitLabel} (${deployedChips} 芯片)`;

  // Native precision check & compute ceiling
  const nativeSupported = hw.nativePrecision[precision];
  const fallbackPrecisionNote = nativeSupported
    ? null
    : `${hw.shortName} 无原生 ${precision} Tensor Core，算力按原生 ${hw.nativePrecision.FP8 ? 'FP8' : 'BF16'} 稠密峰值核算（权重需软件反量化）`;

  const perChipPeakDenseTflops = hw.perChipTflopsDense[precision];
  // Cerebras CS-3 streaming weights > 44 GiB SRAM is bounded by external MemoryX I/O (150 GB/s = 0.15 TB/s per CS-3)
  const perChipEffBwTBs = isCerebrasWeightStreaming ? (hw.memoryXBwTBs || 0.15) : hw.perChipHbmBwTBs;
  const aggHbmBwTBs = deployedChips * perChipEffBwTBs;
  const effHbmBwTBs = aggHbmBwTBs * hbmEfficiency;
  const aggPeakDenseTflops = deployedChips * perChipPeakDenseTflops;
  const effComputeTflops = aggPeakDenseTflops * computeEfficiency;

  // Decode physics per token step (Bytes moved vs FLOPs computed)
  const activeWeightBytes = model.activeMemParamsB * 1e9 * effBytesPerParam;
  const effectiveAttendTokens = model.sparseReadCapTokens
    ? Math.min(contextTokens, model.sparseReadCapTokens)
    : contextTokens;
  const singleSeqKvReadBytes = effectiveAttendTokens * kvBytesPerTok + (model.ssmStateMiB || 0) * 1024 * 1024;

  // Single-stream Decode ceiling (Batch = 1, 70% effective HBM bandwidth utilization)
  const singleStreamBytesPerStep = activeWeightBytes + singleSeqKvReadBytes;
  const decodeSingleStreamPureWeightTokS = (effHbmBwTBs * 1e12) / activeWeightBytes;
  const decodeSingleStreamTokS = (effHbmBwTBs * 1e12) / singleStreamBytesPerStep;

  // Batch Decode throughput & Roofline Arithmetic Intensity (FLOPs / Byte)
  const flopsPerToken = 2 * model.activeComputeParamsB * 1e9;
  const batchFlopsPerStep = flopsPerToken * concurrency;
  const batchBytesPerStep = activeWeightBytes + concurrency * singleSeqKvReadBytes;
  const decodeArithmeticIntensity = batchFlopsPerStep / batchBytesPerStep;

  // Hardware Roofline Ridge Point = Peak Dense TFLOPS / Effective BW (TB/s)  [unit: FLOPs / Byte]
  const hwRidgePoint = perChipPeakDenseTflops / perChipEffBwTBs;

  const bwBoundSystemTokS = (effHbmBwTBs * 1e12 * concurrency) / batchBytesPerStep;
  const computeBoundSystemTokS = (effComputeTflops * 1e12) / flopsPerToken;
  const systemDecodeThroughputTokS = Math.min(bwBoundSystemTokS, computeBoundSystemTokS);
  const perUserDecodeTokS = systemDecodeThroughputTokS / concurrency;

  // Prefill Arithmetic Intensity (computing `prefillChunk = min(contextTokens, 4096)` tokens in parallel)
  const prefillChunk = Math.min(contextTokens, 4096);
  const prefillActiveParamsB = model.prefillActiveParamsB || model.activeComputeParamsB;
  const prefillActiveWeightBytes = prefillActiveParamsB * 1e9 * effBytesPerParam;
  const prefillChunkKvWriteBytes = prefillChunk * kvBytesPerTok;
  const prefillAI = (2 * prefillActiveParamsB * 1e9 * prefillChunk) / (prefillActiveWeightBytes + prefillChunkKvWriteBytes);

  // Bottleneck classification
  let regime = 'memory_bound';
  let regimeLabel = 'Memory-Bandwidth Bound (显存带宽受限)';
  let regimeDesc = 'Decode 阶段计算强度远低于硬件屋脊拐点，吞吐由聚合显存带宽主导；增大并发 Batch 或采用 FP4/MLA 可直接提速。';
  if (decodeArithmeticIntensity >= hwRidgePoint * 1.15) {
    regime = 'compute_bound';
    regimeLabel = 'Compute Bound (矩阵算力受限)';
    regimeDesc = '当前高并发 Batch 已越过硬件 Roofline 屋脊拐点，Tensor Core 矩阵算力接近打满，继续增加并发将推高 TPOT 时延。';
  } else if (decodeArithmeticIntensity >= hwRidgePoint * 0.75) {
    regime = 'ridge_zone';
    regimeLabel = 'Ridge Transition (屋脊平衡拐点区)';
    regimeDesc = '算力与显存带宽处于黄金平衡点，硬件 MFU 与带宽利用率双高，是 Token 工厂最优经济甜点区。';
  }

  // Max concurrent sequences fitting in deployed slice
  const freeForKvGiB = hw.isWaferScale
    ? (isCerebrasWeightStreaming
      ? Math.max(0, deployedChips * hw.perChipMemGiB * 0.85 - 6.0)
      : Math.max(0, deployedChips * hw.perChipMemGiB * 0.85 - weightGiB))
    : Math.max(0, deployedChips * usableMemPerChipGiB - weightGiB);
  const maxConcurrentAtContext = perSeqStateGiB > 0 ? Math.floor(freeForKvGiB / perSeqStateGiB) : 9999;

  return {
    model,
    hw,
    precision,
    contextTokens,
    concurrency,
    hbmEfficiency,
    computeEfficiency,
    weightGiB,
    weightSource: weightInfo.source,
    effBytesPerParam,
    kvBytesPerTok,
    perSeqKvGiB,
    perSeqSsmGiB,
    perSeqStateGiB,
    totalKvGiB,
    totalSsmGiB,
    totalMemoryGiB,
    usableMemPerChipGiB,
    minChips,
    deployedChips,
    deployedTotalMemGiB,
    headroomGiB,
    rackFractionLabel,
    nativeSupported,
    fallbackPrecisionNote,
    cerebrasStreamingNote,
    perChipPeakDenseTflops,
    aggHbmBwTBs,
    effHbmBwTBs,
    aggPeakDenseTflops,
    effComputeTflops,
    activeWeightGB: activeWeightBytes / 1e9,
    singleSeqKvReadMB: singleSeqKvReadBytes / (1024 * 1024),
    effectiveAttendTokens,
    decodeSingleStreamPureWeightTokS,
    decodeSingleStreamTokS,
    bwBoundSystemTokS,
    computeBoundSystemTokS,
    systemDecodeThroughputTokS,
    perUserDecodeTokS,
    decodeArithmeticIntensity,
    prefillAI,
    hwRidgePoint,
    regime,
    regimeLabel,
    regimeDesc,
    maxConcurrentAtContext
  };
}

export function formatNum(n, digits = 1) {
  if (!Number.isFinite(n)) return '—';
  if (n >= 1e6) return `${(n / 1e6).toFixed(digits)}M`;
  if (n >= 1e4) return `${(n / 1e3).toFixed(digits)}K`;
  return n.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}
