import * as THREE from 'three';

// 100% Verified Technical Dataset for Google Cloud TPU v7 Ironwood (TPU7x)
// Sole numerical source of truth: data/hardware-new5-verified.json (google-tpu-v7-ironwood)
// - Per Chip (TPU7x Dual-Chiplet ASIC):
//     * 2× TensorCores (MXU+VPU) + 4× SparseCores (embedding/MoE/ranking), 8× HBM3e stacks
//     * Compute (100% Dense, zero 2:4 sparsity inflation): 4,614 TFLOPS (4.614 PF) FP8 | 2,307 TFLOPS (2.307 PF) BF16 | 无原生 FP4
//     * Memory: 192 GiB HBM3e (~206.158 GB decimal) @ 7,380 GB/s (7.38 TB/s)
//     * Scale-Up (ICI): 6 bidirectional links (±X, ±Y, ±Z) = 600 GB/s uni / 1,200 GB/s bi (1.2 TB/s bi)
//     * Scale-Out (DCN): 100 Gb/s uni / 200 Gb/s bi (12.5 GB/s uni / 25.0 GB/s bi)
//     * Process Node: 官方未披露 | Per-Chip TDP: 官方未披露 (业界推算 ~900–1,000 W 含系统分摊)
// - Per 64-Chip 4×4×4 Cube Rack (16 hosts × 4 chips/host):
//     * Compute: 295.3 PF (295.296 PF) dense FP8 | 147.6 PF (147.648 PF) dense BF16
//     * Memory: 12 TiB (12,288 GiB / 13.194 TB decimal) HBM3e @ 472.3 TB/s (472.32 TB/s)
//     * Scale-Up (ICI): 38.4 TB/s uni / 76.8 TB/s bi
//     * Scale-Out (DCN): 6.4 Tb/s uni
//     * Power: ~69.4 kW/rack avg (69.44 kW implied from ~10 MW / 144 racks); 100+ kW/rack peak High TDP provisioning
// - Per 9,216-Chip SuperPod (144 Racks, 2,304 Hosts):
//     * Compute: 42.523 EF (42,522.624 PF) dense FP8 | 21.261 EF (21,261.312 PF) dense BF16
//     * Memory: 1,728 TiB = 1.6875 PiB (Google headline 1.77 PB, true decimal 1.900 PB) @ 68.01 PB/s (68.014 PB/s)
//     * Scale-Up (ICI + OCS): 5.53 PB/s uni / 11.06 PB/s bi (11.059 PB/s)
//     * Scale-Out (DCN): 921.6 Tb/s uni
//     * Power: Nearly 10 MW official (~10 MW), <15 ms automated SoC & Rack Power Capping

export const IRONWOOD_HIERARCHY = {
  torus_cube: [
    { id: 'torus_lattice', specKey: 'iw_torus_nodes', targetMode: 'chiplet_die', name: '4×4×4 64芯 TPU7x 3D 环面魔方阵', uRange: '64× TPU7x', color: '#4285f4', short: '295.3 PF FP8 稠密 · 12 TiB HBM3e @ 472.3 TB/s' },
    { id: 'torus_ici_axes', specKey: 'iw_ici_3d', name: '±X / ±Y / ±Z 六向 ICI 铜光高速总线', uRange: '76.8 TB/s 双', color: '#06b6d4', short: '单芯 600单 / 1,200双 GB/s · 机柜内低延迟无交换直连' },
    { id: 'torus_wrap_arcs', specKey: 'iw_torus_wrap', targetMode: 'ocs_pod', name: '3D 环面回绕桥接 & OCS 外部光口', uRange: '144柜弹性拼接', color: '#f59e0b', short: '首尾闭环消除边界跳数 · 经 OCS 拼装 9,216 芯 Pod' },
    { id: 'torus_rack_frame', specKey: 'iw_liquid_rack', targetMode: 'tpu_board', name: '全液冷魔方机柜框架 & 16× 4芯托盘槽', uRange: '16 主机 × 4芯', color: '#60a5fa', short: '100% 全液冷机柜 · 均值 ~69.4 kW / 峰值 >100 kW' },
    { id: 'torus_cdu_manifolds', specKey: 'iw_cdu_power', name: '机柜液冷 CDU、分液歧管 & <15ms 功耗封顶', uRange: '<15 ms SLO', color: '#0ea5e9', short: '双模 Baseline / High TDP 动态调控 · 稳定压制满载' }
  ],
  ocs_pod: [
    { id: 'pod_ocs_towers', specKey: 'iw_ocs_mems', name: 'MEMS 微镜阵列全光电路交换机 (OCS)', uRange: '零光电转换', color: '#f59e0b', short: '物理微镜偏转光束 · 动态重构 3D Torus 拓扑与毫秒级绕障' },
    { id: 'pod_optical_fibers', specKey: 'iw_pod_ici', name: '跨柜高密光纤束 (11.06 PB/s 双向 ICI)', uRange: '5.53单 / 11.06双', color: '#06b6d4', short: '连接 144 座 4×4×4 魔方柜，免电交换机功耗墙' },
    { id: 'pod_cube_racks', specKey: 'iw_pod_racks', targetMode: 'torus_cube', name: '144× 64芯 4×4×4 液冷魔方柜方阵', uRange: '9,216× TPU7x', color: '#4285f4', short: '42.523 EF FP8 稠密 · 1,728 TiB (标称 1.77 PB) HBM3e' },
    { id: 'pod_dcn_backbone', specKey: 'iw_dcn_scaleout', name: 'Google DCN 数据中心集群骨干网', uRange: '921.6 Tb/s 单', color: '#38bdf8', short: '单芯 100单 / 200双 Gb/s (2,304 主机 · 400 Gb/s/主机)' }
  ],
  tpu_board: [
    { id: 'tray_tpu_packages', specKey: 'iw_tpu_chip', targetMode: 'chiplet_die', name: '4× Ironwood TPU7x 双芯粒封装模组', uRange: '18.46 PF FP8', color: '#4285f4', short: '每主机 4 芯 · 768 GiB HBM3e @ 29.52 TB/s' },
    { id: 'tray_cold_plates', specKey: 'iw_cold_plate', name: '直触微通道液冷板 & 快插歧管 (QD)', uRange: '100% 液冷', color: '#0ea5e9', short: '冷进热出双回路直触覆盖 4 颗双芯粒封装与 VRM' },
    { id: 'tray_ici_connectors', specKey: 'iw_ici_3d', name: '高密 ICI 铜/光高速盲插互联连座', uRange: '1,200 GB/s/芯', color: '#06b6d4', short: '将 4 芯托盘垂直/水平编织进 4×4×4 3D Torus 魔方' },
    { id: 'tray_host_dcn', specKey: 'iw_host_dcn', name: '双 NUMA 定制主机 CPU & 2× DCN 网卡', uRange: '400 Gb/s/主机', color: '#f59e0b', short: '16 主机/柜 · 单芯 100单/200双 Gb/s (12.5/25 GB/s)' }
  ],
  chiplet_die: [
    { id: 'die_tensor_cores', specKey: 'iw_tensor_cores', name: '2× TensorCore 计算芯粒 (MXU + VPU)', uRange: '4,614 TF FP8', color: '#4285f4', short: '100% 稠密矩阵算力 · 2,307 TF BF16 · 无原生 FP4' },
    { id: 'die_sparse_cores', specKey: 'iw_sparse_cores', name: '4× SparseCore 专用稀疏/嵌入加速核', uRange: 'MoE / 推荐', color: '#f59e0b', short: '专为超大嵌入表、排序、MoE 路由与不规则访存打造' },
    { id: 'die_hbm3e_stacks', specKey: 'iw_hbm3e', name: '8× HBM3e 高带宽显存堆叠 (192 GiB)', uRange: '7,380 GB/s', color: '#06b6d4', short: '约 7.38 TB/s 显存带宽 (~206.2 GB 十进制) · 喂饱推理' },
    { id: 'die_ici_serdes', specKey: 'iw_ici_serdes', name: '6 轴 ICI SerDes PHY & 双芯粒封装基板', uRange: '1,200 GB/s 双', color: '#38bdf8', short: '±X/±Y/±Z 六向高速通道 · 600 单向 / 1,200 双向 GB/s' },
    { id: 'die_lid_coldplate', specKey: 'iw_cold_plate', name: '集成均热盖板与液冷微通道顶盖', uRange: 'TDP 未披露', color: '#d97742', short: '支持 Baseline (>1s) 与 High TDP (~100ms) 动态功耗控制' }
  ]
};

