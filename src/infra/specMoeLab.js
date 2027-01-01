import { createInfraLab } from './infraShell.js';

// ============================================================================
// Exact Mathematical Models (Zero Approximation Errors)
// ============================================================================

function computeSpecMetrics(specType, gamma, alpha) {
  const g = Math.max(1, Math.round(gamma));
  const a = Math.min(0.99, Math.max(0.01, alpha));

  if (specType === 'autoregressive') {
    return {
      expectedTokens: 1.0,
      draftCostC: 0.0,
      stepCostRatio: 1.0,
      speedup: 1.0,
      verifyPositions: 1,
      treeNodes: 1,
      hbmReadsPerToken: 1.0,
      modeName: '标准自回归解码 (Autoregressive Baseline)',
      draftDesc: '无 Draft 模型 · 每生成 1 个 Token 必须完整读取一次 Target 巨型权重'
    };
  }

  // Exact Leviathan et al. (2023) / Chen et al. (2023) lossless verification expectation:
  // E[L] = 1 + sum_{k=1..gamma} alpha^k = (1 - alpha^(gamma + 1)) / (1 - alpha)
  const expectedTokens = (1 - Math.pow(a, g + 1)) / (1 - a);

  const cfgMap = {
    draft_verify: {
      c: 0.12,
      treeNodes: g,
      modeName: '独立小模型投机 (Draft-Verify)',
      draftDesc: '独立 7B/8B Draft 模型串行起草 γ 步，再由 70B/671B Target 一次性并行验收'
    },
    eagle_tree: {
      c: 0.05,
      treeNodes: g * 2 + 1,
      modeName: 'EAGLE 树状投机解码 (EAGLE-2/3 Tree)',
      draftDesc: '复用 Target 隐状态 + 轻量单层 Draft Head 生成多分支候选树，Tree Mask 一次并行验证'
    },
    mtp: {
      c: 0.05,
      treeNodes: g,
      modeName: '原生多 Token 预测 (DeepSeek / Qwen MTP)',
      draftDesc: '训练期原生内置 γ 个轻量 MTP 预测头，零外部模型运维，单次 Target Pass 验收 γ+1 位置'
    }
  };

  const cfg = cfgMap[specType] || cfgMap.mtp;
  const stepCostRatio = 1 + g * cfg.c;
  const speedup = expectedTokens / stepCostRatio;

  return {
    expectedTokens,
    draftCostC: cfg.c,
    stepCostRatio,
    speedup,
    verifyPositions: g + 1,
    treeNodes: cfg.treeNodes,
    hbmReadsPerToken: 1 / expectedTokens,
    modeName: cfg.modeName,
    draftDesc: cfg.draftDesc
  };
}

function computeMoeMetrics(moeOpt, hotSkew) {
  const EP = 8;
  const B = 256;          // tokens per GPU per micro-batch
  const topK = 8;         // DeepSeek-V3/R1 top-8 active experts
  const H = 7168;         // hidden dim
  const dtypeBytes = 2;   // BF16 = 2 bytes

  // Exact All-to-All bytes per GPU per layer (Dispatch + Combine = 2x):
  // Bytes = 2 * B * topK * H * dtype_bytes * (EP - 1) / EP
  const a2aBytes = 2 * B * topK * H * dtypeBytes * ((EP - 1) / EP);
  const a2aMiB = a2aBytes / (1024 * 1024); // Exactly 49.00 MiB for B=256, topK=8, H=7168, BF16, EP=8

  const baseCompMs = 1.00;
  const baseCommMs = 0.80;

  const isEplb = moeOpt === 'eplb' || moeOpt === 'dual_overlap';
  const isOverlap = moeOpt === 'dual_overlap';

  // Naive suffers full straggler slowdown = skew; EPLB replicates hot experts to flatten skew
  const effSkew = isEplb ? 1 + (hotSkew - 1) * 0.12 : hotSkew;
  const tComp = baseCompMs * effSkew;
  const tComm = baseCommMs;

  const serialStepMs = tComp + tComm;
  const overlapRatio = Math.max(tComp, tComm) / (tComp + tComm);
  const stepMs = isOverlap ? Math.max(tComp, tComm) : serialStepMs;

  // Baseline naive step at current skew for relative speedup comparison
  const naiveStepMs = baseCompMs * hotSkew + baseCommMs;
  const speedupVsNaive = naiveStepMs / stepMs;
  const gpuUtilPct = (baseCompMs / stepMs) * 100;
  const hiddenCommPct = isOverlap ? (1 - overlapRatio) * 100 : 0;

  // Compute per-GPU normalized load across 8 GPUs (mean = 1.0)
  const loads = new Array(EP).fill(1.0);
  if (!isEplb) {
    // GPU 2 is the hot straggler receiving hotSkew * average tokens
    loads[2] = hotSkew;
    const rem = Math.max(0.15, (EP - hotSkew) / (EP - 1));
    for (let i = 0; i < EP; i++) {
      if (i !== 2) loads[i] = rem;
    }
  } else {
    // EPLB replicates hot experts onto neighboring GPUs (1, 3, 5) to flatten load
    const delta = (effSkew - 1);
    const pattern = [1 - delta * 0.4, 1 + delta * 0.55, 1 + delta, 1 + delta * 0.45, 1 - delta * 0.5, 1 + delta * 0.35, 1 - delta * 0.7, 1 - delta * 0.75];
    for (let i = 0; i < EP; i++) loads[i] = Math.max(0.5, pattern[i]);
  }

  return {
    EP, B, topK, H, dtypeBytes,
    a2aBytes,
    a2aMiB,
    hotSkew,
    effSkew,
    tComp,
    tComm,
    stepMs,
    serialStepMs,
    overlapRatio,
    hiddenCommPct,
    speedupVsNaive,
    gpuUtilPct,
    isEplb,
    isOverlap,
    loads
  };
}

const KV_ARCHS = [
  {
    id: 'mha',
    name: 'MHA (Legacy)',
    short: '64H×128, 80L · 2,560 GiB @1M',
    modelRef: '传统 Dense MHA (64 KV Heads × 128D, 80L)',
    color: '#f43f5e',
    hex: 0xf43f5e,
    bytesPerTokBf16: 2 * 80 * 64 * 128 * 2, // 2,621,440 B = 2,560 KiB/tok
    constStateGiB: 0,
    fp8Scale: 0.5,
    formulaNote: '2 × 80L × 64H × 128D × dtype'
  },
  {
    id: 'gqa8',
    name: 'GQA-8 (Qwen2.5-72B)',
    short: '8 KV Heads, 80L · 320 GiB @1M',
    modelRef: 'Qwen2.5-72B / Llama-3-70B (GQA-8, 80L)',
    color: '#fb923c',
    hex: 0xfb923c,
    bytesPerTokBf16: 2 * 80 * 8 * 128 * 2, // 327,680 B = 320 KiB/tok
    constStateGiB: 0,
    fp8Scale: 0.5,
    formulaNote: '2 × 80L × 8H × 128D × dtype (8× 压缩)'
  },
  {
    id: 'mla',
    name: 'MLA (DeepSeek-V3/R1)',
    short: '576 dims/L, 61L · 68.6 GiB @1M',
    modelRef: 'DeepSeek-V3 / R1 (512 latent + 64 RoPE, 61L)',
    color: '#38bdf8',
    hex: 0x38bdf8,
    bytesPerTokBf16: 61 * 576 * 2, // 70,272 B = 68.625 KiB/tok (~70.3 KB/tok)
    constStateGiB: 0,
    fp8Scale: 0.5,
    formulaNote: '61L × (512 + 64) × dtype (37.3× 压缩)'
  },
  {
    id: 'ssm_hybrid',
    name: '3:1 SSM Hybrid',
    short: 'Nemotron-3 Ultra · 12.38 GiB @1M',
    modelRef: 'Nemotron-3 Ultra (12 Attn + O(1) Mamba-2) / Qwen3.5-397B',
    color: '#a855f7',
    hex: 0xa855f7,
    bytesPerTokBf16: 2 * 12 * 2 * 128 * 2, // 12,288 B = 12 KiB/tok (12 Attn layers, GQA-2)
    constStateGiB: 390.8 / 1024,           // 390.8 MiB constant O(1) Mamba-2 recurrent state
    fp8Scale: 0.5,
    formulaNote: '12L × 2H × 128D × 2 × dtype + 390.8 MiB O(1) State'
  },
  {
    id: 'csa_qsa',
    name: 'CSA2 / QSA Sparse',
    short: 'DS-V4.1 890 B/tok · 0.872 GiB @1M',
    modelRef: 'DeepSeek-V4.1 CSA2 (890 B/tok) / Qwen4 QSA (budget=2048)',
    color: '#10b981',
    hex: 0x10b981,
    bytesPerTokBf16: 890,                  // 890 B/tok compressed latent + 3 MiB indexer meta
    constStateGiB: 3.0 / 1024,             // ~3 MiB sparse indexer metadata -> 0.872 GiB @ 1M
    fp8Scale: 1.0,                         // Already native ultra-compressed quantized latent
    formulaNote: '890 B/tok 极低比特潜变量 + QSA 恒定 2048-tok 读预算'
  }
];

function getContextTokens(contextK) {
  const k = Number(contextK);
  if (k === 262) return 256 * 1024;   // 262,144 (256 Ki)
  if (k === 1024) return 1024 * 1024; // 1,048,576 (1 Mi)
  return k * 1024;
}

function computeKvFootprints(contextK, precision) {
  const tokens = getContextTokens(contextK);
  const isFp8 = precision === 'fp8';

  const items = KV_ARCHS.map((arch) => {
    const scale = isFp8 ? arch.fp8Scale : 1.0;
    const bytesPerTok = arch.bytesPerTokBf16 * scale;
    const kvGiB = (bytesPerTok * tokens) / (1024 ** 3);
    const totalGiB = kvGiB + arch.constStateGiB;
    return {
      ...arch,
      bytesPerTok,
      kibPerTok: bytesPerTok / 1024,
      kvGiB,
      totalGiB
    };
  });

  const mhaTotal = items[0].totalGiB;
  return {
    tokens,
    isFp8,
    items: items.map((it) => ({
      ...it,
      compressionVsMha: mhaTotal / Math.max(1e-6, it.totalGiB),
      pctOf80G: (it.totalGiB / 80) * 100
    }))
  };
}

