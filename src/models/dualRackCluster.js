import * as THREE from 'three';
import { buildRackModel } from './rackModel.js';
import { createBadgeTexture } from '../utils/materials.js';

// Dual NVIDIA GB300 NVL72 Interconnect Cluster (144× B300 GPU + 72× Grace CPU)
// Authentic Middle-of-Row (MoR) SuperPOD Mini-Pod Topology:
//   [x = -1.38]  GB300 NVL72 Rack #1 (72× B300, 130 TB/s internal NVLink 5 copper domain)
//   [x =  0.00]  Center Quantum-X800 / Spectrum-X Network Rack (4× Q3400 800G Rail Leaf + 2× SN5600 + OOB)
//   [x = +1.38]  GB300 NVL72 Rack #2 (72× B300, 130 TB/s internal NVLink 5 copper domain)
//   [x = +2.42]  600 kW+ In-Row CDU (Parallel Blue Cold Supply & Red Hot Return rear headers)
// Overhead:
//   - Yellow/Gold Optical Fiber Raceway carrying 4-Rail 800G OSFP Optical Trunks (144× 800Gb/s = 115.2 Tb/s)
//   - Purple BlueField-3 Storage Fiber + Blue SN2201 OOB Management Trunks
//   - Dual A+B Redundant 415V 3-Phase Overhead Power Busways (~284 kW nominal / 310 kW peak)

function tagGroup(obj, meta) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.userData = { ...c.userData, ...meta };
    }
  });
  obj.userData = { ...obj.userData, ...meta };
}

