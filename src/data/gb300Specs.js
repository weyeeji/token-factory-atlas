// Verified NVIDIA GB300 NVL72 (Blackwell Ultra) public engineering specs & component metadata

export const RACK_HIERARCHY = [
  {
    id: 'tor_mgmt',
    uRange: 'U47–U48',
    name: '2× SN2201 管理交换机',
    short: 'OOB ToR Switch',
    color: '#64748b',
    targetMode: 'rack',
    specKey: 'tor_mgmt'
  },
  {
    id: 'power_upper',
    uRange: 'U43–U46',
    name: '4× 上部 33kW 电源框',
    short: '132 kW Upper',
    color: '#f59e0b',
    targetMode: 'power',
    specKey: 'power_shelf'
  },
  {
    id: 'compute_upper',
    uRange: 'U33–U42',
    name: '10× 上部 GB300 计算托盘',
    short: '40× B300 / 20× Grace',
    color: '#76b900',
    targetMode: 'compute',
    specKey: 'compute_tray'
  },
  {
    id: 'switch_core',
    uRange: 'U24–U32',
    name: '9× 中央 NVLink 交换托盘',
    short: '18× NVSwitch 5',
    color: '#d4af37',
    targetMode: 'switch',
    specKey: 'switch_tray'
  },
  {
    id: 'compute_lower',
    uRange: 'U16–U23',
    name: '8× 下部 GB300 计算托盘',
    short: '32× B300 / 16× Grace',
    color: '#76b900',
    targetMode: 'compute',
    specKey: 'compute_tray'
  },
  {
    id: 'power_lower',
    uRange: 'U12–U15',
    name: '4× 下部 33kW 电源框',
    short: '132 kW Lower',
    color: '#f59e0b',
    targetMode: 'power',
    specKey: 'power_shelf'
  },
  {
    id: 'bbu_shelf',
    uRange: 'U08–U11',
    name: 'BBU / 超级电容储能框',
    short: '65 J/GPU 削峰',
    color: '#a855f7',
    targetMode: 'cooling',
    specKey: 'bbu_shelf'
  },
  {
    id: 'cooling_manifold',
    uRange: 'U01–U48',
    name: '红蓝液冷分水器 & CDU 接口',
    short: 'DLC 90% 液冷',
    color: '#0ea5e9',
    targetMode: 'cooling',
    specKey: 'cooling_manifold'
  },
  {
    id: 'nvlink_spine',
    uRange: 'Rear',
    name: 'NVLink 5 铜缆背板盒',
    short: '5,184 根无源铜缆',
    color: '#d97742',
    targetMode: 'cartridge',
    specKey: 'nvlink_spine'
  },
  {
    id: 'dc_busbar',
    uRange: 'Rear Center',
    name: '50V DC 双区 2800A 直流母排',
    short: '上下各 1400A 盲插',
    color: '#eab308',
    targetMode: 'power',
    specKey: 'dc_busbar'
  }
];

