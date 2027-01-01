import { createInfraLab } from './infraShell.js';

const COLORS = {
  indigo: 0x6366f1,
  blue: 0x3b82f6,
  cyan: 0x06b6d4,
  sky: 0x38bdf8,
  emerald: 0x10b981,
  amber: 0xf59e0b,
  rose: 0xf43f5e,
  violet: 0xa855f7,
  slate: 0x1e293b,
  darkBase: 0x0f172a,
  steel: 0x334155,
  gold: 0xfacc15
};

const SHARD_PALETTE = [
  0x38bdf8, 0x10b981, 0xf59e0b, 0xa855f7,
  0xf43f5e, 0x22d3ee, 0x84cc16, 0xfb923c
];

function makeGpuBase(ctx, w = 1.6, d = 1.6, labelColor = 0x6366f1) {
  const { THREE, makeBox } = ctx;
  const g = new THREE.Group();
  const base = makeBox(w, 0.22, d, COLORS.darkBase, {
    roughness: 0.4,
    metalness: 0.65,
    wireframeEdge: true,
    edgeColor: 0x334155
  });
  base.position.y = 0.11;
  g.add(base);

  const trim = makeBox(w * 0.92, 0.05, d * 0.92, labelColor, {
    emissive: labelColor,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.3
  });
  trim.position.y = 0.24;
  g.add(trim);
  return g;
}

function makeWireCage(THREE, w, h, d, color = 0x64748b, opacity = 0.35) {
  const geo = new THREE.BoxGeometry(w, Math.max(0.01, h), d);
  const edges = new THREE.EdgesGeometry(geo);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.LineSegments(edges, mat);
}

/* ============================================================================
 * MODE 1: DP / ZeRO-1 / ZeRO-2 / ZeRO-3 (FSDP)
 * ========================================================================== */
function calcZeroStats(params) {
  const N = Number(params.dpRank);
  const stage = Number(params.zeroStage);
  const B = Number(params.modelBillions); // Ψ in billions

  const pCoef = stage >= 3 ? 2 / N : 2;
  const gCoef = stage >= 2 ? 2 / N : 2;
  const oCoef = stage >= 1 ? 12 / N : 12;
  const totalCoef = pCoef + gCoef + oCoef;

  const pGB = pCoef * B;
  const gGB = gCoef * B;
  const oGB = oCoef * B;
  const totalGB = totalCoef * B;
  const baseGB = 16 * B;
  const reduction = 16 / totalCoef;

  // Communication volume in parameter elements (Ψ):
  // Stage 0/1/2 = 2Ψ (BF16 elements), Stage 3 = 3Ψ (+50% extra Forward/Backward All-Gather)
  const commPsi = stage >= 3 ? 3 : 2;
  const commRingGB = commPsi * 2 * ((N - 1) / N) * B; // 2 bytes/param in BF16, ring factor (N-1)/N

  return { N, stage, B, pCoef, gCoef, oCoef, totalCoef, pGB, gGB, oGB, totalGB, baseGB, reduction, commPsi, commRingGB };
}

const modeZeroDP = {
  id: 'zero_dp',
  label: '1. DP / ZeRO-1/2/3',
  camera: [11.5, 7.8, 12.5],
  target: [0, 2.2, 0],
  controls: [
    {
      type: 'select',
      key: 'dpRank',
      label: 'DP 并行度 (N GPUs)',
      options: [
        { value: 2, label: '2 GPUs' },
        { value: 4, label: '4 GPUs' },
        { value: 8, label: '8 GPUs' }
      ]
    },
    {
      type: 'select',
      key: 'zeroStage',
      label: 'ZeRO / FSDP 切分阶段',
      options: [
        { value: 0, label: '0·标准DP' },
        { value: 1, label: '1·ZeRO-1' },
        { value: 2, label: '2·ZeRO-2' },
        { value: 3, label: '3·ZeRO-3' }
      ]
    },
    {
      type: 'range',
      key: 'modelBillions',
      label: '模型参数规模 (Ψ)',
      min: 7,
      max: 70,
      step: 1,
      format: (v) => `${v}B 参数`
    }
  ],
  nodes: [
    { id: 'overview', name: '全链路显存与通信总览', short: '16Ψ 混合精度 AdamW 显存切分对比', color: '#6366f1', camera: [11.5, 7.8, 12.5], target: [0, 2.2, 0] },
    { id: 'params_block', name: 'Parameters 参数 (2Ψ BF16)', short: '仅 ZeRO-3 / FSDP 才切分参数，通信 +50%', color: '#3b82f6', camera: [6.8, 3.2, 7.5], target: [0, 0.9, 0] },
    { id: 'grads_block', name: 'Gradients 梯度 (2Ψ BF16)', short: 'ZeRO-2 起通过 Reduce-Scatter 切分梯度', color: '#10b981', camera: [7.2, 4.0, 8.2], target: [0, 1.5, 0] },
    { id: 'optim_block', name: 'Optimizer States 优化器 (12Ψ)', short: 'FP32 权重+动量+方差占 75% 显存，ZeRO-1 即可切', color: '#f59e0b', camera: [8.4, 6.2, 9.2], target: [0, 3.0, 0] },
    { id: 'comm_ring', name: '集合通信光环 (AG / RS / AR)', short: 'Stage 0/1/2 = 2Ψ 通信量，Stage 3 = 3Ψ', color: '#06b6d4', camera: [0, 11.5, 9.5], target: [0, 1.6, 0] }
  ],
  build(ctx) {
    const { THREE, rootGroup, makeBox, makeTube, makePulsePacket, addLabel, registerPickable, modeState } = ctx;
    const s = calcZeroStats(ctx.params);
    const radius = s.N === 2 ? 3.2 : s.N === 4 ? 4.2 : 5.4;

    // Height scale: smoothly reflects modelBillions (7B..70B) while keeping Stage 0 tower ~4.2..6.6 units
    const unitPerPsi = (4.2 + ((s.B - 7) / 63) * 2.2) / 16;
    const fullH = 16 * unitPerPsi;
    const pH = Math.max(0.08, s.pCoef * unitPerPsi);
    const gH = Math.max(0.08, s.gCoef * unitPerPsi);
    const oH = Math.max(0.12, s.oCoef * unitPerPsi);
    const colW = s.N === 8 ? 1.15 : 1.45;

    const towers = [];
    const gpuPositions = [];

    for (let i = 0; i < s.N; i++) {
      const ang = (i / s.N) * Math.PI * 2 - Math.PI / 2;
      const bx = Math.cos(ang) * radius;
      const bz = Math.sin(ang) * radius;
      gpuPositions.push(new THREE.Vector3(bx, 0, bz));

      const tGroup = new THREE.Group();
      tGroup.position.set(bx, 0, bz);
      rootGroup.add(tGroup);

      const base = makeGpuBase(ctx, colW + 0.35, colW + 0.35, COLORS.indigo);
      tGroup.add(base);

      // Ghost wireframe showing unsharded Stage 0 (16Ψ) footprint
      const ghost = makeWireCage(THREE, colW * 1.04, fullH, colW * 1.04, 0x64748b, s.stage === 0 ? 0.14 : 0.36);
      ghost.position.y = 0.28 + fullH / 2;
      tGroup.add(ghost);

      // Parameters block (2Ψ -> 2Ψ/N)
      const pMesh = makeBox(colW, pH, colW, COLORS.blue, {
        emissive: COLORS.blue,
        emissiveIntensity: 0.25,
        wireframeEdge: true,
        edgeColor: 0x93c5fd
      });
      pMesh.position.y = 0.28 + pH / 2;
      registerPickable(pMesh, 'params_block');
      tGroup.add(pMesh);

      // Gradients block (2Ψ -> 2Ψ/N)
      const gMesh = makeBox(colW, gH, colW, COLORS.emerald, {
        emissive: COLORS.emerald,
        emissiveIntensity: 0.25,
        wireframeEdge: true,
        edgeColor: 0x6ee7b7
      });
      gMesh.position.y = 0.28 + pH + 0.06 + gH / 2;
      registerPickable(gMesh, 'grads_block');
      tGroup.add(gMesh);

      // Optimizer States block (12Ψ -> 12Ψ/N)
      const oMesh = makeBox(colW, oH, colW, COLORS.amber, {
        emissive: COLORS.amber,
        emissiveIntensity: 0.24,
        wireframeEdge: true,
        edgeColor: 0xfde68a
      });
      oMesh.position.y = 0.28 + pH + 0.06 + gH + 0.06 + oH / 2;
      registerPickable(oMesh, 'optim_block');
      tGroup.add(oMesh);

      const topY = 0.28 + pH + gH + oH + 0.48;
      const lbl = addLabel([bx, topY, bz], `GPU ${i} · ${s.totalGB.toFixed(1)} GB`, s.totalGB > 80 ? '#f43f5e' : '#38bdf8');

      towers.push({
        group: tGroup,
        dir: new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)),
        basePos: new THREE.Vector3(bx, 0, bz),
        pMesh,
        gMesh,
        oMesh,
        pBaseY: pMesh.position.y,
        gBaseY: gMesh.position.y,
        oBaseY: oMesh.position.y,
        lbl,
        lblBaseY: topY
      });
    }

    // Center HBM 80GB reference ring marker (if within reasonable visual range)
    const hbm80Height = (80 / s.B) * unitPerPsi;
    if (hbm80Height > 0.2 && hbm80Height < fullH + 1.5) {
      const refGeo = new THREE.RingGeometry(radius - 1.2, radius + 1.2, 64);
      const refMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.12
      });
      const refRing = new THREE.Mesh(refGeo, refMat);
      refRing.rotation.x = -Math.PI / 2;
      refRing.position.y = 0.28 + hbm80Height;
      rootGroup.add(refRing);
      addLabel([0, 0.35 + hbm80Height, -radius - 0.6], 'HBM 80 GB 警戒面', '#f43f5e');
    }

    // Build collective rings connecting the GPUs
    const rings = [];
    const ringSpecs = s.stage === 0
      ? [
          { y: 0.28 + pH + gH * 0.5, color: COLORS.emerald, dir: 1, name: 'All-Reduce 梯度 (2Ψ)' }
        ]
      : s.stage <= 2
      ? [
          { y: 0.28 + pH + gH * 0.5, color: COLORS.emerald, dir: 1, name: 'Reduce-Scatter 梯度 (Ψ)' },
          { y: 0.28 + pH * 0.5, color: COLORS.sky, dir: -1, name: 'All-Gather 更新参数 (Ψ)' }
        ]
      : [
          { y: 0.28 + pH * 0.35, color: COLORS.sky, dir: 1, name: 'Fwd All-Gather 参数 (Ψ)' },
          { y: 0.28 + pH * 0.85 + 0.18, color: COLORS.cyan, dir: -1, name: 'Bwd All-Gather 参数 (+Ψ)' },
          { y: 0.28 + pH + gH + 0.42, color: COLORS.emerald, dir: 1, name: 'Bwd Reduce-Scatter 梯度 (Ψ)' }
        ];

    ringSpecs.forEach((spec, rIdx) => {
      const pts = [];
      const segs = Math.max(24, s.N * 8);
      const rRing = radius * (rIdx % 2 === 0 ? 0.98 : 0.84);
      for (let k = 0; k <= segs; k++) {
        const a = (k / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * rRing, spec.y, Math.sin(a) * rRing));
      }
      const { mesh, curve } = makeTube(pts, 0.055, spec.color, 0.78);
      registerPickable(mesh, 'comm_ring');
      rootGroup.add(mesh);

      const packets = [];
      const pktCount = Math.max(4, s.N);
      for (let p = 0; p < pktCount; p++) {
        const pkt = makePulsePacket(0.13, spec.color);
        rootGroup.add(pkt);
        packets.push({ mesh: pkt, offset: p / pktCount });
      }
      rings.push({ curve, packets, dir: spec.dir, speed: 0.22 + rIdx * 0.05 });
    });

    // Floating legend labels on GPU 0
    const g0 = gpuPositions[0];
    addLabel([g0.x + 1.15, 0.28 + pH * 0.5, g0.z], `Params ${(s.pCoef).toFixed(2)}Ψ`, '#60a5fa');
    addLabel([g0.x + 1.15, 0.28 + pH + 0.06 + gH * 0.5, g0.z], `Grads ${(s.gCoef).toFixed(2)}Ψ`, '#34d399');
    addLabel([g0.x + 1.15, 0.28 + pH + gH + 0.12 + oH * 0.5, g0.z], `Optim ${(s.oCoef).toFixed(2)}Ψ`, '#fbbf24');

    modeState.towers = towers;
    modeState.rings = rings;
    modeState.stats = s;
  },
  update(ctx, t) {
    const { explode, modeState, setTelemetry } = ctx;
    const { towers = [], rings = [], stats } = modeState;

    // Explode radially and separate memory tiers vertically
    for (const tw of towers) {
      const rx = tw.basePos.x + tw.dir.x * explode * 1.4;
      const rz = tw.basePos.z + tw.dir.z * explode * 1.4;
      tw.group.position.set(rx, 0, rz);
      tw.pMesh.position.y = tw.pBaseY;
      tw.gMesh.position.y = tw.gBaseY + explode * 0.7;
      tw.oMesh.position.y = tw.oBaseY + explode * 1.45;
      tw.lbl.pos.set(rx, tw.lblBaseY + explode * 1.55, rz);
    }

    for (const r of rings) {
      for (const pk of r.packets) {
        let u = (pk.offset + t * r.speed * r.dir) % 1;
        if (u < 0) u += 1;
        r.curve.getPointAt(u, pk.mesh.position);
      }
    }

    if (stats) {
      const stageNames = ['Standard DP', 'ZeRO-1 (OS)', 'ZeRO-2 (OS+G)', 'ZeRO-3 / FSDP (OS+G+P)'];
      setTelemetry(
        `${stageNames[stats.stage]} · N=${stats.N} · 单卡 ${stats.totalGB.toFixed(1)} GB (${stats.reduction.toFixed(2)}× 节省) · 通信 ${stats.commPsi}Ψ`
      );
    }
  },
  getInspector(params, selectedId) {
    const s = calcZeroStats(params);
    const stageTitles = [
      'Stage 0 · 标准数据并行 (DDP)',
      'Stage 1 · ZeRO-1 (切分优化器状态)',
      'Stage 2 · ZeRO-2 (切分优化器 + 梯度)',
      'Stage 3 · ZeRO-3 / FSDP (全状态切分)'
    ];
    const nodeNotes = {
      params_block: {
        title: `Parameters 参数块 · ${s.pGB.toFixed(1)} GB/卡`,
        eli5: `BF16 模型权重占 2Ψ 字节。在 Stage 0/1/2 中每张卡都保存完整权重；直到 ZeRO-3 / FSDP 才将其按 1/${s.N} 切分，但代价是前向与反向都必须临时 All-Gather 重建权重，通信量从 2Ψ 涨至 3Ψ（+50%）。`
      },
      grads_block: {
        title: `Gradients 梯度块 · ${s.gGB.toFixed(1)} GB/卡`,
        eli5: `BF16 反向梯度占 2Ψ 字节。ZeRO-2 发现：每张卡只需维护自己那 1/${s.N} 切片的梯度来更新本地优化器，因此用 Reduce-Scatter 替代 All-Reduce，直接把梯度显存砍到 1/${s.N}，且通信量仍保持 2Ψ！`
      },
      optim_block: {
        title: `Optimizer States 优化器状态 · ${s.oGB.toFixed(1)} GB/卡`,
        eli5: `混合精度 AdamW 是真正的“显存黑洞”：FP32 主权重 (4Ψ) + 一阶动量 m (4Ψ) + 二阶方差 v (4Ψ) = 12Ψ，独占全部静态显存的 75%！ZeRO-1 仅切分这一块就能立省近 ${((1 - (4 + 12 / s.N) / 16) * 100).toFixed(0)}% 显存且零额外通信。`
      },
      comm_ring: {
        title: `集合通信环 · ${s.commPsi}Ψ (${s.commRingGB.toFixed(1)} GB/步)`,
        eli5: s.stage < 3
          ? `当前阶段每步通信量为 2Ψ（BF16 元素）：Stage 0 做 1 次 All-Reduce (2Ψ)；Stage 1/2 拆成 Reduce-Scatter 梯度 (Ψ) + All-Gather 参数 (Ψ) = 2Ψ，与标准 DP 完全持平！`
          : `ZeRO-3 / FSDP 每步通信量增至 3Ψ：前向 All-Gather 权重 (Ψ) → 算完即释放 → 反向再次 All-Gather 权重 (Ψ) → Reduce-Scatter 梯度 (Ψ)，比 DP 多 50% 通信开销。`
      }
    };
    const active = nodeNotes[selectedId];
    const formulaMap = [
      `M₀ = 2Ψ + 2Ψ + 12Ψ = <code>16Ψ</code> = <code>${s.totalGB.toFixed(1)} GB</code><br/>Comm = All-Reduce(G) = <code>2Ψ</code> (${s.commRingGB.toFixed(1)} GB/rank)`,
      `M₁ = 2Ψ + 2Ψ + 12Ψ/N = <code>4Ψ + 12Ψ/${s.N}</code> = <code>${s.totalCoef.toFixed(2)}Ψ</code> (${s.totalGB.toFixed(1)} GB)<br/>Comm = RS(G) + AG(P) = Ψ + Ψ = <code>2Ψ</code> (零新增通信)`,
      `M₂ = 2Ψ + (2Ψ + 12Ψ)/N = <code>2Ψ + 14Ψ/${s.N}</code> = <code>${s.totalCoef.toFixed(2)}Ψ</code> (${s.totalGB.toFixed(1)} GB)<br/>Comm = RS(G) + AG(P) = Ψ + Ψ = <code>2Ψ</code> (零新增通信)`,
      `M₃ = (2Ψ + 2Ψ + 12Ψ)/N = <code>16Ψ/${s.N}</code> = <code>${s.totalCoef.toFixed(2)}Ψ</code> (${s.totalGB.toFixed(1)} GB)<br/>Comm = AG_fwd(P) + AG_bwd(P) + RS(G) = <code>3Ψ</code> (+50% 通信开销)`
    ];

    return {
      badges: [`N=${s.N} DP`, `Ψ=${s.B}B`, `ZeRO-${s.stage}`],
      title: active ? active.title : stageTitles[s.stage],
      subtitle: `单卡静态模型状态显存（混合精度 AdamW，不含激活值）对比`,
      eli5: active
        ? active.eli5
        : `训练一个 ${s.B}B 模型在混合精度 AdamW 下共需 16Ψ = ${s.baseGB.toFixed(0)} GB 静态显存（其中优化器独占 75%）。通过 ZeRO-${s.stage} 将冗余副本按 1/${s.N} 分片到 ${s.N} 张卡上，单卡显存从 ${s.baseGB.toFixed(0)} GB 骤降至 ${s.totalGB.toFixed(1)} GB（压缩 ${s.reduction.toFixed(2)}×）。`,
      kpis: [
        { k: '单卡静态显存', v: `${s.totalGB.toFixed(1)} GB`, s: `${s.totalCoef.toFixed(2)}Ψ (基准 ${s.baseGB.toFixed(0)} GB)`, color: s.totalGB > 80 ? '#f43f5e' : '#10b981' },
        { k: '显存压缩比', v: `${s.reduction.toFixed(2)}×`, s: `相对标准 DP (16Ψ)`, color: '#38bdf8' },
        { k: '单步集合通信量', v: `${s.commPsi}Ψ`, s: `Ring 实传 ${s.commRingGB.toFixed(1)} GB/卡`, color: s.stage === 3 ? '#f59e0b' : '#10b981' },
        { k: '三大显存占比', v: `${s.pGB.toFixed(0)} / ${s.gGB.toFixed(0)} / ${s.oGB.toFixed(0)}`, s: 'Params / Grads / Optim (GB)' }
      ],
      formula: formulaMap[s.stage],
      deepPoints: [
        `<b>为什么 16Ψ 是黄金常数？</b>BF16 权重 (2B) + BF16 梯度 (2B) + FP32 Master Weight (4B) + Adam 一阶矩 m (4B) + 二阶矩 v (4B) = <b>16 字节/参数</b>。`,
        `<b>ZeRO-2 是免费午餐：</b>相比 DDP，ZeRO-2 零新增通信量（仍是 2Ψ），却把梯度与优化器全切分；当 N=8 时显存直接降到 3.75Ψ（省 76.6%）。`,
        `<b>ZeRO-3 / FSDP 的算通重叠：</b>通过异步 Prefetch 下一层权重 All-Gather 与当前层 GEMM 重叠，可将额外的 +Ψ 通信隐藏在计算之后；但超大规模下需配合 <b>HSDP (Hybrid Sharded DP)</b> 限制 FSDP 在节点内。`
      ]
    };
  }
};

