import * as THREE from 'three';

// Verified Technical Dataset for Huawei Ascend 950DT 8-Card Air-Cooled Server (Atlas 650E / Atlas 850E)
// Transparent dual-spec accuracy (Official hiascend.com Atlas 650E datasheet + Huawei Connect 950DT architecture roadmap):
// - Chassis: 14U High-Density Drawer Pure Air-Cooled (VCE Phase-Change / Vapor-Chamber cooling — zero liquid retrofit!)
// - NPUs: 8× Huawei Ascend 950DT (Da Vinci v3, SIMD/SIMT dual programming model, native MXFP4 / MXFP8 / HiF8, ~600-700W TDP)
// - Memory:
//     * Shipping Atlas 650E 8-card SKU: 96 GB HBM/card = 768 GB total @ 4.0 TB/s per card (32 TB/s aggregate)
//     * 950DT Full-Spec Architecture Whitepaper: 144 GB HiZQ 2.0 (self-developed Zhuque HBM)/card = 1,152 GB (1.15 TB) @ 4.0 TB/s
//     * Sibling Ascend 950PR (Prefill/RecSys): 128 GB HiBL 1.0 @ 1.6 TB/s
// - Compute FLOPS:
//     * Atlas 650E 8-card measured: mxFP4 12.4–14.27 PFLOPS | mxFP8/FP8/HiF8 6.43–7.35 PFLOPS | FP16/BF16 3.40–3.88 PFLOPS
//     * 950DT chip rated: MXFP4 ~2 PF/card (16 PF/8-card) | FP8/HiF8 ~1 PF/card (8 PF/8-card) | FP16/BF16 ~486 TF/card
// - Host CPUs: 2× Kunpeng 950 (up to 96 cores each = 192 cores @ 2.3 GHz) + 24× DDR5-6400 DIMMs (up to 96GB/DIMM ≈ 2.3 TB)
// - Interconnect (UnifiedBus 2.0 / 灵衢 2.0):
//     * 8-card Full-Mesh inside chassis: 13.4 TB/s bidirectional total (840 GB/s uni / 1,680 GB/s bi per NPU; silicon max 2 TB/s)
//     * Switchless Dual-Chassis 16-Card Full-Mesh: 2× Atlas 650E direct UB 2.0 cable link with ZERO external switches!
//     * Atlas 850E scales to 32/64/96+ card air-cooled supernodes via LingQu 550 Box switches
//     * Scale-Out: 8× 400G UBoE / RoCE (3.2 Tb/s uni / 6.4 Tb/s bi)
// - Power: 14.5–15.6 kW max, 6× 3.0 kW hot-swap PSUs (5+1 redundancy, 220V AC or 240V/336V HVDC)

export const A950DT_HIERARCHY = {
  chassis: [
    { id: 'a950_bezel', specKey: 'a950_bezel', name: '14U 钛灰高通透前面板 & 把手', uRange: '14U 抽屉', color: '#f97316', short: '免液冷改造 · 直接部署政企/金融标准风冷机房' },
    { id: 'a950_fans', specKey: 'a950_vce_cooling', name: '前部高静压冗余散热风扇阵', uRange: 'VCE 风道', color: '#38bdf8', short: '前吸后排强风道 · 协同相变均热板压制 15.6 kW' },
    { id: 'a950_host_drawer', specKey: 'a950_kunpeng950', targetMode: 'cpu_power', name: '上层 4U 鲲鹏 950 双路主机抽屉', uRange: '2× 鲲鹏 950', color: '#a855f7', short: '最高 192 核 @ 2.3GHz · 24× DDR5-6400 + NVMe' },
    { id: 'a950_npu_drawer', specKey: 'a950_npu_overview', targetMode: 'npu_board', name: '下层 10U 8卡 昇腾 950DT 模组抽屉', uRange: '8× 950DT', color: '#f97316', short: '13.4 TB/s UB 2.0 全互联 · 8 座巨型 VCE 相变铜塔' },
    { id: 'a950_ub_rear', specKey: 'a950_ub2_ports', targetMode: 'dual_16', name: '背板 UB 2.0 级联口 & 8× 400G UBoE', uRange: '无交换 16卡', color: '#00f5d4', short: '双机直连 16 卡 Full-Mesh · 3.2单/6.4双 Tb/s 出机' },
    { id: 'a950_psus', specKey: 'a950_psu_bay', targetMode: 'cpu_power', name: '背板 6× 3.0 kW (5+1) AC/HVDC 电源', uRange: '14.5–15.6kW', color: '#f59e0b', short: '兼容 220V 交流 / 240V·336V 高压直流供电' }
  ],
  npu_board: [
    { id: 'board_950dt_chips', specKey: 'a950_chip', name: '8× 昇腾 950DT (达芬奇 v3) 芯片', uRange: 'SIMD/SIMT', color: '#f97316', short: '实机 96GB / 满血 144GB HiZQ 2.0 @ 4.0 TB/s' },
    { id: 'board_vce_towers', specKey: 'a950_vce_cooling', name: '8× VCE 相变均热板高密铜鳍塔', uRange: '14U 空间红利', color: '#e69262', short: '比普通 8U/10U 多出 4U 高度，纯风冷解热 700W/卡' },
    { id: 'board_ub2_mesh', specKey: 'a950_ub2_mesh', name: '板载灵衢 UB 2.0 8卡全互联背板', uRange: '13.4 TB/s 双', color: '#00f5d4', short: '单卡 840单 / 1,680双 GB/s (芯片上限 2 TB/s)' },
    { id: 'board_ub2_ext', specKey: 'a950_ub2_ports', targetMode: 'dual_16', name: '外部 UB 2.0 无交换级联高速连座', uRange: '支持 16卡直连', color: '#38bdf8', short: '两台 650E 直插线缆免交换机组成 16 卡超节点' }
  ],
  cpu_power: [
    { id: 'host_kp950', specKey: 'a950_kunpeng950', name: '2× 华为 鲲鹏 950 处理器', uRange: '最高 192 核', color: '#a855f7', short: '单颗最高 96 核 @ 2.3 GHz · 高效驱动 8 卡推理' },
    { id: 'host_ddr5', specKey: 'a950_ddr5', name: '24× DDR5-6400 内存条阵列', uRange: '最高 ~2.3 TB', color: '#38bdf8', short: '支持单条 96 GB DDR5-6400 · 支撑大模型权重卸载' },
    { id: 'host_uboe_nics', specKey: 'a950_uboe_nics', name: '8× 400G UBoE / RoCE 计算网卡', uRange: '3.2单/6.4双Tb', color: '#00f5d4', short: '1:1 匹配 8 颗 950DT 跨机 Scale-Out 组网' },
    { id: 'host_psu_bank', specKey: 'a950_psu_bay', name: '6× 3.0 kW 热插拔电源模块 (5+1)', uRange: 'AC / HVDC', color: '#f59e0b', short: '输出裕量 15 kW (5+1) · 支持 220V AC 与 240/336V HVDC' }
  ],
  dual_16: [
    { id: 'dual_node_a', specKey: 'chassis_overview', targetMode: 'chassis', name: '上机：Atlas 650E #1 (8× 950DT)', uRange: '14U 风冷', color: '#f97316', short: '768 GB (或 1.15 TB) HBM · 14.3 PF MXFP4' },
    { id: 'dual_node_b', specKey: 'chassis_overview', targetMode: 'chassis', name: '下机：Atlas 650E #2 (8× 950DT)', uRange: '14U 风冷', color: '#fb923c', short: '768 GB (或 1.15 TB) HBM · 14.3 PF MXFP4' },
    { id: 'dual_ub2_cables', specKey: 'a950_switchless_16', name: '灵衢 UB 2.0 双机无交换直连高速线束', uRange: '0 外部交换机', color: '#00f5d4', short: '16× 950DT 全对等 Full-Mesh · 轻松吞下满血 671B/万亿 MoE' }
  ]
};

