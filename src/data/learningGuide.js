// Complete Beginner-to-Master Knowledge Layer for ALL 25+ GB300 NVL72 components
// Each part includes:
//   - plain: 1-sentence beginner analogy ("小白一句秒懂")
//   - flow: visual micro-diagram nodes [{ text, color }] ("工作原理微型图")
//   - deep: architect-level engineering insight ("大师深潜", collapsible so UI stays crisp)

export const PART_GUIDE = {
  rack_overview: {
    plain: '把 72 颗顶级 B300 GPU 和 36 颗 Grace CPU 塞进一个 2.5 米高的全液冷铁柜里，通过背部 5,184 根铜线合体成“一台拥有 20.7 TB 显存的巨型超级显卡”。',
    flow: [
      { t: '18× 计算托盘', c: '#76b900' },
      { t: '5,184 铜缆 (130TB/s)', c: '#f97316' },
      { t: '9× NVSwitch', c: '#facc15' },
      { t: '142kW 液冷', c: '#38bdf8' }
    ],
    deep: '传统多机集群受限于跨机网络瓶颈，大模型跨节点通信慢；GB300 NVL72 通过机柜级协同设计（Co-Design），将 72 颗 GPU 纳入同一个 NVLink 5 统一内存域，解决万亿参数 MoE 专家路由与超长上下文推理的内存墙与通信墙。'
  },
  dual_rack_overview: {
    plain: '两台机柜不能直接拉铜线（NVLink 铜缆只在单柜内有效），而是靠中间的网络柜拉 800G 高速光纤互联计算、旁侧 CDU 红蓝水管“并联”散热、顶部双路 415V 母线槽供电。',
    flow: [
      { t: '机柜#1 (72 GPU)', c: '#76b900' },
      { t: '72 Y线/144光纤', c: '#00f5d4' },
      { t: 'Q3400/Q3200', c: '#38bdf8' },
      { t: '机柜#2 (72 GPU)', c: '#76b900' }
    ],
    deep: '两台共 144 颗 GPU 正好插满 1 台 4U Quantum-X800 Q3400（72 个双口 1.6T 笼 = 144×800G），或用 2 台 2U Q3200 做 4 轨道物理隔离，完全不需要 Spine 脊交换机，单跳 1-Hop 实现 57.6 单 / 115.2 双 Tb/s 无阻塞跨柜对传。'
  },
  compute_tray: {
    plain: '相当于机柜里的“计算抽屉”（1U 高、共 18 屉），像抽屉一样从正面推入机柜，电力、液冷水管和 NVLink 数据接口在尾部“盲插”自动咬合，一根线都不用手动接。',
    flow: [
      { t: '2× Grace CPU', c: '#38bdf8' },
      { t: '450GB/s* C2C', c: '#95e600' },
      { t: '4× B300 GPU', c: '#76b900' },
      { t: '4× CX-8 (800G)', c: '#00f5d4' }
    ],
    deep: '单托盘热设计功耗高达 6.5–7.2 kW，内置两块对称的 24 层超低损耗 Bianca 主板、6 块纯铜微通道冷板、4 颗内置 48-lane PCIe Gen6 交换机的 ConnectX-8 网卡、BlueField-3 DPU 以及最多 8 块热插拔 E1.S NVMe SSD。'
  },
  part_b300: {
    plain: '整台机器真正的“算力心脏”：把两颗极限尺寸硅片用 10 TB/s 硅桥粘成一颗巨芯，四周贴身焊满 8 叠 HBM3e 超快显存（288 GB），专为大模型推理与深度思考而生。',
    flow: [
      { t: '双硅片 NV-HBI 10TB/s', c: '#facc15' },
      { t: '288GB HBM3e 8TB/s', c: '#00f5d4' },
      { t: 'FP4 15稠/20稀 PF', c: '#95e600' },
      { t: '1,400W 液冷', c: '#f43f5e' }
    ],
    deep: '采用 TSMC 4NP + CoWoS-L 封装（2,080 亿+ 晶体管），内置第 2 代 Transformer 引擎（FP4 稠密算力较 B200 提升 1.5×、Attention SFU 翻倍）、800 GB/s 硬件解压引擎、RAS 故障预测引擎与全线速机密计算 TEE。'
  },
  part_grace: {
    plain: 'GPU 的“超级大管家与海量内存仓库”：每颗 72 核 Arm CPU 自带 480 GB 内存，通过 900 GB/s 高速专线直连 2 颗 GPU，让 GPU 显存不够时能秒借 CPU 内存，还能做秒级 Checkpoint 快照。',
    flow: [
      { t: '72核 Arm V2', c: '#38bdf8' },
      { t: '480GB LPDDR5X (384GB/s)', c: '#a855f7' },
      { t: 'NVLink-C2C 900GB/s*', c: '#95e600' }
    ],
    deep: '相比传统 x86 + PCIe 架构，Grace 通过硬件缓存一致的 NVLink-C2C（单 CPU 450 单 / 900 双 GB/s，每 GPU 225 单 / 450 双 GB/s）与 B300 共享统一虚拟地址空间，整柜 36 颗 Grace 额外提供 17.3 TB 快存与 2,592 个 Arm 核心。'
  },
  part_bianca_pcb: {
    plain: '承载 CPU、GPU 和所有高速走线的“超精密电子公路底座”：24 层电路板里埋着几千条毫米级等长差分铜线，保证 200G 超高频信号不失真。',
    flow: [
      { t: '24层 HDI 板', c: '#10b981' },
      { t: 'Megtron 8 低损基材', c: '#facc15' },
      { t: '多相 DrMOS VRM', c: '#f59e0b' }
    ],
    deep: 'GB300 NVL72 延续成熟的 Bianca 架构（每 1U 托盘含左/右 2 块对称主板），采用超低介电损耗高速覆铜板 (CCL)，同时承担 50V DC 转 <1V 数千安培大电流多相数字供电，以及 PCIe Gen6 / NVLink-C2C 高速信号完整性。'
  },
  part_coldplate: {
    plain: '贴在 GPU 和 CPU 脑门上的“精密紫铜水冷块”：内部刻有头发丝细的微通道，冷水从蓝管流进带走 1,400W 巨热，变热后从红管流走，彻底告别暴力吵闹的大风扇。',
    flow: [
      { t: '蓝管进液 25–45°C', c: '#38bdf8' },
      { t: '微通道紫铜冷板', c: '#d97742' },
      { t: '红管回液 40–48°C', c: '#f43f5e' }
    ],
    deep: '单颗 B300 需约 1.7 LPM、单颗 Grace 需约 0.7 LPM 冷却液（PG25 去离子水缓蚀液），托盘内置 6 组冷板 + 14+ 精密快接头，尾部配无滴漏盲插阀，单托盘即可稳定带走 6.5–7.2 kW 热量。'
  },
  part_cx8: {
    plain: '史上最强“二合一超级网卡”：既是 800Gb/s 跨机高速网口，内部还藏了一颗 48 通道 PCIe Gen6 交换机，让硬盘和外网数据绕过 CPU 直冲 GPU 显存！',
    flow: [
      { t: '800G OSFP 外网', c: '#00f5d4' },
      { t: 'CX-8 (48-Lane PCIe6)', c: '#38bdf8' },
      { t: '256GB/s 双 → B300', c: '#95e600' }
    ],
    deep: 'ConnectX-8 淘汰了传统主板上的独立 Broadcom PCIe 交换芯片，直接支持 GPUDirect RDMA（网卡直写 HBM3e）、GPUDirect Storage（E1.S 固态硬盘直读进 HBM3e）以及硬件 SHARP v4 与线速加密。'
  },
  part_bf3: {
    plain: '官方标配 1 颗双口 BlueField-3 (BF3240) 把存储与管理彻底分口隔离（口1 专跑 400G 存储、口2 专跑 ≥200G 带内），配 4×3.84TB E1.S RAID0 本地缓存盘与 1.92TB M.2 系统盘。',
    flow: [
      { t: '4×3.84TB E1.S RAID0', c: '#facc15' },
      { t: 'BF3240 (400G+200G)', c: '#a855f7' },
      { t: 'RoCEv2 存储 / 带内分离', c: '#c084fc' }
    ],
    deep: '按官方 DGX SuperPOD RA Figure 16 规范，BF3240 口 1（/31 路由）专连 TOR1 存储叶交换机跑 RoCEv2，口 2（Access）专连 TOR2 带内交换机跑 NFS/Slurm/NGC（绝不做 Bond 绑定以免干扰 RoCE 存储延迟）；另配 1× 1.92TB M.2 OS 盘与 BlueField BMC。'
  },
  part_nvlink_conn: {
    plain: '托盘屁股上的“一推即连盲插插头”：把数据、50V 大电流电力和液冷接口全做在尾部，换故障节点就像换游戏卡带一样“拔旧推新”几分钟搞定。',
    flow: [
      { t: '4× NVLink5 盲插块', c: '#f97316' },
      { t: '50V DC 镀银电源夹', c: '#facc15' },
      { t: '红蓝无滴漏 QD 阀', c: '#38bdf8' }
    ],
    deep: '每托盘 4 颗 GPU 对应尾部 4 组高频浮动盲插连接器（单托盘共 72 条 NVLink 5 链路 / 288 对铜缆），带精密金属导销防止插偏损伤针脚，实现 200G PAM4 零线缆插拔。'
  },
  switch_tray: {
    plain: '整台机柜的“中央交通枢纽”（共 9 屉，正中摆放）：把上下 18 个计算托盘的 72 颗 GPU 连成一个超级大立交桥，任意两张卡都能全速 1,800 GB/s 互传数据。',
    flow: [
      { t: '上10 计算托盘', c: '#76b900' },
      { t: '9× 交换托盘 (18芯片)', c: '#facc15' },
      { t: '下8 计算托盘', c: '#76b900' }
    ],
    deep: '每托盘搭载 2 颗第 5 代 NVSwitch ASIC（单颗 500 亿晶体管、72 口 × 100 GB/s 双向 = 7.2 TB/s），18 颗芯片组成全机柜 129.6 TB/s（≈130 TB/s）无阻塞交换网；前面板配 2× COMe RJ45 (NVOS)、BMC、Leak Detection 与 ConsoleSerial 口，由专用 NVIDIA NMX-M 统一管控与遥测。'
  },
  sw_asic: {
    plain: '专门负责“指挥交通 + 顺手做加法”的交换芯片：单颗就有 500 亿晶体管，不仅高速转发数据，还能在芯片里直接把 72 张卡的梯度加总好再发回去（SHARP v4）。',
    flow: [
      { t: '72× 100GB/s* 端口', c: '#f97316' },
      { t: '500亿晶体管 ASIC', c: '#95e600' },
      { t: 'SHARP v4 网内归约', c: '#facc15' }
    ],
    deep: '台积电 4NP 工艺制造，每颗 NVSwitch 5 直连全部 72 颗 B300 GPU 各 1 条链路；单芯片双向带宽 7.2 TB/s（单向 3.6 TB/s），单托盘双芯片合计 14.4 TB/s 双向。'
  },
  sw_coldplate: {
    plain: '给 2 颗 500W 级高速交换芯片降温的“紫铜水冷盖子”，与计算托盘共用机柜后部同一套红蓝液冷主水管。',
    flow: [
      { t: '蓝管进液', c: '#38bdf8' },
      { t: '双紫铜冷板 (~1kW)', c: '#d97742' },
      { t: '红管回液', c: '#f43f5e' }
    ],
    deep: 'GB300 NVL72 实现了计算托盘与 NVSwitch 交换托盘 100% 原生直接液冷，消除高速交换芯片的高风阻散热需求，让整柜液冷散热占比达到 ~90%。'
  },
  sw_pcb: {
    plain: '交换托盘内部的高速电路板：没有传统交换机前面密密麻麻的插口，所有线路直接向后拉到尾部盲插背板，路径最短、损耗最低。',
    flow: [
      { t: '2× NVSwitch 5', c: '#95e600' },
      { t: '超短低损 PCB', c: '#10b981' },
      { t: '尾部盲插阵列', c: '#f97316' }
    ],
    deep: '采用与 Bianca 同级的高速低损耗层压板材，支持 200 Gbps PAM4 信号直连尾部背板连接器，并通过 50V DC 直流母排盲插取电。'
  },
  sw_backplane: {
    plain: '交换托盘尾部的“高频金手指接口排”，推入机柜时直接插进背部铜缆背板盒，瞬间连通全部 72 颗 GPU。',
    flow: [
      { t: '交换主板走线', c: '#10b981' },
      { t: '高密盲插端口', c: '#facc15' },
      { t: '5,184 根铜缆脊柱', c: '#d97742' }
    ],
    deep: '浮动自对准连接器容忍机柜微米级机械公差，确保单托盘 14.4 TB/s 双向高速差分信号稳定传输。'
  },
  nvlink_spine: {
    plain: 'GB300 最震撼的工程奇迹：把超过 3.2 公里长、5,184 根精密铜线整齐封装在铝盒里贴在机柜背后，实现“零光模块、省 20 kW 电、推卡即连”。',
    flow: [
      { t: '72 GPU × 18 链路', c: '#95e600' },
      { t: '× 4 对双轴铜缆', c: '#d97742' },
      { t: '= 5,184 根铜缆', c: '#facc15' }
    ],
    deep: '相比全光方案可节省约 20 kW/柜光模块功耗并消除光电转换延迟与光模块故障点；精确的数学关系为 72×18×4 = 5,184 根双轴差分铜缆（2 TX + 2 RX, 200G PAM4）。'
  },
  cart_shroud: {
    plain: '保护内部 5,184 根铜缆的“精密铝合金装甲壳”，既防止铜线过度弯折衰减信号，又起到电磁屏蔽和工厂预装快换作用。',
    flow: [
      { t: 'CNC 铝制框架', c: '#94a3b8' },
      { t: '弯曲半径控制', c: '#d97742' },
      { t: '工厂预检快装', c: '#76b900' }
    ],
    deep: '模块化缆盒架构让现场安装完全不需要人工穿线，极大提升万卡 AI 工厂的交付速度与链路一次点亮率。'
  },
  cart_bundles: {
    plain: '在盒内呈优美弧线交织的 5,184 根高速铜缆神经网络，把上方 10 层和下方 8 层计算托盘对称汇聚到正中间 9 层交换托盘。',
    flow: [
      { t: '上10 / 下8 托盘', c: '#76b900' },
      { t: '200G PAM4 无源铜缆', c: '#d97742' },
      { t: '中央 9 交换托盘', c: '#facc15' }
    ],
    deep: '每根无源双轴铜缆长度经过严格时延匹配，避免高频率信号偏斜（Skew），以零有源功耗承载 130 TB/s 整柜双向带宽。'
  },
  cart_blocks: {
    plain: '缆盒正面对应 27 层托盘的“浮动式高频插座阵”，让前面推进来的每个托盘像拼乐高一样丝滑精准对准。',
    flow: [
      { t: '27 层精确对位', c: '#facc15' },
      { t: '微米级浮动导销', c: '#94a3b8' },
      { t: '高频镀金触点', c: '#f97316' }
    ],
    deep: '采用高耐久镀金高速差分触点，支持节点在生命周期内多次热插拔维护而不劣化 200G PAM4 眼图质量。'
  },
  power_shelf: {
    plain: '机柜的“高压变电站”（上 4 框 + 下 4 框，共 48 块电源砖）：把机房 415V 三相工业电以 >97.5% 超高效率变成 50V 直流电，集中灌给所有芯片。',
    flow: [
      { t: '415V 三相交流', c: '#f59e0b' },
      { t: '48× 5.5kW 钛金 PSU', c: '#facc15' },
      { t: '50V DC 双区母排', c: '#95e600' }
    ],
    deep: '总装机容量达 264 kW（8 × 33 kW，N 冗余），内置扩容储能平抑机房供电峰值；前面板配 Power Management Board & BMC 口，尾部配一组 RJ45 接口支持 Power Brake（功率刹车紧急降频）与 OOB 带外管控。'
  },
  psu_modules: {
    plain: '每框前面可单手拔插的 6 块“5.5 kW 钛金电源砖”，坏了哪块直接抽出来换新，整台超级计算机连一毫秒都不会断电。',
    flow: [
      { t: '单模块 5.5 kW', c: '#f59e0b' },
      { t: '效率 >97.5%', c: '#95e600' },
      { t: '在线热插拔更换', c: '#38bdf8' }
    ],
    deep: '单模块输出 50V / 110A 直流电，6 模块自动均流并联达 33 kW，前面板配绿色/琥珀色健康指示灯与防误拔锁扣。'
  },
  psu_backplane: {
    plain: '电源框后部的“三相电分配板与智能管家”，负责把工业三相电均匀分给 6 块电源砖，并把功耗、温度实时汇报给顶部管理交换机。',
    flow: [
      { t: '三相平衡配电', c: '#f59e0b' },
      { t: 'PMC 智能监控', c: '#38bdf8' },
      { t: 'Redfish / PMBus', c: '#95e600' }
    ],
    deep: '实时监测输入功率因数、电压纹波与单模块负载电流，配合 NVIDIA Mission Control 实现机柜级功率封顶（Power Capping）与故障预警。'
  },
  psu_busbar_clip: {
    plain: '电源框尾部的大号“镀银紫铜鳄鱼夹”，一推入就死死咬住机柜背部的直流铜排，几百安培电流直接涌入，零电源线束。',
    flow: [
      { t: '单框最高 >650A', c: '#facc15' },
      { t: '镀银高弹性铜夹', c: '#d97742' },
      { t: '双区 2,800A 母排', c: '#f59e0b' }
    ],
    deep: '采用低接触电阻镀银多指弹性铜夹设计，显著降低大电流接触压降与温升，支撑全柜 142 kW 连续满载。'
  },
  dc_busbar: {
    plain: '贯穿机柜背部正中央的“50V 高速直流电大动脉”：分成上下两区各扛 1,400A（合共 2,800A = 140 kW），所有托盘直接往上面一夹就来电。',
    flow: [
      { t: '上4框 → 上区 1400A', c: '#f59e0b' },
      { t: '下4框 → 下区 1400A', c: '#facc15' },
      { t: '合共 2,800A @ 50V', c: '#95e600' }
    ],
    deep: '由 P = V × I 可知 142 kW @ 50V 需约 2,840A，因此上下各 4 个电源框分区喂给双段 1400A 电解镀银紫铜母排，均衡载流与压降。'
  },
  cooling_manifold: {
    plain: '机柜背后的“红蓝冷水/热水大总管”：蓝管把 25–45°C 温水送进 27 层托盘吸热，红管把 40–48°C 热水送回冷却站，带走整柜 90% 的恐怖热量！',
    flow: [
      { t: 'CDU 蓝管供液 25–45°C', c: '#38bdf8' },
      { t: '27对无滴漏盲插 QD', c: '#cbd5e1' },
      { t: '红管回液 40–48°C', c: '#f43f5e' }
    ],
    deep: '支持 ASHRAE W45 温水直冷，多数地区全年大部分时间无需开启高耗电冷水机组即可自然冷却（PUE < 1.10），单柜流量 59–177 LPM，底部配全周漏液感应绳。'
  },
  cool_supply: {
    plain: '左侧蓝色大水管：专门把来自 CDU 的干净低温冷却液，均匀分配给 18 个计算托盘和 9 个交换托盘。',
    flow: [
      { t: '316L 不锈钢总管', c: '#38bdf8' },
      { t: '25–45°C 进液', c: '#0ea5e9' },
      { t: '59–177 LPM 均流', c: '#7dd3fc' }
    ],
    deep: '采用耐腐蚀 316L 不锈钢管体，配合压差均衡流道设计确保机柜最顶部 U42 与最底部 U16 托盘获得一致的冷却液流量。'
  },
  cool_return: {
    plain: '右侧红色大水管：专门回收流经 72 颗 GPU 与 36 颗 CPU 后吸收了 ~128 kW 热量的高温冷却液，送回 CDU 散热。',
    flow: [
      { t: '吸热后 40–48°C', c: '#f43f5e' },
      { t: 'ΔT ≈ 10–15°C', c: '#fb7185' },
      { t: '回流 CDU 换热', c: '#f97316' }
    ],
    deep: '较高的回液温度反而大幅提升数据中心室外干冷器/冷却塔的换热温差效率，甚至可用于园区余热回收供暖。'
  },
  cool_qd: {
    plain: '“拔掉一滴水都不漏”的精密快插水阀：抽出托盘瞬间阀门自动双向锁死，推回去自动顶开流水，让液冷机柜像普通电脑一样敢带电带液热维护。',
    flow: [
      { t: '推入自动导通', c: '#38bdf8' },
      { t: '拔出零滴漏闭锁', c: '#95e600' },
      { t: '底部漏液感应报警', c: '#f43f5e' }
    ],
    deep: '每对无滴漏盲插快接头 (Dripless Blind-Mate QD) 经过数千次插拔寿命验证，底座集成电容式/电阻式漏液感应绳，毫秒级上报 BMC 并联动 CDU 关阀。'
  },
  bbu_shelf: {
    plain: '机柜底部的“瞬时稳压超级电容罐”：大模型同步计算时电流会在千分之一秒内暴涨，它立刻毫秒级放电补峰，防止把机房电网和变压器拉跳闸！',
    flow: [
      { t: 'AI 突发功率尖峰', c: '#f43f5e' },
      { t: '65 J/GPU <1ms 补能', c: '#a855f7' },
      { t: '电网冲击降 ~30%', c: '#95e600' }
    ],
    deep: '整柜内置约 4.68 kJ 局部超级电容 + 备电模组，直接挂在 50V DC 直流母排上，平抑分布式训练 AllReduce 引起的微秒/毫秒级剧烈负载阶跃。'
  },
  cool_bbu: {
    plain: '成排可抽换的高功率超级电容与电池模块，专门吸收 AI 算力突发电流尖峰并提供短时保电。',
    flow: [
      { t: '超级电容模组', c: '#a855f7' },
      { t: '50V DC 母排并联', c: '#facc15' },
      { t: '削峰 ~30% 稳电网', c: '#95e600' }
    ],
    deep: '在 142 kW 标称 / 155 kW 峰值运行下，可将上游数据中心配电母线与变压器看到的峰值冲击大幅平滑，降低基础设施扩容成本。'
  },
  tor_mgmt: {
    plain: '放在机柜最顶上的 2 台“机柜总控监控交换机”：所有 18 屉主板健康状态、电源温度、漏液传感器全通过它汇报给运维大屏。',
    flow: [
      { t: '18× BMC + 8× 电源', c: '#94a3b8' },
      { t: '2× SN2201 (U47–48)', c: '#38bdf8' },
      { t: 'Mission Control 大屏', c: '#95e600' }
    ],
    deep: '每台 SN2201 提供 48× 1GbE RJ45（柜内出厂预插管理线）+ 4× 100GbE QSFP28 上联口，且采用机柜内部 50V DC 母排冗余供电。'
  },
  dual_rail_optics: {
    plain: '连接两台机柜的“四车道空中光速立交桥”：同编号 GPU（如两柜所有 GPU 0）走同一条轨道直连同一台交换机，跨柜通信只需 1 跳绝不堵车！',
    flow: [
      { t: '72× 800G (机柜#1)', c: '#76b900' },
      { t: '72 Y线或144 MPO', c: '#00f5d4' },
      { t: '1-Hop 57.6单/115.2双 Tb/s', c: '#38bdf8' }
    ],
    deep: '按 Rail 0–3 轨道对齐后，跨柜 AllReduce 无需跨越 Spine 层即可在叶交换机单跳完成，且可用 72 根 1拖2 Y 型高速分支线大幅减少理线复杂度。'
  },
  dual_net_rack: {
    plain: '摆在两台机柜正中间的“超级路由器机柜”：放正中间让左右两柜光纤长度对称且最短，上层管 GPU 计算、中层管存储、底层管监控，三网彻底隔离。',
    flow: [
      { t: '1× Q3400 / 2× Q3200', c: '#00f5d4' },
      { t: '2× SN5600 存储', c: '#a855f7' },
      { t: '2× OOB 管理汇聚', c: '#38bdf8' }
    ],
    deep: '双柜 144 个 800G 口刚好插满 1 台 4U Q3400（72 个双口 1.6T 笼）；若追求 4 轨道故障域物理隔离则用 2 台 2U Q3200（4×36 口），零 Spine 即可全线速无阻塞。'
  },
  dual_cdu_loop: {
    plain: '摆在机柜旁边的“大型冷热交换水站”：必须用粗红蓝管把两台机柜“并联”起来（绝不能串联），保证第二台机柜喝到的也是同样冰凉的水！',
    flow: [
      { t: '600kW+ In-Row CDU', c: '#38bdf8' },
      { t: '蓝并供 / 红并回', c: '#f43f5e' },
      { t: '每柜独立隔离球阀', c: '#facc15' }
    ],
    deep: '内置双冗余变频水泵与不锈钢板式换热器，将二次侧去离子冷却液的热量交换给数据中心一次侧冷冻水；独立隔离球阀保证单柜关阀维修时另一台继续满载训练。'
  },
  dual_power_busway: {
    plain: '架在机柜列头顶上的“两条工业高压空中输电轨”（A 路 + B 路双备份），每台机柜从头顶独立接电，总计轻松扛住近 300 kW 功率。',
    flow: [
      { t: 'A+B 415V 三相母线', c: '#f59e0b' },
      { t: '顶部插接箱下电', c: '#facc15' },
      { t: '双柜 284kW (峰310kW)', c: '#95e600' }
    ],
    deep: '每台 GB300 标称 142 kW、建议母线按单柜 192 kW 预留余量；双路 A+B 冗余确保一路机房供电检修时另一路无缝接管全部负载。'
  },
  dual_storage_oob: {
    plain: '独立于计算网的“后勤补给线 + 电话热线”：紫色光纤给 36 块 BlueField-3 读写训练数据和保存进度，蓝色上联线把 4 台管理交换机汇总到中控室。',
    flow: [
      { t: '36× 双口 BF-3 (72口)', c: '#a855f7' },
      { t: '28.8单/57.6双 Tb/s', c: '#c084fc' },
      { t: '4根 SN2201 管理上联', c: '#38bdf8' }
    ],
    deep: '计算网与存储网物理隔离，防止大规模 Checkpoint 落盘流量抢占 GPU 分布式训练的微秒级 AllReduce 通信带宽。'
  },
  dual_rack_1: {
    plain: '第一台完整 GB300 NVL72（72 颗 B300 GPU），内部自成 130 TB/s 铜缆超算域，对外经 72 个 800G 光口与机柜 #2 协同作战。',
    flow: [
      { t: '72× B300 + 36× Grace', c: '#76b900' },
      { t: '柜内 130 TB/s*', c: '#f97316' },
      { t: '对外 57.6单 Tb/s', c: '#00f5d4' }
    ],
    deep: '可单独跑完 671B–万亿级参数模型推理与微调，或与机柜 #2 合并为 144 GPU / 41.4 TB HBM3e 集群进行更大批次训练。'
  },
  dual_rack_2: {
    plain: '第二台完整 GB300 NVL72（另外 72 颗 B300 GPU），与机柜 #1 对称部署在网络柜两侧，合体输出 2.88 ExaFLOPS FP4 算力！',
    flow: [
      { t: '72× B300 + 36× Grace', c: '#76b900' },
      { t: '柜内 130 TB/s*', c: '#f97316' },
      { t: '双柜合计 144 GPU', c: '#38bdf8' }
    ],
    deep: '双柜合并拥有 41.4 TB HBM3e + 34.6 TB LPDDR5X = 76 TB 统一高速内存池，是搭建 NVIDIA DGX SuperPOD 的经典双机柜最小扩展单元。'
  }
};

