import { createInfraLab } from './infraShell.js';

// ============================================================================
// VERIFIED HARDWARE & MATH CONSTANTS
// ============================================================================
const GPU_ARCHS = {
  h100: {
    id: 'h100',
    name: 'NVIDIA H100 SXM5 (Hopper)',
    short: 'H100 · Hopper',
    hbmType: 'HBM3',
    hbmCapGB: 80,
    hbmBW: 3.35, // TB/s
    hbmStacks: 6,
    hbmLat: 500, // cycles (450-600)
    l2MB: 50,
    l2BW: 12.0, // TB/s
    l2Lat: 200,
    smCount: 132,
    sramPerSMKB: 228,
    sramTotalMB: 30.1,
    sramBW: 30.9, // 132 SMs * 128 B/clk * 1.83 GHz ≈ 30.9 TB/s
    sramLat: 28,
    regPerSMKB: 256,
    regLat: 1,
    tcSpec: '1,979 TFLOPS FP8 / 989 TF BF16 (WGMMA)',
    fp8Tflops: 1979,
    ridgeFp8: 1979 / 3.35, // 590.7 FLOPs/Byte
    tmaNote: 'Hopper 首代 TMA (Tensor Memory Accelerator)：单线程发异步描述符，绕过寄存器直达 Shared Memory'
  },
  b200: {
    id: 'b200',
    name: 'NVIDIA B200 SXM6 (Blackwell)',
    short: 'B200 · Blackwell',
    hbmType: 'HBM3e',
    hbmCapGB: 180,
    hbmBW: 8.0, // TB/s
    hbmStacks: 8,
    hbmLat: 480, // cycles
    l2MB: 126,
    l2BW: 24.0,
    l2Lat: 200,
    smCount: 148,
    sramPerSMKB: 228,
    sramTotalMB: 33.7,
    sramBW: 35.0, // 148 SMs * 128 B/clk * ~1.85 GHz (+ 256 KiB/SM TMEM)
    sramLat: 25,
    regPerSMKB: 256,
    regLat: 1,
    tcSpec: '9,000 TFLOPS NVFP4 / 4,500 TF FP8 (UMMA + TMEM)',
    fp8Tflops: 4500,
    ridgeFp8: 4500 / 8.0, // 562.5 FLOPs/Byte
    tmaNote: 'Blackwell 二代 TMA + 256 KiB/SM 专用 Tensor Memory (TMEM) + 2-CTA 协同集群，进一步释放寄存器压力'
  },
  rubin: {
    id: 'rubin',
    name: 'NVIDIA Rubin R200 (Vera Rubin)',
    short: 'Rubin · HBM4',
    hbmType: 'HBM4',
    hbmCapGB: 288,
    hbmBW: 22.0, // TB/s
    hbmStacks: 8,
    hbmLat: 420, // cycles
    l2MB: 256,
    l2BW: 48.0,
    l2Lat: 190,
    smCount: 224,
    sramPerSMKB: 256,
    sramTotalMB: 57.3, // 224 × 256 KB (56.0 MiB)
    sramBW: 52.0, // TB/s on-chip SRAM + TMEM
    sramLat: 22,
    regPerSMKB: 256,
    regLat: 1,
    tcSpec: '35 PFLOPS 稠密 NVFP4 (50 PF 稀疏 · 6th-Gen TC)',
    fp8Tflops: 17500,
    ridgeFp8: 17500 / 22.0, // 795.5 FLOPs/Byte
    tmaNote: 'Rubin 架构 HBM4 22 TB/s + 硬件级微块反量化 TMA 流水线，原生喂饱 35 PFLOPS NVFP4 脉动阵列'
  }
};

const DTYPE_SPECS = {
  bf16: {
    id: 'bf16',
    name: 'BF16 (Brain Float 16)',
    short: '16.00 bit/elem',
    signBits: 1,
    expBits: 8,
    manBits: 7,
    rawBits: 16,
    scaleBits: 0,
    blockSize: 1,
    scaleFmt: '无共享 Scale (自带 8-bit 指数)',
    effBits: 16.0,
    bytesPerElem: 2.0,
    dynamicRange: '±3.39 × 10³⁸ (同 FP32 指数范围)',
    color: '#38bdf8',
    summary: '训练与高精度推理黄金基准：8 位指数保住动态范围，7 位尾数提供充裕精度，但每参数占 2.0000 字节。'
  },
  fp8: {
    id: 'fp8',
    name: 'FP8 (E4M3)',
    short: '8.00 bit/elem',
    signBits: 1,
    expBits: 4,
    manBits: 3,
    rawBits: 8,
    scaleBits: 0,
    blockSize: 1,
    scaleFmt: 'Per-Tensor / Per-Channel FP32 Scale (均摊≈0)',
    effBits: 8.0,
    bytesPerElem: 1.0,
    dynamicRange: '±448 (需配合缩放因子防溢出)',
    color: '#10b981',
    summary: 'Hopper/Blackwell 主力推理精度：显存减半至 1.0000 B/elem，Tensor Core 算力翻倍，几乎无损精度。'
  },
  mxfp4: {
    id: 'mxfp4',
    name: 'OCP MXFP4 (E2M1 + E8M0/32)',
    short: '4.25 bit/elem',
    signBits: 1,
    expBits: 2,
    manBits: 1,
    rawBits: 4,
    scaleBits: 8,
    blockSize: 32,
    scaleFmt: '每 32 元素共享 1 个 8-bit E8M0 (2 的整数次幂)',
    effBits: 4.25, // 4 + 8/32
    bytesPerElem: 0.53125, // 4.25 / 8
    dynamicRange: '块内 ±6 × 2^(e-127) (2^n 粗粒度阶梯)',
    color: '#a855f7',
    summary: 'OCP 开源微块量化标准：4-bit E2M1 权重 + 每 32 元素共享 8-bit E8M0 缩放因子，实际仅 4.25 bit (0.53125 B/elem)！'
  },
  nvfp4: {
    id: 'nvfp4',
    name: 'NVIDIA NVFP4 (E2M1 + E4M3/16)',
    short: '4.50 bit/elem',
    signBits: 1,
    expBits: 2,
    manBits: 1,
    rawBits: 4,
    scaleBits: 8,
    blockSize: 16,
    scaleFmt: '每 16 元素共享 8-bit E4M3 小数缩放 + 全局 FP32 Scale',
    effBits: 4.5, // 4 + 8/16
    bytesPerElem: 0.5625, // 4.5 / 8
    dynamicRange: '两级缩放：块内 E2M1 × E4M3(含3位尾数) × 全局 FP32',
    color: '#76b900',
    summary: 'Blackwell / Rubin 杀手锏：把微块缩小至 16 元素并用含小数尾数的 E4M3 替代纯 2 次幂 E8M0，仅多花 0.25 bit 却大幅消除离群值精度塌陷！'
  }
};

// ============================================================================
// SHARED 3D HELPER BUILDERS
// ============================================================================
function makeCylinder(THREE, rTop, rBot, h, segs, color, opts = {}) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, segs);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.3,
    metalness: opts.metalness ?? 0.4,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0.25,
    transparent: opts.opacity !== undefined && opts.opacity < 1,
    opacity: opts.opacity ?? 1
  });
  return new THREE.Mesh(geo, mat);
}

function makeWireBox(THREE, w, h, d, color, opacity = 0.55) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const edges = new THREE.EdgesGeometry(geo);
  return new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
}

