import * as THREE from 'three';

// 100% Verified Technical Dataset for Cerebras CS-3 / Wafer-Scale Engine 3 (WSE-3)
// Sole numerical source of truth: data/hardware-new5-verified.json (cerebras-cs3)
// - Silicon: Monolithic 300mm wafer cut -> 46,225 mm² (21.5 × 21.5 cm / 215 × 215 mm), TSMC 5nm
// - Transistors & Cores: 4.0 trillion transistors, 900,000 SLAC AI cores (8-wide FP16 vector FMA, native zero-skipping unstructured sparsity)
// - Compute: 125 PFLOPS sparse FP16 (dense: 官方未披露，行业按 1:8–1:10 稀疏比估算约 12.5–15.6 PF)
// - On-Chip Memory: 44 GB uniform on-wafer SRAM @ 21 PB/s (Petabytes/s! Zero off-chip HBM on wafer!)
// - On-Wafer 2D Mesh Fabric: 214 Pb/s = 26.75 PB/s (STRICT distinction: Petabits/s vs Petabytes/s)
// - External Weight Storage: MemoryX 4 TB – 1,200 TB (1.2 PB), supporting up to 24T-param models unsharded
// - Scale-Out I/O: 12× 100GbE per CS-3 -> 1.2 Tb/s uni / 2.4 Tb/s bi (150 GB/s uni / 300 GB/s bi)
// - SwarmX Cluster: scales up to 2,048 CS-3 systems = 256 EFLOPS sparse (0.256 ZFLOPS), 90.112 TB SRAM @ 43.008 EB/s, 47.104 MW @ 23 kW/sys
// - System Form Factor & Power: 15U official (15U–16U chassis), internal closed-loop liquid cooling, 23 kW rated (23–27 kW operational range)

export const CEREBRAS_HIERARCHY = {
  wafer_hero: [
    { id: 'wse_coldplate', specKey: 'wse_coldplate', name: '微通道直触液冷板 & 分水歧管', uRange: '23 kW 解热', color: '#38bdf8', short: '覆盖整片 215×215 mm 晶圆表面的精密微流道液冷板' },
    { id: 'wse_silicon', specKey: 'wse_silicon', targetMode: 'scale_compare', name: 'WSE-3 单体巨型硅片 (46,225 mm²)', uRange: 'TSMC 5nm', color: '#f59e0b', short: '4 万亿晶体管 · 90 万 SLAC 核 · 44 GB SRAM @ 21 PB/s' },
    { id: 'wse_mesh_layer', specKey: 'wse_mesh_layer', name: '片上 2D Mesh 硅光刻无缝互连网格', uRange: '214 Pb/s', color: '#a855f7', short: '214 Pb/s (= 26.75 PB/s) 零跨片跳出 · 全片 1 跳邻居通信' },
    { id: 'wse_elastomer', specKey: 'wse_elastomer', name: '柔性弹性体互连垫层 (CTE 缓冲)', uRange: '热胀吸收', color: '#fbbf24', short: '解决 21.5 cm 巨型硅片与 PCB 热膨胀系数失配的核心专利' },
    { id: 'wse_pcb_vrm', specKey: 'wse_pcb_vrm', targetMode: 'cs3_chassis', name: '多层级垂直供电 PCB & 高流 VRM 背板', uRange: '垂直送电', color: '#e69262', short: '垂直贯穿晶圆背面均匀灌入 23 kW 电流，突破边缘供电墙' }
  ],
  scale_compare: [
    { id: 'cmp_wse3_wafer', specKey: 'wse_silicon', targetMode: 'wafer_hero', name: '1× Cerebras WSE-3 (46,225 mm²)', uRange: '56.8× 面积', color: '#f59e0b', short: '215×215 mm 整片 300mm 晶圆裁切 · 44 GB 片上 SRAM @ 21 PB/s' },
    { id: 'cmp_grid_ghost', specKey: 'cmp_reticle_math', name: '56.8× 标准光罩网格透视投影', uRange: '≈ 56.8 颗 GPU', color: '#a855f7', short: '直观数清：1 片 WSE-3 物理面积相当于 56.8 颗光罩极限 GPU!' },
    { id: 'cmp_reticle_gpu', specKey: 'cmp_reticle_gpu', name: '1× 标准光罩极限 GPU (~814 mm²)', uRange: '1× 基准', color: '#38bdf8', short: '~28.5×28.5 mm 单光罩硅片 + 外部 HBM 封装，受限于封装走线墙' }
  ],
  cs3_chassis: [
    { id: 'cs3_shell', specKey: 'cs3_shell', name: '15U (15U–16U) 曜石黑闭环液冷机箱', uRange: '15U 标准柜', color: '#f59e0b', short: '内置闭环液冷，直接插进标准数据中心机柜，额定 23 kW' },
    { id: 'cs3_engine_chamber', specKey: 'wse_silicon', targetMode: 'wafer_hero', name: '垂直 WSE-3 晶圆引擎核心舱', uRange: '1× WSE-3', color: '#fbbf24', short: '垂直悬置的 46,225 mm² 晶圆堆栈 + 精密压合液冷舱' },
    { id: 'cs3_heat_exchanger', specKey: 'cs3_cooling', name: '内置闭环液冷热交换器 & 双泵管路', uRange: '水-水闭环', color: '#38bdf8', short: '内部去离子水闭环直冷晶圆，经热交换器对接机房冷却水' },
    { id: 'cs3_io_bank', specKey: 'cs3_io_bank', targetMode: 'weight_streaming', name: '12× 100GbE Scale-Out 高速 I/O 模组', uRange: '1.2/2.4 Tb/s', color: '#a855f7', short: '单向 1.2 Tb/s (150 GB/s) / 双向 2.4 Tb/s (300 GB/s) 接入 SwarmX' },
    { id: 'cs3_power_rails', specKey: 'cs3_power_rails', name: '双路冗余高密度电源轨 & 23 kW 供电框', uRange: '23–27 kW', color: '#e69262', short: '额定 23 kW (23–27 kW 区间) 为垂直 VRM 背板提供高稳低压直流' }
  ],
  weight_streaming: [
    { id: 'ws_memoryx', specKey: 'ws_memoryx', name: 'MemoryX 外部权重存储集群', uRange: '4 TB – 1.2 PB', color: '#a855f7', short: '存算彻底解耦！支持高达 24 万亿参数模型免切分原生存放' },
    { id: 'ws_swarmx', specKey: 'ws_swarmx', name: 'SwarmX 权重广播与梯度归约网络', uRange: '最多 2,048 台', color: '#f59e0b', short: '将权重流广播至多台 CS-3 并无阻塞归约梯度，线性扩至 256 EF' },
    { id: 'ws_cs3_array', specKey: 'ws_cs3_array', targetMode: 'cs3_chassis', name: 'CS-3 晶圆计算引擎阵列 (最高 2,048 台)', uRange: '256 EF 稀疏', color: '#fbbf24', short: '每台 125 PF 稀疏 FP16 · 满配 2,048 台汇聚 90.1 TB SRAM @ 43 EB/s' }
  ]
};

