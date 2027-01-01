import * as THREE from 'three';

// Verified Technical Dataset for Huawei CloudMatrix 384 (Atlas 900 A3 SuperPoD)
// Cross-audited against Huawei Cloud / Ascend official public architecture disclosures & SemiAnalysis deep-dive:
// - 16× 47U Racks: 12× Liquid-Cooled Compute Racks (6 Left + 6 Right) + 4× Air-Cooled UB Optical Bus Racks (Center)
// - 48 Compute Nodes (4× 8-NPU Atlas 900 A3 nodes per compute rack × 12 racks)
// - 384× Ascend 910C Dual-Die NPUs (~600W TDP, 128 GB HBM @ 3.2 TB/s, ~750–800 TF Dense BF16/FP16)
// - 192× Kunpeng 920 CPUs (4× Kunpeng 920 per 8-NPU compute node)
// - ~300 PFLOPS (up to 307.2 PFLOPS) Dense BF16/FP16 | 49.2 TB Total HBM | ~1.2 PB/s Aggregate HBM Bandwidth
// - All-Optical UnifiedBus (灵衢 UB): 392 GB/s uni / 784 GB/s bi per 910C D2D | 6,912× 400G OSFP SiPh LPO Optical Modules
// - ~559 kW Total SuperPoD Power (380V 3-phase AC) | Hybrid Cooling: 12 Liquid Compute Racks + 4 Air UB Bus Racks

export const CM384_HIERARCHY = {
  pod: [
    { id: 'cm_compute_left', specKey: 'cm_compute_wing', targetMode: 'compute_rack', name: '左翼 6× 液冷计算柜 (#1–#6)', uRange: '192× 910C', color: '#e11d48', short: '每柜 4 节点×8卡 = 32× 910C + 16× 鲲鹏 920' },
    { id: 'cm_ub_center', specKey: 'cm_ub_racks', targetMode: 'ub_rack', name: '中央 4× 灵衢 UB 全光交换柜', uRange: '47U 风冷', color: '#f97316', short: '承接 6,912 路 400G LPO 硅光 · 全互联总线中心' },
    { id: 'cm_compute_right', specKey: 'cm_compute_wing', targetMode: 'compute_rack', name: '右翼 6× 液冷计算柜 (#7–#12)', uRange: '192× 910C', color: '#e11d48', short: '每柜 4 节点×8卡 = 32× 910C + 16× 鲲鹏 920' },
    { id: 'cm_fiber_bridge', specKey: 'cm_lpo_optics', targetMode: 'ub_rack', name: '顶部 6,912× 400G LPO 光纤桥架', uRange: '全光总线', color: '#00f5d4', short: '去 DSP 线性直驱硅光 · 跨 16 柜无铜缆长度瓶颈' },
    { id: 'cm_liquid_trunk', specKey: 'cm_cooling_hybrid', targetMode: 'compute_rack', name: '12 柜液冷分配干管 (蓝冷/红热)', uRange: '~559 kW', color: '#38bdf8', short: '计算柜直触液冷 + 中心 4 座光交换柜纯风冷' }
  ],
  compute_rack: [
    { id: 'rack_nodes', specKey: 'cm_node_overview', targetMode: 'node_910c', name: '4× Atlas 900 A3 8卡液冷节点', uRange: '32× 910C', color: '#e11d48', short: '单柜 4,096 GB (4 TB) HBM · 16× 鲲鹏 920' },
    { id: 'rack_optics', specKey: 'cm_lpo_optics', targetMode: 'ub_rack', name: '柜顶 400G LPO 汇聚光配线架', uRange: '576 光口/柜', color: '#00f5d4', short: '经顶部桥架直连中央 4 座 UB 总线交换柜' },
    { id: 'rack_manifolds', specKey: 'cm_cooling_hybrid', name: '机柜液冷分水器 & 盲插快接头', uRange: '直触冷板', color: '#38bdf8', short: '蓝冷进/红热出双不锈钢集管 · 承压单柜 ~42 kW' },
    { id: 'rack_power', specKey: 'cm_power_system', name: '380V 三相供电框 & 48V 直流母排', uRange: '~42 kW/柜', color: '#f59e0b', short: 'N+1 冗余电源模块 · 全阵 16 柜合 ~559 kW' }
  ],
  node_910c: [
    { id: 'node_910c_chips', specKey: 'cm_910c_chip', name: '8× 昇腾 910C 双芯 NPU 模组', uRange: '1 TB HBM', color: '#e11d48', short: '单卡 128 GB HBM @ 3.2 TB/s · ~600 W TDP' },
    { id: 'node_coldplates', specKey: 'cm_coldplate', name: '全覆盖微通道紫铜液冷板模组', uRange: '双芯直触', color: '#38bdf8', short: '精准覆盖 8 颗双芯 910C 与周围 HBM/VRM' },
    { id: 'node_kunpeng', specKey: 'cm_kunpeng920', name: '4× 鲲鹏 920 主机 CPU 阵列', uRange: 'Arm64 主控', color: '#a855f7', short: '2:1 配比驱动 8 卡 NPU · 内存池化协同调度' },
    { id: 'node_lpo_front', specKey: 'cm_lpo_optics', name: '前部 400G OSFP LPO 光口阵列', uRange: '392单/784双', color: '#00f5d4', short: '每颗 910C 经 LPO 全光接入 UB 内存语义域' }
  ],
  ub_rack: [
    { id: 'ub_blades', specKey: 'cm_ub_switch_blade', name: '高密灵衢 UB 全光交换刀片阵列', uRange: '无阻塞核心', color: '#f97316', short: '单跳全互联 384× 910C 与 192× 鲲鹏 920' },
    { id: 'ub_transceivers', specKey: 'cm_lpo_optics', name: '1,728× 400G LPO 硅光模块/柜', uRange: '4柜合 6,912', color: '#00f5d4', short: '去 DSP 线性直驱光引擎 · 功耗骤降 40%+' },
    { id: 'ub_fans', specKey: 'cm_ub_airflow', name: '背部高风量冗余散热风扇墙', uRange: '纯风冷优化', color: '#38bdf8', short: '专为高密光模块前维护与恒温散热设计' },
    { id: 'ub_power', specKey: 'cm_power_system', name: '双路冗余开关电源框', uRange: '47U 交换柜', color: '#f59e0b', short: '保障全光总线 7×24 零中断运行' }
  ]
};