/* ============================================================================
 * MODE 2: TP + SP (Megatron Tensor + Sequence Parallelism)
 * ========================================================================== */
function calcTpStats(params) {
  const T = Number(params.tpDegree);
  const sp = Number(params.enableSP) === 1;
  // Concrete 70B-class layer example: B=1, S=4096, H=8192, BF16 (2 bytes) => M = 64 MB
  const B = 1, S = 4096, H = 8192;
  const tensorMB = (B * S * H * 2) / (1024 * 1024); // 64 MiB
  const arVolMB = 2 * ((T - 1) / T) * tensorMB; // per collective (AR or AG+RS) in MiB
  const layerVolMB = arVolMB * 4; // 2 fwd + 2 bwd per Transformer layer
  const arVolDecMB = arVolMB * 1.048576; // exact MiB -> decimal MB (10^6 B) for SI GB/s bandwidth
  const nvlinkMs = arVolDecMB / 900; // 900 GB/s uni-dir NVLink 5 -> MB / (GB/s) = ms
  const ibMs = arVolDecMB / 50; // 400Gbps IB = 50 GB/s
  const lnActRatio = sp ? 1 / T : 1;
  return { T, sp, B, S, H, tensorMB, arVolMB, layerVolMB, nvlinkMs, ibMs, lnActRatio };
}