// =============================================================================
// 6-STAGE BEGINNER-TO-MASTER INTERACTIVE LEARNING ROADMAP + JARGON DECODER
// =============================================================================
export const MASTER_ROADMAP = [
  {
    step: '01',
    level: '小白入门',
    levelColor: '#38bdf8',
    title: '先看全局：为什么需要一台 1.58 吨的 48U 超级机柜？',
    summary: '过去买服务器是一台台散装拼凑，跨机器通信慢如蜗牛。GB300 NVL72 直接把 72 颗 B300 GPU + 36 颗 Grace CPU 打包成一台「逻辑上的单颗巨型 GPU」，整柜拥有 20.7 TB HBM3e 显存与 1.44 ExaFLOPS FP4 算力。',
    keyFacts: ['48U MGX 机柜 (2.5m 高 · 1.58 吨)', '上10计算 + 中9交换 + 下8计算', '72× B300 + 36× Grace = 1 巨型域'],
    jumpLabel: '👉 去 3D 观察 48U 整机柜',
    jumpAction: { mode: 'rack', explode: 0.45, bandwidth: false }
  },
  {
    step: '02',
    level: '核心架构',
    levelColor: '#76b900',
    title: '拆开抽屉：双 Bianca 主板上 CPU 与 GPU 如何合体？',
    summary: '拉开任意一个 1U 计算托盘，里面对称躺着 2 块 24 层 Bianca 主板。每颗 72 核 Grace CPU 贴身带 480 GB 内存，用 900 GB/s* NVLink-C2C 直连 2 颗双硅片 B300 GPU（每卡 288 GB HBM3e @ 8 TB/s），上方压着 6 块微通道纯铜液冷板。',
    keyFacts: ['双硅片 NV-HBI 10 TB/s 双向', '单卡 288GB HBM3e · 15稠/20稀 PF', 'Grace ↔ B300 每卡 450 GB/s* C2C'],
    jumpLabel: '👉 去 3D 拆解 Bianca 主板爆炸图',
    jumpAction: { mode: 'compute', explode: 0.78, bandwidth: true }
  },
  {
    step: '03',
    level: '互联奇迹',
    levelColor: '#f97316',
    title: '72 卡怎么零延迟互通？5,184 根无源铜缆 + 18 颗 NVSwitch',
    summary: '传统机柜靠工人手工插线根本不可能连 72 张卡。NVIDIA 把 5,184 根总长超 3.2 公里的无源铜缆预装在背部铝盒里，直插中央 9 个交换托盘（18 颗 NVSwitch 5），0 光模块、省电 ~20 kW，全柜任意两卡 1,800 GB/s* 双向直通！',
    keyFacts: ['72 GPU × 18 链路 × 4 对 = 5,184 铜缆', '18 颗 NVSwitch × 72 口 = 130 TB/s*', '带宽是 PCIe Gen6 的 7 倍'],
    jumpLabel: '👉 去 3D 看铜缆背板盒爆炸图',
    jumpAction: { mode: 'cartridge', explode: 0.75, bandwidth: true }
  },
  {
    step: '04',
    level: '网卡与总线',
    levelColor: '#00f5d4',
    title: '如何喂饱怪兽？ConnectX-8 内置 PCIe 6 交换机 & GDS',
    summary: '每个托盘前置 4 颗 800G ConnectX-8 超级网卡，业界首次在网卡内集成 48-lane PCIe Gen6 交换机（省掉外置交换芯片），让 800G 外网包与前端 8× E1.S 固态硬盘绕过 CPU 直写 B300 HBM3e（GPUDirect RDMA + GDS）。',
    keyFacts: ['CX-8 内置 48-Lane PCIe Gen6 交换', 'PCIe6 x16: 128单 / 256双 GB/s', 'BlueField-3 卸载存储/安全杂活'],
    jumpLabel: '👉 打开 CX-8 / PCIe 6 协议深潜',
    jumpAction: { modalTab: 'protocols' }
  },
  {
    step: '05',
    level: '供电与液冷',
    levelColor: '#f59e0b',
    title: '142 kW 怎么不跳闸不烧焦？50V 双区母排 + 90% 液冷 + 超级电容',
    summary: '1 台 GB300 顶 15 台传统机柜耗电！上下共 8 个 33 kW 电源框把 415V 三相电转为 50V DC 汇入双区 2,800A 母排；65 J/GPU 超级电容毫秒级削峰 ~30%；90% 热量靠红蓝水管 25–45°C 温水直接液冷带走。',
    keyFacts: ['8× 33kW 电源框 (48 块 5.5kW 钛金)', '双区 50V DC 2,800A · 65 J/GPU 削峰', '90% DLC 液冷 · 59–177 LPM 无滴漏'],
    jumpLabel: '👉 去 3D 看液冷分水器 & 超级电容',
    jumpAction: { mode: 'cooling', explode: 0.72, bandwidth: true }
  },
  {
    step: '06',
    level: '集群大师',
    levelColor: '#a855f7',
    title: '两台到 128 台怎么建 AI 工厂？双柜互联 & 官方 SuperPOD (1–16 SU)',
    summary: '两台机柜用 1× Q3400（72 Y线/144 MPO）即可 1-Hop 无阻塞互联；而按官方 DGX SuperPOD RA，标准积木 1 SU = 8 台机柜（576 GPU / 1.2 MW，8× Q3400-RD + 4× SN5600D），沿两层 Fat-Tree 可平滑扩至 16 SU（128 柜 / 9,216 GPU），配合 5 层 Mission Control + Run:ai 闭环自治！',
    keyFacts: ['1 SU = 8 柜 · 576 GPU · 1.2 MW', '最大 16 SU = 128 柜 · 9,216 GPU', '5 层 Mission Control + Run:ai + UFM/NMX-M'],
    jumpLabel: '👉 去 3D 看双机柜 144-GPU 互联',
    jumpAction: { mode: 'dual', explode: 0.35, bandwidth: true }
  }
];