export const CM384_SPECS = {
  pod_overview: {
    category: '16-RACK ALL-OPTICAL SUPERPOD',
    title: '华为 CloudMatrix 384 (Atlas 900 A3)',
    subtitle: '12 液冷计算柜 + 4 风冷 UB 光交换柜 · 384× 昇腾 910C + 192× 鲲鹏 920',
    specs: [
      { k: 'BF16/FP16 稠密', v: '~300–307.2 PF' },
      { k: '整套总 HBM', v: '49.2 TB (1.2 PB/s)' },
      { k: '全光 Scale-Up', v: '384 卡统一域 (UB)' },
      { k: 'LPO 硅光总数', v: '6,912× 400G OSFP' },
      { k: '单卡 UB 带宽', v: '392单 / 784双 GB/s' },
      { k: '整套总功耗', v: '~559 kW (液+风混冷)' }
    ],
    desc: '华为 CloudMatrix 384 以「以系统换单芯、以光代铜」的颠覆性架构，用 16 个 47U 标准机柜（12 计算 + 4 总线）和 6,912 颗 400G LPO 硅光模块，将 384 颗国产昇腾 910C 与 192 颗鲲鹏 920 融为一台拥有 49.2 TB 统一内存池、~300 PF BF16 稠密算力的超级计算节点。',
    actionLabel: '▣ 拆解单座 47U 液冷计算柜 (32× 910C)',
    actionMode: 'compute_rack',
    subparts: [
      { id: 'cm_compute_left', name: '12× 液冷计算柜 (48 节点)', detail: '384× 910C + 192× 鲲鹏 920', mode: 'compute_rack' },
      { id: 'cm_ub_center', name: '4× 灵衢 UB 全光交换柜', detail: '全光内存语义互连中心 (风冷)', mode: 'ub_rack' },
      { id: 'cm_fiber_bridge', name: '6,912× 400G LPO 光纤网络', detail: '去 DSP 硅光突破铜缆距离极限', mode: 'ub_rack' },
      { id: 'cm_liquid_trunk', name: '12液冷 + 4风冷 混合散热系统', detail: '整阵 ~559 kW 三相供电与冷媒循环', mode: 'compute_rack' }
    ]
  },
  compute_rack_overview: {
    category: '47U LIQUID-COOLED COMPUTE RACK',
    title: 'Atlas 900 A3 单液冷计算柜',
    subtitle: '47U (2250×600×1150mm) · 4× 8卡节点 = 32× 昇腾 910C + 16× 鲲鹏 920',
    specs: [
      { k: '单柜 NPU 规模', v: '32× 昇腾 910C' },
      { k: '单柜 CPU 规模', v: '16× 鲲鹏 920' },
      { k: '单柜 HBM 显存', v: '4,096 GB (4 TB)' },
      { k: '单柜 BF16 算力', v: '~25.6 PFLOPS 稠密' },
      { k: '单柜光口输出', v: '576× 400G LPO' },
      { k: '单柜散热模式', v: '直触紫铜冷板液冷' }
    ],
    desc: '整套 CloudMatrix 384 包含 12 座完全对称的 47U 液冷计算柜（左右各 6 柜）。每柜装载 4 台 8 卡 Atlas 900 A3 液冷节点，全部 NPU 通过前部高密 400G LPO 光纤汇聚至柜顶光桥架，直奔中央 4 座 UB 总线柜。',
    actionLabel: '❖ 钻取单台 8卡 910C 液冷节点主板',
    actionMode: 'node_910c',
    subparts: [
      { id: 'rack_nodes', name: '4× 8卡 Atlas 900 A3 计算节点', detail: '32× 910C + 16× 鲲鹏 920' },
      { id: 'rack_optics', name: '576 路 400G LPO 柜顶光配线', detail: '全光上联中央 4 座 UB 交换柜' },
      { id: 'rack_manifolds', name: '双路不锈钢液冷分水器', detail: '蓝进红出盲插快接头' },
      { id: 'rack_power', name: '380V 三相供电与 48V 母排', detail: '单柜 ~42 kW 冗余供电' }
    ]
  },
  node_overview: {
    category: 'ATLAS 900 A3 · 8-NPU COMPUTE NODE',
    title: '8卡 昇腾 910C 液冷计算节点',
    subtitle: '8× 双芯 910C (1 TB HBM) + 4× 鲲鹏 920 + 400G LPO 全光 UB 接口',
    specs: [
      { k: 'NPU 配置', v: '8× 昇腾 910C (双芯)' },
      { k: 'CPU 配置', v: '4× 鲲鹏 920' },
      { k: '节点总 HBM', v: '1,024 GB (1 TB)' },
      { k: '节点显存带宽', v: '25.6 TB/s 聚合' },
      { k: '单卡 UB 带宽', v: '392单 / 784双 GB/s' },
      { k: '节点典型功耗', v: '~9–10 kW (液冷)' }
    ],
    desc: '单台 Atlas 900 A3 节点集成了 8 颗双芯封装的昇腾 910C 与 4 颗鲲鹏 920（CPU:NPU = 1:2 高配比）。与传统 PCIe 8 卡机最大不同在于：它无需庞大的柜内铜背板，而是直接通过前置 400G LPO 硅光接口把 8 颗 910C 暴露给整个 384 卡全光灵衢总线！',
    subparts: [
      { id: 'node_910c_chips', name: '8× 昇腾 910C 双芯 NPU', detail: '每卡 128 GB HBM · 3.2 TB/s · ~600W' },
      { id: 'node_coldplates', name: '微通道全覆盖紫铜冷板', detail: '紧贴 16 颗 910C 裸晶与 64 颗 HBM' },
      { id: 'node_kunpeng', name: '4× 鲲鹏 920 Arm CPU', detail: '四路协同 · 支撑 PD 分离与池化调度' },
      { id: 'node_lpo_front', name: '前置 400G LPO 硅光引擎', detail: '单卡 392单/784双 GB/s 接入 UB' }
    ]
  },
  ub_rack_overview: {
    category: '47U AIR-COOLED UB OPTICAL SWITCH RACK',
    title: '灵衢 UnifiedBus 全光总线交换柜',
    subtitle: '中央 4 柜协同 · 承接 6,912 路 400G LPO 硅光 · 384 卡对等统一寻址',
    specs: [
      { k: '总线柜数量', v: '4× 47U (居于矩阵中央)' },
      { k: '单柜承载光口', v: '1,728× 400G LPO' },
      { k: '4柜聚合光口', v: '6,912× 400G OSFP LPO' },
      { k: '互连拓扑语义', v: '全对等内存语义 (UB)' },
      { k: '总线柜散热', v: '纯风冷 (高静压风道)' },
      { k: '核心软件赋能', v: 'xDeepServe / PD 分离' }
    ],
    desc: '如果说 GB300 NVL72 用背部铜缆背板「捆紧」72 颗 GPU，那么 CloudMatrix 384 就用中央这 4 座纯风冷的灵衢 UB 全光交换柜，把 12 座计算柜里的 384 颗 910C 与 192 颗鲲鹏 920 拉进了同一个低延迟全光内存池！',
    subparts: [
      { id: 'ub_blades', name: '灵衢 UB 核心交换刀片', detail: '高基数无阻塞 Load/Store 内存转发' },
      { id: 'ub_transceivers', name: '1,728× 400G LPO 硅光口/柜', detail: '去 DSP 低功耗低延迟线性直驱光学' },
      { id: 'ub_fans', name: '背部热插拔高风量风扇墙', detail: '确保高密光模块稳定低于 65°C' },
      { id: 'ub_power', name: '双路冗余开关电源架', detail: '保障 384 卡超节点互联心脏零宕机' }
    ]
  }
};