function mapGiBToHeight(gib) {
  // Calibrated log scale so 0.87 GiB..2560 GiB are all simultaneously legible while preserving exact ordering
  return 0.28 + Math.log10(1 + gib * 4) * 2.05;
}

// ============================================================================
// Mode 1 Builder: Speculative Decoding 3D Stage
// ============================================================================

function buildSpecDecodeScene(ctx) {
  const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
  const { specType, gamma, acceptRate } = params;
  const m = computeSpecMetrics(specType, gamma, acceptRate);

  const st = ctx.modeState;
  st.parts = {};
  st.packets = [];
  st.draftTokens = [];
  st.verifySlots = [];
  st.outTokens = [];
  st.treeLines = [];
  st.phase = 0;

  // 1. Giant HBM Weight Vault (Left)
  const hbmGroup = new THREE.Group();
  hbmGroup.position.set(-6.0, 0, 0);
  const hbmSlab = makeBox(2.2, 4.6, 3.8, 0x1e293b, { roughness: 0.35, metalness: 0.65, wireframeEdge: true, edgeColor: 0xf59e0b });
  hbmSlab.position.y = 2.3;
  hbmGroup.add(hbmSlab);

  // Stacked HBM DRAM weight banks inside vault
  st.hbmBanks = [];
  for (let i = 0; i < 6; i++) {
    const bank = makeBox(1.85, 0.45, 3.3, 0x0f172a, {
      emissive: 0xf59e0b,
      emissiveIntensity: 0.22,
      wireframeEdge: true,
      edgeColor: 0xfbbf24
    });
    bank.position.y = 0.55 + i * 0.7;
    hbmGroup.add(bank);
    st.hbmBanks.push(bank);
  }
  rootGroup.add(hbmGroup);
  registerPickable(hbmGroup, 'hbm_vault');
  st.parts.hbm = { group: hbmGroup, base: hbmGroup.position.clone(), dir: new THREE.Vector3(-1.4, 0, 0) };
  addLabel([-6.0, 5.1, 0], 'HBM 权重库 (70B–671B Target Weights)', '#f59e0b');

  // HBM -> Target massive bandwidth bus (3 parallel tubes)
  st.hbmBusCurves = [];
  for (let k = -1; k <= 1; k++) {
    const { mesh, curve } = makeTube([[-4.9, 2.3 + k * 0.9, k * 0.6], [-1.5, 2.3 + k * 0.8, k * 0.6], [1.4, 2.3 + k * 0.7, k * 0.5]], 0.08, 0xf59e0b, 0.45);
    rootGroup.add(mesh);
    st.hbmBusCurves.push(curve);
    const pkt = makePulsePacket(0.14, 0xfbbf24);
    rootGroup.add(pkt);
    st.packets.push({ mesh: pkt, curve, offset: (k + 1) * 0.33, speed: 0.45, kind: 'hbm' });
  }

  // 2. Draft / EAGLE Tree / MTP Engine (Center-Left)
  const draftGroup = new THREE.Group();
  draftGroup.position.set(-2.2, 0, 1.8);

  if (specType === 'autoregressive') {
    // Dimmed disabled bay showing no speculative drafter
    const emptyPad = makeBox(2.2, 0.16, 2.2, 0x334155, { opacity: 0.45, wireframeEdge: true, edgeColor: 0x64748b });
    emptyPad.position.y = 0.08;
    draftGroup.add(emptyPad);
    addLabel([-2.2, 1.3, 1.8], '无 Draft 引擎 (纯串行逐 Token 解码)', '#94a3b8');
  } else {
    const draftColor = specType === 'eagle_tree' ? 0xa855f7 : specType === 'mtp' ? 0x10b981 : 0x38bdf8;
    const draftHexStr = specType === 'eagle_tree' ? '#a855f7' : specType === 'mtp' ? '#10b981' : '#38bdf8';

    // Compact lightweight Draft core
    const coreH = specType === 'draft_verify' ? 1.5 : 1.05;
    const core = makeBox(1.5, coreH, 1.5, 0x0f172a, {
      emissive: draftColor,
      emissiveIntensity: 0.45,
      wireframeEdge: true,
      edgeColor: draftColor
    });
    core.position.y = coreH / 2 + 0.15;
    draftGroup.add(core);

    // Sprout gamma candidate tokens (or branching tree for EAGLE)
    const g = Math.round(gamma);
    for (let i = 0; i < g; i++) {
      const xOff = 1.15 + i * 0.62;
      const yBase = 1.5 + (specType === 'mtp' ? (i - (g - 1) / 2) * 0.48 : 0.2);

      const tokMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 16, 16),
        new THREE.MeshStandardMaterial({
          color: draftColor,
          emissive: draftColor,
          emissiveIntensity: 0.65,
          roughness: 0.2,
          metalness: 0.25
        })
      );
      tokMesh.position.set(xOff, yBase, 0);
      draftGroup.add(tokMesh);
      st.draftTokens.push({ mesh: tokMesh, step: i, branch: 0, basePos: tokMesh.position.clone() });

      // Branch connection line
      const prevPos = i === 0
        ? new THREE.Vector3(0.75, coreH / 2 + 0.15, 0)
        : (specType === 'mtp'
          ? new THREE.Vector3(0.75, coreH / 2 + 0.15, 0)
          : new THREE.Vector3(1.15 + (i - 1) * 0.62, yBase, 0));
      const { mesh: stem } = makeTube([prevPos, tokMesh.position], 0.035, draftColor, 0.7);
      draftGroup.add(stem);

      // EAGLE Tree adds upper/lower candidate branches to visualize Tree Attention Verification!
      if (specType === 'eagle_tree') {
        const branchDirs = i % 2 === 0 ? [0.78, -0.78] : [0.62];
        branchDirs.forEach((zOff, bi) => {
          const bPos = new THREE.Vector3(xOff + 0.12, yBase + (bi === 0 ? 0.52 : -0.45), zOff);
          const bSphere = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.16, 0),
            new THREE.MeshStandardMaterial({
              color: 0xc084fc,
              emissive: 0xa855f7,
              emissiveIntensity: 0.55,
              roughness: 0.25
            })
          );
          bSphere.position.copy(bPos);
          draftGroup.add(bSphere);
          st.draftTokens.push({ mesh: bSphere, step: i, branch: bi + 1, basePos: bPos.clone() });

          const { mesh: bTube } = makeTube([prevPos, bPos], 0.025, 0xc084fc, 0.55);
          draftGroup.add(bTube);
        });
      }
    }

    const labelMap = {
      draft_verify: `轻量 Draft 模型 (起草 γ=${g} 步 · c=0.12)`,
      eagle_tree: `EAGLE 特征头 + 候选树 (${m.treeNodes} 树节点 · c=0.05)`,
      mtp: `原生 MTP 多头预测 (γ=${g} 并行头 · c=0.05)`
    };
    addLabel([-1.2, 3.15, 1.8], labelMap[specType], draftHexStr);
  }

  rootGroup.add(draftGroup);
  registerPickable(draftGroup, 'draft_engine');
  st.parts.draft = { group: draftGroup, base: draftGroup.position.clone(), dir: new THREE.Vector3(0, 0.5, 1.3) };

  // 3. Target Model Parallel Verifier (Center-Right)
  const targetGroup = new THREE.Group();
  targetGroup.position.set(2.2, 0, 0);

  const slotsCount = m.verifyPositions; // 1 for AR, gamma+1 for speculative
  const chamberW = Math.max(2.0, slotsCount * 0.52 + 0.9);
  const chamber = makeBox(chamberW, 3.6, 3.4, 0x0f172a, {
    roughness: 0.28,
    metalness: 0.55,
    opacity: 0.82,
    wireframeEdge: true,
    edgeColor: 0x38bdf8
  });
  chamber.position.y = 1.8;
  targetGroup.add(chamber);

  // Parallel verification lanes inside Target Verifier
  for (let i = 0; i < slotsCount; i++) {
    const xSlot = (i - (slotsCount - 1) / 2) * 0.5;
    const isBonus = specType !== 'autoregressive' && i === slotsCount - 1;
    const slotColor = isBonus ? 0xf59e0b : 0x38bdf8;
    const lane = makeBox(0.32, 2.75, 2.5, slotColor, {
      emissive: slotColor,
      emissiveIntensity: 0.35,
      opacity: 0.62,
      wireframeEdge: true,
      edgeColor: slotColor
    });
    lane.position.set(xSlot, 1.8, 0);
    targetGroup.add(lane);
    st.verifySlots.push({ mesh: lane, idx: i, isBonus });
  }

  // EAGLE feedback loop: Target hidden state -> EAGLE Feature Head
  if (specType === 'eagle_tree') {
    const { mesh: fbMesh, curve: fbCurve } = makeTube([
      [2.2, 3.65, 0.6],
      [0.1, 4.35, 1.4],
      [-2.2, 1.65, 1.8]
    ], 0.055, 0xc084fc, 0.72);
    rootGroup.add(fbMesh);
    const fbPkt = makePulsePacket(0.11, 0xe879f9);
    rootGroup.add(fbPkt);
    st.packets.push({ mesh: fbPkt, curve: fbCurve, offset: 0.5, speed: 0.75, kind: 'feedback' });
  }

  rootGroup.add(targetGroup);
  registerPickable(targetGroup, 'target_verifier');
  st.parts.target = { group: targetGroup, base: targetGroup.position.clone(), dir: new THREE.Vector3(0.4, 0.6, 0) };
  addLabel([2.2, 4.15, 0],
    specType === 'autoregressive'
      ? 'Target 模型 (单位置串行前向: 1 Token/Pass)'
      : `Target 并行验证器 (1 次前向同时算 γ+1=${slotsCount} 位置!)`,
    '#38bdf8');

  // 4. Lossless Rejection Sampling Gate & Output Token Stream (Right)
  const gateGroup = new THREE.Group();
  gateGroup.position.set(6.2, 0, 0);

  const gateFrame = makeBox(0.45, 3.4, 3.2, 0x10b981, {
    emissive: 0x10b981,
    emissiveIntensity: 0.35,
    opacity: 0.42,
    wireframeEdge: true,
    edgeColor: 0x34d399
  });
  gateFrame.position.set(-0.7, 1.7, 0);
  gateGroup.add(gateFrame);

  // Expected accepted count visual indicator
  const expectedAcceptedDraft = Math.min(Math.round(gamma), Math.max(1, Math.round(m.expectedTokens - 1)));
  for (let i = 0; i < slotsCount; i++) {
    const isBonus = specType !== 'autoregressive' && i === slotsCount - 1;
    const isAccepted = specType === 'autoregressive' || i < expectedAcceptedDraft;
    const isResampled = specType !== 'autoregressive' && !isBonus && i === expectedAcceptedDraft;

    const col = isBonus ? 0xf59e0b : isAccepted ? 0x10b981 : isResampled ? 0xf43f5e : 0x475569;
    const orb = new THREE.Mesh(
      isBonus ? new THREE.OctahedronGeometry(0.26, 0) : new THREE.SphereGeometry(0.22, 16, 16),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: (isAccepted || isBonus || isResampled) ? 0.65 : 0.12,
        roughness: 0.22,
        metalness: 0.3
      })
    );
    const zSpread = (i - (slotsCount - 1) / 2) * 0.62;
    orb.position.set(0.65 + (isBonus ? 0.55 : 0), 1.85, zSpread);
    gateGroup.add(orb);

    // Status ring around accepted / bonus tokens
    if (isAccepted || isBonus) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.035, 8, 24),
        new THREE.MeshBasicMaterial({ color: isBonus ? 0xfbbf24 : 0x34d399 })
      );
      ring.position.copy(orb.position);
      gateGroup.add(ring);
    }

    st.outTokens.push({ mesh: orb, idx: i, isBonus, isAccepted, isResampled, baseX: orb.position.x });
  }

  rootGroup.add(gateGroup);
  registerPickable(gateGroup, 'rejection_gate');
  st.parts.gate = { group: gateGroup, base: gateGroup.position.clone(), dir: new THREE.Vector3(1.5, 0, 0) };
  addLabel([6.3, 3.9, 0],
    specType === 'autoregressive'
      ? '输出流: 1.00 tok/step'
      : `无损拒绝采样门 · E[L]=${m.expectedTokens.toFixed(2)} tok/step (+1 Bonus)`,
    '#10b981');

  ctx.setTelemetry(
    `${m.modeName} | E[L]=${m.expectedTokens.toFixed(2)} tok/step | 理论加速 ${m.speedup.toFixed(2)}× | 分布误差 0.000%`
  );
}