export const A950DT_SPECS = {
  chassis_overview: {
    category: '14U VCE AIR-COOLED 8-NPU SERVER',
    title: '华为 昇腾 950DT (Atlas 650E)',
    subtitle: '14U 纯风冷抽屉式机箱 · 8× 昇腾 950DT + 2× 鲲鹏 950 · 灵衢 UB 2.0',
    specs: [
      { k: 'MXFP4 算力 (8卡)', v: '12.4–14.3 PF (标称16)' },
      { k: 'FP8 / HiF8 (8卡)', v: '6.43–7.35 PF (标称8)' },
      { k: 'HBM 显存 (8卡)', v: '768GB (实机) / 1.15TB' },
      { k: 'HBM 带宽', v: '4.0 TB/s/卡 (32 TB/s)' },
      { k: '机内 UB 2.0', v: '13.4 TB/s 双向全互联' },
      { k: '功耗 & 散热', v: '14.5–15.6 kW · 14U风冷' }
    ],
    desc: '华为 Atlas 650E（搭载 8 颗新一代昇腾 950DT）直击政企、金融与传统 IDC「没有液冷管道却想跑最先进大模型」的核心痛点：用 14U 超大风冷机箱 + VCE 相变均热技术实现免液冷部署，单卡带宽跃升至 4.0 TB/s，更独创「双机免交换机直连组成 16 卡全互联」！',
    actionLabel: '❖ 拆解 8卡 昇腾 950DT 灵衢 2.0 主板',
    actionMode: 'npu_board',
    subparts: [
      { id: 'a950_npu_drawer', name: '下层 10U · 8× 昇腾 950DT 模组抽屉', detail: 'VCE 相变散热 + 13.4 TB/s UB 2.0', mode: 'npu_board' },
      { id: 'a950_host_drawer', name: '上层 4U · 2× 鲲鹏 950 主机抽屉', detail: '192 核 + 24× DDR5-6400 + 8× 400G', mode: 'cpu_power' },
      { id: 'a950_ub_rear', name: '双机 16卡无交换 UB 2.0 互联', detail: '零外部交换机，两台 650E 直连成 16 卡域', mode: 'dual_16' },
      { id: 'a950_psus', name: '6× 3.0 kW (5+1) AC/HVDC 供电', detail: '最大 14.5–15.6 kW · 支持 220V/240V/336V', mode: 'cpu_power' }
    ]
  },
  npu_overview: {
    category: '8× ASCEND 950DT FULL-MESH BASEBOARD',
    title: '8卡 昇腾 950DT 灵衢 UB 2.0 主板',
    subtitle: '达芬奇 v3 SIMD/SIMT 双模 · 朱雀 HiZQ 2.0 HBM (4 TB/s/卡) · VCE 相变散热塔',
    specs: [
      { k: '芯片架构', v: '达芬奇 v3 (SIMD+SIMT)' },
      { k: '实机 650E 显存', v: '96 GB×8 = 768 GB' },
      { k: '架构满血版显存', v: '144 GB HiZQ 2.0 ×8' },
      { k: '单卡显存带宽', v: '4.0 TB/s (整机 32 TB/s)' },
      { k: '单卡 UB 2.0 带宽', v: '840单 / 1,680双 GB/s' },
      { k: '整板 UB 2.0 聚合', v: '13.4 TB/s 双向全互联' }
    ],
    desc: '与 DGX B200 必须借助 2 颗 NVSwitch 5 芯片做交换不同，8 颗昇腾 950DT 凭借灵衢 UB 2.0 超高端口基数在板内实现 8 卡全互联（Full-Mesh 13.4 TB/s 双向），同时预留外部高速 UB 2.0 通道直接与第二台服务器免交换机互联成 16 卡域！',
    subparts: [
      { id: 'board_950dt_chips', name: '8× 昇腾 950DT 芯片与 HiZQ HBM', detail: '4.0 TB/s/卡 · 原生 MXFP4/FP8/HiF8' },
      { id: 'board_vce_towers', name: '8× VCE 相变均热板高密铜塔', detail: '14U 高度释放的极限纯风冷解热能力' },
      { id: 'board_ub2_mesh', name: '13.4 TB/s UB 2.0 全互联背板', detail: '840单 / 1,680双 GB/s/卡 (芯片上限 2TB/s)' },
      { id: 'board_ub2_ext', name: '外部 UB 2.0 级联高速接口', detail: '直连第二台 Atlas 650E 组成 16 卡域' }
    ]
  },
  cpu_power_overview: {
    category: 'UPPER 4U HOST TRAY & 15.6 kW POWER',
    title: '双路 鲲鹏 950 主机 + 6× 3.0 kW 供电',
    subtitle: '2× 鲲鹏 950 (最高 192 核) + 24× DDR5-6400 + 8× 400G UBoE/RoCE + 5+1 冗余电源',
    specs: [
      { k: '主机处理器', v: '2× 鲲鹏 950 (192 核)' },
      { k: '主机内存槽', v: '24× DDR5-6400 (~2.3 TB)' },
      { k: '跨机 Scale-Out', v: '8× 400G UBoE / RoCE' },
      { k: '跨机聚合带宽', v: '3.2单 / 6.4双 Tb/s' },
      { k: '冗余电源模块', v: '6× 3.0 kW (5+1 冗余)' },
      { k: '供电制式兼容', v: '220V AC / 240V·336V HVDC' }
    ],
    desc: '上层 4U 抽屉容纳全套国产自主主机与网络平台：2 颗最高 96 核的鲲鹏 950 驱动 24 根 DDR5-6400 内存与 8 路 400G UBoE/RoCE 高速网卡；后部 6 颗 3.0 kW 热插拔电源同时兼容传统 220V 交流和国内大型数据中心广泛采用的 240V/336V 高压直流（HVDC）！',
    subparts: [
      { id: 'host_kp950', name: '2× 鲲鹏 950 处理器 (192 核)', detail: '2.3 GHz 自研高性能核 · 低开销调度' },
      { id: 'host_ddr5', name: '24× DDR5-6400 高速内存', detail: '单条支持 96 GB · 总计最高 ~2.3 TB' },
      { id: 'host_uboe_nics', name: '8× 400G UBoE / RoCE 网卡', detail: '3.2单/6.4双 Tb/s (400单/800双 GB/s)' },
      { id: 'host_psu_bank', name: '6× 3.0 kW AC/HVDC 电源', detail: '5+1 冗余支撑 14.5–15.6 kW 满载' }
    ]
  },
  dual_16_overview: {
    category: 'SWITCHLESS 16-NPU UNIFIEDBUS 2.0 MESH',
    title: '双机 16卡 无交换机全互联 (2× Atlas 650E)',
    subtitle: '零外部交换机 · 灵衢 UB 2.0 高速线缆直连两台 14U 服务器组成 16 卡统一域',
    specs: [
      { k: '互联 NPU 总数', v: '16× 昇腾 950DT (Full-Mesh)' },
      { k: '外部交换机需求', v: '0 台! (Switchless 直连)' },
      { k: '16卡总 HBM 池', v: '1.54 TB (650E) / 2.3 TB' },
      { k: '16卡 MXFP4 算力', v: '24.8–28.5 PF (标称32 PF)' },
      { k: '集群超节点演进', v: 'Atlas 850E + 灵衢 550 Box' },
      { k: '单柜风冷部署', v: '标准 42U 机柜可放 2 台 (28U)' }
    ],
    desc: '这是 Atlas 650E 在政企市场极具杀伤力的杀手锏：标准 42U 风冷机柜里上下叠放 2 台 14U Atlas 650E（仅占 28U），无需购买动辄数十万元的外部高端交换机，直接用背部灵衢 UB 2.0 线缆一插，瞬间合成 16 卡高带宽统一内存域，轻松跑满 DeepSeek 671B 全参数推理与微调！如果需要 32/64/96+ 卡风冷超节点，只需升级 Atlas 850E 搭配 LingQu 550 Box 交换盒。',
    subparts: [
      { id: 'dual_node_a', name: '上机 Atlas 650E #1 (8× 950DT)', detail: '14U 风冷 · 768 GB / 1.15 TB HBM' },
      { id: 'dual_node_b', name: '下机 Atlas 650E #2 (8× 950DT)', detail: '14U 风冷 · 768 GB / 1.15 TB HBM' },
      { id: 'dual_ub2_cables', name: 'UB 2.0 无交换直连高速线束', detail: '两机 16 卡对等直连 · 零交换机成本' }
    ]
  }
};