export const CM384_SUBPARTS = {
  cm_compute_wing: {
    category: '12× LIQUID COMPUTE RACKS',
    title: '12 座 47U 液冷计算柜 (左右各 6 柜)',
    subtitle: '48 台 8卡节点 · 384× 昇腾 910C + 192× 鲲鹏 920',
    specs: [
      { k: '计算柜总数', v: '12 座 (6左 + 6右对称)' },
      { k: '总 NPU 数量', v: '384× 昇腾 910C' },
      { k: '总 CPU 数量', v: '192× 鲲鹏 920' },
      { k: '总 HBM 容量', v: '49.2 TB (49,152 GB)' }
    ],
    desc: '12 座液冷计算柜对称排列在中央 4 座光交换柜两侧，使最远机柜到中央交换柜的光纤跳线长度控制在数米内，同时通过高密直触液冷把单柜功率密度压在 ~42 kW 的高效区间。'
  },
  cm_ub_racks: {
    category: '4× CENTRAL UB BUS RACKS',
    title: '中央 4 座 灵衢 UB 全光交换柜',
    subtitle: 'CloudMatrix 384 突破 72 卡机柜极限的「神经中枢」',
    specs: [
      { k: '机柜位置', v: '矩阵正中央 (4 座并排)' },
      { k: '总 LPO 端口', v: '6,912× 400G OSFP LPO' },
      { k: '散热模式', v: '纯风冷 (便于光模块运维)' },
      { k: '互连协议', v: '华为灵衢 UnifiedBus (UB)' }
    ],
    desc: '全光总线交换柜彻底打破了「铜缆最长 2 米」的物理魔咒——把 Scale-Up 域从单柜 72 卡一口气扩张到跨 16 柜的 384 卡！任何一颗 910C 都能像读写本地显存一样访问另外 383 颗 910C 的 HBM。'
  },
  cm_lpo_optics: {
    category: 'ALL-OPTICAL INTERCONNECT',
    title: '6,912× 400G OSFP LPO 硅光引擎',
    subtitle: '去 DSP 线性直驱光模块 — 以光代铜的核心底牌',
    specs: [
      { k: '整套模块总数', v: '6,912 颗 (400G OSFP)' },
      { k: '关键技术', v: 'LPO (去 DSP 线性直驱)' },
      { k: '功耗与延迟优势', v: '比传统 DSP 光模块降功耗 ~40%+' },
      { k: '单卡聚合 UB', v: '392单 / 784双 GB/s' }
    ],
    desc: '传统 400G/800G 光模块内部必须塞一颗高功耗 DSP 芯片做信号恢复（单颗耗电 10–15W、增加上百纳秒延迟）。CloudMatrix 384 在跨机柜短距全光场景大规模采用 LPO（Linear-Drive Pluggable Optics），去掉了光模块里的 DSP，靠交换芯片和 NPU 自身 SerDes 直接驱动硅光引擎，一举省下数万瓦功耗并把延迟压到接近铜缆水平！'
  },
  cm_cooling_hybrid: {
    category: 'HYBRID THERMAL ARCHITECTURE',
    title: '12 液冷 + 4 风冷 混合散热架构',
    subtitle: '按发热量精准分工：高密芯片走液冷，高密光口走风冷',
    specs: [
      { k: '12 座计算柜', v: '直触微通道紫铜冷板液冷' },
      { k: '4 座总线柜', v: '高静压全风冷 (防凝露/易插拔)' },
      { k: '整阵最大功耗', v: '~559 kW (380V 三相)' },
      { k: '单卡 TDP', v: '~600 W (910C 双芯)' }
    ],
    desc: '并非所有机柜都要盲目上液冷：384 颗 910C 发热量巨大，由 12 座液冷计算柜的蓝进/红出冷媒集管高效带走；而中央 4 座交换柜插满了上千颗需要运维热插拔的 400G LPO 光模块，采用纯风冷设计既避免漏液风险，又让光模块表面散热极其顺畅。'
  },
  cm_910c_chip: {
    category: 'DUAL-DIE DOMESTIC AI ACCELERATOR',
    title: '华为 昇腾 Ascend 910C (双芯封装)',
    subtitle: '达芬奇 v2 架构 · 128 GB HBM · 3.2 TB/s · ~750–800 TFLOPS BF16',
    specs: [
      { k: '芯片封装', v: '双芯合封 (2× 910B 级裸晶)' },
      { k: 'BF16/FP16 稠密', v: '~750–800 TFLOPS/卡' },
      { k: 'HBM 显存规格', v: '128 GB · 3.2 TB/s' },
      { k: '单卡 UB 带宽', v: '392单 / 784双 GB/s' },
      { k: '单卡热设计功耗', v: '~600 W (液冷直触)' },
      { k: '整套 384 卡聚合', v: '~300 PF · 49.2 TB HBM' }
    ],
    desc: '昇腾 910C 采用国产先进封装将两颗计算裸晶高密互连在同一基板上，单卡实现约 750–800 TFLOPS BF16 稠密算力与 128 GB HBM（3.2 TB/s 带宽）。虽然单卡算力与带宽低于 NVIDIA Blackwell（约 1/3 级），但通过 CloudMatrix 384 的 384 卡全光超节点，总算力（~300 PF vs 180 PF）和总显存（49.2 TB vs 20.7 TB）反超单柜 NVL72！'
  },
  cm_coldplate: {
    category: 'DIRECT-TO-CHIP COLD PLATE',
    title: '微通道紫铜直触液冷板',
    subtitle: '高导热铜底覆盖双芯 910C、HBM 堆栈与供电 VRM',
    specs: [
      { k: '材质工艺', v: '紫铜铲齿微通道 + 不锈钢波纹管' },
      { k: '单卡解热能力', v: '> 650 W 持续满载' },
      { k: '连接方式', v: '盲插防滴漏快速接头 (QD)' },
      { k: '防漏保护', v: '全管路负压/漏液传感监控' }
    ],
    desc: '每台 Atlas 900 A3 节点内部采用并联微通道紫铜冷板，直接贴合 8 颗双芯 910C 芯片与周边高热 HBM/供电模组，将高密热负荷零风阻导入机柜后部集管。'
  },
  cm_kunpeng920: {
    category: 'HOST ARM64 PROCESSOR',
    title: '华为 鲲鹏 920 主机处理器 (全阵 192 颗)',
    subtitle: '每 8 卡节点配 4 颗鲲鹏 920 · CPU 与 NPU 统一接入灵衢总线',
    specs: [
      { k: '单节点配置', v: '4× 鲲鹏 920 (全阵 192 颗)' },
      { k: 'CPU : NPU 配比', v: '1 : 2 (与 GB300 NVL72 相同!)' },
      { k: '核心定位', v: '数据预处理、KV-Cache 池化与调度' },
      { k: '全栈自主', v: 'Armv8 自研核 + 欧拉 openEuler' }
    ],
    desc: '和 NVIDIA GB300 NVL72（36 Grace : 72 B300）惊人一致，CloudMatrix 384 同样采用了 1:2 的高 CPU 配比（192 颗鲲鹏 920 : 384 颗昇腾 910C），使 CPU 内存池也能通过灵衢 UB 总线直接参与千亿大模型推理的 KV-Cache 卸载与 PD 分离调度。'
  },
  cm_ub_switch_blade: {
    category: 'UNIFIEDBUS OPTICAL SWITCH BLADE',
    title: '灵衢 UB 核心全光交换刀片',
    subtitle: '支持原生 Load/Store 内存语义的高基数交换芯片',
    specs: [
      { k: '协议层特性', v: '内存语义 + RDMA + 集合通信融合' },
      { k: '单域覆盖规模', v: '384× 910C + 192× 鲲鹏 920' },
      { k: '典型推理优化', v: 'DeepSeek R1/V3 大规模 EP 专家并行' },
      { k: '故障隔离', v: '端口级快速路由收敛与热插拔维护' }
    ],
    desc: '传统以太网/InfiniBand 交换机只能按「发快递包裹」的方式传网络数据包；而灵衢 UB 交换刀片支持内存级 Load/Store 语义，让 DeepSeek-R1 671B 这类超大规模 MoE 模型把 256+ 个专家直接摊平在 384 颗 NPU 上执行一步到位的 All-to-All 通信！'
  },
  cm_ub_airflow: {
    category: 'OPTICAL RACK COOLING',
    title: '总线交换柜高静压风冷墙',
    subtitle: '前吸后排强风道，保障 1,728 颗 LPO 光模块恒温工作',
    specs: [
      { k: '散热策略', v: '纯风冷前吸后排 (热插拔冗余风扇)' },
      { k: '核心考量', v: '硅光激光器对温度敏感且需高频维护' },
      { k: '单柜光口密度', v: '1,728× 400G OSFP LPO' },
      { k: '运维友好度', v: '免放水拆管 · 单模块秒级热插拔' }
    ],
    desc: '硅光模块的激光发射端极度看重工作温度稳定性，同时 6,912 根光纤连接在运维周期内需要便捷插拔。4 座总线交换柜保留纯风冷强风道，兼顾了散热可靠性与数据中心实际运维效率。'
  },
  cm_power_system: {
    category: '559 kW POWER INFRASTRUCTURE',
    title: '三相 380V 供电框与高密直流母排',
    subtitle: '整阵 16 柜合计 ~559 kW (单计算柜 ~42 kW)',
    specs: [
      { k: '整套总功耗', v: '~559 kW (16 柜合计)' },
      { k: '配电制式', v: '中国数据中心标准 380V 三相 AC' },
      { k: '对比 NVL72', v: '~4× NVL72 功耗换取 1.67× BF16 + 2.4× HBM' },
      { k: '工程意义', v: '单柜 ~42 kW 比 140 kW 机柜更易落地' }
    ],
    desc: '很有趣的工程权衡：虽然 CloudMatrix 384 整套总功耗达 ~559 kW（约 4 倍于单柜 NVL72），但分摊到 16 座机柜后，单座计算柜仅 ~42 kW！相比单柜动辄 132–142 kW 的 GB300 NVL72，它对国内现有数据中心机房的承重和单柜供配电改造门槛反而更低。'
  }
};