function makeRing(THREE, innerR, outerR, color, opacity = 0.7) {
  const geo = new THREE.RingGeometry(innerR, outerR, 48);
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

// ============================================================================
// MODE 1: GPU MEMORY HIERARCHY PYRAMID + TMA ASYNC PIPELINE
// ============================================================================
function buildMemPyramid(ctx) {
  const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
  const arch = GPU_ARCHS[params.gpuArch] || GPU_ARCHS.h100;
  const tmaOn = Number(params.enableTma) === 1;

  const tiers = [];
  const packets = [];
  const tmaPackets = [];

  // --- Tier 0: HBM Base + Interposer + HBM Stacks ---
  const hbmGroup = new THREE.Group();
  const baseY = 0.35;
  hbmGroup.position.y = baseY;

  const interposer = makeBox(11.4, 0.32, 8.6, 0x16243d, {
    roughness: 0.4,
    metalness: 0.65,
    wireframeEdge: true,
    edgeColor: 0x38bdf8
  });
  hbmGroup.add(interposer);

  // Silicon substrate center pad
  const substrate = makeBox(6.8, 0.38, 6.2, 0x0f1c30, { roughness: 0.35, metalness: 0.55 });
  substrate.position.y = 0.04;
  hbmGroup.add(substrate);

  // HBM3 / HBM3e / HBM4 Vertical Die Stacks flanking Left & Right
  const perSide = arch.hbmStacks / 2;
  const hbmColor = arch.id === 'rubin' ? 0x22d3ee : arch.id === 'b200' ? 0x38bdf8 : 0x0ea5e9;
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < perSide; i++) {
      const z = (i - (perSide - 1) / 2) * 1.95;
      const x = side * 4.55;
      const stackH = arch.id === 'rubin' ? 1.45 : arch.id === 'b200' ? 1.25 : 1.05;
      // 4 stacked DRAM dies per tower
      const layers = 4;
      for (let l = 0; l < layers; l++) {
        const die = makeBox(1.55, stackH / layers - 0.04, 1.45, hbmColor, {
          emissive: hbmColor,
          emissiveIntensity: 0.22 + l * 0.06,
          roughness: 0.25,
          metalness: 0.55,
          wireframeEdge: true,
          edgeColor: 0x7dd3fc
        });
        die.position.set(x, 0.22 + (l + 0.5) * (stackH / layers), z);
        hbmGroup.add(die);
      }
    }
  }
  registerPickable(hbmGroup, 'hbm');
  rootGroup.add(hbmGroup);
  const hbmLbl = addLabel(
    [5.6, baseY + 1.25, 0],
    `${arch.hbmType} · ${arch.hbmCapGB} GB · ${arch.hbmBW} TB/s (~${arch.hbmLat} cyc)`,
    '#38bdf8'
  );
  tiers.push({ group: hbmGroup, baseY, explodeScale: 0.0, label: hbmLbl, lblOffset: 1.25 });

  // --- Tier 1: L2 Cache Slab ---
  const l2Group = new THREE.Group();
  const l2Y = 1.95;
  l2Group.position.y = l2Y;
  const l2Slab = makeBox(7.2, 0.48, 6.0, 0x1e3a8a, {
    emissive: 0x2563eb,
    emissiveIntensity: 0.28,
    roughness: 0.3,
    metalness: 0.5,
    wireframeEdge: true,
    edgeColor: 0x60a5fa
  });
  l2Group.add(l2Slab);
  // L2 cache partition tiles on top
  for (let ix = -2; ix <= 2; ix++) {
    for (let iz = -1; iz <= 1; iz++) {
      const slice = makeBox(1.18, 0.14, 1.55, 0x3b82f6, {
        emissive: 0x2563eb,
        emissiveIntensity: 0.35,
        roughness: 0.25
      });
      slice.position.set(ix * 1.32, 0.3, iz * 1.78);
      l2Group.add(slice);
    }
  }
  registerPickable(l2Group, 'l2');
  rootGroup.add(l2Group);
  const l2Lbl = addLabel(
    [4.4, l2Y + 0.55, 0],
    `L2 Cache · ${arch.l2MB} MB · ~${arch.l2BW} TB/s (~${arch.l2Lat} cyc)`,
    '#60a5fa'
  );
  tiers.push({ group: l2Group, baseY: l2Y, explodeScale: 1.0, label: l2Lbl, lblOffset: 0.55 });

  // --- Tier 2: SM Shared Memory / On-Chip SRAM ---
  const sramGroup = new THREE.Group();
  const sramY = 3.55;
  sramGroup.position.y = sramY;
  const sramDeck = makeBox(5.2, 0.42, 4.4, 0x064e3b, {
    emissive: 0x10b981,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.45,
    wireframeEdge: true,
    edgeColor: 0x34d399
  });
  sramGroup.add(sramDeck);
  // 32-Bank SRAM cubes (4x8 bank array)
  const sramBanks = [];
  for (let ix = 0; ix < 8; ix++) {
    for (let iz = 0; iz < 4; iz++) {
      const bank = makeBox(0.46, 0.26, 0.78, 0x10b981, {
        emissive: 0x76b900,
        emissiveIntensity: 0.42,
        roughness: 0.2
      });
      bank.position.set((ix - 3.5) * 0.58, 0.34, (iz - 1.5) * 0.94);
      sramGroup.add(bank);
      sramBanks.push(bank);
    }
  }
  registerPickable(sramGroup, 'sram');
  rootGroup.add(sramGroup);
  const sramRatio = (arch.sramBW / arch.hbmBW).toFixed(1);
  const sramLbl = addLabel(
    [3.5, sramY + 0.6, 0],
    `SM SRAM (32-Bank) · ${arch.sramPerSMKB} KB/SM · ~${arch.sramBW} TB/s (${sramRatio}× HBM · ~${arch.sramLat} cyc)`,
    '#10b981'
  );
  tiers.push({ group: sramGroup, baseY: sramY, explodeScale: 2.1, label: sramLbl, lblOffset: 0.6 });

  // --- Tier 3: Register File (256 KB/SM) ---
  const regGroup = new THREE.Group();
  const regY = 5.0;
  regGroup.position.y = regY;
  const regBase = makeBox(3.5, 0.36, 3.0, 0x78350f, {
    emissive: 0xf59e0b,
    emissiveIntensity: tmaOn ? 0.22 : 0.58,
    roughness: 0.25,
    metalness: 0.5,
    wireframeEdge: true,
    edgeColor: 0xfbbf24
  });
  regGroup.add(regBase);
  const regBlocks = [];
  for (let ix = -2; ix <= 2; ix++) {
    for (let iz = -1; iz <= 1; iz++) {
      const rb = makeBox(0.5, 0.22, 0.68, 0xf59e0b, {
        emissive: tmaOn ? 0xf59e0b : 0xf43f5e,
        emissiveIntensity: tmaOn ? 0.35 : 0.72,
        roughness: 0.2
      });
      rb.position.set(ix * 0.62, 0.28, iz * 0.85);
      regGroup.add(rb);
      regBlocks.push(rb);
    }
  }
  registerPickable(regGroup, 'registers');
  rootGroup.add(regGroup);
  const regLbl = addLabel(
    [2.7, regY + 0.5, 0],
    `Register File · ${arch.regPerSMKB} KB/SM · ~${arch.regLat} cyc ${tmaOn ? '(空闲专供计算)' : '(⚠️ LDG/STS 拥堵!)'}`,
    tmaOn ? '#f59e0b' : '#f43f5e'
  );
  tiers.push({ group: regGroup, baseY: regY, explodeScale: 3.1, label: regLbl, lblOffset: 0.5 });

  // --- Tier 4 (Apex): Tensor Core Systolic Array ---
  const tcGroup = new THREE.Group();
  const tcY = 6.45;
  tcGroup.position.y = tcY;
  const tcHalo = makeRing(THREE, 1.45, 1.72, 0x76b900, 0.65);
  tcHalo.position.y = -0.15;
  tcGroup.add(tcHalo);

  const tcCells = [];
  for (let ix = 0; ix < 4; ix++) {
    for (let iz = 0; iz < 4; iz++) {
      for (let iy = 0; iy < 2; iy++) {
        const cell = makeBox(0.36, 0.36, 0.36, 0x76b900, {
          emissive: 0x76b900,
          emissiveIntensity: 0.65,
          roughness: 0.15,
          metalness: 0.4,
          wireframeEdge: true,
          edgeColor: 0xd9f99d
        });
        cell.position.set((ix - 1.5) * 0.46, iy * 0.46 + 0.2, (iz - 1.5) * 0.46);
        tcGroup.add(cell);
        tcCells.push({ mesh: cell, phase: ix * 0.5 + iz * 0.5 + iy * 1.1 });
      }
    }
  }
  registerPickable(tcGroup, 'tensor_core');
  rootGroup.add(tcGroup);
  const tcLbl = addLabel(
    [0, tcY + 1.35, 0],
    `⚡ Tensor Core 脉动阵列 · ${arch.tcSpec}`,
    '#76b900'
  );
  tiers.push({ group: tcGroup, baseY: tcY, explodeScale: 4.2, label: tcLbl, lblOffset: 1.35 });

  // --- Hardware TMA Async Engine Units (flanking L2 <-> SRAM) ---
  const tmaGroup = new THREE.Group();
  const tmaEngines = [];
  for (const side of [-1, 1]) {
    const unit = makeBox(0.85, 1.15, 1.5, tmaOn ? 0x06b6d4 : 0x334155, {
      emissive: tmaOn ? 0x22d3ee : 0x000000,
      emissiveIntensity: tmaOn ? 0.65 : 0.0,
      roughness: 0.22,
      metalness: 0.55,
      wireframeEdge: true,
      edgeColor: tmaOn ? 0x67e8f9 : 0x64748b
    });
    unit.position.set(side * 3.8, 2.85, 0);
    tmaGroup.add(unit);
    tmaEngines.push(unit);
  }
  registerPickable(tmaGroup, 'tma');
  rootGroup.add(tmaGroup);
  const tmaLbl = addLabel(
    [-4.6, 3.1, 0],
    tmaOn ? '🚀 TMA 硬件引擎 (ON · HBM→SRAM 异步直通)' : '💤 TMA 引擎 (OFF · 同步经寄存器搬运)',
    tmaOn ? '#22d3ee' : '#94a3b8'
  );
  tiers.push({ group: tmaGroup, baseY: 0, explodeScale: 1.55, label: tmaLbl, lblOffset: 3.1 });

  // --- Animated Data Conduits (Standard Warp Path vs TMA Async Bypass) ---
  const pipeGroup = new THREE.Group();
  rootGroup.add(pipeGroup);

  if (tmaOn) {
    // 4 high-speed TMA async bypass tubes: HBM -> L2 -> TMA Engine -> SRAM -> Tensor Core
    for (const side of [-1, 1]) {
      for (const zOff of [-1.2, 1.2]) {
        const { mesh, curve } = makeTube(
          [
            [side * 4.4, baseY + 1.0, zOff],
            [side * 3.85, l2Y + 0.3, zOff * 0.8],
            [side * 3.7, 2.85, zOff * 0.45],
            [side * 2.4, sramY + 0.35, zOff * 0.55]
          ],
          0.075,
          0x22d3ee,
          0.85
        );
        pipeGroup.add(mesh);
        for (let k = 0; k < 3; k++) {
          const p = makePulsePacket(0.14, 0x67e8f9);
          pipeGroup.add(p);
          tmaPackets.push({ mesh: p, curve, offset: k / 3 + (side > 0 ? 0.17 : 0), speed: 0.72 });
        }

        // SRAM -> Tensor Core WGMMA direct feed (Green)
        const { mesh: wMesh, curve: wCurve } = makeTube(
          [
            [side * 1.4, sramY + 0.45, zOff * 0.45],
            [side * 1.1, regY + 0.2, zOff * 0.3],
            [side * 0.65, tcY + 0.25, zOff * 0.25]
          ],
          0.065,
          0x76b900,
          0.85
        );
        pipeGroup.add(wMesh);
        for (let k = 0; k < 2; k++) {
          const p = makePulsePacket(0.12, 0xbef264);
          pipeGroup.add(p);
          tmaPackets.push({ mesh: p, curve: wCurve, offset: k / 2, speed: 0.95 });
        }
      }
    }
  } else {
    // Synchronous LDG/STS bottleneck path: HBM -> L2 -> Register File (detour!) -> SRAM -> Register -> Tensor Core
    for (const side of [-1, 1]) {
      for (const zOff of [-1.1, 1.1]) {
        const { mesh, curve } = makeTube(
          [
            [side * 4.4, baseY + 1.0, zOff],
            [side * 3.1, l2Y + 0.35, zOff * 0.85],
            [side * 1.65, regY + 0.32, zOff * 0.55], // LDG forces detour up into Register File!
            [side * 2.1, sramY + 0.4, zOff * 0.5],   // STS writes back down to SRAM!
            [side * 0.7, tcY + 0.25, zOff * 0.2]
          ],
          0.065,
          0xf43f5e,
          0.78
        );
        pipeGroup.add(mesh);
        for (let k = 0; k < 3; k++) {
          const p = makePulsePacket(0.13, 0xfb7185);
          pipeGroup.add(p);
          packets.push({ mesh: p, curve, offset: k / 3 + (side > 0 ? 0.12 : 0), speed: 0.36 });
        }
      }
    }
  }

  ctx.modeState.tiers = tiers;
  ctx.modeState.tcCells = tcCells;
  ctx.modeState.tcHalo = tcHalo;
  ctx.modeState.sramBanks = sramBanks;
  ctx.modeState.regBlocks = regBlocks;
  ctx.modeState.tmaEngines = tmaEngines;
  ctx.modeState.packets = packets;
  ctx.modeState.tmaPackets = tmaPackets;
  ctx.modeState.pipeGroup = pipeGroup;
  ctx.modeState.tmaOn = tmaOn;

  ctx.setTelemetry(
    `${arch.short} | ${arch.hbmType} ${arch.hbmBW} TB/s → SRAM ${arch.sramBW} TB/s (${sramRatio}×) | TMA: ${tmaOn ? 'ASYNC BYPASS ON' : 'OFF (REG DETOUR)'}`
  );
}

function updateMemPyramid(ctx, t) {
  const { tiers, tcCells, tcHalo, tmaEngines, packets, tmaPackets, pipeGroup, tmaOn } = ctx.modeState;
  if (!tiers) return;
  const ex = ctx.explode;

  for (const tier of tiers) {
    const targetY = tier.baseY + tier.explodeScale * ex * 1.15;
    tier.group.position.y = targetY;
    if (tier.label) {
      tier.label.pos.y = targetY + tier.lblOffset;
    }
  }
  if (pipeGroup) {
    // Keep tubes scaled smoothly with vertical explode
    pipeGroup.scale.y = 1 + ex * 0.62;
  }

  if (tcHalo) tcHalo.rotation.z = t * 0.7;
  if (tcCells) {
    for (const c of tcCells) {
      const pulse = 0.45 + 0.45 * Math.sin(t * (tmaOn ? 6.0 : 2.6) + c.phase);
      c.mesh.material.emissiveIntensity = pulse;
      c.mesh.scale.setScalar(0.92 + pulse * 0.14);
    }
  }
  if (tmaEngines && tmaOn) {
    for (const u of tmaEngines) {
      u.material.emissiveIntensity = 0.45 + 0.35 * Math.sin(t * 5.0);
    }
  }
  const activePackets = tmaOn ? tmaPackets : packets;
  for (const p of activePackets) {
    const u = (t * p.speed + p.offset) % 1;
    p.curve.getPointAt(u, p.mesh.position);
  }
}

function getMemPyramidInspector(params, selectedId) {
  const arch = GPU_ARCHS[params.gpuArch] || GPU_ARCHS.h100;
  const tmaOn = Number(params.enableTma) === 1;
  const sramRatio = (arch.sramBW / arch.hbmBW).toFixed(1);
  const latRatio = Math.round(arch.hbmLat / arch.regLat);

  const nodeNotes = {
    hbm: {
      title: `${arch.hbmType} 显存底座 · ${arch.hbmCapGB} GB @ ${arch.hbmBW} TB/s`,
      eli5: `HBM 是 GPU 的“大型物流仓库”：容量高达 ${arch.hbmCapGB} GB，但距离计算核心最远，取一次数据要等 ~${arch.hbmLat} 个时钟周期，是所有内存受限（Memory-Bound）算子的头号瓶颈！`
    },
    l2: {
      title: `L2 Unified Cache · ${arch.l2MB} MB 芯片级共享缓存`,
      eli5: `L2 是横跨全部 ${arch.smCount} 个 SM 的“中转分拣中心”：延迟砍半至 ~${arch.l2Lat} 周期，常用于缓存高频复用的 KV Block、权重分片和跨 CTA 共享激活。`
    },
    sram: {
      title: `SM Shared Memory / On-Chip SRAM · ~${arch.sramBW} TB/s`,
      eli5: `SRAM 是紧贴计算单元的“手边工作台”：虽然每个 SM 只有 ${arch.sramPerSMKB} KB，但全芯片聚合带宽高达 ~${arch.sramBW} TB/s（比 ${arch.hbmType} 快 ${sramRatio}×），延迟仅 ~${arch.sramLat} 周期！FlashAttention 的本质就是把反复读写留在 SRAM。`
    },
    registers: {
      title: `Register File 寄存器文件 · ${arch.regPerSMKB} KB/SM (~1 Cycle)`,
      eli5: `寄存器是“厨师双手中正拿着的勺子”：1 周期零等待访问！若关闭 TMA，搬运线程必须用寄存器暂存地址和数据（LDG→Reg→STS），挤占宝贵的寄存器配额导致 SM Occupancy 暴跌。`
    },
    tensor_core: {
      title: `Tensor Core 脉动阵列 · ${arch.tcSpec}`,
      eli5: `GPU 顶端的“超级矩阵引擎”：每周期吞吐数千次 FMA 乘加。它的 FP8 算术强度拐点（Ridge Point）高达 ${arch.ridgeFp8.toFixed(0)} FLOPs/Byte——喂不饱就会干等显存！`
    },
    tma: {
      title: `TMA (Tensor Memory Accelerator) 异步硬件 DMA`,
      eli5: tmaOn
        ? `当前已开启 TMA！只需 Warp 中 1 个线程发一条 cp.async.bulk.tensor 指令，专用硬件引擎便在后台直接把多维张量块从 HBM 搬进 SRAM，完全绕过寄存器，与 Tensor Core 计算完美重叠！`
        : `当前已关闭 TMA：退化为 Ampere 时代同步搬运（HBM → L2 → Register → SRAM），可见红色数据包被迫绕道寄存器层，造成寄存器压力激增与 Warp 停顿。`
    }
  };

  const picked = nodeNotes[selectedId] || nodeNotes.hbm;

  return {
    badges: [arch.short, arch.hbmType, tmaOn ? 'TMA ASYNC ON' : 'TMA OFF'],
    title: picked.title,
    subtitle: `${arch.name} 五级存储金字塔延迟、带宽剪刀差与异步数据流实时仿真`,
    eli5: picked.eli5,
    kpis: [
      { k: `${arch.hbmType} 显存带宽 / 延迟`, v: `${arch.hbmBW} TB/s`, s: `延迟 ~${arch.hbmLat} cycles (${arch.hbmCapGB} GB)`, color: '#38bdf8' },
      { k: 'On-Chip SRAM 聚合带宽', v: `~${arch.sramBW} TB/s`, s: `比 HBM 快 ${sramRatio}× · 延迟 ~${arch.sramLat} cyc`, color: '#10b981' },
      { k: '寄存器延迟 / 算力拐点', v: `~${arch.regLat} cyc`, s: `比 HBM 快 ${latRatio}× · FP8 Ridge ${arch.ridgeFp8.toFixed(0)} F/B`, color: '#f59e0b' },
      { k: 'TMA 流水线有效利用率', v: tmaOn ? '92% (异步重叠)' : '58% (寄存器阻塞)', s: tmaOn ? '0 寄存器搬运开销 · mbarrier 同步' : 'LDG/STS 消耗 Warp 发射与寄存器', color: tmaOn ? '#76b900' : '#f43f5e' }
    ],
    formula: `<code>带宽剪刀差</code>: BW(SRAM) / BW(${arch.hbmType}) = ${arch.sramBW} / ${arch.hbmBW} = <code>${sramRatio}×</code><br/>
<code>延迟鸿沟</code>: HBM (~${arch.hbmLat} cyc) → L2 (~${arch.l2Lat} cyc) → SRAM (~${arch.sramLat} cyc) → Reg (<code>~1 cyc</code>)<br/>
<code>Roofline 拐点 (FP8)</code>: AI* = ${arch.fp8Tflops} TF / ${arch.hbmBW} TB/s = <code>${arch.ridgeFp8.toFixed(1)} FLOPs/Byte</code><br/>
<code>TMA 异步通路</code>: ${tmaOn ? 'HBM → L2 → [TMA DMA] → SRAM → WGMMA (绕过 Register File!)' : 'HBM → L2 → [LDG→Reg→STS] → SRAM → MMA (受限于寄存器吞吐)'}`,
    deepPoints: [
      `<b>存储墙真相：</b>即使从 H100 (3.35 TB/s) 进化到 Rubin HBM4 (22.0 TB/s)，Tensor Core 算力增速依然远超 HBM 带宽，FP8/FP4 算术强度拐点反而从 591 攀升至 795+ FLOPs/Byte。`,
      `<b>32-Bank SRAM 冲突：</b>SM 共享内存由 32 个 4-Byte 宽度的 Bank 组成；若同一 Warp 的多个线程同时访问同一 Bank 的不同地址就会触发 Bank Conflict，必须配合 Swizzle 内存排布（如 TMA 128B Swizzle）消除冲突。`,
      `<b>${arch.tmaNote}</b>`
    ]
  };
}

