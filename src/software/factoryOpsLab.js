import { createInfraLab } from '../infra/infraShell.js';
import {
  createBeveledBox,
  createSkivedFinArray,
  createOSFPCageRow,
  createTorxScrewCluster
} from '../utils/realisticParts.js';

// ============================================================================
// Shared Industrial PBR Materials (Compatible with realisticParts.js)
// ============================================================================

function buildOpsMats(THREE) {
  return {
    chassisSteel: new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.28 }),
    brushedDarkMetal: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.36 }),
    darkPlastic: new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.22, roughness: 0.58 }),
    qdSteel: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.82, roughness: 0.22 }),
    nvGreenEmissive: new THREE.MeshStandardMaterial({
      color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.9, roughness: 0.2
    }),
    nvGold: new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.82, roughness: 0.22 }),
    purpleCore: new THREE.MeshStandardMaterial({
      color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.32, metalness: 0.45, roughness: 0.28
    }),
    cyanCore: new THREE.MeshStandardMaterial({
      color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.3, metalness: 0.4, roughness: 0.28
    }),
    emeraldCore: new THREE.MeshStandardMaterial({
      color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.32, metalness: 0.4, roughness: 0.28
    }),
    crimsonAlert: new THREE.MeshStandardMaterial({
      color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.55, metalness: 0.35, roughness: 0.25
    }),
    amberPipe: new THREE.MeshStandardMaterial({
      color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.5, roughness: 0.25
    }),
    glassCyan: new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.22
    }),
    glassPurple: new THREE.MeshPhysicalMaterial({
      color: 0xa855f7, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.20
    }),
    glassCrimson: new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.24
    })
  };
}

function makeCylinder(THREE, rTop, rBot, h, color, opts = {}) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, opts.segs ?? 22);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.3,
    metalness: opts.metalness ?? 0.42,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0.22,
    transparent: opts.opacity !== undefined && opts.opacity < 1,
    opacity: opts.opacity ?? 1
  });
  return new THREE.Mesh(geo, mat);
}

function makeRing(THREE, rInner, rOuter, color, opacity = 0.7) {
  const geo = new THREE.RingGeometry(rInner, rOuter, 40);
  const mat = new THREE.MeshBasicMaterial({
    color, side: THREE.DoubleSide, transparent: true, opacity
  });
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  return m;
}

// ============================================================================
// Verified Calculators (Grounded in data/software-stack-verified.json)
// ============================================================================

function calcGatewayMetrics(routePolicy, qpsLoad) {
  const qps = Number(qpsLoad);
  const rpmLimit = 90000; // 1,500 req/s token-bucket capacity
  const qpsLimit = rpmLimit / 60;
  const avgTokPerReq = 1200; // ~960 input + 240 output tokens
  const acceptedQps = Math.min(qps, qpsLimit);
  const throttledQps = Math.max(0, qps - qpsLimit);
  const tpmTotal = acceptedQps * 60 * avgTokPerReq; // Only accepted traffic (exclude rejected 429s)
  const tpmMillion = tpmTotal / 1e6;
  const incomingTpmMillion = (qps * 60 * avgTokPerReq) / 1e6;
  const rejectRatePct = (throttledQps / qps) * 100;
  const bucketFillPct = Math.max(4, Math.min(100, (1 - (acceptedQps / qpsLimit) * 0.88) * 100));

  const randomBaselineHitPct = 18;
  let kvHitPct = 84;
  let policyLabel = 'Prefix/KV 亲和路由';
  let healthyReplicas = 4;
  let failedPodIdx = -1;
  let failoverMs = 0;
  let queueWaitMs = 14 + Math.pow(acceptedQps / 1000, 1.8) * 26;
  let replicaLoads = [0.62, 0.58, 0.65, 0.55];

  if (routePolicy === 'prefix_aware') {
    // Prefix/Radix-Tree KV-Aware Routing: 18% random -> 84% warm KV hit!
    kvHitPct = qps > 1650 ? 80 : 84;
    policyLabel = 'Prefix/KV 亲和路由 (Radix Index)';
    queueWaitMs = 12 + Math.pow(acceptedQps / 1000, 1.8) * 28;
    const base = Math.min(0.95, acceptedQps / 1650);
    replicaLoads = [
      Math.min(0.96, base * 1.08),
      Math.min(0.94, base * 0.96),
      Math.min(0.96, base * 1.05),
      Math.min(0.92, base * 0.91)
    ];
  } else if (routePolicy === 'load_aware') {
    // Least-Queue / Active-KV Load-Aware Routing
    kvHitPct = 32;
    policyLabel = '最小队列负载路由 (Load-Aware)';
    queueWaitMs = 8 + Math.pow(acceptedQps / 1000, 1.55) * 18;
    const bal = Math.min(0.92, acceptedQps / 1700);
    replicaLoads = [bal, bal * 0.99, bal * 1.01, bal * 0.98];
  } else {
    // Failover: Pod-2 crimson fault -> sub-second circuit-breaker failover
    kvHitPct = 71;
    policyLabel = '节点故障秒级熔断降级 (Circuit Breaker)';
    healthyReplicas = 3;
    failedPodIdx = 2;
    failoverMs = 120;
    queueWaitMs = 16 + Math.pow(acceptedQps / 1000, 1.75) * 30;
    const redistributed = Math.min(0.96, (acceptedQps / 1550) * 1.15);
    replicaLoads = [redistributed, redistributed * 0.98, 0.0, redistributed * 1.02];
  }

  const gwAndGuardrailMs = 9; // Envoy AI Gateway + Auth/API-Key + Content Guardrail
  const rawPrefillMs = 240; // Uncached full prompt prefill baseline
  const effectivePrefillMs = rawPrefillMs * (1 - (kvHitPct / 100) * 0.85);
  const p95TtftMs = Math.round(gwAndGuardrailMs + queueWaitMs + effectivePrefillMs);
  const randomTtftMs = Math.round(gwAndGuardrailMs + queueWaitMs + rawPrefillMs * (1 - (randomBaselineHitPct / 100) * 0.85));
  const ttftSavedPct = ((randomTtftMs - p95TtftMs) / randomTtftMs) * 100;

  return {
    qps,
    qpsLimit,
    rpmLimit,
    acceptedQps,
    throttledQps,
    rejectRatePct,
    bucketFillPct,
    tpmMillion,
    incomingTpmMillion,
    randomBaselineHitPct,
    kvHitPct,
    policyLabel,
    healthyReplicas,
    failedPodIdx,
    failoverMs,
    gwAndGuardrailMs,
    queueWaitMs: Math.round(queueWaitMs),
    effectivePrefillMs: Math.round(effectivePrefillMs),
    p95TtftMs,
    randomTtftMs,
    ttftSavedPct,
    replicaLoads
  };
}

function calcSloMetrics(vipRatio, sloMode) {
  const vipPct = Number(vipRatio);
  const batchPct = 100 - vipPct;
  const ttftSloMs = 300;
  const tpotSloMs = 35;

  if (sloMode === 'fifo') {
    // Shared FIFO queue without priority isolation or elastic scaling -> giant Batch prompts clog VIP!
    const vipP99TtftMs = Math.round(350 + batchPct * 14.2);
    const vipP99TpotMs = +(37.5 + batchPct * 0.44).toFixed(1);
    const activeNodes = 4; // Fixed 4 nodes (32 GPUs)
    const activeGpus = activeNodes * 8;
    const vipSloMet = vipP99TtftMs <= ttftSloMs && vipP99TpotMs <= tpotSloMs;
    const sloBreachRatio = vipP99TtftMs / ttftSloMs;
    const clusterUtilPct = Math.round(66 + batchPct * 0.14);
    const batchValleyFillPct = 42;
    return {
      vipPct,
      batchPct,
      ttftSloMs,
      tpotSloMs,
      vipP99TtftMs,
      vipP99TpotMs,
      activeNodes,
      activeGpus,
      vipSloMet,
      sloBreachRatio,
      clusterUtilPct,
      batchValleyFillPct,
      preemptionsPerMin: 0,
      modeName: 'FIFO 混排无隔离 (队头阻塞)'
    };
  }

  // Priority Queue + Preemption + SLA-Driven Elastic Autoscaling (NVIDIA Dynamo Planner / K8s HPA)
  const activeNodes = Math.max(4, Math.min(8, Math.ceil(3 + (vipPct / 80) * 5)));
  const activeGpus = activeNodes * 8;
  const vipP99TtftMs = Math.round(115 + vipPct * 1.35); // 142ms - 223ms, strictly < 300ms
  const vipP99TpotMs = +(18.0 + vipPct * 0.13).toFixed(1); // 20.6ms - 28.4ms, strictly < 35ms
  const vipSloMet = true;
  const sloBreachRatio = vipP99TtftMs / ttftSloMs;
  const clusterUtilPct = Math.round(86 + batchPct * 0.08);
  const batchValleyFillPct = Math.round(84 + batchPct * 0.14);
  const preemptionsPerMin = Math.round(4 + (vipPct * batchPct) / 180);

  return {
    vipPct,
    batchPct,
    ttftSloMs,
    tpotSloMs,
    vipP99TtftMs,
    vipP99TpotMs,
    activeNodes,
    activeGpus,
    vipSloMet,
    sloBreachRatio,
    clusterUtilPct,
    batchValleyFillPct,
    preemptionsPerMin,
    modeName: 'VIP 优先级队列 + SLO 弹性扩缩'
  };
}

function calcTraceMetrics(faultRoot) {
  const profiles = {
    healthy: {
      faultLayer: null,
      status: 'HEALTHY (ALL SLAs MET)',
      statusColor: '#10b981',
      spans: [
        { id: 'api_gateway', name: 'API Gateway (Envoy/GIE)', ms: 8, baselineMs: 8, note: 'JWT/TPM 校验通过 · 队列深度 2' },
        { id: 'smart_router', name: 'KV-Aware Smart Router', ms: 6, baselineMs: 6, note: 'Radix 前缀命中 84% · 路由至 Pod-1' },
        { id: 'kv_manager', name: 'KV Cache Manager (KVBM/LMCache)', ms: 12, baselineMs: 12, note: 'G1 HBM 命中 + NIXL IB 传输 <1ms' },
        { id: 'infer_kernel', name: 'GPU/NPU Inference Kernel', ms: 68, baselineMs: 68, note: 'FlashAttention + DeepEP 正常收敛' },
        { id: 'hw_telemetry', name: 'Hardware (DCGM / npu-exporter)', ms: 0, baselineMs: 0, note: 'GPU 64°C · XID=0 · NPU HBM 62%' }
      ],
      tpotMs: 18.2,
      gpuTempC: 64,
      xidCode: '0 (Clean)',
      hbmUtilPct: 62,
      npuLink: 'HCCS/UB OK',
      rootSummary: '全链路 5 层 Span 均处于健康基线：TTFT 仅 94 ms，TPOT 18.2 ms（54.9 tok/s/user），DCGM 与 Ascend npu-exporter 零硬件告警。',
      sreAction: '保持基线观测；持续通过 OTel GenAI 采集 P99 分布与 KV 命中率趋势。'
    },
    gw_queue: {
      faultLayer: 'api_gateway',
      status: 'CRITICAL · GATEWAY QUEUE BACKLOG',
      statusColor: '#f43f5e',
      spans: [
        { id: 'api_gateway', name: 'API Gateway (Envoy/GIE)', ms: 485, baselineMs: 8, note: '上游连接池打满 · 等待队列积压 312 req!' },
        { id: 'smart_router', name: 'KV-Aware Smart Router', ms: 18, baselineMs: 6, note: '后端等待槽位释放' },
        { id: 'kv_manager', name: 'KV Cache Manager (KVBM/LMCache)', ms: 12, baselineMs: 12, note: 'KV 池健康 · 无驱逐' },
        { id: 'infer_kernel', name: 'GPU/NPU Inference Kernel', ms: 70, baselineMs: 68, note: 'Kernel 计算耗时完全正常' },
        { id: 'hw_telemetry', name: 'Hardware (DCGM / npu-exporter)', ms: 0, baselineMs: 0, note: 'GPU 66°C · XID=0 · 硬件无异常' }
      ],
      tpotMs: 19.5,
      gpuTempC: 66,
      xidCode: '0 (Clean)',
      hbmUtilPct: 68,
      npuLink: 'HCCS/UB OK',
      rootSummary: 'TTFT 飙升至 585 ms，但 TPOT 保持 19.5 ms —— 82.9% 的延迟完全发生在 API Gateway 排队层，并非 GPU 算力慢！',
      sreAction: '立即扩容 Envoy AI Gateway 副本 / 上游连接池，或开启 Mooncake 预测式 Early Rejection 与租户 TPM 限流保护。'
    },
    kv_evict: {
      faultLayer: 'kv_manager',
      status: 'CRITICAL · KV CACHE EVICTION THRASH',
      statusColor: '#f43f5e',
      spans: [
        { id: 'api_gateway', name: 'API Gateway (Envoy/GIE)', ms: 9, baselineMs: 8, note: '入口响应正常' },
        { id: 'smart_router', name: 'KV-Aware Smart Router', ms: 14, baselineMs: 6, note: '目标 Pod 显存告警，发生路由重试' },
        { id: 'kv_manager', name: 'KV Cache Manager (KVBM/LMCache)', ms: 640, baselineMs: 12, note: 'HBM KV 占满 98.6% · 频繁驱逐与前缀重算!' },
        { id: 'infer_kernel', name: 'GPU/NPU Inference Kernel', ms: 145, baselineMs: 68, note: '被迫重算被驱逐的 16K 上下文 Prefill' },
        { id: 'hw_telemetry', name: 'Hardware (DCGM / npu-exporter)', ms: 0, baselineMs: 0, note: 'DCGM_FI_DEV_FB_USED = 98.6%!' }
      ],
      tpotMs: 44.0,
      gpuTempC: 72,
      xidCode: '0 (Clean)',
      hbmUtilPct: 98.6,
      npuLink: 'HCCS/UB OK',
      rootSummary: 'G1 GPU HBM 显存打满至 98.6%，触发 PagedAttention 抢占驱逐与前缀重算，KV 管理层独自贡献 640 ms（占 TTFT 79.2%）！',
      sreAction: '开启 KVBM / LMCache G2 Host DRAM + G3 NVMe GDS 卸载层，或启用 P/D 分离扩容 Decode 显存池。'
    },
    moe_tail: {
      faultLayer: 'infer_kernel',
      status: 'CRITICAL · MOE ALL-TO-ALL TAIL',
      statusColor: '#f43f5e',
      spans: [
        { id: 'api_gateway', name: 'API Gateway (Envoy/GIE)', ms: 8, baselineMs: 8, note: '入口响应正常' },
        { id: 'smart_router', name: 'KV-Aware Smart Router', ms: 7, baselineMs: 6, note: '路由正常' },
        { id: 'kv_manager', name: 'KV Cache Manager (KVBM/LMCache)', ms: 15, baselineMs: 12, note: 'KV 命中正常' },
        { id: 'infer_kernel', name: 'GPU/NPU Inference Kernel', ms: 210, baselineMs: 68, note: 'MoE 热点专家倾斜 + All-to-All 长尾阻塞!' },
        { id: 'hw_telemetry', name: 'Hardware (DCGM / npu-exporter)', ms: 0, baselineMs: 0, note: 'RoCE ECN 拥塞计数飙升 · 温度 74°C' }
      ],
      tpotMs: 78.5,
      gpuTempC: 74,
      xidCode: '0 (Clean)',
      hbmUtilPct: 76,
      npuLink: 'RoCE ECN Spike',
      rootSummary: 'TTFT 240 ms 尚可，但 `gen_ai.server.time_per_output_token` 暴涨至 78.5 ms（4.3× 恶化）！根因是 MoE 跨节点 All-to-All 通信长尾与热点专家不均衡。',
      sreAction: '启用 DeepEP IBGDA 低延迟 Dispatch / 冗余热点专家复制（EPLB），并排查 RoCE PFC/ECN 水线或 HCCL UB-Mesh 链路。'
    },
    gpu_xid: {
      faultLayer: 'hw_telemetry',
      status: 'CRITICAL · GPU THERMAL / XID FAULT',
      statusColor: '#f43f5e',
      spans: [
        { id: 'api_gateway', name: 'API Gateway (Envoy/GIE)', ms: 8, baselineMs: 8, note: '入口响应正常' },
        { id: 'smart_router', name: 'KV-Aware Smart Router', ms: 9, baselineMs: 6, note: '未隔离亚健康灰卡节点' },
        { id: 'kv_manager', name: 'KV Cache Manager (KVBM/LMCache)', ms: 24, baselineMs: 12, note: 'HBM 带宽降级导致读取变慢' },
        { id: 'infer_kernel', name: 'GPU/NPU Inference Kernel', ms: 185, baselineMs: 68, note: '降频后 SM/AIC 算力腰斩 + 集合通信超时' },
        { id: 'hw_telemetry', name: 'Hardware (DCGM / npu-exporter)', ms: 920, baselineMs: 0, note: 'DCGM_FI_DEV_GPU_TEMP=89°C · XID 79/64 硬件故障!' }
      ],
      tpotMs: 96.4,
      gpuTempC: 89,
      xidCode: 'XID 79 / ECC',
      hbmUtilPct: 81,
      npuLink: 'DCMI Fault 0x24',
      rootSummary: 'DCGM 捕获 GPU 温度 89°C 触发热降频并上报 XID 故障（昇腾侧 npu-exporter DCMI 报健康码异常），硬件层拖慢全链路达 920 ms！',
      sreAction: '由 DCGM / npu-exporter 联动 K8s Node Problem Detector 自动 Cordon 隔离故障卡，AI Gateway 秒级摘流并触发热备替换。'
    }
  };

  const p = profiles[faultRoot] || profiles.healthy;
  const ttftMs = p.spans.reduce((s, sp) => s + sp.ms, 0);
  const faultSpan = p.faultLayer ? p.spans.find((s) => s.id === p.faultLayer) : null;
  const faultSharePct = faultSpan && ttftMs > 0 ? (faultSpan.ms / ttftMs) * 100 : 0;

  return {
    ...p,
    ttftMs,
    faultSpan,
    faultSharePct
  };
}