export const CM384_GUIDES = {
  pod_overview: {
    plain: '如果说英伟达 GB300 靠一颗极强芯片把 72 张卡「塞进 1 个 140kW 液冷柜」，华为 CloudMatrix 384 则走「以系统换单芯、以光代铜」路线：用 16 个机柜 + 6,912 颗 400G 硅光模块，把 384 颗昇腾 910C 融成一台 49.2 TB 超大显存的「超级巨无霸」！',
    flow: [{ t: '左 6 液冷计算柜 (192卡)', c: '#e11d48' }, { t: '6,912× 400G LPO 全光', c: '#00f5d4' }, { t: '中 4 风冷 UB 总线柜', c: '#f97316' }, { t: '右 6 液冷计算柜 (192卡)', c: '#e11d48' }],
    deep: '受先进光刻工艺限制，单颗 910C 算力与 HBM 带宽约为 Blackwell 的 1/3，但华为利用全光 UnifiedBus (灵衢) 突破铜缆 2 米物理极限，将 Scale-Up 域直接放大 5.3 倍至 384 卡，实现 ~300 PF BF16 稠密算力（约 1.67× NVL72）与 49.2 TB 统一 HBM 池（约 2.37× NVL72）。'
  },
  compute_rack_overview: {
    plain: '12 座计算柜每一座都像「4 层高的液冷芯片公寓」：里面住着 4 台 8 卡节点共 32 颗 910C，靠背后的蓝红水管降温，头顶伸出 576 根高速光纤连向中央交换柜。',
    flow: [{ t: '4× 8卡 910C 节点', c: '#e11d48' }, { t: '32× 910C + 16× 鲲鹏 920', c: '#a855f7' }, { t: '576 路 400G LPO 上联', c: '#00f5d4' }],
    deep: '单座 47U 计算柜功耗约 42 kW，采用盲插液冷分水器直触降温，标准 600mm 宽机柜尺寸完美适配国内外主流数据中心列间通道与承重规范。'
  },
  node_overview: {
    plain: '拆开一台 Atlas 900 A3 节点：8 颗双芯 910C 盖着紫铜液冷板，4 颗鲲鹏 920 在旁边打下手，最神奇的是前面板密密麻麻的 400G 光口——把这 8 张卡瞬间接入 384 卡大家庭！',
    flow: [{ t: '8× 910C (1 TB HBM)', c: '#e11d48' }, { t: '4× 鲲鹏 920 协同', c: '#a855f7' }, { t: '392单/784双 GB/s UB 光口', c: '#00f5d4' }],
    deep: '节点内每颗 910C 具备 128 GB HBM（3.2 TB/s）与 392 GB/s 单向（784 GB/s 双向）D2D UB 互连带宽，与 4 颗鲲鹏 920 组成 1:2 黄金配比。'
  },
  ub_rack_overview: {
    plain: '这 4 座站在矩阵最中间的机柜就是整个超节点的「全光立交桥」：不插水管只吹强风，插满 6,912 颗 400G 硅光模块，让 384 颗芯片一跳直达彼此显存！',
    flow: [{ t: '12 计算柜光纤汇入', c: '#00f5d4' }, { t: '4× 风冷 UB 交换柜', c: '#f97316' }, { t: '384 卡全对等内存语义', c: '#e11d48' }],
    deep: '通过无阻塞全光 UB 交换平面与 LPO 去 DSP 线性直驱光引擎，大幅压低光互联功耗与端到端时延，使 DeepSeek MoE 的 384 卡专家并行（EP）与 PD 分离推理发挥极致吞吐。'
  },
  cm_compute_wing: {
    plain: '左右对称摆放的 12 座液冷计算柜就是算力主力军，总共装下 384 颗昇腾 910C 和 192 颗鲲鹏 920！',
    flow: [{ t: '左 6 柜 (192× 910C)', c: '#e11d48' }, { t: '对称缩短光纤距', c: '#00f5d4' }, { t: '右 6 柜 (192× 910C)', c: '#e11d48' }],
    deep: '6+4+6 的中心辐射对称排布，将最外侧计算柜到中央 UB 交换柜的物理距离压至最短，极大降低 6,912 条 LPO 光纤链路的衰减与线缆管理复杂度。'
  },
  cm_ub_racks: {
    plain: '中央这 4 座机柜负责把 384 颗芯片连成「一张大主板」——没有它们，12 座计算柜就只是 48 台各自为战的普通服务器。',
    flow: [{ t: '6,912× 400G LPO', c: '#00f5d4' }, { t: 'UB 交换矩阵', c: '#f97316' }, { t: '49.2 TB 全局统一显存池', c: '#e11d48' }],
    deep: 'UnifiedBus (灵衢) 突破 PCIe 与传统以太网边界，在硬件层提供细粒度内存读写（Load/Store）与全局统一编址能力。'
  },
  cm_lpo_optics: {
    plain: '铜线传高速信号最多只能拉 2 米（像 GB300 只能绑 1 个机柜）；华为把 6,912 根铜线全换成「去掉耗电 DSP 的 LPO 硅光光纤」，一口气拉通 16 个机柜！',
    flow: [{ t: 'NPU SerDes 直驱', c: '#e11d48' }, { t: '400G LPO 无 DSP 光引擎', c: '#00f5d4' }, { t: '省电 ~40% · 极低时延', c: '#22c55e' }],
    deep: 'LPO 省去光模块内部昂贵且高功耗的 DSP 芯片，依赖两侧主机芯片的高性能 SerDes 均衡能力，在数据中心短距全光场景实现功耗、成本与纳秒级延迟三赢。'
  },
  cm_cooling_hybrid: {
    plain: '非常聪明的「按需降温」：发热狂魔 910C 所在的 12 个计算柜全上液冷水管；插满几千个光模块的 4 个交换柜继续吹风冷，好修又不怕漏水！',
    flow: [{ t: '12 计算柜 → 紫铜液冷板', c: '#38bdf8' }, { t: '4 总线柜 → 高风量风冷', c: '#f97316' }, { t: '合 ~559 kW 稳态运行', c: '#f59e0b' }],
    deep: '单计算柜约 42 kW 的液冷负荷对国内主流智算中心冷机/CDU 极其友好，降低了部署门槛。'
  },
  cm_910c_chip: {
    plain: '昇腾 910C 把两颗国产大芯片并排封装在一块基板上，单卡自带 128 GB 高速 HBM 显存，是当前国产大模型训练与 DeepSeek 满血推理的核心主力！',
    flow: [{ t: '双 Compute Die 封装', c: '#e11d48' }, { t: '128 GB HBM @ 3.2 TB/s', c: '#00f5d4' }, { t: '~750–800 TF BF16', c: '#facc15' }],
    deep: '采用达芬奇 v2 架构双芯合封，~600W TDP，单卡提供 392 GB/s 单向 / 784 GB/s 双向 UB 互连，384 卡聚合总 HBM 带宽高达 ~1.2 PB/s。'
  },
  cm_coldplate: {
    plain: '紧贴芯片背面的「紫铜水袋」，里面刻着发丝级微水道，冷却液流过瞬间把 600W 热量带走。',
    flow: [{ t: '910C 600W 发热', c: '#e11d48' }, { t: '紫铜微通道冷板', c: '#f97316' }, { t: '机柜红热回水管', c: '#38bdf8' }],
    deep: '并联微通道冷板降低单节点流阻，确保同一节点内前后两排 910C 芯片温差控制在极小范围内，防止降频。'
  },
  cm_kunpeng920: {
    plain: '每 2 张昇腾 910C 就配 1 颗鲲鹏 920 当「大管家」，不仅管系统调度，它的超大主机内存还能借给大模型存对话历史（KV-Cache）！',
    flow: [{ t: '4× 鲲鹏 920 / 节点', c: '#a855f7' }, { t: '192 颗 CPU 内存池', c: '#38bdf8' }, { t: 'xDeepServe PD 协同', c: '#e11d48' }],
    deep: '192 颗鲲鹏 920 同样挂在灵衢总线域内，构成计算与存储分离、Prefill 与 Decode 解耦的异构统一内存架构。'
  },
  cm_ub_switch_blade: {
    plain: 'UB 交换刀片就像「记忆力超群的超高速路由器」，不走繁琐的网络协议栈，直接帮 384 张卡互相读写显存！',
    flow: [{ t: '源 910C 内存读写请求', c: '#e11d48' }, { t: 'UB 交换 ASIC 单跳转发', c: '#f97316' }, { t: '目标 910C HBM 直达', c: '#00f5d4' }],
    deep: '在 MoE 万亿大模型推理中，单跳低延迟的全对等 All-to-All 转发使 Decode 阶段单卡吞吐大幅跃升。'
  },
  cm_ub_airflow: {
    plain: '交换柜背后的强力排风扇阵列，给 1,728 颗高速光模块持续吹风降温，维护光模块直接拔插不用关水阀。',
    flow: [{ t: '前部 1,728 LPO 进风', c: '#00f5d4' }, { t: '穿过 UB 交换刀片', c: '#f97316' }, { t: '背部风扇墙强排', c: '#38bdf8' }],
    deep: 'LPO 光模块的激光器温漂控制高度依赖稳定均匀的前后压差风道。'
  },
  cm_power_system: {
    plain: '整套 16 柜满载吃电约 559 千瓦（差不多 4 台 GB300 机柜），但因为分散在 16 个柜子里，每个机柜才 42 千瓦，国内普通液冷机房都能直接接电！',
    flow: [{ t: '380V 三相交流输入', c: '#f59e0b' }, { t: '48V 冗余直流母排', c: '#fbbf24' }, { t: '单计算柜 ~42 kW', c: '#e11d48' }],
    deep: '高系统功耗换取单机柜适中热密度（~42 kW vs 140 kW），避免了海外超大功率单柜改造周期。'
  }
};

