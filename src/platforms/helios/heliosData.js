import * as THREE from 'three';

// 100% Audited Technical Dataset for AMD Helios Rack (72× Instinct MI455X · CDNA 5 + 18× EPYC Venice · Zen 6)
// Source of Truth: data/hardware-new5-verified.json (schema_version 2.0.0, verified_zero_arithmetic_discrepancies)
// - Form Factor: 1× 44 OU OCP Open Rack Wide (ORW, Double-Wide) Liquid-Cooled Rack
// - Compute Trays: 18× 1P:4G Trays = 72× Instinct MI455X (CDNA 5, TSMC 2nm/3nm, 320B) + 18× EPYC "Venice" (6th Gen Zen 6, up to 256 cores = 4,608 cores)
// - Memory (HBM4): 12-stack HBM4 · 432 GB @ 23.3 TB/s per GPU → 31,104 GB (31.104 TB) @ 1,677.6 TB/s (1.678 PB/s) rack (+50% HBM4 vs Vera Rubin!)
// - Compute:
//     * MXFP4: 40.3 PF dense/GPU → 2,901.6 PF = 2.902 EF dense (vendor headline 2.9 EF) rack
//     * MXFP8/MXFP6/FP8: 20.1 PF dense/GPU → 1,447.2 PF = 1.447 EF dense (vendor headline 1.4 EF) rack
//     * BF16/FP16: 5.0 PF dense / 10.1 PF sparse per GPU → 360.0 PF dense / 727.2 PF sparse rack
//     * INT8: 5.0 POPs dense / 10.1 POPs sparse per GPU; FP32: 315.0 TFLOPS/GPU (22.68 PF rack); FP64: 5.0 TFLOPS/GPU (360 TF rack)
// - Scale-Up (UALink / UALoE): 1.8 TB/s uni / 3.6 TB/s bi per GPU (14.4 / 28.8 Tb/s) → 129.6 uni / 259.2 bi TB/s (vendor headline 260 TB/s) rack
// - Scale-Out (AMD Pensando "Vulcano" 800G AI NICs, 3× 800G/GPU = 12/tray = 216/rack):
//     2.4 Tb/s uni / 4.8 Tb/s bi per GPU (300 / 600 GB/s) → 172.8 uni / 345.6 bi Tb/s (21.6 uni / 43.2 TB/s bi, headline 43 TB/s) rack
// - Power & Cooling: ORW Direct Liquid Cooling (DLC), 50V DC internal busbar (OCP power shelves e.g. 74 kW AIPS / 72 kW HPRv2);
//     AMD fixed rack power: 官方未披露（HPE 合作伙伴参考配置 245–246 kW）

export const HELIOS_HIERARCHY = {
  rack: [
    { id: 'helios_orw_frame', specKey: 'helios_orw_frame', name: '44 OU OCP Open Rack Wide (ORW) 机架', uRange: '双宽开放标准', color: '#ef4444', short: '打破封闭专有机柜锁定 · 双宽机箱释放极致液冷与布线空间' },
    { id: 'helios_compute_trays', specKey: 'helios_compute_trays', targetMode: 'compute_tray', name: '18× Helios 4卡计算托盘 (1P:4G)', uRange: '72× MI455X', color: '#f87171', short: '18× EPYC Venice (4,608核) + 72× MI455X (31.104 TB HBM4)' },
    { id: 'helios_ualink_switches', specKey: 'helios_ualink_switches', targetMode: 'open_fabric', name: 'UALink / UALoE 单跳开放交换托盘', uRange: '260 TB/s 双', color: '#00f5d4', short: '72 卡单跳一致性内存语义域 · 129.6单 / 259.2双 TB/s' },
    { id: 'helios_power_50v', specKey: 'helios_power_50v', name: 'OCP 电源框 & 50V DC 垂直铜母排', uRange: '50V DC', color: '#f59e0b', short: '74kW AIPS / 72kW HPRv2 电源框 · HPE 参考配置 245–246 kW' },
    { id: 'helios_dlc_manifolds', specKey: 'helios_dlc_manifolds', name: 'ORW 双宽直触液冷 (DLC) 分液总管', uRange: '100% DLC', color: '#38bdf8', short: '双侧冷热液盲插快换接头 (QD) · 覆盖 72 GPU + 18 CPU' }
  ],
  compute_tray: [
    { id: 'tray_mi455x_quad', specKey: 'tray_mi455x_quad', targetMode: 'mi455x_chip', name: '4× Instinct MI455X (EAM 液冷模组)', uRange: '1.728 TB HBM4', color: '#ef4444', short: '单卡 432 GB @ 23.3 TB/s · 单托盘 161.2 PF MXFP4 稠密' },
    { id: 'tray_epyc_venice', specKey: 'tray_epyc_venice', name: '1× AMD EPYC "Venice" (6代 Zen 6)', uRange: '最高 256 核', color: '#a855f7', short: '1P:4G 托盘主机 · DDR5 ECC MRDIMM (高达 1.6 TB/s) + PCIe Gen 6' },
    { id: 'tray_vulcano_nics', specKey: 'tray_vulcano_nics', targetMode: 'open_fabric', name: '12× Pensando "Vulcano" 800G AI 网卡', uRange: '3× 800G/GPU', color: '#38bdf8', short: 'Ultra Ethernet (UEC) & RoCE · 单托盘 9.6单 / 19.2双 Tb/s' },
    { id: 'tray_cold_plates', specKey: 'tray_cold_plates', name: 'CNC 铜质直触液冷冷板 & 盲插水路', uRange: 'DLC 液冷环', color: '#d97742', short: '串联冷却 4× MI455X + 1× EPYC Venice · 零风扇高密散热' },
    { id: 'tray_ualink_dock', specKey: 'tray_ualink_dock', name: '背部 UALink 盲插背板口 & 50V DC 卡爪', uRange: '14.4 TB/s/盘', color: '#00f5d4', short: '4× 3.6 TB/s 双向 Scale-Up 直连交换背板 + 50V DC 母排取电' }
  ],
  mi455x_chip: [
    { id: 'chip_xcd_chiplets', specKey: 'chip_xcd_chiplets', name: 'TSMC 2nm CDNA 5 计算芯粒 (XCD)', uRange: '320B 晶体管', color: '#ef4444', short: '40.3 PF MXFP4 稠密 · 20.1 PF MXFP8 · 5.0/10.1 PF BF16' },
    { id: 'chip_iod_layer', specKey: 'chip_iod_layer', name: 'TSMC 3nm 主动 I/O 基础芯粒 (IOD)', uRange: '3D 混合键合', color: '#f97316', short: '集成 Infinity Cache、12 路 HBM4 控制器与 UALink SerDes' },
    { id: 'chip_hbm4_12stacks', specKey: 'chip_hbm4_12stacks', name: '12× HBM4 高带宽显存堆栈 (左右各6)', uRange: '432 GB · 23.3T', color: '#00f5d4', short: '比 Vera Rubin (8栈 288GB) 多 50% 显存容量！' },
    { id: 'chip_interposer', specKey: 'chip_interposer', name: '3D 混合键合硅中介层 (Interposer)', uRange: '超高密度互连', color: '#38bdf8', short: '桥接 2nm XCD、3nm IOD 与 12 栈 HBM4 的超宽硅通道' },
    { id: 'chip_substrate', specKey: 'chip_substrate', name: 'EAM 增强型加速器封装基板', uRange: 'EAM 标准形态', color: '#d4af37', short: '承载 320B 晶体管大封装供电、PCIe Gen 6 与 UALink 引脚' },
    { id: 'chip_lid_coldplate', specKey: 'chip_lid_coldplate', name: '直触微通道液冷冷板盖', uRange: 'DLC 微水道', color: '#d97742', short: '直触芯片散热界面，高效带走高密 3D 芯粒热流' }
  ],
  open_fabric: [
    { id: 'fabric_ualink_core', specKey: 'fabric_ualink_core', name: 'UALink / UALoE 开放标准 Scale-Up 核心', uRange: '260 TB/s 双', color: '#00f5d4', short: '72 卡单跳 Load/Store 一致性域 · 129.6单 / 259.2双 TB/s' },
    { id: 'fabric_uec_spine', specKey: 'fabric_uec_spine', name: 'Ultra Ethernet (UEC) 216× 800G 跨柜网络', uRange: '43.2 TB/s 双', color: '#38bdf8', short: 'Pensando Vulcano 800G (3×800G/GPU) · 172.8单 / 345.6双 Tb/s' },
    { id: 'fabric_helios_nodes', specKey: 'helios_compute_trays', targetMode: 'compute_tray', name: '18× Helios 计算节点 (72× MI455X)', uRange: '31.104 TB HBM4', color: '#ef4444', short: '2.902 EF MXFP4 稠密 · 1.678 PB/s 显存总带宽' },
    { id: 'fabric_nvlink_compare', specKey: 'fabric_nvlink_compare', name: '对照参考：封闭 NVLink 6 生态 (Rubin NVL72)', uRange: '开放 vs 封闭', color: '#76b900', short: 'Scale-Up 同为 260 TB/s 双 · Scale-Out 28.8 TB/s vs Helios 43.2 TB/s' }
  ]
};

