import * as THREE from 'three';
import { createBadgeTexture, createCustomChipTexture } from '../../utils/materials.js';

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

  // Iridescent Solar Gold -> Obsidian -> Electric Violet silicon sheen
  const bg = ctx.createLinearGradient(0, 0, 1024, 1024);
  bg.addColorStop(0, '#2a1d06');
  bg.addColorStop(0.28, '#4a3108');
  bg.addColorStop(0.52, '#1b1433');
  bg.addColorStop(0.76, '#3a220c');
  bg.addColorStop(1, '#1a112b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // Diagonal holographic rainbow wafer glint bands
  const sheen = ctx.createLinearGradient(0, 1024, 1024, 0);
  sheen.addColorStop(0, 'rgba(245, 158, 11, 0.14)');
  sheen.addColorStop(0.35, 'rgba(168, 85, 247, 0.22)');
  sheen.addColorStop(0.55, 'rgba(251, 191, 36, 0.26)');
  sheen.addColorStop(0.8, 'rgba(56, 189, 248, 0.16)');
  sheen.addColorStop(1, 'rgba(245, 158, 11, 0.18)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 1024, 1024);

  // 84 Reticle Die Grid (7 cols × 12 rows = 84 stitched reticle tiles across 215×215 mm)
  const pad = 34;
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
      ctx.fillStyle = alt ? 'rgba(245, 158, 11, 0.14)' : 'rgba(168, 85, 247, 0.13)';
      ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);

      // Sub-reticle SLAC core + SRAM checkerboard
      ctx.fillStyle = alt ? 'rgba(251, 191, 36, 0.22)' : 'rgba(192, 132, 252, 0.20)';
      for (let sr = 0; sr < 3; sr++) {
        for (let sc = 0; sc < 4; sc++) {
          ctx.fillRect(x + 7 + sc * ((cw - 14) / 4), y + 7 + sr * ((ch - 14) / 3), (cw - 24) / 4, (ch - 22) / 3);
        }
      }

      // Stitched inter-reticle metal scribe-line traces (gold/violet)
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.62)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 2, y + 2, cw - 4, ch - 4);
    }
  }

  // Glowing 2D Mesh Bus Highlights across reticle boundaries
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
  ctx.lineWidth = 2;
  for (let c = 1; c < cols; c++) {
    const x = pad + c * cw;
    ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, 1024 - pad); ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    const y = pad + r * ch;
    ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(1024 - pad, y); ctx.stroke();
  }

  // Outer perimeter gold seal ring
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 996, 996);

  // Subtle etched engineering header strip
  ctx.fillStyle = 'rgba(8, 10, 18, 0.78)';
  ctx.fillRect(190, 448, 644, 128);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.strokeRect(190, 448, 644, 128);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('CEREBRAS WSE-3', 512, 498);
  ctx.fillStyle = '#e9d5ff';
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
  const solarGold = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    metalness: 0.84,
    roughness: 0.22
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
  const obsidianShell = new THREE.MeshStandardMaterial({
    color: 0x111520,
    metalness: 0.82,
    roughness: 0.30
  });
  const obsidianXray = new THREE.MeshPhysicalMaterial({
    color: 0x241d38,
    metalness: 0.18,
    roughness: 0.18,
    transparent: true,
    opacity: 0.16,
    depthWrite: false
  });

  const wse3WaferMat = new THREE.MeshStandardMaterial({
    map: createWse3WaferTexture(),
    metalness: 0.78,
    roughness: 0.16,
    emissive: 0x2e1a05,
    emissiveIntensity: 0.32
  });
  const elastomerMat = new THREE.MeshStandardMaterial({
    map: createElastomerTexture(),
    metalness: 0.42,
    roughness: 0.55
  });
  const coldPlateMat = new THREE.MeshStandardMaterial({
    map: createColdPlateTexture(),
    metalness: 0.82,
    roughness: 0.26
  });
  const reticleGpuMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('RETICLE GPU', '~814 mm²', '1× DIE LIMIT', 'EXT. HBM4 ~22TB/s', '#38bdf8', false),
    metalness: 0.76,
    roughness: 0.18
  });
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

    // Layer 1 (Top): Precision Micro-Channel Liquid Cold Plate & Coolant Manifolds
    const coldPlateGroup = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.085, 2.26), coldPlateMat);
    plate.position.set(0, 0.34, 0);
    plate.castShadow = true;
    coldPlateGroup.add(plate);
    xrayTargets.push(plate);

    // Copper heat-spreader sub-plate + dual coolant manifolds (supply blue / return rose-amber)
    const cuBase = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.03, 2.18), mats.copper);
    cuBase.position.set(0, 0.285, 0);
    coldPlateGroup.add(cuBase);

    const inletPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.34, 16), mats.coolantBlue);
    inletPipe.rotation.z = Math.PI / 2;
    inletPipe.position.set(0, 0.42, 0.96);
    const outletPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.34, 16), mats.coolantRed);
    outletPipe.rotation.z = Math.PI / 2;
    outletPipe.position.set(0, 0.42, -0.96);
    coldPlateGroup.add(inletPipe, outletPipe);

    for (let m = -3; m <= 3; m++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 1.88), mats.qdSteel);
      rib.position.set(m * 0.30, 0.41, 0);
      coldPlateGroup.add(rib);
    }
    root.add(coldPlateGroup);
    exp.add(coldPlateGroup, new THREE.Vector3(0, 0.78, 0));
    tag(coldPlateGroup, {
      partId: 'wse_coldplate',
      specKey: 'wse_coldplate',
      label: 'WSE-3 全幅面微通道直触液冷板',
      subLabel: '覆盖 215×215 mm 整片晶圆 · 闭环直冷带走 23 kW 热量'
    });
    interactiveGroups.set('wse_coldplate', coldPlateGroup);

    // Layer 2: Monolithic WSE-3 Silicon Wafer (215×215 mm = 2.15×2.15 units -> 46,225 mm²!)
    const waferGroup = new THREE.Group();
    const waferSlab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.036, 2.15), wse3WaferMat);
    waferSlab.position.set(0, 0.18, 0);
    waferSlab.castShadow = true;
    waferSlab.receiveShadow = true;
    waferGroup.add(waferSlab);

    // Raised gold perimeter bezel around the 46,225 mm² cut silicon edge
    const edgeFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.16, 0.042, 2.16)),
      new THREE.LineBasicMaterial({ color: 0xfbbf24 })
    );
    edgeFrame.position.set(0, 0.18, 0);
    waferGroup.add(edgeFrame);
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

    // Layer 3: Elastomeric CTE Interposer / Connector Matrix
    const elastomerGroup = new THREE.Group();
    const elasPad = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.048, 2.18), elastomerMat);
    elasPad.position.set(0, 0.06, 0);
    elastomerGroup.add(elasPad);
    // Gold alignment pins on 4 corners
    for (const cx of [-1.04, 1.04]) {
      for (const cz of [-1.04, 1.04]) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 12), solarGold);
        pin.position.set(cx, 0.06, cz);
        elastomerGroup.add(pin);
      }
    }
    root.add(elastomerGroup);
    exp.add(elastomerGroup, new THREE.Vector3(0, -0.22, 0));
    tag(elastomerGroup, {
      partId: 'wse_elastomer',
      specKey: 'wse_elastomer',
      label: '柔性弹性体互连垫层 (Elastomeric Connector)',
      subLabel: '吸收 21.5 cm 硅片与 PCB 间热膨胀系数 (CTE) 失配应力'
    });
    interactiveGroups.set('wse_elastomer', elastomerGroup);

    // Layer 4: Multi-Layer System PCB & Vertical Perpendicular VRM Power Delivery Stack
    const pcbGroup = new THREE.Group();
    const sysPcb = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.072, 2.44), mats.pcbBianca);
    sysPcb.position.set(0, -0.08, 0);
    sysPcb.receiveShadow = true;
    pcbGroup.add(sysPcb);

    // Perpendicular VRM bricks & gold high-current busbars underneath PCB
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const vrm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.32), (r + c) % 2 === 0 ? obsidianShell : mats.copper);
        vrm.position.set(c * 0.42, -0.19, r * 0.42);
        pcbGroup.add(vrm);
      }
    }
    for (const bx of [-1.14, 1.14]) {
      const busbar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 2.36), solarGold);
      busbar.position.set(bx, -0.18, 0);
      pcbGroup.add(busbar);
    }
    root.add(pcbGroup);
    exp.add(pcbGroup, new THREE.Vector3(0, -0.68, 0));
    tag(pcbGroup, {
      partId: 'wse_pcb_vrm',
      specKey: 'wse_pcb_vrm',
      targetMode: 'cs3_chassis',
      label: '多层垂直供电 PCB & 高流 VRM 背板',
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
      setXRay(on) { for (const m of xrayTargets) m.material = on ? obsidianXray : coldPlateMat; },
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

    // Precision Calibration Plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.12, 2.82), plinthMat);
    plinth.position.set(0.15, -0.06, 0);
    plinth.receiveShadow = true;
    root.add(plinth);

    // 1. WSE-3 Monolithic Wafer (Exact 2.15 × 2.15 units = 46,225 mm²) + 300mm Wafer Silhouette Ring
    const wseGroup = new THREE.Group();
    const waferRing = new THREE.Mesh(
      new THREE.RingGeometry(1.485, 1.515, 72),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.48 })
    );
    waferRing.rotation.x = -Math.PI / 2;
    waferRing.position.set(-0.62, 0.015, 0);
    wseGroup.add(waferRing);

    const wseBase = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.05, 2.22), obsidianShell);
    wseBase.position.set(-0.62, 0.035, 0);
    const wseDie = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.04, 2.15), wse3WaferMat);
    wseDie.position.set(-0.62, 0.08, 0);
    wseDie.castShadow = true;
    wseGroup.add(wseBase, wseDie);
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

    // 3. 1× Conventional Reticle-Limit GPU Die (~814 mm² -> exact 0.285 × 0.285 units!)
    const gpuGroup = new THREE.Group();
    // Package substrate (~75×75mm -> 0.75×0.75 units) holding the tiny 0.285×0.285 silicon die + 8 HBM stacks
    const gpuSub = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.036, 0.68), mats.b300Substrate);
    gpuSub.position.set(1.58, 0.025, 0);
    gpuGroup.add(gpuSub);

    const gpuDie = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.042, 0.285), reticleGpuMat);
    gpuDie.position.set(1.58, 0.064, 0);
    gpuDie.castShadow = true;
    gpuGroup.add(gpuDie);

    // 8 surrounding HBM stacks around the tiny reticle GPU die
    for (const sx of [-0.21, 0.21]) {
      for (let i = 0; i < 4; i++) {
        const hbm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.038, 0.068), mats.hbmStack);
        hbm.position.set(1.58 + sx, 0.06, -0.15 + i * 0.10);
        gpuGroup.add(hbm);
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

    // 1. 15U Obsidian Enclosure + Illuminated Solar Gold Front Bezel
    const shellGroup = new THREE.Group();
    const topLid = new THREE.Mesh(new THREE.BoxGeometry(W, 0.028, D), obsidianShell);
    topLid.position.set(0, H, 0);
    const botPlate = new THREE.Mesh(new THREE.BoxGeometry(W, 0.032, D), mats.chassisSteel);
    botPlate.position.set(0, 0.016, 0);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.024, H, D), obsidianShell);
    sideL.position.set(-W / 2, H / 2, 0);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.024, H, D), obsidianShell);
    sideR.position.set(W / 2, H / 2, 0);
    shellGroup.add(topLid, botPlate, sideL, sideR);
    xrayTargets.push(topLid, sideL, sideR);

    const frontBezel = new THREE.Group();
    const ventFace = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, H, 0.045), mats.bezelVent);
    ventFace.position.set(0, H / 2, D / 2 + 0.045);
    frontBezel.add(ventFace);
    // Signature Cerebras Solar Gold & Violet sculpted light accents
    for (const sx of [-W / 2 + 0.022, W / 2 - 0.022]) {
      const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.038, H, 0.056), solarGold);
      sideTrim.position.set(sx, H / 2, D / 2 + 0.062);
      frontBezel.add(sideTrim);
    }
    for (const ly of [0.22, 0.74, 1.24]) {
      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 0.026, 0.042), ly === 0.74 ? electricViolet : solarGoldBright);
      lightBar.position.set(0, ly, D / 2 + 0.072);
      frontBezel.add(lightBar);
    }
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.025), cs3BadgeMat);
    badge.position.set(0, H - 0.12, D / 2 + 0.082);
    frontBezel.add(badge);

    root.add(shellGroup, frontBezel);
    exp.add(topLid, new THREE.Vector3(0, 0.62, 0));
    exp.add(sideL, new THREE.Vector3(-0.56, 0, 0));
    exp.add(sideR, new THREE.Vector3(0.56, 0, 0));
    exp.add(frontBezel, new THREE.Vector3(0, 0, 0.86));
    tag(shellGroup, { partId: 'cs3_shell', specKey: 'cs3_shell', label: '15U (15U–16U) 曜石黑闭环液冷机箱', subLabel: '标准机柜部署 · 23 kW 额定 · 开启 X-Ray 透视内部晶圆舱' });
    tag(frontBezel, { partId: 'cs3_shell', specKey: 'cs3_shell', label: 'CS-3 15U 前面板与状态灯带', subLabel: 'Cerebras 晶圆级超算标准 15U 机箱' });
    interactiveGroups.set('cs3_shell', frontBezel);

    // 2. Vertical WSE-3 Wafer Engine Chamber (Center of the 15U Chassis!)
    const chamberGroup = new THREE.Group();
    const chamberHousing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.86, 0.24), mats.brushedDarkMetal);
    chamberHousing.position.set(0, 0.78, 0.16);
    chamberHousing.castShadow = true;
    chamberGroup.add(chamberHousing);

    // Vertically mounted WSE-3 monolithic wafer visible on the front face of the engine chamber!
    const vertWafer = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.64, 0.028), wse3WaferMat);
    vertWafer.position.set(0, 0.78, 0.295);
    chamberGroup.add(vertWafer);

    // Vertical cold plate clamp & rear perpendicular VRM power block
    const vertColdPlate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.04), coldPlateMat);
    vertColdPlate.position.set(0, 0.78, 0.34);
    vertColdPlate.material = coldPlateMat.clone();
    vertColdPlate.material.transparent = true;
    vertColdPlate.material.opacity = 0.42;
    chamberGroup.add(vertColdPlate);

    const rearVrmBlock = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.14), mats.copper);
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

    // 3. Internal Closed-Loop Liquid Heat Exchanger, Pumps & Supply/Return Manifolds
    const coolingGroup = new THREE.Group();
    const hexCore = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.56, 0.54), mats.qdSteel);
    hexCore.position.set(-0.36, 0.44, -0.34);
    coolingGroup.add(hexCore);

    // Redundant liquid pumps
    for (const pz of [-0.14, 0.24]) {
      const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 16), mats.coolantBlue);
      pump.rotation.x = Math.PI / 2;
      pump.position.set(-0.42, 0.36, pz);
      coolingGroup.add(pump);
    }
    // Coolant loop tubes connecting heat exchanger to vertical WSE-3 cold plate
    const supplyCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.38, 0.26, -0.58),
      new THREE.Vector3(-0.42, 0.38, 0.34),
      new THREE.Vector3(-0.22, 0.54, 0.36)
    ]);
    const returnCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.22, 1.02, 0.36),
      new THREE.Vector3(-0.38, 1.02, 0.28),
      new THREE.Vector3(-0.38, 0.66, -0.58)
    ]);
    coolingGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(supplyCurve, 24, 0.028, 10, false), mats.coolantBlue),
      new THREE.Mesh(new THREE.TubeGeometry(returnCurve, 24, 0.028, 10, false), mats.coolantRed)
    );
    root.add(coolingGroup);
    exp.add(coolingGroup, new THREE.Vector3(-0.38, 0, -0.28));
    tag(coolingGroup, {
      partId: 'cs3_heat_exchanger',
      specKey: 'cs3_cooling',
      label: '内置闭环液冷热交换器 & 冗余泵组',
      subLabel: '内部去离子水闭环直冷 WSE-3，对接机房设施水路压制 23 kW'
    });
    interactiveGroups.set('cs3_heat_exchanger', coolingGroup);

    // 4. 12× 100GbE Scale-Out I/O Modules (1.2 Tb/s uni / 2.4 Tb/s bi = 150 / 300 GB/s)
    const ioGroup = new THREE.Group();
    const ioBackplane = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, 0.30, 0.22), mats.pcbSwitch);
    ioBackplane.position.set(0, 1.24, -D / 2 + 0.14);
    ioGroup.add(ioBackplane);
    for (let i = 0; i < 12; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const px = -0.45 + col * 0.18;
      const py = 1.16 + row * 0.14;
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.12), electricViolet);
      port.position.set(px, py, -D / 2 - 0.01);
      ioGroup.add(port);
    }
    root.add(ioGroup);
    exp.add(ioGroup, new THREE.Vector3(0, 0.32, -0.48));
    tag(ioGroup, {
      partId: 'cs3_io_bank',
      specKey: 'cs3_io_bank',
      targetMode: 'weight_streaming',
      label: '12× 100GbE Scale-Out 高速 I/O 模组',
      subLabel: '1.2 Tb/s 单向 / 2.4 Tb/s 双向 (150/300 GB/s) · 双击进入权重流集群'
    });
    interactiveGroups.set('cs3_io_bank', ioGroup);

    // 5. Dual Redundant 23 kW Power Delivery Rails & High-Efficiency PSU Bank
    const powerGroup = new THREE.Group();
    for (let p = 0; p < 4; p++) {
      const px = -0.36 + p * 0.24;
      const psu = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.22, 0.56), mats.busbarSilverCopper);
      psu.position.set(px, 0.18, -D / 2 + 0.32);
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.04), solarGold);
      pull.position.set(px, 0.18, -D / 2 - 0.02);
      powerGroup.add(psu, pull);
    }
    // Dual copper/gold power rails routing straight up into the vertical VRM block
    for (const rx of [0.36, 0.46]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.88, 0.09), rx === 0.36 ? solarGold : mats.copper);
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