export const CM384_BANDWIDTH_LINKS = {
  pod: [
    { group: 'ub', color: '#00f5d4', value: '6,912× 400G LPO', title: '全光灵衢 UB Scale-Up 矩阵', sub: '12 计算柜 ↔ 4 总线柜 · 384 卡全互联', from: new THREE.Vector3(-2.6, 2.25, 0), to: new THREE.Vector3(-0.35, 2.25, 0), fromOff: new THREE.Vector3(-0.35, 0.35, 0), toOff: new THREE.Vector3(0, 0.35, 0.45), arcVec: new THREE.Vector3(0, 0.72, 0.25), radius: 0.022 },
    { group: 'ub', color: '#f97316', value: '392单 / 784双 GB/s', title: '单卡 910C 灵衢 UB 带宽', sub: '384 卡共享 49.2 TB 统一内存语义域', from: new THREE.Vector3(0.35, 2.25, 0), to: new THREE.Vector3(2.6, 2.25, 0), fromOff: new THREE.Vector3(0, 0.35, 0.45), toOff: new THREE.Vector3(0.35, 0.35, 0), arcVec: new THREE.Vector3(0, 0.72, 0.25), radius: 0.022 },
    { group: 'memory', color: '#e11d48', value: '~1.2 PB/s HBM 聚合', title: '384× 昇腾 910C 全局显存池', sub: '49.2 TB HBM (单卡 128 GB @ 3.2 TB/s)', from: new THREE.Vector3(-3.8, 1.15, 0.55), to: new THREE.Vector3(-1.45, 1.15, 0.55), fromOff: new THREE.Vector3(-0.4, 0, 0), toOff: new THREE.Vector3(-0.2, 0, 0), arcVec: new THREE.Vector3(0, 0.35, 0.55), radius: 0.018 },
    { group: 'power', color: '#38bdf8', value: '~559 kW (12液+4风)', title: '混合散热 + 380V 三相供电', sub: '单计算柜 ~42 kW 液冷 · 4 座总线柜纯风冷', from: new THREE.Vector3(1.5, 0.9, -0.55), to: new THREE.Vector3(3.8, 0.9, -0.55), fromOff: new THREE.Vector3(0.2, 0, -0.2), toOff: new THREE.Vector3(0.4, 0, -0.2), arcVec: new THREE.Vector3(0, 0.25, -0.55), radius: 0.016 }
  ],
  compute_rack: [
    { group: 'ub', color: '#00f5d4', value: '576× 400G LPO/柜', title: '单计算柜全光上联中央 UB 柜', sub: '32 颗 910C × 392单/784双 GB/s UB', from: new THREE.Vector3(0, 1.35, 0.45), to: new THREE.Vector3(0, 2.28, 0.45), fromOff: new THREE.Vector3(0, 0, 0.25), toOff: new THREE.Vector3(0, 0.32, 0.25), arcVec: new THREE.Vector3(0.48, 0.1, 0.4), radius: 0.018 },
    { group: 'memory', color: '#e11d48', value: '102.4 TB/s 聚合 HBM', title: '单柜 4× 8卡节点 (32× 910C)', sub: '总计 4,096 GB (4 TB) HBM · ~25.6 PF BF16', from: new THREE.Vector3(-0.32, 0.95, 0.32), to: new THREE.Vector3(0.32, 1.65, 0.32), fromOff: new THREE.Vector3(0, 0, 0.25), toOff: new THREE.Vector3(0, 0, 0.25), arcVec: new THREE.Vector3(-0.55, 0, 0.35), radius: 0.016 },
    { group: 'power', color: '#38bdf8', value: '~42 kW 液冷循环', title: '蓝冷进 / 红热出双不锈钢集管', sub: '直触 32 颗 910C 紫铜微通道冷板', from: new THREE.Vector3(-0.26, 0.35, -0.45), to: new THREE.Vector3(0.26, 1.95, -0.45), fromOff: new THREE.Vector3(-0.25, 0, -0.3), toOff: new THREE.Vector3(0.25, 0, -0.3), arcVec: new THREE.Vector3(0, 0, -0.5), radius: 0.015 }
  ],
  node_910c: [
    { group: 'memory', color: '#00f5d4', value: '3.2 TB/s / 卡 (HBM)', title: '单颗 910C 128 GB HBM 显存', sub: '单节点 8 卡合 1 TB HBM · 25.6 TB/s 聚合', from: new THREE.Vector3(-0.48, 0.08, -0.18), to: new THREE.Vector3(-0.16, 0.08, -0.18), fromOff: new THREE.Vector3(0, 0.06, 0), toOff: new THREE.Vector3(0, 0.06, 0), arcVec: new THREE.Vector3(0, 0.28, 0), radius: 0.014 },
    { group: 'ub', color: '#f97316', value: '392单 / 784双 GB/s', title: '910C → 400G LPO 灵衢 UB 通道', sub: '全光接入中央 4 座 UB 总线柜 (384 卡域)', from: new THREE.Vector3(0.16, 0.08, 0.12), to: new THREE.Vector3(0.16, 0.08, 0.72), fromOff: new THREE.Vector3(0, 0.06, 0), toOff: new THREE.Vector3(0, 0.06, 0.28), arcVec: new THREE.Vector3(0.22, 0.3, 0), radius: 0.015 },
    { group: 'cpu', color: '#a855f7', value: '4× 鲲鹏 920 主控', title: '1:2 黄金 CPU:NPU 配比', sub: '支持 KV-Cache 内存池化与 PD 分离调度', from: new THREE.Vector3(-0.42, 0.08, -0.58), to: new THREE.Vector3(0.42, 0.08, -0.58), fromOff: new THREE.Vector3(0, 0.06, -0.18), toOff: new THREE.Vector3(0, 0.06, -0.18), arcVec: new THREE.Vector3(0, 0.28, -0.15), radius: 0.013 }
  ],
  ub_rack: [
    { group: 'ub', color: '#00f5d4', value: '1,728× 400G LPO/柜', title: '单座 UB 总线柜光吞吐', sub: '4 柜合 6,912× 400G OSFP LPO 去 DSP 硅光', from: new THREE.Vector3(-0.3, 0.65, 0.45), to: new THREE.Vector3(0.3, 1.85, 0.45), fromOff: new THREE.Vector3(0, 0, 0.25), toOff: new THREE.Vector3(0, 0, 0.25), arcVec: new THREE.Vector3(0, 0, 0.55), radius: 0.018 },
    { group: 'power', color: '#38bdf8', value: '前吸后排纯风冷', title: '高密 LPO 硅光专用散热风道', sub: '背部热插拔风扇墙 · 免水冷热维护', from: new THREE.Vector3(0, 1.25, 0.48), to: new THREE.Vector3(0, 1.25, -0.48), fromOff: new THREE.Vector3(0, 0, 0.25), toOff: new THREE.Vector3(0, 0, -0.32), arcVec: new THREE.Vector3(0.55, 0.2, 0), radius: 0.015 }
  ]
};