export const HELIOS_SPECS = {
  rack_overview: {
    category: '44 OU OCP OPEN RACK WIDE (ORW) · 72× MI455X',
    title: 'AMD Helios Rack (72× Instinct MI455X)',
    subtitle: '18× 1P:4G 液冷计算托盘 · 18× EPYC Venice + 72× CDNA 5 · 31.104 TB HBM4',
    specs: [
      { k: 'MXFP4 算力 (整柜)', v: '2.902 EF 稠密 (标称 2.9)' },
      { k: 'MXFP8 / FP8 (整柜)', v: '1.447 EF 稠密 (标称 1.4)' },
      { k: 'BF16 / FP16 (整柜)', v: '360 PF 稠 / 727.2 PF 稀' },
      { k: 'HBM4 显存 & 带宽', v: '31.104 TB · 1.678 PB/s' },
      { k: 'Scale-Up (UALink)', v: '259.2双 TB/s (标称 260)' },
      { k: 'Scale-Out (Vulcano)', v: '43.2 TB/s 双 (345.6 Tb/s)' }
    ],
    desc: 'AMD Helios 是面向万亿参数 AI 工厂的开放标准机柜级超节点：基于 OCP Open Rack Wide (ORW 双宽 44 OU) 开放框架，单柜部署 72 颗 TSMC 2nm/3nm CDNA 5 Instinct MI455X 与 18 颗 Zen 6 EPYC "Venice" 主机处理器，凭借单卡 12 栈 432 GB HBM4（整柜 31.104 TB，比 Vera Rubin NVL72 多 50%）与全开放 UALink + Ultra Ethernet 互联栈，彻底打破专有机柜与封闭生态锁定。整柜固定功耗 AMD 官方未披露（HPE 合作伙伴参考配置 245–246 kW）。',
    actionLabel: '❖ 拆解 1P:4G Helios 计算托盘',
    actionMode: 'compute_tray',
    subparts: [
      { id: 'helios_compute_trays', name: '18× 4卡计算托盘 (72× MI455X)', detail: '1× EPYC Venice + 4× MI455X + 12× 800G', mode: 'compute_tray' },
      { id: 'helios_ualink_switches', name: 'UALink / UALoE 交换托盘 (260 TB/s)', detail: '72 卡单跳一致性内存语义域', mode: 'open_fabric' },
      { id: 'helios_power_50v', name: '50V DC 垂直铜母排 & OCP 电源框', detail: '74kW AIPS / 72kW HPRv2 · HPE 参考 245–246 kW', mode: 'rack' },
      { id: 'helios_dlc_manifolds', name: 'ORW 双宽直触液冷 (DLC) 总管', detail: '100% 液冷覆盖 72 GPU + 18 CPU', mode: 'rack' }
    ]
  },
  compute_tray_overview: {
    category: 'HELIOS 1P:4G LIQUID-COOLED COMPUTE TRAY',
    title: 'Helios 4-GPU 计算托盘 (1P:4G)',
    subtitle: '1× EPYC "Venice" (Zen 6, 最高 256 核) + 4× MI455X + 12× Pensando Vulcano 800G',
    specs: [
      { k: '托盘加速器', v: '4× MI455X (1.728 TB HBM4)' },
      { k: '单盘 HBM4 带宽', v: '93.2 TB/s (4× 23.3 TB/s)' },
      { k: '单盘 MXFP4 算力', v: '161.2 PFLOPS 稠密' },
      { k: '主机 CPU', v: '1× EPYC Venice (≤256 核)' },
      { k: '主机内存带宽', v: 'DDR5 MRDIMM (≤1.6 TB/s)' },
      { k: 'Scale-Out 网卡', v: '12× 800G Vulcano (3/GPU)' }
    ],
    desc: '每一层 Helios 计算托盘采用极简高效的 1P:4G 架构：1 颗 6 代 Zen 6 EPYC "Venice" 通过 PCIe Gen 6 与 AMD Infinity Fabric 一致性链路驾驭 4 颗 Instinct MI455X EAM 液冷模组，并配齐高达 12 路 Pensando "Vulcano" 800G AI 网卡（每 GPU 独享 3× 800G = 2.4 Tb/s 单向 / 4.8 Tb/s 双向）与 CNC 铜质直触液冷冷板。',
    subparts: [
      { id: 'tray_mi455x_quad', name: '4× Instinct MI455X EAM 模组', detail: '单卡 432 GB HBM4 @ 23.3 TB/s · 双击拆芯片', mode: 'mi455x_chip' },
      { id: 'tray_epyc_venice', name: '1× AMD EPYC "Venice" (Zen 6)', detail: '最高 256 核 · MRDIMM 高达 1.6 TB/s' },
      { id: 'tray_vulcano_nics', name: '12× Pensando Vulcano 800G 网卡', detail: '3× 800G / GPU · UEC & RoCE 对齐' },
      { id: 'tray_cold_plates', name: 'CNC 铜质直触液冷冷板环路', detail: '盲插快换接头直连 ORW 机柜冷热总管' },
      { id: 'tray_ualink_dock', name: 'UALink 盲插背板 & 50V DC 卡爪', detail: '单盘 14.4 TB/s 双向 Scale-Up + 50V 供电' }
    ]
  },
  mi455x_chip_overview: {
    category: 'AMD INSTINCT MI455X · CDNA 5 · 320B TRANSISTORS',
    title: 'Instinct MI455X 3D 芯粒爆炸视图',
    subtitle: 'TSMC 2nm/3nm CDNA 5 XCD + IOD (320B 晶体管) · 12× HBM4 (432 GB @ 23.3 TB/s)',
    specs: [
      { k: '晶体管 & 工艺', v: '320B · TSMC 2nm / 3nm' },
      { k: 'MXFP4 / MXFP8', v: '40.3 PF / 20.1 PF 稠密' },
      { k: 'BF16 / FP16', v: '5.0 PF 稠 / 10.1 PF 稀' },
      { k: 'HBM4 显存容量', v: '432 GB (12 堆栈 · +50%)' },
      { k: 'HBM4 显存带宽', v: '23.3 TB/s 理论峰值' },
      { k: '单卡 TDP 功耗', v: '官方未披露 (EAM 液冷)' }
    ],
    desc: 'AMD Instinct MI455X 将先进的 3D 混合键合多芯粒封装推向新高度：3200 亿晶体管分布于 TSMC 2nm CDNA 5 计算芯粒 (XCD) 与 3nm 主动 I/O 基础芯粒 (IOD) 之上，四周环绕创纪录的 12 颗 HBM4 堆栈，提供单卡 432 GB 超大显存与 23.3 TB/s 峰值带宽——单卡显存容量较 NVIDIA Rubin GPU (288 GB) 领先整整 50%！',
    subparts: [
      { id: 'chip_xcd_chiplets', name: '2nm CDNA 5 计算芯粒 (XCD)', detail: '40.3 PF MXFP4 / 20.1 PF MXFP8 稠密' },
      { id: 'chip_iod_layer', name: '3nm 主动 I/O 基础芯粒 (IOD)', detail: 'Infinity Cache + 12 路 HBM4 + UALink' },
      { id: 'chip_hbm4_12stacks', name: '12× HBM4 堆栈 (432 GB @ 23.3 TB/s)', detail: '左右各 6 栈 · 整柜 31.104 TB / 1.678 PB/s' },
      { id: 'chip_interposer', name: '3D 混合键合硅中介层', detail: '超高密度微凸点桥接 XCD/IOD/HBM4' },
      { id: 'chip_substrate', name: 'EAM 增强型封装基板', detail: 'Enhanced Accelerator Module 液冷封装' },
      { id: 'chip_lid_coldplate', name: '微通道铜质直触液冷盖', detail: '高效导出 3D 堆叠芯片热流' }
    ]
  },
  open_fabric_overview: {
    category: 'OPEN STANDARD UALINK + ULTRA ETHERNET FABRIC',
    title: '开放互联架构：UALink (260T) + UEC (43.2T)',
    subtitle: '柜内 72卡 UALink/UALoE 260 TB/s 双向 · 柜外 216× 800G Vulcano 43.2 TB/s 双向',
    specs: [
      { k: 'Scale-Up 协议', v: 'UALink / UALoE 开放标准' },
      { k: '单卡 Scale-Up', v: '1.8单 / 3.6双 TB/s' },
      { k: '整柜 Scale-Up', v: '129.6单 / 259.2双 TB/s' },
      { k: 'Scale-Out 协议', v: 'UEC / RoCE (Vulcano 800G)' },
      { k: '单卡 Scale-Out', v: '2.4单 / 4.8双 Tb/s (3×800G)' },
      { k: '整柜 Scale-Out', v: '21.6单 / 43.2双 TB/s' }
    ],
    desc: 'AMD Helios 的战略核心是「全开放双层互联」：柜内 Scale-Up 采用开放标准 UALink / UALoE 单跳交换背板，实现与封闭 NVLink 6 完全持平的 259.2 TB/s（标称 260 TB/s）72 卡双向一致性带宽；柜外 Scale-Out 每张 MI455X 豪配 3 路 Pensando Vulcano 800G（整柜 216 个 800G 端口），输出 43.2 TB/s 双向跨柜带宽，比 Vera Rubin NVL72 (28.8 TB/s) 高出整整 50%！',
    subparts: [
      { id: 'fabric_ualink_core', name: 'UALink / UALoE 单跳核心 (260 TB/s)', detail: '72 GPU Load/Store 内存语义 · 多厂商开放生态' },
      { id: 'fabric_uec_spine', name: 'Ultra Ethernet 216× 800G 集群脊骨', detail: '345.6 Tb/s (43.2 TB/s) 双向 · +50% 跨柜带宽' },
      { id: 'fabric_helios_nodes', name: '18× Helios 计算托盘阵列', detail: '72× MI455X · 31.104 TB HBM4 · 2.902 EF MXFP4' },
      { id: 'fabric_nvlink_compare', name: '对照：封闭 NVLink 6 (Vera Rubin)', detail: '同样 260 TB/s Scale-Up · 专有生态锁定' }
    ]
  }
};