const modeTpSp = {
  id: 'tp_sp',
  label: '2. TP + SP 张量/序列并行',
  camera: [11.5, 8.2, 12.2],
  target: [0, 1.4, 0],
  controls: [
    {
      type: 'select',
      key: 'tpDegree',
      label: '张量并行度 (TP Degree)',
      options: [
        { value: 2, label: 'TP = 2' },
        { value: 4, label: 'TP = 4' },
        { value: 8, label: 'TP = 8' }
      ]
    },
    {
      type: 'select',
      key: 'enableSP',
      label: '序列并行 (Sequence Parallel)',
      options: [
        { value: 0, label: '仅 TP (无 SP)' },
        { value: 1, label: 'TP + SP (开启)' }
      ]
    }
  ],
  nodes: [
    { id: 'overview', name: 'Megatron MLP 完整并行流', short: 'Col-Parallel → GeLU/SwiGLU → Row-Parallel', color: '#6366f1', camera: [11.5, 8.2, 12.2], target: [0, 1.4, 0] },
    { id: 'sp_ln', name: 'LayerNorm / Dropout 激活层', short: '开启 SP 后序列维 S→S/TP，激活显存缩至 1/TP', color: '#10b981', camera: [7.5, 5.2, -7.8], target: [0, 1.2, -4.5] },
    { id: 'col_linear', name: 'Column-Parallel Linear (W₁)', short: '权重按列切分 [W₁,₀ | W₁,₁ ...]，输出天然分片', color: '#3b82f6', camera: [8.8, 5.5, -2.5], target: [0, 1.5, -1.8] },
    { id: 'activation', name: 'GeLU / SwiGLU 逐元素激活', short: '完全本地独立计算，零跨卡通信', color: '#06b6d4', camera: [8.5, 5.0, 1.5], target: [0, 1.5, 0] },
    { id: 'row_linear', name: 'Row-Parallel Linear (W₂)', short: '权重按行切分，各卡产出局部和 Zᵢ', color: '#a855f7', camera: [8.8, 5.5, 4.2], target: [0, 1.5, 1.8] },
    { id: 'nvlink_bus', name: 'NVLink / UB 域内高速通信总线', short: '每层 4 次阻塞集合通信，严禁跨节点 RDMA', color: '#f59e0b', camera: [0, 8.5, 9.8], target: [0, 1.2, 3.4] }
  ],
  build(ctx) {
    const { THREE, rootGroup, makeBox, makeTube, makePulsePacket, addLabel, registerPickable, modeState } = ctx;
    const s = calcTpStats(ctx.params);
    const spacing = s.T === 8 ? 1.55 : s.T === 4 ? 2.4 : 3.6;
    const laneW = s.T === 8 ? 1.05 : 1.35;
    const xStart = -((s.T - 1) * spacing) / 2;

    const stageGroups = {
      inLN: new THREE.Group(),
      agBus: new THREE.Group(),
      colW1: new THREE.Group(),
      act: new THREE.Group(),
      rowW2: new THREE.Group(),
      commBus: new THREE.Group(),
      outLN: new THREE.Group()
    };
    const stageBaseZ = {
      inLN: -4.8,
      agBus: -3.3,
      colW1: -1.8,
      act: 0.0,
      rowW2: 1.8,
      commBus: 3.3,
      outLN: 4.8
    };
    Object.entries(stageGroups).forEach(([k, g]) => {
      g.position.z = stageBaseZ[k];
      rootGroup.add(g);
    });

    const flowCurves = [];
    const commCurves = [];

    for (let i = 0; i < s.T; i++) {
      const x = xStart + i * spacing;

      // GPU lane rail
      const rail = makeBox(laneW + 0.16, 0.12, 11.2, COLORS.darkBase, {
        roughness: 0.5,
        metalness: 0.6,
        wireframeEdge: true,
        edgeColor: 0x334155
      });
      rail.position.set(x, 0.06, 0);
      rootGroup.add(rail);
      addLabel([x, 0.25, -5.8], `TP Rank ${i}`, '#818cf8');

      // 1. Input LayerNorm / Dropout activation block
      const fullActH = 1.8;
      const actH = s.sp ? Math.max(0.24, fullActH / s.T) : fullActH;
      const inBlock = makeBox(laneW * 0.85, actH, 0.72, s.sp ? COLORS.emerald : COLORS.amber, {
        emissive: s.sp ? COLORS.emerald : COLORS.amber,
        emissiveIntensity: 0.28,
        wireframeEdge: true
      });
      inBlock.position.set(x, 0.2 + actH / 2, 0);
      registerPickable(inBlock, 'sp_ln');
      stageGroups.inLN.add(inBlock);

      if (s.sp) {
        const ghost = makeWireCage(THREE, laneW * 0.88, fullActH, 0.74, 0x10b981, 0.35);
        ghost.position.set(x, 0.2 + fullActH / 2, 0);
        stageGroups.inLN.add(ghost);
      }

      // 2. Column-Parallel Linear W1 (vertical column strips)
      const colGroup = new THREE.Group();
      const strips = 3;
      const sw = (laneW * 0.88) / strips;
      for (let k = 0; k < strips; k++) {
        const strip = makeBox(sw * 0.82, 1.9, 0.82, COLORS.blue, {
          emissive: COLORS.blue,
          emissiveIntensity: 0.22 + k * 0.05,
          wireframeEdge: true,
          edgeColor: 0x93c5fd
        });
        strip.position.set(x - (laneW * 0.88) / 2 + sw * (k + 0.5), 1.15, 0);
        registerPickable(strip, 'col_linear');
        colGroup.add(strip);
      }
      stageGroups.colW1.add(colGroup);

      // 3. GeLU / SwiGLU local activation cube
      const actMesh = makeBox(laneW * 0.72, 1.2, 0.72, COLORS.cyan, {
        emissive: COLORS.cyan,
        emissiveIntensity: 0.42,
        wireframeEdge: true,
        edgeColor: 0x67e8f9
      });
      actMesh.position.set(x, 0.9, 0);
      registerPickable(actMesh, 'activation');
      stageGroups.act.add(actMesh);

      // 4. Row-Parallel Linear W2 (horizontal row slices)
      const rows = 3;
      const rh = 1.85 / rows;
      for (let r = 0; r < rows; r++) {
        const rSlice = makeBox(laneW * 0.88, rh * 0.82, 0.82, COLORS.violet, {
          emissive: COLORS.violet,
          emissiveIntensity: 0.22 + r * 0.05,
          wireframeEdge: true,
          edgeColor: 0xd8b4fe
        });
        rSlice.position.set(x, 0.25 + rh * (r + 0.5), 0);
        registerPickable(rSlice, 'row_linear');
        stageGroups.rowW2.add(rSlice);
      }

      // 5. Output LayerNorm / Residual block
      const outBlock = makeBox(laneW * 0.85, actH, 0.72, s.sp ? COLORS.emerald : COLORS.amber, {
        emissive: s.sp ? COLORS.emerald : COLORS.amber,
        emissiveIntensity: 0.28,
        wireframeEdge: true
      });
      outBlock.position.set(x, 0.2 + actH / 2, 0);
      registerPickable(outBlock, 'sp_ln');
      stageGroups.outLN.add(outBlock);

      if (s.sp) {
        const ghost2 = makeWireCage(THREE, laneW * 0.88, fullActH, 0.74, 0x10b981, 0.35);
        ghost2.position.set(x, 0.2 + fullActH / 2, 0);
        stageGroups.outLN.add(ghost2);
      }

      // Forward dataflow stream along each GPU lane
      const { mesh: laneTube, curve } = makeTube(
        [[x, 0.9, -4.4], [x, 0.9, -1.8], [x, 0.9, 0], [x, 0.9, 1.8], [x, 0.9, 4.4]],
        0.032,
        0x38bdf8,
        0.45
      );
      rootGroup.add(laneTube);
      const pkt = makePulsePacket(0.11, 0x38bdf8);
      rootGroup.add(pkt);
      flowCurves.push({ curve, pkt, offset: (i * 0.17) % 1 });
    }

    // NVLink / UB Collective Bus across all TP ranks (after Row-Parallel)
    const xMin = xStart - 0.3;
    const xMax = xStart + (s.T - 1) * spacing + 0.3;
    const busColor = s.sp ? COLORS.emerald : COLORS.amber;
    const busBar = makeBox(xMax - xMin, 0.28, 0.42, busColor, {
      emissive: busColor,
      emissiveIntensity: 0.45,
      wireframeEdge: true
    });
    busBar.position.set(0, 0.95, 0);
    registerPickable(busBar, 'nvlink_bus');
    stageGroups.commBus.add(busBar);

    const { curve: mainBusCurve, mesh: mainBusTube } = makeTube(
      [[xMin, 1.25, 0], [0, 1.55, 0], [xMax, 1.25, 0]],
      0.05,
      busColor,
      0.85
    );
    registerPickable(mainBusTube, 'nvlink_bus');
    stageGroups.commBus.add(mainBusTube);
    for (let k = 0; k < Math.max(4, s.T); k++) {
      const p1 = makePulsePacket(0.12, busColor);
      stageGroups.commBus.add(p1);
      commCurves.push({ curve: mainBusCurve, pkt: p1, offset: k / Math.max(4, s.T), dir: k % 2 === 0 ? 1 : -1 });
    }

    // When SP enabled, also render All-Gather bus before Column-Parallel W1!
    if (s.sp) {
      const agBar = makeBox(xMax - xMin, 0.24, 0.36, COLORS.sky, {
        emissive: COLORS.sky,
        emissiveIntensity: 0.45,
        wireframeEdge: true
      });
      agBar.position.set(0, 0.95, 0);
      registerPickable(agBar, 'nvlink_bus');
      stageGroups.agBus.add(agBar);

      const { curve: agCurve, mesh: agTube } = makeTube(
        [[xMin, 1.25, 0], [0, 1.5, 0], [xMax, 1.25, 0]],
        0.045,
        COLORS.sky,
        0.85
      );
      registerPickable(agTube, 'nvlink_bus');
      stageGroups.agBus.add(agTube);
      for (let k = 0; k < Math.max(4, s.T); k++) {
        const p2 = makePulsePacket(0.11, COLORS.sky);
        stageGroups.agBus.add(p2);
        commCurves.push({ curve: agCurve, pkt: p2, offset: k / Math.max(4, s.T), dir: 1 });
      }
    }

    const stageLabels = [
      { key: 'inLN', pos: [xMax + 0.9, 1.7, stageBaseZ.inLN], lbl: addLabel([xMax + 0.9, 1.7, stageBaseZ.inLN], s.sp ? `SP LayerNorm (S/${s.T})` : 'LayerNorm (全序列复制 S)', s.sp ? '#10b981' : '#f59e0b') },
      { key: 'colW1', pos: [xMax + 0.9, 1.8, stageBaseZ.colW1], lbl: addLabel([xMax + 0.9, 1.8, stageBaseZ.colW1], 'Col-Parallel W₁ (按列切)', '#60a5fa') },
      { key: 'act', pos: [xMax + 0.9, 1.5, stageBaseZ.act], lbl: addLabel([xMax + 0.9, 1.5, stageBaseZ.act], 'GeLU / SwiGLU (零通信)', '#22d3ee') },
      { key: 'rowW2', pos: [xMax + 0.9, 1.8, stageBaseZ.rowW2], lbl: addLabel([xMax + 0.9, 1.8, stageBaseZ.rowW2], 'Row-Parallel W₂ (按行切)', '#c084fc') },
      { key: 'commBus', pos: [0, 2.05, stageBaseZ.commBus], lbl: addLabel([0, 2.05, stageBaseZ.commBus], s.sp ? 'NVLink Reduce-Scatter (→ S/TP)' : 'NVLink All-Reduce (阻塞同步)', s.sp ? '#10b981' : '#f59e0b') }
    ];
    if (s.sp) {
      stageLabels.push({
        key: 'agBus',
        pos: [0, 2.0, stageBaseZ.agBus],
        lbl: addLabel([0, 2.0, stageBaseZ.agBus], 'NVLink All-Gather (S/TP → S)', '#38bdf8')
      });
    }

    modeState.stageGroups = stageGroups;
    modeState.stageBaseZ = stageBaseZ;
    modeState.stageLabels = stageLabels;
    modeState.flowCurves = flowCurves;
    modeState.commCurves = commCurves;
    modeState.stats = s;
  },
  update(ctx, t) {
    const { explode, modeState, setTelemetry } = ctx;
    const { stageGroups, stageBaseZ, stageLabels = [], flowCurves = [], commCurves = [], stats } = modeState;

    if (stageGroups) {
      const zScale = 1 + explode * 0.45;
      Object.keys(stageGroups).forEach((k) => {
        stageGroups[k].position.z = stageBaseZ[k] * zScale;
      });
      for (const sl of stageLabels) {
        sl.lbl.pos.set(sl.pos[0], sl.pos[1], stageBaseZ[sl.key] * zScale);
      }
    }

    for (const fc of flowCurves) {
      const u = (fc.offset + t * 0.35) % 1;
      fc.curve.getPointAt(u, fc.pkt.position);
    }
    for (const cc of commCurves) {
      let u = (cc.offset + t * 0.55 * cc.dir) % 1;
      if (u < 0) u += 1;
      cc.curve.getPointAt(u, cc.pkt.position);
    }

    if (stats) {
      setTelemetry(
        `TP=${stats.T}${stats.sp ? ' + SP' : ' (无 SP)'} · 每次同步 ${stats.arVolMB.toFixed(1)} MB · NVLink ${stats.nvlinkMs.toFixed(2)} ms vs IB ${stats.ibMs.toFixed(2)} ms`
      );
    }
  },
  getInspector(params, selectedId) {
    const s = calcTpStats(params);
    const nodeNotes = {
      sp_ln: {
        title: s.sp ? `SP 序列并行 LayerNorm · 显存 1/${s.T}` : '未开启 SP · LayerNorm 全序列复制',
        eli5: s.sp
          ? `开启 SP 后，LayerNorm / Residual / Dropout 这些无法做张量切分的算子，改为沿序列维度 S 按 1/${s.T} 切分！激活值显存直降 ${((1 - 1 / s.T) * 100).toFixed(1)}%，且总通信量与纯 TP 完全相等！`
          : `纯 TP 模式下，LayerNorm 和 Dropout 在每张卡上都保留完整 (B, S, H) 激活值，造成严重显存冗余。打开左侧「TP + SP」开关即可看到激活块瞬间缩为 1/${s.T}！`
      },
      col_linear: {
        title: `Column-Parallel Linear W₁ (按列切为 ${s.T} 份)`,
        eli5: `将矩阵 W₁ 按输出维度（列）切成 ${s.T} 块。每张卡算完后直接得到隐藏层输出的一个独立分片，可直接喂给逐元素激活函数 GeLU/SwiGLU，中间完全无需通信！`
      },
      activation: {
        title: 'GeLU / SwiGLU 本地逐元素激活',
        eli5: `由于 GeLU(A | B) = (GeLU(A) | GeLU(B)) 是逐元素运算，放在 Column-Parallel 与 Row-Parallel 之间可以零通信本地执行，这是 Megatron-LM 架构最精妙的数学配对。`
      },
      row_linear: {
        title: `Row-Parallel Linear W₂ (按行切为 ${s.T} 份)`,
        eli5: `将矩阵 W₂ 按输入维度（行）切分，正好对齐上游列切分的输出维度！每张卡独立算出局部乘积 Zᵢ，最后只需一次集合归约即可还原精确的完整输出 Z = ΣZᵢ。`
      },
      nvlink_bus: {
        title: '为什么 TP 必须死守机内 NVLink / UB 域？',
        eli5: `每个 Transformer 层前向有 2 次阻塞同步（Attn + MLP），反向还有 2 次，80 层模型单步就要卡死 320 次！在 900 GB/s NVLink 上每次仅需 ${s.nvlinkMs.toFixed(2)} ms，一旦跨节点走 400G IB (50 GB/s) 会暴增 18× 至 ${s.ibMs.toFixed(2)} ms，直接拖垮 GPU MFU！`
      }
    };
    const active = nodeNotes[selectedId];

    return {
      badges: [`TP=${s.T}`, s.sp ? 'SP=ON (AG+RS)' : 'SP=OFF (All-Reduce)', 'Intra-Node NVLink'],
      title: active ? active.title : (s.sp ? 'Megatron TP + SP 联合并行' : 'Megatron 纯张量并行 (TP)'),
      subtitle: '单层 Transformer (Attention + MLP) 矩阵切分与通信开销剖析',
      eli5: active
        ? active.eli5
        : `TP 把单个超大矩阵拆到 ${s.T} 张卡并行算：先列切 W₁ → 本地 GeLU/SwiGLU → 再行切 W₂ → 最后${s.sp ? '用 Reduce-Scatter + All-Gather 替代 All-Reduce，通信量丝毫不增，却把 LayerNorm/Dropout 激活显存砍到 1/' + s.T : '做一次 All-Reduce 汇总'}！`,
      kpis: [
        { k: '每层集合通信次数', v: '4 次 / Layer', s: '前向 2 次 + 反向 2 次 (Attn + MLP)', color: '#6366f1' },
        { k: '单次同步数据量', v: `${s.arVolMB.toFixed(1)} MB`, s: `每层共 ${s.layerVolMB.toFixed(0)} MB (B=1,S=4K,H=8K)`, color: '#38bdf8' },
        { k: 'NVLink vs IB 时延', v: `${s.nvlinkMs.toFixed(2)} vs ${s.ibMs.toFixed(2)} ms`, s: '900 GB/s NVLink5 vs 50 GB/s IB (18×)', color: '#f59e0b' },
        { k: 'LN/Dropout 激活显存', v: `${(s.lnActRatio * 100).toFixed(1)}%`, s: s.sp ? `SP 已压缩为 1/${s.T}` : '未开启 SP（全量复制）', color: s.sp ? '#10b981' : '#f43f5e' }
      ],
      formula: s.sp
        ? `All-Reduce(M) ≡ <code>All-Gather(M) + Reduce-Scatter(M)</code><br/>单次流量 = <code>2·(TP-1)/TP · B·S·H·2</code> = 2×(${s.T - 1}/${s.T})×64 MB = <code>${s.arVolMB.toFixed(1)} MB</code><br/>LN/Dropout 激活显存: <code>B·S·H → B·(S/${s.T})·H</code>`
        : `每层流量 = 4 × All-Reduce = 4 × <code>2·(TP-1)/TP · B·S·H·2</code><br/>单次 All-Reduce = 2×(${s.T - 1}/${s.T})×64 MB = <code>${s.arVolMB.toFixed(1)} MB</code><br/>(未开启 SP：非 TP 算子激活仍为 100% 副本)`,
      deepPoints: [
        `<b>数学等价性（零通信增量）：</b>Ring All-Reduce 本质就是 1 次 Reduce-Scatter (<code>(T-1)/T·M</code>) + 1 次 All-Gather (<code>(T-1)/T·M</code>)。Megatron SP 将这两步拆开分别放在 Row-Parallel 之后与 Column-Parallel 之前，免费白嫖 1/TP 激活压缩。`,
        `<b>为何 TP 通常 ≤ 8（除非 NVL72 / SuperPod）：</b>TP 通信位于单层计算关键路径，极难完全隐藏；传统 8 卡机内 NVLink 决定 TP 上限为 8，而 GB200/Rubin NVL72 或昇腾 UB 超节点将高带宽域扩大后，TP 才可延伸至 16/32。`,
        `<b>Async TP (计算通信细分重叠)：</b>现代引擎（如 TorchTitan / TransformerEngine）进一步将 GEMM 切分为多块微矩阵，与 NVLink P2P 细粒度流水重叠，进一步压榨 MFU。`
      ]
    };
  }
};

/* ============================================================================
 * MODE 3: PP Pipeline Parallelism (GPipe vs 1F1B vs Interleaved vs DualPipe)
 * ========================================================================== */
