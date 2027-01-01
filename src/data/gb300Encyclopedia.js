import * as THREE from 'three';

// =============================================================================
// 1. 3D INTERCONNECT BANDWIDTH TOPOLOGY OVERLAY DEFINITIONS (PER MODE)
// Each entry draws a 3D curved arc + animated packets + floating bandwidth pill
// Coordinates dynamically interpolate with explode slider (0..1)
// =============================================================================
export const BANDWIDTH_LINKS = {
  rack: [
    {
      id: 'bw_rack_nvlink',
      group: 'nvlink',
      title: 'GPU ↔ NVSwitch (柜内 Scale-Up)',
      value: '130 TB/s 双向',
      sub: '单向 65 TB/s · 单卡 900单/1800双 GB/s (5,184铜缆)',
      color: '#95e600',
      from: new THREE.Vector3(0.05, 1.80, -0.46),
      fromOff: new THREE.Vector3(0, 0.08, -0.68),
      to: new THREE.Vector3(0.05, 1.28, -0.46),
      toOff: new THREE.Vector3(0, 0, -0.68),
      arcVec: new THREE.Vector3(0.28, 0, -0.35)
    },
    {
      id: 'bw_rack_scaleout',
      group: 'network',
      title: 'ConnectX-8 跨柜出口 (72× 800G)',
      value: '57.6 Tb/s 单向',
      sub: '单向 7.2 TB/s · 双向 115.2 Tb/s (14.4 TB/s)',
      color: '#38bdf8',
      from: new THREE.Vector3(0.14, 1.88, 0.54),
      fromOff: new THREE.Vector3(0, 0.08, 0.45),
      to: new THREE.Vector3(0.14, 1.02, 0.54),
      toOff: new THREE.Vector3(0, -0.08, 0.45),
      arcVec: new THREE.Vector3(0.45, 0, 0.32)
    },
    {
      id: 'bw_rack_hbm',
      group: 'memory',
      title: '整柜 HBM3e + LPDDR5X 内存带宽',
      value: '576 TB/s HBM3e',
      sub: '72× 8 TB/s + 36× 384 GB/s (13.8 TB/s CPU内存)',
      color: '#00f5d4',
      from: new THREE.Vector3(-0.18, 1.88, 0.52),
      fromOff: new THREE.Vector3(0, 0.1, 0.48),
      to: new THREE.Vector3(-0.18, 1.56, 0.52),
      toOff: new THREE.Vector3(0, 0.04, 0.48),
      arcVec: new THREE.Vector3(-0.42, 0.08, 0.25)
    },
    {
      id: 'bw_rack_power',
      group: 'power',
      title: '50V DC 直流母排 (上下分区各1400A)',
      value: '142 kW / 2800A',
      sub: '8× 33kW 电源框 (峰值 155kW · 效率 >97.5%)',
      color: '#f59e0b',
      from: new THREE.Vector3(0, 2.15, -0.39),
      fromOff: new THREE.Vector3(0, 0.16, -0.34),
      to: new THREE.Vector3(0, 0.72, -0.39),
      toOff: new THREE.Vector3(0, -0.16, -0.34),
      arcVec: new THREE.Vector3(-0.35, 0, -0.25)
    },
    {
      id: 'bw_rack_cooling',
      group: 'power',
      title: '红蓝液冷分水器换热回路',
      value: '~128 kW DLC',
      sub: '90% 液冷 · 25–45°C 进液 · 59–177 LPM 流量',
      color: '#f43f5e',
      from: new THREE.Vector3(-0.265, 0.35, -0.46),
      fromOff: new THREE.Vector3(-0.38, 0, -0.22),
      to: new THREE.Vector3(0.265, 0.35, -0.46),
      toOff: new THREE.Vector3(0.38, 0, -0.22),
      arcVec: new THREE.Vector3(0, -0.18, -0.48)
    }
  ],

  compute: [
    {
      id: 'bw_c_die2die',
      group: 'nvlink',
      title: 'B300 双硅片直连 (Die ↔ Die)',
      value: '10 TB/s 双向',
      sub: '单向 5 TB/s · NV-HBI CoWoS-L 硅桥',
      color: '#facc15',
      from: new THREE.Vector3(0.28, 0.02, -0.46),
      fromOff: new THREE.Vector3(0, 0.08, 0),
      to: new THREE.Vector3(0.41, 0.02, -0.46),
      toOff: new THREE.Vector3(0, 0.08, 0),
      arcVec: new THREE.Vector3(0.18, 0.28, -0.12)
    },
    {
      id: 'bw_c_hbm',
      group: 'memory',
      title: 'B300 ↔ 8× HBM3e 显存',
      value: '8 TB/s 聚合',
      sub: '288 GB 12-Hi HBM3e / GPU (托盘 32 TB/s)',
      color: '#00f5d4',
      from: new THREE.Vector3(0.35, 0.02, -0.04),
      fromOff: new THREE.Vector3(0, 0.08, 0),
      to: new THREE.Vector3(0.46, 0.02, 0.06),
      toOff: new THREE.Vector3(0, 0.08, 0),
      arcVec: new THREE.Vector3(0.32, 0.20, 0.06)
    },
    {
      id: 'bw_c_c2c',
      group: 'memory',
      title: 'Grace CPU 1 ↔ B300 GPU 0 / 1',
      value: '450 GB/s ×2 双向',
      sub: '单卡 225单/450双 · 单CPU合计 450单/900双 GB/s',
      color: '#95e600',
      from: new THREE.Vector3(-0.345, 0.03, 0.36),
      fromOff: new THREE.Vector3(0, 0.08, 0.06),
      to: new THREE.Vector3(-0.345, 0.03, -0.04),
      toOff: new THREE.Vector3(0, 0.08, 0),
      arcVec: new THREE.Vector3(-0.28, 0.26, 0)
    },
    {
      id: 'bw_c_cpu2cpu',
      group: 'memory',
      title: 'Grace CPU 1 ↔ Grace CPU 2',
      value: '统一内存一致性域',
      sub: 'NVL72 经 NVLink 域寻址 (NVL4 直连型为 300 GB/s 双)',
      color: '#38bdf8',
      from: new THREE.Vector3(-0.345, 0.03, 0.36),
      fromOff: new THREE.Vector3(0, 0.08, 0.06),
      to: new THREE.Vector3(0.345, 0.03, 0.36),
      toOff: new THREE.Vector3(0, 0.08, 0.06),
      arcVec: new THREE.Vector3(0, 0.34, 0.05)
    },
    {
      id: 'bw_c_lpddr',
      group: 'memory',
      title: 'Grace CPU ↔ 480GB LPDDR5X',
      value: '384 GB/s 聚合',
      sub: '480GB高密版 384GB/s (120/240GB版 512GB/s)',
      color: '#a855f7',
      from: new THREE.Vector3(0.345, 0.03, 0.36),
      fromOff: new THREE.Vector3(0, 0.08, 0.06),
      to: new THREE.Vector3(0.46, 0.02, 0.54),
      toOff: new THREE.Vector3(0, 0.08, 0.06),
      arcVec: new THREE.Vector3(0.46, 0.12, 0.18)
    },
    {
      id: 'bw_c_nvlink5',
      group: 'nvlink',
      title: 'B300 ↔ NVSwitch 5 交换背板',
      value: '1,800 GB/s 双向',
      sub: '单向 900 GB/s · 托盘4卡 3.6单/7.2双 TB/s',
      color: '#f97316',
      from: new THREE.Vector3(-0.345, 0.03, -0.46),
      fromOff: new THREE.Vector3(0, 0.08, 0),
      to: new THREE.Vector3(-0.34, 0.02, -1.06),
      toOff: new THREE.Vector3(0, 0, -0.45),
      arcVec: new THREE.Vector3(-0.22, 0.24, -0.1)
    },
    {
      id: 'bw_c_cx8',
      group: 'network',
      title: 'B300 ↔ CX-8 (PCIe Gen6 x16 + 800G)',
      value: 'PCIe6 256双 · 800G单',
      sub: '内置48-lane PCIe6交换 · GPUDirect RDMA/GDS',
      color: '#38bdf8',
      from: new THREE.Vector3(0.345, 0.03, 0.36),
      fromOff: new THREE.Vector3(0, 0.08, 0.06),
      to: new THREE.Vector3(0.48, 0.04, 0.84),
      toOff: new THREE.Vector3(0, 0.18, 0.38),
      arcVec: new THREE.Vector3(0.24, 0.26, 0.05)
    },
    {
      id: 'bw_c_bf3',
      group: 'network',
      title: 'BlueField-3 DPU (双口 400G)',
      value: '400 Gb/s×2 单向',
      sub: '单口 50单/100双 GB/s · 对接存储与前端网',
      color: '#ec4899',
      from: new THREE.Vector3(0, 0.02, 0.78),
      fromOff: new THREE.Vector3(0, -0.08, 0.56),
      to: new THREE.Vector3(-0.08, 0.0, 1.04),
      toOff: new THREE.Vector3(0, -0.08, 0.56),
      arcVec: new THREE.Vector3(0.05, 0.16, 0.28)
    }
  ],

  dual: [
    {
      id: 'bw_d_scaleout',
      group: 'network',
      title: '跨机柜计算网 (柜1 ↔ Q3400/Q3200 ↔ 柜2)',
      value: '57.6单 / 115.2双 Tb/s',
      sub: '72根Y型线或144根MPO (单向7.2TB/s · 双向14.4TB/s)',
      color: '#00f5d4',
      from: new THREE.Vector3(-1.32, 2.68, 0.45),
      fromOff: new THREE.Vector3(0, 0.46, 0.22),
      to: new THREE.Vector3(1.32, 2.68, 0.45),
      toOff: new THREE.Vector3(0, 0.46, 0.22),
      arcVec: new THREE.Vector3(0, 0.42, 0.28)
    },
    {
      id: 'bw_d_r1_nvlink',
      group: 'nvlink',
      title: '机柜 #1 内部 GPU ↔ GPU (Scale-Up)',
      value: '130 TB/s 双向',
      sub: '单向 65 TB/s · 单卡 900单/1800双 GB/s',
      color: '#95e600',
      from: new THREE.Vector3(-1.38, 1.95, 0.55),
      fromOff: new THREE.Vector3(-0.38, 0, 0),
      to: new THREE.Vector3(-1.38, 0.95, 0.55),
      toOff: new THREE.Vector3(-0.38, 0, 0),
      arcVec: new THREE.Vector3(-0.55, 0, 0.35)
    },
    {
      id: 'bw_d_r2_nvlink',
      group: 'nvlink',
      title: '机柜 #2 内部 GPU ↔ GPU (Scale-Up)',
      value: '130 TB/s 双向',
      sub: '单向 65 TB/s · 单卡 900单/1800双 GB/s',
      color: '#95e600',
      from: new THREE.Vector3(1.38, 1.95, 0.55),
      fromOff: new THREE.Vector3(0.38, 0, 0),
      to: new THREE.Vector3(1.38, 0.95, 0.55),
      toOff: new THREE.Vector3(0.38, 0, 0),
      arcVec: new THREE.Vector3(0.45, 0, 0.35)
    },
    {
      id: 'bw_d_storage',
      group: 'network',
      title: 'BlueField-3 ↔ Spectrum-X 存储网',
      value: '28.8 Tb/s 单向',
      sub: '72× 400Gb/s (双柜36双口DPU · 单柜14.4Tb/s单向)',
      color: '#a855f7',
      from: new THREE.Vector3(-1.18, 1.32, 0.55),
      fromOff: new THREE.Vector3(0, 0.28, 0.36),
      to: new THREE.Vector3(0.0, 1.32, 0.55),
      toOff: new THREE.Vector3(0, 0, 0),
      arcVec: new THREE.Vector3(0, -0.18, 0.45)
    },
    {
      id: 'bw_d_cdu',
      group: 'power',
      title: 'In-Row CDU 液冷并联干管',
      value: '~255 kW DLC',
      sub: '600kW+ CDU · 双柜并联 (120–350 LPM)',
      color: '#f43f5e',
      from: new THREE.Vector3(2.42, 0.38, -0.82),
      fromOff: new THREE.Vector3(0.28, 0, -0.52),
      to: new THREE.Vector3(-1.38, 0.38, -0.82),
      toOff: new THREE.Vector3(0.28, 0, -0.52),
      arcVec: new THREE.Vector3(0, 0.42, -0.55)
    },
    {
      id: 'bw_d_power',
      group: 'power',
      title: '顶部 A+B 双路 415V 母线槽',
      value: '284 kW (峰 310kW)',
      sub: '双柜独立插接箱下电 · 415V 3-Phase',
      color: '#f59e0b',
      from: new THREE.Vector3(-1.38, 2.98, -0.24),
      fromOff: new THREE.Vector3(0, 0.65, -0.12),
      to: new THREE.Vector3(2.42, 2.98, -0.24),
      toOff: new THREE.Vector3(0, 0.65, -0.12),
      arcVec: new THREE.Vector3(0, 0.38, -0.18)
    }
  ],

  switch: [
    {
      id: 'bw_sw_asic',
      title: '双 NVSwitch 5 芯片聚合交换容量',
      value: '14.4 TB/s',
      sub: '单芯片 7.2 TB/s · 72× 200G 通道 · SHARP v4',
      color: '#95e600',
      from: new THREE.Vector3(-0.34, 0.04, -0.04),
      fromOff: new THREE.Vector3(0, 0.12, 0),
      to: new THREE.Vector3(0.34, 0.04, -0.04),
      toOff: new THREE.Vector3(0, 0.12, 0),
      arcVec: new THREE.Vector3(0, 0.28, 0.22)
    },
    {
      id: 'bw_sw_backplane',
      title: 'NVSwitch → 尾部盲插铜缆阵列',
      value: '14.4 TB/s 双向',
      sub: '9 托盘合共 130 TB/s 全机柜无阻塞交换',
      color: '#f97316',
      from: new THREE.Vector3(0.34, 0.04, -0.04),
      fromOff: new THREE.Vector3(0, 0.12, 0),
      to: new THREE.Vector3(0.25, 0.02, -0.98),
      toOff: new THREE.Vector3(0, 0, -0.45),
      arcVec: new THREE.Vector3(0.25, 0.24, -0.1)
    }
  ],

  cartridge: [
    {
      id: 'bw_cart_total',
      title: '5,184 根无源铜缆脊柱总带宽',
      value: '130 TB/s',
      sub: '200 Gbps PAM4 / 通道 · 相比光方案省电 ~20 kW',
      color: '#f97316',
      from: new THREE.Vector3(-0.32, 0.78, 0.06),
      fromOff: new THREE.Vector3(0, 0, 0),
      to: new THREE.Vector3(0.32, -0.78, 0.06),
      toOff: new THREE.Vector3(0, 0, 0),
      arcVec: new THREE.Vector3(0.55, 0, 0.35)
    }
  ],

  power: [
    {
      id: 'bw_pwr_shelf',
      title: '单框 6× 5.5kW 钛金 PSU 汇流',
      value: '33 kW / 660A',
      sub: '415V 3-Phase AC → 50V DC · 效率 >97.5%',
      color: '#f59e0b',
      from: new THREE.Vector3(-0.35, 0.04, 0.45),
      fromOff: new THREE.Vector3(0, 0.02, 0.5),
      to: new THREE.Vector3(0, 0.04, -0.85),
      toOff: new THREE.Vector3(0, 0, -0.52),
      arcVec: new THREE.Vector3(-0.35, 0.38, 0)
    }
  ],

  cooling: [
    {
      id: 'bw_cool_loop',
      title: '单柜直接液冷散热回路 (90% DLC)',
      value: '~128 kW 液冷',
      sub: '25–45°C 蓝管进 → 40–48°C 红管出 · 59–177 LPM',
      color: '#38bdf8',
      from: new THREE.Vector3(-0.62, 0.45, -0.25),
      fromOff: new THREE.Vector3(-0.38, 0.05, -0.18),
      to: new THREE.Vector3(0.62, 0.45, -0.25),
      toOff: new THREE.Vector3(0.38, 0.05, -0.18),
      arcVec: new THREE.Vector3(0, 0.55, 0.35)
    },
    {
      id: 'bw_cool_bbu',
      title: '超级电容 / BBU 瞬态削峰放电',
      value: '65 J/GPU (<1 ms)',
      sub: '整柜 ~4.68 kJ · 削减 ~30% 电网突发尖峰',
      color: '#a855f7',
      from: new THREE.Vector3(-0.35, 0.18, 0.55),
      fromOff: new THREE.Vector3(0, 0.08, 0.42),
      to: new THREE.Vector3(0.35, 0.18, 0.55),
      toOff: new THREE.Vector3(0, 0.08, 0.42),
      arcVec: new THREE.Vector3(0, 0.32, 0.35)
    }
  ]
};