function calcBillingMetrics(cacheHitPct, pueVal, inputPriceVal, outputPriceVal) {
  const hit = Number(cacheHitPct) / 100;
  const pue = Number(pueVal);
  const inPrice = Number(inputPriceVal);
  const outPrice = Number(outputPriceVal);

  // Verified 90% prompt-cache read discount (0.10x base input price — Anthropic Claude & DeepSeek)
  const cacheDiscountRate = 0.90;
  const cachedInPrice = inPrice * (1 - cacheDiscountRate);

  // Standard Agent/Chat production token mix: 80% Input (4:1 input:output ratio), 20% Output
  const inShare = 0.80;
  const outShare = 0.20;

  const revUncachedIn = inShare * (1 - hit) * inPrice;
  const revCachedIn = inShare * hit * cachedInPrice;
  const revOutput = outShare * outPrice;
  const blendedRevPerM = revUncachedIn + revCachedIn + revOutput;
  const discountGivenPerM = inShare * hit * (inPrice - cachedInPrice);

  // Factory GPU COGS per GPU-hour (fully loaded datacenter unit economics)
  // 3-year amortization (26,280 hrs) on $42,000 all-in GPU+server+fabric share = $1.598/hr
  const capexDeprecHr = 42000 / (3 * 8760); // $1.5982 / GPU-hr
  // 1.20 kW IT power/GPU * PUE * $0.10/kWh
  const powerHr = 1.20 * pue * 0.10;
  const coloNetHr = 0.28; // IDC rack space + RDMA/optical network amortization
  const sreOpsHr = 0.19; // SRE, observability, sparing & platform ops
  const cogsPerGpuHr = capexDeprecHr + powerHr + coloNetHr + sreOpsHr;

  // Prompt cache hits skip ~85% of prefill compute (prefill represents ~45% of GPU time at 4:1 ratio)
  const throughputMult = 1 / (1 - 0.45 * 0.85 * hit);
  const baselineUtil = 0.65;
  const maxMtokPerGpuHr = 8.86 * throughputMult; // 100% util ceiling (~2,461 tok/s base -> 3,752 tok/s @ 90% hit)
  const effectiveMtokPerGpuHr = maxMtokPerGpuHr * baselineUtil;

  const cogsPerM = cogsPerGpuHr / effectiveMtokPerGpuHr;
  const cogsCapexPerM = capexDeprecHr / effectiveMtokPerGpuHr;
  const cogsPowerPerM = powerHr / effectiveMtokPerGpuHr;
  const cogsColoPerM = coloNetHr / effectiveMtokPerGpuHr;
  const cogsOpsPerM = sreOpsHr / effectiveMtokPerGpuHr;

  const grossProfitPerM = blendedRevPerM - cogsPerM;
  const grossMarginPct = blendedRevPerM > 0 ? (grossProfitPerM / blendedRevPerM) * 100 : -100;

  // Break-even utilization: utilization u where (blendedRevPerM * maxMtokPerGpuHr * u) = cogsPerGpuHr
  const breakEvenUtilPct = blendedRevPerM > 0
    ? (cogsPerGpuHr / (blendedRevPerM * maxMtokPerGpuHr)) * 100
    : 999;

  // 1,000-GPU Factory monthly financial projection (730 hrs/mo)
  const monthlyTokensB = (1000 * effectiveMtokPerGpuHr * 730) / 1000; // Billions of tokens / month
  const monthlyRevM = (monthlyTokensB * blendedRevPerM) / 1000; // $ Millions
  const monthlyCogsM = (1000 * cogsPerGpuHr * 730) / 1e6; // $ Millions
  const monthlyProfitM = monthlyRevM - monthlyCogsM;

  return {
    hitPct: Number(cacheHitPct),
    pue,
    inPrice,
    outPrice,
    cachedInPrice,
    revUncachedIn,
    revCachedIn,
    revOutput,
    blendedRevPerM,
    discountGivenPerM,
    capexDeprecHr,
    powerHr,
    coloNetHr,
    sreOpsHr,
    cogsPerGpuHr,
    throughputMult,
    effectiveMtokPerGpuHr,
    cogsPerM,
    cogsCapexPerM,
    cogsPowerPerM,
    cogsColoPerM,
    cogsOpsPerM,
    grossProfitPerM,
    grossMarginPct,
    breakEvenUtilPct,
    monthlyTokensB,
    monthlyRevM,
    monthlyCogsM,
    monthlyProfitM
  };
}

// 24-Hour Online Inference Demand Curve (exact 24h mean = 38.2%, daytime peak 85% @ 14:00, night trough 12% @ 02:00-03:00)
const ONLINE_DEMAND_24H = [
  0.16, 0.14, 0.12, 0.12, 0.13, 0.15, 0.18, 0.24,
  0.34, 0.46, 0.58, 0.66, 0.60, 0.72, 0.85, 0.78,
  0.66, 0.54, 0.42, 0.38, 0.36, 0.26, 0.18, 0.14
];

function calcTidalMetrics(hourOfDay, enableTidal) {
  const h = Math.max(0, Math.min(23, Math.round(Number(hourOfDay))));
  const tidalOn = Number(enableTidal) === 1;

  const hourly = ONLINE_DEMAND_24H.map((inf, hr) => {
    const isTransition = hr === 7 || hr === 8 || hr === 22 || hr === 23;
    const drainMargin = isTransition ? 0.07 : 0.02;
    const targetFill = 0.87 - drainMargin; // 0.85 normal, 0.80 transition
    const train = tidalOn ? Math.max(0, targetFill - inf) : 0;
    const total = Math.min(0.95, inf + train);
    const idle = Math.max(0, 1 - total);
    return { hr, inf, train, total, idle, isTransition };
  });

  const cur = hourly[h];
  const avgUtil24hPct = (hourly.reduce((s, x) => s + x.total, 0) / 24) * 100;
  const staticAvg24hPct = (ONLINE_DEMAND_24H.reduce((s, v) => s + v, 0) / 24) * 100;
  const avgTrain24hPct = (hourly.reduce((s, x) => s + x.train, 0) / 24) * 100;

  // 64-accelerator pod representation (representing 1,024-GPU heterogeneous cluster: 1 tile = 16 GPUs/NPUs)
  const totalSlots = 64;
  const infSlots = Math.round(cur.inf * totalSlots);
  const trainSlots = tidalOn ? Math.min(totalSlots - infSlots, Math.round(cur.train * totalSlots)) : 0;
  const idleSlots = Math.max(0, totalSlots - infSlots - trainSlots);
  const isDaytime = h >= 9 && h <= 22;

  // Recovered GPU-hours per day on a 1,024-GPU cluster
  const recoveredGpuHrsDay = Math.round(1024 * 24 * (avgTrain24hPct / 100));

  return {
    hour: h,
    tidalOn,
    isDaytime,
    cur,
    hourly,
    avgUtil24hPct,
    staticAvg24hPct,
    avgTrain24hPct,
    totalSlots,
    infSlots,
    trainSlots,
    idleSlots,
    recoveredGpuHrsDay
  };
}

// ============================================================================
// MODE 1: ① AI Gateway 智能路由与限流
// ============================================================================

