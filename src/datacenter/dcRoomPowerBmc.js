import * as THREE from 'three';
import {
  createBeveledBox,
  createOSFPCageRow,
  createUQDValve,
  createSmoothPipe,
  createAxialFan,
  createTorxScrewCluster
} from '../utils/realisticParts.js';

// ============================================================================
// Shared PBR Helpers & Procedural Terminal Screen Textures
// ============================================================================

function makeMetalMat(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: opts.metalness ?? 0.72,
    roughness: opts.roughness ?? 0.30,
    clearcoat: opts.clearcoat ?? 0.20,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.35,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0.0,
    transparent: opts.opacity !== undefined && opts.opacity < 1,
    opacity: opts.opacity ?? 1
  });
}

function makeGlowMat(color, intensity = 1.1, opacity = 1) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.22,
    metalness: 0.15,
    transparent: opacity < 1,
    opacity
  });
}

function makeGlassMat(color = 0x38bdf8, opacity = 0.18) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.05,
    roughness: 0.08,
    transmission: 0.35,
    transparent: true,
    opacity,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  });
}

function createConsoleScreenMaterial(title, lines, accent = '#38bdf8', bg = '#07111e') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx2d = canvas.getContext('2d');

  ctx2d.fillStyle = bg;
  ctx2d.fillRect(0, 0, 512, 320);

  // Subtle scanlines
  ctx2d.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < 320; y += 4) ctx2d.fillRect(0, y, 512, 1);

  // Header bar
  ctx2d.fillStyle = accent;
  ctx2d.fillRect(0, 0, 512, 42);
  ctx2d.fillStyle = '#040a12';
  ctx2d.font = 'bold 20px monospace';
  ctx2d.fillText(title, 16, 28);

  // Border
  ctx2d.strokeStyle = accent;
  ctx2d.lineWidth = 4;
  ctx2d.strokeRect(2, 2, 508, 316);

  // Terminal lines
  ctx2d.font = 'bold 17px monospace';
  lines.forEach((line, idx) => {
    ctx2d.fillStyle = line.color || '#e2e8f0';
    ctx2d.fillText(line.text || line, 18, 78 + idx * 34);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.1
  });
  mat.userData.disposeTextures = true;
  return mat;
}

function addAnimatedPulses(group, curve, count, radius, color, speed = 0.28, phaseOffset = 0) {
  const mat = new THREE.MeshBasicMaterial({ color });
  const geo = new THREE.SphereGeometry(radius, 10, 10);
  const pulses = [];
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    pulses.push({
      mesh,
      curve,
      offset: (i / count + phaseOffset) % 1,
      speed
    });
  }
  return pulses;
}

function updatePulses(pulses, t) {
  if (!pulses) return;
  for (const p of pulses) {
    if (!p.mesh.visible) continue;
    const u = ((t * p.speed + p.offset) % 1 + 1) % 1;
    p.curve.getPointAt(u, p.mesh.position);
  }
}

// ============================================================================
// Verified Engineering Calculators
// ============================================================================

function calcRoomMetrics(roomType) {
  const isDlc = roomType === 'dlc_140kw';
  const rackCount = 12;
  const kwPerRack = isDlc ? 140 : 35;
  const totalItKw = rackCount * kwPerRack;
  const pue = isDlc ? 1.09 : 1.42;
  const facilityKw = totalItKw * pue;
  const rackU = isDlc ? 48 : 42;
  const coolantFlowLpmPerRack = isDlc ? (kwPerRack * 1000) / (4186 * 10) * 60 : 0; // deltaT = 10K
  const airCfmPerRack = isDlc ? 950 : (kwPerRack * 1000) / (1206 * 12) * 2118.88; // deltaT = 12K
  const floorLoadKgM2 = isDlc ? 1950 : 950;
  return {
    isDlc,
    rackCount,
    kwPerRack,
    totalItKw,
    pue,
    facilityKw,
    rackU,
    coolantFlowLpmPerRack,
    airCfmPerRack,
    floorLoadKgM2
  };
}

function calcPower2NMetrics(rackKwRaw, powerFault, busLoadPctRaw) {
  const rackKw = Number(rackKwRaw ?? 40);
  const busLoadPct = Number(busLoadPctRaw ?? 40);
  const fault = powerFault || 'normal';
  const pf = 0.95;
  const vLine = 380;

  // EXACT 3-phase 380V line current: I_total = (rackKw * 1000) / (sqrt(3) * 380 * 0.95)
  const iTotal = (rackKw * 1000) / (Math.sqrt(3) * vLine * pf);
  const iBusNormal = iTotal / 2;

  const isMainsCut = fault === 'mains_a_cut';
  const isPduTrip = fault === 'pdu_a_trip';

  const loadA = isPduTrip ? 0 : busLoadPct;
  const loadB = isPduTrip ? busLoadPct * 2 : busLoadPct;
  const survivingLoadPct = isPduTrip ? busLoadPct * 2 : busLoadPct;

  const iBusA = isPduTrip ? 0 : iBusNormal;
  const iBusB = isPduTrip ? iTotal : iBusNormal;

  const isOverloadTrip = survivingLoadPct >= 100;
  const isWarning = survivingLoadPct > 80 && survivingLoadPct < 100;

  // Rated breaker size for single bus derived from busLoadPct setting
  const busCapacityKw = (rackKw / 2) / (busLoadPct / 100);
  const busCapacityA = (busCapacityKw * 1000) / (Math.sqrt(3) * vLine * pf);

  let verdictText = '安全裕量 (≤ 80% 长期额定)';
  let verdictColor = '#10b981';
  if (isOverloadTrip) {
    verdictText = '级联跳闸宕机 (≥ 100% OVERLOAD TRIP!)';
    verdictColor = '#ef4444';
  } else if (isWarning) {
    verdictText = '临界告警 (81–99% 丧失热备裕量)';
    verdictColor = '#f59e0b';
  }

  return {
    rackKw,
    busLoadPct,
    fault,
    pf,
    vLine,
    iTotal,
    iBusNormal,
    iBusA,
    iBusB,
    loadA,
    loadB,
    survivingLoadPct,
    isMainsCut,
    isPduTrip,
    isOverloadTrip,
    isWarning,
    busCapacityKw,
    busCapacityA,
    verdictText,
    verdictColor
  };
}

// ============================================================================
// Reusable High-Detail AI Rack Builder (42U / 48U with U-Space Zones)
// ============================================================================

function buildDetailedRack(mats, opts = {}) {
  const {
    width = 1.16,
    height = 3.6,
    depth = 1.48,
    isDlc = false,
    isHero = false
  } = opts;

  const group = new THREE.Group();
  const sidePanels = [];

  // Base plinth & top cap
  const base = createBeveledBox(width, 0.14, depth, 0.04, 0.012, mats.anodizedObsidian);
  base.position.y = 0.07;
  const topCap = createBeveledBox(width, 0.12, depth, 0.04, 0.012, mats.anodizedObsidian);
  topCap.position.y = height - 0.06;
  group.add(base, topCap);

  // 4 corner structural rack posts
  const postGeo = new THREE.BoxGeometry(0.08, height - 0.20, 0.08);
  const px = width / 2 - 0.05;
  const pz = depth / 2 - 0.05;
  [[-px, -pz], [px, -pz], [-px, pz], [px, pz]].forEach(([x, z]) => {
    const post = new THREE.Mesh(postGeo, mats.rackFrame);
    post.position.set(x, height / 2, z);
    group.add(post);
  });

  // Side removable panels (slide out on Explode!)
  const leftSide = createBeveledBox(0.035, height - 0.24, depth - 0.12, 0.02, 0.005, mats.chassisCover);
  leftSide.position.set(-width / 2 + 0.018, height / 2, 0);
  const rightSide = createBeveledBox(0.035, height - 0.24, depth - 0.12, 0.02, 0.005, mats.chassisCover);
  rightSide.position.set(width / 2 - 0.018, height / 2, 0);
  group.add(leftSide, rightSide);
  sidePanels.push({ mesh: leftSide, baseX: leftSide.position.x, dir: -1 });
  sidePanels.push({ mesh: rightSide, baseX: rightSide.position.x, dir: 1 });

  // Rear perforated door (at -Z local; front faces +Z local)
  const rearDoor = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.14, height - 0.24, 0.028),
    mats.bezelVent
  );
  rearDoor.position.set(0, height / 2, -depth / 2 + 0.02);
  group.add(rearDoor);

  // Front accent bezel strips + Torx screws
  const trimMat = isDlc ? mats.nvGreenEmissive : mats.ledBlue;
  const topLed = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.035, 0.025), trimMat);
  topLed.position.set(0, height - 0.06, depth / 2 + 0.008);
  group.add(topLed);

  const screwPts = [
    [-width * 0.43, height + 0.005, -depth * 0.43],
    [width * 0.43, height + 0.005, -depth * 0.43],
    [-width * 0.43, height + 0.005, depth * 0.43],
    [width * 0.43, height + 0.005, depth * 0.43]
  ];
  const screws = createTorxScrewCluster(screwPts, 0.018, mats);
  group.add(screws);

  // ---- Internal U-Space Layout (Bottom -> Middle -> Top) ----
  const innerW = width - 0.16;
  const innerD = depth - 0.16;

  // 1. BOTTOM ZONE (1U-8U): Heavy Power Shelf & BBU Battery Shelf
  const pwrY = 0.44;
  const pwrH = 0.56;
  const pwrShelf = createBeveledBox(innerW, pwrH, innerD, 0.025, 0.008, mats.brushedDarkMetal);
  pwrShelf.position.set(0, pwrY, 0);
  group.add(pwrShelf);
  // 4x PSU modules on front face
  for (let p = 0; p < 4; p++) {
    const pxOff = (p - 1.5) * (innerW * 0.22);
    const psuFace = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.18, pwrH * 0.74, 0.03), mats.chassisSteel);
    psuFace.position.set(pxOff, pwrY, innerD / 2 + 0.01);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.12, 0.035, 0.05), mats.nvGold);
    handle.position.set(pxOff, pwrY - 0.08, innerD / 2 + 0.03);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.02), mats.nvGreenEmissive);
    led.position.set(pxOff + innerW * 0.05, pwrY + 0.14, innerD / 2 + 0.022);
    group.add(psuFace, handle, led);
  }

  // 2. MIDDLE ZONE (9U-35U): High-Density AI GPU Compute Servers
  const computeCount = isDlc ? 6 : 4;
  const compStartY = 0.86;
  const compSpan = height - 1.66;
  const compStep = compSpan / computeCount;
  const compH = compStep * 0.84;

  for (let c = 0; c < computeCount; c++) {
    const cy = compStartY + c * compStep + compH / 2;
    const srv = createBeveledBox(innerW, compH, innerD, 0.02, 0.006, mats.anodizedObsidian);
    srv.position.set(0, cy, 0);
    group.add(srv);

    const grille = new THREE.Mesh(
      new THREE.BoxGeometry(innerW * 0.88, compH * 0.72, 0.024),
      mats.bezelVent
    );
    grille.position.set(0, cy, innerD / 2 + 0.008);
    group.add(grille);

    // Status LED + NVMe drive bay accent
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, compH * 0.52, 0.026),
      c % 2 === 0 ? mats.ledBlue : mats.nvGreenEmissive
    );
    led.position.set(-innerW * 0.44, cy, innerD / 2 + 0.012);
    group.add(led);

    // DLC quick-disconnect manifold drops on front-right for liquid cooled compute blades
    if (isDlc) {
      const uqdCold = createUQDValve(0x0284c7, 0.72, mats);
      uqdCold.rotation.x = Math.PI / 2;
      uqdCold.position.set(innerW * 0.36, cy + compH * 0.16, innerD / 2 + 0.02);
      const uqdHot = createUQDValve(0xe11d48, 0.72, mats);
      uqdHot.rotation.x = Math.PI / 2;
      uqdHot.position.set(innerW * 0.43, cy - compH * 0.16, innerD / 2 + 0.02);
      group.add(uqdCold, uqdHot);
    }
  }

  // 3. TOP ZONE (36U-42U/48U): ToR / Leaf Switches + Fiber Patch Panel
  const torY = height - 0.44;
  const torBody = createBeveledBox(innerW, 0.36, innerD * 0.86, 0.02, 0.006, mats.brushedDarkMetal);
  torBody.position.set(0, torY, 0.04);
  group.add(torBody);

  const cageRow = createOSFPCageRow(isHero ? 8 : 6, isHero ? 0.11 : 0.14, mats, 0x38bdf8);
  cageRow.position.set(0, torY + 0.05, innerD / 2 - 0.02);
  group.add(cageRow);

  const oobRow = createOSFPCageRow(6, 0.12, mats, 0xf59e0b);
  oobRow.scale.set(0.85, 0.72, 0.85);
  oobRow.position.set(0, torY - 0.09, innerD / 2 - 0.02);
  group.add(oobRow);

  // DLC Vertical Rack Supply/Return Manifolds along rear-right corner
  if (isDlc) {
    const manGeo = new THREE.CylinderGeometry(0.036, 0.036, height - 0.25, 12);
    const coldMan = new THREE.Mesh(manGeo, mats.coolantBlue);
    coldMan.position.set(width / 2 - 0.09, height / 2, -depth / 2 + 0.12);
    const hotMan = new THREE.Mesh(manGeo, mats.coolantRed);
    hotMan.position.set(width / 2 - 0.18, height / 2, -depth / 2 + 0.12);
    group.add(coldMan, hotMan);
  }

  return { group, sidePanels, rearDoor };
}

// ============================================================================
// Factory Exporting Modes 1, 5, and 6
// ============================================================================