export const COMPONENT_SPECS = {
  rack_overview: {
    category: 'MGX 48U LIQUID-COOLED RACK',
    title: 'NVIDIA GB300 NVL72 整机柜',
    subtitle: '72× Blackwell Ultra GPU + 36× Grace CPU 机柜级 AI 超算',
    specs: [
      { k: '整柜尺寸 / 满配重', v: '2495×600×1068mm · 1.58t' },
      { k: 'FP4 峰值算力', v: '1.08稠 / 1.44稀 EF' },
      { k: 'FP8 / BF16 算力', v: '360/720 · 180/360 PF' },
      { k: '统一高速内存', v: '20.7TB HBM3e + 17.3TB' },
      { k: '柜内 NVLink 5', v: '65单 / 130双 TB/s' },
      { k: '跨柜出口 / 功耗', v: '57.6单 Tb/s · 142 kW' }
    ],
    desc: 'NVIDIA GB300 NVL72 基于 48U MGX / ORv3 架构打造，将 18 个 1U 计算托盘（上 10 + 下 8）与中央 9 个 1U NVLink 5 交换托盘通过背部无源铜缆背板盒融合为单个巨型 GPU 域。约 90% 热量通过微通道铜冷板与红蓝盲插液冷分水器直接带走。点击机柜任意部件可高亮并进入精细爆炸图。',
    actionLabel: '☍ 查看双机柜 144-GPU 互联拓扑',
    actionMode: 'dual',
    subparts: [
      { id: 'compute_upper', name: 'GB300 计算托盘 (18× 1U)', detail: '双 Bianca 主板 · 4× B300 + 2× Grace · 点击进入主板爆炸图', mode: 'compute' },
      { id: 'switch_core', name: 'NVLink 5 交换托盘 (9× 1U)', detail: '18× 第五代 NVSwitch ASIC · 130 TB/s 无阻塞交换', mode: 'switch' },
      { id: 'nvlink_spine', name: 'NVLink 铜缆背板盒 (Rear Spine)', detail: '5,184 根双轴无源铜缆 · 零光模块延迟', mode: 'cartridge' },
      { id: 'power_upper', name: '33 kW 直流电源框 (8× 1U)', detail: '48× 5.5kW 钛金电源模块 · 50V DC 中心母排供电', mode: 'power' },
      { id: 'cooling_manifold', name: '红蓝液冷分水器 & BBU 电容框', detail: '蓝色供液 / 红色回液盲插 QD 快接头 + 削峰超级电容', mode: 'cooling' },
      { id: 'dual_cluster_link', name: '双机柜 144-GPU 集群互联视图', detail: 'Quantum-X800 800G 轨道优化光纤 + In-Row CDU 液冷并联', mode: 'dual' }
    ]
  },

  dual_rack_overview: {
    category: 'SUPERPOD MINI-POD · 144× B300 GPU',
    title: '双 GB300 NVL72 机柜互联架构',
    subtitle: '柜内 NVLink 5 铜缆 (130 TB/s 双向) + 跨柜 800G 光纤 (144口 · 72根Y线或144根MPO)',
    specs: [
      { k: '双柜算力规模', v: '144× B300 · 2.88 EF FP4' },
      { k: '统一高速内存', v: '41.4TB HBM3e + 34.6TB' },
      { k: '跨柜计算带宽', v: '57.6单 / 115.2双 Tb/s' },
      { k: '计算网交换机', v: '1× Q3400 或 2× Q3200' },
      { k: '实际插线数 (计算)', v: '72根Y型线 / 144根MPO' },
      { k: '液冷与双柜功耗', v: '~255kW 并联 · 284 kW' }
    ],
    desc: '两台 GB300 NVL72 共有 144 个 800Gb/s ConnectX-8 口，单层叶交换机即可无阻塞打通（不需要 Spine）：极简方案仅需 1 台 4U Q3400（72 个双口 1.6T 笼子 = 144 口），若做 4 轨道物理隔离则用 2 台 2U Q3200（4×36口）或预留 4 台 Q3400 供未来扩容。物理线缆为 72 根 1拖2 Y型线或 144 根单口 MPO 光纤（绝非 288 根网线）。跨柜有效对传带宽为单向 57.6 Tb/s (7.2 TB/s) / 双向 115.2 Tb/s (14.4 TB/s)。',
    actionLabel: '← 返回单台 48U 机柜视图',
    actionMode: 'rack',
    subparts: [
      { id: 'dual_rail_optics', name: '800G 轨道优化光纤集群 (Rail 0–3)', detail: '144 条 800Gb/s OSFP 光缆 · 顶部桥架直连中央 Q3400' },
      { id: 'dual_net_rack', name: '中央 Quantum-X800 & Spectrum-X 网络柜', detail: '1× Q3400 (144口) 或 2× Q3200 (4×36口) + 2× SN5600 存储 + OOB' },
      { id: 'dual_cdu_loop', name: 'In-Row CDU 液冷分配单元 & 红蓝并联干管', detail: '600kW+ 闭式换热 · 蓝色并供 / 红色并回 + 隔离球阀' },
      { id: 'dual_power_busway', name: '顶部 A+B 双路 415V 三相封闭母线槽', detail: '284 kW 额定 / 310 kW 峰值冗余配电干线' },
      { id: 'dual_storage_oob', name: 'BlueField-3 存储光纤 & SN2201 管理上联', detail: '36× 400G DPU 存储卸载 + 双柜带外 BMC 监控汇聚' },
      { id: 'dual_rack_1', name: 'GB300 NVL72 机柜 #1 (Node 01–18)', detail: '72× B300 · 内部 130 TB/s NVLink 5 铜缆域 #1' },
      { id: 'dual_rack_2', name: 'GB300 NVL72 机柜 #2 (Node 19–36)', detail: '72× B300 · 内部 130 TB/s NVLink 5 铜缆域 #2' }
    ]
  },

  compute_tray: {
    category: '1U COMPUTE TRAY · BIANCA ARCHITECTURE',
    title: 'GB300 1U 计算托盘 & Bianca 主板',
    subtitle: '2× NVIDIA Grace CPU + 4× Blackwell Ultra B300 GPU',
    specs: [
      { k: '单托盘 GPU / CPU', v: '4× B300 + 2× Grace' },
      { k: 'HBM3e / LPDDR5X', v: '1.15 TB · 960 GB ECC' },
      { k: '跨柜计算网', v: '4× ConnectX-8 (800G XDR)' },
      { k: 'BF-3 双口隔离', v: '400G RoCEv2 + ≥200G带内' },
      { k: '官方本地存储', v: '4×3.84TB E1.S RAID0 + 1.92TB M.2' },
      { k: '前/后接口', v: '前LOM/BMC · 后4×NVL+50V+红蓝水口' }
    ],
    desc: '每个 1U 计算托盘内置两块对称布局的 Bianca 高层数 HDI 主板（共 2 颗 Grace CPU 与 4 颗 B300 双芯封装 GPU）。每颗 B300 由两颗满光罩尺寸硅片通过 10 TB/s NV-HBI 桥接，四周环绕 8 颗 12-Hi HBM3e 堆栈（288 GB）。上方覆盖微通道纯铜液冷板与内置红蓝分液管路，前端集成 ConnectX-8 800G SuperNIC 夹层卡与热插拔 E1.S NVMe 固态硬盘。',
    actionLabel: '❖ 打开计算托盘 & 主板精细爆炸图',
    actionMode: 'compute',
    subparts: [
      { id: 'part_b300', name: 'Blackwell Ultra B300 GPU (×4)', detail: '双光罩封装芯片 · 8× HBM3e (288GB/卡) · 10TB/s NV-HBI' },
      { id: 'part_grace', name: 'NVIDIA Grace CPU (×2)', detail: '72 核 Arm Neoverse V2 · 900 GB/s NVLink-C2C 一致性互联' },
      { id: 'part_bianca_pcb', name: '双 Bianca 高密度 HDI 主板', detail: '超低损耗高速 CCL 基材 · PCIe Gen6 & NVLink 5 差分走线' },
      { id: 'part_coldplate', name: '直触式微通道纯铜液冷组件', detail: '6 组精雕铜冷板 + 内置蓝/红管路 + 后部无滴漏 QD 快插阀' },
      { id: 'part_cx8', name: 'ConnectX-8 SuperNIC 夹层网卡 (×4)', detail: '单卡 800 Gb/s Quantum-X800 IB / Spectrum-X 以太网' },
      { id: 'part_bf3', name: 'BlueField-3 DPU & 前端 E1.S 存储', detail: '网络/安全/存储硬件卸载 + 8× 热插拔 E1.S NVMe SSD' },
      { id: 'part_nvlink_conn', name: '4× NVLink 5 盲插背板 & 50V 电源夹', detail: '每卡1个盲插块 (72链路/288对铜缆) + 50V DC 双区母排夹' }
    ]
  },

  switch_tray: {
    category: '1U NVLINK 5 SWITCH TRAY',
    title: 'NVLink 5 液冷交换托盘',
    subtitle: '9 个中央托盘构建 72 GPU 全互连无阻塞交换域',
    specs: [
      { k: '机柜配置数量', v: '9× 1U (位于 U24–U32)' },
      { k: '交换芯片 / 管理', v: '2× NVSwitch 5 · NMX-M 管理' },
      { k: '整柜总带宽', v: '65单 / 130双 TB/s 双向' },
      { k: '单 GPU 带宽', v: '900单 / 1,800双 GB/s (18链路)' },
      { k: '前面板端口 (Fig.6)', v: '2×COMe(NVOS)+BMC+Leak+USB' },
      { k: '散热与连接', v: '全液冷 · 背部盲插铜缆盒' }
    ],
    desc: '9 个 1U NVLink 交换托盘精准布置在机柜正中央（上方 10 个计算托盘，下方 8 个计算托盘），使背部无源铜缆走线长度最短且均衡。每托盘搭载 2 颗台积电 4NP 工艺第五代 NVSwitch ASIC，支持 NVIDIA SHARP 网内计算加速，实现 72 颗 B300 GPU 如同单颗巨型芯片般的统一内存访问。',
    actionLabel: '⇄ 打开 NVLink 交换托盘爆炸图',
    actionMode: 'switch',
    subparts: [
      { id: 'sw_asic', name: '第五代 NVSwitch ASIC (×2)', detail: '单芯片 500 亿晶体管 · 7.2 TB/s 双向交换容量' },
      { id: 'sw_coldplate', name: '双片式铜质液冷散热模块', detail: '直接覆盖两颗 NVSwitch ASIC 与周边供电 VRM' },
      { id: 'sw_pcb', name: '高速背板交换主板 PCB', detail: '超短路径低损耗 PCB 连接后部高密度盲插连接器阵列' },
      { id: 'sw_backplane', name: '背部高密度 NVLink 盲插端口', detail: '与背部铜缆背板盒直接盲插对接，无须任何前端跳线' }
    ]
  },

  nvlink_spine: {
    category: 'REAR PASSIVE COPPER BACKPLANE',
    title: 'NVLink 5 铜缆背板盒 (Cable Cartridge)',
    subtitle: '5,184 根高精度双轴铜缆 · 零光模块延迟全互连脊柱',
    specs: [
      { k: '铜缆总数', v: '5,184 根双轴铜缆 (>3.2 km)' },
      { k: '模块化架构', v: '模块化精密铝制盲插缆盒' },
      { k: '单通道速率', v: '200 Gbps PAM4 无源直连' },
      { k: '功耗节省', v: '相比光方案节省 ~20 kW/柜' },
      { k: '连接方式', v: '全盲插 (Blind-Mate) 对接' },
      { k: '维护特性', v: '前抽式托盘热插拔免拔线' }
    ],
    desc: 'GB300 NVL72 最具标志性的工程奇迹位于机柜背部：用模块化精密封装的 NVLink 铜缆背板盒取代传统数千根手工跳线。内部以精确弯曲半径排布超过 5,184 根高速同轴/双轴铜缆，连接全部 18 个计算托盘与 9 个中央交换托盘，不仅省去大量高功耗光模块，还让前部计算托盘实现“一推即连”。',
    actionLabel: '≋ 打开铜缆背板盒爆炸图',
    actionMode: 'cartridge',
    subparts: [
      { id: 'cart_shroud', name: 'CNC 铝制模块保护外壳', detail: '精准定位导轨，保障 5,184 根铜缆弯曲半径与 EMI 屏蔽' },
      { id: 'cart_bundles', name: '分层高速双轴铜缆束阵列', detail: '按上下计算区对称编织至中央 9 个交换托盘' },
      { id: 'cart_blocks', name: '浮动式高密度盲插连接器座', detail: '支持微米级自对准盲插，确保 200G PAM4 信号完整性' }
    ]
  },

  power_shelf: {
    category: '33 kW ORv3 POWER SHELF (×8)',
    title: '33 kW 1U 直流电源框 (共 8 框)',
    subtitle: '48× 5.5 kW 钛金热插拔电源 · 50V DC 母排供电',
    specs: [
      { k: '单框额定功率', v: '33 kW (6× 5.5 kW N冗余)' },
      { k: '整柜配置', v: '8× 1U (上 4 框 + 下 4 框)' },
      { k: '总装机容量', v: '264 kW · 内置扩容削峰储能' },
      { k: '前/后管理口', v: '前BMC板 · 后RJ45 Power Brake' },
      { k: '转换效率', v: '>97.5% 80PLUS Titanium' },
      { k: '输入 / 输出', v: '415V 三相 → 50V DC 双区母排' }
    ],
    desc: '为应对 GB300 NVL72 132–142 kW 标称功耗（峰值 155 kW+），机柜上下各布置 4 组 1U 33 kW 高密度电源框。每个电源框可热插拔 6 个 5.5 kW 钛金级 PSU 模块，统一将三相交流电转换为 50V 直流电，经由背部上下双区各 1400A（合共 2,800A）垂直铜母排直接输送至所有计算与交换托盘，消除托盘内部笨重的 AC-DC 转换电路。',
    actionLabel: '⚡ 打开 33kW 电源框爆炸图',
    actionMode: 'power',
    subparts: [
      { id: 'psu_modules', name: '6× 5.5 kW 热插拔钛金 PSU 模块', detail: '前抽式独立把手与状态灯，单模块故障在线秒级更换' },
      { id: 'psu_backplane', name: '高压三相 AC 分配背板 & 控制板', detail: '集成智能均流管理与 PMBus 遥测监控' },
      { id: 'psu_busbar_clip', name: '50V DC 中心母排大电流刀片接口', detail: '大电流镀银铜夹直接咬合机柜双区 2,800A 垂直直流母排' }
    ]
  },

  cooling_manifold: {
    category: 'DIRECT LIQUID COOLING (DLC) & BBU',
    title: '红蓝液冷分水器 & BBU 电容储能系统',
    subtitle: '90% 热量液冷带走 · 盲插无滴漏快换 + 65 J/GPU 削峰',
    specs: [
      { k: '液冷散热占比', v: '~90% 液冷 / ~10% 风冷' },
      { k: '进液温度 (蓝管)', v: '25°C – 32°C 温水冷却' },
      { k: '回液温度 (红管)', v: '40°C – 48°C 回流至 CDU' },
      { k: '快插接头数量', v: '27+ 对盲插无滴漏 QD 阀' },
      { k: 'BBU/电容储能', v: '~65 焦耳/GPU 瞬态削峰' },
      { k: '电网峰值削减', v: '降低 ~30% 突发负载冲击' }
    ],
    desc: '机柜后部左右两侧分别安装不锈钢蓝色供液总管（Supply）与红色回液总管（Return），每个计算与交换托盘通过无滴漏盲插快接头（Quick-Disconnect）自动对接，支持带液在线更换节点。底部集成 BBU/超级电容储能框（约 65 J/GPU），在 AI 训练矩阵计算突发大电流时瞬间补能，平抑约 30% 的电网瞬态尖峰。',
    actionLabel: '❄ 打开液冷与备电系统爆炸图',
    actionMode: 'cooling',
    subparts: [
      { id: 'cool_supply', name: '蓝色进液总管 (Cold Supply Manifold)', detail: '将 CDU 低温冷却液均匀分配至 27 个计算与交换托盘' },
      { id: 'cool_return', name: '红色回液总管 (Hot Return Manifold)', detail: '汇集各托盘吸收 GPU/CPU 热量后的高温冷却液返回 CDU' },
      { id: 'cool_qd', name: '无滴漏盲插快接头 (Blind-Mate QD)', detail: '推入即通、拔出即封，底部配有漏液检测传感线缆' },
      { id: 'cool_bbu', name: '超级电容 / BBU 瞬态削峰储能框', detail: '65 J/GPU 局部储能缓冲 AI 突发算力电流尖峰' }
    ]
  },

  bbu_shelf: {
    category: 'ENERGY STORAGE & PEAK SHAVING',
    title: 'BBU / 超级电容储能框 (U08–U11)',
    subtitle: '平滑 AI 训练瞬态功耗尖峰 · 保护数据中心供电网格',
    specs: [
      { k: '单 GPU 储能', v: '~65 Joules / GPU' },
      { k: '峰值负载削减', v: '~30% 电网尖峰平滑' },
      { k: '响应时间', v: '< 1 ms 毫秒级瞬态补偿' },
      { k: '接入母排', v: '50V DC 中心直流母排' }
    ],
    desc: 'GB300 NVL72 引入的局部超级电容与电池备电储能单元，专门用于吸收千亿参数大模型训练同步阶段产生的剧烈微秒/毫秒级功耗波动，减少对数据中心上游变压器与 UPS 的冲击。',
    actionLabel: '❄ 进入液冷与备电细节爆炸图',
    actionMode: 'cooling',
    subparts: []
  },

  tor_mgmt: {
    category: 'OUT-OF-BAND MANAGEMENT · U47–U48',
    title: '2× NVIDIA Spectrum SN2201 管理交换机',
    subtitle: '整机柜带外管理 (OOB)、BMC 遥测与液冷监控枢纽',
    specs: [
      { k: '机位高度', v: '2× 1U (U47–U48 顶置)' },
      { k: '端口规格', v: '48× 1GbE + 4× 100GbE QSFP28' },
      { k: '供电方式', v: '50V DC 直流母排冗余供电' },
      { k: '管理对象', v: '18× BMC + 9× NVSwitch + 8× 电源框' }
    ],
    desc: '位于机柜最顶部的双冗余 NVIDIA SN2201 管理交换机，负责汇集所有 18 个计算托盘的 BMC 诊断接口、电源框遥测、漏液传感器告警以及机柜级带外运维控制。',
    actionLabel: '❖ 查看计算托盘 & 主板爆炸图',
    actionMode: 'compute',
    subparts: []
  },

  dc_busbar: {
    category: '50V DC POWER DISTRIBUTION',
    title: '50V DC 上下分区直流铜母排 (各 1400A)',
    subtitle: '上下两区合共 2,800A (140 kW) 无电缆盲插配电干线',
    specs: [
      { k: '额定承载电流', v: '上区 1400A + 下区 1400A' },
      { k: '总直流输出', v: '2,800 A @ 50V = 140 kW' },
      { k: '材质工艺', v: '高纯镀银/镀镍电解紫铜排' },
      { k: '连接方式', v: '全托盘背部盲插大电流夹片' }
    ],
    desc: '贯通 48U 机柜背部正中央的重型 50V 直流铜母排，配合上下各 4 个 33 kW 电源框采用上下双区 1400A 配电结构（合共 2,800A 支撑 140+ kW），免除所有传统 AC 电源线束。',
    actionLabel: '⚡ 打开电源与母排爆炸图',
    actionMode: 'power',
    subparts: []
  }
};

