import * as THREE from 'three';
import { createBadgeTexture, createSiliconDieMaterial } from '../../utils/materials.js';
import {
  createBeveledBox,
  createVRMStageBank,
  createDieMLCCRing,
  createTorxScrewCluster,
  createUQDValve,
  createOSFPCageRow,
  createSmoothPipe
} from '../../utils/realisticParts.js';

// Authentic 3D Studio Models for Cerebras CS-3 / Wafer-Scale Engine 3 (WSE-3)
// Palette: Cerebras Solar Gold (#f59e0b / #fbbf24) · Deep Obsidian (#0b0f18) · Electric Violet (#a855f7)
// 4 Interactive Views:
//   1. wafer_hero       — WSE-3 Monolithic Silicon Wafer Exploded View (46,225 mm², 215×215 mm cut from 300mm wafer)
//   2. scale_compare    — True-to-Scale Silicon Shock View: 1× WSE-3 (46,225 mm²) vs 1× Reticle-Limit GPU (~814 mm², 56.8× larger!)
//   3. cs3_chassis      — 15U Liquid-Cooled CS-3 System Chassis (23 kW, internal closed-loop liquid heat exchanger, 12× 100GbE I/O, vertical wafer chamber)
//   4. weight_streaming — Disaggregated Weight-Streaming Cluster (MemoryX 4TB–1.2PB → SwarmX → CS-3 array up to 2,048 systems = 256 EF sparse)

function tag(obj, meta) {
  obj.traverse((c) => { if (c.isMesh) c.userData = { ...c.userData, ...meta }; });
  obj.userData = { ...obj.userData, ...meta };
}

function makeExploder() {
  const list = [];
  return {
    add(obj, off) { list.push({ obj, base: obj.position.clone(), off: off.clone() }); },
    apply(a) { for (const i of list) i.obj.position.copy(i.base).addScaledVector(i.off, a); }
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

function createWse3WaferTexture() {
  const { canvas, ctx } = makeCanvas(1024, 1024);

  // High-contrast deep obsidian/gold/violet photolithographic silicon base
  const bg = ctx.createLinearGradient(0, 0, 1024, 1024);
  bg.addColorStop(0, '#140f08');
  bg.addColorStop(0.26, '#362308');
  bg.addColorStop(0.50, '#130e2a');
  bg.addColorStop(0.75, '#2b1808');
  bg.addColorStop(1, '#0e0a1d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // Diagonal diffraction rainbow wafer glint bands
  const sheen = ctx.createLinearGradient(0, 1024, 1024, 0);
  sheen.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
  sheen.addColorStop(0.28, 'rgba(56, 189, 248, 0.20)');
  sheen.addColorStop(0.50, 'rgba(168, 85, 247, 0.30)');
  sheen.addColorStop(0.72, 'rgba(251, 191, 36, 0.32)');
  sheen.addColorStop(1, 'rgba(244, 114, 182, 0.20)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 1024, 1024);

  // 84 Reticle Die Grid (7 cols × 12 rows = 84 stitched reticle tiles across 215×215 mm)
  const pad = 38;
  const inner = 1024 - pad * 2;
  const cols = 7;
  const rows = 12;
  const cw = inner / cols;
  const ch = inner / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = pad + c * cw;
      const y = pad + r * ch;
      const alt = (r + c) % 2 === 0;
      // High-contrast reticle die substrate fill
      ctx.fillStyle = alt ? 'rgba(245, 158, 11, 0.20)' : 'rgba(139, 92, 246, 0.19)';
      ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);

      // Sub-reticle SLAC core + SRAM macro checkerboard
      for (let sr = 0; sr < 4; sr++) {
        for (let sc = 0; sc < 4; sc++) {
          const isSram = (sr + sc) % 2 === 0;
          ctx.fillStyle = isSram
            ? (alt ? 'rgba(253, 224, 71, 0.30)' : 'rgba(196, 181, 253, 0.28)')
            : 'rgba(12, 16, 28, 0.45)';
          ctx.fillRect(
            x + 6 + sc * ((cw - 12) / 4),
            y + 6 + sr * ((ch - 12) / 4),
            (cw - 18) / 4,
            (ch - 18) / 4
          );
        }
      }

      // Crisp metallic gold inter-reticle stitch scribe lines
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.88)';
      ctx.lineWidth = 2.0;
      ctx.strokeRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
    }
  }

  // Luminous violet 2D Mesh bus conduits crossing reticle scribe boundaries
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.65)';
  ctx.lineWidth = 2.2;
  for (let c = 1; c < cols; c++) {
    const x = pad + c * cw;
    ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, 1024 - pad); ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    const y = pad + r * ch;
    ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(1024 - pad, y); ctx.stroke();
  }

  // Perimeter gold micro-bond pad array ring
  ctx.fillStyle = '#facc15';
  for (let p = 24; p < 1000; p += 10) {
    ctx.fillRect(p, 14, 5, 16);
    ctx.fillRect(p, 994, 5, 16);
    ctx.fillRect(14, p, 16, 5);
    ctx.fillRect(994, p, 16, 5);
  }
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 1004, 1004);

  // Subtle etched engineering header strip
  ctx.fillStyle = 'rgba(6, 9, 16, 0.84)';
  ctx.fillRect(184, 448, 656, 128);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.strokeRect(184, 448, 656, 128);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fcd34d';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('CEREBRAS WSE-3', 512, 498);
  ctx.fillStyle = '#f3e8ff';
  ctx.font = 'bold 21px monospace';
  ctx.fillText('46,225 mm² · 5nm · 4T TRANSISTORS · 900K CORES', 512, 532);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '600 18px monospace';
  ctx.fillText('44 GB ON-CHIP SRAM @ 21 PB/s  |  214 Pb/s MESH', 512, 560);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Matching 84-reticle photolithography bump map so grazing studio light catches every stitched die trench!
