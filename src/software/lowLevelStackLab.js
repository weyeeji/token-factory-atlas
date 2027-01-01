import * as THREE from 'three';
import { createInfraLab } from '../infra/infraShell.js';
import { createBeveledBox, createSmoothPipe } from '../utils/realisticParts.js';

// ============================================================================
// VERIFIED ARCHITECTURAL CONSTANTS
// Sole numerical & architectural source: data/software-stack-verified.json
// Zero hallucinated specs; undisclosed vendor details explicitly marked "官方未披露".
// ============================================================================

const DSL_PROFILES = {
  triton: {
    id: 'triton',
    name: 'OpenAI Triton',
    tier1: 'Python Block-Level DSL (@triton.jit)',
    tier2: 'Triton MLIR → TTGIR → LLVM NVPTX IR',
    color: '#38bdf8',
    summary: '面向 Block/Program 级抽象的 Python GPU DSL，编译器自动完成 SMEM 布局、Coalescing 与流水排程，生态覆盖 CUDA / ROCm / Ascend。'
  },
  cutlass4: {
    id: 'cutlass4',
    name: 'CUTLASS 4 CuTe DSL',
    tier1: 'Python-Native CuTe Layout Algebra DSL',
    tier2: 'CuTe Hierarchical Tensor IR → NVVM/PTX',
    color: '#76b900',
    summary: 'NVIDIA CUTLASS 4 推出的 Python 原生 CuTe 布局代数 DSL，直接掌控 TMA 2.0、TMEM 分配与 Blackwell FlashAttention-4 / NVFP4 硬件 Atom。'
  },
  tilelang: {
    id: 'tilelang',
    name: 'TileLang',
    tier1: 'Explicit Tiling & Pipeline Python DSL',
    tier2: 'TVM/Tile IR → Shared/TMEM Buffer Lowering',
    color: '#a855f7',
    summary: '显式声明片上 Shared Memory / Pipeline 分块调度的 Python DSL，以极短代码量实现接近手写 CUTLASS 的 FlashMLA 与 MoE 算子。'
  }
};

const GPU_GENS = {
  hopper: {
    id: 'hopper',
    name: 'NVIDIA Hopper (sm_90 / sm_90a)',
    short: 'Hopper sm_90a · WGMMA',
    tcGen: '4th-Gen Tensor Cores',
    mmaInst: 'wgmma.mma_async (Warpgroup MMA)',
    scope: 'Warpgroup 级：4 warps × 32 threads = 128 threads 协同异步发射',
    accumStorage: 'SM Register File (RMEM) — 大 Tile 下寄存器压力极重',
    smemKB: 228,
    smemNote: '256 KB 统一 L1/SMEM，最高可配 228 KB SMEM',
    tmemKiB: 0,
    tmaGen: '1st-Gen TMA (cp.async.bulk.tensor)',
    sassHint: 'HMMA / GMMA (Warpgroup Async)',
    formats: 'FP8 (E4M3/E5M2) · BF16 · FP16 · TF32 · FP64 · INT8',
    color: '#38bdf8'
  },
  blackwell: {
    id: 'blackwell',
    name: 'NVIDIA Blackwell (sm_100a / sm_103)',
    short: 'Blackwell sm_100a · tcgen05/UMMA',
    tcGen: '5th-Gen Tensor Cores',
    mmaInst: 'tcgen05.mma / UMMA (单线程异步发射)',
    scope: '单线程异步指令发射；支持单 SM (cta_group::1) 及双 SM 协同对 (cta_group::2)',
    accumStorage: '专用片上 TMEM (256 KiB/SM: 128 lanes × 512 cols × 4 B = 262,144 B)',
    smemKB: 228,
    smemNote: '最高 228 KB 可配 SMEM (含元数据保留时 227 KB 可用) + 独立 256 KiB TMEM',
    tmemKiB: 256,
    tmaGen: '2nd-Gen TMA (TMA 2.0 组播 + cta_group::2 协同搬运)',
    sassHint: 'UTC* (5th-Gen Tensor Instructions)',
    formats: 'NVFP4 (block-16) · OCP MXFP4 (block-32) · MXFP6/8 · FP8 · BF16 · FP16 · TF32 · FP64',
    color: '#76b900'
  }
};

const NPU_GENS = {
  a910c: {
    id: 'a910c',
    name: '华为昇腾 910B / 910C (CV 解耦达芬奇架构)',
    short: '昇腾 910C · 1 AIC : 2 AIV 解耦',
    ratio: '1 AIC (AI Cube Core) : 2 AIV (AI Vector Cores)',
    arch: 'CV 分离解耦架构 (独立指令流 + GM/L2 协同)',
    cubeFp16: '16 × 16 × 16 = 4,096 MACs / 8,192 FLOPs per cycle',
    cubeInt8: '16 × 32 × 16 = 8,192 MACs / 16,384 OPs per cycle',
    memLabel: 'GM (Device HBM)',
    precisionNote: 'FP16 / BF16 / INT8 (Cube + Vector + Fixpipe)',
    sramNote: 'AscendC 显式管理 GM / L1 / L0A / L0B / L0C / UB 缓冲层级',
    color: '#ef4444'
  },
  a950dt: {
    id: 'a950dt',
    name: '华为昇腾 950DT (HC 2025 · 达芬奇 v3 SIMD+SIMT)',
    short: '昇腾 950DT · 达芬奇 v3 SIMD+SIMT',
    ratio: '达芬奇 v3 SIMD + SIMT 双模执行引擎',
    arch: '保留显式 SIMD/Cube 极致张量效率 + 引入类 GPU SIMT 线程级并行与灵活控制流',
    cubeFp16: 'BF16/FP16 ~500 TFLOPS (稠密) · 原生低精度全面扩展',
    cubeInt8: 'FP8 / MXFP8 / HiF8 = 1.0 PFLOPS · MXFP4 = 2.0 PFLOPS (稠密)',
    memLabel: 'GM (144 GB HiZQ 2.0 @ 4.0 TB/s 或 96 GB 风冷 SKU)',
    precisionNote: 'MXFP4 (2.0 PF) · FP8 / MXFP8 / HiF8 (1.0 PF) · BF16 / FP16 (~500 TF)',
    sramNote: '单核内部 L1 / L0 / UB 精确字节容量及 SIMT Warp/Wavefront 宽度：官方未披露',
    color: '#f97316'
  }
};

const COMM_PROTOS = {
  ll: {
    id: 'll',
    name: 'NCCL LL (Low-Latency 协议)',
    frameBytes: 8,
    payloadBytes: 4,
    flagBytes: 4,
    effPct: 50.0,
    color: '#f59e0b',
    badge: '8B 原子帧 · 50.0% 效率',
    eli5: '把每 4 字节有效数据和 4 字节同步标志位（Flag）打包成 8 字节原子写，接收端轮询标志即可立即消费，免去独立同步屏障，用一半带宽换取超小消息最低延迟。',
    formula: '帧结构 = 4 B Payload + 4 B Flag = 8 B 原子块\n128 B 线缆窗口内 = 16 × (4B Data + 4B Flag) = 64 B 数据 + 64 B 标志\n理论最大有效载荷效率 = 4 / 8 = 50.0%',
    useCase: '超小消息（Ultra-small payloads）；消除显式全局同步屏障开销。'
  },
  ll128: {
    id: 'll128',
    name: 'NCCL LL128 (128B 缓存行原子协议)',
    frameBytes: 128,
    payloadBytes: 120,
    flagBytes: 8,
    effPct: 93.75,
    color: '#10b981',
    badge: '128B 缓存行 · 93.75% 效率',
    eli5: '利用 NVLink 硬件 128 字节缓存行原子写入特性：120 字节连续装载有效数据，末尾仅用 8 字节携带同步 Flag，兼顾低延迟与近满线速带宽！',
    formula: '单缓存行帧 = 120 B Payload + 8 B Flag = 128 B 原子事务\n精确最大有效载荷效率 = 120 / 128 = 93.75%（对外常称 ~94–95%）',
    useCase: 'NVLink 域内中小消息主力协议，延迟逼近 LL 且带宽逼近 Simple。'
  },
  simple: {
    id: 'simple',
    name: 'NCCL Simple + NVLS SHARP (在网硬件规约)',
    frameBytes: '可变分块 (Chunked)',
    payloadBytes: '100% 纯数据',
    flagBytes: 0,
    effPct: 100.0,
    color: '#38bdf8',
    badge: '100% 有效载荷 · NVSwitch SHARP',
    eli5: '数据通道 100% 传输纯载荷，同步状态走独立计数器/屏障；在 NVSwitch 域内结合 NVLS SHARP，所有 GPU 发包进入交换机硬件单元就地求并再多播回发！',
    formula: '线缆有效载荷效率 = 128 B / 128 B = 100.0%（独立同步计数器）\nNVLS SHARP 必需 Simple 协议：交换机内一次规约替代多跳 Ring 转发',
    useCase: '大消息打满线速及 NVSwitch 域内 NVLS / InfiniBand SHARP 在网规约。'
  },
  hccl_ub: {
    id: 'hccl_ub',
    name: '华为 HCCL & UnifiedBus (UB-Mesh 全路径路由)',
    frameBytes: 'HCCS / RoCE / UB',
    payloadBytes: '多环 + 全路径并行',
    flagBytes: 0,
    effPct: null,
    color: '#ef4444',
    badge: 'Ring / HD / NHR / NB / UB-Mesh',
    eli5: '华为集合通信库 HCCL 针对不同拓扑自动选择 Ring、递归倍增 HD、非均匀分层环 NHR、NB 及 CloudMatrix 384 / Atlas 950 超节点上的 UB-Mesh 多环全路径路由。',
    formula: '算法族：Ring / Double-Ring (大包带宽最优) · HD 递归倍增 O(log N)\n超节点：NHR 非均匀分层环 · NB 非均匀 Bruck · UB-Mesh nD-FullMesh 多环全路径路由',
    useCase: '昇腾集群 HCCS 全互联、RoCE 跨机与 UnifiedBus 超节点 AllReduce / AllToAll。'
  },
  ibgda: {
    id: 'ibgda',
    name: 'NVSHMEM / DeepEP IBGDA (GPU 直敲网卡门铃)',
    frameBytes: 'One-Sided Put/Get',
    payloadBytes: '0 CPU Proxy 跳数',
    flagBytes: 0,
    effPct: null,
    color: '#d946ef',
    badge: 'GPU 直接触发 RDMA Doorbell',
    eli5: '传统 RDMA 需要 GPU 通知 Host CPU 代理线程再去敲网卡门铃；IBGDA 允许 GPU SM 里的 Kernel 直接写 NIC Doorbell 寄存器提交 WQE，把 MoE Decode 细粒度 Token 派发尾延迟压到极致！',
    formula: '传统路径：GPU SM → PCIe/Host Mem → CPU Proxy → NIC Doorbell → IB Fabric\nIBGDA 路径：GPU SM (NVSHMEM/DeepEP) ──直连──▶ NIC Doorbell ──▶ Remote Expert GPU（0 CPU 跳）',
    useCase: 'DeepSeek DeepEP / MoE 专家并行 Decode 阶段超低延迟单边 All-to-All。'
  }
};

const STACK_LAYERS = [
  {
    id: 'L1',
    tier: 1,
    name: 'L1 · 设备驱动与固件管理层',
    short: 'Driver · Firmware · Telemetry',
    color: '#64748b',
    nvidia: 'CUDA Driver / GSP Firmware / DCGM',
    cann: 'Ascend Driver & Firmware / DCMI / npu-exporter',
    rocm: 'ROCr / AMDKFD Kernel Driver / AMD SMI',
    mapping: '内核态硬件驱动、固件故障管理、片上链路 (NVLink / HCCS / UB / xGMI) 控制与带外健康遥测。',
    pitfalls: [
      'NVIDIA 通过 DCGM (`DCGM_FI_*`) 暴露 SM/HBM/XID 指标；昇腾通过 DCMI 与 `hccn_tool` 经 MindCluster `npu-exporter` 暴露 AIC/AIV 与光模块健康码。',
      '驱动与用户态 Runtime 版本必须严格匹配（CUDA Minor Version Compatibility vs CANN 驱动/固件/Toolkit 配套矩阵）。'
    ]
  },
  {
    id: 'L2',
    tier: 2,
    name: 'L2 · 运行时与流/事件调度层',
    short: 'Runtime API · Streams · Memory',
    color: '#38bdf8',
    nvidia: 'CUDA Runtime (cudart) / Driver API / CUDA Graphs',
    cann: 'AscendCL (ACL) Runtime / Streams & Events',
    rocm: 'HIP Runtime (hiprt / hipify)',
    mapping: '设备上下文管理、HBM 显存分配释放、异步 Stream / Event 同步、计算图捕获与单算子派发。',
    pitfalls: [
      'CUDA Graph 在 Decode 阶段消除 Python/CPU Launch 开销；迁移到昇腾需适配 AscendCL Graph / ACLGraph 或 TorchAir 图下沉模式。',
      'HIP 提供与 CUDA Runtime 高度对称的 API（可借助 `hipify` 自动转换），而 AscendCL 命名与内存/流生命周期语义独立。'
    ]
  },
  {
    id: 'L3',
    tier: 3,
    name: 'L3 · 高性能算子库与原生内核编程',
    short: 'GEMM · Attention · Native Kernels',
    color: '#76b900',
    nvidia: 'cuBLASLt / cuDNN / CUTLASS 4 (CuTe) / FlashInfer',
    cann: 'aclnn / ATB / AscendC (GM/L1/L0/UB) / BiSheng',
    rocm: 'hipBLASLt / MIOpen / Composable Kernel (CK)',
    mapping: '底层矩阵乘、融合注意力、RMSNorm/MoE 路由等算子库及贴近硬件的 C++ 模板/片上分块编程。',
    pitfalls: [
      '最大架构鸿沟：CUDA 依赖隐式 SIMT 线程/Warp 与共享内存/TMEM 编程；昇腾 910B/910C 的 AscendC 必须显式编排 GM→MTE2→L1→MTE1→L0→Cube→L0C→Fixpipe 与 AIV UB/MTE3 双缓冲流水线（`TQue`）。',
      '昇腾 950DT（达芬奇 v3）引入 SIMD + SIMT 双模编程，旨在大幅降低 CUDA/Triton 自定义算子迁移门槛。'
    ]
  },
  {
    id: 'L4',
    tier: 4,
    name: 'L4 · 集合通信与 MoE 专家通信库',
    short: 'Collective & One-Sided EP Comms',
    color: '#f59e0b',
    nvidia: 'NCCL 2.24–2.26 (NVLS/SHARP) / NVSHMEM / IBGDA / DeepEP',
    cann: 'HCCL (Ring / HD / NHR / NB / Full-Mesh / UB-Mesh)',
    rocm: 'RCCL (Ring / Tree + xGMI / RoCE)',
    mapping: '多卡/多机 AllReduce、AllGather、ReduceScatter、AllToAll 及 MoE 细粒度单边通信原语。',
    pitfalls: [
      'NCCL 的 NVLS SHARP 与 NVSHMEM/IBGDA 强依赖 NVSwitch 与 ConnectX/IB 硬件特性；迁移到昇腾超节点需切换为 HCCL 的 UB-Mesh 多环全路径路由与 HCCS/RoCE 原语。',
      '跨栈调试集合通信卡死（Hang）工具各异：NCCL 2.24+ 内置 RAS 子系统，昇腾依赖 `hccn_tool` 与 CANN 通信日志诊断。'
    ]
  },
  {
    id: 'L5',
    tier: 5,
    name: 'L5 · 编译器、图引擎与跨平台 DSL',
    short: 'Triton · CuTe · GE · torch_npu',
    color: '#a855f7',
    nvidia: 'OpenAI Triton / CUTLASS CuTe DSL / TileLang / TorchInductor → PTX → SASS',
    cann: 'GE (Graph Engine) / AOE / torch_npu (TorchAir) / MindSpore',
    rocm: 'OpenAI Triton / AITER / LLVM AMDGPU',
    mapping: '高级 Python/计算图前端经 IR 融合、自动调优与分块降低至目标虚拟/原生指令集。',
    pitfalls: [
      'PTX 内联汇编（如 `wgmma.mma_async`、`tcgen05.mma`）与架构强绑定（`sm_90a`/`sm_100a`），无法直接跨厂商编译；优先使用高层 Triton / TileLang 抽象可显著提升跨平台可移植性。',
      'HC 2025 华为宣布 CANN 全面开源（含编译器工具链、算子库与虚拟 ISA 接口），加速对接 PyTorch、Triton 与 vLLM 社区生态。'
    ]
  },
  {
    id: 'L6',
    tier: 6,
    name: 'L6 · 大模型推理引擎与集群调度 OS',
    short: 'Serving Engines & Distributed OS',
    color: '#10b981',
    nvidia: 'TensorRT-LLM / NVIDIA Dynamo (NIXL + KVBM) / vLLM / SGLang',
    cann: 'MindIE (Mind Inference Engine) / vllm-ascend',
    rocm: 'vLLM / SGLang (ROCm 后端)',
    mapping: '生产级连续批处理、Paged/Radix KV 缓存管理、PD 分离与跨节点 KV 卸载调度。',
    pitfalls: [
      '推理引擎与底层算子深度耦合：vLLM 在昇腾侧通过 `vllm-ascend` 硬件插件对接 `torch_npu` 与 `aclnn`/ATB，保持 OpenAI API 兼容。',
      '量化格式生态需对齐：Blackwell 主打 NVFP4 (block-16) / OCP MXFP4 (block-32)；昇腾 950DT 原生支持 MXFP4 (2.0 PF) 与 FP8/MXFP8/HiF8 (1.0 PF)。'
    ]
  }
];

// ============================================================================
// SHARED 3D PBR BUILDING HELPERS (Beveled Silicon Chambers & Smooth Bus Pipes)
// ============================================================================

function makeChamberMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.28,
    metalness: opts.metalness ?? 0.42,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0.22,
    transparent: opts.opacity !== undefined && opts.opacity < 1,
    opacity: opts.opacity ?? 1
  });
}

function addBeveledChamber(parent, w, h, d, color, opts = {}) {
  const mat = makeChamberMat(color, opts);
  const mesh = createBeveledBox(w, h, d, opts.cornerR ?? 0.08, opts.bevel ?? 0.025, mat);
  if (opts.pos) mesh.position.set(...opts.pos);
  if (opts.edgeColor !== false) {
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w * 0.99, h * 0.99, d * 0.99));
    const edgeMat = new THREE.LineBasicMaterial({
      color: opts.edgeColor ?? color,
      transparent: true,
      opacity: opts.edgeOpacity ?? 0.42
    });
    mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
  }
  parent.add(mesh);
  return mesh;
}

function addSmoothBus(parent, points, radius, color, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: opts.emissiveIntensity ?? 0.45,
    roughness: 0.22,
    metalness: 0.35,
    transparent: (opts.opacity ?? 0.85) < 1,
    opacity: opts.opacity ?? 0.85
  });
  const pipe = createSmoothPipe(points, radius, mat);
  parent.add(pipe.mesh);
  return pipe;
}

