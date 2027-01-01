import * as THREE from 'three';

// 100% Verified Official NVIDIA DGX B200 Datasheet Specifications (10U Air-Cooled 8-GPU Server)
// Dimensions: 444 mm H x 482.2 mm W x 897.1 mm D | Weight: 142.4 kg (313.9 lbs)
// GPUs: 8x B200 SXM6 (180GB HBM3e each = 1,440GB total, 8 TB/s each = 64 TB/s, 1,000W TDP air-cooled)
// NVSwitch: 2x 5th-Gen NVSwitch -> 900 GB/s uni / 1,800 GB/s bi per GPU -> 7.2 TB/s uni / 14.4 TB/s bi total
// FLOPS: FP4 72 Dense / 144 Sparse PF; FP8 36 Dense / 72 Sparse PF; BF16 18 Dense / 36 Sparse PF
// CPUs: 2x Intel Xeon Platinum 8570 (56 cores x 2 = 112 cores, 2.1-4.0 GHz), 2TB std / 4TB max DDR5 (32 DIMMs)
// Networking: 4x OSFP (8x single-port 400Gb/s ConnectX-7 VPI = 3.2 Tb/s uni) + 2x dual-port 400Gb/s BlueField-3 QSFP112
// Storage: 2x 1.92TB M.2 NVMe RAID1 (OS) + 8x 3.84TB U.2 NVMe SEDs RAID0 (30.72TB cache)
// Power & Cooling: ~14.3 kW max, 6x 3.3 kW Hot-Swap PSUs (5+1 redundancy), 5x Dual-Rotor Front Fan Modules

export const B200_HIERARCHY = {
  chassis: [
    { id: 'b200_bezel', uRange: 'Front', name: 'DGX 经典金色蜂窝前面板', short: '磁吸高通透导流罩', color: '#d4af37', specKey: 'b200_bezel' },
    { id: 'b200_fans', uRange: 'Front', name: '5× 热插拔双转子暴力风扇墙', short: '14.3 kW 前进后出风道', color: '#38bdf8', targetMode: 'cooling', specKey: 'b200_fans' },
    { id: 'b200_ssds', uRange: 'Front', name: '8× 3.84TB U.2 NVMe (RAID0)', short: '30.72 TB 本地高速缓存', color: '#a855f7', targetMode: 'host', specKey: 'b200_ssds' },
    { id: 'b200_host_tray', uRange: 'Top 4U', name: '上层主机主板抽屉 (2× Xeon)', short: '112核 + 2–4TB DDR5', color: '#0ea5e9', targetMode: 'host', specKey: 'b200_host_tray' },
    { id: 'b200_hgx_tray', uRange: 'Bot 6U', name: '下层 HGX B200 8卡核心底板', short: '8× B200 + 2× NVSwitch 5', color: '#76b900', targetMode: 'hgx', specKey: 'b200_hgx_tray' },
    { id: 'b200_nics', uRange: 'Rear Top', name: '8× ConnectX-7 + 2× BlueField-3', short: '4× OSFP (8×400G) + 4×400G', color: '#00f5d4', targetMode: 'host', specKey: 'b200_nics', camPreset: 'rear' },
    { id: 'b200_psus', uRange: 'Rear Bot', name: '6× 3.3kW 热插拔电源 (5+1)', short: '19.8kW 装机 · 14.3kW 峰值', color: '#f59e0b', targetMode: 'cooling', specKey: 'b200_psus', camPreset: 'rear' }
  ]
};

