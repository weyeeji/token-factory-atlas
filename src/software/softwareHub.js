import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ============================================================================
// 1. Canonical 4-Layer Software Stack Tower, 3 Labs (15 3D Scenes) & 15-System Matrix
//    All architectural specs & benchmark baselines strictly verified against
//    data/software-stack-verified.json (2025–2027 Verified)
// ============================================================================

const STACK_LAYERS = [
  {
    id: 'l1-kernel',
    layerKey: 'L1',
    layerOrder: 1, // Bottom slab
    shortName: '算子与通信内核',
    title: 'L1 · 底层算子与通信内核',
    stackSummary: 'CUDA / PTX / SASS · Blackwell 256 KiB TMEM · CUTLASS / Triton · 华为 CANN / AscendC (1 AIC : 2 AIV) · NCCL (LL/LL128/NVLS) / HCCL',
    hudMeta: 'Blackwell TMEM 256 KiB · Ascend 1 AIC : 2 AIV · NCCL LL128 93.75% · HCCL UB-Mesh',
    color: '#76b900',
    lightTextBtn: false,
    labId: 'low-level',
    labNo: 'LAB 01',
    href: './low-level-stack.html'
  },
  {
    id: 'l2-engine',
    layerKey: 'L2',
    layerOrder: 2,
    shortName: '单机/集群推理引擎',
    title: 'L2 · 单机/集群推理引擎',
    stackSummary: 'vLLM (V1) · SGLang (RadixAttention) · TensorRT-LLM · 华为 MindIE / vllm-ascend',
    hudMeta: 'vLLM V1 PagedAttention · SGLang RadixAttention · TensorRT-LLM · 华为 MindIE / vllm-ascend',
    color: '#10b981',
    lightTextBtn: false,
    labId: 'token-os',
    labNo: 'LAB 02',
    href: './token-factory-os.html'
  },
  {
    id: 'l3-kvos',
    layerKey: 'L3',
    layerOrder: 3,
    shortName: '分布式 KV 操作系统',
    title: 'L3 · 分布式 KV 操作系统',
    stackSummary: 'NVIDIA Dynamo (Smart Router / Planner / NIXL / KVBM) · Mooncake (FAST \'25) · LMCache (L1–L4 / CacheGen / CacheBlend)',
    hudMeta: 'NIXL IB NDR <1 ms · Mooncake FAST \'25 +525% · LMCache CacheBlend ~15% Recompute',
    color: '#38bdf8',
    lightTextBtn: false,
    labId: 'token-os',
    labNo: 'LAB 02',
    href: './token-factory-os.html'
  },
  {
    id: 'l4-ops',
    layerKey: 'L4',
    layerOrder: 4, // Top crown slab
    shortName: 'Token 工厂运营平台',
    title: 'L4 · Token 工厂运营级平台',
    stackSummary: 'AI Gateway & Prefix Routing · SLO 弹性扩缩 · DCGM/Ascend/OTel 可观测 · Token 计费与毛利核算 · K8s/Volcano/Kueue/HAMi 昼夜潮汐混部',
    hudMeta: 'Anthropic/DeepSeek 90% Cache 折扣 · DCGM/npu-exporter/OTel · Kueue/Volcano/HAMi 潮汐混部',
    color: '#a855f7',
    lightTextBtn: true,
    labId: 'factory-ops',
    labNo: 'LAB 03',
    href: './factory-ops.html'
  }
];

const LAYER_BY_ID = Object.fromEntries(STACK_LAYERS.map((l) => [l.id, l]));

const SOFTWARE_LABS = [
  {
    id: 'low-level',
    labNo: 'LAB 01',
    layersLabel: 'LAYER L1',
    linkedLayerIds: ['l1-kernel'],
    primaryLayerId: 'l1-kernel',
    title: '底层算子编译、微架构与集合通信 3D 实验室',
    subtitle: 'CUDA / Blackwell SM100 · 华为 CANN / AscendC · NCCL & HCCL',
    href: './low-level-stack.html',
    color: '#76b900',
    color2: '#10b981',
    lightTextBtn: false,
    summary: '透视 NVIDIA GPU 与华为昇腾 NPU 双生态的最底层执行引擎：从 Python DSL 编译降维到硅片原生微码，再到跨卡集合通信协议帧级效率。',
    modes: [
      { id: '01', name: 'CUDA 编译栈与 Blackwell TMEM', desc: 'Triton / CUTLASS 4 CuTe / TileLang → PTX → SASS 与 SM100 tcgen05 + 256 KiB TMEM' },
      { id: '02', name: '华为 CANN & 达芬奇 AI Core', desc: '昇腾 910C 1 AIC : 2 AIV、Cube 16×16×16、MTE1/2/3+Fixpipe 与 950DT 达芬奇 v3 SIMD+SIMT' },
      { id: '03', name: 'NCCL vs HCCL vs NVSHMEM/IBGDA', desc: 'LL (50%) / LL128 (93.75%) / Simple NVLS SHARP、HCCL UB-Mesh 与 IBGDA 零 CPU 门铃' },
      { id: '04', name: 'FlashMLA & MoE Grouped-GEMM 分块', desc: 'Ping-Pong 双缓冲 GEMM、FlashMLA / FA-3/4 Online Softmax 与不等长专家持久化调度' },
      { id: '05', name: 'CUDA vs CANN vs ROCm 6 层对照', desc: 'L1 驱动至 L6 推理引擎三生态 1-to-1 组件映射与跨栈迁移避坑' }
    ],
    formulas: [
      'TMEM = 128×512×4B = 256 KiB',
      'LL128 = 120/128 = 93.75%',
      'Ascend 910C = 1 AIC : 2 AIV'
    ]
  },
  {
    id: 'token-os',
    labNo: 'LAB 02',
    layersLabel: 'LAYER L2 · L3',
    linkedLayerIds: ['l2-engine', 'l3-kvos'],
    primaryLayerId: 'l3-kvos',
    title: '推理引擎与分布式 KV 操作系统 3D 实验室',
    subtitle: 'vLLM · SGLang · TRT-LLM · MindIE · NVIDIA Dynamo · Mooncake · LMCache',
    href: './token-factory-os.html',
    color: '#38bdf8',
    color2: '#10b981',
    lightTextBtn: false,
    summary: '把孤立的推理引擎升级为数据中心级 Token 操作系统：以 KVCache 为第一公民，打通前缀路由、PD 分离、RDMA 零拷贝搬运与四级存储卸载。',
    modes: [
      { id: '01', name: 'NVIDIA Dynamo 全架构', desc: 'Rust Smart Router、SLA Planner (etcd/NATS)、P/D 池、NIXL 传输层与 KVBM G1–G4' },
      { id: '02', name: 'Mooncake KVCache-Centric', desc: 'USENIX FAST \'25 最佳论文：Conductor 全局调度、多网卡 RDMA、CPP 流水与预测早拒' },
      { id: '03', name: 'LMCache 分层共享 & CacheBlend', desc: 'vLLM/SGLang L1–L4 共享池、CacheGen 比特流压缩与 EuroSys \'25 RAG ~15% 选择性重算' },
      { id: '04', name: '四大推理引擎内核横评', desc: 'vLLM V1 · SGLang RadixAttention · TensorRT-LLM · 华为 MindIE / vllm-ascend 四塔剖析' },
      { id: '05', name: '异构算力池 PD 分离混部', desc: 'B200+RTX 6000D、昇腾 950PR+950DT 与跨厂异构池 Roofline 经济学' }
    ],
    formulas: [
      'NIXL IB NDR < 1 ms',
      'Mooncake FAST \'25 +525%',
      'CacheBlend ~15% Recompute'
    ]
  },
  {
    id: 'factory-ops',
    labNo: 'LAB 03',
    layersLabel: 'LAYER L4',
    linkedLayerIds: ['l4-ops'],
    primaryLayerId: 'l4-ops',
    title: 'Token 工厂运营平台、计费毛利与潮汐混部 3D 实验室',
    subtitle: 'AI Gateway · SLO 扩缩 · DCGM/npu-exporter/OTel · Token 计费 · Kueue/Volcano/HAMi',
    href: './factory-ops.html',
    color: '#a855f7',
    color2: '#f43f5e',
    lightTextBtn: true,
    summary: '打通 AI 智算工厂商业与运维闭环：从前缀感知网关、VIP/Batch 多租户 SLO 扩缩、端到端慢请求追踪、90% 缓存计费毛利核算，到 K8s 昼夜潮汐混部（机房 DCIM 物理设施红线请见虚拟机房殿堂）。',
    modes: [
      { id: '01', name: 'AI Gateway 智能路由与限流', desc: 'Envoy AI Gateway / K8s GIE / Higress 前缀亲和路由、TPM/RPM 令牌桶与故障秒级熔断' },
      { id: '02', name: 'SLO 弹性扩缩与多租户队列', desc: 'VIP 实时对话 (<300ms) vs 离线 Batch 优先级抢占与 Dynamo SLA 弹性扩缩' },
      { id: '03', name: '全链路可观测与慢请求下钻', desc: 'OpenTelemetry GenAI TTFT/TPOT 瀑布追踪联动 NVIDIA DCGM & 华为 npu-exporter' },
      { id: '04', name: 'Token 计费、缓存折价与毛利', desc: 'Anthropic/DeepSeek 90% 缓存读折价、OpenAI 50–90% 折价与 PUE/折旧全口径毛利天平' },
      { id: '05', name: 'K8s 异构池化与昼夜潮汐混部', desc: 'Kueue 配额 + Volcano/KAI Gang + HAMi 切卡，24h GPU 平均利用率 38.2% → 84.2%' }
    ],
    formulas: [
      'Prompt Cache 折扣 90% (0.1×)',
      '潮汐混部均利用 38.2% → 84.2%',
      '液冷 PUE 1.10 vs 风冷 1.50'
    ]
  }
];

