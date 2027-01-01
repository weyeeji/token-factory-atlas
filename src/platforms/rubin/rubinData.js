import * as THREE from 'three';

// Verified Technical Dataset for NVIDIA Vera Rubin NVL72 (VR200 / R100)
// Sole Numerical Source of Truth: data/hardware-new5-verified.json ("vera-rubin-nvl72")
// - Rack: 1× MGX / ORv3-class 48U Full-Liquid Rack (18 Compute Trays + 9 NVLink 6 Switch Trays)
// - Accelerators: 72× NVIDIA Rubin Dual-Die GPUs (TSMC 3nm-class, 336B transistors, 224 SMs, 896 Tensor Cores, CoWoS-L, 3rd-Gen Transformer Engine)
// - Host CPUs: 36× NVIDIA Vera CPUs (88 custom Olympus Arm-compatible cores each, SMT2 = 176 threads/CPU -> 3,168 cores / 6,336 threads rack)
// - Memory:
//     * HBM4: 8 stacks/GPU, 288 GB @ 22.0 TB/s per GPU -> 20,736 GB (20.736 TB) @ 1,584 TB/s (1.584 PB/s) rack
//     * CPU LPDDR5X (SOCAMM): 1.5 TB/CPU (3.0 TB/tray) -> 54.0 TB rack
//     * Combined Coherent Fast Memory: 74.736 TB (~74.74 TB)
//     * NVLink-C2C: 0.9 TB/s uni / 1.8 TB/s bi per CPU -> 32.4 TB/s uni / 64.8 TB/s bi rack (vendor headline 65 TB/s)
// - Compute:
//     * Per GPU: NVFP4 35.0 PF dense (train) / 50.0 PF sparse (infer); FP8/FP6 17.5 PF dense; BF16/FP16 4.0 PF dense; TF32 2.0 PF dense; FP32 130 TF; FP64 33.33 TF
//     * Per Rack (72 GPUs): NVFP4 2.52 EF (2,520 PF) dense / 3.60 EF (3,600 PF) sparse; FP8/FP6 1.26 EF (1,260 PF) dense; BF16/FP16 288 PF dense; TF32 144 PF dense; FP32 9,360 TF; FP64 2,400 TF
// - Scale-Up (NVLink 6):
//     * 9× L1 NVLink 6 Switch Trays, Non-Blocking All-to-All 72-GPU domain
//     * Per GPU: 1.8 TB/s uni / 3.6 TB/s bi (14.4 Tb/s uni / 28.8 Tb/s bi)
//     * Rack Aggregate: 129.6 TB/s uni / 259.2 TB/s bi (vendor headline 260 TB/s)
// - Scale-Out:
//     * East-West: 144× ConnectX-9 SuperNIC ASICs (2× 800 Gb/s = 1.6 Tb/s uni / 3.2 Tb/s bi per GPU = 200 GB/s uni / 400 GB/s bi)
//       -> Rack Aggregate: 115.2 Tb/s uni / 230.4 Tb/s bi = 14.4 TB/s uni / 28.8 TB/s bi (Quantum-X800 IB / Spectrum-6 Ethernet)
//     * North-South: 18× BlueField-4 DPUs (1/tray, 800 Gb/s uni / 1.6 Tb/s bi each -> 14.4 Tb/s uni / 28.8 Tb/s bi rack)
// - Power & Cooling:
//     * 100% Direct Liquid Cooling (DLC), warm-water inlet capable, zero tray fans
//     * 800V DC next-gen rack power ecosystem (dynamic power-steering; OEM also supports legacy HV/54V MGX shelves)
//     * Official fixed rack kW: 官方未披露（OEM 实装参考 ~180–230+ kW）; Per-chip TDP: 官方未披露

export const RUBIN_HIERARCHY = {
  rack: [
    { id: 'rack_compute_upper', specKey: 'vr_compute_trays', targetMode: 'compute_tray', name: '上区 10× Vera Rubin 计算托盘', uRange: '40× GPU + 20× CPU', color: '#76b900', short: 'MGX Gen-2 无风扇全液冷 · 每盘 4× Rubin + 2× Vera' },
    { id: 'rack_nvlink6_switches', specKey: 'vr_nvlink6_switches', name: '中区 9× NVLink 6 交换托盘', uRange: 'L1 全阻塞无关', color: '#00f5d4', short: '整柜 129.6单 / 259.2双 TB/s (标称 260 TB/s) 72卡互联' },
    { id: 'rack_compute_lower', specKey: 'vr_compute_trays', targetMode: 'compute_tray', name: '下区 8× Vera Rubin 计算托盘', uRange: '32× GPU + 16× CPU', color: '#95e600', short: '上下合 18 托盘 = 72× Rubin + 36× Vera (74.74 TB 内存)' },
    { id: 'rack_backplane', specKey: 'vr_cableless_backplane', name: '背部 NVLink 6 无缆盲插背板', uRange: 'Cableless 盲插', color: '#38bdf8', short: '高密盲插高速中背板 · 零铜缆杂乱 · 极速维保热插拔' },
    { id: 'rack_power_800v', specKey: 'vr_power_800v', targetMode: 'token_pod', name: '800V DC 高压直流电源框 & 母排', uRange: '800V DC 生态', color: '#f59e0b', short: '固定功耗官方未披露（OEM 实装参考 ~180–230+ kW）' },
    { id: 'rack_manifolds', specKey: 'vr_dlc_manifolds', name: '100% 温水直触液冷分水器 (DLC)', uRange: '零托盘风扇', color: '#0ea5e9', short: '冷供蓝 / 热回红立式分液歧管 + 盲插快接头' }
  ],
  compute_tray: [
    { id: 'tray_coldplate', specKey: 'vr_tray_coldplate', name: '全覆盖 100% DLC 微通道铜冷板', uRange: '零风扇温水液冷', color: '#e69262', short: '同时覆盖 4× Rubin、2× Vera、8× CX-9 与 BF-4' },
    { id: 'tray_rubin_gpus', specKey: 'vr_rubin_gpu', targetMode: 'rubin_die', name: '4× Rubin 双芯 GPU (HBM4)', uRange: '1,152 GB / 88 TB/s', color: '#76b900', short: '单卡 288 GB @ 22 TB/s · 35 PF 稠 / 50 PF 稀 NVFP4' },
    { id: 'tray_vera_cpus', specKey: 'vr_vera_cpu', name: '2× Vera CPU + 3 TB LPDDR5X', uRange: '176核 / 352线程', color: '#a855f7', short: '单颗 88 核 Olympus Arm (SMT2) + 1.5 TB SOCAMM' },
    { id: 'tray_cx9_nics', specKey: 'vr_cx9_bf4', name: '8× ConnectX-9 (1.6 Tb/s/卡)', uRange: '6.4单 / 12.8双 Tb', color: '#00f5d4', short: '每 GPU 2× 800G SuperNIC · Quantum-X800 / Spectrum-6' },
    { id: 'tray_bf4_dpu', specKey: 'vr_bf4_dpu', name: '1× BlueField-4 800G DPU', uRange: '800G单 / 1.6T双', color: '#38bdf8', short: '南北向存储、多租户安全隔离与遥测卸载' },
    { id: 'tray_blindmate_io', specKey: 'vr_cableless_backplane', name: '尾部 NVLink 6 & 800V 盲插背板口', uRange: '无线缆维护', color: '#f59e0b', short: '单盘直连背板 14.4 TB/s 双向 NVLink 6 + 盲插液冷口' }
  ],
  rubin_die: [
    { id: 'die_lid_coldplate', specKey: 'vr_tray_coldplate', name: '精密微通道直触液冷顶盖', uRange: '100% DLC', color: '#e69262', short: '高导热铜质微通道直压双光罩 3nm 硅片' },
    { id: 'die_compute_twin', specKey: 'vr_rubin_silicon', name: '2× 光罩级 3nm Rubin 计算硅片', uRange: '336B · 224 SM', color: '#76b900', short: '896 Tensor Cores · 第三代 Transformer Engine 自适应压缩' },
    { id: 'die_hbm4_stacks', specKey: 'vr_hbm4_memory', name: '8× HBM4 高带宽显存堆栈', uRange: '288 GB @ 22 TB/s', color: '#00f5d4', short: '2026 官方首发 22.0 TB/s/卡 (2.75× GB300 HBM3e!)' },
    { id: 'die_nvlink6_serdes', specKey: 'vr_nvlink6_serdes', name: 'NVLink 6 高速 SerDes I/O 桥', uRange: '1.8单 / 3.6双 TB/s', color: '#38bdf8', short: '单卡 14.4单 / 28.8双 Tb/s 柜内全对等互联通道' },
    { id: 'die_cowos_l', specKey: 'vr_cowos_l', name: 'CoWoS-L 硅中介层 & 有机封装基板', uRange: 'Dual-Die LSI', color: '#d4af37', short: '嵌入式硅桥无缝缝合双光罩核心与 8 颗 HBM4 堆栈' }
  ],
  token_pod: [
    { id: 'pod_rack_a', specKey: 'rack_overview', targetMode: 'rack', name: '左柜：Vera Rubin NVL72 #1', uRange: '72× Rubin GPU', color: '#76b900', short: '2.52 EF 稠 / 3.60 EF 稀 NVFP4 · 20.736 TB HBM4' },
    { id: 'pod_rack_b', specKey: 'rack_overview', targetMode: 'rack', name: '右柜：Vera Rubin NVL72 #2', uRange: '72× Rubin GPU', color: '#95e600', short: '双柜合体 144 GPU · 5.04 EF 稠 / 7.20 EF 稀 NVFP4' },
    { id: 'pod_800v_sidecar', specKey: 'vr_800v_vs_54v', name: '800V DC 边柜配电 & 顶部直流母排', uRange: '800V vs 54V 对比', color: '#f59e0b', short: '高压直流削减巨量铜排与线损 · 支撑 MW/GW 级 AI 工厂' },
    { id: 'pod_cx9_optical', specKey: 'vr_pod_scaleout', name: 'ConnectX-9 全光 Scale-Out 网络桥', uRange: '28.8 TB/s 双/柜', color: '#00f5d4', short: '每柜 144× CX-9 (115.2单/230.4双 Tb/s) · Quantum-X800 / Spectrum-6' },
    { id: 'pod_cdu_loop', specKey: 'vr_dlc_manifolds', name: 'AI 工厂级温水液冷分配单元 (CDU)', uRange: '100% DLC 闭环', color: '#0ea5e9', short: '高进水温度大幅省去冷水机能耗 · 面向吉瓦级工厂' }
  ]
};