function buildPpSchedule(p, m, schedule) {
  // Returns { blocks: [{ stage, start, dur, type: 'F'|'B'|'FB', mb, stream, chunk }], bubbles: [{ stage, start, dur }], totalTime, bubbleFrac, peakAct, formula }
  const blocks = [];
  const bubbles = [];

  if (schedule === 'gpipe') {
    const totalTime = 2 * (m + p - 1);
    for (let s = 0; s < p; s++) {
      const occ = new Array(totalTime).fill(false);
      for (let k = 0; k < m; k++) {
        const tf = s + k;
        blocks.push({ stage: s, start: tf, dur: 1, type: 'F', mb: k, stream: 0, chunk: 0 });
        occ[tf] = true;
        const tb = m + p - 1 + (p - 1 - s) + k;
        blocks.push({ stage: s, start: tb, dur: 1, type: 'B', mb: k, stream: 0, chunk: 0 });
        occ[tb] = true;
      }
      for (let t = 0; t < totalTime; t++) {
        if (!occ[t]) bubbles.push({ stage: s, start: t, dur: 1 });
      }
    }
    return {
      blocks,
      bubbles,
      totalTime,
      bubbleFrac: (p - 1) / (m + p - 1),
      peakAct: m,
      peakActLabel: `${m} 微批 (m)`
    };
  }

  if (schedule === '1f1b') {
    // Exact greedy 1F1B dependency scheduler (tF=1, tB=1)
    const fDone = Array.from({ length: p }, () => new Array(m).fill(Infinity));
    const bDone = Array.from({ length: p }, () => new Array(m).fill(Infinity));
    const nextF = new Array(p).fill(0);
    const nextB = new Array(p).fill(0);
    const inFlight = new Array(p).fill(0);
    const occ = Array.from({ length: p }, () => []);

    let t = 0;
    const maxT = 4 * (m + p) + 10;
    while (nextB.some((nb) => nb < m) && t < maxT) {
      const actions = [];
      for (let s = 0; s < p; s++) {
        const canB = nextB[s] < m && (s === p - 1 ? fDone[s][nextB[s]] <= t : bDone[s + 1][nextB[s]] <= t);
        const canF = nextF[s] < m && (s === 0 ? true : fDone[s - 1][nextF[s]] <= t);
        const limit = p - s; // Stage s holds at most (p - s) in-flight micro-batches
        if (canB && (inFlight[s] >= limit || nextF[s] >= m || !canF)) {
          actions.push({ s, type: 'B', mb: nextB[s] });
        } else if (canF && inFlight[s] < limit) {
          actions.push({ s, type: 'F', mb: nextF[s] });
        } else if (canB) {
          actions.push({ s, type: 'B', mb: nextB[s] });
        }
      }
      for (const a of actions) {
        blocks.push({ stage: a.s, start: t, dur: 1, type: a.type, mb: a.mb, stream: 0, chunk: 0 });
        occ[a.s][t] = true;
        if (a.type === 'F') {
          fDone[a.s][a.mb] = t + 1;
          nextF[a.s]++;
          inFlight[a.s]++;
        } else {
          bDone[a.s][a.mb] = t + 1;
          nextB[a.s]++;
          inFlight[a.s]--;
        }
      }
      t++;
    }
    const totalTime = t;
    for (let s = 0; s < p; s++) {
      for (let k = 0; k < totalTime; k++) {
        if (!occ[s][k]) bubbles.push({ stage: s, start: k, dur: 1 });
      }
    }
    const exactPeak = Math.min(p, m);
    return {
      blocks,
      bubbles,
      totalTime,
      bubbleFrac: (p - 1) / (m + p - 1),
      peakAct: exactPeak,
      peakActLabel: `${exactPeak} 微批 (min(p,m))`
    };
  }

  if (schedule === 'interleaved') {
    // Interleaved 1F1B with v=2 virtual chunks per GPU (each chunk = 0.5 time unit)
    const v = 2;
    const V = p * v;
    const fDone = Array.from({ length: V }, () => new Array(m).fill(Infinity));
    const bDone = Array.from({ length: V }, () => new Array(m).fill(Infinity));
    const nextF = new Array(V).fill(0);
    const nextB = new Array(V).fill(0);
    const occ = Array.from({ length: p }, () => []);

    // Each discrete step represents 0.5 time unit
    let tick = 0;
    const maxTick = 6 * (m * v + V) + 20;
    while (nextB.some((nb) => nb < m) && tick < maxTick) {
      const actions = [];
      for (let s = 0; s < p; s++) {
        const vsList = [s, s + p]; // chunk 0 and chunk 1 on GPU s
        let chosen = null;

        // Prioritize ready Backward (higher virtual stage first to drain pipeline)
        for (let idx = vsList.length - 1; idx >= 0; idx--) {
          const vs = vsList[idx];
          const k = nextB[vs];
          if (k < m && (vs === V - 1 ? fDone[vs][k] <= tick : bDone[vs + 1][k] <= tick)) {
            // Check warmup quota: let first wave of forwards reach the end
            if (tick >= V || vs === V - 1) {
              chosen = { s, vs, type: 'B', mb: k, chunk: idx };
              break;
            }
          }
        }
        if (!chosen) {
          // Next prioritize ready Forward (prefer chunk 1 if ready so wave completes faster, else chunk 0)
          for (let idx = vsList.length - 1; idx >= 0; idx--) {
            const vs = vsList[idx];
            const k = nextF[vs];
            if (k < m && (vs === 0 ? true : fDone[vs - 1][k] <= tick)) {
              chosen = { s, vs, type: 'F', mb: k, chunk: idx };
              break;
            }
          }
        }
        if (!chosen) {
          for (let idx = vsList.length - 1; idx >= 0; idx--) {
            const vs = vsList[idx];
            const k = nextB[vs];
            if (k < m && (vs === V - 1 ? fDone[vs][k] <= tick : bDone[vs + 1][k] <= tick)) {
              chosen = { s, vs, type: 'B', mb: k, chunk: idx };
              break;
            }
          }
        }
        if (chosen) actions.push(chosen);
      }

      for (const a of actions) {
        blocks.push({ stage: a.s, start: tick * 0.5, dur: 0.5, type: a.type, mb: a.mb, stream: 0, chunk: a.chunk });
        occ[a.s][tick] = true;
        if (a.type === 'F') {
          fDone[a.vs][a.mb] = tick + 1;
          nextF[a.vs]++;
        } else {
          bDone[a.vs][a.mb] = tick + 1;
          nextB[a.vs]++;
        }
      }
      tick++;
    }

    const totalTime = tick * 0.5;
    for (let s = 0; s < p; s++) {
      for (let k = 0; k < tick; k++) {
        if (!occ[s][k]) bubbles.push({ stage: s, start: k * 0.5, dur: 0.5 });
      }
    }
    const peakAct = Math.round(Math.min(p, m) * (1 + (p - 1) / (p * v)) * 10) / 10;
    return {
      blocks,
      bubbles,
      totalTime,
      bubbleFrac: (p - 1) / (v * m + p - 1),
      peakAct,
      peakActLabel: `~${peakAct} 微批 (v=2)`
    };
  }

  // DualPipe (DeepSeek-V3 / V4 bidirectional overlapped F&B schedule)
  // Two symmetric streams: A (0 -> p-1) and B (p-1 -> 0), each with m/2 micro-batches.
  // Warmup only takes (p/2 - 1) steps; steady state overlaps F of one direction with B of the opposite direction!
  const halfM = Math.max(2, Math.floor(m / 2));
  const halfP = Math.floor(p / 2);
  // Compact clean visualization: total steps = 2 * halfM + (halfP - 1) + 1
  // For each stage s, symmetric distance from nearest endpoint: d = min(s, p - 1 - s) in [0 .. halfP - 1]
  // Wait: in DualPipe, during steady state, each rank executes overlapped F&B pairs!
  const totalSlots = m + halfP; // Each F&B overlapped slot executes 1F + 1B worth of work across the two streams!
  for (let s = 0; s < p; s++) {
    const dist = Math.min(s, p - 1 - s); // 0 at endpoints, halfP-1 at center
    const warmupEnd = dist + 1;
    const cooldownStart = totalSlots - (dist + 1);
    let mbIdx = 0;

    for (let slot = 0; slot < totalSlots; slot++) {
      if (slot < dist) {
        // Tiny initial warmup bubble (only on interior ranks, max halfP - 1!)
        bubbles.push({ stage: s, start: slot, dur: 1 });
      } else if (slot < warmupEnd) {
        blocks.push({ stage: s, start: slot, dur: 1, type: 'F', mb: mbIdx++, stream: s < halfP ? 0 : 1, chunk: 0 });
      } else if (slot < cooldownStart) {
        // Overlapped F&B steady state (zero bubble + All-to-All hidden!)
        blocks.push({ stage: s, start: slot, dur: 1, type: 'FB', mb: mbIdx++, stream: slot % 2, chunk: 0 });
      } else if (slot < totalSlots - dist) {
        // Cooldown Weight-grad / Backward tail
        blocks.push({ stage: s, start: slot, dur: 1, type: 'B', mb: mbIdx++, stream: s < halfP ? 1 : 0, chunk: 0 });
      } else {
        // Tiny trailing bubble only if dist > 0 (hidden largely by W split)
        if (slot === totalSlots - 1 && dist > 1) {
          bubbles.push({ stage: s, start: slot, dur: 1 });
        } else {
          blocks.push({ stage: s, start: slot, dur: 1, type: 'B', mb: mbIdx++, stream: 1, chunk: 0 });
        }
      }
    }
  }
  // Exact DeepSeek-V3 Table 2 DualPipe bubble fraction: ((p/2 - 1)(F&B + B - 3W)) / (m*(F+B) + bubble)
  // With F = 1, B = 2 (total backward = B_act + W), W = 1, F&B = 3 (overlapped F + B):
  // e.g. p = 8, m = 16 -> (4 - 1) * (3 + 2 - 3) / (16 * 3 + 6) = 6 / 54 = 11.1%
  const F = 1;
  const B = 2;
  const W = 1;
  const FnB = 3;
  const residualBubble = Math.max(0, halfP - 1) * (FnB + B - 3 * W);
  const dualBubbleFrac = residualBubble / (m * (F + B) + residualBubble);

  return {
    blocks,
    bubbles,
    totalTime: totalSlots,
    bubbleFrac: dualBubbleFrac,
    peakAct: p + 1,
    peakActLabel: `~${p + 1} 微批 (双向 p+1)`
  };
}