export const A950DT_SUBPARTS = {
  a950_bezel: {
    category: '14U DRAWER AIR-COOLED CHASSIS',
    title: '14U 抽屉式高通透风冷机箱',
    subtitle: '比 DGX B200 (10U) 再高 4U — 用高度空间换取「纯风冷免改造」',
    specs: [
      { k: '标准机箱高度', v: '14U (~622 mm 垂直空间)' },
      { k: '工程哲学', v: '更大风道截面积 + 更巨型散热鳍片' },
      { k: '机房适配性', v: '零液冷管道改造 · 直接入驻旧 IDC' },
      { k: '单柜装机量', v: '42U 机柜正好装 2 台 (组成 16 卡)' }
    ],
    desc: '为什么 Atlas 650E 要做到 14U 这么高？因为新一代大模型芯片 TDP 普遍迈向 600–700W，想要不用液冷就能压住 8 颗满载芯片同时保持风扇不过噪，最扎实的物理法则就是拉高机箱至 14U，给 VCE 相变均热板巨塔留出充足的散热表面积与低阻风道！'
  },
  a950_vce_cooling: {
    category: 'VCE PHASE-CHANGE AIR COOLING',
    title: 'VCE 相变均热板 + 高静压纯风冷系统',
    subtitle: '不用一滴水管道，内部密封相变工质实现极速导热',
    specs: [
      { k: '核心散热技术', v: 'VCE 相变均热板 (汽液两相传热)' },
      { k: '整机散热负荷', v: '14.5–15.6 kW 持续稳态解热' },
      { k: '风扇设计', v: '前部高静压热插拔冗余风扇墙' },
      { k: '运维优势', v: '零漏液风险 · 无需 CDU 与二次侧水路' }
    ],
    desc: 'VCE 相变散热利用密闭金属腔体内的低沸点工质蒸发吸热、在巨型高密鳍片区冷凝放热的物理循环，等效导热系数远超实心纯铜，使 14U 纯风冷机箱轻松驾驭 15.6 kW 级高密度 AI 算力。'
  },
  a950_chip: {
    category: 'DA VINCI v3 · ASCEND 950DT',
    title: '华为 昇腾 950DT (Decode & Training)',
    subtitle: '达芬奇 v3 SIMD/SIMT 双编程模型 · 原生 MXFP4/FP8/HiF8 · 4.0 TB/s HBM',
    specs: [
      { k: '编程模型突破', v: 'SIMD + SIMT 双模式 (更近 GPU 灵活性)' },
      { k: '低精度原生支持', v: 'MXFP4 / MXFP8 / HiF8 / FP8 / BF16' },
      { k: '单卡显存 (实机/满血)', v: '96 GB (650E) / 144 GB HiZQ 2.0' },
      { k: '单卡显存带宽', v: '4.0 TB/s (为 950PR 的 2.5 倍!)' },
      { k: '单卡算力 (标称)', v: '~2 PF MXFP4 · ~1 PF FP8/HiF8' },
      { k: '单卡 UB 2.0 互联', v: '840单/1,680双 GB/s (上限 2 TB/s)' }
    ],
    desc: '昇腾 950 系列首次按 AI 推理负载精细分化为双子星：950PR（128 GB HiBL 1.0 @ 1.6 TB/s）专注 Prefill 首字计算与推荐系统；而本机搭载的 950DT 搭载华为自研朱雀高带宽内存（HiZQ 2.0，单卡带宽飙升至 4.0 TB/s），并升级达芬奇 v3 支持 SIMD/SIMT 双模与原生 MXFP4/HiF8 精度，专为访存瓶颈极高的 LLM Decode 吐字和全量训练而生！'
  },
  a950_ub2_mesh: {
    category: 'UNIFIEDBUS 2.0 · 8-CARD FULL-MESH',
    title: '板载 灵衢 UB 2.0 8卡全互联背板',
    subtitle: '13.4 TB/s 双向全互联 (单卡 840单 / 1,680双 GB/s · 芯片上限 2 TB/s)',
    specs: [
      { k: '整板互联带宽', v: '13.4 TB/s 双向 (6.7 TB/s 单向)' },
      { k: '单卡互联带宽', v: '840单 / 1,680双 GB/s (硅片上限 2TB/s)' },
      { k: '对比 DGX B200', v: '逼近 NVLink 5 (14.4 TB/s 双向)!' },
      { k: '拓扑特点', v: '原生内存语义 · 支持无交换 16 卡延伸' }
    ],
    desc: '灵衢 UB 2.0 让 8 颗昇腾 950DT 在单机内就爆发出 13.4 TB/s 的双向全互联带宽（单卡 1.68 TB/s 双向，极其逼近 NVIDIA NVLink 5 的 1.8 TB/s！），彻底打破上一代 910B/910C 单卡互联带宽瓶颈。'
  },
  a950_ub2_ports: {
    category: 'EXTERNAL UB 2.0 & 400G UBoE',
    title: '背板 UB 2.0 级联口 + 8× 400G UBoE/RoCE',
    subtitle: '纵向双机 16 卡直连 + 横向 3.2单/6.4双 Tb/s 集群扩展',
    specs: [
      { k: 'Scale-Up 扩展口', v: '外部 UB 2.0 直连 (支持双机 16 卡)' },
      { k: 'Scale-Out 网络', v: '8× 400 Gbps UBoE / RoCE' },
      { k: '跨机聚合带宽', v: '3.2单 / 6.4双 Tb/s (400单/800双 GB/s)' },
      { k: '超节点演进', v: 'Atlas 850E 可经 LingQu 550 Box 扩至 96+ 卡' }
    ],
    desc: '背板同时提供两套高速通道：一套是面向 Scale-Up 内存域的外部 UB 2.0 高速端口（可直连另一台 650E 或接入 LingQu 550 Box 交换盒）；另一套是每卡独享 400G 的 UBoE/RoCE Scale-Out 网络口，整机出机带宽与 DGX B200（8× 400G CX-7）完全看齐！'
  },
  a950_kunpeng950: {
    category: 'DUAL KUNPENG 950 HOST CPUs',
    title: '2× 华为 鲲鹏 950 主机处理器',
    subtitle: '单颗最高 96 核 (双路 192 核 @ 2.3 GHz) · 全栈自主主机平台',
    specs: [
      { k: '核心总规模', v: '2× 96 核 = 192 核 (@ 2.3 GHz)' },
      { k: '对比 DGX B200', v: '192 核 vs Xeon 8570 的 112 核' },
      { k: '主机内存通道', v: '24× DDR5-6400 DIMM 槽' },
      { k: '关键职责', v: '预处理、分词/采样、KV 卸载与管控' }
    ],
    desc: '两颗新一代鲲鹏 950 处理器提供高达 192 个物理核心，配合 24 槽 DDR5-6400 高速内存，轻松喂饱 8 颗高吞吐昇腾 950DT 的数据预处理与高并发推理 API 调度。'
  },
  a950_ddr5: {
    category: '24× DDR5-6400 HOST MEMORY',
    title: '24 槽 DDR5-6400 高速系统内存',
    subtitle: '支持单条 96 GB DDR5-6400 · 整机主机内存最高约 2.3 TB',
    specs: [
      { k: '内存插槽数', v: '24× DIMM (每颗鲲鹏 950 独享 12 槽)' },
      { k: '速率规格', v: 'DDR5-6400 MT/s' },
      { k: '最大容量', v: '24× 96 GB = 2,304 GB (~2.3 TB)' },
      { k: '大模型作用', v: '充当多轮对话 KV-Cache 温层缓存池' }
    ],
    desc: '相比上一代 DDR4/DDR5-4800，DDR5-6400 显著拉高了主机侧内存带宽，使多用户长上下文推理时可将冷/温 KV-Cache 快速在 2.3 TB 主机内存与 950DT 显存之间换入换出。'
  },
  a950_uboe_nics: {
    category: '8× 400G UBoE / RoCE SCALE-OUT',
    title: '8× 400G UBoE / RoCE 计算网卡',
    subtitle: '1:1 对称配比 8 颗 950DT · 聚合 3.2单 / 6.4双 Tb/s',
    specs: [
      { k: '端口配置', v: '8× 400 Gbps (每 NPU 独享 1 路 400G)' },
      { k: '单向 / 双向聚合', v: '3.2 Tb/s 单向 / 6.4 Tb/s 双向' },
      { k: '等效字节吞吐', v: '400 GB/s 单向 / 800 GB/s 双向' },
      { k: '协议兼容', v: 'UBoE (灵衢以太承载) + 标准 RoCEv2' }
    ],
    desc: 'UBoE（UnifiedBus over Ethernet）与标准 RoCEv2 兼容，让 8 卡昇腾 950DT 服务器既可以融入华为灵衢集群，也能无缝接入数据中心现有的标准 400G 以太网无损交换架构。'
  },
  a950_psu_bay: {
    category: '6× 3.0 kW (5+1) AC/HVDC POWER',
    title: '6× 3.0 kW 热插拔冗余电源阵列',
    subtitle: '5+1 冗余支持 14.5–15.6 kW 满载 · 兼容 220V AC 与 240V/336V HVDC',
    specs: [
      { k: '电源配置', v: '6× 3,000 W (5+1 冗余热插拔)' },
      { k: '最大整机功耗', v: '14.5–15.6 kW' },
      { k: '输入兼容性', v: '220V AC 交流 或 240V / 336V HVDC' },
      { k: '工程便利性', v: '完美契合国内运营商与金融 HVDC 机房' }
    ],
    desc: '国内大量政企、电信运营商和金融数据中心采用 240V 或 336V 高压直流（HVDC）配电以提升供电效率。Atlas 650E 原生支持 AC 与 HVDC 宽压输入，拆箱上电即可运行。'
  },
  a950_switchless_16: {
    category: 'SWITCHLESS DUAL-CHASSIS 16-NPU',
    title: '灵衢 UB 2.0 双机 16 卡无交换直连线束',
    subtitle: '省去昂贵外部交换机，两台 14U 服务器直连合成 16 卡统一内存域！',
    specs: [
      { k: '互联规模', v: '2 台 Atlas 650E = 16× 昇腾 950DT' },
      { k: '交换机数量', v: '0 台 (Switchless 直连 Full-Mesh)' },
      { k: '16卡显存池', v: '1.54 TB (96GB版) / 2.3 TB (144GB版)' },
      { k: '进一步扩展', v: 'Atlas 850E + LingQu 550 Box → 32/64/96卡' }
    ],
    desc: '对于只想买 2 台服务器部署满血 DeepSeek-R1 671B 推理或千亿模型微调的中大型企业来说，过去跨机必须额外部署 400G/800G 交换机。Atlas 650E 的无交换双机 UB 2.0 直连把 16 张卡合为单一高速域，既省钱又省掉一整层交换机延迟！'
  }
};