export const HELIOS_SUBPARTS = {
  helios_orw_frame: {
    category: 'OCP OPEN RACK WIDE (ORW) · 44 OU',
    title: '44 OU OCP Open Rack Wide (ORW) 双宽机架',
    subtitle: 'AMD 联合 OCP 社区力推的双宽开放机柜标准 — 专为 250 kW 级液冷 AI 工厂而生',
    specs: [
      { k: '物理形态', v: '1× 44 OU 双宽 ORW 液冷机柜' },
      { k: '工程优势', v: '横向更宽 · 更易容纳 1P:4G 托盘与双侧液冷管' },
      { k: '开放标准', v: 'OCP 开源规范 (HPE / Supermicro / Wiwynn)' },
      { k: '整柜固定功耗', v: '官方未披露（HPE 参考配置 245–246 kW）' }
    ],
    desc: '传统 19 英寸 / 21 英寸窄机柜在塞入 72 颗超高功耗 GPU 与数百根 800G 线缆时极度拥挤且维修困难。OCP Open Rack Wide (ORW) 将机柜横向加宽为双宽 44 OU 构型，大幅降低了液冷流阻、盲插背板密度与运维复杂度，且任何遵循 OCP 规范的 OEM（如 HPE、Supermicro、Wiwynn）均可自由定制生产。'
  },
  helios_compute_trays: {
    category: '18× HELIOS 1P:4G COMPUTE TRAYS',
    title: '18× Helios 4卡液冷计算托盘',
    subtitle: '总计 72× Instinct MI455X + 18× EPYC "Venice" (最高 4,608 核)',
    specs: [
      { k: '托盘配比', v: '18 盘 × (1P CPU : 4G GPU)' },
      { k: '整柜总 GPU', v: '72× Instinct MI455X (CDNA 5)' },
      { k: '整柜总 CPU', v: '18× EPYC Venice (最高 4,608 核)' },
      { k: '整柜总 HBM4', v: '31,104 GB = 31.104 TB' },
      { k: '整柜 HBM4 带宽', v: '1,677.6 TB/s = 1.678 PB/s' },
      { k: '整柜 MXFP4 算力', v: '2,901.6 PF = 2.902 EF 稠密' }
    ],
    desc: '18 层 1P:4G 计算托盘将 72 颗 MI455X 紧密编排于同一机柜内。与 NVIDIA NVL72 的 1:2 CPU-to-GPU 比例（36 颗 Vera CPU）不同，AMD 凭借单颗最高 256 核的 Zen 6 EPYC Venice，以 18 颗主机 CPU 即可提供高达 4,608 物理核心（反超 Vera Rubin 的 3,168 核），把更多宝贵机柜空间与功耗预算留给 GPU 与 12 栈 HBM4！'
  },
  helios_ualink_switches: {
    category: 'UALINK / UALoE OPEN SCALE-UP SWITCHES',
    title: 'UALink / UALoE 单跳开放交换托盘',
    subtitle: '72 卡全对等一致性域 · 129.6 TB/s 单向 / 259.2 TB/s 双向 (标称 260 TB/s)',
    specs: [
      { k: '互联协议', v: 'UALink / UALoE (UALink-over-Ethernet)' },
      { k: '一致性域规模', v: '72× MI455X 单跳 Load/Store 域' },
      { k: '单卡带宽', v: '1.8单 / 3.6双 TB/s (14.4 / 28.8 Tb/s)' },
      { k: '整柜聚合带宽', v: '129.6单 / 259.2双 TB/s (~260 TB/s)' }
    ],
    desc: '机柜中部的 UALink / UALoE 交换托盘组通过正交盲插背板与上下 18 层计算托盘直连，让 72 颗 MI455X 能够以极低时延直接进行 Load/Store 内存语义互访，带宽指标与 NVIDIA NVLink 6 (260 TB/s) 针锋相对，但底层协议完全遵循行业开放标准。'
  },
  helios_power_50v: {
    category: '50V DC BUSBAR & OCP POWER SHELVES',
    title: '50V DC 垂直铜母排 & OCP 开放电源框',
    subtitle: '兼容 74 kW AIPS / 72 kW HPRv2 模块化电源框 · HPE 参考配置 245–246 kW',
    specs: [
      { k: '机柜母排电压', v: '50V DC OCP 盲插直流母排' },
      { k: '电源框选型', v: '74 kW AIPS / 72 kW HPRv2 等' },
      { k: 'AMD 官方固定功耗', v: '官方未披露（由 OEM 电源框配置）' },
      { k: 'HPE 参考机柜功耗', v: '245–246 kW (HPE Helios 参考披露)' }
    ],
    desc: 'Helios 在供电架构上依托成熟的 OCP 50V DC 直流母排生态，由多组高密度 OCP 电源框（如 74 kW AIPS 或 72 kW HPRv2）直接并入背部重型镀锡铜母排，无需等待全新 800V DC 机房变电站改造即可快速规模化部署。需严格注意：AMD 未规定单一固定机柜功耗数值，合作伙伴 HPE 公开的参考整柜配置为 245–246 kW。'
  },
  helios_dlc_manifolds: {
    category: 'DIRECT LIQUID COOLING (DLC) MANIFOLDS',
    title: 'ORW 双宽直触液冷 (DLC) 分液总管',
    subtitle: '100% 机柜级直触液冷循环 · 盲插快换接头 (QD) 保障免漏液热维护',
    specs: [
      { k: '散热架构', v: 'ORW 集成直触液冷 (DLC)' },
      { k: '冷却覆盖范围', v: '72× MI455X + 18× EPYC Venice + 交换芯片' },
      { k: '托盘维护方式', v: '背部盲插无滴漏快换接头 (Blind-Mate QD)' },
      { k: '参考解热能力', v: '支撑 HPE 245–246 kW 级高密整柜稳态运行' }
    ],
    desc: '双宽 ORW 框架两侧布置了粗壮的不锈钢冷液供应总管与热液回水总管，通过 18 组盲插无滴漏快换接头对接每一层计算托盘的铜质微通道冷板。维修任一计算托盘时，直接抽出即自动锁闭水阀，真正实现 250 kW 级液冷机柜的模块化运维。'
  },
  tray_mi455x_quad: {
    category: '4× INSTINCT MI455X EAM MODULES',
    title: '4× AMD Instinct MI455X (EAM 液冷模组)',
    subtitle: '单盘 1.728 TB HBM4 @ 93.2 TB/s · 161.2 PF MXFP4 / 80.4 PF MXFP8 稠密',
    specs: [
      { k: '封装形态', v: 'Enhanced Accelerator Module (EAM)' },
      { k: '单卡 / 单盘 HBM4', v: '432 GB/卡 · 1,728 GB (1.728 TB)/盘' },
      { k: '单卡 / 单盘带宽', v: '23.3 TB/s/卡 · 93.2 TB/s/盘' },
      { k: '单卡 / 单盘 MXFP4', v: '40.3 PF/卡 · 161.2 PF/盘 (稠密)' },
      { k: '单卡 / 单盘 BF16', v: '5.0/10.1 PF/卡 · 20.0/40.4 PF/盘' },
      { k: '单卡 TDP', v: '官方未披露' }
    ],
    desc: '单层 Helios 托盘上的 4 颗 MI455X 就拥有高达 1.728 TB 的 HBM4 显存与 93.2 TB/s 的聚合显存带宽——这意味着仅需单个 1P:4G 托盘即可完整装下万亿级 MoE 模型的激活权重并以极高吞吐进行长上下文推理！'
  },
  tray_epyc_venice: {
    category: '6TH-GEN AMD EPYC "VENICE" (ZEN 6)',
    title: 'AMD EPYC "Venice" (6代 Zen 6 主机处理器)',
    subtitle: '单颗最高 256 核 · DDR5 ECC MRDIMM (高达 1.6 TB/s) · PCIe Gen 6 + Infinity Fabric',
    specs: [
      { k: '微架构 & 代际', v: '6th-Gen EPYC "Venice" (Zen 6)' },
      { k: '单颗 / 整柜核数', v: '最高 256 核/盘 · 整柜最高 4,608 核' },
      { k: '主机内存类型', v: 'DDR5 ECC MRDIMMs (≤1.6 TB/s/盘)' },
      { k: '主机互联接口', v: 'PCIe Gen 6 + AMD Infinity Fabric 一致性链路' }
    ],
    desc: '第 6 代 EPYC "Venice" 基于最新 Zen 6 架构，单颗即可提供最高 256 颗通用 x86 物理核心，搭配高速 DDR5 ECC MRDIMM（每托盘高达 1.6 TB/s 内存带宽）与 PCIe Gen 6 / Infinity Fabric 一致性互联，轻松胜任大规模数据预处理、强化学习环境模拟与多并发推理调度，且原生兼容全部现有 x86 企业软件生态。'
  },
  tray_vulcano_nics: {
    category: '12× AMD PENSANDO "VULCANO" 800G AI NICS',
    title: '12× AMD Pensando "Vulcano" 800G AI 网卡',
    subtitle: '每 GPU 独享 3× 800 Gb/s (2.4单 / 4.8双 Tb/s) · Ultra Ethernet (UEC) & RoCE 对齐',
    specs: [
      { k: '网卡配比', v: '3× 800G/GPU = 12 路/盘 = 216 路/柜' },
      { k: '单卡 Scale-Out', v: '2.4单 / 4.8双 Tb/s (300单 / 600双 GB/s)' },
      { k: '整柜 Scale-Out', v: '172.8单 / 345.6双 Tb/s (21.6单 / 43.2双 TB/s)' },
      { k: '协议标准', v: 'Ultra Ethernet Consortium (UEC) + RoCE · PCIe Gen 6' }
    ],
    desc: '为了彻底消除超大规模万卡集群跨机柜 All-to-All 专家并行（EP）的通信瓶颈，AMD 为每颗 MI455X 豪配了高达 3 路 Pensando "Vulcano" 800G AI 网卡（单卡 2.4 Tb/s 单向 / 4.8 Tb/s 双向，整柜 216 个 800G 端口汇聚 43.2 TB/s 双向跨柜带宽），比 Vera Rubin NVL72 的 2× 800G CX-9 (28.8 TB/s 双向) 足足高出 50%！'
  },
  tray_cold_plates: {
    category: 'CNC COPPER DIRECT LIQUID COLD PLATES',
    title: 'CNC 铜质微通道直触液冷冷板与水路',
    subtitle: '零托盘风扇 · 精密微水道均匀覆盖 4× MI455X 与 1× EPYC Venice',
    specs: [
      { k: '冷板材质', v: '高纯度 CNC 铣削微通道无氧铜' },
      { k: '液冷对象', v: '4× MI455X EAM + 1× EPYC Venice + VRM' },
      { k: '接口方式', v: '背部盲插无滴漏快换接头 (QD)' },
      { k: '热设计优势', v: '极低热阻压制 3D 堆叠芯片热点温升' }
    ],
    desc: '每颗 MI455X 顶部的定制微通道铜质冷板内部刻有微米级散热鳍片，冷却液流经表面将 320B 晶体管 3D 芯粒与 12 颗 HBM4 堆栈产生的巨大热流瞬间带走，经由托盘背部快换接口排入 ORW 热液回水总管。'
  },
  tray_ualink_dock: {
    category: 'BLIND-MATE UALINK & 50V DC BACKPLANE DOCK',
    title: '背部 UALink 盲插背板口 & 50V DC 供电卡爪',
    subtitle: '免线缆盲插插入 44 OU 机柜背板 · 单盘直通 14.4 TB/s 双向 Scale-Up',
    specs: [
      { k: '单盘 Scale-Up', v: '7.2单 / 14.4双 TB/s (4× 3.6 TB/s)' },
      { k: '物理形态', v: '正交高速盲插连接器 (无手动插拔铜缆)' },
      { k: '供电接口', v: '50V DC 大电流镀银铜母排盲插卡爪' },
      { k: '运维价值', v: '单人可热抽换计算托盘，无需解绑背部线束' }
    ],
    desc: '托盘推入 ORW 44 OU 机柜的瞬间，高速 UALink 信号连接器、50V DC 电源母排卡爪以及液冷快换接头同步完成盲插对接，实现真正的数据中心级免工具模块化维护。'
  },
  chip_xcd_chiplets: {
    category: 'TSMC 2nm CDNA 5 COMPUTE CHIPLETS (XCD)',
    title: 'TSMC 2nm CDNA 5 计算芯粒 (XCD 阵列)',
    subtitle: '320B 总晶体管核心算力引擎 · 原生 OCP MXFP4 / MXFP8 稠密旗舰',
    specs: [
      { k: '先进制程', v: 'TSMC 2nm / 3nm 多芯粒异构封装' },
      { k: '晶体管总数', v: '320 Billion (3,200 亿)' },
      { k: 'MXFP4 算力 (单卡)', v: '40.3 PFLOPS 稠密 (整柜 2.902 EF)' },
      { k: 'MXFP8/6/FP8 (单卡)', v: '20.1 PFLOPS 稠密 (整柜 1.447 EF)' },
      { k: 'BF16 / FP16 (单卡)', v: '5.0 PF 稠密 / 10.1 PF 2:4 稀疏' },
      { k: 'FP32 / FP64 (单卡)', v: '315.0 TFLOPS / 5.0 TFLOPS' }
    ],
    desc: '根据 AMD 官方 MI455X 数据手册，第 5 代 CDNA 5 架构在原生 OCP MXFP4 (40.3 PF) 与 MXFP8/MXFP6/FP8 (20.1 PF) 均提供实打实的纯稠密算力（无稀疏水分），且在 BF16/FP16（5.0 PF 稠密 / 10.1 PF 稀疏）和 INT8（5.0 / 10.1 POPs）上较前代实现跨越式跃升！'
  },
  chip_iod_layer: {
    category: 'TSMC 3nm ACTIVE I/O BASE DIES (IOD)',
    title: 'TSMC 3nm 主动 I/O 基础芯粒 (IOD 层)',
    subtitle: '承载 Infinity Cache、12 路 HBM4 控制器、UALink 3.6 TB/s 与 PCIe Gen 6',
    specs: [
      { k: '制造工艺', v: 'TSMC 3nm 级高能效模拟/IO 制程' },
      { k: '垂直堆叠技术', v: '3D 混合键合 (Direct Copper-to-Copper)' },
      { k: '显存接口', v: '12 路超宽 HBM4 物理层 (23.3 TB/s)' },
      { k: '互联接口', v: 'UALink 3.6 TB/s 双 + PCIe Gen 6 + IF' }
    ],
    desc: '将对工艺缩放不敏感的 SRAM 缓存、HBM4 控制器与高速 SerDes 下沉至 TSMC 3nm 主动基础芯粒（IOD），让昂贵的 TSMC 2nm 面积 100% 专注投入 CDNA 5 矩阵算力单元（XCD），这是 AMD 芯粒架构能以极高良率堆出 320B 晶体管与 12 栈 HBM4 的工程秘诀。'
  },
  chip_hbm4_12stacks: {
    category: '12× HBM4 STACKS · 432 GB @ 23.3 TB/s',
    title: '12 堆栈 HBM4 超大显存阵列 (单卡 432 GB)',
    subtitle: '左右各 6 栈 · 23.3 TB/s 峰值理论带宽 · 容量领先 Vera Rubin +50%！',
    specs: [
      { k: 'HBM4 堆栈数', v: '12 堆栈 / 卡 (左右对称各 6 栈)' },
      { k: '单卡显存容量', v: '432 GB HBM4 (+50% vs Rubin 288GB)' },
      { k: '单卡显存带宽', v: '23.3 TB/s (AMD 官网正式规格)' },
      { k: '整柜总显存', v: '31,104 GB = 31.104 TB HBM4' },
      { k: '整柜显存总带宽', v: '1,677.6 TB/s = 1.678 PB/s' },
      { k: '规格演进注记', v: '早期前瞻曾提及 19.6 TB/s，正式量产跃升至 23.3 TB/s' }
    ],
    desc: '单卡 12 颗 HBM4 堆栈是 Instinct MI455X 最具统治力的硬件护城河：432 GB 显存配 23.3 TB/s 超高带宽（整柜 31.104 TB / 1.678 PB/s），在大规模 MoE 推理、百万 Token 超长上下文 KV-Cache 驻留以及超大批量 Decode 吐字阶段拥有压倒性的吞吐与成本优势。'
  },
  chip_interposer: {
    category: '3D HYBRID-BONDED SILICON INTERPOSER',
    title: '3D 混合键合超高密度硅中介层',
    subtitle: '亚微米铜-铜直连 · 消除芯粒间通信墙与功耗墙',
    specs: [
      { k: '互连技术', v: '3D 混合键合 + 超大尺寸硅桥/中介层' },
      { k: '带宽密度', v: '支撑 12 栈 HBM4 23.3 TB/s 全速并发' },
      { k: '架构收益', v: '软件视角呈现统一单芯片内存与缓存视图' },
      { k: '热机械挑战', v: '匹配大尺寸 320B 封装低翘曲精密封装' }
    ],
    desc: '硅中介层与 3D 混合键合充当整个 MI455X 巨型封装的神经网络中枢，将 2nm 计算芯粒、3nm 主动 IOD 与周围 12 颗 HBM4 堆栈无缝粘合为逻辑上高度一致的单一超级 GPU。'
  },
  chip_substrate: {
    category: 'ENHANCED ACCELERATOR MODULE (EAM)',
    title: 'EAM 增强型加速器封装基板',
    subtitle: '高电流垂直供电网络 + 高频差分信号扇出层',
    specs: [
      { k: '模块标准', v: 'Enhanced Accelerator Module (EAM)' },
      { k: '核心职责', v: '承接 50V-to-Core 降压供电与 UALink 扇出' },
      { k: '去耦阵列', v: '高密度片上/封装陶瓷电容抑制瞬态压降' },
      { k: '单卡 TDP', v: '官方未披露' }
    ],
    desc: '多层高密度有机封装基板负责把主板 VRM 提供的超大电流平稳送达 3200 亿颗晶体管，同时以极低插损把 1.8 TB/s 单向 / 3.6 TB/s 双向 UALink 高速信号和 PCIe Gen 6 通道引出至计算托盘。'
  },
  chip_lid_coldplate: {
    category: 'INTEGRATED DLC MICRO-CHANNEL COLD PLATE',
    title: '直触微通道液冷冷板盖',
    subtitle: '精密压合 3D 芯粒与 12× HBM4 堆栈，精准均温散热',
    specs: [
      { k: '传热路径', v: '高导热界面材料 (TIM) → CNC 铜微通道 → 冷却液' },
      { k: '覆盖区域', v: '全覆盖 XCD 计算核心区 + 12 栈 HBM4' },
      { k: '结构设计', v: '高刚度红黑阳极压框保障均衡接触压力' },
      { k: '系统耦合', v: '直通 Helios 托盘盲插水路' }
    ],
    desc: '由于 3D 混合键合堆叠后的计算芯粒热流密度极高，且 12 颗 HBM4 堆栈对温度极为敏感，定制微通道铜质冷板通过差异化流道设计优先冲刷核心热点并兼顾两侧 HBM4 恒温。'
  },
  fabric_ualink_core: {
    category: 'UALINK / UALoE OPEN SCALE-UP DOMAIN',
    title: 'UALink / UALoE 开放标准 Scale-Up 核心',
    subtitle: '72× MI455X 单跳一致性域 · 129.6单 / 259.2双 TB/s (标称 260 TB/s)',
    specs: [
      { k: '开放联盟协议', v: 'UALink / UALoE (UALink-over-Ethernet)' },
      { k: '单卡 Scale-Up', v: '1.8单 / 3.6双 TB/s (14.4 / 28.8 Tb/s)' },
      { k: '整柜总带宽', v: '129.6单 / 259.2双 TB/s (标称 260 TB/s)' },
      { k: '生态优势', v: '开放标准 · 打破单一厂商专有交换芯片锁定' }
    ],
    desc: 'UALink 与 UALoE（以太网承载 UALink 内存语义）由 AMD 与行业巨头共同推动，在性能上做到与 NVIDIA NVLink 6 完全对等的 3.6 TB/s 双向/卡（72 卡整柜 259.2 ≈ 260 TB/s），同时允许超大规模云厂商自由选择多厂商交换芯片与光铜互连方案。'
  },
  fabric_uec_spine: {
    category: 'ULTRA ETHERNET (UEC) · PENSANDO VULCANO 800G',
    title: 'Ultra Ethernet 216× 800G 跨柜扩展脊骨',
    subtitle: '每卡 3× 800G Vulcano · 整柜 172.8单 / 345.6双 Tb/s (21.6单 / 43.2双 TB/s)',
    specs: [
      { k: '智能网卡', v: 'AMD Pensando "Vulcano" 800G AI NIC' },
      { k: '端口密度', v: '3× 800G / GPU = 216× 800G / 机柜' },
      { k: '单卡 Scale-Out', v: '2.4单 / 4.8双 Tb/s (300 / 600 GB/s)' },
      { k: '整柜 Scale-Out', v: '172.8单 / 345.6双 Tb/s (21.6 / 43.2 TB/s)' }
    ],
    desc: '遵循 Ultra Ethernet Consortium (UEC) 与 RoCE 标准，Pensando Vulcano 800G 具备细粒度报文喷洒（Packet Spraying）与现代拥塞控制能力，整柜 43.2 TB/s 双向跨柜带宽（领先 Vera Rubin NVL72 的 28.8 TB/s 达 50%）让跨百柜、万卡级别的超大模型训练和分布式推理几乎无通信拥堵。'
  },
  fabric_nvlink_compare: {
    category: 'REFERENCE BENCHMARK · CLOSED PROPRIETARY NVLINK 6',
    title: '对比参考：NVIDIA Vera Rubin NVL72 (封闭生态)',
    subtitle: '同样 72 卡 · Scale-Up 260 TB/s 持平 · 但 HBM4 少 50%、Scale-Out 少 33%',
    specs: [
      { k: 'HBM4 容量对比', v: 'Rubin 20.736 TB vs Helios 31.104 TB (+50%)' },
      { k: 'HBM4 带宽对比', v: 'Rubin 1.584 PB/s vs Helios 1.678 PB/s' },
      { k: 'Scale-Up 对比', v: 'NVLink 6 (封闭) vs UALink (开放) 同 260 TB/s' },
      { k: 'Scale-Out 对比', v: 'CX-9 28.8 TB/s 双 vs Vulcano 43.2 TB/s 双' },
      { k: 'FP4 算力对比', v: 'Rubin 2.52 稠/3.60 稀 vs Helios 2.902 稠 EF' },
      { k: '机柜供电对比', v: 'Rubin 800V DC 生态 vs Helios 50V DC ORW' }
    ],
    desc: '将两套 2026 H2 顶级 72 卡机柜并排对比：Vera Rubin NVL72 的王牌在于 36 颗 Vera CPU 带来的 54 TB LPDDR5X 统一内存池与 3.60 EF NVFP4 稀疏推理峰值；而 AMD Helios 则在纯稠密算力（2.902 EF MXFP4 稠密 vs 2.52 EF）、HBM4 显存容量（31.104 TB vs 20.736 TB，+50%）、Scale-Out 跨柜带宽（43.2 TB/s vs 28.8 TB/s，+50%）以及完全开放的 ORW + UALink + UEC 生态上打出极具震撼力的差异化王牌！'
  }
};