function updateSpecDecodeScene(ctx, t) {
  const st = ctx.modeState;
  const ex = ctx.explode;

  if (st.parts) {
    Object.values(st.parts).forEach((p) => {
      p.group.position.copy(p.base).addScaledVector(p.dir, ex * 1.4);
    });
  }

  // Pulse HBM banks to show weight-read bandwidth waves
  if (st.hbmBanks) {
    st.hbmBanks.forEach((b, i) => {
      const wave = 0.2 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.2 - i * 0.55), 2);
      b.material.emissiveIntensity = wave;
    });
  }

  // Animate packets along HBM bus & feedback loop
  if (st.packets) {
    st.packets.forEach((p) => {
      const u = (t * p.speed + p.offset) % 1;
      p.curve.getPointAt(u, p.mesh.position);
    });
  }

  // Cycle animation: Draft sprout -> Target parallel flash -> Output accept/bonus pop
  const cycle = (t * 0.55) % 1;
  if (st.draftTokens) {
    st.draftTokens.forEach((dt) => {
      const appear = Math.min(1, Math.max(0.25, (cycle * 2.4) - dt.step * 0.16));
      dt.mesh.scale.setScalar(appear);
      dt.mesh.position.y = dt.basePos.y + Math.sin(t * 3 + dt.step) * 0.07;
    });
  }

  if (st.verifySlots) {
    // Parallel flash happens simultaneously across ALL slots during [0.42, 0.72]
    const flash = (cycle > 0.40 && cycle < 0.74) ? 0.95 : 0.25;
    st.verifySlots.forEach((s) => {
      s.mesh.material.emissiveIntensity = flash;
    });
  }

  if (st.outTokens) {
    const emitPulse = cycle > 0.68 ? 1.18 : 0.92;
    st.outTokens.forEach((ot) => {
      ot.mesh.scale.setScalar(ot.isAccepted || ot.isBonus ? emitPulse : 0.78);
      if (ot.isBonus) {
        ot.mesh.rotation.y = t * 2.4;
      }
    });
  }
}

function getSpecDecodeInspector(params, selectedId) {
  const { specType, gamma, acceptRate } = params;
  const m = computeSpecMetrics(specType, gamma, acceptRate);
  const g = Math.round(gamma);
  const aPow = Math.pow(acceptRate, g + 1);

  const formulaHtml = specType === 'autoregressive'
    ? `<code>Autoregressive Baseline</code><br/>
       E[L] = <code>1.00</code> token / Target pass<br/>
       Speedup = <code>1.00×</code> (每次读取整份权重仅产出 1 Token)<br/>
       Arithmetic Intensity ≈ <code>1–2 FLOPs/Byte</code> (极度 HBM 带宽受限)`
    : `<code>E[L] = (1 - α^(γ+1)) / (1 - α)</code><br/>
       = (1 - ${acceptRate.toFixed(2)}^${g + 1}) / (1 - ${acceptRate.toFixed(2)}) = (1 - ${aPow.toFixed(4)}) / ${(1 - acceptRate).toFixed(2)} = <code>${m.expectedTokens.toFixed(2)} tok/step</code><br/>
       <code>Speedup = E[L] / (1 + γ · c)</code> = ${m.expectedTokens.toFixed(2)} / (1 + ${g} × ${m.draftCostC}) = <code>${m.speedup.toFixed(2)}×</code><br/>
       <code>无损验收定理</code>: P(x) = q(x)·min(1, p/q) + (1-β)·norm(max(0, p-q)) ≡ <code>p(x)</code>`;

  const nodeCards = {
    hbm_vault: {
      badges: ['MEMORY-WALL BOTTLENECK', 'HBM3e / HBM4'],
      title: 'HBM 权重库：Decode 阶段的物理瓶颈',
      subtitle: '为什么大模型推理慢？不是算力不够，而是每次吐 1 个字都要把几百 GB 权重从 HBM 搬进 SRAM！',
      eli5: '想象你要翻完一整套《大英百科全书》才能写下 1 个字。投机解码的魔法在于：既然每次都要把书搬上桌，那就一次把草稿里的 4~6 个字全对照核验一遍，搬书时间几乎不变，产出却翻了 2.8 倍！',
      deepPoints: [
        'Decode 阶段 Batch 较小时，GEMM 算术强度仅 ~1–4 FLOPs/Byte，远低于 H100/B200 的 ~295 FLOPs/Byte 屋顶线拐点，95%+ Tensor Core 处于空转等待 HBM 搬运状态。',
        `当前配置下每次 Target 权重读取平均产出 <strong>${m.expectedTokens.toFixed(2)}</strong> 个有效 Token，等效单 Token HBM 权重搬运量下降至基线的 <strong>${(m.hbmReadsPerToken * 100).toFixed(1)}%</strong>。`,
        '注意 Batch Size 极大时（如 B ≥ 128 进入 Compute-Bound 区间），并行验证 γ+1 位置会挤占 Tensor Core 算力，此时应动态下调 γ 甚至自动关闭投机解码。'
      ]
    },
    draft_engine: {
      badges: ['DRAFT / EAGLE / MTP', `γ = ${g} STEPS`],
      title: m.modeName,
      subtitle: m.draftDesc,
      eli5: 'Draft 引擎就像一位手速极快的速记员先写出未来几步的草稿；EAGLE 直接复用主模型隐状态画出候选树，而 DeepSeek/Qwen 的 MTP 更是把速记员原生炼进了主模型体内。',
      deepPoints: [
        '<strong>Draft-Verify (c ≈ 0.12)</strong>：独立小模型需额外加载权重与维护双套 KV Cache，且词表必须与 Target 严格一致。',
        '<strong>EAGLE-2/3 Tree (c ≈ 0.05)</strong>：抛弃独立词嵌入层，直接吃 Target 倒数第二层特征向量 h_t，单层轻量 Transformer 生成多分支树，配合定制 Tree Attention Mask 一次核验多条路径，显著拉升接收长度。',
        '<strong>Native MTP (c ≈ 0.05)</strong>：DeepSeek-V3/V4 与 Qwen3.5 在预训练阶段即联合训练 Multi-Token Prediction 头，既提升主干长程表征质量，推理期又可直接零运维开启原生投机解码。'
      ]
    },
    target_verifier: {
      badges: ['PARALLEL VERIFY', `${m.verifyPositions} POSITIONS / PASS`],
      title: `Target 并行验证器 (${m.verifyPositions} 位置单次前向)`,
      subtitle: '把 γ 个草稿 Token + 1 个上下文末尾 Token 打包，用一次 Prefill 式并行矩阵乘法算出所有精确概率分布 p(x)',
      eli5: 'Target 大模型不再“写一个字查一次字典”，而是化身批卷老师：一次扫完 γ+1 个空格，同时给出每个位置的标准答案概率分布，耗时几乎等于只算 1 个位置！',
      deepPoints: [
        `在单次 Forward Pass 中，Target 模型并行输出 γ+1 = <strong>${m.verifyPositions}</strong> 个位置的 logits：前 γ 个用于逐一校验 Draft 提案，最后一个位置在全部接受时直接赠送 <strong>+1 Bonus Token</strong>！`,
        '因此即使全被拒绝（第 1 个就错），Target 依然基于第 1 个位置的残差分布修正产出 1 个精确 Token——最坏情况也保证每步 ≥ 1 Token，绝不会死循环或倒退。',
        'EAGLE Tree 模式下，Attention 需传入定制的树状因果掩码（Tree Causal Mask），确保同层兄弟分支互不可见、子分支仅可见祖先路径。'
      ]
    },
    rejection_gate: {
      badges: ['ZERO ACCURACY LOSS', 'EXACT p(x)'],
      title: '数学无损拒绝采样门 (Lossless Rejection Sampling)',
      subtitle: '为什么投机解码加速 2.8× 却与原模型输出分布 100% 数学等价？',
      eli5: '对于草稿猜的每个词 x，如果大模型认为它比草稿更靠谱 (p(x) ≥ q(x)) 就直接放行；如果草稿高估了它，就按 p(x)/q(x) 的概率放行，被拒时从“大模型多出来的概率池 max(0, p-q)”里补抽——正负抵消后，最终概率恰好严丝合缝等于 p(x)！',
      deepPoints: [
        '<strong>严格证明</strong>：令接受概率为 min(1, p(x)/q(x))，拒绝后从归一化残差分布 norm(max(0, p(x)-q(x))) 重采样。则任意词 x 的总输出概率为 min(q(x), p(x)) + max(0, p(x) - q(x)) = <strong>p(x)</strong>，对任意温度 T 与 Top-p/Top-k 采样均严格无损！',
        `当 α = ${acceptRate.toFixed(2)}, γ = ${g} 时，期望每步净产出 E[L] = <strong>${m.expectedTokens.toFixed(2)}</strong> tokens（包含第 γ+1 位的 Bonus Token 贡献）。`,
        '代码补全、JSON 结构化输出、RAG 摘录等高确定性任务 α 常高达 0.85–0.92，实测端到端加速可达 3.0×–3.8×。'
      ]
    }
  };

  const card = nodeCards[selectedId] || nodeCards.draft_engine;
  return {
    ...card,
    kpis: [
      { k: '每步期望产出 E[L]', v: `${m.expectedTokens.toFixed(2)} tok`, s: `含 +1 Bonus/修正位 (γ=${g})`, color: '#10b981' },
      { k: '端到端理论加速比', v: `${m.speedup.toFixed(2)}×`, s: `c = ${m.draftCostC.toFixed(2)} (Draft/Target)`, color: '#f59e0b' },
      { k: '并行验证位置数', v: `${m.verifyPositions} pos`, s: specType === 'eagle_tree' ? `Tree 候选 ${m.treeNodes} 节点` : '单次 Target Pass', color: '#38bdf8' },
      { k: '分布精度损失', v: '0.000%', s: '精确保持 Target p(x)', color: '#a855f7' }
    ],
    formula: formulaHtml
  };
}