export const CEREBRAS_SPECS = {
  wafer_hero_overview: {
    category: 'MONOLITHIC 300MM WAFER-SCALE ENGINE',
    title: 'Cerebras WSE-3 晶圆级引擎',
    subtitle: '46,225 mm² (215×215 mm) · TSMC 5nm · 4 万亿晶体管 · 900,000 SLAC 核心',
    specs: [
      { k: '单体硅片面积', v: '46,225 mm² (21.5×21.5 cm)' },
      { k: '工艺与晶体管', v: 'TSMC 5nm · 4 万亿晶体管' },
      { k: 'AI 核心数量', v: '900,000 SLAC 稀疏线性核' },
      { k: 'FP16 稀疏算力', v: '125 PFLOPS (原生非结构化稀疏)' },
      { k: 'FP16 稠密算力', v: '官方未披露 (估 ~12.5–15.6 PF)' },
      { k: '片上 SRAM 带宽', v: '44 GB SRAM @ 21 PB/s (零 HBM)' }
    ],
    desc: 'WSE-3 颠覆了半个世纪以来「把晶圆切成几百颗小芯片再靠封装与光模块费力连回去」的传统范式：它直接从一整片 300mm 台积电 5nm 晶圆上裁切出 215×215 mm（46,225 mm²）的完整单体巨无霸芯片，把 90 万个 SLAC 核心与 44 GB 片上统一 SRAM 焊死在同一块硅片上，释放惊人的 21 PB/s 片上内存带宽与 214 Pb/s (= 26.75 PB/s) 片上网格互连带宽！',
    actionLabel: '⚖ 对比 56.8× 硅片尺比 (vs 光罩极限 GPU)',
    actionMode: 'scale_compare',
    subparts: [
      { id: 'wse_coldplate', name: '微通道直触液冷板', detail: '覆盖 215×215 mm 全硅面，高效带走 23 kW 热量' },
      { id: 'wse_silicon', name: 'WSE-3 单体巨型硅片 (46,225 mm²)', detail: '4 万亿晶体管 · 90 万核心 · 44 GB SRAM @ 21 PB/s', mode: 'scale_compare' },
      { id: 'wse_mesh_layer', name: '片上 2D Mesh 网格互连', detail: '214 Pb/s (= 26.75 PB/s) 全片光刻直连' },
      { id: 'wse_elastomer', name: '柔性弹性体互连垫层', detail: '吸收 21.5 cm 硅片与 PCB 间的热胀冷缩应力' },
      { id: 'wse_pcb_vrm', name: '垂直供电 PCB & 高流 VRM 背板', detail: '垂直穿面均匀送电，攻克晶圆级供电瓶颈', mode: 'cs3_chassis' }
    ]
  },
  scale_compare_overview: {
    category: 'TRUE-TO-SCALE SILICON SHOCK VIEW · 56.8×',
    title: '硅片物理尺比震撼对比 (1:1 真实面积比例)',
    subtitle: '1× WSE-3 (46,225 mm²) vs 1× 标准光罩极限 GPU (~814 mm²) — 整整 56.8 倍巨差！',
    specs: [
      { k: 'WSE-3 物理面积', v: '46,225 mm² (215×215 mm)' },
      { k: '标准光罩极限 GPU', v: '~814 mm² (~28.5×28.5 mm)' },
      { k: '面积倍数差距', v: '56.8× (单边长 7.54×!)' },
      { k: 'WSE-3 片上内存', v: '44 GB SRAM @ 21 PB/s' },
      { k: '典型 HBM4 GPU', v: '~22–23.3 TB/s (片外 HBM)' },
      { k: '片上带宽量级差', v: '~900× – 950× 带宽鸿沟!' }
    ],
    desc: '光刻机单次曝光（Reticle Limit）上限约为 ~814–858 mm²，传统 GPU 只能在这邮票大小的面积里放几十 MB SRAM，被迫把显存搬到片外 HBM 堆栈（即便最新 HBM4 单卡也仅 22–23.3 TB/s）。Cerebras 通过跨光罩无缝缝合技术把一整片 300mm 晶圆连成 46,225 mm² 单芯片，片上直接铺开 44 GB 极速 SRAM，换来 21 PB/s 的物理带宽奇迹——这正是 Cerebras 单流推理速度突破数千 tokens/s 的底层物理根源！',
    actionLabel: '▤ 查看 15U CS-3 闭环液冷整机',
    actionMode: 'cs3_chassis',
    subparts: [
      { id: 'cmp_wse3_wafer', name: '1× Cerebras WSE-3 (46,225 mm²)', detail: '215×215 mm · 4T 晶体管 · 21 PB/s 片上 SRAM' },
      { id: 'cmp_grid_ghost', name: '56.8× 光罩网格透视对照', detail: '悬浮于 WSE-3 上方，直观数出 56.8 颗 GPU 面积' },
      { id: 'cmp_reticle_gpu', name: '1× 标准光罩极限 GPU (~814 mm²)', detail: '传统单光罩面积极限，依赖片外 HBM 堆栈' }
    ]
  },
  cs3_chassis_overview: {
    category: '15U CLOSED-LOOP LIQUID-COOLED SYSTEM',
    title: 'Cerebras CS-3 15U 液冷整机系统',
    subtitle: '15U (常称 15U–16U) 标准机柜部署 · 内置闭环液冷 · 额定 23 kW (23–27 kW)',
    specs: [
      { k: '物理机箱高度', v: '15U 官方 (含余量 15U–16U)' },
      { k: '额定整机功耗', v: '23 kW (运行区间 23–27 kW)' },
      { k: '内置散热系统', v: '闭环直触液冷 + 内部热交换器' },
      { k: '搭载晶圆引擎', v: '1× WSE-3 (垂直悬置核心舱)' },
      { k: '外部 Scale-Out I/O', v: '12× 100GbE (1.2单 / 2.4双 Tb/s)' },
      { k: '等效字节 I/O', v: '150 GB/s 单向 / 300 GB/s 双向' }
    ],
    desc: '把一片 4 万亿晶体管、功耗 23 kW 的 300mm 晶圆安全装进标准数据中心机柜，是一场机械、热力学与电力工程的极致艺术。CS-3 采用 15U（含安装余量常称 15U–16U）模块化机箱：内部集成垂直 WSE-3 引擎舱、闭环去离子水冷循环与水-水热交换器、双路冗余高密度电源轨，以及 12 路 100GbE 高速 I/O（1.2 Tb/s 单向 / 2.4 Tb/s 双向）直连外部 SwarmX 集群网络。',
    actionLabel: '⚡ 展开 Weight-Streaming 权重流集群',
    actionMode: 'weight_streaming',
    subparts: [
      { id: 'cs3_shell', name: '15U (15U–16U) 曜石黑机箱外壳', detail: '标准机柜安装 · 开启 X-Ray 透视内部液冷舱' },
      { id: 'cs3_engine_chamber', name: '垂直 WSE-3 晶圆引擎核心舱', detail: '46,225 mm² 巨型硅片垂直压合于微通道冷板' },
      { id: 'cs3_heat_exchanger', name: '内置闭环液冷热交换器 & 泵组', detail: '密闭水路带走 23 kW 热量并对接机房冷却水' },
      { id: 'cs3_io_bank', name: '12× 100GbE 高速 I/O 模组', detail: '1.2 Tb/s 单向 / 2.4 Tb/s 双向 (150/300 GB/s)' },
      { id: 'cs3_power_rails', name: '双路冗余 23 kW 高密度电源轨', detail: '23 kW 额定 (23–27 kW 区间) 支撑垂直供电堆栈' }
    ]
  },
  weight_streaming_overview: {
    category: 'WEIGHT-STREAMING CLUSTER · UP TO 2,048 CS-3',
    title: 'MemoryX + SwarmX + CS-3 权重流集群架构',
    subtitle: '存算解耦：MemoryX (4 TB – 1.2 PB) 容纳最高 24T 参数 → SwarmX 广播至最多 2,048 台 CS-3 (256 EF)',
    specs: [
      { k: 'MemoryX 外部权重库', v: '4 TB – 1,200 TB (1.2 PB)' },
      { k: '最大单模型规模', v: '最高 24 万亿参数 (免切分!)' },
      { k: '最大集群扩展规模', v: '2,048 台 CS-3 (SwarmX 互联)' },
      { k: '满配集群稀疏算力', v: '256 EFLOPS (0.256 ZFLOPS)' },
      { k: '满配片上 SRAM 总量', v: '90.112 TB (~90.1 TB @ 43 EB/s)' },
      { k: '满配估算总功耗', v: '47.104 MW (按 23 kW/台计)' }
    ],
    desc: '既然 WSE-3 片上只有 44 GB SRAM，怎么训练和运行几千亿甚至 24 万亿参数的大模型？Cerebras 的答案是革命性的「Weight Streaming（权重流）」存算解耦架构：全部模型权重与优化器状态存放在外部 MemoryX 服务器（4 TB – 1.2 PB）中，计算时逐层通过 SwarmX 广播到 CS-3 晶圆上，与驻留在片上 44 GB 极速 SRAM 里的激活值相乘后立刻回传梯度！开发者彻底告别复杂的 3D 模型并行切分（TP/PP/EP），像写单卡代码一样驱动 2,048 台 CS-3 集群。',
    actionLabel: '❖ 返回 WSE-3 单体晶圆爆炸图',
    actionMode: 'wafer_hero',
    subparts: [
      { id: 'ws_memoryx', name: 'MemoryX 外部权重存储集群', detail: '4 TB – 1,200 TB (1.2 PB) · 支持最高 24T 参数' },
      { id: 'ws_swarmx', name: 'SwarmX 权重广播 & 梯度归约网络', detail: '无阻塞 1→N 广播与 N→1 归约，线性扩至 2,048 台' },
      { id: 'ws_cs3_array', name: 'CS-3 晶圆计算引擎集群', detail: '单台 125 PF 稀疏 · 2,048 台满配 256 EFLOPS' }
    ]
  }
};