export const RUBIN_SPECS = {
  rack_overview: {
    category: 'MGX RACK-SCALE 72-GPU AI SUPERCOMPUTER',
    title: 'NVIDIA Vera Rubin NVL72',
    subtitle: '48U 100% 温水液冷整柜 · 72× Rubin 双芯 GPU + 36× Vera 88核 CPU · 800V DC 生态',
    specs: [
      { k: 'NVFP4 算力 (72卡)', v: '2.52 稠(训) / 3.60 稀(推) EF' },
      { k: 'FP8 / BF16 稠密', v: '1.26 EF FP8 · 288 PF BF16' },
      { k: '整柜 HBM4 显存', v: '20.736 TB @ 1.584 PB/s' },
      { k: '统一高速内存池', v: '74.74 TB (+54 TB LPDDR5X)' },
      { k: 'NVLink 6 柜内域', v: '129.6单 / 259.2双 TB/s (260)' },
      { k: '整柜功耗 / 散热', v: '官方未披露 (OEM ~180–230+ kW) · 100% DLC' }
    ],
    desc: 'NVIDIA Vera Rubin NVL72（2026 H2 官方发布）将单柜 72 卡液冷超节点全面推入 HBM4、NVLink 6 与 800V DC 时代：单柜 72 颗 3nm 双芯 Rubin GPU（336B 晶体管）搭配 36 颗自研 88 核 Olympus 架构 Vera CPU，实现 2.52 EF 稠密 / 3.60 EF 稀疏 NVFP4 算力、1.584 PB/s 显存带宽与 260 TB/s 级无阻塞互联！',
    actionLabel: '❖ 拆解 Bianca Gen-2 计算托盘 (4× Rubin + 2× Vera)',
    actionMode: 'compute_tray',
    subparts: [
      { id: 'rack_compute_upper', name: '18× Vera Rubin 计算托盘 (4G:2C)', detail: '72× Rubin GPU + 36× Vera CPU (3,168核)', mode: 'compute_tray' },
      { id: 'rack_nvlink6_switches', name: '9× NVLink 6 L1 交换托盘', detail: '259.2 TB/s 双向 (标称 260 TB/s) 全互联', mode: 'rack' },
      { id: 'rack_backplane', name: '背部 NVLink 6 无缆盲插背板', detail: 'Cableless 盲插架构 + 144× CX-9 出柜光口', mode: 'compute_tray' },
      { id: 'rack_power_800v', name: '800V DC 高压直流配电 & 双柜工厂', detail: '800V DC 生态 · 官方固定 kW 未披露 (OEM ~180–230+ kW)', mode: 'token_pod' }
    ]
  },
  compute_tray_overview: {
    category: 'MGX GEN-2 BIANCA COMPUTE TRAY (2× VERA + 4× RUBIN)',
    title: 'Vera Rubin 计算托盘 (Bianca Gen-2)',
    subtitle: '2× Vera CPU (176核/352线程 · 3 TB LPDDR5X) + 4× Rubin GPU (1,152 GB HBM4) + 8× CX-9 + 1× BF-4',
    specs: [
      { k: '单盘 Rubin GPU', v: '4× 双芯 GPU (1,152 GB HBM4)' },
      { k: '单盘 HBM4 带宽', v: '88.0 TB/s (4× 22.0 TB/s)' },
      { k: '单盘 Vera CPU', v: '2× 88核 Olympus (352线程)' },
      { k: '单盘 CPU 内存', v: '3.0 TB LPDDR5X (SOCAMM)' },
      { k: '单盘 Scale-Out', v: '8× ConnectX-9 (1.6 Tb/s/GPU)' },
      { k: 'DPU & 散热', v: '1× BlueField-4 800G · 100% DLC' }
    ],
    desc: '每块 1U 级 MGX Gen-2 计算托盘彻底取消托盘风扇，改用全覆盖 100% 温水直触铜冷板与背部全盲插设计：一盘集成 2 颗 Vera CPU、4 颗 Rubin 双芯 GPU、8 颗 ConnectX-9 SuperNIC 与 1 颗 BlueField-4 DPU，通过 NVLink-C2C（单 CPU 1.8 TB/s 双向）构建高达 4.15 TB 的单盘一致性高速内存池。',
    subparts: [
      { id: 'tray_rubin_gpus', name: '4× NVIDIA Rubin 双芯 GPU', detail: '288 GB HBM4 @ 22 TB/s/卡 · 双击看硅片爆炸图', mode: 'rubin_die' },
      { id: 'tray_vera_cpus', name: '2× NVIDIA Vera CPU (Olympus)', detail: '176核/352线程 + 3 TB SOCAMM LPDDR5X' },
      { id: 'tray_cx9_nics', name: '8× ConnectX-9 SuperNIC ASIC', detail: '每卡 2× 800G = 1.6 Tb/s 单向 / 3.2 Tb/s 双向' },
      { id: 'tray_bf4_dpu', name: '1× BlueField-4 800G DPU', detail: '800 Gb/s 单向 / 1.6 Tb/s 双向南北向与安全' }
    ]
  },
  rubin_die_overview: {
    category: 'TSMC 3NM DUAL-DIE COWOS-L PACKAGE · 336B TRANSISTORS',
    title: 'NVIDIA Rubin 双芯 GPU + 8× HBM4 封装',
    subtitle: '2× 光罩级 3nm 硅片 (336B 晶体管 · 224 SM · 896 Tensor Cores) + 288 GB HBM4 @ 22.0 TB/s',
    specs: [
      { k: '制程与晶体管', v: 'TSMC 3nm 级 · 336B 晶体管' },
      { k: '核心阵列规模', v: '224 SMs · 896 Tensor Cores' },
      { k: 'NVFP4 单卡算力', v: '35 PF 稠密(训) / 50 PF 稀疏(推)' },
      { k: 'FP8 / BF16 稠密', v: '17.5 PF FP8 · 4.0 PF BF16' },
      { k: 'HBM4 显存规格', v: '8× 堆栈 · 288 GB @ 22.0 TB/s' },
      { k: 'NVLink 6 & TDP', v: '3.6 TB/s 双向 · 单卡 TDP 官方未披露' }
    ],
    desc: 'Rubin GPU 采用台积电 3nm 级双光罩级芯片（Dual Reticle-Limit Dies）与 CoWoS-L 先进封装，将 3,360 亿晶体管与 8 颗新一代 HBM4 堆栈紧密整合。单卡显存带宽飙升至惊人的 22.0 TB/s（GB300 HBM3e 的 2.75 倍！），并配备第三代 Transformer Engine 硬件自适应压缩。',
    subparts: [
      { id: 'die_compute_twin', name: '2× 光罩级 3nm Rubin 计算硅片', detail: '336B 晶体管 · 224 SM · 896 Tensor Cores' },
      { id: 'die_hbm4_stacks', name: '8× HBM4 显存堆栈', detail: '288 GB 容量 @ 22.0 TB/s 理论峰值带宽' },
      { id: 'die_cowos_l', name: 'CoWoS-L 中介层 & LSI 硅桥', detail: '无缝统一双芯片算力与高速内存寻址' },
      { id: 'die_nvlink6_serdes', name: 'NVLink 6 SerDes 桥接阵', detail: '1.8 TB/s 单向 / 3.6 TB/s 双向 (28.8 Tb/s 双)' }
    ]
  },
  token_pod_overview: {
    category: '800V DC GIGAWATT AI FACTORY · DUAL-RACK NVL144-GPU POD',
    title: '800V DC 双柜 AI 工厂单元 (2× NVL72 = 144 GPU)',
    subtitle: 'ConnectX-9 28.8 TB/s 双向/柜全光互联 + 800V DC 边柜直流母排架构 (对比传统 54V)',
    specs: [
      { k: '双柜算力聚合', v: '5.04 EF 稠 / 7.20 EF 稀 NVFP4' },
      { k: '双柜显存 + CPU池', v: '41.47 TB HBM4 + 108 TB LPDDR5X' },
      { k: '单柜 Scale-Out', v: '14.4单 / 28.8双 TB/s (144× CX-9)' },
      { k: '南北向 DPU 聚合', v: '18× BF-4/柜 (14.4单/28.8双 Tb/s)' },
      { k: '配电架构代际跃迁', v: '800V DC 高压直流 vs 传统 54V' },
      { k: '单柜功耗参考', v: '官方未披露 (OEM 实装 ~180–230+ kW)' }
    ],
    desc: '当单机柜功耗迈向 180–230+ kW 乃至未来 600 kW–1 MW 时，传统 54V DC 配电所需的电流将突破数千安培，导致铜排重达数百公斤且线损急剧恶化。NVIDIA 面向吉瓦级 AI 工厂原生引入 800V DC 生态，搭配每柜 144 颗 ConnectX-9（28.8 TB/s 双向/柜）与 100% 温水液冷 CDU，重塑超大规模 Token 工厂底层基建！',
    subparts: [
      { id: 'pod_rack_a', name: 'Vera Rubin NVL72 #1 (72× GPU)', detail: '2.52 EF 稠 / 3.60 EF 稀 · 1.584 PB/s HBM4' },
      { id: 'pod_rack_b', name: 'Vera Rubin NVL72 #2 (72× GPU)', detail: '双柜合体 144 GPU · 3.168 PB/s HBM4' },
      { id: 'pod_800v_sidecar', name: '800V DC 边柜电源 & 高压母排', detail: '对比 54V 电流骤降近 15× · 铜排与损耗剧减' },
      { id: 'pod_cx9_optical', name: 'ConnectX-9 全光 Scale-Out 网络', detail: '28.8 TB/s 双向/柜 · Quantum-X800 / Spectrum-6' }
    ]
  }
};