const LAB_BY_ID = Object.fromEntries(SOFTWARE_LABS.map((l) => [l.id, l]));

// 15-System Production Stack Quick Lookup Matrix
// Categories: 'kernel-comm' (6), 'serving-kv' (5), 'ops-billing' (4) -> Total 15
const PRODUCTION_SYSTEMS_15 = [
  // ── 底层算子与通信 (6) ──
  {
    name: 'NVIDIA CUDA / PTX / SASS & Blackwell SM100',
    sub: '5th-Gen Tensor Core · tcgen05 · TMA 2.0',
    category: 'kernel-comm',
    layerText: 'L1 · 底层微架构',
    role: '完整覆盖 Python/C++ → PTX 虚拟指令 → ptxas → SASS 硬件微码；SM100 引入单线程异步发射与 cta_group::2 双 SM 协作。',
    verifiedFact: '<code>Blackwell 256 KiB TMEM</code> (128×512×4B) 解耦累加器与寄存器；原生支持 <code>NVFP4</code> (16 元素微块) 与 <code>MXFP4</code>',
    href: './low-level-stack.html',
    labNo: 'LAB 01',
    accent: '#76b900',
    lightHover: false
  },
  {
    name: 'CUTLASS 4 (CuTe DSL) / Triton / TileLang / FlashInfer',
    sub: 'Block DSL · Layout Algebra · Serving Kernels',
    category: 'kernel-comm',
    layerText: 'L1 · 算子编译与库',
    role: '上层高产算子编写与推理核心库：CuTe 层次布局代数驱动 FlashAttention-4，FlashInfer 统一承载 Paged/Ragged 解码算子。',
    verifiedFact: '<code>CUTLASS 4</code> 新增 Python 原生 CuTe DSL；<code>FlashInfer</code> 已原生集成于 vLLM / SGLang / TensorRT-LLM',
    href: './low-level-stack.html',
    labNo: 'LAB 01',
    accent: '#76b900',
    lightHover: false
  },
  {
    name: 'NVIDIA NCCL 2.24–2.26',
    sub: 'Ring · Tree · PAT · NVLS / IB SHARP',
    category: 'kernel-comm',
    layerText: 'L1 · GPU 集合通信',
    role: '多卡/多机集合通信基石：支持 NVSwitch 在网硬件归约 (NVLS SHARP)、RAS 挂死追踪、User Buffer 注册与 QoS 分区。',
    verifiedFact: '<code>NCCL LL128 93.75%</code> (120B/128B 精确效率)；<code>LL 50%</code> (4B/8B) 极低延迟；<code>Simple 100%</code> 满线速 + NVLS',
    href: './low-level-stack.html',
    labNo: 'LAB 01',
    accent: '#76b900',
    lightHover: false
  },
  {
    name: 'DeepEP / NVSHMEM / IBGDA',
    sub: 'GPU-Initiated One-Sided RDMA for MoE EP',
    category: 'kernel-comm',
    layerText: 'L1 · MoE 单边通信',
    role: 'MoE 专家并行 All-to-All 专精通信栈：GPU SM 绕过 CPU 代理直接按响 NIC 门铃发起 RDMA，压平细粒度 Token 分发尾延迟。',
    verifiedFact: '<code>IBGDA</code> 零 CPU 介入直接投递 WQE；<code>DeepEP</code> 双模式分离训练/Prefill 高吞吐与 Decode 超低延迟',
    href: './low-level-stack.html',
    labNo: 'LAB 01',
    accent: '#76b900',
    lightHover: false
  },
  {
    name: '华为 CANN & AscendC / Da Vinci 微架构',
    sub: 'ACL · GE · torch_npu · BiSheng · aclnn/ATB',
    category: 'kernel-comm',
    layerText: 'L1 · 昇腾软件底座',
    role: '华为昇腾全栈编译运行与核函数开发框架，显式管理 GM/L1/L0A/L0B/L0C/UB 缓冲与 MTE1/MTE2/MTE3/Fixpipe 异步搬运；HC 2025 全面开源。',
    verifiedFact: '<code>Ascend 910C 1 AIC : 2 AIV</code> CV 分离，Cube 16×16×16 = <code>8,192 FLOPs/cyc</code>；<code>950DT</code> 引入 SIMD+SIMT 双范式（片上字节数官方未披露）',
    href: './low-level-stack.html',
    labNo: 'LAB 01',
    accent: '#76b900',
    lightHover: false
  },
  {
    name: '华为 HCCL & UB-Mesh 集合通信',
    sub: 'HCCS · RoCE · UnifiedBus (UB) Collectives',
    category: 'kernel-comm',
    layerText: 'L1 · 昇腾集合通信',
    role: '面向单机 HCCS 全互联、多机 RoCE 与 CloudMatrix 384 / Atlas 950 超节点 UnifiedBus 的拓扑感知集合通信库。',
    verifiedFact: '内置 <code>Ring / HD / NHR / NB / Full-Mesh</code> 及 <code>UB-Mesh</code> nD-FullMesh 全路径路由集合通信',
    href: './low-level-stack.html',
    labNo: 'LAB 01',
    accent: '#76b900',
    lightHover: false
  },

  // ── 分布式推理与KV (5) ──
  {
    name: 'vLLM (V1) · SGLang · TensorRT-LLM',
    sub: 'PagedAttention · RadixAttention · FP8/FP4 Graph',
    category: 'serving-kv',
    layerText: 'L2 · GPU 推理引擎',
    role: '生产级单机与集群推理三巨头，分别以 V1 零开销页式调度、Radix 前缀树复用和 TensorRT 图级算子融合著称，可被 Dynamo 统一纳管。',
    verifiedFact: '原生对接 <code>NIXL</code> / <code>LMCache</code> / <code>Mooncake Store</code>，支持 Continuous Batching、Chunked Prefill 与宽 EP 解码',
    href: './token-factory-os.html',
    labNo: 'LAB 02',
    accent: '#10b981',
    lightHover: false
  },
  {
    name: '华为 MindIE & vllm-ascend',
    sub: 'Ascend Native Serving & Community vLLM Plugin',
    category: 'serving-kv',
    layerText: 'L2 · 昇腾推理引擎',
    role: 'MindIE 提供昇腾原生 PD 分离、ATB/aclnn 加速与投机解码；vllm-ascend 作为官方插件通过 torch_npu 无缝承接 OpenAI 生态。',
    verifiedFact: '双路径覆盖：<code>MindIE</code> 极致软硬协同 + <code>vllm-ascend</code> 零迁移成本对接 PagedAttention 与社区模型',
    href: './token-factory-os.html',
    labNo: 'LAB 02',
    accent: '#10b981',
    lightHover: false
  },
  {
    name: 'NVIDIA Dynamo (Smart Router / Planner / NIXL / KVBM)',
    sub: 'Rust Control Plane · etcd + NATS · G1–G4 Offload',
    category: 'serving-kv',
    layerText: 'L3 · 分布式 KV OS',
    role: '开源数据中心级分布式推理操作系统：Rust 高并发前缀路由、按 TTFT/ITL 自动扩缩 P/D 池，底层由 NIXL 与 KVBM 统管多级 KV 搬运。',
    verifiedFact: 'NIXL IB NDR <code>&lt; 1 ms</code> / NVMe GDS <code>2–10 ms</code>；GB200 NVL72 宽 EP+PD 分离达 <code>7×</code>（相对 Hopper 单体达 <code>30×</code>，含代际硬件红利）',
    href: './token-factory-os.html',
    labNo: 'LAB 02',
    accent: '#38bdf8',
    lightHover: false
  },
  {
    name: 'Mooncake (Moonshot AI Kimi)',
    sub: 'USENIX FAST \'25 Erik Riedel Best Paper Award',
    category: 'serving-kv',
    layerText: 'L3 · KVCache 中心架构',
    role: '以分布式 KVCache 为第一公民：Conductor 全局前缀调度 + Transfer Engine 多网卡零拷贝 RDMA + Mooncake Store + 预测早拒保护 SLO。',
    verifiedFact: '<code>Mooncake FAST \'25 +525%</code> 长上下文仿真吞吐（对比耦合基线）；Kimi 生产真实流量多承接 <code>+75%</code> 请求',
    href: './token-factory-os.html',
    labNo: 'LAB 02',
    accent: '#38bdf8',
    lightHover: false
  },
  {
    name: 'LMCache (L1–L4 / CacheGen / CacheBlend)',
    sub: 'SIGCOMM \'24 · EuroSys \'25 Best Paper Award',
    category: 'serving-kv',
    layerText: 'L3 · 企业级 KV 中间件',
    role: '可插拔四级 KV 存储与跨节点共享中间件（L1 HBM → L2 DRAM → L3 NVMe GDS → L4 Redis/Valkey/DeepSeek 3FS/S3/Mooncake）。',
    verifiedFact: '<code>LMCache CacheBlend ~15% recompute</code> 突破 RAG 非前缀复用限制；<code>CacheGen</code> 分层量化+熵编码压缩跨机 KV 传输',
    href: './token-factory-os.html',
    labNo: 'LAB 02',
    accent: '#38bdf8',
    lightHover: false
  },

  // ── 运营调度与计费 (4) ──
  {
    name: 'AI Gateway & Prefix-Aware Routing',
    sub: 'Envoy AI Gateway · K8s GIE (llm-d) · Higress',
    category: 'ops-billing',
    layerText: 'L4 · 智能接入网关',
    role: '面向推理集群的七层智能网关：基于前缀 KV 命中率、活跃 KV 显存水位与队列深度调度，取代传统 HTTP RPS 轮询并执行多租户 TPM/RPM 限流。',
    verifiedFact: '原生支持 <code>AIGatewayRoute</code> 与多模型故障转移，显著抬升集群全局 Prompt Cache 命中率',
    href: './factory-ops.html',
    labNo: 'LAB 03',
    accent: '#a855f7',
    lightHover: true
  },
  {
    name: 'Prompt Cache 计费与 Token 毛利核算引擎',
    sub: 'Input / Output / Cached Token Attribution',
    category: 'ops-billing',
    layerText: 'L4 · 商业化与计费',
    role: '按输入、输出与缓存命中三类 Token 精确计量与租户成本分摊，结合 Prefix Cache 命中率直接核算每百万 Token 毛利率。',
    verifiedFact: '<code>Anthropic/DeepSeek 90% Cache Discount</code> (0.1× 读取价，Anthropic 5m/1h 写入 1.25×/2.0×)；OpenAI <code>50%–90%</code> 自动前缀折扣 (≥1,024 tok)',
    href: './factory-ops.html',
    labNo: 'LAB 03',
    accent: '#a855f7',
    lightHover: true
  },
  {
    name: 'DCGM / npu-exporter & OpenTelemetry GenAI',
    sub: 'Prometheus · Grafana · End-to-End Trace',
    category: 'ops-billing',
    layerText: 'L4 · 全栈可观测性',
    role: '融合 NVIDIA DCGM (SM/HBM/NVLink/XID) 与华为 MindCluster npu-exporter (DCMI/hccn_tool)，打通 Gateway→Prefill→NIXL→Decode 全链路 Span。',
    verifiedFact: '标准化 <code>DCGM_FI_*</code> 硬件遥测 + OTel <code>gen_ai.server.time_to_first_token</code> / <code>time_per_output_token</code> 分位指标',
    href: './factory-ops.html',
    labNo: 'LAB 03',
    accent: '#a855f7',
    lightHover: true
  },
  {
    name: 'AI 机房 DCIM 物理红线 & 异构设施联动 (Kueue / Volcano / HAMi)',
    sub: 'ASHRAE W17–W45 · GB300 承重 · NFPA 2001 · 机房 Mode 7',
    category: 'ops-billing',
    layerText: 'L4 · DCIM 与物理设施',
    role: '衔接 L4 异构调度（LAB 03：Kueue / Volcano / KAI / HAMi 昼夜潮汐混部）与底层 AI 机房 DCIM 物理红线实演：液冷温控、超重机柜承重与洁净气体消防（位于虚拟机房殿堂 Mode 7）。',
    verifiedFact: 'ASHRAE <code>W17–W45</code> 温水液冷 (<code>PUE 1.08–1.20</code>)；GB300 NVL72 <code>1,360 kg</code> 标准 MGX (<code>~2,125 kg/m²</code>，满配含 BBU 可达 1.58t)；NFPA 2001 <code>IG-541</code> 洁净气体灭火',
    href: '../datacenter/index.html',
    labNo: '机房 DCIM',
    accent: '#f43f5e',
    lightHover: true
  }
];