export const CEREBRAS_SUBPARTS = {
  wse_coldplate: {
    category: 'MICRO-CHANNEL WAFER COLD PLATE',
    title: 'WSE-3 全幅面微通道液冷板',
    subtitle: '215×215 mm 均匀温控 · 精密微米级水道压制 23 kW 热流密度',
    specs: [
      { k: '冷板覆盖面积', v: '全幅覆盖 46,225 mm² 晶圆' },
      { k: '稳态解热能力', v: '23 kW 额定 (23–27 kW 区间)' },
      { k: '冷却循环架构', v: '机箱内置闭环去离子水直触液冷' },
      { k: '热设计目标', v: '极低全片温差，避免巨型硅片翘曲' }
    ],
    desc: '整片 21.5×21.5 cm 硅片不能出现局部热点，否则热膨胀不均会直接撕裂晶圆。Cerebras 设计了专用多区微通道分流冷板，让冷却液垂直喷射并均匀流过所有 90 万个核心上方，确保整片晶圆维持极低温度梯度。'
  },
  wse_silicon: {
    category: 'TSMC 5NM · 46,225 MM² MONOLITHIC DIE',
    title: 'Cerebras WSE-3 单体晶圆级芯片',
    subtitle: '4 万亿晶体管 · 900,000 SLAC 核心 · 44 GB 片上 SRAM @ 21 PB/s',
    specs: [
      { k: '制程与面积', v: 'TSMC 5nm · 46,225 mm² (21.5×21.5cm)' },
      { k: '晶体管与核心', v: '4.0 万亿晶体管 · 900,000 SLAC 核' },
      { k: 'FP16 稀疏算力', v: '125 PFLOPS (原生非结构化稀疏)' },
      { k: 'FP16 稠密算力', v: '官方未披露，行业按 1:8–1:10 稀疏比估算约 12.5–15.6 PF' },
      { k: '片上内存容量/带宽', v: '44 GB 统一 SRAM @ 21 PB/s (零片外 HBM)' },
      { k: '片上 2D Mesh 互连', v: '214 Pb/s = 26.75 PB/s (严格区分 bit/Byte)' }
    ],
    desc: 'WSE-3 内部包含 90 万个独立可编程的稀疏线性代数核心（SLAC），每个核心配备 8 宽 FP16 向量 FMA 单元、原生零值跳过硬件与专属片上 SRAM，片上彻底没有一颗外挂 HBM 芯片！需特别注意算力透明披露：125 PFLOPS 为开启非结构化权重稀疏后的 FP16 峰值，纯稠密 FP16 算力官方未披露，行业独立分析（如 The Register）按 1:8–1:10 稀疏加速比估算约为 12.5–15.6 PFLOPS。'
  },
  wse_mesh_layer: {
    category: 'ON-WAFER 2D MESH FABRIC · 214 Pb/s',
    title: '片上 2D Mesh 光刻无缝互连网格',
    subtitle: '214 Pb/s (= 26.75 PB/s) 晶圆内互连 — 切勿与 21 PB/s SRAM 带宽混淆！',
    specs: [
      { k: '官方标称比特带宽', v: '214 Pb/s (Petabits / 秒)' },
      { k: '等效字节带宽', v: '26.75 PB/s (214 ÷ 8 = 26.75)' },
      { k: '对比片上 SRAM', v: '21 PB/s (Petabytes / 秒)' },
      { k: '拓扑与跨光罩技术', v: '跨光罩切割道光刻金属连线 · 单跳通信' }
    ],
    desc: '传统晶圆在光罩区（Reticle）之间留有切割道以便切成小芯片；Cerebras 利用专利工艺直接在切割道上光刻金属布线，把原本孤立的光罩拼接成一张 2D Mesh 巨网！所有 90 万核在硅片内直接以 214 Pb/s（即 26.75 PB/s）超高速对话，彻底消灭跨芯片 SerDes 延迟与功耗。注意单位红线：214 Pb/s 是 Petabits/s（除以 8 = 26.75 PB/s），而片上 SRAM 内存带宽是 21 PB/s（Petabytes/s）！'
  },
  wse_elastomer: {
    category: 'THERMAL EXPANSION BUFFER LAYER',
    title: '柔性弹性体互连垫层 (Elastomeric Connector)',
    subtitle: '吸收硅片与 PCB 之间 21.5 cm 大跨度热膨胀系数 (CTE) 差异',
    specs: [
      { k: '核心物理挑战', v: '硅与玻璃纤维 PCB 热膨胀系数差约 5×' },
      { k: '跨度尺度', v: '215 mm 边长下温升产生数百微米位移' },
      { k: '工程解法', v: '高密度柔性导电弹性体微针阵列' },
      { k: '可靠性价值', v: '避免焊球剪切断裂，支撑千次冷热循环' }
    ],
    desc: '如果像普通芯片那样用刚性焊球把 21.5 cm 见方的硅片直接焊在 PCB 上，机器一开机发热，PCB 膨胀得比硅片快得多，瞬间就会把整片价值连城的晶圆扯裂。Cerebras 独创的柔性弹性体连接层夹在晶圆与 PCB 之间，既垂直导通数万路电源与信号，又能像精密缓冲垫一样吸收微小横向热位移！'
  },
  wse_pcb_vrm: {
    category: 'PERPENDICULAR POWER DELIVERY STACK',
    title: '垂直供电多层 PCB & 高流 VRM 背板',
    subtitle: '垂直贯穿晶圆背面送电，突破边缘走线电流密度极限',
    specs: [
      { k: '供电总功率', v: '23 kW 额定 (23–27 kW 运行区间)' },
      { k: '供电拓扑方向', v: '垂直于晶圆平面 (Z 轴三维送电)' },
      { k: '规避物理极限', v: '避免数万安培电流从四边挤入导致压降烧毁' },
      { k: '系统整合', v: '整组堆栈垂直装入 15U CS-3 核心舱' }
    ],
    desc: '要在不到 1 伏的核心电压下向 46,225 mm² 硅片稳定灌入 23 kW 功率（意味着上万安培级电流），绝不可能只从芯片四周边缘拉铜线。WSE-3 采用「前表面全幅液冷、后表面全幅垂直 VRM 送电」的三明治垂直架构，让每一平方毫米硅片都能在毫米级距离内获得纯净电流！'
  },
  cmp_reticle_math: {
    category: '56.8× DIE AREA RATIO BREAKDOWN',
    title: '56.8× 面积倍数与光罩极限物理拆解',
    subtitle: '46,225 mm² ÷ ~814 mm² ≈ 56.8× — 打破单光罩魔咒的直观证据',
    specs: [
      { k: 'WSE-3 裁切尺寸', v: '215 × 215 mm = 46,225 mm²' },
      { k: '标准 GPU 光罩极限', v: '~814 mm² (约 28.53 × 28.53 mm)' },
      { k: '面积比值', v: '56.8× (长度 7.54× · 宽度 7.54×)' },
      { k: '300mm 晶圆利用率', v: '对角线 304 mm 逼近 300mm 晶圆最大内接方' }
    ],
    desc: '常规芯片制造受限于深紫外/极紫外光刻机单次曝光视场（约 26×33 mm ≈ 858 mm²，实际单裸片常在 ~814 mm² 左右），即便最新的双芯 GPU 也仅约 2 颗光罩拼接。Cerebras 直接跨越 84 个光罩区无缝缝合，面积一口气放大至传统单光罩 GPU 的 56.8 倍！'
  },
  cmp_reticle_gpu: {
    category: 'CONVENTIONAL RETICLE-LIMIT GPU (~814 MM²)',
    title: '参照基准：传统光罩极限 GPU 裸片',
    subtitle: '~814 mm² 单光罩硅片 + 片外 HBM 堆栈 — 受限于封装走线与片外带宽墙',
    specs: [
      { k: '单光罩硅片面积', v: '~814 mm² (仅为 WSE-3 的 1.76%)' },
      { k: '典型片上 SRAM', v: '数十至数百 MB (远小于 WSE-3 的 44 GB)' },
      { k: '主力显存路线', v: '片外 CoWoS 封装 HBM3e / HBM4' },
      { k: '典型 HBM4 带宽', v: '22–23.3 TB/s (仅为 WSE-3 21 PB/s 的千分之一)' }
    ],
    desc: '传统 GPU 受限于单光罩小面积，无法在芯片内部放下几十 GB SRAM，只能把大模型权重放在片外 HBM 中，通过中介层（CoWoS）往返搬运。虽然 HBM4 容量大（单卡可达 288–432 GB），但带宽被锁定在 22–23.3 TB/s 级，在低延迟单流 LLM Decode 推理时极易撞上「内存墙」。'
  },
  cs3_shell: {
    category: '15U–16U STANDARD RACK CHASSIS',
    title: 'CS-3 15U (15U–16U) 标准化液冷机箱',
    subtitle: '把一整台晶圆级超算塞进 15U 机箱，标准数据中心即插即用',
    specs: [
      { k: '官方机箱高度', v: '15U (含安装余量常称 15U–16U)' },
      { k: '机箱内置晶圆数', v: '1× WSE-3 晶圆级引擎' },
      { k: '额定功耗', v: '23 kW (运行区间 23–27 kW)' },
      { k: '部署方式', v: '直接上架标准 19 英寸数据中心机柜' }
    ],
    desc: '尽管内部装着全球最大的单体芯片，Cerebras CS-3 的外部形态完全遵循标准数据中心规范：15U 高度（含机柜安装与风/水余量常称 15U–16U），只需接通机房供电、12 路 100GbE 光纤与机房冷却水即可上线运行。'
  },
  cs3_cooling: {
    category: 'INTERNAL CLOSED-LOOP DIRECT LIQUID COOLING',
    title: 'CS-3 内置闭环液冷系统 & 热交换器',
    subtitle: '内部精密水路直触 215×215 mm 晶圆冷板，经内部热交换器对接机房水路',
    specs: [
      { k: '冷却架构', v: '机箱内置闭环直触液冷 (Closed-Loop DLC)' },
      { k: '热交换方式', v: '内部去离子水闭环 ↔ 机房设施冷却水' },
      { k: '热负载能力', v: '23 kW 额定持续解热 (支持至 27 kW 区间)' },
      { k: '运维优势', v: '隔离水质污染，保护晶圆微通道永不堵塞' }
    ],
    desc: 'CS-3 在 15U 机箱内部自带冗余循环水泵与紧凑型板式热交换器：内循环使用超高纯度去离子水精密冷却 WSE-3 微通道冷板，外侧接口安全对接机房设施冷却水，避免机房水质杂质进入昂贵的微米级冷板通道。'
  },
  cs3_io_bank: {
    category: '12× 100GbE SCALE-OUT FABRIC INTERFACES',
    title: '12× 100GbE 高速集群 I/O 模组',
    subtitle: '单台 CS-3 聚合 1.2 Tb/s 单向 / 2.4 Tb/s 双向 (150单 / 300双 GB/s)',
    specs: [
      { k: '物理端口数量', v: '12× 100GbE 高速以太网端口' },
      { k: '比特聚合带宽', v: '1.2 Tb/s 单向 / 2.4 Tb/s 双向' },
      { k: '字节聚合带宽', v: '150 GB/s 单向 / 300 GB/s 双向' },
      { k: '集群直连协议', v: '直连 Cerebras SwarmX & MemoryX 权重流' }
    ],
    desc: '你可能会惊讶：为何片内有 21 PB/s SRAM 的猛兽，外部只需 12× 100GbE（1.2 Tb/s 单向 / 2.4 Tb/s 双向）？因为激活值与中间计算全部留在晶圆内部 44 GB SRAM 里反复复用，只有按层流式下发的权重与少量梯度经 12× 100GbE 进出 SwarmX！'
  },
  cs3_power_rails: {
    category: '23 kW REDUNDANT POWER DELIVERY SYSTEM',
    title: '双路冗余电源框 & 高流铜母排',
    subtitle: '23 kW 额定 (23–27 kW 区间) · 高效率馈入垂直 VRM 供电背板',
    specs: [
      { k: '官方额定功耗', v: '23 kW / 台' },
      { k: '运行功耗区间', v: '23–27 kW (随集群配置与负载波动)' },
      { k: '满配 2,048 台总功耗', v: '47.104 MW (按 23 kW/台计)' },
      { k: '供电冗余', v: '双路冗余电源模块 + 低阻铜母排直连引擎舱' }
    ],
    desc: '相比单机柜动辄 180–246 kW 的 72 卡液冷 GPU 超节点，单台 CS-3 额定功耗仅 23 kW，却能提供 125 PFLOPS 稀疏算力与 21 PB/s 片上内存带宽，使中小规模高密度推理与超算节点部署更加灵活。'
  },
  ws_memoryx: {
    category: 'DISAGGREGATED WEIGHT STORAGE · 4 TB – 1.2 PB',
    title: 'MemoryX 外部权重存储集群',
    subtitle: '4 TB – 1,200 TB (1.2 PB) 海量容量 · 免切分原生承载高达 24 万亿参数模型',
    specs: [
      { k: '外部容量弹性范围', v: '4 TB – 1,200 TB (1.2 PB)' },
      { k: '支持最大模型参数', v: '高达 24 万亿参数 (24T Parameters)' },
      { k: '核心架构突破', v: '权重存储与晶圆计算彻底物理/逻辑解耦' },
      { k: '工程红利', v: '彻底免除复杂的 TP/PP 多卡模型切分调试' }
    ],
    desc: '在传统 GPU 集群上，训练万亿参数模型必须把一张巨大的权重表生生劈成几百份（张量并行 + 流水线并行 + 专家并行）塞进成百上千张卡的 HBM 里。MemoryX 把权重和优化器状态集中存放在独立的外部存储计算节点（最高 1.2 PB，可装下 24 万亿参数），按层流式推送给 CS-3，让内存容量与计算算力各自独立扩展！'
  },
  ws_swarmx: {
    category: 'BROADCAST & REDUCE FABRIC · UP TO 2,048 CS-3',
    title: 'SwarmX 权重广播与梯度归约网络',
    subtitle: '无阻塞 1→N 权重广播 + N→1 梯度归约 · 线性扩展至 2,048 台 CS-3',
    specs: [
      { k: '最大集群规模', v: '最多 2,048 台 CS-3 系统' },
      { k: '核心网络原语', v: '硬件级 Weight Broadcast + Gradient Reduce' },
      { k: '单台接入带宽', v: '1.2 Tb/s 单向 / 2.4 Tb/s 双向 (12× 100GbE)' },
      { k: '扩展特性', v: '纯数据并行语义，避免传统 All-Reduce 拥塞' }
    ],
    desc: 'SwarmX 并非普通以太网交换机，而是专门为 Weight Streaming 打造的智能广播/归约网络：它从 MemoryX 读一份权重，在网络内高效复制广播给全部 CS-3 晶圆（1→2,048），再在反向传播时沿路把所有 CS-3 算出的梯度硬件聚合（2,048→1）送回 MemoryX 更新权重！'
  },
  ws_cs3_array: {
    category: 'EXASCALE WAFER CLUSTER · 256 EFLOPS SPARSE',
    title: 'CS-3 晶圆引擎计算集群 (最高 2,048 台)',
    subtitle: '单台 125 PF 稀疏 → 2,048 台聚合 256 EFLOPS 稀疏 · 90.1 TB 片上 SRAM',
    specs: [
      { k: '单台 CS-3 算力', v: '125 PFLOPS 稀疏 FP16 (稠密官方未披露)' },
      { k: '满配 2,048 台算力', v: '256 EFLOPS 稀疏 (0.256 ZFLOPS)' },
      { k: '满配片上 SRAM 总量', v: '90.112 TB (2,048 × 44 GB)' },
      { k: '满配聚合 SRAM 带宽', v: '43.008 EB/s (Exabytes/s!)' },
      { k: '满配估算总功耗', v: '47.104 MW (2,048 × 23 kW)' }
    ],
    desc: '当多台 CS-3 接入 SwarmX 后，每台机器都专注于自己的一份数据批次，晶圆内部的 90 万个核以 21 PB/s 极速吞吐激活值，彼此无需跨机同步中间激活，从而实现接近线性的超大规模扩展效率。'
  }
};