export const RUBIN_SUBPARTS = {
  vr_compute_trays: {
    category: '18× MGX GEN-2 COMPUTE TRAYS',
    title: '18× Vera Rubin 全液冷计算托盘',
    subtitle: '每盘 4× Rubin GPU + 2× Vera CPU + 8× CX-9 + 1× BF-4（整柜 72 GPU + 36 CPU）',
    specs: [
      { k: '整柜托盘数量', v: '18 块 (上区 10 块 + 下区 8 块)' },
      { k: '整柜加速器总数', v: '72× Rubin 双芯 GPU (1:2 配比)' },
      { k: '整柜主机 CPU', v: '36× Vera CPU (3,168核 / 6,336线程)' },
      { k: '散热与维护', v: '100% DLC 零风扇 · 全盲插无缆快拆' }
    ],
    desc: '18 块计算托盘分布在 9 块中央 NVLink 6 交换托盘的上下两侧，大幅缩短信号走线距离。每块托盘彻底摆脱前部散热风扇与复杂跳线，通过盲插液冷快接头与高速背板连接器实现分钟级替换。'
  },
  vr_nvlink6_switches: {
    category: '9× 6TH-GEN NVLINK SWITCH TRAYS',
    title: '9× NVLink 6 L1 交换托盘阵列',
    subtitle: '72 GPU 非阻塞 All-to-All 统一内存域 · 129.6单 / 259.2双 TB/s (标称 260 TB/s)',
    specs: [
      { k: '单卡 NVLink 6', v: '1.8 TB/s 单向 / 3.6 TB/s 双向' },
      { k: '单卡比特等效', v: '14.4 Tb/s 单向 / 28.8 Tb/s 双向' },
      { k: '整柜聚合带宽', v: '129.6单 / 259.2双 TB/s (标称 260)' },
      { k: '对比 GB300 NVLink 5', v: '整柜带宽精确翻倍 (2.0× 130 TB/s)!' }
    ],
    desc: '9 块 6 代 NVLink Switch 托盘位于机柜正中央，通过背部无缆高密背板把全部 72 颗 Rubin GPU 编织成一个无阻塞、全对等的单域巨型算力体。2026 官方最终规格从 2025 早期预览的 3.0 TB/s 进一步提升至 3.6 TB/s 双向/卡（整柜 259.2 ≈ 260 TB/s）。'
  },
  vr_cableless_backplane: {
    category: 'CABLELESS BLIND-MATE NVLINK 6 BACKPLANE',
    title: '背部 NVLink 6 无缆盲插背板',
    subtitle: '高密盲插互连架构 · 消除机柜背部海量铜缆束缚与装维耗时',
    specs: [
      { k: '核心升级', v: 'Cableless 盲插背板 · 零人工理线' },
      { k: '总承载吞吐', v: '259.2 TB/s 双向 NVLink 6 (标称 260)' },
      { k: '信号完整性', v: '极短路径承载 224G/400G 级高速 SerDes' },
      { k: '维护效率', v: '计算/交换托盘滑入即自动对准导通' }
    ],
    desc: '针对 GB200/GB300 时代数千根密集铜缆带来的装配与维护挑战，Vera Rubin NVL72 引入新一代高密盲插背板（Cableless Blind-Mate Backplane），让计算托盘与交换托盘插入机柜滑轨瞬间自动完成高速信号、液冷与供电三大对接。'
  },
  vr_power_800v: {
    category: '800V DC AI FACTORY POWER ECOSYSTEM',
    title: '800V DC 高压直流配电框与母排',
    subtitle: '支持动态功率转向 (Power-Steering) · 固定机柜功耗官方未披露',
    specs: [
      { k: '固定额定功耗', v: '官方未披露（OEM 实装参考 ~180–230+ kW）' },
      { k: '供电生态架构', v: '800V DC 高压直流 + 动态功率调度' },
      { k: 'OEM 兼容选项', v: '支持传统 HV / 54V MGX 电源框过渡' },
      { k: '核心工程收益', v: '同功率电流暴降 ~14.8× · 铜排与热损锐减' }
    ],
    desc: 'NVIDIA 官方并未对 Vera Rubin NVL72 限定单一固定机柜瓦数，而是由 OEM 依据功率档位与电源框配置（高密 OEM 实装参考约 180–230+ kW；部分多柜分置电源框早期配置亦见 110 kW 参考）。原生 800V DC 架构为未来 MW 级单柜与吉瓦级 AI 工厂铺平配电之路。'
  },
  vr_dlc_manifolds: {
    category: '100% WARM-WATER DIRECT LIQUID COOLING',
    title: '100% 温水直触液冷歧管 (DLC)',
    subtitle: '全托盘零风扇设计 · 支持更高进水温度以省去传统制冷机能耗',
    specs: [
      { k: '液冷覆盖比例', v: '100% Direct Liquid Cooling (零风扇)' },
      { k: '温水进水能力', v: 'Warm-Water Inlet · 大幅降低 PUE' },
      { k: '管路结构', v: '冷供蓝 / 热回红立式歧管 + 盲插快接头' },
      { k: '对比 GB300', v: '从 90% 液冷 + 10% 风冷跃升至 100% 全液冷' }
    ],
    desc: '相比 GB300 NVL72 仍有约 10% 热量依赖空气散热，Vera Rubin NVL72 将计算托盘的 GPU、Vera CPU、HBM4、ConnectX-9 与 BlueField-4 全部纳入 100% 温水直触液冷覆盖，不仅彻底取消托盘风扇，还能用常温干冷器散热大幅压低数据中心电费。'
  },
  vr_tray_coldplate: {
    category: 'FULL-COVERAGE MICRO-CHANNEL COPPER COLD PLATE',
    title: '全覆盖微通道铜冷板组件',
    subtitle: '单盘 4× Rubin + 2× Vera + 8× CX-9 + 1× BF-4 统一液冷覆盖',
    specs: [
      { k: '覆盖元件', v: '4× Rubin GPU · 2× Vera CPU · 8× CX-9 · BF-4' },
      { k: '冷却机制', v: '100% 温水直触微通道 (Zero Tray Fans)' },
      { k: '对接方式', v: '尾部双路无滴漏盲插快接头 (Blind-Mate QD)' },
      { k: '热阻优势', v: '极薄铜基微通道直压 3nm 双光罩高热流硅片' }
    ],
    desc: '托盘内部覆盖整块 CNC 精密铣削的微通道铜冷板与并联不锈钢导液管路，温水冷却液由尾部盲插快接头进入，流经所有发热大户后直接带走全部热量，确保 336B 晶体管 Rubin 芯片满频稳态运行。'
  },
  vr_rubin_gpu: {
    category: 'NVIDIA RUBIN DUAL-DIE GPU',
    title: 'NVIDIA Rubin 双芯 GPU (单卡)',
    subtitle: '3nm · 336B 晶体管 · 288 GB HBM4 @ 22.0 TB/s · 35 PF 稠 / 50 PF 稀 NVFP4',
    specs: [
      { k: 'NVFP4 算力', v: '35.0 PF 稠密(训) / 50.0 PF 稀疏(推)' },
      { k: 'FP8 / BF16 稠密', v: '17.5 PF FP8/FP6 · 4.0 PF BF16' },
      { k: 'TF32 / FP32 / FP64', v: '2.0 PF TF32 · 130 TF FP32 · 33.33 TF FP64' },
      { k: 'HBM4 显存', v: '288 GB (8堆栈) @ 22.0 TB/s' },
      { k: 'NVLink 6 单卡', v: '1.8单 / 3.6双 TB/s (28.8 Tb/s 双)' },
      { k: '单卡 TDP', v: '官方未披露' }
    ],
    desc: '每颗 Rubin GPU 集成两颗光罩极限尺寸的 3nm 计算芯片（合 336B 晶体管、224 SM、896 Tensor Cores），配合第三代 Transformer Engine 自适应压缩与 22.0 TB/s HBM4 带宽，让万亿参数 MoE 推理的 Decode 吐字速度实现跨越式暴涨！'
  },
  vr_vera_cpu: {
    category: 'NVIDIA VERA CPU · 88 OLYMPUS CORES',
    title: 'NVIDIA Vera 自研 Arm 主机处理器',
    subtitle: '88× Olympus 自研核 (SMT2 = 176线程) + 1.5 TB LPDDR5X SOCAMM · 1.8 TB/s 双向 C2C',
    specs: [
      { k: '核心与线程/颗', v: '88 核 Olympus Arm / 176 线程 (SMT2)' },
      { k: '整柜总规模 (36颗)', v: '3,168 物理核 / 6,336 硬件线程' },
      { k: '单颗内存容量', v: '1.5 TB LPDDR5X (SOCAMM · 整柜 54.0 TB)' },
      { k: 'NVLink-C2C 带宽', v: '0.9单 / 1.8双 TB/s (整柜 64.8 ≈ 65 TB/s)' }
    ],
    desc: 'Vera 是 NVIDIA 彻底告别公版 Arm Neoverse、首次采用全自研 Olympus 高性能微架构并引入空间多线程（SMT2）的旗舰 CPU。单颗配备高达 1.5 TB 可插拔 SOCAMM LPDDR5X 内存（整柜 54 TB，是 GB300 的 3.12 倍！），通过 1.8 TB/s 双向 NVLink-C2C 与 Rubin GPU 构成 74.74 TB 统一一致性内存池。'
  },
  vr_cx9_bf4: {
    category: '144× CONNECTX-9 SUPERNIC SCALE-OUT',
    title: 'ConnectX-9 SuperNIC (1.6 Tb/s/GPU)',
    subtitle: '每 GPU 配备 2× 800 Gb/s = 1.6 Tb/s 单向 / 3.2 Tb/s 双向 · 整柜 28.8 TB/s 双向',
    specs: [
      { k: '单盘 / 整柜数量', v: '8 颗/托盘 · 144 颗/整柜 (2颗/GPU)' },
      { k: '单 GPU 东西向带宽', v: '1.6 Tb/s单 / 3.2 Tb/s双 (200/400 GB/s)' },
      { k: '整柜聚合比特吞吐', v: '115.2 Tb/s 单向 / 230.4 Tb/s 双向' },
      { k: '整柜聚合字节吞吐', v: '14.4 TB/s 单向 / 28.8 TB/s 双向' }
    ],
    desc: '每颗 Rubin GPU 独占 2 颗 800G ConnectX-9 SuperNIC（1.6 Tb/s 单向 / 3.2 Tb/s 双向），相比 GB300（单卡 800G CX-8）跨柜带宽直接翻倍！原生对接 NVIDIA Quantum-X800 InfiniBand 与 Spectrum-6 800G/1.6T 以太网交换架构。'
  },
  vr_bf4_dpu: {
    category: '18× BLUEFIELD-4 800G DPU',
    title: 'NVIDIA BlueField-4 800G 数据处理器',
    subtitle: '每计算托盘 1 颗 · 800 Gb/s 单向 / 1.6 Tb/s 双向 (整柜 14.4单 / 28.8双 Tb/s)',
    specs: [
      { k: '配置密度', v: '1 颗/计算托盘 · 18 颗/整柜' },
      { k: '单颗网络吞吐', v: '800 Gb/s 单向 / 1.6 Tb/s 双向' },
      { k: '整柜南北向聚合', v: '14.4 Tb/s 单向 / 28.8 Tb/s 双向' },
      { k: '核心职责', v: 'AI 数据湖高速存储接入、零信任隔离与遥测' }
    ],
    desc: '18 颗 BlueField-4 DPU 专职承接整柜南北向高速存储（如 Checkpoint 秒级读写、KV-Cache 分层存储）、多租户安全加密隔离以及带外集群管控，将 144 颗 ConnectX-9 100% 释放给纯粹的 GPU-to-GPU 东西向 AI 通信。'
  },
  vr_rubin_silicon: {
    category: 'DUAL RETICLE-LIMIT 3NM COMPUTE DIES',
    title: '2× 光罩级 3nm Rubin 计算硅片',
    subtitle: '336B 晶体管 · 224 SMs · 896 Tensor Cores · 第三代 Transformer Engine',
    specs: [
      { k: '制程工艺', v: 'TSMC 3nm 级先进制程' },
      { k: '晶体管规模', v: '336 Billion (3,360 亿晶体管)' },
      { k: '计算单元规模', v: '224 SMs · 896 Tensor Cores' },
      { k: '自适应稀疏引擎', v: '第 3 代 TE：NVFP4 推 50 PF / 训 35 PF 稠' }
    ],
    desc: '两颗贴近光刻机物理光罩极限的 3nm 计算芯片并肩坐落在 CoWoS-L 中介层上，对外呈现为单一统一逻辑 GPU。第三代 Transformer Engine 引入硬件加速自适应压缩与动态微缩放精度，在保持模型精度的前提下将 NVFP4 推理推至 50 PFLOPS/卡。'
  },
  vr_hbm4_memory: {
    category: '8× HBM4 MEMORY STACKS · 22.0 TB/S',
    title: '8× HBM4 高带宽显存堆栈',
    subtitle: '单卡 288 GB @ 22.0 TB/s · 整柜 20.736 TB @ 1.584 PB/s (2.75× GB300)',
    specs: [
      { k: '单卡容量与堆栈', v: '288 GB (8× HBM4 堆栈)' },
      { k: '单卡显存带宽', v: '22.0 TB/s (2026 官方发布规格)' },
      { k: '整柜总显存容量', v: '20,736 GB = 20.736 TB HBM4' },
      { k: '整柜总显存带宽', v: '1,584 TB/s = 1.584 PB/s' }
    ],
    desc: 'HBM4 将单堆栈位宽从 HBM3e 的 1024-bit 翻倍至 2048-bit 并引入定制逻辑基底芯片。2026 官方正式发布的 22.0 TB/s/卡（较 2025 早期预览的 19.2–20 TB/s 再度提速）使 72 卡整柜显存带宽高达 1.584 PB/s，彻底解放 Agentic 推理的长上下文吞吐。'
  },
  vr_nvlink6_serdes: {
    category: 'NVLINK 6 HIGH-SPEED SERDES BRIDGES',
    title: 'NVLink 6 高速 SerDes I/O 阵',
    subtitle: '单卡 1.8 TB/s 单向 / 3.6 TB/s 双向 (14.4单 / 28.8双 Tb/s)',
    specs: [
      { k: '单卡字节带宽', v: '1.8 TB/s 单向 / 3.6 TB/s 双向' },
      { k: '单卡比特带宽', v: '14.4 Tb/s 单向 / 28.8 Tb/s 双向' },
      { k: '整柜 72 卡聚合', v: '129.6单 / 259.2双 TB/s (标称 260)' },
      { k: '规格演进备注', v: '由 2025 预览 3.0 TB/s 升至 2026 官方 3.6 TB/s' }
    ],
    desc: '分布在双芯封装边缘的 NVLink 6 SerDes 阵列将单卡 Scale-Up 双向带宽拉升至 3.6 TB/s，为 GB300 NVLink 5（1.8 TB/s）的整整 2 倍，让 72 颗 GPU 之间的 MoE All-to-All 专家路由如履平地。'
  },
  vr_cowos_l: {
    category: 'COWOS-L SILICON INTERPOSER & LSI BRIDGES',
    title: 'CoWoS-L 中介层与嵌入式硅桥',
    subtitle: '连接双光罩 3nm 计算核心、8× HBM4 与 NVLink 6 高速通道',
    specs: [
      { k: '先进封装技术', v: 'TSMC CoWoS-L (RDL + Local Silicon Interconnect)' },
      { k: '互联核心对象', v: '2× Rubin 计算硅片 + 8× HBM4 堆栈' },
      { k: '物理优势', v: '突破传统单片光罩面积限制，兼顾良率与极高密度' },
      { k: '供电协同', v: '封装底层高密去耦阵列稳压支撑瞬态脉冲电流' }
    ],
    desc: 'CoWoS-L 利用重布线层（RDL）与局部高密硅桥（LSI）替代昂贵易翘曲的超大整片硅中介层，在保证双核心之间与 HBM4 之间超低延迟、超宽位宽互联的同时，支撑 336B 晶体管规模的稳定量产。'
  },
  vr_800v_vs_54v: {
    category: '800V DC VS LEGACY 54V ARCHITECTURE',
    title: '800V DC 高压直流边柜与顶部母排',
    subtitle: '面向 180–230+ kW 至 MW 级 AI 工厂的配电革命（对比传统 54V 低压母排）',
    specs: [
      { k: '电压层级跃升', v: '800V DC 高压直流 vs 传统 54V DC' },
      { k: '同功率电流缩减', v: '电流降至约 1/14.8 · I²R 铜损剧减' },
      { k: '物理结构收益', v: '机柜腾出更多计算 U 位 · 铜排重量锐减' },
      { k: '单柜功耗状态', v: '官方未披露（OEM 实装参考 ~180–230+ kW）' }
    ],
    desc: '在 200 kW 级机柜下，传统 54V 直流母排需承载超过 3,700 安培的恐怖电流，铜排横截面堪比砖块；升级 800V DC 后，同功率电流仅约 250 安培！配电可由固态变压器（SST）直接转为 800V 直流输入机柜，大幅减少 AC/DC 转换级数，同时保留动态功率转向以平滑 AI 训练尖峰负载。'
  },
  vr_pod_scaleout: {
    category: 'CONNECTX-9 OPTICAL SCALE-OUT FABRIC',
    title: 'ConnectX-9 跨柜全光互联网络',
    subtitle: '每柜 144× CX-9 → 14.4单 / 28.8双 TB/s (115.2单 / 230.4双 Tb/s)',
    specs: [
      { k: '单柜东西向聚合', v: '14.4 TB/s 单向 / 28.8 TB/s 双向' },
      { k: '双柜 (144 GPU) 聚合', v: '28.8 TB/s 单向 / 57.6 TB/s 双向' },
      { k: '兼容交换架构', v: 'Quantum-X800 InfiniBand / Spectrum-6 以太网' },
      { k: '南北向独立通路', v: '每柜另配 18× BlueField-4 800G DPU' }
    ],
    desc: '柜内依靠 NVLink 6（259.2 ≈ 260 TB/s 双向）实现 72 卡极速全互联；跨出机柜后，每柜 144 颗 ConnectX-9 以 28.8 TB/s 双向全光吞吐直连 Quantum-X800 或 Spectrum-6 交换矩阵，轻松把数十至数千台 NVL72 机柜扩展为吉瓦级 Token 超级工厂！'
  }
};