// =============================================================================
// 2. OFFICIAL GB300 NVL72 FULL ENCYCLOPEDIA DATA (6 TABS)
// Verified against NVIDIA / HPE / Supermicro / Lenovo public datasheets
// =============================================================================
export const ENCYCLOPEDIA_TABS = [
  { id: 'guide', label: '🎓 从零到大师导览' },
  { id: 'superpod', label: '🏢 SuperPOD RA 全景 (1–16 SU)' },
  { id: 'compute', label: '⚡ 算力与 AI 性能' },
  { id: 'silicon', label: '❖ B300 & Grace 芯片' },
  { id: 'bandwidth', label: '⇄ 互联带宽 & 拓扑图' },
  { id: 'protocols', label: '🔌 CX-8 / PCIe 6 / NVLink 5' },
  { id: 'power', label: '🔋 供电与能耗拆解' },
  { id: 'thermal', label: '❄ 液冷与散热工程' },
  { id: 'compare', label: '⚖ GB200 vs GB300' },
  { id: 'anatomy', label: '🏗️ 机柜解剖 & 软件栈' }
];

export const ENCYCLOPEDIA_DATA = {
  compute: {
    intro: 'NVIDIA GB300 NVL72（Blackwell Ultra）专为万亿参数 MoE 大模型推理、Test-Time Scaling 深度思考与 Agentic AI 工厂设计，单机柜稀疏 FP4 算力突破 1.44 ExaFLOPS（百亿亿次），推理吞吐相比 Hopper 提升最高 50×。',
    highlights: [
      { k: '单柜 FP4 稠密 (+50%)', v: '1.08 ExaFLOPS', sub: '1,080 PFLOPS (较 GB200 720 PF 提升 1.5×)' },
      { k: '单柜 FP4 稀疏峰值', v: '1.44 ExaFLOPS', sub: '1,440 PFLOPS (单卡 15稠 / 20稀 PF)' },
      { k: '双柜 144-GPU FP4', v: '2.16 / 2.88 EF', sub: '稠密 2.16 EF · 稀疏 2.88 EF' },
      { k: '统一高速内存池', v: '~38 TB / 柜', sub: '20.7 TB HBM3e + 17.3 TB LPDDR5X' }
    ],
    tableHeaders: ['计算精度格式', '单卡 B300 GPU (稠密 / 稀疏)', '1U 托盘 4× GPU', '单柜 NVL72 (72× GPU)', '双柜集群 (144× GPU)'],
    tableRows: [
      ['FP4 Tensor Core', '15 / 20 PFLOPS', '60 / 80 PFLOPS', '1.08 / 1.44 ExaFLOPS', '2.16 / 2.88 ExaFLOPS'],
      ['FP8 / FP6 Tensor Core', '5 / 10 PFLOPS', '20 / 40 PFLOPS', '360 / 720 PFLOPS', '720 / 1,440 PFLOPS'],
      ['BF16 / FP16 Tensor Core', '2.5 / 5 PFLOPS', '10 / 20 PFLOPS', '180 / 360 PFLOPS', '360 / 720 PFLOPS'],
      ['TF32 Tensor Core', '1.25 / 2.5 PFLOPS', '5 / 10 PFLOPS', '90 / 180 PFLOPS', '180 / 360 PFLOPS'],
      ['FP32 (非 Tensor)', '83 TFLOPS', '332 TFLOPS', '~6.0 PFLOPS', '~12.0 PFLOPS'],
      ['FP64 / FP64 Tensor', '1.4 TFLOPS', '5.6 TFLOPS', '~100 TFLOPS', '~200 TFLOPS']
    ],
    notes: [
      '• Blackwell Ultra (B300) 相比 B200 将注意力机制（Attention Layer）推理吞吐翻倍（2×），并新增增强型微张量缩放（Micro-Tensor Scaling），大幅降低 FP4 量化精度损失。',
      '• 凭借单柜 20.7 TB HBM3e，DeepSeek-R1 671B、万亿级 MoE 模型的全量权重 + 超长上下文 KV Cache 可完全常驻显存，无需跨节点切分即可获得极低 TTFT 与超高 Token/s 生成速度。'
    ]
  },

  silicon: {
    intro: '每块 Bianca 主板将 1 颗 72 核 Arm Grace CPU 与 2 颗双满光罩封装的 Blackwell Ultra B300 GPU 融合成超级芯片架构；每个 1U 托盘含 2 块 Bianca 板，整柜共 72× B300 + 36× Grace + 18× NVSwitch 5。',
    cards: [
      {
        badge: 'BLACKWELL ULTRA GPU · ×72 / RACK',
        title: 'NVIDIA B300 Tensor Core GPU',
        items: [
          ['制程与封装', '台积电 TSMC 4NP + CoWoS-L 双满光罩硅片'],
          ['晶体管规模', '2,080 亿+ 晶体管 (双 Die 统一逻辑 GPU)'],
          ['Die-to-Die 互联', '10 TB/s NV-HBI 硅桥 (零缓存一致性延迟)'],
          ['显存配置', '288 GB HBM3e (8× 12-Hi 堆栈, 较 B200 +50%)'],
          ['单卡显存带宽', '8 TB/s (整柜聚合 HBM3e 带宽 576 TB/s)'],
          ['NVLink 5 通道', '18× 200G 通道 = 1.8 TB/s 双向 / GPU'],
          ['单卡热设计功耗', '1,400 W TDP (微通道纯铜板直接液冷)']
        ]
      },
      {
        badge: 'HOST CPU · ×36 / RACK (2,592 CORES)',
        title: 'NVIDIA Grace CPU (Arm Neoverse V2)',
        items: [
          ['核心规模', '72 核 Armv9 Neoverse V2 / CPU (整柜 2,592 核)'],
          ['片上缓存', '117 MB 共享 L3 缓存 + 每核 1 MB L2'],
          ['板载内存', '480 GB LPDDR5X ECC / CPU (整柜 17.3 TB)'],
          ['CPU 内存带宽', '384 GB/s (480GB高密版; 120/240GB版 512 GB/s · 整柜 ~13.8 TB/s)'],
          ['CPU ↔ GPU 总线', '单CPU 900 GB/s 双向 (450单向) · 每GPU 450双/225单 GB/s'],
          ['单颗功耗', '~300 W TDP (与 B300 同回路直接液冷)'],
          ['核心作用', '零拷贝主机内存池扩展、数据预处理与任务调度']
        ]
      },
      {
        badge: 'SWITCH & NETWORKING SILICON',
        title: 'NVSwitch 5 + ConnectX-8 + BlueField-3',
        items: [
          ['NVSwitch 5 (×18)', 'TSMC 4NP · 500亿晶体管 · 72口×100GB/s = 7.2 TB/s双向 · 前置 2×COMe RJ45(NVOS) + BMC + Leak口 · NMX-M 管理'],
          ['ConnectX-8 (×72)', '每GPU独享 800 Gb/s XDR IB 单向 (1.6 Tb/s 双向) · 内置 48-Lane PCIe Gen6 交换'],
          ['BlueField-3 (×18)', 'DGX 标配每托盘 1× BF3240 (2×400G)：口1专供 400G RoCEv2 存储 (/31)，口2专供 ≥200G 带内管理'],
          ['本地 NVMe 存储', 'DGX 标配 4× 3.84TB E1.S NVMe (RAID0) + 1× 1.92TB M.2 OS 系统盘 (OEM 最高支持 8× E1.S)']
        ]
      }
    ]
  },

  bandwidth: {
    intro: 'AI 算力的核心瓶颈在于数据搬运。以下严格区分【单向 (Unidirectional) / 双向 (Bidirectional)】以及【字节 B/s / 比特 b/s (1 Byte = 8 bits)】，完整核对 GB300 NVL72 从芯片内部到跨机柜的 8 级互联带宽：',
    bars: [
      { label: '整柜 NVLink 5 聚合交换域 (72 GPU)', val: '单向 65 TB/s · 双向 130 TB/s', pct: 100, color: '#95e600', proto: '精确值 64.8单 / 129.6双 TB/s · 18× NVSwitch 5 · 5,184 根无源铜缆' },
      { label: 'B300 双硅片桥接 (Die A ↔ Die B)', val: '单向 5 TB/s · 双向 10 TB/s', pct: 86, color: '#facc15', proto: 'NV-HBI CoWoS-L 硅中介层直连 · 统一单逻辑 GPU' },
      { label: 'B300 GPU ↔ 8× HBM3e 显存 (单卡)', val: '8 TB/s 聚合总线', pct: 78, color: '#00f5d4', proto: '288 GB 12-Hi HBM3e · 整柜 72 卡合计 576 TB/s (20.7 TB)' },
      { label: '单 GPU ↔ NVLink 5 交换网 (18 链路)', val: '单向 900 GB/s · 双向 1,800 GB/s', pct: 58, color: '#f97316', proto: '单链路 50单/100双 GB/s · 1U 托盘 4 卡合计 3.6单 / 7.2双 TB/s' },
      { label: 'Grace CPU ↔ 2× B300 (NVLink-C2C)', val: '单CPU 450单 / 900双 GB/s', pct: 46, color: '#76b900', proto: '均分到单卡 GPU 为 225 GB/s 单向 / 450 GB/s 双向' },
      { label: 'Grace CPU ↔ 480GB LPDDR5X ECC', val: '384 GB/s 聚合总线', pct: 36, color: '#a855f7', proto: '480GB 高密版 384 GB/s (整柜 36 CPU 合计 13.8 TB/s); 120/240GB 版为 512 GB/s' },
      { label: '单 GPU 跨机柜 ConnectX-8 (800G OSFP)', val: '单向 100 GB/s · 双向 200 GB/s', pct: 26, color: '#38bdf8', proto: '800 Gb/s 单向 = 1.6 Tb/s 双向 · 单柜 72口 = 57.6单/115.2双 Tb/s (7.2单/14.4双 TB/s)' },
      { label: '单口 BlueField-3 DPU 存储/前端 (400G)', val: '单向 50 GB/s · 双向 100 GB/s', pct: 18, color: '#ec4899', proto: '400 Gb/s 单向 = 800 Gb/s 双向 · 双柜 72口 = 28.8 Tb/s 单向 (3.6 TB/s 单向)' }
    ]
  },

  power: {
    intro: '单台 GB300 NVL72 满载标称功耗达 132–142 kW（瞬态峰值 EDPp 约 155 kW，建议机房母线预留 192 kW），几乎相当于 15 台传统风冷服务器机柜的总功耗，因此全面转向 415V 三相转 50V DC 集中母排 + 超级电容削峰架构。',
    breakdown: [
      { name: '72× B300 GPU (1,400 W/卡)', kw: 100.8, pct: 71.0, color: '#76b900' },
      { name: '36× Grace CPU (~300 W/颗)', kw: 10.8, pct: 7.6, color: '#00f5d4' },
      { name: '18× NVSwitch 5 (~500 W/颗)', kw: 9.0, pct: 6.3, color: '#facc15' },
      { name: 'ConnectX-8 / BF-3 / SSD / 风扇 / 电源转换损耗', kw: 21.4, pct: 15.1, color: '#f59e0b' }
    ],
    specs: [
      { k: '整柜标称功耗', v: '132 – 142 kW', sub: '双柜约 284 kW' },
      { k: '瞬态峰值 (EDPp)', v: '~155 kW', sub: '建议母线预留 192 kW' },
      { k: '电源框配置', v: '8× 1U 33 kW', sub: '48× 5.5 kW 钛金 PSU (共 264 kW 冗余)' },
      { k: '柜内直流母排', v: '50V DC · 上下各 1400A', sub: '双区合共 2,800A (140 kW) 盲插铜母排' },
      { k: 'AC-DC 转换效率', v: '> 97.5%', sub: '80PLUS Titanium 415V 三相输入' },
      { k: '超级电容 / BBU 削峰', v: '~65 J / GPU', sub: '毫秒级补能，削减 ~30% 电网突发尖峰' }
    ],
    notes: [
      '• 传统服务器每台自带独立 AC-DC 电源，浪费空间且效率偏低；GB300 NVL72 将供电全部集中到上下 8 个 1U 电源框，所有计算与交换托盘尾部通过大电流镀银夹片盲插在背部 50V DC 母排上。',
      '• 大模型分布式训练 AllReduce 同步瞬间，72 颗 GPU 功耗可在微秒级内从 40 kW 飙升至 150 kW+；新增的超级电容储能单元（~65 J/GPU）在瞬态瞬间放电缓冲，大幅减轻上游变压器与发电机冲击。'
    ]
  },

  thermal: {
    intro: '单托盘高达 6.5–7.2 kW 的极端热流密度已彻底超越风冷物理极限。GB300 NVL72 采用 90% 直触式微通道液冷 (DLC) + 10% 辅助风冷的混合散热方案，支持高达 45°C 温水冷却，可实现极低 PUE (<1.10) 与全年大部分时间免费自然冷却。',
    split: { liquidPct: 90, liquidKw: '~128 kW', airPct: 10, airKw: '~14 kW' },
    specs: [
      { k: '液冷散热占比', v: '~90% (~128 kW)', sub: '覆盖 72 GPU + 36 CPU + 18 NVSwitch + VRM' },
      { k: '辅助风冷占比', v: '~10% (~14 kW)', sub: '覆盖 OSFP 光模块、E1.S SSD 与电源框' },
      { k: '允许进液温度 (蓝管)', v: '25°C – 45°C', sub: '支持 ASHRAE W45 温水直冷，省去冷水机能耗' },
      { k: '典型回液温度 (红管)', v: '40°C – 48°C', sub: '设计温差 ΔT ≈ 10–15°C' },
      { k: '单柜二次侧流量', v: '59 – 177 LPM', sub: '单 GPU ~1.7 LPM · 单 CPU ~0.7 LPM' },
      { k: '盲插防漏设计', v: '27+ 对无滴漏 QD', sub: '单托盘 14+ 快接头 + 底部全周漏液感应绳' }
    ],
    notes: [
      '• 冷却液介质通常采用去离子水 + 25% 丙二醇缓蚀液（PG25），经过滤精度 ≤25 μm 的精密过滤后由 CDU 泵入背部蓝色进液总管。',
      '• 多台机柜（如双柜 284 kW）必须通过 In-Row CDU（600 kW – 1.3 MW）以「并联」方式供回液，每台机柜入口配备独立隔离球阀与压力/流量传感器，确保各柜进液温度一致且可独立维护。'
    ]
  },

  compare: {
    intro: '相比上一代 GB200 NVL72，GB300 NVL72（Blackwell Ultra）在保持 48U 机柜与 130 TB/s NVLink 5 铜缆背板架构兼容的基础上，实现四大关键跨越：FP4 稠密算力跃升 1.5×（720 → 1,080 PFLOPS）、注意力加速 2×、单卡 HBM3e 扩容 50%（192 → 288 GB）、跨机柜网络翻倍至 800G（ConnectX-8），并引入超级电容瞬态削峰。',
    tableHeaders: ['关键维度', 'NVIDIA GB200 NVL72 (Blackwell)', 'NVIDIA GB300 NVL72 (Blackwell Ultra)', '核心跃升'],
    tableRows: [
      ['GPU 芯片与 TDP', '72× B200 (~1,200 W/卡)', '72× B300 Ultra (1,400 W/卡)', '+16.7% 功耗与散热释放'],
      ['单卡 HBM3e 显存', '186–192 GB / GPU', '288 GB 原始 (~279 GB 可用 · 12-Hi)', '+50% 显存容量'],
      ['整柜 HBM3e 总量', '~13.5 TB (+17.3 TB LPDDR5X)', '~20.7 TB (+17.3 TB LPDDR5X)', '单柜 ~38 TB 统一快存'],
      ['整柜 FP4 稠密算力', '720 PFLOPS (10 PF/卡)', '1,080 PFLOPS (~1.1 EF · 15 PF/卡)', '1.5× FP4 稠密 / 2× Attention'],
      ['整柜 FP4 稀疏上限', '1,440 PFLOPS (1.44 EF)', '1,440 PFLOPS (1.44 EF)', '稀疏上限一致，稠密效率大增'],
      ['跨机横向网络', 'ConnectX-7 (400 Gb/s 单向/卡)', 'ConnectX-8 (800 Gb/s 单向/卡)', '2× 跨柜带宽 (57.6单/115.2双 Tb/s)'],
      ['柜内 NVLink 5', '65单 / 130双 TB/s (1.8 TB/s双/卡)', '65单 / 130双 TB/s (1.8 TB/s双/卡)', '5,184 根无源铜缆全互连'],
      ['整柜标称功耗', '~120 kW (峰值 ~135 kW)', '132 – 142 kW (峰值 155 kW)', '新增 65 J/GPU 超级电容削峰'],
      ['液冷覆盖程度', '计算托盘液冷 + 部分混合风冷', '计算 + NVSwitch 全原生直接液冷', '90% DLC · 支持 25–45°C 温水'],
      ['物理尺寸与满配重', '48U MGX · ~1,360–1,450 kg', '48U MGX (2495×600×1068mm) · ~1,580 kg', '高密液冷与储能模块增重']
    ]
  },

  anatomy: {
    intro: '本页汇总 NVIDIA GB300 NVL72 官方白皮书与参考架构中的四大核心工程知识：48U 逐层 U 位排布逻辑、5,184 根无源铜缆与 130 TB/s 的精确数学推导、双机柜 144-GPU 真实配线清单，以及配套 AI 工厂全栈软件。',
    elevationHeaders: ['U 位区间', '硬件模块', '数量与规格', '架构设计原因'],
    elevationRows: [
      ['U47–U48', 'SN2201 带外管理交换机', '2× 1U (48×1GbE + 4×100G)', '顶置便于机房管理上联，直流母排冗余供电'],
      ['U43–U46', '上部 33 kW 直流电源框', '4× 1U (24× 5.5kW 钛金 PSU)', '输出 132 kW 冗余容量，向直流母排上区 (1400A) 供电'],
      ['U33–U42', '上部 GB300 计算托盘', '10× 1U (40× B300 + 20× Grace)', '紧邻中央交换区上方，缩短无源铜缆走线长度'],
      ['U24–U32', '中央 NVLink 5 交换托盘', '9× 1U (18× 第五代 NVSwitch)', '居中布置使上 10 / 下 8 计算托盘铜缆等长、损耗最小'],
      ['U16–U23', '下部 GB300 计算托盘', '8× 1U (32× B300 + 16× Grace)', '与上部 10 托盘合计 18 托盘 = 72 GPU + 36 CPU'],
      ['U12–U15', '下部 33 kW 直流电源框', '4× 1U (24× 5.5kW 钛金 PSU)', '与上部平衡重心，向直流母排下区 (1400A) 供电'],
      ['U08–U11', 'BBU / 超级电容储能框', '集成储能 (~65 J/GPU) + 电源刹车口', '电源框内置扩容储能平滑 AI 尖峰，尾部 RJ45 支持 Power Brake 紧急降功率'],
      ['U01–U07', '抗震底座 (Seismic Bracing) & 液冷接口', '红蓝主接口 + 抗震支架 + 漏液传感', '官方 Figure 2 底部抗震结构，承重 ~1.58 吨并承接外部 CDU 并联管路']
    ],
    mathProof: [
      { title: '为什么刚好是 5,184 根铜缆？', formula: '72 GPU × 18 条 NVLink 5 链路 × 4 对双轴差分铜缆 (2 TX + 2 RX, 200G PAM4) = 5,184 根', detail: '每托盘 4 卡尾部有 4 个专用盲插连接器（每托盘 288 对铜缆 × 18 托盘 = 5,184 根），总长超 2 英里 (3.2 km)，相比光互联省电约 20 kW/柜。' },
      { title: '为什么整柜 NVLink 恰好是 130 TB/s？', formula: '18 颗 NVSwitch 5 × 每颗 72 口 (直连全部 72 GPU 各 1 口) × 100 GB/s 双向 = 129.6 TB/s ≈ 130 TB/s', detail: '每颗 GPU 的 18 条链路分别插向 18 颗不同的 NVSwitch 芯片（18 × 100 GB/s = 1.8 TB/s 双向 / 900 GB/s 单向），实现 72 卡任意点对点 1 跳无阻塞通信。' },
      { title: '为什么两台 GB300 只需 72 根 Y 线或 144 根光纤？', formula: '2 柜 × 72 ConnectX-8 (800G) = 144 口 → 刚好插满 1 台 Q3400 (72 个 1.6T 双口笼) 或 2 台 Q3200 (4×36口)', detail: '两台机柜单层叶交换机即可无阻塞打通（不需要 Spine 层）；短距用 1拖2 Y型分支线仅 72 根，长距用单口 MPO 光纤为 144 根（288 是两端插头数，非线缆数）。' }
    ],
    softwareStack: [
      { name: 'Layer 5: NVIDIA AI Enterprise', role: '应用层 (NIM / AI SDK / 微服务 / NGC / Magnum IO)', desc: '面向生产级 LLM 与生成式 AI 的云原生平台，内置 NIM 推理微服务、Dynamo 分布式推理编排、TensorRT-LLM 与 NGC 优化容器目录。' },
      { name: 'Layer 4: Mission Control & Run:ai', role: '编排与自愈层 (Run:ai + Autonomous Job Recovery)', desc: 'Run:ai 采用双平面分布架构（Control Plane 跑在用户态 K8s，Cluster 组件跑在管理态 K8s），支持动态 GPU 编排；配合 Slurm 实现内存级 Checkpoint 无感故障自愈。' },
      { name: 'Layer 3: Base Command Manager (BCM)', role: '集群运维核心层 (Slurm / 漏液 / BMS / 能效)', desc: '集成 Slurm、自动化装机 (Provisioning)、资产与机柜管理、液冷漏液监控与控制、BMS 建筑管理系统对接、固件自动升级与能效功耗曲线 (Energy-Optimized Power Profiles)。' },
      { name: 'Layer 2: 遥测观测 & 诊断自愈层', role: 'Grafana/Prometheus/Loki + 自主硬件恢复', desc: '全栈遥测与日志观测（Grafana / Prometheus / Loki）联动基线压测、集群健康巡检与 Autonomous Hardware Recovery，将故障排查与恢复时间大幅压缩。' },
      { name: 'Layer 1: 裸金属 & 基础设施服务层', role: 'Base OS/Drivers + UFM (IB) + NMX-M (NVLink)', desc: '底层驱动与 OS 栈，叠加 UFM Enterprise（实时监控与 AI 治理 Quantum-X800 InfiniBand 网络）、NMX-M（专用 NVLink 交换托盘管控与遥测）以及存储/以太网服务。' },
      { name: 'Foundation: Data Center BMS (OT 集成)', role: '机房基础设施闭环层 (Tier 3 / TIA942-B)', desc: '通过客户边缘上联（eBGP + 独立 VTEP，非信任区策略隔离）与数据中心建筑管理系统 (BMS) 打通供电与液冷实时遥测。' }
    ]
  },

  superpod: {
    intro: '完整收录 NVIDIA 官方《DGX SuperPOD Reference Architecture (Featuring DGX GB300 Systems)》(dgx-spod-gb300-ra.pdf, 36页) 全部核心设计规范：以「1 SU = 8 台 DGX GB300 = 576 GPU = 1.2 MW」为标准积木，采用两层 Fat-Tree 无缝扩展至 16 SU（128 机柜 / 9,216 GPU）。',
    suKpis: [
      { k: '1 个标准扩展单元 (1 SU)', v: '8 柜 · 576 GPU', sub: '144 计算托盘 · 288 Grace CPU · 1.2 MW TDP' },
      { k: '两层 Fat-Tree 最大规模', v: '16 SU · 9,216 GPU', sub: '128 台 DGX GB300 机柜 (单套架构平滑扩展)' },
      { k: '机房可用性等级标准', v: 'Tier 3 / Rated 3', sub: 'Uptime Tier 3 / TIA942-B Rated 3 / EN50600 Class 3' },
      { k: '交付与运维模式', v: '数周级部署 (On-Prem)', sub: '客户自有部署 + NVEX 全栈支持 + Mission Control' }
    ],
    fiveSegments: [
      { name: '① Multi-node NVLink (MN-NVL / NVL5)', fabric: '物理网 1：柜内铜缆背板', hw: '9× NVLink Switch Tray (18 芯片/柜)', detail: '单卡 18 链路各连 1 颗 NVSwitch = 1.8 TB/s 双向；由专用 NVIDIA NMX-M 管控与遥测。' },
      { name: '② Compute InfiniBand Fabric', fabric: '物理网 2：计算 XDR IB 网', hw: 'Quantum-X800 Q3400-RD (144口 800G)', detail: '每 SU 配 8 台 Leaf（4 条 Rail × 每 Rail 2 台 Leaf）+ 2× C-UFM；支持自适应路由 (AR)、SHARP、SHIELD 动态自愈。' },
      { name: '③ High-Performance Storage (HPS)', fabric: '物理网 3：Spectrum-4 以太网', hw: 'SN5600D (64口 800GbE) · BF3240 口1', detail: '每个计算托盘独享 1 条 400Gbps (/31) RoCEv2 存储专口（不与带内做 Bond 绑定，保障存储延迟绝对可预测）。' },
      { name: '④ In-Band Management Network', fabric: '物理网 3：Spectrum-4 以太网', hw: 'SN5600D · BF3240 口2 (≥200Gbps)', detail: '独立 Access 链路负责装机、NFS 用户存储、Slurm/K8s 访问、NGC/代码库外联；另配 2× Mgmt Leaf (24×400G)。' },
      { name: '⑤ Out-of-Band (OOB) & 客户边缘上联', fabric: '物理网 4：独立 IPMI 带外网', hw: 'SN2201 (48×1G铜口) + SN5600 OOB Spine', detail: '物理隔离所有 BMC、BF3 BMC、NVSwitch COMe、Power Brake 与 PDU；通过独立 VXLAN 汇聚，客户边缘推荐 ≥2× 100GbE DR1 + eBGP 宣告带内/带外/BMS 路由。' }
    ],
    ibScaleHeaders: ['GPU 总规模', 'SU 数量 (8柜/SU)', '单 SU IB Leaf (Q3400-RD)', 'IB Leaf 总数', 'IB Spine 总数 (两层 Fat-Tree)'],
    ibScaleRows: [
      ['576 GPUs (基准)', '1 SU (8 柜)', '8 台 (4 Rail × 2)', '8 台', '0 台 (单 SU 扩展按需配 Spine)'],
      ['1,152 GPUs', '2 SUs (16 柜)', '8 台', '16 台', '8 台'],
      ['2,304 GPUs', '4 SUs (32 柜)', '8 台', '32 台', '18 台'],
      ['4,608 GPUs', '8 SUs (64 柜)', '8 台', '64 台', '36 台'],
      ['9,216 GPUs', '16 SUs (128 柜)', '8 台', '128 台', '72 台']
    ],
    ethScaleHeaders: ['GPU 总规模', 'SU 数量', 'ETH Spines (SN5600D)', 'Compute Leafs (4/SU)', 'Storage Leafs', '最大支持存储带宽', 'Mgmt Leaf + OOB Spine'],
    ethScaleRows: [
      ['1,152 GPUs', '2 SUs', '4 台', '8 台', '2 台', '64 × 400GbE (25.6 Tb/s)', '2 + 2'],
      ['2,304 GPUs', '4 SUs', '8 台', '16 台', '2 台', '128 × 400GbE (51.2 Tb/s)', '2 + 2'],
      ['4,608 GPUs', '8 SUs', '12 台', '32 台', '4 台', '256 × 400GbE (102.4 Tb/s)', '2 + 2'],
      ['9,216 GPUs', '16 SUs', '24 台', '64 台', '8 台', '1024 × 400GbE (409.6 Tb/s)', '2 + 2']
    ],
    ethNotes: '官方收敛比规范：每个 SN5600 Compute Leaf 经 24 条 400GbE 上联 Spine（1:3 收敛比）；每个 Storage Leaf 经 72 条 400GbE 无阻塞直连；Management Leaf 经 24× 400GbE 连接以保障集群装机与 Home 存储性能。',
    storageHeaders: ['官方存储吞吐指标 (Table 5)', 'Standard 标准档 (单模态/常驻缓存)', 'Enhanced 增强档 (多模态/十亿~万亿参数重 I/O)'],
    storageRows: [
      ['1 SU (8 柜 / 576 GPUs) 聚合系统读', '90 GB/s', '280 GB/s'],
      ['1 SU (8 柜 / 576 GPUs) 聚合系统写', '45 GB/s', '140 GB/s'],
      ['4 SUs (32 柜 / 2,304 GPUs) 聚合系统读', '360 GB/s', '1,120 GB/s'],
      ['4 SUs (32 柜 / 2,304 GPUs) 聚合系统写', '180 GB/s', '560 GB/s']
    ],
    storageTiers: [
      { title: '高性能存储 (HPS · RoCEv2)', points: ['必须选用 DGX SuperPOD 认证存储伙伴的 NVMe 并行文件系统，兼容 Grace 架构', '原生 RoCEv2 RDMA 加速，线性扩展容量与性能，支持非中断在线升级 (NDU)', '利用节点本地 RAM + 本地 4×3.84TB E1.S RAID0 闪存做透明读写缓存，支撑异步 Checkpoint、KV Cache 与 RAG 向量检索'] },
      { title: '用户与管理存储 (User Storage · NFS)', points: ['挂载在带内以太网 (In-Band Fabric)，最低需 100GbE DR1 接入', '专注高元数据性能与高 IOPS（不同于 HPS 专注大带宽并行 I/O）', '用于 Slurm 用户 Home 目录、Mission Control 高可用共享配置、日志汇集与管理临时空间'] }
    ],
    edgeDetails: [
      '• 客户边缘上联 (Customer Edge)：推荐至少 2× 100GbE DR1 单模光纤，通过独立 VTEP 与客户边界路由器建立 eBGP 对等体（宣告 In-Band、OOB 与 BMS 路由）。',
      '• 建筑管理系统 (BMS)：机房电力与液冷遥测属于非信任区 (Untrusted Zone)，经由边缘上联与 NVIDIA Mission Control 闭环联动。',
      '• 独立带外接入：默认配置由最后一对 OOB 交换机充当 “OOB Edge ToR” 直连客户 OOB 网；若无独立 OOB 上联，也可经 SN5600D Spine 做路由泄漏 (Route Leaking) 对接客户边界。'
    ]
  },

  protocols: {
    intro: '深入剖析 GB300 NVL72 最容易被忽略却决定整机上限的三大底层硬核技术：行业首颗内置 48-lane PCIe Gen6 交换机的 ConnectX-8 SuperNIC、6 大高速总线/协议物理层对比，以及 Blackwell Ultra B300 芯片内部 4 大专用硬件加速引擎。',
    cx8Highlights: [
      { k: '内置 PCIe Gen6 交换', v: '48 Lanes (64 GT/s)', sub: '业界首创！省去主板独立 PCIe 交换芯片 (PEX)' },
      { k: '单卡 PCIe Gen6 x16', v: '128单 / 256双 GB/s', sub: '2× PCIe Gen5 · PAM4 + FLIT 256B 编码' },
      { k: '网络线速与双协议', v: '800 Gb/s 单向', sub: '1.6 Tb/s 双向 · Quantum-X800 IB / Spectrum-X' },
      { k: '零 CPU 旁路直通', v: 'GPUDirect RDMA + GDS', sub: '网卡/NVMe 直写 B300 HBM3e，彻底绕过 CPU' }
    ],
    protocolHeaders: ['互联协议', '调制与编码', '单通道速率', '典型链路带宽 (单向 / 双向)', '缓存一致性', '在 GB300 中的角色'],
    protocolRows: [
      ['NV-HBI 硅桥', 'CoWoS-L 封装内互连', '超密并行微凸块', '5 TB/s 单向 / 10 TB/s 双向', '完全一致', 'B300 双满光罩硅片合二为一'],
      ['NVLink 5 (×18)', '200G PAM4 + 轻量 FEC', '200 Gbps / 差分对', '900 GB/s 单向 / 1,800 GB/s 双向', '支持统一寻址', '72 GPU 柜内无阻塞铜缆 Scale-Up'],
      ['NVLink-C2C', '低功耗高密片间互连', '40 Gbps / 线', '单CPU 450单 / 900双 GB/s (每卡225单/450双)', '完全硬件一致', 'Grace CPU ↔ B300 GPU 共享内存池'],
      ['PCIe Gen6 x16', 'PAM4 + FLIT 256B + FEC', '64 GT/s / Lane', '128 GB/s 单向 / 256 GB/s 双向', 'DMA / ATS', 'B300 ↔ CX-8 交换机 ↔ Grace 主机总线'],
      ['PCIe Gen5 x4', 'NRZ + 128b/130b', '32 GT/s / Lane', '16 GB/s 单向 / 32 GB/s 双向', 'DMA / GDS', '前端 8× E1.S NVMe SSD 接入 CX-8'],
      ['800G XDR IB / RoCE', '4× 200G PAM4 (OSFP)', '200 Gbps / 通道', '100 GB/s 单向 / 200 GB/s 双向', 'RDMA 零拷贝', 'ConnectX-8 跨机柜 1-Hop Scale-Out']
    ],
    cx8Details: [
      {
        badge: 'CONNECTX-8 SUPERNIC ARCHITECTURE',
        title: '为什么 ConnectX-8 内置 PCIe Gen6 交换机是革命性设计？',
        items: [
          ['消除外置 PCIe Switch', '传统 AI 服务器需额外贴装高功耗 Broadcom PCIe 交换芯片；CX-8 单芯片集成 48 条 PCIe Gen6 通道，直接充当 B300 GPU、Grace CPU 与本地 E1.S NVMe SSD 之间的高速枢纽'],
          ['GPUDirect RDMA 线速直通', '跨机柜 AllReduce 梯度数据经 800G OSFP 进入 CX-8 后，直接沿 PCIe Gen6 x16 (256 GB/s 双向) 写入 B300 HBM3e，完全不经过 Grace CPU 内存拷贝'],
          ['GPUDirect Storage (GDS)', '前端 E1.S NVMe 固态硬盘（PCIe Gen5 x4）直接挂载到 CX-8 下行口，大模型权重与数据集直接通过 CX-8 内部交换路由进 B300 显存，释放 CPU 算力'],
          ['网内计算与拥塞控制', '原生硬件加速 SHARP v4、自适应路由 (Adaptive Routing)、基于遥测的精密拥塞控制 (PCC) 以及线速 IPsec / TLS / MACsec 加密']
        ]
      },
      {
        badge: 'NVLINK 5 PHYSICAL LAYER SECRETS',
        title: 'NVLink 5 为什么用 5,184 根无源铜缆而不用光纤？',
        items: [
          ['功耗狂省 ~20 kW/柜', '若把 130 TB/s 柜内互联换成光模块，光收发器与 DSP 芯片将额外吞掉 ~20 kW 功耗和巨额成本；无源铜缆本身 0 功耗！'],
          ['亚微秒级超低延迟', '省去光电转换 (E/O-O/E) 与长 FEC 编解码，GPU 跨托盘访问另一颗 GPU 的 HBM3e 延迟极低，72 卡真正如同一张巨卡'],
          ['极高可靠性 (MTBF)', '光模块是超大规模 AI 集群最常见的故障源之一；模块化铝制无源铜缆盒出厂预检，彻底消除几百个机内光模块链路闪断风险'],
          ['带宽密度碾压 PCIe', '单卡 NVLink 5 双向 1,800 GB/s = 7× PCIe Gen6 x16 (256 GB/s) = 14× PCIe Gen5 x16 (128 GB/s)']
        ]
      }
    ],
    b300Engines: [
      { name: '2nd-Gen Transformer Engine + 2× Attention SFU', badge: '1.5× FP4 稠密 · 2× 注意力', desc: '原生支持细粒度微张量缩放 (Micro-Tensor Scaling) FP4 精度，同时将处理 Softmax/超越函数的特殊功能单元 (SFU) 吞吐翻倍，专为 DeepSeek-R1 等长上下文推理与 MoE 架构优化。' },
      { name: '800 GB/s 硬件解压引擎 (Decompression Engine)', badge: 'LZ4 / Snappy / Deflate', desc: 'B300 片上专用硬件解压单元，最高 800 GB/s 线速直接解压来自 E1.S NVMe 或并行存储的压缩训练语料与数据库分片，彻底消除 CPU 解压瓶颈。' },
      { name: 'RAS 预测性自愈引擎 (Reliability Engine)', badge: '芯片级 AI 故障预测', desc: '内置全芯片实时遥测与 AI 预测诊断引擎，在内存单元退化、静默数据错误 (SDC) 或逻辑异常触发崩溃前提前隔离与页退服，保障万卡集群数周连续训练不中断。' },
      { name: '机密计算引擎 (Confidential Computing)', badge: '全线速硬件加密隔离', desc: '业界首个支持全性能无损加密的 AI 机密计算架构，采用硬件可信执行环境 (TEE) 保护正在训练/推理中的万亿参数模型权重与企业私密数据，连宿主机管理员亦无法窥探。' }
    ]
  }
};