// ============================================================================
// MODE 2: FLASHATTENTION-1/2/3/4 3D ANIMATION
// ============================================================================
function computeFlashMetrics(attnAlgo, seqLen) {
  const H = 32; // Attention heads
  const d = 128; // Head dim
  const N = seqLen;
  const GiB = 1024 ** 3;

  // Standard Attention (BF16 = 2 B/elem)
  // S = QK^T matrix alone = H * N^2 * 2 B
  const stdScoreGiB = (H * N * N * 2) / GiB;
  // Standard HBM I/O: Read Q,K (2*H*N*d) + Write S (H*N^2) + Read S + Write P (2*H*N^2) + Read P,V (H*N^2 + H*N*d) + Write O (H*N*d)
  // = 2 B * H * (4*N*d + 4*N^2)
  const stdTrafficGiB = (2 * H * (4 * N * d + 4 * N * N)) / GiB;

  // FlashAttention O(N) HBM extra workspace: O (H*N*d*2 B) + logsumexp L (H*N*4 B FP32)
  const flashExtraGiB = (H * N * d * 2 + H * N * 4) / GiB;

  // FlashAttention-2 (BF16, B_r = 128, causal lower-triangle skip = 0.5x):
  // Non-causal raw I/O: 2 B * H * (2*N*d + 2*N^2*(d / B_r)), Causal = 2 B * H * (2*N*d + N^2*(d / B_r))
  const Br2 = 128;
  const fa2TrafficCausalGiB = (2 * H * (2 * N * d + N * N * (d / Br2))) / GiB;

  // FlashAttention-3/4 (FP8 = 1 B/elem + B_r = 256 + Warp Specialization + Causal):
  const Br3 = 256;
  const fa3TrafficCausalGiB = (1 * H * (2 * N * d + N * N * (d / Br3))) / GiB;

  const activeTraffic =
    attnAlgo === 'standard' ? stdTrafficGiB : attnAlgo === 'flash2' ? fa2TrafficCausalGiB : fa3TrafficCausalGiB;
  const activeScoreMem = attnAlgo === 'standard' ? stdScoreGiB : 0;
  const activeMem = attnAlgo === 'standard' ? stdScoreGiB : flashExtraGiB;
  const ioReduction = stdTrafficGiB / activeTraffic;
  const mfuPct = attnAlgo === 'standard' ? 18 : attnAlgo === 'flash2' ? 56 : 82;

  return {
    H,
    d,
    N,
    stdScoreGiB,
    stdTrafficGiB,
    flashExtraGiB,
    fa2TrafficCausalGiB,
    fa3TrafficCausalGiB,
    activeTraffic,
    activeScoreMem,
    activeMem,
    ioReduction,
    mfuPct
  };
}

function buildFlashAttn(ctx) {
  const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
  const algo = params.attnAlgo || 'flash2';
  const seqLen = Number(params.seqLen) || 32768;
  const m = computeFlashMetrics(algo, seqLen);

  // --- Bottom Slab: HBM Global Memory Pool (holds Q, K, V, O) ---
  const hbmGroup = new THREE.Group();
  const hbmBase = makeBox(12.2, 0.55, 7.6, 0x0f1e38, {
    roughness: 0.4,
    metalness: 0.6,
    wireframeEdge: true,
    edgeColor: 0x38bdf8
  });
  hbmGroup.add(hbmBase);

  // Q, K, V, O tensor strips inside HBM
  const tensorMeta = [
    { name: 'Q', x: -4.6, color: 0x38bdf8 },
    { name: 'K', x: -2.9, color: 0x818cf8 },
    { name: 'V', x: -1.2, color: 0xa855f7 },
    { name: 'O', x: 4.5, color: 0x10b981 }
  ];
  for (const tm of tensorMeta) {
    const strip = makeBox(1.15, 0.42, 5.4, tm.color, {
      emissive: tm.color,
      emissiveIntensity: 0.3,
      roughness: 0.25,
      wireframeEdge: true,
      edgeColor: tm.color
    });
    strip.position.set(tm.x, 0.48, 0);
    hbmGroup.add(strip);
    addLabel([tm.x, 1.0, 2.9], `${tm.name} [N×d]`, `#${tm.color.toString(16).padStart(6, '0')}`);
  }
  registerPickable(hbmGroup, 'hbm_pool');
  rootGroup.add(hbmGroup);
  addLabel([-4.9, 0.6, -3.5], 'HBM Global Memory (低带宽 · 大容量)', '#38bdf8');

  // --- Center HBM Area: N x N Score Matrix (Real red monolith in Standard vs Ghost in Flash) ---
  const scoreGroup = new THREE.Group();
  const scaleFactor = Math.min(1.0, Math.max(0.35, Math.log2(seqLen / 1024) / 6)); // 2K->0.35, 64K->1.0
  const matW = 3.2 * (0.65 + 0.35 * scaleFactor);
  const matH = algo === 'standard' ? 1.1 + scaleFactor * 2.6 : 0.35;

  let scoreBlocks = [];
  if (algo === 'standard') {
    // Huge glowing crimson N x N S=QK^T & P=softmax(S) matrix physically crushing HBM!
    const gridN = 6;
    const cellW = matW / gridN;
    for (let r = 0; r < gridN; r++) {
      for (let c = 0; c < gridN; c++) {
        const blk = makeBox(cellW - 0.04, matH, cellW - 0.04, 0xe11d48, {
          emissive: 0xf43f5e,
          emissiveIntensity: 0.55,
          roughness: 0.22,
          opacity: 0.88
        });
        blk.position.set(
          1.5 + (c - (gridN - 1) / 2) * cellW,
          0.35 + matH / 2,
          (r - (gridN - 1) / 2) * cellW
        );
        scoreGroup.add(blk);
        scoreBlocks.push({ mesh: blk, phase: r * 0.4 + c * 0.4 });
      }
    }
    addLabel(
      [1.5, matH + 1.1, 0],
      `🚨 N×N 矩阵 S/P 落盘 HBM! (${m.stdScoreGiB.toFixed(1)} GiB · O(N²) 显存墙)`,
      '#f43f5e'
    );
  } else {
    // Wireframe ghost showing N x N is NEVER materialized in HBM!
    const ghost = makeWireBox(THREE, 3.0, 0.25, 3.0, 0x10b981, 0.35);
    ghost.position.set(1.5, 0.42, 0);
    scoreGroup.add(ghost);
    addLabel([1.5, 0.95, 0], '✅ N×N 矩阵永不落盘 HBM (0.00 GiB)', '#10b981');
  }
  registerPickable(scoreGroup, 'score_matrix');
  rootGroup.add(scoreGroup);

  // --- Upper Floating Chamber: On-Chip SRAM / Compute Core ---
  const sramGroup = new THREE.Group();
  const sramBaseY = 4.4;
  sramGroup.position.y = sramBaseY;

  const chamberColor = algo === 'standard' ? 0x475569 : 0x065f46;
  const chamberEdge = algo === 'standard' ? 0xf43f5e : 0x76b900;
  const sramDeck = makeBox(8.4, 0.4, 4.4, chamberColor, {
    emissive: algo === 'standard' ? 0x881337 : 0x10b981,
    emissiveIntensity: algo === 'standard' ? 0.22 : 0.4,
    roughness: 0.25,
    metalness: 0.45,
    wireframeEdge: true,
    edgeColor: chamberEdge
  });
  sramGroup.add(sramDeck);

  // 3 Functional Stages inside SM SRAM: QK^T -> Online Softmax -> PV
  const qktBox = makeBox(1.8, 0.72, 2.2, 0x0ea5e9, {
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    wireframeEdge: true,
    edgeColor: 0x7dd3fc
  });
  qktBox.position.set(-2.6, 0.62, 0);
  sramGroup.add(qktBox);

  // Online Softmax Unit with animated running max m_i & l_i bars
  const softmaxGroup = new THREE.Group();
  softmaxGroup.position.set(0, 0.62, 0);
  const smCore = makeBox(2.0, 0.72, 2.2, 0xd97706, {
    emissive: 0xf59e0b,
    emissiveIntensity: algo === 'standard' ? 0.25 : 0.58,
    wireframeEdge: true,
    edgeColor: 0xfcd34d
  });
  softmaxGroup.add(smCore);
  const rescaleBars = [];
  for (let i = 0; i < 4; i++) {
    const bar = makeBox(0.28, 0.6, 0.28, 0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.75 });
    bar.position.set(-0.6 + i * 0.4, 0.62, 0);
    softmaxGroup.add(bar);
    rescaleBars.push(bar);
  }
  registerPickable(softmaxGroup, 'online_softmax');
  sramGroup.add(softmaxGroup);

  const pvBox = makeBox(1.8, 0.72, 2.2, 0x10b981, {
    emissive: 0x76b900,
    emissiveIntensity: 0.52,
    wireframeEdge: true,
    edgeColor: 0x86efac
  });
  pvBox.position.set(2.6, 0.62, 0);
  sramGroup.add(pvBox);

  registerPickable(sramDeck, 'sram_tile');
  registerPickable(qktBox, 'sram_tile');
  registerPickable(pvBox, 'sram_tile');
  rootGroup.add(sramGroup);

  const sramLbl = addLabel(
    [-2.6, sramBaseY + 1.45, 0],
    algo === 'standard' ? '计算单元：每步结果被迫写回 HBM' : '⚡ 片上 SRAM 分块融合：QKᵀ → Online Softmax → PV',
    algo === 'standard' ? '#fb7185' : '#76b900'
  );
  const smLbl = addLabel(
    [0, sramBaseY + 1.65, 1.3],
    algo === 'standard' ? 'Global Softmax (需读完整个 N×N)' : 'Online Softmax (动态更新 mᵢ & lᵢ 重缩放)',
    '#fbbf24'
  );

  // --- FlashAttention-3/4 Extra: Warp Specialization (Producer TMA vs Consumer WGMMA Ping-Pong) ---
  let warpGroup = null;
  let producerRing = null;
  let consumerRing = null;
  let warpLbl = null;
  if (algo === 'flash3_4') {
    warpGroup = new THREE.Group();
    warpGroup.position.set(0, sramBaseY + 2.25, -1.6);

    const prodBox = makeBox(3.4, 0.55, 1.1, 0x0891b2, {
      emissive: 0x22d3ee,
      emissiveIntensity: 0.65,
      wireframeEdge: true,
      edgeColor: 0x67e8f9
    });
    prodBox.position.set(-2.1, 0, 0);
    warpGroup.add(prodBox);
    producerRing = prodBox;

    const consBox = makeBox(3.4, 0.55, 1.1, 0x4d7c0f, {
      emissive: 0x76b900,
      emissiveIntensity: 0.72,
      wireframeEdge: true,
      edgeColor: 0xd9f99d
    });
    consBox.position.set(2.1, 0, 0);
    warpGroup.add(consBox);
    consumerRing = consBox;

    registerPickable(warpGroup, 'warp_spec');
    rootGroup.add(warpGroup);
    warpLbl = addLabel(
      [0, sramBaseY + 3.1, -1.6],
      '🔥 FA-3/4 Warp Specialization: Producer TMA 异步预取 ∥ Consumer Ping-Pong WGMMA (FP8)',
      '#22d3ee'
    );
  }

  // --- Animated Tiles / Data Flows ---
  const flowGroup = new THREE.Group();
  rootGroup.add(flowGroup);
  const animatedFlows = [];

  if (algo === 'standard') {
    // Violent red round-trips: Q,K -> QK^T -> HBM(S) -> Softmax -> HBM(P) -> PV -> HBM(O)
    const routes = [
      { pts: [[-3.7, 0.8, 0], [-3.2, 2.8, 0], [-2.6, sramBaseY + 0.4, 0]], color: 0x38bdf8, speed: 0.55 },
      { pts: [[-2.3, sramBaseY + 0.3, 0.5], [-0.4, 2.9, 0.6], [0.8, matH + 0.3, 0.4]], color: 0xf43f5e, speed: 0.75 },
      { pts: [[1.4, matH + 0.3, 0.2], [0.6, 3.0, 0.2], [0.0, sramBaseY + 0.3, 0.2]], color: 0xf43f5e, speed: 0.75 },
      { pts: [[0.3, sramBaseY + 0.3, -0.4], [1.2, 2.9, -0.5], [2.1, matH + 0.3, -0.4]], color: 0xf43f5e, speed: 0.75 },
      { pts: [[2.2, matH + 0.3, -0.7], [2.5, 3.0, -0.5], [2.6, sramBaseY + 0.3, -0.3]], color: 0xf43f5e, speed: 0.75 },
      { pts: [[2.9, sramBaseY + 0.3, 0], [3.9, 2.5, 0], [4.5, 0.85, 0]], color: 0x10b981, speed: 0.5 }
    ];
    for (const r of routes) {
      const { mesh, curve } = makeTube(r.pts, 0.075, r.color, 0.82);
      flowGroup.add(mesh);
      for (let k = 0; k < 3; k++) {
        const pkt = makePulsePacket(0.14, r.color);
        flowGroup.add(pkt);
        animatedFlows.push({ mesh: pkt, curve, offset: k / 3, speed: r.speed });
      }
    }
  } else {
    // Clean B_r x B_c tile streaming from HBM into SRAM, staying inside SRAM, single write to O!
    const tileSpeed = algo === 'flash3_4' ? 0.92 : 0.62;
    const routes = [
      // Q_i tile load
      { pts: [[-4.6, 0.85, 0], [-4.2, 2.9, 0.2], [-3.2, sramBaseY + 0.45, 0.2]], color: 0x38bdf8, speed: tileSpeed * 0.7 },
      // K_j tile stream (TMA async in FA3/4)
      { pts: [[-2.9, 0.85, -0.4], [-2.9, 2.8, -0.5], [-2.5, sramBaseY + 0.45, -0.4]], color: 0x22d3ee, speed: tileSpeed },
      // V_j tile stream
      { pts: [[-1.2, 0.85, -0.8], [0.6, 2.8, -1.0], [2.2, sramBaseY + 0.45, -0.6]], color: 0xa855f7, speed: tileSpeed },
      // Internal SRAM fuse path: QK^T -> Online Softmax -> PV (zero HBM touch!)
      { pts: [[-2.0, sramBaseY + 0.75, 0], [-0.9, sramBaseY + 0.9, 0], [0.0, sramBaseY + 0.75, 0], [1.2, sramBaseY + 0.9, 0], [2.3, sramBaseY + 0.75, 0]], color: 0x76b900, speed: tileSpeed * 1.25 },
      // Final O_i single write back to HBM
      { pts: [[3.1, sramBaseY + 0.45, 0], [4.1, 2.8, 0], [4.5, 0.85, 0]], color: 0x10b981, speed: tileSpeed * 0.65 }
    ];
    for (const r of routes) {
      const { mesh, curve } = makeTube(r.pts, 0.075, r.color, 0.85);
      flowGroup.add(mesh);
      for (let k = 0; k < 3; k++) {
        // Use small cube tiles for FlashAttention!
        const tile = makeBox(0.26, 0.18, 0.26, r.color, {
          emissive: r.color,
          emissiveIntensity: 0.75
        });
        flowGroup.add(tile);
        animatedFlows.push({ mesh: tile, curve, offset: k / 3, speed: r.speed });
      }
    }
  }

  ctx.modeState.sramGroup = sramGroup;
  ctx.modeState.sramBaseY = sramBaseY;
  ctx.modeState.sramLbl = sramLbl;
  ctx.modeState.smLbl = smLbl;
  ctx.modeState.warpGroup = warpGroup;
  ctx.modeState.warpLbl = warpLbl;
  ctx.modeState.producerRing = producerRing;
  ctx.modeState.consumerRing = consumerRing;
  ctx.modeState.scoreBlocks = scoreBlocks;
  ctx.modeState.rescaleBars = rescaleBars;
  ctx.modeState.animatedFlows = animatedFlows;
  ctx.modeState.flowGroup = flowGroup;
  ctx.modeState.algo = algo;

  ctx.setTelemetry(
    `N=${(seqLen / 1024).toFixed(0)}K, H=32, d=128 | N×N 显存: ${m.activeScoreMem.toFixed(2)} GiB | HBM I/O: ${m.activeTraffic.toFixed(1)} GiB (${m.ioReduction.toFixed(1)}× 节省) | MFU ~${m.mfuPct}%`
  );
}