export const HELIOS_GUIDES = {
  rack_overview: {
    plain: '把 AMD Helios 想象成一座「打破垄断的开放式双宽 AI 超级工厂机柜」：在 44 OU 双宽 OCP 开放机架里塞进 72 张 Instinct MI455X 旗舰 GPU，整柜独享高达 31.1 TB 的 HBM4 显存——比同代 NVIDIA Vera Rubin NVL72 多出整整 50%！',
    flow: [{ t: '44 OU ORW 双宽开放柜', c: '#ef4444' }, { t: '72× MI455X (31.1TB HBM4)', c: '#f87171' }, { t: 'UALink 260 TB/s 双向', c: '#00f5d4' }, { t: '216× 800G Vulcano 43.2T', c: '#38bdf8' }],
    deep: 'Helios 由 18 层 1P:4G 液冷计算托盘（72× MI455X + 18× Zen 6 EPYC Venice，最高 4,608 核）+ 中部 UALink/UALoE 单跳交换托盘 + 50V DC OCP 电源框构成。MXFP4 整柜纯稠密算力 2.902 EF（标称 2.9 EF），MXFP8 1.447 EF（标称 1.4 EF），BF16 360 PF 稠密 / 727.2 PF 稀疏。整柜固定功耗 AMD 官方未披露（HPE 参考配置 245–246 kW）。'
  },
  compute_tray_overview: {
    plain: '抽出任意一层 Helios 计算托盘，你会看到「1 颗 256 核超大心脏（EPYC Venice）+ 4 张满血 MI455X 算力怪兽 + 12 张 800G 超高速网卡（每张 GPU 配 3 条 800G 通道！）」，上面紧紧扣着 CNC 铜质液冷冷板！',
    flow: [{ t: '1× EPYC Venice (≤256核)', c: '#a855f7' }, { t: '4× MI455X (1.728TB HBM4)', c: '#ef4444' }, { t: '12× Vulcano 800G 网卡', c: '#38bdf8' }],
    deep: '1P:4G 比例搭配高达 1.6 TB/s 的 DDR5 ECC MRDIMM 带宽与 PCIe Gen 6 / Infinity Fabric 一致性互联，单托盘即可输出 161.2 PF MXFP4 稠密算力、93.2 TB/s HBM4 带宽与 14.4 TB/s 双向 UALink Scale-Up 吞吐。'
  },
  mi455x_chip_overview: {
    plain: '打开单颗 Instinct MI455X 就像拆开一座 3200 亿晶体管的微型立体摩天大楼：底层是台积电 3nm 主动 I/O 地基，顶上用 3D 混合键合叠着台积电 2nm 计算大楼，左右两边各排着 6 座（共 12 座！）HBM4 显存粮仓，容量高达 432 GB！',
    flow: [{ t: '2nm XCD 算力芯粒', c: '#ef4444' }, { t: '3D 混合键合 → 3nm IOD', c: '#f97316' }, { t: '12× HBM4 (432GB · 23.3TB/s)', c: '#00f5d4' }],
    deep: '单卡 40.3 PF MXFP4 稠密、20.1 PF MXFP8 稠密、5.0 PF 稠密 / 10.1 PF 稀疏 BF16，HBM4 带宽 23.3 TB/s（官网正式规格，较早期 19.6 TB/s 预告大幅跃升），单卡 TDP 官方未披露。'
  },
  open_fabric_overview: {
    plain: '为什么云厂商极力欢迎 Helios？因为过去想用 72 卡超节点只能买单一厂商的封闭机柜和封闭交换机；Helios 用开放的 UALink 实现同样 260 TB/s 的柜内互连，还用 3 路 800G Ultra Ethernet 把跨柜带宽拉到对手的 1.5 倍！',
    flow: [{ t: '柜内开放 UALink (260 TB/s)', c: '#00f5d4' }, { t: '柜外开放 UEC (43.2 TB/s)', c: '#38bdf8' }, { t: '零厂商锁定万卡集群', c: '#ef4444' }],
    deep: '单卡 Scale-Up 1.8 uni / 3.6 bi TB/s（整柜 129.6 / 259.2 TB/s，标称 260 TB/s）；单卡 Scale-Out 3× 800G = 2.4 uni / 4.8 bi Tb/s（整柜 172.8 / 345.6 Tb/s = 21.6 / 43.2 TB/s，标称 43 TB/s）。'
  },
  helios_orw_frame: {
    plain: '把普通细长机柜横向拉宽成双宽 44 OU（OCP Open Rack Wide），就像把双车道改成四车道，液冷管、电源母排、216 根 800G 光纤全都不打架，换主板像抽屉一样顺滑！',
    flow: [{ t: 'OCP 开源双宽架构', c: '#ef4444' }, { t: '低流阻液冷 & 易维护', c: '#38bdf8' }, { t: '多 OEM 自由供货', c: '#22c55e' }],
    deep: 'HPE、Supermicro、Wiwynn 等生态伙伴均基于 OCP ORW 规范交付整柜级 Helios，避免专有 MGX 机架锁定。'
  },
  helios_compute_trays: {
    plain: '整座机柜叠了整整 18 层计算托盘，每层 4 张 MI455X，合起来正好 72 张 GPU——总显存 31.1 TB，直接吞下超万亿参数大模型与海量并发长对话！',
    flow: [{ t: '18 托盘 × 4 GPU = 72 卡', c: '#ef4444' }, { t: '31.104 TB HBM4', c: '#00f5d4' }, { t: '2.902 EF MXFP4 稠密', c: '#f59e0b' }],
    deep: '18 颗 EPYC Venice (每颗最高 256 核) 总计最高 4,608 个 Zen 6 核心，显著高于 Vera Rubin NVL72 的 36× 88 = 3,168 个 Arm 核心。'
  },
  helios_ualink_switches: {
    plain: '机柜正中央藏着开放标准的「UALink 超级立交桥」：72 张卡之间一步直达，不需要绕远路，双向总车流量高达每秒 260 TB！',
    flow: [{ t: '72× MI455X 托盘', c: '#ef4444' }, { t: '正交盲插背板', c: '#f97316' }, { t: '259.2 TB/s 双向单跳域', c: '#00f5d4' }],
    deep: 'UALink / UALoE 协议支持原生 Load/Store 内存语义与低时延集合通信，直接对标 NVLink 6 交换托盘组。'
  },
  helios_power_50v: {
    plain: '机柜背后两条粗壮的 50V 直流镀锡铜柱就像超级充电轨道，上面插着多组 70+ kW OCP 电源框，托盘一推进去自动夹紧通电！',
    flow: [{ t: 'OCP 电源框 (74/72 kW)', c: '#f59e0b' }, { t: '50V DC 盲插垂直母排', c: '#d97742' }, { t: 'HPE 参考 245–246 kW', c: '#ef4444' }],
    deep: 'AMD 官方未对 Helios 规定单一固定整柜功耗（由各 OEM 按 OCP 电源框配置），HPE 参考机柜实测披露为 245–246 kW。'
  },
  helios_dlc_manifolds: {
    plain: '250 千瓦级怪兽机柜光靠风扇绝对压不住，左右两侧两条冷热液冷大动脉直接把冷却液送到 72 张卡贴片上，热拔插托盘时水口自动锁死一滴不漏！',
    flow: [{ t: '蓝色供水总管', c: '#38bdf8' }, { t: '18 组盲插 QD 进冷板', c: '#d97742' }, { t: '红色高温回水总管', c: '#ef4444' }],
    deep: '双宽 ORW 机架两侧独立液冷通道与中央 50V DC 供电通道物理隔离，极大提升高功率液冷机柜的运行安全性。'
  },
  tray_mi455x_quad: {
    plain: '这 4 张 Instinct MI455X 每张自带 432 GB HBM4 显存，4 张合在一起就有 1.728 TB 显存、每秒 93.2 TB 的读写速度！',
    flow: [{ t: '4× 432 GB = 1.728 TB', c: '#00f5d4' }, { t: '4× 23.3 = 93.2 TB/s', c: '#ef4444' }, { t: '161.2 PF MXFP4 稠密', c: '#f59e0b' }],
    deep: '采用 Enhanced Accelerator Module (EAM) 液冷模组封装，支持 PCIe Gen 6 与 Infinity Fabric 一致性直连 EPYC Venice。'
  },
  tray_epyc_venice: {
    plain: '一颗第 6 代 EPYC "Venice" 就能塞进最高 256 个 Zen 6 核心，顶得上以前好几台服务器！它既管数据喂料，又完全兼容所有现成 x86 软件。',
    flow: [{ t: 'Zen 6 最高 256 核', c: '#a855f7' }, { t: 'DDR5 MRDIMM ≤1.6TB/s', c: '#38bdf8' }, { t: 'PCIe 6 + Infinity Fabric', c: '#ef4444' }],
    deep: '1P:4G 布局降低了 CPU 槽位成本与互联跳数，同时通过 MRDIMM 显著提升主机侧内存带宽。'
  },
  tray_vulcano_nics: {
    plain: '别的机柜通常每张 GPU 配 1 到 2 条 800G 跨机网口，Helios 直接给每张 MI455X 配齐 3 条 Pensando Vulcano 800G！一张托盘 4 卡就有 12 个 800G 狂飙口！',
    flow: [{ t: '3× 800G / GPU', c: '#38bdf8' }, { t: '单卡 4.8 Tb/s 双向', c: '#00f5d4' }, { t: '整柜 43.2 TB/s 双向', c: '#ef4444' }],
    deep: '基于 Ultra Ethernet (UEC) 与 RoCE 标准，支持多路径报文喷洒与硬件遥测拥塞控制，突破大型 MoE 集群 All-to-All 瓶颈。'
  },
  tray_cold_plates: {
    plain: '整块 CNC 铣削紫铜冷板直接压在 4 张 GPU 和 1 颗 CPU 上，冷却液在里面走微米级迷宫把热量吸走，彻底省掉吵闹的高速风扇！',
    flow: [{ t: '冷液进水口 (蓝)', c: '#38bdf8' }, { t: '微通道紫铜冷板吸热', c: '#d97742' }, { t: '热液回水口 (红)', c: '#ef4444' }],
    deep: '闭环压降均衡设计，确保串联或并联支路上的 4 颗 MI455X 保持一致的结温上限与频率稳定性。'
  },
  tray_ualink_dock: {
    plain: '托盘屁股上的金属接口全都是「盲插」设计——推进机柜咔哒一声，14.4 TB/s 双向数据通道和 50V 直流电同时接通！',
    flow: [{ t: '4× 3.6 TB/s UALink', c: '#00f5d4' }, { t: '50V DC 电源卡爪', c: '#f59e0b' }, { t: '零手工拆线维护', c: '#22c55e' }],
    deep: '高速正交连接器显著缩短了铜走线损耗，保证 72 卡单跳一致性域的高信号完整性。'
  },
  chip_xcd_chiplets: {
    plain: '顶层这 8 块最贵的台积电 2nm 小芯片就是「纯算力肌肉」，单卡能跑出 40.3 PF 纯稠密 MXFP4，不靠稀疏注水就非常强悍！',
    flow: [{ t: 'TSMC 2nm CDNA 5 XCD', c: '#ef4444' }, { t: '40.3 PF MXFP4 稠密', c: '#f59e0b' }, { t: '20.1 PF MXFP8 稠密', c: '#00f5d4' }],
    deep: '320B 晶体管多芯粒封装同时支持 5.0 PF 稠密 / 10.1 PF 2:4 稀疏 BF16/FP16 与 315 TFLOPS FP32 矢量/矩阵计算。'
  },
  chip_iod_layer: {
    plain: '压在计算芯片下面的台积电 3nm 底座专管「收发快递和仓储」：负责调度 12 栈 HBM4、片上缓存和 3.6 TB/s 对外通信。',
    flow: [{ t: '3D 混合键合垂直互联', c: '#f97316' }, { t: 'Infinity Cache 共享缓存', c: '#a855f7' }, { t: '12 路 HBM4 + UALink PHY', c: '#00f5d4' }],
    deep: '异构制程解耦（2nm 逻辑 + 3nm I/O）既降低了先进工艺缺陷风险，又提升了大面积封装的综合能效比。'
  },
  chip_hbm4_12stacks: {
    plain: '左右两边一共整整 12 座 HBM4 内存塔！每张卡 432 GB、每秒 23.3 TB 的带宽，比隔壁 Vera Rubin 的 8 座塔（288 GB）直接多出一半显存！',
    flow: [{ t: '12× HBM4 (左6 + 右6)', c: '#00f5d4' }, { t: '432 GB @ 23.3 TB/s', c: '#ef4444' }, { t: '整柜 31.104 TB (+50%)', c: '#22c55e' }],
    deep: '依据 AMD 官方 datasheet，MI455X HBM4 峰值带宽为 23.3 TB/s（整柜 1.678 PB/s），使单卡即可承载更长上下文窗口与更大参数量的活跃专家。'
  },
  chip_interposer: {
    plain: '硅中介层就像埋在城市地下的超密地铁网，用数以百万计的微小铜柱把算力芯片、I/O 底座和 12 座显存塔紧紧连在一起。',
    flow: [{ t: 'XCD ↔ IOD 3D 键合', c: '#ef4444' }, { t: 'IOD ↔ 12× HBM4 硅桥', c: '#38bdf8' }, { t: '23.3 TB/s 零瓶颈喂料', c: '#00f5d4' }],
    deep: '3D 混合键合提供极低每比特能耗（pJ/bit），支撑 320B 级超大规模多芯粒协同工作。'
  },
  chip_substrate: {
    plain: '最下面这块厚实的绿色/暗金基板是芯片的「地基」，既稳稳托住 3200 亿晶体管，又把主板的大电流和高速信号精准导入硅片。',
    flow: [{ t: 'EAM 大尺寸基板', c: '#d4af37' }, { t: '低阻抗垂直供电', c: '#f59e0b' }, { t: 'UALink / PCIe 6 扇出', c: '#00f5d4' }],
    deep: 'Enhanced Accelerator Module 形态针对液冷机柜热机械应力与高电流密度进行了全面加固。'
  },
  chip_lid_coldplate: {
    plain: '扣在最顶上的紫铜微水道盖板就像「芯片冰袋」，把 2nm/3nm 立体芯片叠层产生的热量直接通过液体抽走。',
    flow: [{ t: '微通道铜质冷板', c: '#d97742' }, { t: '压合 XCD + 12× HBM4', c: '#ef4444' }, { t: '高效稳态液冷', c: '#38bdf8' }],
    deep: '针对 3D 堆叠中心热点与外围 12 栈 HBM4 的不同热密度分布，采用分区微流道定向导流。'
  },
  fabric_ualink_core: {
    plain: 'UALink 就像把 NVIDIA 专有的 NVLink 做成了全行业通用的「USB-C 开放版」：速度同样做到整柜 260 TB/s 双向，但不再被任何一家厂商绑定！',
    flow: [{ t: '1.8单 / 3.6双 TB/s/卡', c: '#00f5d4' }, { t: '72卡 259.2 TB/s 双向', c: '#ef4444' }, { t: '开放 UALink / UALoE 生态', c: '#22c55e' }],
    deep: '单跳交换架构实现 72 GPU 统一 Load/Store 内存语义域，消除多跳延迟抖动。'
  },
  fabric_uec_spine: {
    plain: '如果说 UALink 管「机柜内部」，那 216 个 800G Pensando Vulcano 就是机柜对外的「超级跨海大桥」——每秒 43.2 TB 双向流量把几百座机柜拼成万卡超级大脑！',
    flow: [{ t: '216× 800G 端口/柜', c: '#38bdf8' }, { t: '172.8单 / 345.6双 Tb/s', c: '#00f5d4' }, { t: '21.6单 / 43.2双 TB/s', c: '#ef4444' }],
    deep: '相比 Vera Rubin NVL72 的 144× 800G ConnectX-9 (28.8 TB/s 双向)，Helios 跨柜 Scale-Out 带宽领先整整 50%。'
  },
  fabric_nvlink_compare: {
    plain: '把 Helios 和 Vera Rubin NVL72 摆在一起看最明白：两者都是 72 卡 260 TB/s 液冷巨兽，Rubin 靠稀疏推理和 54 TB CPU 内存见长，Helios 靠多出 50% 的 HBM4 显存、多出 50% 的跨柜带宽和彻底开放标准正面硬刚！',
    flow: [{ t: 'HBM4: 31.1T vs 20.7T (+50%)', c: '#ef4444' }, { t: 'Scale-Out: 43.2T vs 28.8T (+50%)', c: '#38bdf8' }, { t: 'Scale-Up: 260T vs 260T (开放vs封闭)', c: '#00f5d4' }],
    deep: '具体选型取决于工作负载：超长上下文与多专家显存敏感推理、以及追求无锁定开放以太网/ORW 基础设施的云厂商高度青睐 AMD Helios。'
  }
};