const modePpBubble = {
  id: 'pp_bubble',
  label: '3. PP 流水线与气泡',
  camera: [0.5, 8.2, 16.5],
  target: [0, 2.2, 0],
  controls: [
    {
      type: 'select',
      key: 'ppStages',
      label: '流水线阶段数 (PP Stages p)',
      options: [
        { value: 4, label: 'p = 4 阶段' },
        { value: 8, label: 'p = 8 阶段' }
      ]
    },
    {
      type: 'range',
      key: 'microBatches',
      label: '微批数量 (Micro-batches m)',
      min: 4,
      max: 16,
      step: 2,
      format: (v) => `m = ${v} 微批`
    },
    {
      type: 'select',
      key: 'ppSchedule',
      label: '流水线调度算法 (Schedule)',
      options: [
        { value: 'gpipe', label: 'GPipe' },
        { value: '1f1b', label: '1F1B' },
        { value: 'interleaved', label: 'Interleaved' },
        { value: 'dualpipe', label: 'DualPipe' }
      ]
    }
  ],
  nodes: [
    { id: 'overview', name: '3D 时空甘特阶梯总览', short: 'X=时间步 · Y=GPU阶段 · Z=前向/反向纵深', color: '#6366f1', camera: [0.5, 8.2, 16.5], target: [0, 2.2, 0] },
    { id: 'fwd_blocks', name: 'Forward 前向计算块 (青色)', short: '从 Stage 0 逐级流向 Stage p-1 并缓存激活', color: '#06b6d4', camera: [-5.5, 5.5, 11.5], target: [-2.0, 2.2, 0.7] },
    { id: 'bwd_blocks', name: 'Backward 反向计算块 (紫色)', short: '回传梯度并释放激活，1F1B 提前触发以省显存', color: '#a855f7', camera: [6.5, 5.5, -11.5], target: [2.0, 2.2, -0.7] },
    { id: 'bubble_zone', name: 'Pipeline Bubble 空泡 (红透)', short: 'GPU 空转等待依赖，DualPipe 将其压近于零', color: '#f43f5e', camera: [0, 12.0, 11.0], target: [0, 2.0, 0] }
  ],
  build(ctx) {
    const { THREE, rootGroup, makeBox, addLabel, registerPickable, modeState } = ctx;
    const p = Number(ctx.params.ppStages);
    const m = Number(ctx.params.microBatches);
    const schedule = String(ctx.params.ppSchedule);

    const sched = buildPpSchedule(p, m, schedule);
    const totalW = 14.0;
    const slotW = totalW / Math.max(1, sched.totalTime);
    const rowH = p === 8 ? 0.62 : 1.05;
    const rowGap = p === 8 ? 0.78 : 1.3;
    const baseY = 0.55;
    const xOrigin = -totalW / 2;

    // Draw GPU stage shelves (Stage 0 at top, Stage p-1 at bottom)
    for (let s = 0; s < p; s++) {
      const y = baseY + (p - 1 - s) * rowGap;
      const shelf = makeBox(totalW + 0.4, 0.06, 2.7, COLORS.darkBase, {
        roughness: 0.55,
        metalness: 0.5,
        opacity: 0.65
      });
      shelf.position.set(0, y - rowH / 2 - 0.04, 0);
      rootGroup.add(shelf);

      // GPU head badge on left
      const gpuTag = makeBox(0.55, rowH * 0.88, 1.9, COLORS.steel, {
        emissive: COLORS.indigo,
        emissiveIntensity: 0.18,
        wireframeEdge: true,
        edgeColor: 0x818cf8
      });
      gpuTag.position.set(xOrigin - 0.65, y, 0);
      rootGroup.add(gpuTag);
      addLabel([xOrigin - 1.1, y, 0], `Stage ${s}`, '#94a3b8');
    }

    const fwdMeshes = [];
    const bwdMeshes = [];
    const fbMeshes = [];
    const bubbleMeshes = [];

    // Place Forward, Backward, and Overlapped F&B blocks
    for (const blk of sched.blocks) {
      const y = baseY + (p - 1 - blk.stage) * rowGap;
      const w = Math.max(0.08, blk.dur * slotW - 0.045);
      const x = xOrigin + (blk.start + blk.dur / 2) * slotW;

      let color = COLORS.cyan;
      let edgeColor = 0x67e8f9;
      let zBase = 0.65;
      let pickId = 'fwd_blocks';

      if (blk.type === 'F') {
        color = blk.chunk === 1 ? COLORS.sky : COLORS.cyan;
        edgeColor = 0xa5f3fc;
        zBase = 0.65;
        pickId = 'fwd_blocks';
      } else if (blk.type === 'B') {
        color = blk.chunk === 1 ? COLORS.indigo : COLORS.violet;
        edgeColor = 0xe9d5ff;
        zBase = -0.65;
        pickId = 'bwd_blocks';
      } else if (blk.type === 'FB') {
        color = COLORS.emerald;
        edgeColor = 0xfde047;
        zBase = 0.0;
        pickId = 'fwd_blocks';
      }

      const depth = blk.type === 'FB' ? 1.55 : 0.72;
      const mesh = makeBox(w, rowH * 0.78, depth, color, {
        emissive: color,
        emissiveIntensity: 0.25,
        wireframeEdge: true,
        edgeColor
      });
      mesh.position.set(x, y, zBase);
      registerPickable(mesh, pickId);
      rootGroup.add(mesh);

      const rec = { mesh, baseZ: zBase, startX: x - w / 2, endX: x + w / 2, baseEmissive: 0.25 };
      if (blk.type === 'F') fwdMeshes.push(rec);
      else if (blk.type === 'B') bwdMeshes.push(rec);
      else fbMeshes.push(rec);
    }

    // Place Bubble blocks (translucent crimson)
    for (const bub of sched.bubbles) {
      const y = baseY + (p - 1 - bub.stage) * rowGap;
      const w = Math.max(0.06, bub.dur * slotW - 0.05);
      const x = xOrigin + (bub.start + bub.dur / 2) * slotW;
      const mesh = makeBox(w, rowH * 0.56, 0.55, COLORS.rose, {
        emissive: COLORS.rose,
        emissiveIntensity: 0.18,
        opacity: 0.22,
        wireframeEdge: true,
        edgeColor: 0xfb7185
      });
      mesh.position.set(x, y, 0);
      registerPickable(mesh, 'bubble_zone');
      rootGroup.add(mesh);
      bubbleMeshes.push({ mesh, baseZ: 0 });
    }

    // Glowing Time Playhead Laser Plane sweeping across X
    const totalH = p * rowGap + 0.6;
    const playhead = makeBox(0.06, totalH, 3.0, 0xfacc15, {
      emissive: 0xfacc15,
      emissiveIntensity: 0.8,
      opacity: 0.45
    });
    playhead.position.set(xOrigin, baseY + ((p - 1) * rowGap) / 2, 0);
    rootGroup.add(playhead);

    // Axis annotations
    addLabel([0, baseY + p * rowGap + 0.35, 0], `时间轴 Time Steps (T = ${sched.totalTime.toFixed(1)}) →`, '#facc15');
    addLabel([xOrigin + 1.5, 0.2, 1.45], 'Forward 前向 (Z+)', '#22d3ee');
    addLabel([xOrigin + 1.5, 0.2, -1.45], 'Backward 反向 (Z-)', '#c084fc');

    modeState.sched = sched;
    modeState.fwdMeshes = fwdMeshes;
    modeState.bwdMeshes = bwdMeshes;
    modeState.fbMeshes = fbMeshes;
    modeState.bubbleMeshes = bubbleMeshes;
    modeState.playhead = playhead;
    modeState.xOrigin = xOrigin;
    modeState.totalW = totalW;
    modeState.p = p;
    modeState.m = m;
    modeState.schedule = schedule;
  },
  update(ctx, t) {
    const { explode, modeState, setTelemetry } = ctx;
    const { sched, fwdMeshes = [], bwdMeshes = [], fbMeshes = [], bubbleMeshes = [], playhead, xOrigin, totalW, p, m, schedule } = modeState;
    if (!sched || !playhead) return;

    // Sweep time playhead
    const u = (t * 0.14) % 1;
    const curX = xOrigin + u * totalW;
    playhead.position.x = curX;

    // Explode Z depth between Forward (+Z), Bubble (0), Backward (-Z)
    const zPush = explode * 1.4;
    for (const r of fwdMeshes) {
      r.mesh.position.z = r.baseZ + zPush;
      const active = curX >= r.startX && curX <= r.endX;
      r.mesh.material.emissiveIntensity = active ? 0.95 : r.baseEmissive;
    }
    for (const r of bwdMeshes) {
      r.mesh.position.z = r.baseZ - zPush;
      const active = curX >= r.startX && curX <= r.endX;
      r.mesh.material.emissiveIntensity = active ? 0.95 : r.baseEmissive;
    }
    for (const r of fbMeshes) {
      const active = curX >= r.startX && curX <= r.endX;
      r.mesh.material.emissiveIntensity = active ? 0.95 : r.baseEmissive;
    }
    for (const b of bubbleMeshes) {
      b.mesh.material.opacity = 0.18 + 0.08 * Math.sin(t * 3.0);
    }

    const names = { gpipe: 'GPipe', '1f1b': '1F1B', interleaved: 'Interleaved 1F1B (v=2)', dualpipe: 'DualPipe (双向重叠)' };
    setTelemetry(
      `${names[schedule]} · p=${p}, m=${m} · 气泡率 ${(sched.bubbleFrac * 100).toFixed(1)}% · 峰值激活 ${sched.peakActLabel}`
    );
  },
  getInspector(params, selectedId) {
    const p = Number(params.ppStages);
    const m = Number(params.microBatches);
    const schedule = String(params.ppSchedule);
    const sched = buildPpSchedule(p, m, schedule);
    const pct = (sched.bubbleFrac * 100).toFixed(1);
    const utilPct = ((1 - sched.bubbleFrac) * 100).toFixed(1);

    const titles = {
      gpipe: 'GPipe · 先全前向再全反向',
      '1f1b': '1F1B · 一前一后交替调度',
      interleaved: 'Interleaved 1F1B · 交错虚拟分段 (v=2)',
      dualpipe: 'DualPipe · 双向流水 + 算通全重叠 (DeepSeek V3/V4)'
    };

    const formulas = {
      gpipe: `Bubble = <code>(p - 1) / (m + p - 1)</code> = (${p}-1)/(${m}+${p}-1) = <code>${pct}%</code><br/>峰值激活显存 = <code>m = ${m}</code> 个微批（Stage 0 必须全量囤积）`,
      '1f1b': `Bubble = <code>(p - 1) / (m + p - 1)</code> = (${p}-1)/(${m}+${p}-1) = <code>${pct}%</code><br/>峰值激活显存 = <code>min(p, m) = ${Math.min(p, m)}</code>（较 GPipe 省 ${((1 - Math.min(p, m) / m) * 100).toFixed(0)}% 激活！）`,
      interleaved: `Bubble = <code>(p - 1) / (v·m + p - 1)</code> (v=2) = (${p}-1)/(2×${m}+${p}-1) = <code>${pct}%</code><br/>气泡压缩近 2×，代价是 P2P 通信次数增至 <code>v = 2×</code>`,
      dualpipe: `Bubble = <code>(p/2 - 1)·(F&B + B - 3W) / (m·(F+B) + Bubble)</code> (F=1, B=2, W=1, F&B=3) = <code>${pct}%</code><br/>两端双向注入 + 前反向重叠 (F&B) + 权重梯度 W 拆空填充，气泡较 1F1B 削减 ~2.7×！`
    };

    const nodeNotes = {
      fwd_blocks: {
        title: 'Forward 前向计算块 (Z+ 青色层)',
        eli5: `每个微批依次流过 Stage 0 → Stage ${p - 1}。在完成反向传播前，Stage 必须把该微批的中间激活值锁死在 HBM 中，这就是 GPipe 显存爆炸的根源。`
      },
      bwd_blocks: {
        title: 'Backward 反向计算块 (Z- 紫色层)',
        eli5: `反向传播可进一步拆成“输入梯度 B”与“权重梯度 W”。一旦一个微批在当前 Stage 跑完反向，其缓存的激活显存立刻释放！`
      },
      bubble_zone: {
        title: `Pipeline Bubble 流水线空泡 · 当前 ${pct}%`,
        eli5: `红色半透明块代表 GPU 在傻等上下游数据的闲置时间。把调度从 GPipe → 1F1B → Interleaved → DualPipe 逐步升级，观察红色空泡如何肉眼可见地蒸发！`
      }
    };
    const active = nodeNotes[selectedId];

    return {
      badges: [`p=${p}`, `m=${m}`, `Bubble ${pct}%`],
      title: active ? active.title : titles[schedule],
      subtitle: '拉动底部「展开」滑块可在 Z 轴分离前向、空泡与反向三层时空视图',
      eli5: active
        ? active.eli5
        : schedule === 'gpipe'
        ? `GPipe 最直观：等全部 ${m} 个微批跑完前向，再统一跑反向。缺点是 Stage 0 要同时囤积全部 ${m} 份激活值，极易 OOM，且气泡高达 ${pct}%。`
        : schedule === '1f1b'
        ? `1F1B 的气泡率与 GPipe 完全相同（都是 ${pct}%），但它一到稳态就执行“1次前向 + 1次反向”，算完立刻释放激活，把峰值激活显存从 ${m} 砍到了 ${Math.min(p, m)}！`
        : schedule === 'interleaved'
        ? `Interleaved 1F1B 把每张卡负责的连续层切成 v=2 个虚拟分段，让微批更快折返，气泡率从 ${(((p - 1) / (m + p - 1)) * 100).toFixed(1)}% 骤降到 ${pct}%，代价是点对点通信量翻倍。`
        : `DeepSeek V3/V4 提出的 DualPipe 同时从管道首尾双向发车，并用绿金色的 F&B 块把一个方向的 All-to-All 通信与另一方向的 GEMM 计算完美重叠，气泡直降 ${pct}%！`,
      kpis: [
        { k: '流水线气泡率', v: `${pct}%`, s: `有效算力利用率 ${utilPct}%`, color: Number(pct) < 10 ? '#10b981' : Number(pct) < 22 ? '#f59e0b' : '#f43f5e' },
        { k: '峰值激活显存', v: sched.peakActLabel, s: `GPipe 需 ${m} 微批`, color: '#38bdf8' },
        { k: '微批 / 阶段比 (m/p)', v: `${(m / p).toFixed(2)}×`, s: '通常要求 m ≥ 4p 才能压低气泡' },
        { k: '权重副本开销', v: schedule === 'dualpipe' ? '2× 参数' : '1× 参数', s: schedule === 'dualpipe' ? 'DualPipe 双向端点权重' : '标准单向切分', color: schedule === 'dualpipe' ? '#f59e0b' : '#10b981' }
      ],
      formula: formulas[schedule],
      deepPoints: [
        `<b>GPipe vs 1F1B 常见误区：</b>很多人误以为 1F1B 减少了气泡——其实在相同 (p, m) 下两者气泡公式完全一样都是 <code>(p-1)/(m+p-1)</code>；1F1B 真正赢在把激活峰值从 O(m) 降到 O(p)，从而允许你开更大的 m 来间接压缩气泡！`,
        `<b>ZeroBubble & DualPipe 的杀手锏：</b>反向传播 = 激活梯度 B (强依赖上游) + 权重梯度 W (无上游依赖)。将 W 延迟填进气泡缝隙，即可实现近零气泡。`,
        `<b>PP 跨机通信极轻量：</b>与 TP 每层全归约不同，PP 仅在 Stage 边界通过点对点 <code>Send/Recv</code> 传激活边界张量，非常契合跨节点 InfiniBand / RoCE。`
      ]
    };
  }
};

/* ============================================================================
 * MODE 4: EP Expert Parallelism (All-to-All) + CP Context Parallelism (Ring)
 * ========================================================================== */