// ============================================================================
// Mode 2 Builder: MoE Serving (All-to-All Overlap & EPLB) 3D Stage
// ============================================================================

function buildMoeServingScene(ctx) {
  const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
  const { moeOpt, hotSkew } = params;
  const m = computeMoeMetrics(moeOpt, hotSkew);

  const st = ctx.modeState;
  st.gpus = [];
  st.arcsA = [];
  st.arcsB = [];
  st.packetsA = [];
  st.packetsB = [];
  st.timelineMeshes = [];

  const radius = 4.75;

  // Central NVLink / DeepEP Interconnect Hub Ring
  const hubGroup = new THREE.Group();
  const ringTorus = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.56, 0.11, 12, 64),
    new THREE.MeshStandardMaterial({
      color: m.isOverlap ? 0x38bdf8 : 0x64748b,
      emissive: m.isOverlap ? 0x0284c7 : 0x1e293b,
      emissiveIntensity: m.isOverlap ? 0.65 : 0.25,
      roughness: 0.25,
      metalness: 0.7
    })
  );
  ringTorus.rotation.x = Math.PI / 2;
  ringTorus.position.y = 0.7;
  hubGroup.add(ringTorus);

  // Secondary overlapping channel ring for Dual-Batch Overlap (DeepEP)
  if (m.isOverlap) {
    const ringTorusB = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.44, 0.08, 12, 64),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.75,
        roughness: 0.25,
        metalness: 0.6
      })
    );
    ringTorusB.rotation.x = Math.PI / 2;
    ringTorusB.position.y = 1.05;
    hubGroup.add(ringTorusB);
  }

  rootGroup.add(hubGroup);
  registerPickable(hubGroup, 'deepep_fabric');
  st.hubGroup = hubGroup;
  addLabel([0, 1.55, 0],
    m.isOverlap
      ? 'DeepEP 双微批异步 All-to-All 互联环 (Batch A || Batch B)'
      : `EP=8 All-to-All 互联环 (${m.a2aMiB.toFixed(1)} MiB/GPU/Layer)`,
    m.isOverlap ? '#38bdf8' : '#f59e0b');

  // 8 GPU Nodes in an Octagonal Ring
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const gx = Math.cos(angle) * radius;
    const gz = Math.sin(angle) * radius;
    const load = m.loads[i];
    const isHotStraggler = !m.isEplb && i === 2 && hotSkew > 1.15;
    const isReplicaHost = m.isEplb && (i === 1 || i === 3 || i === 5);

    const gGroup = new THREE.Group();
    gGroup.position.set(gx, 0, gz);
    gGroup.lookAt(0, 0, 0);

    // GPU Base Chassis
    const chassisColor = isHotStraggler ? 0x7f1d1d : 0x1e293b;
    const edgeColor = isHotStraggler ? 0xf43f5e : isReplicaHost ? 0x10b981 : 0x38bdf8;
    const chassis = makeBox(1.55, 0.45, 1.55, chassisColor, {
      roughness: 0.3,
      metalness: 0.65,
      emissive: isHotStraggler ? 0xf43f5e : 0x000000,
      emissiveIntensity: isHotStraggler ? 0.45 : 0.1,
      wireframeEdge: true,
      edgeColor
    });
    chassis.position.y = 0.225;
    gGroup.add(chassis);

    // Dynamic Load Gauge Bar (scales with expert token load!)
    const barH = Math.max(0.4, load * 1.45);
    const barColor = isHotStraggler ? 0xf43f5e : (m.isOverlap ? 0x38bdf8 : m.isEplb ? 0x10b981 : 0xf59e0b);
    const loadBar = makeBox(0.68, barH, 0.68, barColor, {
      emissive: barColor,
      emissiveIntensity: isHotStraggler ? 0.72 : 0.38,
      opacity: 0.88,
      wireframeEdge: true,
      edgeColor: barColor
    });
    loadBar.position.set(0, 0.45 + barH / 2, 0);
    gGroup.add(loadBar);

    // Redundant Hot Expert Replica Module (visible in EPLB / Dual-Overlap)
    let replicaMesh = null;
    if (isReplicaHost) {
      replicaMesh = makeBox(0.42, 0.55, 0.42, 0xfbbf24, {
        emissive: 0xf59e0b,
        emissiveIntensity: 0.65,
        wireframeEdge: true,
        edgeColor: 0xfef08a
      });
      replicaMesh.position.set(0.52, 0.78, 0.42);
      gGroup.add(replicaMesh);
    }

    // Barrier Idle/Stall Halo on non-straggler GPUs during naive skew
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1.02, 24),
      new THREE.MeshBasicMaterial({
        color: isHotStraggler ? 0xf43f5e : 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isHotStraggler ? 0.85 : 0.25
      })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.05;
    gGroup.add(halo);

    rootGroup.add(gGroup);
    const pickId = (i === 2) ? 'straggler_gpu' : isReplicaHost ? 'eplb_replica' : 'gpu_node';
    registerPickable(gGroup, pickId);

    st.gpus.push({
      index: i,
      group: gGroup,
      base: new THREE.Vector3(gx, 0, gz),
      dir: new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)),
      load,
      loadBar,
      halo,
      replicaMesh,
      isHotStraggler,
      isReplicaHost
    });

    if (i === 2) {
      addLabel([gx, 0.9 + barH, gz],
        isHotStraggler ? `GPU 2 · 热点长尾 (${hotSkew.toFixed(1)}× 拥塞!)` : `GPU 2 · 负载均衡 (${load.toFixed(2)}×)`,
        isHotStraggler ? '#f43f5e' : '#10b981');
    } else if (isReplicaHost && i === 3) {
      addLabel([gx, 1.0 + barH, gz], `GPU 3 · EPLB 冗余热专家副本`, '#fbbf24');
    } else if (i === 6) {
      addLabel([gx, 0.9 + barH, gz],
        (!m.isEplb && hotSkew > 1.15) ? `GPU 6 · 空转等同步墙 (Idle)` : `GPU 6 · 均衡计算 (${load.toFixed(2)}×)`,
        (!m.isEplb && hotSkew > 1.15) ? '#94a3b8' : '#38bdf8');
    }
  }

  // All-to-All Dispatch & Combine Arcs between GPUs
  const arcPairs = !m.isEplb
    ? [[0, 2], [1, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [0, 4], [1, 5], [3, 7]]
    : [[0, 2], [1, 3], [2, 5], [3, 6], [4, 1], [5, 7], [6, 0], [7, 4], [0, 3], [2, 6], [4, 7], [1, 5]];

  arcPairs.forEach(([srcIdx, dstIdx], idx) => {
    const p0 = st.gpus[srcIdx].base.clone().setY(1.1);
    const p2 = st.gpus[dstIdx].base.clone().setY(1.1);
    const isHotArc = !m.isEplb && dstIdx === 2;
    const mid = p0.clone().add(p2).multiplyScalar(0.5);
    mid.y = isHotArc ? 3.25 + (idx % 3) * 0.35 : 2.35 + (idx % 2) * 0.5;

    const arcColor = isHotArc ? 0xf43f5e : (m.isOverlap ? 0xf59e0b : 0x38bdf8);
    const { mesh, curve } = makeTube([p0, mid, p2], isHotArc ? 0.048 : 0.032, arcColor, isHotArc ? 0.68 : 0.48);
    rootGroup.add(mesh);
    st.arcsA.push({ mesh, curve, isHotArc });

    // Glowing token packet flying on arc
    const pkt = makePulsePacket(isHotArc ? 0.14 : 0.11, isHotArc ? 0xfb7185 : (m.isOverlap ? 0xfbbf24 : 0x38bdf8));
    rootGroup.add(pkt);
    st.packetsA.push({ mesh: pkt, curve, offset: (idx * 0.17) % 1, speed: isHotArc ? 0.42 : 0.68 });

    // In dual_overlap, add a second concurrent counter-flowing Micro-batch stream!
    if (m.isOverlap && idx < 8) {
      const midB = p0.clone().add(p2).multiplyScalar(0.5);
      midB.y = 1.65 + (idx % 2) * 0.3;
      const { mesh: meshB, curve: curveB } = makeTube([p2, midB, p0], 0.028, 0x38bdf8, 0.45);
      rootGroup.add(meshB);
      st.arcsB.push({ mesh: meshB, curve: curveB });

      const pktB = makePulsePacket(0.11, 0x7dd3fc);
      rootGroup.add(pktB);
      st.packetsB.push({ mesh: pktB, curve: curveB, offset: (idx * 0.23 + 0.5) % 1, speed: 0.72 });
    }
  });

  // 3D Execution Timeline Ribbon in Front (z = 6.2) visualizing Serial vs Dual-Batch Overlap
  const tlGroup = new THREE.Group();
  tlGroup.position.set(0, 0.35, 6.25);
  const totalScale = 3.2; // units per ms
  const compW = m.tComp * totalScale;
  const commW = m.tComm * totalScale;

  if (!m.isOverlap) {
    // Serial timeline: [Comm Dispatch] -> [Comp + Straggler Stall] -> [Comm Combine]
    const totalW = compW + commW;
    const xStart = -totalW / 2;
    const c1 = makeBox(commW * 0.5, 0.42, 0.45, 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.4 });
    c1.position.set(xStart + commW * 0.25, 0.3, 0);
    const comp = makeBox(compW, 0.42, 0.45, !m.isEplb && hotSkew > 1.15 ? 0xf43f5e : 0x10b981, {
      emissive: !m.isEplb && hotSkew > 1.15 ? 0xf43f5e : 0x10b981,
      emissiveIntensity: 0.45
    });
    comp.position.set(xStart + commW * 0.5 + compW / 2, 0.3, 0);
    const c2 = makeBox(commW * 0.5, 0.42, 0.45, 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.4 });
    c2.position.set(xStart + commW * 0.5 + compW + commW * 0.25, 0.3, 0);
    tlGroup.add(c1, comp, c2);
    addLabel([0, 1.05, 6.25], `串行执行时间轴: T_step = T_comp(${m.tComp.toFixed(2)}) + T_comm(${m.tComm.toFixed(2)}) = ${m.stepMs.toFixed(2)} ms`, '#f59e0b');
  } else {
    // Dual-Batch Overlapped timeline: Top track = Batch A Compute, Bottom track = Batch B All-to-All Comm
    const wMax = Math.max(compW, commW);
    const trackA = makeBox(compW, 0.36, 0.4, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.5 });
    trackA.position.set(-(wMax - compW) / 2, 0.55, 0);
    const trackB = makeBox(commW, 0.36, 0.4, 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.5 });
    trackB.position.set(-(wMax - commW) / 2, 0.1, 0);
    tlGroup.add(trackA, trackB);
    addLabel([0, 1.25, 6.25], `双微批重叠: T_step = max(${m.tComp.toFixed(2)}, ${m.tComm.toFixed(2)}) = ${m.stepMs.toFixed(2)} ms (隐藏 ${m.hiddenCommPct.toFixed(0)}% 通信!)`, '#10b981');
  }

  // Playhead cursor sweeping along timeline
  const playhead = makeBox(0.08, 1.05, 0.72, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.8 });
  playhead.position.set(0, 0.35, 0);
  tlGroup.add(playhead);
  st.playhead = playhead;
  st.playheadSpan = m.stepMs * totalScale;

  rootGroup.add(tlGroup);
  registerPickable(tlGroup, 'timeline_overlap');
  st.tlGroup = tlGroup;

  const optLabel = moeOpt === 'naive' ? 'Naive 串行路由' : moeOpt === 'eplb' ? 'EPLB 热点负载均衡' : 'DeepEP 双微批重叠 (TBO + EPLB)';
  ctx.setTelemetry(
    `${optLabel} | Skew=${hotSkew.toFixed(1)}×→${m.effSkew.toFixed(2)}× | Step=${m.stepMs.toFixed(2)}ms | GPU利用率 ${m.gpuUtilPct.toFixed(1)}%`
  );
}