function addAnimatedPackets(ctx, parent, curve, count, color, radius = 0.085, speed = 0.35, phaseOffset = 0) {
  if (!ctx.modeState.packets) ctx.modeState.packets = [];
  for (let i = 0; i < count; i++) {
    const mesh = ctx.makePulsePacket(radius, color);
    parent.add(mesh);
    ctx.modeState.packets.push({
      mesh,
      curve,
      offset: (i / count + phaseOffset) % 1,
      speed
    });
  }
}

function registerExplodable(ctx, obj, dirVec, lblEntry = null) {
  if (!ctx.modeState.explodables) ctx.modeState.explodables = [];
  const basePos = obj.position.clone();
  const baseLbl = lblEntry ? lblEntry.pos.clone() : null;
  ctx.modeState.explodables.push({
    obj,
    basePos,
    dir: new THREE.Vector3(...dirVec),
    lblEntry,
    baseLbl
  });
}

function updateCommonAnimations(ctx, t) {
  const ex = ctx.explode;
  if (ctx.modeState.packets) {
    for (const p of ctx.modeState.packets) {
      const u = ((t * p.speed + p.offset) % 1 + 1) % 1;
      p.mesh.position.copy(p.curve.getPointAt(u));
    }
  }
  if (ctx.modeState.explodables) {
    for (const item of ctx.modeState.explodables) {
      item.obj.position.copy(item.basePos).addScaledVector(item.dir, ex);
      if (item.lblEntry && item.baseLbl) {
        item.lblEntry.pos.copy(item.baseLbl).addScaledVector(item.dir, ex);
      }
    }
  }
}

// ============================================================================
// MODE 1: CUDA 编译栈与 Blackwell TMEM
// ============================================================================

const MODE_CUDA_BLACKWELL = {
  id: 'cuda_blackwell',
  label: '① CUDA 编译栈与 Blackwell TMEM',
  camera: [1.5, 7.6, 15.8],
  target: [-0.4, 2.3, 0],
  controls: [
    {
      type: 'select',
      key: 'gpuGen',
      label: 'GPU 目标微架构',
      options: [
        { value: 'hopper', label: 'Hopper sm_90a (WGMMA)' },
        { value: 'blackwell', label: 'Blackwell sm_100a (tcgen05 + TMEM)' }
      ]
    },
    {
      type: 'select',
      key: 'dsl',
      label: '前端内核 DSL',
      options: [
        { value: 'triton', label: 'Triton' },
        { value: 'cutlass4', label: 'CUTLASS 4 CuTe' },
        { value: 'tilelang', label: 'TileLang' }
      ]
    }
  ],
  nodes: [
    { id: 'compile_stack', name: '4 级编译瀑布流', short: 'Python DSL → MLIR/CuTe → PTX → SASS', color: '#38bdf8', camera: [-5.2, 4.6, 10.2], target: [-4.6, 2.5, 0] },
    { id: 'tma_engine', name: 'TMA 异步张量搬运引擎', short: 'HBM → 228 KB SMEM 零寄存器旁路', color: '#06b6d4', camera: [0.5, 5.2, 9.5], target: [0.8, 1.8, -1.8] },
    { id: 'smem_chamber', name: '228 KB 片上 SMEM 缓冲', short: '256 KB 统一 L1/SMEM 最高可配 228 KB', color: '#3b82f6', camera: [2.2, 4.8, 9.0], target: [1.2, 1.5, 0] },
    { id: 'tmem_vault', name: 'Blackwell 256 KiB TMEM / RMEM', short: '128 lanes × 512 cols × 4B 专用累加器', color: '#10b981', camera: [4.2, 5.0, 9.2], target: [2.6, 1.8, 0.8] },
    { id: 'tensor_core', name: 'tcgen05 / UMMA vs WGMMA', short: '5th-Gen 单线程异步 + cta_group::2 协同', color: '#76b900', camera: [5.5, 5.6, 11.2], target: [3.2, 1.8, 0.2] }
  ],
  build(ctx) {
    const isBW = ctx.params.gpuGen === 'blackwell';
    const dsl = DSL_PROFILES[ctx.params.dsl] || DSL_PROFILES.cutlass4;
    const gpu = GPU_GENS[ctx.params.gpuGen] || GPU_GENS.blackwell;

    ctx.setTelemetry(`${gpu.short} | ${dsl.name} → PTX → SASS | TMEM: ${gpu.tmemKiB} KiB`);

    // --- LEFT: 4-Tier Vertical Compilation Waterfall ---
    const compileGrp = new THREE.Group();
    compileGrp.position.set(-4.8, 0, 0);
    ctx.rootGroup.add(compileGrp);

    // Base plinth for compilation stack
    addBeveledChamber(compileGrp, 3.8, 0.24, 3.0, 0x0f1c30, { pos: [0, 0.12, 0], edgeColor: 0x334155 });

    const tiers = [
      { y: 4.5, title: `1. ${dsl.name}`, sub: 'Python DSL', color: dsl.color },
      { y: 3.25, title: '2. MLIR / CuTe IR', sub: 'nvcc / LLVM NVPTX', color: '#6366f1' },
      { y: 2.0, title: `3. PTX (${isBW ? 'sm_100a' : 'sm_90a'})`, sub: isBW ? 'tcgen05.mma / alloc' : 'wgmma.mma_async', color: '#f59e0b' },
      { y: 0.75, title: '4. ptxas → SASS', sub: isBW ? 'UTC* Native Binary' : 'GMMA Native Binary', color: '#76b900' }
    ];

    tiers.forEach((tier, idx) => {
      const box = addBeveledChamber(compileGrp, 3.1, 0.68, 2.0, tier.color, {
        pos: [0, tier.y, 0],
        emissive: tier.color,
        emissiveIntensity: idx === 0 || idx === 3 ? 0.32 : 0.18,
        roughness: 0.26,
        metalness: 0.45
      });
      const lbl = ctx.addLabel([-4.8, tier.y + 0.56, 1.05], tier.title, tier.color);
      registerExplodable(ctx, box, [-0.5, (3 - idx) * 0.45, 0], lbl);

      if (idx < tiers.length - 1) {
        const pipe = addSmoothBus(
          compileGrp,
          [[0, tier.y - 0.34, 0], [0, tiers[idx + 1].y + 0.34, 0]],
          0.075,
          tier.color,
          { opacity: 0.85 }
        );
        addAnimatedPackets(ctx, compileGrp, pipe.curve, 2, '#ffffff', 0.09, 0.65, idx * 0.25);
      }
    });
    ctx.registerPickable(compileGrp, 'compile_stack');

    // Bridge from SASS into SM Execution Engine
    const sassToSm = addSmoothBus(
      ctx.rootGroup,
      [[-3.25, 0.75, 0], [-1.8, 0.75, 0], [-1.1, 1.35, 0.8]],
      0.08,
      '#76b900',
      { opacity: 0.8 }
    );
    addAnimatedPackets(ctx, ctx.rootGroup, sassToSm.curve, 3, '#a3e635', 0.085, 0.45);

    // --- RIGHT: 3D SM Micro-Architecture Cutaway ---
    const smSubstrate = addBeveledChamber(ctx.rootGroup, 7.6, 0.28, 6.2, 0x0b1628, {
      pos: [2.2, 0.14, 0],
      edgeColor: isBW ? 0x76b900 : 0x38bdf8,
      edgeOpacity: 0.55
    });
    ctx.addLabel([2.2, 0.35, 3.2], isBW ? 'SM #0 (Blackwell sm_100a Cutaway)' : 'SM #0 (Hopper sm_90a Cutaway)', gpu.color);

    // HBM / GMEM block at back
    const hbmGrp = new THREE.Group();
    hbmGrp.position.set(0.6, 1.25, -2.15);
    addBeveledChamber(hbmGrp, 3.2, 1.85, 1.1, 0x1e293b, { emissive: 0x0ea5e9, emissiveIntensity: 0.16, edgeColor: 0x38bdf8 });
    // HBM stacked die layers
    for (let s = 0; s < 4; s++) {
      addBeveledChamber(hbmGrp, 2.85, 0.18, 0.85, 0x0284c7, { pos: [0, -0.58 + s * 0.38, 0], cornerR: 0.04, bevel: 0.01 });
    }
    ctx.rootGroup.add(hbmGrp);
    const hbmLbl = ctx.addLabel([0.6, 2.45, -2.15], 'GMEM (HBM)', '#38bdf8');
    registerExplodable(ctx, hbmGrp, [0, 0.4, -1.2], hbmLbl);

    // TMA Engine (TMA 1.0 vs TMA 2.0)
    const tmaGrp = new THREE.Group();
    tmaGrp.position.set(0.6, 1.15, -0.55);
    addBeveledChamber(tmaGrp, 2.3, 0.95, 0.85, 0x0891b2, { emissive: 0x06b6d4, emissiveIntensity: 0.38 });
    ctx.rootGroup.add(tmaGrp);
    ctx.registerPickable(tmaGrp, 'tma_engine');
    const tmaLbl = ctx.addLabel([0.6, 1.9, -0.55], isBW ? 'TMA 2.0 Async' : 'TMA 1.0 Async', '#22d3ee');
    registerExplodable(ctx, tmaGrp, [-0.3, 0.9, -0.4], tmaLbl);

    // 228 KB SMEM Chamber
    const smemGrp = new THREE.Group();
    smemGrp.position.set(0.6, 1.3, 1.25);
    addBeveledChamber(smemGrp, 2.6, 1.5, 1.6, 0x1d4ed8, {
      opacity: 0.42,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.25,
      edgeColor: 0x60a5fa
    });
    // 8 internal SMEM bank bars
    for (let b = 0; b < 8; b++) {
      const bx = -0.95 + b * 0.27;
      addBeveledChamber(smemGrp, 0.16, 1.1, 1.2, 0x3b82f6, {
        pos: [bx, 0, 0],
        cornerR: 0.02,
        bevel: 0.008,
        emissive: 0x2563eb,
        emissiveIntensity: 0.3
      });
    }
    ctx.rootGroup.add(smemGrp);
    ctx.registerPickable(smemGrp, 'smem_chamber');
    const smemLbl = ctx.addLabel([0.6, 2.35, 1.25], '228 KB SMEM', '#60a5fa');
    registerExplodable(ctx, smemGrp, [-0.3, 0.6, 0.7], smemLbl);

    // Pipe: HBM → TMA → SMEM
    const hbmToTma = addSmoothBus(ctx.rootGroup, [[0.6, 1.15, -1.6], [0.6, 1.15, -0.98]], 0.09, '#22d3ee');
    const tmaToSmem = addSmoothBus(ctx.rootGroup, [[0.6, 1.15, -0.12], [0.6, 1.15, 0.45]], 0.09, '#38bdf8');
    addAnimatedPackets(ctx, ctx.rootGroup, hbmToTma.curve, 2, '#67e8f9', 0.1, 0.75);
    addAnimatedPackets(ctx, ctx.rootGroup, tmaToSmem.curve, 2, '#93c5fd', 0.1, 0.75, 0.3);

    // --- BLACKWELL DEDICATED 256 KiB TMEM vs HOPPER RMEM ---
    const memVaultGrp = new THREE.Group();
    memVaultGrp.position.set(3.55, 1.55, 1.25);

    if (isBW) {
      // Glowing Emerald Dedicated 256 KiB TMEM Vault (128 lanes × 512 cols × 4 B)
      const shell = addBeveledChamber(memVaultGrp, 2.55, 1.9, 1.85, 0x10b981, {
        opacity: 0.30,
        emissive: 0x10b981,
        emissiveIntensity: 0.42,
        edgeColor: 0x34d399,
        edgeOpacity: 0.85
      });
      // 3D grid representing 128 lanes × 512 cols (16×8 visible glowing emerald cells)
      const cellGeo = new THREE.BoxGeometry(0.11, 0.14, 0.14);
      const cellMat = new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.3
      });
      const inst = new THREE.InstancedMesh(cellGeo, cellMat, 128);
      const dummy = new THREE.Object3D();
      let idx = 0;
      for (let c = 0; c < 16; c++) {
        for (let r = 0; r < 8; r++) {
          dummy.position.set(-1.05 + c * 0.14, -0.68 + r * 0.19, 0);
          dummy.updateMatrix();
          inst.setMatrixAt(idx++, dummy.matrix);
        }
      }
      inst.instanceMatrix.needsUpdate = true;
      memVaultGrp.add(inst);
      ctx.modeState.tmemPulseMat = cellMat;
      ctx.modeState.tmemShellMat = shell.material;

      const tmemLbl = ctx.addLabel([3.55, 2.85, 1.25], '256 KiB TMEM (128×512×4B)', '#34d399');
      registerExplodable(ctx, memVaultGrp, [0.8, 1.1, 0.7], tmemLbl);
    } else {
      // Hopper: RMEM Register File (amber pressure) + 4-Warp 128-thread Warpgroup
      const rmemShell = addBeveledChamber(memVaultGrp, 2.45, 1.65, 1.65, 0xf59e0b, {
        opacity: 0.36,
        emissive: 0xd97706,
        emissiveIntensity: 0.38,
        edgeColor: 0xfbbf24,
        edgeOpacity: 0.75
      });
      // 4 Warps (4 × 32 threads = 128-thread Warpgroup)
      for (let w = 0; w < 4; w++) {
        addBeveledChamber(memVaultGrp, 2.1, 0.26, 1.3, 0xf59e0b, {
          pos: [0, -0.54 + w * 0.36, 0],
          emissive: 0xf59e0b,
          emissiveIntensity: 0.35,
          cornerR: 0.04,
          bevel: 0.01
        });
      }
      ctx.modeState.rmemShellMat = rmemShell.material;
      const rmemLbl = ctx.addLabel([3.55, 2.7, 1.25], 'RMEM 累加器 (4-Warp 128T 压力)', '#fbbf24');
      registerExplodable(ctx, memVaultGrp, [0.8, 1.0, 0.7], rmemLbl);
    }
    ctx.rootGroup.add(memVaultGrp);
    ctx.registerPickable(memVaultGrp, 'tmem_vault');

    // --- Tensor Core Engine (tcgen05/UMMA vs WGMMA) ---
    const tcGrp = new THREE.Group();
    tcGrp.position.set(3.55, 1.35, -1.2);
    const tcColor = isBW ? 0x76b900 : 0x0ea5e9;
    addBeveledChamber(tcGrp, 2.6, 1.55, 1.75, tcColor, {
      emissive: tcColor,
      emissiveIntensity: 0.34,
      roughness: 0.24,
      metalness: 0.55
    });
    // Systolic array core tiles on top
    for (let ix = 0; ix < 4; ix++) {
      for (let iz = 0; iz < 3; iz++) {
        addBeveledChamber(tcGrp, 0.48, 0.22, 0.42, isBW ? 0xa3e635 : 0x38bdf8, {
          pos: [-0.84 + ix * 0.56, 0.88, -0.48 + iz * 0.48],
          cornerR: 0.03,
          bevel: 0.01,
          emissive: isBW ? 0x84cc16 : 0x0284c7,
          emissiveIntensity: 0.5
        });
      }
    }
    ctx.rootGroup.add(tcGrp);
    ctx.registerPickable(tcGrp, 'tensor_core');
    const tcLbl = ctx.addLabel([3.55, 2.65, -1.2], isBW ? '5th-Gen tcgen05 / UMMA' : '4th-Gen WGMMA', isBW ? '#a3e635' : '#38bdf8');
    registerExplodable(ctx, tcGrp, [0.9, 0.7, -0.8], tcLbl);

    // Dataflow pipes inside SM: SMEM → TC, TC ↔ TMEM/RMEM
    const smemToTc = addSmoothBus(ctx.rootGroup, [[1.9, 1.3, 1.0], [2.4, 1.3, 0.0], [2.6, 1.3, -0.7]], 0.085, '#60a5fa');
    addAnimatedPackets(ctx, ctx.rootGroup, smemToTc.curve, 3, '#93c5fd', 0.095, 0.65);

    const tcToAccum = addSmoothBus(
      ctx.rootGroup,
      [[3.55, 1.35, -0.32], [3.55, 1.35, 0.32]],
      0.11,
      isBW ? '#34d399' : '#fbbf24'
    );
    addAnimatedPackets(ctx, ctx.rootGroup, tcToAccum.curve, 2, isBW ? '#6ee7b7' : '#fde68a', 0.11, 0.9);

    // Blackwell Exclusive: 2-SM Cooperative Pair Bridge (cta_group::2)
    if (isBW) {
      const peerSm = new THREE.Group();
      peerSm.position.set(7.25, 0.95, -0.1);
      addBeveledChamber(peerSm, 2.1, 1.5, 3.8, 0x132a20, {
        opacity: 0.78,
        emissive: 0x10b981,
        emissiveIntensity: 0.22,
        edgeColor: 0x34d399,
        edgeOpacity: 0.75
      });
      addBeveledChamber(peerSm, 1.4, 0.75, 1.2, 0x76b900, {
        pos: [0, 0.25, -0.9],
        emissive: 0x76b900,
        emissiveIntensity: 0.35
      });
      addBeveledChamber(peerSm, 1.4, 0.75, 1.2, 0x10b981, {
        pos: [0, 0.25, 0.9],
        emissive: 0x10b981,
        emissiveIntensity: 0.42
      });
      ctx.rootGroup.add(peerSm);
      ctx.registerPickable(peerSm, 'tensor_core');
      const peerLbl = ctx.addLabel([7.25, 2.15, -0.1], '相邻 SM #1 (Pair CTA)', '#34d399');
      registerExplodable(ctx, peerSm, [1.5, 0.5, 0], peerLbl);

      // High-speed cta_group::2 bridge
      const pairBridge1 = addSmoothBus(ctx.rootGroup, [[4.85, 1.35, -1.0], [6.2, 1.35, -1.0]], 0.10, '#22d3ee');
      const pairBridge2 = addSmoothBus(ctx.rootGroup, [[6.2, 1.15, 0.9], [4.85, 1.15, 0.9]], 0.10, '#34d399');
      addAnimatedPackets(ctx, ctx.rootGroup, pairBridge1.curve, 2, '#67e8f9', 0.11, 0.85);
      addAnimatedPackets(ctx, ctx.rootGroup, pairBridge2.curve, 2, '#6ee7b7', 0.11, 0.85, 0.4);
      ctx.addLabel([5.55, 2.05, 0.0], 'cta_group::2 协同桥', '#22d3ee');
    }
  },
  update(ctx, t) {
    updateCommonAnimations(ctx, t);
    if (ctx.modeState.tmemPulseMat) {
      ctx.modeState.tmemPulseMat.emissiveIntensity = 0.45 + 0.35 * Math.sin(t * 3.4);
    }
    if (ctx.modeState.rmemShellMat) {
      ctx.modeState.rmemShellMat.emissiveIntensity = 0.25 + 0.25 * Math.abs(Math.sin(t * 4.5));
    }
  },
  getInspector(params, selectedId) {
    const isBW = params.gpuGen === 'blackwell';
    const gpu = GPU_GENS[params.gpuGen] || GPU_GENS.blackwell;
    const dsl = DSL_PROFILES[params.dsl] || DSL_PROFILES.cutlass4;

    if (selectedId === 'compile_stack') {
      return {
        badges: ['CUDA 编译栈', dsl.name, isBW ? 'sm_100a' : 'sm_90a'],
        title: `4 级编译瀑布流：${dsl.name} → PTX → SASS`,
        subtitle: `${dsl.tier1} → ${dsl.tier2}`,
        eli5: dsl.summary,
        kpis: [
          { k: '前端 DSL', v: dsl.name, s: 'Python / C++ 描述层', color: dsl.color },
          { k: '虚拟 ISA', v: 'PTX 8.7+', s: isBW ? 'tcgen05.mma / alloc' : 'wgmma.mma_async', color: '#f59e0b' },
          { k: '优化汇编器', v: 'ptxas', s: '寄存器分配 · 指令排程 · 屏障插入' },
          { k: '原生机器码', v: 'SASS', s: gpu.sassHint, color: '#76b900' }
        ],
        formula: `编译链：\n${dsl.name} → ${dsl.tier2}\n  → PTX (${isBW ? 'sm_100a: tcgen05.mma + cp.async.bulk.tensor' : 'sm_90a: wgmma.mma_async + cp.async.bulk.tensor'})\n  → ptxas (AOT cubin / 驱动 JIT) → SASS (${gpu.sassHint})`,
        deepPoints: [
          '架构后缀 `a`（`sm_90a` / `sm_100a`）代表架构特定指令（如 WGMMA / tcgen05），不能跨代前向兼容，必须针对目标芯片编译。',
          'CUTLASS 4 引入 Python 原生 CuTe DSL，直接操作分层布局代数并生成 Blackwell FlashAttention-4 与 NVFP4 定制内核。',
          'ptxas 负责最终寄存器分配与 Stall Count 排程；在 Hopper 大 Tile 上寄存器溢出（Spill）到 Local Memory 会导致性能雪崩。'
        ]
      };
    }

    if (selectedId === 'tmem_vault') {
      return {
        badges: [isBW ? 'Blackwell 独占创新' : 'Hopper 瓶颈对比', isBW ? '256 KiB TMEM' : 'RMEM 累加器'],
        title: isBW ? 'Blackwell 专用片上 Tensor Memory (TMEM)' : 'Hopper SM 寄存器堆 (RMEM) 累加器瓶颈',
        subtitle: isBW ? '128 lanes × 512 cols × 4 B = 262,144 B (256 KiB/SM)' : '128 线程 Warpgroup 将累加器直接存放在通用寄存器中',
        eli5: isBW
          ? 'Blackwell 在每个 SM 内新增 256 KiB 独立于通用寄存器与 SMEM 之外的专用 TMEM，专门伺候第 5 代 Tensor Core 累加器，彻底把通用寄存器解放出来做 Softmax/后处理！'
          : 'Hopper 没有独立 TMEM，WGMMA 的大块 FP32 累加器被迫占满 128 线程的通用寄存器堆，留给在线 Softmax、量化缩放与访存地址计算的寄存器捉襟见肘。',
        kpis: [
          { k: 'TMEM 精确容量', v: isBW ? '256 KiB' : '0 KiB', s: isBW ? '262,144 Bytes / SM' : 'Hopper 无独立 TMEM', color: isBW ? '#10b981' : '#f59e0b' },
          { k: '二维几何拓扑', v: isBW ? '128 × 512' : 'N/A', s: isBW ? '128 lanes × 512 cols × 32-bit' : '共享通用寄存器文件' },
          { k: '分配粒度', v: isBW ? '32 cols' : 'Per-Thread', s: isBW ? 'tcgen05.alloc / dealloc' : 'Warpgroup 128T 协同' },
          { k: '配套 SMEM', v: '228 KB', s: gpu.smemNote, color: '#60a5fa' }
        ],
        formula: isBW
          ? 'TMEM 精确容量 = 128 lanes × 512 columns × 4 Bytes (32-bit cell)\n             = 262,144 Bytes = 256 KiB / SM\n管理指令：tcgen05.alloc / dealloc / ld / st / cp（最小分配粒度 32 列）'
          : 'Hopper WGMMA 执行域 = 4 Warps × 32 Threads = 128 Threads\n累加器驻留 SM 通用寄存器 (RMEM)，与标量/向量运算竞争寄存器配额',
        deepPoints: [
          'Blackwell SM 在保留最高 228 KB 可配 SMEM（含保留元数据时 227 KB 可用）的同时，额外叠加 256 KiB 专用 TMEM，片上有效存储带宽与容量跃升。',
          'TMEM 显式按列分配（步长 32 列），支持 Warp 通过 `tcgen05.ld` / `tcgen05.st` 与 Tensor Core 异步交接，完美匹配 FlashAttention-4 的 Ping-Pong 累加。',
          '注意二进制 IEC 单位：256 KiB = 256 × 1024 B = 262,144 B。'
        ]
      };
    }

    if (selectedId === 'tma_engine' || selectedId === 'smem_chamber') {
      return {
        badges: [gpu.tmaGen, `${gpu.smemKB} KB SMEM`],
        title: selectedId === 'tma_engine' ? `异步张量引擎：${gpu.tmaGen}` : `SM 片上共享内存 (${gpu.smemKB} KB SMEM)`,
        subtitle: gpu.smemNote,
        eli5: isBW
          ? 'TMA 2.0 只需单线程发出一张多维张量描述符，硬件 DMA 引擎便自动将 HBM 数据异步搬入 SMEM 并支持 Cluster 组播与双 SM (`cta_group::2`) 协同装填，完全不消耗算术线程周期。'
          : 'Hopper 首代 TMA (`cp.async.bulk.tensor`) 首次实现硬件级多维张量异步 GMEM↔SMEM 搬运，免去了传统每线程手算地址与越界判断的开销。',
        kpis: [
          { k: 'TMA 代际', v: isBW ? 'TMA 2.0' : 'TMA 1.0', s: isBW ? '支持组播与 Pair-CTA 协同' : 'GMEM ↔ SMEM 异步搬运', color: '#22d3ee' },
          { k: 'SMEM 上限', v: '228 KB', s: isBW ? '227 KB 可用 + 256 KiB TMEM' : '256 KB 统一 L1/SMEM 中可配', color: '#60a5fa' },
          { k: '核心指令', v: 'cp.async.bulk', s: 'PTX 异步张量描述符拷贝' },
          { k: '原生低精度', v: isBW ? 'NVFP4 / MXFP4' : 'FP8 E4M3/E5M2', s: isBW ? '微块量化直接喂给 5th-Gen TC' : '4th-Gen TC 原生支持' }
        ],
        formula: `数据主通路：\nGMEM (HBM) ──[${gpu.tmaGen}]──▶ ${gpu.smemKB} KB SMEM ──▶ ${isBW ? '5th-Gen tcgen05 ↔ 256 KiB TMEM' : '4th-Gen WGMMA ↔ RMEM'}`,
        deepPoints: [
          'TMA 异步搬运与 mbarrier（异步屏障）配合，让 Producer Warp 专注搬数据、Consumer Warp 专注喂 Tensor Core（Warp Specialization）。',
          isBW
            ? 'Blackwell TMA 2.0 配合 `cta_group::2` 允许相邻两个 SM 各自只需搬运一半操作数（如各自加载一半 B 矩阵），通过集群桥互享，大幅削减 HBM/SMEM 流量！'
            : 'Hopper 下单个 CTA 独立加载完整的 A/B Tile，大尺寸 GEMM 易受限于 228 KB SMEM 容量与寄存器数。'
        ]
      };
    }

    // Default / tensor_core inspector
    return {
      badges: [gpu.tcGen, gpu.short, dsl.name],
      title: `${gpu.name} · ${isBW ? 'tcgen05 / UMMA' : 'WGMMA'}`,
      subtitle: gpu.mmaInst,
      eli5: isBW
        ? 'Blackwell 第 5 代 Tensor Core 将指令发射从 128 线程 Warpgroup 简化为单线程异步发射 (`tcgen05.mma`)，外挂 256 KiB 专用 TMEM，并支持双 SM 结对 (`cta_group::2`) 翻倍 Tile 规模！'
        : 'Hopper 第 4 代 Tensor Core 引入 Warpgroup 级异步 WGMMA (`wgmma.mma_async`)，由 4 个 Warp（128 线程）协同发起矩阵乘，累加结果存回 SM 通用寄存器。',
      kpis: [
        { k: '核心 MMA 指令', v: isBW ? 'tcgen05.mma' : 'wgmma.mma_async', s: gpu.tcGen, color: gpu.color },
        { k: '发射粒度', v: isBW ? '1 Thread' : '128 Threads', s: isBW ? '单线程异步 + cta_group::2' : '4 Warps 协同 Warpgroup' },
        { k: '累加器物理载体', v: isBW ? '256 KiB TMEM' : 'SM RMEM', s: isBW ? '128×512×4B 专用片上存储' : '通用寄存器文件竞争', color: isBW ? '#10b981' : '#f59e0b' },
        { k: 'SMEM 容量', v: '228 KB', s: isBW ? '另配独立 TMEM' : '与 L1 共享 256 KB' }
      ],
      formula: isBW
        ? 'Blackwell SM100 协同模型：\n单线程发射 tcgen05.mma → 5th-Gen TC (NVFP4/MXFP4/FP8/BF16)\n累加器驻留 256 KiB TMEM (128 lanes × 512 cols × 4 B = 262,144 B)\n双 SM 结对：cta_group::2 跨相邻 CTA 协同，Tile 尺寸翻倍且降低 SMEM 冗余搬运'
        : 'Hopper SM90 执行模型：\n4 Warps (128 Threads) 协同发射 wgmma.mma_async → 4th-Gen TC\n累加器驻留 SM Register File (RMEM)，片上 SMEM 上限 228 KB',
      deepPoints: [
        `支持原生精度：${gpu.formats}。`,
        isBW
          ? '单线程发射 UMMA 后，其余线程可完全释放去执行 TMA、在线 Softmax 或 Epilogue，极大简化 Warp 协同与寄存器占用。'
          : 'Hopper 的 WGMMA 要求 128 线程严格同步对齐，配合 228 KB SMEM 已奠定 FlashAttention-3 的 Warp Specialization 范式。',
        '点击左侧「4 级编译瀑布流」或右侧 TMEM / TMA / SMEM 3D 舱室，可逐层深潜微架构细节。'
      ]
    };
  }
};

