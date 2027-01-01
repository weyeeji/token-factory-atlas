import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ============================================================================
// 1. Canonical 6-Lab & 24-Technology Full-Stack Knowledge Graph
// ============================================================================
const INFRA_LABS = [
  {
    id: 'parallelism',
    labNo: 'LAB 01',
    layerKey: 'L4',
    layerOrder: 4, // 1=bottom, 6=top in 3D Tower
    layerShort: '5D 并行',
    layerLabel: 'Layer 4 · 分布式并行与通信',
    title: '分布式并行与集合通信',
    href: './parallelism.html',
    color: '#6366f1',
    lightTextBtn: true,
    categories: ['training'],
    summary: '打通万亿参数多机多卡训练的 5D 切分法则，透视显存切分、流水线气泡掩盖与 Ring / Tree 集合通信的带宽延迟权衡。',
    scenes: [
      { id: '01', name: 'DP & ZeRO-1/2/3 / FSDP', desc: '优化器状态、梯度与权重逐级切分 3D 显存演化' },
      { id: '02', name: 'TP + SP 张量与序列并行', desc: 'Megatron 列/行切分与 LayerNorm 激活切分通信流' },
      { id: '03', name: 'PP 流水线 (GPipe/1F1B/DualPipe)', desc: '正向/反向调度与双向微批次掩盖近零气泡对比' },
      { id: '04', name: 'EP & CP (Ring Attention)', desc: 'MoE 专家跨卡路由与超长序列环形 KV 传递' },
      { id: '05', name: 'Ring / Tree All-Reduce & All-to-All', desc: '带宽最优环状归约 vs 延迟最优双树拓扑实演' }
    ],
    formulas: [
      'M_ZeRO3 = 16Ψ/N',
      'Bubble = (p-1)/(m+p-1)',
      'V_Ring = 2(N-1)/N · D'
    ],
    hudMeta: 'M_ZeRO3 = 16Ψ/N · Bubble = (p-1)/(m+p-1) · Ring/Tree 集合通信'
  },
  {
    id: 'inference',
    labNo: 'LAB 02',
    layerKey: 'L5',
    layerOrder: 5,
    layerShort: '推理引擎',
    layerLabel: 'Layer 5 · 推理引擎与 KV 调度',
    title: '大模型推理引擎内核',
    href: './inference-engine.html',
    color: '#10b981',
    lightTextBtn: false,
    categories: ['inference'],
    summary: '彻底拆解 vLLM / SGLang / Mooncake 底层调度物理：从 Prefill/Decode Roofline 本质到页式显存管理、前缀复用与 PD 分离。',
    scenes: [
      { id: '01', name: 'Prefill vs Decode 物理本质', desc: '算力受限首字阶段 vs 带宽受限自回归逐字阶段 3D Roofline' },
      { id: '02', name: 'Continuous Batching & Chunked Prefill', desc: 'Iteration-level 动态插槽与长 Prompt 分块消抖' },
      { id: '03', name: 'PagedAttention & RadixAttention', desc: '虚拟显存页表消除 60% 碎片 + LRU 前缀树零重算' },
      { id: '04', name: 'PD 分离架构 (Mooncake / DistServe)', desc: 'P/D 独立算力池 + RDMA KVCache 高速接力通道' }
    ],
    formulas: [
      'TTFT ∝ FLOPs_prefill / P_peak',
      'TPOT ≈ (W_bytes+KV_bytes) / BW_HBM',
      'KV_Waste < 4%'
    ],
    hudMeta: 'Prefill/Decode Roofline · PagedAttention <4% 碎片 · Mooncake PD 分离'
  },
  {
    id: 'kernels',
    labNo: 'LAB 03',
    layerKey: 'L2',
    layerOrder: 2,
    layerShort: 'GPU 算子',
    layerLabel: 'Layer 2 · GPU 硅片与显存微架构',
    title: 'GPU 算子、显存与量化',
    href: './kernels-memory.html',
    color: '#76b900',
    lightTextBtn: false,
    categories: ['training', 'inference', 'silicon-net'],
    summary: '直击芯片内部 HBM→L2→SRAM→寄存器存储金字塔，可视化 FlashAttention 分块流水、NVFP4 微块量化与算子融合加速。',
    scenes: [
      { id: '01', name: 'HBM→L2→SRAM→Reg 金字塔 + TMA', desc: 'Tensor Memory Accelerator 异步零寄存器搬运链路' },
      { id: '02', name: 'FlashAttention-1/2/3/4 Tiling', desc: 'SRAM 分块驻留与 Online Softmax 增量归约演进' },
      { id: '03', name: 'BF16 / FP8 / MXFP4 / NVFP4 量化', desc: 'E4M3/E5M2 与 16 元素微块双级缩放无损压缩' },
      { id: '04', name: '算子融合 & CUDA Graph', desc: '消除中间 HBM 写回与 CPU Kernel Launch 阻塞' }
    ],
    formulas: [
      'IO_FA = Θ(N²d²/M)',
      'P_eff = min(P_peak, AI·BW)',
      'NVFP4 ≈ 0.5625 B/param'
    ],
    hudMeta: 'IO_FA = Θ(N²d²/M) · HBM→SRAM TMA 异步搬运 · FP8/NVFP4 微块量化'
  },
  {
    id: 'specmoe',
    labNo: 'LAB 04',
    layerKey: 'L6',
    layerOrder: 6,
    layerShort: '投机/MoE',
    layerLabel: 'Layer 6 · 投机解码、MoE 与稀疏 KV',
    title: '投机解码、MoE与稀疏KV',
    href: './speculative-moe.html',
    color: '#f59e0b',
    lightTextBtn: false,
    categories: ['inference'],
    summary: '打破自回归 1 Token/step 天花板与 1M 上下文显存墙：无损投机验证、DeepEP 专家通信掩盖及 KV 状态百倍坍缩。',
    scenes: [
      { id: '01', name: 'Draft-Verify / EAGLE / MTP 投机解码', desc: '树状草稿并行验证与严格无损拒绝采样概率流' },
      { id: '02', name: 'MoE All-to-All 掩盖 (DeepEP) & EPLB', desc: '计算-通信双流重叠与冗余热点专家负载均衡' },
      { id: '03', name: '1M 上下文 KV 坍缩全谱系', desc: 'MHA → GQA → MLA → O(1) SSM → QSA 显存体积骤降' }
    ],
    formulas: [
      'E[L] = (1-α^(γ+1))/(1-α)',
      'MLA KV ≈ 5–13% MHA',
      'SSM State = O(1)'
    ],
    hudMeta: 'E[L] = (1-α^(γ+1))/(1-α) · DeepEP/EPLB · MHA→MLA→SSM 坍缩'
  },
  {
    id: 'networking',
    labNo: 'LAB 05',
    layerKey: 'L3',
    layerOrder: 3,
    layerShort: '集群网络',
    layerLabel: 'Layer 3 · 硅光互连、RDMA 与存储 I/O',
    title: '万卡集群网络与存储 I/O',
    href: './networking-fabric.html',
    color: '#06b6d4',
    lightTextBtn: false,
    categories: ['training', 'silicon-net', 'facility-ops'],
    summary: '跨越单机柜铜缆 2 米物理墙：解析 LPO/CPO 硅光、Rail-Optimized 轨优化、逐包喷洒 RDMA 与 3FS/异步 Checkpoint I/O 引擎。',
    scenes: [
      { id: '01', name: '铜缆 2m 极限 vs LPO / CPO 硅光', desc: '224G SerDes 趋肤损耗衰减与共封装光学能效跃迁' },
      { id: '02', name: 'Fat-Tree & Rail-Optimized 轨优化', desc: '同号 GPU 一跳直连 Rail Leaf 规避跨脊拥塞' },
      { id: '03', name: 'GPUDirect RDMA & Packet Spraying', desc: '网卡直读写显存零拷贝 + 逐包喷洒打满链路' },
      { id: '04', name: '异步 Checkpoint & 3FS / 多级 KV 卸载', desc: '零停顿内存快照与 NVMe/3FS 高吞吐并发读取' }
    ],
    formulas: [
      'L_Cu ≤ 2m @ 224G',
      'BW_Bisect = N·B/2',
      'T_ckpt_stall ≈ 0 s'
    ],
    hudMeta: '224G 铜缆 ≤2m vs CPO 硅光 · Rail-Optimized · GPUDirect RDMA & 3FS'
  },
  {
    id: 'energy',
    labNo: 'LAB 06',
    layerKey: 'L1',
    layerOrder: 1,
    layerShort: '算电/容错',
    layerLabel: 'Layer 1 · 吉瓦级算电协同与集群容错',
    title: '吉瓦级算电协同与容错',
    href: './cluster-ops-energy.html',
    color: '#f43f5e',
    lightTextBtn: true,
    categories: ['training', 'facility-ops'],
    summary: 'AI 算力的物理底座与商业终局：800V 高压直流降损、直触液冷热力学、万卡集群秒级故障自愈与每百万 Token 经济学。',
    scenes: [
      { id: '01', name: '800V DC 高压直流供配电', desc: '54V→800V 母排电流骤降 14.8×，焦耳铜损直降 99.54%' },
      { id: '02', name: '直触式液冷 DLC & PUE 热力学', desc: '千瓦级芯片温水冷板换热流量与极低 PUE 建模' },
      { id: '03', name: '万卡故障自愈、SDC 与 ETTR', desc: 'MTBF 缩放规律、热备顶替与亚分钟级恢复 Goodput' },
      { id: '04', name: 'Token 工厂经济学 ($/M Tokens)', desc: 'CapEx/OpEx、MFU、Goodput 与每瓦 Token 产出拆解' }
    ],
    formulas: [
      'P_loss = I²R',
      'Q = ṁ·c_p·ΔT',
      'Goodput = MFU·(1-T_down/T)'
    ],
    hudMeta: 'P_loss = I²R (800V 降损 99.54%) · Q = ṁc_pΔT · ETTR & $/M Tokens'
  }
];

