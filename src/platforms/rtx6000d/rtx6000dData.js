import * as THREE from 'three';

// Verified Hardware & Deployment Data for NVIDIA RTX PRO 6000D (Blackwell GB202 / B40)
// + Multi-Node 8-GPU PCIe/RDMA Cluster + GLM-5.4 (753.99B Loop MoE) Full-Stack Inference
// Key Hardware Truths:
// - RTX PRO 6000D (84GB Server PCIe): GB202 cut-down, 156 SM (19,968 CUDA, 624 5th-Gen Tensor Cores),
//   128 MB L2 Cache, 84 GB GDDR7 ECC (28x 3GB chips, 448-bit bus, ~1.57 TB/s), PCIe Gen5 x16 (64 uni / 128 bi GB/s),
//   NO NVLink! ~400W TDP (dual-slot passive server / blower).
//   (Contrast with full RTX PRO 6000 Blackwell: 188 SM / 24,064 CUDA / 96GB GDDR7 512-bit 1.79 TB/s / 600W;
//    Contrast with B200 SXM6: 180GB HBM3e 8.0 TB/s + 1,800 GB/s NVLink 5).
// - GLM-5.4 (zai-org/GLM-5.4): 753.986B total params (744.033B backbone + 9.953B MTP), 78+1 physical layers
//   -> 106+1 serial steps via Loop Core (28L x 2 Passes + Damping Gates beta1, beta2).
//   MXFP8 weights ~726.64 GiB (~780 GB); NVFP4 weights ~434.1 GiB; BF16 ~1,508 GB.
//   Sparse MLA (576d latent KV: 512d c_KV + 64d k_pe) + DSA Lightning Indexer (22 Full / 57 Shared, Top-2048)
//   + 256 Routed Experts (Top-8, inter=2048) + 1 Shared Expert.
//   1M context KV Cache: 47.19 GB (FP8 E4M3) / 24.97 GB (NVFP4 DS MLA); 32K context: 1.47 GB (FP8) / 799 MB (NVFP4).

export const RTX6000D_HIERARCHY = {
  card: [
    { id: 'card_shroud', uRange: 'Outer', name: '双槽企业级散热导流罩 & 均热板铜鳍', short: '400W 压铸铝/纯铜均热板散热模组', color: '#94a3b8', specKey: 'card_shroud' },
    { id: 'card_gb202', uRange: 'Center', name: 'Blackwell GB202 裸晶 Die (156 SM)', short: '19,968 CUDA · 624 Tensor Core · 128MB L2', color: '#76b900', targetMode: 'die_sm', specKey: 'card_gb202' },
    { id: 'card_gddr7', uRange: 'Around Die', name: '28× 3GB GDDR7 ECC 显存阵列 (84 GB)', short: '448-bit 位宽 · ~1.57 TB/s (非 HBM!)', color: '#00f5d4', targetMode: 'die_sm', specKey: 'card_gddr7' },
    { id: 'card_vrm', uRange: 'Power', name: '18+4 相 DrMOS VRM & 12V-2×6 接口', short: '400W TDP 低纹波大电流供电', color: '#f59e0b', specKey: 'card_vrm' },
    { id: 'card_pcie', uRange: 'Bottom', name: 'PCIe Gen5 x16 金手指 (无 NVLink!)', short: '64单 / 128双 GB/s · 顶部无 NVLink 桥', color: '#a855f7', targetMode: 'cluster', specKey: 'card_pcie' },
    { id: 'card_pcb', uRange: 'Base', name: '14 层高密度 HDI 显卡 PCB & 背板', short: '双面 14+14 GDDR7 走线 + 散热背板', color: '#10b981', specKey: 'card_pcb' }
  ],
  die_sm: [
    { id: 'die_giga', uRange: 'Front-End', name: 'GigaThread 全局线程块调度器 & PCIe DMA', short: '将 Kernel Grid 拆成 Thread Blocks 分发给 156 SM', color: '#38bdf8', specKey: 'die_giga' },
    { id: 'die_gpcs', uRange: 'Compute', name: '10× 启用 GPC 阵列 (156 SM / 19,968 CUDA)', short: '每 TPC=2 SM · 旁灰显 2× 屏蔽 GPC (对比 188 SM)', color: '#76b900', specKey: 'die_gpcs' },
    { id: 'die_l2', uRange: 'On-Chip', name: '128 MB 共享 L2 Cache & Crossbar 交叉开关', short: '高命中率缓解 GDDR7 带宽压力 (~4–6 TB/s 片内)', color: '#f59e0b', specKey: 'die_l2' },
    { id: 'die_mc', uRange: 'Memory IO', name: '14× 32-bit GDDR7 显存控制器 (448-bit)', short: '1.57 TB/s 外存带宽 · 对比 B200 HBM3e 8.0 TB/s', color: '#00f5d4', specKey: 'die_mc' },
    { id: 'sm_sched', uRange: 'SM Top', name: 'SM 解剖：4× Warp 调度器 + 256KB 寄存器堆', short: '单周期零开销切换 32-Thread Warp 隐藏访存延迟', color: '#60a5fa', specKey: 'sm_sched' },
    { id: 'sm_tensor', uRange: 'SM Core', name: 'SM 解剖：4× 第五代 Tensor Core + 128 CUDA', short: '原生 FP4/MXFP4 · FP8/MXFP8 · BF16 脉动矩阵乘', color: '#95e600', specKey: 'sm_tensor' },
    { id: 'sm_tma', uRange: 'SM Mem', name: 'SM 解剖：TMA 异步搬运 + 128KB L1/SMEM', short: '权重分块双缓冲异步加载，计算与访存完全重叠', color: '#c084fc', specKey: 'sm_tma' }
  ],
  cluster: [
    { id: 'cl_node0', uRange: 'Node 0', name: '4U 8卡 RTX PRO 6000D 服务器 #0', short: '672 GB GDDR7 · 双路 CPU + 4× PCIe Gen5 Switch', color: '#76b900', specKey: 'cl_node0' },
    { id: 'cl_node1', uRange: 'Node 1', name: '4U 8卡 RTX PRO 6000D 服务器 #1', short: '双机 16卡 = 1,344 GB · 完整装下 GLM-5.4 MXFP8', color: '#95e600', specKey: 'cl_node1' },
    { id: 'cl_pcie_sw', uRange: 'Intra-Node', name: '单机 Dual-Root 4+4 PCIe Gen5 Switch', short: 'Broadcom PEX89000 · GPU P2P 64单/128双 GB/s', color: '#a855f7', specKey: 'cl_pcie_sw' },
    { id: 'cl_nics', uRange: 'Scale-Out', name: '8× 400G ConnectX-7/8 NIC (1:1 轨道优化)', short: 'GPUDirect RDMA 零拷贝直通显存 · 50 GB/s/卡', color: '#00f5d4', specKey: 'cl_nics' },
    { id: 'cl_fabric', uRange: 'Top Switch', name: '400G/800G Leaf-Spine 无损 RoCEv2 / IB 交换网', short: 'PFC+ECN 拥塞控制 · 跨机 EP All-to-All & KV 传输', color: '#38bdf8', targetMode: 'glm54_flow', specKey: 'cl_fabric' }
  ],
  glm54_flow: [
    { id: 'glm_router', uRange: 'Ingress', name: '智能网关 & Radix/KV 感知路由调度器', short: 'Prefix 缓存命中路由 + PD 分离分发 + 批处理队列', color: '#38bdf8', specKey: 'glm_router' },
    { id: 'glm_prefill', uRange: 'P-Pool (16卡)', name: 'Prefill 集群 (2×8卡 · TP4/TP8 + PP2)', short: '算力密集 · 显式升维 kv_b_proj · 压低 TTFT', color: '#f97316', specKey: 'glm_prefill' },
    { id: 'glm_kv_bridge', uRange: '400G RDMA', name: '逐层异步 KV 传输桥 (Mooncake / NIXL)', short: '32K FP8 Sparse MLA 仅 1.47 GB (~33 ms 传完)', color: '#00f5d4', specKey: 'glm_kv_bridge' },
    { id: 'glm_decode', uRange: 'D-Pool (16卡)', name: 'Decode 集群 (2×8卡 · AttnDP16 + EP16)', short: '带宽密集 · Matrix Absorption + 256专家分布式 + MTP', color: '#76b900', specKey: 'glm_decode' },
    { id: 'glm_kv_pools', uRange: 'VRAM Pools', name: 'GLM-5.4 三大物理 KV 池 (Pool 1/2/3)', short: '79L 576d MLA + 22L 128d Indexer + 28L 128-SWA', color: '#a855f7', specKey: 'glm_kv_pools' }
  ]
};