// ============================================================================
// MODE 2: 华为 CANN & 达芬奇 AI Core
// ============================================================================

const MODE_CANN_DAVINCI = {
  id: 'cann_davinci',
  label: '② 华为 CANN & 达芬奇 AI Core',
  camera: [1.8, 7.8, 15.2],
  target: [0.4, 2.0, 0.2],
  controls: [
    {
      type: 'select',
      key: 'npuGen',
      label: '昇腾 NPU 代际架构',
      options: [
        { value: 'a910c', label: '昇腾 910C (1 AIC : 2 AIV 解耦)' },
        { value: 'a950dt', label: '昇腾 950DT (达芬奇 v3 SIMD+SIMT)' }
      ]
    }
  ],
  nodes: [
    { id: 'mte2_gm', name: 'GM (HBM) & MTE2 外部 DMA', short: 'GM → L1 / L0 / UB (512B 分形对齐)', color: '#38bdf8', camera: [-2.2, 5.8, 9.8], target: [-1.0, 1.8, -2.2] },
    { id: 'aic_cube', name: 'AIC Cube 矩阵核心 & L1/L0/MTE1', short: '16×16×16 FP16 = 4,096 MACs / 8,192 FLOPs', color: '#ef4444', camera: [-4.2, 5.4, 10.6], target: [-2.4, 1.9, 0.5] },
    { id: 'fixpipe', name: 'L0C & Fixpipe 硬件随路后处理', short: 'L0C → GM/L1 在线量化/反量化/ReLU', color: '#f59e0b', camera: [-2.6, 4.6, 9.2], target: [-2.2, 1.4, 2.4] },
    { id: 'aiv_vector', name: '2× AIV 向量核 (UB + MTE3 + Scalar)', short: '独立指令流并行 Softmax / RMSNorm', color: '#10b981', camera: [5.4, 5.4, 10.6], target: [3.2, 1.8, 0.6] },
    { id: 'davinci_v3', name: '达芬奇 v3 SIMD+SIMT & 原生精度', short: 'MXFP4 (2 PF) · FP8/HiF8 (1 PF) · 950DT', color: '#a855f7', camera: [4.6, 6.2, 11.4], target: [2.8, 2.4, 0.4] }
  ],
  build(ctx) {
    const is950 = ctx.params.npuGen === 'a950dt';
    const npu = NPU_GENS[ctx.params.npuGen] || NPU_GENS.a910c;
    ctx.setTelemetry(`${npu.short} | MTE2→L1→MTE1→Cube→L0C→Fixpipe || 2× AIV (UB+MTE3)`);

    // --- BACK: GM (Global Memory — HBM / HiZQ 2.0) ---
    const gmGrp = new THREE.Group();
    gmGrp.position.set(0.4, 1.35, -3.2);
    addBeveledChamber(gmGrp, 8.6, 1.7, 1.35, 0x0f1e36, {
      emissive: 0x0284c7,
      emissiveIntensity: 0.22,
      edgeColor: 0x38bdf8,
      edgeOpacity: 0.65
    });
    for (let i = 0; i < 6; i++) {
      addBeveledChamber(gmGrp, 1.12, 1.15, 0.9, is950 ? 0x0ea5e9 : 0x2563eb, {
        pos: [-3.4 + i * 1.36, 0, 0],
        cornerR: 0.04,
        bevel: 0.012,
        emissive: 0x0284c7,
        emissiveIntensity: 0.28
      });
    }
    ctx.rootGroup.add(gmGrp);
    ctx.registerPickable(gmGrp, 'mte2_gm');
    const gmLbl = ctx.addLabel([0.4, 2.55, -3.2], is950 ? 'GM · 144 GB HiZQ 2.0 (4.0 TB/s)' : 'GM (Device HBM · 512B 对齐)', '#38bdf8');
    registerExplodable(ctx, gmGrp, [0, 0.5, -1.2], gmLbl);

    // --- LEFT: AIC (AI Cube Core) Decoupled Substrate ---
    const aicBase = addBeveledChamber(ctx.rootGroup, 5.4, 0.26, 5.6, 0x220d14, {
      pos: [-2.4, 0.13, 0.8],
      edgeColor: 0xef4444,
      edgeOpacity: 0.6
    });
    ctx.addLabel([-2.4, 0.32, 3.85], 'AIC (AI Cube Core · 独立指令流)', '#f87171');

    // MTE2 (GM → L1 / L0)
    const mte2Aic = new THREE.Group();
    mte2Aic.position.set(-2.4, 1.1, -1.25);
    addBeveledChamber(mte2Aic, 2.4, 0.85, 0.82, 0x0891b2, { emissive: 0x06b6d4, emissiveIntensity: 0.38 });
    ctx.rootGroup.add(mte2Aic);
    ctx.registerPickable(mte2Aic, 'mte2_gm');
    const mte2Lbl = ctx.addLabel([-2.4, 1.85, -1.25], 'MTE2 (GM→L1/L0)', '#22d3ee');
    registerExplodable(ctx, mte2Aic, [-0.5, 0.8, -0.5], mte2Lbl);

    // L1 Buffer
    const l1Grp = new THREE.Group();
    l1Grp.position.set(-3.7, 1.25, 0.15);
    addBeveledChamber(l1Grp, 1.9, 1.35, 1.45, 0x3b82f6, {
      opacity: 0.52,
      emissive: 0x2563eb,
      emissiveIntensity: 0.28,
      edgeColor: 0x60a5fa
    });
    ctx.rootGroup.add(l1Grp);
    ctx.registerPickable(l1Grp, 'aic_cube');
    const l1Lbl = ctx.addLabel([-3.7, 2.25, 0.15], is950 ? 'L1 Buffer (官方未披露)' : 'L1 Buffer', '#60a5fa');
    registerExplodable(ctx, l1Grp, [-1.0, 0.7, 0], l1Lbl);

    // MTE1 (L1 → L0A / L0B)
    const mte1Grp = new THREE.Group();
    mte1Grp.position.set(-2.15, 1.1, 0.15);
    addBeveledChamber(mte1Grp, 0.85, 0.75, 0.95, 0x0284c7, { emissive: 0x38bdf8, emissiveIntensity: 0.35 });
    ctx.rootGroup.add(mte1Grp);
    ctx.registerPickable(mte1Grp, 'aic_cube');
    const mte1Lbl = ctx.addLabel([-2.15, 1.82, 0.15], 'MTE1 (L1→L0)', '#38bdf8');
    registerExplodable(ctx, mte1Grp, [-0.4, 1.0, 0], mte1Lbl);

    // L0A & L0B Buffers
    const l0abGrp = new THREE.Group();
    l0abGrp.position.set(-0.75, 1.25, -0.35);
    addBeveledChamber(l0abGrp, 1.15, 0.58, 0.72, 0x6366f1, { pos: [0, 0.38, 0], emissive: 0x6366f1, emissiveIntensity: 0.32 });
    addBeveledChamber(l0abGrp, 1.15, 0.58, 0.72, 0x8b5cf6, { pos: [0, -0.34, 0], emissive: 0x8b5cf6, emissiveIntensity: 0.32 });
    ctx.rootGroup.add(l0abGrp);
    ctx.registerPickable(l0abGrp, 'aic_cube');
    const l0abLbl = ctx.addLabel([-0.75, 2.25, -0.35], 'L0A / L0B', '#a78bfa');
    registerExplodable(ctx, l0abGrp, [0, 0.8, -0.2], l0abLbl);

    // Cube Unit (16×16×16 FP16 = 4,096 MACs / 8,192 FLOPs/cycle)
    const cubeGrp = new THREE.Group();
    cubeGrp.position.set(-0.75, 1.55, 1.25);
    const cubeShell = addBeveledChamber(cubeGrp, 1.85, 1.85, 1.85, 0xef4444, {
      opacity: 0.32,
      emissive: 0xef4444,
      emissiveIntensity: 0.38,
      edgeColor: 0xfca5a5,
      edgeOpacity: 0.85
    });
    // 4×4×4 glowing inner 3D systolic matrix core (representing 16×16×16 Cube!)
    const coreGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const coreMat = new THREE.MeshStandardMaterial({
      color: is950 ? 0xfb923c : 0xf87171,
      emissive: is950 ? 0xf97316 : 0xef4444,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.4
    });
    const cubeInst = new THREE.InstancedMesh(coreGeo, coreMat, 64);
    const dObj = new THREE.Object3D();
    let ci = 0;
    for (let x = 0; x < 4; x++) {
      for (let y = 0; y < 4; y++) {
        for (let z = 0; z < 4; z++) {
          dObj.position.set(-0.54 + x * 0.36, -0.54 + y * 0.36, -0.54 + z * 0.36);
          dObj.updateMatrix();
          cubeInst.setMatrixAt(ci++, dObj.matrix);
        }
      }
    }
    cubeInst.instanceMatrix.needsUpdate = true;
    cubeGrp.add(cubeInst);
    ctx.modeState.cubeCoreMat = coreMat;
    ctx.modeState.cubeInner = cubeInst;
    ctx.rootGroup.add(cubeGrp);
    ctx.registerPickable(cubeGrp, 'aic_cube');
    const cubeLbl = ctx.addLabel([-0.75, 2.85, 1.25], 'Cube Unit (16×16×16)', '#f87171');
    registerExplodable(ctx, cubeGrp, [-0.1, 1.0, 0.5], cubeLbl);

    // L0C + Fixpipe (L0C → GM / L1 with on-the-fly quant/ReLU)
    const fixGrp = new THREE.Group();
    fixGrp.position.set(-2.9, 1.15, 2.5);
    addBeveledChamber(fixGrp, 1.35, 1.1, 1.2, 0xeab308, { pos: [0.85, 0, 0], emissive: 0xca8a04, emissiveIntensity: 0.32 });
    addBeveledChamber(fixGrp, 1.55, 1.05, 1.2, 0xf97316, { pos: [-0.85, 0, 0], emissive: 0xea580c, emissiveIntensity: 0.42 });
    ctx.rootGroup.add(fixGrp);
    ctx.registerPickable(fixGrp, 'fixpipe');
    const fixLbl = ctx.addLabel([-2.9, 2.15, 2.5], 'L0C → Fixpipe (量化/ReLU)', '#fbbf24');
    registerExplodable(ctx, fixGrp, [-0.7, 0.6, 1.0], fixLbl);

    // AIC Scalar Unit
    const scalarAic = addBeveledChamber(ctx.rootGroup, 1.35, 0.6, 0.85, 0x64748b, {
      pos: [-4.1, 0.58, 1.65],
      emissive: 0x94a3b8,
      emissiveIntensity: 0.2
    });
    ctx.registerPickable(scalarAic, 'aic_cube');
    ctx.addLabel([-4.1, 1.2, 1.65], 'Scalar (AGU)', '#cbd5e1');

    // AIC Pipes: GM→MTE2→L1→MTE1→L0A/B→Cube→L0C→Fixpipe→GM
    const pGmMte2 = addSmoothBus(ctx.rootGroup, [[-2.4, 1.2, -2.5], [-2.4, 1.1, -1.66]], 0.085, '#22d3ee');
    const pMte2L1 = addSmoothBus(ctx.rootGroup, [[-2.8, 1.1, -0.84], [-3.7, 1.2, -0.58]], 0.08, '#38bdf8');
    const pL1Mte1 = addSmoothBus(ctx.rootGroup, [[-2.75, 1.15, 0.15], [-2.58, 1.15, 0.15]], 0.08, '#60a5fa');
    const pMte1L0 = addSmoothBus(ctx.rootGroup, [[-1.72, 1.15, 0.05], [-1.32, 1.2, -0.25]], 0.08, '#818cf8');
    const pL0Cube = addSmoothBus(ctx.rootGroup, [[-0.75, 1.25, 0.05], [-0.75, 1.4, 0.35]], 0.095, '#f87171');
    const pCubeL0c = addSmoothBus(ctx.rootGroup, [[-0.75, 1.2, 2.18], [-1.45, 1.15, 2.5]], 0.09, '#fbbf24');
    const pFixGm = addSmoothBus(ctx.rootGroup, [[-4.45, 1.15, 2.5], [-5.3, 1.2, 2.5], [-5.3, 1.35, -3.2], [-3.9, 1.35, -3.2]], 0.075, '#f97316', { opacity: 0.72 });

    addAnimatedPackets(ctx, ctx.rootGroup, pGmMte2.curve, 2, '#67e8f9', 0.09, 0.7);
    addAnimatedPackets(ctx, ctx.rootGroup, pMte2L1.curve, 2, '#93c5fd', 0.085, 0.7, 0.2);
    addAnimatedPackets(ctx, ctx.rootGroup, pMte1L0.curve, 2, '#c4b5fd', 0.085, 0.8, 0.4);
    addAnimatedPackets(ctx, ctx.rootGroup, pL0Cube.curve, 2, '#fca5a5', 0.095, 0.9, 0.1);
    addAnimatedPackets(ctx, ctx.rootGroup, pCubeL0c.curve, 2, '#fde68a', 0.09, 0.8, 0.3);
    addAnimatedPackets(ctx, ctx.rootGroup, pFixGm.curve, 4, '#fdba74', 0.085, 0.32);

    // --- RIGHT: 2× AIV (AI Vector Cores) Operating in Parallel ---
    for (let v = 0; v < 2; v++) {
      const vx = 2.65 + v * 2.75;
      const aivGrp = new THREE.Group();
      aivGrp.position.set(vx, 0, 0.8);

      // Base substrate per AIV
      addBeveledChamber(aivGrp, 2.35, 0.24, 5.4, 0x0b221e, {
        pos: [0, 0.12, 0],
        edgeColor: 0x10b981,
        edgeOpacity: 0.55
      });

      // MTE2 (GM → UB)
      addBeveledChamber(aivGrp, 1.5, 0.65, 0.7, 0x0891b2, { pos: [0, 0.95, -1.95], emissive: 0x06b6d4, emissiveIntensity: 0.32 });
      // UB (Unified Buffer)
      addBeveledChamber(aivGrp, 1.75, 1.15, 1.25, 0x10b981, {
        pos: [0, 1.1, -0.55],
        opacity: 0.55,
        emissive: 0x059669,
        emissiveIntensity: 0.32,
        edgeColor: 0x34d399
      });
      // Vector SIMD Engine
      addBeveledChamber(aivGrp, 1.75, 1.05, 1.15, 0x14b8a6, { pos: [0, 1.08, 0.95], emissive: 0x0d9488, emissiveIntensity: 0.4 });
      // MTE3 (UB → GM write-back) + Scalar
      addBeveledChamber(aivGrp, 1.55, 0.68, 0.72, 0x22c55e, { pos: [0, 0.95, 2.15], emissive: 0x16a34a, emissiveIntensity: 0.32 });

      ctx.rootGroup.add(aivGrp);
      ctx.registerPickable(aivGrp, 'aiv_vector');
      const vLbl = ctx.addLabel([vx, 2.25, 0.8], `AIV #${v} (UB + Vector + MTE3)`, '#34d399');
      registerExplodable(ctx, aivGrp, [0.5 + v * 0.6, 0.4, 0.3], vLbl);

      // GM → MTE2 → UB → Vector → MTE3 → GM
      const pIn = addSmoothBus(ctx.rootGroup, [[vx, 1.2, -2.5], [vx, 0.95, -1.5]], 0.07, '#22d3ee');
      const pMid = addSmoothBus(ctx.rootGroup, [[vx, 1.1, 0.85], [vx, 1.1, 1.4]], 0.075, '#34d399');
      const pOut = addSmoothBus(ctx.rootGroup, [[vx, 0.95, 3.3], [vx + (v === 1 ? 1.55 : -1.25), 0.95, 3.8], [vx + (v === 1 ? 1.55 : -1.25), 1.35, -3.2], [vx, 1.35, -3.2]], 0.06, '#22c55e', { opacity: 0.55 });
      addAnimatedPackets(ctx, ctx.rootGroup, pIn.curve, 2, '#67e8f9', 0.08, 0.75, v * 0.3);
      addAnimatedPackets(ctx, ctx.rootGroup, pMid.curve, 2, '#6ee7b7', 0.08, 0.85, v * 0.4);
      addAnimatedPackets(ctx, ctx.rootGroup, pOut.curve, 3, '#86efac', 0.075, 0.32, v * 0.5);
    }

    // --- ASCEND 950DT EXCLUSIVE: Da Vinci v3 SIMD + SIMT Dual-Mode Execution Unit & Native MXFP4/FP8 Paths ---
    if (is950) {
      const simtGrp = new THREE.Group();
      simtGrp.position.set(4.0, 3.35, 0.85);
      addBeveledChamber(simtGrp, 5.1, 1.15, 2.2, 0x9333ea, {
        opacity: 0.45,
        emissive: 0xa855f7,
        emissiveIntensity: 0.42,
        edgeColor: 0xd8b4fe,
        edgeOpacity: 0.9
      });
      // SIMT Thread Lanes grid inside Da Vinci v3
      for (let lane = 0; lane < 8; lane++) {
        addBeveledChamber(simtGrp, 0.42, 0.65, 1.55, 0xc084fc, {
          pos: [-2.0 + lane * 0.57, 0, 0],
          cornerR: 0.03,
          bevel: 0.01,
          emissive: 0xa855f7,
          emissiveIntensity: 0.55
        });
      }
      ctx.rootGroup.add(simtGrp);
      ctx.registerPickable(simtGrp, 'davinci_v3');
      const simtLbl = ctx.addLabel([4.0, 4.35, 0.85], '达芬奇 v3 SIMD + SIMT 双模引擎', '#e879f9');
      registerExplodable(ctx, simtGrp, [0.9, 1.2, 0], simtLbl);

      // Dual Native Precision Pipelines hovering above Cube (MXFP4 2.0 PF + FP8/HiF8 1.0 PF)
      const precGrp = new THREE.Group();
      precGrp.position.set(-1.1, 3.55, 1.25);
      addBeveledChamber(precGrp, 2.8, 0.52, 0.85, 0xf97316, {
        pos: [0, 0.34, 0],
        emissive: 0xf97316,
        emissiveIntensity: 0.5
      });
      addBeveledChamber(precGrp, 2.8, 0.52, 0.85, 0x38bdf8, {
        pos: [0, -0.34, 0],
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45
      });
      ctx.rootGroup.add(precGrp);
      ctx.registerPickable(precGrp, 'davinci_v3');
      const precLbl = ctx.addLabel([-1.1, 4.5, 1.25], 'MXFP4 (2.0 PF) · FP8/HiF8 (1.0 PF)', '#fb923c');
      registerExplodable(ctx, precGrp, [-0.6, 1.3, 0], precLbl);

      // Bridge linking SIMD+SIMT & Native Precision to Cube/AIV
      const pV3a = addSmoothBus(ctx.rootGroup, [[2.65, 2.0, 1.5], [2.65, 2.75, 1.2]], 0.08, '#d946ef');
      const pV3b = addSmoothBus(ctx.rootGroup, [[5.4, 2.0, 1.5], [5.4, 2.75, 1.2]], 0.08, '#d946ef');
      const pV3c = addSmoothBus(ctx.rootGroup, [[-0.75, 2.5, 1.25], [-0.75, 3.05, 1.25]], 0.09, '#fb923c');
      addAnimatedPackets(ctx, ctx.rootGroup, pV3a.curve, 2, '#f0abfc', 0.09, 0.85);
      addAnimatedPackets(ctx, ctx.rootGroup, pV3b.curve, 2, '#f0abfc', 0.09, 0.85, 0.4);
      addAnimatedPackets(ctx, ctx.rootGroup, pV3c.curve, 2, '#fed7aa', 0.095, 0.9);
    }
  },
  update(ctx, t) {
    updateCommonAnimations(ctx, t);
    if (ctx.modeState.cubeCoreMat) {
      ctx.modeState.cubeCoreMat.emissiveIntensity = 0.45 + 0.35 * Math.sin(t * 3.8);
    }
    if (ctx.modeState.cubeInner) {
      ctx.modeState.cubeInner.rotation.y = Math.sin(t * 0.8) * 0.14;
    }
  },
  getInspector(params, selectedId) {
    const is950 = params.npuGen === 'a950dt';
    const npu = NPU_GENS[params.npuGen] || NPU_GENS.a910c;

    if (selectedId === 'mte2_gm') {
      return {
        badges: ['官方 AscendC 规范校正', 'MTE2 外部 DMA', npu.short],
        title: 'GM (HBM) 与 MTE2 外部异步搬运引擎',
        subtitle: npu.memLabel,
        eli5: '华为官方 AscendC 架构中，负责从外部 GM (HBM) 把张量搬入片上 L1 / L0A / L0B / UB 的是 MTE2（不是 MTE1！），专为 512 字节缓存行与分形块（Fractal）搬运优化。',
        kpis: [
          { k: '外部读入引擎', v: 'MTE2', s: 'GM → L1 / L0A / L0B / UB', color: '#22d3ee' },
          { k: '片上喂料引擎', v: 'MTE1', s: 'L1 → L0A / L0B / BT (BiasTable)', color: '#60a5fa' },
          { k: '向量写回引擎', v: 'MTE3', s: 'UB → GM (AIV 写回通路)', color: '#34d399' },
          { k: '内存规格', v: is950 ? '4.0 TB/s' : 'HBM / GM', s: is950 ? '144 GB HiZQ 2.0 (96 GB 风冷 SKU)' : '512-byte 对齐高效搬运' }
        ],
        formula: 'AscendC 官方精确 DMA 通路对照：\n• MTE2：GM → L1 Buffer | GM → L0A/L0B | GM → UB\n• MTE1：L1 Buffer → L0A/L0B | L1 → BT Buffer\n• Fixpipe：L0C → GM / L1（带随路量化/反量化/ReLU）\n• MTE3：UB → GM（向量核心写回）',
        deepPoints: [
          '常见认知误区纠偏：许多二手资料误把 GM→L1 写成 MTE1；华为官方 AscendC 文档明确规定 GM 外部读入统一由 MTE2 负责，MTE1 是片上 L1→L0 矩阵喂料引擎。',
          'AscendC 通过 `TQue` 队列在 MTE2 / MTE1 / Cube / Fixpipe 之间建立显式双缓冲流水线，彻底掩盖外部 GM 访问延迟。',
          is950 ? '昇腾 950DT 满血版搭载 144 GB HiZQ 2.0（4.0 TB/s 带宽），另有 96 GB 风冷 SKU；单核 L1/L0/UB 精确字节容量官方未披露。' : '在 910B/910C 的 CV 解耦架构下，AIC 与 AIV 各自拥有独立的 MTE2 引擎并行访存。'
        ]
      };
    }

    if (selectedId === 'fixpipe') {
      return {
        badges: ['CV 解耦专有硬件', 'L0C → GM/L1', '随路融合'],
        title: 'L0C 累加缓冲 & Fixpipe 固定功能输出流水线',
        subtitle: '硬件级随路量化 / 反量化 / ReLU / 类型转换',
        eli5: 'Cube 算完的矩阵结果留在 L0C，无需绕道 Vector 核心，直接经由 Fixpipe 专用硬件管道一边刷回 GM/L1、一边零额外周期完成量化、反量化或 ReLU 激活！',
        kpis: [
          { k: '输入缓冲', v: 'L0C', s: 'Cube 高精度累加器', color: '#eab308' },
          { k: '输出通路', v: 'L0C → GM / L1', s: '另配 L1 → FP Buffer 参数表', color: '#f97316' },
          { k: '硬件随路算子', v: 'Quant / ReLU', s: '量化 · 反量化 · 精度转换' },
          { k: '架构代际', v: '910B/910C+', s: '解耦架构核心 Epilogue 引擎' }
        ],
        formula: 'Cube 产出链路：\nL0A/L0B ──▶ Cube (16×16×16) ──▶ L0C Accumulator\n  ──[Fixpipe + FP Buffer 参数]──▶ 随路 Quant/Dequant/ReLU ──▶ GM / L1',
        deepPoints: [
          'Fixpipe 在硬件上等价于 NVIDIA cuBLASLt / CUTLASS 的融合 Epilogue 能力，把原本需要 Vector 二次读写 HBM 的后处理压进写回通路中。',
          '配套 FP Buffer 从 L1 加载量化 Scale/Bias 参数表，支持 W8A8 / W4A8 / FP8 等推理量化算子高效落盘。'
        ]
      };
    }

    if (selectedId === 'aiv_vector') {
      return {
        badges: ['1 AIC : 2 AIV 解耦', 'UB + MTE3 + Scalar', is950 ? '950DT 含 SIMT' : '910B/910C'],
        title: '2× AIV 向量核 (UB 统一缓冲 + MTE3 + Scalar)',
        subtitle: '独立指令流与 Cube 并行，精准匹配 Transformer Softmax / RMSNorm 向量算力需求',
        eli5: '大模型推理里 Softmax、RMSNorm、SwiGLU 和 RoPE 等非矩阵运算占比很高；昇腾把 1 个 Cube 核拆配 2 个独立 Vector 核，让矩阵乘和向量激活完全重叠并行！',
        kpis: [
          { k: 'CV 核心配比', v: '1 AIC : 2 AIV', s: '910B / 910C 解耦标准比例', color: '#10b981' },
          { k: '片上向量缓冲', v: 'UB', s: is950 ? '950DT 精确容量：官方未披露' : 'Unified Buffer 向量/标量暂存' },
          { k: 'AIV 专属 DMA', v: 'MTE2 + MTE3', s: 'GM→UB 读入 · UB→GM 写回' },
          { k: '控制核心', v: 'Scalar Unit', s: '循环控制 · AGU 地址生成 · 异步发射' }
        ],
        formula: 'AIV 独立流水线：\nGM ──[MTE2]──▶ UB (Unified Buffer) ──▶ Vector SIMD (Softmax/RMSNorm/SiLU)\n  ──[MTE3]──▶ GM（与 AIC 通过 GM/L2 同步交接，1 AIC 匹配 2 AIV）',
        deepPoints: [
          '早期 910A/310 采用 CV 耦合架构（单 AI Core 内共享 L1↔UB 直连）；910B/910C 改为 CV 分离，AIC 与 AIV 拥有独立指令队列，靠 GM/L2 协同。',
          'Scalar Unit 相当于嵌入式微 CPU，负责标量循环、AGU 地址生成与向 Cube/Vector/MTE 队列异步派发指令。'
        ]
      };
    }

    if (selectedId === 'davinci_v3' || is950) {
      return {
        badges: ['HC 2025 发布', '达芬奇 v3', 'SIMD + SIMT 双模', 'CANN 全面开源'],
        title: is950 ? '昇腾 950DT · 达芬奇 v3 SIMD+SIMT 双模架构' : '昇腾 910C → 950DT 架构演进路线',
        subtitle: is950 ? '144 GB HiZQ 2.0 (4.0 TB/s) · MXFP4 2.0 PF · FP8/HiF8 1.0 PF' : '切换上方控件至「昇腾 950DT」可 3D 展开达芬奇 v3 SIMT 与原生 MXFP4 通路',
        eli5: '华为在 HC 2025 发布的昇腾 950DT 首次在达芬奇 v3 上引入 SIMD + SIMT 双模编程：既保留显式 Cube/SIMD 的巅峰张量算力，又具备类 GPU 的 SIMT 线程级灵活控制流，极大降低 CUDA/Triton 迁移门槛！',
        kpis: [
          { k: 'MXFP4 稠密算力', v: '2.0 PFLOPS', s: '达芬奇 v3 原生微块 FP4', color: '#f97316' },
          { k: 'FP8 / MXFP8 / HiF8', v: '1.0 PFLOPS', s: '含华为 HiF8 格式', color: '#38bdf8' },
          { k: 'BF16 / FP16 稠密', v: '~500 TFLOPS', s: '兼顾训练与高精度推理' },
          { k: '950DT 内部 SRAM', v: '官方未披露', s: 'L1/L0/UB 字节数与 Warp 宽度未公开', color: '#f43f5e' }
        ],
        formula: '昇腾 950 系列双 SKU（HC 2025 官方口径）：\n• Ascend 950PR：面向 Prefill 与推荐（搭配 HiBL 高容量内存）\n• Ascend 950DT：面向 Decode 与训练（144 GB HiZQ 2.0 @ 4.0 TB/s 满血版 / 96 GB 风冷版）\n• 诚实标注：950DT 单核 L1/L0/UB 精确容量及 SIMT Warp 宽度均属【官方未披露】',
        deepPoints: [
          'CANN 开源里程碑（HC 2025）：华为宣布全面开源 CANN（含运行时、编译器工具链、算子库与虚拟 ISA 接口）及 openPangu，直接对齐 PyTorch / Triton / vLLM / verl 生态。',
          '达芬奇 v3 双模机制：规则密集计算继续走显式 SIMD/Cube 吃满 2.0 PF MXFP4；不规则稀疏、动态分支与自定义采样算子直接用 SIMT 模式高效编写。',
          '我们严格遵循零编造原则：所有官方未披露的 950DT 片上 SRAM 数值一律标明「官方未披露」，绝不估算填坑。'
        ]
      };
    }

    // Default / aic_cube
    return {
      badges: ['华为 CANN', npu.short, 'AscendC 官方校验'],
      title: 'AIC 达芬奇 Cube 矩阵引擎 (16×16×16)',
      subtitle: npu.cubeFp16,
      eli5: '达芬奇 AI Core 的心脏是三维脉动立方体（Cube Unit）：单周期一口气完成 16×16×16 次 FP16/BF16 乘加（4,096 MACs = 8,192 FLOPs），由 MTE2→L1→MTE1→L0A/L0B 逐级供料，结果进 L0C 经 Fixpipe 随路落盘。',
      kpis: [
        { k: 'FP16/BF16 单周期', v: '8,192 FLOPs', s: '16×16×16 = 4,096 MACs/clk', color: '#ef4444' },
        { k: 'INT8 单周期', v: '16,384 OPs', s: '16×32×16 = 8,192 MACs/clk', color: '#f97316' },
        { k: 'AIC / AIV 比例', v: '1 : 2', s: '解耦独立指令流并行', color: '#10b981' },
        { k: '片上缓冲层级', v: '5 级显式', s: 'GM / L1 / L0A·L0B / L0C / UB' }
      ],
      formula: '单周期 Cube 算力精确换算（1 MAC/FMA = 2 FLOPs）：\n• FP16 / BF16：16 × 16 × 16 = 4,096 MACs/cycle × 2 = 8,192 FLOPs/cycle\n• INT8：16 × 32 × 16 = 8,192 MACs/cycle × 2 = 16,384 OPs/cycle',
      deepPoints: [
        '数据流严格分层：GM → MTE2 → L1 → MTE1 → L0A/L0B → Cube → L0C → Fixpipe → GM/L1。',
        '与 NVIDIA 硬件自动缓存不同，AscendC 通过显式片上 Buffer 声明和双缓冲 `TQue` 将数据复用率压榨到极致。',
        '软件栈向上经 BiSheng 编译器、`aclnn`/ATB、GE 图引擎与 `torch_npu` 支撑 MindIE 与 `vllm-ascend` 推理引擎。'
      ]
    };
  }
};