export const JARGON_DECODER = [
  { term: 'Scale-Up vs Scale-Out', plain: 'Scale-Up = 机柜内把 72 张卡用 NVLink 铜缆合成 1 张巨卡 (130 TB/s*)；Scale-Out = 机柜间用 800G 光纤把几十台机柜连成集群。' },
  { term: '单向 vs 双向带宽', plain: '单向 (Uni) = 只算发或只算收；双向 (Bi) = 发 + 收同时跑满。例如 ConnectX-8 标称 800 Gb/s 是单向 (100 GB/s)，双向是 1.6 Tb/s (200 GB/s)；NVLink 5 标称 1.8 TB/s 是双向 (单向 900 GB/s)。' },
  { term: 'GB/s vs Gb/s', plain: '大 B 是字节 (Byte)，小 b 是比特 (bit)，1 B = 8 b。所以 800 Gb/s 网络口除以 8 = 100 GB/s 单向字节吞吐。' },
  { term: 'FP4 稠密 vs 稀疏', plain: '稠密 (Dense) 是实打实每个权重都算（GB300 单柜 1.08 EF，比 GB200 提升 50%）；稀疏 (Sparse) 利用 2:4 结构剪枝跳过一半 0 值达到 1.44 EF。' },
  { term: 'HBM3e vs LPDDR5X', plain: 'HBM3e 是焊在 GPU 旁边的 3D 堆叠超快显存 (8 TB/s, 288GB/卡)；LPDDR5X 是给 Grace CPU 用的低功耗大内存 (384 GB/s, 480GB/颗)，两者靠 C2C 合体成 ~38 TB 统一快存。' },
  { term: 'GPUDirect RDMA / GDS', plain: '传统数据必须先拷进 CPU 内存再转给 GPU；RDMA 让网卡数据直写 GPU 显存，GDS 让 NVMe 硬盘数据经 CX-8 直写 GPU 显存，全程零 CPU 拷贝！' },
  { term: 'SHARP v4 网内计算', plain: '传统多卡同步要来回发两遍梯度；SHARP 让 NVSwitch 和 Q3400 交换芯片在转发途中直接把数据加总好再广播回去，通信量直接砍半。' },
  { term: 'DLC 液冷 & CDU 并联', plain: 'DLC 是冷却液直接流过贴在芯片上的铜板 (带走 90% 热量)；多台机柜接 CDU 必须并联分水，绝不能串联（否则后面的机柜全喝前面排出的热水）。' }
];