const modeAiGateway = {
  id: 'ai_gateway',
  label: '① AI Gateway 智能路由与限流',
  camera: [-0.2, 6.8, 15.6],
  target: [-0.2, 1.8, 0.2],
  controls: [
    {
      key: 'routePolicy',
      type: 'select',
      label: '智能路由与容错策略 (Routing Policy)',
      options: [
        { value: 'prefix_aware', label: 'Prefix/KV 亲和路由' },
        { value: 'load_aware', label: '最小队列负载路由' },
        { value: 'failover', label: '节点故障秒级熔断降级' }
      ]
    },
    {
      key: 'qpsLoad',
      type: 'range',
      label: '多租户并发请求速率 (QPS)',
      min: 200,
      max: 2000,
      step: 50,
      format: (v) => `${v} req/s`
    }
  ],
  nodes: [
    { id: 'ingress', name: '多租户 API 流量入口', short: '4 大业务租户不同 System Prompt 前缀流', color: '#f59e0b', camera: [-9.2, 5.2, 7.6], target: [-6.8, 1.6, 0] },
    { id: 'gateway', name: 'AI Gateway 统一网关', short: 'Envoy AI Gateway / K8s GIE / Higress / LiteLLM', color: '#a855f7', camera: [-5.4, 5.0, 7.2], target: [-4.2, 1.8, 0] },
    { id: 'ratelimiter', name: 'TPM / RPM 令牌桶限流器', short: '按 Token 速率限流 · 超额触发 429 保护', color: '#f59e0b', camera: [-2.2, 4.8, 7.4], target: [-1.5, 1.8, 0] },
    { id: 'guardrail', name: 'API-Key 鉴权与内容安全护栏', short: 'JWT/RBAC 租户隔离 · PII 与提示注入拦截', color: '#06b6d4', camera: [0.8, 4.8, 7.4], target: [0.8, 1.8, 0] },
    { id: 'kv_router', name: 'KV-Aware 智能路由器', short: 'Radix 前缀索引 · 命中率 18% → 84%', color: '#10b981', camera: [3.2, 5.4, 7.8], target: [3.2, 1.8, 0] },
    { id: 'gpu_replicas', name: 'GPU 推理副本池与故障降级', short: '4 节点热 KV 缓存池 + 秒级熔断备用节点', color: '#38bdf8', camera: [8.8, 6.2, 8.8], target: [6.0, 1.6, 0.4] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, addLabel, registerPickable, makeBox, makeTube, makePulsePacket } = ctx;
    const mats = buildOpsMats(THREE);
    const m = calcGatewayMetrics(params.routePolicy, params.qpsLoad);

    ctx.setTelemetry(
      `AI GATEWAY | ${m.policyLabel} | 有效 QPS ${m.acceptedQps}/${m.qps} (${m.tpmMillion.toFixed(1)}M TPM) | KV HIT ${m.kvHitPct}% | P95 TTFT ${m.p95TtftMs} ms`
    );

    const explodeParts = [];
    const animPackets = [];

    // 1. Multi-Tenant API Ingress (x = -7.0)
    const ingressGrp = new THREE.Group();
    ingressGrp.position.set(-7.0, 0, 0);
    const tenantColors = [0xf59e0b, 0x06b6d4, 0xa855f7, 0x10b981];
    const tenantZ = [-2.7, -0.9, 0.9, 2.7];
    const ingressBase = createBeveledBox(1.4, 0.28, 6.6, 0.08, 0.02, mats.brushedDarkMetal);
    ingressBase.position.y = 0.14;
    ingressGrp.add(ingressBase);

    tenantZ.forEach((z, idx) => {
      const pod = createBeveledBox(0.9, 0.95, 1.1, 0.06, 0.015, mats.darkPlastic);
      pod.position.set(0, 0.78, z);
      const badge = makeBox(0.16, 0.72, 0.85, tenantColors[idx], { emissive: tenantColors[idx], emissiveIntensity: 0.55 });
      badge.position.set(0.42, 0.78, z);
      ingressGrp.add(pod, badge);

      const { mesh, curve } = makeTube(
        [[-6.5, 0.85, z], [-5.4, 1.25, z * 0.45], [-4.6, 1.45, z * 0.18]],
        0.045, tenantColors[idx], 0.58
      );
      rootGroup.add(mesh);
      const pktCount = Math.max(2, Math.min(5, Math.round(m.qps / 420)));
      for (let k = 0; k < pktCount; k++) {
        const p = makePulsePacket(0.11, tenantColors[idx]);
        rootGroup.add(p);
        animPackets.push({ mesh: p, curve, phase: (k / pktCount) + idx * 0.19, speed: 0.42 + (m.qps / 2500) });
      }
    });
    rootGroup.add(ingressGrp);
    registerPickable(ingressGrp, 'ingress');
    addLabel([-7.0, 2.2, 0], '多租户 API 流 (4 类前缀)', '#f59e0b');
    explodeParts.push({ obj: ingressGrp, base: ingressGrp.position.clone(), dir: new THREE.Vector3(-1.4, 0, 0) });

    // 2. AI Gateway Core (x = -4.2)
    const gwGrp = new THREE.Group();
    gwGrp.position.set(-4.2, 0, 0);
    const gwChassis = createBeveledBox(1.85, 2.55, 2.9, 0.1, 0.025, mats.brushedDarkMetal);
    gwChassis.position.y = 1.28;
    const gwTrim = makeBox(1.92, 0.14, 2.96, 0xa855f7, { emissive: 0xa855f7, emissiveIntensity: 0.65 });
    gwTrim.position.y = 2.48;
    const gwCore = makeBox(1.45, 1.55, 2.35, 0x3b0764, { emissive: 0xa855f7, emissiveIntensity: 0.32, wireframeEdge: true, edgeColor: 0xc084fc });
    gwCore.position.y = 1.28;
    const cages = createOSFPCageRow(6, 0.36, mats, 0xa855f7);
    cages.rotation.y = Math.PI / 2;
    cages.position.set(0.92, 0.55, 0);
    const gwHalo = makeRing(THREE, 1.5, 1.72, 0xa855f7, 0.5);
    gwHalo.position.y = 0.05;
    gwGrp.add(gwChassis, gwTrim, gwCore, cages, gwHalo);
    rootGroup.add(gwGrp);
    registerPickable(gwGrp, 'gateway');
    addLabel([-4.2, 3.05, 0], 'AI Gateway (Envoy / GIE / Higress)', '#c084fc');
    explodeParts.push({ obj: gwGrp, base: gwGrp.position.clone(), dir: new THREE.Vector3(-0.7, 0.35, 0) });

    // 3. TPM/RPM Token-Bucket Rate Limiter (x = -1.5)
    const rlGrp = new THREE.Group();
    rlGrp.position.set(-1.5, 0, 0);
    const rlPed = createBeveledBox(1.75, 0.35, 2.3, 0.08, 0.02, mats.chassisSteel);
    rlPed.position.y = 0.18;
    const bucketShell = makeCylinder(THREE, 0.72, 0.72, 2.25, 0x38bdf8, { opacity: 0.22, roughness: 0.1, metalness: 0.1 });
    bucketShell.position.y = 1.48;
    const fillH = Math.max(0.18, (m.bucketFillPct / 100) * 2.05);
    const fillColor = m.throttledQps > 0 ? 0xf43f5e : 0xf59e0b;
    const bucketLiquid = makeCylinder(THREE, 0.64, 0.64, fillH, fillColor, {
      emissive: fillColor, emissiveIntensity: 0.48, opacity: 0.85
    });
    bucketLiquid.position.y = 0.36 + fillH / 2;
    const topCap = makeCylinder(THREE, 0.76, 0.76, 0.12, 0x1e293b, { metalness: 0.75 });
    topCap.position.y = 2.64;
    rlGrp.add(rlPed, bucketShell, bucketLiquid, topCap);

    // 429 Overflow Reject Chute when qps > 1500
    if (m.throttledQps > 0) {
      const rejectPipe = makeTube([[-1.5, 1.85, 0.65], [-1.5, 1.4, 2.1], [-1.5, 0.35, 3.25]], 0.065, 0xf43f5e, 0.85);
      const rejectSink = createBeveledBox(1.2, 0.55, 1.1, 0.06, 0.015, mats.crimsonAlert);
      rejectSink.position.set(-1.5, 0.28, 3.4);
      rootGroup.add(rejectPipe.mesh, rejectSink);
      for (let k = 0; k < 4; k++) {
        const dropP = makePulsePacket(0.11, 0xf43f5e);
        rootGroup.add(dropP);
        animPackets.push({ mesh: dropP, curve: rejectPipe.curve, phase: k / 4, speed: 0.95 });
      }
      addLabel([-1.5, 1.25, 3.4], `429 限流丢弃 (${m.throttledQps} req/s)`, '#f43f5e');
    }

    rootGroup.add(rlGrp);
    registerPickable(rlGrp, 'ratelimiter');
    addLabel([-1.5, 3.1, 0], `TPM/RPM 令牌桶 (${m.tpmMillion.toFixed(1)}M TPM)`, m.throttledQps > 0 ? '#f43f5e' : '#f59e0b');
    explodeParts.push({ obj: rlGrp, base: rlGrp.position.clone(), dir: new THREE.Vector3(-0.2, 0.55, 0) });

    // Pipe GW -> RateLimiter -> Guardrail -> KV Router
    const spinePipes = [
      { pts: [[-3.25, 1.45, 0], [-2.25, 1.45, 0]], color: 0xa855f7 },
      { pts: [[-0.75, 1.45, 0], [0.15, 1.45, 0]], color: 0xf59e0b },
      { pts: [[1.45, 1.45, 0], [2.4, 1.45, 0]], color: 0x06b6d4 }
    ];
    spinePipes.forEach((sp, i) => {
      const { mesh, curve } = makeTube(sp.pts, 0.06, sp.color, 0.72);
      rootGroup.add(mesh);
      for (let k = 0; k < 3; k++) {
        const p = makePulsePacket(0.11, sp.color);
        rootGroup.add(p);
        animPackets.push({ mesh: p, curve, phase: k / 3 + i * 0.13, speed: 0.65 + (m.acceptedQps / 2200) });
      }
    });

    // 4. Auth/API-Key & Content Guardrail (x = 0.8)
    const grGrp = new THREE.Group();
    grGrp.position.set(0.8, 0, 0);
    const grBase = createBeveledBox(1.5, 0.3, 2.5, 0.08, 0.02, mats.brushedDarkMetal);
    grBase.position.y = 0.15;
    // Dual laser scan frames: Amber Auth Gate + Cyan Content Safety Gate
    const authArch = makeBox(0.16, 2.25, 2.1, 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.35, opacity: 0.35, wireframeEdge: true, edgeColor: 0xfbbf24 });
    authArch.position.set(-0.32, 1.42, 0);
    const safeArch = makeBox(0.16, 2.25, 2.1, 0x06b6d4, { emissive: 0x06b6d4, emissiveIntensity: 0.35, opacity: 0.35, wireframeEdge: true, edgeColor: 0x38bdf8 });
    safeArch.position.set(0.32, 1.42, 0);
    const scanBeam = makeBox(0.06, 0.08, 1.95, 0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 0.95 });
    scanBeam.position.set(0.32, 1.4, 0);
    grGrp.add(grBase, authArch, safeArch, scanBeam);
    rootGroup.add(grGrp);
    registerPickable(grGrp, 'guardrail');
    addLabel([0.8, 2.95, 0], 'API-Key 鉴权 & 内容安全护栏', '#22d3ee');
    explodeParts.push({ obj: grGrp, base: grGrp.position.clone(), dir: new THREE.Vector3(0.25, 0.35, 0) });

    // 5. KV-Aware Smart Router (x = 3.1)
    const rtGrp = new THREE.Group();
    rtGrp.position.set(3.1, 0, 0);
    const rtBase = makeCylinder(THREE, 1.05, 1.18, 0.38, 0x1e293b, { segs: 6, metalness: 0.7 });
    rtBase.position.y = 0.19;
    const rtPrism = makeCylinder(THREE, 0.78, 0.78, 1.95, 0x10b981, {
      segs: 6, emissive: 0x10b981, emissiveIntensity: 0.35, opacity: 0.72
    });
    rtPrism.position.y = 1.38;
    const rtRotor = makeRing(THREE, 0.95, 1.16, 0x10b981, 0.72);
    rtRotor.position.y = 2.42;
    rtGrp.add(rtBase, rtPrism, rtRotor);
    rootGroup.add(rtGrp);
    registerPickable(rtGrp, 'kv_router');
    addLabel([3.1, 3.05, 0], `KV-Aware Router (命中率 ${m.kvHitPct}%)`, '#10b981');
    explodeParts.push({ obj: rtGrp, base: rtGrp.position.clone(), dir: new THREE.Vector3(0.7, 0.4, 0) });

    // 6. Four GPU Replica Pods + Failover Backup Node (x = 6.2)
    const repGrp = new THREE.Group();
    const podZ = [-3.3, -1.1, 1.1, 3.3];
    const podNames = ['Pod-0 · Code', 'Pod-1 · RAG', 'Pod-2 · Fin', 'Pod-3 · Legal'];
    let faultBeacon = null;

    podZ.forEach((z, idx) => {
      const isFailed = idx === m.failedPodIdx;
      const pod = new THREE.Group();
      pod.position.set(6.2, 0, z);

      const blade = createBeveledBox(2.15, 0.52, 1.55, 0.06, 0.016, isFailed ? mats.crimsonAlert : mats.brushedDarkMetal);
      blade.position.y = 0.26;
      const fins = createSkivedFinArray(1.5, 0.16, 1.25, 12, mats.chassisSteel, 'x');
      fins.position.set(-0.1, 0.60, 0);

      // Warm KV Cache Tower (height reflects KV hit efficiency)
      const kvH = isFailed ? 0.15 : 0.35 + (m.kvHitPct / 100) * 1.95;
      const kvCol = isFailed ? 0xf43f5e : tenantColors[idx];
      const kvBar = makeBox(0.55, kvH, 0.55, kvCol, { emissive: kvCol, emissiveIntensity: isFailed ? 0.85 : 0.45 });
      kvBar.position.set(-0.45, 0.68 + kvH / 2, 0);

      // Active Queue Depth Bar
      const qH = isFailed ? 0.12 : 0.25 + m.replicaLoads[idx] * 1.75;
      const qCol = m.replicaLoads[idx] > 0.82 ? 0xf59e0b : 0x38bdf8;
      const qBar = makeBox(0.45, qH, 0.45, qCol, { emissive: qCol, emissiveIntensity: 0.38 });
      qBar.position.set(0.45, 0.68 + qH / 2, 0);

      pod.add(blade, fins, kvBar, qBar);

      if (isFailed) {
        faultBeacon = makeCylinder(THREE, 0.22, 0.26, 0.42, 0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 1.0 });
        faultBeacon.position.set(0, 1.35, 0);
        pod.add(faultBeacon);
        addLabel([6.2, 2.15, z], 'Pod-2 XID 故障 · 已秒级熔断!', '#f43f5e');
      } else {
        addLabel([6.2, 0.95 + Math.max(kvH, qH), z], `${podNames[idx]} (${Math.round(m.replicaLoads[idx] * 100)}%)`, '#e2e8f0');
      }

      repGrp.add(pod);

      // Route conduits from KV Router -> each Replica
      const routeColor = isFailed ? 0x475569 : (params.routePolicy === 'prefix_aware' ? tenantColors[idx] : 0x38bdf8);
      const { mesh, curve } = makeTube(
        [[3.85, 1.45, 0], [4.65, 1.45, z * 0.62], [5.15, 0.95, z]],
        isFailed ? 0.03 : 0.052, routeColor, isFailed ? 0.28 : 0.78
      );
      rootGroup.add(mesh);

      if (!isFailed) {
        for (let k = 0; k < 3; k++) {
          const p = makePulsePacket(0.11, routeColor);
          rootGroup.add(p);
          animPackets.push({ mesh: p, curve, phase: k / 3 + idx * 0.22, speed: 0.58 + (m.acceptedQps / 2400) });
        }
      }
    });

    // Failover Backup Cluster Node (shown vividly in failover mode)
    if (params.routePolicy === 'failover') {
      const fb = new THREE.Group();
      fb.position.set(6.2, 0, 5.45);
      const fbBlade = createBeveledBox(2.15, 0.62, 1.55, 0.06, 0.016, mats.emeraldCore);
      fbBlade.position.y = 0.31;
      const fbCore = makeBox(1.2, 1.15, 0.9, 0x10b981, { emissive: 0x10b981, emissiveIntensity: 0.55, wireframeEdge: true });
      fbCore.position.y = 1.22;
      fb.add(fbBlade, fbCore);
      repGrp.add(fb);
      addLabel([6.2, 2.3, 5.45], '热备降级集群 (120ms 接管)', '#10b981');

      const { mesh, curve } = makeTube(
        [[3.75, 1.5, 0.45], [4.6, 2.3, 3.2], [5.2, 1.15, 5.45]],
        0.065, 0x10b981, 0.9
      );
      rootGroup.add(mesh);
      for (let k = 0; k < 4; k++) {
        const p = makePulsePacket(0.12, 0x10b981);
        rootGroup.add(p);
        animPackets.push({ mesh: p, curve, phase: k / 4, speed: 0.92 });
      }
    }

    rootGroup.add(repGrp);
    registerPickable(repGrp, 'gpu_replicas');
    explodeParts.push({ obj: repGrp, base: repGrp.position.clone(), dir: new THREE.Vector3(1.4, 0, 0) });

    ctx.modeState.animPackets = animPackets;
    ctx.modeState.explodeParts = explodeParts;
    ctx.modeState.scanBeam = scanBeam;
    ctx.modeState.rtRotor = rtRotor;
    ctx.modeState.faultBeacon = faultBeacon;
  },

  update(ctx, t) {
    const { animPackets, explodeParts, scanBeam, rtRotor, faultBeacon } = ctx.modeState;
    if (animPackets) {
      for (const pk of animPackets) {
        const u = (t * pk.speed + pk.phase) % 1;
        pk.curve.getPointAt(u, pk.mesh.position);
      }
    }
    if (scanBeam) {
      scanBeam.position.y = 1.4 + Math.sin(t * 3.8) * 0.85;
    }
    if (rtRotor) {
      rtRotor.rotation.z = t * 1.1;
    }
    if (faultBeacon) {
      const pulse = 0.65 + 0.55 * Math.sin(t * 9.0);
      faultBeacon.material.emissiveIntensity = pulse;
      faultBeacon.scale.setScalar(0.95 + 0.1 * Math.sin(t * 9.0));
    }
    if (explodeParts) {
      for (const ep of explodeParts) {
        ep.obj.position.copy(ep.base).addScaledVector(ep.dir, ctx.explode);
      }
    }
  },

  getInspector(params, selectedId) {
    const m = calcGatewayMetrics(params.routePolicy, params.qpsLoad);
    const nodeNotes = {
      ingress: {
        title: '多租户 API 流量入口与前缀特征',
        subtitle: 'Agent / RAG / 客服 / 代码补全四类长 System Prompt 流',
        eli5: '每个企业租户都有几千 Token 长的固定 System Prompt 和工具定义；传统随机轮询把同一租户打散到不同 GPU，白白重复算 Prefill！'
      },
      gateway: {
        title: 'AI Gateway 统一控制面',
        subtitle: 'Envoy AI Gateway · Kubernetes GIE (llm-d) · Higress · LiteLLM',
        eli5: '普通 HTTP 网关只懂 QPS，AI Gateway 懂 Token、懂模型、懂流式 SSE 与 KV Cache 拓扑，是 Token 工厂的总大门。'
      },
      ratelimiter: {
        title: 'TPM / RPM 令牌桶限流引擎',
        subtitle: `入站 ${m.qps} req/s · 放行 ${m.acceptedQps} req/s (${m.tpmMillion.toFixed(1)}M 有效 TPM) · 桶容量 ${m.qpsLimit} req/s`,
        eli5: '按 Token/分钟 (TPM) 而非单纯按请求数限流：一个 32K 上下文请求的算力消耗等于 100 个短问答，超过配额立即返回 429 防止拖垮整池。'
      },
      guardrail: {
        title: 'API-Key 鉴权与内容安全护栏',
        subtitle: '多租户 RBAC 凭证校验 · PII 脱敏 · 提示注入拦截 (~9 ms)',
        eli5: '像机场安检一样在请求进入昂贵 GPU 之前先验明身份、检查违规与提示注入，避免恶意长文本空耗算力。'
      },
      kv_router: {
        title: 'KV-Aware 智能路由器 (Radix 前缀亲和)',
        subtitle: `当前策略：${m.policyLabel} · KV 命中率 ${m.kvHitPct}%`,
        eli5: '路由器维护全集群热 KV 前缀索引，把相同 System Prompt 的请求直接送到已经缓存好该前缀的 GPU 节点，KV 命中率从随机 18% 飙升至 84%！'
      },
      gpu_replicas: {
        title: 'GPU 推理副本池与故障秒级熔断',
        subtitle: `健康副本 ${m.healthyReplicas}/4 · P95 TTFT ${m.p95TtftMs} ms`,
        eli5: '每个副本缓存不同租户的热前缀；一旦某节点触发 XID/OOM 故障，AI Gateway 熔断器在百毫秒级摘流并无缝切往备用集群。'
      }
    };
    const sel = nodeNotes[selectedId] || nodeNotes.kv_router;

    return {
      badges: ['Envoy AI Gateway', 'K8s GIE / llm-d', 'Prefix-Aware KV', m.throttledQps > 0 ? '429 ACTIVE' : 'SLA GREEN'],
      title: sel.title,
      subtitle: sel.subtitle,
      eli5: sel.eli5,
      kpis: [
        { k: 'KV 前缀命中率', v: `${m.kvHitPct}%`, s: `随机轮询基线 ${m.randomBaselineHitPct}%`, color: m.kvHitPct >= 70 ? '#10b981' : '#f59e0b' },
        { k: 'P95 首字延迟 TTFT', v: `${m.p95TtftMs} ms`, s: `较随机省 ${m.ttftSavedPct.toFixed(0)}%`, color: m.p95TtftMs < 180 ? '#10b981' : '#f59e0b' },
        { k: '有效 Token 吞吐', v: `${m.tpmMillion.toFixed(1)}M`, s: m.throttledQps > 0 ? `入站 ${m.incomingTpmMillion.toFixed(1)}M · 429 已限流` : 'Tokens / Min (TPM)', color: '#a855f7' },
        { k: '限流拒绝率 (429)', v: `${m.rejectRatePct.toFixed(1)}%`, s: m.throttledQps > 0 ? `丢弃 ${m.throttledQps} req/s` : '配额充裕无丢弃', color: m.throttledQps > 0 ? '#f43f5e' : '#38bdf8' }
      ],
      formula:
        `TTFT_p95 = T_gw_guardrail (${m.gwAndGuardrailMs} ms) + T_queue (${m.queueWaitMs} ms) + T_prefill_raw (240 ms) × (1 − 0.85 × KV_Hit)\n` +
        `         = ${m.gwAndGuardrailMs} + ${m.queueWaitMs} + ${m.effectivePrefillMs} = ${m.p95TtftMs} ms\n` +
        `Accepted TPM = min(${m.qps}, ${m.qpsLimit}) req/s × 60 s × 1,200 tok/req = ${m.tpmMillion.toFixed(2)} M Tokens/min` +
        (m.throttledQps > 0 ? ` (入站 ${m.incomingTpmMillion.toFixed(2)}M，已拦截 ${m.throttledQps} req/s 429 流量)` : '') +
        (m.failoverMs > 0 ? `\nFailover Circuit-Breaker: Pod-2 故障 → ${m.failoverMs} ms 内完成全量摘流与热备接管` : ''),
      deepPoints: [
        '<strong>Kubernetes Gateway API 原生扩展</strong>：Envoy AI Gateway 通过 <code>AIGatewayRoute</code> 与 <code>AIServiceBackend</code> CRD，以及 K8s GIE (<code>llm-d</code>) 的 Endpoint Picker，在 L7 网关层直接读取后端引擎暴露的 KV Cache 使用率与等待队列深度。',
        '<strong>Prefix-Aware vs Load-Aware 权衡</strong>：Prefix-Aware 将 KV 命中率从随机 18% 拉升至 84% 以上；但在单租户爆量时易产生热点，因此生产路由器（如 NVIDIA Dynamo Smart Router / Mooncake Conductor）会联合加权「前缀重合度 + 队列负载」动态调度。',
        '<strong>Token 级治理与模型级熔断</strong>：相比传统 HTTP 网关的 RPM 限流，AI Gateway 基于 Tokenizer 预估 + 流式响应实际 Token 回填实现精确 TPM 限流，并在节点 XID/超时时自动执行多模型/多可用区 Failover。'
      ]
    };
  }
};