export const RTX6000D_SPECS = {
  card_overview: {
    category: 'NVIDIA BLACKWELL PCIE · RTX PRO 6000D (B40)',
    title: 'NVIDIA RTX PRO 6000D 84GB PCIe 加速卡',
    subtitle: 'GB202 架构 · 156 SM · 84GB GDDR7 ECC (448-bit) · PCIe Gen5 x16 · 无 NVLink',
    specs: [
      { k: '核心架构 / Die', v: 'Blackwell GB202 (TSMC 4NP)' },
      { k: 'SM / CUDA / Tensor', v: '156 SM · 19,968 · 624 (5th)' },
      { k: '显存容量 & 介质', v: '84 GB GDDR7 ECC (非 HBM!)' },
      { k: '位宽 & 显存带宽', v: '448-bit · ~1.57 TB/s' },
      { k: 'FP4 / FP8 / BF16 稠密', v: '~1.55 PF / 776 TF / 388 TF' },
      { k: '互联 & 功耗', v: 'PCIe Gen5 x16 (无 NVLink) · ~400W' }
    ],
    desc: 'RTX PRO 6000D（常称 B40 区域合规版）是基于消费/工作站旗舰 Blackwell GB202 衍生出的企业级 AI 推理加速卡。为绕开 CoWoS 与 HBM 封装产能及出口带宽限制，它改用 28 颗 3GB GDDR7 ECC 颗粒（双面 14+14 布局 = 84 GB, 448-bit, ~1.57 TB/s），并取消了物理 NVLink。这让它性价比极高、标准 PCIe 服务器即插即用，但在部署 GLM-5.4 这种 754B 超大 MoE 时，必须在显存带宽（1.57 vs B200 8.0 TB/s）和无 NVLink 互联上做极致架构设计！',
    actionLabel: '🔬 钻入 GB202 芯片 & SM 单元解剖',
    actionMode: 'die_sm',
    subparts: [
      { id: 'card_gb202', name: 'Blackwell GB202 芯片 (156 SM · 128MB L2)', detail: '624 颗第五代 Tensor Core · 原生 MXFP4 / MXFP8', mode: 'die_sm' },
      { id: 'card_gddr7', name: '28× 3GB GDDR7 ECC 颗粒 (84 GB · 448-bit)', detail: '双面布局 · ~1.57 TB/s（对比满血 96GB / B200 HBM3e）', mode: 'die_sm' },
      { id: 'card_pcie', name: 'PCIe Gen5 x16 接口 (无 NVLink 金手指)', detail: '64单/128双 GB/s · 多卡互联全靠 PCIe Switch + RDMA', mode: 'cluster' },
      { id: 'card_shroud', name: '双槽 400W 均热板纯铜散热模组', detail: '适合 4U/5U 高密度 8卡标准风冷服务器', mode: null }
    ]
  },

  die_sm_overview: {
    category: 'SILICON MICROARCHITECTURE · GB202 DIE & BLACKWELL SM',
    title: '深入 GPU 内部：GB202 芯片 & SM 计算单元',
    subtitle: '权重如何从 GDDR7/HBM → MC → 128MB L2 → TMA → SMEM → 5th-Gen Tensor Core 流动',
    specs: [
      { k: '计算阵列', v: '10× GPC 启用 · 156 SM (19,968 CUDA)' },
      { k: '单 SM 核心配置', v: '4 Sub-Core · 4 Tensor · 128 CUDA · 16 SFU' },
      { k: '片上多级存储', v: '128MB L2 · 128KB/SM L1/SMEM · 256KB Reg' },
      { k: '硬件异步引擎', v: 'TMA 张量搬运器 + GigaThread 调度器' },
      { k: 'FP8 Roofline 拐点', v: '776 TF ÷ 1.57 TB/s ≈ 494 FLOPs/Byte!' },
      { k: '实测瓶颈特征', v: 'Prefill 吃满 SM · Decode 严重卡 GDDR7 带宽' }
    ],
    desc: '本视图左侧展示整颗 GB202 硅片微架构（GigaThread → 156 SM → 128MB L2 → 14× 32-bit GDDR7 控制器），右侧将其中 1 颗 SM 放大 10 倍进行透明解剖！请使用画面顶部的「工作负载仿真器」一键切换 Prefill (算力密集) 与 Decode (带宽密集)，直观观察权重加载与 Tensor Core 占用的天壤之别。',
    subparts: [
      { id: 'die_giga', name: '1. GigaThread 全局线程块调度器', detail: '将 GEMM/Attention 的输出矩阵分块 (Tile) 派发给 156 SM' },
      { id: 'die_mc', name: '2. 14× 32-bit GDDR7 显存控制器 (1.57 TB/s)', detail: '448-bit 总线将权重/KV 分块从显存拉入片内（对应 HBM 架构的 HBM-MC）' },
      { id: 'die_l2', name: '3. 128 MB 共享 L2 Cache + Crossbar', detail: '大 Batch 下缓存共享权重与热点专家，降低 GDDR7 重复读' },
      { id: 'sm_tma', name: '4. TMA 异步搬运 + 128KB SMEM 双缓冲', detail: '计算第 k 块矩阵时，TMA 后台静默把第 k+1 块权重搬进 SMEM' },
      { id: 'sm_sched', name: '5. 4× Warp 调度器 + 256KB 寄存器堆', detail: '每周期从几十个驻留 Warp 中挑就绪者发射，零停顿隐藏延迟' },
      { id: 'sm_tensor', name: '6. 4× 第五代 Tensor Core + CUDA + SFU', detail: 'MMA 脉动阵列算矩阵乘 · SFU 算 Softmax/SiLU/RMSNorm' }
    ]
  },

  cluster_overview: {
    category: 'MULTI-NODE 8-GPU INTERCONNECT · NO-NVLINK ARCHITECTURE',
    title: '多台 8卡 RTX PRO 6000D 互联拓扑架构',
    subtitle: '无 NVLink 下的工业级解法：机内 Dual-Root PCIe Gen5 Switch + 机间 400G/800G RDMA',
    specs: [
      { k: '单台 8卡显存 / 算力', v: '672 GB GDDR7 · ~12.4 PF FP4 稠' },
      { k: '双机 16卡 (GLM-5.4 起步)', v: '1,344 GB · 完整装下 MXFP8 (727 GiB)' },
      { k: '四机 32卡 (PD 分离推荐)', v: '2,688 GB · 16卡 Prefill + 16卡 Decode' },
      { k: '机内 GPU P2P 带宽', v: 'PCIe Gen5 Switch: 64单 / 128双 GB/s' },
      { k: '跨机 Scale-Out 网络', v: '每机 8× 400G CX-7 (400单/800双 GB/s)' },
      { k: '核心协议', v: 'GPUDirect RDMA (RoCEv2 无损 / IB NDR)' }
    ],
    desc: 'RTX PRO 6000D 最大的工程挑战是没有 NVLink（B200 单卡有 900 GB/s 单向 NVLink 5，而 6000D 只有 64 GB/s 单向 PCIe Gen5，相差 14 倍！）。因此多台 8 卡机必须用「机内 Broadcom PCIe Gen5 Switch (Dual-Root 4+4 拓扑) + 1:1 绑定 400G ConnectX-7/8 网卡做 GPUDirect RDMA + 顶置 400G/800G Leaf-Spine 无损交换机」，并在大模型部署时尽量避免跨机 TP，改用机内小 TP (TP4/TP8) + 跨机 EP/PP/PD 分离！',
    subparts: [
      { id: 'cl_pcie_sw', name: '机内 4× PCIe Gen5 Switch (Dual-Root 4+4)', detail: '同 Switch 下 4 卡直接 P2P DMA (64 GB/s 单向)，不经过 CPU!' },
      { id: 'cl_nics', name: '每机 8× 400G ConnectX-7/8 (1:1 Rail-Optimized)', detail: '每 GPU 紧邻 1 张 400G 网卡挂同一 PCIe Switch，GPUDirect RDMA 直达显存' },
      { id: 'cl_fabric', name: '400G/800G Leaf-Spine 无损交换矩阵', detail: '支持 RoCEv2 (PFC+ECN) 或 InfiniBand NDR · 跨机延迟 < 2 μs' },
      { id: 'cl_node0', name: 'Node 0 & Node 1 双机 16 卡实战阵列', detail: '双机 1,344 GB 显存是 GLM-5.4 MXFP8 完整驻留的最小单元' }
    ]
  },

  glm54_overview: {
    category: 'GLM-5.4 (753.99B LOOP MOE) · 32× RTX PRO 6000D DEPLOYMENT',
    title: 'GLM-5.4 大模型部署、批处理、长尾与 PD 分离 3D 沙盘',
    subtitle: '753.99B 参数 (78+1L → 106+1 步) · 256+1 MoE · Sparse MLA (576d) · 4×8卡 PD 分离',
    specs: [
      { k: 'GLM-5.4 权重大小', v: 'MXFP8 726.6 GiB · NVFP4 434.1 GiB' },
      { k: '单步激活参数量', v: '40.3B 物理 / 54.5B 等效 (Loop ×2)' },
      { k: 'Prefill 池 (16卡)', v: '2×8卡 · TP4/TP8×PP2 · 压低 TTFT' },
      { k: 'Decode 池 (16卡)', v: '2×8卡 · AttnDP16 + EP16 (16专家/卡)' },
      { k: '1M 上下文 KV 显存', v: 'FP8 47.19 GB · NVFP4 24.97 GB!' },
      { k: '32K KV RDMA 传输', v: '400G RDMA: FP8 ~33 ms · NVFP4 ~18 ms' }
    ],
    desc: '本 3D 沙盘把 GLM-5.4 完整部署在 4 台 8 卡 RTX PRO 6000D (32 卡 = 2,688 GB) 上！请使用顶部情景切换条，实时对比：① 单请求 Prefill (算力密集 + 写三大 KV 池) → ② 单请求 Decode (Matrix Absorption + MTP 投机) → ③ 批量 Continuous Batching + Chunked Prefill + 长尾/热点治理 → ④ PD 分离全链路 (400G RDMA 逐层流式传 KV)！',
    subparts: [
      { id: 'glm_router', name: '入口智能路由 & Radix Prefix Cache 调度器', detail: '长前缀命中优先派发 + 动态负载均衡 + 防止长尾阻塞' },
      { id: 'glm_prefill', name: 'Prefill 池 (Node 0–1 · 16卡 · TP8×PP2)', detail: '大矩阵算力拉满 · 显式升维 kv_b_proj · 跑 106 步生成 3 大 KV 池' },
      { id: 'glm_kv_bridge', name: '400G RDMA 逐层流水线 KV 传输通道', detail: '计算第 L+1 层时同步把第 L 层 576d 压缩 KV 发往 Decode 节点' },
      { id: 'glm_decode', name: 'Decode 池 (Node 2–3 · 16卡 · AttnDP16 + EP16)', detail: '每卡 16 专家免跨卡 TP · Matrix Absorption + Micro-Batch 双缓冲' },
      { id: 'glm_kv_pools', name: 'GLM-5.4 Three-Bank 物理 KV 池', detail: 'Pool 1 (79L×576d) + Pool 2 (22L×128d Indexer) + Pool 3 (28L×128 SWA)' }
    ]
  }
};