export const CM384_ROADMAP = [
  { step: '01', level: '小白入门', levelColor: '#22c55e', title: '看懂 16 柜「6+4+6」全光矩阵布局', summary: '为何华为要用 16 个机柜做超节点？左 6 + 右 6 是液冷计算柜（384 颗 910C），中间 4 个是纯风冷 UB 光交换柜，用 6,912 根光纤彻底打破铜缆 2 米限制！', keyFacts: ['12 液冷 + 4 风冷', '384× 昇腾 910C', '49.2 TB 全局 HBM'], jumpLabel: '▶ 查看 16 柜超节点全景 + 带宽流', jumpAction: { mode: 'pod', explode: 0.3, bandwidth: true } },
  { step: '02', level: '结构拆解', levelColor: '#38bdf8', title: '钻进单座 47U 液冷计算柜 (32× 910C)', summary: '每座计算柜装着 4 台 8 卡 Atlas 900 A3 节点、16 颗鲲鹏 920 和 576 路 LPO 光口，单柜 ~42 kW 液冷负荷对国内标准机房极度友好。', keyFacts: ['4× 8卡液冷节点', '4 TB HBM / 柜', '~42 kW 单柜功耗'], jumpLabel: '▶ 拆解单座 47U 液冷计算柜', jumpAction: { mode: 'compute_rack', explode: 0.65, bandwidth: false } },
  { step: '03', level: '核心主板', levelColor: '#e11d48', title: '透视 8卡 昇腾 910C 双芯主板爆炸图', summary: '掀起微通道紫铜液冷板，直视 8 颗双芯封装的昇腾 910C、4 颗鲲鹏 920 处理器与前置 400G LPO 硅光引擎的真实布局。', keyFacts: ['128 GB HBM @ 3.2 TB/s', '392单/784双 GB/s UB', '4× 鲲鹏 920 (1:2 配比)'], jumpLabel: '▶ 展开 8卡 910C 节点爆炸图', jumpAction: { mode: 'node_910c', explode: 0.78, bandwidth: true } },
  { step: '04', level: '架构师深潜', levelColor: '#f97316', title: '揭秘 4 座中央 UB 全光交换柜 & LPO', summary: '理解「去 DSP 线性直驱硅光 (LPO)」如何省电 40% 并压低延迟，以及如何支撑 DeepSeek-R1 671B 大规模专家并行（EP）与 PD 分离！', keyFacts: ['6,912× 400G LPO', '内存语义 Load/Store', '对比 GB300 / B200 / 950DT'], jumpLabel: '▶ 拆解 UB 全光总线交换柜', jumpAction: { mode: 'ub_rack', explode: 0.7, bandwidth: true } }
];