function updateMoeServingScene(ctx, t) {
  const st = ctx.modeState;
  const ex = ctx.explode;
  const isOverlap = ctx.params.moeOpt === 'dual_overlap';

  // Explode GPUs radially outward
  if (st.gpus) {
    st.gpus.forEach((g) => {
      g.group.position.copy(g.base).addScaledVector(g.dir, ex * 2.2);
      if (g.isHotStraggler) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 6.5);
        g.loadBar.material.emissiveIntensity = 0.45 + pulse * 0.55;
        g.halo.material.opacity = 0.35 + pulse * 0.55;
      } else if (isOverlap) {
        // Ping-pong glow between Micro-batch A (cyan) and Micro-batch B (amber) compute
        const batchSwap = Math.sin(t * 3.0) > 0;
        g.loadBar.material.color.setHex(batchSwap ? 0x38bdf8 : 0xf59e0b);
        g.loadBar.material.emissive.setHex(batchSwap ? 0x38bdf8 : 0xf59e0b);
        g.loadBar.material.emissiveIntensity = 0.45 + 0.25 * Math.abs(Math.sin(t * 3.0));
      }
      if (g.replicaMesh) {
        g.replicaMesh.rotation.y = t * 1.8;
      }
    });
  }

  // Serial phase gating when not overlapped: packets move during comm phase, pause during straggler compute stall
  const cycle = (t * 0.55) % 1;
  const commActive = isOverlap || cycle < 0.28 || cycle > 0.78;

  if (st.packetsA) {
    st.packetsA.forEach((p) => {
      p.mesh.visible = commActive;
      if (commActive) {
        const u = (t * p.speed + p.offset) % 1;
        p.curve.getPointAt(u, p.mesh.position);
      }
    });
  }
  if (st.packetsB) {
    st.packetsB.forEach((p) => {
      const u = (t * p.speed + p.offset) % 1;
      p.curve.getPointAt(u, p.mesh.position);
    });
  }

  if (st.playhead && st.playheadSpan) {
    st.playhead.position.x = (cycle - 0.5) * st.playheadSpan;
  }
}