// ============================================================================
// MODE 2: ② SLO 弹性扩缩容与多租户队列
// ============================================================================

const modeSloMultitenant = {
  id: 'slo_multitenant',
  label: '② SLO 弹性扩缩与多租户队列',
  camera: [0.4, 7.2, 15.8],
  target: [0.2, 2.0, 0],
  controls: [
    {
      key: 'vipRatio',
      type: 'range',
      label: '实时 VIP 流量占比 (vs 离线 Batch)',
      min: 20,
      max: 80,
      step: 5,
      format: (v) => `${v}% VIP / ${100 - v}% Batch`
    },
    {
      key: 'sloMode',
      type: 'select',
      label: '多租户调度与扩缩容架构',
      options: [
        { value: 'fifo', label: '混排无隔离 (VIP 被拖垮!)' },
        { value: 'priority_slo', label: 'VIP/Batch 优先级队列 + SLO 弹性扩缩' }
      ]
    }
  ],
  nodes: [
    { id: 'dual_lanes', name: '双轨流量车道 (VIP vs Batch)', short: '黄金实时 Chat (<300ms) vs 青色 24h Batch', color: '#f59e0b', camera: [-9.0, 5.4, 7.5], target: [-6.5, 1.5, 0] },
    { id: 'queue_scheduler', name: '多租户队列与抢占调度器', short: 'FIFO 队头阻塞 vs 优先级抢占 + Dynamo Planner', color: '#a855f7', camera: [-2.8, 5.4, 8.2], target: [-2.4, 1.6, 0] },
    { id: 'elastic_cluster', name: 'SLO 弹性 GPU 推理集群', short: '按 TTFT/TPOT 弹性扩缩 · Batch 静默填谷', color: '#10b981', camera: [3.2, 6.2, 9.2], target: [2.6, 1.4, 0] },
    { id: 'slo_ceiling', name: '300ms TTFT SLO 红线监测塔', short: '实时监控 VIP P99 是否击穿 SLA 天花板', color: '#f43f5e', camera: [8.8, 5.6, 8.2], target: [6.4, 2.2, 0] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, addLabel, registerPickable, makeBox, makeTube, makePulsePacket } = ctx;
    const mats = buildOpsMats(THREE);
    const m = calcSloMetrics(params.vipRatio, params.sloMode);
    const isFifo = params.sloMode === 'fifo';

    ctx.setTelemetry(
      `SLO SCHEDULER | ${m.modeName} | VIP P99 TTFT ${m.vipP99TtftMs}ms (限${m.ttftSloMs}ms) | TPOT ${m.vipP99TpotMs}ms | 活跃 ${m.activeGpus} GPUs`
    );

    const explodeParts = [];
    const animPackets = [];
    const pulseMeshes = [];

    // 1. Dual Traffic Lanes (x = -6.8)
    const laneGrp = new THREE.Group();
    laneGrp.position.set(-6.8, 0, 0);

    // Gold VIP Lane (z = -2.2)
    const vipRoad = createBeveledBox(2.4, 0.22, 1.7, 0.06, 0.015, mats.brushedDarkMetal);
    vipRoad.position.set(0, 0.11, -2.2);
    const vipStripe = makeBox(2.2, 0.06, 0.16, 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.85 });
    vipStripe.position.set(0, 0.24, -2.2);
    const vipGate = makeBox(0.28, 1.35, 1.6, 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.4, opacity: 0.35, wireframeEdge: true });
    vipGate.position.set(-0.9, 0.9, -2.2);

    // Cyan Offline Batch Lane (z = +2.2)
    const batchRoad = createBeveledBox(2.4, 0.22, 1.7, 0.06, 0.015, mats.brushedDarkMetal);
    batchRoad.position.set(0, 0.11, 2.2);
    const batchStripe = makeBox(2.2, 0.06, 0.16, 0x06b6d4, { emissive: 0x06b6d4, emissiveIntensity: 0.8 });
    batchStripe.position.set(0, 0.24, 2.2);
    const batchGate = makeBox(0.28, 1.35, 1.6, 0x06b6d4, { emissive: 0x06b6d4, emissiveIntensity: 0.4, opacity: 0.35, wireframeEdge: true });
    batchGate.position.set(-0.9, 0.9, 2.2);

    laneGrp.add(vipRoad, vipStripe, vipGate, batchRoad, batchStripe, batchGate);
    rootGroup.add(laneGrp);
    registerPickable(laneGrp, 'dual_lanes');
    addLabel([-6.8, 1.9, -2.2], `黄金 VIP 实时对话 (${m.vipPct}% · <300ms)`, '#fbbf24');
    addLabel([-6.8, 1.9, 2.2], `青色离线 Batch API (${m.batchPct}% · 24h SLA)`, '#22d3ee');
    explodeParts.push({ obj: laneGrp, base: laneGrp.position.clone(), dir: new THREE.Vector3(-1.4, 0, 0) });

    // 2. Queue & Preemption Scheduler (x = -2.3)
    const qGrp = new THREE.Group();
    qGrp.position.set(-2.3, 0, 0);

    if (isFifo) {
      // Single congested FIFO tunnel where huge Cyan Batch cubes jam Gold VIP spheres!
      const fifoTunnel = makeBox(3.4, 1.65, 2.0, 0xf43f5e, {
        emissive: 0xf43f5e, emissiveIntensity: 0.22, opacity: 0.2, wireframeEdge: true, edgeColor: 0xf43f5e
      });
      fifoTunnel.position.y = 1.05;
      const fifoBase = createBeveledBox(3.6, 0.28, 2.4, 0.08, 0.02, mats.crimsonAlert);
      fifoBase.position.y = 0.14;
      qGrp.add(fifoBase, fifoTunnel);

      // Visual congested blocks stuck inside FIFO queue (Head-of-Line Blocking!)
      for (let i = 0; i < 4; i++) {
        const bigBatch = makeBox(0.58, 0.72, 1.15, 0x06b6d4, { emissive: 0x0891b2, emissiveIntensity: 0.45 });
        bigBatch.position.set(-1.1 + i * 0.74, 0.72, 0);
        qGrp.add(bigBatch);
        const stuckVip = makePulsePacket(0.16, 0xfbbf24);
        stuckVip.position.set(-1.46 + i * 0.74, 0.72, (i % 2 === 0 ? -0.35 : 0.35));
        qGrp.add(stuckVip);
        pulseMeshes.push(stuckVip);
      }

      // Merging pipes into single clogged FIFO chute
      const pVip = makeTube([[-5.6, 0.65, -2.2], [-4.4, 0.65, -1.2], [-3.8, 0.65, 0]], 0.055, 0xf59e0b, 0.78);
      const pBat = makeTube([[-5.6, 0.65, 2.2], [-4.4, 0.65, 1.2], [-3.8, 0.65, 0]], 0.075, 0x06b6d4, 0.78);
      const pOut = makeTube([[-0.5, 0.65, 0], [0.7, 0.65, 0]], 0.07, 0xf43f5e, 0.8);
      rootGroup.add(pVip.mesh, pBat.mesh, pOut.mesh);
      for (let k = 0; k < 4; k++) {
        const s1 = makePulsePacket(0.12, 0xfbbf24);
        rootGroup.add(s1);
        animPackets.push({ mesh: s1, curve: pVip.curve, phase: k / 4, speed: 0.25 }); // Slow crawled speed!
        const s2 = makeBox(0.26, 0.26, 0.26, 0x06b6d4, { emissive: 0x06b6d4, emissiveIntensity: 0.6 });
        rootGroup.add(s2);
        animPackets.push({ mesh: s2, curve: pBat.curve, phase: k / 4, speed: 0.22 });
        const s3 = makePulsePacket(0.13, 0xf43f5e);
        rootGroup.add(s3);
        animPackets.push({ mesh: s3, curve: pOut.curve, phase: k / 4, speed: 0.26 });
      }
      addLabel([-2.3, 2.45, 0], '单 FIFO 队列 · 大 Batch 队头阻塞!', '#f43f5e');
    } else {
      // Isolated Dual Priority Lanes: Elevated Gold Express Bypass + Cyan Batch Reservoir + Dynamo Planner
      const vipBridge = createBeveledBox(3.4, 0.24, 1.35, 0.06, 0.015, mats.nvGold);
      vipBridge.position.set(0, 1.75, -1.85);
      const vipRails = makeBox(3.3, 0.52, 1.25, 0xf59e0b, { opacity: 0.16, wireframeEdge: true, edgeColor: 0xfbbf24 });
      vipRails.position.set(0, 2.15, -1.85);

      const batchTank = createBeveledBox(3.2, 0.35, 1.75, 0.06, 0.015, mats.brushedDarkMetal);
      batchTank.position.set(0, 0.18, 1.85);
      const batchGlass = makeBox(3.0, 1.05, 1.55, 0x06b6d4, { opacity: 0.22, wireframeEdge: true, edgeColor: 0x22d3ee });
      batchGlass.position.set(0, 0.88, 1.85);

      // Dynamo SLA Planner Controller Bridge
      const planner = createBeveledBox(1.3, 0.95, 1.25, 0.08, 0.02, mats.purpleCore);
      planner.position.set(0, 0.65, 0);
      qGrp.add(vipBridge, vipRails, batchTank, batchGlass, planner);

      // Fast Gold VIP Express Stream
      const pVip = makeTube([[-5.6, 0.65, -2.2], [-4.1, 1.98, -1.85], [-0.4, 1.98, -1.85], [0.9, 1.15, -1.6]], 0.055, 0xfbbf24, 0.88);
      // Controlled Cyan Batch Valley-Filling Stream
      const pBat = makeTube([[-5.6, 0.65, 2.2], [-4.0, 0.65, 1.85], [-0.5, 0.65, 1.85], [0.9, 0.65, 1.85]], 0.065, 0x06b6d4, 0.72);
      rootGroup.add(pVip.mesh, pBat.mesh);

      const vipSpd = 0.88;
      for (let k = 0; k < 6; k++) {
        const s = makePulsePacket(0.12, 0xfbbf24);
        rootGroup.add(s);
        animPackets.push({ mesh: s, curve: pVip.curve, phase: k / 6, speed: vipSpd });
      }
      for (let k = 0; k < 4; k++) {
        const c = makeBox(0.24, 0.24, 0.24, 0x06b6d4, { emissive: 0x06b6d4, emissiveIntensity: 0.6 });
        rootGroup.add(c);
        animPackets.push({ mesh: c, curve: pBat.curve, phase: k / 4, speed: 0.44 });
      }
      addLabel([-2.3, 2.85, -1.85], 'VIP 高优直通抢占通道', '#fbbf24');
      addLabel([-2.3, 1.85, 1.85], 'Batch 弹性削峰蓄水池', '#22d3ee');
      addLabel([-2.3, 1.55, 0], 'SLA Planner 弹性扩缩', '#c084fc');
    }

    rootGroup.add(qGrp);
    registerPickable(qGrp, 'queue_scheduler');
    explodeParts.push({ obj: qGrp, base: qGrp.position.clone(), dir: new THREE.Vector3(-0.3, 0.35, 0) });

    // 3. Dynamic Elastic GPU Cluster (8 nodes in 2x4 grid at x = 2.6)
    const cluGrp = new THREE.Group();
    cluGrp.position.set(2.6, 0, 0);
    const deck = createBeveledBox(4.3, 0.22, 6.2, 0.1, 0.02, mats.darkPlastic);
    deck.position.y = 0.11;
    cluGrp.add(deck);

    const vipNodeCount = isFifo
      ? Math.max(1, Math.round((m.vipPct / 100) * m.activeNodes))
      : Math.max(2, Math.round((m.vipPct / 100) * m.activeNodes));

    for (let i = 0; i < 8; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const nx = (col - 0.5) * 1.95;
      const nz = (row - 1.5) * 1.42;
      const isActive = i < m.activeNodes;
      const isVipNode = isActive && i < vipNodeCount;

      const nodeH = isActive ? (isFifo ? 0.95 : 1.25) : 0.24;
      const nodeMat = !isActive
        ? mats.darkPlastic
        : isFifo
          ? mats.crimsonAlert
          : isVipNode
            ? mats.emeraldCore
            : mats.cyanCore;

      const pod = createBeveledBox(1.55, nodeH, 1.12, 0.06, 0.015, nodeMat);
      pod.position.set(nx, 0.22 + nodeH / 2, nz);
      cluGrp.add(pod);

      if (isActive) {
        const fin = createSkivedFinArray(1.15, 0.14, 0.86, 8, mats.chassisSteel, 'x');
        fin.position.set(nx, 0.22 + nodeH + 0.07, nz);
        cluGrp.add(fin);

        // Utilization bar on top of each active GPU node
        const uColor = isFifo ? 0xf43f5e : (isVipNode ? 0xfbbf24 : 0x22d3ee);
        const uBar = makeBox(1.1, 0.16, 0.22, uColor, { emissive: uColor, emissiveIntensity: 0.75 });
        uBar.position.set(nx, 0.22 + nodeH + 0.24, nz);
        cluGrp.add(uBar);
      }
    }

    rootGroup.add(cluGrp);
    registerPickable(cluGrp, 'elastic_cluster');
    addLabel(
      [2.6, 2.35, 0],
      isFifo ? `固定 4 节点混跑 (32 GPU · 利用率 ${m.clusterUtilPct}%)` : `SLO 弹性扩容 ${m.activeNodes} 节点 (${m.activeGpus} GPU · 填谷 ${m.batchValleyFillPct}%)`,
      isFifo ? '#f43f5e' : '#10b981'
    );
    explodeParts.push({ obj: cluGrp, base: cluGrp.position.clone(), dir: new THREE.Vector3(0.6, 0, 0) });

    // 4. 3D SLO Ceiling Glass Plane + Live P99 TTFT Meter Pillar (x = 6.5)
    const sloGrp = new THREE.Group();
    sloGrp.position.set(6.5, 0, 0);
    const sloBase = createBeveledBox(2.2, 0.28, 3.6, 0.08, 0.02, mats.brushedDarkMetal);
    sloBase.position.y = 0.14;

    // Reference SLO Ceiling Plane at y = 2.4 (represents 300ms TTFT ceiling!)
    const ceilingY = 2.4;
    const ceilingPlane = makeBox(2.3, 0.05, 3.4, m.vipSloMet ? 0x10b981 : 0xf43f5e, {
      emissive: m.vipSloMet ? 0x10b981 : 0xf43f5e,
      emissiveIntensity: 0.55,
      opacity: 0.32,
      wireframeEdge: true,
      edgeColor: m.vipSloMet ? 0x34d399 : 0xfb7185
    });
    ceilingPlane.position.y = ceilingY;

    // Live P99 TTFT Pillar: scale 300ms -> 2.12 units above base (0.28 + 2.12 = 2.40)
    const ttftH = Math.min(4.8, (m.vipP99TtftMs / m.ttftSloMs) * 2.12);
    const ttftCol = m.vipSloMet ? 0x10b981 : 0xf43f5e;
    const ttftPillar = makeBox(0.75, ttftH, 0.75, ttftCol, { emissive: ttftCol, emissiveIntensity: 0.55 });
    ttftPillar.position.set(0, 0.28 + ttftH / 2, -0.75);

    // Live P99 TPOT Pillar: scale 35ms -> 2.12 units
    const tpotH = Math.min(4.4, (m.vipP99TpotMs / m.tpotSloMs) * 2.12);
    const tpotCol = m.vipP99TpotMs <= m.tpotSloMs ? 0x38bdf8 : 0xf43f5e;
    const tpotPillar = makeBox(0.75, tpotH, 0.75, tpotCol, { emissive: tpotCol, emissiveIntensity: 0.45 });
    tpotPillar.position.set(0, 0.28 + tpotH / 2, 0.75);

    sloGrp.add(sloBase, ceilingPlane, ttftPillar, tpotPillar);
    rootGroup.add(sloGrp);
    registerPickable(sloGrp, 'slo_ceiling');
    addLabel([6.5, ceilingY + 0.35, -1.55], 'SLO 红线天花板 (TTFT<300ms / TPOT<35ms)', m.vipSloMet ? '#10b981' : '#f43f5e');
    addLabel([6.5, 0.45 + ttftH, -0.75], `VIP P99 TTFT: ${m.vipP99TtftMs}ms`, m.vipSloMet ? '#10b981' : '#f43f5e');
    addLabel([6.5, 0.45 + tpotH, 0.75], `TPOT: ${m.vipP99TpotMs}ms`, tpotCol === 0x38bdf8 ? '#38bdf8' : '#f43f5e');
    explodeParts.push({ obj: sloGrp, base: sloGrp.position.clone(), dir: new THREE.Vector3(1.5, 0.25, 0) });

    ctx.modeState.animPackets = animPackets;
    ctx.modeState.explodeParts = explodeParts;
    ctx.modeState.pulseMeshes = pulseMeshes;
    ctx.modeState.ttftPillar = ttftPillar;
    ctx.modeState.vipSloMet = m.vipSloMet;
  },

  update(ctx, t) {
    const { animPackets, explodeParts, pulseMeshes, ttftPillar, vipSloMet } = ctx.modeState;
    if (animPackets) {
      for (const pk of animPackets) {
        const u = (t * pk.speed + pk.phase) % 1;
        pk.curve.getPointAt(u, pk.mesh.position);
      }
    }
    if (pulseMeshes) {
      for (let i = 0; i < pulseMeshes.length; i++) {
        pulseMeshes[i].position.y = 0.72 + Math.sin(t * 7 + i) * 0.08;
      }
    }
    if (ttftPillar && !vipSloMet) {
      ttftPillar.material.emissiveIntensity = 0.45 + 0.45 * Math.abs(Math.sin(t * 5.2));
    }
    if (explodeParts) {
      for (const ep of explodeParts) {
        ep.obj.position.copy(ep.base).addScaledVector(ep.dir, ctx.explode);
      }
    }
  },

  getInspector(params, selectedId) {
    const m = calcSloMetrics(params.vipRatio, params.sloMode);
    const isFifo = params.sloMode === 'fifo';
    const notes = {
      dual_lanes: {
        title: '双轨流量画像：实时 VIP vs 离线 Batch',
        subtitle: `当前流量配比：${m.vipPct}% 黄金 VIP · ${m.batchPct}% 离线 Batch API`,
        eli5: '在线对话用户等超过 300ms 就会明显感到卡顿，而夜间/异步 Batch API 只要 24 小时内跑完就行——把两种截然不同的 SLA 混排是 Token 工厂最常见的惨案！'
      },
      queue_scheduler: {
        title: isFifo ? 'FIFO 混排队列：灾难级队头阻塞' : 'VIP 优先级抢占 + SLA Planner 调度器',
        subtitle: isFifo ? '大 Prompt Batch 堵死通道，VIP 被迫陪跑' : `每分钟智能抢占 ~${m.preemptionsPerMin} 次 · 实时保障 TTFT/TPOT`,
        eli5: isFifo
          ? '就像救护车被堵在满载货柜车的单行道后方：几个 32K 长文 Batch Prefill 瞬间把 VIP 首字延迟拖爆到 1 秒以上。'
          : '给黄金 VIP 开辟独立高优快车道并支持瞬时抢占 Batch Prefill；一旦算力出现空窗，青色 Batch 自动静默填谷！'
      },
      elastic_cluster: {
        title: 'SLO 驱动的弹性 GPU 推理集群',
        subtitle: `活跃节点 ${m.activeNodes} × 8 = ${m.activeGpus} GPUs · 集群利用率 ${m.clusterUtilPct}%`,
        eli5: '传统 K8s HPA 看 CPU/GPU 利用率扩容太迟钝；NVIDIA Dynamo Planner 直接盯紧 TTFT/TPOT 延迟指标，分别弹性扩缩 Prefill 与 Decode 池。'
      },
      slo_ceiling: {
        title: 'VIP P99 SLO 红线监控塔',
        subtitle: m.vipSloMet ? '✅ VIP P99 TTFT 与 TPOT 双双稳守绿区' : '🚨 VIP P99 严重击穿 300ms / 35ms SLO 红线!',
        eli5: m.vipSloMet
          ? `VIP P99 TTFT 稳定在 ${m.vipP99TtftMs} ms（红线 300 ms 以内），TPOT 仅 ${m.vipP99TpotMs} ms，同时 Batch 填谷率高达 ${m.batchValleyFillPct}%！`
          : `VIP P99 TTFT 飙升至 ${m.vipP99TtftMs} ms（超标 ${m.sloBreachRatio.toFixed(1)}×），必须切换优先级队列与 SLO 弹性扩缩容！`
      }
    };
    const sel = notes[selectedId] || notes.slo_ceiling;

    return {
      badges: [m.vipSloMet ? 'SLO PASSED' : 'SLO BREACH!', 'Kueue Priority', 'Dynamo Planner', `${m.activeGpus} GPUs`],
      title: sel.title,
      subtitle: sel.subtitle,
      eli5: sel.eli5,
      kpis: [
        { k: 'VIP P99 TTFT', v: `${m.vipP99TtftMs} ms`, s: `SLO  Ceiling < ${m.ttftSloMs} ms`, color: m.vipSloMet ? '#10b981' : '#f43f5e' },
        { k: 'VIP P99 TPOT', v: `${m.vipP99TpotMs} ms`, s: `SLO Ceiling < ${m.tpotSloMs} ms`, color: m.vipP99TpotMs <= m.tpotSloMs ? '#38bdf8' : '#f43f5e' },
        { k: '弹性活跃算力', v: `${m.activeGpus} GPU`, s: `${m.activeNodes} × 8-GPU 节点`, color: '#a855f7' },
        { k: '集群综合利用率', v: `${m.clusterUtilPct}%`, s: `Batch 填谷效率 ${m.batchValleyFillPct}%`, color: '#f59e0b' }
      ],
      formula:
        `Interactive VIP SLO: P99(TTFT) < 300 ms  AND  P99(TPOT) < 35 ms (≥ 28.6 tok/s/user)\n` +
        `Current Mode [${m.modeName}]:\n` +
        `  P99 TTFT = ${m.vipP99TtftMs} ms (${(m.sloBreachRatio * 100).toFixed(0)}% of ceiling) | P99 TPOT = ${m.vipP99TpotMs} ms\n` +
        `  Active Pool = ${m.activeGpus} GPUs | Batch Valley Fill = ${m.batchValleyFillPct}%`,
      deepPoints: [
        '<strong>为什么不能只用 GPU 利用率做 HPA？</strong>：大模型 Decode 阶段受显存带宽瓶颈限制，即使 GPU SM 利用率仅 30%，TPOT 也可能因 Batch 过大突破 35ms 红线；NVIDIA Dynamo Planner 因此直接采用 TTFT 与 ITL/TPOT 作为弹性扩缩容信号。',
        '<strong>Prefill-Decode 干扰与抢占</strong>：在未隔离的混排引擎中，一个 32K Token 的离线 Batch Prefill 会独占算力数百毫秒，导致所有正在流式输出的 VIP 请求同时卡顿（Generation Stall）。',
        '<strong>Mooncake Early Rejection 过载保护</strong>：当突发 VIP 洪峰超出弹性扩容速度时，调度器提前预测请求是否能在 TTFT/TBT SLO 内完成，果断早拒不可服务流量，防止全池雪崩。'
      ]
    };
  }
};