export const CEREBRAS_GUIDES = {
  wafer_hero_overview: {
    plain: '普通 AI 芯片是把一块大披萨（300mm 晶圆）切成几十块邮票大小的小片，再用昂贵的封装和网线艰难连起来；Cerebras WSE-3 直接不切了！整块 21.5×21.5 厘米的大硅片就是「一颗芯片」，片上自带 44 GB 极速 SRAM，带宽直接干到 21 PB/s（每秒 21,000 TB）！',
    flow: [
      { t: '整片 300mm 5nm 晶圆', c: '#f59e0b' },
      { t: '46,225 mm² · 90 万核', c: '#fbbf24' },
      { t: '44 GB SRAM @ 21 PB/s', c: '#a855f7' },
      { t: '214 Pb/s (= 26.75 PB/s) 网格', c: '#38bdf8' }
    ],
    deep: 'WSE-3 采用台积电 5nm 工艺制造，集成 4 万亿晶体管与 900,000 个 SLAC（稀疏线性代数计算）核心，单芯片提供 125 PFLOPS 原生非结构化稀疏 FP16 算力（纯稠密 FP16 官方未披露，行业按 1:8–1:10 稀疏比估算约 12.5–15.6 PF）。片上零 HBM 设计彻底消除了片外封装带宽墙。'
  },
  scale_compare_overview: {
    plain: '把 WSE-3 和一颗常规顶级 GPU 裸片按 1:1 真实物理尺寸并排放在一起，你会瞬间被震撼：传统芯片受光刻机单次曝光限制只有约 814 mm²，而 WSE-3 高达 46,225 mm²——整整 56.8 倍！这就是它能在片上塞进 44 GB SRAM 并跑出 21 PB/s 带宽的终极底气。',
    flow: [
      { t: '标准光罩极限 (~814 mm²)', c: '#38bdf8' },
      { t: '× 56.8 倍面积跃迁', c: '#a855f7' },
      { t: 'WSE-3 (46,225 mm²)', c: '#f59e0b' }
    ],
    deep: '由于 SRAM 位于逻辑核心同一硅面内，无需穿过中介层和 HBM 堆栈 PHY，44 GB 分布式片上 SRAM 聚合带宽达到惊人的 21 PB/s，是最新一代 HBM4 GPU（22–23.3 TB/s）的近 900–950 倍！'
  },
  cs3_chassis_overview: {
    plain: '怎么给一块 21.5 厘米见方、发热 23 千瓦的巨无霸芯片供电和散热？CS-3 把它竖着装进一个 15U 机箱里：正面贴满微通道闭环液冷板带走热量，背面垂直怼上密密麻麻的电源模块均匀送电，侧面引出 12 根 100G 网线连集群！',
    flow: [
      { t: '15U 标准机柜形态', c: '#f59e0b' },
      { t: '23 kW 闭环液冷热交换', c: '#38bdf8' },
      { t: '12× 100GbE (1.2/2.4 Tb/s)', c: '#a855f7' }
    ],
    deep: 'CS-3 官方机箱规格为 15U（含部署余量常称 15U–16U），额定功耗 23 kW（运行区间 23–27 kW）。内部闭环液冷隔离机房水质风险；外部 12× 100GbE 端口提供 1.2 Tb/s 单向 / 2.4 Tb/s 双向（150 / 300 GB/s）集群 I/O。'
  },
  weight_streaming_overview: {
    plain: '既然片上 SRAM 只有 44 GB，几万亿参数的大模型放哪儿？答案是「流水线送餐」：超大参数库（最高 1.2 PB、支持 24 万亿参数！）全部放在外置 MemoryX 仓库里，算到哪一层就通过 SwarmX 广播流送到 CS-3 晶圆上，算完立刻还回梯度，完全不用把模型切碎！',
    flow: [
      { t: 'MemoryX (4 TB–1.2 PB / 24T)', c: '#a855f7' },
      { t: 'SwarmX 广播/归约网络', c: '#f59e0b' },
      { t: '最高 2,048× CS-3 (256 EF)', c: '#fbbf24' }
    ],
    deep: 'Weight Streaming 将内存容量（MemoryX）与计算算力（CS-3）彻底解耦。SwarmX 最多可线性扩展至 2,048 台 CS-3，聚合 256 EFLOPS 稀疏算力、90.112 TB 片上 SRAM（43.008 EB/s 带宽）与约 47.1 MW 额定功耗。'
  },
  wse_coldplate: {
    plain: '这是一块给整张 21.5×21.5 厘米硅片量身定制的「超级水冷散热贴」，密布微米级水道，确保 90 万个核心同时满载 23 kW 时整片硅温差极小。',
    flow: [{ t: '90 万核 23 kW 发热面', c: '#f59e0b' }, { t: '微通道去离子水直触', c: '#38bdf8' }, { t: 'CS-3 内部热交换器', c: '#0ea5e9' }],
    deep: '冷板通过高精密机械压合与 WSE-3 正面接触，配合机箱内部闭环液冷系统稳定压制 23–27 kW 区间热功耗。'
  },
  wse_silicon: {
    plain: '全球唯一商用晶圆级单芯片：TSMC 5nm、4 万亿晶体管、90 万个自带专属 SRAM 的 SLAC 核。遇到权重里的 0 直接硬件跳过不白算，稀疏 FP16 高达 125 PFLOPS！',
    flow: [{ t: '4 万亿晶体管 · 5nm', c: '#f59e0b' }, { t: '900,000 SLAC 零跳过核', c: '#fbbf24' }, { t: '44 GB SRAM @ 21 PB/s', c: '#a855f7' }],
    deep: '125 PFLOPS 为原生非结构化权重稀疏 FP16 峰值；纯稠密 FP16 官方未披露，行业按 1:8–1:10 稀疏比估算约 12.5–15.6 PFLOPS。'
  },
  wse_mesh_layer: {
    plain: '千万别把这两个数字搞混：片上内存带宽是 21 PB/s（大 B 字节），而 90 万核互相传话的片上 2D 网格带宽是 214 Pb/s（小 b 比特），除以 8 等于 26.75 PB/s！',
    flow: [{ t: '片上 2D Mesh 网格', c: '#a855f7' }, { t: '214 Pb/s (Petabits)', c: '#38bdf8' }, { t: '= 26.75 PB/s (Petabytes)', c: '#f59e0b' }],
    deep: '通过跨光罩切割道直接光刻金属互连，WSE-3 将相邻核心通信保持在单时钟周期与极低皮焦能耗，彻底规避片外 SerDes 瓶颈。'
  },
  wse_elastomer: {
    plain: '芯片发热膨胀小、电路板发热膨胀大，21.5 厘米的大硅片硬焊必碎！这层秘密武器就像「导电减震弹簧垫」，既通电流又温柔吸收热胀冷缩！',
    flow: [{ t: '硅片热膨胀 (小)', c: '#f59e0b' }, { t: '弹性体微针缓冲垫', c: '#fbbf24' }, { t: 'PCB 热膨胀 (大)', c: '#e69262' }],
    deep: '弹性体连接器（Elastomeric Interposer）是晶圆级封装商业化落地的核心机械专利，承受硅与 FR4/高频 PCB 之间巨大的 CTE 失配。'
  },
  wse_pcb_vrm: {
    plain: '23 千瓦功率如果只从硅片四条边往里送，中间核心早就缺电饿死了；所以电流必须从背后垂直穿进整片硅板，实现毫秒级均匀供电！',
    flow: [{ t: '双路 23 kW 电源轨', c: '#f59e0b' }, { t: '垂直 VRM 电流阵列', c: '#e69262' }, { t: '直达 46,225 mm² 硅背', c: '#fbbf24' }],
    deep: '三维垂直供电架构大幅缩短大电流回路路径并降低 IR 压降，使 4 万亿晶体管在低电压高电流下稳定工作。'
  },
  cmp_reticle_math: {
    plain: '拿尺子一量最直观：传统光罩极限芯片边长不到 3 厘米，WSE-3 边长 21.5 厘米，长宽各放大 7.54 倍，面积直接暴涨 56.8 倍！',
    flow: [{ t: '46,225 mm² (WSE-3)', c: '#f59e0b' }, { t: '÷ ~814 mm² (单光罩 GPU)', c: '#38bdf8' }, { t: '= 56.8× 面积差', c: '#a855f7' }],
    deep: '对角线 √(215²+215²) ≈ 304 mm，几乎榨干一片 300mm 硅晶圆的最大可用内接正方形面积。'
  },
  cmp_reticle_gpu: {
    plain: '传统 GPU 就像寸土寸金的市中心小公寓，房间太小装不下大片 SRAM，只能把大件家具（模型权重）放进楼下储藏室（HBM），每次取用都要坐电梯排队。',
    flow: [{ t: '~814 mm² 单光罩极限', c: '#38bdf8' }, { t: '片外 HBM4 (~22–23.3 TB/s)', c: '#94a3b8' }, { t: '受限于片外内存墙', c: '#f43f5e' }],
    deep: 'HBM 路线在容量密度上占优（单卡 288–432 GB），但片外带宽与 21 PB/s 片上 SRAM 相差近三个数量级。'
  },
  cs3_shell: {
    plain: '虽然藏着晶圆巨兽，但外壳规规矩矩做成 15U（含部署余量常称 15U–16U）标准机柜尺寸，像装普通大型服务器一样推进机房就能开机！',
    flow: [{ t: '15U (15U–16U) 标准宽度', c: '#f59e0b' }, { t: '23 kW 额定功耗', c: '#fbbf24' }, { t: '免定制奇异机柜', c: '#22c55e' }],
    deep: '标准化 15U 形态让 CS-3 既能单台独立作为超高速推理引擎部署，也能快速堆叠成百台/千台级 SwarmX 超算集群。'
  },
  cs3_cooling: {
    plain: '机箱自带「内循环水冷空调」：纯净去离子水只在机箱内部给晶圆降温，再通过热交换器把热量交给机房冷却水，干净又安全。',
    flow: [{ t: 'WSE-3 微通道冷板', c: '#f59e0b' }, { t: '机箱内闭环泵与换热器', c: '#38bdf8' }, { t: '对接机房设施水路', c: '#0ea5e9' }],
    deep: '内部闭环设计严格控制冷却液电导率与微粒精度，确保 23–27 kW 长期连续运行零堵塞。'
  },
  cs3_io_bank: {
    plain: '12 个 100G 高速网口合计提供 1.2 Tb/s 单向（2.4 Tb/s 双向，等效 150 / 300 GB/s），专门负责高速接收外部 MemoryX 推来的权重流！',
    flow: [{ t: '12× 100GbE 物理口', c: '#a855f7' }, { t: '1.2单 / 2.4双 Tb/s', c: '#38bdf8' }, { t: '150单 / 300双 GB/s', c: '#f59e0b' }],
    deep: '由于高复用率的激活矩阵全部锁在片上 44 GB SRAM 内完成，1.2 Tb/s 单向外部 I/O 即可流畅衔接 SwarmX 权重流。'
  },
  cs3_power_rails: {
    plain: '额定 23 千瓦（运行区间 23–27 kW），双路冗余供电轨直接对接晶圆背后的垂直电源板，稳稳喂饱 4 万亿晶体管！',
    flow: [{ t: '双路冗余电源框', c: '#f59e0b' }, { t: '23 kW 额定 (23–27 kW)', c: '#fbbf24' }, { t: '垂直母排直达 WSE-3', c: '#e69262' }],
    deep: '按单台 23 kW 测算，最大 2,048 台满配集群总系统功耗约为 47.104 MW。'
  },
  ws_memoryx: {
    plain: '你可以把 MemoryX 想象成一座 4 TB 到 1.2 PB 的超大模型「中央图书馆」，哪怕 24 万亿参数的超级巨模型也能一整本完好无损放进去，不用撕成碎页！',
    flow: [{ t: '4 TB – 1,200 TB (1.2 PB)', c: '#a855f7' }, { t: '最高 24 万亿参数', c: '#f59e0b' }, { t: '免模型切分原生存放', c: '#22c55e' }],
    deep: 'MemoryX 同时承担优化器状态存储与异步权重更新，将昂贵的片上硅面积 100% 释放给计算与高速激活缓存。'
  },
  ws_swarmx: {
    plain: 'SwarmX 是专门为权重流设计的「高速广播分发塔」：一份权重同时广播给最多 2,048 台 CS-3，算完梯度再一路自动汇总回传！',
    flow: [{ t: '1→N 权重无阻塞广播', c: '#f59e0b' }, { t: 'N→1 梯度硬件归约', c: '#a855f7' }, { t: '线性扩至 2,048 台 CS-3', c: '#38bdf8' }],
    deep: 'SwarmX 通过硬件树形广播与归约拓扑彻底消除大规模数据并行中的通信瓶颈，避免集群越大效率越塌的困局。'
  },
  ws_cs3_array: {
    plain: '单台 CS-3 就是 125 PF 稀疏算力的晶圆猛兽；通过 SwarmX 最多能把 2,048 台连成一座 256 EFLOPS、拥有 90.1 TB 片上极速 SRAM 的超级 AI 工厂！',
    flow: [{ t: '1× CS-3 (125 PF 稀疏)', c: '#f59e0b' }, { t: 'SwarmX 线性扩展', c: '#a855f7' }, { t: '2,048× CS-3 (256 EF)', c: '#fbbf24' }],
    deep: '2,048 台 CS-3 汇聚 90.112 TB 片上 SRAM 与 43.008 EB/s 聚合片上内存带宽，支持从百亿极速推理到 24 万亿参数前沿训练。'
  }
};