export function createRoomPowerBmcModes(mats) {
  // --------------------------------------------------------------------------
  // MODE 1: Virtual AI Server Room Overview & Facility Layout
  // --------------------------------------------------------------------------
  const modeRoomOverview = {
    id: 'room_overview',
    label: '① 虚拟机房全景与规划',
    camera: [13.6, 9.4, 15.2],
    target: [0, 2.1, 0],
    controls: [
      {
        key: 'roomType',
        type: 'select',
        label: '机房制冷与功率密度架构',
        options: [
          { value: 'air_40kw', label: '高密风冷 20–40kW/柜' },
          { value: 'dlc_140kw', label: '液冷超节点 140kW/柜' }
        ]
      },
      {
        key: 'showAirflow',
        type: 'select',
        label: '热力气流 / 液冷循环可视化',
        options: [
          { value: '1', label: '显示气流/液冷热力' },
          { value: '0', label: '隐藏气流' }
        ]
      }
    ],
    nodes: [
      {
        id: 'cold_aisle',
        name: '冷热通道封闭 (CAC)',
        short: '面对面冷通道玻璃封闭 · 杜绝冷热回流短路',
        color: '#38bdf8',
        camera: [0.4, 5.2, 11.4],
        target: [0, 1.9, 0]
      },
      {
        id: 'cable_trays',
        name: '顶置三层强弱电桥架',
        short: '顶层黄槽光纤 · 中层弱电 · 底层强电母线 ≥300mm',
        color: '#eab308',
        camera: [7.6, 8.2, 9.2],
        target: [0, 4.4, 0]
      },
      {
        id: 'row_rpp',
        name: '列头配电柜 (A/B RPP)',
        short: 'A路蓝 + B路橙 2N 列头配电母线直供整排机柜',
        color: '#f97316',
        camera: [-11.2, 5.0, 8.2],
        target: [-6.4, 2.0, 0]
      },
      {
        id: 'cdu_unit',
        name: 'CDU 液冷分配 / 精密空调',
        short: '140kW 液冷一次/二次侧板换泵组与地板下管廊',
        color: '#06b6d4',
        camera: [11.2, 5.0, -7.8],
        target: [6.4, 2.0, -2.5]
      },
      {
        id: 'core_net',
        name: '核心网络柜 (Spine/OOB)',
        short: '800G Spine 汇聚 + 光纤下线瀑布 + 带外管理',
        color: '#a855f7',
        camera: [11.2, 5.0, 8.2],
        target: [6.4, 2.0, 2.5]
      },
      {
        id: 'rack_u_layout',
        name: '42U/48U 机柜 U 位黄金排布',
        short: '底层重电源/BBU → 中层计算节点 → 顶层 ToR 交换',
        color: '#10b981',
        camera: [2.8, 3.8, 7.2],
        target: [-1.0, 2.0, -2.5]
      }
    ],

    build(ctx) {
      const { rootGroup, params, addLabel, registerPickable } = ctx;
      const roomType = params.roomType || 'air_40kw';
      const showFlow = String(params.showAirflow ?? '1') === '1';
      const m = calcRoomMetrics(roomType);
      const ms = ctx.modeState;

      ms.pulses = [];
      ms.fans = [];
      ms.explodeParts = [];

      const rackH = m.isDlc ? 3.92 : 3.55;
      const rowZ = 2.55;
      const aisleHalfZ = rowZ - 0.74; // ~1.81m cold aisle half-width

      // ---- 1. Raised Floor Deck (600x600mm modular tiles) ----
      const floorW = 18.2;
      const floorD = 11.2;
      const floorBase = createBeveledBox(floorW, 0.36, floorD, 0.08, 0.02, mats.anodizedObsidian);
      floorBase.position.set(0, 0.18, 0);
      rootGroup.add(floorBase);

      // Subtle floor tile grid overlay
      const tileGrid = new THREE.GridHelper(17.6, 22, 0x26446b, 0x162942);
      tileGrid.position.set(0, 0.37, 0);
      tileGrid.scale.set(1, 1, floorD / floorW);
      rootGroup.add(tileGrid);

      // Center Cold Aisle Floor: Perforated cold plenum tiles (Air) OR Recessed Stainless Liquid Trench (DLC)
      const aisleGroup = new THREE.Group();
      if (!m.isDlc) {
        // Glowing pressurized cold-air underfloor plenum strips + perforated tiles
        const plenumGlow = new THREE.Mesh(
          new THREE.BoxGeometry(10.6, 0.04, 2.4),
          makeGlowMat(0x0ea5e9, 0.55, 0.38)
        );
        plenumGlow.position.set(0, 0.365, 0);
        aisleGroup.add(plenumGlow);

        const perfMat = mats.bezelVent;
        for (let i = 0; i < 6; i++) {
          const tx = -4.25 + i * 1.7;
          const tile = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.03, 2.2), perfMat);
          tile.position.set(tx, 0.38, 0);
          aisleGroup.add(tile);
        }
      } else {
        // Recessed stainless liquid manifold trench + twin supply/return floor headers
        const trench = new THREE.Mesh(
          new THREE.BoxGeometry(12.2, 0.08, 1.35),
          mats.chassisSteel
        );
        trench.position.set(0.6, 0.35, 0);
        aisleGroup.add(trench);

        const glassCover = new THREE.Mesh(
          new THREE.BoxGeometry(12.0, 0.025, 1.2),
          makeGlassMat(0x38bdf8, 0.25)
        );
        glassCover.position.set(0.6, 0.405, 0);
        aisleGroup.add(glassCover);

        // Twin insulated stainless supply (blue) & return (red) headers inside trench
        const supplyHdr = createSmoothPipe([[-5.0, 0.37, -0.26], [6.4, 0.37, -0.26], [6.4, 0.37, -1.9]], 0.075, mats.coolantBlue);
        const returnHdr = createSmoothPipe([[-5.0, 0.37, 0.26], [6.0, 0.37, 0.26], [6.0, 0.37, -1.9]], 0.075, mats.coolantRed);
        aisleGroup.add(supplyHdr.mesh, returnHdr.mesh);

        if (showFlow) {
          ms.pulses.push(...addAnimatedPulses(rootGroup, supplyHdr.curve, 8, 0.095, 0x38bdf8, -0.22));
          ms.pulses.push(...addAnimatedPulses(rootGroup, returnHdr.curve, 8, 0.095, 0xf43f5e, 0.22));
        }
      }

      // ---- 2. Cold Aisle Containment (Translucent Glass Roof + Sliding End Doors) ----
      const roofGroup = new THREE.Group();
      const roofW = 10.6;
      const roofD = aisleHalfZ * 2;
      const roofGlass = new THREE.Mesh(
        new THREE.BoxGeometry(roofW, 0.05, roofD),
        makeGlassMat(0x38bdf8, 0.20)
      );
      roofGlass.position.set(0, rackH + 0.38, 0);
      roofGroup.add(roofGlass);

      // Aluminum framing ribs across containment roof
      const ribGeo = new THREE.BoxGeometry(0.08, 0.09, roofD + 0.08);
      for (let i = 0; i <= 6; i++) {
        const rx = -5.2 + i * (10.4 / 6);
        const rib = new THREE.Mesh(ribGeo, mats.chassisSteel);
        rib.position.set(rx, rackH + 0.40, 0);
        roofGroup.add(rib);
      }
      // Side longitudinal headers with subtle ice-blue containment LED strip
      [-aisleHalfZ, aisleHalfZ].forEach((sz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.09, 0.08), mats.chassisSteel);
        rail.position.set(0, rackH + 0.40, sz);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(roofW - 0.2, 0.028, 0.03), mats.ledBlue);
        strip.position.set(0, rackH + 0.34, sz * 0.96);
        roofGroup.add(rail, strip);
      });
      aisleGroup.add(roofGroup);
      ms.explodeParts.push({ obj: roofGroup, axis: 'y', base: 0, delta: 2.15 });

      // Containment end sliding glass doors (at x = -5.25 and +5.25)
      [-5.25, 5.25].forEach((dx) => {
        [-0.78, 0.78].forEach((dz) => {
          const leaf = new THREE.Group();
          const glass = new THREE.Mesh(
            new THREE.BoxGeometry(0.05, rackH - 0.12, 1.48),
            makeGlassMat(0x7dd3fc, 0.22)
          );
          const frame = new THREE.Mesh(
            new THREE.BoxGeometry(0.075, rackH - 0.06, 0.07),
            mats.chassisSteel
          );
          frame.position.z = dz > 0 ? 0.74 : -0.74;
          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.48, 0.04), mats.nvGold);
          handle.position.z = dz > 0 ? -0.58 : 0.58;
          leaf.add(glass, frame, handle);
          leaf.position.set(dx, 0.36 + rackH / 2, dz);
          aisleGroup.add(leaf);
          ms.explodeParts.push({ obj: leaf, axis: 'z', base: dz, delta: dz > 0 ? 0.9 : -0.9 });
        });
      });

      registerPickable(aisleGroup, 'cold_aisle');
      rootGroup.add(aisleGroup);

      // ---- 3. Two Facing Rows of 6x 42U/48U Dark-Titanium Beveled Racks ----
      const rackXs = [-4.25, -2.55, -0.85, 0.85, 2.55, 4.25];
      const rackLayoutGrp = new THREE.Group();

      rackXs.forEach((rx, idx) => {
        // Row A (North, z = -rowZ, faces +Z into Cold Aisle)
        const isHero = idx === 2;
        const rA = buildDetailedRack(mats, { height: rackH, isDlc: m.isDlc, isHero });
        rA.group.position.set(rx, 0.36, -rowZ);
        rackLayoutGrp.add(rA.group);

        // Row B (South, z = +rowZ, rotated PI to face -Z into Cold Aisle)
        const rB = buildDetailedRack(mats, { height: rackH, isDlc: m.isDlc, isHero: false });
        rB.group.position.set(rx, 0.36, rowZ);
        rB.group.rotation.y = Math.PI;
        rackLayoutGrp.add(rB.group);

        // Explode reveals side panels of hero racks & front row
        rA.sidePanels.forEach((sp) => {
          ms.explodeParts.push({ obj: sp.mesh, axis: 'x', base: sp.baseX, delta: sp.dir * (isHero ? 0.42 : 0.16) });
        });
        rB.sidePanels.forEach((sp) => {
          ms.explodeParts.push({ obj: sp.mesh, axis: 'x', base: sp.baseX, delta: sp.dir * 0.16 });
        });

        // Animated Thermal Airflow OR Liquid Coolant Loops per rack pair
        if (showFlow) {
          if (!m.isDlc) {
            // Cold air rises from aisle floor -> enters Row A front -> exits Row A rear hot
            const coldA = createSmoothPipe([
              [rx, 0.44, -0.55],
              [rx, 1.4 + (idx % 2) * 0.5, -1.35],
              [rx, 1.9 + (idx % 2) * 0.35, -1.85]
            ], 0.028, makeGlowMat(0x38bdf8, 0.8, 0.42));
            const hotA = createSmoothPipe([
              [rx, 2.0, -3.32],
              [rx, 2.85, -4.05],
              [rx, 4.75, -4.45]
            ], 0.032, makeGlowMat(0xf97316, 0.9, 0.45));

            const coldB = createSmoothPipe([
              [rx, 0.44, 0.55],
              [rx, 1.4 + (idx % 2) * 0.5, 1.35],
              [rx, 1.9 + (idx % 2) * 0.35, 1.85]
            ], 0.028, makeGlowMat(0x38bdf8, 0.8, 0.42));
            const hotB = createSmoothPipe([
              [rx, 2.0, 3.32],
              [rx, 2.85, 4.05],
              [rx, 4.75, 4.45]
            ], 0.032, makeGlowMat(0xf97316, 0.9, 0.45));

            rootGroup.add(coldA.mesh, hotA.mesh, coldB.mesh, hotB.mesh);
            ms.pulses.push(...addAnimatedPulses(rootGroup, coldA.curve, 2, 0.075, 0x38bdf8, 0.48, idx * 0.14));
            ms.pulses.push(...addAnimatedPulses(rootGroup, hotA.curve, 2, 0.085, 0xfb923c, 0.42, idx * 0.17));
            ms.pulses.push(...addAnimatedPulses(rootGroup, coldB.curve, 2, 0.075, 0x38bdf8, 0.48, idx * 0.19));
            ms.pulses.push(...addAnimatedPulses(rootGroup, hotB.curve, 2, 0.085, 0xfb923c, 0.42, idx * 0.21));
          } else {
            // DLC overhead branch drops from aisle trench/manifold into each rack
            const dropA = createSmoothPipe([
              [rx, 0.40, -0.26],
              [rx, 0.52, -1.75],
              [rx, rackH * 0.65, -2.05]
            ], 0.026, mats.coolantBlue);
            const retA = createSmoothPipe([
              [rx + 0.18, rackH * 0.72, -3.15],
              [rx + 0.18, 0.55, -3.35],
              [rx + 0.18, 0.40, 0.26]
            ], 0.026, mats.coolantRed);
            rootGroup.add(dropA.mesh, retA.mesh);
            ms.pulses.push(...addAnimatedPulses(rootGroup, dropA.curve, 2, 0.068, 0x38bdf8, 0.52, idx * 0.16));
            ms.pulses.push(...addAnimatedPulses(rootGroup, retA.curve, 2, 0.068, 0xf43f5e, 0.48, idx * 0.12));
          }
        }
      });

      registerPickable(rackLayoutGrp, 'rack_u_layout');
      rootGroup.add(rackLayoutGrp);

      // ---- 4. Authentic 3-Tier Overhead Cable Bridges (Yellow Fiber / Blue Copper / Crimson Power Busway) ----
      const traysGrp = new THREE.Group();
      const yPower = 0.36 + rackH + 0.38;   // Bottom: Heavy Power Busway (A+B 380V/800V)
      const yCopper = 0.36 + rackH + 0.88;  // Middle: Blue/Cyan Copper Network + BMC Tray
      const yFiber = 0.36 + rackH + 1.38;   // Top: Bright Yellow Fiber Runner (400G/800G optical)

      const yellowFiberMat = makeMetalMat(0xeab308, { metalness: 0.25, roughness: 0.32, emissive: 0xca8a04, emissiveIntensity: 0.24 });
      const cyanTrayMat = makeMetalMat(0x0284c7, { metalness: 0.65, roughness: 0.28, emissive: 0x0369a1, emissiveIntensity: 0.20 });
      const powerBusMat = makeMetalMat(0xdc2626, { metalness: 0.62, roughness: 0.26, emissive: 0x991b1b, emissiveIntensity: 0.28 });

      const bridgeLen = 13.6;
      [-rowZ, rowZ].forEach((rz) => {
        // Tier 1 (Top): Bright Yellow Fiber U-Channel Runner
        const fBase = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.06, 0.44), yellowFiberMat);
        fBase.position.set(0.3, yFiber, rz);
        const fWall1 = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.16, 0.04), yellowFiberMat);
        fWall1.position.set(0.3, yFiber + 0.08, rz - 0.20);
        const fWall2 = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.16, 0.04), yellowFiberMat);
        fWall2.position.set(0.3, yFiber + 0.08, rz + 0.20);
        traysGrp.add(fBase, fWall1, fWall2);

        // Tier 2 (Middle): Blue/Cyan Ladder Tray with cross rungs
        const cRail1 = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.09, 0.05), cyanTrayMat);
        cRail1.position.set(0.3, yCopper, rz - 0.22);
        const cRail2 = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.09, 0.05), cyanTrayMat);
        cRail2.position.set(0.3, yCopper, rz + 0.22);
        traysGrp.add(cRail1, cRail2);
        for (let r = -6; r <= 6; r++) {
          const rung = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.44), cyanTrayMat);
          rung.position.set(r * 1.05 + 0.3, yCopper - 0.02, rz);
          traysGrp.add(rung);
        }

        // Tier 3 (Bottom): Crimson + Copper Heavy A+B Power Busway with tap-off boxes per rack
        const pHousing = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.16, 0.22), powerBusMat);
        pHousing.position.set(-0.2, yPower, rz - 0.18);
        const pCopper = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 0.12, 0.16), mats.copper);
        pCopper.position.set(-0.2, yPower, rz + 0.16);
        traysGrp.add(pHousing, pCopper);

        // Tap-off boxes & bend-radius fiber waterfall drops at each rack
        rackXs.forEach((rx) => {
          const tapBox = createBeveledBox(0.34, 0.22, 0.30, 0.02, 0.005, mats.anodizedObsidian);
          tapBox.position.set(rx, yPower - 0.12, rz - 0.18);
          traysGrp.add(tapBox);

          // Yellow optical waterfall drop curving smoothly into top ToR switch
          const wf = createSmoothPipe([
            [rx, yFiber + 0.04, rz],
            [rx, yFiber - 0.35, rz + (rz < 0 ? 0.32 : -0.32)],
            [rx, 0.36 + rackH - 0.04, rz + (rz < 0 ? 0.36 : -0.36)]
          ], 0.028, yellowFiberMat);
          traysGrp.add(wf.mesh);
        });

        // Threaded ceiling suspension rods
        [-5.4, -1.6, 2.2, 5.8].forEach((sx) => {
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.85, 6), mats.chassisSteel);
          rod.position.set(sx, yPower + 0.72, rz);
          traysGrp.add(rod);
        });
      });

      // Cross-aisle overhead bridges connecting Row A & Row B to Core Network Rack & RPP
      [-6.2, 6.4].forEach((cx) => {
        const crossF = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, rowZ * 2 + 0.4), yellowFiberMat);
        crossF.position.set(cx, yFiber, 0);
        const crossC = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, rowZ * 2 + 0.4), cyanTrayMat);
        crossC.position.set(cx, yCopper, 0);
        const crossP = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, rowZ * 2 + 0.4), powerBusMat);
        crossP.position.set(cx, yPower, 0);
        traysGrp.add(crossF, crossC, crossP);
      });

      // Animated data & power pulses on top fiber & bottom power busways
      const fiberPath = createSmoothPipe([[-4.2, yFiber + 0.1, -rowZ], [6.4, yFiber + 0.1, -rowZ], [6.4, yFiber + 0.1, rowZ]], 0.012, yellowFiberMat);
      const powerPath = createSmoothPipe([[-6.4, yPower, -rowZ], [4.2, yPower, -rowZ]], 0.012, mats.copper);
      ms.pulses.push(...addAnimatedPulses(rootGroup, fiberPath.curve, 5, 0.07, 0xfef08a, 0.34));
      ms.pulses.push(...addAnimatedPulses(rootGroup, powerPath.curve, 4, 0.075, 0xf87171, 0.25));

      registerPickable(traysGrp, 'cable_trays');
      rootGroup.add(traysGrp);

      // ---- 5. End-of-Row A/B Power RPP Cabinets (West End: x = -6.55) ----
      const rppGrp = new THREE.Group();
      [
        { z: -rowZ, color: 0x0284c7, accent: '#38bdf8', label: 'RPP-A (380V/800V)' },
        { z: rowZ, color: 0xd97706, accent: '#f59e0b', label: 'RPP-B (2N REDUNDANT)' }
      ].forEach((cfg) => {
        const cab = createBeveledBox(1.55, rackH * 0.92, 1.55, 0.04, 0.014, mats.brushedDarkMetal);
        cab.position.set(-6.55, 0.36 + rackH * 0.46, cfg.z);
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, rackH * 0.84, 1.58),
          makeGlowMat(cfg.color, 0.9)
        );
        stripe.position.set(-7.28, 0.36 + rackH * 0.46, cfg.z);
        const meter = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.62, 0.92),
          createConsoleScreenMaterial(cfg.label, [
            { text: `LOAD: ${(m.totalItKw / 2).toFixed(0)} kW / BUS`, color: cfg.accent },
            { text: 'PF: 0.96  THD: 1.8%', color: '#10b981' },
            { text: 'BREAKER: CLOSED (40%)', color: '#e2e8f0' }
          ], cfg.accent)
        );
        meter.position.set(-7.34, 0.36 + rackH * 0.62, cfg.z);
        // Heavy copper riser into overhead busway
        const riser = createSmoothPipe([
          [-6.55, 0.36 + rackH * 0.92, cfg.z],
          [-6.55, yPower, cfg.z],
          [-5.6, yPower, cfg.z]
        ], 0.085, mats.copper);
        rppGrp.add(cab, stripe, meter, riser.mesh);
      });
      registerPickable(rppGrp, 'row_rpp');
      rootGroup.add(rppGrp);

      // ---- 6. End-of-Row CDU Liquid Cooling Unit / CRAC (East-North: x = +6.55, z = -rowZ) ----
      const cduGrp = new THREE.Group();
      const cduCab = createBeveledBox(1.65, rackH * 0.94, 1.58, 0.04, 0.014, mats.chassisSteel);
      cduCab.position.set(6.55, 0.36 + rackH * 0.47, -rowZ);
      cduGrp.add(cduCab);

      const cduScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.68, 0.98),
        createConsoleScreenMaterial(
          m.isDlc ? 'CDU 1.5MW LIQUID' : 'CRAC AIR + CDU READY',
          m.isDlc
            ? [
                { text: 'SUPPLY: 36.0°C (CHILLER-FREE)', color: '#38bdf8' },
                { text: 'RETURN: 46.0°C (ΔT=10K)', color: '#fb7185' },
                { text: `FLOW: ${(m.coolantFlowLpmPerRack * 12).toFixed(0)} L/min`, color: '#10b981' }
              ]
            : [
                { text: 'COLD AISLE: 22.0°C', color: '#38bdf8' },
                { text: 'HOT RETURN: 34.0°C', color: '#fb923c' },
                { text: 'PUE: 1.42 (AIR LIMIT ~40kW)', color: '#f59e0b' }
              ],
          '#06b6d4'
        )
      );
      cduScreen.position.set(7.40, 0.36 + rackH * 0.64, -rowZ);
      cduGrp.add(cduScreen);

      // Insulated primary/secondary stainless pipes + UQD ports
      const pSup = createSmoothPipe([[6.55, 0.36 + rackH * 0.94, -rowZ - 0.28], [6.55, yPower + 0.2, -rowZ - 0.28], [7.6, yPower + 0.2, -rowZ - 0.28]], 0.09, mats.coolantBlue);
      const pRet = createSmoothPipe([[6.55, 0.36 + rackH * 0.94, -rowZ + 0.28], [6.55, yPower + 0.2, -rowZ + 0.28], [7.6, yPower + 0.2, -rowZ + 0.28]], 0.09, mats.coolantRed);
      cduGrp.add(pSup.mesh, pRet.mesh);

      for (let u = 0; u < 3; u++) {
        const vBlue = createUQDValve(0x0284c7, 1.35, mats);
        vBlue.position.set(6.1 + u * 0.42, 0.36 + rackH * 0.94, -rowZ + 0.56);
        const vRed = createUQDValve(0xe11d48, 1.35, mats);
        vRed.position.set(6.1 + u * 0.42, 0.36 + rackH * 0.94, -rowZ - 0.56);
        cduGrp.add(vBlue, vRed);
      }

      // Dual top/front axial blowers (active CRAC blowers or CDU cabinet exhaust fans)
      for (let f = 0; f < 2; f++) {
        const fan = createAxialFan(0.28, 0.14, mats);
        fan.group.position.set(7.38, 1.25 + f * 0.68, -rowZ);
        fan.group.rotation.y = Math.PI / 2;
        cduGrp.add(fan.group);
        ms.fans.push({ rotor: fan.rotor, speed: m.isDlc ? 7.5 : 14.0 });
      }
      registerPickable(cduGrp, 'cdu_unit');
      rootGroup.add(cduGrp);

      // ---- 7. End-of-Row Core Network Rack (East-South: x = +6.55, z = +rowZ) ----
      const coreGrp = new THREE.Group();
      const coreCab = createBeveledBox(1.48, rackH * 0.96, 1.56, 0.04, 0.012, mats.anodizedObsidian);
      coreCab.position.set(6.55, 0.36 + rackH * 0.48, rowZ);
      coreGrp.add(coreCab);

      // 4x 800G Spine Switch chassis with high-density OSFP optical cages
      for (let s = 0; s < 4; s++) {
        const sy = 1.15 + s * 0.68;
        const sw = createBeveledBox(1.36, 0.44, 1.46, 0.02, 0.006, mats.purpleAccent);
        sw.position.set(6.55, sy, rowZ);
        const cages = createOSFPCageRow(8, 0.145, mats, 0xa855f7);
        cages.rotation.y = Math.PI / 2;
        cages.position.set(7.28, sy, rowZ);
        coreGrp.add(sw, cages);
      }
      // Yellow fiber trunk waterfall descending from top fiber bridge into Core Network Rack
      const coreDrop = createSmoothPipe([
        [6.55, yFiber, rowZ],
        [6.55, yFiber - 0.35, rowZ + 0.55],
        [6.55, 0.36 + rackH * 0.96, rowZ + 0.35]
      ], 0.065, yellowFiberMat);
      coreGrp.add(coreDrop.mesh);
      registerPickable(coreGrp, 'core_net');
      rootGroup.add(coreGrp);

      // ---- 3D Callout Labels ----
      addLabel([0, rackH + 0.65, 0], m.isDlc ? '❄️ 封闭冷通道 + 液冷管廊' : '❄️ 封闭冷通道 (CAC 22°C)', '#38bdf8');
      addLabel([0, yFiber + 0.42, -rowZ], '🟡 顶层光纤黄槽 / 🔵 中层弱电 / 🔴 底层强电母线', '#facc15');
      addLabel([-6.55, rackH + 0.72, 0], '⚡ A/B 列头配电柜 (RPP)', '#f97316');
      addLabel([6.55, rackH + 0.72, -rowZ], m.isDlc ? '💧 CDU 液冷分配单元 (140kW/柜)' : '🌬️ 精密空调 CRAC / CDU 预留', '#06b6d4');
      addLabel([6.55, rackH + 0.72, rowZ], '🌐 核心网络柜 (800G Spine/OOB)', '#c084fc');
      addLabel([-0.85, 2.25, -rowZ - 0.9], '📦 42U/48U: 底电源 → 中算力 → 顶ToR', '#34d399');

      ctx.setTelemetry(
        `AI SERVER ROOM · ${m.isDlc ? 'DLC 140kW/RACK' : 'AIR 35kW/RACK'} · 12 RACKS = ${(m.totalItKw / 1000).toFixed(2)} MW IT · PUE ${m.pue.toFixed(2)}`
      );
    },

    update(ctx, t, dt) {
      const ms = ctx.modeState;
      const ex = ctx.explode || 0;
      if (ms.explodeParts) {
        for (const p of ms.explodeParts) {
          p.obj.position[p.axis] = p.base + p.delta * ex;
        }
      }
      if (ms.fans) {
        for (const f of ms.fans) {
          f.rotor.rotation.z += dt * f.speed;
        }
      }
      updatePulses(ms.pulses, t);
    },

    getInspector(params, selectedId) {
      const m = calcRoomMetrics(params.roomType || 'air_40kw');
      const nodeDetails = {
        cold_aisle: {
          title: '冷热通道封闭 (Cold Aisle Containment)',
          subtitle: '面对面进风、背靠背排热，彻底消除冷热空气短路回流',
          eli5: '机柜全部“面对面”排成两列，中间夹出封闭玻璃冷通道；冷风只进不混，热风从背后直排回风口，空调效率瞬间暴涨 30% 以上！'
        },
        cable_trays: {
          title: '机房顶置三层强弱电桥架规范',
          subtitle: '顶层黄槽光纤 → 中层蓝槽弱电 → 底层红铜强电母线（垂直间距 ≥300mm）',
          eli5: '机房天花板走线绝不是乱挂一团：娇贵的光纤住顶层专属“黄槽”防踩折，网线住中层，380V/800V 大电流母线住最底层，彻底隔离强电磁干扰！'
        },
        row_rpp: {
          title: '列头配电柜 (Row Power Panel / RPP)',
          subtitle: '一排机柜的“总电闸管家”：A路蓝 + B路橙双总线独立配电',
          eli5: '每排机柜尽头都有一对 A/B 列头柜，直接把机房高压母线分成每一台机柜的独立空开，实时监测三相电流、功率因数与谐波，单路故障零中断！'
        },
        cdu_unit: {
          title: m.isDlc ? 'CDU 液冷分配单元 (140kW/柜核心心脏)' : '风冷精密空调 CRAC 与液冷演进边界',
          subtitle: m.isDlc ? '一次侧园区冷源 ⇄ 不锈钢板式换热器 ⇄ 二次侧去离子水/丙二醇闭环' : '风冷极限约 35–45kW/柜；突破 100kW 必须切换 DLC 液冷',
          eli5: m.isDlc
            ? '水的单位体积储热能力（体积比热容 ρ·c_p，质量比热容 c_p = 4,186 J/(kg·K)）是空气的 ~3,400 倍！CDU 像给整排 AI 机柜装上封闭恒温循环水泵，用 36°C 温水就能带走 140kW/柜的恐怖热量，甚至不用开冷水压缩机！'
            : '架空地板下打满加压冷风，通过穿孔地板吹进冷通道；但单柜超过 40kW 时风速会呼啸如台风且局部热点频发，必须向液冷演进！'
        },
        core_net: {
          title: '核心网络柜 (Spine / Core / OOB 汇聚)',
          subtitle: '400G/800G RoCE/InfiniBand Spine 交换机 + 独立带外管理汇聚',
          eli5: '整排机柜顶层的 ToR 交换机光纤全部沿着黄色光纤槽汇流到列尾核心柜，实现任意两台 GPU 服务器之间低微秒级无阻塞高速互联！'
        },
        rack_u_layout: {
          title: `${m.rackU}U 机柜 U 位黄金排布法则`,
          subtitle: '重心下移防倾倒 + 上走线最短路径：底电源/BBU → 中算力 → 顶 ToR',
          eli5: '装机柜就像码积木：最沉的电源框和电池 (BBU) 压在最底 1U–8U 稳重心，中间 9U–35U 满插 AI GPU 服务器，最顶 36U–42U 放 ToR 交换机方便光纤就近上桥架！'
        }
      };
      const cur = nodeDetails[selectedId] || nodeDetails.cold_aisle;

      return {
        badges: ['MODE 1 · 虚拟机房全景', m.isDlc ? 'DLC 140kW/柜' : '高密风冷 35kW/柜', `PUE ${m.pue.toFixed(2)}`],
        title: cur.title,
        subtitle: cur.subtitle,
        eli5: cur.eli5,
        kpis: [
          { k: '单机柜功率密度', v: `${m.kwPerRack} kW`, s: `${m.rackU}U 标准/MGX 机柜`, color: m.isDlc ? '#38bdf8' : '#f59e0b' },
          { k: '12 柜总 IT 算力功耗', v: `${(m.totalItKw / 1000).toFixed(2)} MW`, s: `机房总供电 ${(m.facilityKw / 1000).toFixed(2)} MW`, color: '#10b981' },
          { k: '整机房能效 PUE', v: m.pue.toFixed(2), s: m.isDlc ? '温水液冷省电 ~23%' : '传统风冷制冷损耗高', color: m.isDlc ? '#10b981' : '#f97316' },
          { k: '地板承重 / 传热介质', v: `${m.floorLoadKgM2} kg/m²`, s: m.isDlc ? `单柜液冷 ${m.coolantFlowLpmPerRack.toFixed(0)} L/min` : `单柜风量 ${m.airCfmPerRack.toFixed(0)} CFM`, color: '#a855f7' }
        ],
        formula: m.isDlc
          ? `<b>液冷流量公式 (ΔT = 10°C)：</b><br/>Q = P / (c<sub>p</sub> · ΔT) = ${m.kwPerRack * 1000} W / (4186 × 10) = <b>${(m.coolantFlowLpmPerRack / 60).toFixed(2)} L/s (${m.coolantFlowLpmPerRack.toFixed(1)} L/min/柜)</b><br/><b>整排总功耗：</b> 12 × 140 kW × PUE 1.09 = <b>${m.facilityKw.toFixed(0)} kW (${(m.facilityKw / 1000).toFixed(2)} MW)</b>`
          : `<b>风冷风量公式 (ΔT = 12°C)：</b><br/>V̇ = P / (ρ·c<sub>p</sub>·ΔT) = ${m.kwPerRack * 1000} W / (1206 × 12) = <b>${(m.airCfmPerRack / 2118.88).toFixed(2)} m³/s (${m.airCfmPerRack.toFixed(0)} CFM/柜)</b><br/><b>强弱电隔离铁律：</b> 光纤黄槽 (顶) ↔ 弱电桥架 (中) ↔ 强电母线 (底) 间距 ≥ <b>300 mm</b>`,
        deepPoints: [
          '<b>冷热通道封闭铁律：</b>未封闭机房冷热气流混合率高达 30%–45%，会导致冷通道顶部服务器吸热降频；加装封闭玻璃顶棚和端门后送风温度可提高 3–5°C 显著降低 PUE。',
          '<b>三层桥架避坑指南：</b>光纤弯曲半径必须 ≥ 10 倍线径（≥30mm），严禁与沉重电力电缆同槽挤压；强电母线位于最底层既避免向下滴落隐患又满足 ≥300mm 抗电磁干扰规范。',
          '<b>机柜 U 位重心与走线法则：</b>重型 UPS/Power Shelf/BBU 永远放最底端；计算服务器居中并加装盲板 (Blanking Panel) 堵住空 U 位防热风倒灌；ToR/Leaf 交换机置顶缩短跳线长度。',
          '<b>拖动底部“展开”滑块：</b>可平滑抬升冷通道玻璃顶棚、拉开端门并打开机柜侧板，透视内部 42U/48U 堆叠细节！'
        ]
      };
    }
  };

  // --------------------------------------------------------------------------
  // MODE 5: 2N Redundant Power Engineering & Live Overload Trip Drill
  // --------------------------------------------------------------------------
  const modePowerLoad = {
    id: 'power_load',
    label: '⑤ 供配电 2N 冗余与负载演练',
    camera: [0.4, 7.8, 17.6],
    target: [0.4, 2.0, 0],
    controls: [
      {
        key: 'rackKw',
        type: 'select',
        label: '目标机柜额定功耗 (380V 3相)',
        options: [
          { value: 15, label: '15 kW 常规8卡柜' },
          { value: 40, label: '40 kW 高密风冷柜' },
          { value: 140, label: '140 kW 液冷超节点' },
          { value: 240, label: '240 kW Rubin/Helios' }
        ]
      },
      {
        key: 'powerFault',
        type: 'select',
        label: '供配电故障注入演练 (Fault Drill)',
        options: [
          { value: 'normal', label: '2N 正常双路供电' },
          { value: 'mains_a_cut', label: '模拟 A路市电断电(UPS+柴发)' },
          { value: 'pdu_a_trip', label: '模拟 A路 PDU 跳闸(单路接管!)' }
        ]
      },
      {
        key: 'busLoadPct',
        type: 'range',
        label: '常态单路母线负载率 (黄金红线 ≤40–45%)',
        min: 25,
        max: 65,
        step: 5,
        format: (v) => `${v ?? 40}% /路`
      }
    ],
    nodes: [
      {
        id: 'mains_ats_gen',
        name: '双路市电 + ATS + 柴油发电机',
        short: '两路独立变电站市电 + 断电 10s 自动黑启动柴发',
        color: '#38bdf8',
        camera: [-10.8, 5.8, 9.8],
        target: [-7.2, 1.8, -0.6]
      },
      {
        id: 'ups_2n',
        name: '2N 双总线 UPS 与锂电池组',
        short: '0ms 无缝接管市电断电，撑过柴发启动与并网窗口',
        color: '#10b981',
        camera: [-5.8, 5.4, 9.8],
        target: [-3.2, 1.8, 0]
      },
      {
        id: 'row_rpp_pdu',
        name: '列头 RPP 与机柜双路 3相 rPDU',
        short: '左蓝 A路 + 右橙 B路；单路跳闸时另一路瞬间负载翻倍!',
        color: '#f59e0b',
        camera: [3.2, 5.2, 10.2],
        target: [3.2, 2.2, 0]
      },
      {
        id: 'psu_redundancy',
        name: '服务器 3+3 / 5+1 冗余电源',
        short: '每台服务器双路交叉接入 A/B PDU，绝不插在同一路!',
        color: '#a855f7',
        camera: [6.8, 4.6, 8.8],
        target: [4.8, 2.0, 0]
      },
      {
        id: 'three_phase_bal',
        name: '三相 L1/L2/L3 均衡与过载仪表柱',
        short: '实时监测单路负载率与 80% 安全线 / 100% 级联跳闸线',
        color: '#ef4444',
        camera: [10.4, 5.2, 8.4],
        target: [8.2, 2.2, 0]
      }
    ],

    build(ctx) {
      const { rootGroup, params, addLabel, registerPickable } = ctx;
      const m = calcPower2NMetrics(params.rackKw, params.powerFault, params.busLoadPct);
      const ms = ctx.modeState;

      ms.pulses = [];
      ms.fans = [];
      ms.explodeParts = [];
      ms.alarmMeshes = [];
      ms.phaseBars = [];
      ms.isOverloadTrip = m.isOverloadTrip;
      ms.isPduTrip = m.isPduTrip;
      ms.isMainsCut = m.isMainsCut;

      const zA = -2.35; // A-Path (Blue)
      const zB = 2.35;  // B-Path (Amber)

      // Base industrial electrical platform
      const deck = createBeveledBox(20.6, 0.30, 10.2, 0.08, 0.02, mats.anodizedObsidian);
      deck.position.set(0.4, 0.15, 0);
      rootGroup.add(deck);

      // Path lane floor markers
      const laneA = new THREE.Mesh(
        new THREE.BoxGeometry(14.0, 0.025, 1.85),
        makeGlowMat(m.isPduTrip ? 0x475569 : 0x0284c7, 0.35, 0.25)
      );
      laneA.position.set(-2.0, 0.31, zA);
      const laneB = new THREE.Mesh(
        new THREE.BoxGeometry(14.0, 0.025, 1.85),
        makeGlowMat(m.isOverloadTrip ? 0xef4444 : 0xd97706, m.isOverloadTrip ? 0.9 : 0.35, 0.28)
      );
      laneB.position.set(-2.0, 0.31, zB);
      rootGroup.add(laneA, laneB);

      // ---- STAGE 1: Utility A/B Mains + ATS + Backup Diesel Generator (x = -7.6) ----
      const mainsGrp = new THREE.Group();

      // Utility A Transformer (dims/red-off during mains_a_cut)
      const utilAColor = m.isMainsCut ? 0x334155 : 0x0284c7;
      const txA = createBeveledBox(1.8, 2.2, 1.8, 0.04, 0.015, mats.brushedDarkMetal);
      txA.position.set(-7.8, 1.4, zA);
      const txABar = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.22, 1.84), makeGlowMat(utilAColor, m.isMainsCut ? 0.15 : 1.0));
      txABar.position.set(-7.8, 2.35, zA);
      mainsGrp.add(txA, txABar);

      // 3 HV ceramic bushings on Utility A & B
      [-0.48, 0, 0.48].forEach((bx) => {
        const bushA = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.65, 10), m.isMainsCut ? mats.ferriteDark : mats.coolantBlue);
        bushA.position.set(-7.8 + bx, 2.82, zA);
        const bushB = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.65, 10), mats.nvGold);
        bushB.position.set(-7.8 + bx, 2.82, zB);
        mainsGrp.add(bushA, bushB);
      });

      // Utility B Transformer (always active amber)
      const txB = createBeveledBox(1.8, 2.2, 1.8, 0.04, 0.015, mats.brushedDarkMetal);
      txB.position.set(-7.8, 1.4, zB);
      const txBBar = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.22, 1.84), makeGlowMat(0xf59e0b, 1.0));
      txBBar.position.set(-7.8, 2.35, zB);
      mainsGrp.add(txB, txBBar);

      // ATS Switch Box between Utility A & Diesel Generator
      const atsBox = createBeveledBox(0.95, 1.8, 1.15, 0.03, 0.01, mats.chassisCover);
      atsBox.position.set(-5.7, 1.2, zA);
      const atsLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.26, 1.18),
        makeGlowMat(m.isMainsCut ? 0x10b981 : 0x38bdf8, 1.35)
      );
      atsLed.position.set(-5.7, 1.75, zA);
      mainsGrp.add(atsBox, atsLed);

      // Backup Diesel Generator (x = -7.2, z = -4.2) — spins up & glows emerald on mains_a_cut!
      const genBody = createBeveledBox(2.5, 1.45, 1.25, 0.05, 0.015, m.isMainsCut ? makeMetalMat(0x065f46, { emissive: 0x059669, emissiveIntensity: 0.35 }) : mats.chassisCover);
      genBody.position.set(-6.8, 1.05, -4.15);
      const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.1, 12), mats.chassisSteel);
      muffler.position.set(-7.6, 2.25, -4.15);
      const genFan = createAxialFan(0.45, 0.16, mats);
      genFan.group.position.set(-5.52, 1.05, -4.15);
      genFan.group.rotation.y = Math.PI / 2;
      ms.fans.push({ rotor: genFan.rotor, speed: m.isMainsCut ? 20.0 : 0.4 });
      mainsGrp.add(genBody, muffler, genFan.group);

      registerPickable(mainsGrp, 'mains_ats_gen');
      rootGroup.add(mainsGrp);

      // ---- STAGE 2: 2N UPS Double-Conversion + Battery Banks (x = -3.0) ----
      const upsGrp = new THREE.Group();
      [
        { z: zA, activeColor: m.isMainsCut ? 0x10b981 : 0x38bdf8, label: m.isMainsCut ? 'UPS-A 电池放电 0ms' : 'UPS-A ONLINE 2N' },
        { z: zB, activeColor: 0xf59e0b, label: 'UPS-B ONLINE 2N' }
      ].forEach((u, idx) => {
        const cab = createBeveledBox(1.85, 2.75, 1.65, 0.04, 0.014, mats.anodizedObsidian);
        cab.position.set(-3.0, 1.68, u.z);
        upsGrp.add(cab);

        // 4x Li-Ion Battery Rack Trays inside UPS (glow emerald when mains_a_cut on UPS-A!)
        for (let b = 0; b < 4; b++) {
          const isDischarging = idx === 0 && m.isMainsCut;
          const batt = new THREE.Mesh(
            new THREE.BoxGeometry(1.55, 0.36, 1.70),
            makeGlowMat(isDischarging ? 0x10b981 : u.activeColor, isDischarging ? 1.45 : 0.45)
          );
          batt.position.set(-3.0, 0.80 + b * 0.52, u.z);
          upsGrp.add(batt);
        }
      });
      registerPickable(upsGrp, 'ups_2n');
      rootGroup.add(upsGrp);

      // ---- STAGE 3: Row RPP-A & RPP-B Distribution Cabinets (x = +0.8) ----
      const rppPduGrp = new THREE.Group();
      const rppA = createBeveledBox(1.35, 2.65, 1.45, 0.04, 0.012, mats.brushedDarkMetal);
      rppA.position.set(0.8, 1.63, zA);
      const rppALed = new THREE.Mesh(
        new THREE.BoxGeometry(1.39, 0.28, 1.49),
        makeGlowMat(m.isPduTrip ? 0xef4444 : 0x38bdf8, m.isPduTrip ? 1.6 : 0.9)
      );
      rppALed.position.set(0.8, 2.65, zA);
      if (m.isPduTrip) ms.alarmMeshes.push(rppALed);

      const rppB = createBeveledBox(1.35, 2.65, 1.45, 0.04, 0.012, mats.brushedDarkMetal);
      rppB.position.set(0.8, 1.63, zB);
      const rppBLed = new THREE.Mesh(
        new THREE.BoxGeometry(1.39, 0.28, 1.49),
        makeGlowMat(m.isOverloadTrip ? 0xef4444 : 0xf59e0b, m.isOverloadTrip ? 1.8 : 0.95)
      );
      rppBLed.position.set(0.8, 2.65, zB);
      if (m.isOverloadTrip) ms.alarmMeshes.push(rppBLed);

      rppPduGrp.add(rppA, rppALed, rppB, rppBLed);

      // ---- Electrical Conduit Busbars & Animated Current Pulses ----
      // Utility A -> ATS
      const pUtilA = createSmoothPipe([[-6.9, 1.6, zA], [-6.15, 1.6, zA]], 0.09, m.isMainsCut ? mats.ferriteDark : mats.coolantBlue);
      // Diesel Gen -> ATS
      const pGenA = createSmoothPipe([[-6.2, 1.2, -3.55], [-5.7, 1.2, zA - 0.55]], 0.08, m.isMainsCut ? makeGlowMat(0x10b981, 1.0) : mats.ferriteDark);
      // ATS -> UPS-A -> RPP-A
      const pUpsA = createSmoothPipe([[-5.2, 1.6, zA], [-3.9, 1.6, zA]], 0.09, m.isMainsCut ? makeGlowMat(0x10b981, 0.9) : mats.coolantBlue);
      const pRppA = createSmoothPipe([[-2.05, 1.6, zA], [0.12, 1.6, zA]], 0.09, m.isPduTrip ? mats.ferriteDark : mats.coolantBlue);
      // RPP-A -> Rack Left PDU-A
      const pRackA = createSmoothPipe([[1.48, 1.9, zA], [3.1, 1.9, zA], [3.85, 1.9, -0.92]], 0.085, m.isPduTrip ? mats.ferriteDark : mats.coolantBlue);

      // Utility B -> UPS-B -> RPP-B -> Rack Right PDU-B
      const bPipeMat = m.isOverloadTrip ? makeGlowMat(0xef4444, 1.2) : mats.copper;
      const pUtilB = createSmoothPipe([[-6.9, 1.6, zB], [-3.9, 1.6, zB]], 0.09, bPipeMat);
      const pRppB = createSmoothPipe([[-2.05, 1.6, zB], [0.12, 1.6, zB]], 0.09, bPipeMat);
      const pRackB = createSmoothPipe([[1.48, 1.9, zB], [3.1, 1.9, zB], [3.85, 1.9, 0.92]], 0.085, bPipeMat);

      rootGroup.add(pUtilA.mesh, pGenA.mesh, pUpsA.mesh, pRppA.mesh, pRackA.mesh, pUtilB.mesh, pRppB.mesh, pRackB.mesh);

      // Current Pulses along live paths
      if (!m.isMainsCut) {
        ms.pulses.push(...addAnimatedPulses(rootGroup, pUtilA.curve, 2, 0.11, 0x38bdf8, 0.55));
        ms.pulses.push(...addAnimatedPulses(rootGroup, pUpsA.curve, 2, 0.11, 0x38bdf8, 0.55));
      } else {
        ms.pulses.push(...addAnimatedPulses(rootGroup, pGenA.curve, 3, 0.115, 0x34d399, 0.72));
        ms.pulses.push(...addAnimatedPulses(rootGroup, pUpsA.curve, 3, 0.115, 0x34d399, 0.65));
      }
      if (!m.isPduTrip) {
        ms.pulses.push(...addAnimatedPulses(rootGroup, pRppA.curve, 3, 0.11, m.isMainsCut ? 0x34d399 : 0x38bdf8, 0.55));
        ms.pulses.push(...addAnimatedPulses(rootGroup, pRackA.curve, 4, 0.11, m.isMainsCut ? 0x34d399 : 0x38bdf8, 0.55));
      }

      const bSpeed = m.isPduTrip ? 1.05 : 0.55;
      const bColor = m.isOverloadTrip ? 0xef4444 : 0xfbbf24;
      const bCount = m.isPduTrip ? 6 : 3;
      ms.pulses.push(...addAnimatedPulses(rootGroup, pUtilB.curve, bCount, 0.115, bColor, bSpeed));
      ms.pulses.push(...addAnimatedPulses(rootGroup, pRppB.curve, bCount, 0.115, bColor, bSpeed));
      ms.pulses.push(...addAnimatedPulses(rootGroup, pRackB.curve, bCount + 1, 0.115, bColor, bSpeed));

      // ---- STAGE 4: Hero AI Rack with Dual Vertical 3-Phase rPDUs + 6x Hot-Swap PSUs (x = +4.8) ----
      const rackCenterX = 4.8;
      const rackH = 3.85;

      // Vertical rPDU-A (Left / -Z side) & rPDU-B (Right / +Z side)
      const pduA = createBeveledBox(0.24, rackH - 0.3, 0.24, 0.03, 0.008, m.isPduTrip ? mats.ferriteDark : makeMetalMat(0x0284c7, { emissive: 0x0369a1, emissiveIntensity: 0.45 }));
      pduA.position.set(rackCenterX - 0.85, 0.30 + rackH / 2, -0.92);
      const pduBMat = m.isOverloadTrip
        ? makeGlowMat(0xef4444, 1.55)
        : m.isWarning
          ? makeGlowMat(0xf97316, 1.25)
          : makeMetalMat(0xd97706, { emissive: 0xb45309, emissiveIntensity: 0.55 });
      const pduB = createBeveledBox(0.24, rackH - 0.3, 0.24, 0.03, 0.008, pduBMat);
      pduB.position.set(rackCenterX - 0.85, 0.30 + rackH / 2, 0.92);
      if (m.isOverloadTrip) ms.alarmMeshes.push(pduB);
      rppPduGrp.add(pduA, pduB);

      // L1/L2/L3 colored breaker outlet strips on both vertical rPDUs
      const phaseColors = [0xfacc15, 0x10b981, 0x38bdf8];
      for (let b = 0; b < 3; b++) {
        const py = 1.05 + b * 1.02;
        const bankA = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.62, 0.14), m.isPduTrip ? mats.darkPlastic : makeGlowMat(phaseColors[b], 0.8));
        bankA.position.set(rackCenterX - 0.85, py, -0.92);
        const bankB = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.62, 0.14), m.isOverloadTrip ? makeGlowMat(0xef4444, 1.6) : makeGlowMat(phaseColors[b], 0.95));
        bankB.position.set(rackCenterX - 0.85, py, 0.92);
        rppPduGrp.add(bankA, bankB);
      }
      registerPickable(rppPduGrp, 'row_rpp_pdu');
      rootGroup.add(rppPduGrp);

      // Hero Rack Enclosure + 6x Hot-Swap PSUs (3 on A-Bus, 3 on B-Bus)
      const psuGrp = new THREE.Group();
      const rackFrame = createBeveledBox(1.42, rackH, 1.72, 0.04, 0.012, mats.anodizedObsidian);
      rackFrame.position.set(rackCenterX, 0.30 + rackH / 2, 0);
      psuGrp.add(rackFrame);

      // Front side cover (slides out on Explode)
      const frontCover = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, rackH - 0.25, 1.56),
        makeGlassMat(m.isOverloadTrip ? 0xef4444 : 0x38bdf8, 0.18)
      );
      frontCover.position.set(rackCenterX + 0.72, 0.30 + rackH / 2, 0);
      psuGrp.add(frontCover);
      ms.explodeParts.push({ obj: frontCover, axis: 'x', base: rackCenterX + 0.72, delta: 1.0 });

      // 6x Hot-Swap Redundant PSUs (3 left fed by PDU-A, 3 right fed by PDU-B)
      for (let i = 0; i < 6; i++) {
        const isBusA = i < 3;
        const rowIdx = i % 3;
        const pz = isBusA ? -0.44 : 0.44;
        const py = 1.08 + rowIdx * 0.95;

        const psuActive = isBusA ? !m.isPduTrip : !m.isOverloadTrip;
        const psuMat = m.isOverloadTrip
          ? makeGlowMat(0x7f1d1d, 0.9)
          : !psuActive
            ? mats.ferriteDark
            : mats.chassisSteel;
        const psu = createBeveledBox(1.18, 0.52, 0.64, 0.025, 0.008, psuMat);
        psu.position.set(rackCenterX + 0.10, py, pz);

        const psuLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.16, 0.16),
          makeGlowMat(
            m.isOverloadTrip ? 0xef4444 : psuActive ? (isBusA ? 0x38bdf8 : 0xf59e0b) : 0xef4444,
            psuActive ? 1.4 : 0.8
          )
        );
        psuLed.position.set(rackCenterX + 0.70, py, pz);

        // Whip power cord connecting PSU to its respective vertical rPDU
        const whip = createSmoothPipe([
          [rackCenterX - 0.74, py, isBusA ? -0.92 : 0.92],
          [rackCenterX - 0.52, py, pz]
        ], 0.032, isBusA ? (m.isPduTrip ? mats.ferriteDark : mats.coolantBlue) : (m.isOverloadTrip ? makeGlowMat(0xef4444, 1.3) : mats.nvGold));

        psuGrp.add(psu, psuLed, whip.mesh);
        ms.explodeParts.push({ obj: psu, axis: 'x', base: rackCenterX + 0.10, delta: 0.52 });
      }

      // Overload Alarm Beacon Ring on top of Rack when survivingLoad >= 100%
      if (m.isOverloadTrip) {
        const beacon = new THREE.Mesh(
          new THREE.TorusGeometry(0.75, 0.09, 12, 28),
          makeGlowMat(0xef4444, 2.0)
        );
        beacon.rotation.x = Math.PI / 2;
        beacon.position.set(rackCenterX, 0.30 + rackH + 0.25, 0);
        psuGrp.add(beacon);
        ms.alarmMeshes.push(beacon);
      }

      registerPickable(psuGrp, 'psu_redundancy');
      rootGroup.add(psuGrp);

      // ---- STAGE 5: Live 3-Phase L1/L2/L3 + Bus-A / Bus-B Load Pillar Console (x = +8.2) ----
      const meterGrp = new THREE.Group();
      const meterBase = createBeveledBox(2.4, 0.26, 5.4, 0.05, 0.012, mats.brushedDarkMetal);
      meterBase.position.set(8.2, 0.43, 0);
      meterGrp.add(meterBase);

      const maxBarH = 3.2; // 125% scale -> 100% at y = 0.56 + 2.56, 80% at y = 0.56 + 2.05
      const yBase = 0.56;

      // 80% Safety Threshold Line (Emerald/Amber) & 100% Breaker Trip Redline Ring
      const line80 = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.045, 5.15), makeGlowMat(0xf59e0b, 0.9, 0.75));
      line80.position.set(8.2, yBase + maxBarH * (80 / 125), 0);
      const line100 = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.06, 5.18), makeGlowMat(0xef4444, 1.35, 0.85));
      line100.position.set(8.2, yBase + maxBarH * (100 / 125), 0);
      meterGrp.add(line80, line100);

      // 5 Vertical Load Pillars: [Bus A, Bus B, L1, L2, L3]
      const pillars = [
        { z: -1.9, pct: m.loadA, color: m.isPduTrip ? 0x475569 : 0x38bdf8, name: 'BUS-A' },
        { z: -0.95, pct: m.loadB, color: m.isOverloadTrip ? 0xef4444 : m.isWarning ? 0xf97316 : 0xf59e0b, name: 'BUS-B' },
        { z: 0.25, pct: m.survivingLoadPct * 0.99, color: m.isOverloadTrip ? 0xef4444 : 0xfacc15, name: 'L1' },
        { z: 1.15, pct: m.survivingLoadPct * 1.02, color: m.isOverloadTrip ? 0xef4444 : 0x10b981, name: 'L2' },
        { z: 2.05, pct: m.survivingLoadPct * 0.98, color: m.isOverloadTrip ? 0xef4444 : 0x38bdf8, name: 'L3' }
      ];

      pillars.forEach((p, idx) => {
        const clampedPct = Math.max(2, Math.min(125, p.pct));
        const h = maxBarH * (clampedPct / 125);
        // Translucent outer scale tube
        const casing = new THREE.Mesh(
          new THREE.BoxGeometry(0.56, maxBarH, 0.56),
          makeGlassMat(0x94a3b8, 0.14)
        );
        casing.position.set(8.2, yBase + maxBarH / 2, p.z);
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, h, 0.46),
          makeGlowMat(p.color, p.pct >= 100 ? 1.7 : 0.95)
        );
        bar.position.set(8.2, yBase + h / 2, p.z);
        meterGrp.add(casing, bar);
        ms.phaseBars.push({ mesh: bar, baseH: h, yBase, phase: idx * 1.1, overload: p.pct >= 100 });
        if (p.pct >= 100) ms.alarmMeshes.push(bar);
      });

      registerPickable(meterGrp, 'three_phase_bal');
      rootGroup.add(meterGrp);

      // ---- 3D Labels ----
      addLabel([-7.8, 3.45, zA], m.isMainsCut ? '❌ A路市电中断!' : '⚡ 市电 A (380V 3Φ)', m.isMainsCut ? '#ef4444' : '#38bdf8');
      addLabel([-6.8, 2.95, -4.15], m.isMainsCut ? '🟢 柴油发电机并网接管!' : '🛢️ 备电柴油发电机 (待机)', m.isMainsCut ? '#10b981' : '#94a3b8');
      addLabel([-3.0, 3.45, zA], m.isMainsCut ? '🔋 UPS-A 电池 0ms 放电!' : '🔋 UPS-A (2N)', m.isMainsCut ? '#10b981' : '#38bdf8');
      addLabel([-3.0, 3.45, zB], '🔋 UPS-B (2N)', '#f59e0b');
      addLabel([4.8, rackH + 0.85, 0], m.isOverloadTrip ? `🚨 PDU-B ${m.loadB}% OVERLOAD TRIP!` : `🖥️ ${m.rackKw}kW AI 机柜 (A:${m.loadA}% / B:${m.loadB}%)`, m.verdictColor);
      addLabel([8.2, yBase + maxBarH + 0.45, 0.2], `📊 A/B母线 & L1/L2/L3 负载柱 (红线=100%)`, m.verdictColor);

      ctx.setTelemetry(
        `2N POWER DRILL · ${m.rackKw}kW (${m.iTotal.toFixed(1)}A @380V) · BUS-A ${m.loadA}% / BUS-B ${m.loadB}% · ${m.isOverloadTrip ? 'OVERLOAD BREAKER TRIP!' : m.isWarning ? 'WARNING >80%' : 'SAFE MARGIN'}`
      );
    },

    update(ctx, t, dt) {
      const ms = ctx.modeState;
      const ex = ctx.explode || 0;
      if (ms.explodeParts) {
        for (const p of ms.explodeParts) {
          p.obj.position[p.axis] = p.base + p.delta * ex;
        }
      }
      if (ms.fans) {
        for (const f of ms.fans) {
          f.rotor.rotation.z += dt * f.speed;
        }
      }
      updatePulses(ms.pulses, t);

      // Live subtle L1/L2/L3 current ripple + dramatic crimson alarm flash on Overload Trip!
      if (ms.phaseBars) {
        for (const b of ms.phaseBars) {
          const jitter = 1 + Math.sin(t * 4.5 + b.phase) * (b.overload ? 0.045 : 0.018);
          b.mesh.scale.y = jitter;
          b.mesh.position.y = b.yBase + (b.baseH * jitter) / 2;
        }
      }
      if (ms.alarmMeshes && ms.alarmMeshes.length) {
        const pulse = 0.65 + 0.95 * (0.5 + 0.5 * Math.sin(t * 11.0));
        for (const mesh of ms.alarmMeshes) {
          if (mesh.material && mesh.material.emissiveIntensity !== undefined) {
            mesh.material.emissiveIntensity = pulse * 1.4;
          }
        }
      }
    },

    getInspector(params, selectedId) {
      const m = calcPower2NMetrics(params.rackKw, params.powerFault, params.busLoadPct);

      const nodeCopy = {
        mains_ats_gen: {
          title: '双路市电 + ATS 自动切换 + 柴油发电机',
          subtitle: '来自两座独立变电站的高压市电，极端停电时 10 秒内黑启动柴发',
          eli5: '真正的高等级机房绝不把鸡蛋放在一个电网篮子里：A/B 两路市电来自不同变电站，就算 A 路市电挖断，UPS 零毫秒顶上，10 秒后柴油发电机轰鸣启动接力无限续航！'
        },
        ups_2n: {
          title: '2N 双总线在线式 UPS 与电池组',
          subtitle: '两套完全独立的 A/B UPS 物理隔离，任何单台检修或爆炸都不影响业务',
          eli5: '什么是 2N 冗余？就是修两条一模一样、互不干扰的供电高速路！平时每条路只跑 ≤40% 的车流，哪怕整条 A 路全毁，B 路也能从容吃下全部双倍车流！'
        },
        row_rpp_pdu: {
          title: '列头 RPP 与机柜双路 3相 rPDU (为什么单路严禁超 45%?)',
          subtitle: '试着把左侧滑块拉到 60%，再点“模拟 A路 PDU 跳闸”见证级联宕机！',
          eli5: '如果平时为了省电把 A、B 两路各跑到 60%，一旦 A 路空开跳闸，所有服务器瞬间把 120% 的电流压到 B 路，B 路空开几秒内过载跳闸——整排百万级 GPU 机柜瞬间团灭！'
        },
        psu_redundancy: {
          title: '服务器 3+3 / 5+1 冗余热插拔 PSU 接线铁律',
          subtitle: '左 3 颗电源接 A路蓝色 PDU，右 3 颗电源接 B路橙色 PDU',
          eli5: '运维新人最致命的低级错误就是把一台服务器的 6 根电源线顺手全插在左边同一根 PDU 上！结果机房花了上亿建 2N 供电，却在机柜最后一米变成了单点故障！'
        },
        three_phase_bal: {
          title: '三相 380V (L1 / L2 / L3) 负载均衡与线电流计算',
          subtitle: `I_total = P / (√3 × 380V × 0.95) = ${m.iTotal.toFixed(2)} A`,
          eli5: '380V 三相电由 L1/L2/L3 三根火线共同扛功率。机柜内插 PDU 时必须把服务器均匀分摊到三相，否则某一相先飙到 100% 提前跳闸，哪怕总功率还没满！'
        }
      };
      const cur = nodeCopy[selectedId] || nodeCopy.row_rpp_pdu;

      return {
        badges: [
          'MODE 5 · 供配电 2N 演练',
          `${m.rackKw} kW · ${m.iTotal.toFixed(1)} A`,
          m.isOverloadTrip ? '🚨 OVERLOAD TRIP' : m.isWarning ? '⚠️ 临界告警' : '✅ 2N 安全裕量'
        ],
        title: cur.title,
        subtitle: cur.subtitle,
        eli5: cur.eli5,
        kpis: [
          { k: '380V 三相总电流 (PF=0.95)', v: `${m.iTotal.toFixed(2)} A`, s: `正常单路 ${m.iBusNormal.toFixed(1)} A`, color: '#38bdf8' },
          { k: 'A路 / B路实时负载率', v: `${m.loadA}% / ${m.loadB}%`, s: m.isPduTrip ? 'A路跳闸 → B路双倍接管!' : '双路均分负载', color: m.verdictColor },
          { k: '故障存活母线负载', v: `${m.survivingLoadPct}%`, s: m.verdictText, color: m.verdictColor },
          { k: 'B路实时承载电流', v: `${m.iBusB.toFixed(1)} A`, s: `空开额定容量 ~${m.busCapacityA.toFixed(0)} A`, color: m.isOverloadTrip ? '#ef4444' : '#f59e0b' }
        ],
        formula: `<b>精确三相电流推导 (380V AC, PF = 0.95)：</b><br/>I<sub>total</sub> = (${m.rackKw} × 1000) / (√3 × 380 × 0.95) = <b>${m.iTotal.toFixed(2)} A</b><br/><b>2N 故障切换负载率：</b> Load<sub>survive</sub> = ${m.isPduTrip ? `2 × ${m.busLoadPct}% = <b style="color:${m.verdictColor}">${m.survivingLoadPct}%</b>` : `<b>${m.busLoadPct}%</b> (若 A 路跳闸将飙升至 <b>${m.busLoadPct * 2}%</b>)`}<br/><b>空开判定准则：</b> ≤80% 安全裕量 · 81–99% 临界告警 · ≥100% <b>级联跳闸宕机</b>`,
        deepPoints: [
          '<b>黄金 40–45% 红线铁律：</b>由于工业断路器长时安全运行上限为额定电流的 80%（NEC/IEC 80% 降额规则），要确保单路中断时另一路承接 2 倍负载仍 ≤ 80%，平时单路母线负载绝不能超过 40%！',
          '<b>为什么 140kW / 240kW 倒逼 800V DC？</b>当单柜飙到 240kW，380V 三相总电流高达 <b>383.8 A</b>，单机柜需接入多组 63A/125A 粗壮三相电缆，铜损与机柜空间彻底告急，因此下一代 Rubin/Helios 转向 800V HVDC。',
          '<b>演练推荐：</b>先将滑块设为 <b>40%</b> 触发“A路 PDU 跳闸”，可见 B 路稳健接管在 <b>80% 安全线</b>；再把滑块推到 <b>60%</b> 触发同一故障，亲眼目睹 B 路飙至 <b>120% 红警级联跳闸</b>！',
          '<b>柴油发电机演练：</b>点击“模拟 A路市电断电”，观察 UPS-A 电池组 0ms 亮绿无损供电，同时左上角柴油发电机加速轰鸣并网接力！'
        ]
      };
    }
  };

  // --------------------------------------------------------------------------
  // MODE 6: BMC Out-of-Band (OOB) Management, Redfish/KVM & PXE Provisioning
  // --------------------------------------------------------------------------
  const modeBmcOob = {
    id: 'bmc_oob',
    label: '⑥ BMC 带外管理与 PXE 运维',
    camera: [0.6, 8.2, 16.0],
    target: [0, 1.6, 0],
    controls: [
      {
        key: 'bmcScenario',
        type: 'select',
        label: '带外运维与自动化实战场景',
        options: [
          { value: 'standby_wake', label: '关机态 5V_STBY 远程开机' },
          { value: 'os_crash_kvm', label: 'OS 死机蓝屏 KVM/SOL 救砖' },
          { value: 'pxe_deploy', label: '千台 PXE 批量裸金属装机' },
          { value: 'hw_alert', label: 'GPU HBM ECC / 漏液自动告警' }
        ]
      }
    ],
    nodes: [
      {
        id: 'oob_zone',
        name: '独立带外管理网 (OOB Switch + 跳板机)',
        short: '与业务 400G 网络物理隔离的专属 1G/10G 救命通道',
        color: '#38bdf8',
        camera: [-8.8, 5.4, 9.6],
        target: [-5.6, 1.8, 0.8]
      },
      {
        id: 'bmc_soc',
        name: 'BMC 独立片上系统 (ASPEED AST2600)',
        short: '独立 ARM 核 + OpenBMC Linux + 5V_STBY 永不断电',
        color: '#f59e0b',
        camera: [1.6, 5.2, 8.2],
        target: [1.4, 1.2, 2.2]
      },
      {
        id: 'host_compute',
        name: '主机 CPU & 8× GPU 业务域',
        short: '主电源 12V/54V 受 BMC 开关控制 · OS 死机可强制冷复位',
        color: '#10b981',
        camera: [4.8, 6.2, 8.8],
        target: [3.6, 1.4, 0.0]
      },
      {
        id: 'sensor_bus',
        name: 'I²C / SMBus / MCTP 传感器与风扇保护',
        short: '毫秒级采集 GPU 温度/HBM ECC/漏液，自动 100% PWM 抢险',
        color: '#ef4444',
        camera: [7.2, 5.0, 9.2],
        target: [4.4, 1.4, 1.2]
      },
      {
        id: 'pxe_fleet',
        name: 'PXE 千台裸金属批量装机流水线',
        short: 'DHCP → iPXE/TFTP → HTTP 镜像 → Ansible/CUDA/OFED',
        color: '#a855f7',
        camera: [-2.4, 6.6, 11.4],
        target: [-1.0, 2.0, -3.2]
      }
    ],

    build(ctx) {
      const { rootGroup, params, addLabel, registerPickable } = ctx;
      const scenario = params.bmcScenario || 'standby_wake';
      const ms = ctx.modeState;

      ms.scenario = scenario;
      ms.pulses = [];
      ms.fans = [];
      ms.explodeParts = [];
      ms.hostPowerMeshes = [];
      ms.alertMeshes = [];
      ms.pxeBars = [];

      // Platform Base
      const base = createBeveledBox(19.2, 0.28, 10.4, 0.08, 0.02, mats.anodizedObsidian);
      base.position.set(0, 0.14, 0);
      rootGroup.add(base);

      // Left / Right architectural zone divider strip
      const divider = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.04, 9.6),
        makeGlowMat(0x38bdf8, 0.7, 0.55)
      );
      divider.position.set(-2.35, 0.30, 0);
      rootGroup.add(divider);

      // ---- LEFT ZONE: OOB Management Switch + Ops Console + PXE Provisioning Server ----
      const oobGrp = new THREE.Group();

      // 1. Admin Ops Console Desk + Live Scenario Monitor (x = -7.3, z = 1.65)
      const desk = createBeveledBox(2.2, 1.15, 1.85, 0.04, 0.012, mats.brushedDarkMetal);
      desk.position.set(-7.3, 0.86, 1.65);
      oobGrp.add(desk);

      const screenMap = {
        standby_wake: {
          title: 'REDFISH API // REMOTE POWER-ON',
          accent: '#f59e0b',
          lines: [
            { text: 'POST /redfish/v1/Systems/1/', color: '#38bdf8' },
            { text: '  Actions/ComputerSystem.Reset', color: '#38bdf8' },
            { text: '  {"ResetType": "On"}', color: '#facc15' },
            { text: 'HTTP/1.1 200 OK (5V_STBY -> ON)', color: '#10b981' },
            { text: 'BMC: PWR_BTN# -> HOST BOOTING...', color: '#e2e8f0' }
          ]
        },
        os_crash_kvm: {
          title: 'HTML5 KVM / SOL // RESCUE MODE',
          accent: '#ef4444',
          lines: [
            { text: '[SSH 22]: CONNECTION TIMED OUT!', color: '#ef4444' },
            { text: '[SOL]: Kernel panic - not syncing', color: '#fb923c' },
            { text: '  VFS: Unable to mount root fs', color: '#fb923c' },
            { text: '> OOB KVM: Mount Rescue ISO', color: '#38bdf8' },
            { text: '> ipmitool chassis power cycle', color: '#10b981' }
          ]
        },
        pxe_deploy: {
          title: 'PXE BARE-METAL // 1024-NODE FLEET',
          accent: '#a855f7',
          lines: [
            { text: '[1] DHCP OFFER -> iPXE BootROM', color: '#facc15' },
            { text: '[2] TFTP/HTTP -> vmlinuz + initrd', color: '#38bdf8' },
            { text: '[3] RootFS SquashFS -> NVMe RAID', color: '#a855f7' },
            { text: '[4] Ansible: CUDA 12.8 + OFED OK', color: '#10b981' },
            { text: 'PROGRESS: 1024/1024 ZERO-TOUCH', color: '#34d399' }
          ]
        },
        hw_alert: {
          title: 'OPENBMC REDFISH EVENT // ALERT',
          accent: '#ef4444',
          lines: [
            { text: '[MCTP/I2C]: GPU#3 XID 79 / HBM ECC', color: '#ef4444' },
            { text: '[LEAK]: Manifold Drip Sensor TRIG', color: '#fb923c' },
            { text: '[BMC AUTO]: FAN PWM -> 100% MAX', color: '#facc15' },
            { text: '[WEBHOOK]: Prometheus Alertmanager', color: '#38bdf8' },
            { text: '[K8S]: kubectl cordon gpu-node-042', color: '#10b981' }
          ]
        }
      };
      const sc = screenMap[scenario] || screenMap.standby_wake;
      const monFrame = createBeveledBox(2.55, 1.72, 0.14, 0.04, 0.01, mats.anodizedObsidian);
      monFrame.position.set(-7.3, 2.38, 1.35);
      monFrame.rotation.y = 0.25;
      const monFace = new THREE.Mesh(
        new THREE.BoxGeometry(2.38, 1.54, 0.03),
        createConsoleScreenMaterial(sc.title, sc.lines, sc.accent)
      );
      monFace.position.set(0, 0, 0.072);
      monFrame.add(monFace);
      oobGrp.add(monFrame);

      // 2. Dedicated 1G/10G OOB Management Switch (x = -4.0, z = 1.65)
      const swRack = createBeveledBox(2.0, 1.45, 1.55, 0.04, 0.012, mats.chassisCover);
      swRack.position.set(-4.0, 1.0, 1.65);
      const swUnit = createBeveledBox(1.88, 0.42, 1.48, 0.02, 0.006, makeMetalMat(0x0369a1, { emissive: 0x0284c7, emissiveIntensity: 0.35 }));
      swUnit.position.set(-4.0, 1.52, 1.65);
      const swPorts = createOSFPCageRow(8, 0.19, mats, 0xf59e0b);
      swPorts.position.set(-4.0, 1.52, 2.36);
      oobGrp.add(swRack, swUnit, swPorts);

      // Link Console -> OOB Switch
      const cOpsSw = createSmoothPipe([[-6.2, 1.52, 1.65], [-5.0, 1.52, 1.65]], 0.045, makeGlowMat(0x38bdf8, 0.85));
      oobGrp.add(cOpsSw.mesh);

      registerPickable(oobGrp, 'oob_zone');
      rootGroup.add(oobGrp);

      // ---- REAR ZONE: Bastion / PXE Provisioning Server + 4x Bare-Metal Fleet Blades (z = -3.1) ----
      const pxeGrp = new THREE.Group();
      const pxeServer = createBeveledBox(2.35, 2.15, 1.65, 0.04, 0.012, scenario === 'pxe_deploy' ? makeMetalMat(0x5b21b6, { emissive: 0x7c3aed, emissiveIntensity: 0.45 }) : mats.brushedDarkMetal);
      pxeServer.position.set(-5.6, 1.35, -2.95);
      const pxeFace = createOSFPCageRow(6, 0.28, mats, 0xa855f7);
      pxeFace.position.set(-5.6, 1.95, -2.10);
      pxeGrp.add(pxeServer, pxeFace);

      // 4x Bare-Metal Target Nodes receiving PXE Zero-Touch Deployment
      const pxeNodeXs = [-1.4, 0.4, 2.2, 4.0];
      pxeNodeXs.forEach((nx, idx) => {
        const nodeCab = createBeveledBox(1.35, 1.35, 1.15, 0.03, 0.008, mats.anodizedObsidian);
        nodeCab.position.set(nx, 0.96, -3.35);
        const progBg = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.16, 0.04), mats.darkPlastic);
        progBg.position.set(nx, 1.25, -2.76);
        const progBar = new THREE.Mesh(
          new THREE.BoxGeometry(1.06, 0.12, 0.05),
          makeGlowMat(scenario === 'pxe_deploy' ? 0x10b981 : 0x334155, scenario === 'pxe_deploy' ? 1.35 : 0.2)
        );
        progBar.position.set(nx, 1.25, -2.74);
        pxeGrp.add(nodeCab, progBg, progBar);
        ms.pxeBars.push({ mesh: progBar, phase: idx * 0.22 });

        // PXE network line from PXE Server -> Bare-Metal Fleet
        const pLine = createSmoothPipe([
          [-4.4, 1.35, -2.95],
          [nx, 1.35, -2.45],
          [nx, 1.15, -2.80]
        ], 0.028, scenario === 'pxe_deploy' ? makeGlowMat(0xa855f7, 0.95) : mats.ferriteDark);
        pxeGrp.add(pLine.mesh);

        if (scenario === 'pxe_deploy') {
          const pColors = [0xfacc15, 0x38bdf8, 0xa855f7, 0x10b981];
          ms.pulses.push(...addAnimatedPulses(rootGroup, pLine.curve, 3, 0.075, pColors[idx % 4], 0.58, idx * 0.21));
        }
      });

      registerPickable(pxeGrp, 'pxe_fleet');
      rootGroup.add(pxeGrp);

      // ---- RIGHT ZONE: Cutaway AI Server Motherboard (Independent BMC Domain + Host CPUs + 8x GPUs) ----
      const mbX = 3.45;
      const mbZ = 1.25;
      const mbW = 7.6;
      const mbD = 5.4;
      const mbY = 0.72;

      // Cutaway stainless chassis tray
      const tray = createBeveledBox(mbW + 0.36, 0.22, mbD + 0.36, 0.05, 0.012, mats.chassisSteel);
      tray.position.set(mbX, mbY - 0.16, mbZ);
      rootGroup.add(tray);

      // Transparent cutaway chassis lid (lifts on Explode!)
      const topLid = new THREE.Mesh(
        new THREE.BoxGeometry(mbW + 0.32, 0.06, mbD + 0.32),
        makeGlassMat(0x38bdf8, 0.12)
      );
      topLid.position.set(mbX, mbY + 1.55, mbZ);
      rootGroup.add(topLid);
      ms.explodeParts.push({ obj: topLid, axis: 'y', base: mbY + 1.55, delta: 1.9 });

      // Main 24-Layer HDI PCB Motherboard
      const pcb = createBeveledBox(mbW, 0.14, mbD, 0.04, 0.008, mats.pcbBianca);
      pcb.position.set(mbX, mbY, mbZ);
      rootGroup.add(pcb);

      // Mounting Torx screws around motherboard perimeter
      const mbScrews = createTorxScrewCluster([
        [mbX - mbW * 0.46, mbY + 0.08, mbZ - mbD * 0.45],
        [mbX + mbW * 0.46, mbY + 0.08, mbZ - mbD * 0.45],
        [mbX - mbW * 0.46, mbY + 0.08, mbZ + mbD * 0.45],
        [mbX + mbW * 0.46, mbY + 0.08, mbZ + mbD * 0.45]
      ], 0.04, mats);
      rootGroup.add(mbScrews);

      // ---- A) INDEPENDENT BMC SUBSYSTEM (Front-Left Island on Motherboard, ALWAYS 5V_STBY AMBER!) ----
      const bmcGrp = new THREE.Group();
      const bmcX = mbX - 2.35;
      const bmcZ = mbZ + 1.45;

      // Highlighted 5V_STBY isolated power island outline
      const island = new THREE.Mesh(
        new THREE.BoxGeometry(2.25, 0.04, 1.95),
        makeGlowMat(0xf59e0b, 0.45, 0.35)
      );
      island.position.set(bmcX, mbY + 0.09, bmcZ);
      bmcGrp.add(island);

      // ASPEED AST2600 BMC SoC package (ALWAYS glowing warm amber!)
      const bmcSub = createBeveledBox(0.92, 0.12, 0.92, 0.03, 0.008, mats.b300Substrate);
      bmcSub.position.set(bmcX + 0.15, mbY + 0.16, bmcZ);
      const bmcDie = createBeveledBox(0.66, 0.14, 0.66, 0.02, 0.006, makeGlowMat(0xf59e0b, 1.35));
      bmcDie.position.set(bmcX + 0.15, mbY + 0.24, bmcZ);
      bmcGrp.add(bmcSub, bmcDie);

      // SPI OpenBMC Flash + Dedicated BMC DDR4 RAM
      const spiFlash = createBeveledBox(0.32, 0.10, 0.26, 0.015, 0.004, mats.darkPlastic);
      spiFlash.position.set(bmcX + 0.82, mbY + 0.15, bmcZ - 0.38);
      const bmcRam = createBeveledBox(0.46, 0.10, 0.28, 0.015, 0.004, mats.hbmStack);
      bmcRam.position.set(bmcX + 0.82, mbY + 0.15, bmcZ + 0.34);
      bmcGrp.add(spiFlash, bmcRam);

      // Dedicated RJ45 OOB Mgmt Port on left edge of chassis
      const rj45 = createBeveledBox(0.38, 0.34, 0.42, 0.02, 0.006, mats.chassisSteel);
      rj45.position.set(mbX - mbW / 2 + 0.15, mbY + 0.24, bmcZ);
      const rjLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.12), makeGlowMat(0x10b981, 1.8));
      rjLed.position.set(mbX - mbW / 2 - 0.04, mbY + 0.32, bmcZ);
      bmcGrp.add(rj45, rjLed);

      // Dedicated OOB Management Ethernet Cable: OOB Switch <-> Server BMC RJ45
      const oobCable = createSmoothPipe([
        [-3.0, 1.52, 1.65],
        [-1.8, 1.25, 2.35],
        [mbX - mbW / 2 - 0.05, mbY + 0.24, bmcZ]
      ], 0.052, makeGlowMat(0xf59e0b, 0.85));
      bmcGrp.add(oobCable.mesh);

      // 5V_STBY Dedicated Standby Power Rail from PSU bay -> BMC SoC (ALWAYS LIT AMBER!)
      const stbyRail = createSmoothPipe([
        [mbX - mbW / 2 + 0.45, mbY + 0.25, mbZ - 1.75],
        [mbX - mbW / 2 + 0.45, mbY + 0.16, bmcZ - 0.55],
        [bmcX + 0.15, mbY + 0.16, bmcZ]
      ], 0.036, makeGlowMat(0xfbbf24, 1.35));
      bmcGrp.add(stbyRail.mesh);

      // Redundant Server PSU Block at Rear-Left of Motherboard
      const psuBlock = createBeveledBox(1.25, 0.68, 1.65, 0.03, 0.01, mats.brushedDarkMetal);
      psuBlock.position.set(mbX - mbW / 2 + 0.72, mbY + 0.40, mbZ - 1.70);
      const stbyLed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.16), makeGlowMat(0xfbbf24, 1.6));
      stbyLed.position.set(mbX - mbW / 2 + 0.08, mbY + 0.55, mbZ - 1.70);
      bmcGrp.add(psuBlock, stbyLed);

      registerPickable(bmcGrp, 'bmc_soc');
      rootGroup.add(bmcGrp);

      // ---- B) HOST COMPUTE DOMAIN (Dual CPUs + 8x GPUs) ----
      const hostGrp = new THREE.Group();
      const isCrash = scenario === 'os_crash_kvm';
      const isStandby = scenario === 'standby_wake';
      const isHwAlert = scenario === 'hw_alert';

      // Dual Host CPUs (x = mbX - 0.55, z = mbZ - 1.25 & mbZ + 0.25)
      [-1.15, 0.55].forEach((dz) => {
        const cpu = createBeveledBox(1.08, 0.24, 1.08, 0.03, 0.008, mats.graceIHS);
        cpu.position.set(mbX - 0.55, mbY + 0.20, mbZ + dz);
        const cpuGlow = new THREE.Mesh(
          new THREE.BoxGeometry(1.16, 0.06, 1.16),
          makeGlowMat(isCrash ? 0xef4444 : 0x38bdf8, isStandby ? 0.05 : isCrash ? 1.5 : 0.9)
        );
        cpuGlow.position.set(mbX - 0.55, mbY + 0.09, mbZ + dz);
        hostGrp.add(cpu, cpuGlow);
        ms.hostPowerMeshes.push(cpuGlow);
        if (isCrash) ms.alertMeshes.push(cpuGlow);
      });

      // 8x GPU Accelerators (2 columns x 4 rows on right half of motherboard)
      let gpuIdx = 0;
      for (let col = 0; col < 2; col++) {
        for (let row = 0; row < 4; row++) {
          const gx = mbX + 1.05 + col * 1.48;
          const gz = mbZ - 1.75 + row * 1.16;
          const isFaultGpu = isHwAlert && gpuIdx === 3; // GPU #3 triggers HBM Uncorrectable ECC / XID 79!

          const sub = createBeveledBox(1.15, 0.12, 0.92, 0.025, 0.006, mats.b300Substrate);
          sub.position.set(gx, mbY + 0.14, gz);
          const dieMat = isFaultGpu
            ? makeGlowMat(0xef4444, 1.75)
            : mats.b300Die;
          const die = createBeveledBox(0.68, 0.16, 0.58, 0.02, 0.005, dieMat);
          die.position.set(gx, mbY + 0.26, gz);
          const ring = new THREE.Mesh(
            new THREE.BoxGeometry(1.18, 0.05, 0.96),
            makeGlowMat(
              isFaultGpu || isCrash ? 0xef4444 : 0x10b981,
              isStandby ? 0.04 : isFaultGpu || isCrash ? 1.65 : 0.85
            )
          );
          ring.position.set(gx, mbY + 0.08, gz);

          // Optional floating heatsink/coldplate shroud lifts on Explode
          const shroud = createBeveledBox(1.04, 0.18, 0.82, 0.02, 0.005, mats.copper);
          shroud.position.set(gx, mbY + 0.44, gz);
          ms.explodeParts.push({ obj: shroud, axis: 'y', base: mbY + 0.44, delta: 0.95 });

          hostGrp.add(sub, die, ring, shroud);
          ms.hostPowerMeshes.push(ring);
          if (isFaultGpu || isCrash) {
            ms.alertMeshes.push(ring);
            if (isFaultGpu) ms.alertMeshes.push(die);
          }
          gpuIdx++;
        }
      }

      registerPickable(hostGrp, 'host_compute');
      rootGroup.add(hostGrp);

      // ---- C) I²C / SMBus / MCTP SENSOR TELEMETRY + 5x FANS + LIQUID LEAK SENSOR ----
      const sensorGrp = new THREE.Group();

      // 5x High-Static-Pressure Server Fans along front edge (+Z edge of cutaway chassis)
      for (let f = 0; f < 5; f++) {
        const fx = mbX - 2.6 + f * 1.32;
        const fan = createAxialFan(0.46, 0.26, mats);
        fan.group.position.set(fx, mbY + 0.48, mbZ + mbD / 2 + 0.22);
        sensorGrp.add(fan.group);
        // hw_alert ramps all fans to 100% PWM emergency speed!
        const fanSpeed = isHwAlert ? 26.0 : isStandby ? 1.8 : 9.5;
        ms.fans.push({ rotor: fan.rotor, speed: fanSpeed });
      }

      // Liquid cooling manifold drip-leak sensor tube along GPU edge
      const leakValve = createUQDValve(isHwAlert ? 0xef4444 : 0x0284c7, 1.25, mats);
      leakValve.position.set(mbX + mbW / 2 - 0.12, mbY + 0.35, mbZ + 1.75);
      const leakTape = createSmoothPipe([
        [mbX + 0.4, mbY + 0.12, mbZ + 2.2],
        [mbX + 3.2, mbY + 0.12, mbZ + 2.2],
        [mbX + mbW / 2 - 0.12, mbY + 0.32, mbZ + 1.75]
      ], 0.032, isHwAlert ? makeGlowMat(0xef4444, 1.6) : mats.coolantBlue);
      sensorGrp.add(leakValve, leakTape.mesh);
      if (isHwAlert) ms.alertMeshes.push(leakTape.mesh);

      // Internal I²C / SMBus / MCTP telemetry bus connecting BMC -> GPU #3, CPUs, Fans, Leak Sensor
      const mctpToGpu3 = createSmoothPipe([
        [bmcX + 0.15, mbY + 0.22, bmcZ],
        [mbX + 0.3, mbY + 0.22, mbZ + 1.65],
        [mbX + 1.05, mbY + 0.28, mbZ + 1.73] // GPU #3!
      ], 0.028, makeGlowMat(isHwAlert ? 0xef4444 : 0x38bdf8, 1.0));
      const pwrBtnTrace = createSmoothPipe([
        [bmcX + 0.15, mbY + 0.20, bmcZ],
        [mbX - 0.55, mbY + 0.20, mbZ + 0.55],
        [mbX - 0.55, mbY + 0.20, mbZ - 1.15]
      ], 0.026, makeGlowMat(isCrash ? 0x38bdf8 : 0xf59e0b, 1.0));
      const pwmTrace = createSmoothPipe([
        [bmcX + 0.15, mbY + 0.18, bmcZ],
        [bmcX + 0.15, mbY + 0.22, mbZ + mbD / 2],
        [mbX + 2.6, mbY + 0.22, mbZ + mbD / 2]
      ], 0.024, makeGlowMat(isHwAlert ? 0xfacc15 : 0x10b981, 0.95));

      sensorGrp.add(mctpToGpu3.mesh, pwrBtnTrace.mesh, pwmTrace.mesh);

      registerPickable(sensorGrp, 'sensor_bus');
      rootGroup.add(sensorGrp);

      // ---- Scenario-Specific Packet Flows ----
      // Standby always pulses 5V_STBY amber current into BMC
      ms.pulses.push(...addAnimatedPulses(rootGroup, stbyRail.curve, 3, 0.065, 0xfbbf24, 0.48));

      if (scenario === 'standby_wake') {
        ms.pulses.push(...addAnimatedPulses(rootGroup, cOpsSw.curve, 2, 0.085, 0xfacc15, 0.55));
        ms.pulses.push(...addAnimatedPulses(rootGroup, oobCable.curve, 3, 0.09, 0xfacc15, 0.55));
        ms.pulses.push(...addAnimatedPulses(rootGroup, pwrBtnTrace.curve, 3, 0.075, 0x34d399, 0.62));
      } else if (scenario === 'os_crash_kvm') {
        // Bidirectional KVM Video stream (BMC -> Admin) + Rescue Keystrokes (Admin -> BMC)
        ms.pulses.push(...addAnimatedPulses(rootGroup, oobCable.curve, 4, 0.095, 0x38bdf8, -0.68));
        ms.pulses.push(...addAnimatedPulses(rootGroup, cOpsSw.curve, 3, 0.095, 0x38bdf8, -0.68));
        ms.pulses.push(...addAnimatedPulses(rootGroup, pwrBtnTrace.curve, 3, 0.08, 0x38bdf8, -0.58));
      } else if (scenario === 'pxe_deploy') {
        ms.pulses.push(...addAnimatedPulses(rootGroup, cOpsSw.curve, 3, 0.085, 0xa855f7, 0.65));
        ms.pulses.push(...addAnimatedPulses(rootGroup, oobCable.curve, 3, 0.085, 0xa855f7, 0.65));
      } else if (scenario === 'hw_alert') {
        // Fault telemetry GPU#3 -> BMC -> OOB Switch -> Admin Alertmanager + 100% PWM Fan surge
        ms.pulses.push(...addAnimatedPulses(rootGroup, mctpToGpu3.curve, 4, 0.09, 0xef4444, -0.85));
        ms.pulses.push(...addAnimatedPulses(rootGroup, pwmTrace.curve, 4, 0.08, 0xfacc15, 0.95));
        ms.pulses.push(...addAnimatedPulses(rootGroup, oobCable.curve, 4, 0.10, 0xef4444, -0.85));
        ms.pulses.push(...addAnimatedPulses(rootGroup, cOpsSw.curve, 3, 0.10, 0xef4444, -0.85));
      }

      // ---- 3D Labels ----
      addLabel([-7.3, 3.65, 1.5], '🖥️ 运维控制台 (Redfish / HTML5 KVM)', '#38bdf8');
      addLabel([-4.0, 2.35, 1.65], '🔀 独立带外交换机 (1G/10G OOB)', '#f59e0b');
      addLabel([-5.6, 2.85, -2.95], '🚀 PXE 装机服务器 (DHCP/iPXE/HTTP)', '#c084fc');
      addLabel([bmcX + 0.1, mbY + 1.15, bmcZ], '🧡 BMC AST2600 (5V_STBY 永不断电!)', '#fbbf24');
      addLabel([mbX + 1.8, mbY + 1.45, mbZ - 0.5],
        isStandby ? '⚡ 主机 CPU/8×GPU (待机→远程唤醒)'
          : isCrash ? '🚨 OS 死机蓝屏 (SSH 失联 · KVM 救砖)'
            : isHwAlert ? '🔥 GPU#3 HBM ECC / XID 79 告警!'
              : '🧠 主机 2×CPU + 8×GPU 业务计算域',
        isCrash || isHwAlert ? '#ef4444' : '#34d399'
      );
      addLabel([mbX + 0.2, mbY + 1.35, mbZ + mbD / 2 + 0.4], isHwAlert ? '🌀 5×风扇 100% PWM 应急拉满!' : '🌀 5×风扇 + I²C/MCTP 遥测总线', isHwAlert ? '#facc15' : '#38bdf8');

      const telMap = {
        standby_wake: 'BMC OOB · 5V_STBY ACTIVE · REDFISH POST ResetType:On -> HOST WAKE SEQUENCE',
        os_crash_kvm: 'BMC OOB · OS KERNEL PANIC (SSH DEAD) · HTML5 KVM + SOL SERIAL RECOVERY ACTIVE',
        pxe_deploy: 'BMC + PXE · 1024-NODE ZERO-TOUCH DEPLOY: DHCP -> iPXE -> HTTP RootFS -> CUDA/OFED',
        hw_alert: 'BMC MCTP/I2C ALERT · GPU#3 HBM UNCORRECTABLE ECC (XID 79) · FAN 100% PWM · K8S CORDON'
      };
      ctx.setTelemetry(telMap[scenario] || telMap.standby_wake);
    },

    update(ctx, t, dt) {
      const ms = ctx.modeState;
      const ex = ctx.explode || 0;
      if (ms.explodeParts) {
        for (const p of ms.explodeParts) {
          p.obj.position[p.axis] = p.base + p.delta * ex;
        }
      }
      if (ms.fans) {
        for (const f of ms.fans) {
          f.rotor.rotation.z += dt * f.speed;
        }
      }
      updatePulses(ms.pulses, t);

      // Scenario-specific live animations
      if (ms.scenario === 'standby_wake' && ms.hostPowerMeshes) {
        // 6-second cycle: 0..2.4s dark standby (only BMC amber lit) -> 2.4..6s Redfish remote wake!
        const phase = (t % 6.0) / 6.0;
        const wakeIntensity = phase < 0.40 ? 0.04 : Math.min(1.15, (phase - 0.40) * 3.2);
        ms.hostPowerMeshes.forEach((m, i) => {
          const staggered = Math.max(0.03, wakeIntensity - i * 0.06);
          m.material.emissiveIntensity = staggered;
        });
      }

      if (ms.alertMeshes && ms.alertMeshes.length) {
        const flash = 0.75 + 1.15 * (0.5 + 0.5 * Math.sin(t * 10.5));
        for (const mesh of ms.alertMeshes) {
          if (mesh.material && mesh.material.emissiveIntensity !== undefined) {
            mesh.material.emissiveIntensity = flash;
          }
        }
      }

      if (ms.scenario === 'pxe_deploy' && ms.pxeBars) {
        for (const b of ms.pxeBars) {
          const progress = ((t * 0.28 + b.phase) % 1.0);
          b.mesh.scale.x = Math.max(0.06, progress);
        }
      }
    },

    getInspector(params, selectedId) {
      const scenario = params.bmcScenario || 'standby_wake';

      const scenInfo = {
        standby_wake: {
          badge: '5V_STBY 远程开机',
          title: '关机态 5V_STBY 独立供电与 Redfish 远程开机',
          subtitle: '只要电源插着线，主机关机时 BMC 芯片仍在独立跑 OpenBMC Linux',
          eli5: 'BMC 就像是焊在服务器主板上的“独立小树莓派”！即使大服务器彻底关机、CPU 和 GPU 全黑，只要插着电源线，PSU 的 5V_STBY 待机电源就一直养着 BMC，运维万里之外发一条 Redfish HTTP 请求就能远程按亮开机键！',
          formula: `<b>Redfish REST API 远程开机指令：</b><br/><code>POST https://&lt;bmc-ip&gt;/redfish/v1/Systems/1/Actions/ComputerSystem.Reset</code><br/>Payload: <code>{"ResetType": "On"}</code> &nbsp;→&nbsp; <b>BMC GPIO 拉低 PWR_BTN# 200ms 唤醒主电源</b>`,
          kpis: [
            { k: 'BMC 独立供电轨', v: '5V_STBY', s: '功耗仅 ~4–6W 永不离线', color: '#f59e0b' },
            { k: '主控芯片架构', v: 'AST2600', s: '双核 ARM Cortex-A7 + OpenBMC', color: '#38bdf8' },
            { k: '现代管理协议', v: 'Redfish', s: 'HTTPS + JSON 取代老旧 IPMI', color: '#10b981' },
            { k: '主机唤醒耗时', v: '200 ms', s: '触发主板电源时序拉起 12V/54V', color: '#a855f7' }
          ]
        },
        os_crash_kvm: {
          badge: 'HTML5 KVM / SOL 救砖',
          title: 'OS 死机蓝屏 / SSH 失联下的带外 KVM 救砖',
          subtitle: '不依赖操作系统和业务网卡，直接硬件级接管显示器、键鼠与串口',
          eli5: '服务器内核崩了（Kernel Panic）或者防火墙误封了 22 端口，SSH 彻底连不上怎么办？以前得派人跑机房推小车接显示器；有了 BMC，直接在浏览器打开 HTML5 KVM 就能看到 BIOS/报错蓝屏、挂载 ISO 镜像并远程强制冷重启！',
          formula: `<b>IPMI / Redfish 应急救砖组合拳：</b><br/>1) 串口日志抓取：<code>ipmitool -I lanplus -H &lt;bmc-ip&gt; sol activate</code><br/>2) 强制断电冷启：<code>ipmitool ... chassis power cycle</code> &nbsp;(硬件级切断主电源)`,
          kpis: [
            { k: '业务网 / SSH 状态', v: 'DEAD', s: 'Kernel Panic 业务平面失联', color: '#ef4444' },
            { k: '带外 OOB 通道', v: '100% UP', s: '独立 RJ45 物理隔离网口', color: '#10b981' },
            { k: '远程控制手段', v: 'KVM + SOL', s: '硬件视频采集 + 串口重定向', color: '#38bdf8' },
            { k: '虚拟光驱挂载', v: 'Virtual Media', s: '远程挂载救援 ISO 重装/修 GRUB', color: '#f59e0b' }
          ]
        },
        pxe_deploy: {
          badge: 'PXE 千台批量装机',
          title: '千台裸金属 GPU 集群 PXE 自动化零接触装机',
          subtitle: 'DHCP → iPXE/TFTP → HTTP 镜像 → Ansible 自动部署 CUDA/OFED',
          eli5: '新到 1000 台裸金属 AI 服务器，难道拿 U 盘一台台插着装 Ubuntu 和显卡驱动吗？运维脚本通过 Redfish 批量设置“下次从 PXE 网卡启动并开机”，全机房千台机器同时从装机服务器拉取内核镜像与 CUDA/RDMA 驱动，半小时全自动上线！',
          formula: `<b>零接触批量装机四步流水线：</b><br/><code>Redfish SetBoot(Pxe)</code> → <b>DHCP</b> (分配IP) → <b>iPXE/TFTP</b> (拉取内核) → <b>HTTP</b> (高速灌装 RootFS) → <b>Ansible</b> (CUDA + MLNX_OFED + K8s Join)`,
          kpis: [
            { k: '单批并发装机规模', v: '1,024 台', s: '全自动 Zero-Touch 无人值守', color: '#a855f7' },
            { k: '单节点全栈上线耗时', v: '~14 min', s: 'OS + 驱动 + CUDA + IB/RoCE', color: '#10b981' },
            { k: '传输加速协议', v: 'iPXE HTTP', s: '千兆/万兆 HTTP 替代慢速 TFTP', color: '#38bdf8' },
            { k: '配置一致性', v: '100%', s: '杜绝手工装机版本漂移', color: '#f59e0b' }
          ]
        },
        hw_alert: {
          badge: 'MCTP/I²C 硬件自愈告警',
          title: 'GPU HBM 不可纠正 ECC (XID 79) 与漏液自动保护',
          subtitle: '带外硬件总线毫秒级捕获故障，自动拉满 100% 风扇并联动 K8s 隔离节点',
          eli5: '哪怕 GPU 掉卡死机导致操作系统都卡死了，主板上的 BMC 仍能通过底层 I²C / MCTP 总线第一时间读到 GPU #3 显存报错或液冷漏液信号，立刻拉满 5 颗风扇保命，同时推送 Redfish 告警自动让 Kubernetes 驱逐任务、隔离坏节点！',
          formula: `<b>带外硬件自愈闭环：</b><br/><code>GPU#3 HBM ECC / Leak</code> → <b>I²C / SMBus / MCTP</b> → <b>OpenBMC</b> → (1) <b>风扇 PWM=100%</b> + (2) <b>Redfish Event Webhook</b> → <code>kubectl cordon</code>`,
          kpis: [
            { k: '底层硬件遥测总线', v: 'I²C / MCTP', s: '绕过 OS 直读 GPU/PSU/液冷传感器', color: '#38bdf8' },
            { k: '故障检测事件', v: 'XID 79 / ECC', s: 'GPU #3 HBM 不可纠正错误 / 漏液', color: '#ef4444' },
            { k: 'BMC 硬件保命动作', v: '100% PWM', s: '5 颗高风压风扇瞬间满转散热', color: '#facc15' },
            { k: '集群自愈联动', v: 'K8s Cordon', s: '自动隔离故障机防万卡训练卡死', color: '#10b981' }
          ]
        }
      };

      const cur = scenInfo[scenario] || scenInfo.standby_wake;
      const nodeHint = selectedId === 'oob_zone'
        ? ' [聚焦：独立带外 OOB 管理网络]'
        : selectedId === 'bmc_soc'
          ? ' [聚焦：ASPEED AST2600 独立芯片]'
          : selectedId === 'sensor_bus'
            ? ' [聚焦：I²C/SMBus/MCTP 传感器与风扇]'
            : selectedId === 'pxe_fleet'
              ? ' [聚焦：PXE 千台裸金属装机流水线]'
              : '';

      return {
        badges: ['MODE 6 · BMC 带外与 PXE', cur.badge, 'OpenBMC / Redfish'],
        title: `${cur.title}${nodeHint}`,
        subtitle: cur.subtitle,
        eli5: cur.eli5,
        kpis: cur.kpis,
        formula: cur.formula,
        deepPoints: [
          '<b>安全红线——带外网必须物理隔离：</b>BMC 拥有服务器最高物理权限（开关机、刷 BIOS、看屏幕、挂光驱），因此带外交换机严禁直接暴露到公网或业务网，必须通过独立 VLAN + 堡垒机审计访问！',
          '<b>从 IPMI 2.0 全面转向 Redfish：</b>传统 IPMI 基于 UDP 且存在明文/弱加密风险；现代 AI 服务器普遍运行 <b>OpenBMC</b>，提供标准 HTTPS RESTful <b>Redfish API</b> 与主动 Event 推送，无缝对接 Prometheus/DCGM。',
          '<b>万卡训练的生命线——带外遥测 + 自动隔离：</b>万卡同步训练中 1 颗 GPU 出现 HBM Uncorrectable ECC 或 XID 79 就会拖死整个集群，BMC 经 MCTP/SMBus 上报故障后自动触发节点 Cordon 与热备替换。',
          '<b>拖动底部“展开”滑块：</b>可抬升透明机箱顶盖与 GPU 散热冷板，清晰观察主板 5V_STBY 黄色待机供电岛与 I²C/MCTP 走线！'
        ]
      };
    }
  };

  return [modeRoomOverview, modePowerLoad, modeBmcOob];
}