export function buildDualRackCluster(mats) {
  const root = new THREE.Group();
  root.name = 'GB300_DualRack_144GPU_Cluster';

  const explodables = [];
  const interactiveGroups = new Map();
  const xrayTargets = [];

  function addExplode(obj, offset) {
    explodables.push({
      object: obj,
      basePos: obj.position.clone(),
      explodeOffset: offset.clone()
    });
  }

  const RACK1_X = -1.38;
  const NET_X = 0.0;
  const RACK2_X = 1.38;
  const CDU_X = 2.42;

  // ---------------------------------------------------------------------------
  // 1. GB300 NVL72 Rack #1 & Rack #2 (Full 48U Instances)
  // ---------------------------------------------------------------------------
  const rack1Instance = buildRackModel(mats);
  const rack1Group = rack1Instance.root;
  rack1Group.position.set(RACK1_X, 0, 0);
  root.add(rack1Group);

  const r1SignMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('RACK #1', 'GB300 NVL72 · 72× B300', '#76b900'),
    roughness: 0.35,
    metalness: 0.35
  });
  const r1Sign = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.13, 0.02), r1SignMat);
  r1Sign.position.set(0, 2.57, 0.52);
  rack1Group.add(r1Sign);

  tagGroup(rack1Group, {
    partId: 'dual_rack_1',
    specKey: 'dual_rack_1',
    label: 'GB300 NVL72 机柜 #1 (72× B300)',
    subLabel: '柜内 130 TB/s NVLink 铜缆域 #1 · 经 72× 800G 光纤互联'
  });
  interactiveGroups.set('dual_rack_1', rack1Group);
  addExplode(rack1Group, new THREE.Vector3(-0.38, 0, 0));

  const rack2Instance = buildRackModel(mats);
  const rack2Group = rack2Instance.root;
  rack2Group.position.set(RACK2_X, 0, 0);
  root.add(rack2Group);

  const r2SignMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('RACK #2', 'GB300 NVL72 · 72× B300', '#76b900'),
    roughness: 0.35,
    metalness: 0.35
  });
  const r2Sign = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.13, 0.02), r2SignMat);
  r2Sign.position.set(0, 2.57, 0.52);
  rack2Group.add(r2Sign);

  tagGroup(rack2Group, {
    partId: 'dual_rack_2',
    specKey: 'dual_rack_2',
    label: 'GB300 NVL72 机柜 #2 (72× B300)',
    subLabel: '柜内 130 TB/s NVLink 铜缆域 #2 · 经 72× 800G 光纤互联'
  });
  interactiveGroups.set('dual_rack_2', rack2Group);
  addExplode(rack2Group, new THREE.Vector3(0.38, 0, 0));

  // ---------------------------------------------------------------------------
  // 2. Center Quantum-X800 / Spectrum-X Network Switch Rack (MoR, x = 0)
  // ---------------------------------------------------------------------------
  const netRackGroup = new THREE.Group();
  netRackGroup.position.set(NET_X, 0, 0);
  root.add(netRackGroup);

  const netFrameW = 0.64;
  const netFrameH = 2.495;
  const netFrameD = 1.02;

  const netBase = new THREE.Mesh(new THREE.BoxGeometry(netFrameW, 0.10, netFrameD), mats.rackFrame);
  netBase.position.set(0, 0.05, 0);
  netRackGroup.add(netBase);

  const netTop = new THREE.Mesh(new THREE.BoxGeometry(netFrameW, 0.10, netFrameD), mats.rackFrame);
  netTop.position.set(0, netFrameH - 0.05, 0);
  netRackGroup.add(netTop);

  // Corner posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, netFrameH - 0.14, 0.035), mats.rackFrame);
      post.position.set(sx * (netFrameW / 2 - 0.018), netFrameH / 2, sz * (netFrameD / 2 - 0.018));
      netRackGroup.add(post);
    }
  }

  // Side panels (X-Ray capable)
  for (const sx of [-1, 1]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.012, netFrameH - 0.18, netFrameD - 0.08), mats.brushedDarkMetal);
    sp.position.set(sx * (netFrameW / 2 + 0.004), netFrameH / 2, 0);
    netRackGroup.add(sp);
    xrayTargets.push(sp);
  }

  // Top Sign for Network Rack
  const netSignMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('QUANTUM-X800', 'MoR 800G LEAF & STORAGE RACK', '#0ea5e9'),
    roughness: 0.35,
    metalness: 0.35
  });
  const netSign = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.13, 0.02), netSignMat);
  netSign.position.set(0, 2.57, 0.50);
  netRackGroup.add(netSign);

  // Rail colors (Rail 0..3 matching optical trunks!)
  const railColors = [0x00f5d4, 0x76b900, 0x38bdf8, 0xfacc15];
  const railSwitchYs = [2.16, 1.98, 1.80, 1.62];

  // 4× Quantum-X800 Q3400 2U/4U 800Gb/s Leaf Switches (Rail 0 to Rail 3)
  for (let r = 0; r < 4; r++) {
    const swY = railSwitchYs[r];
    const swChassis = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.88), mats.brushedDarkMetal);
    swChassis.position.set(0, swY, 0.03);
    swChassis.castShadow = true;
    netRackGroup.add(swChassis);

    const railAccentMat = new THREE.MeshStandardMaterial({
      color: railColors[r],
      emissive: railColors[r],
      emissiveIntensity: 1.1,
      roughness: 0.25
    });
    // Glowing OSFP 800G port bank across front
    for (let p = 0; p < 12; p++) {
      const px = -0.22 + p * 0.04;
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.036, 0.018), railAccentMat);
      port.position.set(px, swY + 0.015, 0.475);
      netRackGroup.add(port);

      const portBot = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.036, 0.018), mats.chassisSteel);
      portBot.position.set(px, swY - 0.028, 0.475);
      netRackGroup.add(portBot);
    }
  }

  // 2× Spectrum-X SN5600 Storage / Frontend Ethernet Switches (for BlueField-3 DPUs)
  const storageSwitchYs = [1.34, 1.20];
  const purpleGlowMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x9333ea,
    emissiveIntensity: 1.25,
    roughness: 0.25
  });
  for (const sy of storageSwitchYs) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.095, 0.82), mats.brushedDarkMetal);
    sw.position.set(0, sy, 0.05);
    netRackGroup.add(sw);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.026, 0.018), purpleGlowMat);
    bar.position.set(0, sy, 0.465);
    netRackGroup.add(bar);
  }

  // 2× Out-of-Band Management Aggregation Switches
  const oobSwitchYs = [0.98, 0.88];
  for (const oy of oobSwitchYs) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.65), mats.chassisCover);
    sw.position.set(0, oy, 0.12);
    netRackGroup.add(sw);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.018, 0.016), mats.ledBlue);
    bar.position.set(0, oy, 0.45);
    netRackGroup.add(bar);
  }

  // Lower Blanking / Patch Panels
  const lowerBlank = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.03), mats.bezelVent);
  lowerBlank.position.set(0, 0.46, 0.46);
  netRackGroup.add(lowerBlank);

  tagGroup(netRackGroup, {
    partId: 'dual_net_rack',
    specKey: 'dual_net_rack',
    label: '中央 Quantum-X800 & Spectrum-X 网络柜',
    subLabel: '1× Q3400 (144口) 或 2× Q3200 (4×36口) + 2× SN5600 存储 + OOB'
  });
  interactiveGroups.set('dual_net_rack', netRackGroup);

  // ---------------------------------------------------------------------------
  // 3. 800G Rail-Optimized Optical Interconnect Fabric + Overhead Fiber Raceway
  // ---------------------------------------------------------------------------
  const railOpticsGroup = new THREE.Group();
  root.add(railOpticsGroup);

  // Overhead Yellow/Gold Fiber Optical Cable Raceway (spanning Rack #1 -> Center -> Rack #2)
  const traySpan = 3.45;
  const trayY = 2.66;
  const trayZ = 0.42;
  const racewayMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.65,
    roughness: 0.35
  });
  for (const dz of [-0.11, 0.11]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(traySpan, 0.065, 0.018), racewayMat);
    rail.position.set(0, trayY, trayZ + dz);
    railOpticsGroup.add(rail);
  }
  for (let rung = -1.65; rung <= 1.66; rung += 0.22) {
    const rMesh = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.22), racewayMat);
    rMesh.position.set(rung, trayY - 0.025, trayZ);
    railOpticsGroup.add(rMesh);
  }

  // 4-Rail Optical Trunk Curves from Rack #1 & Rack #2 Front ConnectX-8 OSFP Ports -> Overhead Raceway -> Q3400 Rail 0..3!
  const opticalCurves = [];
  for (let r = 0; r < 4; r++) {
    const railMat = new THREE.MeshStandardMaterial({
      color: railColors[r],
      emissive: railColors[r],
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.2
    });
    const swY = railSwitchYs[r];
    const zTrack = trayZ - 0.075 + r * 0.05;
    const rackPortY = 1.85 - r * 0.28; // Spread vertically across compute trays

    for (const side of [-1, 1]) {
      const rackX = side < 0 ? RACK1_X : RACK2_X;
      const startX = rackX + (side < 0 ? 0.14 : -0.14) + (r - 1.5) * 0.025;
      const netPortX = side * (0.07 + r * 0.045);

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(startX, rackPortY, 0.54),
        new THREE.Vector3(startX, 2.48, 0.57),
        new THREE.Vector3(startX, trayY + 0.02, zTrack),
        new THREE.Vector3(netPortX, trayY + 0.02, zTrack),
        new THREE.Vector3(netPortX, swY + 0.12, 0.56),
        new THREE.Vector3(netPortX, swY + 0.01, 0.48)
      ]);

      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.013, 8, false), railMat);
      railOpticsGroup.add(tube);
      opticalCurves.push({ curve, color: railColors[r], side, railIndex: r });
    }
  }

  tagGroup(railOpticsGroup, {
    partId: 'dual_rail_optics',
    specKey: 'dual_rail_optics',
    label: '800G 轨道优化光纤网络 (Rail 0–3)',
    subLabel: '72根Y型线或144根MPO · 跨柜 57.6单 / 115.2双 Tb/s'
  });
  interactiveGroups.set('dual_rail_optics', railOpticsGroup);
  addExplode(railOpticsGroup, new THREE.Vector3(0, 0.46, 0.22));

  // ---------------------------------------------------------------------------
  // 4. BlueField-3 Storage Fiber (Purple) & SN2201 OOB Management Links (Blue)
  // ---------------------------------------------------------------------------
  const storageOobGroup = new THREE.Group();
  root.add(storageOobGroup);

  const storageFiberMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x7e22ce,
    emissiveIntensity: 0.45,
    roughness: 0.35
  });
  const oobFiberMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.4,
    roughness: 0.35
  });

  for (const side of [-1, 1]) {
    const rackX = side < 0 ? RACK1_X : RACK2_X;
    // BlueField-3 Storage Optical Trunk (from mid compute zone -> Center SN5600 Storage Switches)
    const stCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rackX - side * 0.22, 1.32, 0.54),
      new THREE.Vector3(rackX - side * 0.24, 2.42, 0.52),
      new THREE.Vector3(rackX - side * 0.24, 2.56, 0.24),
      new THREE.Vector3(side * 0.20, 2.56, 0.24),
      new THREE.Vector3(side * 0.20, 1.32, 0.52),
      new THREE.Vector3(side * 0.16, 1.28, 0.47)
    ]);
    storageOobGroup.add(new THREE.Mesh(new THREE.TubeGeometry(stCurve, 30, 0.011, 8, false), storageFiberMat));

    // Top SN2201 OOB Management Uplink (U47-U48 -> Center OOB Switch)
    const oobCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rackX + side * 0.18, 2.34, 0.54),
      new THREE.Vector3(rackX + side * 0.18, 2.52, 0.16),
      new THREE.Vector3(side * 0.12, 2.52, 0.16),
      new THREE.Vector3(side * 0.12, 0.96, 0.50),
      new THREE.Vector3(side * 0.10, 0.94, 0.45)
    ]);
    storageOobGroup.add(new THREE.Mesh(new THREE.TubeGeometry(oobCurve, 28, 0.0085, 8, false), oobFiberMat));
  }

  tagGroup(storageOobGroup, {
    partId: 'dual_storage_oob',
    specKey: 'dual_storage_oob',
    label: 'BlueField-3 存储光纤 & SN2201 管理上联',
    subLabel: '紫色: 36× 400G 存储网络 · 蓝色: 双柜带外 BMC 管理汇聚'
  });
  interactiveGroups.set('dual_storage_oob', storageOobGroup);
  addExplode(storageOobGroup, new THREE.Vector3(0, 0.28, 0.36));

  // ---------------------------------------------------------------------------
  // 5. In-Row CDU (600 kW+) & Rear Parallel Red/Blue Liquid Cooling Headers
  // ---------------------------------------------------------------------------
  const cduLoopGroup = new THREE.Group();
  root.add(cduLoopGroup);

  // Side-Car In-Row CDU Cabinet at x = +2.42
  const cduW = 0.72;
  const cduH = 2.28;
  const cduD = 1.06;
  const cduBody = new THREE.Mesh(new THREE.BoxGeometry(cduW, cduH, cduD), mats.chassisSteel);
  cduBody.position.set(CDU_X, cduH / 2, 0);
  cduBody.castShadow = true;
  cduLoopGroup.add(cduBody);

  // Front Dark Fascia + Touchscreen Telemetry Display + Dual Pump Window
  const cduFront = new THREE.Mesh(new THREE.BoxGeometry(cduW - 0.06, cduH - 0.14, 0.02), mats.rackFrame);
  cduFront.position.set(CDU_X, cduH / 2, cduD / 2 + 0.005);
  cduLoopGroup.add(cduFront);

  const cduScreen = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.018), mats.ledBlue);
  cduScreen.position.set(CDU_X, 1.72, cduD / 2 + 0.016);
  cduLoopGroup.add(cduScreen);

  // Dual Redundant Stainless Coolant Pumps visible on lower front of CDU
  for (const px of [-0.15, 0.15]) {
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 20), mats.qdSteel);
    pump.position.set(CDU_X + px, 0.65, cduD / 2 + 0.02);
    cduLoopGroup.add(pump);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 20), px < 0 ? mats.coolantBlue : mats.coolantRed);
    ring.position.set(CDU_X + px, 0.80, cduD / 2 + 0.02);
    cduLoopGroup.add(ring);
  }

  const cduSignMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('IN-ROW CDU', '600kW+ PARALLEL DLC UNIT', '#0ea5e9'),
    roughness: 0.35,
    metalness: 0.35
  });
  const cduSign = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.13, 0.02), cduSignMat);
  cduSign.position.set(CDU_X, cduH + 0.08, cduD / 2 - 0.02);
  cduLoopGroup.add(cduSign);

  // Rear Primary Parallel Blue Cold Supply Header & Red Hot Return Header!
  // Runs from In-Row CDU (x = 2.42) behind Rack #2 (x = 1.38) to Rack #1 (x = -1.38)
  const headerZ = -0.82;
  const blueHeaderY = 0.28;
  const redHeaderY = 0.48;
  const pipeStartX = RACK1_X - 0.32;
  const pipeEndX = CDU_X;
  const pipeLen = pipeEndX - pipeStartX;
  const pipeMidX = (pipeStartX + pipeEndX) / 2;

  // Primary Blue Cold Supply Main Pipe
  const mainBlueHeader = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, pipeLen, 20),
    mats.coolantBlue
  );
  mainBlueHeader.rotation.z = Math.PI / 2;
  mainBlueHeader.position.set(pipeMidX, blueHeaderY, headerZ);
  cduLoopGroup.add(mainBlueHeader);

  // Primary Red Hot Return Main Pipe
  const mainRedHeader = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, pipeLen, 20),
    mats.coolantRed
  );
  mainRedHeader.rotation.z = Math.PI / 2;
  mainRedHeader.position.set(pipeMidX, redHeaderY, headerZ);
  cduLoopGroup.add(mainRedHeader);

  // Connect CDU rear outlets into Blue/Red Main Headers
  for (const [py, mat] of [[blueHeaderY, mats.coolantBlue], [redHeaderY, mats.coolantRed]]) {
    const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.34, 16), mat);
    elbow.rotation.x = Math.PI / 2;
    elbow.position.set(CDU_X, py, -0.66);
    cduLoopGroup.add(elbow);
  }

  // Parallel Branch T-Junctions + Isolation Valves connecting into Rack #1 and Rack #2 rear manifolds!
  for (const rx of [RACK1_X, RACK2_X]) {
    // Blue branch into Rack's rear-left blue manifold (rx - 0.265, z = -0.455)
    const blueBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.38, 14), mats.coolantBlue);
    blueBranch.rotation.x = Math.PI / 2;
    blueBranch.position.set(rx - 0.265, blueHeaderY, -0.635);
    cduLoopGroup.add(blueBranch);

    // Isolation Valve Collar on Blue Branch
    const valveB = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), mats.nvGold);
    valveB.rotation.x = Math.PI / 2;
    valveB.position.set(rx - 0.265, blueHeaderY, -0.68);
    cduLoopGroup.add(valveB);

    // Red branch from Rack's rear-right red manifold (rx + 0.265, z = -0.455)
    const redBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.38, 14), mats.coolantRed);
    redBranch.rotation.x = Math.PI / 2;
    redBranch.position.set(rx + 0.265, redHeaderY, -0.635);
    cduLoopGroup.add(redBranch);

    // Isolation Valve Collar on Red Branch
    const valveR = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), mats.nvGold);
    valveR.rotation.x = Math.PI / 2;
    valveR.position.set(rx + 0.265, redHeaderY, -0.68);
    cduLoopGroup.add(valveR);
  }

  tagGroup(cduLoopGroup, {
    partId: 'dual_cdu_loop',
    specKey: 'dual_cdu_loop',
    label: 'In-Row CDU 液冷分配单元 & 红蓝并联干管',
    subLabel: '600kW+ 闭式换热 · 蓝色并供 / 红色并回 + 每柜独立隔离球阀'
  });
  interactiveGroups.set('dual_cdu_loop', cduLoopGroup);
  addExplode(cduLoopGroup, new THREE.Vector3(0.28, 0, -0.52));

  // ---------------------------------------------------------------------------
  // 6. Overhead A+B Redundant 415V 3-Phase Power Busway (~284 kW Dual-Rack)
  // ---------------------------------------------------------------------------
  const buswayGroup = new THREE.Group();
  root.add(buswayGroup);

  const bwSpan = 4.65;
  const bwCenterX = 0.52;
  const bwY = 2.98;

  // Busway A (Gold) & Busway B (Copper)
  const busA = new THREE.Mesh(new THREE.BoxGeometry(bwSpan, 0.085, 0.095), mats.busbarSilverCopper);
  busA.position.set(bwCenterX, bwY, -0.14);
  const busB = new THREE.Mesh(new THREE.BoxGeometry(bwSpan, 0.085, 0.095), mats.copper);
  busB.position.set(bwCenterX, bwY, -0.34);
  buswayGroup.add(busA, busB);

  // Tap-Off Breaker Boxes & Vertical Power Whips dropping into Rack #1, Net Rack, Rack #2, CDU
  for (const tx of [RACK1_X, NET_X, RACK2_X, CDU_X]) {
    for (const [tz, mat] of [[-0.14, mats.nvGold], [-0.34, mats.copper]]) {
      const tapBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.14), mats.brushedDarkMetal);
      tapBox.position.set(tx, bwY - 0.08, tz);
      buswayGroup.add(tapBox);

      const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 10), mat);
      whip.position.set(tx, bwY - 0.30, tz);
      buswayGroup.add(whip);
    }
  }

  tagGroup(buswayGroup, {
    partId: 'dual_power_busway',
    specKey: 'dual_power_busway',
    label: '顶部 A+B 双路 415V 三相封闭母线槽',
    subLabel: '284 kW 标称 / 310 kW 峰值冗余配电 · 独立插接箱下电'
  });
  interactiveGroups.set('dual_power_busway', buswayGroup);
  addExplode(buswayGroup, new THREE.Vector3(0, 0.65, -0.12));

  // ---------------------------------------------------------------------------
  // 7. Animated Flow Particles (800G Optical Packets + Parallel Coolant Pulses)
  // ---------------------------------------------------------------------------
  const opticalPacketsGroup = new THREE.Group();
  railOpticsGroup.add(opticalPacketsGroup);
  const packetGeo = new THREE.SphereGeometry(0.024, 10, 10);
  const opticalPackets = [];

  for (const oc of opticalCurves) {
    const pMat = new THREE.MeshBasicMaterial({ color: oc.color });
    for (let k = 0; k < 2; k++) {
      const mesh = new THREE.Mesh(packetGeo, pMat);
      opticalPacketsGroup.add(mesh);
      opticalPackets.push({
        mesh,
        curve: oc.curve,
        t: (k * 0.5 + oc.railIndex * 0.17) % 1,
        dir: k % 2 === 0 ? 1 : -1,
        speed: 0.42 + oc.railIndex * 0.05
      });
    }
  }

  const cduParticlesGroup = new THREE.Group();
  cduLoopGroup.add(cduParticlesGroup);
  const cduDropGeo = new THREE.SphereGeometry(0.032, 10, 10);
  const cduBlueMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const cduRedMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
  const cduDrops = [];
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    const bMesh = new THREE.Mesh(cduDropGeo, cduBlueMat);
    cduParticlesGroup.add(bMesh);
    cduDrops.push({ mesh: bMesh, t, dir: -1, y: blueHeaderY }); // CDU (+X) -> Racks (-X)

    const rMesh = new THREE.Mesh(cduDropGeo, cduRedMat);
    cduParticlesGroup.add(rMesh);
    cduDrops.push({ mesh: rMesh, t, dir: 1, y: redHeaderY }); // Racks (-X) -> CDU (+X)
  }

  // ---------------------------------------------------------------------------
  // 8. 3D Callout Anchors (Dynamic with Explode!)
  // ---------------------------------------------------------------------------
  const calloutDefs = [
    { id: 'dual_power_busway', label: 'A+B 双路 415V 封闭母线槽 (284kW)', base: new THREE.Vector3(0.45, 3.08, -0.24), offset: new THREE.Vector3(0, 0.65, -0.12), specKey: 'dual_power_busway' },
    { id: 'dual_rail_optics', label: '800G 轨道光纤 (72 Y线/144 MPO · 57.6单/115.2双 Tb/s)', base: new THREE.Vector3(-0.68, 2.74, 0.48), offset: new THREE.Vector3(0, 0.46, 0.22), specKey: 'dual_rail_optics' },
    { id: 'dual_net_rack', label: '中央 Quantum-X800 交换柜 (1×Q3400 / 2×Q3200)', base: new THREE.Vector3(0, 1.98, 0.56), offset: new THREE.Vector3(0, 0, 0), specKey: 'dual_net_rack' },
    { id: 'dual_storage_oob', label: 'BlueField-3 存储 & OOB 管理光纤', base: new THREE.Vector3(0.68, 1.38, 0.52), offset: new THREE.Vector3(0, 0.28, 0.36), specKey: 'dual_storage_oob' },
    { id: 'dual_rack_1', label: 'GB300 NVL72 机柜 #1 (72 GPU)', base: new THREE.Vector3(RACK1_X, 1.55, 0.58), offset: new THREE.Vector3(-0.38, 0, 0), specKey: 'dual_rack_1' },
    { id: 'dual_rack_2', label: 'GB300 NVL72 机柜 #2 (72 GPU)', base: new THREE.Vector3(RACK2_X, 1.55, 0.58), offset: new THREE.Vector3(0.38, 0, 0), specKey: 'dual_rack_2' },
    { id: 'dual_cdu_loop', label: 'In-Row CDU 液冷单元 & 红蓝并联干管', base: new THREE.Vector3(CDU_X, 1.25, 0.52), offset: new THREE.Vector3(0.28, 0, -0.52), specKey: 'dual_cdu_loop' }
  ];
  const callouts = calloutDefs.map((c) => ({ ...c, pos: c.base.clone() }));

  function setExplode(amount) {
    for (const item of explodables) {
      item.object.position.copy(item.basePos).addScaledVector(item.explodeOffset, amount);
    }
    for (let i = 0; i < callouts.length; i++) {
      callouts[i].pos.copy(calloutDefs[i].base).addScaledVector(calloutDefs[i].offset, amount);
    }
  }

  function setXRay(enabled) {
    rack1Instance.setXRay(enabled);
    rack2Instance.setXRay(enabled);
    for (const m of xrayTargets) {
      m.material = enabled ? mats.rackFrameXray : mats.brushedDarkMetal;
    }
  }

  function update(dt, showCoolant, showNvlink) {
    rack1Instance.update(dt, showCoolant, showNvlink);
    rack2Instance.update(dt, showCoolant, showNvlink);

    opticalPacketsGroup.visible = showNvlink;
    if (showNvlink) {
      for (const p of opticalPackets) {
        p.t = (p.t + dt * p.speed * p.dir + 1) % 1;
        p.curve.getPointAt(p.t, p.mesh.position);
      }
    }

    cduParticlesGroup.visible = showCoolant;
    if (showCoolant) {
      for (const d of cduDrops) {
        d.t = (d.t + dt * 0.24 * d.dir + 1) % 1;
        const x = THREE.MathUtils.lerp(pipeStartX, pipeEndX, d.t);
        d.mesh.position.set(x, d.y, headerZ);
      }
    }
  }

  return {
    root,
    interactiveGroups,
    callouts,
    setExplode,
    setXRay,
    update,
    defaultExplode: 0.0,
    defaultCamera: { pos: new THREE.Vector3(1.15, 2.85, 7.65), target: new THREE.Vector3(0.45, 1.55, 0) },
    cameraPresets: {
      front: { pos: new THREE.Vector3(0.45, 1.65, 8.2), target: new THREE.Vector3(0.45, 1.55, 0) },
      rear: { pos: new THREE.Vector3(0.65, 1.95, -7.65), target: new THREE.Vector3(0.45, 1.35, -0.35) },
      iso: { pos: new THREE.Vector3(1.15, 2.85, 7.65), target: new THREE.Vector3(0.45, 1.55, 0) },
      side: { pos: new THREE.Vector3(6.65, 2.05, 2.25), target: new THREE.Vector3(0.65, 1.45, 0) },
      top: { pos: new THREE.Vector3(0.45, 7.85, 2.45), target: new THREE.Vector3(0.45, 1.45, 0) }
    }
  };
}