export const CEREBRAS_BANDWIDTH_LINKS = {
  wafer_hero: [
    {
      group: 'sram',
      color: '#f59e0b',
      value: '21 PB/s 片上 SRAM',
      title: '44 GB 统一片上 SRAM (零片外 HBM!)',
      sub: 'Petabytes/s · 90 万 SLAC 核心原地极速访问，彻底消灭内存墙',
      from: new THREE.Vector3(-0.78, 0.22, 0.42),
      to: new THREE.Vector3(0.78, 0.22, 0.42),
      fromOff: new THREE.Vector3(0, 0.14, 0),
      toOff: new THREE.Vector3(0, 0.14, 0),
      arcVec: new THREE.Vector3(0, 0.42, 0.28),
      radius: 0.022
    },
    {
      group: 'fabric',
      color: '#a855f7',
      value: '214 Pb/s = 26.75 PB/s',
      title: '片上 2D Mesh 光刻互连网格',
      sub: '214 Petabits/s (= 26.75 Petabytes/s) · 90 万核全片无缝 1 跳互连',
      from: new THREE.Vector3(-0.78, 0.26, -0.45),
      to: new THREE.Vector3(0.78, 0.26, -0.45),
      fromOff: new THREE.Vector3(0, 0.28, 0),
      toOff: new THREE.Vector3(0, 0.28, 0),
      arcVec: new THREE.Vector3(0, 0.48, -0.25),
      radius: 0.020
    },
    {
      group: 'power',
      color: '#38bdf8',
      value: '23 kW 垂直冷电堆栈',
      title: '微通道液冷板 (顶) ↔ 垂直 VRM 供电 (底)',
      sub: '23 kW 额定 (23–27 kW) · 柔性弹性体垫层吸收 215mm 热胀应力',
      from: new THREE.Vector3(0, -0.24, 0.1),
      to: new THREE.Vector3(0, 0.46, 0.1),
      fromOff: new THREE.Vector3(0, -0.62, 0),
      toOff: new THREE.Vector3(0, 0.72, 0),
      arcVec: new THREE.Vector3(0.75, 0, 0.35),
      radius: 0.015
    }
  ],
  scale_compare: [
    {
      group: 'sram',
      color: '#f59e0b',
      value: '21 PB/s (片上 44 GB SRAM)',
      title: 'WSE-3 (46,225 mm² = 56.8× 面积)',
      sub: '900,000 SLAC 核 · 4T 晶体管 · 125 PF 稀疏 FP16',
      from: new THREE.Vector3(-1.35, 0.18, 0),
      to: new THREE.Vector3(0.15, 0.18, 0),
      fromOff: new THREE.Vector3(0, 0.12, 0),
      toOff: new THREE.Vector3(0, 0.12, 0),
      arcVec: new THREE.Vector3(0, 0.62, 0.28),
      radius: 0.024
    },
    {
      group: 'fabric',
      color: '#a855f7',
      value: '56.8× 硅片面积 & ~900× 带宽',
      title: 'WSE-3 片上 SRAM vs 单光罩 GPU 片外 HBM4',
      sub: '46,225 mm² @ 21 PB/s vs ~814 mm² @ ~22–23.3 TB/s',
      from: new THREE.Vector3(-0.4, 0.22, -0.25),
      to: new THREE.Vector3(1.55, 0.14, 0),
      fromOff: new THREE.Vector3(0, 0.28, 0),
      toOff: new THREE.Vector3(0.28, 0.08, 0),
      arcVec: new THREE.Vector3(0.1, 0.68, -0.15),
      radius: 0.016
    }
  ],
  cs3_chassis: [
    {
      group: 'sram',
      color: '#f59e0b',
      value: '21 PB/s SRAM · 26.75 PB/s 网格',
      title: '垂直 WSE-3 核心舱 (46,225 mm²)',
      sub: '125 PF 稀疏 FP16 (稠密官方未披露，估 ~12.5–15.6 PF)',
      from: new THREE.Vector3(0, 0.72, 0.28),
      to: new THREE.Vector3(0, 0.72, -0.16),
      fromOff: new THREE.Vector3(0, 0.18, 0.35),
      toOff: new THREE.Vector3(0, 0.18, 0.1),
      arcVec: new THREE.Vector3(0, 0.56, 0.15),
      radius: 0.020
    },
    {
      group: 'streaming',
      color: '#a855f7',
      value: '1.2单 / 2.4双 Tb/s I/O',
      title: '12× 100GbE Scale-Out 集群接口',
      sub: '等效 150 GB/s 单向 / 300 GB/s 双向 · 对接 SwarmX 权重流',
      from: new THREE.Vector3(0, 0.72, 0.08),
      to: new THREE.Vector3(0, 1.12, -0.82),
      fromOff: new THREE.Vector3(0, 0.15, 0.15),
      toOff: new THREE.Vector3(0, 0.28, -0.45),
      arcVec: new THREE.Vector3(0.55, 0.34, -0.25),
      radius: 0.016
    },
    {
      group: 'power',
      color: '#38bdf8',
      value: '23 kW 闭环液冷 (23–27 kW)',
      title: '15U 内置热交换器 + 双路冗余供电轨',
      sub: '机箱内置去离子水闭环直冷晶圆，无缝对接标准机房冷却水',
      from: new THREE.Vector3(-0.42, 0.42, 0.42),
      to: new THREE.Vector3(-0.42, 0.42, -0.78),
      fromOff: new THREE.Vector3(-0.28, 0, 0.15),
      toOff: new THREE.Vector3(-0.28, 0, -0.35),
      arcVec: new THREE.Vector3(-0.55, 0.32, 0),
      radius: 0.015
    }
  ],
  weight_streaming: [
    {
      group: 'streaming',
      color: '#a855f7',
      value: '4 TB – 1.2 PB 权重流',
      title: 'MemoryX → SwarmX (最高 24T 参数)',
      sub: '存算解耦：模型权重按层流式下发，无需 TP/PP 切分',
      from: new THREE.Vector3(-2.35, 1.12, 0),
      to: new THREE.Vector3(-0.42, 1.12, 0),
      fromOff: new THREE.Vector3(-0.55, 0, 0),
      toOff: new THREE.Vector3(0, 0.22, 0),
      arcVec: new THREE.Vector3(0, 0.58, 0.28),
      radius: 0.020
    },
    {
      group: 'fabric',
      color: '#f59e0b',
      value: 'SwarmX 1→2,048 广播/归约',
      title: 'SwarmX ↔ CS-3 阵列 (1.2/2.4 Tb/s/台)',
      sub: '满配 2,048 台 = 256 EF 稀疏 · 90.1 TB SRAM @ 43 EB/s',
      from: new THREE.Vector3(0.32, 1.12, 0),
      to: new THREE.Vector3(2.25, 1.05, 0),
      fromOff: new THREE.Vector3(0, 0.22, 0),
      toOff: new THREE.Vector3(0.55, 0, 0),
      arcVec: new THREE.Vector3(0, 0.62, -0.25),
      radius: 0.022
    },
    {
      group: 'sram',
      color: '#38bdf8',
      value: '21 PB/s / 台片上激活计算',
      title: 'CS-3 晶圆内 44 GB SRAM 高速复用',
      sub: '激活值常驻片上 SRAM，与流式到达的权重原地极速乘加',
      from: new THREE.Vector3(2.05, 0.45, -0.82),
      to: new THREE.Vector3(2.05, 1.65, 0.82),
      fromOff: new THREE.Vector3(0.45, 0, -0.25),
      toOff: new THREE.Vector3(0.45, 0, 0.25),
      arcVec: new THREE.Vector3(0.68, 0.15, 0),
      radius: 0.015
    }
  ]
};