const modeEpCp = {
  id: 'ep_cp',
  label: '4. EP 专家 / CP 环状上下文',
  camera: [10.5, 8.8, 11.5],
  target: [0, 1.4, 0],
  controls: [
    {
      type: 'select',
      key: 'epMode',
      label: '并行范式切换 (EP vs CP)',
      options: [
        { value: 'ep', label: 'EP · MoE 专家并行' },
        { value: 'cp', label: 'CP · Ring Attention' }
      ]
    },
    {
      type: 'range',
      key: 'skew',
      label: '负载倾斜度 (Skew Factor)',
      min: 1.0,
      max: 2.5,
      step: 0.1,
      format: (v) => `${v.toFixed(1)}× ${v <= 1.05 ? '(均衡)' : '(热专家/长尾倾斜)'}`
    }
  ],
  nodes: [
    { id: 'overview', name: 'EP / CP 3D 架构总览', short: 'All-to-All 专家路由 vs Ring Attention 环状接力', color: '#6366f1', camera: [10.5, 8.8, 11.5], target: [0, 1.4, 0] },
    { id: 'router_q', name: 'Router 门控 / 本地常驻 Q', short: 'EP 中决定 Token 去向；CP 中 Q 块原地不动', color: '#38bdf8', camera: [6.8, 5.2, 8.5], target: [0, 1.2, 0] },
    { id: 'hot_straggler', name: '热专家长尾 / 因果掩码失衡', short: 'Skew > 1 时单卡堆积成木桶短板，拖慢全局屏障', color: '#f43f5e', camera: [6.2, 6.2, 5.8], target: [3.2, 1.8, -2.5] },
    { id: 'comm_fabric', name: 'All-to-All 网格 / 3D K-V 传输环', short: 'EP 依赖全互联带宽；CP 将 K/V 通信隐藏于 FlashAttention', color: '#10b981', camera: [0, 12.2, 8.5], target: [0, 1.6, 0] }
  ],
  build(ctx) {
    const { THREE, rootGroup, makeBox, makeTube, makePulsePacket, addLabel, registerPickable, modeState } = ctx;
    const isEp = ctx.params.epMode === 'ep';
    const skew = Number(ctx.params.skew);
    const N = 4;

    if (isEp) {
      // 4 GPUs arranged in a square, each with Router Gate + 2 Local Experts
      const coords = [
        [-3.6, 3.2],
        [3.6, -3.2], // GPU 1 hosts Hot Expert Straggler!
        [3.6, 3.2],
        [-3.6, -3.2]
      ];
      const hotGpuIdx = 1;
      const gpuGroups = [];
      const expertTops = [];
      const routerPos = [];

      // Normalize loads across 4 GPUs so hotGpu has `skew` x average
      const otherLoad = Math.max(0.35, (N - skew) / (N - 1));
      const loads = [otherLoad, skew, otherLoad, otherLoad];

      for (let i = 0; i < N; i++) {
        const [gx, gz] = coords[i];
        const isHot = i === hotGpuIdx && skew > 1.05;
        const g = new THREE.Group();
        g.position.set(gx, 0, gz);
        rootGroup.add(g);

        const base = makeGpuBase(ctx, 2.6, 2.6, isHot ? COLORS.rose : COLORS.indigo);
        g.add(base);

        // Router gate prism at front-inner corner
        const router = makeBox(0.72, 0.72, 0.72, COLORS.sky, {
          emissive: COLORS.sky,
          emissiveIntensity: 0.35,
          wireframeEdge: true
        });
        router.position.set(-Math.sign(gx) * 0.65, 0.64, -Math.sign(gz) * 0.65);
        registerPickable(router, 'router_q');
        g.add(router);
        routerPos.push(new THREE.Vector3(gx + router.position.x, 0.9, gz + router.position.z));

        // Expert FFN cube scaled by token load
        const loadH = 0.85 * loads[i];
        const expColor = isHot ? COLORS.rose : COLORS.violet;
        const expCube = makeBox(1.25, loadH, 1.25, expColor, {
          emissive: expColor,
          emissiveIntensity: isHot ? 0.55 : 0.25,
          wireframeEdge: true,
          edgeColor: isHot ? 0xfda4af : 0xd8b4fe
        });
        expCube.position.set(Math.sign(gx) * 0.35, 0.28 + loadH / 2, Math.sign(gz) * 0.35);
        registerPickable(expCube, isHot ? 'hot_straggler' : 'overview');
        g.add(expCube);

        // Stacked queued token spheres on Hot Expert when skew > 1
        if (isHot) {
          const stackCount = Math.round((skew - 1.0) * 6);
          for (let q = 0; q < stackCount; q++) {
            const sp = makePulsePacket(0.16, 0xf43f5e);
            const row = Math.floor(q / 3);
            const col = q % 3;
            sp.position.set(expCube.position.x + (col - 1) * 0.36, 0.38 + loadH + row * 0.34, expCube.position.z);
            g.add(sp);
          }
        }

        expertTops.push(new THREE.Vector3(gx + expCube.position.x, 0.35 + loadH, gz + expCube.position.z));

        const lblText = isHot
          ? `🔥 GPU ${i} Hot Expert (${skew.toFixed(1)}× 拥堵)`
          : `GPU ${i} Expert (${loads[i].toFixed(2)}×)`;
        const lbl = addLabel([gx, 0.95 + loadH + (isHot ? 0.9 : 0.1), gz], lblText, isHot ? '#f43f5e' : '#a78bfa');
        gpuGroups.push({ g, basePos: new THREE.Vector3(gx, 0, gz), dir: new THREE.Vector3(Math.sign(gx), 0, Math.sign(gz)), lbl, lblY: 0.95 + loadH + (isHot ? 0.9 : 0.1), isHot, expCube });
      }

      // All-to-All Dispatch (cyan) & Combine (emerald) curved tubes
      const streams = [];
      for (let src = 0; src < N; src++) {
        for (let dst = 0; dst < N; dst++) {
          if (src === dst) continue;
          const toHot = dst === hotGpuIdx && skew > 1.05;
          const p0 = routerPos[src];
          const p2 = expertTops[dst];
          const midD = p0.clone().lerp(p2, 0.5).add(new THREE.Vector3(0, 1.55 + (toHot ? 0.45 : 0), 0));
          const { mesh: dMesh, curve: dCurve } = makeTube([p0, midD, p2], toHot ? 0.055 : 0.032, toHot ? COLORS.rose : COLORS.cyan, toHot ? 0.85 : 0.45);
          registerPickable(dMesh, 'comm_fabric');
          rootGroup.add(dMesh);

          const pktCount = toHot ? Math.max(2, Math.round(skew * 2)) : 1;
          for (let k = 0; k < pktCount; k++) {
            const pkt = makePulsePacket(toHot ? 0.14 : 0.1, toHot ? 0xfb7185 : 0x38bdf8);
            rootGroup.add(pkt);
            streams.push({ curve: dCurve, pkt, offset: (k / pktCount + src * 0.21 + dst * 0.13) % 1, speed: 0.34 });
          }

          // Combine return tube (lower emerald arc)
          const midC = p2.clone().lerp(p0, 0.5).add(new THREE.Vector3(0, 0.55, 0));
          const { mesh: cMesh, curve: cCurve } = makeTube([p2, midC, p0], 0.024, COLORS.emerald, 0.3);
          registerPickable(cMesh, 'comm_fabric');
          rootGroup.add(cMesh);
          const cPkt = makePulsePacket(0.085, 0x10b981);
          rootGroup.add(cPkt);
          streams.push({ curve: cCurve, pkt: cPkt, offset: (0.5 + src * 0.19) % 1, speed: 0.28 });
        }
      }

      addLabel([0, 2.85, 0], 'All-to-All Dispatch (蓝/红) ↔ Combine (绿)', '#38bdf8');
      modeState.isEp = true;
      modeState.skew = skew;
      modeState.gpuGroups = gpuGroups;
      modeState.streams = streams;
    } else {
      // CP: Ring Attention! 4 GPUs on a circle, Q stays resident, K/V blocks orbit smoothly around glowing 3D Ring
      const radius = 4.1;
      const ringY = 2.35;
      const gpuNodes = [];

      // Causal load per GPU: skew=1.0 => Zigzag Ring Attention (1.0x all); skew>1 => naive contiguous causal (GPU 3 = skew)
      const tailLoad = skew;
      const cpLoads = skew <= 1.05
        ? [1, 1, 1, 1]
        : [Math.max(0.3, 2 - skew * 0.65), Math.max(0.55, 1.4 - skew * 0.3), 1.0, tailLoad];

      for (let i = 0; i < N; i++) {
        const ang = (i / N) * Math.PI * 2 - Math.PI / 2;
        const gx = Math.cos(ang) * radius;
        const gz = Math.sin(ang) * radius;
        const isStraggler = i === 3 && skew > 1.05;

        const g = new THREE.Group();
        g.position.set(gx, 0, gz);
        rootGroup.add(g);

        const base = makeGpuBase(ctx, 2.1, 2.1, isStraggler ? COLORS.rose : COLORS.indigo);
        g.add(base);

        // Resident Q Block pillar (stationary on each GPU!)
        const qH = 1.25 * cpLoads[i];
        const qMesh = makeBox(1.05, qH, 1.05, isStraggler ? COLORS.rose : COLORS.indigo, {
          emissive: isStraggler ? COLORS.rose : COLORS.indigo,
          emissiveIntensity: isStraggler ? 0.48 : 0.3,
          wireframeEdge: true,
          edgeColor: isStraggler ? 0xfda4af : 0xa5b4fc
        });
        qMesh.position.y = 0.28 + qH / 2;
        registerPickable(qMesh, isStraggler ? 'hot_straggler' : 'router_q');
        g.add(qMesh);

        // FlashAttention compute halo ring around Q
        const haloGeo = new THREE.TorusGeometry(0.88, 0.055, 10, 32);
        const haloMat = new THREE.MeshBasicMaterial({ color: isStraggler ? 0xf43f5e : 0x22d3ee });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 0.32 + qH * 0.5;
        g.add(halo);

        const lblTxt = isStraggler
          ? `🔥 GPU ${i} 尾部 Q (${skew.toFixed(1)}× 因果长尾)`
          : `GPU ${i} · 常驻 Q${i} (${skew <= 1.05 ? 'Zigzag均衡' : cpLoads[i].toFixed(2) + '×'})`;
        const lbl = addLabel([gx, 0.8 + qH, gz], lblTxt, isStraggler ? '#f43f5e' : '#818cf8');
        gpuNodes.push({ g, halo, basePos: new THREE.Vector3(gx, 0, gz), dir: new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)), lbl, lblY: 0.8 + qH });
      }

      // Elevated 3D Ring Tube for orbiting K/V blocks
      const ringPts = [];
      for (let k = 0; k <= 48; k++) {
        const a = (k / 48) * Math.PI * 2 - Math.PI / 2;
        ringPts.push(new THREE.Vector3(Math.cos(a) * radius, ringY, Math.sin(a) * radius));
      }
      const { mesh: ringMesh, curve: ringCurve } = makeTube(ringPts, 0.075, COLORS.emerald, 0.78);
      registerPickable(ringMesh, 'comm_fabric');
      rootGroup.add(ringMesh);

      // 4 Distinct Orbiting K/V Blocks with live labels
      const kvBlocks = [];
      for (let i = 0; i < N; i++) {
        const kvColor = SHARD_PALETTE[i];
        const kvMesh = makeBox(0.76, 0.58, 0.76, kvColor, {
          emissive: kvColor,
          emissiveIntensity: 0.48,
          wireframeEdge: true,
          edgeColor: 0xffffff
        });
        registerPickable(kvMesh, 'comm_fabric');
        rootGroup.add(kvMesh);
        const kvLbl = addLabel([0, ringY + 0.55, 0], `K/V 分片 ${i}`, '#10b981');
        kvBlocks.push({ mesh: kvMesh, lbl: kvLbl, offset: i / N });
      }

      addLabel([0, ringY + 1.15, 0], 'Ring Attention 3D 环 · K/V 异步接力传输 ∥ FlashAttention 计算', '#10b981');
      modeState.isEp = false;
      modeState.skew = skew;
      modeState.gpuNodes = gpuNodes;
      modeState.ringCurve = ringCurve;
      modeState.kvBlocks = kvBlocks;
      modeState.ringY = ringY;
    }
  },
  update(ctx, t) {
    const { explode, modeState, setTelemetry } = ctx;
    if (modeState.isEp) {
      const { gpuGroups = [], streams = [], skew } = modeState;
      for (const gg of gpuGroups) {
        const nx = gg.basePos.x + gg.dir.x * explode * 1.1;
        const nz = gg.basePos.z + gg.dir.z * explode * 1.1;
        gg.g.position.set(nx, 0, nz);
        gg.lbl.pos.set(nx, gg.lblY, nz);
        if (gg.isHot) {
          gg.expCube.material.emissiveIntensity = 0.45 + 0.35 * Math.sin(t * 5.0);
        }
      }
      for (const st of streams) {
        const u = (st.offset + t * st.speed) % 1;
        st.curve.getPointAt(u, st.pkt.position);
      }
      const eff = (100 / skew).toFixed(1);
      setTelemetry(`MoE EP=4 (All-to-All) · 热专家倾斜 ${skew.toFixed(1)}× · 集群有效算力利用率 ${eff}%`);
    } else {
      const { gpuNodes = [], ringCurve, kvBlocks = [], ringY, skew } = modeState;
      for (const gn of gpuNodes) {
        const nx = gn.basePos.x + gn.dir.x * explode * 1.1;
        const nz = gn.basePos.z + gn.dir.z * explode * 1.1;
        gn.g.position.set(nx, 0, nz);
        gn.lbl.pos.set(nx, gn.lblY, nz);
        gn.halo.rotation.z = t * 1.8;
        gn.halo.scale.setScalar(1 + 0.06 * Math.sin(t * 4.5));
      }
      if (ringCurve) {
        for (const kv of kvBlocks) {
          const u = (kv.offset + t * 0.16) % 1;
          ringCurve.getPointAt(u, kv.mesh.position);
          kv.mesh.position.y = ringY + explode * 1.1;
          kv.mesh.rotation.y = t * 1.4;
          kv.lbl.pos.set(kv.mesh.position.x, kv.mesh.position.y + 0.55, kv.mesh.position.z);
        }
      }
      const step = (Math.floor(t * 0.64) % 4) + 1;
      setTelemetry(
        `Ring Attention CP=4 · Step ${step}/4 (K/V 环形接力 ∥ FlashAttention) · ${skew <= 1.05 ? 'Zigzag 因果均衡 100%' : `朴素切分长尾倾斜 ${skew.toFixed(1)}×`}`
      );
    }
  },
  getInspector(params, selectedId) {
    const isEp = params.epMode === 'ep';
    const skew = Number(params.skew);
    const effPct = (100 / skew).toFixed(1);

    if (isEp) {
      const nodeNotes = {
        hot_straggler: {
          title: `🔥 Hot Expert 热专家长尾 · 效率暴跌至 ${effPct}%`,
          eli5: `All-to-All Combine 是全局同步屏障：哪怕 GPU 0/2/3 早就把各自专家算完了，也必须干等拥堵了 ${skew.toFixed(1)}× Token 的 GPU 1！这就是 DeepSeek-V3 必须发明「无辅助损失动态偏置均衡」与「冗余专家副本 (EPLB)」的根本原因。`
        },
        comm_fabric: {
          title: 'All-to-All Dispatch & Combine 双向全互联',
          eli5: `在 EP=4、Top-2 路由下，平均有 (4-1)/4 = 75% 的 Token 需要跨卡发送！前向做 Dispatch + Combine，反向再做两次，极度考验全二分带宽（NVLink / DeepEP RDMA）。`
        }
      };
      const active = nodeNotes[selectedId];
      return {
        badges: ['EP=4 GPUs', 'MoE All-to-All', `Skew ${skew.toFixed(1)}×`],
        title: active ? active.title : 'MoE 专家并行 (Expert Parallelism)',
        subtitle: 'Token 经 Router 动态路由 → All-to-All Dispatch → 远程 Expert FFN → Combine 归位',
        eli5: active
          ? active.eli5
          : `当大模型拥有 64~256 个专家时，单卡放不下所有专家，于是把不同专家分摊到不同 GPU。前向计算时 Token 像快递一样按 Router 门控地址经 All-to-All 派送到远程专家算完再原路寄回！`,
        kpis: [
          { k: '跨卡路由比例', v: '75.0%', s: '(EP - 1) / EP = 3/4 (EP=4)', color: '#38bdf8' },
          { k: '热专家负载倍数', v: `${skew.toFixed(1)}×`, s: skew > 1.05 ? 'GPU 1 成为全局长尾短板' : '完美均衡路由', color: skew > 1.05 ? '#f43f5e' : '#10b981' },
          { k: '集群有效算力', v: `${effPct}%`, s: `Straggler 理论上限 = 1 / Skew`, color: Number(effPct) < 65 ? '#f43f5e' : '#10b981' },
          { k: '单层通信原语', v: '2× All-to-All', s: 'Dispatch + Combine (反向再 +2 次)' }
        ],
        formula: `单卡通信量 = <code>2 · k · (EP-1)/EP · T_local · H · 2B</code> (BF16)<br/>全局步时 ∝ <code>max(Loadᵢ) = ${skew.toFixed(1)} × Avg</code> ⇒ 算力效率 = <code>1 / ${skew.toFixed(1)} = ${effPct}%</code>`,
        deepPoints: [
          `<b>DeepEP & 节点受限路由 (Node-Limited Routing)：</b>DeepSeek-V3 限制每个 Token 最多路由到 M=4 个节点，将跨机 InfiniBand All-to-All 流量压缩 4×，再由机内 NVLink 完成最终分发。`,
          `<b>双微批通信隐藏：</b>通过 DualPipe / TBO (Two-Batch Overlap)，把微批 A 的 All-to-All Dispatch/Combine 与微批 B 的 Attention/Shared-Expert GEMM 完全并行。`,
          `<b>EPLB 冗余热专家复制：</b>推理与训练中动态检测高热度专家，为其分配额外物理副本分流，把 Skew 从 2.5× 压回 ~1.05×。`
        ]
      };
    }

    // CP Ring Attention Inspector
    return {
      badges: ['CP=4 GPUs', 'Ring Attention', skew <= 1.05 ? 'Zigzag 均衡' : `因果倾斜 ${skew.toFixed(1)}×`],
      title: selectedId === 'hot_straggler' ? '因果掩码 (Causal Mask) 负载失衡与 Zigzag 解法' : '上下文并行 (Context Parallelism · Ring Attention)',
      subtitle: '128K~1M 超长上下文切分：Q 原地驻留，K/V 沿 3D 环异步接力 + FlashAttention 计算重叠',
      eli5: `把 128K 超长序列切给 4 张卡，每张卡只握有自己的 Q 块（32K）。随后 4 份 K/V 块像传菜一样沿圆环依次传给下一张卡；每张卡一边用 FlashAttention + Online Softmax 算当前 K/V，一边异步收发下一份 K/V，完美隐藏通信！`,
      kpis: [
        { k: '环形接力步数', v: 'N - 1 = 3 步', s: '每卡依次见遍全序列 K/V', color: '#10b981' },
        { k: 'KV 显存压缩', v: '1 / 4 (25%)', s: '序列长度线性扩展至 1M+', color: '#38bdf8' },
        { k: '算通重叠条件', v: 'O(S²/N²) ≥ O(S/N)', s: '序列越长，计算越容易盖住通信', color: '#6366f1' },
        { k: '因果掩码均衡度', v: `${effPct}%`, s: skew <= 1.05 ? 'Zigzag 对称切分零浪费' : '朴素顺序切分导致末卡严重过载', color: skew <= 1.05 ? '#10b981' : '#f43f5e' }
      ],
      formula: `FlashAttention 步算力 ≈ <code>4·(S/N)²·H</code> FLOPs ∥ P2P 步通信 = <code>2·(S/N)·H_kv·2B</code><br/>重叠临界序列长度: <code>S/N ≥ (H_kv/H) · (FLOPS_gpu / BW_link)</code>`,
      deepPoints: [
        `<b>为什么必须用 Zigzag Ring Attention？</b>Causal Mask 是下三角矩阵：若按顺序切分，GPU 0 只算 1/8 面积，GPU 3 却要算 7/8 面积！把序列头尾配对分给每张卡（如 GPU 0 拿块 0 和块 7），每卡三角面积严格相等，直接把 Skew 压回 1.0×！`,
        `<b>Ring Attention vs DeepSpeed Ulysses：</b>Ring Attention 用 P2P 环传 K/V（不限制注意力头数，适合 GQA/MLA 少头数）；Ulysses 用 All-to-All 在序列维与 Head 维间转置（延迟更低，但受限于 Head 数量 ≥ CP）。现代超长训练常采用 <b>USP 混合 CP</b>。`,
        `<b>Online Softmax 数学无损合并：</b>每卡维护局部最大值 m 与归一化分母 l，每收到新 K/V 分片即增量重缩放输出，最终结果与单卡全序列 Attention 数学上完全等价。`
      ]
    };
  }
};