export const IRONWOOD_SPECS = {
  torus_cube_overview: {
    category: '4×4×4 3D TORUS CUBE RACK · 64× TPU7x',
    title: 'Google TPU v7 Ironwood 64芯魔方柜',
    subtitle: '4×4×4 3D 环面液冷机柜 (16 主机 × 4 芯) · 295.3 PF FP8 稠密 · 12 TiB HBM3e',
    specs: [
      { k: '单柜 FP8 稠密', v: '295.3 PF (295.296)' },
      { k: '单柜 BF16 稠密', v: '147.6 PF (147.648)' },
      { k: '单柜 HBM3e 显存', v: '12 TiB (472.3 TB/s)' },
      { k: '单柜 ICI 聚合', v: '38.4单 / 76.8双 TB/s' },
      { k: '单柜 DCN 网络', v: '6.4 Tb/s 单向' },
      { k: '功耗与液冷', v: '~69.4 kW 均 · 100%液冷' }
    ],
    desc: 'Google Cloud TPU v7 Ironwood (TPU7x) 是 Google 首款面向「推理时代 (Age of Inference)」深度优化的 7 代 TPU。单座液冷机柜以 4×4×4 立体 3D Torus（环面）拓扑封装 64 颗双芯粒 TPU7x（16 台主机 × 4 芯），零电交换机直连实现 76.8 TB/s 双向 ICI 带宽，并可通过全光电路交换机（OCS）将 144 座魔方柜拼接成 9,216 芯、42.523 EF FP8 稠密算力的巨型 SuperPod！',
    actionLabel: '❖ 钻取 9,216 芯 OCS 全光 SuperPod',
    actionMode: 'ocs_pod',
    subparts: [
      { id: 'torus_lattice', name: '4×4×4 64芯 TPU7x 立体环面节点', detail: '单芯 4,614 TF FP8 / 2,307 TF BF16 (100% 稠密)', mode: 'chiplet_die' },
      { id: 'torus_wrap_arcs', name: 'OCS 全光电路交换扩展 (9,216 芯)', detail: '144 座魔方柜 · 42.523 EF FP8 · 近 10 MW', mode: 'ocs_pod' },
      { id: 'torus_rack_frame', name: '4芯液冷 Ironwood 计算托盘 (16台/柜)', detail: '每主机 4× TPU7x + 2 NUMA + 400 Gb/s DCN', mode: 'tpu_board' },
      { id: 'torus_cdu_manifolds', name: '全液冷 CDU & <15 ms 动态功耗封顶', detail: '均值 ~69.4 kW/柜 · 峰值 High TDP 100+ kW', mode: 'tpu_board' }
    ]
  },
  ocs_pod_overview: {
    category: '9,216-CHIP OCS SUPERPOD · 144 RACKS',
    title: '9,216 芯 SuperPod + MEMS 全光交换 (OCS)',
    subtitle: '144× 64芯魔方柜 · 42.523 EF FP8 稠密 · 1,728 TiB (标称 1.77 PB) HBM3e · 近 10 MW',
    specs: [
      { k: 'Pod FP8 稠密', v: '42.523 EFLOPS' },
      { k: 'Pod BF16 稠密', v: '21.261 EFLOPS' },
      { k: 'Pod 总 HBM3e', v: '1,728 TiB (标称1.77PB)' },
      { k: 'Pod HBM 带宽', v: '68.01 PB/s (68.014)' },
      { k: 'Pod ICI 聚合', v: '5.53单 / 11.06双 PB/s' },
      { k: '官方整 Pod 功耗', v: '近 10 MW (144 柜)' }
    ],
    desc: '这是 Google 独步全球的集群黑科技：144 座 4×4×4 魔方柜（9,216 颗 TPU7x、2,304 台定制主机）通过高空 MEMS 微镜阵列全光电路交换机（OCS）以纯光路互联，不经过电交换芯片解包，直接按需动态重构 3D 环面切片形状，并在毫秒内光路绕开故障机柜，将 42.523 EF 稠密算力压进近 10 MW 的超高能效预算中！',
    subparts: [
      { id: 'pod_ocs_towers', name: 'MEMS 微镜阵列全光电路交换机 (OCS)', detail: '纯光束反射动态拓扑 · 零 O-E-O 电交换开销' },
      { id: 'pod_optical_fibers', name: '11.06 PB/s 双向 ICI 跨柜光纤矩阵', detail: '5.53 PB/s 单向 / 11.059 PB/s 双向' },
      { id: 'pod_cube_racks', name: '144× 64芯 4×4×4 液冷魔方柜', detail: '每柜 295.3 PF FP8 · 12 TiB HBM3e' },
      { id: 'pod_dcn_backbone', name: 'Google DCN 数据中心集群网络', detail: '921.6 Tb/s 单向总出集群带宽' }
    ]
  },
  tpu_board_overview: {
    category: '4-CHIP LIQUID-COOLED IRONWOOD TRAY',
    title: '4芯 Ironwood 液冷计算托盘 / 主板',
    subtitle: '16 台主机/柜 · 每托盘 4× TPU7x + 双 NUMA 定制主机 + 直触液冷板 + 400 Gb/s DCN',
    specs: [
      { k: '托盘 TPU 配置', v: '4× TPU7x (8TC + 16SC)' },
      { k: '托盘 FP8 稠密', v: '18.456 PFLOPS' },
      { k: '托盘 HBM3e', v: '768 GiB @ 29.52 TB/s' },
      { k: '托盘 ICI 聚合', v: '2.4单 / 4.8双 TB/s' },
      { k: '主机与 DCN', v: '2 NUMA · 2× NIC (400G)' },
      { k: '散热与供液', v: '100% 直触液冷微通道板' }
    ],
    desc: '每座 64 芯魔方柜由 16 块 4 芯液冷主机托盘精密叠装而成。每块托盘承载 4 颗双芯粒 Ironwood 封装、覆盖全铜直触微通道液冷冷板与盲插快接头（QD），前后高密 ICI 铜/光连接器直接与相邻托盘织成 4×4×4 立体环面，主机侧配备 2 个 NUMA 节点与 2 张网卡提供 400 Gb/s（单芯 100 Gb/s 单向 / 200 Gb/s 双向）DCN 连接。',
    subparts: [
      { id: 'tray_tpu_packages', name: '4× Ironwood TPU7x 双芯粒封装', detail: '每颗 192 GiB HBM3e @ 7,380 GB/s' },
      { id: 'tray_cold_plates', name: '微通道液冷板 & 快插歧管', detail: '冷蓝进水 / 暖红回水全液冷回路' },
      { id: 'tray_ici_connectors', name: '高密 ICI 铜/光互联连座', detail: '6 向 ±X/±Y/±Z 直连编织 3D Torus' },
      { id: 'tray_host_dcn', name: '2× NUMA 主机 & 400 Gb/s DCN', detail: '单芯 100单 / 200双 Gb/s (12.5 / 25 GB/s)' }
    ]
  },
  chiplet_die_overview: {
    category: 'IRONWOOD TPU7x DUAL-CHIPLET ASIC',
    title: 'Ironwood 双芯粒封装深度爆炸图',
    subtitle: '2× TensorCore + 4× SparseCore + 8× HBM3e (192 GiB @ 7,380 GB/s) + 1,200 GB/s ICI',
    specs: [
      { k: 'FP8 稠密算力', v: '4,614 TFLOPS (4.614 PF)' },
      { k: 'BF16 稠密算力', v: '2,307 TFLOPS (2.307 PF)' },
      { k: 'FP4 支持说明', v: '无原生 FP4 (主打FP8/BF16)' },
      { k: 'HBM3e 显存', v: '192 GiB (8堆栈 · 7,380GB/s)' },
      { k: 'ICI 芯片互联', v: '600单 / 1,200双 GB/s' },
      { k: '制程 / 单芯TDP', v: '官方未披露' }
    ],
    desc: '拉开均热液冷盖板，TPU7x 展现出 Google 面向超大规模推理的精妙双芯粒布局：两颗对称计算芯粒共集成 2 个超大 TensorCore（MXU + VPU）输出 100% 实打实的 4,614 TFLOPS FP8 稠密算力（绝不含 2:4 稀疏水分），外加 4 个独立 SparseCore 专门加速 MoE 路由与超大嵌入表；两侧紧贴 8 颗 HBM3e 堆栈释放 7,380 GB/s 惊人带宽，四周环绕 6 轴 1,200 GB/s 双向 ICI SerDes！',
    subparts: [
      { id: 'die_tensor_cores', name: '2× TensorCore (MXU + VPU)', detail: '4,614 TF FP8 / 2,307 TF BF16 纯稠密' },
      { id: 'die_sparse_cores', name: '4× SparseCore 稀疏/嵌入核', detail: '专攻推荐嵌入表、排序与 MoE 不规则访存' },
      { id: 'die_hbm3e_stacks', name: '8× HBM3e 堆叠 (192 GiB)', detail: '7,380 GB/s (7.38 TB/s) 带宽喂饱解码' },
      { id: 'die_ici_serdes', name: '6 轴 ICI SerDes (1,200 GB/s 双)', detail: '±X / ±Y / ±Z 6 路双向高速互连' }
    ]
  }
};