function createWse3BumpMap() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#525252';
  ctx.fillRect(0, 0, 512, 512);
  const pad = 19;
  const inner = 512 - pad * 2;
  const cols = 7;
  const rows = 12;
  const cw = inner / cols;
  const ch = inner / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = pad + c * cw;
      const y = pad + r * ch;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#a8a8a8' : '#949494';
      ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
      ctx.fillStyle = '#d4d4d4';
      for (let sr = 0; sr < 3; sr++) {
        for (let sc = 0; sc < 3; sc++) {
          ctx.fillRect(x + 4 + sc * ((cw - 8) / 3), y + 4 + sr * ((ch - 8) / 3), (cw - 14) / 3, (ch - 14) / 3);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  return tex;
}

function createElastomerTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#15121e';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 12; y < 504; y += 16) {
    for (let x = 12; x < 504; x += 16) {
      ctx.fillStyle = (x + y) % 32 === 0 ? '#f59e0b' : '#b45309';
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 496);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createColdPlateTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#162030');
  grad.addColorStop(0.5, '#1e2c42');
  grad.addColorStop(1, '#101826');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Micro-channel coolant manifolds
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 4;
  for (let y = 28; y < 488; y += 24) {
    ctx.beginPath(); ctx.moveTo(28, y); ctx.lineTo(484, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, 476, 476);

  // Mounting torque bolts
  ctx.fillStyle = '#94a3b8';
  for (const bx of [36, 256, 476]) {
    for (const by of [36, 256, 476]) {
      if (bx === 256 && by === 256) continue;
      ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlinthRulerTexture() {
  const { canvas, ctx } = makeCanvas(1024, 512);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 1024, 512);

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 1024; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
  }
  for (let y = 0; y < 512; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 996, 484);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('1× CEREBRAS WSE-3: 46,225 mm² (215×215 mm)', 42, 472);

  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('1× RETICLE GPU: ~814 mm² (56.8× SMALLER!)', 575, 472);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCerebrasViews(mats) {
  const solarGold = new THREE.MeshPhysicalMaterial({
    color: 0xe6b94c,
    emissive: 0x92400e,
    emissiveIntensity: 0.28,
    metalness: 0.94,
    roughness: 0.20,
    clearcoat: 0.38,
    clearcoatRoughness: 0.18
  });
  const solarGoldBright = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.15,
    metalness: 0.45,
    roughness: 0.2
  });
  const electricViolet = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x7e22ce,
    emissiveIntensity: 0.65,
    metalness: 0.45,
    roughness: 0.24
  });
  const obsidianShell = new THREE.MeshPhysicalMaterial({
    color: 0x111520,
    metalness: 0.84,
    roughness: 0.34,
    clearcoat: 0.18,
    clearcoatRoughness: 0.38
  });
  const obsidianXray = new THREE.MeshPhysicalMaterial({
    color: 0x241d38,
    metalness: 0.18,
    roughness: 0.18,
    transparent: true,
    opacity: 0.16,
    depthWrite: false
  });
  const titaniumMat = new THREE.MeshPhysicalMaterial({
    color: 0x526075,
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.22,
    clearcoatRoughness: 0.26
  });
  const braidedCoolantMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d2534,
    metalness: 0.56,
    roughness: 0.42,
    clearcoat: 0.20
  });

  // Jaw-dropping photorealistic iridescent WSE-3 monolithic silicon wafer shader!
  const wse3WaferMat = new THREE.MeshPhysicalMaterial({
    map: createWse3WaferTexture(),
    bumpMap: createWse3BumpMap(),
    bumpScale: 0.005,
    metalness: 0.78,
    roughness: 0.12,
    iridescence: 1.0,
    iridescenceIOR: 1.85,
    iridescenceThicknessRange: [180, 560],
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    emissive: 0x261404,
    emissiveIntensity: 0.24
  });
  const elastomerMat = new THREE.MeshPhysicalMaterial({
    map: createElastomerTexture(),
    metalness: 0.42,
    roughness: 0.48,
    clearcoat: 0.22
  });
  const coldPlateMat = new THREE.MeshPhysicalMaterial({
    map: createColdPlateTexture(),
    metalness: 0.88,
    roughness: 0.22,
    clearcoat: 0.28,
    clearcoatRoughness: 0.22
  });
  const reticleGpuMat = createSiliconDieMaterial('RETICLE GPU', '~814 mm²', '1× DIE LIMIT', 'EXT. HBM4 ~22TB/s', '#38bdf8');
  const cs3BadgeMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('CEREBRAS CS-3', '15U · WSE-3 · 23 kW', '#f59e0b'),
    roughness: 0.32,
    metalness: 0.45
  });
  const memoryxBadgeMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('MEMORYX', '4 TB – 1.2 PB · 24T', '#a855f7'),
    roughness: 0.32,
    metalness: 0.45
  });
  const swarmxBadgeMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('SWARMX FABRIC', 'UP TO 2,048× CS-3', '#f59e0b'),
    roughness: 0.32,
    metalness: 0.45
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    map: createPlinthRulerTexture(),
    metalness: 0.45,
    roughness: 0.55
  });

  // Reusable compact 15U CS-3 Chassis builder (for weight_streaming cluster view)
  function createCompactCs3() {
    const g = new THREE.Group();
    const W = 0.86, H = 1.06, D = 1.22;
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), obsidianShell);
    body.position.set(0, H / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(W + 0.015, H - 0.04, 0.03), mats.bezelVent);
    bezel.position.set(0, H / 2, D / 2 + 0.015);
    g.add(bezel);

    // Signature Cerebras Solar Gold light bars
    for (const ly of [0.16, 0.53, 0.90]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.022, 0.032), solarGoldBright);
      bar.position.set(0, ly, D / 2 + 0.026);
      g.add(bar);
    }
    // Glowing mini wafer inspection window on side/front
    const waferGlow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.02), wse3WaferMat);
    waferGlow.position.set(0, 0.53, D / 2 + 0.032);
    g.add(waferGlow);

    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 0.02), cs3BadgeMat);
    badge.position.set(0, H - 0.10, D / 2 + 0.035);
    g.add(badge);

    return g;
  }

  // ===========================================================================
  // VIEW 1: WSE-3 MONOLITHIC SILICON WAFER EXPLODED VIEW
  // Exact 1:100 mm scale: 215×215 mm = 2.15×2.15 units inscribed inside 300mm (r=1.50) circle!
  // ===========================================================================
  function buildWaferHero() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    // Reference 300mm Wafer Circular Outline (shows why 215×215 mm is the largest square cut from 300mm wafer!)
    const waferRingGeo = new THREE.RingGeometry(1.485, 1.515, 72);
    const waferRing = new THREE.Mesh(
      waferRingGeo,
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
    );
    waferRing.rotation.x = -Math.PI / 2;
    waferRing.position.set(0, 0.18, 0);
    root.add(waferRing);

    const waferDiscGhost = new THREE.Mesh(
      new THREE.CircleGeometry(1.49, 72),
      new THREE.MeshBasicMaterial({ color: 0xa855f7, side: THREE.DoubleSide, transparent: true, opacity: 0.06, depthWrite: false })
    );
    waferDiscGhost.rotation.x = -Math.PI / 2;
    waferDiscGhost.position.set(0, 0.175, 0);
    root.add(waferDiscGhost);
    exp.add(waferRing, new THREE.Vector3(0, 0.14, 0));
    exp.add(waferDiscGhost, new THREE.Vector3(0, 0.14, 0));

    // Layer 1 (Top): Machined Titanium/Copper Micro-Channel Liquid Cold Plate, Torx Torque Ring & UQD Couplers
    const coldPlateGroup = new THREE.Group();
    const plate = createBeveledBox(2.28, 0.088, 2.28, 0.05, 0.014, titaniumMat);
    plate.position.set(0, 0.34, 0);
    coldPlateGroup.add(plate);
    xrayTargets.push(plate);

    // Flush micro-channel top plate overlay carrying crisp channel lithography
    const plateTop = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.010, 2.14), coldPlateMat);
    plateTop.position.set(0, 0.386, 0);
    coldPlateGroup.add(plateTop);
    xrayTargets.push(plateTop);

    // CNC beveled copper micro-channel heat-spreader sub-plate
    const cuBase = createBeveledBox(2.20, 0.036, 2.20, 0.04, 0.008, mats.copper);
    cuBase.position.set(0, 0.282, 0);
    coldPlateGroup.add(cuBase);

    // 16-point precision Torx torque clamping bolt array around titanium cold-plate perimeter
    const cpScrewCoords = [];
    for (let i = -2; i <= 2; i++) {
      cpScrewCoords.push([i * 0.50, 0.394, -1.04]);
      cpScrewCoords.push([i * 0.50, 0.394,  1.04]);
    }
    for (let i = -1; i <= 1; i++) {
      cpScrewCoords.push([-1.04, 0.394, i * 0.50]);
      cpScrewCoords.push([ 1.04, 0.394, i * 0.50]);
    }
    coldPlateGroup.add(createTorxScrewCluster(cpScrewCoords, 0.024, mats));

    // Dual coolant manifolds (blue supply / red return) terminated with Stäubli UQD quick-disconnects!
    const inletPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.34, 18), mats.coolantBlue);
    inletPipe.rotation.z = Math.PI / 2;
    inletPipe.position.set(0, 0.43, 0.96);
    const outletPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.34, 18), mats.coolantRed);
    outletPipe.rotation.z = Math.PI / 2;
    outletPipe.position.set(0, 0.43, -0.96);
    coldPlateGroup.add(inletPipe, outletPipe);

    for (const sx of [-1, 1]) {
      const uqdIn = createUQDValve(0x0284c7, 1.35, mats);
      uqdIn.rotation.z = sx * -Math.PI / 2;
      uqdIn.position.set(sx * 1.18, 0.43, 0.96);
      const uqdOut = createUQDValve(0xe11d48, 1.35, mats);
      uqdOut.rotation.z = sx * -Math.PI / 2;
      uqdOut.position.set(sx * 1.18, 0.43, -0.96);
      coldPlateGroup.add(uqdIn, uqdOut);
    }

    for (let m = -3; m <= 3; m++) {
      const rib = createBeveledBox(0.052, 0.048, 1.84, 0.008, 0.004, mats.qdSteel);
      rib.position.set(m * 0.30, 0.415, 0);
      coldPlateGroup.add(rib);
    }
    root.add(coldPlateGroup);
    exp.add(coldPlateGroup, new THREE.Vector3(0, 0.78, 0));
    tag(coldPlateGroup, {
      partId: 'wse_coldplate',
      specKey: 'wse_coldplate',
      label: 'WSE-3 钛/铜微通道直触液冷板 & Torx 压环',
      subLabel: '覆盖 215×215 mm 整片晶圆 · 闭环直冷带走 23 kW 热量'
    });
    interactiveGroups.set('wse_coldplate', coldPlateGroup);

    // Layer 2: Monolithic WSE-3 Silicon Wafer (215×215 mm = 2.15×2.15 units -> 46,225 mm²!) + Golden Bond-Pad Bezel
    const waferGroup = new THREE.Group();
    const waferCarrier = createBeveledBox(2.22, 0.028, 2.22, 0.022, 0.006, obsidianShell);
    waferCarrier.position.set(0, 0.168, 0);
    waferGroup.add(waferCarrier);

    const waferSlab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.032, 2.15), wse3WaferMat);
    waferSlab.position.set(0, 0.186, 0);
    waferSlab.castShadow = true;
    waferSlab.receiveShadow = true;
    waferGroup.add(waferSlab);

    // Chamfered Golden Perimeter Bond-Pad Bezel framing all 4 edges of the 215×215mm wafer!
    const bezelT = 0.036, bezelH = 0.024;
    const bN = createBeveledBox(2.22, bezelH, bezelT, 0.008, 0.004, solarGold);
    bN.position.set(0, 0.194, -1.092);
    const bS = createBeveledBox(2.22, bezelH, bezelT, 0.008, 0.004, solarGold);
    bS.position.set(0, 0.194,  1.092);
    const bW = createBeveledBox(bezelT, bezelH, 2.15, 0.008, 0.004, solarGold);
    bW.position.set(-1.092, 0.194, 0);
    const bE = createBeveledBox(bezelT, bezelH, 2.15, 0.008, 0.004, solarGold);
    bE.position.set( 1.092, 0.194, 0);
    waferGroup.add(bN, bS, bW, bE);

    // Dense perimeter micro-bond pad capacitor ring
    const bondRing = createDieMLCCRing(1.095, 36, 0.208, mats);
    waferGroup.add(bondRing);

    root.add(waferGroup);
    exp.add(waferGroup, new THREE.Vector3(0, 0.14, 0));
    tag(waferGroup, {
      partId: 'wse_silicon',
      specKey: 'wse_silicon',
      targetMode: 'scale_compare',
      label: 'Cerebras WSE-3 单体巨型硅片 (46,225 mm²)',
      subLabel: 'TSMC 5nm · 4 万亿晶体管 · 900,000 SLAC 核 · 44 GB SRAM @ 21 PB/s · 双击看 56.8× 尺比'
    });
    interactiveGroups.set('wse_silicon', waferGroup);

    // Layer 2B: Luminous On-Wafer 2D Mesh Fabric Layer (214 Pb/s = 26.75 PB/s)
    const meshGroup = new THREE.Group();
    const meshMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.72 });
    for (let i = -3; i <= 3; i++) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.008, 0.012), meshMat);
      hBar.position.set(0, 0.22, i * 0.30);
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 2.08), meshMat);
      vBar.position.set(i * 0.30, 0.22, 0);
      meshGroup.add(hBar, vBar);
    }
    root.add(meshGroup);
    exp.add(meshGroup, new THREE.Vector3(0, 0.38, 0));
    tag(meshGroup, {
      partId: 'wse_mesh_layer',
      specKey: 'wse_mesh_layer',
      label: '片上 2D Mesh 无缝互连网格 (214 Pb/s)',
      subLabel: '214 Pb/s (= 26.75 PB/s) 跨光罩金属布线 · 全片 90 万核零跳出'
    });
    interactiveGroups.set('wse_mesh_layer', meshGroup);

    // Layer 3: Realistic Elastomeric CTE Interposer Matrix + Compression Seal Frame + Gold Guide Dowels
    const elastomerGroup = new THREE.Group();
    const elasFrame = createBeveledBox(2.26, 0.044, 2.26, 0.04, 0.008, obsidianShell);
    elasFrame.position.set(0, 0.056, 0);
    const elasPad = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.050, 2.14), elastomerMat);
    elasPad.position.set(0, 0.060, 0);
    elastomerGroup.add(elasFrame, elasPad);
    // Gold-plated precision alignment dowels with stainless compression collars on 4 corners
    for (const cx of [-1.06, 1.06]) {
      for (const cz of [-1.06, 1.06]) {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.048, 16), mats.qdSteel);
        collar.position.set(cx, 0.058, cz);
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.11, 14), solarGold);
        pin.position.set(cx, 0.068, cz);
        elastomerGroup.add(collar, pin);
      }
    }
    root.add(elastomerGroup);
    exp.add(elastomerGroup, new THREE.Vector3(0, -0.22, 0));
    tag(elastomerGroup, {
      partId: 'wse_elastomer',
      specKey: 'wse_elastomer',
      label: '柔性弹性体互连垫层 (Elastomeric Interposer)',
      subLabel: '吸收 21.5 cm 硅片与 PCB 间热膨胀系数 (CTE) 失配应力'
    });
    interactiveGroups.set('wse_elastomer', elastomerGroup);

    // Layer 4: Multi-Layer System PCB & Multi-Phase Vertical VRM Power-Delivery Array (23 kW)
    const pcbGroup = new THREE.Group();
    const sysPcb = createBeveledBox(2.46, 0.072, 2.46, 0.045, 0.010, mats.pcbBianca);
    sysPcb.position.set(0, -0.08, 0);
    pcbGroup.add(sysPcb);

    // Perimeter Torx mounting studs on the vertical power delivery PCB
    pcbGroup.add(createTorxScrewCluster([
      [-1.14, -0.040, -1.14], [1.14, -0.040, -1.14],
      [-1.14, -0.040,  1.14], [1.14, -0.040,  1.14],
      [0, -0.040, -1.14], [0, -0.040, 1.14]
    ], 0.022, mats));

    // Top-perimeter multi-phase VRM ferrite choke banks surrounding the interposer landing pad
    for (const pz of [-1.14, 1.14]) {
      const topVrm = createVRMStageBank(10, 0.185, mats, 'x');
      topVrm.scale.set(0.92, 0.85, 0.85);
      topVrm.position.set(0, -0.044, pz * 0.96);
      pcbGroup.add(topVrm);
    }

    // Underside dense perpendicular multi-phase VRM power-delivery rows + solid copper vertical feeder blocks
    for (let r = -2; r <= 2; r++) {
      const vrmRow = createVRMStageBank(9, 0.21, mats, 'x');
      vrmRow.rotation.x = Math.PI; // Components mount downward from PCB underside!
      vrmRow.scale.set(1.05, 1.45, 1.15);
      vrmRow.position.set(0, -0.118, r * 0.42);
      pcbGroup.add(vrmRow);

      for (const cx of [-0.62, 0, 0.62]) {
        const cuSlug = createBeveledBox(0.24, 0.095, 0.18, 0.014, 0.004, mats.copper);
        cuSlug.position.set(cx, -0.188, r * 0.42);
        pcbGroup.add(cuSlug);
      }
    }
    for (const bx of [-1.16, 1.16]) {
      const busbar = createBeveledBox(0.088, 0.19, 2.38, 0.014, 0.005, solarGold);
      busbar.position.set(bx, -0.18, 0);
      pcbGroup.add(busbar);
    }
    root.add(pcbGroup);
    exp.add(pcbGroup, new THREE.Vector3(0, -0.68, 0));
    tag(pcbGroup, {
      partId: 'wse_pcb_vrm',
      specKey: 'wse_pcb_vrm',
      targetMode: 'cs3_chassis',
      label: '多层垂直供电 PCB & 多相 VRM 功率背板',
      subLabel: '23 kW 垂直贯穿硅背均匀供电 · 双击进入 15U CS-3 液冷机箱'
    });
    interactiveGroups.set('wse_pcb_vrm', pcbGroup);

    // Animated 2D Mesh On-Wafer Pulse Packets (214 Pb/s) + Coolant Micro-Channel Particles
    const meshParticles = [];
    const mpGeo = new THREE.SphereGeometry(0.024, 8, 8);
    for (let i = 0; i < 16; i++) {
      const isX = i % 2 === 0;
      const lane = ((Math.floor(i / 2) % 7) - 3) * 0.30;
      const m = new THREE.Mesh(mpGeo, new THREE.MeshBasicMaterial({ color: isX ? 0xfbbf24 : 0xc084fc }));
      meshGroup.add(m);
      meshParticles.push({ m, isX, lane, t: (i * 0.19) % 1, dir: i < 8 ? 1 : -1 });
    }

    const coolParticles = [];
    const cpGeo = new THREE.SphereGeometry(0.026, 8, 8);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(cpGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      coldPlateGroup.add(m);
      coolParticles.push({ m, laneX: ((i % 7) - 3) * 0.30, t: (i * 0.17) % 1 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.55,
      defaultCamera: { pos: new THREE.Vector3(3.45, 2.55, 3.65), target: new THREE.Vector3(0, 0.18, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(3.45, 2.55, 3.65), target: new THREE.Vector3(0, 0.18, 0) },
        front: { pos: new THREE.Vector3(0, 0.95, 4.45), target: new THREE.Vector3(0, 0.16, 0) },
        rear: { pos: new THREE.Vector3(0, 1.05, -4.45), target: new THREE.Vector3(0, 0.16, 0) },
        side: { pos: new THREE.Vector3(4.55, 0.85, 0.1), target: new THREE.Vector3(0, 0.16, 0) },
        top: { pos: new THREE.Vector3(0, 5.1, 0.38), target: new THREE.Vector3(0, 0.1, 0) }
      },
      callouts: [
        { id: 'wse_coldplate', specKey: 'wse_coldplate', label: '微通道液冷板 (23 kW)', pos: new THREE.Vector3(0, 1.25, 0.85) },
        { id: 'wse_silicon', specKey: 'wse_silicon', mode: 'scale_compare', label: 'WSE-3 单体硅片 (46,225 mm²)', pos: new THREE.Vector3(-0.92, 0.42, 0.65) },
        { id: 'wse_mesh_layer', specKey: 'wse_mesh_layer', label: '2D Mesh 网格 (214 Pb/s = 26.75 PB/s)', pos: new THREE.Vector3(0.88, 0.62, -0.45) },
        { id: 'wse_elastomer', specKey: 'wse_elastomer', label: '柔性弹性体 CTE 缓冲垫', pos: new THREE.Vector3(-0.95, -0.18, 0.4) },
        { id: 'wse_pcb_vrm', specKey: 'wse_pcb_vrm', mode: 'cs3_chassis', label: '垂直供电 PCB & VRM 背板', pos: new THREE.Vector3(0.88, -0.66, 0.45) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) {
        plate.material = on ? obsidianXray : titaniumMat;
        plateTop.material = on ? obsidianXray : coldPlateMat;
      },
      update(dt, showCool, showMesh) {
        const cIn = new THREE.Color(0x38bdf8);
        const cOut = new THREE.Color(0xf43f5e);
        for (const p of coolParticles) {
          p.m.visible = showCool;
          if (!showCool) continue;
          p.t = (p.t + dt * 0.42) % 1;
          p.m.position.set(p.laneX, 0.44, THREE.MathUtils.lerp(0.92, -0.92, p.t));
          p.m.material.color.lerpColors(cIn, cOut, p.t);
        }
        for (const p of meshParticles) {
          p.m.visible = showMesh;
          if (!showMesh) continue;
          p.t = (p.t + dt * 0.55 * p.dir + 1) % 1;
          const v = THREE.MathUtils.lerp(-1.02, 1.02, p.t);
          p.m.position.set(p.isX ? v : p.lane, 0.235, p.isX ? p.lane : v);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 2: TRUE-TO-SCALE SILICON SHOCK VIEW (56.8× AREA DIFFERENCE!)
  // 1× WSE-3 (215×215 mm = 46,225 mm²) vs 1× Reticle-Limit GPU (~28.53×28.53 mm = ~814 mm²)
  // ===========================================================================
  function buildScaleCompare() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // Precision Calibration Plinth with Champagne-Gold Chamfered Studio Trim
    const plinthBase = createBeveledBox(4.74, 0.11, 2.90, 0.05, 0.012, obsidianShell);
    plinthBase.position.set(0.15, -0.068, 0);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.024, 2.78), plinthMat);
    plinth.position.set(0.15, -0.008, 0);
    plinth.receiveShadow = true;
    root.add(plinthBase, plinth);

    // 1. WSE-3 Monolithic Wafer (Exact 2.15 × 2.15 units = 46,225 mm²) + Chamfered Carrier + Golden Bond-Pad Bezel
    const wseGroup = new THREE.Group();
    const waferRing = new THREE.Mesh(
      new THREE.RingGeometry(1.485, 1.515, 72),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.48 })
    );
    waferRing.rotation.x = -Math.PI / 2;
    waferRing.position.set(-0.62, 0.015, 0);
    wseGroup.add(waferRing);

    const wseBase = createBeveledBox(2.26, 0.052, 2.26, 0.04, 0.010, obsidianShell);
    wseBase.position.set(-0.62, 0.036, 0);
    const wseGoldBezel = createBeveledBox(2.20, 0.026, 2.20, 0.024, 0.006, solarGold);
    wseGoldBezel.position.set(-0.62, 0.068, 0);
    const wseDie = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.034, 2.15), wse3WaferMat);
    wseDie.position.set(-0.62, 0.082, 0);
    wseDie.castShadow = true;
    const wseCornerPins = createTorxScrewCluster([
      [-1.71, 0.066, -1.09], [0.47, 0.066, -1.09],
      [-1.71, 0.066,  1.09], [0.47, 0.066,  1.09]
    ], 0.018, mats);
    wseGroup.add(wseBase, wseGoldBezel, wseDie, wseCornerPins);
    root.add(wseGroup);
    exp.add(wseGroup, new THREE.Vector3(-0.12, 0.08, 0));
    tag(wseGroup, {
      partId: 'cmp_wse3_wafer',
      specKey: 'wse_silicon',
      targetMode: 'wafer_hero',
      label: '1× Cerebras WSE-3 (46,225 mm² · 56.8×)',
      subLabel: '215×215 mm 整片晶圆 · 44 GB 片上 SRAM @ 21 PB/s · 双击看爆炸堆栈'
    });
    interactiveGroups.set('cmp_wse3_wafer', wseGroup);

    // 2. Hovering 56.8× Reticle-Grid Ghost Overlay (7×8 reticle cells of exact 0.285×0.285 size!)
    const gridGroup = new THREE.Group();
    const cellMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
    const cellEdgeMat = new THREE.LineBasicMaterial({ color: 0xe9d5ff, transparent: true, opacity: 0.8 });
    const cellGeo = new THREE.PlaneGeometry(0.272, 0.272);
    const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.282, 0.012, 0.282));
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const cx = -0.62 - 0.90 + c * 0.30;
        const cz = -0.90 + r * 0.30;
        const tile = new THREE.Mesh(cellGeo, cellMat);
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(cx, 0.14, cz);
        const wire = new THREE.LineSegments(edgeGeo, cellEdgeMat);
        wire.position.set(cx, 0.145, cz);
        gridGroup.add(tile, wire);
      }
    }
    root.add(gridGroup);
    exp.add(gridGroup, new THREE.Vector3(-0.12, 0.56, 0));
    tag(gridGroup, {
      partId: 'cmp_grid_ghost',
      specKey: 'cmp_reticle_math',
      label: '56.8× 光罩极限网格对照层',
      subLabel: '46,225 mm² ÷ ~814 mm² ≈ 56.8 颗标准光罩极限 GPU 面积！'
    });
    interactiveGroups.set('cmp_grid_ghost', gridGroup);

    // 3. 1× Conventional Reticle-Limit GPU Die (~814 mm² -> exact 0.285 × 0.285 units!) with Iridescent Silicon & Chamfered Substrate
    const gpuGroup = new THREE.Group();
    // Chamfered organic BGA package substrate (~75×75mm -> 0.68×0.68 units) + gold BGA trim + SMD MLCC ring
    const gpuSub = createBeveledBox(0.68, 0.036, 0.68, 0.025, 0.008, mats.b300Substrate);
    gpuSub.position.set(1.58, 0.026, 0);
    const gpuGoldTrim = createBeveledBox(0.70, 0.012, 0.70, 0.026, 0.004, mats.nvGold);
    gpuGoldTrim.position.set(1.58, 0.008, 0);
    const gpuMlcc = createDieMLCCRing(0.285, 10, 0.048, mats);
    gpuMlcc.position.set(1.58, 0, 0);
    gpuGroup.add(gpuSub, gpuGoldTrim, gpuMlcc);

    // Chamfered silicon die base + iridescent reticle-limit silicon lithography top face
    const gpuDieBase = createBeveledBox(0.288, 0.034, 0.288, 0.008, 0.004, obsidianShell);
    gpuDieBase.position.set(1.58, 0.058, 0);
    const gpuDie = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.014, 0.285), reticleGpuMat);
    gpuDie.position.set(1.58, 0.078, 0);
    gpuDie.castShadow = true;
    gpuGroup.add(gpuDieBase, gpuDie);

    // 8 surrounding visibly-laminated HBM stacks around the tiny reticle GPU die
    for (const sx of [-0.21, 0.21]) {
      for (let i = 0; i < 4; i++) {
        const hz = -0.15 + i * 0.10;
        const hbm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.034, 0.068), mats.hbmStack);
        hbm.position.set(1.58 + sx, 0.058, hz);
        const hbmTop = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.005, 0.064), mats.qdSteel);
        hbmTop.position.set(1.58 + sx, 0.077, hz);
        gpuGroup.add(hbm, hbmTop);
      }
    }
    // Luminous cyan beacon ring so the tiny ~814 mm² die stands out cleanly next to the giant wafer
    const gpuRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.45, 48),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
    );
    gpuRing.rotation.x = -Math.PI / 2;
    gpuRing.position.set(1.58, 0.015, 0);
    gpuGroup.add(gpuRing);
    root.add(gpuGroup);
    exp.add(gpuGroup, new THREE.Vector3(0.26, 0.12, 0));
    tag(gpuGroup, {
      partId: 'cmp_reticle_gpu',
      specKey: 'cmp_reticle_gpu',
      label: '1× 标准光罩极限 GPU (~814 mm²)',
      subLabel: '仅占 WSE-3 面积 1.76% · 依赖片外 HBM (~22–23.3 TB/s)'
    });
    interactiveGroups.set('cmp_reticle_gpu', gpuGroup);

    // Animated Bandwidth Contrast Particles (Massive 21 PB/s golden grid flow on WSE-3 vs tiny cyan trickle on GPU)
    const wsePackets = [];
    const wpGeo = new THREE.SphereGeometry(0.025, 8, 8);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(wpGeo, new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfbbf24 : 0xc084fc }));
      wseGroup.add(m);
      wsePackets.push({ m, row: ((i % 7) - 3) * 0.28, t: (i * 0.13) % 1 });
    }
    const gpuPackets = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      gpuGroup.add(m);
      gpuPackets.push({ m, side: i % 2 === 0 ? -1 : 1, z: -0.10 + Math.floor(i / 2) * 0.20, t: (i * 0.31) % 1 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.48,
      defaultCamera: { pos: new THREE.Vector3(1.15, 3.35, 4.15), target: new THREE.Vector3(0.22, 0.18, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(1.15, 3.35, 4.15), target: new THREE.Vector3(0.22, 0.18, 0) },
        front: { pos: new THREE.Vector3(0.22, 1.35, 4.75), target: new THREE.Vector3(0.22, 0.18, 0) },
        rear: { pos: new THREE.Vector3(0.22, 1.45, -4.75), target: new THREE.Vector3(0.22, 0.18, 0) },
        side: { pos: new THREE.Vector3(4.85, 1.25, 0), target: new THREE.Vector3(0.22, 0.18, 0) },
        top: { pos: new THREE.Vector3(0.22, 5.45, 0.22), target: new THREE.Vector3(0.22, 0.05, 0) }
      },
      callouts: [
        { id: 'cmp_wse3_wafer', specKey: 'wse_silicon', mode: 'wafer_hero', label: '1× WSE-3: 46,225 mm² (21 PB/s SRAM)', pos: new THREE.Vector3(-0.72, 0.26, 0.88) },
        { id: 'cmp_grid_ghost', specKey: 'cmp_reticle_math', label: '56.8× 标准光罩网格投影', pos: new THREE.Vector3(-0.68, 0.88, -0.32) },
        { id: 'cmp_reticle_gpu', specKey: 'cmp_reticle_gpu', label: '1× 光罩极限 GPU (~814 mm²)', pos: new THREE.Vector3(1.82, 0.36, 0.22) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, _c, showSignal) {
        for (const p of wsePackets) {
          p.m.visible = showSignal;
          if (!showSignal) continue;
          p.t = (p.t + dt * 0.65) % 1;
          p.m.position.set(THREE.MathUtils.lerp(-1.62, 0.38, p.t), 0.115, p.row);
        }
        for (const p of gpuPackets) {
          p.m.visible = showSignal;
          if (!showSignal) continue;
          p.t = (p.t + dt * 0.45) % 1;
          p.m.position.set(1.58 + p.side * THREE.MathUtils.lerp(0.14, 0.22, p.t), 0.095, p.z);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 3: 15U LIQUID-COOLED CS-3 SYSTEM CHASSIS (23 kW)
  // Vertical WSE-3 Engine Chamber + Closed-Loop Heat Exchanger + 12× 100GbE + Dual 23 kW Rails
  // ===========================================================================
  function buildCs3Chassis() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    const W = 1.24, H = 1.48, D = 1.72; // 15U–16U iconic tall liquid-cooled box

    // 1. 15U Monolithic Matte-Black & Champagne-Gold Industrial Chassis + Heavy Grab Handles + Honeycomb Grilles
    const shellGroup = new THREE.Group();
    const topLid = createBeveledBox(W, 0.036, D, 0.03, 0.008, obsidianShell);
    topLid.position.set(0, H, 0);
    const botPlate = createBeveledBox(W, 0.040, D, 0.03, 0.008, mats.chassisSteel);
    botPlate.position.set(0, 0.020, 0);
    const sideL = createBeveledBox(0.030, H, D, 0.006, 0.004, obsidianShell);
    sideL.position.set(-W / 2, H / 2, 0);
    const sideR = createBeveledBox(0.030, H, D, 0.006, 0.004, obsidianShell);
    sideR.position.set(W / 2, H / 2, 0);

    // Champagne-gold beveled corner edge rails & Torx top cover fasteners
    for (const sx of [-W / 2 + 0.006, W / 2 - 0.006]) {
      const topRail = createBeveledBox(0.028, 0.024, D - 0.06, 0.006, 0.003, solarGold);
      topRail.position.set(sx, H + 0.014, 0);
      const botRail = createBeveledBox(0.028, 0.024, D - 0.06, 0.006, 0.003, solarGold);
      botRail.position.set(sx, 0.018, 0);
      shellGroup.add(topRail, botRail);
    }
    const topScrews = createTorxScrewCluster([
      [-W / 2 + 0.08, H + 0.020, -D / 2 + 0.12], [W / 2 - 0.08, H + 0.020, -D / 2 + 0.12],
      [-W / 2 + 0.08, H + 0.020,  0],            [W / 2 - 0.08, H + 0.020,  0],
      [-W / 2 + 0.08, H + 0.020,  D / 2 - 0.12], [W / 2 - 0.08, H + 0.020,  D / 2 - 0.12]
    ], 0.016, mats);
    shellGroup.add(topLid, botPlate, sideL, sideR, topScrews);
    xrayTargets.push(topLid, sideL, sideR);

    const frontBezel = new THREE.Group();
    // CNC Beveled Matte-Black Outer Bezel Frame with Recessed Honeycomb/Louvered Intake Grilles
    const bezelFrameT = createBeveledBox(W + 0.04, 0.075, 0.065, 0.016, 0.006, obsidianShell);
    bezelFrameT.position.set(0, H - 0.032, D / 2 + 0.042);
    const bezelFrameB = createBeveledBox(W + 0.04, 0.075, 0.065, 0.016, 0.006, obsidianShell);
    bezelFrameB.position.set(0, 0.042, D / 2 + 0.042);
    const ventFace = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, H - 0.14, 0.036), mats.bezelVent);
    ventFace.position.set(0, H / 2, D / 2 + 0.038);
    frontBezel.add(bezelFrameT, bezelFrameB, ventFace);

    // Sculpted horizontal champagne-gold louver slats across upper honeycomb intake
    for (let l = 0; l < 6; l++) {
      const louver = createBeveledBox(W - 0.16, 0.014, 0.026, 0.004, 0.002, solarGold);
      louver.position.set(0, 0.56 + l * 0.11, D / 2 + 0.058);
      frontBezel.add(louver);
    }

    // Champagne-gold side trim pillars + Heavy Front Structural Industrial Grab Handles!
    for (const sx of [-1, 1]) {
      const trimX = sx * (W / 2 - 0.015);
      const sideTrim = createBeveledBox(0.042, H, 0.068, 0.010, 0.004, solarGold);
      sideTrim.position.set(trimX, H / 2, D / 2 + 0.052);
      frontBezel.add(sideTrim);

      // Heavy vertical D-loop structural grab handle (top/bottom CNC standoffs + thick grip bar + Torx bolts)
      const hX = sx * (W / 2 + 0.018);
      const handleBar = createBeveledBox(0.036, 0.92, 0.036, 0.010, 0.005, mats.brushedDarkMetal);
      handleBar.position.set(hX, H / 2, D / 2 + 0.135);
      const handleAccent = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.72, 0.040), solarGold);
      handleAccent.position.set(hX, H / 2, D / 2 + 0.136);
      for (const sy of [-0.43, 0.43]) {
        const standoff = createBeveledBox(0.042, 0.056, 0.095, 0.008, 0.004, obsidianShell);
        standoff.position.set(hX, H / 2 + sy, D / 2 + 0.092);
        frontBezel.add(standoff);
      }
      frontBezel.add(handleBar, handleAccent);
    }

    // Signature Cerebras Solar Gold & Violet sculpted light accents
    for (const ly of [0.46, 0.88, 1.24]) {
      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 0.022, 0.038), ly === 0.88 ? electricViolet : solarGoldBright);
      lightBar.position.set(0, ly, D / 2 + 0.068);
      frontBezel.add(lightBar);
    }
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.13, 0.025), cs3BadgeMat);
    badge.position.set(0, H - 0.12, D / 2 + 0.082);
    frontBezel.add(badge);

    // Modular Front AC/DC Power Delivery Bay (4× hot-swap front modules with honeycomb vents, gold latches & status LEDs!)
    for (let m = 0; m < 4; m++) {
      const mx = -0.39 + m * 0.26;
      const modBody = createBeveledBox(0.23, 0.28, 0.055, 0.012, 0.004, mats.brushedDarkMetal);
      modBody.position.set(mx, 0.24, D / 2 + 0.056);
      const modVent = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.014), mats.bezelVent);
      modVent.position.set(mx, 0.23, D / 2 + 0.082);
      const modLatch = createBeveledBox(0.14, 0.024, 0.028, 0.005, 0.002, solarGold);
      modLatch.position.set(mx, 0.135, D / 2 + 0.092);
      const ledG = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.012, 0.014), mats.nvGreenEmissive);
      ledG.position.set(mx - 0.062, 0.345, D / 2 + 0.084);
      const ledB = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.012, 0.014), mats.ledBlue);
      ledB.position.set(mx - 0.028, 0.345, D / 2 + 0.084);
      const ledA = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.012, 0.014), mats.ledAmber);
      ledA.position.set(mx + 0.006, 0.345, D / 2 + 0.084);
      frontBezel.add(modBody, modVent, modLatch, ledG, ledB, ledA);
    }

    root.add(shellGroup, frontBezel);
    exp.add(topLid, new THREE.Vector3(0, 0.62, 0));
    exp.add(sideL, new THREE.Vector3(-0.56, 0, 0));
    exp.add(sideR, new THREE.Vector3(0.56, 0, 0));
    exp.add(frontBezel, new THREE.Vector3(0, 0, 0.86));
    tag(shellGroup, { partId: 'cs3_shell', specKey: 'cs3_shell', label: '15U (15U–16U) 曜石黑与香槟金闭环液冷机箱', subLabel: '标准机柜部署 · 23 kW 额定 · 开启 X-Ray 透视内部晶圆舱' });
    tag(frontBezel, { partId: 'cs3_shell', specKey: 'cs3_shell', label: 'CS-3 15U 工业拉手、蜂窝进风栅 & 前置 AC/DC 电源模组', subLabel: 'Cerebras 晶圆级超算标准 15U 机箱' });
    interactiveGroups.set('cs3_shell', frontBezel);

    // 2. Vertical WSE-3 Wafer Engine Chamber (Center of the 15U Chassis!)
    const chamberGroup = new THREE.Group();
    const chamberHousing = createBeveledBox(0.78, 0.88, 0.24, 0.03, 0.008, mats.brushedDarkMetal);
    chamberHousing.position.set(0, 0.78, 0.16);
    chamberGroup.add(chamberHousing);

    // Champagne-gold machined wafer retention bezel + vertically mounted iridescent WSE-3 wafer!
    const vertBezel = createBeveledBox(0.68, 0.68, 0.022, 0.004, 0.003, solarGold);
    vertBezel.position.set(0, 0.78, 0.285);
    const vertWafer = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.64, 0.024), wse3WaferMat);
    vertWafer.position.set(0, 0.78, 0.302);
    chamberGroup.add(vertBezel, vertWafer);

    // Vertical cold plate clamp & rear beveled copper perpendicular VRM power block
    const vertColdPlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.036), coldPlateMat.clone());
    vertColdPlate.position.set(0, 0.78, 0.342);
    vertColdPlate.material.transparent = true;
    vertColdPlate.material.opacity = 0.40;
    chamberGroup.add(vertColdPlate);

    const rearVrmBlock = createBeveledBox(0.68, 0.68, 0.15, 0.025, 0.008, mats.copper);
    rearVrmBlock.position.set(0, 0.78, -0.02);
    chamberGroup.add(rearVrmBlock);

    root.add(chamberGroup);
    exp.add(chamberGroup, new THREE.Vector3(0, 0.24, 0.32));
    tag(chamberGroup, {
      partId: 'cs3_engine_chamber',
      specKey: 'wse_silicon',
      targetMode: 'wafer_hero',
      label: '垂直 WSE-3 晶圆引擎核心舱',
      subLabel: '46,225 mm² 单体晶圆垂直压合于微通道液冷板 · 双击拆解晶圆堆栈'
    });
    interactiveGroups.set('cs3_engine_chamber', chamberGroup);

    // 3. Internal Closed-Loop Liquid Heat Exchanger, Braided Coolant Tubes & Stäubli UQD Couplers
    const coolingGroup = new THREE.Group();
    const hexCore = createBeveledBox(0.36, 0.56, 0.54, 0.025, 0.008, mats.qdSteel);
    hexCore.position.set(-0.36, 0.44, -0.34);
    const hexFinFace = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.02), mats.bezelVent);
    hexFinFace.position.set(-0.36, 0.44, -0.615);
    const hexCopperCap = createBeveledBox(0.37, 0.045, 0.55, 0.02, 0.006, mats.copper);
    hexCopperCap.position.set(-0.36, 0.72, -0.34);
    coolingGroup.add(hexCore, hexFinFace, hexCopperCap);

    // Redundant inline liquid impeller pumps with stainless clamping collars
    for (const pz of [-0.14, 0.24]) {
      const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 18), mats.coolantBlue);
      pump.rotation.x = Math.PI / 2;
      pump.position.set(-0.42, 0.36, pz);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.094, 0.036, 18), mats.qdSteel);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(-0.42, 0.36, pz);
      coolingGroup.add(pump, collar);
    }

    // Braided PTFE closed-loop coolant tubes (createSmoothPipe) connecting heat exchanger to vertical WSE-3 cold plate!
    const { mesh: supplyTube, curve: supplyCurve } = createSmoothPipe([
      [-0.38, 0.26, -0.58],
      [-0.44, 0.34, -0.10],
      [-0.42, 0.38,  0.34],
      [-0.22, 0.54,  0.36]
    ], 0.028, braidedCoolantMat);
    const { mesh: returnTube, curve: returnCurve } = createSmoothPipe([
      [ 0.22, 1.02,  0.36],
      [-0.14, 1.06,  0.34],
      [-0.38, 1.02,  0.24],
      [-0.38, 0.66, -0.58]
    ], 0.028, braidedCoolantMat);
    coolingGroup.add(supplyTube, returnTube);

    // Authentic Stäubli UQD quick-disconnect couplers at rear facility-water bulkhead AND cold-plate ports!
    const uqdRearIn = createUQDValve(0x0284c7, 1.35, mats);
    uqdRearIn.rotation.x = -Math.PI / 2;
    uqdRearIn.position.set(-0.38, 0.26, -D / 2 + 0.06);
    const uqdRearOut = createUQDValve(0xe11d48, 1.35, mats);
    uqdRearOut.rotation.x = -Math.PI / 2;
    uqdRearOut.position.set(-0.38, 0.66, -D / 2 + 0.06);
    const uqdPlateIn = createUQDValve(0x0284c7, 1.05, mats);
    uqdPlateIn.rotation.x = Math.PI / 2;
    uqdPlateIn.position.set(-0.22, 0.54, 0.35);
    const uqdPlateOut = createUQDValve(0xe11d48, 1.05, mats);
    uqdPlateOut.rotation.x = Math.PI / 2;
    uqdPlateOut.position.set(0.22, 1.02, 0.35);
    coolingGroup.add(uqdRearIn, uqdRearOut, uqdPlateIn, uqdPlateOut);

    root.add(coolingGroup);
    exp.add(coolingGroup, new THREE.Vector3(-0.38, 0, -0.28));
    tag(coolingGroup, {
      partId: 'cs3_heat_exchanger',
      specKey: 'cs3_cooling',
      label: '内置闭环液冷热交换器、编织管路 & Stäubli UQD 快插',
      subLabel: '内部去离子水闭环直冷 WSE-3，对接机房设施水路压制 23 kW'
    });
    interactiveGroups.set('cs3_heat_exchanger', coolingGroup);

    // 4. 12× 100GbE QSFP Scale-Out Optical Cage Bank (2 rows × 6× createOSFPCageRow = 1.2 Tb/s uni / 2.4 Tb/s bi!)
    const ioGroup = new THREE.Group();
    const ioBackplane = createBeveledBox(W - 0.12, 0.32, 0.22, 0.018, 0.006, mats.pcbSwitch);
    ioBackplane.position.set(0, 1.24, -D / 2 + 0.14);
    const ioBezel = createBeveledBox(W - 0.08, 0.34, 0.028, 0.006, 0.003, mats.brushedDarkMetal);
    ioBezel.position.set(0, 1.24, -D / 2 + 0.02);
    ioGroup.add(ioBackplane, ioBezel);

    // 2 stacked rows of 6× authentic EMI-gasketed 100GbE QSFP cages facing rear (-Z)!
    for (let row = 0; row < 2; row++) {
      const qsfpRow = createOSFPCageRow(6, 0.165, mats, 0xa855f7);
      qsfpRow.rotation.y = Math.PI;
      qsfpRow.position.set(0, 1.17 + row * 0.135, -D / 2 + 0.04);
      ioGroup.add(qsfpRow);
    }
    root.add(ioGroup);
    exp.add(ioGroup, new THREE.Vector3(0, 0.32, -0.48));
    tag(ioGroup, {
      partId: 'cs3_io_bank',
      specKey: 'cs3_io_bank',
      targetMode: 'weight_streaming',
      label: '12× 100GbE QSFP Scale-Out 高速光笼模组',
      subLabel: '1.2 Tb/s 单向 / 2.4 Tb/s 双向 (150/300 GB/s) · 双击进入权重流集群'
    });
    interactiveGroups.set('cs3_io_bank', ioGroup);

    // 5. Dual Redundant 23 kW Power Delivery Rails & High-Efficiency PSU Bank
    const powerGroup = new THREE.Group();
    for (let p = 0; p < 4; p++) {
      const px = -0.36 + p * 0.24;
      const psu = createBeveledBox(0.20, 0.22, 0.56, 0.016, 0.006, mats.busbarSilverCopper);
      psu.position.set(px, 0.18, -D / 2 + 0.32);
      const pull = createBeveledBox(0.14, 0.032, 0.042, 0.006, 0.003, solarGold);
      pull.position.set(px, 0.18, -D / 2 - 0.02);
      const psuLed = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.012, 0.014), mats.nvGreenEmissive);
      psuLed.position.set(px + 0.062, 0.255, -D / 2 + 0.035);
      powerGroup.add(psu, pull, psuLed);
    }
    // Dual copper/gold power rails routing straight up into the vertical VRM block
    for (const rx of [0.36, 0.46]) {
      const rail = createBeveledBox(0.058, 0.88, 0.095, 0.010, 0.004, rx === 0.36 ? solarGold : mats.copper);
      rail.position.set(rx, 0.58, -0.18);
      powerGroup.add(rail);
    }
    root.add(powerGroup);
    exp.add(powerGroup, new THREE.Vector3(0.32, -0.18, -0.42));
    tag(powerGroup, {
      partId: 'cs3_power_rails',
      specKey: 'cs3_power_rails',
      label: '双路冗余电源框 & 23 kW 垂直铜母排',
      subLabel: '23 kW 额定 (23–27 kW 运行区间) 馈入 WSE-3 垂直供电堆栈'
    });
    interactiveGroups.set('cs3_power_rails', powerGroup);

    // Animated Closed-Loop Coolant Flow Particles
    const flowParticles = [];
    const fpGeo = new THREE.SphereGeometry(0.03, 8, 8);
    for (let i = 0; i < 12; i++) {
      const isSupply = i < 6;
      const m = new THREE.Mesh(fpGeo, new THREE.MeshBasicMaterial({ color: isSupply ? 0x38bdf8 : 0xf43f5e }));
      coolingGroup.add(m);
      flowParticles.push({ m, curve: isSupply ? supplyCurve : returnCurve, t: (i % 6) / 6 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.25,
      defaultCamera: { pos: new THREE.Vector3(3.75, 2.48, 4.25), target: new THREE.Vector3(0, 0.72, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(3.75, 2.48, 4.25), target: new THREE.Vector3(0, 0.72, 0) },
        front: { pos: new THREE.Vector3(0, 0.82, 4.65), target: new THREE.Vector3(0, 0.72, 0) },
        rear: { pos: new THREE.Vector3(0, 0.85, -4.65), target: new THREE.Vector3(0, 0.72, 0) },
        side: { pos: new THREE.Vector3(4.65, 0.92, 0.1), target: new THREE.Vector3(0, 0.72, 0) },
        top: { pos: new THREE.Vector3(0, 5.1, 0.55), target: new THREE.Vector3(0, 0.62, 0) }
      },
      callouts: [
        { id: 'cs3_shell', specKey: 'cs3_shell', label: '15U (15U–16U) 闭环液冷机箱', pos: new THREE.Vector3(0, 1.54, 0.92) },
        { id: 'cs3_engine_chamber', specKey: 'wse_silicon', mode: 'wafer_hero', label: '垂直 WSE-3 核心舱 (46,225 mm²)', pos: new THREE.Vector3(0.08, 1.02, 0.42) },
        { id: 'cs3_heat_exchanger', specKey: 'cs3_cooling', label: '内置闭环液冷热交换器', pos: new THREE.Vector3(-0.62, 0.54, -0.45) },
        { id: 'cs3_io_bank', specKey: 'cs3_io_bank', mode: 'weight_streaming', label: '12× 100GbE (1.2单/2.4双 Tb/s)', pos: new THREE.Vector3(0, 1.48, -1.05) },
        { id: 'cs3_power_rails', specKey: 'cs3_power_rails', label: '双路冗余电源轨 (23 kW)', pos: new THREE.Vector3(0.55, 0.28, -0.82) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) { for (const m of xrayTargets) m.material = on ? obsidianXray : obsidianShell; },
      update(dt, showCool) {
        for (const p of flowParticles) {
          p.m.visible = showCool;
          if (!showCool) continue;
          p.t = (p.t + dt * 0.48) % 1;
          p.curve.getPoint(p.t, p.m.position);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 4: WEIGHT-STREAMING CLUSTER ARCHITECTURE (MemoryX + SwarmX + CS-3)
  // MemoryX (4 TB – 1.2 PB, 24T params) -> SwarmX Broadcast/Reduce -> CS-3 Pod (up to 2,048 = 256 EF)
  // ===========================================================================
  function buildWeightStreaming() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // 1. Left: MemoryX External Weight Storage Rack (4 TB – 1,200 TB / 1.2 PB, 24T params!)
    const memxGroup = new THREE.Group();
    const memRack = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.24, 1.24), obsidianShell);
    memRack.position.set(-2.55, 1.12, 0);
    memRack.castShadow = true;
    memxGroup.add(memRack);
    for (let u = 0; u < 6; u++) {
      const node = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.05), mats.brushedDarkMetal);
      node.position.set(-2.55, 0.30 + u * 0.32, 0.63);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.032, 0.025), electricViolet);
      led.position.set(-2.55, 0.30 + u * 0.32, 0.665);
      memxGroup.add(node, led);
    }
    const memBadge = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.20, 0.03), memoryxBadgeMat);
    memBadge.position.set(-2.55, 2.08, 0.64);
    memxGroup.add(memBadge);
    root.add(memxGroup);
    exp.add(memxGroup, new THREE.Vector3(-0.62, 0, 0));
    tag(memxGroup, {
      partId: 'ws_memoryx',
      specKey: 'ws_memoryx',
      label: 'MemoryX 外部权重存储集群 (4 TB – 1.2 PB)',
      subLabel: '最高容纳 24 万亿参数模型免切分 · 存算解耦核心仓库'
    });
    interactiveGroups.set('ws_memoryx', memxGroup);

    // 2. Center: SwarmX Broadcast & Gradient-Reduce Fabric Switch Tower
    const swarmGroup = new THREE.Group();
    const swarmCore = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.88, 1.06), obsidianShell);
    swarmCore.position.set(-0.08, 1.06, 0);
    swarmCore.castShadow = true;
    swarmGroup.add(swarmCore);
    for (let s = 0; s < 4; s++) {
      const swBlade = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 1.10), s % 2 === 0 ? electricViolet : solarGold);
      swBlade.position.set(-0.08, 0.42 + s * 0.38, 0);
      swarmGroup.add(swBlade);
    }
    const swBadge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 0.03), swarmxBadgeMat);
    swBadge.position.set(-0.08, 1.88, 0.55);
    swarmGroup.add(swBadge);
    root.add(swarmGroup);
    exp.add(swarmGroup, new THREE.Vector3(0, 0.28, 0));
    tag(swarmGroup, {
      partId: 'ws_swarmx',
      specKey: 'ws_swarmx',
      label: 'SwarmX 广播与梯度归约网络',
      subLabel: '1→N 权重广播 + N→1 梯度归约 · 线性扩展至 2,048 台 CS-3'
    });
    interactiveGroups.set('ws_swarmx', swarmGroup);

    // 3. Right: Scalable CS-3 Wafer-Scale Compute Array (2×2 hero pod representing up to 2,048 CS-3 = 256 EF sparse!)
    const cs3ArrayGroup = new THREE.Group();
    const cs3Positions = [
      new THREE.Vector3(2.35, 0.04, -0.78),
      new THREE.Vector3(2.35, 0.04, 0.78),
      new THREE.Vector3(2.35, 1.18, -0.78),
      new THREE.Vector3(2.35, 1.18, 0.78)
    ];
    for (const pos of cs3Positions) {
      const cs3 = createCompactCs3();
      cs3.position.copy(pos);
      cs3.rotation.y = -Math.PI / 2; // Face toward SwarmX / center
      cs3ArrayGroup.add(cs3);
    }
    root.add(cs3ArrayGroup);
    exp.add(cs3ArrayGroup, new THREE.Vector3(0.62, 0, 0));
    tag(cs3ArrayGroup, {
      partId: 'ws_cs3_array',
      specKey: 'ws_cs3_array',
      targetMode: 'cs3_chassis',
      label: 'CS-3 晶圆计算集群 (最高 2,048 台 = 256 EF)',
      subLabel: '每台 125 PF 稀疏 · 满配 90.1 TB 片上 SRAM @ 43 EB/s · 双击看单机'
    });
    interactiveGroups.set('ws_cs3_array', cs3ArrayGroup);

    // Fiber Links & Live Bidirectional Weight-Streaming / Gradient-Reduce Particles
    const linkGroup = new THREE.Group();
    const memToSwarmCurves = [];
    for (let i = 0; i < 3; i++) {
      const y = 0.65 + i * 0.45;
      const c = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-2.04, y, 0),
        new THREE.Vector3(-1.26, y + 0.22, (i - 1) * 0.26),
        new THREE.Vector3(-0.48, y, 0)
      );
      memToSwarmCurves.push(c);
      linkGroup.add(new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.018, 8, false), electricViolet));
    }

    const swarmToCs3Curves = [];
    for (let i = 0; i < cs3Positions.length; i++) {
      const target = cs3Positions[i].clone().add(new THREE.Vector3(-0.62, 0.53, 0));
      const start = new THREE.Vector3(0.32, 0.62 + (i % 2) * 0.72, (i % 2 === 0 ? -0.25 : 0.25));
      const mid = start.clone().lerp(target, 0.5).add(new THREE.Vector3(0, 0.24, 0));
      const c = new THREE.QuadraticBezierCurve3(start, mid, target);
      swarmToCs3Curves.push(c);
      linkGroup.add(new THREE.Mesh(new THREE.TubeGeometry(c, 22, 0.018, 8, false), solarGold));
    }
    root.add(linkGroup);

    const streamPackets = [];
    const spGeo = new THREE.SphereGeometry(0.036, 10, 10);
    // Gold weight packets streaming forward (MemoryX -> SwarmX -> CS-3)
    for (let i = 0; i < 14; i++) {
      const stage = i < 6 ? 0 : 1;
      const curves = stage === 0 ? memToSwarmCurves : swarmToCs3Curves;
      const m = new THREE.Mesh(spGeo, new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
      root.add(m);
      streamPackets.push({ m, curve: curves[i % curves.length], t: (i * 0.23) % 1, dir: 1 });
    }
    // Violet gradient packets reducing backward (CS-3 -> SwarmX -> MemoryX)
    for (let i = 0; i < 14; i++) {
      const stage = i < 6 ? 0 : 1;
      const curves = stage === 0 ? memToSwarmCurves : swarmToCs3Curves;
      const m = new THREE.Mesh(spGeo, new THREE.MeshBasicMaterial({ color: 0xc084fc }));
      root.add(m);
      streamPackets.push({ m, curve: curves[i % curves.length], t: (i * 0.29 + 0.5) % 1, dir: -1 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.22,
      defaultCamera: { pos: new THREE.Vector3(0.15, 3.15, 6.25), target: new THREE.Vector3(0, 1.08, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(0.15, 3.15, 6.25), target: new THREE.Vector3(0, 1.08, 0) },
        front: { pos: new THREE.Vector3(0, 1.25, 6.85), target: new THREE.Vector3(0, 1.08, 0) },
        rear: { pos: new THREE.Vector3(0, 1.35, -6.85), target: new THREE.Vector3(0, 1.08, 0) },
        side: { pos: new THREE.Vector3(6.85, 1.55, 0.25), target: new THREE.Vector3(0, 1.08, 0) },
        top: { pos: new THREE.Vector3(0, 7.65, 0.85), target: new THREE.Vector3(0, 0.95, 0) }
      },
      callouts: [
        { id: 'ws_memoryx', specKey: 'ws_memoryx', label: 'MemoryX (4 TB – 1.2 PB · 24T 参数)', pos: new THREE.Vector3(-2.65, 2.38, 0.2) },
        { id: 'ws_swarmx', specKey: 'ws_swarmx', label: 'SwarmX 广播/归约网络', pos: new THREE.Vector3(-0.08, 2.28, 0.2) },
        { id: 'ws_cs3_array', specKey: 'ws_cs3_array', mode: 'cs3_chassis', label: 'CS-3 晶圆集群 (最多 2,048 台 = 256 EF)', pos: new THREE.Vector3(2.45, 2.42, 0) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, _cool, showStream) {
        for (const p of streamPackets) {
          p.m.visible = showStream;
          if (!showStream) continue;
          p.t = (p.t + dt * 0.45 * p.dir + 1) % 1;
          p.curve.getPoint(p.t, p.m.position);
        }
      }
    };
  }

  return {
    wafer_hero: buildWaferHero(),
    scale_compare: buildScaleCompare(),
    cs3_chassis: buildCs3Chassis(),
    weight_streaming: buildWeightStreaming()
  };
}