export const A950DT_GUIDES = {
  chassis_overview: {
    plain: '如果说 CloudMatrix 384 是给超算中心用的「16 柜液冷航母」，那搭载 8 颗昇腾 950DT 的 Atlas 650E 就是给政企和金融标准风冷机房打造的「14U 陆地巡洋舰」：不用改液冷管道，拆箱插电就能跑最新一代 4 TB/s 带宽的国产芯片，还能两台直连免交换机凑 16 卡！',
    flow: [{ t: '14U 纯风冷免改机房', c: '#38bdf8' }, { t: '8× 950DT (4 TB/s/卡)', c: '#f97316' }, { t: '13.4 TB/s UB 2.0 全互联', c: '#00f5d4' }, { t: '双机直连 16 卡域', c: '#a855f7' }],
    deep: '需注意严谨区分两套公开规格：官网实机出货的 Atlas 650E 14U 8卡版为 96 GB×8 = 768 GB HBM（实测 12.4–14.27 PF mxFP4 / 6.43–7.35 PF FP8）；而昇腾 950DT 架构白皮书满血规格搭载 144 GB 自研朱雀 HiZQ 2.0 HBM（8卡合 1.15 TB，标称 16 PF MXFP4 / 8 PF FP8），两者显存带宽均为 4.0 TB/s/卡。'
  },
  npu_overview: {
    plain: '拉开 14U 下层抽屉，你会看到 8 座高耸的 VCE 相变铜塔，掀开它们就是 8 颗新一代昇腾 950DT——它首次同时支持 SIMD 和 SIMT 双编程模型，写算子更像 GPU 一样灵活，显存带宽更是比 910C 跃升到 4.0 TB/s！',
    flow: [{ t: '达芬奇 v3 SIMD/SIMT', c: '#f97316' }, { t: 'HiZQ 2.0 (4.0 TB/s/卡)', c: '#00f5d4' }, { t: '8卡 UB 2.0 (13.4 TB/s)', c: '#38bdf8' }],
    deep: '单卡 840 GB/s 单向 / 1,680 GB/s 双向 UB 2.0 互联（芯片上限 2 TB/s），8 卡板内形成 13.4 TB/s 双向全互联矩阵，非常接近 NVIDIA DGX B200 的 14.4 TB/s NVLink 5。'
  },
  cpu_power_overview: {
    plain: '上层 4U 抽屉住着 2 颗 96 核鲲鹏 950（合 192 核！）和 24 根 DDR5-6400 内存，背后 6 个 3,000W 电源既能插普通 220V 交流电，也能直接插国内机房常见的 240V/336V 高压直流电！',
    flow: [{ t: '2× 鲲鹏 950 (192核)', c: '#a855f7' }, { t: '24× DDR5-6400 (~2.3TB)', c: '#38bdf8' }, { t: '8× 400G UBoE/RoCE', c: '#00f5d4' }],
    deep: '6× 3.0 kW (5+1 冗余) 电源支持 14.5–15.6 kW 持续满载，与 DGX B200 的 6× 3.3 kW (14.3 kW) 处于同一功耗量级。'
  },
  dual_16_overview: {
    plain: '最惊艳的省钱黑科技：买两台 Atlas 650E 上下叠进一个普通 42U 风冷机柜，不用花几十万买外部交换机，背后插上 UB 2.0 直连线，两台机器立刻合体成 16 张 950DT 的超级大模型节点！',
    flow: [{ t: 'Atlas 650E #1 (8卡)', c: '#f97316' }, { t: 'UB 2.0 零交换直连线', c: '#00f5d4' }, { t: 'Atlas 650E #2 (8卡)', c: '#fb923c' }],
    deep: '如果需要进一步扩大到 32/64/96+ 卡风冷超节点，华为提供 Atlas 850E 搭配 LingQu 550 Box 外部灵衢交换盒，全风冷覆盖中小到中大型集群需求。'
  },
  a950_bezel: {
    plain: '14U 比普通 2U 服务器高出整整 7 倍，也比 10U 的 DGX B200 高出 4U——正是这多出来的高度，让纯风冷也能稳稳压住新一代 8 卡旗舰！',
    flow: [{ t: '14U 超大进风面', c: '#38bdf8' }, { t: '低风阻高静压通道', c: '#f97316' }, { t: '免液冷直接上架', c: '#22c55e' }],
    deep: '标准 42U 机柜正好可以容纳 2 台 14U Atlas 650E（占 28U），留出 14U 给交换机、配电 PDU 和理线空间。'
  },
  a950_vce_cooling: {
    plain: '「相变均热板 (VCE)」里面封着特种导热液体，芯片一热液体立刻气化冲到金属鳍片顶上散热，凉了再流回底部——不用外接水管却有接近水冷的导热速度！',
    flow: [{ t: '950DT 高热底座', c: '#e11d48' }, { t: 'VCE 腔体汽化传热', c: '#f97316' }, { t: '14U 巨型风道强排', c: '#38bdf8' }],
    deep: '相比传统实心热管散热器，大面积 3D VCE 相变均热塔大幅降低芯片结温与鳍片末端的温差。'
  },
  a950_chip: {
    plain: '昇腾 950 系列分「两兄弟」：950PR 偏重首字计算和推荐（1.6 TB/s 显存），而本机的 950DT 装上自研朱雀高带宽内存（4.0 TB/s），专门攻克大模型一个字一个字往外蹦（Decode）和全量训练的带宽瓶颈！',
    flow: [{ t: '950PR: HiBL 1.0 (1.6TB/s)', c: '#94a3b8' }, { t: 'vs 950DT: HiZQ 2.0 (4.0TB/s)', c: '#f97316' }, { t: '原生 MXFP4/HiF8 推理飙升', c: '#00f5d4' }],
    deep: '达芬奇 v3 引入 SIMD/SIMT 混合架构并支持 OCP 标准 MXFP4/MXFP8 以及华为自研 HiF8 精度格式，极大降低开源社区算子迁移成本。'
  },
  a950_ub2_mesh: {
    plain: '8 张 950DT 在主板上互相铺满了超宽「灵衢 UB 2.0 高速公路」，总双向带宽高达 13.4 TB/s，几乎追平英伟达 8 卡 B200 的 14.4 TB/s！',
    flow: [{ t: '单卡 840单/1,680双 GB/s', c: '#00f5d4' }, { t: '8卡 Full-Mesh 背板', c: '#f97316' }, { t: '聚合 13.4 TB/s 双向', c: '#facc15' }],
    deep: '昇腾 950DT 硅片级 UB 2.0 互联带宽上限达 2 TB/s，板级 8 卡 Full-Mesh 实测输出 13.4 TB/s 双向总吞吐。'
  },
  a950_ub2_ports: {
    plain: '机箱屁股后面藏着两套大接口：一套用来跟隔壁另一台 650E 免交换机直连成 16 卡，另一套是 8 个 400G 网口用来连整个机房的大集群！',
    flow: [{ t: 'UB 2.0 口 → 双机 16 卡', c: '#00f5d4' }, { t: '8× 400G UBoE/RoCE → 跨机群', c: '#38bdf8' }],
    deep: '每张 950DT 享有 1:1 对应的 400G Scale-Out 带宽（整机 3.2 Tb/s 单向 / 6.4 Tb/s 双向）。'
  },
  a950_kunpeng950: {
    plain: '两颗 96 核鲲鹏 950 合计 192 个物理大核心，相当于给 8 张顶级 AI 加速卡配了一支超强后勤团队，处理文本分词、图片解码和海量并发请求丝毫不卡顿。',
    flow: [{ t: '2× 鲲鹏 950 (192 核)', c: '#a855f7' }, { t: '24 槽 DDR5-6400', c: '#38bdf8' }, { t: '喂饱 8× 950DT', c: '#f97316' }],
    deep: '2.3 GHz 主频搭配全栈欧拉/CANN 软件生态，提供端到端自主可控的政企级安全与运维能力。'
  },
  a950_ddr5: {
    plain: '24 根最新一代 DDR5-6400 高速内存插满最高能到 2.3 TB，大模型聊长文章时显存装不下的历史记忆（KV-Cache）可以直接暂存到这里，秒级读回！',
    flow: [{ t: '24× 96GB DDR5-6400', c: '#38bdf8' }, { t: '~2.3 TB 高速主机池', c: '#a855f7' }],
    deep: '支持多级 KV-Cache 卸载架构，在显存受限时平滑扩展单机可支持的并发会话上下文长度。'
  },
  a950_uboe_nics: {
    plain: '8 张 400G 高速网卡跟 8 颗 950DT 一对一配对，既懂华为灵衢 UBoE 协议又兼容通用 RoCE 以太网，组百卡/千卡风冷集群毫不费力。',
    flow: [{ t: '8× 400G 端口', c: '#00f5d4' }, { t: '3.2单 / 6.4双 Tb/s', c: '#38bdf8' }],
    deep: '等效字节吞吐 400 GB/s 单向 / 800 GB/s 双向，与 NVIDIA DGX B200 的 8× 400G ConnectX-7 规格对等。'
  },
  a950_psu_bay: {
    plain: '6 颗 3,000W 热插拔电源做 5+1 冗余（坏 1 个完全不断电），而且交流电（220V）和高压直流电（240V/336V）通吃，国内任何标准机房都能直接上电！',
    flow: [{ t: '220V AC / 240·336V HVDC', c: '#f59e0b' }, { t: '6× 3.0 kW (5+1 冗余)', c: '#fbbf24' }, { t: '14.5–15.6 kW 稳态', c: '#f97316' }],
    deep: '5 颗电源即可输出 15 kW 额定功率，留有充足的峰值动态响应余量与双路市电冗余保护。'
  },
  a950_switchless_16: {
    plain: '普通 8 卡服务器想扩到 16 卡，必须买昂贵的 400G/800G 交换机，走网络慢一截；两台 Atlas 650E 用 UB 2.0 线缆背对背直插，零交换机直接合体成一台 16 卡大模型巨兽！',
    flow: [{ t: 'Server #1 (8× 950DT)', c: '#f97316' }, { t: '无交换 UB 2.0 直连', c: '#00f5d4' }, { t: 'Server #2 (8× 950DT)', c: '#fb923c' }],
    deep: '双机 16 卡直连后总显存达 1.54 TB（实机 96GB 版）或 2.3 TB（144GB 满血版），非常适合 DeepSeek-R1 671B FP8/MXFP4 单对双机超高并发部署。'
  }
};