export const IRONWOOD_SUBPARTS = {
  iw_torus_nodes: {
    category: '4×4×4 3D TORUS LATTICE (64 CHIPS)',
    title: '64 芯 TPU7x 立体 4×4×4 环面阵',
    subtitle: '每个节点直连上下左右前后 6 位邻居 · 单柜 295.3 PF FP8 / 12 TiB HBM3e',
    specs: [
      { k: '立体拓扑维度', v: '4 × 4 × 4 = 64 颗 TPU7x' },
      { k: '单柜 FP8 稠密', v: '295.3 PF (295.296 PF)' },
      { k: '单柜 BF16 稠密', v: '147.6 PF (147.648 PF)' },
      { k: '单柜 HBM3e 池', v: '12 TiB @ 472.3 TB/s' }
    ],
    desc: '相比 NVIDIA NVL72 依赖 9 块集中式 NVLink 交换托盘，Google 选择将 64 颗芯片按 4×4×4 立方体排布，让每颗芯片自带 6 向 ICI 路由直接连通邻居，彻底省去柜内电交换芯片的成本、功耗与延迟！'
  },
  iw_ici_3d: {
    category: 'INTER-CHIP INTERCONNECT (ICI)',
    title: '±X / ±Y / ±Z 六向 ICI 高速互联',
    subtitle: '单芯 600单 / 1,200双 GB/s · 单柜 38.4单 / 76.8双 TB/s',
    specs: [
      { k: '每芯 ICI 链路', v: '6 路双向 (±X, ±Y, ±Z)' },
      { k: '单芯 ICI 带宽', v: '600单 / 1,200双 GB/s' },
      { k: '64芯柜聚合 ICI', v: '38.4单 / 76.8双 TB/s' },
      { k: '9,216芯 Pod 聚合', v: '5.53单 / 11.06双 PB/s' }
    ],
    desc: 'ICI 是 Google 自研芯片间专用直连协议。所有集合通信（All-Reduce / All-to-All）沿着 X/Y/Z 三个正交环路并行流水线化冲刷，大幅降低大模型张量并行与 MoE 专家并行的通信开销。'
  },
  iw_torus_wrap: {
    category: 'WRAP-AROUND TORUS & OCS UPLINKS',
    title: '3D 环面首尾回绕与 OCS 全光引出',
    subtitle: '边界节点首尾相接消除边缘瓶颈 · 接驳 OCS 跨柜无缝拼装 144 座机柜',
    specs: [
      { k: '环面拓扑特性', v: '任意面首尾回绕 (Wrap-Around)' },
      { k: '跨柜连接方式', v: '光纤直入 MEMS OCS 光路开关' },
      { k: '最大拼接规模', v: '144 柜 = 9,216 颗 TPU7x' },
      { k: '拓扑重构能力', v: '按作业弹性切片 + 毫秒级光路绕障' }
    ],
    desc: '在独立 64 芯机柜内，边界芯片通过回绕链路首尾相连构成闭合 3D Torus；当接入 SuperPod 时，这些边界光口直接通往 OCS 光路交换机，由 MEMS 微镜在物理光层将多座 4×4×4 魔方无缝拼接为任意维度的大型 3D 环面！'
  },
  iw_liquid_rack: {
    category: '100% LIQUID-COOLED IRONWOOD RACK',
    title: '全液冷 64 芯魔方机柜架构',
    subtitle: '16 台定制 4 芯液冷主机托盘 · 均值 ~69.4 kW / 峰值 High TDP 100+ kW 级',
    specs: [
      { k: '柜内主机布局', v: '16 台定制主机 × 4 芯 = 64 芯' },
      { k: '散热体制', v: '100% 全液冷机柜 + 机柜 CDU' },
      { k: 'Pod 折算均值功耗', v: '~69.4 kW/柜 (近 10 MW ÷ 144)' },
      { k: '峰值配电余量', v: '100+ kW/柜级 (High TDP 模式)' }
    ],
    desc: 'Ironwood 机柜采用 100% 液冷设计以支持超高密度 4×4×4 立体短距铜缆互联（距离越短 ICI 信号完整性越高、功耗越低），把 64 颗高算力双芯粒 ASIC 紧密压入单机柜。'
  },
  iw_cdu_power: {
    category: 'CDU & <15 ms AUTOMATED POWER CAPPING',
    title: '机柜液冷 CDU & <15 ms 动态功耗封顶',
    subtitle: 'Baseline (>1s) 与 High TDP (~100ms) 双功耗模式 · 整 Pod 控在近 10 MW',
    specs: [
      { k: '动态功耗封顶 SLO', v: '<15 ms (芯片级与机柜级联动)' },
      { k: '双模运行档位', v: 'Baseline (>1s) / High TDP (~100ms)' },
      { k: '整套 Pod 官方功耗', v: '近 10 MW (9,216 芯 / 144 柜)' },
      { k: '单芯片 TDP', v: '官方未披露 (估 ~900–1,000 W 含分摊)' }
    ],
    desc: 'Hot Chips 披露的 Ironwood 独门绝技：通过硬件级遥测与 <15 ms 闭环功耗封顶，机柜既能在常规负载稳态运行（Baseline TDP），又允许在突发推理峰谷期短时冲刺 High TDP（~100ms 级），把 9,216 芯超级计算机的整套功耗死死锁在近 10 MW 红线内！'
  },
  iw_ocs_mems: {
    category: 'OPTICAL CIRCUIT SWITCH (MEMS MIRRORS)',
    title: 'MEMS 微镜阵列全光电路交换机 (OCS)',
    subtitle: '无需光-电-光转换！物理微镜阵列毫秒级重构 9,216 芯 3D Torus 拓扑',
    specs: [
      { k: '核心物理原理', v: '2D MEMS 硅微镜阵列偏转激光束' },
      { k: '功耗与时延优势', v: '免电交换芯片与大量光模块转电损耗' },
      { k: '弹性拓扑编排', v: '动态拼装任意尺寸 3D Torus 切片' },
      { k: '高可用容错', v: '单柜故障时纯光路绕开，作业秒级自愈' }
    ],
    desc: '传统万卡电交换机不仅耗电惊人、延迟累加，而且速率一升级整套交换机就得全换。Google OCS 用微小硅镜子直接把一端光纤射出的激光反射进另一端光纤——协议无关、几乎零功耗，既能把 144 座魔方柜动态拼出最优模型并行形状，还能在某机柜维护时直接光路绕过！'
  },
  iw_pod_ici: {
    category: '9,216-CHIP AGGREGATE ICI OPTICAL FABRIC',
    title: 'SuperPod 11.06 PB/s 双向全光 ICI 矩阵',
    subtitle: '5.53 PB/s 单向 / 11.059 PB/s 双向聚合 ICI 带宽覆盖 144 座魔方柜',
    specs: [
      { k: 'Pod 单向 ICI 总计', v: '5.53 PB/s (9,216 × 600 GB/s)' },
      { k: 'Pod 双向 ICI 总计', v: '11.06 PB/s (11.059 PB/s)' },
      { k: '连接范围', v: '144 座 4×4×4 机柜 (9,216 芯)' },
      { k: '光层传输机制', v: 'OCS 端到端透明光路直通' }
    ],
    desc: '9,216 颗 TPU7x 每颗提供 1,200 GB/s 双向 ICI 吞吐，整座 SuperPod 汇聚 11.059 PB/s 双向芯片间互联带宽，让 Gemini 级超大规模 MoE 推理与训练在近万颗芯片间保持极高 MFU 利用率。'
  },
  iw_pod_racks: {
    category: '144-RACK IRONWOOD SUPERPOD',
    title: '144× 64芯魔方柜 (9,216 芯 SuperPod)',
    subtitle: '42.523 EF FP8 / 21.261 EF BF16 稠密 · 1,728 TiB (标称 1.77 PB) HBM3e',
    specs: [
      { k: 'Pod 总芯片数', v: '144 柜 × 64 芯 = 9,216 芯' },
      { k: 'Pod 总主机数', v: '144 柜 × 16 主机 = 2,304 台' },
      { k: 'Pod 总显存 (二进制)', v: '1,728 TiB = 1.6875 PiB' },
      { k: 'Google 标称 / 十进制', v: '标称 1.77 PB (严格十进制 1.90 PB)' },
      { k: 'Pod 总 HBM 带宽', v: '68.01 PB/s (68.014 PB/s)' },
      { k: 'Pod 官方功耗', v: '近 10 MW' }
    ],
    desc: '严格口径说明：9,216 × 192 GiB = 1,769,472 GiB = 1,728 TiB = 1.6875 PiB（换算严格十进制字节为 1.900 PB）；Google 官方宣传简写 9,216 × 192 ÷ 10⁶ ≈ 1.77 PB，在此透明并列呈现。'
  },
  iw_dcn_scaleout: {
    category: 'GOOGLE DATA CENTER NETWORK (DCN)',
    title: 'Google DCN 跨 Pod 数据中心网络',
    subtitle: '单芯 100单 / 200双 Gb/s (12.5 / 25 GB/s) · 整 Pod 921.6 Tb/s 单向',
    specs: [
      { k: '单芯 DCN 带宽', v: '100单 / 200双 Gb/s' },
      { k: '单芯等效字节', v: '12.5单 / 25.0双 GB/s' },
      { k: '64芯单柜 DCN', v: '6.4 Tb/s 单向 (12.8 双向)' },
      { k: '9,216芯 Pod DCN', v: '921.6 Tb/s 单向 (2,304 主机)' }
    ],
    desc: '区别于机柜及 Pod 内靠 ICI+OCS 跑集合通信，DCN 负责数据加载、Checkpoint 持久化以及多座 9,216 芯 SuperPod 之间的多切片（Multislice）跨集群扩展。'
  },
  iw_tpu_chip: {
    category: 'GOOGLE TPU7x (IRONWOOD) DUAL-CHIPLET',
    title: 'Ironwood TPU7x 双芯粒芯片封装',
    subtitle: '2× TensorCore + 4× SparseCore · 4,614 TF FP8 稠密 · 192 GiB HBM3e',
    specs: [
      { k: 'FP8 稠密算力', v: '4,614 TFLOPS (4.614 PF)' },
      { k: 'BF16 稠密算力', v: '2,307 TFLOPS (2.307 PF)' },
      { k: 'HBM3e 显存', v: '192 GiB (~206.2 GB) @ 7,380 GB/s' },
      { k: '核心配置', v: '2× TensorCore + 4× SparseCore' },
      { k: 'ICI / DCN', v: '1,200 GB/s 双 ICI · 200 Gb/s 双 DCN' },
      { k: '制程 / TDP', v: '官方未披露' }
    ],
    desc: '每颗 TPU7x 封装由两颗高密计算芯粒与 8 颗 HBM3e 堆栈合体而成，主打 100% 稠密 FP8/BF16 算力与超高显存带宽，专门应对大模型深度思考（Reasoning）与长上下文高并发推理。'
  },
  iw_cold_plate: {
    category: 'DIRECT-TO-CHIP LIQUID COLD PLATE',
    title: '直触式微通道铜液冷板与快插歧管',
    subtitle: '100% 液冷覆盖双芯粒 + 8 堆栈 HBM3e + 供电模块',
    specs: [
      { k: '散热覆盖范围', v: '2× 计算芯粒 + 8× HBM3e + VRM' },
      { k: '供液连接', v: '盲插无滴漏快接头 (QD) 对接柜内歧管' },
      { k: '热管理联动', v: '协同 <15 ms 动态功耗封顶保障结温' },
      { k: '噪音与密度', v: '取消巨型风冷散热片，压缩 3D Torus 走线距离' }
    ],
    desc: '全液冷不仅为了解热，更直接服务于 3D Torus 互联：省去厚重风冷鳍片后，16 块 4 芯托盘得以超高密度紧凑叠放，显著缩短 ±X/±Y/±Z 三轴 ICI 铜缆物理长度！'
  },
  iw_host_dcn: {
    category: 'CUSTOM HOST · 2 NUMA · 400 Gb/s DCN',
    title: '定制双 NUMA 主机 CPU & 2× DCN 网卡',
    subtitle: '每主机驾驭 4× TPU7x · 2× 网卡聚合 400 Gb/s 单向 DCN',
    specs: [
      { k: '主机-芯片配比', v: '1 主机 (2 NUMA) : 4× TPU7x' },
      { k: '单柜 / Pod 主机数', v: '16 主机/柜 · 2,304 主机/Pod' },
      { k: '主机 DCN 网卡', v: '2× NIC = 400 Gb/s 单向 (100G/芯)' },
      { k: '核心职责', v: '输入管线调度、XLA 编译执行与 DCN 通信' }
    ],
    desc: '每个 4 芯托盘内置一台拥有 2 个 NUMA 节点的 Google 定制主机，通过 2 张高速 DCN 网卡为每颗 TPU7x 均匀分配 100 Gb/s 单向 / 200 Gb/s 双向的数据中心网络通道。'
  },
  iw_tensor_cores: {
    category: '2× TENSORCORES (MXU + VPU) · 100% DENSE',
    title: '2× TensorCore 矩阵脉动引擎',
    subtitle: '4,614 TFLOPS FP8 / 2,307 TFLOPS BF16 纯稠密算力 · 零 2:4 稀疏水分',
    specs: [
      { k: 'TensorCore 数量', v: '2× / 芯片 (每芯粒 1 个大型 TC)' },
      { k: 'FP8 峰值 (100%稠密)', v: '4,614 TFLOPS (4.614 PFLOPS)' },
      { k: 'BF16 峰值 (100%稠密)', v: '2,307 TFLOPS (2.307 PFLOPS)' },
      { k: 'FP4 支持状态', v: '无原生 FP4 (专注 FP8 / BF16 精度)' }
    ],
    desc: 'Google TPU 坚持只公布 100% 稠密（Dense）算力，不依赖 2:4 结构化权重稀疏翻倍数字。4,614 TFLOPS FP8 是脉动阵列（MXU）在真实密集矩阵乘法中实打实的峰值吞吐！'
  },
  iw_sparse_cores: {
    category: '4× SPARSECURES · MOE & EMBEDDING ENGINE',
    title: '4× SparseCore 专用稀疏与嵌入加速核',
    subtitle: '独立于 TensorCore！专攻超大型嵌入表、推荐排序与 MoE 动态路由',
    specs: [
      { k: 'SparseCore 数量', v: '4× / 芯片 (每芯粒 2 个 SC)' },
      { k: '架构分工', v: '卸载不规则散列访存，不占用 MXU 算力' },
      { k: '核心适用负载', v: 'MoE 专家路由、广告/搜索超大嵌入表' },
      { k: '与 2:4 稀疏区别', v: '是真实独立硬件协处理器，非 FLOPS 注水' }
    ],
    desc: '注意区分！Ironwood 的 4 个 SparseCore 并不是用来给 FLOPS 乘 2 的营销稀疏，而是 Google 专为极度不规则、细粒度访存负载（如超大推荐嵌入表查询、MoE Token 分发与排序）打造的独立硬件加速器！'
  },
  iw_hbm3e: {
    category: '8× HBM3e STACKS · 192 GiB @ 7,380 GB/s',
    title: '8 堆栈 HBM3e 高带宽显存阵',
    subtitle: '单芯 192 GiB (~206.2 GB) @ 7,380 GB/s (7.38 TB/s) · 推理内存墙克星',
    specs: [
      { k: '单芯容量 (二进制)', v: '192 GiB (约 206.158 GB 十进制)' },
      { k: '单芯官方带宽', v: '7,380 GB/s (7.38 TB/s)' },
      { k: '物理堆叠配置', v: '8× HBM3e 堆栈环绕双计算芯粒' },
      { k: '单柜 / Pod 汇总', v: '12 TiB (472.3 TB/s) / 1,728 TiB (68.01 PB/s)' }
    ],
    desc: '大语言模型自回归推理（Decode）高度受限于显存带宽与容量。TPU7x 一举将单芯显存推升至 192 GiB HBM3e 与 7,380 GB/s，使单座 64 芯机柜即拥有 12 TiB HBM3e，整套 9,216 芯 Pod 更汇聚 1,728 TiB (标称 1.77 PB) 与 68.01 PB/s！'
  },
  iw_ici_serdes: {
    category: '6-AXIS ICI SERDES · 1,200 GB/s BI',
    title: '6 向 ICI 高速 SerDes & 双芯粒基板',
    subtitle: '±X / ±Y / ±Z 6 路双向通道 · 600 GB/s 单向 / 1,200 GB/s 双向',
    specs: [
      { k: '通道方向', v: '6× 双向 ICI (±X, ±Y, ±Z 轴)' },
      { k: '单芯聚合带宽', v: '600单 / 1,200双 GB/s (1.2 TB/s)' },
      { k: '芯粒间互连', v: '高密封装桥接互联 2 颗计算芯粒' },
      { k: '扩展能力', v: '直连 64 芯魔方并经 OCS 延展至 9,216 芯' }
    ],
    desc: '双计算芯粒通过高密度互连桥合二为一，外围集成 6 个方向的超低延迟 ICI SerDes PHY，让单颗 TPU7x 无需外部交换机即可原生嵌入 3D 环面超算拓扑。'
  }
};