// ============================================================================
// MODE 3: ③ 全链路可观测与慢请求下钻
// ============================================================================

const modeObservability = {
  id: 'observability',
  label: '③ 全链路可观测与慢请求下钻',
  camera: [2.2, 5.8, 14.8],
  target: [0.8, 3.8, 0],
  controls: [
    {
      key: 'faultRoot',
      type: 'select',
      label: '注入慢请求根因场景 (Fault Injection)',
      options: [
        { value: 'healthy', label: '全链路健康' },
        { value: 'gw_queue', label: '网关排队积压' },
        { value: 'kv_evict', label: 'KV 显存打满频繁重算' },
        { value: 'moe_tail', label: 'MoE All-to-All 长尾' },
        { value: 'gpu_xid', label: 'GPU 温度降频 / XID 故障' }
      ]
    }
  ],
  nodes: [
    { id: 'api_gateway', name: 'L1 · API Gateway 入口 Span', short: 'Envoy AI Gateway / GIE 鉴权与队列耗时', color: '#a855f7', camera: [1.5, 8.2, 9.5], target: [0.6, 7.2, 0] },
    { id: 'smart_router', name: 'L2 · Smart Router 路由 Span', short: 'Radix KV 索引匹配与后端选路耗时', color: '#38bdf8', camera: [1.5, 6.6, 9.5], target: [0.6, 5.6, 0] },
    { id: 'kv_manager', name: 'L3 · KV Cache Manager Span', short: 'KVBM / LMCache / NIXL 显存命中与卸载', color: '#10b981', camera: [1.5, 5.0, 9.5], target: [0.6, 4.0, 0] },
    { id: 'infer_kernel', name: 'L4 · GPU/NPU Inference Kernel', short: 'FlashAttention · MoE DeepEP / NCCL / HCCL', color: '#f59e0b', camera: [1.5, 3.4, 9.5], target: [0.6, 2.4, 0] },
    { id: 'hw_telemetry', name: 'L5 · 硬件遥测 DCGM & npu-exporter', short: 'DCGM_FI_DEV_GPU_TEMP / XID / Ascend DCMI', color: '#f43f5e', camera: [1.5, 2.2, 9.8], target: [0.6, 0.8, 0] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, addLabel, registerPickable, makeBox, makeTube, makePulsePacket } = ctx;
    const mats = buildOpsMats(THREE);
    const m = calcTraceMetrics(params.faultRoot);

    ctx.setTelemetry(
      `OTEL GENAI TRACE | ${m.status} | TTFT ${m.ttftMs} ms | TPOT ${m.tpotMs} ms | GPU ${m.gpuTempC}°C | XID: ${m.xidCode}`
    );

    const layerColors = [0xa855f7, 0x38bdf8, 0x10b981, 0xf59e0b, 0x6366f1];
    const baseY = [7.2, 5.6, 4.0, 2.4, 0.8];
    const explodeParts = [];
    let faultSlab = null;

    // 5-Layer Vertical OTel Trace Stack + Right-Side 3D Gantt Waterfall
    let cumulativeOffset = 0;
    const maxSpanScale = 950; // maps ms to 3D bar width

    m.spans.forEach((sp, i) => {
      const isFault = sp.id === m.faultLayer;
      const col = isFault ? 0xf43f5e : layerColors[i];
      const y = baseY[i];

      const grp = new THREE.Group();
      grp.position.set(-1.5, y, 0);

      // Machined translucent telemetry slab
      const slab = createBeveledBox(4.0, 0.34, 2.7, 0.1, 0.02, isFault ? mats.crimsonAlert : mats.brushedDarkMetal);
      const glowFrame = makeBox(4.08, 0.38, 2.78, col, {
        emissive: col, emissiveIntensity: isFault ? 0.85 : 0.32, opacity: isFault ? 0.34 : 0.18, wireframeEdge: true, edgeColor: col
      });
      const nodeCore = makeBox(1.15, 0.48, 1.15, col, { emissive: col, emissiveIntensity: isFault ? 0.95 : 0.45 });
      nodeCore.position.y = 0.24;

      // Side 3D Gantt Waterfall Span Bar (positioned along +X relative to slab)
      const barLen = Math.max(0.28, Math.min(5.2, (sp.ms / maxSpanScale) * 5.2 + (sp.ms > 0 ? 0.18 : 0)));
      const startX = 2.6 + Math.min(3.2, (cumulativeOffset / Math.max(100, m.ttftMs)) * 2.8);
      const spanBar = makeBox(barLen, 0.38, 0.56, col, {
        emissive: col, emissiveIntensity: isFault ? 0.92 : 0.48
      });
      spanBar.position.set(startX + barLen / 2, 0.08, 0);

      // Connector beam from slab to waterfall bar
      const bridge = makeBox(startX - 2.0, 0.05, 0.08, col, { emissive: col, emissiveIntensity: 0.45, opacity: 0.55 });
      bridge.position.set(2.0 + (startX - 2.0) / 2, 0.08, 0);

      grp.add(slab, glowFrame, nodeCore, spanBar, bridge);

      if (isFault) {
        const ring = makeRing(THREE, 1.35, 1.65, 0xf43f5e, 0.85);
        ring.position.y = 0.22;
        grp.add(ring);
        faultSlab = glowFrame;
      }

      rootGroup.add(grp);
      registerPickable(grp, sp.id);

      const lblCol = isFault ? '#f43f5e' : `#${layerColors[i].toString(16).padStart(6, '0')}`;
      addLabel([-1.5, y + 0.65, 1.2], `L${i + 1} ${sp.name}`, lblCol);
      addLabel([-1.5 + startX + barLen + 0.35, y + 0.28, 0], isFault ? `🔥 ${sp.ms} ms (根因!)` : `${sp.ms} ms`, lblCol);

      explodeParts.push({ obj: grp, base: grp.position.clone(), dir: new THREE.Vector3(0, (2 - i) * 0.65, 0) });
      cumulativeOffset += sp.ms;
    });

    // Vertical Trace Spine & Descending Request Beacon
    const spine = makeTube([[-1.5, 8.2, 0], [-1.5, 0.8, 0]], 0.065, m.faultLayer ? 0xf43f5e : 0x38bdf8, 0.72);
    rootGroup.add(spine.mesh);

    const traceBeads = [];
    for (let k = 0; k < 4; k++) {
      const b = makePulsePacket(0.16, m.faultLayer ? 0xfb7185 : 0x38bdf8);
      rootGroup.add(b);
      traceBeads.push({ mesh: b, phase: k / 4 });
    }

    // Left-Side Hardware Exporter Telemetry Pillars (DCGM Temp + HBM + XID Siren)
    const hwMon = new THREE.Group();
    hwMon.position.set(-5.8, 0, 0.4);
    const monDeck = createBeveledBox(2.3, 0.26, 3.8, 0.08, 0.02, mats.brushedDarkMetal);
    monDeck.position.y = 0.13;

    // Temp Gauge
    const tempH = Math.max(0.5, ((m.gpuTempC - 30) / 70) * 3.8);
    const tempCol = m.gpuTempC >= 82 ? 0xf43f5e : m.gpuTempC >= 72 ? 0xf59e0b : 0x10b981;
    const tempBar = makeCylinder(THREE, 0.28, 0.28, tempH, tempCol, { emissive: tempCol, emissiveIntensity: 0.65 });
    tempBar.position.set(0, 0.26 + tempH / 2, -1.15);

    // HBM Gauge
    const hbmH = (m.hbmUtilPct / 100) * 3.8;
    const hbmCol = m.hbmUtilPct >= 92 ? 0xf43f5e : 0x06b6d4;
    const hbmBar = makeCylinder(THREE, 0.28, 0.28, hbmH, hbmCol, { emissive: hbmCol, emissiveIntensity: 0.55 });
    hbmBar.position.set(0, 0.26 + hbmH / 2, 0);

    // TPOT Gauge
    const tpotH = Math.min(4.2, (m.tpotMs / 100) * 4.0);
    const tpotCol = m.tpotMs > 35 ? 0xf43f5e : 0xa855f7;
    const tpotBar = makeCylinder(THREE, 0.28, 0.28, tpotH, tpotCol, { emissive: tpotCol, emissiveIntensity: 0.55 });
    tpotBar.position.set(0, 0.26 + tpotH / 2, 1.15);

    hwMon.add(monDeck, tempBar, hbmBar, tpotBar);
    rootGroup.add(hwMon);
    registerPickable(hwMon, 'hw_telemetry');
    addLabel([-5.8, 0.5 + tempH, -1.15], `DCGM 温度 ${m.gpuTempC}°C`, tempCol === 0xf43f5e ? '#f43f5e' : '#10b981');
    addLabel([-5.8, 0.5 + hbmH, 0], `HBM ${m.hbmUtilPct}%`, hbmCol === 0xf43f5e ? '#f43f5e' : '#22d3ee');
    addLabel([-5.8, 0.5 + tpotH, 1.15], `TPOT ${m.tpotMs}ms`, tpotCol === 0xf43f5e ? '#f43f5e' : '#c084fc');
    explodeParts.push({ obj: hwMon, base: hwMon.position.clone(), dir: new THREE.Vector3(-1.3, 0, 0) });

    ctx.modeState.spineCurve = spine.curve;
    ctx.modeState.traceBeads = traceBeads;
    ctx.modeState.faultSlab = faultSlab;
    ctx.modeState.explodeParts = explodeParts;
  },

  update(ctx, t) {
    const { spineCurve, traceBeads, faultSlab, explodeParts } = ctx.modeState;
    if (spineCurve && traceBeads) {
      for (const b of traceBeads) {
        const u = (t * 0.42 + b.phase) % 1;
        spineCurve.getPointAt(u, b.mesh.position);
      }
    }
    if (faultSlab) {
      faultSlab.material.emissiveIntensity = 0.5 + 0.55 * Math.abs(Math.sin(t * 6.5));
    }
    if (explodeParts) {
      for (const ep of explodeParts) {
        ep.obj.position.copy(ep.base).addScaledVector(ep.dir, ctx.explode);
      }
    }
  },

  getInspector(params, selectedId) {
    const m = calcTraceMetrics(params.faultRoot);
    const activeSpan = m.spans.find((s) => s.id === selectedId) || m.faultSpan || m.spans[0];

    return {
      badges: ['OTel GenAI', 'Prometheus', 'NVIDIA DCGM', 'Ascend npu-exporter'],
      title: `${activeSpan.name}`,
      subtitle: `${m.status} · 本层耗时 ${activeSpan.ms} ms（基线 ${activeSpan.baselineMs} ms）`,
      eli5: `${m.rootSummary} —— 当前模块状态：${activeSpan.note}`,
      kpis: [
        { k: 'gen_ai.server TTFT', v: `${m.ttftMs} ms`, s: m.faultSpan ? `根因占比 ${m.faultSharePct.toFixed(1)}%` : '全链路健康基线', color: m.ttftMs > 300 ? '#f43f5e' : '#10b981' },
        { k: 'gen_ai.server TPOT', v: `${m.tpotMs} ms`, s: `${(1000 / m.tpotMs).toFixed(1)} tok/s/user`, color: m.tpotMs > 35 ? '#f43f5e' : '#38bdf8' },
        { k: 'DCGM 温度 / XID', v: `${m.gpuTempC}°C`, s: `XID: ${m.xidCode}`, color: m.gpuTempC >= 82 ? '#f43f5e' : '#10b981' },
        { k: 'HBM / NPU 链路', v: `${m.hbmUtilPct}%`, s: m.npuLink, color: m.hbmUtilPct >= 92 ? '#f43f5e' : '#a855f7' }
      ],
      formula:
        `OTel GenAI Trace Waterfall (TTFT = Σ Layer Spans):\n` +
        m.spans.map((s, idx) => `  L${idx + 1} ${s.id.padEnd(13)} : ${String(s.ms).padStart(4)} ms ${s.id === m.faultLayer ? '◀ ROOT CAUSE' : ''}`).join('\n') +
        `\nTotal gen_ai.server.time_to_first_token = ${m.ttftMs} ms\n` +
        `SRE 处置动作：${m.sreAction}`,
      deepPoints: [
        '<strong>OpenTelemetry GenAI 语义规范</strong>：将 <code>gen_ai.server.time_to_first_token</code> 与 <code>gen_ai.server.time_per_output_token</code> 与分布式 TraceID 绑定，穿透 Gateway → Smart Router → Prefill → NIXL/RDMA KV Transfer → Decode，让 SRE 3 秒区分「排队慢」「KV 重算慢」还是「算子/网络慢」。',
        '<strong>NVIDIA DCGM Exporter (<code>DCGM_FI_*</code>)</strong>：实时暴露 SM 占用率、Tensor Core 活跃度、<code>DCGM_FI_DEV_FB_USED</code> 显存占用、NVLink 吞吐、板卡功耗、<code>DCGM_FI_DEV_GPU_TEMP</code> 及 XID / ECC 错误，是识别「慢卡/灰卡」的最后防线。',
        '<strong>华为 MindCluster <code>npu-exporter</code></strong>：通过 <code>DCMI</code> 与 <code>hccn_tool</code> 暴露达芬奇 AIC/AIV 核利用率、HBM/DDR 占用、vNPU 切片指标、HCCS/RoCE/UB 光模块与链路健康码，统一接入 Prometheus + Grafana 大盘。'
      ]
    };
  }
};

