import { createInfraLab } from './infraShell.js';

// ============================================================================
// Verified Physical Constants (70B BF16 Dense Model on 1x NVIDIA B200)
// ============================================================================
const B200_BF16_TFLOPS = 2250;          // 2,250 TFLOPS BF16 Dense Tensor Core
const B200_HBM_TBS = 8.0;               // 8.0 TB/s HBM3e Memory Bandwidth
const B200_HBM_GBS = 8000;              // 8,000 GB/s
const B200_RIDGE_POINT = B200_BF16_TFLOPS / B200_HBM_TBS; // 281.25 FLOPs/Byte

const MODEL_PARAMS_B = 70;              // 70B parameters (Llama-3 70B class)
const MODEL_WEIGHT_BYTES_PER_PARAM = 2; // BF16 = 2 Bytes/param
const MODEL_WEIGHT_GB = MODEL_PARAMS_B * MODEL_WEIGHT_BYTES_PER_PARAM; // 140 GB

// GQA KV Cache per token (L=80, n_kv=8, d_head=128, K+V=2, BF16=2B)
// 2 * 80 * 8 * 128 * 2 = 327,680 Bytes/token = 0.00032768 GB/token (decimal)
const KV_BYTES_PER_TOKEN = 2 * 80 * 8 * 128 * 2; // 327,680 B
const KV_GB_PER_TOKEN = KV_BYTES_PER_TOKEN / 1e9;

// Helper: compute Prefill & Decode Roofline metrics
function calcPrefillDecode(promptLen, batchSize) {
  const S = promptLen;
  const B = batchSize;

  // Linear GEMM FLOPs = 2 * N * tokens; Weight Bytes = 2 * N
  // Arithmetic Intensity: Prefill AI ≈ S, Decode AI ≈ B (for BF16 2B/param: 2*B/2 = B)
  const aiPrefill = S;
  const aiDecode = B;

  const prefillComputeUtil = Math.min(100, (aiPrefill / B200_RIDGE_POINT) * 100);
  const decodeComputeUtil = Math.min(100, (aiDecode / B200_RIDGE_POINT) * 100);

  // Prefill FLOPs in TFLOPs = 2 * 70e9 * S / 1e12 = 0.14 * S
  const prefillTflops = 2 * MODEL_PARAMS_B * 1e-3 * S;
  const prefillAttainableTflops = Math.min(B200_BF16_TFLOPS, aiPrefill * B200_HBM_TBS);
  const ttftMs = (prefillTflops / prefillAttainableTflops) * 1000;

  // Decode per-step traffic: 140 GB weights + B * S * KV_GB_PER_TOKEN
  const kvReadGb = B * S * KV_GB_PER_TOKEN;
  const decodeTotalGb = MODEL_WEIGHT_GB + kvReadGb;
  const tpotWeightFloorMs = (MODEL_WEIGHT_GB / B200_HBM_GBS) * 1000; // 17.50 ms
  const tpotTotalMs = (decodeTotalGb / B200_HBM_GBS) * 1000;
  const decodeThroughputTps = B / (tpotTotalMs / 1000);

  return {
    S,
    B,
    aiPrefill,
    aiDecode,
    ridge: B200_RIDGE_POINT,
    prefillComputeUtil,
    decodeComputeUtil,
    prefillTflops,
    ttftMs,
    kvReadGb,
    decodeTotalGb,
    tpotWeightFloorMs,
    tpotTotalMs,
    decodeThroughputTps
  };
}

// Helper: compute Continuous Batching & Chunked Prefill metrics
function calcContBatch(scheduler, chunkSize) {
  const S_NEW = 4096;
  const BASE_TPOT_MS = 20.0; // Base decode step time on B200
  const laneLens = [64, 128, 256, 512];
  const sumLens = laneLens.reduce((a, b) => a + b, 0); // 960
  const maxLen = Math.max(...laneLens); // 512
  const staticTotalSlots = laneLens.length * maxLen; // 2048
  const staticPaddingPct = ((staticTotalSlots - sumLens) / staticTotalSlots) * 100; // 53.125%
  const staticUtilPct = (sumLens / staticTotalSlots) * 100; // 46.875%

  // Full prefill time for S_NEW = 4096 on 1x B200 (2 * 70e9 * 4096 / 2250e12)
  const tPrefillFullMs = ((2 * MODEL_PARAMS_B * 1e-3 * S_NEW) / B200_BF16_TFLOPS) * 1000; // 254.86 ms
  const tChunkMs = ((2 * MODEL_PARAMS_B * 1e-3 * chunkSize) / B200_BF16_TFLOPS) * 1000;
  const numChunks = Math.round(S_NEW / chunkSize);

  let effectiveUtilPct;
  let paddingWastePct;
  let tStallMs;
  let p99ItlMs;
  let stallReductionX;

  if (scheduler === 'static') {
    effectiveUtilPct = staticUtilPct;
    paddingWastePct = staticPaddingPct;
    tStallMs = tPrefillFullMs;
    p99ItlMs = BASE_TPOT_MS + tPrefillFullMs;
    stallReductionX = 1.0;
  } else if (scheduler === 'continuous') {
    effectiveUtilPct = 94.5;
    paddingWastePct = 0.0;
    tStallMs = tPrefillFullMs;
    p99ItlMs = BASE_TPOT_MS + tPrefillFullMs;
    stallReductionX = 1.0;
  } else {
    // Chunked Prefill: zero padding waste + piggybacked chunk saturates Tensor Cores
    const piggybackUtil = Math.min(99.2, 92 + (chunkSize / 1024) * 7.2);
    effectiveUtilPct = piggybackUtil;
    paddingWastePct = 0.0;
    tStallMs = tChunkMs;
    p99ItlMs = Math.max(BASE_TPOT_MS, tChunkMs + 4.0);
    stallReductionX = tPrefillFullMs / tChunkMs;
  }

  return {
    S_NEW,
    BASE_TPOT_MS,
    chunkSize,
    numChunks,
    tPrefillFullMs,
    tChunkMs,
    staticPaddingPct,
    staticUtilPct,
    effectiveUtilPct,
    paddingWastePct,
    tStallMs,
    p99ItlMs,
    stallReductionX
  };
}

// Helper: compute PagedAttention & RadixAttention metrics
function calcPagedRadix(kvMode, sharedPrefixPct) {
  const numReqs = 4;
  const maxLen = 2048;
  const reqLens = [384, 512, 768, 896];
  const avgLen = reqLens.reduce((a, b) => a + b, 0) / numReqs; // 640
  const blockSize = 16; // tokens per physical KV block
  const p = sharedPrefixPct / 100;

  // Contiguous internal fragmentation: 1 - avg_len / max_len = 1 - 640/2048 = 68.75%
  const contigWastePct = (1 - avgLen / maxLen) * 100; // 68.75%
  // Paged internal waste: <= (block_size / 2) / avg_len = 8 / 640 = 1.25% (< 4%)
  const pagedWastePct = ((blockSize / 2) / avgLen) * 100; // 1.25%

  // In 64-block visual HBM bank (each visual block represents 128 tok-slots for clean 8x8 mapping)
  // Contiguous reserves 16 blocks * 4 = 64 blocks (20 active + 44 wasted = 68.75%)
  // Paged allocates 20 active blocks + 0 wasted reservation (44 free blocks!)
  // Radix merges shared prefix across 4 requests:
  const activePerReq = [3, 4, 6, 7]; // sum = 20
  const sharedBlocksPerReq = Math.round(5 * p);
  const radixUniquePerReq = activePerReq.map((n) => Math.max(1, Math.round(n * (1 - p))));
  const radixActiveBlocks = sharedBlocksPerReq + radixUniquePerReq.reduce((a, b) => a + b, 0);
  const kvSavedVsPagedPct = ((numReqs - 1) * p / numReqs) * 100; // 0.75 * sharedPrefixPct

  let wastePct;
  let activeBlocks;
  let wastedBlocks;
  let freeBlocks;
  let ttftReductionPct;
  let concurrencyGainX;

  if (kvMode === 'contiguous') {
    wastePct = contigWastePct;
    activeBlocks = 20;
    wastedBlocks = 44;
    freeBlocks = 0;
    ttftReductionPct = 0;
    concurrencyGainX = 1.0;
  } else if (kvMode === 'paged') {
    wastePct = pagedWastePct;
    activeBlocks = 20;
    wastedBlocks = 0;
    freeBlocks = 44;
    ttftReductionPct = 0;
    concurrencyGainX = maxLen / (avgLen + blockSize / 2); // 3.16x
  } else {
    wastePct = pagedWastePct;
    activeBlocks = radixActiveBlocks;
    wastedBlocks = 0;
    freeBlocks = 64 - radixActiveBlocks;
    ttftReductionPct = sharedPrefixPct;
    const effectiveTokensPerReq = avgLen * (1 - ((numReqs - 1) * p) / numReqs) + blockSize / 2;
    concurrencyGainX = maxLen / effectiveTokensPerReq;
  }

  return {
    numReqs,
    maxLen,
    avgLen,
    blockSize,
    sharedPrefixPct,
    sharedBlocksPerReq,
    radixUniquePerReq,
    contigWastePct,
    pagedWastePct,
    kvSavedVsPagedPct,
    wastePct,
    activeBlocks,
    wastedBlocks,
    freeBlocks,
    ttftReductionPct,
    concurrencyGainX
  };
}

// Helper: compute PD Disaggregation metrics
const KV_LINKS = {
  nvlink: { name: 'NVLink 5 Domain', bwGbs: 900, label: '900 GB/s (单向)', color: 0x10b981, hex: '#10b981', radius: 0.085, speed: 2.2 },
  rdma800: { name: '800G IB / RoCEv2', bwGbs: 100, label: '100 GB/s (800Gb/s 单向)', color: 0x38bdf8, hex: '#38bdf8', radius: 0.058, speed: 1.25 },
  rdma400: { name: '400G IB / RoCEv2', bwGbs: 50, label: '50 GB/s (400Gb/s 单向)', color: 0xf59e0b, hex: '#f59e0b', radius: 0.038, speed: 0.72 }
};

function calcPdDisagg(pNodes, dNodes, kvLinkKey) {
  const link = KV_LINKS[kvLinkKey] || KV_LINKS.rdma800;
  const S = 4096;
  const O = 768; // Output tokens (CoT / reasoning workload -> optimal P:D ≈ 1:2)
  const B_d = 32; // Decode batch per D-Node

  // Exact KV cache payload for S = 4096 tokens on 70B BF16 GQA
  const kvPayloadGb = S * KV_GB_PER_TOKEN; // 1.34217728 GB (1.25 GiB)
  const kvTransferMs = (kvPayloadGb / link.bwGbs) * 1000;

  // Prefill compute time on 1x B200 P-Node
  const tPrefillMs = ((2 * MODEL_PARAMS_B * 1e-3 * S) / B200_BF16_TFLOPS) * 1000; // 254.86 ms
  const ttftNoPipeMs = tPrefillMs + kvTransferMs;
  const ttftLayerPipeMs = tPrefillMs + kvTransferMs / 80; // Layer-wise async overlap (80 layers)

  // Decode TPOT on 1x B200 D-Node (zero Prefill interference)
  const decodeReadGb = MODEL_WEIGHT_GB + B_d * kvPayloadGb; // 140 + 42.95 = 182.95 GB
  const tpotPdMs = (decodeReadGb / B200_HBM_GBS) * 1000; // 22.87 ms
  const tpotColocP99Ms = tpotPdMs + tPrefillMs; // 277.73 ms interference spike!

  // Pool capacities (req/s)
  const pCapPerNode = 1000 / tPrefillMs; // 3.924 req/s
  const dTokPerSecPerNode = B_d / (tpotPdMs / 1000); // 1399.2 tok/s
  const dCapPerNode = dTokPerSecPerNode / O; // 1.822 req/s

  const totalPCap = pNodes * pCapPerNode;
  const totalDCap = dNodes * dCapPerNode;
  const rawSysReqS = Math.min(totalPCap, totalDCap);
  const fabricOverhead = Math.min(0.22, (kvTransferMs / tPrefillMs) * 0.25);
  const pdGoodputReqS = rawSysReqS * (1 - fabricOverhead);

  // Co-located baseline (same total N = pNodes + dNodes GPUs, SLO-throttled to ~45% goodput efficiency)
  const totalNodes = pNodes + dNodes;
  const nodeSecPerReq = 1 / pCapPerNode + 1 / dCapPerNode; // 0.8038 node-s/req
  const colocGoodputReqS = 0.45 * (totalNodes / nodeSecPerReq);
  const goodputGainX = pdGoodputReqS / colocGoodputReqS;

  const aggKvTrafficGbs = pdGoodputReqS * kvPayloadGb;
  const balanceStatus = totalPCap < totalDCap * 0.78
    ? 'P-Pool 受限 (建议增加 P-Node)'
    : totalDCap < totalPCap * 0.78
      ? 'D-Pool 受限 (建议增加 D-Node)'
      : 'P:D 算力/带宽黄金平衡 ✓';

  return {
    link,
    S,
    O,
    B_d,
    kvPayloadGb,
    kvTransferMs,
    tPrefillMs,
    ttftNoPipeMs,
    ttftLayerPipeMs,
    tpotPdMs,
    tpotColocP99Ms,
    totalPCap,
    totalDCap,
    pdGoodputReqS,
    colocGoodputReqS,
    goodputGainX,
    aggKvTrafficGbs,
    balanceStatus
  };
}