export const CEREBRAS_ROADMAP = [
  {
    step: '01',
    level: '晶圆级震撼',
    levelColor: '#f59e0b',
    title: '拆解全球最大单芯片：WSE-3 (46,225 mm²)',
    summary: '整片 300mm 台积电 5nm 晶圆裁切出 215×215 mm 完整单体芯片：4 万亿晶体管、90 万个 SLAC 核心、44 GB 片上 SRAM 跑出 21 PB/s，以及 214 Pb/s (= 26.75 PB/s) 片上 2D 网格！',
    keyFacts: ['46,225 mm² · TSMC 5nm', '44 GB SRAM @ 21 PB/s', '214 Pb/s = 26.75 PB/s 网格'],
    jumpLabel: '▶ 展开 WSE-3 晶圆爆炸图 + 带宽图谱',
    jumpAction: { mode: 'wafer_hero', explode: 0.72, bandwidth: true }
  },
  {
    step: '02',
    level: '尺比暴击',
    levelColor: '#a855f7',
    title: '1:1 真实物理尺比：56.8× 面积差如何终结内存墙？',
    summary: '把 1 片 WSE-3 (46,225 mm²) 与 1 颗标准光罩极限 GPU (~814 mm²) 同框对照！一眼看清为何片上 SRAM 带宽比片外 HBM4 高出近千倍。',
    keyFacts: ['56.8× 硅片物理面积', '片上零 HBM 封装壁垒', '单流极速推理引擎'],
    jumpLabel: '▶ 切换 56.8× 硅片真实尺比视图',
    jumpAction: { mode: 'scale_compare', explode: 0.55, bandwidth: true }
  },
  {
    step: '03',
    level: '热电工程',
    levelColor: '#38bdf8',
    title: '透视 15U CS-3 闭环液冷机箱 (23 kW)',
    summary: '开启 X-Ray 透视 15U (15U–16U) 机箱内部：垂直悬置的晶圆核心舱、内置闭环水-水热交换器、12× 100GbE I/O (1.2单/2.4双 Tb/s) 与双路冗余供电轨。',
    keyFacts: ['15U (15U–16U) 标准机柜', '23 kW 额定 (23–27 kW)', '12× 100GbE (150/300 GB/s)'],
    jumpLabel: '▶ 进入 15U CS-3 液冷机箱爆炸图',
    jumpAction: { mode: 'cs3_chassis', explode: 0.58, bandwidth: true }
  },
  {
    step: '04',
    level: '集群哲学',
    levelColor: '#22c55e',
    title: '读懂 Weight-Streaming：44 GB SRAM 怎么跑 24T 模型？',
    summary: 'MemoryX 外置 4 TB – 1.2 PB 权重库存放高达 24 万亿参数模型，经 SwarmX 广播至最多 2,048 台 CS-3 (256 EFLOPS 稀疏)，告别繁琐的 3D 模型切分！',
    keyFacts: ['MemoryX: 4 TB – 1.2 PB', '支持 24 万亿参数免切分', 'SwarmX 扩至 2,048 台 (256 EF)'],
    jumpLabel: '▶ 观察 Weight-Streaming 集群流场',
    jumpAction: { mode: 'weight_streaming', explode: 0.32, bandwidth: true }
  }
];