export const RTX6000D_SUBPARTS = {
  card_shroud: {
    category: 'THERMAL & CHASSIS FORM FACTOR',
    title: '双槽企业级纯铜均热板散热模组',
    subtitle: 'FHFL 双槽被动风冷 / 涡轮方案 · 专为 4U 8卡服务器高静压风道设计',
    specs: [{ k: '热设计功耗 (TDP)', v: '~400 W (对比满血工作站版 600 W)' }, { k: '物理形态', v: '双槽全高全长 (FHFL) PCIe 卡' }],
    desc: '服务器版 RTX PRO 6000D 采用无自带风扇的被动直通铝铜鳍片（依赖 4U 服务器前置暴力风扇墙吹透），单台 8 卡整机功耗仅 ~4.2–4.8 kW，普通风冷机柜即可轻松放 2–3 台！'
  },
  card_gb202: {
    category: 'BLACKWELL SILICON · GB202',
    title: 'Blackwell GB202 GPU 核心裸晶',
    subtitle: '156 SM · 19,968 CUDA Cores · 624 5th-Gen Tensor Cores · 128 MB L2',
    specs: [{ k: '启用 SM 规模', v: '156 SM (满血 GB202 为 188 SM)' }, { k: 'FP4 / FP8 稠密', v: '~1,553 TF / ~776 TF (原生 MXFP4/8)' }, { k: '片上 L2 Cache', v: '128 MB 共享 L2 (高命中率护航 GDDR7)' }, { k: '多实例虚拟化', v: '支持 MIG 切分 + 硬件加密计算' }],
    desc: '与 B200 双硅片 CoWoS-L 封装不同，GB202 是单体大芯片 (Monolithic Die, ~750 mm²)，无需稀缺的台积电 CoWoS 产能，原生支持 Blackwell 第五代 Tensor Core 的 FP4/MXFP4 与 FP8/MXFP8 计算！'
  },
  card_gddr7: {
    category: 'MEMORY SUBSYSTEM · GDDR7 ECC (NOT HBM!)',
    title: '28× 3GB GDDR7 ECC 显存颗粒 (84 GB)',
    subtitle: '关键澄清：RTX PRO 6000D 用的是 GDDR7 而非 HBM3e！',
    specs: [{ k: '总容量 & 布局', v: '84 GB (正面 14 颗 + 背面 14 颗 × 3GB)' }, { k: '显存位宽 & 带宽', v: '448-bit (14×32-bit) · ~1.57 TB/s' }, { k: '对比满血 6000', v: '满血版 32 颗 = 96 GB / 512-bit / 1.79 TB/s' }, { k: '对比 B200 HBM3e', v: 'B200 为 8,192-bit HBM3e = 8.0 TB/s (5.1× 带宽!)' }],
    desc: '非常重要的一点：很多工程师习惯把显存统称为“HBM”，但 RTX PRO 6000D 实际上采用的是 28 Gbps PAM3 调制的 GDDR7 ECC（448-bit = ~1.57 TB/s），而非 CoWoS 堆叠的 HBM3e（8.0 TB/s）。虽然物理颗粒在 PCB 平面上环绕 GPU（不像 HBM 紧贴硅中介层），但芯片内部的权重加载流水线（外存 → 显存控制器 → L2 → TMA → SMEM → Tensor Core）完全一致，只是 1.57 TB/s 让 Decode 阶段更早撞上显存带宽墙！'
  },
  card_vrm: {
    category: 'POWER DELIVERY · 18+4 PHASE',
    title: '18+4 相数字 VRM & 12V-2×6 供电接口',
    subtitle: '支持 400W 瞬时动态负载波动 · 低纹波高转换效率',
    specs: [{ k: '供电接口', v: '1× 16-pin 12V-2×6 (PCIe 5.1 CEM)' }, { k: '供电相数', v: '18 相核心 + 4 相 GDDR7 显存' }],
    desc: '大模型推理在 Prefill 突发与 Decode 间切换会产生剧烈的电流阶跃 (di/dt)，多相高额定 DrMOS 与钽电容阵保障 GB202 核心电压稳定在 ~0.8–1.0V。'
  },
  card_pcie: {
    category: 'HOST & P2P INTERFACE · NO NVLINK',
    title: 'PCIe Gen5 x16 金手指（且无 NVLink！）',
    subtitle: '单向 64 GB/s · 双向 128 GB/s — 决定多卡部署架构的核心约束',
    specs: [{ k: 'PCIe 规格', v: 'PCIe Gen 5.0 x16 (32 GT/s × 16)' }, { k: '单/双向有效带宽', v: '理论 64/128 GB/s · 实测 ~52–56 GB/s' }, { k: 'NVLink 状态', v: '❌ 物理取消 (B200 为 900 GB/s 单向)' }],
    desc: '由于没有 NVLink，多卡 Tensor Parallel (TP) 的每层两次 AllReduce 必须走 PCIe Switch (50+ GB/s) 或跨机 RDMA (50 GB/s)，延迟远高于 NVLink！这直接决定了在 6000D 上部署 GLM-5.4 必须尽量采用机内小 TP、大 EP (Expert Parallel) 与 PD 分离！'
  },
  card_pcb: {
    category: 'HIGH-DENSITY PCB',
    title: '14 层超低损 HDI PCB & 阳极背板',
    subtitle: '双面 28 颗 GDDR7 严苛等长高速走线',
    specs: [{ k: '布线密度', v: '14 层超低损板材 (PAM3 28 Gbps GDDR7)' }, { k: '背面散热', v: '导热垫把背面 14 颗 GDDR7 热量导至金属背板' }],
    desc: '84 GB 显存需要正反两面各布 14 颗 3GB GDDR7 颗粒（Clamshell 贝壳式共享通道），对阻抗匹配和背面散热背板要求极高。'
  },

  // View 2: Die & SM Subparts
  die_giga: {
    category: 'FRONT-END WORK DISTRIBUTOR',
    title: 'GigaThread Engine & PCIe Gen5 DMA 引擎',
    subtitle: 'CPU 发射 CUDA Kernel 后，GPU 内部的第一道“总调度台”',
    specs: [{ k: '调度粒度', v: 'CTA / Thread Block (如 128×128 矩阵分块)' }, { k: 'DMA 引擎', v: '异步 Copy Engine 实现计算与 PCIe/RDMA 重叠' }],
    desc: '当你发一条请求到 SGLang/vLLM，CPU 通过 CUDA Graph / Launch Kernel 把算子任务塞进 Command Queue。GigaThread Engine 将大矩阵乘法（如 GLM-5.4 的 q_a_proj [T, 6144]×[6144, 2048]）切成数百个 128×128 的 Tile (Thread Block)，根据各 SM 剩余寄存器与 SMEM 容量，动态撒向全部 156 颗 SM 并行执行！'
  },
  die_gpcs: {
    category: 'COMPUTE FABRIC · 10 GPC / 156 SM',
    title: '10× 启用 GPC 阵列 (156 颗 Blackwell SM)',
    subtitle: '19,968 CUDA Cores + 624 第五代 Tensor Cores 并行军团',
    specs: [{ k: '物理层级', v: '10 GPC → 78 TPC → 156 SM → 624 Sub-Core' }, { k: '并发线程上限', v: '156 SM × 1,536 线程 = 239,616 并发线程' }],
    desc: '每个 SM 独立拥有指令缓存、4 个 Warp 调度器、寄存器堆、共享内存和 Tensor Core。Prefill 时 S=4096 Token 拆出上千个 Tile，156 颗 SM 全部满载；但单请求 Decode 时 T=1，如果 Batch 小、切分不够细，大量 SM 会处于饥饿空转状态！'
  },
  die_l2: {
    category: 'ON-CHIP COHERENT CACHE · 128 MB',
    title: '128 MB 共享 L2 Cache & 片内 Crossbar',
    subtitle: '连接 156 SM 与 14 个显存控制器的高速中转站 (~4–6 TB/s)',
    specs: [{ k: 'L2 总容量', v: '128 MB (远大于早期显卡，对 MoE 极友好)' }, { k: '核心作用', v: '缓存高频 Shared Expert、KV 块与激活张量' }],
    desc: '所有 SM 访问显存都必须先查 L2 Cache。在 GLM-5.4 推理中，Batch 内多条请求共享相同的 Shared Expert 权重、Attention 的 W_UK/W_UV 吸收矩阵或前缀 KV Cache，若命中 128MB L2，就能以 ~5 TB/s 的片内速度直喂 SM，避开 1.57 TB/s 的 GDDR7 瓶颈！'
  },
  die_mc: {
    category: 'MEMORY CONTROLLERS · 14× 32-BIT',
    title: '14× 32-bit GDDR7 显存控制器 (448-bit)',
    subtitle: '权重从显存读入芯片的物理闸门 (1.57 TB/s vs HBM3e 8.0 TB/s)',
    specs: [{ k: '通道结构', v: '14 个 32-bit 控制器 × 28 Gbps PAM3 = 1,568 GB/s' }, { k: '单次突发粒度', v: '32B / 128B Cache Line 合并访存 (Coalescing)' }],
    desc: 'GLM-5.4 每次 Decode 激活 ~54.5B 参数（MXFP8 约 55 GB；EP16 下每卡仍需扫 ~4–5 GB 权重/步）。这些字节全靠 14 个显存控制器按 128B Cache Line 并发从 GDDR7 颗粒拉入 L2。对比 HBM3e 的 8,192-bit 宽总线，GDDR7 的 448-bit 靠极高时钟频率弥补，但带宽仍只有 B200 的 1/5，所以 Batching 和 FP4/FP8 量化对 6000D 至关重要！'
  },
  sm_sched: {
    category: 'SM FRONT-END · ZERO-OVERHEAD CONTEXT SWITCH',
    title: '4× Warp 调度器 & 256 KB 寄存器堆',
    subtitle: 'GPU 不靠超大缓存，靠「毫秒级→单周期切换几十个 Warp」隐藏 400 周期显存延迟！',
    specs: [{ k: 'Warp 大小', v: '32 线程锁步执行 (SIMT)' }, { k: '寄存器容量', v: '256 KB / SM (65,536 × 32-bit 寄存器)' }],
    desc: '从 GDDR7 读一块权重回来需要 ~300–500 个时钟周期！CPU 遇到这种延迟只能干等，而 SM 的 4 个 Warp 调度器每个时钟周期都在“就绪 Warp 池”里巡检：Warp #0 发完显存读指令进入等待，下一拍调度器零开销立刻切给 Warp #1 去喂 Tensor Core 计算！寄存器堆全部驻留片上，无需压栈出栈。'
  },
  sm_tensor: {
    category: 'SM COMPUTE ENGINE · 5TH-GEN TENSOR CORE',
    title: '4× 第五代 Tensor Core + 128 CUDA + 16 SFU',
    subtitle: '大模型 95%+ 算力消耗在这里：矩阵乘走 Tensor Core，非线性走 CUDA/SFU',
    specs: [{ k: 'Tensor Core 指令', v: 'FP4/MXFP4 · FP8/MXFP8 · BF16 矩阵乘累加' }, { k: 'CUDA & SFU 分工', v: 'CUDA 算残差加/RoPE · SFU 算 Softmax exp / SiLU / rsqrt' }],
    desc: '在 GLM-5.4 每一层里：① Linear 投影 (q_a/q_b/kv_a/o_proj) 与 MoE 专家 FFN (gate/up/down) 全部打包成大/分组 GEMM 喂给 4 颗 5th-Gen Tensor Core；② FlashAttention 在线 Softmax 的 exp()、RMSNorm 的 rsqrt() 和 SwiGLU 的 SiLU 交给 SFU 特殊函数单元；③ 残差连接和 Damping Gate β₁/β₂ 交给 CUDA Core 并尽可能 Kernel Fusion 融合在寄存器里一次完成，绝不写回 GDDR7！'
  },
  sm_tma: {
    category: 'SM DATA MOVER · TENSOR MEMORY ACCELERATOR',
    title: 'TMA 异步张量搬运引擎 + 128 KB L1 / SMEM',
    subtitle: 'Producer-Consumer 流水线双缓冲：搬运与计算 100% 并行重叠！',
    specs: [{ k: 'SMEM 带宽', v: '片上极高带宽 (~20+ TB/s 聚合) · 极低延迟 (~25 周期)' }, { k: 'TMA 绝技', v: '1 条指令异步搬运多维矩阵 Tile + 自动 Swizzle 防 Bank 冲突' }],
    desc: '这就是现代 Hopper/Blackwell 内核（如 FlashMLA / CUTLASS / DeepGEMM）榨干算力的核心秘密：SM 把 128KB 共享内存划成 2–4 个环形缓冲区 (Multi-Stage Pipeline)。Producer Warp 只用 1 条轻量级 TMA 指令让硬件去 L2/GDDR7 异步拉取下一块权重 Tile（释放全部寄存器），同时 Consumer Warp 驱动 Tensor Core 疯狂乘算当前已在 SMEM 里的权重 Tile，通过硬件 Barrier 同步无缝衔接！'
  },

  // View 3: Cluster Subparts
  cl_node0: {
    category: '4U 8-GPU PCIe SERVER · NODE 0',
    title: '4U 8卡 RTX PRO 6000D 服务器 #0',
    subtitle: '8× 84GB = 672 GB GDDR7 · 双路 Xeon/EPYC + 4× PCIe Gen5 Switch + 8× 400G NIC',
    specs: [{ k: '单机显存总量', v: '672 GB GDDR7 (12.5 TB/s 聚合带宽)' }, { k: '单机 FP4 / FP8 稠密', v: '~12.4 PF / ~6.2 PF' }, { k: '单机总功耗', v: '~4.5 kW (远低于 B200 的 14.3 kW!)' }],
    desc: '单台 8 卡 6000D 仅需标准 4U 机箱与 ~4.5 kW 电力，但 672 GB 显存装不下 726.64 GiB 的 GLM-5.4 MXFP8（仅能塞进 434.1 GiB 的 NVFP4 权重）。因此生产部署 MXFP8 至少需要 2 台起跳！'
  },
  cl_node1: {
    category: '4U 8-GPU PCIe SERVER · NODE 1',
    title: '4U 8卡 RTX PRO 6000D 服务器 #1 (双机 16 卡)',
    subtitle: '双机 16卡 = 1,344 GB GDDR7 · 完整装下 GLM-5.4 MXFP8 并留出 ~500+ GB 给 KV 池',
    specs: [{ k: '双机总显存', v: '1,344 GB GDDR7 (16 × 84 GB)' }, { k: 'MXFP8 权重占比', v: '~780 GB (占 58%，余 ~564 GB 给 KV+激活)' }],
    desc: '在双机 16 卡上运行 GLM-5.4 MXFP8：推荐机内 TP8 (或 TP4×DP2) + 机间 PP2，或者直接上 16 卡专家并行 EP16（每卡存 16 个路由专家，消除高频 AllReduce，把通信转为 All-to-All 并用 Micro-Batch 重叠掩盖）！'
  },
  cl_pcie_sw: {
    category: 'INTRA-NODE INTERCONNECT · DUAL-ROOT 4+4',
    title: 'Broadcom PEX89000 PCIe Gen5 Switch (Dual-Root 4+4)',
    subtitle: '没有 NVLink 时，为什么绝对不能让 GPU 直插主板 CPU 通道？',
    specs: [{ k: '同 Switch GPU P2P', v: '64单 / 128双 GB/s (绕过 CPU Root Complex!)' }, { k: '跨 Socket 瓶颈', v: '跨 CPU 需走 UPI/xGMI，延迟飙升 → 尽量 4 卡内做 TP4' }],
    desc: '如果 8 张卡直连 CPU，GPU 间通信要穿过 CPU Root Complex 甚至跨 NUMA 走 UPI，带宽暴跌一半且延迟极高。工业界标准 8 卡 PCIe 服务器必配 4 颗 PCIe Gen5 Switch：每 2 张 GPU + 2 张 400G NIC 挂在同一颗下级 Switch 下（或每 4 卡共享同一大 Switch 树），同树内 P2P DMA 直接走 Switch 硬件转发，且 GPU 与 NIC 间实现完美 GPUDirect RDMA！'
  },
  cl_nics: {
    category: 'SCALE-OUT RDMA · 1:1 RAIL-OPTIMIZED',
    title: '8× 400G ConnectX-7 / 800G ConnectX-8 网卡',
    subtitle: 'GPUDirect RDMA (GDR)：让跨机传输带宽直追甚至追平机内 PCIe！',
    specs: [{ k: '单卡跨机带宽', v: '400 Gb/s = 50单 / 100双 GB/s (≈ 机内 PCIe!)' }, { k: '整机跨机出口', v: '3.2单 / 6.4双 Tb/s (400单 / 800双 GB/s)' }],
    desc: '奇妙的拓扑平衡出现了：在 B200 上机内 NVLink (900 GB/s) 是跨机 400G (50 GB/s) 的 18 倍，跨机断崖式掉速；但在 RTX PRO 6000D 上，机内 PCIe Gen5 (实测 ~55 GB/s) 与单卡 400G RDMA (实测 ~45 GB/s) 几乎处于同一量级！这意味着只要配齐 1:1 400G 网卡，6000D 跨机做 EP16/EP32 和 PD 分离 KV 传输的通信瓶颈反而比想象中平滑得多！'
  },
  cl_fabric: {
    category: 'LOSSLESS NETWORK FABRIC · ROCEV2 / IB NDR',
    title: '400G/800G Leaf-Spine 无损以太网 / InfiniBand 交换机',
    subtitle: '轨道优化 (Rail-Optimized)：同号 GPU 接入同一台 Leaf 交换机，一跳直达！',
    specs: [{ k: 'Rail-Optimized', v: '所有节点的 GPU #k 同连 Leaf #k，跨机 1 跳 < 2 μs' }, { k: '无损保障', v: 'RoCEv2 开启 PFC + ECN 或原生 IB 信用流控' }],
    desc: '在多台 8 卡集群中，Node 0 的 GPU #0 与 Node 1/2/3 的 GPU #0 全部接到 Leaf Switch #0 上。跨机做 PP 点对点传递、EP All-to-All 或 PD 分离 KV 传输时，流量全部在 Leaf 层一跳完成，彻底避开 Spine 层拥塞！'
  },

  // View 4: GLM-5.4 Flow Subparts
  glm_router: {
    category: 'SERVING SCHEDULER · SGLANG / VLLM / MOONCAKE',
    title: '智能网关 + Radix Prefix Cache 路由 + 调度器',
    subtitle: '一条请求进来后的第一站：分词、前缀树匹配、决定派往哪个 Prefill/Decode 实例',
    specs: [{ k: '前缀复用', v: 'RadixAttention / HiCache 命中 System Prompt 跳过重算' }, { k: '动态调度', v: '按队列长度 + KV 显存水位 + 预估输入长度智能分流' }],
    desc: '请求到达后，先经 Tokenizer 转为 input_ids [1, S]。智能路由器查询全局 KV 索引（如 Mooncake Conductor / SGLang Router）：若长 System Prompt 或多轮对话历史已在某节点缓存（甚至在主机内存 HiCache 中），优先路由过去直接复用，TTFT 直接削减 60–90%！'
  },
  glm_prefill: {
    category: 'PREFILL POOL · 2×8 GPU (16× RTX PRO 6000D)',
    title: 'Prefill 集群 (Node 0–1 · 16卡 · 计算密集优化)',
    subtitle: '专职吃下超长 Prompt · 压低首字延迟 TTFT · 绝不被 Decode 拖累',
    specs: [{ k: '推荐并行切分', v: '机内 TP4/TP8 × 跨机 PP2 (或 CP 序列并行跑 1M)' }, { k: 'MLA 计算模式', v: '显式升维 kv_b_proj → 榨干 156 SM FP8/FP4 Tensor Core' }],
    desc: 'Prefill 阶段一次性送入 T = 2K–128K Token，矩阵乘维度大，算术强度远超 494 FLOPs/B 拐点，属于绝对的 Compute-Bound！在 6000D 上采用「机内 TP4 (同 PCIe Switch) + 跨机 PP2 (或 DP2)」可把通信压到最低，同时用 Chunked Prefill 把超长 Prompt 切成 8K/16K 块，防止显存爆炸。'
  },
  glm_kv_bridge: {
    category: 'DISAGGREGATED KV TRANSFER · 400G RDMA',
    title: '400G RDMA 逐层流水线 KV 传输桥 (NIXL / Mooncake)',
    subtitle: 'GLM-5.4 Sparse MLA 是 PD 分离的天选之子：KV 压缩 144×~272×！',
    specs: [{ k: '32K 上下文总 KV', v: 'FP8 仅 1.47 GB (33 ms) · NVFP4 仅 799 MB (18 ms)' }, { k: '流水线掩盖 (Layer-wise)', v: 'Prefill 算第 L+1 层时异步把第 L 层 KV 推送到 D 节点！' }],
    desc: '传统 64H BF16 MHA 模型 32K 上下文 KV 高达 212 GB（400G RDMA 要传 4.7 秒，PD 分离根本跑不动！）。而 GLM-5.4 靠 576d Sparse MLA + 22L Indexer，把 32K KV 压缩到仅 1.47 GB (FP8) / 799 MB (NVFP4)，再配合 Layer-by-Layer 逐层异步发送，Prefill 算完最后一层 Coda 时，前面 78 层的 KV 早已静静躺在 Decode 节点的 GDDR7 里了！'
  },
  glm_decode: {
    category: 'DECODE POOL · 2×8 GPU (16× RTX PRO 6000D)',
    title: 'Decode 集群 (Node 2–3 · 16卡 · 带宽密集优化)',
    subtitle: 'AttnDP16 + EP16 + Matrix Absorption + EAGLE MTP — 专治 GDDR7 带宽瓶颈！',
    specs: [{ k: '推荐切分', v: 'Attention 走 DP16 (零 TP 通信) · MoE 走 EP16 (16专家/卡)' }, { k: '核心提速三件套', v: '大 Batch (64–256) + Matrix Absorption + L78 MTP 投机校验' }],
    desc: 'Decode 每次每请求只生 1 个 Token，在 1.57 TB/s GDDR7 上是极端 Memory-Bound！Decode 池专门做三件事：① 放弃高通信 TP，用 AttnDP16 + EP16 把 256 专家分摊到 16 张卡（每卡仅 16 个完整专家，单步读权重减少、显存省出海量空间塞大 Batch）；② 启动 Matrix Absorption 免解压直读 576d KV；③ 开启 L78 EAGLE MTP 一次起草 K=3 词由主干并行验证（T=4），瞬间让算术强度翻 4 倍！'
  },
  glm_kv_pools: {
    category: 'THREE-BANK KV CACHE · ZERO REDUNDANT LOOP KV',
    title: 'GLM-5.4 三大物理 KV 缓存池 (Pool 1 / 2 / 3)',
    subtitle: '106+1 步推理深度，却只需存 79 层压缩潜向量，1M 上下文仅 24.97 GB！',
    specs: [{ k: 'Pool 1 (全局 MLA)', v: '79L × 576d (512 c_KV + 64 k_pe) · Pass 2 只读' }, { k: 'Pool 2 (Indexer Key)', v: '仅 22 Full 层 × 128d (57 Shared 层零占用)' }, { k: 'Pool 3 (Pass 2 SWA)', v: '28L × 128-token 固定环形窗 (< 2 MB/请求!)' }],
    desc: '虽然 Loop Core (L26–53) 会连续跑两轮（Pass 1 + Pass 2 = 56 步），但 Pass 2 绝不覆盖也不复制 1M 全局 KV！它通过 Two-Bank Sparse Attention，把 Pool 1 的 Top-2048 远距稀疏前缀与 Pool 3 最近 128 词的深轮 SWA 拼成一次融合 Softmax，彻底保住显存与带宽！'
  }
};