export const HELIOS_BANDWIDTH_LINKS = {
  rack: [
    { group: 'hbm4', color: '#ef4444', value: '1.678 PB/s 聚合 HBM4', title: '72× MI455X · 31.104 TB HBM4 (+50% vs Rubin)', sub: '单卡 12 栈 432 GB @ 23.3 TB/s · 2.902 EF MXFP4 稠密', from: new THREE.Vector3(-0.62, 2.75, 0.52), to: new THREE.Vector3(0.62, 0.72, 0.52), fromOff: new THREE.Vector3(0, 0.14, 0.48), toOff: new THREE.Vector3(0, -0.1, 0.48), arcVec: new THREE.Vector3(0, 0, 0.72), radius: 0.02 },
    { group: 'ualink', color: '#00f5d4', value: '129.6单 / 259.2双 TB/s', title: 'UALink / UALoE 72卡单跳一致性域 (标称 260 TB/s)', sub: '单卡 1.8单 / 3.6双 TB/s · 开放标准正交盲插交换背板', from: new THREE.Vector3(0, 2.85, -0.68), to: new THREE.Vector3(0, 0.75, -0.68), fromOff: new THREE.Vector3(0, 0.12, -0.35), toOff: new THREE.Vector3(0, -0.12, -0.35), arcVec: new THREE.Vector3(0.62, 0, -0.68), radius: 0.022 },
    { group: 'uec', color: '#38bdf8', value: '21.6单 / 43.2双 TB/s', title: '216× 800G Pensando Vulcano Scale-Out', sub: '172.8单 / 345.6双 Tb/s · 每 GPU 3× 800G UEC/RoCE', from: new THREE.Vector3(0.75, 2.45, 0.18), to: new THREE.Vector3(0.75, 1.15, 0.18), fromOff: new THREE.Vector3(0.32, 0.12, 0.25), toOff: new THREE.Vector3(0.32, -0.08, 0.25), arcVec: new THREE.Vector3(0.68, 0, 0.22), radius: 0.018 },
    { group: 'power', color: '#f59e0b', value: '50V DC · 100% DLC', title: 'OCP ORW 双宽液冷 + 50V DC 母排', sub: 'AMD 固定功耗官方未披露（HPE 参考配置 245–246 kW）', from: new THREE.Vector3(-0.82, 3.25, -0.15), to: new THREE.Vector3(-0.82, 0.25, -0.15), fromOff: new THREE.Vector3(-0.42, 0, 0), toOff: new THREE.Vector3(-0.42, 0, 0), arcVec: new THREE.Vector3(-0.55, 0, 0.28), radius: 0.016 }
  ],
  compute_tray: [
    { group: 'hbm4', color: '#ef4444', value: '93.2 TB/s 单盘 HBM4', title: '4× MI455X (1.728 TB HBM4 · 161.2 PF MXFP4)', sub: '每卡 432 GB (12 栈) @ 23.3 TB/s', from: new THREE.Vector3(-0.62, 0.12, -0.12), to: new THREE.Vector3(0.62, 0.12, -0.12), fromOff: new THREE.Vector3(0, 0.1, 0), toOff: new THREE.Vector3(0, 0.1, 0), arcVec: new THREE.Vector3(0, 0.45, -0.2), radius: 0.017 },
    { group: 'ualink', color: '#00f5d4', value: '7.2单 / 14.4双 TB/s', title: '单盘 4× MI455X → UALink 盲插背板', sub: '每 GPU 1.8单 / 3.6双 TB/s 直通机柜 72 卡域', from: new THREE.Vector3(0.22, 0.12, -0.12), to: new THREE.Vector3(0.22, 0.14, -0.78), fromOff: new THREE.Vector3(0, 0.1, 0), toOff: new THREE.Vector3(0, 0.08, -0.34), arcVec: new THREE.Vector3(0.28, 0.34, 0), radius: 0.016 },
    { group: 'uec', color: '#38bdf8', value: '9.6单 / 19.2双 Tb/s', title: '12× Pensando Vulcano 800G (3×800G/GPU)', sub: '单盘 1.2单 / 2.4双 TB/s 跨柜 UEC / RoCE 吞吐', from: new THREE.Vector3(-0.22, 0.12, -0.12), to: new THREE.Vector3(-0.22, 0.14, 0.68), fromOff: new THREE.Vector3(0, 0.1, 0), toOff: new THREE.Vector3(0, 0.12, 0.35), arcVec: new THREE.Vector3(-0.28, 0.36, 0), radius: 0.016 },
    { group: 'power', color: '#a855f7', value: '1.6 TB/s MRDIMM', title: '1× EPYC "Venice" (≤256 核 Zen 6)', sub: 'PCIe Gen 6 + Infinity Fabric 一致性驱动 4× MI455X', from: new THREE.Vector3(0, 0.14, 0.34), to: new THREE.Vector3(-0.62, 0.12, -0.12), fromOff: new THREE.Vector3(0, 0.14, 0.18), toOff: new THREE.Vector3(0, 0.1, 0), arcVec: new THREE.Vector3(-0.22, 0.38, 0.15), radius: 0.014 }
  ],
  mi455x_chip: [
    { group: 'hbm4', color: '#00f5d4', value: '23.3 TB/s · 432 GB', title: '12× HBM4 堆栈 → 3nm IOD → 2nm XCD', sub: '左右各 6 栈 · 较 Vera Rubin 288 GB 容量 +50%', from: new THREE.Vector3(-0.62, 0.22, 0), to: new THREE.Vector3(0.62, 0.22, 0), fromOff: new THREE.Vector3(-0.28, 0.26, 0), toOff: new THREE.Vector3(0.28, 0.26, 0), arcVec: new THREE.Vector3(0, 0.42, 0.32), radius: 0.017 },
    { group: 'ualink', color: '#ef4444', value: '3D 混合键合 (320B)', title: '2nm CDNA 5 XCD ↔ 3nm 主动 IOD', sub: '40.3 PF MXFP4 / 20.1 PF MXFP8 / 5.0 PF BF16 稠密', from: new THREE.Vector3(0, 0.34, 0), to: new THREE.Vector3(0, 0.18, 0), fromOff: new THREE.Vector3(0, 0.56, 0), toOff: new THREE.Vector3(0, 0.24, 0), arcVec: new THREE.Vector3(0.42, 0.05, 0.24), radius: 0.016 },
    { group: 'uec', color: '#38bdf8', value: '3.6 TB/s UALink + 4.8 Tb/s UEC', title: '单卡对外 Scale-Up + Scale-Out 双栈', sub: '1.8单/3.6双 TB/s UALink + 3×800G Vulcano (600 GB/s 双)', from: new THREE.Vector3(0, 0.14, -0.45), to: new THREE.Vector3(0, 0.04, -0.78), fromOff: new THREE.Vector3(0, 0.2, 0), toOff: new THREE.Vector3(0, -0.1, -0.22), arcVec: new THREE.Vector3(-0.28, 0.22, -0.18), radius: 0.014 }
  ],
  open_fabric: [
    { group: 'ualink', color: '#00f5d4', value: '259.2 TB/s 双 (标称 260)', title: 'UALink / UALoE 72卡开放 Scale-Up 域', sub: '129.6单 / 259.2双 TB/s · 单跳 Load/Store 一致性', from: new THREE.Vector3(-0.35, 1.35, 0), to: new THREE.Vector3(-0.35, 0.42, 1.25), fromOff: new THREE.Vector3(0, 0.35, 0), toOff: new THREE.Vector3(0, 0, 0.35), arcVec: new THREE.Vector3(-0.35, 0.45, 0.35), radius: 0.022 },
    { group: 'uec', color: '#38bdf8', value: '43.2 TB/s 双 (345.6 Tb/s)', title: 'Ultra Ethernet 216× 800G Vulcano 跨柜扩展', sub: '21.6单 / 43.2双 TB/s · 比 Vera Rubin (28.8T) 高 +50%', from: new THREE.Vector3(-0.35, 1.35, 0), to: new THREE.Vector3(2.35, 1.55, 0), fromOff: new THREE.Vector3(0, 0.35, 0), toOff: new THREE.Vector3(0.45, 0.25, 0), arcVec: new THREE.Vector3(0, 0.85, -0.25), radius: 0.022 },
    { group: 'hbm4', color: '#76b900', value: '开放 vs 封闭对比', title: 'UALink + UEC vs NVLink 6 + CX-9', sub: 'Scale-Up 同 260 TB/s · Helios HBM4 & Scale-Out 均 +50%', from: new THREE.Vector3(-2.65, 1.15, -0.55), to: new THREE.Vector3(-0.35, 1.35, 0), fromOff: new THREE.Vector3(-0.35, 0.15, -0.25), toOff: new THREE.Vector3(0, 0.35, 0), arcVec: new THREE.Vector3(0, 0.72, -0.35), radius: 0.017 }
  ]
};