export const RUBIN_GUIDES = {
  rack_overview: {
    plain: '把 Vera Rubin NVL72 想象成一座「立起来的 72 卡超级大脑」：48U 液冷机柜里整整齐齐插着 18 块计算托盘和 9 块交换托盘，单柜显存带宽飙到 1.584 PB/s，柜内 72 颗 GPU 通过 260 TB/s NVLink 6 像一颗巨无霸芯片一样协同思考！',
    flow: [{ t: '72× Rubin (3nm 双芯)', c: '#76b900' }, { t: '20.7 TB HBM4 (1.584 PB/s)', c: '#00f5d4' }, { t: 'NVLink 6 (260 TB/s 双)', c: '#38bdf8' }, { t: '800V DC · 100% DLC', c: '#f59e0b' }],
    deep: '整柜合计 72× Rubin GPU + 36× Vera CPU（3,168 核 / 6,336 线程），提供 2.52 EF 稠密 / 3.60 EF 稀疏 NVFP4、1.26 EF 稠密 FP8、288 PF 稠密 BF16，以及 20.736 TB HBM4 + 54.0 TB Vera LPDDR5X = 74.74 TB 一致性高速内存池。官方未披露单一固定机柜功耗（OEM 高密实装参考 ~180–230+ kW）。'
  },
  compute_tray_overview: {
    plain: '抽出一块 MGX Gen-2 计算托盘，上面居然一颗风扇都没有！掀开全覆盖的铜质微通道冷板，下面紧挨着 2 颗自研 Vera CPU（带 3 TB 内存）、4 颗 Rubin 双芯 GPU、8 颗 ConnectX-9 网卡和 1 颗 BlueField-4 DPU！',
    flow: [{ t: '2× Vera (176核 · 3TB)', c: '#a855f7' }, { t: '4× Rubin (1,152GB · 88TB/s)', c: '#76b900' }, { t: '8× CX-9 + 1× BF-4', c: '#00f5d4' }],
    deep: '每颗 Vera CPU 通过 1.8 TB/s 双向 NVLink-C2C 连接 2 颗 Rubin GPU（整柜 64.8 ≈ 65 TB/s）；每颗 Rubin GPU 独占 2× 800G ConnectX-9（1.6 Tb/s 单向 / 3.2 Tb/s 双向），全部热量由 100% 温水直触冷板经尾部盲插快接头带走。'
  },
  rubin_die_overview: {
    plain: '把一颗 Rubin GPU 像千层饼一样层层拉开：顶上是微通道铜冷板，中间是 2 块光罩级 3nm 超级大脑（共 3,360 亿晶体管！）被 8 堆 HBM4 显存左右夹护，底下由 CoWoS-L 硅中介层和 NVLink 6 高速接口把所有通道焊成一体！',
    flow: [{ t: '2× 3nm 硅片 (336B)', c: '#76b900' }, { t: '8× HBM4 (288GB · 22TB/s)', c: '#00f5d4' }, { t: 'NVLink 6 (3.6 TB/s 双)', c: '#38bdf8' }],
    deep: '单卡 224 SM / 896 Tensor Cores；NVFP4 35 PF 稠密（训练）/ 50 PF 稀疏（推理，第 3 代 TE 硬件自适应压缩）；FP8/FP6 17.5 PF 稠密；BF16/FP16 4.0 PF 稠密；TF32 2.0 PF 稠密；FP32 130 TFLOPS；FP64 33.33 TFLOPS。单卡 TDP 官方未披露。'
  },
  token_pod_overview: {
    plain: '把两台 NVL72 并排组成 144 卡 AI 工厂单元，马上就能看懂为什么要换 800V 直流电：如果还用老式 54V 低压供电，200 kW 机柜的铜排会粗得像钢筋且疯狂发热；换成 800V DC 边柜高压直供，电流骤降近 15 倍，头顶再架起每柜 28.8 TB/s 的 ConnectX-9 光网络，吉瓦级 AI 工厂瞬间成型！',
    flow: [{ t: '800V DC 边柜母排', c: '#f59e0b' }, { t: '2× NVL72 (144 GPU)', c: '#76b900' }, { t: 'CX-9 光网 28.8 TB/s/柜', c: '#00f5d4' }],
    deep: '双柜合计 144× Rubin GPU + 72× Vera CPU，提供 5.04 EF NVFP4 稠密 / 7.20 EF 稀疏算力、41.472 TB HBM4（3.168 PB/s）+ 108 TB LPDDR5X = 149.472 TB 内存池，东西向 Scale-Out 合计 57.6 TB/s 双向。'
  },
  vr_compute_trays: {
    plain: '整个 48U 机柜装了 18 块这样的计算抽屉（上 10 下 8），像抽拉硬盘一样插进机柜背板，瞬间合体成 72 颗 Rubin GPU 和 36 颗 Vera CPU 的超级整体。',
    flow: [{ t: '18× 计算托盘', c: '#76b900' }, { t: '72× Rubin + 36× Vera', c: '#a855f7' }, { t: '74.74 TB 统一内存', c: '#00f5d4' }],
    deep: '1:2 的 CPU:GPU 配比确保每 2 颗 Rubin GPU 共享 1 颗 88 核 Vera CPU 和 1.5 TB SOCAMM LPDDR5X 主机高速内存。'
  },
  vr_nvlink6_switches: {
    plain: '机柜最中间的 9 块交换托盘就是「超级立交桥」：不管是第 1 颗还是第 72 颗 Rubin GPU 想互相传数据，一跳直达不堵车，总吞吐达到惊人的 260 TB/s！',
    flow: [{ t: '9× L1 NVLink 6 交换盘', c: '#00f5d4' }, { t: '3.6 TB/s 双/卡', c: '#38bdf8' }, { t: '259.2 ≈ 260 TB/s 整柜', c: '#76b900' }],
    deep: '72 × 1.8 TB/s = 129.6 TB/s 单向；72 × 3.6 TB/s = 259.2 TB/s 双向（官方标称 260 TB/s），完美实现 72 GPU 全对等无阻塞域。'
  },
  vr_cableless_backplane: {
    plain: '上一代超节点机柜背后挂满几千根铜缆，装配和维修极费功夫；Vera Rubin 改成「无缆盲插背板」，托盘往里一推，「咔哒」一声，高速信号、电源和液冷全自动接通！',
    flow: [{ t: '无缆高密中背板', c: '#38bdf8' }, { t: '盲插液冷 + 800V + NVLink 6', c: '#00f5d4' }],
    deep: '消除背部复杂跳线不仅极大缩短集群交付与 MTTR 维修时间，还降低了 224G+ 级高速差分通道的插损与串扰。'
  },
  vr_power_800v: {
    plain: '为什么高压输电线要用几万伏而不是 220V？因为电压越高、电流越小、发热损耗越低！AI 机柜用电量直奔 200+ kW，NVIDIA 直接把机柜配电从 54V 拉升到 800V 直流电！',
    flow: [{ t: '800V DC 生态', c: '#f59e0b' }, { t: '动态功率转向', c: '#76b900' }, { t: 'OEM 参考 ~180–230+ kW', c: '#fb923c' }],
    deep: '需严格注意：NVIDIA 官方并未固定单一机柜 kW 数值，而是标注为官方未披露（由 OEM 依据电源框档位配置，高密实装参考 ~180–230+ kW，并兼容传统 HV/54V 过渡机房）。'
  },
  vr_dlc_manifolds: {
    plain: '两根一蓝（供水）一红（回水）的粗大不锈钢水柱紧贴机柜背部，用温水就能直接给全部 18 块托盘降温，连一颗风扇都不用装！',
    flow: [{ t: '蓝色温水供液管', c: '#0ea5e9' }, { t: '100% 托盘全液冷', c: '#e69262' }, { t: '红色热回水管', c: '#f43f5e' }],
    deep: 'Warm-Water Inlet 温水液冷允许数据中心在多数季节无需开启高耗电压缩机冷水机组（Chillerless），大幅降低 AI 工厂 PUE。'
  },
  vr_tray_coldplate: {
    plain: '整张精密微通道铜板就像给芯片盖了一层「水流降温被」，水流贴着 3nm 硅片表面几毫米处高速掠过，把热量瞬间打包带出机柜。',
    flow: [{ t: '微通道铜冷板', c: '#e69262' }, { t: '全元件 100% 覆盖', c: '#0ea5e9' }, { t: '零风扇静音高效', c: '#76b900' }],
    deep: '统一覆盖 4× Rubin GPU、2× Vera CPU、8× ConnectX-9 与 1× BlueField-4，消除任何局部风冷热点。'
  },
  vr_rubin_gpu: {
    plain: 'Rubin 的杀手锏不只是算力暴涨，更在于每颗卡配了 22 TB/s 的 HBM4 显存带宽——相当于每秒把 5,000 部高清电影倒进计算核心里，彻底治好大模型推理「算得快但读内存慢」的顽疾！',
    flow: [{ t: '35 PF 稠 / 50 PF 稀 NVFP4', c: '#76b900' }, { t: '288 GB HBM4 @ 22 TB/s', c: '#00f5d4' }, { t: '3.6 TB/s NVLink 6', c: '#38bdf8' }],
    deep: '对比 GB300（288 GB HBM3e @ 8.0 TB/s），Rubin HBM4 在保持 288 GB 单卡容量的同时将带宽猛拉至 2.75 倍（22.0 TB/s），并配合 17.5 PF 稠密 FP8 与 4.0 PF 稠密 BF16。'
  },
  vr_vera_cpu: {
    plain: 'Vera 是 NVIDIA 首次完全从零自研的 Olympus 核心 Arm CPU，单颗 88 核 176 线程还独享 1.5 TB 超大 LPDDR5X 内存——整柜 36 颗 Vera 加起来直接多出 54 TB 超级记忆池！',
    flow: [{ t: '88 核 / 176 线程 (SMT2)', c: '#a855f7' }, { t: '1.5 TB SOCAMM 内存', c: '#38bdf8' }, { t: '1.8 TB/s 双 C2C 连 GPU', c: '#76b900' }],
    deep: '36 × 88 = 3,168 核 / 6,336 线程；36 × 1.5 TB = 54.0 TB LPDDR5X；36 × 1.8 TB/s = 64.8 TB/s 双向（标称 65 TB/s）NVLink-C2C 一致性带宽。'
  },
  vr_cx9_bf4: {
    plain: '如果说 NVLink 6 是机柜里面的「高架桥」，那 144 颗 ConnectX-9 就是连通整个数据中心成千上万台机柜的「跨海光缆群」，单柜双向吞吐高达 28.8 TB/s！',
    flow: [{ t: '2× 800G CX-9 / GPU', c: '#00f5d4' }, { t: '1.6单 / 3.2双 Tb/s/卡', c: '#38bdf8' }, { t: '整柜 14.4单 / 28.8双 TB/s', c: '#76b900' }],
    deep: '72 GPU × 2 = 144 颗 ConnectX-9 SuperNIC ASICs；115.2 Tb/s 单向 / 230.4 Tb/s 双向，等效字节 14.4 TB/s 单向 / 28.8 TB/s 双向。'
  },
  vr_bf4_dpu: {
    plain: '每块托盘还专门配了 1 颗 BlueField-4 800G 管家芯片，负责管硬盘读取、网络安全防火墙和监控日志，不让杂活占用 Rubin 和 ConnectX-9 的宝贵算力！',
    flow: [{ t: '18× BlueField-4 / 柜', c: '#38bdf8' }, { t: '800G单 / 1.6T双 / 颗', c: '#00f5d4' }, { t: '整柜 14.4单 / 28.8双 Tb/s', c: '#a855f7' }],
    deep: '南北向存储与控制平面彻底硬件卸载，满足多租户云 AI 工厂的零信任安全与高速 Checkpoint 吞吐需求。'
  },
  vr_rubin_silicon: {
    plain: '单颗芯片的面积已经撞上光刻机极限，所以 NVIDIA 把两块满光罩尺寸的 3nm 硅片拼在一起，塞进 3,360 亿颗晶体管，软件眼里它们就像一颗完美的超级单芯！',
    flow: [{ t: 'TSMC 3nm 双光罩', c: '#76b900' }, { t: '336B 晶体管 · 224 SM', c: '#95e600' }, { t: '896 Tensor Cores', c: '#00f5d4' }],
    deep: '第三代 Transformer Engine 原生硬件支持自适应压缩与 NVFP4/FP8/FP6/BF16 全精度矩阵加速，无需人工牺牲模型收敛质量。'
  },
  vr_hbm4_memory: {
    plain: '8 栋高楼般的 HBM4 芯片紧贴在 Rubin 左右两侧，每栋楼的数据通道比上一代 HBM3e 宽了一倍（2048-bit），合力飙出 22 TB/s 的世界纪录级单卡带宽！',
    flow: [{ t: '8× HBM4 堆栈', c: '#00f5d4' }, { t: '288 GB · 22.0 TB/s/卡', c: '#76b900' }, { t: '整柜 1.584 PB/s', c: '#38bdf8' }],
    deep: '2026 官方规格确定为 22.0 TB/s/卡（高于 2025 早期预热资料的 19.2–20 TB/s），72 卡整柜总带宽 72 × 22 = 1,584 TB/s = 1.584 PB/s。'
  },
  vr_nvlink6_serdes: {
    plain: '芯片边缘排满超高速 NVLink 6 收发桥，单卡双向 3.6 TB/s 的数据像洪水般涌入机柜背板，比 GB300 快整整一倍！',
    flow: [{ t: 'NVLink 6 SerDes', c: '#38bdf8' }, { t: '1.8单 / 3.6双 TB/s/卡', c: '#00f5d4' }],
    deep: '单卡 14.4 Tb/s 单向 / 28.8 Tb/s 双向，确保 72 卡 Scale-Up 域内任意一对 GPU 保持极低延迟与全线速 AllReduce / All-to-All。'
  },
  vr_cowos_l: {
    plain: 'CoWoS-L 就像是把两块顶级芯片和 8 栋显存大楼连在一起的「地下超级地铁网」，既省掉一整块易碎的大硅片，又能铺满微米级超密高速线！',
    flow: [{ t: '有机基板 + RDL', c: '#d4af37' }, { t: 'LSI 局部硅桥', c: '#76b900' }, { t: '双芯 + 8× HBM4 合一', c: '#00f5d4' }],
    deep: '采用 CoWoS-L 局部硅桥连接双计算核心与 HBM4 逻辑基底，支撑 22 TB/s 极宽位宽布线与高良率大规模量产。'
  },
  vr_800v_vs_54v: {
    plain: '画面左侧对比一目了然：传统 54V 配电为了送 200 kW 必须用粗重如铁轨的大铜排，发热惊人；NVIDIA 800V DC 边柜直接用高压细母排送电，省铜、省电、还能把整个 48U 机柜空间全留给 GPU！',
    flow: [{ t: '传统 54V (~3,700A 粗铜排)', c: '#64748b' }, { t: '→ 800V DC (~250A 高效母排)', c: '#f59e0b' }, { t: '直通吉瓦级 AI 工厂', c: '#76b900' }],
    deep: '800V DC 配合固态变压器（SST）与边柜电容阵列实现动态功率转向（Power-Steering），吸收 AI 训练同步步进带来的剧烈功率尖峰。'
  },
  vr_pod_scaleout: {
    plain: '两台 NVL72 机柜头顶拉起密密麻麻的光纤高速公路，每座机柜背后 144 颗 ConnectX-9 以 28.8 TB/s 双向狂奔，轻松把无数台机柜织成一座万卡/十万卡 AI 工厂！',
    flow: [{ t: '144× CX-9 / 柜', c: '#00f5d4' }, { t: '28.8 TB/s 双/柜', c: '#38bdf8' }, { t: 'Quantum-X800 / Spectrum-6', c: '#76b900' }],
    deep: '每 GPU 2× 800G（1.6 Tb/s 单向 / 3.2 Tb/s 双向），整柜 115.2 Tb/s 单向 / 230.4 Tb/s 双向 = 14.4 TB/s 单向 / 28.8 TB/s 双向东西向全光吞吐。'
  }
};