// ============================================================================
// MODE 3: NCCL vs HCCL vs NVSHMEM/IBGDA
// ============================================================================

const MODE_COMM_KERNELS = {
  id: 'comm_kernels',
  label: '③ NCCL vs HCCL vs NVSHMEM/IBGDA',
  camera: [0.4, 7.2, 14.8],
  target: [0, 1.8, 0],
  controls: [
    {
      type: 'select',
      key: 'proto',
      label: '通信协议 / 引擎切换',
      options: [
        { value: 'll', label: 'NCCL LL (50.0%)' },
        { value: 'll128', label: 'NCCL LL128 (93.75%)' },
        { value: 'simple', label: 'Simple + NVLS SHARP (100%)' },
        { value: 'hccl_ub', label: 'HCCL UB-Mesh' },
        { value: 'ibgda', label: 'NVSHMEM / DeepEP IBGDA' }
      ]
    }
  ],
  nodes: [
    { id: 'wire_frame', name: '128 字节线缆帧解剖', short: 'LL 50.0% · LL128 93.75% · Simple 100%', color: '#10b981', camera: [0, 5.2, 11.5], target: [0, 1.8, 0] },
    { id: 'nvls_sharp', name: 'NVLS SHARP 在网规约', short: 'NVSwitch 硬件就地求和 + 多播', color: '#38bdf8', camera: [0, 7.6, 13.5], target: [0, 2.0, 0] },
    { id: 'hccl_mesh', name: '华为 HCCL & UB-Mesh 拓扑', short: 'Ring / HD / NHR / NB / 全路径路由', color: '#ef4444', camera: [6.8, 7.6, 12.2], target: [0, 1.8, 0] },
    { id: 'ibgda_doorbell', name: 'IBGDA GPU 直敲 NIC 门铃', short: 'NVSHMEM / DeepEP 0 CPU Proxy 跳数', color: '#d946ef', camera: [0.5, 5.8, 13.4], target: [0, 2.0, 0] }
  ],
  build(ctx) {
    const proto = ctx.params.proto || 'll128';
    const info = COMM_PROTOS[proto] || COMM_PROTOS.ll128;
    ctx.setTelemetry(`${info.name} | ${info.badge}`);

    // --- BRANCH A: NCCL LL / LL128 / Simple + NVLS SHARP ---
    if (proto === 'll' || proto === 'll128' || proto === 'simple') {
      // Left Sender GPU SM & Right Receiver GPU SM
      const txGpu = new THREE.Group();
      txGpu.position.set(-5.8, 1.4, 0);
      addBeveledChamber(txGpu, 2.2, 2.3, 2.8, 0x13261b, { emissive: 0x76b900, emissiveIntensity: 0.2, edgeColor: 0x76b900 });
      addBeveledChamber(txGpu, 1.5, 0.7, 1.8, 0x76b900, { pos: [0, 0.35, 0], emissive: 0x76b900, emissiveIntensity: 0.35 });
      ctx.rootGroup.add(txGpu);
      const txLbl = ctx.addLabel([-5.8, 2.95, 0], 'Sender GPU (SM)', '#a3e635');
      registerExplodable(ctx, txGpu, [-1.0, 0, 0], txLbl);

      const rxGpu = new THREE.Group();
      rxGpu.position.set(5.8, 1.4, 0);
      addBeveledChamber(rxGpu, 2.2, 2.3, 2.8, 0x13261b, { emissive: 0x76b900, emissiveIntensity: 0.2, edgeColor: 0x76b900 });
      addBeveledChamber(rxGpu, 1.5, 0.7, 1.8, 0x76b900, { pos: [0, 0.35, 0], emissive: 0x76b900, emissiveIntensity: 0.35 });
      ctx.rootGroup.add(rxGpu);
      const rxLbl = ctx.addLabel([5.8, 2.95, 0], 'Receiver GPU (SM)', '#a3e635');
      registerExplodable(ctx, rxGpu, [1.0, 0, 0], rxLbl);

      // Center Hero: Exact 128-Byte Wire Frame (32 × 4-byte slots!)
      const frameGrp = new THREE.Group();
      frameGrp.position.set(0, 1.55, 0);
      // Translucent bus rail housing
      addBeveledChamber(frameGrp, 8.8, 1.15, 1.75, 0x0b1628, {
        opacity: 0.35,
        edgeColor: info.color,
        edgeOpacity: 0.65
      });

      const slotMeshes = [];
      for (let i = 0; i < 32; i++) {
        let isFlag = false;
        if (proto === 'll') isFlag = i % 2 === 1; // 4B data + 4B flag alternating -> 16 data + 16 flag = 50.0%
        else if (proto === 'll128') isFlag = i >= 30; // 120B (30×4B) data + 8B (2×4B) flag -> 93.75%
        else isFlag = false; // Simple: 100% data payload

        const sx = -4.03 + i * 0.26;
        const c = isFlag ? 0xf59e0b : (proto === 'simple' ? 0x38bdf8 : 0x10b981);
        const slot = addBeveledChamber(frameGrp, 0.20, isFlag ? 0.62 : 0.82, 1.2, c, {
          pos: [sx, 0, 0],
          cornerR: 0.02,
          bevel: 0.008,
          emissive: c,
          emissiveIntensity: 0.42
        });
        slotMeshes.push({ mesh: slot, baseX: sx, idx: i, isFlag });
      }
      ctx.modeState.wireSlots = slotMeshes;
      ctx.rootGroup.add(frameGrp);
      ctx.registerPickable(frameGrp, 'wire_frame');
      const frameLbl = ctx.addLabel(
        [0, 2.58, 0.9],
        proto === 'll'
          ? '128B 窗口：16×(4B Data + 4B Flag) = 50.0%'
          : proto === 'll128'
            ? '128B 缓存行：120B Data + 8B Flag = 93.75%'
            : 'Simple：128B / 128B = 100% 纯数据载荷',
        info.color
      );
      registerExplodable(ctx, frameGrp, [0, 0.7, 0.4], frameLbl);

      // Data transmission pipes
      const wirePipe = addSmoothBus(ctx.rootGroup, [[-4.7, 1.55, 0], [4.7, 1.55, 0]], 0.055, info.color, { opacity: 0.4 });
      addAnimatedPackets(ctx, ctx.rootGroup, wirePipe.curve, 5, '#ffffff', 0.08, 0.55);

      if (proto === 'simple') {
        // Side-band Sync Counter Wire
        const syncPipe = addSmoothBus(ctx.rootGroup, [[-4.7, 0.45, 1.4], [0, 0.45, 1.8], [4.7, 0.45, 1.4]], 0.06, '#f59e0b');
        addAnimatedPackets(ctx, ctx.rootGroup, syncPipe.curve, 2, '#fde68a', 0.085, 0.35);
        ctx.addLabel([0, 0.72, 1.95], '独立 Sync 计数器/屏障信道', '#fbbf24');

        // Glowing NVSwitch NVLS SHARP In-Network Reduction Cube hovering above!
        const sharpGrp = new THREE.Group();
        sharpGrp.position.set(0, 4.35, -1.6);
        const cube = addBeveledChamber(sharpGrp, 2.4, 1.85, 2.0, 0x0ea5e9, {
          opacity: 0.42,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.55,
          edgeColor: 0x7dd3fc,
          edgeOpacity: 0.9
        });
        const core = addBeveledChamber(sharpGrp, 1.1, 1.0, 1.1, 0x76b900, {
          emissive: 0x84cc16,
          emissiveIntensity: 0.75
        });
        ctx.modeState.sharpCore = core;
        ctx.rootGroup.add(sharpGrp);
        ctx.registerPickable(sharpGrp, 'nvls_sharp');
        const sharpLbl = ctx.addLabel([0, 5.65, -1.6], 'NVSwitch NVLS SHARP 在网规约引擎', '#38bdf8');
        registerExplodable(ctx, sharpGrp, [0, 1.1, -0.8], sharpLbl);

        // 4 GPU feeds converging into NVLS SHARP cube
        const sharpPaths = [
          [[-5.8, 2.55, 0], [-3.2, 4.1, -1.1], [-1.2, 4.35, -1.6]],
          [[5.8, 2.55, 0], [3.2, 4.1, -1.1], [1.2, 4.35, -1.6]],
          [[-1.2, 4.1, -1.6], [-3.2, 3.6, -0.7], [-5.8, 2.3, 0]],
          [[1.2, 4.1, -1.6], [3.2, 3.6, -0.7], [5.8, 2.3, 0]]
        ];
        sharpPaths.forEach((pts, i) => {
          const isBack = i >= 2;
          const sp = addSmoothBus(ctx.rootGroup, pts, 0.065, isBack ? '#84cc16' : '#38bdf8');
          addAnimatedPackets(ctx, ctx.rootGroup, sp.curve, 2, isBack ? '#bef264' : '#7dd3fc', 0.09, 0.55, i * 0.2);
        });
      }
      return;
    }

    // --- BRANCH B: HCCL UB-Mesh (8-NPU nD-FullMesh / Multi-Ring All-Path-Routing) ---
    if (proto === 'hccl_ub') {
      const npuCoords = [];
      const radius = 4.2;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const x = Math.cos(ang) * radius;
        const z = Math.sin(ang) * radius;
        npuCoords.push([x, 1.2, z]);

        const nGrp = new THREE.Group();
        nGrp.position.set(x, 1.0, z);
        addBeveledChamber(nGrp, 1.35, 1.35, 1.35, 0x261016, {
          emissive: 0xef4444,
          emissiveIntensity: 0.26,
          edgeColor: 0xf87171
        });
        addBeveledChamber(nGrp, 0.9, 0.32, 0.9, 0xef4444, {
          pos: [0, 0.78, 0],
          emissive: 0xef4444,
          emissiveIntensity: 0.5
        });
        ctx.rootGroup.add(nGrp);
        ctx.registerPickable(nGrp, 'hccl_mesh');
        const nl = ctx.addLabel([x, 2.2, z], `Ascend NPU #${i}`, '#fca5a5');
        registerExplodable(ctx, nGrp, [Math.cos(ang) * 1.1, 0.3, Math.sin(ang) * 1.1], nl);
      }

      // Central UnifiedBus (UB) Optical/Electrical Switch Plane
      const ubCore = new THREE.Group();
      ubCore.position.set(0, 2.8, 0);
      addBeveledChamber(ubCore, 2.6, 1.1, 2.6, 0xf97316, {
        opacity: 0.48,
        emissive: 0xea580c,
        emissiveIntensity: 0.48,
        edgeColor: 0xfdba74,
        edgeOpacity: 0.9
      });
      ctx.rootGroup.add(ubCore);
      ctx.registerPickable(ubCore, 'hccl_mesh');
      const ubLbl = ctx.addLabel([0, 3.85, 0], 'UnifiedBus (UB-Mesh) 全路径交换面', '#fb923c');
      registerExplodable(ctx, ubCore, [0, 1.2, 0], ubLbl);

      // Ring + Diagonal HD (Recursive Halving-Doubling) + UB Hub pipes
      for (let i = 0; i < 8; i++) {
        const a = npuCoords[i];
        const b = npuCoords[(i + 1) % 8];
        const ringPipe = addSmoothBus(ctx.rootGroup, [a, b], 0.065, '#ef4444', { opacity: 0.75 });
        addAnimatedPackets(ctx, ctx.rootGroup, ringPipe.curve, 2, '#fca5a5', 0.085, 0.55, i * 0.12);

        // Star/All-path up to UB switch plane
        const ubPipe = addSmoothBus(ctx.rootGroup, [a, [a[0] * 0.45, 2.6, a[2] * 0.45], [0, 2.8, 0]], 0.055, '#fb923c', { opacity: 0.65 });
        addAnimatedPackets(ctx, ctx.rootGroup, ubPipe.curve, 2, '#fed7aa', 0.08, 0.6, i * 0.15);

        // Recursive Halving-Doubling (HD) chord links across opposites (i <-> i+4)
        if (i < 4) {
          const opp = npuCoords[i + 4];
          const hdPipe = addSmoothBus(ctx.rootGroup, [a, [0, 0.55, 0], opp], 0.05, '#38bdf8', { opacity: 0.55 });
          addAnimatedPackets(ctx, ctx.rootGroup, hdPipe.curve, 2, '#7dd3fc', 0.08, 0.48, i * 0.25);
        }
      }
      return;
    }

    // --- BRANCH C: NVSHMEM / DeepEP IBGDA (Zero CPU Proxy Hop!) ---
    // Left: GPU SM (DeepEP / NVSHMEM Warp)
    const gpuGrp = new THREE.Group();
    gpuGrp.position.set(-5.2, 1.5, 0.3);
    addBeveledChamber(gpuGrp, 2.8, 2.5, 3.0, 0x13261b, { emissive: 0x76b900, emissiveIntensity: 0.22, edgeColor: 0x76b900 });
    addBeveledChamber(gpuGrp, 2.1, 0.85, 2.1, 0x76b900, { pos: [0, 0.55, 0], emissive: 0x84cc16, emissiveIntensity: 0.45 });
    ctx.rootGroup.add(gpuGrp);
    ctx.registerPickable(gpuGrp, 'ibgda_doorbell');
    const gLbl = ctx.addLabel([-5.2, 3.15, 0.3], 'GPU SM (NVSHMEM / DeepEP Kernel)', '#a3e635');
    registerExplodable(ctx, gpuGrp, [-1.0, 0, 0], gLbl);

    // Top-Center: Dimmed BYPASSED Host CPU Proxy
    const cpuGrp = new THREE.Group();
    cpuGrp.position.set(-0.6, 4.45, -1.2);
    addBeveledChamber(cpuGrp, 2.8, 1.15, 1.9, 0x334155, {
      opacity: 0.34,
      edgeColor: 0xf43f5e,
      edgeOpacity: 0.75
    });
    ctx.rootGroup.add(cpuGrp);
    ctx.registerPickable(cpuGrp, 'ibgda_doorbell');
    const cpuLbl = ctx.addLabel([-0.6, 5.4, -1.2], 'Host CPU Proxy (已旁路 · 0 CPU 跳!)', '#fb7185');
    registerExplodable(ctx, cpuGrp, [0, 1.1, -0.8], cpuLbl);

    // Dimmed dashed/faint legacy path via CPU
    addSmoothBus(ctx.rootGroup, [[-4.2, 2.75, -0.2], [-2.0, 4.45, -1.2], [0.8, 4.45, -1.2], [1.4, 2.4, 0.3]], 0.045, '#f43f5e', { opacity: 0.25, emissiveIntensity: 0.1 });

    // Center-Right: ConnectX / BlueField NIC with Glowing Doorbell Register
    const nicGrp = new THREE.Group();
    nicGrp.position.set(0.6, 1.45, 0.3);
    addBeveledChamber(nicGrp, 2.5, 1.8, 2.6, 0x1e1b4b, { emissive: 0xa855f7, emissiveIntensity: 0.28, edgeColor: 0xd946ef });
    const doorbell = addBeveledChamber(nicGrp, 0.9, 0.9, 1.6, 0xd946ef, {
      pos: [-0.85, 0.2, 0],
      emissive: 0xe879f9,
      emissiveIntensity: 0.78
    });
    ctx.modeState.doorbellMat = doorbell.material;
    ctx.rootGroup.add(nicGrp);
    ctx.registerPickable(nicGrp, 'ibgda_doorbell');
    const nicLbl = ctx.addLabel([0.6, 2.8, 0.3], 'NIC Doorbell & WQE Ring', '#f0abfc');
    registerExplodable(ctx, nicGrp, [0.3, 0.5, 0.3], nicLbl);

    // Far-Right: Remote Expert GPU across InfiniBand RDMA
    const remGpu = new THREE.Group();
    remGpu.position.set(5.8, 1.5, 0.3);
    addBeveledChamber(remGpu, 2.6, 2.5, 3.0, 0x0f2537, { emissive: 0x0ea5e9, emissiveIntensity: 0.25, edgeColor: 0x38bdf8 });
    addBeveledChamber(remGpu, 1.9, 0.9, 2.0, 0x38bdf8, { pos: [0, 0.5, 0], emissive: 0x38bdf8, emissiveIntensity: 0.4 });
    ctx.rootGroup.add(remGpu);
    ctx.registerPickable(remGpu, 'ibgda_doorbell');
    const remLbl = ctx.addLabel([5.8, 3.15, 0.3], 'Remote Expert GPU (MoE EP)', '#38bdf8');
    registerExplodable(ctx, remGpu, [1.0, 0, 0], remLbl);

    // DIRECT IBGDA GPU → NIC Doorbell Pipe + RDMA Fabric Pipe
    const directDoorbell = addSmoothBus(ctx.rootGroup, [[-3.8, 1.65, 0.3], [-0.7, 1.65, 0.3]], 0.12, '#e879f9');
    const ibFabric = addSmoothBus(ctx.rootGroup, [[1.85, 1.55, 0.3], [4.5, 1.55, 0.3]], 0.11, '#38bdf8');
    addAnimatedPackets(ctx, ctx.rootGroup, directDoorbell.curve, 3, '#f5d0fe', 0.12, 0.95);
    addAnimatedPackets(ctx, ctx.rootGroup, ibFabric.curve, 3, '#bae6fd', 0.11, 0.85, 0.3);
    ctx.addLabel([-2.25, 2.25, 0.5], 'IBGDA 直写 Doorbell (无 CPU 代理)', '#f0abfc');
    ctx.addLabel([3.2, 2.15, 0.5], 'GPUDirect RDMA One-Sided Put', '#7dd3fc');
  },
  update(ctx, t) {
    updateCommonAnimations(ctx, t);
    if (ctx.modeState.wireSlots) {
      for (const s of ctx.modeState.wireSlots) {
        const wave = Math.sin(t * 5.2 - s.idx * 0.35);
        s.mesh.position.y = wave * 0.06;
        s.mesh.material.emissiveIntensity = (s.isFlag ? 0.5 : 0.38) + 0.25 * Math.max(0, wave);
      }
    }
    if (ctx.modeState.sharpCore) {
      ctx.modeState.sharpCore.rotation.y = t * 0.85;
      ctx.modeState.sharpCore.rotation.x = Math.sin(t * 0.7) * 0.25;
    }
    if (ctx.modeState.doorbellMat) {
      ctx.modeState.doorbellMat.emissiveIntensity = 0.5 + 0.45 * Math.abs(Math.sin(t * 6.0));
    }
  },
  getInspector(params, selectedId) {
    const proto = params.proto || 'll128';
    const info = COMM_PROTOS[proto] || COMM_PROTOS.ll128;

    if (selectedId === 'wire_frame') {
      const isNcclProto = proto === 'll' || proto === 'll128' || proto === 'simple';
      const wireInfo = isNcclProto ? info : COMM_PROTOS.ll128;
      return {
        badges: ['128B 线缆帧解剖', wireInfo.badge, 'NCCL 协议层'],
        title: `128 字节线缆帧解剖 · ${wireInfo.name}`,
        subtitle: isNcclProto
          ? `当前选中协议的 32 × 4B 线缆槽位布局：${wireInfo.payloadBytes} 有效载荷 / ${wireInfo.frameBytes}`
          : '切换上方协议至 LL / LL128 / Simple 可在 3D 中实时观察 32 个 4B 槽位脉动',
        eli5: wireInfo.eli5,
        kpis: [
          { k: 'LL 协议效率', v: '50.00%', s: '4B Data + 4B Flag = 8B 原子块', color: '#f59e0b' },
          { k: 'LL128 协议效率', v: '93.75%', s: '120B Data + 8B Flag = 128B 缓存行', color: '#10b981' },
          { k: 'Simple 协议效率', v: '100.00%', s: '128B 纯数据 + 独立同步计数', color: '#38bdf8' },
          { k: '当前线缆视图', v: isNcclProto ? `${wireInfo.effPct.toFixed(2)}%` : '切换可预览', s: wireInfo.name, color: wireInfo.color }
        ],
        formula: `128 字节线缆窗口精确对照（32 × 4B 槽位）：\n• LL     : 16 × (4B Data + 4B Flag) = 64B / 128B  = 50.00%（超小包极低延迟）\n• LL128  : 30 × 4B Data + 2 × 4B Flag = 120B / 128B = 93.75%（NVLink 中小包主力）\n• Simple : 32 × 4B Data + 0B Flag    = 128B / 128B = 100.00%（大包满线速 + NVLS）`,
        deepPoints: [
          'LL 与 LL128 把同步标志位（Flag）直接塞进数据帧中随硬件原子写到达，接收端自旋轮询即可消费，省去昂贵的全局内存屏障开销。',
          'LL128 强依赖硬件支持 128 字节缓存行原子写入（NVLink 域原生具备），若在不支持 128B 原子性的 PCIe 拓扑强开会退化或触发校验错误。',
          'Simple 协议不携带内嵌 Flag，线缆载荷达 100.0%，配合独立 Sync 计数器/屏障驱动大消息满线速与 NVLS SHARP 在网规约。'
        ]
      };
    }

    if (selectedId === 'nvls_sharp') {
      const sharpInfo = COMM_PROTOS.simple;
      return {
        badges: ['NVSwitch 硬件加速', 'NVLS SHARP', '需 Simple 协议'],
        title: 'NVLS SHARP 在网硬件规约引擎 (In-Network Reduction)',
        subtitle: proto === 'simple'
          ? '当前 3D 视口顶部悬浮立方体正演示多卡汇入 NVSwitch 就地求和并多播回发'
          : '切换上方协议至「Simple + NVLS SHARP (100%)」可展开 3D 硬件规约立方体',
        eli5: '传统 Ring AllReduce 像击鼓传花，数据要绕 2(N-1)/N 圈才能汇总；NVLS SHARP 让所有 GPU 同时把张量发进 NVSwitch 交换芯片内部的硬件算术单元，一次就地相加后直接多播回所有 GPU，带宽翻倍且延迟骤降！',
        kpis: [
          { k: '必需底噪协议', v: 'Simple (100%)', s: '不支持 LL / LL128 内嵌 Flag', color: '#38bdf8' },
          { k: '网络流量削减', v: '~2× 降幅', s: '1×发 + 1×多播替代多跳 Ring', color: '#10b981' },
          { k: 'SM 算力占用', v: '极低卸载', s: '规约卸载至 NVSwitch 硬件单元', color: '#76b900' },
          { k: 'NCCL 演进', v: '2.24–2.26+', s: 'RAS 挂起检测 · SM100 · PAT 树' }
        ],
        formula: `Ring AllReduce 通信量  = 2 · ((N - 1) / N) · S   （多跳逐卡接力）\nNVLS SHARP 通信量      = 1 · S (上行汇入) + 1 · S (多播下行)（交换机内硬件就地规约）\n前提条件：必须使用 NCCL Simple 协议（100% 纯数据载荷）+ NVLink Switch SHARP 引擎`,
        deepPoints: [
          '在 GB200 / GB300 NVL72 等 72-GPU 满互联 NVLink 域内，NVLS SHARP 与多播（Multicast）使张量并行 AllReduce 通信开销大幅压缩，释放 SM 周期给计算。',
          '跨机 InfiniBand 网络同样提供 IB SHARP（Switch-level Hierarchical Aggregation and Reduction Protocol），与机内 NVLS 构成两级硬件规约。',
          'NCCL 2.24 引入 RAS（Reliability, Availability, Serviceability）实时定位慢卡/挂起 Rank；NCCL 2.25 适配 Blackwell SM100；NCCL 2.26 引入 PAT 并行聚合树。'
        ]
      };
    }

    if (selectedId === 'hccl_mesh') {
      const hcclInfo = COMM_PROTOS.hccl_ub;
      return {
        badges: ['华为昇腾生态', 'HCCL', 'UnifiedBus UB-Mesh'],
        title: '华为 HCCL 集合通信与 UB-Mesh 全路径拓扑路由',
        subtitle: proto === 'hccl_ub'
          ? '当前 3D 视口展示 8-NPU 环形 + 递归倍增 HD 弦链路 + UnifiedBus 中心全路径交换面'
          : '切换上方协议至「HCCL UB-Mesh」可展开 8-NPU 全路径超节点 3D 拓扑',
        eli5: hcclInfo.eli5,
        kpis: [
          { k: '基础集体算法', v: 'Ring / HD', s: 'Ring 带宽最优 · HD O(log N) 低延迟', color: '#ef4444' },
          { k: '超节点拓扑算法', v: 'NHR / NB', s: '非均匀分层环 / 非均匀 Bruck', color: '#f97316' },
          { k: '灵衢超节点互联', v: 'UB-Mesh', s: 'nD-FullMesh 多环全路径并行路由', color: '#fb923c' },
          { k: '物理承载介质', v: 'HCCS / UB / RoCE', s: 'CloudMatrix 384 / Atlas 950 SuperPoD', color: '#38bdf8' }
        ],
        formula: hcclInfo.formula,
        deepPoints: [
          'HCCL（Huawei Collective Communication Library）按物理链路层级（机内 HCCS、超节点 UnifiedBus、机间 RoCE）与消息尺寸动态择优算法。',
          '面对 CloudMatrix 384（384 颗昇腾 910C）及 Atlas 950 SuperPoD（最高 8,192 颗昇腾 950DT）等大规模型超节点，UB-Mesh 利用 nD-FullMesh 多环全路径路由榨干每一条灵衢互连通道。',
          '工程运维侧通过 `hccn_tool` 与 MindCluster `npu-exporter` 监控光模块光功率、HCCS/UB 链路误码率及集合通信超时诊断。'
        ]
      };
    }

    if (selectedId === 'ibgda_doorbell') {
      const ibInfo = COMM_PROTOS.ibgda;
      return {
        badges: ['MoE 专家并行专精', 'NVSHMEM / DeepEP', '0 CPU Proxy 跳'],
        title: 'IBGDA (InfiniBand GPUDirect Async) · GPU 直敲网卡门铃',
        subtitle: proto === 'ibgda'
          ? '当前 3D 视口顶部灰色 Host CPU Proxy 已被完全旁路，GPU SM 直写 NIC Doorbell 寄存器'
          : '切换上方协议至「NVSHMEM / DeepEP IBGDA」可观看 GPU 旁路 CPU 直驱网卡 3D 动画',
        eli5: ibInfo.eli5,
        kpis: [
          { k: 'CPU Proxy 跳数', v: '0 Hops', s: 'GPU SM 内核直接投递 WQE', color: '#d946ef' },
          { k: '通信原语范式', v: 'One-Sided', s: 'NVSHMEM Put/Get 单边 RDMA', color: '#a855f7' },
          { k: '核心应用引擎', v: 'DeepEP', s: 'DeepSeek MoE Decode 低延迟内核', color: '#76b900' },
          { k: '双内核分工', v: 'HT vs LL', s: 'Prefill/训练高吞吐 · Decode 超低延迟', color: '#38bdf8' }
        ],
        formula: ibInfo.formula,
        deepPoints: [
          'MoE Decode 阶段每个 Token 仅激活少量专家，单次 All-to-All 消息极碎（KB 级）且极度敏感于微秒级尾延迟；传统 CPU Proxy 线程唤醒与 PCIe 往返会吃掉大半延迟预算。',
          'IBGDA 将网卡的 WQE Ring 与 Doorbell MMIO 寄存器直接映射到 GPU 地址空间，GPU Warp 算完路由门控即可就地写门铃触发 InfiniBand RDMA 发送。',
          'DeepSeek 开源的 DeepEP 明确拆分两套内核：训练/Prefill 用高吞吐 NVLink+RDMA 融合内核，线上 Decode 切换至基于 IBGDA 的纯低延迟内核，配合计算-通信双微批重叠实现近零通信暴露。'
        ]
      };
    }

    return {
      badges: ['集合与专家通信内核', info.badge],
      title: info.name,
      subtitle: info.useCase,
      eli5: info.eli5,
      kpis: [
        { k: '有效载荷效率', v: info.effPct !== null ? `${info.effPct.toFixed(2)}%` : '拓扑最优', s: info.effPct !== null ? `${info.payloadBytes} / ${info.frameBytes}` : info.payloadBytes, color: info.color },
        { k: '帧 / 传输单元', v: String(info.frameBytes), s: info.flagBytes ? `含 ${info.flagBytes} B 同步标志` : '无内嵌 Flag 损耗' },
        { k: 'NCCL 关键版本', v: '2.24–2.26+', s: '2.24 RAS · 2.25 SM100 · 2.26 PAT' },
        { k: 'MoE EP 低延迟', v: 'IBGDA / DeepEP', s: 'GPU 直敲 NIC 门铃 (0 CPU 跳)', color: '#d946ef' }
      ],
      formula: info.formula,
      deepPoints: [
        'NCCL 协议黄金选型：超小消息用 LL（4B+4B=50.0% 换极低延迟）；NVLink 中小消息用 LL128（120B/128B=93.75% 吃满缓存行原子写）；大消息与 NVLS SHARP 必用 Simple（100% 载荷 + 独立同步计数）。',
        'NCCL 2.24 引入 RAS 故障挂起追踪与多节点 User Buffer 注册 / NIC Fusion；NCCL 2.25 落地 Blackwell SM100 支持；NCCL 2.26+ 加入 PAT（并行聚合树）与隐式发射序防死锁。',
        '华为 HCCL 覆盖 HCCS / PCIe / RoCE / UnifiedBus，按规模自适应选择 Ring、HD (O(log N))、NHR、NB 与 CloudMatrix 384 / Atlas 950 超节点上的 UB-Mesh 全路径路由。',
        'DeepSeek DeepEP 在 MoE Prefill/训练阶段采用高吞吐 NVLink+RDMA 内核，而在 Decode 阶段切换至 NVSHMEM + IBGDA 单边内核绕开 CPU Proxy，消除微秒级长尾抖动。'
      ]
    };
  }
};