export const B200_SPECS = {
  chassis_overview: {
    category: '10U AIR-COOLED FLAGSHIP · NVIDIA DGX B200',
    title: 'NVIDIA DGX B200 10U 8卡服务器',
    subtitle: '全球最畅销的标准机房风冷 Blackwell 8 卡旗舰训推一体机',
    specs: [
      { k: '物理尺寸 / 重量', v: '10U (444×482×897mm) · 142.4kg' },
      { k: 'GPU & 显存总量', v: '8× B200 · 1,440GB HBM3e' },
      { k: 'FP4 算力 (稠/稀)', v: '72 / 144 PFLOPS' },
      { k: 'FP8 / BF16 算力', v: '36/72 PF · 18/36 PF' },
      { k: 'NVLink 5 8卡域', v: '7.2单 / 14.4双 TB/s' },
      { k: '最大功耗 / 散热', v: '~14.3 kW · 6×3.3kW · 全风冷' }
    ],
    desc: 'DGX B200 将 8 颗 1,000W 级双硅片 Blackwell B200 GPU 塞进标准 19 英寸 10U 风冷机箱中：无需液冷改造即可直接上架传统数据中心机柜。采用经典双层抽屉式模块化架构——上层 4U 负责双路 Intel Xeon 8570 + 2–4TB DDR5 与高速网卡，下层 6U 专供 HGX B200 底板与巨型铜鳍均热板散热塔。',
    actionLabel: '❖ 拆解 HGX B200 8卡核心底板',
    actionMode: 'hgx',
    subparts: [
      { id: 'b200_hgx_tray', name: 'HGX B200 8卡底板 (下层 6U)', detail: '8× B200 SXM6 (180GB/卡) + 2× 第五代 NVSwitch', mode: 'hgx' },
      { id: 'b200_host_tray', name: '双路 Xeon 8570 主板 & 网卡 (上层 4U)', detail: '112核 CPU + 32 DDR5 + 8× CX-7 + 2× BF-3', mode: 'host' },
      { id: 'b200_fans', name: '5× 双转子暴力风扇 & 6× 3.3kW 电源', detail: '14.3 kW 全风冷前吸后排散热 + 5+1 电源冗余', mode: 'cooling' }
    ]
  },

  hgx_overview: {
    category: 'HGX B200 BASEBOARD · 8× SXM6 + 2× NVSWITCH 5',
    title: 'HGX B200 8卡计算底板爆炸图',
    subtitle: '1,440 GB HBM3e (64 TB/s 聚合) · 14.4 TB/s NVLink 5 双向全互连',
    specs: [
      { k: '8× B200 SXM6', v: '每卡 180GB HBM3e (8 TB/s)' },
      { k: '双硅片 NV-HBI', v: '5单 / 10双 TB/s (2,080亿晶体管)' },
      { k: '2× NVSwitch 5', v: '7.2单 / 14.4双 TB/s 全互连' },
      { k: '单卡 NVLink 5', v: '900单 / 1,800双 GB/s' },
      { k: '单卡风冷 TDP', v: '~1,000 W (巨型均热板铜鳍塔)' },
      { k: '主机通道', v: '8× PCIe Gen5 x16 (每卡 64单/128双 GB/s)' }
    ],
    desc: 'HGX B200 底板是整台服务器的心脏：8 颗双满光罩封装的 B200 GPU 呈 2×4 阵列排布，底板中央直接集成 2 颗第五代 NVSwitch 芯片（相比前代 HGX H100 的 4 颗 NVSwitch 减半却实现翻倍 14.4 TB/s 带宽！），上方覆盖 8 座高密度铲齿纯铜均热板风冷塔。',
    subparts: [
      { id: 'hgx_gpus', name: '8× NVIDIA B200 SXM6 GPU', detail: '双硅片 10 TB/s · 单卡 180GB HBM3e @ 8 TB/s · 1,000W' },
      { id: 'hgx_nvswitch', name: '2× 第五代 NVSwitch ASIC', detail: '单颗 500 亿晶体管 · 8 卡全互连 14.4 TB/s 双向' },
      { id: 'hgx_heatsinks', name: '8× 巨型纯铜铲齿均热板散热塔', detail: '专为 1,000W 风冷设计的 3D 均热板 + 热管阵列' },
      { id: 'hgx_pcb', name: 'HGX B200 高层数大电流底板 PCB', detail: '超厚铜层供电 + 8 组 NVLink 5 超低损高速走线' }
    ]
  },

  host_overview: {
    category: 'UPPER MOTHERBOARD DRAWER · CPU + RAM + NIC',
    title: '上层双路 Xeon 8570 主板 & 高速网卡',
    subtitle: '2× Xeon 8570 (112核) + 2–4TB DDR5 + 8× CX-7 + 2× BlueField-3',
    specs: [
      { k: '主机 CPU', v: '2× Intel Xeon Platinum 8570 (112核)' },
      { k: '系统内存', v: '2 TB 标配 / 4 TB 选配 (32× DDR5)' },
      { k: '计算网络 (East-West)', v: '8× 400G ConnectX-7 (4×双口OSFP)' },
      { k: '存储/带内网络', v: '2× 双口 400G BlueField-3 DPU' },
      { k: '本地 NVMe 存储', v: '8× 3.84TB U.2 RAID0 + 2× 1.92TB M.2' },
      { k: '带外管理口', v: '1GbE BMC (Redfish/IPMI) + 10GbE' }
    ],
    desc: '上层主机抽屉采用成熟稳健的 x86 双路第五代至强平台，通过 PCIe Gen5 交换复杂芯片组对接下层 8 颗 B200 与 8 颗 ConnectX-7 400G 网卡（实现 1:1 GPU-NIC 对齐的 GPUDirect RDMA 拓扑），彻底兼容现有企业级 x86 软件与集群生态。',
    subparts: [
      { id: 'host_cpus', name: '2× Intel Xeon Platinum 8570', detail: '每颗 56 核 (共 112 核) · 2.1–4.0 GHz · PCIe Gen5' },
      { id: 'host_dimms', name: '32× DDR5 ECC 系统内存槽', detail: '标配 2 TB / 最高支持 4 TB 大内存池' },
      { id: 'host_cx7', name: '8× ConnectX-7 400G VPI (4× OSFP)', detail: '每 GPU 独享 400Gb/s (单机 3.2单/6.4双 Tb/s)' },
      { id: 'host_bf3', name: '2× 双口 400G BlueField-3 DPU', detail: '存储 RoCEv2 与带内管理硬件卸载 (1.6 Tb/s 单向)' },
      { id: 'host_storage', name: '8× 3.84TB U.2 + 2× 1.92TB M.2', detail: '30.72 TB RAID0 本地缓存 + RAID1 系统盘' }
    ]
  },

  cooling_overview: {
    category: 'AIRFLOW & REDUNDANT POWER · 14.3 kW',
    title: '5 风扇暴力风道 & 6× 3.3kW 电源框',
    subtitle: '无需改造液冷机房 · 5+1 冗余支持单电源故障不停机',
    specs: [
      { k: '整机最大功耗', v: '~14.3 kW (典型训练 12–13.5 kW)' },
      { k: '电源模块配置', v: '6× 3.3 kW 热插拔 (5+1 冗余)' },
      { k: '交流输入规格', v: '200–240V AC · 16A/路 · 50–60Hz' },
      { k: '散热风墙', v: '5× 10U 热插拔双转子对旋风扇' },
      { k: '风道走向', v: '冷通道前吸 → 均热板塔 → 热通道后排' },
      { k: '机房适配性', v: '标准 19 英寸风冷机柜直接上架' }
    ],
    desc: '为了在纯风冷条件下压住 8 颗 1,000W B200 GPU 和双路至强总共 14.3 kW 的热耗，DGX B200 把机箱加高至 10U（比传统 8U H100 多出 2U 散热空间），前置 5 组高静压双转子热插拔风扇墙暴力吹透下层 6U 巨型铜鳍散热塔；尾部 6 块 3.3 kW 电源采用 5+1 冗余，5 块即可扛满 16.5 kW 轻松覆盖 14.3 kW 峰值。',
    subparts: [
      { id: 'cool_fanwall', name: '5× 高静压双转子风扇模组', detail: '前端免工具热插拔 · 智能 PWM 按 GPU 结温调速' },
      { id: 'cool_psubay', name: '6× 3.3 kW 钛金热插拔电源 (5+1)', detail: '总装机 19.8 kW · 5 路即可满足 14.3 kW 满载' }
    ]
  }
};