const LAB_BY_ID = Object.fromEntries(INFRA_LABS.map((l) => [l.id, l]));

// Ordered bottom (Layer 1) to top (Layer 6) for the 3D Full-Stack Tower
const TOWER_LAYERS = [...INFRA_LABS].sort((a, b) => a.layerOrder - b.layerOrder);

const TECH_MATRIX_24 = [
  // Lab 01 (L4)
  {
    name: 'DP & ZeRO-1/2/3 / FSDP',
    sub: 'Data Parallel & Fully Sharded State',
    layer: 'L4',
    layerText: 'L4 · 分布式并行',
    pain: '单卡显存无法容纳万亿参数模型的优化器状态 (12Ψ)、梯度 (2Ψ) 与权重 (2Ψ)',
    formula: '<code>16Ψ/N</code> 显存线性切分；ZeRO-3 通信量 <code>3Ψ</code>',
    labId: 'parallelism',
    href: './parallelism.html',
    accent: '#6366f1'
  },
  {
    name: 'TP + SP (张量与序列并行)',
    sub: 'Megatron Tensor & Sequence Parallel',
    layer: 'L4',
    layerText: 'L4 · 节点内并行',
    pain: '单层超大矩阵乘权重与 LayerNorm/Dropout 激活值撑爆单卡显存',
    formula: '每层 <code>2× All-Reduce</code>（SP 拆为 AG+RS），强依赖 NVLink 带宽',
    labId: 'parallelism',
    href: './parallelism.html',
    accent: '#6366f1'
  },
  {
    name: 'PP (GPipe / 1F1B / Interleaved / DualPipe)',
    sub: 'Pipeline Parallelism & Bubble Hiding',
    layer: 'L4',
    layerText: 'L4 · 流水线并行',
    pain: '按层切分导致前后级 GPU 串行等待，产生高比例空转气泡 (Bubble)',
    formula: '<code>Bubble = (p-1)/(m+p-1)</code>；DualPipe 双向重叠压至近 <code>0%</code>',
    labId: 'parallelism',
    href: './parallelism.html',
    accent: '#6366f1'
  },
  {
    name: 'EP & CP (Ring Attention) + Ring/Tree 通信',
    sub: 'Expert / Context Parallel & Collectives',
    layer: 'L4',
    layerText: 'L4 · 专家与通信',
    pain: 'MoE 跨卡专家分发与 1M 序列 QK^T 通信延迟成为千卡扩展瓶颈',
    formula: 'Ring 通信量 <code>2(N-1)/N·D</code> 带宽最优；Tree 延迟 <code>O(log N)</code>',
    labId: 'parallelism',
    href: './parallelism.html',
    accent: '#6366f1'
  },

  // Lab 02 (L5)
  {
    name: 'Prefill vs Decode 物理本质',
    sub: 'LLM Serving Roofline Dichotomy',
    layer: 'L5',
    layerText: 'L5 · 推理引擎',
    pain: '首字计算密集与逐字访存密集混部抢占，导致吞吐与延迟双输',
    formula: 'Prefill <code>AI ≫ Ridge</code> 算力受限；Decode <code>TPOT ≈ (W_bytes+KV_bytes)/BW</code>',
    labId: 'inference',
    href: './inference-engine.html',
    accent: '#10b981'
  },
  {
    name: 'Continuous Batching & Chunked Prefill',
    sub: 'Iteration-Level Scheduling',
    layer: 'L5',
    layerText: 'L5 · 调度内核',
    pain: '静态组批等待最长请求结束空耗算力，长 Prompt 插队引起解码卡顿',
    formula: 'Token 级动态组批吞吐提升 <code>5–20×</code>，分块稳控 ITL 尾延迟',
    labId: 'inference',
    href: './inference-engine.html',
    accent: '#10b981'
  },
  {
    name: 'PagedAttention & RadixAttention',
    sub: 'Virtual KV Paging & Prefix Radix Tree',
    layer: 'L5',
    layerText: 'L5 · KV 显存管理',
    pain: '连续显存预分配造成 60%+ 碎片浪费，多轮/System Prompt 反复重算',
    formula: 'KV 碎片率 <code>&lt; 4%</code>；Radix 前缀命中令 TTFT 下降 <code>5–10×</code>',
    labId: 'inference',
    href: './inference-engine.html',
    accent: '#10b981'
  },
  {
    name: 'PD 分离架构 (Mooncake / DistServe)',
    sub: 'Prefill-Decode Disaggregated Serving',
    layer: 'L5',
    layerText: 'L5 · 分布式推理',
    pain: 'Prefill 尖峰抢占算力破坏 Decode TPOT SLA，无法独立按需扩缩容',
    formula: 'P/D 独立算力池 + RDMA KVCache 迁移，有效 <code>Goodput ↑ 2–4×</code>',
    labId: 'inference',
    href: './inference-engine.html',
    accent: '#10b981'
  },

  // Lab 03 (L2)
  {
    name: 'HBM → L2 → SRAM → Reg 存储金字塔 + TMA',
    sub: 'GPU Memory Hierarchy & Async Copy',
    layer: 'L2',
    layerText: 'L2 · GPU 微架构',
    pain: '算力增速远超 HBM 带宽，Tensor Core 频繁停顿等待片外访存',
    formula: 'HBM3e/4 <code>8–22 TB/s</code> vs SRAM <code>~100 TB/s</code>；TMA 异步零寄存器搬运',
    labId: 'kernels',
    href: './kernels-memory.html',
    accent: '#76b900'
  },
  {
    name: 'FlashAttention-1/2/3/4 Tiling & Online Softmax',
    sub: 'IO-Aware Exact Attention Kernel',
    layer: 'L2',
    layerText: 'L2 · 核心算子',
    pain: '标准 Attention 反复向 HBM 读写 O(N²) 注意力矩阵导致访存墙',
    formula: 'HBM 访问骤降至 <code>Θ(N²d²/M)</code>，显存 <code>O(N)</code>，FA3/4 原生 FP8 流水',
    labId: 'kernels',
    href: './kernels-memory.html',
    accent: '#76b900'
  },
  {
    name: 'BF16 / FP8 / MXFP4 / NVFP4 微块量化',
    sub: 'Sub-Byte Microscaling Quantization',
    layer: 'L2',
    layerText: 'L2 · 低比特精度',
    pain: '高精度权重占满 HBM 容量并拖慢 Decode 访存带宽与矩阵算力',
    formula: 'FP8 压缩 <code>2×</code>；NVFP4 (16 素微块 + FP8 缩放) 仅 <code>0.5625 B/param</code>',
    labId: 'kernels',
    href: './kernels-memory.html',
    accent: '#76b900'
  },
  {
    name: '算子融合 (Kernel Fusion) & CUDA Graph',
    sub: 'Memory Traffic & Launch Overhead Elimination',
    layer: 'L2',
    layerText: 'L2 · 算子与图执行',
    pain: '逐元素小算子频繁读写 HBM 且 CPU 逐个发射 Kernel 造成 GPU 空隙',
    formula: '融合消除中间写回 + 整图重放，小 Batch Decode 延迟降 <code>20–40%</code>',
    labId: 'kernels',
    href: './kernels-memory.html',
    accent: '#76b900'
  },

  // Lab 04 (L6)
  {
    name: 'Draft-Verify 无损投机解码',
    sub: 'Lossless Speculative Decoding',
    layer: 'L6',
    layerText: 'L6 · 投机与 MoE',
    pain: '自回归 Decode 每次前向仅产出 1 Token，严重浪费 GPU 矩阵算力',
    formula: '期望步产 <code>E[L] = (1-α^(γ+1))/(1-α)</code>，拒绝采样严格无损',
    labId: 'specmoe',
    href: './speculative-moe.html',
    accent: '#f59e0b'
  },
  {
    name: 'EAGLE / MTP 多 Token 预测头',
    sub: 'Feature-Level Tree Draft & Multi-Token Prediction',
    layer: 'L6',
    layerText: 'L6 · 原生投机',
    pain: '外挂小草稿模型特征不对齐、接受率低且引入额外显存与维护成本',
    formula: '复用主干隐状态 + 树状并行验证，实测端到端 Decode 提速 <code>2.5–3.8×</code>',
    labId: 'specmoe',
    href: './speculative-moe.html',
    accent: '#f59e0b'
  },
  {
    name: 'MoE All-to-All 掩盖 (DeepEP) & EPLB 均衡',
    sub: 'Expert Dispatch Overlap & Load Balancing',
    layer: 'L6',
    layerText: 'L6 · 稀疏路由',
    pain: '跨节点专家分发 All-to-All 阻塞计算流，热门专家过载拖慢全批',
    formula: 'DeepEP 双流通信计算重叠 + EPLB 冗余副本令负载均衡度 <code>&gt;95%</code>',
    labId: 'specmoe',
    href: './speculative-moe.html',
    accent: '#f59e0b'
  },
  {
    name: '1M 上下文 KV 坍缩 (MHA→GQA→MLA→SSM→QSA)',
    sub: 'Ultra-Long Context State Compression',
    layer: 'L6',
    layerText: 'L6 · 稀疏状态',
    pain: '百万 Token 上下文下传统 MHA KV Cache 高达数 TB 无法部署',
    formula: 'MLA 压缩 <code>93%</code>；Mamba/DeltaNet <code>O(1)</code> 恒定状态；混合压缩 <code>30–734×</code>',
    labId: 'specmoe',
    href: './speculative-moe.html',
    accent: '#f59e0b'
  },

  // Lab 05 (L3)
  {
    name: '铜缆 2m 物理极限 vs LPO / CPO 硅光互连',
    sub: '224G SerDes Skin Effect & Co-Packaged Optics',
    layer: 'L3',
    layerText: 'L3 · 网络与存储',
    pain: '224G 通道趋肤效应与介质损耗将无源铜缆锁死在 ~2 米机柜内',
    formula: 'DAC <code>≤2m (&lt;1 pJ/b)</code>；CPO 共封装硅光较传统光模块降耗 <code>50–65%</code>',
    labId: 'networking',
    href: './networking-fabric.html',
    accent: '#06b6d4'
  },
  {
    name: 'Fat-Tree & Rail-Optimized 轨优化拓扑',
    sub: 'Non-Blocking AI Cluster Network Fabric',
    layer: 'L3',
    layerText: 'L3 · 集群拓扑',
    pain: '跨脊交换机多跳冲突与路由哈希碰撞引发万卡集合通信长尾抖动',
    formula: '同号 GPU 一跳直连 Rail Leaf；全对分带宽 <code>BW_Bisect = N·B/2</code>',
    labId: 'networking',
    href: './networking-fabric.html',
    accent: '#06b6d4'
  },
  {
    name: 'GPUDirect RDMA & Packet Spraying 喷洒路由',
    sub: 'Zero-Copy NIC-to-HBM & Adaptive Load Balancing',
    layer: 'L3',
    layerText: 'L3 · 传输协议',
    pain: '经 Host CPU 拷贝延迟高，传统 ECMP 流哈希极化导致大象流拥塞',
    formula: 'NIC 直读写 HBM 零拷贝；逐包喷洒将有效链路利用率推至 <code>&gt;95%</code>',
    labId: 'networking',
    href: './networking-fabric.html',
    accent: '#06b6d4'
  },
  {
    name: '异步 Checkpoint & 3FS / 多级 KV 卸载',
    sub: 'Zero-Stall Checkpointing & Disaggregated Storage',
    layer: 'L3',
    layerText: 'L3 · 存储与卸载',
    pain: '万卡同步写盘停机数十分钟 + HBM 存不下海量多轮历史会话 KV',
    formula: 'Host 快照异步落盘停顿 <code>~0 s</code>；3FS/NVMe 集群读吞吐达 <code>TB/s</code> 级',
    labId: 'networking',
    href: './networking-fabric.html',
    accent: '#06b6d4'
  },

  // Lab 06 (L1)
  {
    name: '800V DC 高压直流供配电架构',
    sub: 'High-Voltage Rack Power Delivery',
    layer: 'L1',
    layerText: 'L1 · 算电与容错',
    pain: '单机柜功率跃升至 180–600 kW，传统 54V 母排电流暴涨铜损失控',
    formula: '<code>P_loss = I²R</code>；54V→800V 电流降 <code>14.8×</code>，焦耳热损骤降 <code>99.54%</code>',
    labId: 'energy',
    href: './cluster-ops-energy.html',
    accent: '#f43f5e'
  },
  {
    name: '直触式液冷 DLC & PUE 热力学',
    sub: 'Direct-to-Chip Liquid Cooling & Thermal Budget',
    layer: 'L1',
    layerText: 'L1 · 散热物理',
    pain: '单芯片 TDP 突破 1,200–2,000W，风冷空气比热容触及换热上限',
    formula: '<code>Q = ṁ·c_p·ΔT</code>；温水液冷数据中心 PUE 压低至 <code>1.05–1.12</code>',
    labId: 'energy',
    href: './cluster-ops-energy.html',
    accent: '#f43f5e'
  },
  {
    name: '万卡故障自愈、静默数据损坏 (SDC) & ETTR',
    sub: 'Hyperscale Resilience & Elastic Recovery',
    layer: 'L1',
    layerText: 'L1 · 集群可靠性',
    pain: '万卡规模下平均每数小时出现硬件/光模块异常，人工重启重算血亏',
    formula: '<code>MTBF ∝ 1/N</code>；热备隔离 + 亚分钟级 ETTR 守住 <code>Goodput &gt;92%</code>',
    labId: 'energy',
    href: './cluster-ops-energy.html',
    accent: '#f43f5e'
  },
  {
    name: 'Token 工厂经济学 ($/M Tokens · MFU · Goodput)',
    sub: 'Unit Economics of AI Token Factories',
    layer: 'L1',
    layerText: 'L1 · 工厂经济学',
    pain: '纸面峰值 TFLOPS 不等于商业产出，需穿透算电成本衡量每瓦收益',
    formula: '<code>$/M Tok = (CapEx+OpEx)/(Tok/s·Goodput)</code>；<code>Tok/W</code> 决定护城河',
    labId: 'energy',
    href: './cluster-ops-energy.html',
    accent: '#f43f5e'
  }
];