function getMoeServingInspector(params, selectedId) {
  const { moeOpt, hotSkew } = params;
  const m = computeMoeMetrics(moeOpt, hotSkew);

  const formulaHtml = `<code>All-to-All Bytes / Layer (EP=${m.EP})</code><br/>
    = 2 · B(${m.B}) · topK(${m.topK}) · H(${m.H}) · ${m.dtypeBytes}B · (${m.EP}-1)/${m.EP}<br/>
    = <code>${m.a2aMiB.toFixed(2)} MiB / GPU / Layer</code> (Dispatch + Combine)<br/>
    <code>Straggler 拖慢因子</code> = ${m.hotSkew.toFixed(2)}× → 生效 <code>${m.effSkew.toFixed(2)}×</code><br/>
    <code>重叠压缩比</code> = max(T_comp, T_comm) / (T_comp + T_comm)<br/>
    = max(${m.tComp.toFixed(2)}, ${m.tComm.toFixed(2)}) / (${m.tComp.toFixed(2)} + ${m.tComm.toFixed(2)}) = <code>${(m.overlapRatio * 100).toFixed(1)}%</code>`;

  const nodeCards = {
    straggler_gpu: {
      badges: ['HOT EXPERT STRAGGLER', `SKEW ${hotSkew.toFixed(1)}×`],
      title: '热点专家长尾卡死 (Straggler Bottleneck)',
      subtitle: '真实线上流量（如代码/数学/中文常用词）严重偏斜，1 张卡过载就会拖死全部 8 张卡！',
      eli5: '就像 8 个人组队爬山，必须在每个山头等最后一个人到齐才能继续走（All-to-All 同步墙）。如果 GPU 2 背了 2.2 倍的行李，其他 7 张顶级 GPU 只能干坐着白烧电！',
      deepPoints: [
        `在 Naive 模式下，热专家所在 GPU 计算时间膨胀 <strong>${hotSkew.toFixed(2)}×</strong>，其余 7 张 GPU 提前完工后在 Combine Barrier 处陷入空转，整机有效算力利用率跌至 <strong>${m.gpuUtilPct.toFixed(1)}%</strong>。`,
        '不仅计算长尾，所有 GPU 的 Dispatch Token 涌向同一热点卡还会引发 NVLink/RDMA <strong>Incast 拥塞</strong>，进一步拉长尾延迟。',
        '切换到 <strong>EPLB</strong> 或 <strong>DeepEP 双微批重叠</strong>，观察热点专家如何自动复制分流、把红柱瞬间拉平！'
      ]
    },
    eplb_replica: {
      badges: ['EPLB LOAD BALANCER', 'REDUNDANT EXPERTS'],
      title: 'EPLB 专家并行负载均衡器 (动态热副本复制)',
      subtitle: 'DeepSeek-V3/R1 开源核心机制：在物理显存中多放几个“热门专家分身”到冷门卡上',
      eli5: '超市里 2 号收银台排了 20 米长队，其他台空荡荡？EPLB 直接把 2 号收银员的业务复制到 1/3/5 号台，顾客就近分流，排队瞬间消失！',
      deepPoints: [
        'DeepSeek 线上集群为 256 个逻辑路由专家部署了额外冗余物理槽位（如 Prefill 288 槽 / Decode 320 槽），每隔几分钟根据历史滑动窗口路由统计动态重排专家映射表。',
        `当前原始偏斜 ${hotSkew.toFixed(1)}× 经 EPLB 热点副本分摊后，生效长尾因子被压平至 <strong>${m.effSkew.toFixed(2)}×</strong>，单层耗时从 ${m.serialStepMs.toFixed(2)} ms 大幅下降。`,
        '分层 EPLB（Hierarchical EPLB）还会优先把同组热点专家打包进同一 NVLink 机内节点，最大化减少跨机 InfiniBand/RoCE 流量。'
      ]
    },
    deepep_fabric: {
      badges: ['DEEPEP KERNELS', `${m.a2aMiB.toFixed(1)} MiB/LAYER`],
      title: 'DeepEP All-to-All 通信引擎 (NVLink + RDMA)',
      subtitle: '面向 MoE Dispatch / Combine 定制的零拷贝、低延迟 GPU 通信核函数',
      eli5: '传统 NCCL 集合通信像按固定时刻表发车的公交，DeepEP 则是直连 NVLink 与网卡的专用点对点高速管道——一边算着这批数据，另一批数据已在管道里飞奔。',
      deepPoints: [
        `以 DeepSeek-V3/R1 (H=7168, topK=8, EP=8, B=256) 为例，单层 BF16 Dispatch+Combine 流量高达 <strong>${m.a2aMiB.toFixed(2)} MiB/GPU</strong>；DeepEP 在 Dispatch 阶段原生支持 <strong>FP8 传输</strong>，直接把发送通信量砍半！`,
        'DeepEP 提供两套特化核：<strong>高吞吐核</strong>（Prefill / 训练期，SM 驻留式 NVLink→RDMA 转发）与<strong>超低延迟纯 RDMA 核</strong>（Decode 期，基于 IBGDA 绕过 CPU 直接由 GPU 敲网卡门铃，延迟低至 ~163 μs）。',
        '通信核采用 Hook 后台异步触发，避免占满全部 SM，为并发 GEMM 算子留出充足计算资源。'
      ]
    },
    timeline_overlap: {
      badges: ['TWO-BATCH OVERLAP', m.isOverlap ? `隐藏 ${m.hiddenCommPct.toFixed(0)}% 通信` : '串行等待模式'],
      title: m.isOverlap ? '双微批通信计算完美掩盖 (Two-Batch Overlap)' : '串行计算-通信流水线 (存在显著通信气泡)',
      subtitle: '把 1 个 Batch 劈成 Micro-batch A 与 B：A 算 Attention/MoE 时，B 同步跑 Dispatch/Combine！',
      eli5: '炒两盘菜不要等第一盘洗切炒全结束再洗第二盘：A 菜下锅爆炒的同时，立刻洗切 B 菜——只要洗菜比炒菜快，洗菜时间就完全被“藏”掉了！',
      deepPoints: [
        `双微批重叠后单层耗时从串行 T_comp + T_comm = <strong>${m.serialStepMs.toFixed(2)} ms</strong> 压缩至 max(T_comp, T_comm) = <strong>${m.stepMs.toFixed(2)} ms</strong>，相对 Naive 加速 <strong>${m.speedupVsNaive.toFixed(2)}×</strong>。`,
        `重叠效率比 max(T_comp, T_comm)/(T_comp+T_comm) = <strong>${(m.overlapRatio * 100).toFixed(1)}%</strong>，理论最多可将 50% 的通信时间彻底掩盖在计算背后！`,
        '工业界已将该思想推广为 DeepSeek <strong>DualPipe</strong>（训练期双向流水重叠）与 SGLang / vLLM <strong>TBO (Two-Batch Overlap)</strong>（推理期大 EP 标配）。'
      ]
    },
    gpu_node: {
      badges: ['EP=8 NODE', `GPU UTIL ${m.gpuUtilPct.toFixed(1)}%`],
      title: 'MoE Expert Parallelism GPU 节点',
      subtitle: '8 张 GPU 共同瓜分全部路由专家，每个 Token 经门控 Router 动态派发至 Top-K 专家',
      eli5: '每张 GPU 只存全部专家的 1/8，显存压力骤降 8 倍，但代价是每层都必须通过 All-to-All 把 Token 送到对应专家卡上算完再送回来。',
      deepPoints: [
        `当前模式下单层步长 <strong>${m.stepMs.toFixed(2)} ms</strong>，有效算力利用率 <strong>${m.gpuUtilPct.toFixed(1)}%</strong>。`,
        '大 EP（如 EP=32 / EP=72 / EP=320）是超大规模 MoE 推理吞吐的核心杠杆：每卡存放更少专家意味着更高有效 Batch Size，把 Decode 从 Memory-Bound 推向 Compute-Bound！'
      ]
    }
  };

  const card = nodeCards[selectedId] || (m.isOverlap ? nodeCards.timeline_overlap : m.isEplb ? nodeCards.eplb_replica : nodeCards.straggler_gpu);
  return {
    ...card,
    kpis: [
      { k: 'All-to-All 流量/层', v: `${m.a2aMiB.toFixed(1)} MiB`, s: '每 GPU (Dispatch+Combine)', color: '#38bdf8' },
      { k: '生效长尾拖慢', v: `${m.effSkew.toFixed(2)}×`, s: `原始偏斜 ${hotSkew.toFixed(1)}×`, color: m.effSkew > 1.4 ? '#f43f5e' : '#10b981' },
      { k: '单层步长 / 加速', v: `${m.stepMs.toFixed(2)} ms`, s: `较 Naive 提速 ${m.speedupVsNaive.toFixed(2)}×`, color: '#f59e0b' },
      { k: '有效 GPU 利用率', v: `${m.gpuUtilPct.toFixed(1)}%`, s: m.isOverlap ? `掩盖 ${m.hiddenCommPct.toFixed(0)}% 通信` : '串行含通信气泡', color: '#a855f7' }
    ],
    formula: formulaHtml
  };
}

// ============================================================================
// Mode 3 Builder: 1M Context KV Cache Compression & Sparse Evolution 3D Stage
// ============================================================================

function buildKvEvolutionScene(ctx) {
  const { THREE, rootGroup, params, makeBox, makePulsePacket, addLabel, registerPickable } = ctx;
  const { contextK, precision } = params;
  const kv = computeKvFootprints(contextK, precision);

  const st = ctx.modeState;
  st.towers = [];
  st.slices = [];
  st.qsaBeams = [];

  // Base calibrated blueprint platform
  const plinth = makeBox(15.2, 0.24, 5.2, 0x0f172a, { roughness: 0.4, metalness: 0.6, wireframeEdge: true, edgeColor: 0x334155 });
  plinth.position.y = 0.12;
  rootGroup.add(plinth);

  // Reference Plane: Single 80 GB H100 HBM Ceiling
  const y80 = 0.24 + mapGiBToHeight(80);
  const hbmPlane = makeBox(15.0, 0.04, 4.8, 0x38bdf8, {
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    opacity: 0.18,
    wireframeEdge: true,
    edgeColor: 0x38bdf8
  });
  hbmPlane.position.y = y80;
  rootGroup.add(hbmPlane);
  addLabel([7.65, y80 + 0.15, 0], '── 单卡 80 GiB HBM 红线 (H100 整卡显存上限)', '#38bdf8');

  const xs = [-5.6, -2.8, 0.0, 2.8, 5.6];

  kv.items.forEach((item, idx) => {
    const x = xs[idx];
    const h = mapGiBToHeight(item.totalGiB);
    const tGroup = new THREE.Group();
    tGroup.position.set(x, 0.24, 0);

    // Pedestal pad
    const pad = makeBox(2.05, 0.18, 2.05, 0x1e293b, { wireframeEdge: true, edgeColor: item.hex });
    pad.position.y = 0.09;
    tGroup.add(pad);

    // For 3:1 SSM Hybrid, render the distinct O(1) Constant State base block + variable KV column above it
    if (item.id === 'ssm_hybrid') {
      const stateH = Math.min(h * 0.45, Math.max(0.32, mapGiBToHeight(item.constStateGiB)));
      const kvH = Math.max(0.18, h - stateH);

      const stateBlock = makeBox(1.55, stateH, 1.55, 0x76b900, {
        emissive: 0x76b900,
        emissiveIntensity: 0.45,
        opacity: 0.86,
        wireframeEdge: true,
        edgeColor: 0xa3e635
      });
      stateBlock.position.y = 0.18 + stateH / 2;
      tGroup.add(stateBlock);

      const kvCol = makeBox(1.42, kvH, 1.42, item.hex, {
        emissive: item.hex,
        emissiveIntensity: 0.35,
        opacity: 0.56,
        wireframeEdge: true,
        edgeColor: item.hex
      });
      kvCol.position.y = 0.18 + stateH + kvH / 2;
      tGroup.add(kvCol);
    } else {
      // Translucent Memory Volume Tower
      const tower = makeBox(1.58, h, 1.58, item.hex, {
        emissive: item.hex,
        emissiveIntensity: item.totalGiB > 80 ? 0.42 : 0.32,
        opacity: 0.52,
        wireframeEdge: true,
        edgeColor: item.hex
      });
      tower.position.y = 0.18 + h / 2;
      tGroup.add(tower);

      // Inner solid core bar for volumetric depth
      const core = makeBox(0.88, Math.max(0.14, h * 0.92), 0.88, item.hex, {
        emissive: item.hex,
        emissiveIntensity: 0.55,
        opacity: 0.35
      });
      core.position.y = 0.18 + h / 2;
      tGroup.add(core);
    }

    // Overflow Spire for MHA/GQA exploding beyond single-GPU HBM (> 80 GiB)
    let overflowBeacon = null;
    if (item.totalGiB > 80) {
      const spireH = Math.min(2.2, Math.log10(item.totalGiB / 80) * 1.4 + 0.45);
      overflowBeacon = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, spireH, 4),
        new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xf43f5e,
          emissiveIntensity: 0.78,
          transparent: true,
          opacity: 0.78
        })
      );
      overflowBeacon.position.y = 0.18 + h + spireH / 2 + 0.08;
      overflowBeacon.rotation.y = Math.PI / 4;
      tGroup.add(overflowBeacon);
    }

    // Animated horizontal memory page slices rising inside each tower
    const sliceCount = Math.max(2, Math.min(6, Math.round(h * 0.9)));
    for (let s = 0; s < sliceCount; s++) {
      const slice = makeBox(1.48, 0.05, 1.48, item.hex, {
        emissive: item.hex,
        emissiveIntensity: 0.85,
        opacity: 0.75
      });
      slice.position.y = 0.25 + (s / sliceCount) * h;
      tGroup.add(slice);
      st.slices.push({ mesh: slice, h, offset: s / sliceCount, speed: 0.22 + idx * 0.04 });
    }

    // Orbiting constant-budget sparse read scanner for CSA2 / QSA
    if (item.id === 'csa_qsa') {
      const scanRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.045, 10, 32),
        new THREE.MeshBasicMaterial({ color: 0x34d399 })
      );
      scanRing.rotation.x = Math.PI / 2;
      scanRing.position.y = 0.18 + h + 0.45;
      tGroup.add(scanRing);

      const orb = makePulsePacket(0.14, 0xfbbf24);
      tGroup.add(orb);
      st.qsaBeams.push({ ring: scanRing, orb, y: 0.18 + h + 0.45 });
    }

    rootGroup.add(tGroup);
    registerPickable(tGroup, item.id);
    st.towers.push({
      group: tGroup,
      base: tGroup.position.clone(),
      dir: new THREE.Vector3((idx - 2) * 0.65, 0, (idx % 2 === 0 ? 0.4 : -0.4)),
      overflowBeacon
    });

    const gibStr = item.totalGiB >= 100
      ? `${item.totalGiB.toFixed(0)} GiB`
      : item.totalGiB >= 10
        ? `${item.totalGiB.toFixed(2)} GiB`
        : item.totalGiB >= 1
          ? `${item.totalGiB.toFixed(2)} GiB`
          : `${item.totalGiB.toFixed(3)} GiB`;

    const badgeSuffix = idx === 0
      ? (item.totalGiB > 80 ? ' 💥OOM!' : '')
      : ` (${item.compressionVsMha.toFixed(0)}×↓)`;

    addLabel(
      [x, 0.55 + h + (overflowBeacon ? 1.5 : 0.4), 0],
      `${item.name} · ${gibStr}${badgeSuffix}`,
      item.color
    );
  });

  const ctxLabel = Number(contextK) === 1024 ? '1M (1,048,576 tok)' : Number(contextK) === 262 ? '262K (256Ki tok)' : `${contextK}K tok`;
  ctx.setTelemetry(
    `${ctxLabel} · ${precision.toUpperCase()} | MHA ${kv.items[0].totalGiB.toFixed(0)} GiB → CSA2/QSA ${kv.items[4].totalGiB.toFixed(3)} GiB (${kv.items[4].compressionVsMha.toFixed(0)}× 坍缩!)`
  );
}