// ============================================================================
// MODE 4: ④ Token 计费、缓存折价与毛利引擎
// ============================================================================

const modeTokenBilling = {
  id: 'token_billing',
  label: '④ Token 计费、缓存折价与毛利',
  camera: [0.0, 6.6, 15.2],
  target: [0, 2.2, 0],
  controls: [
    {
      key: 'cacheHitPct',
      type: 'range',
      label: 'Prompt Cache 命中率 (90% 读取折价)',
      min: 0,
      max: 90,
      step: 5,
      format: (v) => `${v}%`
    },
    {
      key: 'pue',
      type: 'select',
      label: '机房能源效率 (PUE)',
      options: [
        { value: 1.10, label: '1.10 (液冷 DLC)' },
        { value: 1.30, label: '1.30 (混合风液)' },
        { value: 1.50, label: '1.50 (传统风冷)' }
      ]
    },
    {
      key: 'inputPrice',
      type: 'range',
      label: 'Input Token 标价 ($ / 1M)',
      min: 0.5,
      max: 4.0,
      step: 0.25,
      format: (v) => `$${Number(v).toFixed(2)}/M`
    },
    {
      key: 'outputPrice',
      type: 'range',
      label: 'Output Token 标价 ($ / 1M)',
      min: 2.0,
      max: 12.0,
      step: 0.5,
      format: (v) => `$${Number(v).toFixed(2)}/M`
    }
  ],
  nodes: [
    { id: 'rev_waterfall', name: 'Token 收入瀑布 (Input/Cache/Output)', short: '4:1 输入输出比 · 缓存命中享 90% 读折价 (0.1×)', color: '#10b981', camera: [-6.8, 5.4, 9.2], target: [-4.4, 2.0, 0] },
    { id: 'margin_scale', name: '工厂毛利天平与盈亏平衡点', short: '实时对比单百万 Token 收入 vs 全口径 COGS', color: '#a855f7', camera: [0, 5.8, 10.6], target: [0, 2.5, 0] },
    { id: 'cogs_stack', name: '全口径工厂 COGS 成本堆叠塔', short: 'GPU 3年折旧 + 电力×PUE + IDC网络 + 运维', color: '#f59e0b', camera: [6.8, 5.4, 9.2], target: [4.4, 2.0, 0] },
    { id: 'cache_pricing', name: '主流大厂 Prompt Cache 计费基准', short: 'Anthropic 90% · DeepSeek 90% · OpenAI 50–90%', color: '#38bdf8', camera: [0, 4.0, 9.6], target: [0, 1.0, 3.8] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, addLabel, registerPickable, makeBox } = ctx;
    const mats = buildOpsMats(THREE);
    const m = calcBillingMetrics(params.cacheHitPct, params.pue, params.inputPrice, params.outputPrice);
    const profitable = m.grossProfitPerM >= 0;

    ctx.setTelemetry(
      `TOKEN BILLING | 综合收入 $${m.blendedRevPerM.toFixed(2)}/M vs COGS $${m.cogsPerM.toFixed(2)}/M | 毛利率 ${m.grossMarginPct.toFixed(1)}% | 盈亏平衡利用率 ${m.breakEvenUtilPct.toFixed(1)}%`
    );

    const explodeParts = [];
    const scaleH = 1.15; // 1 USD/M -> 1.15 3D units

    // 1. Left Wing: Token Revenue Waterfall (x = -4.6)
    const revGrp = new THREE.Group();
    revGrp.position.set(-4.6, 0, 0);
    const revDeck = createBeveledBox(4.4, 0.3, 3.2, 0.1, 0.02, mats.brushedDarkMetal);
    revDeck.position.y = 0.15;
    revGrp.add(revDeck);

    // Bar A: Uncached Input Revenue
    const hUn = Math.max(0.12, m.revUncachedIn * scaleH);
    const barUn = makeBox(0.95, hUn, 0.95, 0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.42 });
    barUn.position.set(-1.35, 0.3 + hUn / 2, 0);

    // Bar B: Cached Input Revenue (0.1x) + Ghost Wireframe of 90% Discount Given!
    const hCa = Math.max(0.08, m.revCachedIn * scaleH);
    const barCa = makeBox(0.95, hCa, 0.95, 0x10b981, { emissive: 0x059669, emissiveIntensity: 0.52 });
    barCa.position.set(0, 0.3 + hCa / 2, 0);
    const hDisc = m.discountGivenPerM * scaleH;
    if (hDisc > 0.05) {
      const ghost = makeBox(0.92, hDisc, 0.92, 0x10b981, { opacity: 0.12, wireframeEdge: true, edgeColor: 0x34d399 });
      ghost.position.set(0, 0.3 + hCa + hDisc / 2, 0);
      revGrp.add(ghost);
    }

    // Bar C: Output Decode Revenue (Gold profit engine)
    const hOut = Math.max(0.18, m.revOutput * scaleH);
    const barOut = makeBox(0.95, hOut, 0.95, 0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.52 });
    barOut.position.set(1.35, 0.3 + hOut / 2, 0);

    revGrp.add(barUn, barCa, barOut);
    rootGroup.add(revGrp);
    registerPickable(revGrp, 'rev_waterfall');
    addLabel([-5.95, 0.6 + hUn, 0], `未命中 Input $${m.revUncachedIn.toFixed(2)}`, '#38bdf8');
    addLabel([-4.6, 0.65 + hCa + hDisc, 0], `缓存读(0.1×) $${m.revCachedIn.toFixed(2)}`, '#10b981');
    addLabel([-3.25, 0.6 + hOut, 0], `Output 解码 $${m.revOutput.toFixed(2)}`, '#fbbf24');
    explodeParts.push({ obj: revGrp, base: revGrp.position.clone(), dir: new THREE.Vector3(-1.3, 0, 0) });

    // 2. Center: 3D Revenue vs COGS Balance Scale & Gross Margin Fulcrum (x = 0)
    const scaleGrp = new THREE.Group();
    scaleGrp.position.set(0, 0, 0);
    const plinth = createBeveledBox(2.2, 0.42, 2.2, 0.1, 0.02, mats.chassisSteel);
    plinth.position.y = 0.21;
    const pillar = makeCylinder(THREE, 0.24, 0.38, 3.1, 0x334155, { metalness: 0.78 });
    pillar.position.y = 1.92;
    const pivotSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 20, 20),
      profitable ? mats.emeraldCore : mats.crimsonAlert
    );
    pivotSphere.position.y = 3.5;

    // Tilting Balance Beam: tilts down on the heavier side (Left = Revenue, Right = COGS)
    const beamGrp = new THREE.Group();
    beamGrp.position.set(0, 3.5, 0);
    const beamBar = createBeveledBox(4.8, 0.18, 0.34, 0.05, 0.015, mats.qdSteel);
    const leftPan = makeCylinder(THREE, 0.68, 0.56, 0.16, 0x10b981, { emissive: 0x10b981, emissiveIntensity: 0.45 });
    leftPan.position.set(-2.1, -0.72, 0);
    const leftRod = makeCylinder(THREE, 0.03, 0.03, 0.72, 0x94a3b8);
    leftRod.position.set(-2.1, -0.36, 0);
    const rightPan = makeCylinder(THREE, 0.68, 0.56, 0.16, 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.45 });
    rightPan.position.set(2.1, -0.72, 0);
    const rightRod = makeCylinder(THREE, 0.03, 0.03, 0.72, 0x94a3b8);
    rightRod.position.set(2.1, -0.36, 0);
    beamGrp.add(beamBar, leftPan, leftRod, rightPan, rightRod);

    // Target tilt angle: positive z rotation lifts right & lowers left (Revenue heavier = profitable!)
    const ratioDiff = Math.max(-1, Math.min(1, (m.blendedRevPerM - m.cogsPerM) / Math.max(0.5, m.blendedRevPerM + m.cogsPerM)));
    const targetTilt = ratioDiff * 0.32;
    beamGrp.rotation.z = targetTilt;

    // Profit / Loss Halo Ring above fulcrum
    const haloCol = profitable ? 0x10b981 : 0xf43f5e;
    const haloRing = makeRing(THREE, 0.85, 1.08, haloCol, 0.78);
    haloRing.position.y = 4.6;
    haloRing.rotation.x = 0;

    scaleGrp.add(plinth, pillar, pivotSphere, beamGrp, haloRing);
    rootGroup.add(scaleGrp);
    registerPickable(scaleGrp, 'margin_scale');
    addLabel([0, 5.25, 0], `毛利率 ${m.grossMarginPct.toFixed(1)}% · 盈亏平衡 ${m.breakEvenUtilPct.toFixed(1)}%`, profitable ? '#10b981' : '#f43f5e');
    addLabel([-2.0, 2.35, 0], `收入 $${m.blendedRevPerM.toFixed(2)}/M`, '#10b981');
    addLabel([2.0, 2.35, 0], `COGS $${m.cogsPerM.toFixed(2)}/M`, '#f59e0b');
    explodeParts.push({ obj: scaleGrp, base: scaleGrp.position.clone(), dir: new THREE.Vector3(0, 0.65, 0) });

    // 3. Right Wing: Factory COGS Stacked Tower (x = +4.6)
    const cogsGrp = new THREE.Group();
    cogsGrp.position.set(4.6, 0, 0);
    const cogsDeck = createBeveledBox(3.4, 0.3, 3.2, 0.1, 0.02, mats.brushedDarkMetal);
    cogsDeck.position.y = 0.15;
    cogsGrp.add(cogsDeck);

    // Visual scale enhanced slightly (×2.8) so 4 COGS slices are crisp and distinct
    const cogsVisualScale = 2.6;
    const segs = [
      { label: `GPU 3年折旧 $${m.cogsCapexPerM.toFixed(3)}`, val: m.cogsCapexPerM, col: 0xa855f7 },
      { label: `电力×PUE(${m.pue.toFixed(2)}) $${m.cogsPowerPerM.toFixed(3)}`, val: m.cogsPowerPerM, col: 0xf97316 },
      { label: `IDC/RDMA网络 $${m.cogsColoPerM.toFixed(3)}`, val: m.cogsColoPerM, col: 0x06b6d4 },
      { label: `SRE运维 $${m.cogsOpsPerM.toFixed(3)}`, val: m.cogsOpsPerM, col: 0x64748b }
    ];

    let curY = 0.3;
    segs.forEach((sg, idx) => {
      const h = Math.max(0.14, sg.val * cogsVisualScale);
      const box = makeBox(1.55, h, 1.55, sg.col, { emissive: sg.col, emissiveIntensity: 0.38 });
      box.position.set(0, curY + h / 2, 0);
      cogsGrp.add(box);
      addLabel([4.6 + (idx % 2 === 0 ? 1.45 : -1.45), curY + h / 2 + 0.1, 0], sg.label, `#${sg.col.toString(16).padStart(6, '0')}`);
      curY += h + 0.03;
    });

    rootGroup.add(cogsGrp);
    registerPickable(cogsGrp, 'cogs_stack');
    addLabel([4.6, curY + 0.45, 0], `单卡 COGS $${m.cogsPerGpuHr.toFixed(2)}/hr ($${m.cogsPerM.toFixed(2)}/M)`, '#f59e0b');
    explodeParts.push({ obj: cogsGrp, base: cogsGrp.position.clone(), dir: new THREE.Vector3(1.3, 0, 0) });

    // 4. Front Reference Monument: Verified Prompt-Cache Billing Tiers (z = +3.6)
    const refGrp = new THREE.Group();
    refGrp.position.set(0, 0, 3.6);
    const refBase = createBeveledBox(7.2, 0.24, 1.4, 0.08, 0.02, mats.darkPlastic);
    refBase.position.y = 0.12;
    const pillars = [
      { x: -2.2, col: 0xf59e0b, txt: 'Anthropic: 90% 读折价 (1.25×/2×写)' },
      { x: 0.0, col: 0x38bdf8, txt: 'DeepSeek: 90% 自动前缀缓存折价' },
      { x: 2.2, col: 0x10b981, txt: 'OpenAI: 50–90% 折价 (≥1024 tok)' }
    ];
    pillars.forEach((p) => {
      const msh = makeBox(1.85, 0.42, 0.85, p.col, { emissive: p.col, emissiveIntensity: 0.35, opacity: 0.82 });
      msh.position.set(p.x, 0.45, 0);
      refGrp.add(msh);
      addLabel([p.x, 1.05, 3.6], p.txt, `#${p.col.toString(16).padStart(6, '0')}`);
    });
    refGrp.add(refBase);
    rootGroup.add(refGrp);
    registerPickable(refGrp, 'cache_pricing');
    explodeParts.push({ obj: refGrp, base: refGrp.position.clone(), dir: new THREE.Vector3(0, 0, 1.2) });

    ctx.modeState.beamGrp = beamGrp;
    ctx.modeState.targetTilt = targetTilt;
    ctx.modeState.haloRing = haloRing;
    ctx.modeState.explodeParts = explodeParts;
  },

  update(ctx, t) {
    const { beamGrp, targetTilt, haloRing, explodeParts } = ctx.modeState;
    if (beamGrp) {
      beamGrp.rotation.z = targetTilt + Math.sin(t * 2.1) * 0.022;
    }
    if (haloRing) {
      haloRing.rotation.y = t * 0.9;
    }
    if (explodeParts) {
      for (const ep of explodeParts) {
        ep.obj.position.copy(ep.base).addScaledVector(ep.dir, ctx.explode);
      }
    }
  },

  getInspector(params, selectedId) {
    const m = calcBillingMetrics(params.cacheHitPct, params.pue, params.inputPrice, params.outputPrice);
    const profitable = m.grossProfitPerM >= 0;
    const notes = {
      rev_waterfall: {
        title: 'Token 收入瀑布：Input · 缓存折价 · Output',
        subtitle: `4:1 输入输出比 · 缓存命中 ${m.hitPct}% (享 90% 读折价 $${m.cachedInPrice.toFixed(3)}/M)`,
        eli5: 'Prompt Cache 命中让输入单价直降 90%（看似收入减少），但省下了海量昂贵的 Prefill 算力，把 GPU 腾出来卖高毛利的 Output Decode Token！'
      },
      margin_scale: {
        title: 'Token 工厂毛利天平与盈亏平衡点',
        subtitle: profitable ? `健康盈利：单百万 Token 净赚 $${m.grossProfitPerM.toFixed(2)}` : `🚨 价格倒挂：每百万 Token 亏损 $${Math.abs(m.grossProfitPerM).toFixed(2)}!`,
        eli5: `在 65% 平均利用率下，1,000 张 GPU 每月产出 ${m.monthlyTokensB.toFixed(0)}B Tokens，月营收 $${m.monthlyRevM.toFixed(2)}M，月毛利 $${m.monthlyProfitM.toFixed(2)}M！`
      },
      cogs_stack: {
        title: '全口径工厂 COGS 成本堆叠',
        subtitle: `单卡全口径成本 $${m.cogsPerGpuHr.toFixed(2)}/GPU·hr · 有效产出 ${m.effectiveMtokPerGpuHr.toFixed(2)}M tok/GPU·hr`,
        eli5: '硬件 3 年折旧占 Token 成本大头（约 70%+），其次是 电力×PUE 与 RDMA/IDC 摊销；把 PUE 从 1.50 压到液冷 1.10 可直接砍掉 26.7% 机房总电耗（非 IT 设施附加电耗直降 80.0%）！'
      },
      cache_pricing: {
        title: '主流大厂 Prompt Cache 计费标准 (2025–2027 核验)',
        subtitle: 'Anthropic Claude · DeepSeek · OpenAI 实测政策对比',
        eli5: 'Anthropic 对命中读给 90% 折价但对缓存写加收 1.25×(5分钟)/2.0×(1小时)；DeepSeek 与 OpenAI 则全自动前缀命中免写入费，最高同样达 90% 折价。'
      }
    };
    const sel = notes[selectedId] || notes.margin_scale;

    return {
      badges: ['Unit Economics', `PUE ${m.pue.toFixed(2)}`, `Cache ${m.hitPct}%`, profitable ? 'GROSS PROFIT+' : 'NEGATIVE MARGIN'],
      title: sel.title,
      subtitle: sel.subtitle,
      eli5: sel.eli5,
      kpis: [
        { k: '综合毛利率 Gross Margin', v: `${m.grossMarginPct.toFixed(1)}%`, s: `净毛利 $${m.grossProfitPerM.toFixed(2)}/M`, color: m.grossMarginPct >= 45 ? '#10b981' : m.grossMarginPct >= 0 ? '#f59e0b' : '#f43f5e' },
        { k: '盈亏平衡利用率', v: `${Math.min(999, m.breakEvenUtilPct).toFixed(1)}%`, s: m.breakEvenUtilPct <= 65 ? '低于 65% 稳健线' : '需提高利用率或提价', color: m.breakEvenUtilPct <= 65 ? '#38bdf8' : '#f43f5e' },
        { k: '混合收入 / 1M Tok', v: `$${m.blendedRevPerM.toFixed(2)}`, s: `让利折价 $${m.discountGivenPerM.toFixed(2)}/M`, color: '#10b981' },
        { k: '工厂 COGS / 1M Tok', v: `$${m.cogsPerM.toFixed(2)}`, s: `缓存提效 ${m.throughputMult.toFixed(2)}× 吞吐`, color: '#f59e0b' }
      ],
      formula:
        `Blended Rev / 1M = 0.80×[(1−h)·P_in + h·0.1·P_in] + 0.20·P_out\n` +
        `                 = $${m.revUncachedIn.toFixed(2)} + $${m.revCachedIn.toFixed(2)} + $${m.revOutput.toFixed(2)} = $${m.blendedRevPerM.toFixed(2)}/M\n` +
        `COGS / GPU·hr    = Deprec($${m.capexDeprecHr.toFixed(2)}) + Power($${m.powerHr.toFixed(2)} @ PUE ${m.pue.toFixed(2)}) + IDC($${m.coloNetHr.toFixed(2)}) + Ops($${m.sreOpsHr.toFixed(2)}) = $${m.cogsPerGpuHr.toFixed(2)}\n` +
        `COGS / 1M Tok    = $${m.cogsPerGpuHr.toFixed(2)} ÷ ${m.effectiveMtokPerGpuHr.toFixed(2)} M tok/GPU·hr = $${m.cogsPerM.toFixed(2)}/M`,
      deepPoints: [
        '<strong>已核验的三大厂缓存折价机制</strong>：Anthropic Claude 提供 90% 读折价（0.1×）+ 显式 <code>cache_control</code> 写入溢价（5 分钟 TTL 1.25× / 1 小时 2.0×）；OpenAI 对 ≥1,024 tokens 前缀提供 50%–90% 自动读折价且无写入费；DeepSeek 通过后端前缀缓存自动执行 90% <code>prompt_cache_hit_tokens</code> 折价。',
        '<strong>液冷 PUE 1.10 vs 风冷 PUE 1.50 的真实财务杠杆</strong>：按 ASHRAE TC 9.9 与液冷设施标准，AI 液冷工厂目标 PUE 为 1.08–1.20，相比传统风冷 1.40–1.60 显著降低单卡电力成本与碳排，并在满载千卡规模下每年节省数十万美元电费。',
        '<strong>吞吐倍数与毛利剪刀差</strong>：高缓存命中虽然压低了 Input 收入，但通过跳过 Prefill 计算提升了单卡有效输出能力（此处达 ' + m.throughputMult.toFixed(2) + '×），只要守住 Output 单价与 65%+ 利用率，工厂毛利依然极其可观。'
      ]
    };
  }
};