const STUDY_TRACKS = [
  {
    id: 'beginner-7d',
    tag: 'TRACK 01 · ZERO TO HERO',
    duration: '推荐周期 · 7 天',
    title: '小白 7 天全栈入门路径',
    desc: '零门槛建立 AI Infra 整体物理直觉：先看懂电、热和芯片，再打通分布式训练与推理引擎的核心概念。',
    accent: '#38bdf8',
    accent2: '#10b981',
    steps: [
      {
        num: 'Day 1–2',
        title: '算电底座与 GPU 显存金字塔',
        detail: 'Lab 06 (800V/液冷/Token 经济学) → Lab 03 (HBM→SRAM 金字塔 & FP8/NVFP4)',
        href: './cluster-ops-energy.html'
      },
      {
        num: 'Day 3–4',
        title: '多卡如何协同训练大模型',
        detail: 'Lab 01 (ZeRO 显存切分、TP/PP 气泡直观演示、Ring All-Reduce)',
        href: './parallelism.html'
      },
      {
        num: 'Day 5–6',
        title: '为什么推理会变慢与如何加速',
        detail: 'Lab 02 (Prefill vs Decode、PagedAttention) → Lab 04 (投机解码与 KV 压缩)',
        href: './inference-engine.html'
      },
      {
        num: 'Day 7',
        title: '万卡集群织网 + 亲手做 Roofline 选型',
        detail: 'Lab 05 (铜缆 vs 硅光与 RDMA) → 打开协同模拟器实战测算显存与吞吐',
        href: './networking-fabric.html'
      }
    ],
    outcome: '达成目标：完整串起「机房电力 → 芯片算子 → 训练并行 → 推理引擎」全链路，面试与方案评审不再迷糊。'
  },
  {
    id: 'inference-opt',
    tag: 'TRACK 02 · SERVING SPECIALIST',
    duration: '核心聚焦 · 延迟与吞吐',
    title: '大模型推理优化专项',
    desc: '面向 LLM Serving 研发与性能优化工程师，深挖 TTFT / TPOT / ITL 帕累托前沿与百万上下文部署瓶颈。',
    accent: '#10b981',
    accent2: '#f59e0b',
    steps: [
      {
        num: 'Step 01',
        title: '吃透推理引擎调度内核与 PD 分离',
        detail: 'Lab 02 · Continuous Batching、Chunked Prefill、RadixAttention 与 Mooncake',
        href: './inference-engine.html'
      },
      {
        num: 'Step 02',
        title: '把算子访存与低比特量化榨到极致',
        detail: 'Lab 03 · FlashAttention-3/4、NVFP4 微块量化、Kernel Fusion & CUDA Graph',
        href: './kernels-memory.html'
      },
      {
        num: 'Step 03',
        title: '突破自回归上限与 1M 长文本显存墙',
        detail: 'Lab 04 · EAGLE/MTP 无损投机、DeepEP 专家掩盖、MLA/SSM 恒定状态坍缩',
        href: './speculative-moe.html'
      },
      {
        num: 'Step 04',
        title: '多级 KV 卸载与每百万 Token 成本核算',
        detail: 'Lab 05 (3FS/NVMe KV 卸载) + Lab 06 ($/M Tokens & Tok/W 商业测算)',
        href: './networking-fabric.html'
      }
    ],
    outcome: '达成目标：具备独立诊断线上推理吞吐瓶颈、设计 PD 分离与 MoE 低延迟服务集群的实战架构力。'
  },
  {
    id: 'cluster-architect',
    tag: 'TRACK 03 · 10K+ GPU ARCHITECT',
    duration: '核心聚焦 · 万卡预训练',
    title: '万卡集群训练架构师专项',
    desc: '面向超大规模预训练系统与智算集群架构师，聚焦极致 MFU、无阻塞网络拓扑与吉瓦级高可用容错。',
    accent: '#6366f1',
    accent2: '#f43f5e',
    steps: [
      {
        num: 'Step 01',
        title: '吉瓦级供电散热与高可用 Goodput 底座',
        detail: 'Lab 06 · 800V DC 母排、DLC 温水液冷、SDC 巡检与亚分钟级 ETTR 自愈',
        href: './cluster-ops-energy.html'
      },
      {
        num: 'Step 02',
        title: '无阻塞集群互联与零停顿存储 I/O',
        detail: 'Lab 05 · CPO 硅光、Rail-Optimized 轨优化、Packet Spraying 与异步 Checkpoint',
        href: './networking-fabric.html'
      },
      {
        num: 'Step 03',
        title: '5D 混合并行与 DualPipe 通信计算掩盖',
        detail: 'Lab 01 · ZeRO-3/FSDP + TP/SP + DualPipe + EP/CP 联合调优消除气泡',
        href: './parallelism.html'
      },
      {
        num: 'Step 04',
        title: '底层算子与 FP8 混合精度极致 MFU',
        detail: 'Lab 03 · TMA 异步流水、FlashAttention 与低比特训练吞吐上限推演',
        href: './kernels-memory.html'
      }
    ],
    outcome: '达成目标：能够统筹设计千卡至万卡级训练集群的拓扑、并行策略、容错体系与总拥有成本 (TCO)。'
  }
];