export const B200_SUBPARTS = {
  b200_bezel: { category: 'DGX SIGNATURE BEZEL', title: 'DGX 经典金色蜂窝前面板', subtitle: '标志性金黑三角微孔高通透导流罩', specs: [{ k: '设计风格', v: 'NVIDIA DGX 阳极金几何栅格' }, { k: '拆装方式', v: '无工具磁吸快拆（露风扇与 U.2）' }], desc: '兼顾极高开孔率（降低风阻保证 14.3 kW 进风量）与防尘 EMI 屏蔽，拆下前面板即可热插拔 5 组风扇与 8 块 U.2 NVMe 硬盘。' },
  b200_fans: { category: 'COOLING FAN WALL', title: '5× 热插拔双转子暴力风扇', subtitle: '10U 高静压前吸后排强力散热墙', specs: [{ k: '模组数量', v: '5 组大型双转子对旋风扇' }, { k: '散热能力', v: '纯风冷压制 14.3 kW 整机热耗' }], desc: '支持单风扇故障不停机热插拔，风扇失效瞬间其余风扇自动拉满转速保护 B200 不降频。' },
  b200_ssds: { category: 'LOCAL NVME CACHE', title: '8× 3.84TB U.2 NVMe (RAID0)', subtitle: '30.72 TB 硬件加密企业级本地数据缓存', specs: [{ k: '总缓存容量', v: '30.72 TB (8 × 3.84 TB SED)' }, { k: '接口总线', v: 'PCIe Gen4/5 NVMe U.2 热插拔' }], desc: '紧贴前端高速缓存训练数据集与 Checkpoint，减少反复读取远端并行存储的开销。' },
  b200_host_tray: { category: 'UPPER 4U HOST TRAY', title: '上层双路 Xeon 8570 主板抽屉', subtitle: '112 核主机 CPU + 2–4 TB DDR5 + PCIe 交换', specs: [{ k: 'CPU 配置', v: '2× Xeon 8570 (112 核)' }, { k: '内存配置', v: '2 TB 标配 / 4 TB 选配 (32 槽)' }], desc: '独立模块化抽屉结构，向上/向后抽出即可维护 CPU、DDR5 内存与 M.2 系统盘。' },
  b200_hgx_tray: { category: 'LOWER 6U GPU TRAY', title: '下层 HGX B200 8卡核心底板', subtitle: '8× B200 SXM6 + 2× 第五代 NVSwitch', specs: [{ k: '显存总量', v: '1,440 GB HBM3e (64 TB/s)' }, { k: '8卡互联', v: '7.2单 / 14.4双 TB/s NVLink 5' }], desc: '整机核心算力底座，支持 8 卡全互连 14.4 TB/s 双向带宽，FP4 稀疏算力高达 144 PFLOPS。' },
  b200_nics: { category: 'CLUSTER NETWORKING', title: '8× ConnectX-7 + 2× BlueField-3', subtitle: '每 GPU 独享 400G 计算口 + 双口 400G 存储/管理卸载', specs: [{ k: '计算网络', v: '4× 双口 OSFP = 8× 400Gb/s CX-7' }, { k: '存储/管理', v: '2× 双口 400Gb/s BlueField-3' }], desc: '计算网总出口 3.2 Tb/s 单向（6.4 Tb/s 双向），采用 Rail-Optimized 轨道优化对接 Quantum-2 NDR 400G InfiniBand 或 Spectrum-X 以太网。' },
  b200_psus: { category: 'REDUNDANT POWER', title: '6× 3.3 kW 热插拔电源 (5+1)', subtitle: '总容量 19.8 kW · 满足 14.3 kW 峰值 5+1 冗余', specs: [{ k: '单模块功率', v: '3,300 W @ 200–240V AC (16A)' }, { k: '冗余架构', v: '5+1 冗余 (支持单路故障不停机)' }], desc: '布置在机箱尾部底层，直接向 HGX B200 与上层主机主板输送高稳定直流电。' },
  hgx_gpus: { category: 'BLACKWELL SXM6 · ×8', title: '8× NVIDIA Blackwell B200 GPU', subtitle: '双硅片 CoWoS-L 封装 · 单卡 180GB HBM3e @ 8 TB/s', specs: [{ k: '单卡显存 / 带宽', v: '180 GB HBM3e · 8 TB/s' }, { k: '单卡 FP4 (稠/稀)', v: '9 / 18 PFLOPS' }, { k: '单卡 FP8 / BF16', v: '4.5/9 PF · 2.25/4.5 PF' }, { k: '单卡 TDP / NVLink', v: '1,000 W · 900单/1800双 GB/s' }], desc: '风冷版 B200 SXM6 功耗控制在 1,000W（略低于液冷 GB200 的 1,200W 与 GB300 的 1,400W），换取无需液冷即可上架通用机房的极强部署弹性。' },
  hgx_nvswitch: { category: '5TH-GEN NVSWITCH · ×2', title: '2× 第五代 NVSwitch ASIC', subtitle: '单芯片 500 亿晶体管 · 8 卡全互连 14.4 TB/s 双向', specs: [{ k: '芯片数量', v: '2 颗 (较 H100 4 颗减半、带宽翻倍)' }, { k: '整板互联带宽', v: '7.2单 / 14.4双 TB/s (SHARP v4)' }], desc: '每颗 B200 通过 18 条 NVLink 5 链路接入这两颗底板集成的 NVSwitch 5 芯片，使 8 张卡如同一张 1.44 TB 显存的巨型 GPU。' },
  hgx_heatsinks: { category: 'VAPOR-CHAMBER COOLING', title: '8× 巨型纯铜铲齿均热板散热塔', subtitle: '压制单卡 1,000W 极端风冷热流密度的核心秘诀', specs: [{ k: '散热工艺', v: '3D 真空均热板 + 密集铲齿铜鳍' }, { k: '占据空间', v: '充分利用 10U 机箱下层 6U 高度' }], desc: '这就是 DGX B200 从 8U 长高到 10U 的根本原因：额外的 2U 高度全部留给了这 8 座巨型风冷均热板散热塔，确保纯风冷下满载不降频。' },
  hgx_pcb: { category: 'HGX B200 BASEBOARD PCB', title: 'HGX B200 多层高速大电流底板', subtitle: '20+ 层超低损 PCB + 大电流 VRM 供电阵列', specs: [{ k: '走线速率', v: '200G PAM4 NVLink 5 差分对' }, { k: '供电承载', v: '8,000W+ 纯 GPU 核心供电底座' }], desc: '直接把 8 颗 B200 与 2 颗 NVSwitch 5 集成在同一块超厚铜高速底板上，无需外部线缆即可跑满 14.4 TB/s 双向带宽。' },
  host_cpus: { category: 'DUAL X86 HOST CPUS', title: '2× Intel Xeon Platinum 8570', subtitle: '第五代至强可扩展处理器 · 共 112 核', specs: [{ k: '核心与频率', v: '56 核 × 2 = 112 核 · 2.1–4.0 GHz' }, { k: '扩展总线', v: 'PCIe Gen5 x80 / 颗 · UPI 互联' }], desc: '兼容全球最广泛的 x86 企业软件栈、虚拟化与数据预处理管线，驱动下层 8 颗 B200 高效运转。' },
  host_dimms: { category: 'SYSTEM DDR5 MEMORY', title: '32× DDR5 ECC 内存插槽', subtitle: '标配 2 TB / 最高支持 4 TB 大容量主机内存', specs: [{ k: '标配 / 最大容量', v: '2 TB 标配 / 4 TB 最大' }, { k: '通道架构', v: '每 CPU 8 通道 DDR5 (共 16 通道)' }], desc: '充裕的主机 DDR5 内存为数据加载、特征工程与异步 Checkpoint 缓冲提供支撑。' },
  host_cx7: { category: 'EAST-WEST COMPUTE NICS', title: '8× ConnectX-7 400Gb/s VPI', subtitle: '通过 4 个双口 OSFP 笼子引出 8 路 400G 算力网', specs: [{ k: '单卡速率', v: '400 Gb/s 单向 (50单/100双 GB/s)' }, { k: '整机计算出口', v: '3.2单 / 6.4双 Tb/s (IB / Eth)' }], desc: '每颗 B200 GPU 配 1 颗独立 ConnectX-7 网卡，组成标准 8-Rail 轨道优化多机集群。' },
  host_bf3: { category: 'STORAGE & IN-BAND DPUS', title: '2× 双口 400G BlueField-3 DPU', subtitle: '专职高速存储访问、安全隔离与带内管理卸载', specs: [{ k: '接口规格', v: '2× 双口 QSFP112 (4× 400Gb/s)' }, { k: '核心作用', v: '卸载存储、加密、防火墙与网络虚拟化' }], desc: '将存储与管理流量从计算网卡中彻底剥离，保障多机分布式训练不抖动。' },
  host_storage: { category: 'LOCAL NVME SUBSYSTEM', title: '8× 3.84TB U.2 + 2× 1.92TB M.2', subtitle: '30.72 TB 本地高速缓存 + RAID1 冗余系统盘', specs: [{ k: '数据缓存盘', v: '8× 3.84 TB NVMe U.2 SEDs (RAID0)' }, { k: '操作系统盘', v: '2× 1.92 TB NVMe M.2 (RAID1)' }], desc: '系统盘做 RAID1 确保单盘损坏不宕机，8 块 U.2 做 RAID0 榨干本地数据集读取带宽。' },
  cool_fanwall: { category: '10U HIGH-STATIC FAN WALL', title: '5× 高静压双转子热插拔风扇', subtitle: '前置强力抽风墙 · 压制 14.3 kW 风冷热耗', specs: [{ k: '风扇配置', v: '5 组大型双转子对旋热插拔模组' }, { k: '维护特性', v: '前抽热插拔，N+1 故障冗余保护' }], desc: '高静压风流穿透密集铜鳍散热塔，是标准风冷机房部署 Blackwell 8 卡机的关键保障。' },
  cool_psubay: { category: '6× 3.3kW PSU BAY (5+1)', title: '6× 3.3 kW 热插拔电源框', subtitle: '19.8 kW 装机容量 · 5+1 冗余稳撑 14.3 kW', specs: [{ k: '单模块规格', v: '3.3 kW (200–240V AC, 16A)' }, { k: '冗余模式', v: '5+1 冗余 (5 路即达 16.5 kW)' }], desc: '标准数据中心 200–240V 交流电即可供电，无需如 GB300 般改造 50V 集中母排。' }
};