// ============================================================================
// MODE 5: ⑤ K8s 异构池化与昼夜潮汐混部
// ============================================================================

const modeTidalK8s = {
  id: 'tidal_k8s',
  label: '⑤ K8s 异构池化与昼夜潮汐混部',
  camera: [0.2, 8.8, 15.8],
  target: [0, 1.8, -0.4],
  controls: [
    {
      key: 'hourOfDay',
      type: 'range',
      label: '24 小时运营时钟 (Hour of Day)',
      min: 0,
      max: 23,
      step: 1,
      format: (v) => `${String(v).padStart(2, '0')}:00 ${v >= 9 && v <= 22 ? '(白天推理)' : '(夜间低谷)'}`
    },
    {
      key: 'enableTidal',
      type: 'select',
      label: '集群资源调度模式 (Cluster Scheduling)',
      options: [
        { value: 0, label: '静态切分浪费 (~38% 均利用)' },
        { value: 1, label: '昼夜潮汐弹性混部 (~84% 均利用)' }
      ]
    }
  ],
  nodes: [
    { id: 'tidal_wave', name: '24 小时潮汐算力波峰图谱', short: '白天 85% 在线推理 · 夜间离线 RL/SFT 填谷', color: '#38bdf8', camera: [0, 7.2, 11.4], target: [0, 2.2, -4.4] },
    { id: 'cluster_grid', name: '64 槽位异构 GPU/NPU 混部池', short: '在线推理 (青绿) · 夜间训练 (亮紫) · 闲置暗硅 (深灰)', color: '#a855f7', camera: [0, 8.4, 11.6], target: [0, 0.8, 1.2] },
    { id: 'k8s_control', name: 'K8s 调度控制面三层架构', short: 'Kueue 配额 → Volcano / NVIDIA KAI → HAMi 切分', color: '#10b981', camera: [-8.4, 5.4, 8.2], target: [-6.0, 1.8, 1.2] },
    { id: 'ckpt_vault', name: 'Checkpoint 极速抢占恢复库', short: '早高峰优雅排空保存 · 夜间零丢失续训 RL/SFT', color: '#f59e0b', camera: [8.4, 5.4, 8.2], target: [6.0, 1.8, 1.2] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, addLabel, registerPickable, makeBox, makeTube, makePulsePacket } = ctx;
    const mats = buildOpsMats(THREE);
    const m = calcTidalMetrics(params.hourOfDay, params.enableTidal);

    ctx.setTelemetry(
      `K8S TIDAL OPS | ${String(m.hour).padStart(2, '0')}:00 | 在线推理 ${(m.cur.inf * 100).toFixed(0)}% | 离线训练 ${(m.cur.train * 100).toFixed(0)}% | 24h 均利用 ${m.avgUtil24hPct.toFixed(1)}%`
    );

    const explodeParts = [];
    const animPackets = [];

    // 1. 24-Hour 3D Tidal Wave Ribbon along back stage (z = -4.4)
    const waveGrp = new THREE.Group();
    waveGrp.position.set(0, 0, -4.4);
    const waveBase = createBeveledBox(13.8, 0.24, 1.6, 0.08, 0.02, mats.brushedDarkMetal);
    waveBase.position.y = 0.12;
    waveGrp.add(waveBase);

    const maxBarH = 3.8;
    let curHourX = 0;

    m.hourly.forEach((hd) => {
      const x = -6.0 + (hd.hr / 23) * 12.0;
      const isCur = hd.hr === m.hour;
      if (isCur) curHourX = x;

      // Online Inference bottom slice (Cyan/Emerald)
      const hInf = Math.max(0.1, hd.inf * maxBarH);
      const infBar = makeBox(0.38, hInf, isCur ? 0.82 : 0.56, isCur ? 0x10b981 : 0x06b6d4, {
        emissive: isCur ? 0x10b981 : 0x0891b2,
        emissiveIntensity: isCur ? 0.85 : 0.35
      });
      infBar.position.set(x, 0.24 + hInf / 2, 0);
      waveGrp.add(infBar);

      if (m.tidalOn && hd.train > 0.01) {
        // Offline RL / SFT Training top slice (Glowing Violet)
        const hTr = hd.train * maxBarH;
        const trBar = makeBox(0.38, hTr, isCur ? 0.82 : 0.56, 0xa855f7, {
          emissive: 0x9333ea,
          emissiveIntensity: isCur ? 0.92 : 0.45
        });
        trBar.position.set(x, 0.24 + hInf + hTr / 2, 0);
        waveGrp.add(trBar);
      } else if (!m.tidalOn) {
        // Ghosted dark wireframe representing wasted idle GPUs
        const hIdle = (0.85 - hd.inf) * maxBarH;
        if (hIdle > 0.08) {
          const idleBox = makeBox(0.36, hIdle, 0.5, 0x334155, {
            opacity: 0.14, wireframeEdge: true, edgeColor: 0x64748b
          });
          idleBox.position.set(x, 0.24 + hInf + hIdle / 2, 0);
          waveGrp.add(idleBox);
        }
      }
    });

    // Current-Hour Sun / Moon Orb & Cursor Beam
    const orbCol = m.isDaytime ? 0xfbbf24 : 0x818cf8;
    const skyOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 20, 20),
      new THREE.MeshStandardMaterial({ color: orbCol, emissive: orbCol, emissiveIntensity: 0.95 })
    );
    skyOrb.position.set(curHourX, 4.75, 0);
    const cursorLine = makeBox(0.08, 4.3, 0.95, orbCol, { opacity: 0.22, emissive: orbCol, emissiveIntensity: 0.5 });
    cursorLine.position.set(curHourX, 2.4, 0);
    waveGrp.add(skyOrb, cursorLine);

    rootGroup.add(waveGrp);
    registerPickable(waveGrp, 'tidal_wave');
    addLabel([curHourX, 5.4, -4.4], `${String(m.hour).padStart(2, '0')}:00 ${m.isDaytime ? '☀️ 白天推理峰' : '🌙 夜间训练窗'}`, m.isDaytime ? '#fbbf24' : '#a855f7');
    addLabel([-5.8, 0.7, -3.4], '00:00', '#94a3b8');
    addLabel([0.6, 4.1, -3.4], '14:00 峰值 85%', '#10b981');
    addLabel([5.8, 0.7, -3.4], '23:00', '#94a3b8');
    explodeParts.push({ obj: waveGrp, base: waveGrp.position.clone(), dir: new THREE.Vector3(0, 0.65, -1.2) });

    // 2. 64-Accelerator Heterogeneous Cluster Floor Grid (8x8 pod at center, z = +1.2)
    const gridGrp = new THREE.Group();
    gridGrp.position.set(0, 0, 1.2);
    const floorDeck = createBeveledBox(7.2, 0.28, 6.8, 0.12, 0.02, mats.darkPlastic);
    floorDeck.position.y = 0.14;
    gridGrp.add(floorDeck);

    // Screws on corners for industrial CAD fidelity
    const screwPts = [
      [-3.35, 0.29, -3.15], [3.35, 0.29, -3.15],
      [-3.35, 0.29, 3.15], [3.35, 0.29, 3.15]
    ];
    gridGrp.add(createTorxScrewCluster(screwPts, 0.08, mats));

    const trainTiles = [];
    for (let idx = 0; idx < m.totalSlots; idx++) {
      const r = Math.floor(idx / 8);
      const c = idx % 8;
      const gx = (c - 3.5) * 0.80;
      const gz = (r - 3.5) * 0.76;

      let role = 'idle';
      if (idx < m.infSlots) role = 'inf';
      else if (idx < m.infSlots + m.trainSlots) role = 'train';

      const h = role === 'inf' ? 0.72 : role === 'train' ? 0.64 : 0.18;
      const col = role === 'inf' ? 0x10b981 : role === 'train' ? 0xa855f7 : 0x1e293b;
      const emi = role === 'idle' ? 0x000000 : col;

      const tile = makeBox(0.64, h, 0.60, col, {
        emissive: emi,
        emissiveIntensity: role === 'idle' ? 0 : 0.45,
        metalness: role === 'idle' ? 0.65 : 0.35
      });
      tile.position.set(gx, 0.28 + h / 2, gz);
      gridGrp.add(tile);

      // HAMi vGPU fractional slice dividers on first row of inference pods
      if (role === 'inf' && r === 0) {
        const sliceBar = makeBox(0.66, 0.07, 0.08, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.9 });
        sliceBar.position.set(gx, 0.28 + h + 0.04, gz);
        gridGrp.add(sliceBar);
      }
      if (role === 'train') trainTiles.push(tile);
    }

    rootGroup.add(gridGrp);
    registerPickable(gridGrp, 'cluster_grid');
    addLabel(
      [0, 1.85, 1.2],
      `异构池: ${m.infSlots} 推理 · ${m.trainSlots} RL/SFT 训练 · ${m.idleSlots} 闲置`,
      m.tidalOn ? '#c084fc' : '#94a3b8'
    );
    explodeParts.push({ obj: gridGrp, base: gridGrp.position.clone(), dir: new THREE.Vector3(0, -0.2, 0.4) });

    // 3. K8s Control Plane Stack (Left, x = -6.0, z = +1.2)
    const k8sGrp = new THREE.Group();
    k8sGrp.position.set(-6.0, 0, 1.2);
    const layers = [
      { y: 0.42, col: 0x06b6d4, name: 'HAMi vGPU/vNPU 算力显存切分' },
      { y: 1.38, col: 0xa855f7, name: 'Volcano / NVIDIA KAI Gang 调度' },
      { y: 2.34, col: 0x10b981, name: 'Kueue 租户配额与抢占队列' }
    ];
    layers.forEach((ly) => {
      const blk = createBeveledBox(2.4, 0.62, 2.6, 0.08, 0.02, mats.brushedDarkMetal);
      blk.position.y = ly.y;
      const strip = makeBox(2.46, 0.14, 2.66, ly.col, { emissive: ly.col, emissiveIntensity: 0.72 });
      strip.position.y = ly.y + 0.24;
      k8sGrp.add(blk, strip);
      addLabel([-6.0, ly.y + 0.56, 1.2], ly.name, `#${ly.col.toString(16).padStart(6, '0')}`);
    });
    rootGroup.add(k8sGrp);
    registerPickable(k8sGrp, 'k8s_control');
    explodeParts.push({ obj: k8sGrp, base: k8sGrp.position.clone(), dir: new THREE.Vector3(-1.3, 0.25, 0) });

    // Control plane command beam -> Cluster Grid
    const cmdPipe = makeTube([[-4.7, 1.5, 1.2], [-3.5, 1.0, 1.2]], 0.055, 0x10b981, 0.78);
    rootGroup.add(cmdPipe.mesh);
    for (let k = 0; k < 3; k++) {
      const p = makePulsePacket(0.11, 0x10b981);
      rootGroup.add(p);
      animPackets.push({ mesh: p, curve: cmdPipe.curve, phase: k / 3, speed: 0.7 });
    }

    // 4. Checkpoint & Fast Preemption Vault (Right, x = +6.0, z = +1.2)
    const ckptGrp = new THREE.Group();
    ckptGrp.position.set(6.0, 0, 1.2);
    const vaultBase = createBeveledBox(2.2, 0.32, 2.4, 0.08, 0.02, mats.chassisSteel);
    vaultBase.position.y = 0.16;
    ckptGrp.add(vaultBase);

    for (let d = 0; d < 4; d++) {
      const disc = makeCylinder(THREE, 0.85, 0.85, 0.28, m.tidalOn ? 0xf59e0b : 0x475569, {
        emissive: m.tidalOn ? 0xd97706 : 0x000000,
        emissiveIntensity: m.tidalOn ? 0.45 : 0
      });
      disc.position.y = 0.55 + d * 0.46;
      ckptGrp.add(disc);
    }
    rootGroup.add(ckptGrp);
    registerPickable(ckptGrp, 'ckpt_vault');
    addLabel([6.0, 2.85, 1.2], m.tidalOn ? 'Checkpoint 热抢占快照库' : '离线训练未开启 (闲置浪费)', m.tidalOn ? '#fbbf24' : '#94a3b8');
    explodeParts.push({ obj: ckptGrp, base: ckptGrp.position.clone(), dir: new THREE.Vector3(1.3, 0.25, 0) });

    if (m.tidalOn) {
      const ckPipe = makeTube([[3.6, 1.0, 1.2], [4.9, 1.5, 1.2]], 0.055, 0xf59e0b, 0.82);
      rootGroup.add(ckPipe.mesh);
      for (let k = 0; k < 3; k++) {
        const p = makePulsePacket(0.11, 0xfbbf24);
        rootGroup.add(p);
        animPackets.push({ mesh: p, curve: ckPipe.curve, phase: k / 3, speed: m.cur.isTransition ? 1.15 : 0.45 });
      }
    }

    ctx.modeState.animPackets = animPackets;
    ctx.modeState.explodeParts = explodeParts;
    ctx.modeState.trainTiles = trainTiles;
    ctx.modeState.skyOrb = skyOrb;
  },

  update(ctx, t) {
    const { animPackets, explodeParts, trainTiles, skyOrb } = ctx.modeState;
    if (animPackets) {
      for (const pk of animPackets) {
        const u = (t * pk.speed + pk.phase) % 1;
        pk.curve.getPointAt(u, pk.mesh.position);
      }
    }
    if (trainTiles && trainTiles.length) {
      for (let i = 0; i < trainTiles.length; i++) {
        trainTiles[i].material.emissiveIntensity = 0.35 + 0.32 * Math.sin(t * 3.4 + i * 0.25);
      }
    }
    if (skyOrb) {
      skyOrb.position.y = 4.75 + Math.sin(t * 2.2) * 0.14;
    }
    if (explodeParts) {
      for (const ep of explodeParts) {
        ep.obj.position.copy(ep.base).addScaledVector(ep.dir, ctx.explode);
      }
    }
  },

  getInspector(params, selectedId) {
    const m = calcTidalMetrics(params.hourOfDay, params.enableTidal);
    const notes = {
      tidal_wave: {
        title: '24 小时昼夜算力潮汐曲线',
        subtitle: `当前 ${String(m.hour).padStart(2, '0')}:00 · 在线推理需求 ${(m.cur.inf * 100).toFixed(0)}% · 24h 平均利用率 ${m.avgUtil24hPct.toFixed(1)}%`,
        eli5: m.tidalOn
          ? '人类作息决定了推理流量白天飙至 85%、凌晨跌至 12%；潮汐混部用夜间离线 RL/SFT 训练完美填平低谷，把全天 GPU 平均利用率从 38.2% 暴拉至 84.2%！'
          : '静态切分下，凌晨 23:00–07:00 有超过 65%–85% 的昂贵 GPU 处于「通电发呆」状态，24 小时平均利用率仅 38.2%，算力折旧被白白烧掉！'
      },
      cluster_grid: {
        title: '异构 GPU / NPU 池化与混部集群',
        subtitle: `实时分布：${m.infSlots}/64 推理 · ${m.trainSlots}/64 离线训练 · ${m.idleSlots}/64 空闲`,
        eli5: '同一套 Kubernetes 池统一纳管 NVIDIA GPU 与华为昇腾 NPU：白天弹性扩出在线推理 Pod，夜晚自动收缩并拉起 Gang 调度的 GRPO/PPO 强化学习与 SFT 任务。'
      },
      k8s_control: {
        title: 'K8s 异构集群三层调度控制面',
        subtitle: 'Kueue (配额/借还) → Volcano / NVIDIA KAI (拓扑/Gang) → HAMi (vGPU/vNPU)',
        eli5: 'Kueue 负责多租户公平队列与高低优抢占；Volcano/KAI 确保多机训练「要么全员上卡、要么一起等」且贴合 NVLink/HCCS 拓扑；HAMi 则把整卡软切给小模型与测试任务。'
      },
      ckpt_vault: {
        title: 'Checkpoint 极速抢占与断点续训',
        subtitle: m.tidalOn ? `千卡集群每日额外榨出 ${m.recoveredGpuHrsDay.toLocaleString()} GPU·小时训练算力` : '当前未开启潮汐混部，夜间训练算力全部流失',
        eli5: '早上 07:00–08:00 推理流量抬头时，Kueue 触发优雅排空，离线训练 Pod 秒级异步落盘 Checkpoint 并释放 GPU，晚上 23:00 原地续训零浪费！'
      }
    };
    const sel = notes[selectedId] || notes.tidal_wave;

    return {
      badges: ['Kubernetes + Kueue', 'Volcano / KAI', 'HAMi vGPU', m.tidalOn ? 'TIDAL 84% UTIL' : 'STATIC 38% WASTE'],
      title: sel.title,
      subtitle: sel.subtitle,
      eli5: sel.eli5,
      kpis: [
        { k: '24h 平均 GPU 利用率', v: `${m.avgUtil24hPct.toFixed(1)}%`, s: `静态基线 ${m.staticAvg24hPct.toFixed(1)}%`, color: m.tidalOn ? '#10b981' : '#f43f5e' },
        { k: '当前在线推理占比', v: `${(m.cur.inf * 100).toFixed(0)}%`, s: `${String(m.hour).padStart(2, '0')}:00 实时负荷`, color: '#38bdf8' },
        { k: '当前离线 RL/SFT 训练', v: `${(m.cur.train * 100).toFixed(0)}%`, s: m.tidalOn ? 'Gang 调度填谷中' : '静态关闭', color: '#a855f7' },
        { k: '千卡日增训练算力', v: `${(m.recoveredGpuHrsDay / 1000).toFixed(1)}k`, s: 'GPU·hr / 天 (零额外 CapEx)', color: '#f59e0b' }
      ],
      formula:
        `Static 24h Mean Utilization = (1/24) Σ Demand_online(h) = ${m.staticAvg24hPct.toFixed(1)}%\n` +
        `Tidal  24h Mean Utilization = (1/24) Σ [Demand_online(h) + Train_offline(h)] = ${m.avgUtil24hPct.toFixed(1)}%\n` +
        `Effective GPU Yield Boost   = ${m.avgUtil24hPct.toFixed(1)}% ÷ ${m.staticAvg24hPct.toFixed(1)}% = ${(m.avgUtil24hPct / m.staticAvg24hPct).toFixed(2)}× (零新增硬件投入!)`,
      deepPoints: [
        '<strong>Kueue (K8s SIG-Scheduling)</strong>：位于 Pod 调度器上游，提供跨租户 Fair-Share 配额队列、Cohort 算力借还（Borrowing/Lending）及按优先级抢占策略，是昼夜潮汐混部的总闸门。',
        '<strong>Volcano (CNCF) 与 NVIDIA KAI Scheduler</strong>：Volcano 提供 Gang Scheduling（全有或全无启动防死锁）、GPU 装箱与 NUMA/NVLink/HCCS 拓扑感知（亦深度集成于华为 MindCluster）；NVIDIA KAI 基于 K8s DRA 原生支持弹性与 NVLink/IB 拓扑调度。',
        '<strong>HAMi (CNCF Sandbox) 异构切分与 Slurm 共存</strong>：HAMi 在软件层为 NVIDIA GPU 与昇腾 NPU 提供精细化 vGPU/vNPU 算力与显存隔离（互补硬件 MIG）；而超大规模裸金属预训练集群仍常以 Slurm 与 K8s 协同混布。'
      ]
    };
  }
};

// ============================================================================
// Bootstrap Software Full-Stack 3D Lab 03
// ============================================================================

createInfraLab({
  labId: 'sw_ops',
  infraBase: '../infra/',
  accent: '#a855f7',
  kicker: 'SOFTWARE FULL-STACK 3D LAB 03 · PRODUCTION OPERATIONS',
  title: 'Token 工厂运营级平台 3D 实验室',
  initialParams: {
    // Mode 1: AI Gateway
    routePolicy: 'prefix_aware',
    qpsLoad: 900,
    // Mode 2: SLO Multi-Tenant
    vipRatio: 50,
    sloMode: 'priority_slo',
    // Mode 3: Observability
    faultRoot: 'kv_evict',
    // Mode 4: Token Billing
    cacheHitPct: 60,
    pue: 1.10,
    inputPrice: 2.0,
    outputPrice: 8.0,
    // Mode 5: K8s Tidal Hybrid Scheduling
    hourOfDay: 14,
    enableTidal: 1
  },
  modes: [
    modeAiGateway,
    modeSloMultitenant,
    modeObservability,
    modeTokenBilling,
    modeTidalK8s
  ]
});