// ============================================================================
// 2. Theme Toggle Synced via localStorage.getItem('tf_theme')
// ============================================================================
function initTheme(onThemeChange) {
  const btn = document.getElementById('btn-theme');
  const meta = document.querySelector('meta[name="theme-color"]');

  const applyTheme = (theme) => {
    const isLight = theme === 'light';
    document.body.dataset.theme = isLight ? 'light' : 'dark';
    document.documentElement.classList.toggle('light', isLight);
    if (btn) btn.textContent = isLight ? '☾ 深色蓝图' : '☀ 浅色蓝图';
    if (meta) meta.setAttribute('content', isLight ? '#f4f7fb' : '#060a12');
    if (onThemeChange) onThemeChange(isLight);
  };

  const saved = localStorage.getItem('tf_theme') || 'dark';
  applyTheme(saved);

  btn?.addEventListener('click', () => {
    const next = document.body.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('tf_theme', next);
    applyTheme(next);
  });
}

// ============================================================================
// 3. Live Interactive Three.js 6-Layer Full-Stack AI Infra Tower
// ============================================================================
function initFullStackTower({ onLayerHover, onLayerSelect }) {
  const canvasHost = document.getElementById('tower-3d-canvas');
  const labelsLayer = document.getElementById('tower-labels-layer');
  const layerStrip = document.getElementById('tower-layer-strip');
  const hudDot = document.getElementById('hud-dot');
  const hudTitle = document.getElementById('hud-title');
  const hudMeta = document.getElementById('hud-meta');
  const hudJump = document.getElementById('hud-jump');

  if (!canvasHost) {
    return { setTheme: () => {}, highlightLayer: () => {} };
  }

  // Scene, Camera, Renderer
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  const DEFAULT_CAM = new THREE.Vector3(7.4, 3.6, 8.6);
  const DEFAULT_TGT = new THREE.Vector3(0.35, 0.05, 0);
  camera.position.copy(DEFAULT_CAM);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  canvasHost.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 5.4;
  controls.maxDistance = 16.5;
  controls.maxPolarAngle = Math.PI * 0.78;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.target.copy(DEFAULT_TGT);
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.75;

  // Lighting
  const ambient = new THREE.AmbientLight(0xdbeafe, 0.85);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
  keyLight.position.set(8, 12, 9);
  scene.add(keyLight);

  const rimCyan = new THREE.DirectionalLight(0x38bdf8, 0.95);
  rimCyan.position.set(-9, 5, -7);
  scene.add(rimCyan);

  const rimWarm = new THREE.PointLight(0xf59e0b, 1.4, 18);
  rimWarm.position.set(2.5, 4.2, 3.0);
  scene.add(rimWarm);

  const baseGlow = new THREE.PointLight(0xf43f5e, 1.2, 14);
  baseGlow.position.set(-2.0, -3.5, 2.5);
  scene.add(baseGlow);

  // Blueprint Floor Grid
  let floorGrid = new THREE.GridHelper(13, 26, 0x38bdf8, 0x1e293b);
  floorGrid.position.y = -3.45;
  floorGrid.material.opacity = 0.34;
  floorGrid.material.transparent = true;
  scene.add(floorGrid);

  // Master Tower Group
  const towerGroup = new THREE.Group();
  scene.add(towerGroup);

  const layerEntries = [];
  const pickableMeshes = [];
  const tagElements = new Map();

  // Build each of the 6 architectural layers from bottom (L1) to top (L6)
  TOWER_LAYERS.forEach((lab, idx) => {
    const baseY = -2.45 + idx * 0.98;
    const accentHex = new THREE.Color(lab.color);
    const grp = new THREE.Group();
    grp.position.y = baseY;

    // Platform radius tapers subtly from heavy facility base (L1) to radiant top (L6)
    const slabW = 3.25 - idx * 0.14;
    const slabD = 2.65 - idx * 0.11;
    const slabH = 0.22;

    const slabGeo = new THREE.BoxGeometry(slabW, slabH, slabD);
    const slabMat = new THREE.MeshStandardMaterial({
      color: 0x0e182b,
      emissive: accentHex,
      emissiveIntensity: 0.24,
      metalness: 0.62,
      roughness: 0.28,
      transparent: true,
      opacity: 0.92
    });
    const slabMesh = new THREE.Mesh(slabGeo, slabMat);
    slabMesh.userData.labId = lab.id;
    grp.add(slabMesh);
    pickableMeshes.push(slabMesh);

    // Crisp luminous blueprint wireframe rim around slab
    const edgeMat = new THREE.LineBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.78
    });
    const slabEdge = new THREE.LineSegments(new THREE.EdgesGeometry(slabGeo), edgeMat);
    grp.add(slabEdge);

    // Outer Halo Ring (brightens on hover/select)
    const haloGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(slabW + 0.18, 0.04, slabD + 0.18));
    const haloMat = new THREE.LineBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.22
    });
    const haloRing = new THREE.LineSegments(haloGeo, haloMat);
    grp.add(haloRing);

    // Domain-specific 3D architectural micro-structures atop each layer
    const detailMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.55,
      metalness: 0.45,
      roughness: 0.24
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.78,
      roughness: 0.28
    });

    if (lab.layerOrder === 1) {
      // L1: 800V DC Busbars + Blue/Red Liquid Cooling Manifolds
      const busGeo = new THREE.BoxGeometry(slabW - 0.4, 0.12, 0.18);
      [-0.78, 0.78].forEach((z) => {
        const bus = new THREE.Mesh(busGeo, detailMat);
        bus.position.set(0, 0.17, z);
        bus.userData.labId = lab.id;
        grp.add(bus);
        pickableMeshes.push(bus);
      });
      const pipeGeo = new THREE.CylinderGeometry(0.065, 0.065, slabW - 0.3, 12);
      pipeGeo.rotateZ(Math.PI / 2);
      const coldPipe = new THREE.Mesh(pipeGeo, new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0ea5e9, emissiveIntensity: 0.6 }));
      coldPipe.position.set(0, 0.18, -0.24);
      const hotPipe = new THREE.Mesh(pipeGeo, new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.6 }));
      hotPipe.position.set(0, 0.18, 0.24);
      grp.add(coldPipe, hotPipe);
    } else if (lab.layerOrder === 2) {
      // L2: GPU Silicon Die + 3x3 Tensor Core Tiles + Flanking HBM4 Stacks
      const die = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 1.15), darkMetalMat);
      die.position.y = 0.18;
      die.userData.labId = lab.id;
      grp.add(die);
      pickableMeshes.push(die);

      const tileGeo = new THREE.BoxGeometry(0.24, 0.08, 0.24);
      for (let gx = -1; gx <= 1; gx++) {
        for (let gz = -1; gz <= 1; gz++) {
          const tile = new THREE.Mesh(tileGeo, detailMat);
          tile.position.set(gx * 0.34, 0.27, gz * 0.34);
          grp.add(tile);
        }
      }
      const hbmGeo = new THREE.BoxGeometry(0.26, 0.22, 0.34);
      [-0.95, 0.95].forEach((x) => {
        [-0.45, 0, 0.45].forEach((z) => {
          const hbm = new THREE.Mesh(hbmGeo, new THREE.MeshStandardMaterial({ color: 0x1e3a5f, emissive: 0x38bdf8, emissiveIntensity: 0.45 }));
          hbm.position.set(x, 0.22, z);
          hbm.userData.labId = lab.id;
          grp.add(hbm);
          pickableMeshes.push(hbm);
        });
      });
    } else if (lab.layerOrder === 3) {
      // L3: Optical Switch Core + Silicon Photonics Ring + Transceiver Ports
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 10, 48), detailMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.22;
      grp.add(ring);

      const portGeo = new THREE.BoxGeometry(0.22, 0.14, 0.28);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const port = new THREE.Mesh(portGeo, i % 2 === 0 ? detailMat : darkMetalMat);
        port.position.set(Math.cos(ang) * 0.95, 0.2, Math.sin(ang) * 0.78);
        port.rotation.y = -ang;
        port.userData.labId = lab.id;
        grp.add(port);
        pickableMeshes.push(port);
      }
    } else if (lab.layerOrder === 4) {
      // L4: 5D Parallelism Multi-GPU Mesh Cubes + Collective Ring
      const cubeGeo = new THREE.BoxGeometry(0.32, 0.22, 0.32);
      const offsets = [
        [-0.78, -0.52], [-0.26, -0.52], [0.26, -0.52], [0.78, -0.52],
        [-0.78, 0.52], [-0.26, 0.52], [0.26, 0.52], [0.78, 0.52]
      ];
      offsets.forEach(([ox, oz], k) => {
        const gpu = new THREE.Mesh(cubeGeo, k % 2 === 0 ? detailMat : darkMetalMat);
        gpu.position.set(ox, 0.22, oz);
        gpu.userData.labId = lab.id;
        grp.add(gpu);
        pickableMeshes.push(gpu);
      });
      const colRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.028, 8, 36), detailMat);
      colRing.rotation.x = Math.PI / 2;
      colRing.position.y = 0.28;
      grp.add(colRing);
    } else if (lab.layerOrder === 5) {
      // L5: PagedAttention KV Block Grid + Prefill→Decode Bridge
      const blkGeo = new THREE.BoxGeometry(0.24, 0.16, 0.24);
      for (let ix = 0; ix < 5; ix++) {
        for (let iz = 0; iz < 3; iz++) {
          const active = (ix + iz) % 2 === 0 || ix === 2;
          const blk = new THREE.Mesh(blkGeo, active ? detailMat : darkMetalMat);
          blk.position.set(-0.76 + ix * 0.38, 0.19, -0.44 + iz * 0.44);
          blk.userData.labId = lab.id;
          grp.add(blk);
          pickableMeshes.push(blk);
        }
      }
    } else if (lab.layerOrder === 6) {
      // L6: Glowing Top Crown — Speculative Prism Core + Orbiting MoE Experts
      const crown = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.95,
          metalness: 0.3,
          roughness: 0.18
        })
      );
      crown.position.y = 0.52;
      crown.userData.labId = lab.id;
      grp.add(crown);
      pickableMeshes.push(crown);
      grp.userData.crown = crown;

      const expGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
      for (let e = 0; e < 8; e++) {
        const ang = (e / 8) * Math.PI * 2;
        const active = e % 3 === 0;
        const exp = new THREE.Mesh(expGeo, active ? detailMat : darkMetalMat);
        exp.position.set(Math.cos(ang) * 0.92, 0.24, Math.sin(ang) * 0.72);
        exp.rotation.y = -ang;
        exp.userData.labId = lab.id;
        grp.add(exp);
        pickableMeshes.push(exp);
      }
    }

    towerGroup.add(grp);

    // Create clickable projected 3D label tag on the right edge of each layer
    const tagBtn = document.createElement('button');
    tagBtn.type = 'button';
    tagBtn.className = 'ih-3d-tag';
    tagBtn.style.setProperty('--tag-accent', lab.color);
    tagBtn.innerHTML = `<span class="ih-3d-tag-dot"></span><span>${lab.layerKey} · ${lab.layerShort}</span>`;
    tagBtn.addEventListener('mouseenter', () => setHoverLayer(lab.id));
    tagBtn.addEventListener('mouseleave', () => setHoverLayer(null));
    tagBtn.addEventListener('click', () => {
      if (activeLayerId === lab.id) {
        window.location.href = lab.href;
      } else {
        selectLayer(lab.id, true);
      }
    });
    labelsLayer.appendChild(tagBtn);
    tagElements.set(lab.id, tagBtn);

    layerEntries.push({
      lab,
      group: grp,
      baseY,
      slabW,
      slabMat,
      edgeMat,
      haloMat,
      tagBtn
    });
  });

  // Glowing Vertical Data-Flow Beams piercing all 6 layers
  const beamAnchors = [
    { x: 0, z: 0, r: 0.042, color: 0x38bdf8, speed: 0.42, dir: 1 },
    { x: -0.92, z: -0.68, r: 0.022, color: 0x76b900, speed: 0.55, dir: 1 },
    { x: 0.92, z: -0.68, r: 0.022, color: 0x6366f1, speed: 0.48, dir: -1 },
    { x: -0.92, z: 0.68, r: 0.022, color: 0x10b981, speed: 0.62, dir: 1 },
    { x: 0.92, z: 0.68, r: 0.022, color: 0xf59e0b, speed: 0.50, dir: -1 }
  ];

  const beamMeshes = [];
  const dataPulses = [];
  const pulseGeo = new THREE.SphereGeometry(0.068, 10, 10);

  beamAnchors.forEach((b, bIdx) => {
    const cylGeo = new THREE.CylinderGeometry(b.r, b.r, 5.4, 10);
    const cylMat = new THREE.MeshBasicMaterial({
      color: b.color,
      transparent: true,
      opacity: bIdx === 0 ? 0.34 : 0.24
    });
    const beam = new THREE.Mesh(cylGeo, cylMat);
    beam.position.set(b.x, 0.05, b.z);
    towerGroup.add(beam);
    beamMeshes.push(beam);

    // 3 glowing photon packets per vertical conduit
    for (let p = 0; p < 3; p++) {
      const pkt = new THREE.Mesh(pulseGeo, new THREE.MeshBasicMaterial({ color: b.color }));
      towerGroup.add(pkt);
      dataPulses.push({
        mesh: pkt,
        x: b.x,
        z: b.z,
        speed: b.speed,
        dir: b.dir,
        phase: (p / 3) + bIdx * 0.17
      });
    }
  });

  // Render Bottom Quick Layer Strip (L1 -> L6)
  if (layerStrip) {
    layerStrip.innerHTML = TOWER_LAYERS.map((lab) => `
      <button type="button" class="ih-layer-chip" data-layer-id="${lab.id}" style="--chip-accent:${lab.color};">
        <span class="ih-lchip-k">${lab.layerKey} · ${lab.labNo}</span>
        <span class="ih-lchip-v">${lab.layerShort}</span>
      </button>
    `).join('');

    layerStrip.querySelectorAll('.ih-layer-chip').forEach((btn) => {
      const id = btn.dataset.layerId;
      btn.addEventListener('mouseenter', () => setHoverLayer(id));
      btn.addEventListener('mouseleave', () => setHoverLayer(null));
      btn.addEventListener('click', () => selectLayer(id, true));
    });
  }

  // Interaction State
  let activeLayerId = 'specmoe'; // Start focusing the glowing top Layer 6
  let hoveredLayerId = null;
  let exploded = false;
  let explodeFactor = 0;

  function updateHud(labId) {
    const lab = LAB_BY_ID[labId] || LAB_BY_ID.specmoe;
    if (hudDot) {
      hudDot.style.background = lab.color;
      hudDot.style.boxShadow = `0 0 12px ${lab.color}`;
    }
    if (hudTitle) hudTitle.textContent = `${lab.layerLabel} · ${lab.labNo}`;
    if (hudMeta) hudMeta.textContent = lab.hudMeta;
    if (hudJump) {
      hudJump.href = lab.href;
      hudJump.style.setProperty('--hud-accent', lab.color);
      hudJump.style.color = lab.lightTextBtn ? '#ffffff' : '#05101d';
      hudJump.textContent = `进入 ${lab.labNo} 3D 实验室 →`;
    }

    layerStrip?.querySelectorAll('.ih-layer-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.layerId === lab.id);
    });
    tagElements.forEach((el, id) => {
      el.classList.toggle('active', id === lab.id);
    });
  }

  function setHoverLayer(labId) {
    hoveredLayerId = labId;
    const focusId = hoveredLayerId || activeLayerId;
    updateHud(focusId);
    if (onLayerHover) onLayerHover(hoveredLayerId);
  }

  function selectLayer(labId, notifyCard = false) {
    if (!LAB_BY_ID[labId]) return;
    activeLayerId = labId;
    updateHud(labId);
    if (notifyCard && onLayerSelect) onLayerSelect(labId);
  }

  updateHud(activeLayerId);

  // Stage Topbar Controls
  const btnExplode = document.getElementById('btn-tower-explode');
  const btnRotate = document.getElementById('btn-tower-rotate');
  const btnReset = document.getElementById('btn-tower-reset');

  btnExplode?.addEventListener('click', () => {
    exploded = !exploded;
    btnExplode.classList.toggle('active', exploded);
    btnExplode.setAttribute('aria-pressed', String(exploded));
    btnExplode.textContent = exploded ? '◉ 紧凑叠放' : '✦ 展开层级';
  });

  btnRotate?.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    btnRotate.classList.toggle('active', controls.autoRotate);
    btnRotate.setAttribute('aria-pressed', String(controls.autoRotate));
  });

  btnReset?.addEventListener('click', () => {
    camera.position.copy(DEFAULT_CAM);
    controls.target.copy(DEFAULT_TGT);
    controls.update();
  });

  // Raycaster Hover, Click & Double-Click on 3D Slabs
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downXY = { x: 0, y: 0 };

  function getHitLabId(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickableMeshes, false);
    return hits.length ? hits[0].object.userData.labId || null : null;
  }

  renderer.domElement.addEventListener('pointermove', (e) => {
    const hitId = getHitLabId(e.clientX, e.clientY);
    if (hitId !== hoveredLayerId) {
      setHoverLayer(hitId);
    }
    renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
  });

  renderer.domElement.addEventListener('pointerleave', () => {
    if (hoveredLayerId) setHoverLayer(null);
  });

  renderer.domElement.addEventListener('pointerdown', (e) => {
    downXY = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y) > 6) return;
    const hitId = getHitLabId(e.clientX, e.clientY);
    if (hitId) {
      selectLayer(hitId, true);
    }
  });

  renderer.domElement.addEventListener('dblclick', (e) => {
    const hitId = getHitLabId(e.clientX, e.clientY);
    if (hitId && LAB_BY_ID[hitId]) {
      window.location.href = LAB_BY_ID[hitId].href;
    }
  });

  // Responsive ResizeObserver
  function handleResize() {
    const w = canvasHost.clientWidth || 560;
    const h = Math.max(canvasHost.clientHeight, 410);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const ro = new ResizeObserver(handleResize);
  ro.observe(canvasHost);
  handleResize();

  // Animation Loop
  const clock = new THREE.Clock();
  const projVec = new THREE.Vector3();
  const worldPos = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    // Smoothly interpolate explode factor
    const targetExplode = exploded ? 1 : 0;
    explodeFactor += (targetExplode - explodeFactor) * 0.08;

    const focusId = hoveredLayerId || activeLayerId;

    layerEntries.forEach((entry, idx) => {
      const isFocused = entry.lab.id === focusId;
      const spreadY = (-2.45 + idx * 0.98) * (1 + explodeFactor * 0.34);
      const bob = Math.sin(t * 1.45 + idx * 0.85) * 0.035;
      entry.group.position.y += (spreadY + bob - entry.group.position.y) * 0.14;

      const targetScale = isFocused ? 1.055 : 1.0;
      entry.group.scale.x += (targetScale - entry.group.scale.x) * 0.14;
      entry.group.scale.z += (targetScale - entry.group.scale.z) * 0.14;

      const targetEmissive = isFocused ? 0.62 : 0.22;
      entry.slabMat.emissiveIntensity += (targetEmissive - entry.slabMat.emissiveIntensity) * 0.12;
      entry.haloMat.opacity += ((isFocused ? 0.92 : 0.18) - entry.haloMat.opacity) * 0.14;

      if (entry.group.userData.crown) {
        entry.group.userData.crown.rotation.y = t * 1.1;
        entry.group.userData.crown.position.y = 0.52 + Math.sin(t * 2.2) * 0.06;
      }
    });

    // Scale vertical beams with explode factor
    const beamSpan = 5.4 * (1 + explodeFactor * 0.32);
    beamMeshes.forEach((bm) => {
      bm.scale.y = 1 + explodeFactor * 0.32;
    });

    // Animate photon packets vertically along the 5 conduits
    dataPulses.forEach((p) => {
      const prog = (t * p.speed + p.phase) % 1;
      const norm = p.dir > 0 ? prog : 1 - prog;
      const y = -beamSpan * 0.5 + norm * beamSpan;
      p.mesh.position.set(p.x, y, p.z);
    });

    controls.update();
    renderer.render(scene, camera);

    // Project 3D anchor points for the 6 floating layer badges
    const w = canvasHost.clientWidth;
    const h = canvasHost.clientHeight;
    if (w && h) {
      layerEntries.forEach((entry) => {
        worldPos.set(entry.slabW * 0.56, 0.06, 0);
        entry.group.localToWorld(worldPos);
        projVec.copy(worldPos).project(camera);
        if (projVec.z > 1 || projVec.z < -1) {
          entry.tagBtn.style.display = 'none';
        } else {
          entry.tagBtn.style.display = 'inline-flex';
          const px = Math.min(w - 140, Math.max(10, (projVec.x * 0.5 + 0.5) * w + 8));
          const py = Math.min(h - 24, Math.max(54, (-projVec.y * 0.5 + 0.5) * h));
          entry.tagBtn.style.left = `${px}px`;
          entry.tagBtn.style.top = `${py}px`;
        }
      });
    }
  }
  animate();

  return {
    setTheme(isLight) {
      scene.remove(floorGrid);
      floorGrid.dispose();
      floorGrid = new THREE.GridHelper(13, 26, isLight ? 0x0284c7 : 0x38bdf8, isLight ? 0xcbd5e1 : 0x1e293b);
      floorGrid.position.y = -3.45;
      floorGrid.material.opacity = isLight ? 0.3 : 0.34;
      floorGrid.material.transparent = true;
      scene.add(floorGrid);
      ambient.intensity = isLight ? 1.2 : 0.85;
    },
    highlightLayer(labId) {
      setHoverLayer(labId);
    },
    focusLayer(labId) {
      selectLayer(labId, false);
    }
  };
}