function updateFlashAttn(ctx, t) {
  const {
    sramGroup,
    sramBaseY,
    sramLbl,
    smLbl,
    warpGroup,
    warpLbl,
    producerRing,
    consumerRing,
    scoreBlocks,
    rescaleBars,
    animatedFlows,
    flowGroup,
    algo
  } = ctx.modeState;
  if (!sramGroup) return;

  const ex = ctx.explode;
  const curSramY = sramBaseY + ex * 2.2;
  sramGroup.position.y = curSramY;
  if (sramLbl) sramLbl.pos.y = curSramY + 1.45;
  if (smLbl) smLbl.pos.y = curSramY + 1.65;
  if (warpGroup) {
    warpGroup.position.y = curSramY + 2.25 + ex * 0.9;
    if (warpLbl) warpLbl.pos.y = warpGroup.position.y + 0.85;
  }
  if (flowGroup) {
    flowGroup.scale.y = 1 + ex * 0.42;
  }

  // Pulse crimson N x N blocks in Standard mode
  if (scoreBlocks && scoreBlocks.length) {
    for (const b of scoreBlocks) {
      b.mesh.material.emissiveIntensity = 0.4 + 0.45 * Math.sin(t * 4.5 + b.phase);
    }
  }

  // Online Softmax live rescaling bars (m_i / l_i dynamic wave)
  if (rescaleBars) {
    for (let i = 0; i < rescaleBars.length; i++) {
      const h = 0.45 + 0.55 * Math.abs(Math.sin(t * (algo === 'flash3_4' ? 5.2 : 3.2) + i * 0.9));
      rescaleBars[i].scale.y = h;
      rescaleBars[i].position.y = 0.36 + h * 0.3;
    }
  }

  // FA-3/4 Ping-Pong alternating highlight between Producer & Consumer Warps
  if (producerRing && consumerRing) {
    const ping = 0.5 + 0.5 * Math.sin(t * 6.0);
    producerRing.material.emissiveIntensity = 0.35 + 0.6 * ping;
    consumerRing.material.emissiveIntensity = 0.35 + 0.6 * (1 - ping);
  }

  for (const f of animatedFlows || []) {
    const u = (t * f.speed + f.offset) % 1;
    f.curve.getPointAt(u, f.mesh.position);
  }
}

function getFlashAttnInspector(params, selectedId) {
  const algo = params.attnAlgo || 'flash2';
  const seqLen = Number(params.seqLen) || 32768;
  const m = computeFlashMetrics(algo, seqLen);

  const algoLabel =
    algo === 'standard'
      ? 'Standard Attention (朴素实现)'
      : algo === 'flash2'
      ? 'FlashAttention-2 (SRAM 分块融合)'
      : 'FlashAttention-3/4 (Warp 特化 + TMA + FP8)';

  const nodeNotes = {
    hbm_pool: `HBM 仅存放原始输入 Q/K/V 与输出 O（总计 ${(4 * m.H * m.N * m.d * 2 / 1024 ** 3).toFixed(2)} GiB）。${algo === 'standard' ? '但在朴素 Attention 中，巨大的 N×N 分数矩阵 S 和 P 被迫反复落盘 HBM，彻底堵死显存带宽！' : '在 FlashAttention 中，Q/K/V 以小块（B_r × B_c）按需流式进入片上 SRAM，彻底绕开 O(N²) 显存墙！'}`,
    score_matrix: algo === 'standard'
      ? `灾难根源：N = ${m.N.toLocaleString()}、H = 32 时，仅 BF16 的 N×N 矩阵 S = QKᵀ 就暴涨至 ${m.stdScoreGiB.toFixed(2)} GiB（加上 P 更高达 ${(m.stdScoreGiB * 2).toFixed(2)} GiB），在 64K 上下文直接让 80GB/192GB 显卡 OOM！`
      : `核心魔法：N×N 矩阵 S 和 P 仅以极小的 B_r × B_c 切片短暂存在于片上 SRAM 中，用完即弃，HBM 占用严格为 0.00 GiB（仅需 O(N) 辅助统计量 ${m.flashExtraGiB.toFixed(3)} GiB）！`,
    sram_tile: `片上 SRAM Tiling：把 Q 切成 B_r 行块、K/V 切成 B_c 列块，在一块高速 SRAM（~30+ TB/s）里一口气完成 QKᵀ → Online Softmax → PV 累加，把 HBM 访问复杂度从 Θ(Nd + N²) 降至 Θ(N²d² / M)！`,
    online_softmax: `Online Softmax 数学魔法：传统 Softmax 必须看完全部 N 列才能算全局最大值 m 和分母和 l；FlashAttention 每来一块 K_j 就动态更新 m_new = max(m_old, m_block)，并用 exp(m_old - m_new) 实时修正之前累加的 O_i，做到严格数学等价、零精度损失！`,
    warp_spec: `FlashAttention-3/4 (Hopper/Blackwell)：将 SM 内 Warp 拆分为 Producer Warp（专职 TMA 异步预取下一块 K/V）与 Consumer Warp（专职 Ping-Pong WGMMA 矩阵乘与 FP8/SFU exp2 重叠），将 MFU 从 ~56% 拉升至 ~75–85%！`
  };

  return {
    badges: [algoLabel, `Seq = ${(seqLen / 1024).toFixed(0)}K`, `H=32 · d=128`],
    title: algoLabel,
    subtitle: `N = ${m.N.toLocaleString()} 序列长度下的 HBM 显存占用、访存流量与硬件利用率精确对比`,
    eli5: nodeNotes[selectedId] || nodeNotes.sram_tile,
    kpis: [
      {
        k: 'N×N 矩阵 S 显存占用',
        v: algo === 'standard' ? `${m.stdScoreGiB.toFixed(2)} GiB` : '0.00 GiB',
        s: algo === 'standard' ? `O(N²) · S+P 峰值 ${(m.stdScoreGiB * 2).toFixed(1)} GiB` : `仅 O(N) 输出/LSE: ${m.flashExtraGiB.toFixed(3)} GiB (<0.5 GiB)`,
        color: algo === 'standard' ? '#f43f5e' : '#10b981'
      },
      {
        k: 'HBM 总访存流量',
        v: `${m.activeTraffic.toFixed(1)} GiB`,
        s: algo === 'standard' ? 'Θ(Nd + N²) 严重受限' : `比 Standard 节省 ${m.ioReduction.toFixed(1)}×`,
        color: algo === 'standard' ? '#f43f5e' : '#76b900'
      },
      {
        k: 'Tensor Core MFU',
        v: `~${m.mfuPct}%`,
        s: algo === 'flash3_4' ? 'TMA ∥ WGMMA ∥ FP8 重叠' : algo === 'flash2' ? 'SRAM 融合消除读写停顿' : '82% 时间卡在 HBM 等数据',
        color: algo === 'flash3_4' ? '#22d3ee' : '#f59e0b'
      },
      {
        k: '单次前向计算量 (Causal)',
        v: `${((2 * m.H * m.N * m.N * m.d) / 1e12).toFixed(2)} TFLOPs`,
        s: '2·H·N²·d (FLOPs 相同，决胜在 I/O!)',
        color: '#38bdf8'
      }
    ],
    formula: `<code>Standard HBM 显存 (S 矩阵)</code> = H · N² · 2 B = 32 × ${m.N}² × 2 B = <code>${m.stdScoreGiB.toFixed(2)} GiB</code><br/>
<code>Standard HBM I/O</code> = Θ(Nd + N²) = 2 B × H × (4Nd + 4N²) = <code>${m.stdTrafficGiB.toFixed(2)} GiB</code><br/>
<code>FlashAttention 显存</code> = O(N) (仅 Q/K/V/O + LSE) → 额外工作空间 <code>${m.flashExtraGiB.toFixed(3)} GiB</code> (S/P = <code>0 B</code>)<br/>
<code>FlashAttention I/O</code> = Θ(N²d² / M) → ${algo === 'flash3_4' ? `FA-3/4 (FP8, B_r=256, Causal) = <code>${m.fa3TrafficCausalGiB.toFixed(2)} GiB</code>` : `FA-2 (BF16, B_r=128, Causal) = <code>${m.fa2TrafficCausalGiB.toFixed(2)} GiB</code>`}`,
    deepPoints: [
      `<b>为什么说 FlashAttention 是 IO-Aware 算法：</b>它没有减少哪怕 1 次矩阵乘法 FLOPs（反向重算甚至略微增加 FLOPs），但通过消除 O(N²) HBM 读写，在 32K 序列上直接砍掉 64 GiB 显存并提速 4–8×！`,
      `<b>Online Softmax 重缩放恒等式：</b><code>O_new = diag(l_old · e^(m_old - m_new)) · O_old + e^(S_ij - m_new) · V_j</code>，保证分块顺序计算结果与全局一次性 Softmax 完全一致。`,
      `<b>FA-3 → FA-4 演进：</b>Hopper 引入 TMA 异步搬运 + Producer/Consumer Warp Specialization + 非相干 FP8 处理；Blackwell/Rubin 进一步引入 2-CTA 协同 TMEM 累加与硬件多项式指数单元，打破 Softmax SFU 瓶颈。`
    ]
  };
}