const ROLE_TRACKS = [
  {
    tag: 'TRACK A · 算子与通信极客',
    duration: 'L1 深度突破',
    title: 'GPU / NPU 底层内核与集合通信工程师',
    desc: '深入硅片指令集与跨卡通信微架构，建立 NVIDIA Blackwell 与华为昇腾双生态的硬核性能直觉。',
    accent: '#76b900',
    accent2: '#10b981',
    steps: [
      {
        num: '01',
        title: 'CUDA/PTX/SASS 与 Blackwell 256 KiB TMEM',
        detail: '对比 Hopper WGMMA 与 SM100 tcgen05，理解 TMEM 累加解耦与 NVFP4 微块计算',
        href: './low-level-stack.html'
      },
      {
        num: '02',
        title: '华为 CANN / AscendC 1 AIC : 2 AIV 流水',
        detail: '掌握 Cube/Vector/MTE1-3/Fixpipe 异步数据流与 Ascend 950DT SIMD+SIMT 演进',
        href: './low-level-stack.html'
      },
      {
        num: '03',
        title: 'NCCL LL128 / NVLS 与 DeepEP IBGDA',
        detail: '从 93.75% 帧效率到 GPU 直驱 NIC 门铃，彻底吃透 MoE 跨机通信瓶颈',
        href: './low-level-stack.html'
      }
    ],
    outcome: '能够定位任意 GEMM/Attention/All-to-All 瓶颈，并跨 NVIDIA / 昇腾平台设计高性能核函数。'
  },
  {
    tag: 'TRACK B · 分布式推理架构师',
    duration: 'L2 → L3 核心主线',
    title: '大规模推理引擎与分布式 KV 系统专家',
    desc: '跳出单机部署局限，掌握面向万并发与超长上下文的 PD 分离、前缀路由与四级 KV 存储体系。',
    accent: '#38bdf8',
    accent2: '#10b981',
    steps: [
      {
        num: '01',
        title: 'vLLM V1 / SGLang / TRT-LLM / MindIE 内核',
        detail: '理解 PagedAttention、RadixAttention 与昇腾 vllm-ascend 的引擎级共性与差异',
        href: './token-factory-os.html'
      },
      {
        num: '02',
        title: 'NVIDIA Dynamo + NIXL + KVBM 架构',
        detail: '推演 Rust Smart Router、SLA Planner 与 G1–G4 多级卸载在千卡集群中的协同',
        href: './token-factory-os.html'
      },
      {
        num: '03',
        title: 'Mooncake (FAST \'25) & LMCache CacheBlend',
        detail: '结合 Conductor 预测早拒与 RAG 非前缀 ~15% 选择性重算，最大化集群有效吞吐',
        href: './token-factory-os.html'
      }
    ],
    outcome: '具备独立设计千卡级 PD 分离推理平台与全局 KVCache 共享架构的端到端系统能力。'
  },
  {
    tag: 'TRACK C · Token 工厂平台负责人',
    duration: 'L3 → L4 商业闭环',
    title: 'AI 算力运营、异构调度与成本治理负责人',
    desc: '把底层算力转化为稳定、可计量、可盈利的 Token 生产流水线，兼顾 SLO、毛利与机房物理红线。',
    accent: '#a855f7',
    accent2: '#f43f5e',
    steps: [
      {
        num: '01',
        title: 'AI Gateway 前缀路由与 OTel 全链路观测',
        detail: '打通 DCGM / npu-exporter 硬件指标与 TTFT/TPOT 业务延迟追踪',
        href: './factory-ops.html'
      },
      {
        num: '02',
        title: '90% Prompt Cache 计费与 Token 毛利模型',
        detail: '量化缓存命中率、P/D 配比与每百万 Token 成本对 API 商业利润的杠杆效应',
        href: './factory-ops.html'
      },
      {
        num: '03',
        title: 'Kueue / Volcano / KAI / HAMi 昼夜潮汐混部',
        detail: '通过昼夜混部将 24h 平均 GPU 利用率从 38.2% 提升至 84.2%，并联动虚拟机房 DCIM 守住液冷/承重红线',
        href: './factory-ops.html'
      }
    ],
    outcome: '全面掌握吉瓦级 AI Token 工厂的集群编排、全栈运维可观测性与单位算力商业盈利法则。'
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
// 3. Live Interactive Three.js 4-Layer Floating Software Stack 3D Tower
// ============================================================================
function initSoftwareStackTower({ onLayerHover, onLayerSelect }) {
  const canvasHost = document.getElementById('tower-3d-canvas');
  const labelsLayer = document.getElementById('tower-labels-layer');
  const layerStrip = document.getElementById('tower-layer-strip');
  const hudDot = document.getElementById('hud-dot');
  const hudTitle = document.getElementById('hud-title');
  const hudMeta = document.getElementById('hud-meta');
  const hudJump = document.getElementById('hud-jump');

  if (!canvasHost) {
    return { setTheme: () => {}, highlightLayer: () => {}, focusLayer: () => {} };
  }

  // Scene, Camera, Renderer
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 120);
  const DEFAULT_CAM = new THREE.Vector3(6.8, 3.45, 7.9);
  const DEFAULT_TGT = new THREE.Vector3(0.32, 0.08, 0);
  camera.position.copy(DEFAULT_CAM);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  canvasHost.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 4.8;
  controls.maxDistance = 15.5;
  controls.maxPolarAngle = Math.PI * 0.78;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.target.copy(DEFAULT_TGT);
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.78;

  // Lighting
  const ambient = new THREE.AmbientLight(0xdbeafe, 0.88);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.48);
  keyLight.position.set(8, 12, 9);
  scene.add(keyLight);

  const rimSky = new THREE.DirectionalLight(0x38bdf8, 1.0);
  rimSky.position.set(-9, 5, -7);
  scene.add(rimSky);

  const topGlow = new THREE.PointLight(0xa855f7, 1.5, 16);
  topGlow.position.set(1.8, 3.8, 2.4);
  scene.add(topGlow);

  const baseGlow = new THREE.PointLight(0x76b900, 1.35, 14);
  baseGlow.position.set(-2.2, -3.1, 2.4);
  scene.add(baseGlow);

  // Blueprint Floor Grid
  let floorGrid = new THREE.GridHelper(13, 26, 0x38bdf8, 0x1e293b);
  floorGrid.position.y = -2.92;
  floorGrid.material.opacity = 0.34;
  floorGrid.material.transparent = true;
  scene.add(floorGrid);

  // Master Tower Group
  const towerGroup = new THREE.Group();
  scene.add(towerGroup);

  const layerEntries = [];
  const pickableMeshes = [];
  const tagElements = new Map();

  // Build the 4 glowing architectural crystal layers from bottom (L1) to top (L4)
  STACK_LAYERS.forEach((layer, idx) => {
    const baseY = -1.86 + idx * 1.24;
    const accentHex = new THREE.Color(layer.color);
    const grp = new THREE.Group();
    grp.position.y = baseY;

    const slabW = 3.45 - idx * 0.16;
    const slabD = 2.75 - idx * 0.13;
    const slabH = 0.24;

    const slabGeo = new THREE.BoxGeometry(slabW, slabH, slabD);
    const slabMat = new THREE.MeshStandardMaterial({
      color: 0x0d172a,
      emissive: accentHex,
      emissiveIntensity: 0.26,
      metalness: 0.56,
      roughness: 0.24,
      transparent: true,
      opacity: 0.90
    });
    const slabMesh = new THREE.Mesh(slabGeo, slabMat);
    slabMesh.userData.layerId = layer.id;
    grp.add(slabMesh);
    pickableMeshes.push(slabMesh);

    // Translucent crystal inner core plate
    const crystalPlate = new THREE.Mesh(
      new THREE.BoxGeometry(slabW - 0.16, 0.05, slabD - 0.16),
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.45,
        metalness: 0.2,
        roughness: 0.15,
        transparent: true,
        opacity: 0.28
      })
    );
    crystalPlate.position.y = 0.145;
    crystalPlate.userData.layerId = layer.id;
    grp.add(crystalPlate);
    pickableMeshes.push(crystalPlate);

    // Crisp luminous blueprint wireframe rim
    const edgeMat = new THREE.LineBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.85
    });
    const slabEdge = new THREE.LineSegments(new THREE.EdgesGeometry(slabGeo), edgeMat);
    grp.add(slabEdge);

    // Outer glowing halo frame
    const haloGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(slabW + 0.22, 0.04, slabD + 0.22));
    const haloMat = new THREE.LineBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.24
    });
    const haloRing = new THREE.LineSegments(haloGeo, haloMat);
    grp.add(haloRing);

    const detailMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.62,
      metalness: 0.42,
      roughness: 0.22
    });
    const secondaryMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.5,
      metalness: 0.45,
      roughness: 0.24
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.78,
      roughness: 0.26
    });

    if (layer.layerOrder === 1) {
      // L1 (#76b900): Dual-Ecosystem Kernel Deck
      // Left: Blackwell SM100 Tensor Core + 256 KiB TMEM block
      const nvBase = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.16, 1.38), darkMetalMat);
      nvBase.position.set(-0.76, 0.22, 0);
      nvBase.userData.layerId = layer.id;
      grp.add(nvBase);
      pickableMeshes.push(nvBase);

      const tmemGeo = new THREE.BoxGeometry(0.24, 0.14, 0.24);
      for (let gx = -1; gx <= 1; gx++) {
        for (let gz = -1; gz <= 1; gz++) {
          const tile = new THREE.Mesh(tmemGeo, detailMat);
          tile.position.set(-0.76 + gx * 0.31, 0.34, gz * 0.38);
          tile.userData.layerId = layer.id;
          grp.add(tile);
          pickableMeshes.push(tile);
        }
      }

      // Right: Huawei Ascend Da Vinci 1 AIC (Cube) : 2 AIV (Vector) decoupled pair
      const aicCube = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.56), new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 0.55,
        metalness: 0.4,
        roughness: 0.25
      }));
      aicCube.position.set(0.62, 0.32, 0);
      aicCube.userData.layerId = layer.id;
      grp.add(aicCube);
      pickableMeshes.push(aicCube);

      [-0.58, 0.58].forEach((zOff) => {
        const aivBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.28), detailMat);
        aivBar.position.set(0.76, 0.23, zOff);
        aivBar.userData.layerId = layer.id;
        grp.add(aivBar);
        pickableMeshes.push(aivBar);
      });

      // NCCL / HCCL Collective Interconnect Bridge Ring
      const busRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.028, 8, 48), detailMat);
      busRing.rotation.x = Math.PI / 2;
      busRing.position.y = 0.20;
      grp.add(busRing);
    } else if (layer.layerOrder === 2) {
      // L2 (#10b981): Single-Node & Cluster Inference Engine Deck
      // PagedAttention KV Blocks + RadixAttention Prefix Tree Bars
      const pageGeo = new THREE.BoxGeometry(0.26, 0.18, 0.26);
      for (let ix = 0; ix < 5; ix++) {
        for (let iz = 0; iz < 3; iz++) {
          const isHot = (ix + iz) % 2 === 0 || ix === 2;
          const blk = new THREE.Mesh(pageGeo, isHot ? detailMat : darkMetalMat);
          blk.position.set(-0.82 + ix * 0.41, 0.22 + (isHot ? 0.05 : 0), -0.52 + iz * 0.52);
          blk.userData.layerId = layer.id;
          grp.add(blk);
          pickableMeshes.push(blk);
        }
      }
      // Engine scheduler bridge rail
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.07, 0.12), secondaryMat);
      rail.position.set(0, 0.36, 0);
      rail.userData.layerId = layer.id;
      grp.add(rail);
      pickableMeshes.push(rail);
    } else if (layer.layerOrder === 3) {
      // L3 (#38bdf8): Distributed KV OS (Dynamo / Mooncake / LMCache)
      // Left: Prefill Pool; Right: Decode Pool; Center: NIXL/RDMA High-Speed Fabric + 4-Tier G1-G4 KV Towers
      const pPool = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 1.38), new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.58,
        metalness: 0.45,
        roughness: 0.22
      }));
      pPool.position.set(-0.88, 0.28, 0);
      pPool.userData.layerId = layer.id;
      grp.add(pPool);
      pickableMeshes.push(pPool);

      const dPool = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 1.38), new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.52,
        metalness: 0.45,
        roughness: 0.22
      }));
      dPool.position.set(0.88, 0.28, 0);
      dPool.userData.layerId = layer.id;
      grp.add(dPool);
      pickableMeshes.push(dPool);

      // 4-Tier KVBM / LMCache Pillars (G1/L1 -> G4/L4) in the center
      const tierHeights = [0.46, 0.38, 0.30, 0.22];
      tierHeights.forEach((th, ti) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, th, 0.24), ti < 2 ? detailMat : darkMetalMat);
        pillar.position.set(0, 0.14 + th * 0.5, -0.54 + ti * 0.36);
        pillar.userData.layerId = layer.id;
        grp.add(pillar);
        pickableMeshes.push(pillar);
      });

      // Twin NIXL / Mooncake RDMA transfer bridges
      [-0.42, 0.42].forEach((zPos) => {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.56, 10), detailMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0, 0.34, zPos);
        grp.add(pipe);
      });
    } else if (layer.layerOrder === 4) {
      // L4 (#a855f7): Token Factory Ops Crown
      // Rotating Central AI Gateway Crystal Prism + 6 Orbiting Ops Satellites (Gateway/SLO/DCGM/OTel/Billing/Tidal)
      const crown = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.38, 0),
        new THREE.MeshStandardMaterial({
          color: 0xf3e8ff,
          emissive: 0xa855f7,
          emissiveIntensity: 0.96,
          metalness: 0.28,
          roughness: 0.16
        })
      );
      crown.position.y = 0.56;
      crown.userData.layerId = layer.id;
      grp.add(crown);
      pickableMeshes.push(crown);
      grp.userData.crown = crown;

      const opsRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.032, 10, 48), detailMat);
      opsRing.rotation.x = Math.PI / 2;
      opsRing.position.y = 0.28;
      grp.add(opsRing);

      const satGroup = new THREE.Group();
      satGroup.position.y = 0.28;
      const satGeo = new THREE.BoxGeometry(0.22, 0.20, 0.22);
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2;
        const sat = new THREE.Mesh(satGeo, s % 2 === 0 ? detailMat : darkMetalMat);
        sat.position.set(Math.cos(ang) * 0.92, 0, Math.sin(ang) * 0.76);
        sat.rotation.y = -ang;
        sat.userData.layerId = layer.id;
        satGroup.add(sat);
        pickableMeshes.push(sat);
      }
      grp.add(satGroup);
      grp.userData.satGroup = satGroup;
    }

    towerGroup.add(grp);

    // Projected clickable 3D floating badge on right edge of each slab
    const tagBtn = document.createElement('button');
    tagBtn.type = 'button';
    tagBtn.className = 'sw-3d-tag';
    tagBtn.style.setProperty('--tag-accent', layer.color);
    tagBtn.innerHTML = `<span class="sw-3d-tag-dot"></span><span>${layer.layerKey} · ${layer.shortName}</span>`;
    tagBtn.addEventListener('mouseenter', () => setHoverLayer(layer.id));
    tagBtn.addEventListener('mouseleave', () => setHoverLayer(null));
    tagBtn.addEventListener('click', () => {
      if (activeLayerId === layer.id) {
        window.location.href = layer.href;
      } else {
        selectLayer(layer.id, true);
      }
    });
    labelsLayer.appendChild(tagBtn);
    tagElements.set(layer.id, tagBtn);

    layerEntries.push({
      layer,
      group: grp,
      baseY,
      slabW,
      slabMat,
      edgeMat,
      haloMat,
      tagBtn
    });
  });

  // Glowing Vertical Data-Flow Conduits piercing all 4 software layers
  const beamAnchors = [
    { x: 0, z: 0, r: 0.044, color: 0x38bdf8, speed: 0.42, dir: 1 },
    { x: -1.04, z: -0.74, r: 0.022, color: 0x76b900, speed: 0.56, dir: 1 },
    { x: 1.04, z: -0.74, r: 0.022, color: 0x10b981, speed: 0.50, dir: -1 },
    { x: -1.04, z: 0.74, r: 0.022, color: 0x38bdf8, speed: 0.60, dir: 1 },
    { x: 1.04, z: 0.74, r: 0.022, color: 0xa855f7, speed: 0.48, dir: -1 }
  ];

  const beamMeshes = [];
  const dataPulses = [];
  const pulseGeo = new THREE.SphereGeometry(0.068, 10, 10);

  beamAnchors.forEach((b, bIdx) => {
    const cylGeo = new THREE.CylinderGeometry(b.r, b.r, 4.4, 10);
    const cylMat = new THREE.MeshBasicMaterial({
      color: b.color,
      transparent: true,
      opacity: bIdx === 0 ? 0.34 : 0.24
    });
    const beam = new THREE.Mesh(cylGeo, cylMat);
    beam.position.set(b.x, 0.02, b.z);
    towerGroup.add(beam);
    beamMeshes.push(beam);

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

  // Render Bottom Quick 4-Layer Strip (L1 -> L4)
  if (layerStrip) {
    layerStrip.innerHTML = STACK_LAYERS.map((layer) => `
      <button type="button" class="sw-layer-chip" data-layer-id="${layer.id}" style="--chip-accent:${layer.color};" role="tab">
        <span class="sw-lchip-k">${layer.layerKey} · ${layer.labNo}</span>
        <span class="sw-lchip-v">${layer.shortName}</span>
      </button>
    `).join('');

    layerStrip.querySelectorAll('.sw-layer-chip').forEach((btn) => {
      const id = btn.dataset.layerId;
      btn.addEventListener('mouseenter', () => setHoverLayer(id));
      btn.addEventListener('mouseleave', () => setHoverLayer(null));
      btn.addEventListener('click', () => selectLayer(id, true));
    });
  }

  // Interaction State (Start focused on L3 Distributed KV OS)
  let activeLayerId = 'l3-kvos';
  let hoveredLayerId = null;
  let exploded = false;
  let explodeFactor = 0;

  function updateHud(layerId) {
    const layer = LAYER_BY_ID[layerId] || LAYER_BY_ID['l3-kvos'];
    if (hudDot) {
      hudDot.style.background = layer.color;
      hudDot.style.boxShadow = `0 0 12px ${layer.color}`;
    }
    if (hudTitle) hudTitle.textContent = `${layer.title} · ${layer.labNo}`;
    if (hudMeta) hudMeta.textContent = layer.hudMeta;
    if (hudJump) {
      hudJump.href = layer.href;
      hudJump.style.setProperty('--hud-accent', layer.color);
      hudJump.style.color = layer.lightTextBtn ? '#ffffff' : '#05101d';
      hudJump.textContent = `进入 ${layer.labNo} 3D 实验室 →`;
    }

    layerStrip?.querySelectorAll('.sw-layer-chip').forEach((btn) => {
      const isAct = btn.dataset.layerId === layer.id;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
    tagElements.forEach((el, id) => {
      el.classList.toggle('active', id === layer.id);
    });
  }

  function setHoverLayer(layerId) {
    hoveredLayerId = layerId;
    const focusId = hoveredLayerId || activeLayerId;
    updateHud(focusId);
    if (onLayerHover) {
      const labId = hoveredLayerId ? LAYER_BY_ID[hoveredLayerId]?.labId || null : null;
      onLayerHover(labId);
    }
  }

  function selectLayer(layerId, notifyCard = false) {
    const layer = LAYER_BY_ID[layerId];
    if (!layer) return;
    activeLayerId = layerId;
    updateHud(layerId);
    if (notifyCard && onLayerSelect) {
      onLayerSelect(layer.labId);
    }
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

  function getHitLayerId(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickableMeshes, false);
    return hits.length ? hits[0].object.userData.layerId || null : null;
  }

  renderer.domElement.addEventListener('pointermove', (e) => {
    const hitId = getHitLayerId(e.clientX, e.clientY);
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
    const hitId = getHitLayerId(e.clientX, e.clientY);
    if (hitId) {
      selectLayer(hitId, true);
    }
  });

  renderer.domElement.addEventListener('dblclick', (e) => {
    const hitId = getHitLayerId(e.clientX, e.clientY);
    if (hitId && LAYER_BY_ID[hitId]) {
      window.location.href = LAYER_BY_ID[hitId].href;
    }
  });

  // Responsive ResizeObserver
  function handleResize() {
    const w = canvasHost.clientWidth || 560;
    const h = Math.max(canvasHost.clientHeight, 416);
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

    const targetExplode = exploded ? 1 : 0;
    explodeFactor += (targetExplode - explodeFactor) * 0.08;

    const focusId = hoveredLayerId || activeLayerId;

    layerEntries.forEach((entry, idx) => {
      const isFocused = entry.layer.id === focusId;
      const spreadY = (-1.86 + idx * 1.24) * (1 + explodeFactor * 0.32);
      const bob = Math.sin(t * 1.45 + idx * 0.95) * 0.036;
      entry.group.position.y += (spreadY + bob - entry.group.position.y) * 0.14;

      const targetScale = isFocused ? 1.058 : 1.0;
      entry.group.scale.x += (targetScale - entry.group.scale.x) * 0.14;
      entry.group.scale.z += (targetScale - entry.group.scale.z) * 0.14;

      const targetEmissive = isFocused ? 0.65 : 0.24;
      entry.slabMat.emissiveIntensity += (targetEmissive - entry.slabMat.emissiveIntensity) * 0.12;
      entry.haloMat.opacity += ((isFocused ? 0.95 : 0.20) - entry.haloMat.opacity) * 0.14;

      if (entry.group.userData.crown) {
        entry.group.userData.crown.rotation.y = t * 1.15;
        entry.group.userData.crown.position.y = 0.56 + Math.sin(t * 2.2) * 0.06;
      }
      if (entry.group.userData.satGroup) {
        entry.group.userData.satGroup.rotation.y = -t * 0.35;
      }
    });

    const beamSpan = 4.4 * (1 + explodeFactor * 0.32);
    beamMeshes.forEach((bm) => {
      bm.scale.y = 1 + explodeFactor * 0.32;
    });

    dataPulses.forEach((p) => {
      const prog = (t * p.speed + p.phase) % 1;
      const norm = p.dir > 0 ? prog : 1 - prog;
      const y = -beamSpan * 0.5 + norm * beamSpan;
      p.mesh.position.set(p.x, y, p.z);
    });

    controls.update();
    renderer.render(scene, camera);

    // Project 3D anchor points for the 4 floating layer tags
    const w = canvasHost.clientWidth;
    const h = canvasHost.clientHeight;
    if (w && h) {
      layerEntries.forEach((entry) => {
        worldPos.set(entry.slabW * 0.55, 0.08, 0);
        entry.group.localToWorld(worldPos);
        projVec.copy(worldPos).project(camera);
        if (projVec.z > 1 || projVec.z < -1) {
          entry.tagBtn.style.display = 'none';
        } else {
          entry.tagBtn.style.display = 'inline-flex';
          const px = Math.min(w - 156, Math.max(10, (projVec.x * 0.5 + 0.5) * w + 8));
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
      floorGrid.position.y = -2.92;
      floorGrid.material.opacity = isLight ? 0.30 : 0.34;
      floorGrid.material.transparent = true;
      scene.add(floorGrid);
      ambient.intensity = isLight ? 1.22 : 0.88;
    },
    highlightLayer(layerId) {
      setHoverLayer(layerId);
    },
    focusLayer(layerId) {
      selectLayer(layerId, false);
    }
  };
}

// ============================================================================
// 4. Render 3 Major Interactive 3D Lab Cards (5 Modes Each = 15 Scenes Total)
// ============================================================================
function initLabsGrid(towerApi) {
  const grid = document.getElementById('labs-grid');
  if (!grid) return { setLinkedCard: () => {}, focusCard: () => {} };

  grid.innerHTML = SOFTWARE_LABS.map((lab) => `
    <article class="sw-lab-card" data-lab-id="${lab.id}" style="--lab-accent:${lab.color};--lab-accent-2:${lab.color2};">
      <div class="sw-lab-top">
        <span class="sw-lab-badge">${lab.labNo} · ${lab.layersLabel}</span>
        <span class="sw-lab-layer-tag">${lab.modes.length} 大 3D 交互模式</span>
      </div>

      <h3 class="sw-lab-title">${lab.title}</h3>
      <div class="sw-lab-subtitle">${lab.subtitle}</div>
      <p class="sw-lab-summary">${lab.summary}</p>

      <div class="sw-scenes-box">
        <div class="sw-scenes-head">
          <span>内置 5 套交互式 3D 场景</span>
          <span>5 INTERACTIVE MODES</span>
        </div>
        <ul class="sw-scenes-list">
          ${lab.modes.map((m) => `
            <li>
              <span class="sw-scene-idx">${m.id}</span>
              <span><strong>${m.name}</strong> — ${m.desc}</span>
            </li>
          `).join('')}
        </ul>
      </div>

      <div class="sw-formulas-row" aria-label="核心核验规格">
        ${lab.formulas.map((f) => `<span class="sw-formula-chip">${f}</span>`).join('')}
      </div>

      <div class="sw-lab-actions">
        <a class="sw-lab-cta${lab.lightTextBtn ? ' light-text' : ''}" href="${lab.href}">
          <span>进入 ${lab.labNo} 3D 实验室</span>
          <span>→</span>
        </a>
        <button type="button" class="sw-lab-locate" data-locate-layer="${lab.primaryLayerId}" title="在顶部 3D 架构塔中定位该层">
          3D 定位
        </button>
      </div>
    </article>
  `).join('');

  // Bidirectional Hover & Locate Sync with the 3D Tower
  grid.querySelectorAll('.sw-lab-card').forEach((card) => {
    const lab = LAB_BY_ID[card.dataset.labId];
    if (!lab) return;
    card.addEventListener('mouseenter', () => towerApi.highlightLayer(lab.primaryLayerId));
    card.addEventListener('mouseleave', () => towerApi.highlightLayer(null));
  });

  grid.querySelectorAll('.sw-lab-locate').forEach((btn) => {
    btn.addEventListener('click', () => {
      const layerId = btn.dataset.locateLayer;
      towerApi.focusLayer(layerId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  return {
    setLinkedCard(labId) {
      grid.querySelectorAll('.sw-lab-card').forEach((card) => {
        card.classList.toggle('is-tower-linked', Boolean(labId && card.dataset.labId === labId));
      });
    },
    focusCard(labId) {
      const target = grid.querySelector(`.sw-lab-card[data-lab-id="${labId}"]`);
      if (target) {
        grid.querySelectorAll('.sw-lab-card').forEach((c) => c.classList.remove('is-tower-linked'));
        target.classList.add('is-tower-linked');
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };
}

// ============================================================================
// 5. Render 15-System Production Stack Quick Lookup Matrix
// ============================================================================
function initStackMatrix() {
  const tbody = document.getElementById('matrix-tbody');
  const searchInput = document.getElementById('matrix-search');
  const countEl = document.getElementById('matrix-count');
  const emptyEl = document.getElementById('matrix-empty');
  const resetBtn = document.getElementById('btn-reset-matrix');
  const pills = document.querySelectorAll('#matrix-cat-filters .sw-mpill');

  if (!tbody) return;

  let activeCat = 'all';
  let query = '';

  function renderRows() {
    const q = query.trim().toLowerCase();
    const filtered = PRODUCTION_SYSTEMS_15.filter((item) => {
      const catOk = activeCat === 'all' || item.category === activeCat;
      if (!catOk) return false;
      if (!q) return true;
      const haystack = `${item.name} ${item.sub} ${item.layerText} ${item.role} ${item.verifiedFact}`.toLowerCase();
      return haystack.includes(q);
    });

    if (countEl) {
      countEl.textContent = `显示 ${filtered.length} / ${PRODUCTION_SYSTEMS_15.length} 套系统`;
    }

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;

    tbody.innerHTML = filtered.map((item) => `
      <tr style="--row-accent:${item.accent};">
        <td>
          <div class="sw-sys-name">${item.name}</div>
          <div class="sw-sys-sub">${item.sub}</div>
        </td>
        <td>
          <span class="sw-layer-pill">${item.layerText}</span>
        </td>
        <td>${item.role}</td>
        <td class="sw-fact-cell">${item.verifiedFact}</td>
        <td>
          <a class="sw-jump-link${item.lightHover ? ' light-hover' : ''}" href="${item.href}">
            <span>${item.labNo}</span>
            <span>→</span>
          </a>
        </td>
      </tr>
    `).join('');
  }

  searchInput?.addEventListener('input', (e) => {
    query = e.target.value;
    renderRows();
  });

  pills.forEach((btn) => {
    btn.addEventListener('click', () => {
      pills.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      activeCat = btn.dataset.cat;
      renderRows();
    });
  });

  resetBtn?.addEventListener('click', () => {
    query = '';
    activeCat = 'all';
    if (searchInput) searchInput.value = '';
    pills.forEach((b) => {
      const isAll = b.dataset.cat === 'all';
      b.classList.toggle('active', isAll);
      b.setAttribute('aria-selected', String(isAll));
    });
    renderRows();
  });

  renderRows();
}

// ============================================================================
// 6. Render Role-Based Engineering Mastery Paths
// ============================================================================
function initRoleTracks() {
  const container = document.getElementById('tracks-grid');
  if (!container) return;

  container.innerHTML = ROLE_TRACKS.map((track) => `
    <article class="sw-track-card" style="--track-accent:${track.accent};--track-accent-2:${track.accent2};">
      <div class="sw-track-head">
        <span class="sw-track-tag">${track.tag}</span>
        <span class="sw-track-dur">${track.duration}</span>
      </div>
      <h3 class="sw-track-title">${track.title}</h3>
      <p class="sw-track-desc">${track.desc}</p>

      <div class="sw-track-steps">
        ${track.steps.map((st) => `
          <a class="sw-track-step" href="${st.href}">
            <span class="sw-step-num">${st.num}</span>
            <div class="sw-step-body">
              <div class="sw-step-title">${st.title}</div>
              <div class="sw-step-detail">${st.detail}</div>
            </div>
            <span class="sw-step-arrow">→</span>
          </a>
        `).join('')}
      </div>

      <div class="sw-track-outcome">
        <strong>实战收获：</strong>${track.outcome}
      </div>
    </article>
  `).join('');
}

// ============================================================================
// Bootstrap
// ============================================================================
let labsApi = { setLinkedCard: () => {}, focusCard: () => {} };

const towerApi = initSoftwareStackTower({
  onLayerHover: (labId) => labsApi.setLinkedCard(labId),
  onLayerSelect: (labId) => labsApi.focusCard(labId)
});

labsApi = initLabsGrid(towerApi);
initTheme((isLight) => towerApi.setTheme(isLight));
initStackMatrix();
initRoleTracks();