export const HELIOS_ROADMAP = [
  { step: '01', level: '整柜全景', levelColor: '#ef4444', title: '认识 44 OU OCP Open Rack Wide (ORW) 开放双宽机柜', summary: 'Helios 用双宽开放机架容纳 18 层 1P:4G 液冷托盘（72× MI455X + 18× EPYC Venice）、UALink 交换托盘、50V DC 母排与双侧 DLC 液冷总管。', keyFacts: ['72× MI455X · 31.104 TB HBM4', '2.902 EF MXFP4 稠密', 'HPE 参考 245–246 kW'], jumpLabel: '▶ 展开 44 OU ORW 整柜 + 带宽图谱', jumpAction: { mode: 'rack', explode: 0.55, bandwidth: true } },
  { step: '02', level: '计算托盘', levelColor: '#a855f7', title: '拆解 1P:4G 计算托盘：EPYC Venice + 4× MI455X + 12× 800G', summary: '1 颗最高 256 核 Zen 6 EPYC Venice 领衔 4 张 MI455X，每张 GPU 独享 3 路 Pensando Vulcano 800G AI 网卡，全覆盖 CNC 铜质液冷冷板。', keyFacts: ['最高 256 核 Zen 6 / 盘', '12× 800G Vulcano / 盘', '1.728 TB HBM4 / 盘'], jumpLabel: '▶ 切入 Helios 4卡计算托盘视图', jumpAction: { mode: 'compute_tray', explode: 0.75, bandwidth: true } },
  { step: '03', level: '芯片解剖', levelColor: '#00f5d4', title: '透视 Instinct MI455X：320B 晶体管 3D 芯粒与 12 栈 HBM4', summary: '将 2nm CDNA 5 XCD、3nm 主动 IOD、硅中介层与左右共 12 颗 HBM4 堆栈（432 GB @ 23.3 TB/s）逐层拉开，看清 +50% 显存优势的物理来源！', keyFacts: ['TSMC 2nm/3nm · 320B', '12× HBM4 (432 GB)', '23.3 TB/s 峰值带宽'], jumpLabel: '▶ 炸开 MI455X 3D 芯粒封装', jumpAction: { mode: 'mi455x_chip', explode: 0.88, bandwidth: true } },
  { step: '04', level: '开放互联', levelColor: '#38bdf8', title: 'UALink (260 TB/s) + Ultra Ethernet (43.2 TB/s) 正面对决 NVLink 6', summary: '在 3D 集群拓扑里直观对比全开放 UALink / UEC 双层互联与封闭 NVLink 6 生态，并一键打开 Helios vs Vera Rubin NVL72 全指标硬核对比表！', keyFacts: ['UALink 259.2 TB/s 双向', 'Vulcano 43.2 TB/s 双向', '开放 ORW 无厂商锁定'], jumpLabel: '▶ 进入开放互联集群 & 对比视图', jumpAction: { mode: 'open_fabric', explode: 0.45, bandwidth: true } }
];