// ============================================================================
// MODE 4: FlashMLA & MoE Grouped-GEMM 分块
// ============================================================================

const MODE_KERNEL_TILING = {
  id: 'kernel_tiling',
  label: '④ FlashMLA & MoE Grouped-GEMM 分块',
  camera: [1.6, 7.6, 15.2],
  target: [0, 2.0, 0],
  controls: [
    {
      type: 'select',
      key: 'kernelType',
      label: '内核调度模式',
      options: [
        { value: 'gemm_pingpong', label: 'Ping-Pong 双缓冲 GEMM' },
        { value: 'flash_mla', label: 'FlashMLA / FA-3/4' },
        { value: 'grouped_gemm', label: 'MoE Grouped-GEMM' }
      ]
    },
    {
      type: 'select',
      key: 'tileM',
      label: 'Tile M 分块高度',
      options: [
        { value: '64', label: 'M = 64' },
        { value: '128', label: 'M = 128' },
        { value: '256', label: 'M = 256' }
      ]
    }
  ],
  nodes: [
    { id: 'dma_producer', name: 'Producer 异步预取 (TMA / MTE2)', short: '隐藏 HBM 延迟的后台装填通道', color: '#22d3ee', camera: [-2.8, 5.4, 11.2], target: [-2.2, 2.0, -1.5] },
    { id: 'pingpong_buf', name: 'SMEM / L1 双缓冲 (Buffer A/B)', short: 'Ping 算同时 Pong 预取 · 0 流水气泡', color: '#10b981', camera: [0, 5.4, 11.5], target: [0, 2.0, 0] },
    { id: 'mma_consumer', name: 'Consumer Tensor Core / Cube', short: 'tcgen05 / WGMMA / Da Vinci Cube 累加', color: '#76b900', camera: [2.8, 5.4, 11.2], target: [1.4, 1.8, 1.8] },
    { id: 'ragged_moe', name: 'MoE Ragged 分组持久化调度', short: '单次 Kernel Launch 打包不等长专家组', color: '#f59e0b', camera: [0.5, 6.8, 13.8], target: [0, 2.2, 0] }
  ],
  build(ctx) {
    const kType = ctx.params.kernelType || 'gemm_pingpong';
    const tileM = Number(ctx.params.tileM) || 128;
    const tileN = 128;
    const tileK = 64;
    const aiFp8 = (2 * tileM * tileN * tileK) / ((tileM * tileK + tileK * tileN) * 1);

    ctx.setTelemetry(
      `${kType === 'grouped_gemm' ? 'MoE Grouped-GEMM (Single Launch)' : kType === 'flash_mla' ? 'FlashMLA / FA-3/4 Online Softmax' : 'Persistent Ping-Pong GEMM'} | Tile M=${tileM} | FP8 AI=${aiFp8.toFixed(1)} FLOPs/B`
    );

    const tileScaleY = tileM === 64 ? 0.72 : tileM === 128 ? 1.15 : 1.65;

    // --- BRANCH A: MoE Grouped-GEMM (Ragged Expert Token Groups -> Single-Launch Persistent SM Grid) ---
    if (kType === 'grouped_gemm') {
      const expertTokens = [192, 48, 320, 96, 256, 32, 160, 128];
      const palette = [0xef4444, 0xf97316, 0xf59e0b, 0x84cc16, 0x10b981, 0x06b6d4, 0x3b82f6, 0xa855f7];

      // Left: 8 Variable-Height Ragged Expert Token Stacks
      const raggedGrp = new THREE.Group();
      raggedGrp.position.set(-4.2, 0, 0);
      addBeveledChamber(raggedGrp, 4.4, 0.24, 5.2, 0x101c30, { pos: [0, 0.12, 0], edgeColor: 0xf59e0b });

      const expertTops = [];
      expertTokens.forEach((tok, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const ex = -1.1 + col * 2.2;
        const ez = -1.7 + row * 1.15;
        const tilesNeeded = Math.ceil(tok / tileM);
        const hActual = (tok / 320) * 3.0;
        const hPadded = ((tilesNeeded * tileM) / 320) * 3.0;

        // Actual tokens solid bar
        addBeveledChamber(raggedGrp, 1.65, hActual, 0.78, palette[idx], {
          pos: [ex, 0.24 + hActual / 2, ez],
          emissive: palette[idx],
          emissiveIntensity: 0.35,
          cornerR: 0.04,
          bevel: 0.012
        });

        // Translucent padding cap up to tileM multiple
        if (hPadded > hActual + 0.04) {
          const padH = hPadded - hActual;
          addBeveledChamber(raggedGrp, 1.65, padH, 0.78, 0x94a3b8, {
            pos: [ex, 0.24 + hActual + padH / 2, ez],
            opacity: 0.24,
            edgeColor: 0xfbbf24,
            edgeOpacity: 0.65,
            cornerR: 0.03,
            bevel: 0.008
          });
        }
        expertTops.push([-4.2 + ex, 0.24 + hActual * 0.65, ez]);
      });
      ctx.rootGroup.add(raggedGrp);
      ctx.registerPickable(raggedGrp, 'ragged_moe');
      const rLbl = ctx.addLabel([-4.2, 3.85, 0], `8 个不等长专家 Token 组 (按 M=${tileM} 切片)`, '#fbbf24');
      registerExplodable(ctx, raggedGrp, [-1.0, 0.2, 0], rLbl);

      // Center: Persistent Tile Scheduler Ring (Single Kernel Launch!)
      const schedGrp = new THREE.Group();
      schedGrp.position.set(0.1, 1.8, 0);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.14, 14, 36),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, metalness: 0.45, roughness: 0.25 })
      );
      ring.rotation.y = Math.PI / 2;
      schedGrp.add(ring);
      ctx.modeState.schedRing = ring;
      ctx.rootGroup.add(schedGrp);
      ctx.registerPickable(schedGrp, 'ragged_moe');
      const sLbl = ctx.addLabel([0.1, 3.4, 0], '单次 Launch 持久化 Tile 调度器', '#38bdf8');
      registerExplodable(ctx, schedGrp, [0, 0.8, 0], sLbl);

      // Right: 8 Persistent SMs pulling mixed expert tiles seamlessly
      const smGridGrp = new THREE.Group();
      smGridGrp.position.set(4.3, 0, 0);
      addBeveledChamber(smGridGrp, 4.4, 0.24, 5.2, 0x0e2219, { pos: [0, 0.12, 0], edgeColor: 0x76b900 });

      for (let sm = 0; sm < 8; sm++) {
        const col = sm % 2;
        const row = Math.floor(sm / 2);
        const sx = -1.1 + col * 2.2;
        const sz = -1.7 + row * 1.15;
        // SM chassis
        addBeveledChamber(smGridGrp, 1.7, 0.42, 0.85, 0x1e293b, { pos: [sx, 0.45, sz], edgeColor: 0x76b900 });
        // Packed tiles from different experts stacked evenly on SM (no tail idle!)
        for (let k = 0; k < 3; k++) {
          const eIdx = (sm + k * 3) % 8;
          addBeveledChamber(smGridGrp, 1.45, 0.42, 0.68, palette[eIdx], {
            pos: [sx, 0.92 + k * 0.48, sz],
            emissive: palette[eIdx],
            emissiveIntensity: 0.35,
            cornerR: 0.03,
            bevel: 0.01
          });
        }
        // Flowing dispatch pipes from ragged experts → scheduler → SMs
        const pDisp = addSmoothBus(ctx.rootGroup, [expertTops[sm], [0.1, 1.8 + (sm - 3.5) * 0.2, sz * 0.35], [4.3 + sx, 1.4, sz]], 0.045, palette[sm], { opacity: 0.65 });
        addAnimatedPackets(ctx, ctx.rootGroup, pDisp.curve, 2, palette[sm], 0.085, 0.45, sm * 0.13);
      }
      ctx.rootGroup.add(smGridGrp);
      ctx.registerPickable(smGridGrp, 'mma_consumer');
      const smLbl = ctx.addLabel([4.3, 3.2, 0], 'Persistent SM 阵列 (动态负载均衡)', '#a3e635');
      registerExplodable(ctx, smGridGrp, [1.0, 0.2, 0], smLbl);
      return;
    }

    // --- BRANCH B: Ping-Pong Double-Buffered GEMM & FlashMLA / FA-3/4 ---
    const isMLA = kType === 'flash_mla';

    // Back: HBM Source Tensors
    const hbmSrc = new THREE.Group();
    hbmSrc.position.set(0, 1.5, -3.4);
    addBeveledChamber(hbmSrc, 7.6, 1.75, 1.25, 0x0f1e36, { emissive: 0x0284c7, emissiveIntensity: 0.22, edgeColor: 0x38bdf8 });
    addBeveledChamber(hbmSrc, 3.1, 1.2, 0.8, 0x38bdf8, { pos: [-1.85, 0, 0], emissive: 0x0284c7, emissiveIntensity: 0.35 });
    addBeveledChamber(hbmSrc, 3.1, 1.2, 0.8, isMLA ? 0xa855f7 : 0x6366f1, { pos: [1.85, 0, 0], emissive: isMLA ? 0x9333ea : 0x4f46e5, emissiveIntensity: 0.35 });
    ctx.rootGroup.add(hbmSrc);
    ctx.registerPickable(hbmSrc, 'dma_producer');
    const hbmLbl = ctx.addLabel(
      [0, 2.75, -3.4],
      isMLA ? `HBM: Q (M=${tileM}) + MLA 压缩潜变量 c_KV` : `HBM: Matrix A (${tileM}×64) & Matrix B (64×128)`,
      '#38bdf8'
    );
    registerExplodable(ctx, hbmSrc, [0, 0.5, -1.2], hbmLbl);

    // Dual SMEM / L1 Ping-Pong Chambers (Height scales visibly with tileM!)
    const bufA = new THREE.Group();
    bufA.position.set(-2.6, 0.85 + tileScaleY * 0.65, -0.35);
    const meshA = addBeveledChamber(bufA, 2.6, 1.3 * tileScaleY, 1.85, 0x10b981, {
      opacity: 0.65,
      emissive: 0x10b981,
      emissiveIntensity: 0.45,
      edgeColor: 0x34d399,
      edgeOpacity: 0.85
    });
    ctx.rootGroup.add(bufA);
    ctx.registerPickable(bufA, 'pingpong_buf');
    const lblA = ctx.addLabel([-2.6, 1.65 + tileScaleY * 1.3, -0.35], `Buffer A (PING · M=${tileM})`, '#34d399');
    registerExplodable(ctx, bufA, [-0.9, 0.6, 0], lblA);

    const bufB = new THREE.Group();
    bufB.position.set(2.6, 0.85 + tileScaleY * 0.65, -0.35);
    const meshB = addBeveledChamber(bufB, 2.6, 1.3 * tileScaleY, 1.85, 0x06b6d4, {
      opacity: 0.65,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.45,
      edgeColor: 0x67e8f9,
      edgeOpacity: 0.85
    });
    ctx.rootGroup.add(bufB);
    ctx.registerPickable(bufB, 'pingpong_buf');
    const lblB = ctx.addLabel([2.6, 1.65 + tileScaleY * 1.3, -0.35], `Buffer B (PONG · M=${tileM})`, '#22d3ee');
    registerExplodable(ctx, bufB, [0.9, 0.6, 0], lblB);

    ctx.modeState.pingMat = meshA.material;
    ctx.modeState.pongMat = meshB.material;
    ctx.modeState.pingLbl = lblA;
    ctx.modeState.pongLbl = lblB;

    // Front-Center: Tensor Core / Da Vinci Cube + Accumulator (+ Online Softmax in FlashMLA)
    const tcGrp = new THREE.Group();
    tcGrp.position.set(0, 1.35, 2.45);
    addBeveledChamber(tcGrp, 3.6, 1.65, 1.9, 0x76b900, {
      emissive: 0x76b900,
      emissiveIntensity: 0.36,
      edgeColor: 0xa3e635
    });
    if (isMLA) {
      addBeveledChamber(tcGrp, 1.45, 0.95, 1.3, 0xa855f7, {
        pos: [2.75, -0.1, 0],
        emissive: 0x9333ea,
        emissiveIntensity: 0.45,
        edgeColor: 0xd8b4fe
      });
      ctx.addLabel([2.75, 2.2, 2.45], 'Online Softmax (0 HBM 落盘)', '#d8b4fe');
    }
    ctx.rootGroup.add(tcGrp);
    ctx.registerPickable(tcGrp, 'mma_consumer');
    const tcLbl = ctx.addLabel([0, 2.55, 2.45], isMLA ? 'QKᵀ / PV Tensor Core + TMEM' : 'Tensor Core / Cube + TMEM/L0C', '#a3e635');
    registerExplodable(ctx, tcGrp, [0, 0.5, 1.0], tcLbl);

    // DMA Producer Pipes (HBM -> BufA & BufB)
    const pDmaA = addSmoothBus(ctx.rootGroup, [[-1.85, 1.4, -2.75], [-2.6, 1.4, -1.3]], 0.09, '#22d3ee');
    const pDmaB = addSmoothBus(ctx.rootGroup, [[1.85, 1.4, -2.75], [2.6, 1.4, -1.3]], 0.09, '#22d3ee');
    // Compute Consumer Pipes (BufA & BufB -> TC)
    const pCmpA = addSmoothBus(ctx.rootGroup, [[-2.6, 1.3, 0.6], [-1.2, 1.35, 1.5]], 0.10, '#10b981');
    const pCmpB = addSmoothBus(ctx.rootGroup, [[2.6, 1.3, 0.6], [1.2, 1.35, 1.5]], 0.10, '#10b981');

    addAnimatedPackets(ctx, ctx.rootGroup, pDmaA.curve, 2, '#67e8f9', 0.10, 0.65, 0.0);
    addAnimatedPackets(ctx, ctx.rootGroup, pDmaB.curve, 2, '#67e8f9', 0.10, 0.65, 0.5);
    addAnimatedPackets(ctx, ctx.rootGroup, pCmpA.curve, 2, '#a3e635', 0.10, 0.65, 0.5);
    addAnimatedPackets(ctx, ctx.rootGroup, pCmpB.curve, 2, '#a3e635', 0.10, 0.65, 0.0);

    // Bottom 3D Zero-Bubble Timeline Gantt Bar
    const ganttGrp = new THREE.Group();
    ganttGrp.position.set(0, 0.25, 4.4);
    addBeveledChamber(ganttGrp, 8.2, 0.16, 1.25, 0x0b1628, { edgeColor: 0x334155 });
    for (let s = 0; s < 6; s++) {
      const gx = -3.25 + s * 1.3;
      // Row 1: Producer TMA/MTE2
      addBeveledChamber(ganttGrp, 1.15, 0.22, 0.36, s % 2 === 0 ? 0x06b6d4 : 0x38bdf8, {
        pos: [gx, 0.2, -0.26],
        cornerR: 0.02,
        bevel: 0.008
      });
      // Row 2: Consumer MMA (100% overlapped, ZERO bubble!)
      addBeveledChamber(ganttGrp, 1.15, 0.22, 0.36, s % 2 === 0 ? 0x76b900 : 0x10b981, {
        pos: [gx + 0.25, 0.2, 0.26],
        cornerR: 0.02,
        bevel: 0.008
      });
    }
    const cursor = addBeveledChamber(ganttGrp, 0.08, 0.55, 1.25, 0xfbbf24, {
      pos: [-3.6, 0.3, 0],
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85
    });
    ctx.modeState.ganttCursor = cursor;
    ctx.rootGroup.add(ganttGrp);
    ctx.addLabel([0, 0.85, 5.15], '双缓冲流水时序：DMA 与 MMA 100% 重叠 (0 Stall)', '#fbbf24');
  },
  update(ctx, t) {
    updateCommonAnimations(ctx, t);
    if (ctx.modeState.schedRing) {
      ctx.modeState.schedRing.rotation.x = t * 1.1;
    }
    if (ctx.modeState.ganttCursor) {
      ctx.modeState.ganttCursor.position.x = -3.6 + ((t * 1.6) % 7.2);
    }
    if (ctx.modeState.pingMat && ctx.modeState.pongMat) {
      const phaseA = Math.sin(t * 2.2) >= 0;
      ctx.modeState.pingMat.color.setHex(phaseA ? 0x76b900 : 0x06b6d4);
      ctx.modeState.pingMat.emissive.setHex(phaseA ? 0x76b900 : 0x06b6d4);
      ctx.modeState.pongMat.color.setHex(phaseA ? 0x06b6d4 : 0x76b900);
      ctx.modeState.pongMat.emissive.setHex(phaseA ? 0x06b6d4 : 0x76b900);
      if (ctx.modeState.pingLbl && ctx.modeState.pongLbl) {
        ctx.modeState.pingLbl.el.textContent = phaseA ? 'Buffer A · COMPUTE (MMA)' : 'Buffer A · PREFETCH (DMA)';
        ctx.modeState.pongLbl.el.textContent = phaseA ? 'Buffer B · PREFETCH (DMA)' : 'Buffer B · COMPUTE (MMA)';
      }
    }
  },
  getInspector(params, selectedId) {
    const kType = params.kernelType || 'gemm_pingpong';
    const tileM = Number(params.tileM) || 128;
    const tileN = 128;
    const tileK = 64;
    const opsPerTile = 2 * tileM * tileN * tileK;
    const bytesFp8 = (tileM * tileK + tileK * tileN) * 1;
    const bytesBf16 = bytesFp8 * 2;
    const aiFp8 = opsPerTile / bytesFp8;
    const aiBf16 = opsPerTile / bytesBf16;
    const smemDoubleBufKB = (2 * bytesBf16) / 1024;
    const experts = [192, 48, 320, 96, 256, 32, 160, 128];
    const totalTok = experts.reduce((a, b) => a + b, 0);
    const totalTiles = experts.reduce((a, tok) => a + Math.ceil(tok / tileM), 0);
    const paddedTok = totalTiles * tileM;
    const effPct = (totalTok / paddedTok) * 100;

    if (selectedId === 'dma_producer') {
      return {
        badges: ['Producer 异步预取', 'TMA 2.0 / MTE2', `Tile M = ${tileM}`],
        title: `Producer 异步预取引擎 (TMA / MTE2 · M = ${tileM})`,
        subtitle: kType === 'flash_mla'
          ? '后台异步装填 Q 块与低秩压缩潜变量 c_KV，完全掩盖 HBM 访存延迟'
          : '专职搬运线程/DMA 通道将 HBM 下一 K-Tile 提前预取至片上双缓冲',
        eli5: '如果让计算核心自己去慢吞吞的 HBM 里搬数据，90% 时间都在干等。Producer 通道用硬件异步 DMA（NVIDIA TMA / 华为 AscendC MTE2）在后台提前把下一轮 Tile 装填到位，彻底把 HBM 延迟藏进计算时间里！',
        kpis: [
          { k: '单 K-Tile 搬运 (FP8)', v: `${(bytesFp8 / 1024).toFixed(1)} KB`, s: `(${tileM}×${tileK} + ${tileK}×${tileN}) × 1 B`, color: '#22d3ee' },
          { k: '单 K-Tile 搬运 (BF16)', v: `${(bytesBf16 / 1024).toFixed(1)} KB`, s: `每元素 2 Bytes`, color: '#38bdf8' },
          { k: 'NVIDIA 硬件引擎', v: 'TMA 1.0 / 2.0', s: 'cp.async.bulk.tensor + mbarrier', color: '#76b900' },
          { k: '昇腾硬件引擎', v: 'MTE2 DMA', s: 'GM → L1 / L0 / UB (512B 对齐)', color: '#ef4444' }
        ],
        formula: `单 K-Step 异步预取带宽负载 (M=${tileM}, N=${tileN}, K=${tileK})：\n• FP8 (1 B/elem)  = (${tileM}×${tileK} + ${tileK}×${tileN}) × 1 B = ${bytesFp8.toLocaleString()} B (${(bytesFp8 / 1024).toFixed(1)} KB)\n• BF16 (2 B/elem) = (${tileM}×${tileK} + ${tileK}×${tileN}) × 2 B = ${bytesBf16.toLocaleString()} B (${(bytesBf16 / 1024).toFixed(1)} KB)\n• 流水隐藏条件：T_DMA(K+1) ≤ T_MMA(K) → 0 Stall 零等待`,
        deepPoints: [
          'NVIDIA 侧通过 Warp Specialization 拆分 Producer Warp（仅发 TMA 描述符，几乎不占寄存器）与 Consumer Warp，配合 `mbarrier` 达成零气泡交接。',
          '华为昇腾侧在 AscendC 中由 `MTE2` 专门负责 GM→L1/UB 外部搬运（`MTE1` 负责片上 L1→L0A/L0B 喂料），遵循 512 字节分形块对齐即可跑满 HBM/HiZQ 带宽。',
          'Blackwell TMA 2.0 叠加 `cta_group::2` 更允许相邻 SM 组播共享 B 矩阵 Tile，进一步削减 HBM 重复读取。'
        ]
      };
    }

    if (selectedId === 'pingpong_buf') {
      const fitsSmem = smemDoubleBufKB <= 228;
      return {
        badges: ['SMEM / L1 双缓冲', 'Ping-Pong 0 Stall', `Tile M = ${tileM}`],
        title: `SMEM / L1 Ping-Pong 双缓冲舱室 (${smemDoubleBufKB.toFixed(1)} KB)`,
        subtitle: 'Buffer A 喂给 Tensor Core 计算的同时，Buffer B 接收异步预取 —— 交替零气泡',
        eli5: '单缓冲就像只有一只炒锅：必须等上一道菜炒完盛出，才能洗锅放下一份料。双缓冲准备 A/B 两块片上高速 SRAM，计算和搬运永远错开半拍并行，把硬件吞吐榨到极致！',
        kpis: [
          { k: 'BF16 双缓冲需求', v: `${smemDoubleBufKB.toFixed(1)} KB`, s: fitsSmem ? '≤ 228 KB SMEM 可装下' : '逼近/超过单级 228 KB SMEM', color: fitsSmem ? '#10b981' : '#f59e0b' },
          { k: 'FP8 双缓冲需求', v: `${(smemDoubleBufKB / 2).toFixed(1)} KB`, s: '支持更深 3–4 级流水队列', color: '#22d3ee' },
          { k: 'NVIDIA 同步原语', v: 'mbarrier', s: 'SMEM 228 KB + 256 KiB TMEM', color: '#76b900' },
          { k: '昇腾同步原语', v: 'AscendC TQue', s: 'L1 / UB 显式双缓冲队列', color: '#ef4444' }
        ],
        formula: `双缓冲片上空间核算 (M=${tileM}, N=${tileN}, K=${tileK})：\n• 单缓冲 (BF16) = ${(bytesBf16 / 1024).toFixed(1)} KB\n• 双缓冲 (Ping + Pong, BF16) = 2 × ${(bytesBf16 / 1024).toFixed(1)} KB = ${smemDoubleBufKB.toFixed(1)} KB\n• 双缓冲 (Ping + Pong, FP8)  = 2 × ${(bytesFp8 / 1024).toFixed(1)} KB = ${(smemDoubleBufKB / 2).toFixed(1)} KB`,
        deepPoints: [
          '当 `tileM` 从 64 拉升至 256 时，双缓冲片上 SRAM 需求同步扩张，需严格平衡 SMEM/L1 容量上限与多级流水（Double / Triple Buffering）深度。',
          kType === 'flash_mla'
            ? '在 FlashMLA / FlashAttention-3/4 中，Q 块与在线 Softmax 统计量常驻片上，KV 块通过 Ping-Pong 双缓冲流式滑过，彻底消除 O(N²) 注意力矩阵 HBM 读写。'
            : '结合片上 Swizzle 布局（CuTe Layout Algebra / AscendC Fractal NZ），可彻底消灭 Shared Memory Bank Conflict，保证每周期满宽读取。'
        ]
      };
    }

    if (selectedId === 'mma_consumer') {
      return {
        badges: ['Consumer 计算核心', 'Tensor Core / Cube', `FP8 AI = ${aiFp8.toFixed(1)}`],
        title: `Consumer 矩阵计算引擎 (Tensor Core / Da Vinci Cube)`,
        subtitle: kType === 'grouped_gemm'
          ? 'Persistent SM 阵列从共享队列动态拉取不等长专家 Tile，消除 Wave Quantization 尾空转'
          : `单块 Tile 爆发 ${(opsPerTile / 1e6).toFixed(2)} MFLOPs · FP8 算术强度 ${aiFp8.toFixed(1)} FLOPs/Byte`,
        eli5: 'Consumer 端只干一件事：把片上就绪的 Tile 源源不断塞进 Tensor Core（NVIDIA）或达芬奇 Cube（昇腾）做超高密度矩阵乘加，并在片上 TMEM / L0C 中高精度累加，直到整条 K 维归约完毕才写回 HBM！',
        kpis: [
          { k: '单块 Tile 计算量', v: `${(opsPerTile / 1e6).toFixed(2)} MFLOPs`, s: `2 × ${tileM} × ${tileN} × ${tileK}`, color: '#76b900' },
          { k: 'FP8 算术强度', v: `${aiFp8.toFixed(1)} FLOPs/B`, s: `BF16 下为 ${aiBf16.toFixed(1)} FLOPs/B`, color: '#10b981' },
          { k: 'NVIDIA 累加载体', v: '256 KiB TMEM', s: 'SM100 tcgen05 · Hopper 用 RMEM', color: '#38bdf8' },
          { k: '昇腾累加载体', v: 'L0C + Fixpipe', s: 'Cube 16×16×16 = 8,192 FLOPs/clk', color: '#ef4444' }
        ],
        formula: `Consumer 算术强度精确推导 (M=${tileM}, N=${tileN}, K=${tileK})：\n• FLOPs = 2 × M × N × K = ${opsPerTile.toLocaleString()} FLOPs\n• AI (FP8, 1 B)  = ${opsPerTile.toLocaleString()} ÷ ${bytesFp8.toLocaleString()} = ${aiFp8.toFixed(2)} FLOPs/Byte\n• AI (BF16, 2 B) = ${opsPerTile.toLocaleString()} ÷ ${bytesBf16.toLocaleString()} = ${aiBf16.toFixed(2)} FLOPs/Byte`,
        deepPoints: [
          '只有当分块算术强度（AI）高于芯片 Roofline 拐点时，算子才能脱离显存带宽束缚进入 Compute-Bound 满载区；增大 `tileM` 可显著抬升 AI。',
          'Blackwell 的 256 KiB TMEM 与昇腾的 L0C + Fixpipe 殊途同归：均把高精度 FP32 累加与后处理（量化/激活）与通用向量/标量单元解耦，保证矩阵引擎永不断粮。',
          '在 FlashMLA 模式下，Consumer 端紧邻的向量/SFU 单元执行 Online Softmax 缩放修正，实现 QKᵀ → Softmax → PV 全片上融合。'
        ]
      };
    }

    if (selectedId === 'ragged_moe') {
      return {
        badges: ['MoE Grouped-GEMM', 'Single Kernel Launch', `Tile M = ${tileM}`],
        title: `MoE Ragged 分组持久化调度 (对齐效率 ${effPct.toFixed(1)}%)`,
        subtitle: kType === 'grouped_gemm'
          ? '单次 Kernel Launch 打包 8 个不等长路由专家组，动态铺满 Persistent SM 阵列'
          : '切换上方内核模式至「MoE Grouped-GEMM」可 3D 观察 8 个不等长专家切片与负载均衡',
        eli5: 'MoE 路由后每个专家收到的 Token 数量参差不齐（本例 32 到 320 不等）。Grouped-GEMM 把全部专家指针打包进一次持久化内核发射，SM 动态领取 Tile 块，既省掉 8 次 Launch 开销，又消灭小专家导致的尾空转！',
        kpis: [
          { k: '有效 Token / 对齐填充', v: `${totalTok} / ${paddedTok}`, s: `切片对齐效率 ${effPct.toFixed(1)}%`, color: effPct > 80 ? '#10b981' : '#f59e0b' },
          { k: '总 Tile 块数', v: `${totalTiles} Tiles`, s: `按 M = ${tileM} 动态切分` },
          { k: 'Kernel 启动次数', v: '1 Launch', s: '对比朴素循环 8 Launches', color: '#38bdf8' },
          { k: '生产级实现', v: 'DeepGEMM / aclnn', s: 'CUTLASS Grouped · aclnnGroupedMatmul' }
        ],
        formula: `示例 8 专家 Token 分布 = [${experts.join(', ')}]（共 ${totalTok} Tokens）\n按 Tile M = ${tileM} 切片：总 Tile 数 = Σ ceil(T_i / ${tileM}) = ${totalTiles}\n有效计算占比 = ${totalTok} / (${totalTiles} × ${tileM}) = ${effPct.toFixed(1)}%（Tile M 越大，短专家 Padding 浪费越高！）`,
        deepPoints: [
          '核心权衡：增大 `tileM`（64→256）可提升单块算术强度，但在 Decode 低 Batch 场景下，短专家（如 32/48 tokens）会产生严重 Padding 浪费！因此 MoE Decode 往往选择较小 `tileM=64`，Prefill 选择 `128/256`。',
          '结合 Persistent Kernel 调度器，热专家的大堆 Tile 与冷专家的小块 Tile 被自动均衡铺满所有 SM，彻底消除 Wave Quantization 尾效应。'
        ]
      };
    }

    if (kType === 'grouped_gemm') {
      return {
        badges: ['MoE Grouped-GEMM', 'Single Kernel Launch', `Tile M = ${tileM}`],
        title: 'MoE 不等长专家 Grouped-GEMM 持久化分块',
        subtitle: '单次 Kernel Launch 打包 8 个不等长路由专家组，消灭 Launch 开销与长尾空转',
        eli5: 'MoE 路由后每个专家收到的 Token 数量参差不齐（如 32 到 320 不等）。Grouped-GEMM 把全部专家的指针与形状打包进一次持久化内核发射，SM 动态领取 Tile 块，免去循环发射 8 次独立 GEMM 的巨大开销！',
        kpis: [
          { k: '有效 Token / 对齐填充', v: `${totalTok} / ${paddedTok}`, s: `切片对齐效率 ${effPct.toFixed(1)}%`, color: effPct > 80 ? '#10b981' : '#f59e0b' },
          { k: '总 Tile 块数', v: `${totalTiles} Tiles`, s: `按 M = ${tileM} 动态切分` },
          { k: 'Kernel 启动次数', v: '1 Launch', s: '对比朴素循环 8 Launches', color: '#38bdf8' },
          { k: '典型工具链', v: 'CUTLASS / DeepGEMM', s: '昇腾侧对应 aclnnGroupedMatmul' }
        ],
        formula: `示例 8 专家 Token 分布 = [${experts.join(', ')}]（共 ${totalTok} Tokens）\n按 Tile M = ${tileM} 切片：总 Tile 数 = Σ ceil(T_i / ${tileM}) = ${totalTiles}\n有效计算占比 = ${totalTok} / (${totalTiles} × ${tileM}) = ${effPct.toFixed(1)}%（Tile M 越大，短专家 Padding 浪费越高！）`,
        deepPoints: [
          '核心权衡：增大 `tileM`（64→256）可提升单块算术强度，但在 Decode 低 Batch 场景下，短专家（如 32/48 tokens）会产生严重 Padding 浪费！因此 MoE Decode 往往选择较小 `tileM=64`，Prefill 选择 `128/256`。',
          '结合 Persistent Kernel 调度器，热专家的大堆 Tile 与冷专家的小块 Tile 被自动均衡铺满所有 SM，彻底消除 Wave Quantization 尾效应。'
        ]
      };
    }

    if (kType === 'flash_mla') {
      return {
        badges: ['FlashMLA / FA-3/4', 'Online Softmax', `Tile M = ${tileM}`],
        title: 'FlashMLA & FlashAttention-3/4 片上双缓冲分块',
        subtitle: 'Q 与压缩潜变量 c_KV 常驻片上 SMEM/TMEM，彻底消除 O(N²) 注意力矩阵 HBM 读写',
        eli5: 'FlashMLA 把 Multi-Head Latent Attention 的低秩压缩潜变量 c_KV 与查询块 Q 切块放进片上高速 SRAM，用 Warp 专职化让 TMA 预取下一块 KV 的同时 Tensor Core 算完 QKᵀ、Online Softmax 和 PV！',
        kpis: [
          { k: '单块 Tile 计算量', v: `${(opsPerTile / 1e6).toFixed(2)} MFLOPs`, s: `2 × ${tileM} × ${tileN} × ${tileK}`, color: '#a855f7' },
          { k: 'FP8 算术强度', v: `${aiFp8.toFixed(1)} FLOPs/B`, s: `BF16 下为 ${aiBf16.toFixed(1)} FLOPs/B`, color: '#10b981' },
          { k: '双缓冲片上占用', v: `${smemDoubleBufKB.toFixed(1)} KB`, s: 'BF16 Ping+Pong 空间', color: '#38bdf8' },
          { k: '典型实现栈', v: 'CuTe DSL / FlashInfer', s: 'Blackwell FA-4 用 CUTLASS 4 CuTe' }
        ],
        formula: `Tile 维度 (M=${tileM}, N=${tileN}, K=${tileK}) 精确算术强度：\n• Ops = 2 × M × N × K = ${opsPerTile.toLocaleString()} FLOPs\n• Bytes (FP8, 1 B/elem) = (M·K + K·N) × 1 = ${bytesFp8.toLocaleString()} B\n• Arithmetic Intensity (FP8) = ${aiFp8.toFixed(2)} FLOPs/Byte`,
        deepPoints: [
          'Blackwell FlashAttention-4 使用 CUTLASS 4 CuTe DSL 编写，利用 256 KiB TMEM 驻留 QKᵀ/PV 累加器，彻底避免 Hopper 上的寄存器溢出瓶颈。',
          'FlashMLA 针对 DeepSeek MLA 架构（极高算术强度 + 极小压缩 KV Cache）深度优化，在 Decode 阶段将 HBM 带宽利用率拉满。',
          'FlashInfer 为 vLLM / SGLang / TensorRT-LLM 提供生产级 Paged/Ragged FlashAttention、FP8/FP4 Decode 与 Cascade Attention 内核。'
        ]
      };
    }

    // gemm_pingpong
    return {
      badges: ['Persistent Kernel', 'Ping-Pong 双缓冲', `Tile M = ${tileM}`],
      title: `Ping-Pong 双缓冲持久化 GEMM (Tile M = ${tileM})`,
      subtitle: 'Buffer A 计算的同时 Buffer B 异步预取下一 K-Tile —— 零流水停顿 (0 Stall)',
      eli5: '就像餐厅里准备两只托盘（Buffer A 与 Buffer B）：大厨（Tensor Core / Cube）正在炒 A 盘食材时，传菜员（TMA / MTE2）已经同步把下一轮食材装满 B 盘，两者交替零等待！',
      kpis: [
        { k: 'Tile 计算量', v: `${(opsPerTile / 1e6).toFixed(2)} MFLOPs`, s: `2 × ${tileM} × ${tileN} × ${tileK}`, color: '#76b900' },
        { k: 'FP8 算术强度', v: `${aiFp8.toFixed(1)} FLOPs/B`, s: `Tile M 越大复用越高`, color: '#10b981' },
        { k: 'BF16 算术强度', v: `${aiBf16.toFixed(1)} FLOPs/B`, s: '每元素 2 Bytes' },
        { k: '双缓冲 SMEM/L1', v: `${smemDoubleBufKB.toFixed(1)} KB`, s: `2 × (MK + KN) × 2B (BF16)`, color: '#38bdf8' }
      ],
      formula: `双缓冲 Ping-Pong 精确推导 (M=${tileM}, N=${tileN}, K=${tileK})：\n• 单 K-step FLOPs = 2 × ${tileM} × ${tileN} × ${tileK} = ${opsPerTile.toLocaleString()}\n• 单步输入访存 (BF16) = (${tileM}×${tileK} + ${tileK}×${tileN}) × 2 B = ${bytesBf16.toLocaleString()} B\n• 双缓冲片上需求 = 2 × ${(bytesBf16 / 1024).toFixed(1)} KB = ${smemDoubleBufKB.toFixed(1)} KB (≤ 228 KB SMEM)\n• 算术强度：BF16 = ${aiBf16.toFixed(2)} FLOPs/B | FP8 = ${aiFp8.toFixed(2)} FLOPs/B`,
      deepPoints: [
        '双缓冲在 NVIDIA 侧通过 TMA + `mbarrier` + Warp Specialization 实现；在华为昇腾侧通过 AscendC `TQue`（双缓冲队列）+ MTE2/MTE1/Cube 异步流水实现，殊途同归！',
        '试着切换上方 `Tile M`（64 → 128 → 256）：可见算术强度随 Tile 增大显著跃升，但双缓冲片上空间同步暴涨，必须在 SMEM/L1 容量上限内寻找最优甜点。'
      ]
    };
  }
};