// ============================================================================
// Launch Lab 02: LLM Inference Engine Internals
// ============================================================================
createInfraLab({
  labId: 'inference',
  accent: '#10b981',
  kicker: 'AI INFRA LAB 02 · LLM INFERENCE ENGINE INTERNALS',
  title: '大模型推理引擎内核 3D 实验室',
  initialParams: {
    // Mode 1: Prefill vs Decode
    promptLen: 2048,
    batchSize: 16,
    stageView: 'both',
    // Mode 2: Continuous Batching & Chunked Prefill
    scheduler: 'chunked',
    chunkSize: 512,
    // Mode 3: PagedAttention & RadixAttention
    kvMode: 'radix',
    sharedPrefixPct: 60,
    // Mode 4: PD Disaggregation
    pNodes: 2,
    dNodes: 4,
    kvLink: 'rdma800'
  },
  modes: [
    // ========================================================================
    // MODE 1: PREFILL VS DECODE
    // ========================================================================
    {
      id: 'prefill_decode',
      label: '1 · Prefill vs Decode',
      camera: [0, 7.6, 13.8],
      target: [0, 1.5, 0],
      controls: [
        {
          type: 'range',
          key: 'promptLen',
          label: 'Prefill 输入长度 (S)',
          min: 512,
          max: 8192,
          step: 512,
          format: (v) => `${v} tok`
        },
        {
          type: 'range',
          key: 'batchSize',
          label: 'Decode 并发批大小 (B)',
          min: 1,
          max: 128,
          step: 1,
          format: (v) => `B = ${v}`
        },
        {
          type: 'select',
          key: 'stageView',
          label: '3D 对比视角',
          options: [
            { value: 'both', label: '双阶段并排' },
            { value: 'prefill', label: 'Prefill' },
            { value: 'decode', label: 'Decode' }
          ]
        }
      ],
      nodes: [
        {
          id: 'prefill_tc',
          name: 'Prefill · GEMM 算力满载阵列',
          short: '并行吞吐 S 个 Token，算术强度 ≈ S，Compute-Bound',
          color: '#10b981',
          camera: [-4.4, 5.2, 8.2],
          target: [-4.2, 1.5, 0]
        },
        {
          id: 'decode_hbm',
          name: 'Decode · HBM 权重搬运瓶颈管',
          short: '每步搬运 140 GB 权重，受 8 TB/s 显存墙死锁',
          color: '#f43f5e',
          camera: [6.4, 4.8, 7.8],
          target: [4.2, 1.5, 0]
        },
        {
          id: 'decode_tc',
          name: 'Decode · GEMV 闲置 Tensor Cores',
          short: 'B < 282 时算力利用率 < 100%，典型场景 90%+ 闲置',
          color: '#f59e0b',
          camera: [3.2, 5.6, 8.0],
          target: [4.2, 1.4, 0.2]
        },
        {
          id: 'roofline',
          name: 'B200 Roofline 拐点 (281.25)',
          short: '2,250 TF ÷ 8 TB/s = 281.25 FLOPs/Byte 临界线',
          color: '#38bdf8',
          camera: [0, 7.6, 13.8],
          target: [0, 1.5, 0]
        }
      ],

      build(ctx) {
        const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
        const m = calcPrefillDecode(params.promptLen, params.batchSize);
        const view = params.stageView;
        const showPrefill = view === 'both' || view === 'prefill';
        const showDecode = view === 'both' || view === 'decode';

        ctx.setTelemetry(
          `B200 70B BF16 | RIDGE 281.25 | PREFILL AI ${m.aiPrefill} (COMPUTE) vs DECODE AI ${m.aiDecode} (MEM-BW ${m.decodeComputeUtil.toFixed(1)}%)`
        );

        const explodeItems = [];
        const prefillCores = [];
        const decodeCores = [];
        const prefillWaves = [];
        const decodeWeightPackets = [];
        const decodeTokenPulses = [];

        // ---- LEFT: PREFILL GEMM PIPELINE ----
        if (showPrefill) {
          const px = view === 'prefill' ? 0 : -4.2;
          const pGroup = new THREE.Group();
          pGroup.position.set(px, 0, 0);
          rootGroup.add(pGroup);

          // Base chassis
          const base = makeBox(5.6, 0.24, 7.8, 0x0b1f1a, {
            roughness: 0.4,
            metalness: 0.4,
            wireframeEdge: true,
            edgeColor: 0x10b981
          });
          base.position.set(0, 0.12, 0);
          pGroup.add(base);
          registerPickable(base, 'prefill_tc');

          // Incoming wide Token Matrix X [S x d]
          const matWidth = 1.6 + (params.promptLen / 8192) * 2.4;
          const matCols = Math.max(4, Math.round(4 + (params.promptLen / 8192) * 6));
          const inGroup = new THREE.Group();
          inGroup.position.set(0, 1.15, 2.85);
          pGroup.add(inGroup);

          for (let i = 0; i < matCols; i++) {
            const cellW = (matWidth / matCols) * 0.82;
            const cell = makeBox(cellW, 1.1, 0.35, 0x34d399, {
              emissive: 0x10b981,
              emissiveIntensity: 0.55,
              roughness: 0.25,
              wireframeEdge: true,
              edgeColor: 0xa7f3d0
            });
            cell.position.x = -matWidth / 2 + (i + 0.5) * (matWidth / matCols);
            inGroup.add(cell);
          }
          registerPickable(inGroup, 'prefill_tc');
          explodeItems.push({ obj: inGroup, base: inGroup.position.clone(), delta: new THREE.Vector3(0, 0.7, 1.2) });

          // 4x4 Glowing Emerald Tensor Core Array (100% Saturated)
          const tcGroup = new THREE.Group();
          tcGroup.position.set(0, 1.15, 0);
          pGroup.add(tcGroup);
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
              const core = makeBox(0.72, 0.55, 0.72, 0x10b981, {
                emissive: 0x10b981,
                emissiveIntensity: 0.85,
                roughness: 0.2,
                metalness: 0.3,
                wireframeEdge: true,
                edgeColor: 0x6ee7b7
              });
              core.position.set((c - 1.5) * 0.92, 0, (r - 1.5) * 0.92);
              tcGroup.add(core);
              prefillCores.push({ mesh: core, phase: (r + c) * 0.45 });
            }
          }
          registerPickable(tcGroup, 'prefill_tc');
          explodeItems.push({ obj: tcGroup, base: tcGroup.position.clone(), delta: new THREE.Vector3(0, 1.3, 0) });

          // Single reused HBM Weight Slab (loaded once for all S tokens)
          const wSlab = makeBox(0.45, 1.4, 3.2, 0x0284c7, {
            emissive: 0x0ea5e9,
            emissiveIntensity: 0.35,
            wireframeEdge: true,
            edgeColor: 0x38bdf8
          });
          wSlab.position.set(-2.35, 1.15, 0);
          pGroup.add(wSlab);
          registerPickable(wSlab, 'prefill_tc');
          explodeItems.push({ obj: wSlab, base: wSlab.position.clone(), delta: new THREE.Vector3(-1.1, 0.5, 0) });

          // Wide parallel flow tubes from Input Matrix -> Tensor Cores -> Output KV
          for (let k = -1.3; k <= 1.31; k += 0.65) {
            const { mesh, curve } = makeTube([[k, 1.15, 2.55], [k, 1.15, 0], [k, 1.15, -2.55]], 0.045, 0x10b981, 0.55);
            pGroup.add(mesh);
            for (let p = 0; p < 3; p++) {
              const pkt = makePulsePacket(0.09, 0xa7f3d0);
              pGroup.add(pkt);
              prefillWaves.push({ mesh: pkt, curve, offset: (p / 3) + (k + 1.3) * 0.1 });
            }
          }

          // Output Activation & Initial KV Cache Block
          const outBlock = makeBox(matWidth * 0.9, 1.0, 0.65, 0x059669, {
            emissive: 0x10b981,
            emissiveIntensity: 0.45,
            wireframeEdge: true,
            edgeColor: 0x6ee7b7
          });
          outBlock.position.set(0, 1.15, -2.85);
          pGroup.add(outBlock);
          registerPickable(outBlock, 'prefill_tc');
          explodeItems.push({ obj: outBlock, base: outBlock.position.clone(), delta: new THREE.Vector3(0, 0.7, -1.2) });

          addLabel([px, 2.6, 0], `PREFILL · GEMM (AI = ${m.aiPrefill} · 算力满载 ${m.prefillComputeUtil.toFixed(0)}%)`, '#10b981');
          addLabel([px, 2.1, 2.9], `输入矩阵 [${params.promptLen} × d] 并行涌入`, '#6ee7b7');
          addLabel([px - 2.35, 2.25, 0], 'W 权重读 1 次复用 S 次', '#38bdf8');
          addLabel([px, 2.0, -2.9], `TTFT ≈ ${m.ttftMs.toFixed(1)} ms`, '#34d399');
        }

        // ---- RIGHT: DECODE GEMV PIPELINE ----
        if (showDecode) {
          const dx = view === 'decode' ? 0 : 4.2;
          const dGroup = new THREE.Group();
          dGroup.position.set(dx, 0, 0);
          rootGroup.add(dGroup);

          // Base chassis
          const base = makeBox(5.6, 0.24, 7.8, 0x221015, {
            roughness: 0.4,
            metalness: 0.4,
            wireframeEdge: true,
            edgeColor: 0xf43f5e
          });
          base.position.set(0, 0.12, 0);
          dGroup.add(base);
          registerPickable(base, 'decode_tc');

          // Massive HBM3e Weight Vault (140 GB BF16) on right flank
          const hbmGroup = new THREE.Group();
          hbmGroup.position.set(2.35, 0, 0);
          dGroup.add(hbmGroup);
          for (let s = 0; s < 5; s++) {
            const slab = makeBox(0.95, 0.42, 3.6, 0xbe123c, {
              emissive: 0xf43f5e,
              emissiveIntensity: 0.42,
              roughness: 0.25,
              wireframeEdge: true,
              edgeColor: 0xfda4af
            });
            slab.position.set(0, 0.55 + s * 0.52, 0);
            hbmGroup.add(slab);
          }
          registerPickable(hbmGroup, 'decode_hbm');
          explodeItems.push({ obj: hbmGroup, base: hbmGroup.position.clone(), delta: new THREE.Vector3(1.3, 0.6, 0) });

          // Narrow HBM Bottleneck Tube (8 TB/s choking point)
          const neckCurvePts = [[1.85, 1.55, 0], [1.35, 1.25, 0], [0.85, 1.15, 0]];
          const { mesh: neckMesh, curve: neckCurve } = makeTube(neckCurvePts, 0.16, 0xf43f5e, 0.78);
          dGroup.add(neckMesh);
          registerPickable(neckMesh, 'decode_hbm');

          // Funnel collar emphasizing bottleneck
          const collar = makeBox(0.28, 0.75, 0.75, 0xf59e0b, {
            emissive: 0xf59e0b,
            emissiveIntensity: 0.7,
            wireframeEdge: true,
            edgeColor: 0xfef08a
          });
          collar.position.set(1.35, 1.25, 0);
          dGroup.add(collar);
          registerPickable(collar, 'decode_hbm');

          // Frantic weight slabs rushing through the narrow tube
          for (let p = 0; p < 10; p++) {
            const pkt = makeBox(0.24, 0.18, 0.28, 0xfbbf24, {
              emissive: 0xf59e0b,
              emissiveIntensity: 0.9
            });
            dGroup.add(pkt);
            decodeWeightPackets.push({ mesh: pkt, curve: neckCurve, offset: p / 10 });
          }

          // 4x4 Tensor Core Array — Mostly IDLE (dark slate) unless B approaches 282!
          const activeCount = Math.max(1, Math.round(16 * Math.min(1, params.batchSize / B200_RIDGE_POINT)));
          const tcGroup = new THREE.Group();
          tcGroup.position.set(-0.55, 1.15, 0);
          dGroup.add(tcGroup);
          let idx = 0;
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
              const isActive = idx < activeCount;
              const core = makeBox(0.68, 0.52, 0.68, isActive ? 0xf59e0b : 0x1e293b, {
                emissive: isActive ? 0xf59e0b : 0x0f172a,
                emissiveIntensity: isActive ? 0.8 : 0.08,
                roughness: isActive ? 0.22 : 0.65,
                metalness: 0.35,
                wireframeEdge: true,
                edgeColor: isActive ? 0xfde68a : 0x475569,
                opacity: isActive ? 1.0 : 0.55
              });
              core.position.set((c - 1.5) * 0.86, 0, (r - 1.5) * 0.86);
              tcGroup.add(core);
              decodeCores.push({ mesh: core, isActive, phase: idx * 0.5 });
              idx++;
            }
          }
          registerPickable(tcGroup, 'decode_tc');
          explodeItems.push({ obj: tcGroup, base: tcGroup.position.clone(), delta: new THREE.Vector3(0, 1.3, 0) });

          // Skinny incoming vector [B x d]
          const vecW = 0.25 + (params.batchSize / 128) * 1.65;
          const inVec = makeBox(vecW, 0.45, 0.25, 0xfbbf24, {
            emissive: 0xf59e0b,
            emissiveIntensity: 0.65,
            wireframeEdge: true,
            edgeColor: 0xfef08a
          });
          inVec.position.set(-0.55, 1.15, 2.85);
          dGroup.add(inVec);
          registerPickable(inVec, 'decode_tc');
          explodeItems.push({ obj: inVec, base: inVec.position.clone(), delta: new THREE.Vector3(0, 0.6, 1.1) });

          // Tiny emitted token cube (1 token per request)
          const outTok = makeBox(0.32, 0.32, 0.32, 0x38bdf8, {
            emissive: 0x38bdf8,
            emissiveIntensity: 0.9,
            wireframeEdge: true,
            edgeColor: 0xe0f2fe
          });
          outTok.position.set(-0.55, 1.15, -2.85);
          dGroup.add(outTok);
          registerPickable(outTok, 'decode_tc');
          explodeItems.push({ obj: outTok, base: outTok.position.clone(), delta: new THREE.Vector3(0, 0.6, -1.1) });

          // Skinny center token tube
          const { mesh: tokTube, curve: tokCurve } = makeTube(
            [[-0.55, 1.15, 2.65], [-0.55, 1.15, 0], [-0.55, 1.15, -2.65]],
            0.035,
            0x38bdf8,
            0.6
          );
          dGroup.add(tokTube);
          for (let p = 0; p < 2; p++) {
            const pkt = makePulsePacket(0.08, 0x7dd3fc);
            dGroup.add(pkt);
            decodeTokenPulses.push({ mesh: pkt, curve: tokCurve, offset: p * 0.5 });
          }

          const idlePct = Math.max(0, 100 - m.decodeComputeUtil).toFixed(1);
          addLabel([dx - 0.55, 2.6, 0], `DECODE · GEMV (AI = ${m.aiDecode} · 算力闲置 ${idlePct}%)`, '#f59e0b');
          addLabel([dx + 2.35, 3.25, 0], '140 GB 权重每步狂搬 (8 TB/s 瓶颈)', '#f43f5e');
          addLabel([dx - 0.55, 1.9, 2.9], `极窄向量 [B=${params.batchSize} × 1]`, '#fbbf24');
          addLabel([dx - 0.55, 1.9, -2.9], `仅吐出 1 Token · TPOT ${m.tpotTotalMs.toFixed(1)} ms`, '#38bdf8');
        }

        // Center Roofline Ridge Pillar when both visible
        if (view === 'both') {
          const divider = makeBox(0.08, 3.2, 6.2, 0x38bdf8, {
            emissive: 0x38bdf8,
            emissiveIntensity: 0.35,
            opacity: 0.25
          });
          divider.position.set(0, 1.6, 0);
          rootGroup.add(divider);
          registerPickable(divider, 'roofline');
          addLabel([0, 3.5, 0], '⚡ B200 Roofline 拐点 = 281.25 FLOPs/Byte', '#38bdf8');
        }

        ctx.modeState.explodeItems = explodeItems;
        ctx.modeState.prefillCores = prefillCores;
        ctx.modeState.decodeCores = decodeCores;
        ctx.modeState.prefillWaves = prefillWaves;
        ctx.modeState.decodeWeightPackets = decodeWeightPackets;
        ctx.modeState.decodeTokenPulses = decodeTokenPulses;
      },

      update(ctx, t) {
        const ms = ctx.modeState;
        const ex = ctx.explode;

        if (ms.explodeItems) {
          for (const item of ms.explodeItems) {
            item.obj.position.copy(item.base).addScaledVector(item.delta, ex);
          }
        }
        if (ms.prefillCores) {
          for (const c of ms.prefillCores) {
            const pulse = 0.65 + 0.4 * Math.sin(t * 5.2 + c.phase);
            c.mesh.material.emissiveIntensity = pulse;
            c.mesh.scale.y = 0.92 + 0.16 * Math.sin(t * 5.2 + c.phase);
          }
        }
        if (ms.prefillWaves) {
          for (const w of ms.prefillWaves) {
            const u = (t * 0.65 + w.offset) % 1;
            w.curve.getPointAt(u, w.mesh.position);
          }
        }
        if (ms.decodeCores) {
          for (const c of ms.decodeCores) {
            if (c.isActive) {
              c.mesh.material.emissiveIntensity = 0.6 + 0.35 * Math.sin(t * 4.0 + c.phase);
            }
          }
        }
        if (ms.decodeWeightPackets) {
          for (const wp of ms.decodeWeightPackets) {
            const u = (t * 1.45 + wp.offset) % 1;
            wp.curve.getPointAt(u, wp.mesh.position);
            wp.mesh.rotation.y = t * 2.5;
          }
        }
        if (ms.decodeTokenPulses) {
          for (const tp of ms.decodeTokenPulses) {
            const u = (t * 0.42 + tp.offset) % 1;
            tp.curve.getPointAt(u, tp.mesh.position);
          }
        }
      },

      getInspector(params, selectedId) {
        const m = calcPrefillDecode(params.promptLen, params.batchSize);
        const idlePct = Math.max(0, 100 - m.decodeComputeUtil);

        const nodeTexts = {
          prefill_tc: {
            title: 'Prefill 阶段 · 高密度 GEMM 算力满载',
            subtitle: `一次性并行处理 S = ${m.S} 个 Prompt Token，权重读一次复用 ${m.S} 次`,
            eli5: 'Prefill 就像“工厂批量冲压”：把 140 GB 模型权重从 HBM 搬进片上缓存后，一口气把几千个输入 Token 拼成大矩阵做 GEMM，所有 Tensor Cores 100% 满负荷轰鸣！'
          },
          decode_hbm: {
            title: 'Decode 阶段 · HBM 显存带宽死锁瓶颈',
            subtitle: `每吐出 1 个 Token 必须完整扫描 140 GB BF16 权重 + ${m.kvReadGb.toFixed(1)} GB KV Cache`,
            eli5: 'Decode 就像“卡车运一粒米”：为了给每个请求只算出 1 个新 Token，GPU 被迫把 140 GB 权重反复挤过 8 TB/s 显存窄管，算力根本吃不饱！'
          },
          decode_tc: {
            title: 'Decode 阶段 · 闲置 Tensor Cores 与 Batch 救赎',
            subtitle: `当前 B = ${m.B} 时算力利用率仅 ${m.decodeComputeUtil.toFixed(1)}%（${idlePct.toFixed(1)}% 算力空转）`,
            eli5: '在单卡 B200 上，只有把 Decode Batch 堆到 B ≥ 282，才能把算术强度拉过 Roofline 拐点；这就是推理引擎拼命做大 Batch（PagedAttention + Continuous Batching）的根本物理动因！'
          },
          roofline: {
            title: 'Prefill vs Decode 双阶段物理本质 (Roofline 剖析)',
            subtitle: '同一张 B200 GPU，在两个阶段呈现出完全相反的硬件瓶颈',
            eli5: 'B200 的硬件拐点是 281.25 FLOPs/Byte：Prefill 的算术强度 ≈ S（远超 281，纯算力受限 Compute-Bound）；Decode 的算术强度 ≈ B（远低于 281，纯显存带宽受限 Memory-BW-Bound）！'
          }
        };
        const focus = nodeTexts[selectedId] || nodeTexts.roofline;

        return {
          badges: ['70B BF16 · 1× B200', 'Ridge 281.25 FLOPs/B', m.aiDecode < m.ridge ? 'Decode: Mem-BW Bound' : 'Decode: Compute Bound'],
          title: focus.title,
          subtitle: focus.subtitle,
          eli5: focus.eli5,
          kpis: [
            {
              k: 'Prefill 算术强度 (AI)',
              v: `${m.aiPrefill} FLOPs/B`,
              s: `≥ 281.25 → Compute 满载 ${m.prefillComputeUtil.toFixed(0)}%`,
              color: '#10b981'
            },
            {
              k: 'Decode 算术强度 (AI)',
              v: `${m.aiDecode} FLOPs/B`,
              s: `Tensor Core 利用率仅 ${m.decodeComputeUtil.toFixed(1)}%`,
              color: '#f43f5e'
            },
            {
              k: '理想 TTFT (首字延迟)',
              v: `${m.ttftMs.toFixed(1)} ms`,
              s: `${m.prefillTflops.toFixed(1)} TFLOPs ÷ 2250 TF`,
              color: '#34d399'
            },
            {
              k: '理想 TPOT (每字延迟)',
              v: `${m.tpotTotalMs.toFixed(2)} ms`,
              s: `140GB权重+${m.kvReadGb.toFixed(1)}GB KV ÷ 8TB/s · ${m.decodeThroughputTps.toFixed(0)} tok/s`,
              color: '#f59e0b'
            }
          ],
          formula: `
            <div><strong>B200 硬件拐点 (Ridge Point):</strong></div>
            <div><code>I_ridge = 2250 TF / 8 TB/s = 281.25 FLOPs/Byte</code></div>
            <div style="margin-top:6px;"><strong>Prefill (GEMM · S=${m.S}):</strong></div>
            <div><code>AI_prefill ≈ (2·N·S)/(2·N) = S = ${m.S} FLOPs/B</code> (≥ 282 饱和)</div>
            <div><code>TTFT_gemm = 2×70B×${m.S} / 2250 TF = ${m.ttftMs.toFixed(1)} ms</code></div>
            <div style="margin-top:6px;"><strong>Decode (GEMV · B=${m.B}, BF16 2B/param):</strong></div>
            <div><code>AI_decode ≈ (2·N·B)/(2·N) = B = ${m.B} FLOPs/B</code> (远低于 281.25)</div>
            <div><code>TPOT_floor = 140 GB / 8 TB/s = ${m.tpotWeightFloorMs.toFixed(2)} ms</code> (含KV: <code>${m.tpotTotalMs.toFixed(2)} ms</code>)</div>
          `,
          deepPoints: [
            '<strong>权重精度减半收益翻倍：</strong>将 70B 权重从 BF16 (2B) 量化为 FP8 (1B) 或 NVFP4 (0.5B)，Decode 权重搬运量从 140 GB 骤降至 70 GB / 35 GB，TPOT 直接加速 2×–4×！',
            '<strong>为何 Decode 很难达到 B = 282？</strong>单条 4K 上下文 70B GQA KV Cache 约 1.34 GB，当 B = 282 时仅 KV Cache 就占 378 GB，早已撑爆单卡 192 GB HBM——因此需要量化 KV、MLA 稀疏压缩与张量并行/PD分离。',
            '<strong>Prefill 也有显存拐点：</strong>当 S 超过 32K–128K 时，O(S²) 注意力计算与中间激活会超越线性层，此时需依赖 FlashAttention-3/4 与 Context Parallelism (CP) 分摊。'
          ]
        };
      }
    },

    // ========================================================================
    // MODE 2: CONTINUOUS BATCHING & CHUNKED PREFILL
    // ========================================================================
    {
      id: 'cont_batch',
      label: '2 · 连续批与分块预填充',
      camera: [1.2, 8.2, 13.5],
      target: [0, 1.1, 0],
      controls: [
        {
          type: 'select',
          key: 'scheduler',
          label: '调度引擎模式',
          options: [
            { value: 'static', label: 'Static 静态批' },
            { value: 'continuous', label: 'Continuous 连续批' },
            { value: 'chunked', label: 'Chunked Prefill' }
          ]
        },
        {
          type: 'select',
          key: 'chunkSize',
          label: 'Prefill 切片大小 (Chunk)',
          options: [
            { value: 256, label: '256 tok' },
            { value: 512, label: '512 tok' },
            { value: 1024, label: '1024 tok' }
          ]
        }
      ],
      nodes: [
        {
          id: 'lanes',
          name: '4 通道 GPU 执行传送带',
          short: '4 条并行请求槽位流入 GPU 迭代执行引擎',
          color: '#10b981',
          camera: [0, 8.2, 13.5],
          target: [0, 1.1, 0]
        },
        {
          id: 'padding_bubble',
          name: '静态批 Padding 气泡空转',
          short: '短请求提前结束被迫等最长序列，浪费 53.1% 槽位',
          color: '#f43f5e',
          camera: [-2.5, 6.2, 9.2],
          target: [-1.5, 1.0, 0]
        },
        {
          id: 'scheduler_gate',
          name: '迭代级调度门控 (Orca / vLLM)',
          short: '每个 Decode Step 边界即时腾挪槽位，零 Padding 浪费',
          color: '#38bdf8',
          camera: [3.2, 5.4, 8.6],
          target: [1.8, 1.4, 0]
        },
        {
          id: 'chunk_slicer',
          name: 'Chunked Prefill 切片器 (Sarathi)',
          short: '4096-tok 巨型 Prefill 切片搭车 Decode，彻底消除 TPOT 尖刺',
          color: '#f59e0b',
          camera: [-4.6, 5.8, 9.2],
          target: [-3.2, 1.6, 0]
        }
      ],

      build(ctx) {
        const { THREE, rootGroup, params, makeBox, makePulsePacket, addLabel, registerPickable } = ctx;
        const m = calcContBatch(params.scheduler, params.chunkSize);
        const mode = params.scheduler;

        ctx.setTelemetry(
          `SCHEDULER: ${mode.toUpperCase()} | GPU SLOT UTIL ${m.effectiveUtilPct.toFixed(1)}% | PADDING WASTE ${m.paddingWastePct.toFixed(1)}% | STALL Δ ${m.tStallMs.toFixed(1)} ms`
        );

        const laneZ = [-2.55, -0.85, 0.85, 2.55];
        const explodeItems = [];
        const movingBlocks = [];
        const chunkTiles = [];
        const outputTokens = [];

        // 4 Conveyor Belt Tracks
        for (let i = 0; i < 4; i++) {
          const z = laneZ[i];
          const track = makeBox(12.8, 0.16, 1.15, 0x0f1d33, {
            roughness: 0.45,
            metalness: 0.4,
            wireframeEdge: true,
            edgeColor: 0x334155
          });
          track.position.set(0, 0.08, z);
          rootGroup.add(track);
          registerPickable(track, 'lanes');
          explodeItems.push({ obj: track, base: track.position.clone(), delta: new THREE.Vector3(0, 0, (i - 1.5) * 0.45) });

          // Lane indicator strip
          const rail = makeBox(12.6, 0.04, 0.08, 0x10b981, { emissive: 0x10b981, emissiveIntensity: 0.4 });
          rail.position.set(0, 0.18, z - 0.52);
          rootGroup.add(rail);
        }

        // GPU Execution Gate Arch at x = +2.2
        const gateGroup = new THREE.Group();
        gateGroup.position.set(2.2, 0, 0);
        rootGroup.add(gateGroup);

        const pillarL = makeBox(0.55, 3.2, 0.55, 0x0e7490, {
          emissive: 0x38bdf8,
          emissiveIntensity: 0.4,
          wireframeEdge: true,
          edgeColor: 0x7dd3fc
        });
        pillarL.position.set(0, 1.6, -3.55);
        const pillarR = pillarL.clone();
        pillarR.position.set(0, 1.6, 3.55);
        const header = makeBox(0.75, 0.55, 7.7, 0x082f49, {
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.45,
          wireframeEdge: true,
          edgeColor: 0x38bdf8
        });
        header.position.set(0, 3.1, 0);
        gateGroup.add(pillarL, pillarR, header);

        // Glowing translucent execution curtain inside gate
        const curtainMat = new THREE.MeshStandardMaterial({
          color: mode === 'static' ? 0xf43f5e : mode === 'continuous' ? 0xf59e0b : 0x10b981,
          emissive: mode === 'static' ? 0xf43f5e : mode === 'continuous' ? 0xf59e0b : 0x10b981,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.18
        });
        const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.7, 6.7), curtainMat);
        curtain.position.set(0, 1.5, 0);
        gateGroup.add(curtain);
        registerPickable(gateGroup, 'scheduler_gate');
        explodeItems.push({ obj: gateGroup, base: gateGroup.position.clone(), delta: new THREE.Vector3(0, 1.1, 0) });

        // Populate Conveyor Contents per Scheduler Mode
        if (mode === 'static') {
          // 4 requests with lengths proportional to [64, 128, 256, 512] -> total bar length 6.4
          const ratios = [0.125, 0.25, 0.5, 1.0];
          const colors = [0x10b981, 0x06b6d4, 0x8b5cf6, 0x34d399];
          const totalBar = 6.4;

          for (let i = 0; i < 4; i++) {
            const z = laneZ[i];
            const activeW = totalBar * ratios[i];
            const padW = totalBar - activeW;

            const grp = new THREE.Group();
            grp.position.set(-2.2, 0.58, z);
            rootGroup.add(grp);

            const activeBox = makeBox(activeW, 0.72, 0.85, colors[i], {
              emissive: colors[i],
              emissiveIntensity: 0.42,
              wireframeEdge: true,
              edgeColor: 0xe2e8f0
            });
            activeBox.position.x = -totalBar / 2 + activeW / 2;
            grp.add(activeBox);
            registerPickable(activeBox, 'lanes');

            if (padW > 0.1) {
              const padBox = makeBox(padW - 0.08, 0.68, 0.82, 0x9f1239, {
                emissive: 0xf43f5e,
                emissiveIntensity: 0.35,
                opacity: 0.52,
                wireframeEdge: true,
                edgeColor: 0xf43f5e
              });
              padBox.position.x = -totalBar / 2 + activeW + padW / 2;
              grp.add(padBox);
              registerPickable(padBox, 'padding_bubble');
            }

            movingBlocks.push({ obj: grp, z, kind: 'static', baseX: -2.2 });
            explodeItems.push({ obj: grp, base: grp.position.clone(), delta: new THREE.Vector3(0, 0.7, (i - 1.5) * 0.45) });
          }

          // Red Batch Barrier Wall
          const barrier = makeBox(0.14, 1.8, 6.8, 0xf43f5e, {
            emissive: 0xf43f5e,
            emissiveIntensity: 0.75,
            opacity: 0.48
          });
          barrier.position.set(1.15, 1.0, 0);
          rootGroup.add(barrier);
          registerPickable(barrier, 'padding_bubble');

          addLabel([-1.8, 2.2, -2.55], '❌ 红色空转气泡：短请求干等最长序列 (浪费 53.1%)', '#f43f5e');
          addLabel([2.2, 3.85, 0], 'Static Batch 屏障：整批结束才释放 GPU', '#f43f5e');
        } else if (mode === 'continuous') {
          // Back-to-back packed requests with ZERO padding!
          const laneColors = [
            [0x10b981, 0x38bdf8, 0xa855f7, 0x14b8a6],
            [0x06b6d4, 0x10b981, 0x6366f1, 0x22c55e],
            [0x8b5cf6, 0x34d399, 0x0ea5e9],
            [0x10b981, 0x06b6d4, 0x38bdf8]
          ];
          const laneWidths = [
            [1.6, 2.0, 1.8, 2.2],
            [2.4, 1.6, 2.0, 1.6],
            [3.2, 2.2, 2.2],
            [4.2, 3.4]
          ];

          for (let i = 0; i < 4; i++) {
            const z = laneZ[i];
            let cursor = -5.6;
            for (let j = 0; j < laneWidths[i].length; j++) {
              const w = laneWidths[i][j];
              const col = laneColors[i][j];
              const box = makeBox(w - 0.14, 0.72, 0.85, col, {
                emissive: col,
                emissiveIntensity: 0.42,
                wireframeEdge: true,
                edgeColor: 0xe2e8f0
              });
              box.position.set(cursor + w / 2, 0.58, z);
              rootGroup.add(box);
              registerPickable(box, 'lanes');
              movingBlocks.push({ obj: box, width: w, baseX: cursor + w / 2, kind: 'continuous' });
              cursor += w;
            }
          }

          // Giant incoming Amber Prefill Block causing periodic Decode Stall!
          const giantPrefill = makeBox(2.4, 1.55, 6.4, 0xf59e0b, {
            emissive: 0xf59e0b,
            emissiveIntensity: 0.55,
            opacity: 0.82,
            wireframeEdge: true,
            edgeColor: 0xfef08a
          });
          giantPrefill.position.set(-4.6, 1.85, 0);
          rootGroup.add(giantPrefill);
          registerPickable(giantPrefill, 'chunk_slicer');
          ctx.modeState.giantPrefill = giantPrefill;

          addLabel([-4.6, 3.1, 0], '⚠️ 巨型 4096-tok Prefill 抢占 → 冻结全部 Decode 254.9 ms!', '#f59e0b');
          addLabel([2.2, 3.85, 0], 'Continuous Batching: 零 Padding 气泡 · 但受 Prefill 尖刺干扰', '#38bdf8');
        } else {
          // CHUNKED PREFILL: continuous decode stream + Slicer Blade cutting 4096-tok into piggyback chunks!
          const laneWidths = [
            [1.8, 2.0, 1.8, 2.0],
            [2.2, 1.8, 2.2, 1.8],
            [2.8, 2.4, 2.4],
            [3.6, 2.2, 2.0]
          ];
          const laneCols = [0x10b981, 0x06b6d4, 0x34d399, 0x14b8a6];
          for (let i = 0; i < 4; i++) {
            const z = laneZ[i];
            let cursor = -5.6;
            for (let j = 0; j < laneWidths[i].length; j++) {
              const w = laneWidths[i][j];
              const box = makeBox(w - 0.14, 0.58, 0.85, laneCols[(i + j) % laneCols.length], {
                emissive: laneCols[(i + j) % laneCols.length],
                emissiveIntensity: 0.45,
                wireframeEdge: true,
                edgeColor: 0xd1fae5
              });
              box.position.set(cursor + w / 2, 0.5, z);
              rootGroup.add(box);
              registerPickable(box, 'lanes');
              movingBlocks.push({ obj: box, width: w, baseX: cursor + w / 2, kind: 'chunked' });
              cursor += w;
            }
          }

          // Laser Chunk Slicer Blade at x = -3.4
          const slicerFrame = makeBox(0.2, 2.6, 7.2, 0xf59e0b, {
            emissive: 0xf59e0b,
            emissiveIntensity: 0.8,
            opacity: 0.35,
            wireframeEdge: true,
            edgeColor: 0xfef08a
          });
          slicerFrame.position.set(-3.4, 1.55, 0);
          rootGroup.add(slicerFrame);
          registerPickable(slicerFrame, 'chunk_slicer');
          explodeItems.push({ obj: slicerFrame, base: slicerFrame.position.clone(), delta: new THREE.Vector3(0, 1.0, 0) });

          // Incoming big prompt before slicer
          const rawPrompt = makeBox(1.8, 1.2, 2.6, 0xd97706, {
            emissive: 0xf59e0b,
            emissiveIntensity: 0.45,
            wireframeEdge: true,
            edgeColor: 0xfde68a
          });
          rawPrompt.position.set(-5.1, 1.65, 0);
          rootGroup.add(rawPrompt);
          registerPickable(rawPrompt, 'chunk_slicer');

          // Sliced Piggyback Chunk Tiles riding smoothly above the Decode slots!
          const tileCount = Math.min(8, m.numChunks);
          const tileW = 0.28 + (params.chunkSize / 1024) * 0.42;
          for (let k = 0; k < tileCount; k++) {
            const tile = makeBox(tileW, 0.34, 6.2, 0xfbbf24, {
              emissive: 0xf59e0b,
              emissiveIntensity: 0.72,
              opacity: 0.88,
              wireframeEdge: true,
              edgeColor: 0xfef08a
            });
            tile.position.set(-2.8 + k * 1.15, 1.22, 0);
            rootGroup.add(tile);
            registerPickable(tile, 'chunk_slicer');
            chunkTiles.push({ obj: tile, offset: k / tileCount });
          }

          addLabel([-3.4, 3.15, 0], `⚡ Chunk Slicer: 4096 tok → ${m.numChunks} × ${params.chunkSize} tok 切片`, '#f59e0b');
          addLabel([2.2, 3.85, 0], `Chunked Prefill 混批: 算力饱和 · TPOT 尖刺骤降 ${m.stallReductionX.toFixed(0)}×`, '#10b981');
        }

        // Smooth Emitted Output Token Stream on Right (x = 2.8 -> 6.4)
        for (let i = 0; i < 4; i++) {
          for (let k = 0; k < 3; k++) {
            const tok = makePulsePacket(0.14, 0x34d399);
            tok.position.set(2.8 + k * 1.2, 0.65, laneZ[i]);
            rootGroup.add(tok);
            outputTokens.push({ obj: tok, z: laneZ[i], offset: k / 3 + i * 0.13 });
          }
        }

        ctx.modeState.explodeItems = explodeItems;
        ctx.modeState.movingBlocks = movingBlocks;
        ctx.modeState.chunkTiles = chunkTiles;
        ctx.modeState.outputTokens = outputTokens;
        ctx.modeState.curtain = curtain;
        ctx.modeState.mode = mode;
      },

      update(ctx, t, dt) {
        const ms = ctx.modeState;
        const ex = ctx.explode;

        if (ms.explodeItems) {
          for (const item of ms.explodeItems) {
            if (item.obj.position && item.base) {
              item.obj.position.y = item.base.y + item.delta.y * ex;
              if (item.delta.z) item.obj.position.z = item.base.z + item.delta.z * ex;
            }
          }
        }

        // Check if continuous mode is currently in a Prefill Stall window
        let stalled = false;
        if (ms.mode === 'continuous' && ms.giantPrefill) {
          const cycle = (t * 0.28) % 1;
          // Between cycle 0.55 and 0.85, giant prefill occupies the gate and stalls decode!
          if (cycle < 0.55) {
            ms.giantPrefill.position.x = -5.4 + (cycle / 0.55) * 7.6;
          } else if (cycle < 0.85) {
            ms.giantPrefill.position.x = 2.2;
            stalled = true;
          } else {
            ms.giantPrefill.position.x = 2.2 + ((cycle - 0.85) / 0.15) * 4.2;
          }
          if (ms.curtain) {
            ms.curtain.material.color.setHex(stalled ? 0xf43f5e : 0x10b981);
            ms.curtain.material.emissive.setHex(stalled ? 0xf43f5e : 0x10b981);
            ms.curtain.material.emissiveIntensity = stalled ? 0.95 : 0.4;
          }
        }

        if (ms.movingBlocks) {
          if (ms.mode === 'static') {
            const slide = Math.sin(t * 0.9) * 0.55;
            for (const b of ms.movingBlocks) {
              b.obj.position.x = b.baseX + slide;
            }
          } else {
            const speed = stalled ? 0.0 : 1.15;
            for (const b of ms.movingBlocks) {
              if (speed > 0 && dt > 0) {
                b.obj.position.x += speed * dt;
                if (b.obj.position.x > 2.4) b.obj.position.x -= 8.4;
              }
            }
          }
        }

        if (ms.chunkTiles) {
          for (const ct of ms.chunkTiles) {
            const u = (t * 0.34 + ct.offset) % 1;
            ct.obj.position.x = -3.1 + u * 6.2;
            ct.obj.position.y = 1.22 + ex * 0.95;
          }
        }

        if (ms.outputTokens) {
          for (const ot of ms.outputTokens) {
            if (!stalled) {
              const u = (t * 0.55 + ot.offset) % 1;
              ot.obj.position.x = 2.4 + u * 4.0;
              ot.obj.scale.setScalar(1.0);
            } else {
              ot.obj.scale.setScalar(0.5);
            }
          }
        }
      },

      getInspector(params, selectedId) {
        const m = calcContBatch(params.scheduler, params.chunkSize);
        const modeTitles = {
          static: 'Static Batching · 静态批处理 Padding 气泡',
          continuous: 'Continuous Batching · 迭代级连续批处理 (Orca / vLLM)',
          chunked: `Chunked Prefill · 分块预填充与混批 (Chunk=${params.chunkSize})`
        };
        const eli5Map = {
          static: '静态批处理就像“大巴车必须等最后一位游客上厕所才能发车”：4 条请求长度 [64, 128, 256, 512]，前 3 条早早结束却死占着 GPU 槽位空转，硬生生浪费 53.1% 算力！',
          continuous: '连续批处理（Orca / vLLM）改成“地铁流水线”：每个 Token 迭代边界只要有请求吐出 EOS，立刻塞进新请求，消除 100% Padding 气泡！但一旦 4096-tok 巨型 Prefill 突然插队，所有正在生成的用户仍会卡顿 254.9 ms！',
          chunked: `Chunked Prefill（Sarathi / vLLM V1）把 4096-tok 大 Prefill 切成 ${m.numChunks} 块 ${params.chunkSize}-tok 切片，顺风车“搭车”叠在 Decode 批上复用同一份 140 GB 权重：既把闲置 Tensor Cores 喂饱，又把 TPOT 尖刺从 254.9 ms 压低 ${m.stallReductionX.toFixed(0)}× 至 ${m.tChunkMs.toFixed(1)} ms！`
        };

        return {
          badges: [
            params.scheduler.toUpperCase(),
            `Chunk ${params.chunkSize} tok`,
            `GPU Util ${m.effectiveUtilPct.toFixed(1)}%`
          ],
          title: selectedId === 'chunk_slicer' ? 'Chunked Prefill 切片搭车引擎 (Stall-Free Batching)' : modeTitles[params.scheduler],
          subtitle: '对比 4 通道负载 [64, 128, 256, 512] + 突发 4096-tok Prefill 冲击下的吞吐与 P99 延迟',
          eli5: eli5Map[params.scheduler],
          kpis: [
            {
              k: '有效 GPU 槽位利用率',
              v: `${m.effectiveUtilPct.toFixed(1)}%`,
              s: params.scheduler === 'static' ? '960 / 2048 有效步' : '零 Padding 气泡',
              color: params.scheduler === 'static' ? '#f43f5e' : '#10b981'
            },
            {
              k: 'Padding 气泡浪费',
              v: `${m.paddingWastePct.toFixed(1)}%`,
              s: params.scheduler === 'static' ? '1088 / 2048 空转槽位' : '迭代级即时回收',
              color: m.paddingWastePct > 0 ? '#f43f5e' : '#10b981'
            },
            {
              k: 'Prefill 抢占卡顿 ΔT_stall',
              v: `${m.tStallMs.toFixed(1)} ms`,
              s: params.scheduler === 'chunked' ? `较整块 254.9 ms 降低 ${m.stallReductionX.toFixed(0)}×` : '完整 4096-tok 阻塞',
              color: params.scheduler === 'chunked' ? '#10b981' : '#f59e0b'
            },
            {
              k: 'Decode P99 ITL (字间延迟)',
              v: `${m.p99ItlMs.toFixed(1)} ms`,
              s: `基线 TPOT ${m.BASE_TPOT_MS.toFixed(0)} ms`,
              color: m.p99ItlMs > 80 ? '#f43f5e' : '#34d399'
            }
          ],
          formula: `
            <div><strong>Static Padding 浪费率 (长度 [64, 128, 256, 512]):</strong></div>
            <div><code>Waste = (4×512 - 960) / (4×512) = 1088 / 2048 = ${m.staticPaddingPct.toFixed(1)}%</code></div>
            <div style="margin-top:6px;"><strong>TPOT 卡顿尖刺对比 (S_new=4096, 70B B200):</strong></div>
            <div><code>T_prefill_full = 2×70B×4096 / 2250 TF = ${m.tPrefillFullMs.toFixed(1)} ms</code></div>
            <div><code>T_chunk (C=${m.chunkSize}) = 2×70B×${m.chunkSize} / 2250 TF = ${m.tChunkMs.toFixed(1)} ms</code></div>
            <div><code>尖刺降幅 = T_prefill_full / T_chunk = ${m.stallReductionX.toFixed(1)}×</code> (${m.numChunks} 轮搭车完成)</div>
          `,
          deepPoints: [
            '<strong>“免费午餐”来自 Roofline 缺口：</strong>纯 Decode 批搬完 140 GB 权重后 Tensor Cores 还有 90% 空闲算力；往同一个 Step 里混入 256–512 个 Prefill Token 几乎不增加 HBM 搬运时间，却顺带白嫖了海量算力！',
            '<strong>Chunk 大小权衡：</strong>Chunk 越小（256 tok），TPOT 越丝滑但长上下文 KV 需多轮重复读取；Chunk 越大（1024 tok），Prefill 吞吐更高但单步 ITL 会涨到 ~68 ms。生产环境 vLLM V1 常配 512–2048 token budget。',
            '<strong>与 PD 分离的关系：</strong>Chunked Prefill 是单节点内解决 Prefill-Decode 干扰的软件最优解；在超大规模集群中，进一步结合 PD 分离可彻底消除跨请求抢占。'
          ]
        };
      }
    },

    // ========================================================================
    // MODE 3: PAGEDATTENTION & RADIXATTENTION
    // ========================================================================
    {
      id: 'paged_radix',
      label: '3 · Paged & Radix KV',
      camera: [0, 7.2, 14.5],
      target: [0, 1.8, 0],
      controls: [
        {
          type: 'select',
          key: 'kvMode',
          label: 'KV Cache 显存管理架构',
          options: [
            { value: 'contiguous', label: 'Contiguous 连续' },
            { value: 'paged', label: 'PagedAttention' },
            { value: 'radix', label: 'RadixAttention' }
          ]
        },
        {
          type: 'range',
          key: 'sharedPrefixPct',
          label: '多请求共享前缀比例 (Prefix)',
          min: 0,
          max: 80,
          step: 10,
          format: (v) => `${v}% 共享`
        }
      ],
      nodes: [
        {
          id: 'logical_reqs',
          name: '逻辑请求序列 (Req A/B/C/D)',
          short: '4 条并发请求（平均 640 tok，上限 2048 tok）',
          color: '#38bdf8',
          camera: [-6.8, 4.8, 9.2],
          target: [-5.5, 1.9, 0]
        },
        {
          id: 'radix_tree',
          name: 'Block Table / 3D Radix 前缀树',
          short: '虚拟页表离散映射 & SGLang 黄金前缀树复用节点',
          color: '#f59e0b',
          camera: [0, 5.4, 9.5],
          target: [0, 1.9, 0]
        },
        {
          id: 'hbm_bank',
          name: '物理 HBM 显存池 (64 KV Blocks)',
          short: '对比 68.8% 红色预留碎片 vs <1.3% 分页浪费 vs 零拷贝共享',
          color: '#10b981',
          camera: [6.8, 5.2, 9.6],
          target: [5.4, 1.9, 0]
        },
        {
          id: 'shared_prefix',
          name: '黄金共享前缀缓存 (Zero-Copy)',
          short: 'System Prompt 仅存 1 份物理块，TTFT 随共享比例线性跳过',
          color: '#fbbf24',
          camera: [1.5, 6.2, 11.2],
          target: [1.2, 2.2, 0]
        }
      ],

      build(ctx) {
        const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
        const m = calcPagedRadix(params.kvMode, params.sharedPrefixPct);
        const kvMode = params.kvMode;
        const reqCols = [0x10b981, 0x38bdf8, 0xa855f7, 0x06b6d4];
        const reqY = [3.15, 2.25, 1.35, 0.45];

        ctx.setTelemetry(
          `KV ENGINE: ${kvMode.toUpperCase()} | HBM WASTE ${m.wastePct.toFixed(2)}% | FREE BLOCKS ${m.freeBlocks}/64 | TTFT SKIP -${m.ttftReductionPct}%`
        );

        const explodeItems = [];
        const pulses = [];

        // ---- LEFT: 4 LOGICAL REQUEST SEQUENCES ----
        const leftGroup = new THREE.Group();
        leftGroup.position.set(-5.6, 0, 0);
        rootGroup.add(leftGroup);

        const leftBack = makeBox(3.4, 3.8, 0.16, 0x0b1629, {
          roughness: 0.5,
          wireframeEdge: true,
          edgeColor: 0x334155
        });
        leftBack.position.set(0, 1.85, -0.35);
        leftGroup.add(leftBack);
        registerPickable(leftBack, 'logical_reqs');

        const logicalLengths = [1.7, 2.0, 2.4, 2.7];
        for (let r = 0; r < 4; r++) {
          const y = reqY[r];
          const totalW = logicalLengths[r];
          const prefixW = totalW * (params.sharedPrefixPct / 100);
          const suffixW = Math.max(0.25, totalW - prefixW);

          if (prefixW > 0.08) {
            const prefBox = makeBox(prefixW, 0.46, 0.42, 0xfbbf24, {
              emissive: 0xf59e0b,
              emissiveIntensity: kvMode === 'radix' ? 0.78 : 0.35,
              wireframeEdge: true,
              edgeColor: 0xfef08a
            });
            prefBox.position.set(-1.35 + prefixW / 2, y, 0);
            leftGroup.add(prefBox);
            registerPickable(prefBox, 'shared_prefix');
          }

          const suffBox = makeBox(suffixW, 0.46, 0.42, reqCols[r], {
            emissive: reqCols[r],
            emissiveIntensity: 0.48,
            wireframeEdge: true,
            edgeColor: 0xe2e8f0
          });
          suffBox.position.set(-1.35 + prefixW + suffixW / 2 + (prefixW > 0.08 ? 0.04 : 0), y, 0);
          leftGroup.add(suffBox);
          registerPickable(suffBox, 'logical_reqs');
        }
        explodeItems.push({ obj: leftGroup, base: leftGroup.position.clone(), delta: new THREE.Vector3(-1.3, 0, 0) });
        addLabel([-5.6, 4.1, 0], '逻辑请求序列 (4 并发 · 黄金段=共享前缀)', '#38bdf8');

        // ---- RIGHT: 64 PHYSICAL GPU HBM KV BLOCKS (8x8 BANK) ----
        const rightGroup = new THREE.Group();
        rightGroup.position.set(5.5, 0, 0);
        rootGroup.add(rightGroup);

        const bankFrame = makeBox(4.3, 4.3, 0.25, 0x091322, {
          roughness: 0.45,
          wireframeEdge: true,
          edgeColor: kvMode === 'contiguous' ? 0xf43f5e : 0x10b981
        });
        bankFrame.position.set(0, 2.0, -0.35);
        rightGroup.add(bankFrame);
        registerPickable(bankFrame, 'hbm_bank');

        // Assign each of 64 blocks a role & color
        const blockMeta = new Array(64).fill(null).map(() => ({ kind: 'free', color: 0x1e293b, owner: -1 }));

        if (kvMode === 'contiguous') {
          // 4 rigid 16-block rows (2 rows per req = 16 blocks each: 5 active + 11 red wasted)
          const activePerReq = [3, 4, 6, 7]; // sum = 20 active, 44 wasted (68.75%)
          for (let r = 0; r < 4; r++) {
            const start = r * 16;
            for (let k = 0; k < 16; k++) {
              if (k < activePerReq[r]) {
                blockMeta[start + k] = { kind: 'active', color: reqCols[r], owner: r };
              } else {
                blockMeta[start + k] = { kind: 'waste', color: 0x9f1239, owner: r };
              }
            }
          }
        } else if (kvMode === 'paged') {
          // Non-contiguous deterministic scattered placement for 20 active blocks, 44 free!
          const scatterSlots = [
            [0, 5, 14],
            [2, 9, 19, 27],
            [4, 11, 16, 23, 30, 35],
            [7, 13, 21, 25, 33, 38, 42]
          ];
          for (let r = 0; r < 4; r++) {
            for (const slot of scatterSlots[r]) {
              blockMeta[slot] = { kind: 'active', color: reqCols[r], owner: r };
            }
          }
        } else {
          // RadixAttention: shared gold prefix blocks (single physical copy!) + unique suffix blocks
          const sharedCount = m.sharedBlocksPerReq; // 0..4 blocks shared by all 4 reqs
          for (let k = 0; k < sharedCount; k++) {
            blockMeta[k] = { kind: 'shared', color: 0xfbbf24, owner: 99 };
          }
          const uniqueTarget = m.radixUniquePerReq;
          const scatterPools = [
            [8, 13, 18, 24, 30, 36, 42],
            [9, 15, 21, 27, 33, 39, 45],
            [11, 17, 23, 29, 35, 41, 47],
            [12, 19, 25, 31, 37, 43, 49]
          ];
          for (let r = 0; r < 4; r++) {
            for (let u = 0; u < uniqueTarget[r]; u++) {
              const slot = scatterPools[r][u];
              blockMeta[slot] = { kind: 'active', color: reqCols[r], owner: r };
            }
          }
        }

        const physPositions = [];
        const wasteMeshes = [];
        const sharedMeshes = [];
        for (let idx = 0; idx < 64; idx++) {
          const row = Math.floor(idx / 8);
          const col = idx % 8;
          const bx = (col - 3.5) * 0.48;
          const by = 3.68 - row * 0.48;
          const info = blockMeta[idx];

          const isWaste = info.kind === 'waste';
          const isFree = info.kind === 'free';
          const isShared = info.kind === 'shared';

          const blk = makeBox(0.39, 0.39, 0.39, info.color, {
            emissive: isFree ? 0x0f172a : isWaste ? 0xf43f5e : info.color,
            emissiveIntensity: isFree ? 0.06 : isShared ? 0.88 : isWaste ? 0.38 : 0.48,
            opacity: isFree ? 0.32 : isWaste ? 0.62 : 0.96,
            roughness: 0.25,
            wireframeEdge: true,
            edgeColor: isShared ? 0xfef08a : isWaste ? 0xf43f5e : isFree ? 0x334155 : 0xe2e8f0
          });
          blk.position.set(bx, by, 0);
          rightGroup.add(blk);
          registerPickable(blk, isShared ? 'shared_prefix' : 'hbm_bank');
          if (isWaste) wasteMeshes.push(blk);
          if (isShared) sharedMeshes.push(blk);
          physPositions.push(new THREE.Vector3(5.5 + bx, by, 0));
        }
        explodeItems.push({ obj: rightGroup, base: rightGroup.position.clone(), delta: new THREE.Vector3(1.3, 0, 0) });

        const bankLabel = kvMode === 'contiguous'
          ? '物理 HBM (64 块 · 44 块红色碎片浪费 68.8%)'
          : kvMode === 'paged'
            ? '物理 HBM (64 块 · 44 块空闲 · 浪费 <1.3%)'
            : `物理 HBM (64 块 · ${m.freeBlocks} 块空闲 · 黄金块零拷贝共享)`;
        addLabel([5.5, 4.45, 0], bankLabel, kvMode === 'contiguous' ? '#f43f5e' : '#10b981');

        // ---- CENTER: BLOCK TABLE OR 3D GLOWING RADIX TREE ----
        const centerGroup = new THREE.Group();
        centerGroup.position.set(0, 0, 0);
        rootGroup.add(centerGroup);

        if (kvMode === 'contiguous') {
          // Rigid straight mapping bars (no virtualization)
          for (let r = 0; r < 4; r++) {
            const y = reqY[r];
            const targetIdx = r * 16 + 1;
            const pTarget = physPositions[targetIdx];
            const { mesh, curve } = makeTube(
              [[-3.8, y, 0], [0, y, 0.3], [pTarget.x - 0.3, pTarget.y, 0]],
              0.045,
              0xf43f5e,
              0.55
            );
            centerGroup.add(mesh);
            registerPickable(mesh, 'radix_tree');
            const pkt = makePulsePacket(0.09, 0xfda4af);
            centerGroup.add(pkt);
            pulses.push({ mesh: pkt, curve, offset: r * 0.25, speed: 0.38 });
          }
          addLabel([0, 3.85, 0], '静态连续映射：必须按 max_len 预留大段连续空间', '#f43f5e');
        } else if (kvMode === 'paged') {
          // 3D Virtual Block Table Pillar in center
          const tableSlab = makeBox(1.8, 3.4, 0.55, 0x0f2942, {
            emissive: 0x0ea5e9,
            emissiveIntensity: 0.35,
            opacity: 0.85,
            wireframeEdge: true,
            edgeColor: 0x38bdf8
          });
          tableSlab.position.set(0, 1.85, 0);
          centerGroup.add(tableSlab);
          registerPickable(tableSlab, 'radix_tree');

          const sampleTargets = [5, 19, 30, 42];
          for (let r = 0; r < 4; r++) {
            const y = reqY[r];
            const pTarget = physPositions[sampleTargets[r]];
            const { mesh: t1, curve: c1 } = makeTube([[-3.8, y, 0], [-0.95, y, 0.25]], 0.04, reqCols[r], 0.72);
            const { mesh: t2, curve: c2 } = makeTube([[0.95, y, 0.25], [2.4, (y + pTarget.y) / 2, 0.65], [pTarget.x - 0.25, pTarget.y, 0]], 0.04, reqCols[r], 0.72);
            centerGroup.add(t1, t2);
            registerPickable(t2, 'radix_tree');
            const pkt1 = makePulsePacket(0.085, reqCols[r]);
            const pkt2 = makePulsePacket(0.085, reqCols[r]);
            centerGroup.add(pkt1, pkt2);
            pulses.push({ mesh: pkt1, curve: c1, offset: r * 0.22, speed: 0.65 });
            pulses.push({ mesh: pkt2, curve: c2, offset: r * 0.22 + 0.3, speed: 0.55 });
          }
          addLabel([0, 3.9, 0], 'vLLM Block Table (逻辑页 → 离散物理 KV 块)', '#38bdf8');
        } else {
          // 3D GLOWING RADIX TREE!
          const rootNode = makeBox(1.15, 1.15, 1.15, 0xfbbf24, {
            emissive: 0xf59e0b,
            emissiveIntensity: 0.9,
            roughness: 0.18,
            metalness: 0.35,
            wireframeEdge: true,
            edgeColor: 0xfef08a
          });
          rootNode.position.set(-0.35, 2.55, 0.35);
          centerGroup.add(rootNode);
          registerPickable(rootNode, 'shared_prefix');
          ctx.modeState.radixRoot = rootNode;

          // Shared Root -> Physical Gold Blocks
          const goldTarget = physPositions[Math.min(1, Math.max(0, m.sharedBlocksPerReq - 1))];
          if (m.sharedBlocksPerReq > 0) {
            const { mesh: gTube, curve: gCurve } = makeTube(
              [[0.25, 2.55, 0.35], [2.2, 3.35, 0.55], [goldTarget.x - 0.25, goldTarget.y, 0.1]],
              0.075,
              0xfbbf24,
              0.88
            );
            centerGroup.add(gTube);
            registerPickable(gTube, 'shared_prefix');
            for (let p = 0; p < 3; p++) {
              const gp = makePulsePacket(0.11, 0xfef08a);
              centerGroup.add(gp);
              pulses.push({ mesh: gp, curve: gCurve, offset: p / 3, speed: 0.72 });
            }
          }

          // 4 Child Branch Nodes of Radix Tree
          const branchTargets = [8, 15, 23, 31];
          for (let r = 0; r < 4; r++) {
            const by = 3.25 - r * 0.95;
            const bNode = makeBox(0.56, 0.56, 0.56, reqCols[r], {
              emissive: reqCols[r],
              emissiveIntensity: 0.65,
              wireframeEdge: true,
              edgeColor: 0xf8fafc
            });
            bNode.position.set(1.25, by, -0.15 + (r % 2) * 0.35);
            centerGroup.add(bNode);
            registerPickable(bNode, 'radix_tree');

            // Logical req -> Root Node
            const { mesh: inT, curve: inC } = makeTube(
              [[-3.8, reqY[r], 0], [-2.1, (reqY[r] + 2.55) / 2, 0.35], [-0.92, 2.55, 0.35]],
              0.036,
              0xfbbf24,
              0.68
            );
            // Root Node -> Child Branch
            const { mesh: midT, curve: midC } = makeTube(
              [[-0.05, 2.55, 0.35], [0.6, (2.55 + by) / 2, 0.2], [1.0, by, bNode.position.z]],
              0.034,
              reqCols[r],
              0.72
            );
            // Child Branch -> Unique Physical Block
            const pTarget = physPositions[branchTargets[r]];
            const { mesh: outT, curve: outC } = makeTube(
              [[1.55, by, bNode.position.z], [2.8, (by + pTarget.y) / 2, 0.45], [pTarget.x - 0.25, pTarget.y, 0]],
              0.036,
              reqCols[r],
              0.72
            );
            centerGroup.add(inT, midT, outT);

            const p1 = makePulsePacket(0.08, 0xfef08a);
            const p2 = makePulsePacket(0.08, reqCols[r]);
            centerGroup.add(p1, p2);
            pulses.push({ mesh: p1, curve: inC, offset: r * 0.25, speed: 0.65 });
            pulses.push({ mesh: p2, curve: outC, offset: r * 0.25 + 0.4, speed: 0.6 });
          }

          addLabel([-0.35, 3.6, 0.35], `🌳 SGLang Radix Tree 黄金根节点 (${params.sharedPrefixPct}% 命中免算)`, '#fbbf24');
        }
        explodeItems.push({ obj: centerGroup, base: centerGroup.position.clone(), delta: new THREE.Vector3(0, 0.85, 0) });

        ctx.modeState.explodeItems = explodeItems;
        ctx.modeState.pulses = pulses;
        ctx.modeState.wasteMeshes = wasteMeshes;
        ctx.modeState.sharedMeshes = sharedMeshes;
      },

      update(ctx, t) {
        const ms = ctx.modeState;
        const ex = ctx.explode;

        if (ms.explodeItems) {
          for (const item of ms.explodeItems) {
            item.obj.position.copy(item.base).addScaledVector(item.delta, ex);
          }
        }
        if (ms.radixRoot) {
          ms.radixRoot.rotation.y = t * 0.55;
          ms.radixRoot.material.emissiveIntensity = 0.72 + 0.28 * Math.sin(t * 3.5);
        }
        if (ms.wasteMeshes) {
          for (let i = 0; i < ms.wasteMeshes.length; i++) {
            ms.wasteMeshes[i].material.emissiveIntensity = 0.25 + 0.22 * Math.sin(t * 3.0 + i * 0.2);
          }
        }
        if (ms.sharedMeshes) {
          for (let i = 0; i < ms.sharedMeshes.length; i++) {
            ms.sharedMeshes[i].material.emissiveIntensity = 0.75 + 0.3 * Math.sin(t * 4.2 + i * 0.5);
          }
        }
        if (ms.pulses) {
          for (const p of ms.pulses) {
            const u = (t * p.speed + p.offset) % 1;
            p.curve.getPointAt(u, p.mesh.position);
          }
        }
      },

      getInspector(params, selectedId) {
        const m = calcPagedRadix(params.kvMode, params.sharedPrefixPct);

        const titleMap = {
          contiguous: 'Contiguous 连续预分配 · 68.8% 显存碎片灾难',
          paged: 'PagedAttention (vLLM) · 虚拟显存分页 (< 4% 浪费)',
          radix: `RadixAttention (SGLang) · 前缀树零拷贝共享 (TTFT -${m.ttftReductionPct}%)`
        };
        const eli5Map = {
          contiguous: '传统连续显存就像“订餐厅必须按最大食量包下整张 16 人桌”：就算客人只吃 5 道菜，剩下 11 个空位全被红色锁死浪费（68.8% 碎片），并发量直接腰斩！',
          paged: 'vLLM 的 PagedAttention 借鉴操作系统虚拟内存分页：把 KV Cache 切成 16-token 小物理块按需离散拼装，只有最后一块最多浪费半块（8/640 = 1.25% < 4%），同显存并发直接暴涨 3.16×！',
          radix: `SGLang 的 RadixAttention 更进一步：用前缀树把 4 个请求相同的 ${params.sharedPrefixPct}% System Prompt / 多轮历史折叠到同一组黄金物理块里，显存再省 ${m.kvSavedVsPagedPct.toFixed(1)}%，首字 TTFT 直接跳过 ${m.ttftReductionPct}% Prefill 计算！`
        };

        return {
          badges: [
            params.kvMode.toUpperCase(),
            `Block Size = ${m.blockSize} tok`,
            `Shared Prefix ${params.sharedPrefixPct}%`
          ],
          title: selectedId === 'shared_prefix' ? 'Radix Tree 黄金前缀缓存 (Zero-Copy Prefix Caching)' : titleMap[params.kvMode],
          subtitle: `4 条并发请求（avg_len=${m.avgLen}, max_len=${m.maxLen}）映射至 64 物理 KV 显存块`,
          eli5: eli5Map[params.kvMode],
          kpis: [
            {
              k: '显存碎片浪费率',
              v: `${m.wastePct.toFixed(2)}%`,
              s: params.kvMode === 'contiguous' ? '1 - 640/2048 = 68.75%' : '≤ (16/2) / 640 = 1.25% (<4%)',
              color: params.kvMode === 'contiguous' ? '#f43f5e' : '#10b981'
            },
            {
              k: '空闲可用物理块',
              v: `${m.freeBlocks} / 64`,
              s: `并发容量放大 ${m.concurrencyGainX.toFixed(2)}×`,
              color: m.freeBlocks > 40 ? '#10b981' : '#f43f5e'
            },
            {
              k: 'Prefix 命中 TTFT 降幅',
              v: `-${m.ttftReductionPct}%`,
              s: params.kvMode === 'radix' ? `仅算 ${100 - m.ttftReductionPct}% 后缀 Token` : '每请求重复算前缀',
              color: params.kvMode === 'radix' && m.ttftReductionPct > 0 ? '#fbbf24' : '#94a3b8'
            },
            {
              k: '前缀共享额外省显存',
              v: params.kvMode === 'radix' ? `${m.kvSavedVsPagedPct.toFixed(1)}%` : '0.0%',
              s: '相对 PagedAttention 再压缩',
              color: '#38bdf8'
            }
          ],
          formula: `
            <div><strong>Contiguous 连续预留碎片率:</strong></div>
            <div><code>Waste_contig = 1 - avg_len / max_len = 1 - 640 / 2048 = ${m.contigWastePct.toFixed(2)}%</code></div>
            <div style="margin-top:6px;"><strong>PagedAttention 末块内部浪费 (block_size=16):</strong></div>
            <div><code>Waste_paged ≤ (B_blk / 2) / avg_len = 8 / 640 = ${m.pagedWastePct.toFixed(2)}% (&lt; 4%)</code></div>
            <div style="margin-top:6px;"><strong>RadixAttention (K=4, 共享比例 p=${(params.sharedPrefixPct / 100).toFixed(2)}):</strong></div>
            <div><code>KV 额外节省 = (K-1)·p / K = 0.75 × ${params.sharedPrefixPct}% = ${m.kvSavedVsPagedPct.toFixed(1)}%</code></div>
            <div><code>TTFT 降幅 ∝ sharedPrefixPct = -${m.ttftReductionPct}%</code> (仅计算未命中后缀)</div>
          `,
          deepPoints: [
            '<strong>为什么不是 block_size = 1？</strong>太小的物理块会导致 Block Table 寻址元数据膨胀与 GPU Warp 访存不对齐（难以合并访存）；工业界（vLLM / FlashInfer）通常取 16 或 32 tokens 作为吞吐与碎片的最优平衡点。',
            '<strong>LRU 驱逐与持久化缓存：</strong>RadixAttention 在请求结束后并不立即销毁 KV 块，而是留在 Radix Tree 叶子节点按 LRU 策略等待后续命中；配合 Mooncake / LMCache 还可将热前缀卸载到主机 DRAM 或 3FS SSD。',
            '<strong>Agent 与多轮对话的杀手锏：</strong>Coding Agent、RAG 与多轮工具调用往往有 60%–90% 重合上下文，开启 Prefix Caching（RadixAttention / vLLM APC）可将 TTFT 压低 3×–8×！'
          ]
        };
      }
    },

    // ========================================================================
    // MODE 4: PD DISAGGREGATION (MOONCAKE / DISTSERVE)
    // ========================================================================
    {
      id: 'pd_disagg',
      label: '4 · PD 分离架构',
      camera: [0, 7.6, 15.2],
      target: [0, 1.8, 0],
      controls: [
        {
          type: 'range',
          key: 'pNodes',
          label: 'Prefill 节点数 (P-Pool)',
          min: 1,
          max: 4,
          step: 1,
          format: (v) => `${v} × P-Node`
        },
        {
          type: 'range',
          key: 'dNodes',
          label: 'Decode 节点数 (D-Pool)',
          min: 2,
          max: 8,
          step: 1,
          format: (v) => `${v} × D-Node`
        },
        {
          type: 'select',
          key: 'kvLink',
          label: 'KV 传输互联总线',
          options: [
            { value: 'nvlink', label: 'NVLink 900GB/s' },
            { value: 'rdma800', label: '800G 100GB/s' },
            { value: 'rdma400', label: '400G 50GB/s' }
          ]
        }
      ],
      nodes: [
        {
          id: 'p_pool',
          name: 'Prefill Pool (算力型 P 节点群)',
          short: '专职高密度 GEMM 预填充，产出 KV 块后立即释放',
          color: '#f59e0b',
          camera: [-7.2, 5.2, 9.6],
          target: [-5.6, 1.8, 0]
        },
        {
          id: 'kv_fabric',
          name: 'KV Transfer Fabric + Mooncake Pool',
          short: '高速 RDMA / NVLink 跨机异步搬运 KV Cache，支持全局缓存复用',
          color: '#38bdf8',
          camera: [0, 5.6, 10.2],
          target: [0, 1.8, 0]
        },
        {
          id: 'd_pool',
          name: 'Decode Pool (带宽型 D 节点群)',
          short: '零 Prefill 干扰，专注大 Batch 丝滑吐出 Token',
          color: '#10b981',
          camera: [7.2, 5.2, 9.6],
          target: [5.6, 1.8, 0]
        },
        {
          id: 'slo_balance',
          name: 'P:D 弹性配比与 SLO Goodput',
          short: '按输入/输出比独立扩缩容，突破混部干扰天花板',
          color: '#a855f7',
          camera: [0, 7.6, 15.2],
          target: [0, 1.8, 0]
        }
      ],

      build(ctx) {
        const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
        const m = calcPdDisagg(params.pNodes, params.dNodes, params.kvLink);

        ctx.setTelemetry(
          `PD DISAGG: ${params.pNodes}P : ${params.dNodes}D | ${m.link.name} | KV XFER ${m.kvTransferMs.toFixed(2)} ms | GOODPUT ${m.goodputGainX.toFixed(2)}× vs COLOC`
        );

        const explodeItems = [];
        const pMeshes = [];
        const dMeshes = [];
        const kvPackets = [];
        const tokenStreams = [];

        // ---- LEFT: PREFILL POOL (pNodes Amber Nodes) ----
        const pGroup = new THREE.Group();
        pGroup.position.set(-5.8, 0, 0);
        rootGroup.add(pGroup);

        const pPad = makeBox(3.0, 0.18, 6.2, 0x261808, {
          wireframeEdge: true,
          edgeColor: 0xf59e0b
        });
        pPad.position.set(0, 0.09, 0);
        pGroup.add(pPad);

        const pAnchors = [];
        const pSpan = params.pNodes === 1 ? 0 : 4.2;
        for (let i = 0; i < params.pNodes; i++) {
          const z = params.pNodes === 1 ? 0 : -pSpan / 2 + (i / (params.pNodes - 1)) * pSpan;
          const node = makeBox(1.9, 1.05, 1.05, 0xd97706, {
            emissive: 0xf59e0b,
            emissiveIntensity: 0.55,
            roughness: 0.25,
            metalness: 0.35,
            wireframeEdge: true,
            edgeColor: 0xfef08a
          });
          node.position.set(0, 0.85 + (i % 2) * 0.25, z);
          pGroup.add(node);
          registerPickable(node, 'p_pool');
          pMeshes.push(node);

          // Glowing Tensor Core bar on top of P-node
          const tcBar = makeBox(1.4, 0.14, 0.65, 0xfef08a, {
            emissive: 0xfbbf24,
            emissiveIntensity: 0.9
          });
          tcBar.position.set(0, node.position.y + 0.6, z);
          pGroup.add(tcBar);
          pAnchors.push(new THREE.Vector3(-4.8, node.position.y, z));
        }
        explodeItems.push({ obj: pGroup, base: pGroup.position.clone(), delta: new THREE.Vector3(-1.4, 0, 0) });
        addLabel([-5.8, 3.0, 0], `PREFILL POOL (${params.pNodes}× B200 · ${m.totalPCap.toFixed(1)} req/s)`, '#f59e0b');

        // ---- CENTER: MOONCAKE KV POOL & TRANSFER FABRIC ----
        const cGroup = new THREE.Group();
        cGroup.position.set(0, 0, 0);
        rootGroup.add(cGroup);

        // Mooncake KV Pool Tower (4 glowing cache trays)
        for (let tIdx = 0; tIdx < 4; tIdx++) {
          const tray = makeBox(2.2, 0.42, 3.2, 0x0c2742, {
            emissive: m.link.color,
            emissiveIntensity: 0.42,
            opacity: 0.86,
            wireframeEdge: true,
            edgeColor: m.link.color
          });
          tray.position.set(0, 0.55 + tIdx * 0.68, 0);
          cGroup.add(tray);
          registerPickable(tray, 'kv_fabric');
        }
        const coreRing = makeBox(2.45, 0.14, 3.45, m.link.color, {
          emissive: m.link.color,
          emissiveIntensity: 0.85
        });
        coreRing.position.set(0, 3.05, 0);
        cGroup.add(coreRing);
        ctx.modeState.coreRing = coreRing;
        explodeItems.push({ obj: cGroup, base: cGroup.position.clone(), delta: new THREE.Vector3(0, 1.1, 0) });
        addLabel([0, 3.7, 0], `Mooncake KV Pool · ${m.link.name} (${m.kvTransferMs.toFixed(2)} ms / 1.34GB)`, m.link.hex);

        // ---- RIGHT: DECODE POOL (dNodes Emerald Nodes) ----
        const dGroup = new THREE.Group();
        dGroup.position.set(5.8, 0, 0);
        rootGroup.add(dGroup);

        const dPad = makeBox(3.4, 0.18, 6.8, 0x07211a, {
          wireframeEdge: true,
          edgeColor: 0x10b981
        });
        dPad.position.set(0, 0.09, 0);
        dGroup.add(dPad);

        const dAnchors = [];
        const rows = Math.ceil(params.dNodes / 2);
        for (let i = 0; i < params.dNodes; i++) {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const xOff = (col - 0.5) * 1.45;
          const z = rows === 1 ? 0 : -2.4 + (row / Math.max(1, rows - 1)) * 4.8;
          const y = 0.72 + (col * 0.45);

          const dNode = makeBox(1.15, 0.82, 1.05, 0x059669, {
            emissive: 0x10b981,
            emissiveIntensity: 0.52,
            roughness: 0.25,
            metalness: 0.35,
            wireframeEdge: true,
            edgeColor: 0x6ee7b7
          });
          dNode.position.set(xOff, y, z);
          dGroup.add(dNode);
          registerPickable(dNode, 'd_pool');
          dMeshes.push(dNode);

          dAnchors.push(new THREE.Vector3(5.8 + xOff - 0.58, y, z));

          // Smooth outgoing token packets to users
          for (let k = 0; k < 2; k++) {
            const tp = makePulsePacket(0.11, 0x6ee7b7);
            tp.position.set(5.8 + xOff + 0.7, y, z);
            rootGroup.add(tp);
            tokenStreams.push({
              mesh: tp,
              startX: 5.8 + xOff + 0.65,
              y,
              z,
              offset: k * 0.5 + i * 0.17
            });
          }
        }
        explodeItems.push({ obj: dGroup, base: dGroup.position.clone(), delta: new THREE.Vector3(1.4, 0, 0) });
        addLabel([5.8, 3.0, 0], `DECODE POOL (${params.dNodes}× B200 · ${m.totalDCap.toFixed(1)} req/s · TPOT ${m.tpotPdMs.toFixed(1)} ms)`, '#10b981');
        addLabel([8.6, 1.85, 0], '丝滑 Token 输出流 (零 Prefill 抖动)', '#6ee7b7');

        // ---- FABRIC PIPES: P-Pool -> Mooncake KV Pool -> D-Pool ----
        for (let i = 0; i < pAnchors.length; i++) {
          const pA = pAnchors[i];
          const midY = 0.8 + (i / Math.max(1, pAnchors.length - 1)) * 1.8;
          const { mesh, curve } = makeTube(
            [pA, new THREE.Vector3(-2.6, midY + 0.35, pA.z * 0.55), new THREE.Vector3(-1.12, midY, pA.z * 0.3)],
            m.link.radius,
            m.link.color,
            0.72
          );
          rootGroup.add(mesh);
          registerPickable(mesh, 'kv_fabric');

          const pktCount = params.kvLink === 'nvlink' ? 4 : params.kvLink === 'rdma800' ? 3 : 2;
          for (let k = 0; k < pktCount; k++) {
            const pkt = makeBox(0.24, 0.2, 0.24, 0xfef08a, {
              emissive: 0xfbbf24,
              emissiveIntensity: 0.9
            });
            rootGroup.add(pkt);
            kvPackets.push({ mesh: pkt, curve, offset: k / pktCount + i * 0.19, speed: m.link.speed });
          }
        }

        for (let j = 0; j < dAnchors.length; j++) {
          const dA = dAnchors[j];
          const midY = 0.75 + ((j % 4) / 3) * 1.85;
          const { mesh, curve } = makeTube(
            [new THREE.Vector3(1.12, midY, dA.z * 0.3), new THREE.Vector3(2.8, midY + 0.25, dA.z * 0.65), dA],
            m.link.radius * 0.88,
            m.link.color,
            0.66
          );
          rootGroup.add(mesh);
          registerPickable(mesh, 'kv_fabric');

          const pktCount = params.kvLink === 'nvlink' ? 3 : 2;
          for (let k = 0; k < pktCount; k++) {
            const pkt = makePulsePacket(0.11, m.link.color);
            rootGroup.add(pkt);
            kvPackets.push({ mesh: pkt, curve, offset: k / pktCount + j * 0.13, speed: m.link.speed });
          }
        }

        // Balance status badge in 3D space
        const balColor = m.balanceStatus.includes('平衡') ? '#10b981' : '#f43f5e';
        addLabel([0, 0.15, 3.6], `⚖ ${m.balanceStatus} · SLO Goodput ${m.goodputGainX.toFixed(2)}×`, balColor);

        ctx.modeState.explodeItems = explodeItems;
        ctx.modeState.pMeshes = pMeshes;
        ctx.modeState.dMeshes = dMeshes;
        ctx.modeState.kvPackets = kvPackets;
        ctx.modeState.tokenStreams = tokenStreams;
      },

      update(ctx, t) {
        const ms = ctx.modeState;
        const ex = ctx.explode;

        if (ms.explodeItems) {
          for (const item of ms.explodeItems) {
            item.obj.position.copy(item.base).addScaledVector(item.delta, ex);
          }
        }
        if (ms.pMeshes) {
          for (let i = 0; i < ms.pMeshes.length; i++) {
            ms.pMeshes[i].material.emissiveIntensity = 0.45 + 0.35 * Math.sin(t * 4.8 + i * 0.8);
          }
        }
        if (ms.dMeshes) {
          for (let i = 0; i < ms.dMeshes.length; i++) {
            ms.dMeshes[i].material.emissiveIntensity = 0.4 + 0.25 * Math.sin(t * 3.0 + i * 0.5);
          }
        }
        if (ms.coreRing) {
          ms.coreRing.material.emissiveIntensity = 0.65 + 0.35 * Math.sin(t * 3.8);
        }
        if (ms.kvPackets) {
          for (const p of ms.kvPackets) {
            const u = (t * p.speed * 0.42 + p.offset) % 1;
            p.curve.getPointAt(u, p.mesh.position);
            p.mesh.rotation.y = t * 2.2;
          }
        }
        if (ms.tokenStreams) {
          for (const ts of ms.tokenStreams) {
            const u = (t * 0.68 + ts.offset) % 1;
            ts.mesh.position.set(ts.startX + u * 2.3 + ex * 1.4, ts.y, ts.z);
          }
        }
      },

      getInspector(params, selectedId) {
        const m = calcPdDisagg(params.pNodes, params.dNodes, params.kvLink);

        const focusMap = {
          p_pool: {
            title: `Prefill Pool (${params.pNodes}× P-Node) · 纯算力预填充集群`,
            eli5: 'P 节点只干一件事：用小 TP（如 TP2/TP4）和满载 Tensor Cores 闪电算完 Prompt 的 KV Cache，算完立刻通过 RDMA/NVLink 甩给 D 节点，绝不被长尾 Decode 占着茅坑！'
          },
          kv_fabric: {
            title: `KV Transfer Fabric (${m.link.name}) · Mooncake 分布式 KV 池`,
            eli5: `单条 4096-tok 70B GQA 请求的 KV Cache 仅 ${m.kvPayloadGb.toFixed(2)} GB：通过 ${m.link.name} 传输仅需 ${m.kvTransferMs.toFixed(2)} ms！Mooncake 还将全局节点空闲 DRAM/SSD 聚合成分布式 KVCache 池，实现跨机前缀复用与按层流水传输！`
          },
          d_pool: {
            title: `Decode Pool (${params.dNodes}× D-Node) · 零干扰纯带宽解码池`,
            eli5: 'D 节点彻底摆脱了突发 Prefill 的 254.9 ms 算力抢占：每张卡专注拉大 Batch（如 B=32+）吃满 8 TB/s HBM 带宽，P99 TPOT 稳如直线（22.9 ms）！'
          },
          slo_balance: {
            title: 'PD 分离架构 (Prefill-Decode Disaggregation · Mooncake / DistServe)',
            eli5: `把物理属性截然相反的 Prefill（算力型）与 Decode（带宽型）拆成独立资源池：${params.pNodes}P:${params.dNodes}D 组合在严苛 TTFT/TPOT SLO 下，有效 Goodput 达同规模混部集群的 ${m.goodputGainX.toFixed(2)}×！`
          }
        };
        const focus = focusMap[selectedId] || focusMap.slo_balance;

        return {
          badges: [
            `${params.pNodes}P : ${params.dNodes}D`,
            m.link.name,
            `SLO Goodput ${m.goodputGainX.toFixed(2)}×`
          ],
          title: focus.title,
          subtitle: `70B BF16 GQA (S=4096, O=768, KV=1.342 GB/req) · ${m.balanceStatus}`,
          eli5: focus.eli5,
          kpis: [
            {
              k: '单请求 KV 传输耗时',
              v: `${m.kvTransferMs.toFixed(2)} ms`,
              s: `1.342 GB ÷ ${m.link.bwGbs} GB/s`,
              color: m.link.hex
            },
            {
              k: '端到端 TTFT (无/含层流水)',
              v: `${m.ttftNoPipeMs.toFixed(1)} ms`,
              s: `层异步重叠后 ≈ ${m.ttftLayerPipeMs.toFixed(1)} ms`,
              color: '#f59e0b'
            },
            {
              k: 'Decode TPOT (vs 混部 P99)',
              v: `${m.tpotPdMs.toFixed(2)} ms`,
              s: `混部受干扰 P99 飙至 ${m.tpotColocP99Ms.toFixed(0)} ms`,
              color: '#10b981'
            },
            {
              k: 'SLO Goodput 增益',
              v: `${m.goodputGainX.toFixed(2)}×`,
              s: `PD ${m.pdGoodputReqS.toFixed(1)} vs 混部 ${m.colocGoodputReqS.toFixed(1)} req/s`,
              color: m.goodputGainX >= 1.5 ? '#10b981' : '#f43f5e'
            }
          ],
          formula: `
            <div><strong>单请求 KV Payload (70B GQA: L=80, n_kv=8, d=128, BF16):</strong></div>
            <div><code>KV_bytes = 4096 × (2×80×8×128×2) = 1.342 GB</code></div>
            <div><code>T_kv = 1.342 GB / ${m.link.bwGbs} GB/s = ${m.kvTransferMs.toFixed(2)} ms</code></div>
            <div style="margin-top:6px;"><strong>双池吞吐与配比平衡 (S=4096, O=768):</strong></div>
            <div><code>P-Pool = ${params.pNodes} × 3.92 = ${m.totalPCap.toFixed(2)} req/s</code></div>
            <div><code>D-Pool = ${params.dNodes} × 1.82 = ${m.totalDCap.toFixed(2)} req/s</code></div>
            <div><code>聚合 KV 流量 = ${m.aggKvTrafficGbs.toFixed(1)} GB/s</code> (链路余量充足)</div>
          `,
          deepPoints: [
            '<strong>异构并行策略解耦：</strong>PD 分离不仅消除干扰，更允许 P 节点采用低通信开销的小 TP/高 DP，而 D 节点采用大 EP / 大 TP + 大 Batch（如 DeepSeek-V3/R1 生产集群用 4P + 18D 节点配比！）。',
            '<strong>Layer-wise KV Pipelining 掩盖网络延迟：</strong>P 节点算完第 1 层注意力就立即通过 GPUDirect RDMA 异步发送第 1 层 KV，80 层边算边传，实际暴露在 TTFT 上的传输延迟仅剩 <code>T_kv / 80</code>（800G RDMA 下仅 0.17 ms）！',
            '<strong>Mooncake 以 KVCache 为中心的架构：</strong>当输入极长（如 64K–128K）时，P 节点先查全局 Mooncake DRAM/SSD KV Pool，命中前缀直接跳过 Prefill 并由 D 节点拉取，进一步削峰填谷。'
          ]
        };
      }
    }
  ]
});