// ============================================================================
// MODE 3: LOW-PRECISION MICRO-BLOCK QUANTIZATION (BF16 -> FP8 -> MXFP4 / NVFP4)
// ============================================================================
function buildQuantization(ctx) {
  const { THREE, rootGroup, params, makeBox, makeTube, addLabel, registerPickable } = ctx;
  const spec = DTYPE_SPECS[params.dtype] || DTYPE_SPECS.nvfp4;
  const modelB = Number(params.modelSizeB) || 671;

  // --- Left/Center: 32-Element Weight Block Bit-Level Dissection ---
  const dissectGroup = new THREE.Group();
  dissectGroup.position.set(-1.8, 0.4, 0);

  // Base silicon tray for 32 elements (2 micro-blocks of 16, arranged 8 cols x 4 rows)
  const tray = makeBox(8.2, 0.28, 4.8, 0x111c33, {
    roughness: 0.4,
    metalness: 0.55,
    wireframeEdge: true,
    edgeColor: 0x475569
  });
  dissectGroup.add(tray);

  const bitCubeGroups = []; // track { sign, exp, man } for explode
  const bitSize = 0.21;
  const bitGap = 0.04;
  const stepY = bitSize + bitGap;

  // 32 elements: 2 sub-blocks (left 4 cols = elem 0..15, right 4 cols = elem 16..31)
  for (let blk = 0; blk < 2; blk++) {
    const blkOffsetX = blk === 0 ? -2.05 : 2.05;
    // Subtle micro-block boundary frame on tray
    const frameColor = spec.id === 'nvfp4' ? 0x76b900 : spec.id === 'mxfp4' ? 0xa855f7 : 0x334155;
    if (spec.id === 'nvfp4') {
      const subFrame = makeWireBox(THREE, 3.65, 0.34, 4.2, frameColor, 0.85);
      subFrame.position.set(blkOffsetX, 0.04, 0);
      dissectGroup.add(subFrame);
    }

    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        const ex = blkOffsetX + (c - 1.5) * 0.86;
        const ez = (r - 1.5) * 0.98;

        const elemGroup = new THREE.Group();
        elemGroup.position.set(ex, 0.26, ez);

        // Stack bit cubes vertically: Mantissa (bottom, cyan) -> Exponent (middle, amber) -> Sign (top, rose)
        const manGrp = new THREE.Group();
        for (let b = 0; b < spec.manBits; b++) {
          const cube = makeBox(0.52, bitSize, 0.52, 0x0ea5e9, {
            emissive: 0x38bdf8,
            emissiveIntensity: 0.42,
            roughness: 0.22
          });
          cube.position.y = b * stepY;
          manGrp.add(cube);
        }
        elemGroup.add(manGrp);

        const expBaseY = spec.manBits * stepY;
        const expGrp = new THREE.Group();
        expGrp.position.y = expBaseY;
        for (let b = 0; b < spec.expBits; b++) {
          const cube = makeBox(0.52, bitSize, 0.52, 0xd97706, {
            emissive: 0xf59e0b,
            emissiveIntensity: 0.48,
            roughness: 0.22
          });
          cube.position.y = b * stepY;
          expGrp.add(cube);
        }
        elemGroup.add(expGrp);

        const signBaseY = (spec.manBits + spec.expBits) * stepY;
        const signGrp = new THREE.Group();
        signGrp.position.y = signBaseY;
        const sCube = makeBox(0.52, bitSize, 0.52, 0xe11d48, {
          emissive: 0xf43f5e,
          emissiveIntensity: 0.62,
          roughness: 0.2
        });
        signGrp.add(sCube);
        elemGroup.add(signGrp);

        dissectGroup.add(elemGroup);
        bitCubeGroups.push({
          manGrp,
          expGrp,
          signGrp,
          expBaseY,
          signBaseY
        });
      }
    }
  }

  if (spec.id === 'mxfp4') {
    const fullFrame = makeWireBox(THREE, 7.85, 0.36, 4.3, 0xa855f7, 0.9);
    fullFrame.position.set(0, 0.05, 0);
    dissectGroup.add(fullFrame);
  }

  registerPickable(dissectGroup, 'bit_dissection');
  rootGroup.add(dissectGroup);

  const stackTopY = 0.4 + 0.26 + spec.rawBits * stepY;
  const bitLbl = addLabel(
    [-1.8, stackTopY + 0.45, 2.5],
    `32× 权重位级解剖：${spec.signBits}S (红) + ${spec.expBits}E (橙) + ${spec.manBits}M (蓝) = ${spec.rawBits} bit/elem`,
    spec.color
  );

  // --- Floating Shared Micro-Block Scale Factor Capsules ---
  const scaleGroup = new THREE.Group();
  const scaleBaseY = stackTopY + 1.55;
  scaleGroup.position.set(-1.8, scaleBaseY, 0);
  const scaleCapsules = [];
  let scaleLbl = null;
  let scaleLblOffset = 0.55;

  if (spec.id === 'mxfp4') {
    scaleLblOffset = 0.95;
    // 1 shared E8M0 (8-bit) capsule covering all 32 elements!
    const cap = makeCylinder(THREE, 0.62, 0.62, 2.6, 24, 0x9333ea, {
      emissive: 0xa855f7,
      emissiveIntensity: 0.65
    });
    cap.rotation.z = Math.PI / 2;
    scaleGroup.add(cap);
    scaleCapsules.push(cap);

    // Laser tethers down to the 4 corners of the 32-element block
    for (const cx of [-3.3, -0.7, 0.7, 3.3]) {
      for (const cz of [-1.4, 1.4]) {
        const { mesh } = makeTube([[cx * 0.28, -0.35, 0], [cx, -1.45, cz]], 0.025, 0xc084fc, 0.55);
        scaleGroup.add(mesh);
      }
    }
    scaleLbl = addLabel(
      [-1.8, scaleBaseY + 0.95, 0],
      '🟣 1× Shared E8M0 Scale (8-bit · 2ⁿ 幂次) / 32 elems → +0.25 bit/elem',
      '#c084fc'
    );
  } else if (spec.id === 'nvfp4') {
    // 2 fine-grained E4M3 (8-bit fractional) capsules — one per 16 elements!
    for (const side of [-1, 1]) {
      const cap = makeCylinder(THREE, 0.54, 0.54, 1.85, 24, 0x65a30d, {
        emissive: 0x76b900,
        emissiveIntensity: 0.72
      });
      cap.rotation.z = Math.PI / 2;
      cap.position.set(side * 2.05, 0, 0);
      scaleGroup.add(cap);
      scaleCapsules.push(cap);

      // Tethers to its dedicated 16-element sub-block
      for (const dx of [-1.2, 1.2]) {
        for (const dz of [-1.4, 1.4]) {
          const { mesh } = makeTube(
            [[side * 2.05 + dx * 0.35, -0.35, 0], [side * 2.05 + dx, -1.45, dz]],
            0.028,
            0xa3e635,
            0.65
          );
          scaleGroup.add(mesh);
        }
      }
    }
    // Second-level Global FP32 Tensor Scale Halo above both E4M3 capsules!
    const fp32Halo = makeRing(THREE, 2.7, 2.95, 0x38bdf8, 0.75);
    fp32Halo.position.y = 1.15;
    scaleGroup.add(fp32Halo);
    scaleCapsules.push(fp32Halo);

    scaleLblOffset = 1.55;
    scaleLbl = addLabel(
      [-1.8, scaleBaseY + scaleLblOffset, 0],
      '🟢 2× Fine-Grained E4M3 Scale (8-bit 小数缩放) / 16 elems + 全局 FP32 Scale → +0.50 bit/elem',
      '#76b900'
    );
  } else if (spec.id === 'fp8') {
    const ring = makeRing(THREE, 2.4, 2.62, 0x10b981, 0.65);
    scaleGroup.add(ring);
    scaleCapsules.push(ring);
    scaleLbl = addLabel(
      [-1.8, scaleBaseY + 0.6, 0],
      'Per-Tensor / Per-Channel FP32 动态缩放环 (保护 ±448 不溢出)',
      '#10b981'
    );
  } else {
    scaleLbl = addLabel(
      [-1.8, scaleBaseY + 0.45, 0],
      'BF16 原生 8-bit 指数覆盖 ±3.4×10³⁸ (无需额外微块 Scale)',
      '#38bdf8'
    );
  }

  registerPickable(scaleGroup, 'scale_capsule');
  rootGroup.add(scaleGroup);

  // --- Right Side: HBM Weight Memory Volume Tank (Visualizing ~3.5x-3.76x Shrinkage!) ---
  const tankGroup = new THREE.Group();
  tankGroup.position.set(5.4, 0.3, 0);

  const maxH = 5.4; // Represents BF16 100% baseline volume
  const ratio = spec.bytesPerElem / 2.0; // 1.0, 0.5, 0.265625, 0.28125
  const curH = maxH * ratio;

  // Translucent BF16 Baseline Wireframe Tank
  const ghostTank = makeWireBox(THREE, 2.5, maxH, 2.5, 0x64748b, 0.55);
  ghostTank.position.y = maxH / 2;
  tankGroup.add(ghostTank);

  // Actual Occupied HBM Crystal Column
  const activeCol = makeBox(2.28, curH, 2.28, spec.color, {
    emissive: spec.color,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.4,
    opacity: 0.9,
    wireframeEdge: true,
    edgeColor: 0xffffff
  });
  activeCol.position.y = curH / 2;
  tankGroup.add(activeCol);

  registerPickable(tankGroup, 'hbm_volume');
  rootGroup.add(tankGroup);

  const bf16GB = modelB * 2.0;
  const curGB = modelB * spec.bytesPerElem;
  const compRatio = 16.0 / spec.effBits;
  addLabel([5.4, maxH + 0.55, 0], `BF16 基准体积: ${bf16GB.toFixed(0)} GB (100%)`, '#94a3b8');
  addLabel(
    [5.4, curH + 0.4, 1.55],
    `${spec.id.toUpperCase()} 权重: ${curGB.toFixed(1)} GB (${(ratio * 100).toFixed(1)}% · ${compRatio.toFixed(2)}× 压缩)`,
    spec.color
  );

  ctx.modeState.bitCubeGroups = bitCubeGroups;
  ctx.modeState.scaleGroup = scaleGroup;
  ctx.modeState.scaleBaseY = scaleBaseY;
  ctx.modeState.scaleLbl = scaleLbl;
  ctx.modeState.scaleLblOffset = scaleLblOffset;
  ctx.modeState.bitLbl = bitLbl;
  ctx.modeState.stackTopY = stackTopY;
  ctx.modeState.scaleCapsules = scaleCapsules;
  ctx.modeState.activeCol = activeCol;

  ctx.setTelemetry(
    `${spec.name} | ${spec.effBits.toFixed(2)} bits/elem (${spec.bytesPerElem.toFixed(5)} B) | ${modelB}B 模型权重: ${curGB.toFixed(1)} GB (压缩 ${compRatio.toFixed(2)}×)`
  );
}