export const RTX6000D_GUIDES = {
  card_overview: {
    plain: '把 RTX PRO 6000D 想象成「装了 84 GB 超大内存箱的 Blackwell 算力跑车」，但它用的是常规高速公路接口 (PCIe Gen5) 和平面排布的 GDDR7 显存，没有超跑专属的直连天桥 (NVLink) 和立交堆叠显存 (HBM)——便宜、省电、好买，但组大集群必须靠架构巧劲！',
    flow: [
      { t: 'PCIe Gen5 x16', c: '#a855f7' },
      { t: 'GB202 (156 SM)', c: '#76b900' },
      { t: '128MB L2 Cache', c: '#f59e0b' },
      { t: '84GB GDDR7 (1.57TB/s)', c: '#00f5d4' }
    ],
    deep: '关键勘误与对比：RTX PRO 6000D 并非 HBM 架构，而是 28 颗 3GB GDDR7 ECC (448-bit, 1.57 TB/s)。其 FP8 稠密算力 ~776 TFLOPS、FP4 稠密 ~1,553 TFLOPS，算存比 (Ridge Point) 高达 ~494 FLOPs/Byte (FP8) / ~989 FLOPs/Byte (FP4)，远高于 B200 的 562 (FP8) 与 H100 的 295——意味着单请求 Decode 极度受限显存带宽，必须靠大 Batch、低比特量化 (MXFP8/NVFP4)、MTP 投机与 PD 分离才能榨干算力！'
  },
  card_gddr7: {
    plain: '很多文章嘴上都管显存叫 HBM，但 RTX PRO 6000D 肚子里的其实是 28 颗平面贴装的 GDDR7 颗粒（正反面各 14 颗）！容量超大 (84GB)，但马路宽度 (448-bit) 只有 HBM3e (8192-bit) 的 1/18，所以运权重速度是 1.57 TB/s（B200 是 8.0 TB/s）。',
    flow: [
      { t: '28× 3GB GDDR7', c: '#00f5d4' },
      { t: '448-bit PAM3', c: '#38bdf8' },
      { t: '1.57 TB/s', c: '#f59e0b' }
    ],
    deep: 'GDDR7 省掉了昂贵且产能受限的 CoWoS 硅中介层封装，让单卡成本断崖式下降且轻松提供 84GB ECC 大容量。在芯片内部，无论是 GDDR7 还是 HBM，权重搬运都要经过完全相同的层级：外存颗粒 → 显存控制器 (MC) → 片内 Crossbar & L2 Cache → TMA 异步引擎 → SM Shared Memory → Register / Tensor Core。'
  },
  die_sm_overview: {
    plain: '一颗 GPU 就像一座拥有 156 座独立流水线车间 (SM) 的巨型工厂：总调度台 (GigaThread) 把大矩阵切成小块撒给 156 座车间，每座车间里有搬运工 (TMA) 提前把下一批权重搬进车间临时货架 (SMEM)，4 个工头 (Warp 调度器) 轮流指挥 4 台巨型矩阵冲压机 (Tensor Core) 不停歇地猛干！',
    flow: [
      { t: 'GDDR7/HBM', c: '#00f5d4' },
      { t: '128MB L2', c: '#f59e0b' },
      { t: 'TMA→SMEM', c: '#a855f7' },
      { t: '4× Tensor Core', c: '#95e600' }
    ],
    deep: 'Prefill 阶段（大 T 矩阵乘 GEMM）：一块权重从 GDDR7 拉进 L2/SMEM 后，会被几千个 Token 重复复用上千次，TMA 异步双缓冲完美掩盖 400 周期的访存延迟，156 SM 的 Tensor Core 满负荷飙到 70–85% MFU。而 Decode 阶段（小 T 矩阵向量乘 GEMV）：拉进来 1 份几十 MB 的专家权重只算几个 Token 就扔掉，Tensor Core 95% 的时间都在等 GDDR7 送货！'
  },
  cluster_overview: {
    plain: 'RTX PRO 6000D 没有 NVLink 专属高速桥，所以 8 张卡在机箱里要靠 4 颗 PCIe Gen5 交换芯片组“4+4 高速环岛”，而跨机箱则给每张 GPU 贴身配 1 张 400G 网卡，直接绕开 CPU 走交换机高速互传！',
    flow: [
      { t: '4× GPU (同 Switch)', c: '#76b900' },
      { t: 'P2P 64 GB/s', c: '#a855f7' },
      { t: '400G CX-7 GDR', c: '#00f5d4' },
      { t: 'Leaf-Spine 交换机', c: '#38bdf8' }
    ],
    deep: '无 NVLink 集群的黄金法则：① 机内 TP 尽量止步于同 PCIe Switch 下的 TP4 或单机 TP8（绝不跨机做 TP16，否则每层两次 AllReduce 的延迟会直接崩盘）；② 跨机扩展优先使用 EP (Expert Parallelism，MoE 路由天然适合 All-to-All + Micro-Batch 双流通信计算重叠)、PP (Pipeline Parallelism，仅层间点对点发一次激活) 和 PD 分离！'
  },
  glm54_overview: {
    plain: '把 GLM-5.4 想象成一家生意火爆的米其林后厨：不能让「洗菜切菜 (Prefill 读长文)」和「爆炒上菜 (Decode 逐字输出)」抢同一口锅！我们用 2 台 8 卡专门洗菜切菜，再把压成浓缩高汤块的 KV Cache 通过 400G 网线秒传给另外 2 台 8 卡专心爆炒出餐！',
    flow: [
      { t: '智能路由', c: '#38bdf8' },
      { t: 'P 池 16卡 (TTFT)', c: '#f97316' },
      { t: '400G RDMA 传 KV', c: '#00f5d4' },
      { t: 'D 池 16卡 (TPOT)', c: '#76b900' }
    ],
    deep: 'GLM-5.4 的三大架构特性天生契合 RTX PRO 6000D 多机集群：① 753.99B 参数在 MXFP8 下 726.64 GiB，2 台 8 卡 (1,344 GB) 即可完整驻留，4 台 8 卡 (2,688 GB) 组成 16P+16D 分离集群；② Sparse MLA 将 32K KV 压缩到仅 1.47 GB (FP8) / 799 MB (NVFP4)，使 400G RDMA 逐层传输几乎零额外延迟；③ 256 路由专家在 Decode 池走 AttnDP16 + EP16，彻底消除 TP AllReduce，每卡仅存 16 专家，配合 Continuous Batching + Chunked Prefill + EPLB 冗余专家完美解决批处理与长尾抖动！'
  }
};