export const RUBIN_BANDWIDTH_LINKS = {
  rack: [
    { group: 'nvlink6', color: '#00f5d4', value: '129.6单 / 259.2双 TB/s', title: 'NVLink 6 72卡非阻塞背板 (标称 260 TB/s)', sub: '9× L1 交换托盘 · 单卡 1.8单 / 3.6双 TB/s (2.0× GB300)', from: new THREE.Vector3(0, 2.25, -0.58), to: new THREE.Vector3(0, 0.55, -0.58), fromOff: new THREE.Vector3(0, 0.25, -0.42), toOff: new THREE.Vector3(0, -0.15, -0.42), arcVec: new THREE.Vector3(0, 0, -0.58), radius: 0.02 },
    { group: 'hbm4', color: '#76b900', value: '1.584 PB/s 聚合 HBM4', title: '72× 288 GB HBM4 (20.736 TB) + 54 TB Vera', sub: '单卡 22.0 TB/s · 总计 74.74 TB 一致性高速内存池', from: new THREE.Vector3(-0.34, 2.05, 0.44), to: new THREE.Vector3(0.34, 2.05, 0.44), fromOff: new THREE.Vector3(0, 0.2, 0.42), toOff: new THREE.Vector3(0, 0.2, 0.42), arcVec: new THREE.Vector3(0, 0.35, 0.36), radius: 0.017 },
    { group: 'scaleout', color: '#38bdf8', value: '14.4单 / 28.8双 TB/s', title: '144× ConnectX-9 (1.6 Tb/s/卡) + 18× BF-4', sub: '东西向 115.2单/230.4双 Tb/s · 南北向 14.4单/28.8双 Tb/s', from: new THREE.Vector3(0.42, 1.48, 0.44), to: new THREE.Vector3(0.42, 2.65, -0.48), fromOff: new THREE.Vector3(0.18, 0, 0.35), toOff: new THREE.Vector3(0.25, 0.35, -0.2), arcVec: new THREE.Vector3(0.55, 0.25, 0.1), radius: 0.016 },
    { group: 'power', color: '#f59e0b', value: '800V DC · 100% DLC', title: '800V DC 高压母排 & 温水直触液冷', sub: '固定 kW 官方未披露 (OEM 实装参考 ~180–230+ kW)', from: new THREE.Vector3(-0.48, 0.22, -0.46), to: new THREE.Vector3(-0.48, 2.48, -0.46), fromOff: new THREE.Vector3(-0.35, -0.1, -0.2), toOff: new THREE.Vector3(-0.35, 0.15, -0.2), arcVec: new THREE.Vector3(-0.55, 0, 0), radius: 0.016 }
  ],
  compute_tray: [
    { group: 'hbm4', color: '#76b900', value: '88.0 TB/s 托盘 HBM4', title: '4× Rubin GPU (1,152 GB HBM4)', sub: '单卡 288 GB @ 22.0 TB/s · 35 PF 稠 / 50 PF 稀 NVFP4', from: new THREE.Vector3(-0.46, 0.1, 0.22), to: new THREE.Vector3(0.46, 0.1, 0.22), fromOff: new THREE.Vector3(0, 0.14, 0), toOff: new THREE.Vector3(0, 0.14, 0), arcVec: new THREE.Vector3(0, 0.38, 0.24), radius: 0.016 },
    { group: 'nvlink6', color: '#a855f7', value: '3.6 TB/s 双向 C2C', title: '2× Vera CPU (176核 · 3 TB) ↔ 4× Rubin', sub: '单 CPU 0.9单 / 1.8双 TB/s NVLink-C2C 一致性互连', from: new THREE.Vector3(-0.28, 0.12, -0.22), to: new THREE.Vector3(-0.46, 0.1, 0.22), fromOff: new THREE.Vector3(0, 0.12, 0), toOff: new THREE.Vector3(0, 0.14, 0), arcVec: new THREE.Vector3(-0.35, 0.32, 0), radius: 0.015 },
    { group: 'scaleout', color: '#00f5d4', value: '6.4单 / 12.8双 Tb/s', title: '8× ConnectX-9 + 1× BlueField-4 (800G)', sub: '每 GPU 1.6 Tb/s 单向 / 3.2 Tb/s 双向 + 800G 南北向 DPU', from: new THREE.Vector3(0, 0.12, 0.56), to: new THREE.Vector3(0, 0.12, -0.68), fromOff: new THREE.Vector3(0, 0.18, 0.25), toOff: new THREE.Vector3(0, 0.12, -0.32), arcVec: new THREE.Vector3(0.45, 0.36, 0), radius: 0.015 },
    { group: 'power', color: '#0ea5e9', value: '100% 温水 DLC 冷板', title: '零风扇全覆盖微通道液冷循环', sub: '尾部盲插快接头同时冷却 GPU / Vera / CX-9 / BF-4', from: new THREE.Vector3(-0.45, 0.22, -0.65), to: new THREE.Vector3(0.45, 0.22, -0.65), fromOff: new THREE.Vector3(0, 0.55, 0), toOff: new THREE.Vector3(0, 0.55, 0), arcVec: new THREE.Vector3(0, 0.28, -0.34), radius: 0.014 }
  ],
  rubin_die: [
    { group: 'hbm4', color: '#00f5d4', value: '22.0 TB/s HBM4 带宽', title: '8× HBM4 堆栈 (288 GB) ↔ 双 3nm 硅片', sub: '2048-bit 宽位宽 CoWoS-L 直连 · 2.75× GB300 HBM3e', from: new THREE.Vector3(-0.62, 0.12, 0), to: new THREE.Vector3(-0.22, 0.14, 0), fromOff: new THREE.Vector3(-0.22, 0.26, 0), toOff: new THREE.Vector3(0, 0.36, 0), arcVec: new THREE.Vector3(0, 0.35, 0.28), radius: 0.017 },
    { group: 'nvlink6', color: '#76b900', value: '336B · 35稠/50稀 PF', title: '2× 光罩级 3nm 硅片 LSI 高速缝合', sub: '224 SM · 896 Tensor Cores · 第 3 代 Transformer Engine', from: new THREE.Vector3(-0.22, 0.14, 0), to: new THREE.Vector3(0.22, 0.14, 0), fromOff: new THREE.Vector3(-0.08, 0.36, 0), toOff: new THREE.Vector3(0.08, 0.36, 0), arcVec: new THREE.Vector3(0, 0.38, -0.25), radius: 0.018 },
    { group: 'nvlink6', color: '#38bdf8', value: '1.8单 / 3.6双 TB/s', title: 'NVLink 6 SerDes 阵列 (28.8 Tb/s 双)', sub: '直通机柜背部无缆盲插背板与 9 块 L1 交换托盘', from: new THREE.Vector3(0, 0.12, -0.52), to: new THREE.Vector3(0, 0.12, 0.52), fromOff: new THREE.Vector3(0, 0.22, -0.22), toOff: new THREE.Vector3(0, 0.22, 0.22), arcVec: new THREE.Vector3(0.52, 0.36, 0), radius: 0.015 }
  ],
  token_pod: [
    { group: 'scaleout', color: '#00f5d4', value: '28.8 TB/s 双向 / 柜', title: 'ConnectX-9 全光 Scale-Out 跨柜桥', sub: '每柜 144× CX-9 (230.4 Tb/s 双) · Quantum-X800 / Spectrum-6', from: new THREE.Vector3(-1.35, 2.75, 0), to: new THREE.Vector3(1.35, 2.75, 0), fromOff: new THREE.Vector3(-0.35, 0.2, 0), toOff: new THREE.Vector3(0.35, 0.2, 0), arcVec: new THREE.Vector3(0, 0.65, 0), radius: 0.025 },
    { group: 'power', color: '#f59e0b', value: '800V DC vs 54V 母排', title: '800V 高压直流边柜直供双柜', sub: '电流骤降 ~14.8× · 单柜 OEM 实装参考 ~180–230+ kW', from: new THREE.Vector3(0, 2.45, -0.35), to: new THREE.Vector3(-1.35, 2.45, -0.35), fromOff: new THREE.Vector3(0, 0.3, -0.2), toOff: new THREE.Vector3(-0.35, 0.1, -0.2), arcVec: new THREE.Vector3(0, 0.48, -0.35), radius: 0.022 },
    { group: 'hbm4', color: '#76b900', value: '149.5 TB 统一内存池', title: '双柜 144 GPU 算力工厂 (5.04稠 / 7.20稀 EF)', sub: '41.47 TB HBM4 (3.168 PB/s) + 108 TB Vera LPDDR5X', from: new THREE.Vector3(-1.35, 1.35, 0.65), to: new THREE.Vector3(1.35, 1.35, 0.65), fromOff: new THREE.Vector3(-0.35, 0, 0.25), toOff: new THREE.Vector3(0.35, 0, 0.25), arcVec: new THREE.Vector3(0, 0.42, 0.55), radius: 0.02 }
  ]
};