// ============================================================================
// 4. Render 6 Lab Cards Grid (with Category Filter Pills + Tower Sync)
// ============================================================================
function initLabsGrid(towerApi) {
  const grid = document.getElementById('labs-grid');
  if (!grid) return { setLinkedCard: () => {}, focusCard: () => {} };

  let currentFilter = 'all';

  function renderCards(filter = 'all') {
    currentFilter = filter;
    const list = INFRA_LABS.filter((lab) => filter === 'all' || lab.categories.includes(filter));

    grid.innerHTML = list.map((lab) => `
      <article class="ih-lab-card" data-lab-id="${lab.id}" style="--lab-accent:${lab.color};">
        <div class="ih-lab-top">
          <span class="ih-lab-badge">${lab.labNo} · ${lab.layerKey}</span>
          <span class="ih-lab-layer-tag">${lab.scenes.length} 套 3D 交互场景</span>
        </div>

        <h3 class="ih-lab-title">${lab.title}</h3>
        <p class="ih-lab-summary">${lab.summary}</p>

        <div class="ih-scenes-box">
          <div class="ih-scenes-head">
            <span>包含交互式 3D 场景</span>
            <span>INTERACTIVE</span>
          </div>
          <ul class="ih-scenes-list">
            ${lab.scenes.map((sc) => `
              <li>
                <span class="ih-scene-idx">${sc.id}</span>
                <span><strong>${sc.name}</strong> — ${sc.desc}</span>
              </li>
            `).join('')}
          </ul>
        </div>

        <div class="ih-formulas-row" aria-label="核心核验公式">
          ${lab.formulas.map((f) => `<span class="ih-formula-chip">${f}</span>`).join('')}
        </div>

        <div class="ih-lab-actions">
          <a class="ih-lab-cta${lab.lightTextBtn ? ' light-text' : ''}" href="${lab.href}">
            <span>进入 3D 交互实验室</span>
            <span>→</span>
          </a>
          <button type="button" class="ih-lab-locate" data-locate-id="${lab.id}" title="在顶部 3D 架构塔中定位该层">
            3D 定位
          </button>
        </div>
      </article>
    `).join('');

    // Bidirectional Hover & Locate Binding with the 3D Tower
    grid.querySelectorAll('.ih-lab-card').forEach((card) => {
      const id = card.dataset.labId;
      card.addEventListener('mouseenter', () => towerApi.highlightLayer(id));
      card.addEventListener('mouseleave', () => towerApi.highlightLayer(null));
    });

    grid.querySelectorAll('.ih-lab-locate').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.locateId;
        towerApi.focusLayer(id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  document.querySelectorAll('#lab-filters .ih-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#lab-filters .ih-pill').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderCards(btn.dataset.filter);
    });
  });

  renderCards('all');

  return {
    setLinkedCard(labId) {
      grid.querySelectorAll('.ih-lab-card').forEach((card) => {
        card.classList.toggle('is-tower-linked', Boolean(labId && card.dataset.labId === labId));
      });
    },
    focusCard(labId) {
      if (currentFilter !== 'all') {
        const allBtn = document.querySelector('#lab-filters .ih-pill[data-filter="all"]');
        allBtn?.click();
      }
      const target = grid.querySelector(`.ih-lab-card[data-lab-id="${labId}"]`);
      if (target) {
        grid.querySelectorAll('.ih-lab-card').forEach((c) => c.classList.remove('is-tower-linked'));
        target.classList.add('is-tower-linked');
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };
}

// ============================================================================
// 5. Render 24-Technology Interactive Knowledge Matrix / Quick Lookup
// ============================================================================
function initTechMatrix() {
  const tbody = document.getElementById('matrix-tbody');
  const searchInput = document.getElementById('matrix-search');
  const countEl = document.getElementById('matrix-count');
  const emptyEl = document.getElementById('matrix-empty');
  const resetBtn = document.getElementById('btn-reset-matrix');
  const pills = document.querySelectorAll('#matrix-layer-filters .ih-mpill');

  if (!tbody) return;

  let activeLayer = 'all';
  let query = '';

  function renderRows() {
    const q = query.trim().toLowerCase();
    const filtered = TECH_MATRIX_24.filter((item) => {
      const layerOk = activeLayer === 'all' || item.layer === activeLayer;
      if (!layerOk) return false;
      if (!q) return true;
      const haystack = `${item.name} ${item.sub} ${item.layer} ${item.layerText} ${item.pain} ${item.formula}`.toLowerCase();
      return haystack.includes(q);
    });

    if (countEl) {
      countEl.textContent = `显示 ${filtered.length} / ${TECH_MATRIX_24.length} 项技术`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;

    tbody.innerHTML = filtered.map((item) => {
      const lab = LAB_BY_ID[item.labId];
      return `
        <tr style="--row-accent:${item.accent};">
          <td>
            <div class="ih-tech-name">${item.name}</div>
            <div class="ih-tech-sub">${item.sub}</div>
          </td>
          <td>
            <span class="ih-layer-pill">${item.layerText}</span>
          </td>
          <td>${item.pain}</td>
          <td class="ih-formula-cell">${item.formula}</td>
          <td>
            <a class="ih-jump-link" href="${item.href}">
              <span>${lab ? lab.labNo : '3D 演示'}</span>
              <span>→</span>
            </a>
          </td>
        </tr>
      `;
    }).join('');
  }

  searchInput?.addEventListener('input', (e) => {
    query = e.target.value;
    renderRows();
  });

  pills.forEach((btn) => {
    btn.addEventListener('click', () => {
      pills.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeLayer = btn.dataset.layer;
      renderRows();
    });
  });

  resetBtn?.addEventListener('click', () => {
    query = '';
    activeLayer = 'all';
    if (searchInput) searchInput.value = '';
    pills.forEach((b) => b.classList.toggle('active', b.dataset.layer === 'all'));
    renderRows();
  });

  renderRows();
}

// ============================================================================
// 6. Render Recommended Study Tracks
// ============================================================================
function initStudyTracks() {
  const container = document.getElementById('tracks-grid');
  if (!container) return;

  container.innerHTML = STUDY_TRACKS.map((track) => `
    <article class="ih-track-card" style="--track-accent:${track.accent};--track-accent-2:${track.accent2};">
      <div class="ih-track-head">
        <span class="ih-track-tag">${track.tag}</span>
        <span class="ih-track-dur">${track.duration}</span>
      </div>
      <h3 class="ih-track-title">${track.title}</h3>
      <p class="ih-track-desc">${track.desc}</p>

      <div class="ih-track-steps">
        ${track.steps.map((st) => `
          <a class="ih-track-step" href="${st.href}">
            <span class="ih-step-num">${st.num}</span>
            <div class="ih-step-body">
              <div class="ih-step-title">${st.title}</div>
              <div class="ih-step-detail">${st.detail}</div>
            </div>
            <span class="ih-step-arrow">→</span>
          </a>
        `).join('')}
      </div>

      <div class="ih-track-outcome">
        <strong>学习收益：</strong>${track.outcome.replace(/^达成目标：/, '')}
      </div>
    </article>
  `).join('');
}

// ============================================================================
// Bootstrap
// ============================================================================
let labsApi = { setLinkedCard: () => {}, focusCard: () => {} };

const towerApi = initFullStackTower({
  onLayerHover: (labId) => labsApi.setLinkedCard(labId),
  onLayerSelect: (labId) => labsApi.focusCard(labId)
});

labsApi = initLabsGrid(towerApi);
initTheme((isLight) => towerApi.setTheme(isLight));
initTechMatrix();
initStudyTracks();