export const RTX6000D_BANDWIDTH_LINKS = {
  card: [
    {
      from: new THREE.Vector3(0, 0.24, 0),
      fromOff: new THREE.Vector3(0, 0.24, 0),
      to: new THREE.Vector3(-0.62, 0.22, 0.26),
      toOff: new THREE.Vector3(-0.22, 0.16, 0.18),
      arcVec: new THREE.Vector3(0, 0.28, 0.12),
      value: '~1.57 TB/s',
      title: 'GB202 ↔ 28× GDDR7 (448-bit)',
      sub: '84 GB ECC · 非 HBM (对比 B200 8 TB/s)',
      color: '#00f5d4',
      group: 'memory'
    },
    {
      from: new THREE.Vector3(0, 0.24, 0),
      fromOff: new THREE.Vector3(0, 0.24, 0),
      to: new THREE.Vector3(-0.12, -0.02, 0.42),
      toOff: new THREE.Vector3(0, -0.25, 0.16),
      arcVec: new THREE.Vector3(0, -0.15, 0.28),
      value: '64单 / 128双 GB/s',
      title: 'PCIe Gen5 x16 主机/P2P 总线',
      sub: '❌ 无物理 NVLink · 依赖 PCIe Switch + RDMA',
      color: '#a855f7',
      group: 'pcie'
    },
    {
      from: new THREE.Vector3(0.95, 0.24, -0.12),
      fromOff: new THREE.Vector3(0.28, 0.12, 0),
      to: new THREE.Vector3(0.38, 0.24, 0),
      toOff: new THREE.Vector3(0.14, 0.20, 0),
      arcVec: new THREE.Vector3(0, 0.26, -0.12),
      value: '400 W TDP',
      title: '12V-2×6 → 18+4 相 DrMOS VRM',
      sub: '双槽企业风道 · 8卡整机仅 ~4.5 kW',
      color: '#f59e0b',
      group: 'power'
    }
  ],
  die_sm: [
    {
      from: new THREE.Vector3(-1.38, 0.18, 0),
      fromOff: new THREE.Vector3(-0.32, 0, 0),
      to: new THREE.Vector3(-0.62, 0.22, 0),
      toOff: new THREE.Vector3(-0.1, 0.18, 0),
      arcVec: new THREE.Vector3(0, 0.34, 0.18),
      value: '1.57 TB/s',
      title: 'GDDR7 → 14× MC → 128MB L2',
      sub: 'Decode 绝对瓶颈：逐 Token 狂扫权重/KV',
      color: '#00f5d4',
      group: 'memory'
    },
    {
      from: new THREE.Vector3(-0.62, 0.22, 0),
      fromOff: new THREE.Vector3(-0.1, 0.18, 0),
      to: new THREE.Vector3(0.95, 0.38, 0),
      toOff: new THREE.Vector3(0.22, 0.22, 0),
      arcVec: new THREE.Vector3(0, 0.55, 0.25),
      value: '~5 TB/s → TMA',
      title: 'L2 Crossbar → TMA → 128KB SMEM',
      sub: '异步双缓冲分块加载，掩盖 400 周期延迟',
      color: '#a855f7',
      group: 'memory'
    },
    {
      from: new THREE.Vector3(0.95, 0.56, 0),
      fromOff: new THREE.Vector3(0.22, 0.32, 0),
      to: new THREE.Vector3(0.95, 0.92, 0),
      toOff: new THREE.Vector3(0.22, 0.56, 0),
      arcVec: new THREE.Vector3(0.35, 0.12, 0.22),
      value: '776 TF FP8 / 1.55 PF FP4',
      title: 'SMEM → 4× Warp 调度 → 5th Tensor Core',
      sub: 'Prefill 算力吃满 · 156 SM 同步脉动乘累加',
      color: '#95e600',
      group: 'compute'
    }
  ],
  cluster: [
    {
      from: new THREE.Vector3(-1.55, 0.42, 0.2),
      fromOff: new THREE.Vector3(-0.35, 0, 0.15),
      to: new THREE.Vector3(-0.85, 0.42, 0.2),
      toOff: new THREE.Vector3(-0.15, 0, 0.15),
      arcVec: new THREE.Vector3(0, 0.42, 0.22),
      value: '64单 / 128双 GB/s',
      title: '机内同 Switch GPU P2P',
      sub: 'Broadcom PCIe Gen5 Switch (Dual-Root 4+4)',
      color: '#a855f7',
      group: 'pcie'
    },
    {
      from: new THREE.Vector3(-1.2, 0.65, -0.35),
      fromOff: new THREE.Vector3(-0.25, 0.12, -0.25),
      to: new THREE.Vector3(0, 1.78, -0.35),
      toOff: new THREE.Vector3(0, 0.45, -0.25),
      arcVec: new THREE.Vector3(-0.2, 0.35, 0),
      value: '8× 400G = 3.2 Tb/s',
      title: '单机 GPUDirect RDMA 上联',
      sub: '1:1 轨道优化 (50 GB/s 单向/卡直通显存)',
      color: '#00f5d4',
      group: 'network'
    },
    {
      from: new THREE.Vector3(0, 1.78, -0.35),
      fromOff: new THREE.Vector3(0, 0.45, -0.25),
      to: new THREE.Vector3(1.2, 0.65, -0.35),
      toOff: new THREE.Vector3(0.25, 0.12, -0.25),
      arcVec: new THREE.Vector3(0.2, 0.35, 0),
      value: '400单 / 800双 GB/s',
      title: 'Leaf-Spine 无损 RoCEv2 / IB NDR',
      sub: '跨机 EP All-to-All & PD 分离 KV 通道 (< 2 μs)',
      color: '#38bdf8',
      group: 'network'
    }
  ],
  glm54_flow: [
    {
      from: new THREE.Vector3(-2.35, 0.95, 0.35),
      fromOff: new THREE.Vector3(-0.35, 0.2, 0.2),
      to: new THREE.Vector3(-1.25, 0.65, 0.15),
      toOff: new THREE.Vector3(-0.22, 0.1, 0.1),
      arcVec: new THREE.Vector3(0, 0.42, 0.15),
      value: 'Prompt [B, S, 6144]',
      title: '智能网关 → Prefill 池 (16卡)',
      sub: 'Radix Prefix 命中分流 + Chunked Prefill 切块',
      color: '#38bdf8',
      group: 'network'
    },
    {
      from: new THREE.Vector3(-1.25, 0.65, 0.15),
      fromOff: new THREE.Vector3(-0.22, 0.1, 0.1),
      to: new THREE.Vector3(1.25, 0.65, 0.15),
      toOff: new THREE.Vector3(0.22, 0.1, 0.1),
      arcVec: new THREE.Vector3(0, 0.72, 0.28),
      value: '32K FP8: 1.47 GB (~33ms)',
      title: '400G RDMA 逐层异步传 KV',
      sub: 'Pool 1 (79L×576d) + Pool 2 (22L×128d) 流式推送',
      color: '#00f5d4',
      group: 'network'
    },
    {
      from: new THREE.Vector3(0.75, 0.52, -0.35),
      fromOff: new THREE.Vector3(0.15, 0.1, -0.2),
      to: new THREE.Vector3(1.75, 0.52, 0.45),
      toOff: new THREE.Vector3(0.32, 0.1, 0.2),
      arcVec: new THREE.Vector3(0, 0.46, 0.1),
      value: 'EP16 All-to-All (Top-8)',
      title: 'Decode 池 256 专家跨卡分发/回收',
      sub: 'AttnDP16 + EP16 · 16 专家/卡 · Micro-Batch 双流重叠',
      color: '#95e600',
      group: 'compute'
    }
  ]
};