function updateKvEvolutionScene(ctx, t) {
  const st = ctx.modeState;
  const ex = ctx.explode;

  if (st.towers) {
    st.towers.forEach((tw) => {
      tw.group.position.copy(tw.base).addScaledVector(tw.dir, ex * 1.4);
      if (tw.overflowBeacon) {
        tw.overflowBeacon.rotation.y = t * 1.8;
        tw.overflowBeacon.material.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 5.0);
      }
    });
  }

  if (st.slices) {
    st.slices.forEach((sl) => {
      const u = (t * sl.speed + sl.offset) % 1;
      sl.mesh.position.y = 0.22 + u * sl.h;
    });
  }

  if (st.qsaBeams) {
    st.qsaBeams.forEach((qb) => {
      qb.orb.position.set(Math.cos(t * 2.8) * 1.15, qb.y, Math.sin(t * 2.8) * 1.15);
      qb.ring.rotation.z = t * 0.9;
    });
  }
}

function getKvEvolutionInspector(params, selectedId) {
  const { contextK, precision } = params;
  const kv = computeKvFootprints(contextK, precision);
  const sel = kv.items.find((x) => x.id === selectedId) || kv.items[4];
  const ctxLabel = Number(contextK) === 1024 ? '1M (1,048,576)' : Number(contextK) === 262 ? '262K (262,144)' : `${contextK}K (${kv.tokens.toLocaleString()})`;

  const formulaHtml = `<code>${sel.name} @ ${ctxLabel} · ${precision.toUpperCase()}</code><br/>
    单 Token 增量 = <code>${sel.bytesPerTok >= 1024 ? `${sel.kibPerTok.toFixed(2)} KiB/tok` : `${sel.bytesPerTok.toFixed(0)} B/tok`}</code> (${sel.formulaNote})<br/>
    KV 线性部分 = ${sel.kvGiB.toFixed(3)} GiB${sel.constStateGiB > 0 ? ` + O(1) 恒定状态 <code>${(sel.constStateGiB * 1024).toFixed(1)} MiB</code>` : ''}<br/>
    总显存占用 = <code>${sel.totalGiB >= 10 ? sel.totalGiB.toFixed(2) : sel.totalGiB.toFixed(3)} GiB</code> (占单张 80G H100 的 <code>${sel.pctOf80G.toFixed(2)}%</code>)<br/>
    相比传统 MHA 压缩倍数 = <code>${sel.compressionVsMha.toFixed(1)}×</code>`;

  const deepMap = {
    mha: {
      badges: ['LEGACY BASELINE', '1× (OOM @ 1M)'],
      title: '1. 传统 MHA：1M 上下文显存爆炸',
      subtitle: sel.modelRef,
      eli5: '每个 Query 头都配一套专属 K 和 V 笔记本，80 层 × 64 头叠加下来，聊 100 万字光记笔记就要吃掉 2,560 GiB——需要整整 32 张 80GB H100 才装得下单个用户的对话！',
      deepPoints: [
        'BF16 下单 Token KV 高达 2 × 80 × 64 × 128 × 2B = <strong>2,560 KiB/tok</strong>，1M 上下文直接冲到 <strong>2,560 GiB</strong>，不仅容量爆炸，更致命的是每生成 1 个词都要从 HBM 读 2.5 TB 缓存。',
        '这正是 2023 年之前主流开源模型上下文被死死锁在 2K–8K 的底层物理原因。'
      ]
    },
    gqa8: {
      badges: ['8× COMPRESSION', 'QWEN2.5 / LLAMA-3'],
      title: '2. GQA-8 分组查询注意力：8 倍瘦身',
      subtitle: sel.modelRef,
      eli5: '让 8 个 Query 头共享同一本 K/V 笔记，质量几乎不掉，KV 显存直接砍到原来的 1/8，把大模型推进了 128K 长文本时代。',
      deepPoints: [
        'Qwen2.5-72B（80 层、8 KV Heads、D=128）BF16 下为 <strong>320 KiB/tok</strong>，128K 上下文占 40 GiB；但在 1M 上下文仍需 <strong>320 GiB</strong>（4 张 80G GPU 仅够 1 并发）。',
        '结合 FP8 KV Cache 量化可再减半至 160 GiB @ 1M，但距离单卡高并发百万上下文仍有数量级差距。'
      ]
    },
    mla: {
      badges: ['37.3× COMPRESSION', 'DEEPSEEK-V3 / R1'],
      title: '3. MLA 低秩联合压缩：37 倍革命',
      subtitle: sel.modelRef,
      eli5: '不直接存臃肿的 K 和 V，而是先把它们压成一条 512 维的“精华压缩包”外加 64 维位置码；算注意力时通过矩阵吸收公式直接用压缩包算，压根不用解压回显存！',
      deepPoints: [
        'DeepSeek-V3/R1 61 层每层仅存 d_c(512) + d_R(64) = <strong>576 维潜向量</strong>，BF16 仅 70,272 B/tok（68.63 KiB/tok），1M 上下文仅 <strong>68.63 GiB</strong>（相比 MHA 缩小 <strong>37.3×</strong>）！',
        '核心数学技巧 <strong>Weight Absorption（矩阵吸收）</strong>：将上投影矩阵 W_UK 提前吸收进 Query 侧 W_Q，使 Decode 阶段无需还原全尺寸 K 矩阵，带宽直降 37 倍。'
      ]
    },
    ssm_hybrid: {
      badges: ['206× COMPRESSION', 'O(1) RECURRENT STATE'],
      title: '4. 3:1 Linear/SSM 混合架构：200 倍+ 坍缩',
      subtitle: sel.modelRef,
      eli5: '把 75%–85% 的层换成 Mamba-2 / Gated DeltaNet 固定大小的状态机（无论写 1 万字还是 100 万字，状态显存永远是恒定的 390.8 MiB！），只保留少量稀疏全注意力层负责精准回忆。',
      deepPoints: [
        '<strong>NVIDIA Nemotron-3 Ultra</strong>：仅保留 12 层 GQA-2 注意力（<strong>12 KiB/tok</strong>），其余全部由 Mamba-2 承担，固定状态仅 <strong>390.8 MiB</strong> → 1M BF16 总占用仅 <strong>12.38 GiB</strong>（比 MHA 小 <strong>206.8×</strong>）！',
        '<strong>Qwen3.5-397B</strong>：采用 3:1 Gated DeltaNet + 15 层 Full Attention（<strong>30 KiB/tok</strong>），在保持极强长程推理能力的同时将 KV 增长斜率砍去 75%。',
        '图中绿色底座清晰展示了 O(1) 状态在 32K→1M 全程高度纹丝不动，只有上方紫色稀疏 Attention 柱随长度线性增长。'
      ]
    },
    csa_qsa: {
      badges: ['2,935× COMPRESSION', '< 1% SINGLE GPU'],
      title: '5. CSA2 / QSA 极致压缩与恒定稀疏读预算',
      subtitle: sel.modelRef,
      eli5: '不仅把每个词的记忆压到不到 1 KB（100 万字总计不到 0.88 GiB，只占单张 GPU 显存的 1%！），而且每次生成新词时只靠索引器精准抽读最相关的 2048 个词，读带宽变成 O(1) 常数！',
      deepPoints: [
        '<strong>DeepSeek-V4.1 CSA2</strong>：将每 Token 压缩潜状态压至极致 <strong>890 B/tok</strong>，1M 上下文总计仅 <strong>0.872 GiB</strong>，相比传统 MHA 实现惊人的 <strong>2,935×</strong> 显存坍缩！',
        '<strong>Qwen4 QSA (Query-Aware Sparse Attention)</strong>：结合 Lightning Indexer / 块级稀疏选通，在 1M 上下文中强制将 Decode 每步实际读取的 KV 预算锁定在恒定 <strong>budget = 2048 tokens</strong>，彻底终结长文本 Decode 减速魔咒！',
        '至此，1M 上下文不再是昂贵的“炫技 Demo”，而成为单卡可高并发支撑的工业级默认基座。'
      ]
    }
  };

  const card = deepMap[sel.id] || deepMap.csa_qsa;
  return {
    ...card,
    kpis: [
      { k: `当前总占用 (${precision.toUpperCase()})`, v: `${sel.totalGiB >= 10 ? sel.totalGiB.toFixed(2) : sel.totalGiB.toFixed(3)} GiB`, s: `@ ${ctxLabel} tokens`, color: sel.color },
      { k: '较 MHA 压缩倍数', v: `${sel.compressionVsMha >= 100 ? sel.compressionVsMha.toFixed(0) : sel.compressionVsMha.toFixed(1)}×`, s: `MHA = ${kv.items[0].totalGiB.toFixed(0)} GiB`, color: '#10b981' },
      { k: '占单卡 80G HBM', v: `${sel.pctOf80G >= 100 ? `${(sel.totalGiB / 80).toFixed(1)} 卡` : `${sel.pctOf80G.toFixed(2)}%`}`, s: sel.totalGiB > 80 ? '超出单张 H100 容量!' : '单卡可轻松驻留', color: sel.totalGiB > 80 ? '#f43f5e' : '#38bdf8' },
      { k: '单 Token KV 增量', v: sel.bytesPerTok >= 1024 ? `${sel.kibPerTok.toFixed(1)} KiB` : `${sel.bytesPerTok.toFixed(0)} B`, s: sel.constStateGiB > 0.01 ? `+${(sel.constStateGiB * 1024).toFixed(1)} MiB 固定态` : '纯线性增长', color: '#f59e0b' }
    ],
    formula: formulaHtml
  };
}