function updateQuantization(ctx, t) {
  const { bitCubeGroups, scaleGroup, scaleBaseY, scaleLbl, scaleLblOffset, bitLbl, stackTopY, scaleCapsules, activeCol } = ctx.modeState;
  if (!bitCubeGroups) return;
  const ex = ctx.explode;

  // Explode separates Mantissa / Exponent / Sign bit planes cleanly!
  for (const g of bitCubeGroups) {
    g.expGrp.position.y = g.expBaseY + ex * 0.85;
    g.signGrp.position.y = g.signBaseY + ex * 1.7;
  }
  if (bitLbl) {
    bitLbl.pos.y = stackTopY + 0.45 + ex * 1.75;
  }
  if (scaleGroup) {
    const bob = Math.sin(t * 2.4) * 0.1;
    scaleGroup.position.y = scaleBaseY + ex * 2.3 + bob;
    if (scaleLbl) {
      scaleLbl.pos.y = scaleBaseY + (scaleLblOffset || 0.95) + ex * 2.3 + bob;
    }
  }
  if (scaleCapsules) {
    for (const c of scaleCapsules) {
      if (c.geometry?.type === 'RingGeometry') {
        c.rotation.z = t * 0.6;
      } else {
        c.material.emissiveIntensity = 0.5 + 0.35 * Math.sin(t * 3.5);
      }
    }
  }
  if (activeCol) {
    activeCol.material.emissiveIntensity = 0.35 + 0.2 * Math.sin(t * 2.8);
  }
}

function getQuantizationInspector(params, selectedId) {
  const spec = DTYPE_SPECS[params.dtype] || DTYPE_SPECS.nvfp4;
  const modelB = Number(params.modelSizeB) || 671;

  const weightGB = modelB * spec.bytesPerElem; // decimal GB (10^9 B)
  const weightGiB = (modelB * 1e9 * spec.bytesPerElem) / 1024 ** 3;
  const bf16GB = modelB * 2.0;
  const compRatio = 16.0 / spec.effBits;
  const h100Cards = Math.ceil(weightGiB / 72); // ~72 GiB usable for weights per 80GB H100
  const b200Cards = Math.ceil(weightGiB / 165); // ~165 GiB usable for weights per 180GB B200
  const rubinCards = Math.ceil(weightGiB / 264); // ~264 GiB usable per 288GB Rubin

  const nodeEli5 = {
    bit_dissection: spec.summary,
    scale_capsule:
      spec.id === 'nvfp4'
        ? 'NVFP4 的神来之笔：每个仅 16 个元素的超微块配备 1 个 8-bit FP8(E4M3) 缩放因子（自带 3 位小数尾数，告别 E8M0 强行对齐 2 的次幂带来的截断误差），外加 1 个全张量 FP32 全局 Scale，让 4-bit 精度逼近 FP8！'
        : spec.id === 'mxfp4'
        ? 'OCP MXFP4 每 32 个 FP4 元素共享 1 个 8-bit E8M0 缩放因子（仅存指数 2^(e-127)），硬件移位即可反量化，成本极低（4.25 bit/elem），但遇到单个离群值时会拉大整个 32 元素块的量化误差。'
        : '高比特格式（BF16/FP8）每个元素自带较多指数位，无需 16/32 元素微块共享 Scale，但也因此付出了 2×–3.76× 的 HBM 显存与带宽代价。',
    hbm_volume: `对于 ${modelB}B 大模型，仅模型权重就从 BF16 的 ${bf16GB.toFixed(0)} GB 压缩至 ${weightGB.toFixed(1)} GB（${weightGiB.toFixed(1)} GiB），直接减少 ${compRatio.toFixed(2)}× HBM 显存占用与解码访存带宽压力！`,
    outlier_shield: `离群值（Outliers）是低比特量化崩盘的元凶：若块内 1 个元素很大，其余元素会被压到 0。将 Block Size 从 32 缩半到 16（NVFP4），离群值的“波及半径”立刻减半！`
  };

  return {
    badges: [spec.name, `${spec.effBits.toFixed(2)} bits/elem`, `${compRatio.toFixed(2)}× 压缩`],
    title: `${spec.name} · 位级微块解剖`,
    subtitle: `${modelB}B 参数大模型权重在 ${spec.id.toUpperCase()} 下的显存体积、缩放开销与硬件卡数测算`,
    eli5: nodeEli5[selectedId] || spec.summary,
    kpis: [
      { k: '有效位宽 / 字节数', v: `${spec.effBits.toFixed(2)} bits`, s: `${spec.bytesPerElem.toFixed(5)} B/elem`, color: spec.color },
      { k: `${modelB}B 模型权重显存`, v: `${weightGB.toFixed(1)} GB`, s: `= ${weightGiB.toFixed(1)} GiB (BF16: ${bf16GB.toFixed(0)} GB)`, color: '#38bdf8' },
      { k: '相对 BF16 压缩率', v: `${compRatio.toFixed(2)}×`, s: `省显存 ${((1 - spec.bytesPerElem / 2) * 100).toFixed(1)}%`, color: '#76b900' },
      { k: '最低权重装卡数 (预留KV)', v: `${b200Cards}× B200`, s: `或 ${h100Cards}× H100 / ${rubinCards}× Rubin`, color: '#f59e0b' }
    ],
    formula: `<code>位级结构</code>: <code>${spec.signBits}</code> Sign + <code>${spec.expBits}</code> Exp + <code>${spec.manBits}</code> Mantissa = ${spec.rawBits} bit<br/>
<code>缩放开销</code>: ${spec.scaleBits ? `${spec.scaleBits} bit / ${spec.blockSize} elems = <code>+${(spec.scaleBits / spec.blockSize).toFixed(2)} bit/elem</code>` : '<code>+0.00 bit/elem</code>'}<br/>
<code>精确均摊</code>: ${spec.rawBits} + ${spec.scaleBits}/${spec.blockSize} = <code>${spec.effBits.toFixed(2)} bits/elem = ${spec.bytesPerElem.toFixed(5)} B/elem</code><br/>
<code>${modelB}B 权重</code>: ${modelB}×10⁹ × ${spec.bytesPerElem.toFixed(5)} B = <code>${weightGB.toFixed(2)} GB (${weightGiB.toFixed(2)} GiB)</code>`,
    deepPoints: [
      `<b>四种精度精确字节对比：</b>BF16 = <code>2.0000 B</code> (16.00b) · FP8 E4M3 = <code>1.0000 B</code> (8.00b) · OCP MXFP4 = <code>0.53125 B</code> (4.25b) · NVIDIA NVFP4 = <code>0.5625 B</code> (4.50b)。`,
      `<b>为什么 NVFP4 仅贵 0.25 bit 却精度大胜 MXFP4：</b>MXFP4 的 E8M0 缩放只能取 2 的整数次幂（最大带来 2× 量化阶梯浪费）且每块管 32 个数；NVFP4 改用 16 元素微块 + 带 3 位尾数的 E4M3 缩放 + 全张量 FP32 二级缩放，在 Blackwell/Rubin Tensor Core 硬件内单周期原生反量化！`,
      `<b>推理带宽即吞吐：</b>Decode 阶段逐 Token 生成高度受限于权重读取（Memory-Bound），从 BF16 切换到 NVFP4 理论可将单卡权重读取时间缩短 <code>3.56×</code>！`
    ]
  };
}

// ============================================================================
// MODE 4: KERNEL FUSION & CUDA GRAPH 3D EXECUTION TIMELINE
// ============================================================================
const FUSION_OPS = [
  { id: 'rmsnorm', name: 'RMSNorm', color: 0x38bdf8, unfusedUs: 14, fusedUs: 6 },
  { id: 'qkv', name: 'QKV Proj', color: 0x6366f1, unfusedUs: 32, fusedUs: 20 },
  { id: 'rope', name: 'RoPE', color: 0xa855f7, unfusedUs: 12, fusedUs: 5 },
  { id: 'swiglu', name: 'SwiGLU', color: 0xf59e0b, unfusedUs: 20, fusedUs: 12 },
  { id: 'resadd', name: 'Residual Add', color: 0x10b981, unfusedUs: 12, fusedUs: 5 }
];

function computeFusionMetrics(optLevel) {
  const launchPerKernelUs = 10.0; // 5-15 us typical CUDA kernel launch overhead
  if (optLevel === 'unfused') {
    const gpuUs = FUSION_OPS.reduce((s, o) => s + o.unfusedUs, 0); // 90 us
    const cpuUs = 5 * launchPerKernelUs; // 50 us
    const totalUs = gpuUs + cpuUs; // 140 us
    return {
      launches: 5,
      hbmPasses: 10, // 5 reads + 5 writes
      gpuUs,
      cpuUs,
      totalUs,
      speedup: 1.0,
      gpuUtilPct: (gpuUs / totalUs) * 100
    };
  }
  if (optLevel === 'fused') {
    const gpuUs = FUSION_OPS.reduce((s, o) => s + o.fusedUs, 0); // 48 us
    const cpuUs = 1 * launchPerKernelUs; // 10 us for single fused mega-kernel launch
    const totalUs = gpuUs + cpuUs; // 58 us
    return {
      launches: 1,
      hbmPasses: 2, // 1 initial read + 1 final write (80% eliminated!)
      gpuUs,
      cpuUs,
      totalUs,
      speedup: 140 / totalUs, // 2.41x
      gpuUtilPct: (gpuUs / totalUs) * 100 // 82.8%
    };
  }
  // cuda_graph
  const gpuUs = FUSION_OPS.reduce((s, o) => s + o.fusedUs, 0); // 48 us
  const cpuUs = 0.4; // single ~32 us cudaGraphLaunch amortized across 80 decoder layers = 0.4 us/layer!
  const totalUs = gpuUs + cpuUs; // 48.4 us
  return {
    launches: 1, // 1 graph replay for entire multi-layer step
    hbmPasses: 2,
    gpuUs,
    cpuUs,
    totalUs,
    speedup: 140 / totalUs, // 2.89x
    gpuUtilPct: (gpuUs / totalUs) * 100 // 99.2%
  };
}

