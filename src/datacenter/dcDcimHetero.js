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
// Shared PBR Helpers & Procedural Telemetry Screen Textures
// ============================================================================

function makeMetalMat(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: opts.metalness ?? 0.72,
    roughness: opts.roughness ?? 0.30,
    clearcoat: opts.clearcoat ?? 0.22,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.32,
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
    opacity,
    depthWrite: opacity >= 0.99
  });
}

function makeGlassMat(color = 0x38bdf8, opacity = 0.20) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.05,
    roughness: 0.08,
    transmission: 0.30,
    transparent: true,
    opacity,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  });
}

function createConsoleScreenMaterial(title, lines, accent = '#38bdf8', bg = '#06101c') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx2d = canvas.getContext('2d');

  ctx2d.fillStyle = bg;
  ctx2d.fillRect(0, 0, 512, 320);

  // Subtle CRT/LCD scanlines
  ctx2d.fillStyle = 'rgba(255,255,255,0.024)';
  for (let y = 0; y < 320; y += 4) ctx2d.fillRect(0, y, 512, 1);

  // Header bar
  ctx2d.fillStyle = accent;
  ctx2d.fillRect(0, 0, 512, 44);
  ctx2d.fillStyle = '#040a12';
  ctx2d.font = 'bold 19px monospace';
  ctx2d.fillText(title, 14, 29);

  // Border
  ctx2d.strokeStyle = accent;
  ctx2d.lineWidth = 4;
  ctx2d.strokeRect(2, 2, 508, 316);

  // Telemetry rows
  ctx2d.font = 'bold 16px monospace';
  lines.forEach((line, idx) => {
    ctx2d.fillStyle = line.color || '#e2e8f0';
    ctx2d.fillText(line.text || line, 16, 78 + idx * 34);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.88,
    roughness: 0.18,
    metalness: 0.1
  });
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
// Verified Engineering Calculators (Zero Invented Numbers)
// ============================================================================

function calcDcimMetrics(facilityMwRaw, targetPueRaw, dcimEvent) {
  const itMw = Number(facilityMwRaw ?? 50);
  const pue = Number(targetPueRaw ?? 1.12);
  const totalMw = itMw * pue;
  const overheadMw = totalMw - itMw;
  const annualItGwh = itMw * 8.76; // 8,760 h/yr
  const annualTotalGwh = totalMw * 8.76;
  const annualOverheadGwh = overheadMw * 8.76;

  // ASHRAE TC 9.9 liquid class inference from PUE regime
  const isWarmDlc = pue <= 1.20;
  const ashraeClass = pue <= 1.14 ? 'W40–W45 闭环干冷 (超低 WUE)' : pue <= 1.24 ? 'W27–W32 冷却塔混冷' : '传统风冷 A1 (18–27°C)';
  const wueProfile = pue <= 1.14
    ? '闭环干冷器 (现场 WUE → ~0 L/kWh)'
    : pue <= 1.24
      ? '蒸发冷却塔 (低 PUE / 高耗水权衡)'
      : '冷冻水机+冷却塔 (高电耗 + 高水耗)';

  // Exact Magnus dew point at 24°C, 50% RH (~12.9°C)
  const roomTempC = 24.0;
  const roomRhPct = 50.0;
  const a = 17.27;
  const b = 237.7;
  const gamma = (a * roomTempC) / (b + roomTempC) + Math.log(roomRhPct / 100);
  const dewPointC = (b * gamma) / (a - gamma);

  // GB300 NVL72 verified reference rack weight & floor loading
  const rackWeightKg = 1360;
  const rackWeightLbs = 3000;
  const footprintM2 = 0.64;
  const localLoadKgM2 = rackWeightKg / footprintM2; // 2,125 kg/m²
  const localLoadKnM2 = (localLoadKgM2 * 9.80665) / 1000; // ~20.84 kN/m²

  const eventMeta = {
    normal: {
      tag: '稳态巡检 NORMAL',
      color: '#10b981',
      status: '全项正常 · 微正压 +22 Pa · 无漏液/无烟雾'
    },
    leak_alert: {
      tag: '⚠️ 漏液绳告警联动',
      color: '#f43f5e',
      status: 'Rack #2 支路 UQD 微渗 → CDU 隔离阀已闭锁 + 节点驱逐'
    },
    vesda_fire: {
      tag: '🔥 VESDA 极早期烟感 + IG-541',
      color: '#f97316',
      status: '30s 声光撤离 → 联动切电关风阀 → 洁净气体全淹没'
    },
    heavy_rack: {
      tag: '🏗️ 1,360 kg 液冷承重透视',
      color: '#a855f7',
      status: '局部荷载 2,125 kg/m² (20.8–24 kN/m²) → 钢梁散力底座必选'
    }
  };

  return {
    itMw,
    pue,
    totalMw,
    overheadMw,
    annualItGwh,
    annualTotalGwh,
    annualOverheadGwh,
    isWarmDlc,
    ashraeClass,
    wueProfile,
    roomTempC,
    roomRhPct,
    dewPointC,
    rackWeightKg,
    rackWeightLbs,
    footprintM2,
    localLoadKgM2,
    localLoadKnM2,
    event: dcimEvent || 'normal',
    eventInfo: eventMeta[dcimEvent] || eventMeta.normal
  };
}

// ============================================================================
// Compact High-Detail AI Liquid Rack Builder for DCIM & Heterogeneous Islands
// ============================================================================

function buildCompactAiRack(mats, opts = {}) {
  const {
    width = 1.12,
    height = 3.55,
    depth = 1.42,
    accentHex = 0x76b900,
    hasLiquid = true,
    hasHeavyBase = false,
    stressHighlight = false,
    bladeCount = 6
  } = opts;

  const group = new THREE.Group();
  const accentMat = makeGlowMat(accentHex, 1.15);

  // Optional steel spreader frame under heavy 1,360 kg rack
  if (hasHeavyBase) {
    const spreaderMat = makeMetalMat(stressHighlight ? 0xf59e0b : 0x475569, {
      metalness: 0.85,
      roughness: 0.28,
      emissive: stressHighlight ? 0xb45309 : 0x000000,
      emissiveIntensity: stressHighlight ? 0.45 : 0
    });
    const spreader = createBeveledBox(width + 0.26, 0.08, depth + 0.22, 0.03, 0.008, spreaderMat);
    spreader.position.y = 0.04;
    group.add(spreader);
  }

  const y0 = hasHeavyBase ? 0.08 : 0;

  // Frame plinth & top cap
  const base = createBeveledBox(width, 0.14, depth, 0.04, 0.01, mats.anodizedObsidian);
  base.position.y = y0 + 0.07;
  const topCap = createBeveledBox(width, 0.12, depth, 0.04, 0.01, mats.anodizedObsidian);
  topCap.position.y = y0 + height - 0.06;
  group.add(base, topCap);

  // 4 corner posts
  const postGeo = new THREE.BoxGeometry(0.07, height - 0.2, 0.07);
  const px = width / 2 - 0.045;
  const pz = depth / 2 - 0.045;
  [[-px, -pz], [px, -pz], [-px, pz], [px, pz]].forEach(([x, z]) => {
    const p = new THREE.Mesh(postGeo, mats.rackFrame);
    p.position.set(x, y0 + height / 2, z);
    group.add(p);
  });

  // Side panels
  const sideGeo = new THREE.BoxGeometry(0.03, height - 0.24, depth - 0.12);
  const leftSide = new THREE.Mesh(sideGeo, mats.chassisCover);
  leftSide.position.set(-width / 2 + 0.018, y0 + height / 2, 0);
  const rightSide = new THREE.Mesh(sideGeo, mats.chassisCover);
  rightSide.position.set(width / 2 - 0.018, y0 + height / 2, 0);
  group.add(leftSide, rightSide);

  // Rear perforated door
  const rearDoor = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, height - 0.24, 0.025), mats.bezelVent);
  rearDoor.position.set(0, y0 + height / 2, -depth / 2 + 0.02);
  group.add(rearDoor);

  // Front top accent LED bar
  const topLed = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, 0.04, 0.028), accentMat);
  topLed.position.set(0, y0 + height - 0.06, depth / 2 + 0.01);
  group.add(topLed);

  // Compute blades + optional UQD valves
  const innerW = width - 0.16;
  const innerD = depth - 0.16;
  const span = height - 0.75;
  const step = span / bladeCount;
  const utilBars = [];

  for (let i = 0; i < bladeCount; i++) {
    const cy = y0 + 0.34 + i * step + step * 0.44;
    const bh = step * 0.80;
    const blade = createBeveledBox(innerW, bh, innerD, 0.018, 0.005, mats.anodizedObsidian);
    blade.position.set(0, cy, 0);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(innerW * 0.84, bh * 0.68, 0.022), mats.bezelVent);
    vent.position.set(0, cy, innerD / 2 + 0.008);
    const barMat = makeGlowMat(accentHex, 1.0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.036, bh * 0.56, 0.026), barMat);
    bar.position.set(-innerW * 0.43, cy, innerD / 2 + 0.012);
    group.add(blade, vent, bar);
    utilBars.push({ mesh: bar, mat: barMat, idx: i });

    if (hasLiquid) {
      const uqdC = createUQDValve(0x0284c7, 0.65, mats);
      uqdC.rotation.x = Math.PI / 2;
      uqdC.position.set(innerW * 0.35, cy + bh * 0.15, innerD / 2 + 0.018);
      const uqdH = createUQDValve(0xe11d48, 0.65, mats);
      uqdH.rotation.x = Math.PI / 2;
      uqdH.position.set(innerW * 0.42, cy - bh * 0.15, innerD / 2 + 0.018);
      group.add(uqdC, uqdH);
    }
  }

  // Top ToR switch faceplate
  const torY = y0 + height - 0.34;
  const tor = createBeveledBox(innerW, 0.28, innerD * 0.88, 0.018, 0.005, mats.brushedDarkMetal);
  tor.position.set(0, torY, 0.03);
  const cages = createOSFPCageRow(6, 0.13, mats, accentHex);
  cages.position.set(0, torY, innerD / 2 - 0.02);
  group.add(tor, cages);

  // Rear vertical liquid cooling manifolds
  if (hasLiquid) {
    const manGeo = new THREE.CylinderGeometry(0.034, 0.034, height - 0.24, 10);
    const manCold = new THREE.Mesh(manGeo, mats.coolantBlue);
    manCold.position.set(width / 2 - 0.09, y0 + height / 2, -depth / 2 + 0.12);
    const manHot = new THREE.Mesh(manGeo, mats.coolantRed);
    manHot.position.set(width / 2 - 0.18, y0 + height / 2, -depth / 2 + 0.12);
    group.add(manCold, manHot);
  }

  const screwPts = [
    [-width * 0.42, y0 + height + 0.004, -depth * 0.42],
    [width * 0.42, y0 + height + 0.004, -depth * 0.42],
    [-width * 0.42, y0 + height + 0.004, depth * 0.42],
    [width * 0.42, y0 + height + 0.004, depth * 0.42]
  ];
  group.add(createTorxScrewCluster(screwPts, 0.016, mats));

  return { group, utilBars, topLed };
}