// Head-to-Head Audited Comparison: AMD Helios Rack vs NVIDIA Vera Rubin NVL72
// Every single number verified directly from data/hardware-new5-verified.json
export const HELIOS_VS_RUBIN_COMPARE = {
  headers: ['对比维度', 'AMD Helios Rack (72× MI455X)', 'NVIDIA Vera Rubin NVL72 (72× Rubin)', '架构差异与胜负洞察'],
  rows: [
    ['机柜与开放标准', '1× 44 OU OCP Open Rack Wide (ORW 双宽开放)', '1× MGX / ORv3 级液冷专有窄机柜', 'Helios 基于 OCP ORW 开放规范，打破专有机柜锁定'],
    ['AI 加速器配置', '72× Instinct MI455X (CDNA 5 · 2nm/3nm · 320B)', '72× Rubin 双光罩 GPU (TSMC 3nm级 · 336B)', 'MI455X 率先引入 2nm XCD + 3nm IOD 3D 芯粒'],
    ['主机 CPU 配置', '18× EPYC "Venice" (Zen 6 · 最高 4,608 核 · 1:4)', '36× Vera CPU (88核 Olympus · 3,168 核/6,336 线程 · 1:2)', 'Helios 通用 x86 物理核多 45%；Rubin 配 54 TB LPDDR5X'],
    ['FP4 / MXFP4 算力 (单卡)', '40.3 PF 稠密 (OCP MXFP4)', '35.0 PF 稠密(训) / 50.0 PF 稀疏(推 · NVFP4)', 'Helios 纯稠密高 +15%；Rubin 自适应压缩稀疏峰值更高'],
    ['FP4 / MXFP4 算力 (整柜)', '2.902 EF 稠密 (标称 2.9 EF)', '2.52 EF 稠密(训) / 3.60 EF 稀疏(推)', 'Helios 整柜稠密训练/推理算力领先 +15.2%'],
    ['FP8 / MXFP8 算力 (整柜)', '1.447 EF 稠密 (标称 1.4 EF · 20.1 PF/卡)', '1.26 EF 稠密 (17.5 PF/卡)', 'Helios FP8 稠密吞吐领先 +14.9%'],
    ['BF16 / FP16 算力 (整柜)', '360.0 PF 稠密 / 727.2 PF 2:4 稀疏 (5.0/10.1 PF/卡)', '288.0 PF 稠密 (4.0 PF/卡)', 'Helios BF16 稠密领先 +25.0%'],
    ['单卡 HBM4 容量', '432 GB (12 堆栈 HBM4)', '288 GB (8 堆栈 HBM4)', 'Helios 单卡 HBM4 容量领先整整 +50%！'],
    ['整柜总 HBM4 容量', '31.104 TB HBM4 (31,104 GB)', '20.736 TB HBM4 (+54.0 TB LPDDR5X = 74.736 TB)', '纯 HBM4 池 Helios 多 50%；Rubin 叠加 CPU 内存总池更大'],
    ['HBM4 显存带宽', '23.3 TB/s/卡 · 整柜 1.678 PB/s (1,677.6 TB/s)', '22.0 TB/s/卡 · 整柜 1.584 PB/s (1,584 TB/s)', 'Helios HBM4 峰值带宽领先 +5.9%'],
    ['Scale-Up 柜内互联', 'UALink / UALoE 开放单跳交换 (72 卡域)', 'NVLink 6 + 9× L1 NVLink Switch (封闭专有)', '同为 1.8单/3.6双 TB/s/卡、整柜 259.2 (标称 260) TB/s 双向'],
    ['Scale-Out 跨柜网卡', '216× 800G Pensando Vulcano (3× 800G/GPU · UEC)', '144× ConnectX-9 (2× 800G/GPU) + 18× BF-4 DPU', 'Helios 东西向跨柜带宽 43.2 TB/s 双，比 Rubin 28.8 TB/s 高 +50%'],
    ['供电与整柜功耗', '50V DC 母排 · 官方未披露（HPE 参考 245–246 kW）', '800V DC 生态 · 官方未披露（OEM 常见 180–230+ kW）', 'Helios 复用成熟 50V DC OCP；Rubin 引领 800V DC 高压演进'],
    ['散热架构', 'ORW 双宽直触液冷 (DLC)', '100% 温水直触液冷 (DLC · 零托盘风扇)', '两者均为全机柜级直触液冷架构']
  ]
};