function buildKernelFusion(ctx) {
  const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
  const opt = params.optLevel || 'unfused';
  const m = computeFusionMetrics(opt);

  const cpuPlaneY = 4.6;
  const smPlaneY = 2.3;
  const hbmPlaneY = 0.25;

  // --- Plane 0: HBM Floor ---
  const hbmPlane = new THREE.Group();
  hbmPlane.position.y = hbmPlaneY;
  const hbmFloor = makeBox(13.6, 0.34, 4.4, 0x0f1d36, {
    roughness: 0.42,
    metalness: 0.58,
    wireframeEdge: true,
    edgeColor: 0x38bdf8
  });
  hbmPlane.add(hbmFloor);
  registerPickable(hbmPlane, 'hbm_spikes');
  rootGroup.add(hbmPlane);
  const hbmLbl = addLabel([-5.8, hbmPlaneY + 0.55, 2.3], `HBM Global Memory (${m.hbmPasses} 次张量读写往返)`, '#38bdf8');

  // --- Plane 2: CPU Host Launch Rail ---
  const cpuPlane = new THREE.Group();
  cpuPlane.position.y = cpuPlaneY;
  const cpuRail = makeBox(13.6, 0.3, 1.5, opt === 'cuda_graph' ? 0x1e293b : 0x312e81, {
    emissive: opt === 'cuda_graph' ? 0x0f172a : 0x6366f1,
    emissiveIntensity: opt === 'cuda_graph' ? 0.12 : 0.42,
    roughness: 0.3,
    wireframeEdge: true,
    edgeColor: opt === 'cuda_graph' ? 0x475569 : 0x818cf8
  });
  cpuPlane.add(cpuRail);
  registerPickable(cpuPlane, 'cpu_launch');
  rootGroup.add(cpuPlane);
  const cpuLbl = addLabel(
    [-5.4, cpuPlaneY + 0.55, 0],
    opt === 'cuda_graph'
      ? 'CPU Host (休眠 · 仅发 1 次 cudaGraphLaunch, 均摊 ~0.4 µs)'
      : `CPU Host Stream · CUDA Kernel Launch 开销 (${m.cpuUs.toFixed(0)} µs)`,
    opt === 'cuda_graph' ? '#94a3b8' : '#a5b4fc'
  );

  // --- Plane 1: GPU SM Execution Timeline ---
  const smPlane = new THREE.Group();
  smPlane.position.y = smPlaneY;
  rootGroup.add(smPlane);

  const spikesGroup = new THREE.Group();
  rootGroup.add(spikesGroup);

  const wavePackets = [];
  const spikePackets = [];
  const opMeshes = [];
  const smTrackedLabels = [];

  if (opt === 'unfused') {
    // 5 separated op blocks with crimson launch-gap trenches + tall HBM round-trip spikes!
    const spacing = 2.55;
    const startX = -5.1;

    FUSION_OPS.forEach((op, idx) => {
      const cx = startX + idx * spacing;

      // CPU Launch Gap Trench before each op
      const trench = makeBox(0.55, 0.16, 2.2, 0x881337, {
        emissive: 0xf43f5e,
        emissiveIntensity: 0.55
      });
      trench.position.set(cx - 1.15, -0.1, 0);
      smPlane.add(trench);

      // Vertical CPU Launch Command Arrow
      const { mesh: launchTube, curve: lCurve } = makeTube(
        [[cx - 1.15, cpuPlaneY - 0.15, 0], [cx - 1.15, smPlaneY + 0.35, 0]],
        0.045,
        0x818cf8,
        0.85
      );
      spikesGroup.add(launchTube);
      const lp = makePulsePacket(0.11, 0xc7d2fe);
      spikesGroup.add(lp);
      spikePackets.push({ mesh: lp, curve: lCurve, offset: idx * 0.18, speed: 0.65 });

      // Op Block
      const block = makeBox(1.55, 0.78, 2.1, op.color, {
        emissive: op.color,
        emissiveIntensity: 0.42,
        wireframeEdge: true,
        edgeColor: 0xffffff
      });
      block.position.set(cx, 0.35, 0);
      smPlane.add(block);
      opMeshes.push(block);
      smTrackedLabels.push({
        lbl: addLabel([cx, smPlaneY + 1.05, 0], `${op.name} (${op.unfusedUs}µs)`, `#${op.color.toString(16).padStart(6, '0')}`),
        baseY: smPlaneY + 1.05
      });

      // Vertical Red HBM Round-Trip Spikes (Read down->up at start, Write up->down at end)
      const { mesh: readSpike, curve: rCurve } = makeTube(
        [[cx - 0.5, hbmPlaneY + 0.2, 0.55], [cx - 0.5, smPlaneY + 0.15, 0.55]],
        0.06,
        0xf97316,
        0.85
      );
      spikesGroup.add(readSpike);
      const rp = makePulsePacket(0.12, 0xfdba74);
      spikesGroup.add(rp);
      spikePackets.push({ mesh: rp, curve: rCurve, offset: idx * 0.15, speed: 0.85 });

      const { mesh: writeSpike, curve: wCurve } = makeTube(
        [[cx + 0.5, smPlaneY + 0.15, -0.55], [cx + 0.5, hbmPlaneY + 0.2, -0.55]],
        0.06,
        0xf43f5e,
        0.85
      );
      spikesGroup.add(writeSpike);
      const wp = makePulsePacket(0.12, 0xfb7185);
      spikesGroup.add(wp);
      spikePackets.push({ mesh: wp, curve: wCurve, offset: idx * 0.15 + 0.4, speed: 0.85 });
    });

    registerPickable(smPlane, 'sram_mega');
    registerPickable(spikesGroup, 'hbm_spikes');
    addLabel([0, 1.35, 1.65], '🚨 4 组中间结果往返 HBM 尖峰 + 5 次 10µs CPU Launch 气泡！', '#f43f5e');
  } else {
    // Fused or CUDA Graph: all 5 ops merged inside a glowing SRAM-Resident Mega-Kernel!
    const isGraph = opt === 'cuda_graph';
    const totalW = 8.4;
    const startX = isGraph ? -4.2 : -3.4;

    // Translucent Glowing SRAM Mega-Kernel Containment Shell
    const shell = makeBox(totalW + 0.7, 1.35, 2.75, isGraph ? 0x06b6d4 : 0x76b900, {
      emissive: isGraph ? 0x22d3ee : 0x76b900,
      emissiveIntensity: 0.35,
      opacity: 0.24,
      wireframeEdge: true,
      edgeColor: isGraph ? 0x67e8f9 : 0xbef264
    });
    shell.position.set(startX + totalW / 2, 0.45, 0);
    smPlane.add(shell);

    // 5 tightly packed zero-gap fused stages inside SRAM
    const segW = totalW / FUSION_OPS.length;
    FUSION_OPS.forEach((op, idx) => {
      const cx = startX + (idx + 0.5) * segW;
      const block = makeBox(segW - 0.08, 0.76, 2.0, op.color, {
        emissive: op.color,
        emissiveIntensity: 0.55,
        roughness: 0.2
      });
      block.position.set(cx, 0.38, 0);
      smPlane.add(block);
      opMeshes.push(block);
      smTrackedLabels.push({
        lbl: addLabel([cx, smPlaneY + 1.25, 0], `${op.name}`, `#${op.color.toString(16).padStart(6, '0')}`),
        baseY: smPlaneY + 1.25
      });
    });

    // Single HBM Read at Entrance & Single HBM Write at Exit (Zero Intermediate Spikes!)
    const { mesh: inRamp, curve: inCurve } = makeTube(
      [[startX - 0.9, hbmPlaneY + 0.25, 0], [startX - 0.3, smPlaneY + 0.35, 0]],
      0.08,
      0x10b981,
      0.88
    );
    spikesGroup.add(inRamp);
    const { mesh: outRamp, curve: outCurve } = makeTube(
      [[startX + totalW + 0.3, smPlaneY + 0.35, 0], [startX + totalW + 0.9, hbmPlaneY + 0.25, 0]],
      0.08,
      0x10b981,
      0.88
    );
    spikesGroup.add(outRamp);

    // High-speed continuous SRAM-resident horizontal execution wave!
    const { mesh: sramWave, curve: sramCurve } = makeTube(
      [
        [startX - 0.2, smPlaneY + 0.42, 0],
        [startX + totalW * 0.5, smPlaneY + 0.42, 0],
        [startX + totalW + 0.2, smPlaneY + 0.42, 0]
      ],
      0.09,
      isGraph ? 0x22d3ee : 0xbef264,
      0.92
    );
    spikesGroup.add(sramWave);

    for (let k = 0; k < 5; k++) {
      const wp = makePulsePacket(0.15, isGraph ? 0x67e8f9 : 0xd9f99d);
      spikesGroup.add(wp);
      wavePackets.push({ mesh: wp, curve: sramCurve, offset: k / 5, speed: isGraph ? 1.15 : 0.88 });
    }
    for (let k = 0; k < 2; k++) {
      const ip = makePulsePacket(0.13, 0x34d399);
      spikesGroup.add(ip);
      spikePackets.push({ mesh: ip, curve: inCurve, offset: k / 2, speed: 0.9 });
      const op = makePulsePacket(0.13, 0x34d399);
      spikesGroup.add(op);
      spikePackets.push({ mesh: op, curve: outCurve, offset: k / 2, speed: 0.9 });
    }

    if (!isGraph) {
      // Single remaining 10us CPU launch gap at front of fused mega-kernel
      const trench = makeBox(1.1, 0.18, 2.2, 0x881337, {
        emissive: 0xf43f5e,
        emissiveIntensity: 0.55
      });
      trench.position.set(startX - 1.25, -0.05, 0);
      smPlane.add(trench);

      const { mesh: lTube, curve: lCurve } = makeTube(
        [[startX - 1.25, cpuPlaneY - 0.15, 0], [startX - 1.25, smPlaneY + 0.35, 0]],
        0.055,
        0x818cf8,
        0.85
      );
      spikesGroup.add(lTube);
      const lp = makePulsePacket(0.12, 0xc7d2fe);
      spikesGroup.add(lp);
      spikePackets.push({ mesh: lp, curve: lCurve, offset: 0, speed: 0.7 });

      addLabel([startX - 1.25, smPlaneY + 1.5, 0], '单次 CPU Launch (10 µs)', '#a5b4fc');
      addLabel([startX + totalW / 2, 1.15, 1.6], '✅ 中间 HBM 往返归零！全链驻留片上 SRAM/寄存器', '#76b900');
    } else {
      // CUDA Graph GPU Hardware Command Processor (GigaThread Engine) + Next Wave Seamless Replay!
      const engine = makeBox(1.1, 1.25, 2.4, 0x0891b2, {
        emissive: 0x22d3ee,
        emissiveIntensity: 0.75,
        wireframeEdge: true,
        edgeColor: 0x67e8f9
      });
      engine.position.set(startX - 1.1, 0.45, 0);
      smPlane.add(engine);
      registerPickable(engine, 'cuda_graph_engine');

      // Trailing shadow of Layer L+1 captured in the same CUDA Graph with ZERO gap!
      const nextWave = makeBox(2.2, 1.25, 2.6, 0x0ea5e9, {
        emissive: 0x38bdf8,
        emissiveIntensity: 0.28,
        opacity: 0.35,
        wireframeEdge: true,
        edgeColor: 0x7dd3fc
      });
      nextWave.position.set(startX + totalW + 1.55, 0.45, 0);
      smPlane.add(nextWave);

      addLabel([startX - 1.1, smPlaneY + 1.55, 0], '⚡ GPU GigaThread Graph 引擎 (零 CPU 气泡!)', '#22d3ee');
      addLabel([startX + totalW + 1.55, smPlaneY + 1.3, 0], 'Layer L+1 无缝接续 →', '#38bdf8');
      addLabel([startX + totalW / 2, 1.15, 1.6], '🚀 融合大算子 + CUDA Graph：99.2% GPU 连续满载执行波！', '#22d3ee');
    }

    registerPickable(smPlane, 'sram_mega');
  }

  ctx.modeState.cpuPlane = cpuPlane;
  ctx.modeState.smPlane = smPlane;
  ctx.modeState.hbmPlane = hbmPlane;
  ctx.modeState.spikesGroup = spikesGroup;
  ctx.modeState.cpuPlaneY = cpuPlaneY;
  ctx.modeState.smPlaneY = smPlaneY;
  ctx.modeState.hbmPlaneY = hbmPlaneY;
  ctx.modeState.cpuLbl = cpuLbl;
  ctx.modeState.hbmLbl = hbmLbl;
  ctx.modeState.wavePackets = wavePackets;
  ctx.modeState.spikePackets = spikePackets;
  ctx.modeState.opMeshes = opMeshes;
  ctx.modeState.smTrackedLabels = smTrackedLabels;

  ctx.setTelemetry(
    `Mode: ${opt.toUpperCase()} | 总耗时 ${m.totalUs.toFixed(1)} µs (${m.speedup.toFixed(2)}×) | HBM 读写 ${m.hbmPasses} 次 | GPU 利用率 ${m.gpuUtilPct.toFixed(1)}%`
  );
}

function updateKernelFusion(ctx, t) {
  const {
    cpuPlane,
    smPlane,
    hbmPlane,
    spikesGroup,
    cpuPlaneY,
    smPlaneY,
    hbmPlaneY,
    cpuLbl,
    hbmLbl,
    wavePackets,
    spikePackets,
    opMeshes,
    smTrackedLabels
  } = ctx.modeState;
  if (!smPlane) return;

  const ex = ctx.explode;
  cpuPlane.position.y = cpuPlaneY + ex * 1.9;
  smPlane.position.y = smPlaneY + ex * 0.8;
  hbmPlane.position.y = hbmPlaneY;
  if (cpuLbl) cpuLbl.pos.y = cpuPlane.position.y + 0.55;
  if (hbmLbl) hbmLbl.pos.y = hbmPlane.position.y + 0.55;
  for (const item of smTrackedLabels || []) {
    item.lbl.pos.y = item.baseY + ex * 0.8;
  }
  if (spikesGroup) {
    spikesGroup.scale.y = 1 + ex * 0.42;
  }

  for (let i = 0; i < (opMeshes || []).length; i++) {
    opMeshes[i].material.emissiveIntensity = 0.35 + 0.35 * Math.sin(t * 4.2 - i * 0.7);
  }
  for (const p of wavePackets || []) {
    const u = (t * p.speed + p.offset) % 1;
    p.curve.getPointAt(u, p.mesh.position);
  }
  for (const p of spikePackets || []) {
    const u = (t * p.speed + p.offset) % 1;
    p.curve.getPointAt(u, p.mesh.position);
  }
}