export const RUBIN_ROADMAP = [
  { step: '01', level: '整柜全景', levelColor: '#76b900', title: '一眼看懂 48U Vera Rubin NVL72 液冷超节点', summary: '18 块计算托盘 + 9 块中央 NVLink 6 交换托盘 + 背部无缆盲插背板，在单座 48U 机柜里聚合 72× Rubin GPU、36× Vera CPU 与 74.74 TB 统一高速内存池。', keyFacts: ['72× Rubin + 36× Vera', '2.52稠 / 3.60稀 EF NVFP4', '260 TB/s NVLink 6'], jumpLabel: '▶ 透视 48U 液冷整柜 + 带宽图谱', jumpAction: { mode: 'rack', explode: 0.45, bandwidth: true } },
  { step: '02', level: '托盘拆解', levelColor: '#00f5d4', title: '掀起 100% DLC 铜冷板：看清 Bianca Gen-2 托盘', summary: '彻底取消风扇！每盘容纳 2 颗 88 核自研 Olympus Vera CPU（3 TB LPDDR5X）、4 颗 Rubin GPU、8 颗 ConnectX-9（1.6 Tb/s/卡）和 1 颗 BlueField-4 800G DPU。', keyFacts: ['零风扇 100% 温水 DLC', '3 TB SOCAMM / 盘', '8× CX-9 + 1× BF-4'], jumpLabel: '▶ 展开计算托盘爆炸图', jumpAction: { mode: 'compute_tray', explode: 0.78, bandwidth: true } },
  { step: '03', level: '硅片微观', levelColor: '#38bdf8', title: '层层剖开 Rubin 3nm 双光罩芯片 & 22 TB/s HBM4', summary: '3,360 亿晶体管、224 SM、896 Tensor Cores 遇上 8 堆栈 HBM4（288 GB @ 22.0 TB/s，GB300 的 2.75 倍！），由 CoWoS-L 硅桥与 NVLink 6 SerDes 紧密缝合。', keyFacts: ['336B 晶体管 · 3nm', '288 GB HBM4 @ 22 TB/s', '3.6 TB/s 双向 NVLink 6'], jumpLabel: '▶ 深入 Rubin 双芯封装爆炸图', jumpAction: { mode: 'rubin_die', explode: 0.82, bandwidth: true } },
  { step: '04', level: '吉瓦工厂', levelColor: '#f59e0b', title: '为什么必须转向 800V DC？直击双柜 144 GPU AI 工厂', summary: '当单柜实装迈向 ~180–230+ kW，传统 54V 母排电流突破数千安培。看清 800V DC 边柜直流配电与每柜 28.8 TB/s ConnectX-9 全光互联如何撑起吉瓦级 Token 工厂！', keyFacts: ['800V DC vs 传统 54V', '28.8 TB/s 双/柜 CX-9', '双柜 144 GPU · 7.20 EF 稀'], jumpLabel: '▶ 切换 800V DC 双柜工厂视图', jumpAction: { mode: 'token_pod', explode: 0.35, bandwidth: true } }
];