export const A950DT_BANDWIDTH_LINKS = {
  chassis: [
    { group: 'ub2', color: '#00f5d4', value: '13.4 TB/s 双向全互联', title: '8× 昇腾 950DT 板载灵衢 UB 2.0', sub: '单卡 840单 / 1,680双 GB/s (硅片上限 2 TB/s)', from: new THREE.Vector3(-0.36, 0.42, 0.12), to: new THREE.Vector3(0.36, 0.42, 0.12), fromOff: new THREE.Vector3(0, -0.15, 0.28), toOff: new THREE.Vector3(0, -0.15, 0.28), arcVec: new THREE.Vector3(0, 0.34, 0.34), radius: 0.017 },
    { group: 'memory', color: '#f97316', value: '32 TB/s 聚合 HBM', title: '8× 4.0 TB/s 朱雀 HiZQ 2.0 级显存', sub: '实机 768 GB (96×8) / 架构满血 1.15 TB (144×8)', from: new THREE.Vector3(-0.34, 0.46, -0.25), to: new THREE.Vector3(0.34, 0.46, -0.25), fromOff: new THREE.Vector3(0, -0.15, 0.28), toOff: new THREE.Vector3(0, -0.15, 0.28), arcVec: new THREE.Vector3(0, 0.3, -0.18), radius: 0.015 },
    { group: 'network', color: '#38bdf8', value: '3.2单 / 6.4双 Tb/s', title: '8× 400G UBoE / RoCE + UB 2.0 级联口', sub: '400单 / 800双 GB/s 出机 · 支持双机 16 卡无交换直连', from: new THREE.Vector3(0, 1.05, -0.78), to: new THREE.Vector3(0, 0.48, -0.78), fromOff: new THREE.Vector3(0, 0.32, -0.35), toOff: new THREE.Vector3(0, -0.1, -0.35), arcVec: new THREE.Vector3(0.45, 0, -0.45), radius: 0.015 },
    { group: 'power', color: '#f59e0b', value: '14.5–15.6 kW 纯风冷', title: '14U VCE 相变风冷 + 6× 3.0kW (5+1)', sub: '220V AC / 240·336V HVDC · 零液冷机房改造', from: new THREE.Vector3(0, 0.65, 0.85), to: new THREE.Vector3(0, 0.65, -0.85), fromOff: new THREE.Vector3(0, 0, 0.48), toOff: new THREE.Vector3(0, 0, -0.42), arcVec: new THREE.Vector3(-0.62, 0.26, 0), radius: 0.014 }
  ],
  npu_board: [
    { group: 'ub2', color: '#00f5d4', value: '840单 / 1,680双 GB/s', title: '单卡 950DT 灵衢 UB 2.0 Full-Mesh', sub: '8 卡板载聚合 13.4 TB/s 双向 · 芯片上限 2 TB/s', from: new THREE.Vector3(-0.46, 0.06, -0.22), to: new THREE.Vector3(0.46, 0.06, 0.22), fromOff: new THREE.Vector3(0, 0.06, 0), toOff: new THREE.Vector3(0, 0.06, 0), arcVec: new THREE.Vector3(0, 0.34, 0), radius: 0.016 },
    { group: 'memory', color: '#f97316', value: '4.0 TB/s / 卡 HBM', title: '96GB (实机) / 144GB HiZQ 2.0', sub: '2.5× 950PR 带宽 · 攻克大模型 Decode 访存瓶颈', from: new THREE.Vector3(-0.46, 0.06, 0.22), to: new THREE.Vector3(-0.14, 0.06, 0.22), fromOff: new THREE.Vector3(0, 0.06, 0), toOff: new THREE.Vector3(0, 0.06, 0), arcVec: new THREE.Vector3(0, 0.28, 0.25), radius: 0.014 },
    { group: 'ub2', color: '#38bdf8', value: '外部 UB 2.0 级联口', title: '直通第二台 Atlas 650E (16卡无交换)', sub: 'Atlas 850E 经 LingQu 550 Box 扩至 32–96+ 卡', from: new THREE.Vector3(0.46, 0.06, -0.22), to: new THREE.Vector3(0.46, 0.06, -0.78), fromOff: new THREE.Vector3(0, 0.06, 0), toOff: new THREE.Vector3(0, 0.06, -0.26), arcVec: new THREE.Vector3(0.25, 0.28, 0), radius: 0.014 }
  ],
  cpu_power: [
    { group: 'memory', color: '#a855f7', value: '24× DDR5-6400', title: '2× 鲲鹏 950 (192 核) 主机内存池', sub: '最高 ~2.3 TB 内存 · 支撑 KV-Cache 温层卸载', from: new THREE.Vector3(-0.36, 0.1, 0), to: new THREE.Vector3(0.36, 0.1, 0), fromOff: new THREE.Vector3(0, 0.1, 0), toOff: new THREE.Vector3(0, 0.1, 0), arcVec: new THREE.Vector3(0, 0.35, 0), radius: 0.015 },
    { group: 'network', color: '#00f5d4', value: '8× 400G UBoE/RoCE', title: '3.2单 / 6.4双 Tb/s Scale-Out', sub: '等效字节 400单 / 800双 GB/s · 1:1 对应 8 卡', from: new THREE.Vector3(0, 0.12, 0.1), to: new THREE.Vector3(0, 0.12, -0.72), fromOff: new THREE.Vector3(0, 0.1, 0), toOff: new THREE.Vector3(0, 0.1, -0.28), arcVec: new THREE.Vector3(0.32, 0.32, 0), radius: 0.015 },
    { group: 'power', color: '#f59e0b', value: '6× 3.0 kW (5+1)', title: '14.5–15.6 kW AC/HVDC 双制式供电', sub: '兼容 220V AC 与 240V/336V 高压直流机房', from: new THREE.Vector3(-0.48, -0.18, -0.68), to: new THREE.Vector3(0.48, -0.18, -0.68), fromOff: new THREE.Vector3(0, -0.22, -0.2), toOff: new THREE.Vector3(0, -0.22, -0.2), arcVec: new THREE.Vector3(0, -0.2, -0.35), radius: 0.015 }
  ],
  dual_16: [
    { group: 'ub2', color: '#00f5d4', value: '0 外部交换机 · 16卡直连', title: '双机 灵衢 UB 2.0 无交换全互联', sub: '2× Atlas 650E 合成 16× 950DT 统一内存域', from: new THREE.Vector3(0, 0.72, -0.82), to: new THREE.Vector3(0, 2.05, -0.82), fromOff: new THREE.Vector3(0, -0.12, -0.28), toOff: new THREE.Vector3(0, 0.18, -0.28), arcVec: new THREE.Vector3(0.55, 0, -0.58), radius: 0.022 },
    { group: 'memory', color: '#f97316', value: '1.54 TB / 2.3 TB HBM', title: '16× 950DT 聚合显存 (64 TB/s 带宽)', sub: '24.8–28.5 PF MXFP4 · 轻松跑满 DeepSeek 671B', from: new THREE.Vector3(-0.42, 0.65, 0.65), to: new THREE.Vector3(-0.42, 1.98, 0.65), fromOff: new THREE.Vector3(0, -0.12, 0.2), toOff: new THREE.Vector3(0, 0.18, 0.2), arcVec: new THREE.Vector3(-0.55, 0, 0.4), radius: 0.018 }
  ]
};