// ============================================================================
// Bootstrap AI Infra Lab 04 via createInfraLab
// ============================================================================

createInfraLab({
  labId: 'specmoe',
  accent: '#f59e0b',
  kicker: 'AI INFRA LAB 04 · DECODING & SPARSITY',
  title: '投机解码、MoE 路由与稀疏 KV 3D 实验室',
  initialParams: {
    specType: 'mtp',
    gamma: 4,
    acceptRate: 0.80,
    moeOpt: 'dual_overlap',
    hotSkew: 2.2,
    contextK: 1024,
    precision: 'bf16'
  },
  modes: [
    {
      id: 'spec_decode',
      label: '① 投机解码 (MTP / EAGLE)',
      camera: [0.5, 6.2, 15.8],
      target: [0.3, 2.0, 0.2],
      controls: [
        {
          type: 'select',
          key: 'specType',
          label: '解码范式 (Decoding Paradigm)',
          options: [
            { value: 'autoregressive', label: '标准自回归' },
            { value: 'draft_verify', label: 'Draft-Verify' },
            { value: 'eagle_tree', label: 'EAGLE Tree' },
            { value: 'mtp', label: '原生 MTP' }
          ]
        },
        {
          type: 'range',
          key: 'gamma',
          label: '起草步数 γ (Draft Steps)',
          min: 2,
          max: 6,
          step: 1,
          format: (v) => `γ = ${v} 步`
        },
        {
          type: 'range',
          key: 'acceptRate',
          label: '单步接收率 α (Acceptance Rate)',
          min: 0.50,
          max: 0.92,
          step: 0.02,
          format: (v) => `α = ${(v * 100).toFixed(0)}%`
        }
      ],
      nodes: [
        { id: 'draft_engine', name: 'Draft / EAGLE Tree / MTP 引擎', short: '轻量起草 γ 步或候选树分支', color: '#a855f7', camera: [-2.8, 4.8, 9.5], target: [-1.5, 1.8, 1.4] },
        { id: 'target_verifier', name: 'Target 并行验证器 (γ+1 位置)', short: '单次权重读取并行算全部分布', color: '#38bdf8', camera: [2.5, 5.2, 10.5], target: [2.2, 1.8, 0] },
        { id: 'rejection_gate', name: '数学无损拒绝采样门 (+1 Bonus)', short: '精确还原 Target p(x) · 0 精度损失', color: '#10b981', camera: [8.8, 4.6, 8.6], target: [5.8, 1.8, 0] },
        { id: 'hbm_vault', name: 'HBM 巨型权重库 (Memory Wall)', short: '每次解码必须搬运的数百 GB 权重', color: '#f59e0b', camera: [-8.8, 5.2, 9.2], target: [-5.2, 2.2, 0] }
      ],
      build: buildSpecDecodeScene,
      update: updateSpecDecodeScene,
      getInspector: getSpecDecodeInspector
    },
    {
      id: 'moe_serving',
      label: '② MoE 通信重叠与 EPLB',
      camera: [0, 9.8, 15.6],
      target: [0, 1.4, 0.8],
      controls: [
        {
          type: 'select',
          key: 'moeOpt',
          label: 'MoE 调度与通信优化模式',
          options: [
            { value: 'naive', label: 'Naive 串行' },
            { value: 'eplb', label: 'EPLB 均衡' },
            { value: 'dual_overlap', label: 'DeepEP 双微批重叠' }
          ]
        },
        {
          type: 'range',
          key: 'hotSkew',
          label: '热点专家偏斜度 (Hot Expert Skew)',
          min: 1.0,
          max: 3.0,
          step: 0.1,
          format: (v) => `${v.toFixed(1)}×`
        }
      ],
      nodes: [
        { id: 'timeline_overlap', name: '双微批重叠流水线 (TBO)', short: 'Batch A 计算 || Batch B 通信掩盖', color: '#10b981', camera: [0, 5.2, 13.8], target: [0, 0.8, 5.2] },
        { id: 'deepep_fabric', name: 'DeepEP All-to-All 互联环', short: '49.0 MiB/GPU/Layer 异步零拷贝', color: '#38bdf8', camera: [0, 11.2, 9.5], target: [0, 1.0, 0] },
        { id: 'straggler_gpu', name: 'GPU 2 热点长尾节点 (Straggler)', short: '单卡拥塞拖死全节点同步墙', color: '#f43f5e', camera: [8.6, 5.2, 4.8], target: [4.2, 1.5, 0] },
        { id: 'eplb_replica', name: 'EPLB 冗余热点专家副本', short: '动态复制到空闲 GPU 削峰填谷', color: '#fbbf24', camera: [7.8, 5.6, 8.8], target: [3.2, 1.4, 3.2] },
        { id: 'gpu_node', name: 'EP=8 常规专家计算节点', short: '每卡承载 1/8 路由专家 · 动态路由协同', color: '#a855f7', camera: [-8.2, 5.2, 6.2], target: [-3.4, 1.4, 1.2] }
      ],
      build: buildMoeServingScene,
      update: updateMoeServingScene,
      getInspector: getMoeServingInspector
    },
    {
      id: 'kv_evolution',
      label: '③ 1M 上下文稀疏 KV 演进',
      camera: [0.2, 7.6, 17.2],
      target: [0.0, 3.6, 0],
      controls: [
        {
          type: 'select',
          key: 'contextK',
          label: '上下文长度 (Context Length)',
          options: [
            { value: 32, label: '32K' },
            { value: 128, label: '128K' },
            { value: 262, label: '262K' },
            { value: 1024, label: '1M (1024K)' }
          ]
        },
        {
          type: 'select',
          key: 'precision',
          label: 'KV Cache 存储精度',
          options: [
            { value: 'bf16', label: 'BF16 (2B)' },
            { value: 'fp8', label: 'FP8 (1B)' }
          ]
        }
      ],
      nodes: [
        { id: 'csa_qsa', name: '⑤ CSA2 / QSA 极速稀疏 (0.872 GiB)', short: 'DS-V4.1 890 B/tok · 2,935× 坍缩', color: '#10b981', camera: [7.8, 4.0, 9.6], target: [5.2, 1.6, 0] },
        { id: 'ssm_hybrid', name: '④ 3:1 SSM 混合 (12.38 GiB)', short: 'Nemotron-3 Ultra · O(1) 390.8 MiB 态', color: '#a855f7', camera: [4.5, 5.2, 11.2], target: [2.8, 2.2, 0] },
        { id: 'mla', name: '③ MLA 低秩潜变量 (68.6 GiB)', short: 'DeepSeek-V3/R1 · 576 dims/L · 37.3×↓', color: '#38bdf8', camera: [0.2, 5.8, 12.2], target: [0, 2.8, 0] },
        { id: 'gqa8', name: '② GQA-8 分组共享 (320 GiB)', short: 'Qwen2.5-72B · 8 KV Heads · 8×↓', color: '#fb923c', camera: [-3.2, 6.4, 13.0], target: [-2.8, 3.4, 0] },
        { id: 'mha', name: '① 传统 MHA 基线 (2,560 GiB)', short: '64H×128, 80L · 爆穿单卡显存墙', color: '#f43f5e', camera: [-6.8, 7.6, 13.8], target: [-5.4, 4.6, 0] }
      ],
      build: buildKvEvolutionScene,
      update: updateKvEvolutionScene,
      getInspector: getKvEvolutionInspector
    }
  ]
});