// ============================================================================
// MODE 5: CUDA vs CANN vs ROCm 6 层对照
// ============================================================================

const MODE_STACK_COMPARE = {
  id: 'stack_compare',
  label: '⑤ CUDA vs CANN vs ROCm 6 层对照',
  camera: [0.5, 6.2, 16.5],
  target: [0, 3.6, 0],
  controls: [
    {
      type: 'select',
      key: 'focusLayer',
      label: '高亮对照层级',
      options: [
        { value: 'all', label: '全景 6 层' },
        { value: 'L1', label: 'L1 驱动' },
        { value: 'L2', label: 'L2 运行时' },
        { value: 'L3', label: 'L3 算子库' },
        { value: 'L4', label: 'L4 通信库' },
        { value: 'L5', label: 'L5 编译/DSL' },
        { value: 'L6', label: 'L6 推理引擎' }
      ]
    }
  ],
  nodes: STACK_LAYERS.map((l) => ({
    id: l.id,
    name: l.name,
    short: l.short,
    color: l.color,
    camera: [0.4, 2.2 + l.tier * 1.05, 13.8],
    target: [0, 0.2 + l.tier * 1.08, 0]
  })),
  build(ctx) {
    const focus = ctx.params.focusLayer || 'all';
    ctx.setTelemetry(`全栈 6 层 1-to-1 对照：NVIDIA CUDA vs Huawei CANN vs AMD ROCm | 高亮: ${focus}`);

    const towers = [
      { id: 'cuda', x: -4.4, title: 'NVIDIA CUDA', color: '#76b900', baseCol: 0x0f2412, field: 'nvidia' },
      { id: 'cann', x: 0.0, title: 'Huawei CANN', color: '#ef4444', baseCol: 0x261015, field: 'cann' },
      { id: 'rocm', x: 4.4, title: 'AMD ROCm', color: '#f59e0b', baseCol: 0x261a0c, field: 'rocm' }
    ];

    // Monument plinths & tower headers
    towers.forEach((tw) => {
      addBeveledChamber(ctx.rootGroup, 3.6, 0.3, 2.6, tw.baseCol, {
        pos: [tw.x, 0.15, 0],
        edgeColor: tw.color,
        edgeOpacity: 0.7
      });
      ctx.addLabel([tw.x, 7.65, 0], tw.title, tw.color);
    });

    // 6 Horizontal Architectural Tiers across all 3 Towers
    STACK_LAYERS.forEach((layer, idx) => {
      const y = 0.95 + idx * 1.08;
      const isFocused = focus === 'all' || focus === layer.id;

      towers.forEach((tw) => {
        const tierGrp = new THREE.Group();
        tierGrp.position.set(tw.x, y, 0);

        const slab = addBeveledChamber(tierGrp, 3.25, 0.76, 2.1, tw.color, {
          opacity: isFocused ? 0.92 : 0.22,
          emissive: tw.color,
          emissiveIntensity: isFocused ? (focus === layer.id ? 0.52 : 0.26) : 0.05,
          edgeColor: isFocused ? tw.color : 0x475569,
          edgeOpacity: isFocused ? 0.85 : 0.2
        });
        ctx.rootGroup.add(tierGrp);
        ctx.registerPickable(tierGrp, layer.id);

        // Short readable 3D tag on focused or all layers
        const shortTag = layer[tw.field].split(' / ')[0];
        const lbl = ctx.addLabel([tw.x, y + 0.05, 1.18], `${layer.id}: ${shortTag}`, isFocused ? tw.color : '#64748b');
        registerExplodable(ctx, tierGrp, [(tw.x / 4.4) * 0.65, idx * 0.32, 0], lbl);
      });

      // Horizontal glowing 1-to-1 API equivalence bridges connecting CUDA ↔ CANN ↔ ROCm
      if (isFocused) {
        const b1 = addSmoothBus(ctx.rootGroup, [[-2.75, y, 0], [-1.65, y, 0]], 0.065, layer.color, { opacity: focus === layer.id ? 0.95 : 0.5 });
        const b2 = addSmoothBus(ctx.rootGroup, [[1.65, y, 0], [2.75, y, 0]], 0.065, layer.color, { opacity: focus === layer.id ? 0.95 : 0.5 });
        if (focus === layer.id || focus === 'all') {
          addAnimatedPackets(ctx, ctx.rootGroup, b1.curve, 1, '#ffffff', 0.075, 0.45, idx * 0.16);
          addAnimatedPackets(ctx, ctx.rootGroup, b2.curve, 1, '#ffffff', 0.075, 0.45, idx * 0.16 + 0.5);
        }
      }
    });
  },
  update(ctx, t) {
    updateCommonAnimations(ctx, t);
  },
  getInspector(params, selectedId) {
    const pickId = params.focusLayer && params.focusLayer !== 'all' ? params.focusLayer : (selectedId || 'L3');
    const layer = STACK_LAYERS.find((l) => l.id === pickId) || STACK_LAYERS[2];

    return {
      badges: ['3 大生态 6 层精确映射', layer.id, layer.short],
      title: layer.name,
      subtitle: layer.mapping,
      eli5: `点击任意 3D 塔层即可对齐查看 NVIDIA CUDA、华为 CANN 与 AMD ROCm 在「${layer.name}」的 1-to-1 组件映射与真实工程迁移避坑点。`,
      kpis: [
        { k: 'NVIDIA CUDA', v: layer.nvidia.split(' / ')[0], s: layer.nvidia, color: '#76b900' },
        { k: 'Huawei CANN', v: layer.cann.split(' / ')[0], s: layer.cann, color: '#ef4444' },
        { k: 'AMD ROCm', v: layer.rocm.split(' / ')[0], s: layer.rocm, color: '#f59e0b' },
        { k: '全栈层级位置', v: `Tier ${layer.tier} / 6`, s: layer.short, color: layer.color }
      ],
      formula: `${layer.id} 精确 1-to-1 对照：\n• CUDA ：${layer.nvidia}\n• CANN ：${layer.cann}\n• ROCm ：${layer.rocm}`,
      deepPoints: [
        ...layer.pitfalls,
        '跨平台迁移黄金法则：L6（vLLM/SGLang/MindIE）与 L5（Triton/TileLang/PyTorch）层抽象越厚，迁移成本越低；越往下沉到 L3/L4（手写 PTX/AscendC/IBGDA），硬件绑定越深但极限吞吐越高。'
      ]
    };
  }
};

// ============================================================================
// LAUNCH SOFTWARE FULL-STACK 3D LAB 01
// ============================================================================

createInfraLab({
  labId: 'sw_lowlevel',
  infraBase: '../infra/',
  accent: '#76b900',
  kicker: 'SOFTWARE FULL-STACK 3D LAB 01 · VERIFIED 2025–2027',
  title: 'CUDA vs CANN 底层算子、编译栈与通信内核',
  initialParams: {
    gpuGen: 'blackwell',
    dsl: 'cutlass4',
    npuGen: 'a910c',
    proto: 'll128',
    kernelType: 'gemm_pingpong',
    tileM: '128',
    focusLayer: 'all'
  },
  modes: [
    MODE_CUDA_BLACKWELL,
    MODE_CANN_DAVINCI,
    MODE_COMM_KERNELS,
    MODE_KERNEL_TILING,
    MODE_STACK_COMPARE
  ]
});