export const A950DT_ROADMAP = [
  { step: '01', level: '小白入门', levelColor: '#22c55e', title: '为何要做成 14U 巨型纯风冷抽屉机箱？', summary: '政企与金融存量机房 90% 以上没有液冷管道！Atlas 650E 用 14U 超高抽屉空间 + VCE 相变均热板，把 15.6 kW 8 卡旗舰塞进纯风冷机房，拆箱即用。', keyFacts: ['14U 纯风冷免改机房', 'VCE 相变均热板', '14.5–15.6 kW'], jumpLabel: '▶ 透视 14U 风冷整机 + 带宽图谱', jumpAction: { mode: 'chassis', explode: 0.55, bandwidth: true } },
  { step: '02', level: '核心芯片', levelColor: '#f97316', title: '拆解 8× 昇腾 950DT 主板 & 950DT vs 950PR', summary: '掀起 8 座 VCE 相变铜塔，看清达芬奇 v3 SIMD/SIMT 双模架构、4.0 TB/s 朱雀 HBM 带宽，并理清实机 96GB 版与白皮书 144GB 满血版的透明区别！', keyFacts: ['4.0 TB/s/卡 HBM', '13.4 TB/s UB 2.0 双向', 'MXFP4 / FP8 / HiF8'], jumpLabel: '▶ 展开 8卡 950DT 主板爆炸图', jumpAction: { mode: 'npu_board', explode: 0.8, bandwidth: true } },
  { step: '03', level: '主机与供电', levelColor: '#a855f7', title: '摸清双路 鲲鹏 950 (192核) 与 AC/HVDC 电源', summary: '上层 4U 抽屉容纳 2 颗 96 核鲲鹏 950、24 根 DDR5-6400 内存、8 路 400G UBoE/RoCE 网卡与 6 颗 3.0 kW 交流/高压直流双兼容电源。', keyFacts: ['192 核 鲲鹏 950', '24× DDR5-6400 (~2.3TB)', '6× 3.0kW AC/HVDC'], jumpLabel: '▶ 查看鲲鹏 950 主机与供电模块', jumpAction: { mode: 'cpu_power', explode: 0.65, bandwidth: true } },
  { step: '04', level: '独门杀招', levelColor: '#00f5d4', title: '体验「双机 16卡无交换机 UB 2.0 直连」', summary: '标准 42U 机柜上下放 2 台 Atlas 650E，无需外部交换机，背部 UB 2.0 线缆一插直成 16 卡全互联超节点，大幅拉低满血 671B 大模型落地门槛！', keyFacts: ['0 台外部交换机', '16× 950DT Full-Mesh', 'Atlas 850E 可扩 96+ 卡'], jumpLabel: '▶ 切换双机 16卡无交换互联视图', jumpAction: { mode: 'dual_16', explode: 0.35, bandwidth: true } }
];