export const IRONWOOD_GUIDES = {
  torus_cube_overview: {
    plain: '英伟达喜欢把 72 张卡全部连到机柜中间的「大交换机」上；而 Google 的 TPU v7 Ironwood 走了一条截然不同的天才路线——把 64 颗芯片排成一个 4×4×4 的「3D 立体魔方」！每颗芯片直接拉线连向前后左右上下 6 个邻居，边上的芯片首尾回绕相接，零电交换机直接跑出 76.8 TB/s 互联带宽！',
    flow: [{ t: '4×4×4 立体魔方 (64芯)', c: '#4285f4' }, { t: '6向 ICI 76.8 TB/s 双', c: '#06b6d4' }, { t: '12 TiB HBM3e (472.3 TB/s)', c: '#60a5fa' }, { t: 'OCS 拼接 9,216 芯', c: '#f59e0b' }],
    deep: '单柜 64 颗 TPU7x（16 主机 × 4 芯）提供 295.3 PF FP8 / 147.6 PF BF16 100% 稠密算力、12 TiB HBM3e（472.32 TB/s）与 38.4单/76.8双 TB/s ICI 带宽；全液冷架构按整 Pod 近 10 MW 均摊约 69.4 kW/柜（峰值 High TDP 按 100+ kW 级配电）。'
  },
  ocs_pod_overview: {
    plain: '一座 64 芯魔方柜不够用？Google 在机房上方架了一排神奇的「光学镜子交换机（OCS）」：144 座魔方柜的光纤射进去，微小镜片一偏转，激光直接反射进另一座机柜！不转电、不耗大电，硬生生把 9,216 颗 TPU 拼成一台 42.523 EF 的超级大脑，功耗还压在近 10 MW！',
    flow: [{ t: '144座 64芯魔方柜', c: '#4285f4' }, { t: 'MEMS 微镜全光 OCS', c: '#f59e0b' }, { t: '11.06 PB/s 双向 ICI', c: '#06b6d4' }, { t: '42.523 EF · 近10 MW', c: '#38bdf8' }],
    deep: '9,216 颗 TPU7x 聚合 42.523 EF FP8 稠密算力、21.261 EF BF16 稠密算力、1,728 TiB = 1.6875 PiB HBM3e（Google 标称 1.77 PB，严格十进制 1.90 PB，带宽 68.01 PB/s）与 5.53单 / 11.06双 PB/s ICI，以及 921.6 Tb/s 单向 DCN。'
  },
  tpu_board_overview: {
    plain: '从 64 芯魔方柜里抽出一层主板，你会看到 4 颗铁木 TPU 并排躺着，头顶扣着沉甸甸的铜制微通道水冷板——16 块这样的 4 芯托盘上下摞在一起，通过高速 ICI 连接器直接织成一个 4×4×4 的立体算力立方体！',
    flow: [{ t: '4× TPU7x 双芯粒', c: '#4285f4' }, { t: '直触微通道液冷板', c: '#0ea5e9' }, { t: '6向 ICI 盲插织网', c: '#06b6d4' }, { t: '2 NUMA + 400G DCN', c: '#f59e0b' }],
    deep: '每台定制主机包含 2 个 NUMA 节点与 2 张网卡（单芯 100 Gb/s 单向 / 200 Gb/s 双向 DCN = 400 Gb/s/主机），托盘聚合 18.456 PF FP8 稠密算力与 768 GiB HBM3e（29.52 TB/s）。'
  },
  chiplet_die_overview: {
    plain: '把一颗 Ironwood TPU7x 拆开看清五脏六腑：里面是「双芯粒」结构，藏着 2 个干矩阵重活的超大 TensorCore（4,614 TF FP8 零水分），外加 4 个专门处理稀疏查表和 MoE 路由的 SparseCore，左右紧紧围着 8 堆总共 192 GiB 的极速 HBM3e 显存！',
    flow: [{ t: '2× TensorCore (4,614 TF FP8)', c: '#4285f4' }, { t: '4× SparseCore (MoE/嵌入)', c: '#f59e0b' }, { t: '8× HBM3e (192 GiB · 7,380 GB/s)', c: '#06b6d4' }],
    deep: '官方 TPU7x 文档明确列出 7,380 GB/s HBM3e、4,614 TFLOPS FP8 / 2,307 TFLOPS BF16 纯稠密（无原生 FP4）、600单/1,200双 GB/s ICI 与 100单/200双 Gb/s DCN；制程工艺与单芯 TDP 官方未披露。'
  },
  iw_torus_nodes: {
    plain: '64 颗芯片像魔方一样排成 4 排 × 4 列 × 4 层，相邻芯片直接拉短线握手，信号跑得极快还省掉昂贵的机柜内交换芯片！',
    flow: [{ t: '4×4×4 = 64 芯片', c: '#4285f4' }, { t: '295.3 PF FP8 稠密', c: '#60a5fa' }, { t: '12 TiB HBM3e', c: '#06b6d4' }],
    deep: '每颗芯片在 X/Y/Z 三个维度上各连接 2 个最近邻节点，形成高对称性、低直径的 3D 环面通信网络。'
  },
  iw_ici_3d: {
    plain: 'ICI 就是 TPU 家族专属的「六向立体高速公路」，每颗芯片往上下左右前后同时飙车，双向总速高达 1,200 GB/s！',
    flow: [{ t: '±X / ±Y / ±Z 6 轴', c: '#06b6d4' }, { t: '600单 / 1,200双 GB/s', c: '#4285f4' }, { t: '单柜 76.8 TB/s 双向', c: '#f59e0b' }],
    deep: '3D Torus 结合 XLA 编译器的静态通信编排，可将大模型 All-Reduce 拆解到 3 条正交环路并行传输，几乎打满链路带宽。'
  },
  iw_torus_wrap: {
    plain: '立方体最边上的芯片并不孤单：它们绕一个大弯直接连到对面边界的芯片，把立方体拧成一个没有尽头的「甜甜圈环面」，或者经光纤连进高空 OCS 镜子阵列去拼更大的魔方！',
    flow: [{ t: '立方体边界光口', c: '#f59e0b' }, { t: '首尾回绕闭环', c: '#06b6d4' }, { t: '接入 OCS 拼 144 柜', c: '#4285f4' }],
    deep: '首尾回绕将 4×4×4 网格的最大跳数减半；跨柜时通过 OCS 物理光路重构，可在不同尺寸切片间动态拼接大环面。'
  },
  iw_liquid_rack: {
    plain: '全液冷机柜把 16 块 4 芯主板紧贴着叠在一起，既能稳压高发热密度，又能把 3D 魔方之间的高速走线缩到最短！',
    flow: [{ t: '16 主机 × 4 芯', c: '#4285f4' }, { t: '100% 液冷紧凑堆叠', c: '#0ea5e9' }, { t: '均值 ~69.4 kW / 峰值 >100 kW', c: '#f59e0b' }],
    deep: '全液冷架构消除托盘风扇与高大散热鳍片，让单机柜在标准机房占地内容纳 64 颗双芯粒 TPU7x。'
  },
  iw_cdu_power: {
    plain: '想象给 9,216 颗超级芯片装了一个「15 毫秒极速电表限流阀」：平时稳态省电，推理突然飙高峰时瞬间冲刺 High TDP，但整体绝不超近 10 MW 机房红线！',
    flow: [{ t: 'Baseline (>1s) 稳态', c: '#0ea5e9' }, { t: 'High TDP (~100ms) 冲刺', c: '#f59e0b' }, { t: '<15 ms 动态封顶', c: '#4285f4' }],
    deep: 'Google 在 Hot Chips 披露了 SoC 与机柜两级联动 Automated Power Capping（<15 ms SLO），大幅提升数据中心电力配额的实际算力装机密度。'
  },
  iw_ocs_mems: {
    plain: '普通交换机要把光变成电、看清地址、再变回光，又慢又费电；Google 的 OCS 里面全是微型小镜子，直接把激光弹射到目标光纤，几乎零延迟零大电耗！',
    flow: [{ t: '输入光纤激光', c: '#06b6d4' }, { t: 'MEMS 微镜角度偏转', c: '#f59e0b' }, { t: '零光电直通目标柜', c: '#4285f4' }],
    deep: '全光电路交换机（OCS）支持任意拓扑形状（如 4×4×8、8×8×16 等）动态编排，并能在硬件维护或故障发生时实现物理光路级自愈绕障。'
  },
  iw_pod_ici: {
    plain: '144 座魔方柜之间拉满成千上万根光纤，由 OCS 实时调度，把 9,216 颗芯片拧成高达 11.06 PB/s 的超级高速网！',
    flow: [{ t: '9,216 × 1,200 GB/s', c: '#06b6d4' }, { t: '5.53单 / 11.06双 PB/s', c: '#4285f4' }],
    deep: '无需昂贵的电交换机 Spine-Leaf 树形收敛，ICI+OCS 在近万卡规模维持极低端到端通信成本与功耗比。'
  },
  iw_pod_racks: {
    plain: '144 座 64 芯魔方柜摆成一个巨型算力军团，合起来拥有 42.523 EF 纯稠密 FP8 算力和 1,728 TiB (标称 1.77 PB) 显存，足以实时驱动全人类级别的 Gemini 推理服务！',
    flow: [{ t: '144 柜 = 9,216 芯', c: '#4285f4' }, { t: '42.523 EF FP8 稠密', c: '#60a5fa' }, { t: '1,728 TiB · 68.01 PB/s', c: '#06b6d4' }],
    deep: '注意二进制与十进制口径：9,216 × 192 GiB = 1,728 TiB = 1.6875 PiB（严格十进制 1.90 PB），Google 官方宣传值取 9,216 × 192 ÷ 10⁶ ≈ 1.77 PB。'
  },
  iw_dcn_scaleout: {
    plain: '如果把 ICI 比作超算内部的高铁网，那 DCN 就是通向外部世界的货运干线——专门负责喂训练数据、存模型权重，以及把多座 9,216 芯 Pod 联手成超大规模多切片集群！',
    flow: [{ t: '100单/200双 Gb/s/芯', c: '#38bdf8' }, { t: '6.4 Tb/s/柜', c: '#4285f4' }, { t: '921.6 Tb/s/Pod', c: '#06b6d4' }],
    deep: '单芯 12.5 GB/s 单向 / 25.0 GB/s 双向等效字节吞吐，2,304 台定制主机每台配 2 张网卡提供 400 Gb/s 单向 DCN。'
  },
  iw_tpu_chip: {
    plain: '每块主板稳稳坐着 4 颗铁木双芯粒芯片，4 颗加起来就有 768 GiB HBM3e 和近 18.5 PF 的实打实 FP8 算力！',
    flow: [{ t: '4× TPU7x / 托盘', c: '#4285f4' }, { t: '768 GiB HBM3e', c: '#06b6d4' }, { t: '29.52 TB/s 带宽', c: '#60a5fa' }],
    deep: '每颗 TPU7x 封装双芯粒 + 8× HBM3e，4 芯共用一台 2-NUMA 定制主机。'
  },
  iw_cold_plate: {
    plain: '冷却液通过极细的铜微通道直接贴在芯片头顶带走热量，不留一点风冷大铁块的冗余体积！',
    flow: [{ t: '低温供液 (蓝)', c: '#0ea5e9' }, { t: '微通道铜冷板吸热', c: '#d97742' }, { t: '暖液回流 CDU (红)', c: '#e11d48' }],
    deep: '冷板通过盲插快接头（QD）与机柜垂直分液歧管对接，支持高密度热维护。'
  },
  iw_host_dcn: {
    plain: '每 4 颗 TPU 配一台定制主机，里面分 2 个 NUMA 区照看芯片，外接 2 张高速网卡连入 Google 数据中心主网。',
    flow: [{ t: '2 NUMA 定制主机', c: '#f59e0b' }, { t: '管辖 4× TPU7x', c: '#4285f4' }, { t: '400 Gb/s DCN 出盘', c: '#38bdf8' }],
    deep: '整柜 16 台主机、整 Pod 2,304 台主机，通过轻量级宿主机架构将绝大部分功耗预算留给 TPU7x 硅片。'
  },
  iw_tensor_cores: {
    plain: '两座巨型脉动阵列 TensorCore 就像同步敲鼓的千人矩阵工厂，一拍算出海量 FP8 和 BF16 乘加，而且 Google 拒绝 2:4 稀疏注水，4,614 TFLOPS 每一分都是纯稠密硬算力！',
    flow: [{ t: '2× TensorCore (MXU+VPU)', c: '#4285f4' }, { t: '4,614 TF FP8 稠密', c: '#60a5fa' }, { t: '2,307 TF BF16 稠密', c: '#06b6d4' }],
    deep: 'Ironwood 未引入原生 FP4 硬件管线，而是将晶体管面积集中投向 FP8 推理精度、BF16 训练精度与超大 HBM3e 带宽。'
  },
  iw_sparse_cores: {
    plain: '大模型跑 MoE 混合专家或者搜索推荐时，总要做大量零碎的「翻字典查表」动作。4 颗 SparseCore 就是专门干这脏活累活的独立特种兵，不让大矩阵核心停下来干等！',
    flow: [{ t: '不规则嵌入 / MoE 路由', c: '#f59e0b' }, { t: '4× SparseCore 卸载', c: '#fbbf24' }, { t: 'TensorCore 持续满载', c: '#4285f4' }],
    deep: '相比前代 TPU，Ironwood 单芯片集成 4 个 SparseCore，显著加速超大规模推荐嵌入表查表与 MoE 动态 Token 路由聚合。'
  },
  iw_hbm3e: {
    plain: 'AI 推理最怕「算得飞快、读权重慢如蜗牛」。Ironwood 在双芯粒左右各放 4 栋 HBM3e 显存高楼，总计 192 GiB、每秒狂吞 7,380 GB 数据，瞬间把推理吐字速度拉满！',
    flow: [{ t: '8× HBM3e 堆栈', c: '#06b6d4' }, { t: '192 GiB (~206.2 GB)', c: '#4285f4' }, { t: '7,380 GB/s (7.38 TB/s)', c: '#38bdf8' }],
    deep: '官方 Google Cloud TPU7x 文档精确标定 7,380 GB/s（早期发布博客四舍五入为 7.37–7.4 TB/s）；单柜 64 芯合计 472.32 TB/s，整 Pod 达 68.014 PB/s。'
  },
  iw_ici_serdes: {
    plain: '芯片四周密布着 6 个方向的高速收发器（SerDes），像六条高速匝道把单颗芯片无缝接入 3D 环面超算网络！',
    flow: [{ t: '±X / ±Y / ±Z 6向 PHY', c: '#38bdf8' }, { t: '600单 / 1,200双 GB/s', c: '#06b6d4' }, { t: '直通 3D Torus + OCS', c: '#4285f4' }],
    deep: '高集成度片上 ICI 路由器与低功耗 SerDes 让 TPU7x 摆脱对机柜内外部电交换 ASIC 的依赖。'
  }
};