// Verified Generational Comparison: NVIDIA Vera Rubin NVL72 vs GB300 NVL72
export const RUBIN_VS_GB300_COMPARE = {
  headers: ['对比维度', 'NVIDIA GB300 NVL72 (Blackwell Ultra)', 'NVIDIA Vera Rubin NVL72 (2026 H2)', '代际跃升幅度'],
  rows: [
    ['机柜形态与托盘', '48U MGX (18 计算托盘 + 9 交换托盘)', '48U MGX Gen-2 (18 计算托盘 + 9 NVLink 6 交换盘)', '升级无缆盲插背板'],
    ['AI 加速器芯片', '72× B300 (TSMC 4NP 双光罩)', '72× Rubin (TSMC 3nm 级 · 336B 晶体管 · 224 SM)', '3nm 制程 + 第 3 代 TE'],
    ['主机 CPU 架构', '36× Grace (72核 Neoverse V2 · 2,592核)', '36× Vera (88核自研 Olympus · 3,168核 / 6,336线程)', '核数 +22% · 首次 SMT2'],
    ['NVFP4 算力 (整柜)', '1.08 EF 稠密 / 1.44 EF 稀疏', '2.52 EF 稠密(训) / 3.60 EF 稀疏(推)', '2.33× 稠 / 2.50× 稀'],
    ['FP8 算力 (整柜)', '360 PF 稠密 / 720 PF 稀疏', '1.26 EF (1,260 PF) 稠密 (17.5 PF/卡)', '3.50× 纯稠密暴涨!'],
    ['BF16 / FP16 稠密', '180 PFLOPS (整柜稠密)', '288 PFLOPS 稠密 (4.0 PF/卡)', '1.60× 稠密提升'],
    ['单卡 HBM 容量与规格', '288 GB HBM3e @ 8.0 TB/s', '288 GB HBM4 (8堆栈) @ 22.0 TB/s', '2.75× 显存带宽!'],
    ['整柜 HBM 总带宽', '20.7 TB @ 576 TB/s', '20.736 TB @ 1.584 PB/s (1,584 TB/s)', '2.75× 整柜显存带宽'],
    ['CPU 内存 & 总内存池', '17.3 TB LPDDR5X (总池 ~38 TB)', '54.0 TB LPDDR5X SOCAMM (总池 74.74 TB)', 'CPU 内存 3.12× · 总池 ~2×'],
    ['NVLink-C2C 一致性', '900 GB/s 双向 / CPU (整柜 32.4 TB/s)', '1.8 TB/s 双向 / CPU (整柜 64.8 ≈ 65 TB/s)', '2.0× C2C 带宽'],
    ['Scale-Up 柜内互联', 'NVLink 5: 1.8 TB/s 双/卡 · 130 TB/s 整柜', 'NVLink 6: 3.6 TB/s 双/卡 · 259.2 TB/s (标称 260)', '2.0× 柜内全互联'],
    ['Scale-Out 东西向网络', '72× CX-8 (800G/GPU · 14.4 TB/s 双向)', '144× CX-9 (1.6 Tb/s单/3.2 Tb/s双/GPU · 28.8 TB/s双)', '2.0× 跨柜带宽'],
    ['南北向 DPU 配置', '18× BlueField-3 (400G)', '18× BlueField-4 (800G单/1.6T双 · 整柜 28.8 Tb/s双)', '2.0× DPU 吞吐'],
    ['散热与配电架构', '90% DLC + 10% 风冷 · 50/54V DC (132–142 kW)', '100% 温水 DLC (零风扇) · 800V DC 生态 (官方未披露，OEM ~180–230+ kW)', '全液冷 + 800V DC 革命']
  ]
};