// Detailed sub-part info when clicking individual chips/parts inside Exploded Views
export const SUBPART_SPECS = {
  part_b300: {
    category: 'BLACKWELL ULTRA SILICON · ×4 PER TRAY',
    title: 'NVIDIA Blackwell Ultra (B300) GPU',
    subtitle: '双满光罩硅片 CoWoS-L 封装 + 8× 12-Hi HBM3e (288 GB)',
    specs: [
      { k: '单卡显存 / 带宽', v: '288 GB HBM3e · 8 TB/s' },
      { k: 'FP4 算力 (稠/稀)', v: '15 / 20 PFLOPS' },
      { k: 'FP8 / BF16 算力', v: '5/10 PF · 2.5/5 PF' },
      { k: '双硅片 NV-HBI', v: '5单 / 10双 TB/s' },
      { k: 'NVLink 5 带宽', v: '900单 / 1800双 GB/s' },
      { k: '单卡 TDP / 流量', v: '1,400 W · ~1.7 LPM' }
    ],
    desc: 'B300 (Blackwell Ultra) 是 GB300 NVL72 的绝对核心：采用台积电 4NP 工艺制造的两颗极限光罩尺寸硅片通过 10 TB/s NV-HBI 硅桥无缝合二为一，周围排布 8 颗 12 层堆叠 HBM3e 显存达到惊人的 288 GB 单卡容量，专攻万亿参数推理与长上下文 AI 工厂。'
  },
  part_grace: {
    category: 'ARM NEOVERSE V2 HOST CPU · ×2 PER TRAY',
    title: 'NVIDIA Grace CPU (72-Core)',
    subtitle: '与两颗 B300 通过 900 GB/s NVLink-C2C 内存一致互联',
    specs: [
      { k: 'CPU 核心 / 缓存', v: '72核 Neoverse V2 · 117MB L3' },
      { k: '板载内存容量', v: '480 GB LPDDR5X ECC' },
      { k: '内存带宽 (480GB)', v: '384 GB/s (整柜 13.8 TB/s)' },
      { k: 'NVLink-C2C (单CPU)', v: '450单 / 900双 GB/s' },
      { k: '单颗 TDP / 流量', v: '~300 W · ~0.7 LPM 液冷' },
      { k: '整柜 CPU 总核数', v: '36× Grace = 2,592 核' }
    ],
    desc: '每块 Bianca 主板集成 1 颗 72 核 NVIDIA Grace CPU，四周高密度焊接 ECC LPDDR5X 内存颗粒，通过 900 GB/s 的 NVLink-C2C 高速一致性总线直连 2 颗 B300 GPU，消除传统 PCIe 瓶颈，让 GPU 直接高速访问主机内存池。'
  },
  part_bianca_pcb: {
    category: 'HIGH-DENSITY INTERCONNECT MOTHERBOARD',
    title: '双 Bianca 高层数 HDI 主板',
    subtitle: '每 1U 托盘集成 2 块对称 Bianca 计算板',
    specs: [
      { k: 'PCB 层数工艺', v: '22+ 层超低损耗 HDI 板' },
      { k: '板材介质', v: 'Megtron 8 级高速 CCL' },
      { k: '供电相数', v: '多相 DrMOS 大电流 VRM' },
      { k: '扩展总线', v: 'PCIe Gen6 + NVLink 5 走线' }
    ],
    desc: 'GB300 NVL72 延续并强化了成熟的 Bianca 计算板架构：高精密低损耗印刷电路板同时承载 1 颗 Grace CPU + 2 颗 B300 GPU、数百颗钽电容与多相数字供电 VRM，以及通往背部盲插连接器的超短低损差分走线。'
  },
  part_coldplate: {
    category: 'DIRECT-TO-CHIP LIQUID COOLING',
    title: '微通道纯铜液冷散热组件',
    subtitle: '6 组精雕铜冷板 + 内置蓝/红管路 + 盲插 QD 阀',
    specs: [
      { k: '冷板材质', v: '高导热微通道无氧紫铜' },
      { k: '覆盖热源', v: '4× B300 + 2× Grace + VRM' },
      { k: '单托盘解热', v: '~6.5 – 7.2 kW' },
      { k: '防漏机制', v: '14+ 精密快接头 & 盲插阀' }
    ],
    desc: '面对单托盘超过 6.5 kW 的极端热流密度，纯铜微通道冷板紧密压合在 4 颗 B300 与 2 颗 Grace 芯片表面，冷却液从背部蓝色盲插快接头进入，流经并行分液管吸收热量后从红色快接头排出。'
  },
  part_cx8: {
    category: 'SCALE-OUT SUPER-NIC + PCIE GEN6 SWITCH · ×4 PER TRAY',
    title: 'NVIDIA ConnectX-8 800G SuperNIC',
    subtitle: '业界首颗内置 48-lane PCIe Gen6 交换机的 800Gb/s 超级网卡',
    specs: [
      { k: '网络线速 (OSFP)', v: '800Gb/s单 / 1.6Tb/s双' },
      { k: '等效字节吞吐', v: '100GB/s单 / 200GB/s双' },
      { k: '内置 PCIe 交换', v: '48 Lanes PCIe Gen6 (64GT/s)' },
      { k: '主机/GPU 接口', v: 'PCIe Gen6 x16 (128单/256双 GB/s)' },
      { k: '支持协议', v: 'Quantum-X800 IB / Spectrum-X' },
      { k: '核心直通加速', v: 'GPUDirect RDMA + GDS + SHARP v4' }
    ],
    desc: 'GB300 的标志性架构革新：每托盘集成 4 颗 ConnectX-8 超级网卡，不仅将单 GPU 跨机柜带宽翻倍至 800 Gb/s，更首次在网卡内部集成 48 通道 PCIe Gen6 交换机，省去主板独立 PCIe Switch 芯片，直接打通 E1.S NVMe 固态硬盘 → B300 HBM3e 的 GPUDirect Storage (GDS) 与跨机 GPUDirect RDMA 零拷贝高速通道。'
  },
  part_bf3: {
    category: 'INFRASTRUCTURE DPU & NVME STORAGE',
    title: 'BlueField-3 (BF3240) & 本地 E1.S / M.2 存储',
    subtitle: '官方 RA 标配分口隔离 (400G RoCEv2 存储 + ≥200G 带内) + 4×3.84TB E1.S RAID0',
    specs: [
      { k: 'DPU 型号与分口', v: 'BF3240 (口1 400G存储 / 口2 ≥200G带内)' },
      { k: 'DGX 标配存储', v: '4× 3.84TB E1.S (RAID0) 本地缓存' },
      { k: '系统盘 (OS)', v: '1× 1.92TB M.2 NVMe (连 CPU 1)' },
      { k: '管理接口 (Fig.3)', v: 'BlueField BMC + 主板 BMC + LOM NIC' }
    ],
    desc: '按官方 DGX SuperPOD RA（Figure 3 & 16）标配：每托盘配 1 颗双口 BlueField-3 BF3240，其中端口 1 专供 400Gbps (/31) RoCEv2 高性能存储网、端口 2 专供 ≥200Gbps (Access) 带内管理/NFS 网（不混用绑定确保延迟可预测）；前端配 4× 3.84TB E1.S NVMe RAID0（OEM 机箱最高支持 8 槽）与 1× 1.92TB M.2 OS 系统盘。'
  },
  part_nvlink_conn: {
    category: 'BLIND-MATE INTERCONNECT & POWER',
    title: '背部 NVLink 5 盲插连接器 & 50V 电源夹',
    subtitle: '一推即插 · 免线缆对接背板铜缆与直流母排',
    specs: [
      { k: '数据对接', v: '高密度 NVLink 5 盲插金手指' },
      { k: '供电对接', v: '50V DC 大电流镀银盲插夹' },
      { k: '热维护时间', v: '数分钟级单托盘热更换' }
    ],
    desc: '托盘尾部集成高密度 NVLink 5 盲插背板接口、50V 直流大电流电源夹片及红蓝液冷盲插阀。运维人员只需将 1U 计算托盘从正面推入机柜，电力、液冷与 130 TB/s 铜缆互联即同时完成精准对接。'
  },
  sw_asic: {
    category: '5TH-GEN NVSWITCH SILICON',
    title: '第五代 NVIDIA NVSwitch ASIC (×2)',
    subtitle: '单托盘 14.4 TB/s 全线速非阻塞交换核心',
    specs: [
      { k: '晶体管规模', v: '500 亿晶体管 (TSMC 4NP)' },
      { k: '单芯片端口', v: '72× 200G NVLink 5 通道' },
      { k: '网内计算', v: 'SHARP v4 硬件归约引擎' }
    ],
    desc: '每个 NVLink 交换托盘搭载两颗第五代 NVSwitch 芯片，共 9 个托盘 18 颗芯片组成全机柜无阻塞两级交换网，使任意两颗 B300 GPU 之间通信延迟极低且带宽一致。'
  },
  sw_coldplate: {
    category: 'SWITCH LIQUID COOLING',
    title: '交换托盘双铜冷板液冷模组',
    subtitle: '直触双 NVSwitch 芯片的高效液冷散热回路',
    specs: [
      { k: '冷板数量', v: '2× 微通道紫铜冷板' },
      { k: '快插接口', v: '背部红蓝盲插 QD 接头' }
    ],
    desc: '第五代 NVSwitch 满载高速交换功耗极高，采用与计算托盘同源的盲插直接液冷冷板，与背部机柜红蓝分水器无缝联通。'
  },
  sw_pcb: {
    category: 'HIGH-SPEED SWITCH MAINBOARD',
    title: 'NVLink 5 交换主板 PCB',
    subtitle: '超低损耗差分信号背板主板',
    specs: [
      { k: '信号速率', v: '200 Gbps PAM4 通道' },
      { k: '供电架构', v: '50V DC 直转低电压 VRM' }
    ],
    desc: '高精度高速交换主板，消除传统交换机繁杂的前端线缆，将所有 NVLink 走线直接路由至托盘尾部的盲插连接器阵列。'
  },
  sw_backplane: {
    category: 'BLIND-MATE NVLINK ARRAY',
    title: '尾部高密度盲插背板连接器',
    subtitle: '直插背部 5,184 根铜缆脊柱',
    specs: [
      { k: '对接对象', v: 'NVLink 铜缆背板盒' },
      { k: '盲插容差', v: '浮动导销自动对准' }
    ],
    desc: '与背部铜缆背板盒直接盲插咬合，承载每托盘超过 14 TB/s 的无阻塞高速差分信号。'
  },
  cart_shroud: {
    category: 'CABLE CARTRIDGE CHASSIS',
    title: 'CNC 精密铝制缆盒外壳',
    subtitle: '模块化封装与电磁屏蔽框架',
    specs: [
      { k: '结构材料', v: '阳极氧化航空级铝合金' },
      { k: '工程价值', v: '免人工接线，工厂预检合格率 100%' }
    ],
    desc: '将数千根高速铜缆预先封装在精密金属盒体内，实现机柜背部模块化快装，彻底杜绝现场人工理线错误与信号弯折损耗。'
  },
  cart_bundles: {
    category: '5,184 PASSIVE TWINAX CABLES',
    title: '双轴高速无源铜缆阵列',
    subtitle: '超过 2 英里 (3.2 km) 铜缆精准编织',
    specs: [
      { k: '铜缆总数', v: '5,184 根双轴同轴铜缆' },
      { k: '信号损耗', v: '极低插损，无需 Retimer/光模块' }
    ],
    desc: '连接上部 10 个计算托盘、下部 8 个计算托盘与中央 9 个交换托盘的密集无源铜缆神经网，呈经典的金铜色精密弧线排布。'
  },
  cart_blocks: {
    category: 'FLOATING BLIND-MATE BLOCKS',
    title: '高密度浮动盲插端口模组',
    subtitle: '27 层托盘同步精密对接',
    specs: [
      { k: '对接层数', v: '18 计算 + 9 交换 = 27 层' },
      { k: '接触镀层', v: '高耐磨镀金高频触点' }
    ],
    desc: '沿垂直高度精确对应每个 1U 托盘槽位的高频盲插连接器座，带金属引导销保证推入时零针脚损伤。'
  },
  psu_modules: {
    category: '5.5 kW HOT-SWAP TITANIUM PSU',
    title: '6× 5.5 kW 钛金热插拔电源模块',
    subtitle: '单框 33 kW 高密度整流转换单元',
    specs: [
      { k: '单模块功率', v: '5,500 W (50V / 110A)' },
      { k: '整框配置', v: '6 模块并联均流' },
      { k: '效率等级', v: '>97.5% 钛金级' }
    ],
    desc: '每个 1U 电源框前置 6 个纤薄的高功率密度整流电源模块，配有解锁拉手与绿/琥珀双色健康状态灯，支持不停机在线热更换。'
  },
  psu_backplane: {
    category: 'POWER SHELF DISTRIBUTION',
    title: '三相 AC 配电背板与电源控制器',
    subtitle: '415V 三相平衡分配与 PMC 智能监控',
    specs: [
      { k: '交流输入', v: '415V 3-Phase AC' },
      { k: '控制总线', v: 'Redfish / PMBus 遥测' }
    ],
    desc: '将机房三相交流输入均衡分配至 6 个 PSU 模块，实时上报功率因数、温度、电压纹波及故障告警至顶部 SN2201 管理交换机。'
  },
  psu_busbar_clip: {
    category: '50V DC BUSBAR INTERFACE',
    title: '中心母排大电流刀片连接器',
    subtitle: '直连机柜背部双区 2,800A (各 1400A) 直流铜母排',
    specs: [
      { k: '输出电压', v: '50V – 51V DC' },
      { k: '盲插电流', v: '单框最高 >650 A 汇流' }
    ],
    desc: '电源框尾部的高弹性镀银铜合金夹片直接紧咬机柜背部中央垂直直流母排，大幅降低大电流接触电阻与压降发热。'
  },
  cool_supply: {
    category: 'COLD SUPPLY MANIFOLD (BLUE)',
    title: '蓝色进液分水总管 (Supply)',
    subtitle: '低温冷却液分配干线 · 25°C–32°C',
    specs: [
      { k: '总管材质', v: '316L 不锈钢 + 蓝色阳极标识' },
      { k: '分支接口', v: '27+ 盲插无滴漏供液阀' }
    ],
    desc: '位于机柜背部一侧的全高蓝色供液总管，承接来自 CDU 的低温去离子水/丙二醇冷却液，经精确压差均衡送入每一个 1U 计算与交换托盘。'
  },
  cool_return: {
    category: 'HOT RETURN MANIFOLD (RED)',
    title: '红色回液汇流总管 (Return)',
    subtitle: '高温回液收集干线 · 40°C–48°C',
    specs: [
      { k: '回液温度', v: '40°C – 48°C (支持免费自然冷却)' },
      { k: '传感监控', v: '集成温度、压力与流量计' }
    ],
    desc: '位于机柜背部另一侧的红色回液总管，收集流经 72 颗 B300 GPU 与 36 颗 Grace CPU 冷板后的高温冷却液送回 CDU 热交换器。'
  },
  cool_qd: {
    category: 'DRIPLESS BLIND-MATE QD',
    title: '无滴漏盲插快接头 (Quick-Disconnect)',
    subtitle: '带液在线热维护的核心液冷阀门',
    specs: [
      { k: '泄漏指标', v: '插拔零滴漏 (Dripless Valve)' },
      { k: '辅助保护', v: '底部全覆盖漏液感应绳' }
    ],
    desc: '精密双闭锁阀门设计：托盘抽出瞬间两端阀门同步闭合锁水，推入机柜即自动顶开导通，保证 142 kW 液冷机柜的运维安全性。'
  },
  cool_bbu: {
    category: 'TRANSIENT PEAK-SHAVING BBU',
    title: '超级电容 / BBU 瞬态削峰储能框',
    subtitle: '65 J/GPU 缓冲 AI 突发算力功率尖峰',
    specs: [
      { k: '单 GPU 储能', v: '~65 Joules / GPU' },
      { k: '削峰效果', v: '降低 ~30% 电网峰值冲击' }
    ],
    desc: '成排布置的高功率超级电容模组与锂电 BBU 单元，在大模型同步步进引发微秒级电流陡升时瞬间放电补峰，并可在电网闪断时提供过渡保电。'
  },

  dual_rail_optics: {
    category: 'SCALE-OUT 800G RAIL-OPTIMIZED FABRIC',
    title: '800Gb/s 轨道优化光纤网络 (Rail 0–3)',
    subtitle: '144 条 OSFP 光纤经顶部桥架实现无阻塞跨柜 AllReduce',
    specs: [
      { k: '单 GPU 跨柜带宽', v: '800 Gb/s (ConnectX-8)' },
      { k: '双柜总出口带宽', v: '115.2 Tb/s (144 × 800G)' },
      { k: '拓扑规则', v: '4-Rail 轨道对齐 (Rail-Optimized)' },
      { k: '物理介质', v: '800G OSFP DR8 光模块 + MPO 光纤' }
    ],
    desc: '双机柜最核心的互联方式：每个计算托盘上的 4 颗 GPU（GPU 0/1/2/3）分别对应 Rail 0、Rail 1、Rail 2、Rail 3。Rack #1 与 Rack #2 中同编号的 GPU（例如所有 GPU #0）全部接入中央网络柜同一台 Quantum-X800 交换机，使跨机柜 AllReduce 集合通信只需 1 跳叶交换机即可完成，延迟最低且零拥塞！'
  },
  dual_net_rack: {
    category: 'MIDDLE-OF-ROW (MoR) SWITCH RACK',
    title: '中央 Quantum-X800 & Spectrum-X 网络机柜',
    subtitle: '居中部署缩短 800G 光缆长度 · 计算 / 存储 / 管理三网分离',
    specs: [
      { k: '计算叶交换机', v: '4× Quantum-X800 Q3400 (144口)' },
      { k: '网内计算加速', v: 'SHARP v4 硬件跨柜归约' },
      { k: '存储/前端交换', v: '2× Spectrum-X SN5600 (800G)' },
      { k: '管理汇聚交换', v: '2× SN2201 / OOB 汇聚' }
    ],
    desc: '将网络交换机柜布置在两台 GB300 NVL72 机柜正中央（Middle-of-Row 经典布局），可让左右两柜 144 根 800G 光纤走线对称且长度最短。上层 4 台 Quantum-X800 专责 GPU 算力互联，中层 Spectrum-X 专责存储与东西向流量，底层汇集带外管理。'
  },
  dual_cdu_loop: {
    category: 'IN-ROW CDU PARALLEL LIQUID COOLING',
    title: 'In-Row CDU 液冷分配单元 & 红蓝并联干管',
    subtitle: '两台机柜「并联」供回液 · 确保进液温度完全一致',
    specs: [
      { k: 'CDU 散热能力', v: '600 kW – 1.3 MW (冗余双泵)' },
      { k: '双柜液冷热负荷', v: '~255 kW (90% × 284 kW)' },
      { k: '连接方式', v: '不锈钢红蓝干管「并联」分支' },
      { k: '维护保障', v: '每柜独立手动/电动隔离球阀' }
    ],
    desc: '工程铁律：多台 GB300 NVL72 液冷必须采用「并联」而非串联！旁侧 In-Row CDU 内置板式换热器与双冗余变频水泵，底部/背部引出粗径蓝色低温供液总管与红色高温回液总管，经三通和独立隔离阀分别接入 Rack #1 与 Rack #2 的背部红蓝分水器，确保两台机柜获得相同流量与进液温度，且单柜维修关阀不影响另一台运行。'
  },
  dual_power_busway: {
    category: 'OVERHEAD 415V 3-PHASE A+B BUSWAY',
    title: '顶部 A+B 双路 415V 三相封闭母线槽',
    subtitle: '284 kW 标称 / 310 kW 峰值冗余配电架构',
    specs: [
      { k: '双柜额定功耗', v: '~284 kW (2 × 142 kW)' },
      { k: '母线规格', v: '415V 三相五线 A+B 双路冗余' },
      { k: '下电方式', v: '插接箱 (Tap-Off Box) + 垂直电缆' },
      { k: '柜内转换', v: '每柜独立 8× 33kW 电源框转 50V DC' }
    ],
    desc: '两台 GB300 NVL72 满载近 300 kW，机房通常在机柜列正上方架设 A 路（金色）与 B 路（铜橙色）两根重型 415V 封闭母线槽，通过顶部插接箱分别向 Rack #1 与 Rack #2 的上下 8 个 33 kW 电源框双路供电；机柜内部仍保持各自独立的 50V DC 上下双区 2,800A 直流母排。'
  },
  dual_storage_oob: {
    category: 'STORAGE & OUT-OF-BAND MANAGEMENT',
    title: 'BlueField-3 存储光纤 & SN2201 管理上联',
    subtitle: '计算网与存储/管理网物理隔离 · 保障大模型 Checkpoint 吞吐',
    specs: [
      { k: '存储卸载网卡', v: '36× 双口 BlueField-3 (72×400G)' },
      { k: '双柜存储带宽', v: '28.8单 / 57.6双 Tb/s' },
      { k: '带外管理汇聚', v: '4× SN2201 → 4根上联线汇聚' }
    ],
    desc: '每台机柜的 18 颗 BlueField-3 DPU 走独立的紫色光纤通道接入中央 Spectrum-X 存储交换机，负责高速读写并行文件系统（GPFS/Lustre/WEKA）与模型 Checkpoint；两台机柜顶部的 SN2201 带外管理交换机则将 36 个节点 BMC、电源与 CDU 漏液告警统一汇入运维管理网。'
  },
  dual_rack_1: {
    category: 'COMPUTE RACK #1 · NVLINK DOMAIN A',
    title: 'GB300 NVL72 机柜 #1 (72× B300 GPU)',
    subtitle: '独立 130 TB/s 铜缆 Scale-Up 域 #1 + 57.6 Tb/s 光纤上联',
    specs: [
      { k: '柜内互联', v: 'NVLink 5 无源铜缆 (130 TB/s)' },
      { k: '跨柜出口', v: '72× 800Gb/s ConnectX-8 OSFP' },
      { k: '液冷接入', v: '并联接入 CDU 蓝/红干管分支 #1' },
      { k: '单柜功耗', v: '142 kW (独立 50V DC 母排)' }
    ],
    desc: '第一台完整 48U GB300 NVL72 机柜：内部 72 颗 B300 GPU 通过背部 5,184 根铜缆组成统一显存域，对外通过前部 72 个 800G 光口经顶部光纤桥架与机柜 #2 协同训练。'
  },
  dual_rack_2: {
    category: 'COMPUTE RACK #2 · NVLINK DOMAIN B',
    title: 'GB300 NVL72 机柜 #2 (72× B300 GPU)',
    subtitle: '独立 130 TB/s 铜缆 Scale-Up 域 #2 + 57.6 Tb/s 光纤上联',
    specs: [
      { k: '柜内互联', v: 'NVLink 5 无源铜缆 (130 TB/s)' },
      { k: '跨柜出口', v: '72× 800Gb/s ConnectX-8 OSFP' },
      { k: '液冷接入', v: '并联接入 CDU 蓝/红干管分支 #2' },
      { k: '单柜功耗', v: '142 kW (独立 50V DC 母排)' }
    ],
    desc: '第二台完整 48U GB300 NVL72 机柜：与机柜 #1 对称部署在中央 Quantum-X800 网络柜两侧，双柜合并提供 144 颗 Blackwell Ultra GPU 与 41.4 TB HBM3e 显存池。'
  }
};