export const B200_GUIDES = {
  chassis_overview: {
    plain: '如果说 GB300 NVL72 是需要液冷改造的“巨型航空母舰”，DGX B200 就是插电即用的“标准风冷重型装甲车”：10U 高度、塞进 8 张 B200 显卡，直接放进普通机房就能跑 144 PFLOPS FP4！',
    flow: [{ t: '5× 前置风扇', c: '#38bdf8' }, { t: '上4U 双Xeon', c: '#0ea5e9' }, { t: '下6U 8×B200', c: '#76b900' }, { t: '6×3.3kW电源', c: '#f59e0b' }],
    deep: 'DGX B200 延续企业最熟悉的 8-GPU 标准节点形态，支持双路 Intel Xeon 8570 + 2–4 TB DDR5 与标准 200–240V 交流电，适合不想大动干戈改造液冷机房、却希望一步迈入 Blackwell 时代的政企与云厂商。'
  },
  hgx_overview: {
    plain: '整台服务器的算力核心板：8 张 180GB 显存的 B200 显卡通过板上 2 颗第五代 NVSwitch 彻底打通，合体成一块 1.44 TB 显存、14.4 TB/s 互联的超级大显卡！',
    flow: [{ t: '8× B200 (1.44TB)', c: '#76b900' }, { t: '2× NVSwitch 5', c: '#f97316' }, { t: '14.4 TB/s* 全互连', c: '#95e600' }],
    deep: '相较前代 HGX H100（4 颗 NVSwitch 4 实现 7.2 TB/s），HGX B200 仅需 2 颗 500 亿晶体管的 NVSwitch 5 就实现翻倍 14.4 TB/s 双向带宽（每卡 1,800 GB/s*）。'
  },
  host_overview: {
    plain: '上层 4U 主机抽屉负责“指挥和对外联络”：两颗 56 核至强 CPU 管调度，背后插满 8 张 400G 计算网卡和 2 张 400G DPU，让每张 GPU 都有专属高速出口。',
    flow: [{ t: '2× Xeon 8570', c: '#38bdf8' }, { t: 'PCIe Gen5 交换', c: '#a855f7' }, { t: '8× CX-7 (400G)', c: '#00f5d4' }],
    deep: '每个 B200 GPU 经由 PCIe Gen5 x16（64 单 / 128 双 GB/s）就近配对 1 颗 ConnectX-7 400Gb/s 网卡，支持 GPUDirect RDMA 跨机直通；另有 2 颗双口 BlueField-3 专责存储与带内管理。'
  },
  cooling_overview: {
    plain: '风冷压住 14.3 kW 靠两招：机箱长高到 10U 给显卡塞超大铜散热塔 + 前面 5 个暴力双转子风扇狂吹；后面 6 块 3.3 kW 电源“5 用 1 备”，坏 1 块照常满载跑！',
    flow: [{ t: '冷风前吸', c: '#38bdf8' }, { t: '8× 1000W 铜塔', c: '#d97742' }, { t: '热风后排', c: '#f43f5e' }, { t: '5+1 供电冗余', c: '#f59e0b' }],
    deep: '相比 142 kW 液冷 GB300 NVL72，单台 14.3 kW 的 DGX B200 在普通 15–20 kW/柜风冷机房即可放 1 台（高密风冷机柜可放 2 台），极大降低了基础设施门槛。'
  },
  hgx_gpus: { plain: '8 颗双硅片 B200 显卡，每颗 180 GB HBM3e 显存、8 TB/s 显存带宽，风冷版功耗压在 1,000 W。', flow: [{ t: '双Die 10TB/s*', c: '#facc15' }, { t: '180GB HBM3e', c: '#00f5d4' }, { t: '9稠/18稀 PF FP4', c: '#95e600' }], deep: '总显存 1.44 TB 可单机轻松装下 DeepSeek-R1 671B（FP8/FP4）完整模型权重及超大并发 KV Cache。' },
  hgx_nvswitch: { plain: '焊在底板上的 2 颗超级交换芯片，让 8 张 B200 之间任意两张都能 1,800 GB/s* 全速对话。', flow: [{ t: '8× B200', c: '#76b900' }, { t: '2× NVSwitch 5', c: '#f97316' }, { t: '14.4 TB/s* 双向', c: '#95e600' }], deep: '支持 SHARP v4 硬件网内归约，单节点内 TP=8 张量并行几乎无通信损耗。' },
  hgx_heatsinks: { plain: '8 座专为 1,000W 打造的巨型纯铜均热板风冷散热塔，这也是 DGX B200 必须做到 10U 高的秘密。', flow: [{ t: '1,000W 芯片热源', c: '#f43f5e' }, { t: '3D 均热板铜塔', c: '#d97742' }, { t: '暴力风流带走', c: '#38bdf8' }], deep: '底座真空均热板快速将双满光罩高热流密度均匀扩散至数十片密集铲齿紫铜鳍片。' },
  hgx_pcb: { plain: '承载 8,000W 显卡功耗与 14.4 TB/s 高速走线的“超级巨无霸电路板”。', flow: [{ t: '厚铜大电流层', c: '#f59e0b' }, { t: '200G PAM4 走线', c: '#95e600' }], deep: '将 8 颗 SXM6 显卡与 2 颗 NVSwitch 直接焊装互联，免去任何机内 NVLink 线缆。' },
  host_cpus: { plain: '两颗 56 核 Intel 第五代至强旗舰 CPU（共 112 核），负责操作系统、数据预处理与任务调度。', flow: [{ t: '2× Xeon 8570', c: '#38bdf8' }, { t: '112核 x86 生态', c: '#0ea5e9' }], deep: '无需移植 Arm 代码，原生无缝运行全部企业级 x86 AI/HPC 工具链。' },
  host_dimms: { plain: '32 条 DDR5 内存插槽，标配 2 TB、最高 4 TB，为数据加载与模型预处理提供超大内存池。', flow: [{ t: '32× DDR5 槽', c: '#a855f7' }, { t: '2–4 TB 主机内存', c: '#c084fc' }], deep: '16 通道高带宽 DDR5 内存配合双路至强，确保数据喂给下层 8 张 B200 不卡顿。' },
  host_cx7: { plain: '8 张 400G 高速网卡（做成 4 个双口 OSFP），每张 B200 独享一条 400Gb/s 跨机高速通道。', flow: [{ t: '8× 400G CX-7', c: '#00f5d4' }, { t: '3.2单/6.4双 Tb/s', c: '#38bdf8' }], deep: '支持 InfiniBand NDR 400G 与 400GbE Spectrum-X 以太网双协议（VPI），多台 DGX B200 可组成千卡集群。' },
  host_bf3: { plain: '2 张双口 400G BlueField-3 协处理器网卡，专门包办高速存储读取和网络加密安全。', flow: [{ t: '2× 双口 BF-3', c: '#a855f7' }, { t: '1.6单 Tb/s 存储/带内', c: '#c084fc' }], deep: '让存储流量与计算网卡物理隔离，避免 Checkpoint 写入拖慢分布式训练。' },
  host_storage: { plain: '前面插 8 块 3.84TB 固态盘组成 30.72TB 极速缓存池，另有 2 块 M.2 互为备份装操作系统。', flow: [{ t: '2× M.2 RAID1 OS', c: '#94a3b8' }, { t: '8× U.2 30.72TB 缓存', c: '#facc15' }], deep: '热插拔 U.2 SED 支持硬件自加密，兼顾企业级数据合规与高速本地缓存。' },
  b200_bezel: { plain: 'NVIDIA DGX 家族标志性的阳极金三角蜂窝面板，高通透进风又能一秒磁吸拆下维护。', flow: [{ t: '阳极金导流格栅', c: '#d4af37' }, { t: '无工具磁吸快拆', c: '#95e600' }], deep: '兼顾极低进风阻力、防尘与机房辨识度。' },
  b200_fans: { plain: '前置 5 组大型热插拔双转子风扇，负责把冷风暴力吹过 10U 机箱内部压住 14.3 kW 热量。', flow: [{ t: '5× 双转子风扇', c: '#38bdf8' }, { t: 'N+1 热插拔冗余', c: '#95e600' }], deep: '智能 BMC 闭环按 8 颗 GPU 结温动态调节风速，平衡散热与噪音。' },
  b200_ssds: { plain: '前部 8 块 3.84 TB 企业级 U.2 固态硬盘（共 30.72 TB RAID0），就近加速大模型数据集读取。', flow: [{ t: '8× 3.84TB U.2', c: '#a855f7' }, { t: '30.72TB RAID0', c: '#facc15' }], deep: '前抽热插拔维护，支持 SED 硬件加密。' },
  b200_host_tray: { plain: '上层 4U 主机抽屉：装有 2 颗 56 核至强 CPU、32 条 DDR5 内存槽与 M.2 系统盘。', flow: [{ t: '2× Xeon 8570', c: '#38bdf8' }, { t: '2–4TB DDR5', c: '#a855f7' }], deep: '与下层 6U GPU 抽屉上下分层解耦，大幅降低现场维修拆装时间。' },
  b200_hgx_tray: { plain: '下层 6U 核心抽屉：8 颗 B200 GPU + 2 颗 NVSwitch 5 + 8 座巨型铜鳍均热板散热塔。', flow: [{ t: '8× B200 SXM6', c: '#76b900' }, { t: '14.4 TB/s* NVLink 5', c: '#f97316' }], deep: '双击即可进入 HGX B200 独立精细爆炸图查看全部 8 颗双硅片 GPU。' },
  b200_nics: { plain: '机箱尾部上层插满 8 张 400G ConnectX-7（4 个双口 OSFP）和 2 张双口 400G BlueField-3。', flow: [{ t: '8× 400G 计算口', c: '#00f5d4' }, { t: '4× 400G 存储/管理', c: '#a855f7' }], deep: '标准 1:1 GPU-NIC 对齐架构，支持无缝组建千卡级 DGX B200 SuperPOD。' },
  b200_psus: { plain: '机箱尾部下层 6 块 3.3 kW 热插拔电源，采用 5+1 冗余，5 块即可稳撑 14.3 kW 满载。', flow: [{ t: '200–240V AC', c: '#f59e0b' }, { t: '6× 3.3kW (5+1)', c: '#facc15' }], deep: '直接接入普通机房 200–240V 工业 PDU 即可开跑。' },
  cool_fanwall: { plain: '5 组大型双转子对旋风扇墙，是纯风冷压制 14.3 kW 热耗的动力心脏。', flow: [{ t: '5× 高静压风扇', c: '#38bdf8' }, { t: '全风冷前吸后排', c: '#f43f5e' }], deep: '支持不停机热插拔与 N+1 冗余保护。' },
  cool_psubay: { plain: '6 块 3.3 kW 钛金级热插拔电源砖，总容量 19.8 kW，单块故障系统零中断。', flow: [{ t: '6× 3.3kW PSU', c: '#f59e0b' }, { t: '14.3 kW 峰值满载', c: '#95e600' }], deep: '采用 5+1 冗余配电，支持双路 A+B 机柜 PDU 交叉接入。' }
};