// ============================================================================
// Factory Exporting Mode 7 (DCIM / Floor Load / NFPA 2001) & Mode 8 (Heterogeneous Cluster)
// ============================================================================

export function createDcimHeteroModes(mats) {
  // --------------------------------------------------------------------------
  // MODE 7: DCIM Facility Monitoring, Structural Floor Loading & NFPA 2001 Fire Suppression
  // --------------------------------------------------------------------------
  const modeDcimFacility = {
    id: 'dcim_facility',
    label: '⑦ DCIM 动环、承重与消防',
    camera: [12.4, 9.0, 14.8],
    target: [0.4, 2.0, 0.0],
    controls: [
      {
        key: 'dcimEvent',
        type: 'select',
        label: 'DCIM 动环巡检与应急联动演练',
        options: [
          { value: 'normal', label: '动环稳态巡检' },
          { value: 'leak_alert', label: '液冷漏液绳报警联动' },
          { value: 'vesda_fire', label: 'VESDA 极早期烟感 + IG-541 气体灭火演练' },
          { value: 'heavy_rack', label: '1,360 kg 液冷机柜楼板承重透视' }
        ]
      },
      {
        key: 'facilityMw',
        type: 'select',
        label: '智算园区 IT 算力总负载 (MW)',
        options: [
          { value: 10, label: '10 MW IT 负载' },
          { value: 50, label: '50 MW IT 负载' },
          { value: 100, label: '100 MW IT 负载' }
        ]
      },
      {
        key: 'targetPue',
        type: 'range',
        label: '整机房设计目标 PUE (DLC 目标 1.08–1.20)',
        min: 1.08,
        max: 1.50,
        step: 0.02,
        format: (v) => Number(v).toFixed(2)
      }
    ],
    nodes: [
      {
        id: 'structural_floor',
        name: '楼板承重与钢梁散力底座',
        short: 'GB300 NVL72 单柜 ~1,360 kg · 局部 2,125 kg/m² (12–24 kN/m²)',
        color: '#a855f7',
        camera: [-2.2, 4.2, 10.6],
        target: [-1.0, 1.0, -1.2]
      },
      {
        id: 'ashrae_env',
        name: 'ASHRAE TC 9.9 温湿度与微正压',
        short: '冷通道 18–27°C / ≤60%RH · 液冷 W17–W45 · +15–30 Pa 微正压',
        color: '#38bdf8',
        camera: [-10.8, 5.2, 9.6],
        target: [-5.4, 2.2, -0.5]
      },
      {
        id: 'fire_nfpa2001',
        name: 'NFPA 2001 洁净气体消防 + VESDA',
        short: '严禁喷水！IG-541 (GWP=0) / FK-5-1-12 + 30s 撤离联动',
        color: '#f97316',
        camera: [11.2, 5.8, 8.6],
        target: [5.2, 2.4, -0.6]
      },
      {
        id: 'leak_detection',
        name: '液冷漏液感应绳与 CDU 隔离闭锁',
        short: '地板管廊定位式漏液绳 → 秒级切阀防喷溅 + 节点驱逐',
        color: '#f43f5e',
        camera: [1.8, 4.6, 8.8],
        target: [-0.8, 0.9, 0.4]
      },
      {
        id: 'pue_wue_meter',
        name: 'PUE / WUE 水电双效与冷源权衡',
        short: '蒸发塔低 PUE 高水耗 vs W32–W45 干冷器闭环低 WUE',
        color: '#10b981',
        camera: [-9.8, 5.6, 11.4],
        target: [-5.2, 2.0, 2.6]
      }
    ],

    build(ctx) {
      const { rootGroup, params, addLabel, registerPickable } = ctx;
      const m = calcDcimMetrics(params.facilityMw, params.targetPue, params.dcimEvent);
      const ms = ctx.modeState;

      ms.pulses = [];
      ms.fans = [];
      ms.explodeParts = [];
      ms.strobes = [];
      ms.smokePuffs = [];
      ms.gasCones = [];
      ms.leakPuddle = null;
      ms.ropeMat = null;
      ms.valveWheel = null;
      ms.damperSlats = [];
      ms.stressPads = [];
      ms.event = m.event;

      const isHeavy = m.event === 'heavy_rack';
      const isLeak = m.event === 'leak_alert';
      const isFire = m.event === 'vesda_fire';

      // ---- 1. Sub-Floor Structural Slab, Reinforced Concrete Piers & Steel I-Beam Spreader Grid ----
      const structGrp = new THREE.Group();

      // Reinforced concrete slab-on-grade base (y = -0.70 to -0.30)
      const concreteMat = makeMetalMat(0x283342, { metalness: 0.12, roughness: 0.85, clearcoat: 0 });
      const concreteSlab = createBeveledBox(17.6, 0.36, 11.0, 0.08, 0.02, concreteMat);
      concreteSlab.position.set(0, -0.52, 0);
      structGrp.add(concreteSlab);

      // Steel I-beam structural grid under the AI rack zone (1,200–2,000+ kg/m² / 12–24 kN/m²)
      const beamColor = isHeavy ? 0xf59e0b : 0x64748b;
      const beamMat = makeMetalMat(beamColor, {
        metalness: 0.86,
        roughness: 0.28,
        emissive: isHeavy ? 0xd97706 : 0x000000,
        emissiveIntensity: isHeavy ? 0.42 : 0
      });

      // Longitudinal steel I-beams (under heavy rack row)
      [-2.15, -1.25, -0.35].forEach((zPos) => {
        const web = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.42, 0.07), beamMat);
        web.position.set(-1.1, -0.09, zPos);
        const topFlange = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.05, 0.24), beamMat);
        topFlange.position.set(-1.1, 0.11, zPos);
        const botFlange = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.05, 0.24), beamMat);
        botFlange.position.set(-1.1, -0.29, zPos);
        structGrp.add(web, topFlange, botFlange);
      });

      // Cross steel ribs + heavy steel pedestals
      for (let ix = 0; ix < 6; ix++) {
        const xPos = -4.6 + ix * 1.4;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 2.2), beamMat);
        rib.position.set(xPos, -0.09, -1.25);
        structGrp.add(rib);

        [-2.15, -0.35].forEach((zP) => {
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.44, 10), mats.chassisSteel);
          pier.position.set(xPos, -0.10, zP);
          structGrp.add(pier);
        });
      }

      // Adjacent comparison slab zone (Office 200-300 kg/m² vs Legacy IDC 800-1,000 kg/m²) visible in heavy_rack mode
      const floorDeckMat = isHeavy
        ? makeGlassMat(0x38bdf8, 0.22)
        : mats.anodizedObsidian;
      const raisedFloor = createBeveledBox(17.2, 0.14, 10.6, 0.06, 0.015, floorDeckMat);
      raisedFloor.position.set(0, 0.22, 0);
      structGrp.add(raisedFloor);
      ms.explodeParts.push({ obj: raisedFloor, axis: 'y', base: 0.22, delta: -0.28 });

      const floorGrid = new THREE.GridHelper(16.8, 22, 0x26446b, 0x15253c);
      floorGrid.position.set(0, 0.30, 0);
      floorGrid.scale.set(1, 1, 10.4 / 16.8);
      structGrp.add(floorGrid);

      // 4x 48U Heavy Liquid-Cooled AI Racks (GB300 NVL72 class: ~1,360 kg / 3,000 lbs each, 0.64 m², ~2,125 kg/m² local load!)
      const rackXs = [-3.6, -2.0, -0.4, 1.2];
      rackXs.forEach((rx, idx) => {
        const rack = buildCompactAiRack(mats, {
          width: 1.16,
          height: 3.65,
          depth: 1.46,
          accentHex: isFire && idx === 2 ? 0xf97316 : isLeak && idx === 1 ? 0xf43f5e : 0x76b900,
          hasLiquid: true,
          hasHeavyBase: true,
          stressHighlight: isHeavy,
          bladeCount: 6
        });
        rack.group.position.set(rx, 0.29, -1.25);
        structGrp.add(rack.group);

        // Glowing concentrated floor load footprint pad under casters (2,125 kg/m² / 20.8–24 kN/m²)
        if (isHeavy) {
          const padMat = makeGlowMat(0xf43f5e, 1.15, 0.55);
          const pad = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.04, 1.72), padMat);
          pad.position.set(rx, 0.31, -1.25);
          structGrp.add(pad);
          ms.stressPads.push(padMat);

          // Downward structural load arrows into concrete slab
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), makeGlowMat(0xfbbf24, 1.1));
          shaft.position.set(rx, -0.04, -1.25);
          const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.20, 8), makeGlowMat(0xf43f5e, 1.2));
          head.rotation.x = Math.PI;
          head.position.set(rx, -0.26, -1.25);
          structGrp.add(shaft, head);
        }
      });

      // Floor load comparison legend plaques along front-right floor edge when inspecting heavy_rack
      if (isHeavy) {
        const cmpScreen = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 1.85, 0.08),
          createConsoleScreenMaterial('FLOOR LOADING AUDIT (kg/m²)', [
            { text: 'OFFICE BLDG : 200-300 kg/m² (FAIL)', color: '#94a3b8' },
            { text: 'LEGACY IDC  : 800-1,000 kg/m² (RISK)', color: '#fbbf24' },
            { text: 'AI DLC SLAB : 1,200-2,000+ kg/m² (OK)', color: '#10b981' },
            { text: 'GB300 NVL72 : ~1,360 kg / 3,000 lbs', color: '#38bdf8' },
            { text: 'LOCAL LOAD  : ~2,125 kg/m² (20.8-24kN)', color: '#f43f5e' },
            { text: 'MITIGATION  : STEEL SPREADER + SLAB', color: '#c084fc' }
          ], '#a855f7')
        );
        cmpScreen.position.set(-1.1, 1.25, 2.55);
        cmpScreen.rotation.x = -0.24;
        structGrp.add(cmpScreen);
      }

      registerPickable(structGrp, 'structural_floor');
      rootGroup.add(structGrp);

      // ---- 2. Liquid Cooling Trench, Leak Detection Sensor Rope & CDU Isolation Valve ----
      const leakGrp = new THREE.Group();

      // Recessed coolant manifold trench in front of racks
      const trench = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.06, 0.92), mats.chassisSteel);
      trench.position.set(-1.2, 0.30, 0.12);
      leakGrp.add(trench);

      // Supply (blue) and return (red) stainless headers
      const supPipe = createSmoothPipe([[-5.0, 0.36, -0.05], [1.4, 0.36, -0.05]], 0.058, mats.coolantBlue);
      const retPipe = createSmoothPipe([[-5.0, 0.36, 0.25], [1.4, 0.36, 0.25]], 0.058, mats.coolantRed);
      leakGrp.add(supPipe.mesh, retPipe.mesh);

      // Branch drop taps into each rack
      rackXs.forEach((rx, idx) => {
        const tap = createSmoothPipe([[rx, 0.36, -0.05], [rx, 0.36, -0.52]], 0.036, mats.coolantBlue);
        leakGrp.add(tap.mesh);
        if (!(isLeak && idx === 1)) {
          ms.pulses.push(...addAnimatedPulses(leakGrp, tap.curve, 2, 0.045, 0x38bdf8, 0.42, idx * 0.2));
        }
      });

      if (!isLeak) {
        ms.pulses.push(...addAnimatedPulses(leakGrp, supPipe.curve, 5, 0.055, 0x38bdf8, 0.24));
        ms.pulses.push(...addAnimatedPulses(leakGrp, retPipe.curve, 5, 0.055, 0xfb7185, 0.24, 0.5));
      }

      // Leak Detection Sensing Rope running around the entire liquid trench perimeter
      const ropeColor = isLeak ? 0xf43f5e : 0x10b981;
      const ropeMat = makeGlowMat(ropeColor, isLeak ? 1.8 : 0.75);
      ms.ropeMat = ropeMat;
      const ropePipe = createSmoothPipe([
        [-4.7, 0.35, -0.30],
        [2.2, 0.35, -0.30],
        [2.2, 0.35, 0.52],
        [-4.7, 0.35, 0.52],
        [-4.7, 0.35, -0.30]
      ], 0.022, ropeMat);
      leakGrp.add(ropePipe.mesh);

      // Motorized CDU Isolation Valve Assembly on the west side of the trench
      const valveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 14), mats.qdSteel);
      valveBody.position.set(-4.5, 0.46, 0.10);
      const valveWheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.16, 0.028, 10, 20),
        makeGlowMat(isLeak ? 0xef4444 : 0x06b6d4, 0.85)
      );
      valveWheel.rotation.x = Math.PI / 2;
      valveWheel.position.set(-4.5, 0.64, 0.10);
      leakGrp.add(valveBody, valveWheel);
      ms.valveWheel = valveWheel;

      // Active leak puddle & red beacon when leak_alert is active
      if (isLeak) {
        const puddleMat = makeGlowMat(0x0ea5e9, 0.9, 0.72);
        const puddle = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.024, 24), puddleMat);
        puddle.position.set(-2.0, 0.33, -0.18);
        leakGrp.add(puddle);
        ms.leakPuddle = puddle;

        const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.22, 14), makeGlowMat(0xf43f5e, 1.8));
        beacon.position.set(-2.0, 4.12, -1.25);
        leakGrp.add(beacon);
        ms.strobes.push(beacon.material);
      }

      registerPickable(leakGrp, 'leak_detection');
      rootGroup.add(leakGrp);

      // ---- 3. NFPA 2001 Clean-Agent Gas Cylinder Room (East: x = +5.4) + Ceiling VESDA & Nozzles ----
      const fireGrp = new THREE.Group();

      // Glass-walled Clean Agent Storage Enclosure
      const gasFloor = createBeveledBox(4.2, 0.12, 6.2, 0.04, 0.01, mats.brushedDarkMetal);
      gasFloor.position.set(5.4, 0.35, -0.6);
      const glassWallFront = new THREE.Mesh(new THREE.BoxGeometry(4.1, 3.8, 0.04), makeGlassMat(0xf97316, 0.15));
      glassWallFront.position.set(5.4, 2.25, 2.48);
      const glassWallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 3.8, 6.1), makeGlassMat(0xf97316, 0.15));
      glassWallLeft.position.set(3.32, 2.25, -0.6);
      fireGrp.add(gasFloor, glassWallFront, glassWallLeft);

      // 6x IG-541 (Inergen: 52% N2 / 40% Ar / 8% CO2, GWP = 0) High-Pressure Steel Cylinders
      const igBodyMat = makeMetalMat(0x334155, { metalness: 0.78, roughness: 0.26 });
      const igShoulderMat = makeMetalMat(0x10b981, { metalness: 0.65, roughness: 0.28 });
      const manifoldBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.9, 12), mats.copper);
      manifoldBar.rotation.x = Math.PI / 2;
      manifoldBar.position.set(4.5, 2.88, -1.6);
      fireGrp.add(manifoldBar);

      for (let c = 0; c < 6; c++) {
        const cz = -2.85 + c * 0.50;
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.05, 16), igBodyMat);
        cyl.position.set(4.5, 1.44, cz);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), igShoulderMat);
        dome.position.set(4.5, 2.46, cz);
        const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.26, 10), mats.nvGold);
        valve.position.set(4.5, 2.74, cz);
        fireGrp.add(cyl, dome, valve);
      }

      // 2x FK-5-1-12 (Fluoroketone, GWP ≈ 1) Clean-Agent Tanks
      const fkMat = makeMetalMat(0xdc2626, { metalness: 0.58, roughness: 0.30, clearcoat: 0.45 });
      for (let k = 0; k < 2; k++) {
        const kz = 0.72 + k * 0.92;
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.58, 18), fkMat);
        tank.position.set(5.95, 1.20, kz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), fkMat);
        cap.position.set(5.95, 1.99, kz);
        const vHead = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.24, 10), mats.nvGold);
        vHead.position.set(5.95, 2.38, kz);
        fireGrp.add(tank, cap, vHead);
      }

      // Gas Room NFPA 2001 Status Screen
      const fireScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 1.15, 1.85),
        createConsoleScreenMaterial(
          isFire ? 'NFPA 2001 DISCHARGE ACTIVE!' : 'NFPA 2001 CLEAN AGENT BANK',
          isFire
            ? [
                { text: 'VESDA SMOKE : ALARM (RACK #3)', color: '#f43f5e' },
                { text: 'EVACUATION  : 30s COUNTDOWN DONE', color: '#fbbf24' },
                { text: 'EPO + HVAC  : TRIPPED / DAMPERS SHUT', color: '#fb923c' },
                { text: 'AGENT       : IG-541 FLOODING (O2 12%)', color: '#38bdf8' },
                { text: 'WATER       : PROHIBITED (ZERO RESIDUE)', color: '#10b981' }
              ]
            : [
                { text: 'IG-541 (INERGEN): 52%N2 40%Ar 8%CO2', color: '#10b981' },
                { text: 'IG-541 GWP = 0  | NON-PFAS | SAFE O2', color: '#38bdf8' },
                { text: 'FK-5-1-12 GWP≈1 | 3M NOVEC EXIT 2025', color: '#fbbf24' },
                { text: 'HFC-227ea (3220): PHASING OUT', color: '#94a3b8' },
                { text: 'VESDA ASPIRATING: 0.005 %obs/m OK', color: '#e2e8f0' }
              ],
          isFire ? '#f43f5e' : '#f97316'
        )
      );
      fireScreen.position.set(3.26, 2.35, 1.2);
      fireGrp.add(fireScreen);

      // Overhead Gas Discharge Trunk + 2x 360° Ceiling Discharge Nozzles + VESDA Aspirating Pipe Network
      const overheadGrp = new THREE.Group();
      const gasTrunk = createSmoothPipe([
        [4.5, 2.88, -1.6],
        [4.5, 4.78, -1.6],
        [-3.4, 4.78, -1.25]
      ], 0.068, mats.copper);
      overheadGrp.add(gasTrunk.mesh);

      // Red VESDA aspirating sampling pipe (ultra-early smoke suction!)
      const vesdaPipeMat = makeMetalMat(0xef4444, { metalness: 0.35, roughness: 0.35 });
      const vesdaPipe = createSmoothPipe([
        [-3.8, 4.52, -1.25],
        [2.4, 4.52, -1.25],
        [3.15, 4.52, -0.2],
        [3.15, 2.65, -0.2]
      ], 0.032, vesdaPipeMat);
      overheadGrp.add(vesdaPipe.mesh);

      // VESDA Laser Detector Box
      const vesdaBox = createBeveledBox(0.32, 0.56, 0.44, 0.02, 0.006, makeMetalMat(0x1e293b));
      vesdaBox.position.set(3.15, 2.40, -0.2);
      const vesdaLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.14, 0.28),
        makeGlowMat(isFire ? 0xf43f5e : 0x10b981, isFire ? 2.0 : 1.0)
      );
      vesdaLed.position.set(2.97, 2.48, -0.2);
      overheadGrp.add(vesdaBox, vesdaLed);
      if (isFire) ms.strobes.push(vesdaLed.material);

      // Ceiling Clean-Agent Nozzles & Evacuation Strobe Beacons
      [-2.4, 0.6].forEach((nx) => {
        const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 0.22, 12), mats.nvGold);
        nozzle.position.set(nx, 4.62, -1.25);
        overheadGrp.add(nozzle);

        if (isFire) {
          // Clean-agent gas flooding cone (inert mist — NOT water!)
          const coneMat = makeGlowMat(0x38bdf8, 0.75, 0.22);
          const cone = new THREE.Mesh(new THREE.ConeGeometry(2.15, 3.9, 20, 1, true), coneMat);
          cone.position.set(nx, 2.62, -1.25);
          overheadGrp.add(cone);
          ms.gasCones.push({ mesh: cone, mat: coneMat });
        }
      });

      // Gas flow pulses along trunk + rising smoke puffs into VESDA during fire drill
      if (isFire) {
        ms.pulses.push(...addAnimatedPulses(overheadGrp, gasTrunk.curve, 8, 0.08, 0x38bdf8, 0.45));
        ms.pulses.push(...addAnimatedPulses(overheadGrp, vesdaPipe.curve, 6, 0.055, 0xfbbf24, 0.38));

        for (let s = 0; s < 7; s++) {
          const smMat = new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            transparent: true,
            opacity: 0.42,
            roughness: 0.9
          });
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18 + (s % 3) * 0.06, 10, 10), smMat);
          puff.position.set(-0.4, 3.7 + s * 0.14, -1.25);
          overheadGrp.add(puff);
          ms.smokePuffs.push({ mesh: puff, phase: s / 7 });
        }
      }

      ms.explodeParts.push({ obj: overheadGrp, axis: 'y', base: 0, delta: 1.45 });
      fireGrp.add(overheadGrp);
      registerPickable(fireGrp, 'fire_nfpa2001');
      rootGroup.add(fireGrp);

      // ---- 4. West Side: ASHRAE TC 9.9 Environmental Sensor Tower & Positive Pressure Airlock ----
      const ashraeGrp = new THREE.Group();

      // DCIM Command Console Wall (West-North: x = -6.0, z = -1.2)
      const consoleBody = createBeveledBox(0.55, 2.9, 3.2, 0.04, 0.012, mats.anodizedObsidian);
      consoleBody.position.set(-6.0, 1.78, -1.2);
      const dcimScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 1.85, 2.85),
        createConsoleScreenMaterial(
          `DCIM · ${m.eventInfo.tag}`,
          [
            { text: `IT LOAD: ${m.itMw} MW | TOTAL: ${m.totalMw.toFixed(1)} MW`, color: '#38bdf8' },
            { text: `PUE: ${m.pue.toFixed(2)} | OVERHEAD: ${m.overheadMw.toFixed(1)} MW`, color: m.isWarmDlc ? '#10b981' : '#f59e0b' },
            { text: `ASHRAE AIR : ${m.roomTempC.toFixed(1)}°C / ${m.roomRhPct.toFixed(0)}%RH (DEW ${m.dewPointC.toFixed(1)}°C)`, color: '#e2e8f0' },
            { text: `LIQUID FWS : W17-W45 ABOVE DEW POINT`, color: '#06b6d4' },
            { text: `AIRLOCK ΔP : +22 Pa POSITIVE (DUST OUT)`, color: '#a7f3d0' },
            { text: `HVAC DAMPER: ${isFire ? 'CLOSED (EPO INTERLOCK)' : 'OPEN / NOMINAL'}`, color: isFire ? '#f43f5e' : '#10b981' }
          ],
          m.eventInfo.color
        )
      );
      dcimScreen.position.set(-5.70, 1.98, -1.2);
      ashraeGrp.add(consoleBody, dcimScreen);

      // Positive Pressure (+15–30 Pa) Airlock Louver & Interlocked Fire Dampers
      const louverFrame = createBeveledBox(0.32, 1.7, 1.5, 0.03, 0.008, mats.chassisSteel);
      louverFrame.position.set(-6.0, 1.45, -3.7);
      ashraeGrp.add(louverFrame);

      for (let sl = 0; sl < 5; sl++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 1.28), mats.alFin);
        slat.position.set(-5.85, 0.85 + sl * 0.28, -3.7);
        slat.rotation.z = isFire ? Math.PI / 2 : 0.22;
        ashraeGrp.add(slat);
        ms.damperSlats.push(slat);
      }

      // Outward positive-pressure airflow arrows keeping outdoor dust away
      if (!isFire) {
        const posFlow = createSmoothPipe([[-5.5, 1.45, -3.7], [-6.8, 1.45, -3.7], [-7.5, 1.45, -3.7]], 0.032, makeGlowMat(0x38bdf8, 0.7, 0.45));
        ashraeGrp.add(posFlow.mesh);
        ms.pulses.push(...addAnimatedPulses(ashraeGrp, posFlow.curve, 3, 0.06, 0x38bdf8, 0.35));
      }

      registerPickable(ashraeGrp, 'ashrae_env');
      rootGroup.add(ashraeGrp);

      // ---- 5. PUE & WUE Cooling Plant Skid (West-South: x = -5.6, z = +2.6) ----
      const pueGrp = new THREE.Group();
      const skid = createBeveledBox(2.8, 2.2, 2.2, 0.05, 0.014, mats.chassisSteel);
      skid.position.set(-5.6, 1.40, 2.6);
      pueGrp.add(skid);

      // Twin top dry-cooler / evaporative tower axial fans (speed scales with cooling overhead!)
      const fanSpeed = 5.0 + (m.pue - 1.08) * 28.0;
      [-0.65, 0.65].forEach((fx) => {
        const fan = createAxialFan(0.46, 0.16, mats);
        fan.group.rotation.x = -Math.PI / 2;
        fan.group.position.set(-5.6 + fx, 2.58, 2.6);
        pueGrp.add(fan.group);
        ms.fans.push({ rotor: fan.rotor, speed: isFire ? 0 : fanSpeed });
      });

      const pueScreen = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 1.32, 0.06),
        createConsoleScreenMaterial(
          'PUE & WUE WATER-ENERGY NEXUS',
          [
            { text: `PUE = ${m.totalMw.toFixed(1)} / ${m.itMw} MW = ${m.pue.toFixed(2)}`, color: m.isWarmDlc ? '#10b981' : '#f59e0b' },
            { text: `ANNUAL IT   : ${m.annualItGwh.toFixed(0)} GWh / yr`, color: '#38bdf8' },
            { text: `ANNUAL LOSS : ${m.annualOverheadGwh.toFixed(0)} GWh / yr`, color: '#fb7185' },
            { text: `MODE: ${m.isWarmDlc ? 'W32-W45 DRY COOLER (LOW WUE)' : 'EVAP TOWER / CHILLER'}`, color: '#a7f3d0' }
          ],
          '#10b981'
        )
      );
      pueScreen.position.set(-5.6, 1.50, 3.74);
      pueGrp.add(pueScreen);

      registerPickable(pueGrp, 'pue_wue_meter');
      rootGroup.add(pueGrp);

      // ---- 3D Callout Labels ----
      addLabel([-1.2, 4.35, -1.25], isHeavy ? '🏗️ GB300 1,360 kg · 局部 2,125 kg/m² 钢梁承重' : '🖥️ 48U 液冷 AI 机柜区 (1,200–2,000+ kg/m²)', '#c084fc');
      addLabel([-1.2, 0.95, 0.55], isLeak ? '🚨 液冷漏液绳报警 → CDU 隔离阀已闭锁!' : '💧 定位式漏液感应绳 + 液冷管廊', isLeak ? '#f43f5e' : '#38bdf8');
      addLabel([5.2, 4.15, -0.6], isFire ? '🔥 VESDA 30s 撤离 → IG-541 气体全淹没!' : '🧯 NFPA 2001 钢瓶间: IG-541 (GWP=0) & FK-5-1-12', '#f97316');
      addLabel([-6.0, 3.65, -1.2], '🌡️ ASHRAE 18–27°C / ≤60%RH · +22 Pa 微正压', '#38bdf8');
      addLabel([-5.6, 3.25, 2.6], `⚡ PUE ${m.pue.toFixed(2)} (${m.totalMw.toFixed(1)} MW) · 水电双效 WUE`, '#10b981');

      ctx.setTelemetry(
        `DCIM FACILITY · ${m.itMw} MW IT × PUE ${m.pue.toFixed(2)} = ${m.totalMw.toFixed(1)} MW · ${m.eventInfo.tag}`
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
      if (ms.strobes && ms.strobes.length) {
        const pulse = 0.6 + 1.4 * Math.abs(Math.sin(t * 7.5));
        for (const sm of ms.strobes) sm.emissiveIntensity = pulse;
      }
      if (ms.leakPuddle) {
        const s = 0.88 + 0.16 * Math.sin(t * 4.5);
        ms.leakPuddle.scale.set(s, 1, s);
      }
      if (ms.ropeMat && ms.event === 'leak_alert') {
        ms.ropeMat.emissiveIntensity = 0.8 + 1.3 * Math.abs(Math.sin(t * 6.0));
      }
      if (ms.valveWheel && ms.event === 'leak_alert') {
        ms.valveWheel.rotation.z = Math.min(Math.PI * 2, t * 2.4);
      }
      if (ms.smokePuffs && ms.smokePuffs.length) {
        for (const sp of ms.smokePuffs) {
          const u = (t * 0.45 + sp.phase) % 1;
          sp.mesh.position.y = 3.72 + u * 0.86;
          sp.mesh.position.x = -0.4 + Math.sin(t * 3 + sp.phase * 6) * 0.14;
          const sc = 0.7 + u * 0.65;
          sp.mesh.scale.setScalar(sc);
        }
      }
      if (ms.gasCones && ms.gasCones.length) {
        for (const gc of ms.gasCones) {
          gc.mat.opacity = 0.14 + 0.12 * Math.abs(Math.sin(t * 2.8));
        }
      }
      if (ms.stressPads && ms.stressPads.length) {
        const glow = 0.7 + 0.65 * Math.sin(t * 3.2);
        for (const pm of ms.stressPads) pm.emissiveIntensity = glow;
      }
      updatePulses(ms.pulses, t);
    },

    getInspector(params, selectedId) {
      const m = calcDcimMetrics(params.facilityMw, params.targetPue, params.dcimEvent);
      const nodeDetails = {
        structural_floor: {
          title: '楼板承重与液冷机柜结构加固',
          subtitle: '普通办公楼 200–300 kg/m² vs 传统机房 800–1,000 kg/m² vs 液冷 AI 机房 1,200–2,000+ kg/m²',
          eli5: '一台满配液冷 GB300 NVL72 重达 1.36 吨（约一辆紧凑型轿车），却只压在 0.64 m² 的地面上，局部压强高达 2,125 kg/m²！不浇筑加固承重板和钢梁底座，楼板会直接开裂坍塌！'
        },
        ashrae_env: {
          title: 'ASHRAE TC 9.9 温湿度标准与微正压防尘',
          subtitle: '风冷进风 18–27°C / ≤60% RH · 液冷供水 W17–W45 · 严防结露露点红线 · +15–30 Pa 微正压',
          eli5: '液冷供水温度必须永远高于机房空气“露点”（如 24°C/50%RH 露点约 12.9°C），否则冷板和快插接头会像冰可乐瓶一样“出汗结露”导致短路；同时机房微正压 (+15–30 Pa) 让空气只出不进，灰尘根本吹不进来！'
        },
        fire_nfpa2001: {
          title: 'NFPA 2001 洁净气体消防与 VESDA 极早期烟感',
          subtitle: '严禁对带电机柜喷水！IG-541 (GWP=0) / FK-5-1-12 (GWP≈1) + 30s 撤离联动切电',
          eli5: '机房着火绝对不能开水喷淋——水会让百万美元级高压 GPU 瞬间连环短路！天花板 VESDA 像“猎犬”一样吸气采样，极早期发现微米烟雾 → 鸣警 30 秒撤离 → 联动切电关风阀 → 喷放零导电残留的惰性气体把氧气降到 12% 瞬间窒息灭火！'
        },
        leak_detection: {
          title: '液冷漏液感应绳与 CDU 闭阀联动',
          subtitle: '地板液冷管廊定位式漏液绳 → 秒级坐标告警 → 关闭支路隔离阀 + 节点优雅驱逐',
          eli5: '在每一排液冷管廊和机柜底座铺一圈“电子神经绳”，哪怕 UQD 快插接头滴下几滴冷却液，DCIM 立刻锁定厘米级位置，自动锁死该路 CDU 阀门并通知 K8s 迁移算力任务！'
        },
        pue_wue_meter: {
          title: 'PUE & WUE（水电双效）实时建模与冷源权衡',
          subtitle: 'PUE = 机房总能耗 / IT 能耗 · WUE = 年耗水量 (L) / 年 IT 电耗 (kWh)',
          eli5: 'PUE 越接近 1.0 越省电，但别忘了看 WUE（耗水率）！蒸发冷却塔虽然能压低夏季 PUE，却像巨型加湿器一样狂烧淡水；采用 ASHRAE W32–W45 温水液冷 + 闭环干冷器，几乎实现“零现场蒸发耗水”！'
        }
      };
      const cur = nodeDetails[selectedId] || nodeDetails.structural_floor;

      return {
        badges: ['MODE 7 · DCIM 动环承重消防', m.eventInfo.tag, `PUE ${m.pue.toFixed(2)}`],
        title: cur.title,
        subtitle: cur.subtitle,
        eli5: cur.eli5,
        kpis: [
          { k: '园区总供电 (IT + 设施损耗)', v: `${m.totalMw.toFixed(1)} MW`, s: `${m.itMw} MW IT + ${m.overheadMw.toFixed(1)} MW 制冷配电`, color: '#38bdf8' },
          { k: '年设施额外电耗 (Overhead)', v: `${m.annualOverheadGwh.toFixed(0)} GWh`, s: `年总用电 ${m.annualTotalGwh.toFixed(0)} GWh (PUE ${m.pue.toFixed(2)})`, color: m.isWarmDlc ? '#10b981' : '#f59e0b' },
          { k: 'GB300 单柜重 / 局部荷载', v: `${m.rackWeightKg.toLocaleString()} kg`, s: `3,000 lbs · ~${m.localLoadKgM2.toFixed(0)} kg/m² (${m.localLoadKnM2.toFixed(1)}–24 kN/m²)`, color: '#a855f7' },
          { k: '洁净气体 GWP / 露点红线', v: 'GWP = 0', s: `IG-541 | 室内露点 ${m.dewPointC.toFixed(1)}°C (安全裕量充足)`, color: '#f97316' }
        ],
        formula: `<b>PUE & WUE 实时计算 (${m.itMw} MW IT)：</b><br/>PUE = Total Facility / IT Power = ${m.totalMw.toFixed(2)} MW / ${m.itMw} MW = <b>${m.pue.toFixed(2)}</b> (DLC 目标 1.08–1.20)<br/>年总电耗 = ${m.totalMw.toFixed(2)} MW × 8,760 h = <b>${m.annualTotalGwh.toFixed(1)} GWh/年</b>（其中非 IT 损耗 <b>${m.annualOverheadGwh.toFixed(1)} GWh/年</b>）<br/>WUE = Annual Water (L) / IT Energy (kWh) → 当前工况：<b>${m.wueProfile}</b><br/><b>楼板局部静荷载：</b> 1,360 kg / 0.64 m² = <b>2,125 kg/m² (≈ 20.8–24 kN/m²)</b>`,
        deepPoints: [
          '<b>楼板承重与运搬坑点：</b>普通办公楼仅 200–300 kg/m²，传统机房 800–1,000 kg/m²；满配液冷 AI 机柜（如 GB300 NVL72 单柜 ~1,360 kg / 3,000 lbs）必须建在 1,200–2,000+ kg/m² (12–24 kN/m²) 承重板或现浇底层，且货梯、装卸坡道与高架地板均需加装钢梁散力底座！',
          '<b>ASHRAE TC 9.9 温湿度与结露红线：</b>风冷推荐进风 18–27°C、RH ≤ 60%；液冷按供水温度分 W17/W27/W32/W40/W45/W+ 六档，二次侧供水温度必须严守高于露点温度红线，并保持 +15–30 Pa 微正压隔绝室外粉尘。',
          '<b>NFPA 2001 洁净气体选型真相：</b>IG-541（52% N₂ / 40% Ar / 8% CO₂）零 GWP/ODP 且非 PFAS，需大钢瓶间与泄压阀；FK-5-1-12 全氟己酮 GWP ≈ 1（诚实注明：3M 已于 2025 年底停产 Novec 1230 品牌，但通用 FK-5-1-12 仍为主流洁净剂）；传统 HFC-227ea (FM-200) 因 GWP ≈ 3,220 正加速淘汰。',
          '<b>拖动底部“展开”滑块：</b>可将架空地板向下剖切并抬升顶部 VESDA 管网，清晰观察地下钢梁承重网格与顶置洁净气体喷嘴布局！'
        ]
      };
    }
  };

  // --------------------------------------------------------------------------
  // MODE 8: Heterogeneous AI Cluster Co-Scheduling, Unified Fabric & Cross-Island PD
  // --------------------------------------------------------------------------
  const modeHeteroCluster = {
    id: 'hetero_cluster',
    label: '⑧ 异构智算集群混部与组网',
    camera: [0.4, 10.6, 17.8],
    target: [0, 2.2, 0.2],
    controls: [
      {
        key: 'heteroMode',
        type: 'select',
        label: '异构集群跨岛协作与调度模式',
        options: [
          { value: 'unified_route', label: '统一网关按 SLO/合规智能分流' },
          { value: 'cross_pd', label: '跨岛异构 PD 分离 + 共享 KV 池' },
          { value: 'tidal_pool', label: '异构池化潮汐调度' }
        ]
      }
    ],
    nodes: [
      {
        id: 'zone_nvidia',
        name: 'Zone A · NVIDIA Blackwell / Rubin 岛',
        short: 'IB NDR/XDR 400G/800G + NVLink 5/6 · 旗舰训练 & VIP 长文 Prefill',
        color: '#76b900',
        camera: [-10.2, 6.4, 11.4],
        target: [-5.6, 2.0, -1.6]
      },
      {
        id: 'zone_ascend',
        name: 'Zone B · 华为昇腾 950DT / Atlas 950 岛',
        short: '灵衢 UB 2.0 + 400G UBoE/RoCE · 国产合规训推 & 高性价比 Decode',
        color: '#ef4444',
        camera: [0.0, 6.8, 12.6],
        target: [0.0, 2.0, -2.2]
      },
      {
        id: 'zone_amd_pcie',
        name: 'Zone C · AMD Helios MI455X / PCIe RTX 6000D 岛',
        short: 'UALink/PCIe5 + RoCEv2 · 31 TB HBM4/柜超大显存池 & Batch 推理',
        color: '#f59e0b',
        camera: [10.2, 6.4, 11.4],
        target: [5.6, 2.0, -1.6]
      },
      {
        id: 'unified_eth_spine',
        name: 'L3/Gateway 统一以太汇聚核心',
        short: 'RoCEv2 / Ultra Ethernet Spine · 打破三岛协议孤岛',
        color: '#38bdf8',
        camera: [0.2, 8.2, 9.6],
        target: [0.0, 4.4, 0.8]
      },
      {
        id: 'shared_kv_storage',
        name: '跨岛共享 KV 池 & 统一高速存储',
        short: 'Mooncake Store / LMCache L4 + 3FS/Lustre + NIXL RDMA',
        color: '#a855f7',
        camera: [5.8, 5.2, 11.6],
        target: [2.6, 1.5, 3.6]
      },
      {
        id: 'unified_control_plane',
        name: '统一编排层 (K8s + Kueue/Volcano/HAMi + Dynamo)',
        short: 'AI Gateway 分流 · 跨岛 PD 分离 · 昼夜潮汐混部 · DCGM/npu-exporter',
        color: '#10b981',
        camera: [-5.8, 5.4, 11.6],
        target: [-2.6, 1.8, 3.8]
      }
    ],

    build(ctx) {
      const { rootGroup, params, addLabel, registerPickable } = ctx;
      const hMode = params.heteroMode || 'unified_route';
      const ms = ctx.modeState;

      ms.pulses = [];
      ms.explodeParts = [];
      ms.islandBars = { nvidia: [], ascend: [], amd: [] };
      ms.hMode = hMode;
      ms.tidalRing = null;

      // ---- Base Data Center Hall Platform ----
      const hallDeck = createBeveledBox(18.8, 0.28, 12.2, 0.08, 0.02, mats.anodizedObsidian);
      hallDeck.position.set(0, 0.14, 0.4);
      rootGroup.add(hallDeck);

      const hallGrid = new THREE.GridHelper(18.2, 24, 0x223d60, 0x122238);
      hallGrid.position.set(0, 0.29, 0.4);
      hallGrid.scale.set(1, 1, 11.8 / 18.2);
      rootGroup.add(hallGrid);

      // Helper to build a 3-rack Hardware Island with its own Scale-Up backplane + Leaf Switch
      function buildIsland(cfg) {
        const grp = new THREE.Group();
        const padMat = makeMetalMat(cfg.padColor, { metalness: 0.45, roughness: 0.42 });
        const pad = createBeveledBox(4.8, 0.12, 4.4, 0.06, 0.012, padMat);
        pad.position.set(0, 0.34, 0);
        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(4.86, 0.04, 4.46),
          makeGlowMat(cfg.accentHex, 0.95)
        );
        rim.position.set(0, 0.41, 0);
        grp.add(pad, rim);

        const bars = [];
        [-1.42, 0, 1.42].forEach((rx) => {
          const rk = buildCompactAiRack(mats, {
            width: 1.08,
            height: 3.40,
            depth: 1.38,
            accentHex: cfg.accentHex,
            hasLiquid: cfg.hasLiquid,
            bladeCount: 6
          });
          rk.group.position.set(rx, 0.40, -0.35);
          grp.add(rk.group);
          bars.push(...rk.utilBars);
        });

        // Native Scale-Up Copper/Optical Interconnect Bus bar behind racks
        const scaleUpBar = createSmoothPipe(
          [[-1.65, 2.25, -1.22], [0, 2.25, -1.32], [1.65, 2.25, -1.22]],
          0.075,
          makeGlowMat(cfg.scaleUpHex, 0.95)
        );
        grp.add(scaleUpBar.mesh);
        ms.pulses.push(...addAnimatedPulses(grp, scaleUpBar.curve, 4, 0.065, cfg.scaleUpHex, 0.42));

        // Island Leaf / Border Gateway Switch sitting at front of island pod
        const leaf = createBeveledBox(3.4, 0.42, 0.85, 0.03, 0.008, mats.brushedDarkMetal);
        leaf.position.set(0, 0.62, 1.45);
        const cages = createOSFPCageRow(8, 0.32, mats, cfg.accentHex);
        cages.position.set(0, 0.64, 1.88);
        grp.add(leaf, cages);

        // Island Telemetry Banner Screen
        const banner = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 0.92, 0.06),
          createConsoleScreenMaterial(cfg.title, cfg.screenLines, cfg.accentCss)
        );
        banner.position.set(0, 4.38, -0.35);
        grp.add(banner);

        grp.position.set(cfg.x, 0, cfg.z);
        return { grp, bars };
      }

      // ---- 1. Zone A: NVIDIA Blackwell / Rubin Island (West) ----
      const zoneA = buildIsland({
        x: -6.0,
        z: -1.8,
        padColor: 0x132418,
        accentHex: 0x76b900,
        scaleUpHex: 0xd8b454,
        accentCss: '#76b900',
        hasLiquid: true,
        title: 'ZONE A · NVIDIA BLACKWELL / RUBIN',
        screenLines: [
          { text: 'SCALE-UP : NVLink 5 / 6 (Copper)', color: '#a3e635' },
          { text: 'SCALE-OUT: IB NDR 400G / XDR 800G', color: '#38bdf8' },
          { text: 'ROLE     : FLAGSHIP TRAIN / VIP PREFILL', color: '#e2e8f0' },
          { text: hMode === 'cross_pd' ? 'ACTIVE   : PREFILL ENGINE → NIXL KV OUT' : 'STACK    : CUDA · NCCL · DYNAMO · vLLM', color: '#fbbf24' }
        ]
      });
      ms.islandBars.nvidia = zoneA.bars;
      ms.explodeParts.push({ obj: zoneA.grp, axis: 'x', base: -6.0, delta: -1.15 });
      registerPickable(zoneA.grp, 'zone_nvidia');
      rootGroup.add(zoneA.grp);

      // ---- 2. Zone B: Huawei Ascend 950DT / Atlas 950 Island (Center-North) ----
      const zoneB = buildIsland({
        x: 0.0,
        z: -2.4,
        padColor: 0x2a1419,
        accentHex: 0xef4444,
        scaleUpHex: 0xf97316,
        accentCss: '#ef4444',
        hasLiquid: true,
        title: 'ZONE B · 华为昇腾 950DT / ATLAS 950',
        screenLines: [
          { text: 'SCALE-UP : 灵衢 UB 2.0 (All-Optical)', color: '#fb7185' },
          { text: 'SCALE-OUT: 400G UBoE / RoCEv2', color: '#fdba74' },
          { text: 'MEM/CORE : 144GB HiZQ 2.0 · DaVinci v3', color: '#e2e8f0' },
          { text: hMode === 'cross_pd' ? 'ACTIVE   : DECODE POOL ← KV RDMA IN' : 'STACK    : CANN · HCCL · MindIE / vLLM', color: '#fbbf24' }
        ]
      });
      ms.islandBars.ascend = zoneB.bars;
      ms.explodeParts.push({ obj: zoneB.grp, axis: 'z', base: -2.4, delta: -1.05 });
      registerPickable(zoneB.grp, 'zone_ascend');
      rootGroup.add(zoneB.grp);

      // ---- 3. Zone C: AMD Helios MI455X / PCIe RTX 6000D Island (East) ----
      const zoneC = buildIsland({
        x: 6.0,
        z: -1.8,
        padColor: 0x251d11,
        accentHex: 0xf59e0b,
        scaleUpHex: 0x38bdf8,
        accentCss: '#f59e0b',
        hasLiquid: true,
        title: 'ZONE C · AMD HELIOS MI455X / RTX 6000D',
        screenLines: [
          { text: 'SCALE-UP : UALink / PCIe Gen5', color: '#fcd34d' },
          { text: 'SCALE-OUT: RoCEv2 400G/800G Ethernet', color: '#38bdf8' },
          { text: 'CAPACITY : 31 TB HBM4 / RACK POOL', color: '#e2e8f0' },
          { text: hMode === 'cross_pd' ? 'ACTIVE   : LONG-CTX DECODE ← SHARED KV' : 'ROLE     : ULTRA HBM + LOW-COST BATCH', color: '#a7f3d0' }
        ]
      });
      ms.islandBars.amd = zoneC.bars;
      ms.explodeParts.push({ obj: zoneC.grp, axis: 'x', base: 6.0, delta: 1.15 });
      registerPickable(zoneC.grp, 'zone_amd_pcie');
      rootGroup.add(zoneC.grp);

      // ---- 4. L3 / Gateway Unified Ethernet Aggregation Core (RoCEv2 / Ultra Ethernet Spine) ----
      const spineGrp = new THREE.Group();
      const spineY = 4.65;

      // Overhead unified spine bridge truss spanning across all 3 islands
      const bridgeBeam = createBeveledBox(13.6, 0.24, 1.35, 0.04, 0.01, mats.anodizedObsidian);
      bridgeBeam.position.set(0, spineY, 1.05);
      spineGrp.add(bridgeBeam);

      // 3x Redundant Ultra Ethernet / RoCEv2 Spine Switches on the bridge
      [-3.4, 0, 3.4].forEach((sx) => {
        const sw = createBeveledBox(2.4, 0.56, 1.18, 0.03, 0.008, makeMetalMat(0x0369a1, { metalness: 0.72, roughness: 0.26 }));
        sw.position.set(sx, spineY + 0.40, 1.05);
        const ports = createOSFPCageRow(8, 0.24, mats, 0x38bdf8);
        ports.position.set(sx, spineY + 0.42, 1.66);
        spineGrp.add(sw, ports);
      });

      // Uplink trunks from each island's Border Leaf up to Unified Ethernet Spine
      const upA = createSmoothPipe([[-6.0, 0.86, -0.35], [-5.2, 2.8, 0.45], [-3.4, spineY + 0.15, 1.05]], 0.068, makeGlowMat(0x76b900, 0.85));
      const upB = createSmoothPipe([[0.0, 0.86, -0.95], [0.0, 2.8, 0.15], [0.0, spineY + 0.15, 1.05]], 0.068, makeGlowMat(0xef4444, 0.85));
      const upC = createSmoothPipe([[6.0, 0.86, -0.35], [5.2, 2.8, 0.45], [3.4, spineY + 0.15, 1.05]], 0.068, makeGlowMat(0xf59e0b, 0.85));
      spineGrp.add(upA.mesh, upB.mesh, upC.mesh);

      // Horizontal Spine East-West Cross-Island Fabric Bus
      const spineBus = createSmoothPipe([[-3.4, spineY + 0.40, 1.05], [0, spineY + 0.40, 1.05], [3.4, spineY + 0.40, 1.05]], 0.085, makeGlowMat(0x38bdf8, 1.1));
      spineGrp.add(spineBus.mesh);

      ms.explodeParts.push({ obj: spineGrp, axis: 'y', base: 0, delta: 1.35 });
      registerPickable(spineGrp, 'unified_eth_spine');
      rootGroup.add(spineGrp);

      // ---- 5. Front-Right: Shared KV Cache Pool (Mooncake Store / LMCache L4) & Unified Storage (3FS / Lustre) ----
      const kvGrp = new THREE.Group();

      const kvRack = createBeveledBox(3.6, 2.05, 1.85, 0.05, 0.012, mats.purpleAccent);
      kvRack.position.set(3.4, 1.32, 3.85);
      kvGrp.add(kvRack);

      // L2 DRAM + L3 NVMe GDS + L4 Remote 3FS / Mooncake Store tier glow stripes
      [
        { y: 1.88, color: 0x38bdf8 },
        { y: 1.42, color: 0xa855f7 },
        { y: 0.96, color: 0x10b981 }
      ].forEach((tier) => {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 0.06), makeGlowMat(tier.color, 1.15));
        strip.position.set(3.4, tier.y, 4.79);
        kvGrp.add(strip);
      });

      const kvScreen = new THREE.Mesh(
        new THREE.BoxGeometry(3.3, 1.15, 0.06),
        createConsoleScreenMaterial(
          'SHARED KV POOL & 3FS / LUSTRE',
          [
            { text: 'L4 KV  : Mooncake Store / LMCache L4', color: '#c084fc' },
            { text: 'XFER   : NIXL (UCX RoCE 1-3ms / IB <1ms)', color: '#38bdf8' },
            { text: 'STORAGE: DeepSeek 3FS / Lustre NVMe-oF', color: '#10b981' },
            { text: 'ROLE   : ZERO SILO WEIGHTS + KV REUSE', color: '#e2e8f0' }
          ],
          '#a855f7'
        )
      );
      kvScreen.position.set(3.4, 2.98, 3.85);
      kvGrp.add(kvScreen);

      // High-bandwidth RDMA trunk between Unified Spine and Shared KV/3FS Storage
      const kvLink = createSmoothPipe([[3.4, spineY + 0.15, 1.05], [3.4, 3.1, 2.45], [3.4, 2.35, 3.85]], 0.072, makeGlowMat(0xa855f7, 1.0));
      kvGrp.add(kvLink.mesh);

      registerPickable(kvGrp, 'shared_kv_storage');
      rootGroup.add(kvGrp);

      // ---- 6. Front-Left: Unified Control Plane & AI Gateway (K8s + Kueue/Volcano/HAMi + Dynamo/Conductor) ----
      const ctrlGrp = new THREE.Group();

      const ctrlRack = createBeveledBox(3.8, 2.05, 1.85, 0.05, 0.012, mats.anodizedObsidian);
      ctrlRack.position.set(-3.4, 1.32, 3.85);
      const ctrlTrim = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 0.06), makeGlowMat(0x10b981, 1.25));
      ctrlTrim.position.set(-3.4, 2.18, 4.79);
      ctrlGrp.add(ctrlRack, ctrlTrim);

      const modeHeadline =
        hMode === 'unified_route'
          ? 'MODE: SMART SLO / COMPLIANCE ROUTE'
          : hMode === 'cross_pd'
            ? 'MODE: CROSS-ISLAND PD + NIXL KV'
            : 'MODE: DAY/NIGHT TIDAL CO-SCHEDULING';

      const ctrlScreen = new THREE.Mesh(
        new THREE.BoxGeometry(3.55, 1.35, 0.06),
        createConsoleScreenMaterial(
          'UNIFIED AI ORCHESTRATION & GATEWAY',
          [
            { text: modeHeadline, color: '#10b981' },
            { text: 'INGRESS: Envoy AI GW / GIE (KV-Aware)', color: '#38bdf8' },
            { text: 'SCHED  : K8s + Kueue + Volcano + HAMi', color: '#fbbf24' },
            { text: 'SERVING: NVIDIA Dynamo / Mooncake', color: '#c084fc' },
            { text: 'OBS    : DCGM + npu-exporter + OTel', color: '#e2e8f0' }
          ],
          '#10b981'
        )
      );
      ctrlScreen.position.set(-3.4, 3.08, 3.85);
      ctrlGrp.add(ctrlScreen);

      // Control plane uplink into Unified Spine
      const ctrlLink = createSmoothPipe([[-3.4, 2.35, 3.85], [-3.4, 3.1, 2.45], [-3.4, spineY + 0.15, 1.05]], 0.072, makeGlowMat(0x10b981, 0.95));
      ctrlGrp.add(ctrlLink.mesh);

      // Tidal ring indicator for tidal_pool mode
      if (hMode === 'tidal_pool') {
        const ringMat = makeGlowMat(0x38bdf8, 1.2);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.06, 12, 28), ringMat);
        ring.position.set(0, 2.55, 3.85);
        ctrlGrp.add(ring);
        ms.tidalRing = { mesh: ring, mat: ringMat };
      }

      registerPickable(ctrlGrp, 'unified_control_plane');
      rootGroup.add(ctrlGrp);

      // ---- 7. Mode-Specific Animated Data/KV/Scheduling Packet Flows ----
      const flowGrp = new THREE.Group();

      if (hMode === 'unified_route') {
        // AI Gateway -> Unified Spine -> Smart split by SLO / Compliance / Cost into all 3 islands!
        const routeA = createSmoothPipe([[-3.4, 2.35, 3.85], [-3.4, spineY + 0.25, 1.05], [-6.0, 2.2, -0.35]], 0.036, makeGlowMat(0x76b900, 0.9, 0.55));
        const routeB = createSmoothPipe([[-3.4, 2.35, 3.85], [0.0, spineY + 0.35, 1.05], [0.0, 2.2, -0.95]], 0.036, makeGlowMat(0xef4444, 0.9, 0.55));
        const routeC = createSmoothPipe([[-3.4, 2.35, 3.85], [3.4, spineY + 0.35, 1.05], [6.0, 2.2, -0.35]], 0.036, makeGlowMat(0xf59e0b, 0.9, 0.55));
        flowGrp.add(routeA.mesh, routeB.mesh, routeC.mesh);

        ms.pulses.push(...addAnimatedPulses(flowGrp, routeA.curve, 5, 0.085, 0xa3e635, 0.34, 0.0));
        ms.pulses.push(...addAnimatedPulses(flowGrp, routeB.curve, 5, 0.085, 0xfb7185, 0.31, 0.33));
        ms.pulses.push(...addAnimatedPulses(flowGrp, routeC.curve, 5, 0.085, 0xfcd34d, 0.28, 0.66));
        ms.pulses.push(...addAnimatedPulses(flowGrp, kvLink.curve, 4, 0.07, 0xc084fc, 0.24));
      } else if (hMode === 'cross_pd') {
        // Cross-Island Disaggregated Prefill (Zone A) -> NIXL / Mooncake Store -> Decode (Zone B & Zone C)!
        const pIn = createSmoothPipe([[-3.4, 2.35, 3.85], [-4.8, 3.6, 1.4], [-6.0, 2.1, -0.35]], 0.044, makeGlowMat(0x10b981, 0.95, 0.65));
        const kvToB = createSmoothPipe([[-6.0, 2.4, -0.35], [-3.0, spineY + 0.55, 1.05], [0.0, spineY + 0.55, 1.05], [0.0, 2.2, -0.95]], 0.052, makeGlowMat(0xc084fc, 1.2, 0.78));
        const kvToC = createSmoothPipe([[-6.0, 2.4, -0.35], [0.0, spineY + 0.68, 1.05], [3.4, 2.55, 3.85], [6.0, 2.2, -0.35]], 0.052, makeGlowMat(0x38bdf8, 1.2, 0.78));
        flowGrp.add(pIn.mesh, kvToB.mesh, kvToC.mesh);

        ms.pulses.push(...addAnimatedPulses(flowGrp, pIn.curve, 5, 0.09, 0x34d399, 0.40));
        ms.pulses.push(...addAnimatedPulses(flowGrp, kvToB.curve, 7, 0.095, 0xd8b4fe, 0.36, 0.15));
        ms.pulses.push(...addAnimatedPulses(flowGrp, kvToC.curve, 7, 0.095, 0x38bdf8, 0.32, 0.50));
      } else {
        // Tidal Day/Night Co-Scheduling: bidirectional pooling between Control Plane, 3 Islands, and 3FS Checkpoint Storage!
        ms.pulses.push(...addAnimatedPulses(flowGrp, upA.curve, 5, 0.085, 0x38bdf8, 0.36));
        ms.pulses.push(...addAnimatedPulses(flowGrp, upB.curve, 5, 0.085, 0xfb7185, 0.36, 0.33));
        ms.pulses.push(...addAnimatedPulses(flowGrp, upC.curve, 5, 0.085, 0xfcd34d, 0.36, 0.66));
        ms.pulses.push(...addAnimatedPulses(flowGrp, spineBus.curve, 6, 0.085, 0xa855f7, 0.30));
        ms.pulses.push(...addAnimatedPulses(flowGrp, kvLink.curve, 6, 0.085, 0x10b981, 0.32));
        ms.pulses.push(...addAnimatedPulses(flowGrp, ctrlLink.curve, 5, 0.085, 0x34d399, 0.32));
      }

      rootGroup.add(flowGrp);

      // ---- 3D Callout Labels ----
      addLabel([-6.0, 5.15, -1.8], hMode === 'cross_pd' ? '🟢 Zone A · NVIDIA (Prefill 引擎 → 产 KV)' : '🟢 Zone A · NVIDIA Blackwell/Rubin (IB + NVLink)', '#a3e635');
      addLabel([0.0, 5.15, -2.4], hMode === 'cross_pd' ? '🔴 Zone B · 昇腾 950DT (Decode 接收 KV)' : '🔴 Zone B · 华为昇腾 950DT / Atlas 950 (灵衢 UB 2.0)', '#fb7185');
      addLabel([6.0, 5.15, -1.8], hMode === 'cross_pd' ? '🟠 Zone C · Helios 31TB HBM4 (长文 Decode 池)' : '🟠 Zone C · AMD Helios MI455X / PCIe (31TB HBM4/柜)', '#fcd34d');
      addLabel([0.0, spineY + 1.15, 1.05], '🌐 L3/Gateway 统一以太核心 (RoCEv2 / Ultra Ethernet Spine)', '#38bdf8');
      addLabel([3.4, 3.85, 3.85], '🧠 Mooncake Store / LMCache L4 + 3FS 统一存储', '#c084fc');
      addLabel([-3.4, 4.02, 3.85], '🎛️ K8s + Kueue / Volcano / HAMi + Dynamo / Conductor', '#34d399');

      const telMap = {
        unified_route: 'HETERO CLUSTER · 3 HARDWARE ISLANDS · UNIFIED AI GATEWAY (SLO / COMPLIANCE / COST ROUTING)',
        cross_pd: 'HETERO CROSS-ISLAND PD · ZONE A PREFILL → NIXL / MOONCAKE KV RDMA → ZONE B & C DECODE',
        tidal_pool: 'HETERO TIDAL SCHEDULING · KUEUE + VOLCANO + HAMi · DAY ONLINE INFERENCE ⇄ NIGHT OFFLINE RL/TRAIN'
      };
      ctx.setTelemetry(telMap[hMode] || telMap.unified_route);
    },

    update(ctx, t, dt) {
      const ms = ctx.modeState;
      const ex = ctx.explode || 0;

      if (ms.explodeParts) {
        for (const p of ms.explodeParts) {
          p.obj.position[p.axis] = p.base + p.delta * ex;
        }
      }

      // Live rack utilization LED pulsing (and day/night tidal sweep in tidal_pool mode)
      if (ms.hMode === 'tidal_pool') {
        const wave = 0.5 + 0.5 * Math.sin(t * 0.75); // 1 = Daytime Online Inference, 0 = Nighttime Offline RL/Train
        if (ms.tidalRing) {
          ms.tidalRing.mesh.rotation.z += dt * 1.1;
          ms.tidalRing.mesh.rotation.y = Math.sin(t * 0.75) * 0.6;
          ms.tidalRing.mat.color.setHex(wave > 0.5 ? 0xfbbf24 : 0x6366f1);
          ms.tidalRing.mat.emissive.setHex(wave > 0.5 ? 0xf59e0b : 0x6366f1);
        }
        const dayColor = new THREE.Color(0x10b981);
        const nightColor = new THREE.Color(0xa855f7);
        const blend = nightColor.clone().lerp(dayColor, wave);
        Object.values(ms.islandBars).forEach((arr) => {
          arr.forEach((b) => {
            b.mat.color.copy(blend);
            b.mat.emissive.copy(blend);
            b.mat.emissiveIntensity = 0.65 + 0.75 * Math.abs(Math.sin(t * 2.2 + b.idx * 0.5));
          });
        });
      } else {
        Object.values(ms.islandBars).forEach((arr) => {
          arr.forEach((b) => {
            b.mat.emissiveIntensity = 0.65 + 0.65 * Math.abs(Math.sin(t * 2.5 + b.idx * 0.6));
          });
        });
      }

      updatePulses(ms.pulses, t);
    },

    getInspector(params, selectedId) {
      const hMode = params.heteroMode || 'unified_route';

      const nodeDetails = {
        zone_nvidia: {
          title: 'Zone A · NVIDIA Blackwell / Rubin 算力岛',
          subtitle: 'IB NDR/XDR 400G/800G + NVLink 5/6 · 旗舰万亿训练 & 超低延迟长文 Prefill / VIP 推理',
          eli5: '算力工厂里的“F1 超跑车队”：单卡 FP4/FP8 算力与 NVLink 机内全互联带宽登顶，专啃最吃算力的万亿参数预训练、超长 Prompt 首字 Prefill 以及严格 TTFT SLO 的 VIP 请求！'
        },
        zone_ascend: {
          title: 'Zone B · 华为昇腾 950DT / Atlas 950 算力岛',
          subtitle: '灵衢 UnifiedBus (UB 2.0) + 400G UBoE/RoCE · 国产政企合规训推 & 高性价比 Decode 池',
          eli5: '全栈自主可控的“超节点高速纵队”：昇腾 950DT（144 GB HiZQ 2.0 @ 4.0 TB/s，达芬奇 v3 SIMD+SIMT 双编程模型）配开源 CANN 与灵衢全光互连，稳稳承接国产政企合规专线及高并发 Decode！'
        },
        zone_amd_pcie: {
          title: 'Zone C · AMD Helios MI455X / PCIe RTX 6000D 算力岛',
          subtitle: 'UALink / PCIe Gen5 + RoCEv2 · 单柜 31 TB HBM4 超大显存池 & 极致成本 Batch 推理',
          eli5: '“巨型货轮与经济型快车”组合：AMD Helios 单柜高达 31 TB HBM4 轻松装下超长上下文 KV Cache，搭配 PCIe RTX 6000D 专吃对首字不敏感的大 Batch 离线推理，把单 Token 成本打到谷底！'
        },
        unified_eth_spine: {
          title: 'L3/Gateway 统一以太汇聚核心 (RoCEv2 / Ultra Ethernet Spine)',
          subtitle: '“岛内专属超高速 Scale-Up，跨岛统一标准以太 Scale-Out”',
          eli5: 'NVIDIA 用 NVLink/IB、昇腾用灵衢 UB、AMD 用 UALink——千万别硬逼它们在底层接同一根铜缆！而是在机房 L3 汇聚层建统一 RoCEv2 / Ultra Ethernet 核心，瞬间把三座硬件岛打通成同一张共享大网！'
        },
        shared_kv_storage: {
          title: '跨岛共享 KV 缓存池 & 统一高速存储',
          subtitle: 'Mooncake Store / LMCache L4 + DeepSeek 3FS / Lustre + NIXL / Mooncake Transfer Engine',
          eli5: '三座算力岛共享同一套“公共记忆库”：模型权重与 Checkpoint 存在统一 3FS/Lustre 存储中，历史对话 KV Cache 存在 Mooncake Store / LMCache L4，Zone A 算完 Prefill 后通过 NIXL/RDMA 毫秒级传给 Zone B/C 继续 Decode！'
        },
        unified_control_plane: {
          title: '统一编排调度层 (K8s + Kueue / Volcano / HAMi + Dynamo / Conductor)',
          subtitle: 'AI Gateway 智能分流 · 异构 vGPU/vNPU 切分 · 昼夜潮汐混部 · 统一可观测性',
          eli5: '全厂的“统一交通塔台”：Envoy AI Gateway 按模型、SLO 与合规标签分流，Kueue 管租户配额借用，Volcano 管分布式 Gang 调度，HAMi 给异构卡做精细显存切片，白天保在线推理、夜间自动把闲置卡拉去跑离线 RL/训练！'
        }
      };
      const cur = nodeDetails[selectedId] || nodeDetails.zone_nvidia;

      const modeBadge =
        hMode === 'unified_route'
          ? '统一网关智能分流'
          : hMode === 'cross_pd'
            ? '跨岛异构 PD 分离'
            : '昼夜潮汐混部调度';

      const formulaByMode = {
        unified_route:
          '<b>统一 AI Gateway 分流策略 (Envoy AI Gateway / GIE)：</b><br/>• <b>VIP 低延迟 / 长文 Prefill</b> → 路由至 <b>Zone A (Blackwell/Rubin)</b><br/>• <b>国产政企合规专线标签</b> → 强制路由至 <b>Zone B (昇腾 950DT / MindIE)</b><br/>• <b>低成本 Batch / 超大 KV 上下文</b> → 路由至 <b>Zone C (Helios 31 TB HBM4 / PCIe)</b>',
        cross_pd:
          '<b>跨岛异构 PD 分离数据通路：</b><br/><code>Prompt → Zone A (Prefill) → NIXL / Mooncake Transfer Engine (RoCEv2 via UCX 1–3 ms) → Mooncake Store / LMCache L4 → Zone B / C (Decode)</code><br/><b>价值：</b>计算密集型 Prefill 吃满 Zone A 峰值算力，显存带宽/容量密集型 Decode 交由高性价比与大显存的 Zone B/C 承接！',
        tidal_pool:
          '<b>昼夜潮汐混部闭环 (Kueue + Volcano + HAMi)：</b><br/>• <b>日间流量波峰：</b>优先保障在线推理 TTFT / TPOT SLO，HAMi 细粒度切分小模型推理副本<br/>• <b>夜间流量波谷：</b>自动排空闲置推理节点 → Gang 调度拉起离线 RL (GRPO/PPO) / 合成数据 / 微调 → 晨峰到达时基于 3FS Checkpoint 秒级抢占回收！'
      };

      return {
        badges: ['MODE 8 · 异构智算混部', modeBadge, '3 ISLANDS · 1 FABRIC'],
        title: cur.title,
        subtitle: cur.subtitle,
        eli5: cur.eli5,
        kpis: [
          { k: '岛内 Scale-Up 异构协议', v: '3 种原生域', s: 'NVLink 5/6 · 灵衢 UB 2.0 · UALink/PCIe5', color: '#76b900' },
          { k: '跨岛 L3 统一互联核心', v: 'RoCEv2 / UEC', s: '打通 3FS/Lustre 存储与共享 KV 池', color: '#38bdf8' },
          { k: 'NIXL 跨节点 KV 传输延迟', v: '1–3 ms', s: 'RoCE via UCX (IB NDR 400G < 1 ms)', color: '#a855f7' },
          { k: '统一编排与可观测底座', v: 'K8s + OTel', s: 'Kueue/Volcano/HAMi + DCGM/npu-exporter', color: '#10b981' }
        ],
        formula: formulaByMode[hMode] || formulaByMode.unified_route,
        deepPoints: [
          '<b>异构组网铁律（不强求底层大一统）：</b>单岛内部保留原厂最强 Scale-Up 域（NVIDIA NVLink/IB、昇腾灵衢 UB 2.0、AMD UALink），在 L3 汇聚层通过标准 RoCEv2 / Ultra Ethernet Spine 打通 API 网关、3FS/Lustre 存储和共享 KV 池，彻底消灭硬件孤岛！',
          '<b>云原生分层调度蓝图：</b>上游 <b>Kueue</b> 负责多租户配额队列与借用抢占，中游 <b>Volcano / NVIDIA KAI Scheduler</b> 负责分布式 Gang 调度与 NVLink/HCCS 拓扑感知，底层 <b>HAMi</b> 实现 NVIDIA GPU 与华为昇腾 NPU 的跨厂商 vGPU/vNPU 算力与显存细粒度切分。',
          '<b>跨岛共享 KV 与统一推理引擎：</b>通过 <b>NVIDIA Dynamo / Mooncake Conductor</b> 配合 <b>NIXL / Mooncake Transfer Engine</b> 及 <b>LMCache L4</b>，实现前缀感知路由与跨岛异构 PD 分离，兼顾高吞吐与低 TCO。',
          '<b>异构统一可观测性：</b>Prometheus + Grafana 同时采集 <b>NVIDIA DCGM Exporter (`DCGM_FI_*`)</b> 与 <b>华为 MindCluster `npu-exporter` (DCMI/`hccn_tool`)</b>，并以 <b>OpenTelemetry GenAI</b> 串联端到端 TTFT/TPOT 链路追踪！'
        ]
      };
    }
  };

  return [modeDcimFacility, modeHeteroCluster];
}