export const RTX6000D_ROADMAP = [
  {
    step: '01',
    level: '单卡硬件真相',
    levelColor: '#00f5d4',
    title: '拆解 RTX PRO 6000D：认清 GDDR7 与无 NVLink',
    summary: '先彻底拆开这张 84GB PCIe 黑盒卡：搞清楚它为什么用的是 28 颗 GDDR7 ECC (1.57 TB/s) 而非 HBM3e，以及取消 NVLink 后对大模型推理的深远影响。',
    keyFacts: ['GB202 · 156 SM', '84 GB GDDR7 (448-bit)', '1.57 TB/s (非 HBM)', '无 NVLink · 400W'],
    jumpLabel: '① 爆炸拆解单卡 RTX PRO 6000D →',
    jumpAction: { mode: 'card', explode: 0.78 }
  },
  {
    step: '02',
    level: '深入硅片内部',
    levelColor: '#95e600',
    title: '钻进 GB202 & SM：权重如何加载、Tensor Core 如何算？',
    summary: '放大 1 颗 SM 看清 GigaThread、128MB L2、TMA 异步双缓冲、Warp 调度器与第 5 代 Tensor Core 的协作，并实时切换 Prefill vs Decode 观察算存瓶颈翻转！',
    keyFacts: ['TMA 异步双缓冲', '4× Warp 调度隐藏延迟', 'Prefill 算力密集', 'Decode 带宽密集'],
    jumpLabel: '② 深入 GB202 & SM 实时仿真 →',
    jumpAction: { mode: 'die_sm', explode: 0.35 }
  },
  {
    step: '03',
    level: '多机 8卡互联',
    levelColor: '#a855f7',
    title: '多台 8卡 6000D 如何组网？PCIe Switch + 400G RDMA',
    summary: '没有 NVLink 怎么连多台 8 卡机？看懂机内 Broadcom PCIe Gen5 Switch (Dual-Root 4+4) 与 1:1 轨道优化 400G ConnectX-7 GPUDirect RDMA 交换网！',
    keyFacts: ['Dual-Root 4+4 Switch', 'P2P 64 GB/s 单向', '1:1 400G GDR', 'Leaf-Spine 无损网'],
    jumpLabel: '③ 查看多台 8卡 3D 互联拓扑 →',
    jumpAction: { mode: 'cluster', explode: 0.45, bandwidth: true }
  },
  {
    step: '04',
    level: 'GLM-5.4 全栈部署',
    levelColor: '#f97316',
    title: 'GLM-5.4 切分、单请求、批处理、长尾与 PD 分离',
    summary: '在 4×8卡 (32卡) 沙盘中追踪一条请求走完 106+1 步 Loop MoE，吃透 Continuous Batching、Chunked Prefill、长尾热点治理与 400G RDMA PD 分离！',
    keyFacts: ['MXFP8 727 GiB (≥16卡)', 'Three-Bank Sparse MLA', 'EP16 + Matrix Absorption', 'PD 分离 33ms 传 KV'],
    jumpLabel: '④ 进入 GLM-5.4 部署与 PD 分离沙盘 →',
    jumpAction: { mode: 'glm54_flow', explode: 0.2 }
  }
];