export const IRONWOOD_BANDWIDTH_LINKS = {
  torus_cube: [
    { group: 'ici', color: '#06b6d4', value: '38.4单 / 76.8双 TB/s', title: '64芯 4×4×4 机柜 3D Torus ICI 聚合', sub: '单芯 600单 / 1,200双 GB/s (±X/±Y/±Z 六向直连)', from: new THREE.Vector3(-0.52, 1.05, 0.52), to: new THREE.Vector3(0.52, 1.05, -0.52), fromOff: new THREE.Vector3(-0.22, 0.1, 0.22), toOff: new THREE.Vector3(0.22, 0.1, -0.22), arcVec: new THREE.Vector3(0, 0.42, 0.25), radius: 0.017 },
    { group: 'ocs', color: '#f59e0b', value: '首尾回绕 → 144柜 OCS', title: '3D 环面边界光口 & OCS 跨柜扩展', sub: '9,216 芯 Pod 汇聚 5.53单 / 11.06双 PB/s 双向 ICI', from: new THREE.Vector3(0.58, 1.65, -0.55), to: new THREE.Vector3(-0.58, 1.65, -0.55), fromOff: new THREE.Vector3(0.25, 0.25, -0.25), toOff: new THREE.Vector3(-0.25, 0.25, -0.25), arcVec: new THREE.Vector3(0, 0.52, -0.45), radius: 0.016 },
    { group: 'hbm', color: '#4285f4', value: '472.3 TB/s 整柜 HBM', title: '64× 192 GiB = 12 TiB HBM3e 显存池', sub: '单芯 7,380 GB/s (7.38 TB/s) · 295.3 PF FP8 稠密', from: new THREE.Vector3(-0.45, 0.65, 0.48), to: new THREE.Vector3(0.45, 0.65, 0.48), fromOff: new THREE.Vector3(-0.18, -0.05, 0.22), toOff: new THREE.Vector3(0.18, -0.05, 0.22), arcVec: new THREE.Vector3(0, 0.24, 0.42), radius: 0.015 },
    { group: 'dcn', color: '#38bdf8', value: '6.4 Tb/s DCN · ~69.4 kW', title: '16 主机 DCN + 100% 液冷 (<15ms 封顶)', sub: '单芯 100单/200双 Gb/s DCN · 峰值 High TDP >100 kW', from: new THREE.Vector3(0.86, 0.35, 0), to: new THREE.Vector3(0.86, 1.95, 0), fromOff: new THREE.Vector3(0.35, 0, 0), toOff: new THREE.Vector3(0.35, 0.15, 0), arcVec: new THREE.Vector3(0.42, 0, 0.18), radius: 0.014 }
  ],
  ocs_pod: [
    { group: 'ocs', color: '#f59e0b', value: '5.53单 / 11.06双 PB/s', title: 'MEMS OCS 全光电路交换 3D Torus', sub: '144 座 4×4×4 机柜动态光学拼装 · 零光电转换', from: new THREE.Vector3(-2.1, 1.55, 0.8), to: new THREE.Vector3(0, 3.25, -0.6), fromOff: new THREE.Vector3(-0.35, 0, 0.2), toOff: new THREE.Vector3(0, 0.45, 0), arcVec: new THREE.Vector3(-0.4, 0.6, 0.3), radius: 0.024 },
    { group: 'ici', color: '#06b6d4', value: '9,216 芯 · 42.523 EF', title: 'SuperPod 100% 稠密 FP8 / 21.261 EF BF16', sub: '单芯 4,614 TF FP8 · 全光直通无电交换机瓶颈', from: new THREE.Vector3(0, 3.25, -0.6), to: new THREE.Vector3(2.1, 1.55, 0.8), fromOff: new THREE.Vector3(0, 0.45, 0), toOff: new THREE.Vector3(0.35, 0, 0.2), arcVec: new THREE.Vector3(0.4, 0.6, 0.3), radius: 0.024 },
    { group: 'hbm', color: '#4285f4', value: '1,728 TiB · 68.01 PB/s', title: 'Pod 统一 HBM3e 池 (标称 1.77 PB)', sub: '1.6875 PiB (1.90 PB 十进制) · 9,216 × 7,380 GB/s', from: new THREE.Vector3(-2.1, 0.85, 1.3), to: new THREE.Vector3(2.1, 0.85, 1.3), fromOff: new THREE.Vector3(-0.35, 0, 0.25), toOff: new THREE.Vector3(0.35, 0, 0.25), arcVec: new THREE.Vector3(0, 0.45, 0.7), radius: 0.020 },
    { group: 'dcn', color: '#38bdf8', value: '921.6 Tb/s DCN · ~10 MW', title: '2,304 主机 DCN 集群主网 & 近 10 MW 供电', sub: '每主机 400 Gb/s DCN · <15 ms 级联功耗封顶', from: new THREE.Vector3(-2.4, 0.28, -1.6), to: new THREE.Vector3(2.4, 0.28, -1.6), fromOff: new THREE.Vector3(-0.2, 0, -0.3), toOff: new THREE.Vector3(0.2, 0, -0.3), arcVec: new THREE.Vector3(0, 0.35, -0.55), radius: 0.018 }
  ],
  tpu_board: [
    { group: 'hbm', color: '#4285f4', value: '768 GiB · 29.52 TB/s', title: '4× Ironwood TPU7x HBM3e 聚合', sub: '单芯 192 GiB @ 7,380 GB/s · 托盘 18.456 PF FP8', from: new THREE.Vector3(-0.42, 0.08, 0.16), to: new THREE.Vector3(0.42, 0.08, 0.16), fromOff: new THREE.Vector3(0, 0.06, 0), toOff: new THREE.Vector3(0, 0.06, 0), arcVec: new THREE.Vector3(0, 0.32, 0.26), radius: 0.015 },
    { group: 'ici', color: '#06b6d4', value: '2.4单 / 4.8双 TB/s', title: '托盘 4芯 ICI 高速互联连座', sub: '每芯 600单 / 1,200双 GB/s 编织 4×4×4 3D Torus', from: new THREE.Vector3(-0.42, 0.08, -0.22), to: new THREE.Vector3(0.42, 0.08, -0.66), fromOff: new THREE.Vector3(0, 0.06, 0), toOff: new THREE.Vector3(0, 0.06, -0.25), arcVec: new THREE.Vector3(0, 0.34, -0.18), radius: 0.015 },
    { group: 'dcn', color: '#f59e0b', value: '400 Gb/s DCN / 主机', title: '2 NUMA 定制主机 + 2× DCN 网卡', sub: '单芯 100单 / 200双 Gb/s (12.5 / 25 GB/s)', from: new THREE.Vector3(0, 0.12, 0.45), to: new THREE.Vector3(0, 0.12, 0.78), fromOff: new THREE.Vector3(0, 0.08, 0.15), toOff: new THREE.Vector3(0, 0.08, 0.32), arcVec: new THREE.Vector3(0.28, 0.26, 0), radius: 0.014 }
  ],
  chiplet_die: [
    { group: 'hbm', color: '#06b6d4', value: '7,380 GB/s (7.38 TB/s)', title: '8× HBM3e 堆栈 (192 GiB) → 双计算芯粒', sub: '~206.2 GB 十进制 · 超高显存带宽喂饱推理 Decode', from: new THREE.Vector3(-0.62, 0.26, 0), to: new THREE.Vector3(-0.18, 0.26, 0), fromOff: new THREE.Vector3(-0.26, 0.18, 0), toOff: new THREE.Vector3(-0.08, 0.28, 0), arcVec: new THREE.Vector3(0, 0.30, 0.18), radius: 0.015 },
    { group: 'ici', color: '#4285f4', value: '4,614 TF FP8 (100% 稠密)', title: '2× TensorCore + 4× SparseCore 双芯粒桥接', sub: '2,307 TF BF16 · 无原生 FP4 · SparseCore 专攻 MoE/嵌入', from: new THREE.Vector3(-0.24, 0.28, 0), to: new THREE.Vector3(0.24, 0.28, 0), fromOff: new THREE.Vector3(-0.08, 0.28, 0), toOff: new THREE.Vector3(0.08, 0.28, 0), arcVec: new THREE.Vector3(0, 0.36, -0.18), radius: 0.016 },
    { group: 'ocs', color: '#f59e0b', value: '600单 / 1,200双 GB/s', title: '6 轴 ICI SerDes (±X / ±Y / ±Z)', sub: '直连 4×4×4 机柜魔方并经 OCS 拼装 9,216 芯 Pod', from: new THREE.Vector3(0.24, 0.24, 0.56), to: new THREE.Vector3(0.68, 0.16, 0.72), fromOff: new THREE.Vector3(0.08, 0.22, 0.12), toOff: new THREE.Vector3(0.25, -0.08, 0.26), arcVec: new THREE.Vector3(0.18, 0.26, 0.12), radius: 0.015 }
  ]
};