export const B200_BANDWIDTH_LINKS = {
  chassis: [
    { id: 'b2_nv', group: 'nvlink', title: '下层 8× B200 ↔ 2× NVSwitch 5', value: '7.2单 / 14.4双 TB/s', sub: '单卡 900单 / 1,800双 GB/s 全互连', color: '#95e600', from: new THREE.Vector3(-0.45, 0.25, 0.15), fromOff: new THREE.Vector3(0, -0.25, 0.35), to: new THREE.Vector3(0.45, 0.25, -0.15), toOff: new THREE.Vector3(0, -0.25, 0.35), arcVec: new THREE.Vector3(0, 0.45, 0.38) },
    { id: 'b2_pcie', group: 'memory', title: '上层 2× Xeon ↔ 下层 8× B200', value: 'PCIe Gen5 x16 ×8', sub: '每卡 64单 / 128双 GB/s (合计 512单/1024双 GB/s)', color: '#a855f7', from: new THREE.Vector3(-0.22, 0.65, 0.05), fromOff: new THREE.Vector3(0, 0.42, 0), to: new THREE.Vector3(-0.22, 0.25, 0.05), toOff: new THREE.Vector3(0, -0.25, 0.35), arcVec: new THREE.Vector3(-0.45, 0.15, 0.15) },
    { id: 'b2_cx7', group: 'network', title: '8× ConnectX-7 (4× 双口 OSFP)', value: '3.2单 / 6.4双 Tb/s', sub: '每 GPU 独享 400Gb/s (50单/100双 GB/s)', color: '#00f5d4', from: new THREE.Vector3(0.28, 0.62, -0.78), fromOff: new THREE.Vector3(0, 0.32, -0.52), to: new THREE.Vector3(-0.28, 0.62, -0.78), toOff: new THREE.Vector3(0, 0.32, -0.52), arcVec: new THREE.Vector3(0, 0.36, -0.35) },
    { id: 'b2_air', group: 'power', title: '10U 全风冷风道 & 6× 3.3kW 供电', value: '14.3 kW (5+1 冗余)', sub: '5× 双转子风扇前吸后排 · 压制 8× 1000W GPU', color: '#f59e0b', from: new THREE.Vector3(0, 0.42, 0.85), fromOff: new THREE.Vector3(0, 0, 0.68), to: new THREE.Vector3(0, 0.22, -0.82), toOff: new THREE.Vector3(0, -0.15, -0.55), arcVec: new THREE.Vector3(0.58, 0.35, 0) }
  ],
  hgx: [
    { id: 'bh_d2d', group: 'nvlink', title: 'B200 双硅片 NV-HBI 硅桥', value: '5单 / 10双 TB/s', sub: '双满光罩 CoWoS-L 封装统一逻辑 GPU', color: '#facc15', from: new THREE.Vector3(-0.62, 0.05, -0.36), fromOff: new THREE.Vector3(0, 0.05, 0), to: new THREE.Vector3(-0.46, 0.05, -0.36), toOff: new THREE.Vector3(0, 0.05, 0), arcVec: new THREE.Vector3(-0.18, 0.34, -0.12) },
    { id: 'bh_hbm', group: 'memory', title: '单卡 180GB HBM3e 显存总线', value: '8 TB/s (整板 64 TB/s)', sub: '8× 180 GB = 1,440 GB 统一高速显存', color: '#00f5d4', from: new THREE.Vector3(0.52, 0.05, -0.36), fromOff: new THREE.Vector3(0, 0.05, 0), to: new THREE.Vector3(0.66, 0.05, -0.22), toOff: new THREE.Vector3(0, 0.05, 0), arcVec: new THREE.Vector3(0.26, 0.28, -0.05) },
    { id: 'bh_nvs', group: 'nvlink', title: '8× B200 ↔ 2× NVSwitch 5 全互连', value: '900单 / 1,800双 GB/s', sub: '整板 8 卡合计 7.2单 / 14.4双 TB/s (SHARP v4)', color: '#95e600', from: new THREE.Vector3(-0.2, 0.05, 0.36), fromOff: new THREE.Vector3(0, 0.05, 0), to: new THREE.Vector3(0.2, 0.05, 0.0), toOff: new THREE.Vector3(0, 0.14, 0), arcVec: new THREE.Vector3(0, 0.38, 0.22) }
  ],
  host: [
    { id: 'bho_upi', group: 'memory', title: '双路 Intel Xeon 8570 UPI 互联', value: '112 核 · 2–4TB DDR5', sub: '32× DDR5 ECC 槽 · 16 通道内存架构', color: '#38bdf8', from: new THREE.Vector3(-0.35, 0.06, 0.1), fromOff: new THREE.Vector3(0, 0.06, 0), to: new THREE.Vector3(0.35, 0.06, 0.1), toOff: new THREE.Vector3(0, 0.06, 0), arcVec: new THREE.Vector3(0, 0.38, 0.1) },
    { id: 'bho_cx7', group: 'network', title: '8× ConnectX-7 400G 计算网', value: '3.2单 / 6.4双 Tb/s', sub: '4× 双口 OSFP · GPUDirect RDMA 跨机直连', color: '#00f5d4', from: new THREE.Vector3(-0.35, 0.08, -0.58), fromOff: new THREE.Vector3(0, 0.22, -0.35), to: new THREE.Vector3(0.35, 0.08, -0.58), toOff: new THREE.Vector3(0, 0.22, -0.35), arcVec: new THREE.Vector3(0, 0.36, -0.25) },
    { id: 'bho_bf3', group: 'network', title: '2× 双口 400G BlueField-3 DPU', value: '1.6单 / 3.2双 Tb/s', sub: '专职 RoCEv2 存储 & 带内管理硬件卸载', color: '#a855f7', from: new THREE.Vector3(0.56, 0.08, -0.58), fromOff: new THREE.Vector3(0, 0.18, -0.35), to: new THREE.Vector3(0.56, 0.04, 0.52), toOff: new THREE.Vector3(0, 0, 0.35), arcVec: new THREE.Vector3(0.35, 0.26, 0) }
  ],
  cooling: [
    { id: 'bc_air', group: 'power', title: '5× 高静压双转子风墙', value: '14.3 kW 纯风冷散热', sub: '冷通道前吸 → 8 座 1000W 均热板塔 → 热通道后排', color: '#38bdf8', from: new THREE.Vector3(0, 0.25, 0.85), fromOff: new THREE.Vector3(0, 0, 0.55), to: new THREE.Vector3(0, 0.25, -0.82), toOff: new THREE.Vector3(0, 0, -0.45), arcVec: new THREE.Vector3(0, 0.52, 0) }
  ]
};