/* ============================================================================
 * MODE 5: Collectives 3D Lab (Ring vs Tree All-Reduce / AG / RS / All-to-All)
 * ========================================================================== */
function calcCollectiveStats(op, N) {
  const M = 256; // Reference message size 256 MB per rank
  const logN = Math.round(Math.log2(N));
  const specs = {
    ring_ar: {
      name: 'Ring All-Reduce (环状全归约)',
      phases: ['Phase 1: Reduce-Scatter', 'Phase 2: All-Gather'],
      steps: 2 * (N - 1),
      latStr: `2(N-1)α = ${2 * (N - 1)}α`,
      bwFactor: (2 * (N - 1)) / N,
      bwStr: `2·(N-1)/N · M = ${((2 * (N - 1)) / N).toFixed(2)}M`,
      volMB: ((2 * (N - 1)) / N) * M,
      formula: `T_ring = <code>2(N-1)α + 2·((N-1)/N)·M/B</code><br/>当前 N=${N}, M=${M}MB ⇒ 步数 <code>${2 * (N - 1)}</code>，单卡传 <code>${(((2 * (N - 1)) / N) * M).toFixed(1)} MB</code> (带宽最优！)`
    },
    tree_ar: {
      name: 'Binary-Tree All-Reduce (二叉树全归约)',
      phases: ['Phase 1: Reduce-Up (叶→根)', 'Phase 2: Broadcast-Down (根→叶)'],
      steps: 2 * logN,
      latStr: `2·log₂(N)α = ${2 * logN}α`,
      bwFactor: 2, // Pipelined Double-Binary-Tree approaches 2M
      bwStr: `2·M (双二叉树流水)`,
      volMB: 2 * M,
      formula: `T_tree = <code>2·log₂(N)α + 2·M/B</code> (NCCL Double-Binary-Tree)<br/>当前 N=${N} ⇒ 延迟仅 <code>${2 * logN}α</code> (Ring 需 ${2 * (N - 1)}α，延迟压缩 <code>${((2 * (N - 1)) / (2 * logN)).toFixed(2)}×</code>！)`
    },
    all_gather: {
      name: 'Ring All-Gather (全收集)',
      phases: ['All-Gather 沿环扩散分片'],
      steps: N - 1,
      latStr: `(N-1)α = ${N - 1}α`,
      bwFactor: (N - 1) / N,
      bwStr: `(N-1)/N · M = ${((N - 1) / N).toFixed(2)}M`,
      volMB: ((N - 1) / N) * M,
      formula: `T_AG = <code>(N-1)α + ((N-1)/N)·M/B</code><br/>每卡从 M/${N} 扩展至完整 M：步数 <code>${N - 1}</code>，单卡传 <code>${(((N - 1) / N) * M).toFixed(1)} MB</code>`
    },
    reduce_scatter: {
      name: 'Ring Reduce-Scatter (归约散射)',
      phases: ['Reduce-Scatter 边传边累加'],
      steps: N - 1,
      latStr: `(N-1)α = ${N - 1}α`,
      bwFactor: (N - 1) / N,
      bwStr: `(N-1)/N · M = ${((N - 1) / N).toFixed(2)}M`,
      volMB: ((N - 1) / N) * M,
      formula: `T_RS = <code>(N-1)α + ((N-1)/N)·M/B</code><br/>每卡从完整 M 归约并切分为 M/${N}：步数 <code>${N - 1}</code>，单卡传 <code>${(((N - 1) / N) * M).toFixed(1)} MB</code>`
    },
    all_to_all: {
      name: 'All-to-All (个性化全互联转置)',
      phases: ['Full-Mesh 并发点对点交换'],
      steps: N - 1,
      latStr: `(N-1) 并发流 / 1 满二分步`,
      bwFactor: (N - 1) / N,
      bwStr: `(N-1)/N · M (全网二分 N·M)`,
      volMB: ((N - 1) / N) * M,
      formula: `单卡收发 = <code>((N-1)/N)·M</code> = <code>${(((N - 1) / N) * M).toFixed(1)} MB</code><br/>全网总跨链路流量 = <code>(N-1)·M</code> = <code>${((N - 1) * M).toFixed(0)} MB</code> (最考验 Clos 二分带宽！)`
    }
  };
  return specs[op] || specs.ring_ar;
}