export const IRONWOOD_ROADMAP = [
  { step: '01', level: '核心拓扑', levelColor: '#4285f4', title: '看懂 64 芯 4×4×4 3D 环面魔方液冷机柜', summary: '不靠机柜内电交换机！64 颗 Ironwood TPU7x 排成 4×4×4 立体网格，靠 ±X/±Y/±Z 六向 ICI 铜光直连与首尾回绕，单柜释放 295.3 PF FP8 稠密算力与 12 TiB HBM3e。', keyFacts: ['64× TPU7x (4×4×4)', '295.3 PF FP8 稠密', '76.8 TB/s 双向 ICI'], jumpLabel: '▶ 透视 64芯 3D 环面魔方 + 带宽图谱', jumpAction: { mode: 'torus_cube', explode: 0.52, bandwidth: true } },
  { step: '02', level: '超级集群', levelColor: '#f59e0b', title: '震撼直击：9,216 芯 SuperPod + MEMS 全光 OCS', summary: '144 座 4×4×4 魔方柜通过高空 MEMS 微镜阵列全光电路交换机无缝合体：42.523 EF FP8 稠密、1,728 TiB (标称 1.77 PB) HBM3e、11.06 PB/s 双向 ICI，整套功耗压在近 10 MW！', keyFacts: ['144 柜 = 9,216 芯', '42.523 EF FP8 · 68.01 PB/s', '近 10 MW 官方功耗'], jumpLabel: '▶ 切换 9,216芯 OCS 全光 SuperPod', jumpAction: { mode: 'ocs_pod', explode: 0.35, bandwidth: true } },
  { step: '03', level: '托盘硬件', levelColor: '#06b6d4', title: '抽出 4 芯液冷计算托盘：冷板、主机与 DCN', summary: '每座机柜内置 16 块 4 芯液冷托盘：掀开全铜微通道液冷冷板，看清 4× TPU7x、2 个 NUMA 主机节点、高密 ICI 盲插连座与每主机 400 Gb/s DCN 网卡。', keyFacts: ['16 主机 × 4 芯/柜', '100% 直触液冷板', '100单/200双 Gb/s DCN'], jumpLabel: '▶ 展开 4芯液冷托盘爆炸图', jumpAction: { mode: 'tpu_board', explode: 0.78, bandwidth: true } },
  { step: '04', level: '硅片揭秘', levelColor: '#38bdf8', title: '解剖双芯粒封装：2× TensorCore + 4× SparseCore + 8× HBM3e', summary: '深入一颗 TPU7x 硅片封装：为什么 Google 坚持 100% 稠密（4,614 TF FP8 / 2,307 TF BF16、无原生 FP4），又为何单独塞进 4 个 SparseCore 与 8 堆 192 GiB (7,380 GB/s) HBM3e？', keyFacts: ['4,614 TF FP8 纯稠密', '4× SparseCore (MoE/嵌入)', '192 GiB @ 7,380 GB/s'], jumpLabel: '▶ 解剖 Ironwood 双芯粒封装', jumpAction: { mode: 'chiplet_die', explode: 0.85, bandwidth: true } }
];