export const B200_ROADMAP = [
  { step: '01', level: '小白入门', levelColor: '#38bdf8', title: '为什么 DGX B200 要做成 10U 高？', summary: '普通服务器 1U–4U，前代 DGX H100 是 8U，而 DGX B200 专门加高到 10U（44.4 cm），就是为了在纯风冷环境下塞下 8 座压制 1,000W/卡的巨型纯铜均热板散热塔，无需液冷改造直接上架！', keyFacts: ['10U 机箱 · 142.4 kg', '8× B200 (1,440 GB HBM3e)', '14.3 kW 标准风冷机房直上'], jumpLabel: '👉 3D 观察 10U 整机爆炸图', jumpAction: { mode: 'chassis', explode: 0.65, bandwidth: false } },
  { step: '02', level: '核心算力', levelColor: '#76b900', title: '下层 6U：HGX B200 8卡底板 + 2 颗 NVSwitch 5', summary: '拉开下层核心底板，8 颗双硅片 B200 显卡（每卡 180 GB HBM3e @ 8 TB/s）通过仅 2 颗第五代 NVSwitch 实现 14.4 TB/s 双向全互连，单机 FP4 稀疏算力高达 144 PFLOPS！', keyFacts: ['8× 180GB = 1.44TB HBM3e (64 TB/s)', '2× NVSwitch 5 = 14.4 TB/s* 双向', 'FP4 72稠 / 144稀 PFLOPS'], jumpLabel: '👉 3D 拆解 HGX 8卡底板', jumpAction: { mode: 'hgx', explode: 0.78, bandwidth: true } },
  { step: '03', level: '主机与组网', levelColor: '#00f5d4', title: '上层 4U：双路 Xeon 8570 + 8× ConnectX-7 + 2× BF-3', summary: '上层采用企业最熟悉的双路 56 核 Xeon 8570（112 核 + 2–4 TB DDR5），尾部 4 个双口 OSFP 给出 8 路 400G ConnectX-7（1:1 匹配 8 颗 GPU），另配 2 块双口 BlueField-3 卸载存储与管理。', keyFacts: ['2× Xeon 8570 (112核) + 2–4TB DDR5', '8× 400G CX-7 (3.2单/6.4双 Tb/s)', '8× 3.84TB U.2 RAID0 (30.72TB)'], jumpLabel: '👉 3D 查看上层主板与网卡', jumpAction: { mode: 'host', explode: 0.72, bandwidth: true } },
  { step: '04', level: '机房部署', levelColor: '#f59e0b', title: '风冷与供电：5 组暴力风扇 + 6× 3.3kW 电源 (5+1)', summary: '6 块 3.3 kW 电源装机容量 19.8 kW，5 块即可覆盖 14.3 kW 峰值（5+1 冗余），直接插标准 200–240V AC 机柜 PDU，是多机集群与政企私有化部署的“省心机皇”。', keyFacts: ['6× 3.3kW 热插拔电源 (5+1)', '200–240V AC 标准工业电', '5× 热插拔双转子暴力风扇'], jumpLabel: '👉 3D 查看风道与电源框', jumpAction: { mode: 'cooling', explode: 0.7, bandwidth: true } }
];