function getKernelFusionInspector(params, selectedId) {
  const opt = params.optLevel || 'unfused';
  const m = computeFusionMetrics(opt);

  const titleMap = {
    unfused: 'Unfused 逐算子独立执行 (HBM 往返 + Launch 气泡)',
    fused: 'Kernel Fusion 算子融合 (SRAM 驻留大算子)',
    cuda_graph: 'Fused + CUDA Graph 全图捕获回放 (零气泡连续波)'
  };

  const nodeNotes = {
    cpu_launch:
      opt === 'cuda_graph'
        ? 'CUDA Graph 把整段推理步的数百个 Kernel 捕获为静态 DAG，只需 CPU 发 1 次 cudaGraphLaunch()，后续全部由 GPU 硬件命令处理器无缝推进，单层均摊 Launch 延迟从 50 µs 压至 ~0.4 µs！'
        : `每次调用独立 CUDA Kernel 都需经过 CPU Python → PyTorch Dispatcher → CUDA Driver → PCIe 队列，耗时约 5–15 µs（此处按 10 µs 计）。当前模式共耗时 ${m.cpuUs.toFixed(0)} µs！`,
    sram_mega:
      opt === 'unfused'
        ? '未融合时，RMSNorm / QKV / RoPE / SwiGLU / Residual Add 各自为战，算完即释放片上寄存器并写回 HBM，大量时间浪费在等待显存与发射间隙。'
        : '通过 Triton / TorchInductor / FlashInfer 算子融合，中间激活值全程驻留在片上 Register/SRAM 中，5 步串联一次完成，直接消除 80% 中间 HBM 读写！',
    hbm_spikes:
      opt === 'unfused'
        ? '红色竖向尖峰代表 4 组完全不必要的中间张量 HBM Write + Read（共 10 次 HBM 通道往返）。对于内存受限的逐元素算子（RMSNorm/RoPE/SwiGLU），算力 95% 在空转！'
        : '所有中间 HBM 尖峰已彻底消失！仅在融合大算子入口读 1 次 HBM、出口写 1 次 HBM（10 → 2 次，降低 5.0× 激活访存）。',
    cuda_graph_engine:
      'GPU GigaThread 硬件调度器直接读取驻留在显存中的 CUDA Graph 描述符，层与层之间实现亚微秒级零间隙衔接，这是 vLLM / SGLang / TensorRT-LLM Decode 阶段低延迟的核心武器！'
  };

  return {
    badges: [opt.toUpperCase(), `${m.speedup.toFixed(2)}× 加速`, `HBM 往返 ${m.hbmPasses} 次`],
    title: titleMap[opt],
    subtitle: 'Decoder 单层 5 算子链 (RMSNorm → QKV Proj → RoPE → SwiGLU → Residual Add) 3D 时序剖析',
    eli5: nodeNotes[selectedId] || nodeNotes.sram_mega,
    kpis: [
      { k: '端到端块执行耗时', v: `${m.totalUs.toFixed(1)} µs`, s: `相对 Unfused 提速 ${m.speedup.toFixed(2)}×`, color: opt === 'unfused' ? '#f43f5e' : '#76b900' },
      { k: 'CPU Launch 气泡开销', v: `${m.cpuUs.toFixed(1)} µs`, s: opt === 'cuda_graph' ? '全图单次发射 · 80层均摊 0.4µs' : `${m.launches} 次 Launch × 10 µs/kernel`, color: opt === 'cuda_graph' ? '#22d3ee' : '#a5b4fc' },
      { k: 'HBM 激活张量读写次数', v: `${m.hbmPasses} 次`, s: opt === 'unfused' ? '含 8 次无效中间往返' : '消除 80% 中间 HBM 流量 (5× 降载)', color: opt === 'unfused' ? '#f97316' : '#10b981' },
      { k: 'GPU 有效计算占比', v: `${m.gpuUtilPct.toFixed(1)}%`, s: `GPU 计算 ${m.gpuUs} µs / 总耗时 ${m.totalUs.toFixed(1)} µs`, color: '#38bdf8' }
    ],
    formula: `<code>总延迟</code> = T_GPU + T_Launch = ${m.gpuUs.toFixed(1)} µs + ${m.cpuUs.toFixed(1)} µs = <code>${m.totalUs.toFixed(1)} µs</code><br/>
<code>相对加速比</code> = 140.0 µs / ${m.totalUs.toFixed(1)} µs = <code>${m.speedup.toFixed(2)}×</code><br/>
<code>激活 HBM 往返</code>: Unfused <code>10 passes</code> → Fused <code>2 passes</code> (<code>-80%</code> 中间访存)<br/>
<code>80 层 LLM Decode 累计 Launch</code>: Unfused 400×10µs = <code>4.00 ms</code> → CUDA Graph <code>0.032 ms</code>!`,
    deepPoints: [
      `<b>为什么 Decode 阶段必须开 CUDA Graph：</b>生成单个 Token 时单层 GPU 算力耗时往往只有几十微秒，如果 Python/CPU 每层发射 5–10 个小 Kernel，CPU 发指令的速度甚至赶不上 GPU 算完的速度，导致 GPU 出现大量“空窗气泡”。`,
      `<b>CUDA Graph 的工程约束：</b>捕获图要求张量形状与显存地址静态固定，因此 vLLM/SGLang 会预先按典型 Batch Size（如 1, 2, 4, 8, 16, 32, 64…）分桶（Bucket）捕获多张 Graph 并自动 Padding 命中。`,
      `<b>算子融合边界：</b>逐元素算子（RMSNorm/RoPE/SiLU/Add）极易融合成一个 Triton/CUDA Mega-Kernel；如今借助 Persistent Kernel 与 Warp Specialization，甚至可将 GEMM 与前后激活/AllReduce 融合成单一大内核（Megakernel）。`
    ]
  };
}

// ============================================================================
// INITIALIZE AI INFRA LAB 03
// ============================================================================
createInfraLab({
  labId: 'kernels',
  accent: '#76b900',
  kicker: 'AI INFRA LAB 03 · GPU KERNELS & MEMORY',
  title: 'GPU 底层计算、算子融合与显存优化 3D 实验室',
  initialParams: {
    gpuArch: 'h100',
    enableTma: 1,
    attnAlgo: 'flash2',
    seqLen: 32768,
    dtype: 'nvfp4',
    modelSizeB: 671,
    optLevel: 'unfused'
  },
  modes: [
    {
      id: 'mem_pyramid',
      label: '🏛️ 存储金字塔 + TMA',
      camera: [11.5, 7.2, 13.5],
      target: [0, 3.2, 0],
      controls: [
        {
          key: 'gpuArch',
          label: 'GPU 硬件架构代际',
          type: 'select',
          options: [
            { value: 'h100', label: 'H100 (HBM3)' },
            { value: 'b200', label: 'B200 (HBM3e)' },
            { value: 'rubin', label: 'Rubin (HBM4)' }
          ]
        },
        {
          key: 'enableTma',
          label: 'TMA 异步硬件搬运引擎',
          type: 'select',
          options: [
            { value: 0, label: 'OFF · 经寄存器' },
            { value: 1, label: 'ON · 异步直达 SRAM' }
          ]
        }
      ],
      nodes: [
        { id: 'hbm', name: 'HBM3 / 3e / 4 显存堆叠底座', short: '3.35 → 8.0 → 22.0 TB/s · ~400-600 cyc', color: '#38bdf8', camera: [10.5, 3.2, 11.5], target: [0, 0.9, 0] },
        { id: 'l2', name: 'L2 Unified Cache 片上共享缓存', short: '50 → 126 → 256 MB · ~200 cyc', color: '#60a5fa', camera: [9.5, 4.5, 10.5], target: [0, 2.0, 0] },
        { id: 'sram', name: 'SM Shared Memory / SRAM', short: '32-Bank · ~30-52 TB/s · ~20-30 cyc', color: '#10b981', camera: [8.5, 5.8, 9.5], target: [0, 3.6, 0] },
        { id: 'registers', name: 'Register File 寄存器文件', short: '256 KB/SM · ~1 cycle 零等待', color: '#f59e0b', camera: [7.5, 6.8, 8.2], target: [0, 5.0, 0] },
        { id: 'tensor_core', name: 'Tensor Core 脉动阵列顶点', short: 'WGMMA / UMMA 矩阵乘加引擎', color: '#76b900', camera: [6.5, 8.5, 7.5], target: [0, 6.5, 0] },
        { id: 'tma', name: 'TMA 异步硬件 DMA 旁路', short: 'cp.async.bulk.tensor 绕过寄存器', color: '#22d3ee', camera: [-10.0, 5.5, 9.5], target: [-2.0, 3.0, 0] }
      ],
      build: buildMemPyramid,
      update: updateMemPyramid,
      getInspector: getMemPyramidInspector
    },
    {
      id: 'flash_attn',
      label: '⚡ FlashAttention 1/2/3/4',
      camera: [10.8, 7.0, 13.8],
      target: [0.3, 2.6, 0],
      controls: [
        {
          key: 'attnAlgo',
          label: 'Attention 算子算法演进',
          type: 'select',
          options: [
            { value: 'standard', label: 'Standard O(N²)' },
            { value: 'flash2', label: 'FlashAttn-2' },
            { value: 'flash3_4', label: 'FlashAttn-3/4' }
          ]
        },
        {
          key: 'seqLen',
          label: '序列长度 SeqLen (N)',
          type: 'range',
          min: 2048,
          max: 65536,
          step: 2048,
          format: (v) => `${(v / 1024).toFixed(0)}K (${v.toLocaleString()})`
        }
      ],
      nodes: [
        { id: 'hbm_pool', name: 'HBM 全局显存 (Q/K/V/O)', short: '低速主存，分块流式供给 SM', color: '#38bdf8', camera: [-9.5, 4.5, 11.0], target: [-2.0, 0.8, 0] },
        { id: 'score_matrix', name: 'N×N 注意力分数矩阵 S/P', short: 'Standard 64 GiB @ 32K vs Flash 0 GiB', color: '#f43f5e', camera: [7.5, 4.5, 9.5], target: [1.5, 1.5, 0] },
        { id: 'sram_tile', name: '片上 SRAM 分块计算舱', short: 'B_r×B_c Tiling 全融合驻留', color: '#76b900', camera: [8.5, 7.2, 10.5], target: [0, 4.6, 0] },
        { id: 'online_softmax', name: 'Online Softmax 动态重缩放', short: '实时更新 running max mᵢ 与 lᵢ', color: '#f59e0b', camera: [4.5, 7.2, 8.8], target: [0, 5.0, 0] },
        { id: 'warp_spec', name: 'FA-3/4 Warp Specialization', short: 'Producer TMA ∥ Consumer WGMMA', color: '#22d3ee', camera: [6.5, 9.2, 10.2], target: [0, 6.2, -1.2] }
      ],
      build: buildFlashAttn,
      update: updateFlashAttn,
      getInspector: getFlashAttnInspector
    },
    {
      id: 'quantization',
      label: '🔬 微块量化 NVFP4/MXFP4',
      camera: [8.8, 6.2, 12.8],
      target: [0.6, 2.3, 0],
      controls: [
        {
          key: 'dtype',
          label: '量化数据精度格式',
          type: 'select',
          options: [
            { value: 'bf16', label: 'BF16 (16b)' },
            { value: 'fp8', label: 'FP8 (8b)' },
            { value: 'mxfp4', label: 'MXFP4 (4.25b)' },
            { value: 'nvfp4', label: 'NVFP4 (4.50b)' }
          ]
        },
        {
          key: 'modelSizeB',
          label: '模型总参数量 (Billion)',
          type: 'range',
          min: 70,
          max: 671,
          step: 1,
          format: (v) => `${v}B 参数`
        }
      ],
      nodes: [
        { id: 'bit_dissection', name: '32 元素位级 3D 解剖', short: 'Sign(红) · Exp(橙) · Mantissa(蓝)', color: '#38bdf8', camera: [-1.5, 5.2, 10.5], target: [-1.8, 1.5, 0] },
        { id: 'scale_capsule', name: '微块共享 Scale 胶囊', short: 'E8M0/32 vs E4M3/16 + FP32', color: '#76b900', camera: [-1.2, 7.6, 9.5], target: [-1.8, 3.8, 0] },
        { id: 'hbm_volume', name: 'HBM 权重显存压缩仓', short: '直观对比 BF16 基准 3.56× 瘦身', color: '#f59e0b', camera: [10.5, 5.2, 8.8], target: [5.4, 2.5, 0] },
        { id: 'outlier_shield', name: '离群值与微块精度保护', short: 'Block 16 减半离群值波及半径', color: '#a855f7', camera: [6.5, 6.2, 11.5], target: [0.5, 2.4, 0] }
      ],
      build: buildQuantization,
      update: updateQuantization,
      getInspector: getQuantizationInspector
    },
    {
      id: 'kernel_fusion',
      label: '🔗 算子融合 & CUDA Graph',
      camera: [0.8, 6.8, 14.5],
      target: [0, 2.2, 0],
      controls: [
        {
          key: 'optLevel',
          label: '底层算子与图执行优化级别',
          type: 'select',
          options: [
            { value: 'unfused', label: 'Unfused 逐算子' },
            { value: 'fused', label: 'Fused 融合大算子' },
            { value: 'cuda_graph', label: 'Fused + CUDA Graph' }
          ]
        }
      ],
      nodes: [
        { id: 'cpu_launch', name: 'CPU Host Stream 发射轨道', short: '每次 Launch ~5-15 µs 气泡开销', color: '#818cf8', camera: [-4.5, 7.5, 11.5], target: [-1.5, 4.4, 0] },
        { id: 'sram_mega', name: 'SM SRAM 融合大算子执行层', short: 'RMSNorm→QKV→RoPE→SwiGLU→Add', color: '#76b900', camera: [0.5, 5.5, 12.2], target: [0, 2.5, 0] },
        { id: 'hbm_spikes', name: 'HBM 显存往返尖峰检测', short: '10 次往返 → 2 次 (-80% I/O)', color: '#f43f5e', camera: [5.5, 3.8, 11.5], target: [0, 1.2, 0] },
        { id: 'cuda_graph_engine', name: 'CUDA Graph 硬件命令引擎', short: '单次捕获回放 · 99.2% GPU 满载', color: '#22d3ee', camera: [-6.5, 5.5, 10.5], target: [-3.5, 2.5, 0] }
      ],
      build: buildKernelFusion,
      update: updateKernelFusion,
      getInspector: getKernelFusionInspector
    }
  ]
});