const modeCollectives = {
  id: 'collectives',
  label: '5. 集合通信原语实验室',
  camera: [0, 9.8, 13.8],
  target: [0, 1.4, 0],
  controls: [
    {
      type: 'select',
      key: 'op',
      label: '集合通信原语 (Collective Op)',
      options: [
        { value: 'ring_ar', label: 'Ring AR' },
        { value: 'tree_ar', label: 'Tree AR' },
        { value: 'all_gather', label: 'All-Gather' },
        { value: 'reduce_scatter', label: 'Reduce-Scatter' },
        { value: 'all_to_all', label: 'All-to-All' }
      ]
    },
    {
      type: 'select',
      key: 'numGpus',
      label: '通信组规模 (N GPUs)',
      options: [
        { value: 4, label: '4 GPUs' },
        { value: 8, label: '8 GPUs' }
      ]
    }
  ],
  nodes: [
    { id: 'overview', name: '集合通信拓扑与 α-β 模型', short: '带宽最优 Ring vs 低延迟 Tree vs 满二分 All-to-All', color: '#6366f1', camera: [0, 9.8, 13.8], target: [0, 1.4, 0] },
    { id: 'ring_vs_tree', name: 'Ring vs Tree 黄金分界点', short: '小包拼延迟 α (Tree 胜)，大包拼带宽 β (Ring 胜)', color: '#38bdf8', camera: [8.5, 7.5, 10.5], target: [0, 1.6, 0] },
    { id: 'ar_decomp', name: 'All-Reduce ≡ RS + AG 分解', short: '理解 ZeRO 与 SP 零额外通信的底层钥匙', color: '#10b981', camera: [-8.5, 7.5, 10.5], target: [0, 1.4, 0] },
    { id: 'bisection', name: 'All-to-All 二分带宽瓶颈', short: '全网 O(N·M) 并发交叉流量，MoE 集群最大杀手', color: '#f59e0b', camera: [0, 13.2, 6.5], target: [0, 1.0, 0] }
  ],
  build(ctx) {
    const { THREE, rootGroup, makeBox, makeTube, makePulsePacket, addLabel, registerPickable, modeState } = ctx;
    const op = String(ctx.params.op);
    const N = Number(ctx.params.numGpus);
    const stats = calcCollectiveStats(op, N);

    const nodes = [];
    const edges = [];

    if (op === 'tree_ar') {
      // Binary Tree 3D Layout: Root at top, levels descending in Y
      // For N=4: level 0 (1), level 1 (2), level 2 (1) -> actually let's make clean binary heap tree of N nodes!
      // Heap parent of i (i >= 1) is Math.floor((i - 1) / 2)
      const levelCounts = N === 4 ? [1, 2, 1] : [1, 2, 4, 1];
      const levelY = N === 4 ? [4.4, 2.2, 0.2] : [5.2, 3.5, 1.8, 0.2];
      const posList = [];
      let idx = 0;
      for (let lv = 0; lv < levelCounts.length; lv++) {
        const cnt = levelCounts[lv];
        const span = lv === 0 ? 0 : lv === 1 ? 5.6 : lv === 2 ? 9.2 : 3.2;
        for (let k = 0; k < cnt && idx < N; k++) {
          const x = cnt === 1 ? 0 : -span / 2 + (k / (cnt - 1)) * span;
          const z = (lv % 2 === 0 ? 0.5 : -0.5) * 0.6;
          posList.push(new THREE.Vector3(x, levelY[lv], z));
          idx++;
        }
      }

      for (let i = 0; i < N; i++) {
        const pos = posList[i];
        const g = new THREE.Group();
        g.position.copy(pos);
        rootGroup.add(g);

        const base = makeGpuBase(ctx, 1.5, 1.5, i === 0 ? COLORS.amber : COLORS.indigo);
        g.add(base);

        const core = makeBox(0.92, 0.65, 0.92, i === 0 ? COLORS.amber : COLORS.blue, {
          emissive: i === 0 ? COLORS.amber : COLORS.blue,
          emissiveIntensity: 0.35,
          wireframeEdge: true
        });
        core.position.y = 0.6;
        registerPickable(core, 'ring_vs_tree');
        g.add(core);

        const lbl = addLabel([pos.x, pos.y + 1.25, pos.z], i === 0 ? 'GPU 0 (Root 根节点)' : `GPU ${i}`, i === 0 ? '#f59e0b' : '#38bdf8');
        nodes.push({ g, basePos: pos.clone(), dir: pos.clone().normalize(), core, lbl, level: Math.floor(Math.log2(i + 1)) });

        if (i > 0) {
          const parentIdx = Math.floor((i - 1) / 2);
          const pPos = posList[parentIdx].clone().add(new THREE.Vector3(0, 0.45, 0));
          const cPos = pos.clone().add(new THREE.Vector3(0, 0.65, 0));
          const mid = cPos.clone().lerp(pPos, 0.5).add(new THREE.Vector3(0, 0, 0.35));
          const { mesh, curve } = makeTube([cPos, mid, pPos], 0.055, COLORS.cyan, 0.72);
          registerPickable(mesh, 'ring_vs_tree');
          rootGroup.add(mesh);

          const pktUp = makePulsePacket(0.15, 0x10b981);
          const pktDown = makePulsePacket(0.15, 0xf59e0b);
          rootGroup.add(pktUp);
          rootGroup.add(pktDown);
          edges.push({ curve, pktUp, pktDown, childLevel: Math.floor(Math.log2(i + 1)) });
        }
      }

      addLabel([0, levelY[0] + 2.0, 0], `Binary Tree · 高度 log₂(${N}) = ${Math.round(Math.log2(N))} 跳 (绿=Reduce-Up · 橙=Broadcast-Down)`, '#f59e0b');
    } else {
      // Ring Layout (for ring_ar, all_gather, reduce_scatter) OR Full-Mesh Circle (for all_to_all)
      const radius = N === 4 ? 4.3 : 5.4;
      const posList = [];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 - Math.PI / 2;
        posList.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
      }

      for (let i = 0; i < N; i++) {
        const pos = posList[i];
        const g = new THREE.Group();
        g.position.copy(pos);
        rootGroup.add(g);

        const base = makeGpuBase(ctx, 1.55, 1.55, SHARD_PALETTE[i % SHARD_PALETTE.length]);
        g.add(base);

        // Mini data-chunk slots stacked on each GPU so user sees shards accumulate/reduce!
        const chunkMeshes = [];
        const slotH = N === 8 ? 0.22 : 0.38;
        for (let c = 0; c < N; c++) {
          const ch = makeBox(0.95, slotH * 0.82, 0.95, SHARD_PALETTE[c % SHARD_PALETTE.length], {
            emissive: SHARD_PALETTE[c % SHARD_PALETTE.length],
            emissiveIntensity: 0.32,
            wireframeEdge: true
          });
          ch.position.y = 0.3 + slotH * (c + 0.5);
          registerPickable(ch, op === 'all_to_all' ? 'bisection' : 'ar_decomp');
          g.add(ch);
          chunkMeshes.push(ch);
        }

        const topY = 0.55 + N * slotH;
        const lbl = addLabel([pos.x, topY, pos.z], `GPU ${i}`, '#e2e8f0');
        nodes.push({
          g,
          basePos: pos.clone(),
          dir: new THREE.Vector3(pos.x, 0, pos.z).normalize(),
          chunkMeshes,
          lbl,
          lblY: topY
        });
      }

      if (op === 'all_to_all') {
        // Full-mesh chords between every pair (i, j)
        for (let i = 0; i < N; i++) {
          for (let j = i + 1; j < N; j++) {
            const p0 = posList[i].clone().add(new THREE.Vector3(0, 0.8, 0));
            const p2 = posList[j].clone().add(new THREE.Vector3(0, 0.8, 0));
            const dist = p0.distanceTo(p2);
            const mid = p0.clone().lerp(p2, 0.5).add(new THREE.Vector3(0, 0.4 + dist * 0.16, 0));
            const { mesh, curve } = makeTube([p0, mid, p2], 0.024, COLORS.amber, 0.32);
            registerPickable(mesh, 'bisection');
            rootGroup.add(mesh);

            const pktA = makePulsePacket(0.11, SHARD_PALETTE[i % SHARD_PALETTE.length]);
            const pktB = makePulsePacket(0.11, SHARD_PALETTE[j % SHARD_PALETTE.length]);
            rootGroup.add(pktA);
            rootGroup.add(pktB);
            edges.push({ curve, pktA, pktB, offset: ((i * 7 + j * 13) % 17) / 17 });
          }
        }
        addLabel([0, 2.9, 0], `Full-Mesh All-to-All · ${(N * (N - 1)) / 2} 条全双向链路并发`, '#f59e0b');
      } else {
        // Ring edges GPU i -> GPU (i+1)%N
        for (let i = 0; i < N; i++) {
          const nxt = (i + 1) % N;
          const p0 = posList[i].clone().add(new THREE.Vector3(0, 1.0, 0));
          const p2 = posList[nxt].clone().add(new THREE.Vector3(0, 1.0, 0));
          const midAng = ((i + 0.5) / N) * Math.PI * 2 - Math.PI / 2;
          const mid = new THREE.Vector3(Math.cos(midAng) * (radius * 1.06), 1.35, Math.sin(midAng) * (radius * 1.06));
          const linkCol = op === 'reduce_scatter' ? COLORS.emerald : op === 'all_gather' ? COLORS.sky : COLORS.indigo;
          const { mesh, curve } = makeTube([p0, mid, p2], 0.06, linkCol, 0.8);
          registerPickable(mesh, 'ar_decomp');
          rootGroup.add(mesh);

          const pkt = makePulsePacket(0.16, SHARD_PALETTE[i % SHARD_PALETTE.length]);
          rootGroup.add(pkt);
          edges.push({ curve, pkt, src: i });
        }
        const ringTitle = op === 'ring_ar'
          ? `Ring All-Reduce · 2(${N}-1) = ${2 * (N - 1)} 步 (先 RS 再 AG)`
          : op === 'all_gather'
          ? `Ring All-Gather · ${N - 1} 步收集全量分片`
          : `Ring Reduce-Scatter · ${N - 1} 步归约并切分`;
        addLabel([0, 2.55, 0], ringTitle, '#38bdf8');
      }
    }

    modeState.op = op;
    modeState.N = N;
    modeState.stats = stats;
    modeState.nodes = nodes;
    modeState.edges = edges;
  },
  update(ctx, t) {
    const { explode, modeState, setTelemetry } = ctx;
    const { op, N, stats, nodes = [], edges = [] } = modeState;
    if (!stats) return;

    // Explode nodes radially
    for (const nd of nodes) {
      const nx = nd.basePos.x + nd.dir.x * explode * 1.2;
      const ny = nd.basePos.y + (op === 'tree_ar' ? explode * (nd.level || 0) * 0.45 : 0);
      const nz = nd.basePos.z + nd.dir.z * explode * 1.2;
      nd.g.position.set(nx, ny, nz);
      if (nd.lbl) {
        nd.lbl.pos.set(nx, ny + (nd.lblY || 1.25), nz);
      }
    }

    if (op === 'tree_ar') {
      // Phase 1 (0..0.5): Reduce-Up (leaves -> root), Phase 2 (0.5..1): Broadcast-Down (root -> leaves)
      const cycle = (t * 0.25) % 1;
      const isUp = cycle < 0.5;
      const phaseU = isUp ? cycle * 2 : (cycle - 0.5) * 2;

      for (const e of edges) {
        if (isUp) {
          e.pktUp.visible = true;
          e.pktDown.visible = false;
          e.curve.getPointAt(phaseU, e.pktUp.position);
        } else {
          e.pktUp.visible = false;
          e.pktDown.visible = true;
          e.curve.getPointAt(1 - phaseU, e.pktDown.position);
        }
      }
      setTelemetry(
        `Tree All-Reduce (N=${N}) · ${isUp ? 'Phase 1: Reduce-Up (叶→根归约)' : 'Phase 2: Broadcast-Down (根→叶广播)'} · 延迟 ${stats.latStr}`
      );
    } else if (op === 'all_to_all') {
      for (const e of edges) {
        const u1 = (e.offset + t * 0.42) % 1;
        const u2 = 1 - u1;
        e.curve.getPointAt(u1, e.pktA.position);
        e.curve.getPointAt(u2, e.pktB.position);
      }
      setTelemetry(`All-to-All Full-Mesh (N=${N}) · 全双工并发转置 · 单卡 ${stats.volMB.toFixed(0)} MB · 全网 ${((N - 1) * 256).toFixed(0)} MB`);
    } else {
      // Step-by-step Ring simulation (RS / AG / Ring AR)
      const totalSteps = stats.steps;
      const stepFloat = (t * 0.65) % totalSteps;
      const stepIdx = Math.floor(stepFloat);
      const frac = stepFloat - stepIdx;

      const isRingAr = op === 'ring_ar';
      const inRS = op === 'reduce_scatter' || (isRingAr && stepIdx < N - 1);
      const localStep = isRingAr && !inRS ? stepIdx - (N - 1) : stepIdx;

      for (const e of edges) {
        e.curve.getPointAt(frac, e.pkt.position);
        e.pkt.material.color.setHex(inRS ? 0x10b981 : 0x38bdf8);
      }

      // Dynamically highlight GPU chunk slots to show exact RS / AG state!
      for (let i = 0; i < nodes.length; i++) {
        const chunks = nodes[i].chunkMeshes || [];
        for (let c = 0; c < chunks.length; c++) {
          let active = true;
          if (op === 'all_gather') {
            // Starts with own chunk i, gains 1 neighbor chunk per step
            const dist = (i - c + N) % N;
            active = dist <= localStep;
          } else if (op === 'reduce_scatter') {
            // Starts with all N chunks, sheds/reduces until only 1 owned reduced chunk remains at end
            const dist = (i - c + N) % N;
            active = dist === 0 || dist > localStep;
          } else if (isRingAr) {
            if (inRS) {
              const dist = (i - c + N) % N;
              active = dist === 0 || dist > localStep;
            } else {
              const dist = (i - c + N) % N;
              active = dist <= localStep + 1;
            }
          }
          chunks[c].material.transparent = !active;
          chunks[c].material.opacity = active ? 1.0 : 0.14;
          chunks[c].material.emissiveIntensity = active ? 0.38 : 0.04;
        }
      }

      const phaseLbl = inRS
        ? `Phase ${isRingAr ? '1' : ''}: Reduce-Scatter Step ${localStep + 1}/${N - 1}`
        : `Phase ${isRingAr ? '2' : ''}: All-Gather Step ${localStep + 1}/${N - 1}`;
      setTelemetry(`${stats.name} (N=${N}) · ${phaseLbl} · 流量 ${stats.bwStr}`);
    }
  },
  getInspector(params, selectedId) {
    const op = String(params.op);
    const N = Number(params.numGpus);
    const s = calcCollectiveStats(op, N);

    const nodeNotes = {
      ring_vs_tree: {
        title: 'Ring vs Tree：什么时候选环，什么时候选树？',
        eli5: `Ring 的单卡流量固定趋近 2M（与卡数 N 无关），是大张量（梯度/激活）的带宽王者；但延迟 2(N-1)α 随卡数线性暴涨。在万卡集群做小消息同步时，Tree 的 2·log₂(N)α 延迟能快上百倍！NCCL 会在运行时按消息大小自动切换。`
      },
      ar_decomp: {
        title: '黄金恒等式：All-Reduce ≡ Reduce-Scatter + All-Gather',
        eli5: `仔细看 3D 环上的分片亮暗变化：Ring All-Reduce 前一半把每张卡归约成 1/N 精简块（Reduce-Scatter），后一半再把精简块广播补齐（All-Gather）。ZeRO-2/3 与 Megatron SP 都是直接利用这两半原语实现显存瘦身！`
      },
      bisection: {
        title: 'All-to-All：全网二分带宽的终极压力测试',
        eli5: `不同于 Ring 只和左右邻居通信，All-to-All 让每张卡同时向其他 N-1 张卡发不同数据，全网总流量随卡数 O(N·M) 增长。如果集群交换机存在高收敛比（Oversubscription），All-to-All 会瞬间触发拥塞风暴。`
      }
    };
    const active = nodeNotes[selectedId];

    return {
      badges: [`N=${N} GPUs`, `Steps: ${s.steps}`, `M=256 MB`],
      title: active ? active.title : s.name,
      subtitle: 'α-β 集合通信解析模型（α = 单跳启动延迟，β = 1/链路带宽）',
      eli5: active
        ? active.eli5
        : op === 'ring_ar'
        ? `Ring All-Reduce 把数据切成 ${N} 份沿圆环流水接力：前 ${N - 1} 步边传边加（Reduce-Scatter），后 ${N - 1} 步收集完整结果（All-Gather）。单卡总传输量 2(N-1)/N·M，达到了理论带宽极限！`
        : op === 'tree_ar'
        ? `Binary Tree All-Reduce 把通信跳数从线性的 ${2 * (N - 1)} 跳猛压到对数级的 ${2 * Math.round(Math.log2(N))} 跳！NCCL 更进一步采用「双二叉树」交替充当叶子和内部节点，兼顾低延迟与满带宽。`
        : op === 'all_gather'
        ? `每张卡初始只有 1/${N} 分片（看各 GPU 柱子底部亮起的唯一颜色），经过 ${N - 1} 步环形接力，所有 GPU 均凑齐全部 ${N} 份完整张量。是 ZeRO-3 / FSDP 权重聚合与 SP 前置扩展的核心原语。`
        : op === 'reduce_scatter'
        ? `每张卡初始持有完整张量，经 ${N - 1} 步沿环累加并丢弃非己分片，最终每卡精准握有 1/${N} 的归约结果。是 ZeRO-2/3 梯度分片与 SP Row-Parallel 输出的灵魂原语。`
        : `每张卡同时向其余 ${N - 1} 张卡发送完全不同的个性化切片！它是 MoE Expert Parallelism 与 DeepSpeed Ulysses 序列并行的通信心脏，对交换机无阻塞全二分带宽要求最高。`,
      kpis: [
        { k: '延迟项 (Latency)', v: s.latStr, s: `共 ${s.steps} 逻辑通信步`, color: '#38bdf8' },
        { k: '单卡带宽流量', v: `${s.volMB.toFixed(1)} MB`, s: s.bwStr, color: '#10b981' },
        { k: 'Ring vs Tree 跳数', v: `${2 * (N - 1)} vs ${2 * Math.round(Math.log2(N))}`, s: `N=${N} 时 Tree 延迟降 ${( (2 * (N - 1)) / (2 * Math.round(Math.log2(N))) ).toFixed(1)}×`, color: '#f59e0b' },
        { k: '典型应用场景', v: op === 'all_to_all' ? 'MoE EP / Ulysses' : op === 'all_gather' ? 'ZeRO-3 / SP' : op === 'reduce_scatter' ? 'ZeRO-2 / SP' : 'DDP / TP 梯度同步' }
      ],
      formula: s.formula,
      deepPoints: [
        `<b>为什么 Ring 带宽与 N 无关？</b>当 N→∞ 时，<code>2(N-1)/N · M → 2M</code>，每张卡始终只发 2 倍数据量，不会因卡数变多而拖垮带宽；这也是大规模数据并行能线性扩展的数学基石。`,
        `<b>NVLS (NVLink SHARP 硬件在网归约)：</b>H100 / Blackwell / Rubin 的 NVSwitch 芯片内置硬件多播与加和引擎，可直接把 All-Reduce 流量从 <code>2M</code> 砍半至接近 <code>1M</code>，突破软件 Ring 极限！`,
        `<b>分层集合通信 (Hierarchical All-Reduce)：</b>跨节点万卡训练中，先在机内 NVLink 做 Reduce-Scatter → 跨机 IB 做 Ring/Tree All-Reduce → 机内再做 All-Gather，将跨机流量压降 8×。`
      ]
    };
  }
};

createInfraLab({
  labId: 'parallelism',
  accent: '#6366f1',
  kicker: 'AI INFRA LAB 01 · DISTRIBUTED PARALLELISM & COLLECTIVES',
  title: '01 · 分布式并行训练与集合通信 3D 实验室',
  initialParams: {
    dpRank: 4,
    zeroStage: 0,
    modelBillions: 14,
    tpDegree: 4,
    enableSP: 1,
    ppStages: 4,
    microBatches: 8,
    ppSchedule: '1f1b',
    epMode: 'ep',
    skew: 1.8,
    op: 'ring_ar',
    numGpus: 8
  },
  modes: [
    modeZeroDP,
    modeTpSp,
    modePpBubble,
    modeEpCp,
    modeCollectives
  ]
});