// Map interactive partIds directly to their subpart specs & guides so right-panel subpart buttons resolve accurately
const PART_TO_SPEC = {
  torus_lattice: 'iw_torus_nodes',
  torus_ici_axes: 'iw_ici_3d',
  torus_wrap_arcs: 'iw_torus_wrap',
  torus_rack_frame: 'iw_liquid_rack',
  torus_cdu_manifolds: 'iw_cdu_power',
  pod_ocs_towers: 'iw_ocs_mems',
  pod_optical_fibers: 'iw_pod_ici',
  pod_cube_racks: 'iw_pod_racks',
  pod_dcn_backbone: 'iw_dcn_scaleout',
  tray_tpu_packages: 'iw_tpu_chip',
  tray_cold_plates: 'iw_cold_plate',
  tray_ici_connectors: 'iw_ici_3d',
  tray_host_dcn: 'iw_host_dcn',
  die_tensor_cores: 'iw_tensor_cores',
  die_sparse_cores: 'iw_sparse_cores',
  die_hbm3e_stacks: 'iw_hbm3e',
  die_ici_serdes: 'iw_ici_serdes',
  die_lid_coldplate: 'iw_cold_plate'
};
for (const [partId, specKey] of Object.entries(PART_TO_SPEC)) {
  if (IRONWOOD_SUBPARTS[specKey]) IRONWOOD_SUBPARTS[partId] = IRONWOOD_SUBPARTS[specKey];
  if (IRONWOOD_GUIDES[specKey]) IRONWOOD_GUIDES[partId] = IRONWOOD_GUIDES[specKey];
}
