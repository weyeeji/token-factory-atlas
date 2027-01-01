import * as THREE from 'three';
import {
  createCustomChipTexture,
  createBadgeTexture,
  createSiliconDieMaterial
} from '../../utils/materials.js';
import {
  createBeveledBox,
  createSkivedFinArray,
  createVRMStageBank,
  createDieMLCCRing,
  createTorxScrewCluster,
  createUQDValve,
  createOSFPCageRow,
  createSmoothPipe
} from '../../utils/realisticParts.js';

// Photorealistic Industrial CAD 3D Studio Models for AMD Helios Rack (72× Instinct MI455X · CDNA 5 + 18× EPYC Venice · Zen 6)
// OCP ORW / ServeTheHome Teardown Quality
// Signature Aesthetic: AMD Crimson (#ef4444) / Anodized Obsidian / CNC Milled Copper / Iridescent Silicon / Open UALink Cyan
// 4 Interactive Views:
//   1. rack: Full 44 OU OCP Open Rack Wide (ORW, Double-Wide) AMD Helios Rack (18× 4-GPU Compute Trays = 72× MI455X + UALink/UALoE Switch Trays + 50V DC Busbar + DLC Manifolds)
//   2. compute_tray: Helios 1P:4G Compute Tray (1× EPYC Venice Zen 6 + 4× Instinct MI455X EAM + 12× Pensando Vulcano 800G AI NICs + CNC Copper Cold Plates)
//   3. mi455x_chip: Instinct MI455X 3D Chiplet Exploded View (2nm CDNA 5 XCD + 3nm IOD + 12× HBM4 stacks = 432 GB @ 23.3 TB/s + 3D Hybrid-Bonded Interposer + EAM Substrate + DLC Lid)
//   4. open_fabric: Open Standard UALink/UALoE (260 TB/s bi) vs Closed NVLink 6 & Ultra Ethernet Scale-Out (43.2 TB/s bi via 216× Vulcano 800G) 3D Cluster Diagram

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

export function buildHeliosViews(mats) {
  // Signature AMD Crimson / Anodized Obsidian / Iridescent Silicon / Open-Cyan PBR v2 Materials
  const amdCrimson = new THREE.MeshPhysicalMaterial({
    color: 0xef4444,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.28,
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18
  });
  const amdCrimsonGlow = new THREE.MeshStandardMaterial({
    color: 0xf87171,
    emissive: 0xef4444,
    emissiveIntensity: 1.45,
    roughness: 0.22
  });
  const carbonShell = mats.anodizedObsidian;
  const carbonMatte = mats.brushedDarkMetal;
  const ualinkCyan = new THREE.MeshPhysicalMaterial({
    color: 0x00f5d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.65,
    metalness: 0.35,
    roughness: 0.20,
    clearcoat: 0.55
  });
  const uecBlue = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.58,
    metalness: 0.38,
    roughness: 0.22,
    clearcoat: 0.5
  });
  const hbm4Mat = new THREE.MeshPhysicalMaterial({
    color: 0x162235,
    emissive: 0x082f49,
    emissiveIntensity: 0.16,
    metalness: 0.82,
    roughness: 0.14,
    clearcoat: 0.92,
    clearcoatRoughness: 0.06,
    iridescence: 0.75,
    iridescenceIOR: 1.62,
    iridescenceThicknessRange: [160, 440]
  });
  const interposerMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e2a3a,
    emissive: 0x0369a1,
    emissiveIntensity: 0.20,
    metalness: 0.74,
    roughness: 0.16,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
    iridescence: 0.55,
    iridescenceIOR: 1.5
  });
  const braidedHoseBlue = new THREE.MeshPhysicalMaterial({
    color: 0x0d4f7c,
    metalness: 0.32,
    roughness: 0.44,
    clearcoat: 0.20,
    emissive: 0x0369a1,
    emissiveIntensity: 0.12
  });
  const braidedHoseRed = new THREE.MeshPhysicalMaterial({
    color: 0x9f1239,
    metalness: 0.32,
    roughness: 0.44,
    clearcoat: 0.20,
    emissive: 0xbe123c,
    emissiveIntensity: 0.12
  });
  const mrdimmHeatsinkMat = new THREE.MeshPhysicalMaterial({
    color: 0x2c3648,
    metalness: 0.90,
    roughness: 0.24,
    clearcoat: 0.28
  });

  // Iridescent Silicon Wafer & Nickel IHS Procedural Materials
  const mi455xDieMat = createSiliconDieMaterial(
    'AMD INSTINCT',
    'MI455X · CDNA 5',
    '432GB HBM4 · 23.3TB/s',
    '320B · 40.3PF MXFP4',
    '#ef4444'
  );
  const xcdTileMat = createSiliconDieMaterial(
    'TSMC 2nm',
    'CDNA 5 XCD',
    '3D HYBRID-BONDED',
    'MXFP4 / MXFP8 DENSE',
    '#ef4444'
  );
  const iodDieMat = createSiliconDieMaterial(
    'TSMC 3nm',
    'ACTIVE I/O DIE',
    'INFINITY CACHE · HBM4',
    'UALink 3.6TB/s SerDes',
    '#f97316'
  );
  const veniceCpuMat = new THREE.MeshPhysicalMaterial({
    map: createCustomChipTexture('AMD EPYC', 'VENICE · ZEN 6', 'UP TO 256 CORES', 'PCIe 6 · 1.6TB/s MRDIMM', '#ef4444', true),
    metalness: 0.90,
    roughness: 0.20,
    clearcoat: 0.18,
    clearcoatRoughness: 0.22
  });
  const rackHeaderMat = new THREE.MeshPhysicalMaterial({
    map: createBadgeTexture('AMD HELIOS', '44 OU ORW · 72× MI455X · 31.1TB HBM4', '#ef4444'),
    metalness: 0.48,
    roughness: 0.28,
    clearcoat: 0.35
  });

  // ===========================================================================
  // VIEW 1: FULL 44 OU OCP OPEN RACK WIDE (ORW) AMD HELIOS RACK
  // Double-wide proportion: W = 1.64, H = 3.56, D = 1.34
  // Layout (bottom to top):
  //   - Bottom OCP 50V Power Shelf (y = 0.16..0.38)
  //   - Lower 9× Compute Trays (y = 0.44..1.52)
  //   - Central UALink / UALoE Open Switch Bank (y = 1.60..2.02)
  //   - Upper 9× Compute Trays (y = 2.10..3.18)
  //   - Top OCP 50V Power Shelf + ORW Header (y = 3.24..3.52)
  // ===========================================================================
  function buildRack() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    const W = 1.64, H = 3.56, D = 1.34;

    // 1. 44 OU OCP Open Rack Wide (ORW) CNC-Beveled Double-Wide Obsidian Steel Frame
    const frameGroup = new THREE.Group();

    // 4 CNC-beveled structural corner posts
    for (const sx of [-W / 2 + 0.036, W / 2 - 0.036]) {
      for (const sz of [-D / 2 + 0.036, D / 2 - 0.036]) {
        const post = createBeveledBox(0.072, H, 0.072, 0.012, 0.005, carbonShell);
        post.position.set(sx, H / 2, sz);
        frameGroup.add(post);
      }
    }

    // Horizontal cross-braces on sides for authentic ORW open-frame stiffness
    for (const cy of [0.14, 1.56, 2.08, 3.44]) {
      for (const sx of [-W / 2 + 0.036, W / 2 - 0.036]) {
        const rail = createBeveledBox(0.044, 0.046, D - 0.12, 0.008, 0.004, mats.brushedDarkMetal);
        rail.position.set(sx, cy, 0);
        frameGroup.add(rail);
      }
    }

    // Signature AMD Crimson (#ef4444) vertical manifold rails on front ORW posts
    for (const sx of [-W / 2 + 0.006, W / 2 - 0.006]) {
      const crimsonRail = createBeveledBox(0.028, H - 0.10, 0.042, 0.008, 0.004, amdCrimson);
      crimsonRail.position.set(sx, H / 2, D / 2 + 0.018);
      frameGroup.add(crimsonRail);

      // Subtle glowing vertical accent hairline inside crimson rail
      const glowLine = new THREE.Mesh(new THREE.BoxGeometry(0.006, H - 0.24, 0.008), amdCrimsonGlow);
      glowLine.position.set(sx + (sx < 0 ? -0.012 : 0.012), H / 2, D / 2 + 0.036);
      frameGroup.add(glowLine);
    }

    // Top CNC-Beveled Cap with Honeycomb-Perforated Top Air Vent
    const topCapGroup = new THREE.Group();
    const topCap = createBeveledBox(W + 0.06, 0.072, D + 0.06, 0.028, 0.009, carbonShell);
    topCap.position.set(0, H + 0.025, 0);
    const topVentPanel = new THREE.Mesh(new THREE.BoxGeometry(W - 0.22, 0.016, D - 0.22), mats.bezelVent);
    topVentPanel.position.set(0, H + 0.058, 0);
    const topVentRim = createBeveledBox(W - 0.18, 0.012, D - 0.18, 0.02, 0.004, mats.chassisSteel);
    topVentRim.position.set(0, H + 0.052, 0);
    topCapGroup.add(topCap, topVentRim, topVentPanel);
    frameGroup.add(topCapGroup);

    // Heavy Base Plinth with Honeycomb-Perforated Bottom Air Vent Skirt + Leveling Feet
    const basePlinth = createBeveledBox(W + 0.08, 0.088, D + 0.08, 0.028, 0.009, mats.rackFrame);
    basePlinth.position.set(0, 0.044, 0);
    const bottomVentFront = new THREE.Mesh(new THREE.BoxGeometry(W - 0.20, 0.054, 0.018), mats.bezelVent);
    bottomVentFront.position.set(0, 0.044, D / 2 + 0.038);
    const bottomVentRear = new THREE.Mesh(new THREE.BoxGeometry(W - 0.20, 0.054, 0.018), mats.bezelVent);
    bottomVentRear.position.set(0, 0.044, -D / 2 - 0.038);
    const bottomCrimsonTrim = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.012, 0.014), amdCrimson);
    bottomCrimsonTrim.position.set(0, 0.084, D / 2 + 0.042);
    frameGroup.add(basePlinth, bottomVentFront, bottomVentRear, bottomCrimsonTrim);

    // 4 heavy-duty steel leveling feet
    for (const fx of [-W / 2 + 0.08, W / 2 - 0.08]) {
      for (const fz of [-D / 2 + 0.08, D / 2 - 0.08]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.024, 12), mats.chassisSteel);
        foot.position.set(fx, -0.008, fz);
        frameGroup.add(foot);
      }
    }

    // Beveled AMD Helios ORW Header Fascia + Torx Mounting Screws
    const headerBezel = createBeveledBox(W - 0.08, 0.168, 0.044, 0.014, 0.005, carbonShell);
    headerBezel.position.set(0, H - 0.082, D / 2 + 0.024);
    const headerPlate = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 0.138, 0.012), rackHeaderMat);
    headerPlate.position.set(0, H - 0.082, D / 2 + 0.046);
    const headerScrewGrp = new THREE.Group();
    for (const [sx, sy] of [
      [-W / 2 + 0.085, H - 0.035],
      [W / 2 - 0.085, H - 0.035],
      [-W / 2 + 0.085, H - 0.13],
      [W / 2 - 0.085, H - 0.13]
    ]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.010, 0.010, 6), mats.qdSteel);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(sx, sy, D / 2 + 0.048);
      headerScrewGrp.add(bolt);
    }
    frameGroup.add(headerBezel, headerPlate, headerScrewGrp);

    // Removable / X-Ray Perforated Side Panels (Beveled frame + honeycomb grille inset)
    const sideL = new THREE.Group();
    const sideLPlate = createBeveledBox(0.024, H - 0.14, D - 0.12, 0.012, 0.004, carbonMatte);
    const sideLVent = new THREE.Mesh(new THREE.BoxGeometry(0.028, H - 0.34, D - 0.28), mats.bezelVent);
    sideL.add(sideLPlate, sideLVent);
    sideL.position.set(-W / 2 - 0.014, H / 2, 0);

    const sideR = new THREE.Group();
    const sideRPlate = createBeveledBox(0.024, H - 0.14, D - 0.12, 0.012, 0.004, carbonMatte);
    const sideRVent = new THREE.Mesh(new THREE.BoxGeometry(0.028, H - 0.34, D - 0.28), mats.bezelVent);
    sideR.add(sideRPlate, sideRVent);
    sideR.position.set(W / 2 + 0.014, H / 2, 0);

    frameGroup.add(sideL, sideR);
    for (const m of [sideLPlate, sideLVent, sideRPlate, sideRVent, topCap, topVentPanel, topVentRim]) {
      m.userData.origMat = m.material;
      xrayTargets.push(m);
    }
    exp.add(sideL, new THREE.Vector3(-0.62, 0, 0));
    exp.add(sideR, new THREE.Vector3(0.62, 0, 0));
    exp.add(topCapGroup, new THREE.Vector3(0, 0.35, 0));

    root.add(frameGroup);
    tag(frameGroup, { partId: 'helios_orw_frame', specKey: 'helios_orw_frame', label: '44 OU OCP Open Rack Wide (ORW) 开放双宽机架', subLabel: 'OCP 开源双宽结构 · 适配 245–246 kW 级 HPE 参考配置' });
    interactiveGroups.set('helios_orw_frame', frameGroup);

    // 2. 18× Helios 1P:4G Compute Trays (9 Lower + 9 Upper = 72× MI455X + 18× EPYC Venice)
    const traysGroup = new THREE.Group();
    const trayYs = [];
    for (let i = 0; i < 9; i++) trayYs.push(0.45 + i * 0.116);
    for (let i = 0; i < 9; i++) trayYs.push(2.14 + i * 0.116);

    // Shared CNC-beveled tray chassis geometry for high-FPS instancing across 18 sleds
    const trayBodyProto = createBeveledBox(W - 0.18, 0.092, D - 0.18, 0.016, 0.005, mats.chassisSteel);
    const trayBodyGeo = trayBodyProto.geometry;
    const trayFaceGeo = new THREE.BoxGeometry(W - 0.16, 0.088, 0.026);
    const latchProto = createBeveledBox(0.042, 0.078, 0.052, 0.008, 0.004, amdCrimson);
    const latchGeo = latchProto.geometry;
    const coldPlateProto = createBeveledBox(0.22, 0.024, 0.24, 0.012, 0.004, mats.copper);
    const coldPlateMiniGeo = coldPlateProto.geometry;
    const cpuCpMiniGeo = createBeveledBox(0.18, 0.022, 0.18, 0.010, 0.004, mats.copper).geometry;
    const miniPipeGeo = new THREE.CylinderGeometry(0.008, 0.008, 1.18, 8);
    miniPipeGeo.rotateZ(Math.PI / 2);

    trayYs.forEach((ty, idx) => {
      const tray = new THREE.Group();
      tray.position.set(0, ty, 0.01);

      const body = new THREE.Mesh(trayBodyGeo, mats.chassisSteel);
      body.castShadow = true;
      body.receiveShadow = true;
      tray.add(body);

      // Honeycomb perforated front airflow bezel
      const face = new THREE.Mesh(trayFaceGeo, mats.bezelVent);
      face.position.set(0, 0, (D - 0.18) / 2 + 0.010);
      tray.add(face);

      // Left & Right CNC-beveled AMD Crimson Ejector Handles with steel thumb-release pins
      for (const lx of [-(W - 0.16) / 2 + 0.024, (W - 0.16) / 2 - 0.024]) {
        const latch = new THREE.Mesh(latchGeo, amdCrimson);
        latch.position.set(lx, 0, (D - 0.18) / 2 + 0.026);
        tray.add(latch);
      }

      // Authentic Front OSFP 800G Pensando Vulcano Cage Row (12× 800G per tray!)
      const osfpRow = createOSFPCageRow(12, 0.092, mats, 0x38bdf8);
      osfpRow.scale.set(1.0, 0.78, 0.32);
      osfpRow.position.set(0, -0.004, (D - 0.18) / 2 + 0.012);
      tray.add(osfpRow);

      // Internal 4× MI455X CNC Copper Cold Plates + 1× EPYC Venice + Coolant Loop visible on tray slide-out
      for (let g = 0; g < 4; g++) {
        const cp = new THREE.Mesh(coldPlateMiniGeo, mats.copper);
        cp.position.set(-0.48 + g * 0.32, 0.054, -0.14);
        tray.add(cp);
      }
      const cpuMini = new THREE.Mesh(cpuCpMiniGeo, mats.copper);
      cpuMini.position.set(0, 0.053, 0.24);
      const miniSupply = new THREE.Mesh(miniPipeGeo, mats.coolantBlue);
      miniSupply.position.set(0, 0.062, -0.28);
      const miniReturn = new THREE.Mesh(miniPipeGeo, mats.coolantRed);
      miniReturn.position.set(0, 0.062, 0.02);
      tray.add(cpuMini, miniSupply, miniReturn);

      traysGroup.add(tray);

      // Staggered forward pull-out on explode (highlighting showcase trays!)
      const isUpper = idx >= 9;
      const localIdx = isUpper ? idx - 9 : idx;
      const wavePull = 0.28 + ((localIdx % 3) * 0.26) + (idx === 12 || idx === 5 ? 0.34 : 0);
      exp.add(tray, new THREE.Vector3(0, isUpper ? 0.14 : -0.08, wavePull));
    });
    root.add(traysGroup);
    tag(traysGroup, { partId: 'helios_compute_trays', specKey: 'helios_compute_trays', targetMode: 'compute_tray', label: '18× Helios 1P:4G 液冷计算托盘 (72× MI455X)', subLabel: '31.104 TB HBM4 · 2.902 EF MXFP4 稠密 · 双击拆解单托盘' });
    interactiveGroups.set('helios_compute_trays', traysGroup);

    // 3. Central UALink / UALoE Open Switch Bank + Clean Rear Orthogonal Backplane
    const switchGroup = new THREE.Group();
    for (let s = 0; s < 4; s++) {
      const sy = 1.62 + s * 0.105;
      const sw = createBeveledBox(W - 0.18, 0.086, D - 0.20, 0.015, 0.005, carbonShell);
      sw.position.set(0, sy, -0.01);
      const swVent = new THREE.Mesh(new THREE.BoxGeometry(W - 0.20, 0.078, 0.018), mats.bezelVent);
      swVent.position.set(0, sy, (D - 0.20) / 2 + 0.005);

      // Front UALink / UALoE OSFP high-density cage array
      const swCages = createOSFPCageRow(12, 0.095, mats, 0x00f5d4);
      swCages.scale.set(1.0, 0.72, 0.30);
      swCages.position.set(0, sy, (D - 0.20) / 2 + 0.012);

      // Glowing cyan fabric bar & crimson left handle
      const swBar = new THREE.Mesh(new THREE.BoxGeometry(W - 0.32, 0.010, 0.018), ualinkCyan);
      swBar.position.set(0, sy + 0.032, (D - 0.20) / 2 + 0.016);
      const swTagL = createBeveledBox(0.038, 0.072, 0.044, 0.006, 0.003, amdCrimson);
      swTagL.position.set(-(W - 0.22) / 2 + 0.025, sy, (D - 0.20) / 2 + 0.022);
      const swTagR = createBeveledBox(0.038, 0.072, 0.044, 0.006, 0.003, amdCrimson);
      swTagR.position.set((W - 0.22) / 2 - 0.025, sy, (D - 0.20) / 2 + 0.022);
      switchGroup.add(sw, swVent, swCages, swBar, swTagL, swTagR);
    }

    // Clean UALink / UALoE Rear Orthogonal Blind-Mate Backplane
    const bpPCB = createBeveledBox(0.94, 2.86, 0.032, 0.016, 0.004, mats.pcbSwitch);
    bpPCB.position.set(0, 1.80, -D / 2 + 0.072);
    switchGroup.add(bpPCB);

    // Brushed aluminum orthogonal stiffener frame flanking the backplane
    for (const bx of [-0.48, 0.48]) {
      const bpRail = createBeveledBox(0.032, 2.88, 0.052, 0.006, 0.003, mats.chassisSteel);
      bpRail.position.set(bx, 1.80, -D / 2 + 0.072);
      switchGroup.add(bpRail);
    }
    // High-speed copper/cyan vertical orthogonal differential channels
    for (let col = -3; col <= 3; col++) {
      const copperTrack = new THREE.Mesh(new THREE.BoxGeometry(0.038, 2.80, 0.012), mats.copper);
      copperTrack.position.set(col * 0.12, 1.80, -D / 2 + 0.054);
      const trace = new THREE.Mesh(new THREE.BoxGeometry(0.016, 2.78, 0.014), ualinkCyan);
      trace.position.set(col * 0.12, 1.80, -D / 2 + 0.048);
      switchGroup.add(copperTrack, trace);
    }
    // Instanced blind-mate orthogonal connector docks for all 18 trays + 4 switches
    const orthDockGeo = new THREE.BoxGeometry(0.11, 0.042, 0.044);
    const allDockYs = [...trayYs, 1.62, 1.725, 1.83, 1.935];
    const orthDocks = new THREE.InstancedMesh(orthDockGeo, mats.chassisSteel, allDockYs.length * 4);
    const _dm = new THREE.Object3D();
    let dIdx = 0;
    for (const dy of allDockYs) {
      for (const ox of [-0.30, -0.10, 0.10, 0.30]) {
        _dm.position.set(ox, dy, -D / 2 + 0.095);
        _dm.rotation.set(0, 0, 0);
        _dm.scale.set(1, 1, 1);
        _dm.updateMatrix();
        orthDocks.setMatrixAt(dIdx++, _dm.matrix);
      }
    }
    orthDocks.instanceMatrix.needsUpdate = true;
    switchGroup.add(orthDocks);

    root.add(switchGroup);
    exp.add(switchGroup, new THREE.Vector3(0, 0, -0.52));
    tag(switchGroup, { partId: 'helios_ualink_switches', specKey: 'helios_ualink_switches', targetMode: 'open_fabric', label: 'UALink / UALoE 开放交换托盘 & 正交背板', subLabel: '72 卡单跳一致性域 · 129.6单 / 259.2双 TB/s (标称 260) · 双击看开放互联' });
    interactiveGroups.set('helios_ualink_switches', switchGroup);

    // 4. OCP 50V DC Power Shelves (Bottom & Top) + Rear 50V DC Laminated Copper Busbars
    const powerGroup = new THREE.Group();
    for (const py of [0.24, 3.32]) {
      const shelf = createBeveledBox(W - 0.16, 0.19, D - 0.18, 0.016, 0.006, mats.chassisSteel);
      shelf.position.set(0, py, 0);
      powerGroup.add(shelf);
      for (let p = 0; p < 6; p++) {
        const px = -0.58 + p * 0.232;
        const recti = createBeveledBox(0.205, 0.155, 0.048, 0.010, 0.004, mats.brushedDarkMetal);
        recti.position.set(px, py, (D - 0.18) / 2 + 0.014);
        const rectiVent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.105, 0.014), mats.bezelVent);
        rectiVent.position.set(px - 0.015, py, (D - 0.18) / 2 + 0.036);
        const rectiHandle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.12, 0.028), mats.busbarSilverCopper);
        rectiHandle.position.set(px + 0.075, py, (D - 0.18) / 2 + 0.044);
        const ledG = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), mats.nvGreenEmissive);
        ledG.position.set(px + 0.045, py + 0.045, (D - 0.18) / 2 + 0.040);
        const ledA = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), mats.ledAmber);
        ledA.position.set(px + 0.045, py + 0.020, (D - 0.18) / 2 + 0.040);
        powerGroup.add(recti, rectiVent, rectiHandle, ledG, ledA);
      }
    }

    // Dual Rear 50V DC Laminated Copper Busbars (+50V / Insulator / RTN Multi-Layer Stack)
    for (const bx of [-0.55, 0.55]) {
      // Positive copper lamina
      const barPos = createBeveledBox(0.026, 3.16, 0.046, 0.004, 0.002, mats.copper);
      barPos.position.set(bx - 0.018, 1.78, -D / 2 + 0.026);
      // Center Nomex/FR4 insulator separator
      const insulator = new THREE.Mesh(new THREE.BoxGeometry(0.012, 3.14, 0.052), mats.darkPlastic);
      insulator.position.set(bx, 1.78, -D / 2 + 0.026);
      // Return tin-plated silver-copper lamina
      const barRtn = createBeveledBox(0.026, 3.16, 0.046, 0.004, 0.002, mats.busbarSilverCopper);
      barRtn.position.set(bx + 0.018, 1.78, -D / 2 + 0.026);
      powerGroup.add(barPos, insulator, barRtn);

      // Ceramic/polymer busbar mounting standoffs
      for (const sy of [0.38, 1.05, 1.78, 2.52, 3.18]) {
        const bracket = createBeveledBox(0.088, 0.036, 0.068, 0.006, 0.003, mats.anodizedObsidian);
        bracket.position.set(bx, sy, -D / 2 + 0.026);
        powerGroup.add(bracket);
      }
    }
    root.add(powerGroup);
    exp.add(powerGroup, new THREE.Vector3(0, 0, -0.82));
    tag(powerGroup, { partId: 'helios_power_50v', specKey: 'helios_power_50v', label: 'OCP 电源框 & 50V DC 垂直盲插铜母排', subLabel: '74kW AIPS / 72kW HPRv2 · 官方未披露固定值 (HPE 参考 245–246 kW)' });
    interactiveGroups.set('helios_power_50v', powerGroup);

    // 5. Dual-Side ORW Direct Liquid Cooling (DLC) Manifolds + Stäubli UQD Quick-Disconnect Valves
    const dlcGroup = new THREE.Group();
    const pipeGeo = new THREE.CylinderGeometry(0.044, 0.044, 3.24, 18);
    const supplyPipe = new THREE.Mesh(pipeGeo, mats.coolantBlue);
    supplyPipe.position.set(-W / 2 + 0.085, 1.78, -D / 2 + 0.14);
    supplyPipe.castShadow = true;
    const returnPipe = new THREE.Mesh(pipeGeo, mats.coolantRed);
    returnPipe.position.set(W / 2 - 0.085, 1.78, -D / 2 + 0.14);
    returnPipe.castShadow = true;
    dlcGroup.add(supplyPipe, returnPipe);

    // CNC stainless manifold end-caps & top/bottom facility UQD drop valves
    for (const [mx, col] of [[-W / 2 + 0.085, 0x0284c7], [W / 2 - 0.085, 0xe11d48]]) {
      for (const my of [0.16, 3.40]) {
        const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.032, 16), mats.qdSteel);
        flange.position.set(mx, my, -D / 2 + 0.14);
        dlcGroup.add(flange);
      }
      // Top facility drop UQD valve
      const topUqd = createUQDValve(col, 1.35, mats);
      topUqd.position.set(mx, 3.42, -D / 2 + 0.14);
      dlcGroup.add(topUqd);

      // Stainless pipe clamp collars along height
      for (const cy of [0.75, 1.78, 2.82]) {
        const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.034, 14), mats.chassisSteel);
        clamp.position.set(mx, cy, -D / 2 + 0.14);
        dlcGroup.add(clamp);
      }
    }

    // 18 Pairs of authentic Stäubli UQD quick-disconnect valves feeding every compute tray!
    for (const ty of trayYs) {
      const uqdL = createUQDValve(0x0284c7, 0.85, mats);
      uqdL.rotation.z = -Math.PI / 2;
      uqdL.position.set(-W / 2 + 0.125, ty, -D / 2 + 0.14);

      const uqdR = createUQDValve(0xe11d48, 0.85, mats);
      uqdR.rotation.z = Math.PI / 2;
      uqdR.position.set(W / 2 - 0.125, ty, -D / 2 + 0.14);

      dlcGroup.add(uqdL, uqdR);
    }
    root.add(dlcGroup);
    exp.add(dlcGroup, new THREE.Vector3(0, 0, -0.36));
    tag(dlcGroup, { partId: 'helios_dlc_manifolds', specKey: 'helios_dlc_manifolds', label: 'ORW 双宽直触液冷 (DLC) 冷热总管', subLabel: '18 组 Stäubli UQD 盲插无滴漏快换接头 · 100% 机柜级液冷' });
    interactiveGroups.set('helios_dlc_manifolds', dlcGroup);

    // Animated Coolant Droplets (Supply Blue Up, Return Crimson Down)
    const coolantDrops = [];
    const dropGeo = new THREE.SphereGeometry(0.028, 8, 8);
    const blueGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const redGlow = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (let i = 0; i < 16; i++) {
      const isSupply = i < 8;
      const m = new THREE.Mesh(dropGeo, isSupply ? blueGlow : redGlow);
      root.add(m);
      coolantDrops.push({ m, isSupply, t: (i % 8) / 8 });
    }

    // Animated UALink Fabric Pulses along Rear Orthogonal Spine
    const ualinkPulses = [];
    const pulseGeo = new THREE.SphereGeometry(0.026, 8, 8);
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(pulseGeo, pulseMat);
      root.add(m);
      ualinkPulses.push({ m, col: (i % 7) - 3, t: (i * 0.17) % 1, dir: i % 2 === 0 ? 1 : -1 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0,
      defaultCamera: { pos: new THREE.Vector3(4.25, 2.55, 4.95), target: new THREE.Vector3(0, 1.76, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(4.25, 2.55, 4.95), target: new THREE.Vector3(0, 1.76, 0) },
        front: { pos: new THREE.Vector3(0, 1.82, 5.85), target: new THREE.Vector3(0, 1.76, 0) },
        rear: { pos: new THREE.Vector3(0, 1.86, -5.75), target: new THREE.Vector3(0, 1.76, 0) },
        side: { pos: new THREE.Vector3(5.65, 1.85, 0.1), target: new THREE.Vector3(0, 1.76, 0) },
        top: { pos: new THREE.Vector3(0, 6.65, 0.95), target: new THREE.Vector3(0, 1.6, 0) }
      },
      callouts: [
        { id: 'helios_orw_frame', specKey: 'helios_orw_frame', label: '44 OU OCP ORW 双宽开放机柜', pos: new THREE.Vector3(0, 3.66, 0.68) },
        { id: 'helios_compute_trays', specKey: 'helios_compute_trays', mode: 'compute_tray', label: '18× 4卡计算托盘 (72× MI455X)', pos: new THREE.Vector3(0.42, 2.68, 0.72) },
        { id: 'helios_ualink_switches', specKey: 'helios_ualink_switches', mode: 'open_fabric', label: 'UALink 交换托盘 (260 TB/s 双)', pos: new THREE.Vector3(0, 1.82, 0.74) },
        { id: 'helios_dlc_manifolds', specKey: 'helios_dlc_manifolds', label: '100% DLC 液冷总管 & 50V DC', pos: new THREE.Vector3(-0.88, 1.15, -0.52) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) {
        for (const m of xrayTargets) {
          m.material = on ? mats.rackFrameXray : (m.userData.origMat || carbonMatte);
        }
      },
      update(dt, showCoolant, showFabric) {
        const dlcOffZ = dlcGroup.position.z;
        for (const d of coolantDrops) {
          d.m.visible = showCoolant;
          if (!showCoolant) continue;
          d.t = (d.t + dt * 0.42) % 1;
          const y = d.isSupply ? THREE.MathUtils.lerp(0.24, 3.34, d.t) : THREE.MathUtils.lerp(3.34, 0.24, d.t);
          d.m.position.set(d.isSupply ? -W / 2 + 0.085 : W / 2 - 0.085, y, -D / 2 + 0.14 + dlcOffZ);
        }
        const swOffZ = switchGroup.position.z;
        for (const p of ualinkPulses) {
          p.m.visible = showFabric;
          if (!showFabric) continue;
          p.t = (p.t + dt * 0.62 * p.dir + 1) % 1;
          p.m.position.set(p.col * 0.12, THREE.MathUtils.lerp(0.42, 3.18, p.t), -D / 2 + 0.02 + swOffZ);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 2: HELIOS 4-GPU COMPUTE TRAY (1P:4G)
  // 1× EPYC "Venice" (Zen 6, up to 256 cores) + 4× MI455X EAM + 12× Pensando Vulcano 800G + Cold Plates
  // ===========================================================================
  function buildComputeTray() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    const TW = 2.02, TD = 1.50;

    // Machined Beveled Sled Carrier & 24-Layer HDI Motherboard
    const sledBase = createBeveledBox(TW + 0.08, 0.044, TD + 0.08, 0.032, 0.008, carbonShell);
    sledBase.position.set(0, -0.022, 0);
    // Machined side slide rails & honeycomb front bezel skirt
    for (const sx of [-TW / 2 - 0.042, TW / 2 + 0.042]) {
      const slideRail = createBeveledBox(0.022, 0.072, TD + 0.04, 0.006, 0.003, mats.chassisSteel);
      slideRail.position.set(sx, 0.016, 0);
      root.add(slideRail);
    }
    const pcb = createBeveledBox(TW, 0.028, TD, 0.016, 0.004, mats.pcbBianca);
    pcb.position.set(0, 0.014, 0);

    // Perimeter sled Torx mounting screws
    const sledScrewPos = [];
    for (const sx of [-TW / 2 + 0.06, -0.45, 0.45, TW / 2 - 0.06]) {
      sledScrewPos.push([sx, 0.031, -TD / 2 + 0.05], [sx, 0.031, TD / 2 - 0.05]);
    }
    const sledScrews = createTorxScrewCluster(sledScrewPos, 0.015, mats);
    root.add(sledBase, pcb, sledScrews);

    // Signature CNC-Beveled AMD Crimson Front Tray Pull Handles + Perforated Front Trim
    for (const sx of [-TW / 2 - 0.018, TW / 2 + 0.018]) {
      const handle = createBeveledBox(0.044, 0.098, 0.14, 0.012, 0.005, amdCrimson);
      handle.position.set(sx, 0.036, TD / 2 + 0.048);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.105, 8), mats.qdSteel);
      pin.position.set(sx, 0.036, TD / 2 + 0.015);
      root.add(handle, pin);
    }
    const frontBezelPlate = createBeveledBox(TW - 0.04, 0.092, 0.022, 0.008, 0.003, mats.anodizedObsidian);
    frontBezelPlate.position.set(0, 0.052, TD / 2 + 0.018);
    root.add(frontBezelPlate);

    // 1. 4× AMD Instinct MI455X EAM Modules + Multi-Phase VRM Ferrite Choke Banks
    const gpuGroup = new THREE.Group();
    const gpuXs = [-0.72, -0.24, 0.24, 0.72];
    const eamScrewCoords = [];
    for (const gx of gpuXs) {
      // Beveled EAM Package Substrate
      const sub = createBeveledBox(0.40, 0.024, 0.44, 0.016, 0.004, mats.b300Substrate);
      sub.position.set(gx, 0.042, -0.14);
      gpuGroup.add(sub);

      // Iridescent CDNA 5 Die Array
      const die = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.016, 0.24), mi455xDieMat);
      die.position.set(gx, 0.062, -0.14);
      die.castShadow = true;
      gpuGroup.add(die);

      // 12× Layered HBM4 Mini-Stacks (6 left + 6 right around each MI455X!)
      for (const side of [-0.145, 0.145]) {
        for (let h = 0; h < 6; h++) {
          const hz = -0.14 - 0.125 + h * 0.05;
          const stackBase = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.008, 0.040), mats.copper);
          stackBase.position.set(gx + side, 0.056, hz);
          const stackDie = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.038), hbm4Mat);
          stackDie.position.set(gx + side, 0.066, hz);
          gpuGroup.add(stackBase, stackDie);
        }
      }

      // Dense golden SMD MLCC capacitor ring around each MI455X package
      const mlcc = createDieMLCCRing(0.178, 9, 0.058, mats);
      mlcc.position.set(gx, 0, -0.14);
      mlcc.scale.set(1.02, 1.0, 1.12);
      gpuGroup.add(mlcc);

      // Multi-phase VRM Ferrite Choke + DrMOS + Polymer Cap Bank behind each MI455X EAM!
      const vrmRear = createVRMStageBank(6, 0.062, mats, 'x');
      vrmRear.scale.set(0.88, 0.92, 0.88);
      vrmRear.position.set(gx, 0.028, -0.455);
      gpuGroup.add(vrmRear);

      // Stainless + Crimson EAM Retention Frame + Corner Torx Screw Positions
      const frameF = createBeveledBox(0.416, 0.014, 0.022, 0.005, 0.002, amdCrimson);
      frameF.position.set(gx, 0.054, -0.356);
      const frameB = createBeveledBox(0.416, 0.014, 0.022, 0.005, 0.002, mats.chassisSteel);
      frameB.position.set(gx, 0.054, 0.076);
      gpuGroup.add(frameF, frameB);

      eamScrewCoords.push(
        [gx - 0.185, 0.062, -0.356],
        [gx + 0.185, 0.062, -0.356],
        [gx - 0.185, 0.062, 0.076],
        [gx + 0.185, 0.062, 0.076]
      );
    }
    gpuGroup.add(createTorxScrewCluster(eamScrewCoords, 0.012, mats));
    root.add(gpuGroup);
    exp.add(gpuGroup, new THREE.Vector3(0, 0.12, -0.06));
    tag(gpuGroup, { partId: 'tray_mi455x_quad', specKey: 'tray_mi455x_quad', targetMode: 'mi455x_chip', label: '4× Instinct MI455X EAM 模组', subLabel: '单盘 1.728 TB HBM4 @ 93.2 TB/s · 161.2 PF MXFP4 · 双击拆解单颗芯片' });
    interactiveGroups.set('tray_mi455x_quad', gpuGroup);

    // 2. 1× AMD EPYC "Venice" (SP7 Socket Retention Clamp + Torx Fasteners) + 16× Finned Metallic DDR5 MRDIMMs
    const cpuGroup = new THREE.Group();

    // SP7 Socket Base & Machined Stainless Retention Clamp Frame
    const cpuSock = createBeveledBox(0.32, 0.026, 0.37, 0.016, 0.004, mats.anodizedObsidian);
    cpuSock.position.set(0, 0.041, 0.32);
    const cpuIhs = createBeveledBox(0.245, 0.020, 0.295, 0.010, 0.004, veniceCpuMat);
    cpuIhs.position.set(0, 0.062, 0.32);
    cpuGroup.add(cpuSock, cpuIhs);

    // SP7 Stainless Steel Retention Clamp Rails (open window around Venice IHS)
    const clampT = createBeveledBox(0.326, 0.016, 0.036, 0.006, 0.003, mats.chassisSteel);
    clampT.position.set(0, 0.064, 0.32 - 0.168);
    const clampB = createBeveledBox(0.326, 0.016, 0.036, 0.006, 0.003, mats.chassisSteel);
    clampB.position.set(0, 0.064, 0.32 + 0.168);
    const clampL = createBeveledBox(0.036, 0.016, 0.312, 0.006, 0.003, mats.chassisSteel);
    clampL.position.set(-0.145, 0.064, 0.32);
    const clampR = createBeveledBox(0.036, 0.016, 0.312, 0.006, 0.003, mats.chassisSteel);
    clampR.position.set(0.145, 0.064, 0.32);
    // Crimson anodized SP7 retention actuator tabs
    const sp7Latch = createBeveledBox(0.12, 0.012, 0.018, 0.004, 0.002, amdCrimson);
    sp7Latch.position.set(0, 0.072, 0.32 + 0.168);
    cpuGroup.add(clampT, clampB, clampL, clampR, sp7Latch);

    // 6× Countersunk SP7 Socket Torx Fasteners (authentic AMD SP5/SP7 torque pattern!)
    const sp7Torx = createTorxScrewCluster(
      [
        [-0.145, 0.074, 0.32 - 0.168],
        [0.0, 0.074, 0.32 - 0.168],
        [0.145, 0.074, 0.32 - 0.168],
        [-0.145, 0.074, 0.32 + 0.168],
        [0.0, 0.074, 0.32 + 0.168],
        [0.145, 0.074, 0.32 + 0.168]
      ],
      0.013,
      mats
    );
    cpuGroup.add(sp7Torx);

    // CPU Multi-Phase VRM Bank behind SP7 socket
    const cpuVrm = createVRMStageBank(6, 0.056, mats, 'x');
    cpuVrm.scale.set(0.85, 0.90, 0.85);
    cpuVrm.position.set(0, 0.028, 0.095);
    cpuGroup.add(cpuVrm);

    // 16× Finned Metallic DDR5 ECC MRDIMM Sticks (8 Left + 8 Right of Venice)
    const dimmSlotGeo = new THREE.BoxGeometry(0.022, 0.022, 0.33);
    const dimmBodyGeo = new THREE.BoxGeometry(0.016, 0.088, 0.296);
    const dimmTopBarGeo = new THREE.BoxGeometry(0.018, 0.012, 0.298);
    const dimmClipGeo = new THREE.BoxGeometry(0.020, 0.036, 0.018);

    for (const bankSide of [-1, 1]) {
      for (let d = 0; d < 8; d++) {
        const dx = bankSide * (0.245 + d * 0.042);
        const slot = new THREE.Mesh(dimmSlotGeo, mats.darkPlastic);
        slot.position.set(dx, 0.036, 0.32);

        const body = new THREE.Mesh(dimmBodyGeo, mrdimmHeatsinkMat);
        body.position.set(dx, 0.076, 0.32);
        body.castShadow = true;

        // Micro-finned metallic heatspreader ribs along each MRDIMM top edge
        const finCrown = createSkivedFinArray(0.019, 0.018, 0.285, 16, mats.alFin, 'x');
        finCrown.position.set(dx, 0.122, 0.32);

        const crimsonCap = new THREE.Mesh(dimmTopBarGeo, d % 2 === 0 ? amdCrimson : mats.chassisSteel);
        crimsonCap.position.set(dx, 0.114, 0.32);

        const clipF = new THREE.Mesh(dimmClipGeo, mats.qdSteel);
        clipF.position.set(dx, 0.052, 0.32 + 0.16);
        const clipB = new THREE.Mesh(dimmClipGeo, mats.qdSteel);
        clipB.position.set(dx, 0.052, 0.32 - 0.16);

        cpuGroup.add(slot, body, finCrown, crimsonCap, clipF, clipB);
      }
    }

    // PCIe Gen 6 + Infinity Fabric Coherent Gold Conduits to the 4 MI455X GPUs
    for (const gx of gpuXs) {
      const { mesh: bus } = createSmoothPipe(
        [
          [0, 0.042, 0.15],
          [gx * 0.45, 0.042, 0.11],
          [gx, 0.042, 0.06]
        ],
        0.009,
        mats.nvGold
      );
      cpuGroup.add(bus);
    }
    root.add(cpuGroup);
    exp.add(cpuGroup, new THREE.Vector3(0, 0.24, 0.18));
    tag(cpuGroup, { partId: 'tray_epyc_venice', specKey: 'tray_epyc_venice', label: '1× AMD EPYC "Venice" (6代 Zen 6) + MRDIMM', subLabel: '最高 256 核 · 16× 金属鳍片 DDR5 MRDIMM (≤1.6 TB/s) · SP7 扭矩扣具' });
    interactiveGroups.set('tray_epyc_venice', cpuGroup);

    // 3. 12× AMD Pensando "Vulcano" 800G AI NICs + 12× Front OSFP 800G Cages along Front Bezel
    const nicGroup = new THREE.Group();
    const nicBodyProto = createBeveledBox(0.122, 0.068, 0.17, 0.010, 0.004, carbonShell);
    for (let n = 0; n < 12; n++) {
      const nx = -0.8525 + n * 0.155;
      const card = new THREE.Mesh(nicBodyProto.geometry, carbonShell);
      card.position.set(nx, 0.064, 0.61);
      card.castShadow = true;

      // Skived aluminum NIC heatsink fins
      const nicFins = createSkivedFinArray(0.106, 0.018, 0.142, 10, mats.alFin, 'z');
      nicFins.position.set(nx, 0.104, 0.61);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.008, 0.022), amdCrimson);
      stripe.position.set(nx, 0.102, 0.685);
      nicGroup.add(card, nicFins, stripe);
    }
    // Authentic 12× Pensando Vulcano 800G OSFP Cages arrayed cleanly along Front Bezel!
    const osfpBezelRow = createOSFPCageRow(12, 0.155, mats, 0x38bdf8);
    osfpBezelRow.scale.set(1.0, 1.15, 0.92);
    osfpBezelRow.position.set(0, 0.066, TD / 2 + 0.012);
    nicGroup.add(osfpBezelRow);

    root.add(nicGroup);
    exp.add(nicGroup, new THREE.Vector3(0, 0.18, 0.44));
    tag(nicGroup, { partId: 'tray_vulcano_nics', specKey: 'tray_vulcano_nics', targetMode: 'open_fabric', label: '12× Pensando "Vulcano" 800G AI 网卡 (3/GPU)', subLabel: '12× 前置 OSFP 800G 笼 · Ultra Ethernet (UEC) 19.2 Tb/s 双 · 双击看集群互联' });
    interactiveGroups.set('tray_vulcano_nics', nicGroup);

    // 4. Beveled CNC Copper DLC Cold Plates + Smooth Braided Liquid Hoses + Front Stäubli UQD Couplers
    const coldGroup = new THREE.Group();
    const cpScrewCoords = [];
    for (const gx of gpuXs) {
      const cp = createBeveledBox(0.39, 0.048, 0.42, 0.022, 0.007, mats.copper);
      cp.position.set(gx, 0.118, -0.14);
      const cap = createBeveledBox(0.24, 0.014, 0.26, 0.012, 0.003, amdCrimson);
      cap.position.set(gx, 0.148, -0.14);
      // Machined stainless hose barb elbows on each cold plate
      const barbIn = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.036, 12), mats.qdSteel);
      barbIn.position.set(gx - 0.12, 0.154, -0.29);
      const barbOut = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.036, 12), mats.qdSteel);
      barbOut.position.set(gx + 0.12, 0.154, 0.01);
      coldGroup.add(cp, cap, barbIn, barbOut);

      cpScrewCoords.push(
        [gx - 0.165, 0.146, -0.315],
        [gx + 0.165, 0.146, -0.315],
        [gx - 0.165, 0.146, 0.035],
        [gx + 0.165, 0.146, 0.035]
      );
    }

    // Beveled CNC Copper Cold Plate for EPYC Venice CPU
    const cpuCp = createBeveledBox(0.28, 0.044, 0.32, 0.018, 0.006, mats.copper);
    cpuCp.position.set(0, 0.114, 0.32);
    const cpuCap = createBeveledBox(0.16, 0.012, 0.18, 0.008, 0.003, amdCrimson);
    cpuCap.position.set(0, 0.141, 0.32);
    const cpuBarbL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.032, 12), mats.qdSteel);
    cpuBarbL.position.set(-0.09, 0.148, 0.24);
    const cpuBarbR = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.032, 12), mats.qdSteel);
    cpuBarbR.position.set(0.09, 0.148, 0.40);
    cpScrewCoords.push(
      [-0.115, 0.140, 0.19],
      [0.115, 0.140, 0.19],
      [-0.115, 0.140, 0.45],
      [0.115, 0.140, 0.45]
    );
    coldGroup.add(cpuCp, cpuCap, cpuBarbL, cpuBarbR, createTorxScrewCluster(cpScrewCoords, 0.012, mats));

    // Smooth Braided Liquid Hoses (createSmoothPipe) routing from Front Stäubli UQD Couplers through Cold Plates to Rear Blind-Mate UQDs!
    const supplyHose = createSmoothPipe(
      [
        [-0.955, 0.105, TD / 2 + 0.01],
        [-0.955, 0.165, 0.50],
        [-0.94, 0.168, -0.05],
        [-0.84, 0.168, -0.29],
        [-0.24, 0.168, -0.29],
        [0.36, 0.168, -0.29],
        [0.60, 0.168, -0.29]
      ],
      0.017,
      braidedHoseBlue
    );
    const returnHose = createSmoothPipe(
      [
        [-0.60, 0.168, 0.01],
        [-0.10, 0.168, 0.01],
        [0.42, 0.168, 0.01],
        [0.86, 0.168, 0.01],
        [0.955, 0.168, 0.28],
        [0.955, 0.162, 0.54],
        [0.955, 0.105, TD / 2 + 0.01]
      ],
      0.017,
      braidedHoseRed
    );
    // Dedicated braided branch loop feeding EPYC Venice cold plate
    const cpuSupplyBranch = createSmoothPipe(
      [
        [-0.94, 0.168, 0.12],
        [-0.62, 0.164, 0.22],
        [-0.09, 0.162, 0.24]
      ],
      0.013,
      braidedHoseBlue
    );
    const cpuReturnBranch = createSmoothPipe(
      [
        [0.09, 0.162, 0.40],
        [0.58, 0.164, 0.40],
        [0.955, 0.165, 0.36]
      ],
      0.013,
      braidedHoseRed
    );
    // Rear blind-mate manifold stubs connecting to rack rear ORW manifold
    const rearStubL = createSmoothPipe(
      [
        [-0.86, 0.168, -0.29],
        [-0.88, 0.162, -0.54],
        [-0.88, 0.145, -TD / 2 - 0.01]
      ],
      0.017,
      braidedHoseBlue
    );
    const rearStubR = createSmoothPipe(
      [
        [0.86, 0.168, 0.01],
        [0.88, 0.162, -0.40],
        [0.88, 0.145, -TD / 2 - 0.01]
      ],
      0.017,
      braidedHoseRed
    );
    coldGroup.add(
      supplyHose.mesh,
      returnHose.mesh,
      cpuSupplyBranch.mesh,
      cpuReturnBranch.mesh,
      rearStubL.mesh,
      rearStubR.mesh
    );

    // Front Service Stäubli UQD Couplers (Supply Blue Left + Return Crimson Right on Front Bezel!)
    const frontUqdL = createUQDValve(0x0284c7, 1.15, mats);
    frontUqdL.rotation.x = Math.PI / 2;
    frontUqdL.position.set(-0.955, 0.105, TD / 2 + 0.015);

    const frontUqdR = createUQDValve(0xe11d48, 1.15, mats);
    frontUqdR.rotation.x = Math.PI / 2;
    frontUqdR.position.set(0.955, 0.105, TD / 2 + 0.015);

    // Rear Blind-Mate Stäubli UQD Couplers
    const rearUqdL = createUQDValve(0x0284c7, 1.05, mats);
    rearUqdL.rotation.x = -Math.PI / 2;
    rearUqdL.position.set(-0.88, 0.145, -TD / 2 - 0.01);

    const rearUqdR = createUQDValve(0xe11d48, 1.05, mats);
    rearUqdR.rotation.x = -Math.PI / 2;
    rearUqdR.position.set(0.88, 0.145, -TD / 2 - 0.01);

    coldGroup.add(frontUqdL, frontUqdR, rearUqdL, rearUqdR);
    root.add(coldGroup);
    exp.add(coldGroup, new THREE.Vector3(0, 0.62, 0));
    tag(coldGroup, { partId: 'tray_cold_plates', specKey: 'tray_cold_plates', label: 'CNC 铜质直触液冷冷板 & 盲插水路', subLabel: '编织软管串联 4× MI455X + 1× EPYC Venice · 前后 Stäubli UQD 快换接头' });
    interactiveGroups.set('tray_cold_plates', coldGroup);

    // 5. Rear Blind-Mate UALink Orthogonal Connectors & 50V DC Power Clips
    const dockGroup = new THREE.Group();
    for (let u = 0; u < 8; u++) {
      const ux = -0.62 + u * 0.178;
      const housing = createBeveledBox(0.138, 0.072, 0.105, 0.008, 0.003, mats.anodizedObsidian);
      housing.position.set(ux, 0.055, -TD / 2 - 0.032);
      const contact = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.042, 0.036), ualinkCyan);
      contact.position.set(ux, 0.055, -TD / 2 - 0.074);
      const guidePin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 8), mats.qdSteel);
      guidePin.rotation.x = Math.PI / 2;
      guidePin.position.set(ux + 0.058, 0.055, -TD / 2 - 0.088);
      dockGroup.add(housing, contact, guidePin);
    }
    // Dual 50V DC Blind-Mate Busbar Power Clip Jaws
    for (const px of [-0.75, 0.75]) {
      const shroud = createBeveledBox(0.102, 0.082, 0.12, 0.010, 0.003, mats.darkPlastic);
      shroud.position.set(px, 0.052, -TD / 2 - 0.028);
      const jawL = createBeveledBox(0.024, 0.056, 0.085, 0.004, 0.002, mats.busbarSilverCopper);
      jawL.position.set(px - 0.022, 0.052, -TD / 2 - 0.075);
      const jawR = createBeveledBox(0.024, 0.056, 0.085, 0.004, 0.002, mats.copper);
      jawR.position.set(px + 0.022, 0.052, -TD / 2 - 0.075);
      dockGroup.add(shroud, jawL, jawR);
    }
    root.add(dockGroup);
    exp.add(dockGroup, new THREE.Vector3(0, 0.06, -0.34));
    tag(dockGroup, { partId: 'tray_ualink_dock', specKey: 'tray_ualink_dock', label: '背部 UALink 盲插背板口 & 50V DC 卡爪', subLabel: '单盘 14.4 TB/s 双向 Scale-Up · 50V DC 母排盲插取电' });
    interactiveGroups.set('tray_ualink_dock', dockGroup);

    // Animated Tray Coolant Flow Particles tracing the smooth braided hoses!
    const flowDrops = [];
    const dropGeo = new THREE.SphereGeometry(0.021, 8, 8);
    const blueMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (let i = 0; i < 14; i++) {
      const isBlue = i < 7;
      const m = new THREE.Mesh(dropGeo, isBlue ? blueMat : redMat);
      root.add(m);
      flowDrops.push({ m, isBlue, t: (i % 7) / 7 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.68,
      defaultCamera: { pos: new THREE.Vector3(3.1, 2.25, 3.35), target: new THREE.Vector3(0, 0.28, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(3.1, 2.25, 3.35), target: new THREE.Vector3(0, 0.28, 0) },
        front: { pos: new THREE.Vector3(0, 1.15, 3.85), target: new THREE.Vector3(0, 0.26, 0) },
        rear: { pos: new THREE.Vector3(0, 1.15, -3.85), target: new THREE.Vector3(0, 0.26, 0) },
        side: { pos: new THREE.Vector3(4.05, 1.18, 0), target: new THREE.Vector3(0, 0.28, 0) },
        top: { pos: new THREE.Vector3(0, 4.45, 0.35), target: new THREE.Vector3(0, 0.14, 0) }
      },
      callouts: [
        { id: 'tray_mi455x_quad', specKey: 'tray_mi455x_quad', mode: 'mi455x_chip', label: '4× MI455X (1.728 TB HBM4)', pos: new THREE.Vector3(-0.48, 0.24, -0.16) },
        { id: 'tray_epyc_venice', specKey: 'tray_epyc_venice', label: '1× EPYC Venice (≤256 核 Zen 6)', pos: new THREE.Vector3(0, 0.44, 0.48) },
        { id: 'tray_vulcano_nics', specKey: 'tray_vulcano_nics', mode: 'open_fabric', label: '12× Pensando Vulcano 800G', pos: new THREE.Vector3(0.46, 0.36, 1.02) },
        { id: 'tray_cold_plates', specKey: 'tray_cold_plates', label: 'CNC 铜质直触液冷冷板', pos: new THREE.Vector3(0.55, 0.88, -0.14) },
        { id: 'tray_ualink_dock', specKey: 'tray_ualink_dock', label: 'UALink 盲插 & 50V DC 卡爪', pos: new THREE.Vector3(0, 0.2, -1.04) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, showCoolant) {
        const yOff = coldGroup.position.y;
        for (const d of flowDrops) {
          d.m.visible = showCoolant;
          if (!showCoolant) continue;
          d.t = (d.t + dt * 0.44) % 1;
          const curve = d.isBlue ? supplyHose.curve : returnHose.curve;
          curve.getPoint(d.t, d.m.position);
          d.m.position.y += yOff;
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 3: INSTINCT MI455X 3D CHIPLET EXPLODED VIEW
  // 8× 2nm CDNA 5 XCD + 4× 3nm IOD (Iridescent Silicon) + 12× Layered HBM4 Stacks (432 GB @ 23.3 TB/s)
  // + 3D Interposer + Beveled EAM Substrate + SMD MLCC Ring + Stainless Stiffener Ring + Micro-Channel CNC Copper DLC Lid
  // ===========================================================================
  function buildMi455xChip() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // Layer 1: Beveled EAM Package Substrate + Dense Golden SMD MLCC Ring + Stainless Stiffener Ring with Torx Screws
    const subGroup = new THREE.Group();
    const subBase = createBeveledBox(1.80, 0.058, 1.58, 0.044, 0.008, mats.b300Substrate);
    subBase.position.set(0, 0.029, 0);
    subGroup.add(subBase);

    // Underside gold BGA contact grid shimmer plate
    const bgaPlate = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.008, 1.44), mats.nvGold);
    bgaPlate.position.set(0, -0.003, 0);
    subGroup.add(bgaPlate);

    // Dense Golden SMD MLCC Ceramic Decoupling Capacitor Rings (createDieMLCCRing)
    const mlccOuter = createDieMLCCRing(0.68, 28, 0.063, mats);
    mlccOuter.scale.set(1.16, 1.45, 0.99);
    const mlccInner = createDieMLCCRing(0.64, 24, 0.063, mats);
    mlccInner.scale.set(1.15, 1.35, 0.98);
    subGroup.add(mlccOuter, mlccInner);

    // Machined Stainless Steel Stiffener Ring framing the EAM substrate
    const stiffF = createBeveledBox(1.80, 0.026, 0.056, 0.012, 0.004, mats.chassisSteel);
    stiffF.position.set(0, 0.069, 0.76);
    const stiffB = createBeveledBox(1.80, 0.026, 0.056, 0.012, 0.004, mats.chassisSteel);
    stiffB.position.set(0, 0.069, -0.76);
    const stiffL = createBeveledBox(0.056, 0.026, 1.46, 0.012, 0.004, mats.chassisSteel);
    stiffL.position.set(-0.87, 0.069, 0);
    const stiffR = createBeveledBox(0.056, 0.026, 1.46, 0.012, 0.004, mats.chassisSteel);
    stiffR.position.set(0.87, 0.069, 0);
    // Subtle AMD Crimson anodized bevel trim along front/rear stiffener edges
    for (const sz of [-0.785, 0.785]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.010, 0.012), amdCrimson);
      trim.position.set(0, 0.072, sz);
      subGroup.add(trim);
    }
    // 10× Countersunk Torx Fasteners securing the stainless stiffener ring!
    const stiffScrews = createTorxScrewCluster(
      [
        [-0.84, 0.085, -0.74], [0, 0.085, -0.76], [0.84, 0.085, -0.74],
        [-0.84, 0.085, 0.74], [0, 0.085, 0.76], [0.84, 0.085, 0.74],
        [-0.87, 0.085, -0.32], [-0.87, 0.085, 0.32],
        [0.87, 0.085, -0.32], [0.87, 0.085, 0.32]
      ],
      0.018,
      mats
    );
    subGroup.add(stiffF, stiffB, stiffL, stiffR, stiffScrews);

    root.add(subGroup);
    exp.add(subGroup, new THREE.Vector3(0, -0.18, 0));
    tag(subGroup, { partId: 'chip_substrate', specKey: 'chip_substrate', label: 'EAM 增强型加速器封装基板', subLabel: 'SMD 金色 MLCC 电容阵 + 不锈钢加强框与 Torx 紧固件 · 承载 320B 供电' });
    interactiveGroups.set('chip_substrate', subGroup);

    // Layer 2: 3D Hybrid-Bonded Active Silicon Interposer
    const interposerGroup = new THREE.Group();
    const ipSlab = createBeveledBox(1.50, 0.034, 1.26, 0.018, 0.004, interposerMat);
    ipSlab.position.set(0, 0.092, 0);
    interposerGroup.add(ipSlab);
    // Glowing High-Speed Copper/Cyan Interposer Routing Channels connecting IOD to 12× HBM4
    for (let r = 0; r < 6; r++) {
      const rz = -0.45 + r * 0.18;
      const channel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.006, 0.026), ualinkCyan);
      channel.position.set(0, 0.111, rz);
      const busGuard = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.004, 0.044), mats.copper);
      busGuard.position.set(0, 0.109, rz);
      interposerGroup.add(busGuard, channel);
    }
    root.add(interposerGroup);
    exp.add(interposerGroup, new THREE.Vector3(0, 0.04, 0));
    tag(interposerGroup, { partId: 'chip_interposer', specKey: 'chip_interposer', label: '3D 混合键合超高密度硅中介层', subLabel: '亚微米硅桥接通道 · 支撑 12 栈 HBM4 23.3 TB/s 全速互连' });
    interactiveGroups.set('chip_interposer', interposerGroup);

    // Layer 3: 4× TSMC 3nm Active I/O Dies (IOD Base Layer — Iridescent Silicon Wafer Material!)
    const iodGroup = new THREE.Group();
    for (const ix of [-0.24, 0.24]) {
      for (const iz of [-0.28, 0.28]) {
        const iod = createBeveledBox(0.42, 0.038, 0.48, 0.010, 0.003, iodDieMat);
        iod.position.set(ix, 0.142, iz);
        const microBumpRim = new THREE.Mesh(new THREE.BoxGeometry(0.432, 0.009, 0.492), mats.nvGold);
        microBumpRim.position.set(ix, 0.124, iz);
        iodGroup.add(iod, microBumpRim);
      }
    }
    root.add(iodGroup);
    exp.add(iodGroup, new THREE.Vector3(0, 0.28, 0));
    tag(iodGroup, { partId: 'chip_iod_layer', specKey: 'chip_iod_layer', label: '4× TSMC 3nm 主动 I/O 基础芯粒 (IOD)', subLabel: 'Infinity Cache + 12 路 HBM4 控制器 + UALink 3.6 TB/s SerDes' });
    interactiveGroups.set('chip_iod_layer', iodGroup);

    // Layer 4: 8× TSMC 2nm CDNA 5 Compute Chiplets (XCDs — Iridescent Silicon Wafer Shimmer!)
    const xcdGroup = new THREE.Group();
    for (const cx of [-0.33, -0.14, 0.14, 0.33]) {
      for (const cz of [-0.28, 0.28]) {
        const xcd = createBeveledBox(0.168, 0.034, 0.42, 0.008, 0.003, xcdTileMat);
        xcd.position.set(cx, 0.194, cz);
        // Copper-to-copper 3D hybrid-bond TSV interface underneath each XCD
        const copperBond = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.006, 0.424), mats.copper);
        copperBond.position.set(cx, 0.176, cz);
        const bondGlow = new THREE.Mesh(new THREE.BoxGeometry(0.176, 0.005, 0.428), amdCrimsonGlow);
        bondGlow.position.set(cx, 0.172, cz);
        xcdGroup.add(xcd, copperBond, bondGlow);
      }
    }
    root.add(xcdGroup);
    exp.add(xcdGroup, new THREE.Vector3(0, 0.62, 0));
    tag(xcdGroup, { partId: 'chip_xcd_chiplets', specKey: 'chip_xcd_chiplets', label: '8× TSMC 2nm CDNA 5 计算芯粒 (XCD)', subLabel: '320B 晶体管 · 40.3 PF MXFP4 / 20.1 PF MXFP8 / 5.0 PF BF16 稠密' });
    interactiveGroups.set('chip_xcd_chiplets', xcdGroup);

    // Layer 5: 12× Visibly Layered HBM4 Memory Stacks (6 Left + 6 Right = 432 GB @ 23.3 TB/s!)
    // Each stack displays custom base logic die + 6 distinct stacked DRAM dies separated by metallic TSV edge bands!
    const hbmGroup = new THREE.Group();
    const hbmLeft = new THREE.Group();
    const hbmRight = new THREE.Group();

    const logicBaseGeo = new THREE.BoxGeometry(0.164, 0.016, 0.158);
    const dramTierGeo = new THREE.BoxGeometry(0.154, 0.013, 0.148);
    const tsvBandGeo = new THREE.BoxGeometry(0.159, 0.004, 0.153);
    const hbmTopCapGeo = new THREE.BoxGeometry(0.156, 0.006, 0.150);

    function createHbm4Stack(x, z) {
      const sg = new THREE.Group();
      // Custom Foundry Base Logic Die (HBM4 2048-bit interface)
      const logicBase = new THREE.Mesh(logicBaseGeo, mats.copper);
      logicBase.position.set(x, 0.118, z);
      sg.add(logicBase);

      // 6 Visibly Stacked HBM4 DRAM Silicon Layers + Inter-Layer Metallic TSV Edge Bands
      const tierCount = 6;
      for (let tier = 0; tier < tierCount; tier++) {
        const baseY = 0.132 + tier * 0.0185;
        const tsv = new THREE.Mesh(tsvBandGeo, tier % 2 === 0 ? mats.busbarSilverCopper : mats.nvGold);
        tsv.position.set(x, baseY - 0.004, z);
        const dram = new THREE.Mesh(dramTierGeo, hbm4Mat);
        dram.position.set(x, baseY + 0.004, z);
        dram.castShadow = true;
        sg.add(tsv, dram);
      }

      // Top protective silicon cap + micro cyan edge indicator
      const topCap = new THREE.Mesh(hbmTopCapGeo, ualinkCyan);
      topCap.position.set(x, 0.132 + tierCount * 0.0185 + 0.002, z);
      sg.add(topCap);
      return sg;
    }

    for (let i = 0; i < 6; i++) {
      const z = -0.45 + i * 0.18;
      hbmLeft.add(createHbm4Stack(-0.62, z));
      hbmRight.add(createHbm4Stack(0.62, z));
    }
    hbmGroup.add(hbmLeft, hbmRight);
    root.add(hbmGroup);
    exp.add(hbmLeft, new THREE.Vector3(-0.32, 0.34, 0));
    exp.add(hbmRight, new THREE.Vector3(0.32, 0.34, 0));
    tag(hbmGroup, { partId: 'chip_hbm4_12stacks', specKey: 'chip_hbm4_12stacks', label: '12× HBM4 高带宽显存堆栈 (左6 + 右6)', subLabel: '432 GB @ 23.3 TB/s · 多层硅晶圆与 TSV 金属微凸点 · 比 Rubin 多 +50%！' });
    interactiveGroups.set('chip_hbm4_12stacks', hbmGroup);

    // Layer 6: Beveled Micro-Channel CNC Copper DLC Cold Plate Lid + Stäubli UQD Fittings + Torx Bolts
    const lidGroup = new THREE.Group();
    const lidPlate = createBeveledBox(1.58, 0.068, 1.34, 0.038, 0.010, mats.copper);
    lidPlate.position.set(0, 0.312, 0);
    // Visible machined skived micro-channel copper fins on underside / recessed thermal chamber
    const microChannels = createSkivedFinArray(1.22, 0.024, 0.98, 36, mats.copper, 'x');
    microChannels.position.set(0, 0.274, 0);
    // Recessed Crimson Anodized Top Manifold Frame
    const lidFrameF = createBeveledBox(1.62, 0.028, 0.095, 0.016, 0.005, amdCrimson);
    lidFrameF.position.set(0, 0.346, 0.635);
    const lidFrameB = createBeveledBox(1.62, 0.028, 0.095, 0.016, 0.005, amdCrimson);
    lidFrameB.position.set(0, 0.346, -0.635);
    const lidFrameL = createBeveledBox(0.095, 0.028, 1.18, 0.016, 0.005, amdCrimson);
    lidFrameL.position.set(-0.76, 0.346, 0);
    const lidFrameR = createBeveledBox(0.095, 0.028, 1.18, 0.016, 0.005, amdCrimson);
    lidFrameR.position.set(0.76, 0.346, 0);
    // Top CNC copper manifold distribution cap
    const topChamber = createBeveledBox(1.24, 0.024, 0.98, 0.024, 0.005, mats.copper);
    topChamber.position.set(0, 0.352, 0);

    // Authentic Stäubli UQD Inlet & Outlet Valves on DLC Lid
    const inlet = createUQDValve(0x0284c7, 1.85, mats);
    inlet.position.set(-0.48, 0.365, -0.34);
    const outlet = createUQDValve(0xe11d48, 1.85, mats);
    outlet.position.set(0.48, 0.365, 0.34);

    // 8× Countersunk Torx Bolts locking lid frame
    const lidBolts = createTorxScrewCluster(
      [
        [-0.74, 0.362, -0.62], [0, 0.362, -0.635], [0.74, 0.362, -0.62],
        [-0.74, 0.362, 0.62], [0, 0.362, 0.635], [0.74, 0.362, 0.62],
        [-0.76, 0.362, 0], [0.76, 0.362, 0]
      ],
      0.022,
      mats
    );
    lidGroup.add(lidPlate, microChannels, lidFrameF, lidFrameB, lidFrameL, lidFrameR, topChamber, inlet, outlet, lidBolts);
    root.add(lidGroup);
    exp.add(lidGroup, new THREE.Vector3(0, 1.05, 0));
    tag(lidGroup, { partId: 'chip_lid_coldplate', specKey: 'chip_lid_coldplate', label: 'CNC 铜质微通道直触液冷冷板盖', subLabel: '倒角 CNC 铜微通道鳍片 · 全覆盖 3D XCD 计算热点与 12 栈 HBM4 均温散热' });
    interactiveGroups.set('chip_lid_coldplate', lidGroup);

    // Animated Data Sparks darting between 12× HBM4 and 2nm XCDs
    const sparks = [];
    const sparkGeo = new THREE.SphereGeometry(0.018, 8, 8);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(sparkGeo, sparkMat);
      root.add(m);
      sparks.push({ m, side: i < 6 ? -1 : 1, z: -0.45 + (i % 6) * 0.18, t: (i * 0.19) % 1 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.85,
      defaultCamera: { pos: new THREE.Vector3(2.85, 2.35, 3.05), target: new THREE.Vector3(0, 0.52, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(2.85, 2.35, 3.05), target: new THREE.Vector3(0, 0.52, 0) },
        front: { pos: new THREE.Vector3(0, 0.95, 3.75), target: new THREE.Vector3(0, 0.52, 0) },
        rear: { pos: new THREE.Vector3(0, 0.95, -3.75), target: new THREE.Vector3(0, 0.52, 0) },
        side: { pos: new THREE.Vector3(3.85, 1.05, 0), target: new THREE.Vector3(0, 0.52, 0) },
        top: { pos: new THREE.Vector3(0, 4.35, 0.35), target: new THREE.Vector3(0, 0.3, 0) }
      },
      callouts: [
        { id: 'chip_lid_coldplate', specKey: 'chip_lid_coldplate', label: '铜质微通道液冷冷板盖', pos: new THREE.Vector3(0, 1.48, 0) },
        { id: 'chip_xcd_chiplets', specKey: 'chip_xcd_chiplets', label: '8× 2nm CDNA 5 XCD (40.3 PF)', pos: new THREE.Vector3(0, 0.86, 0.25) },
        { id: 'chip_hbm4_12stacks', specKey: 'chip_hbm4_12stacks', label: '12× HBM4 (432 GB @ 23.3 TB/s)', pos: new THREE.Vector3(0.95, 0.58, 0) },
        { id: 'chip_iod_layer', specKey: 'chip_iod_layer', label: '4× 3nm 主动 I/O 基础芯粒', pos: new THREE.Vector3(-0.35, 0.45, -0.35) },
        { id: 'chip_substrate', specKey: 'chip_substrate', label: 'EAM 增强型封装基板', pos: new THREE.Vector3(0, -0.12, 0.72) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, _coolant, showFabric) {
        const xOff = Math.abs(hbmRight.position.x);
        const yOff = xcdGroup.position.y * 0.55;
        for (const s of sparks) {
          s.m.visible = showFabric;
          if (!showFabric) continue;
          s.t = (s.t + dt * 0.72) % 1;
          const x = THREE.MathUtils.lerp(s.side * (0.62 + xOff), s.side * 0.18, s.t);
          s.m.position.set(x, 0.22 + yOff, s.z);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 4: OPEN STANDARD UALINK (260 TB/s) VS CLOSED NVLINK 6 & ULTRA ETHERNET SCALE-OUT (43.2 TB/s)
  // Interactive 3D Cluster Fabric Architecture Diagram
  // ===========================================================================
  function buildOpenFabric() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // 1. Center-Left: AMD Helios Open UALink / UALoE Single-Hop Switch Core (260 TB/s bi)
    const ualinkGroup = new THREE.Group();
    const coreOct = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.42, 8), carbonShell);
    coreOct.position.set(-0.35, 1.38, 0);
    coreOct.castShadow = true;
    const coreCap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.045, 8), mats.chassisSteel);
    coreCap.position.set(-0.35, 1.605, 0);
    const coreRingTop = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.032, 12, 32), ualinkCyan);
    coreRingTop.rotation.x = Math.PI / 2;
    coreRingTop.position.set(-0.35, 1.59, 0);
    const coreRingBot = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.032, 12, 32), amdCrimsonGlow);
    coreRingBot.rotation.x = Math.PI / 2;
    coreRingBot.position.set(-0.35, 1.17, 0);
    const corePillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.96, 16), mats.copper);
    corePillar.position.set(-0.35, 0.68, 0);
    const coreBasePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.08, 8), mats.anodizedObsidian);
    coreBasePlinth.position.set(-0.35, 0.16, 0);

    // Radial copper/steel UALink optical/copper backplane port collars around octagonal core
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const port = createBeveledBox(0.22, 0.14, 0.05, 0.006, 0.003, mats.brushedDarkMetal);
      port.position.set(-0.35 + Math.cos(a) * 0.54, 1.38, Math.sin(a) * 0.54);
      port.lookAt(-0.35, 1.38, 0);
      ualinkGroup.add(port);
    }
    ualinkGroup.add(coreOct, coreCap, coreRingTop, coreRingBot, corePillar, coreBasePlinth);
    root.add(ualinkGroup);
    exp.add(ualinkGroup, new THREE.Vector3(0, 0.36, 0));
    tag(ualinkGroup, { partId: 'fabric_ualink_core', specKey: 'fabric_ualink_core', label: 'UALink / UALoE 开放 Scale-Up 单跳核心', subLabel: '72× MI455X · 129.6单 / 259.2双 TB/s (标称 260 TB/s)' });
    interactiveGroups.set('fabric_ualink_core', ualinkGroup);

    // 2. 18× Beveled Helios Compute Tray Nodes arranged in a 3D ring around the UALink Core (72× MI455X!)
    const nodesGroup = new THREE.Group();
    const ualinkCurves = [];
    const trayRadius = 1.38;
    const nodeBoxGeo = createBeveledBox(0.27, 0.11, 0.23, 0.014, 0.005, carbonMatte).geometry;
    const nodeCapGeo = createBeveledBox(0.24, 0.022, 0.20, 0.010, 0.003, amdCrimson).geometry;
    const collarGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.036, 8);

    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const nx = -0.35 + Math.cos(ang) * trayRadius;
      const nz = Math.sin(ang) * trayRadius;
      const ny = 0.28 + (i % 2) * 0.16;

      const nodeBox = new THREE.Mesh(nodeBoxGeo, carbonMatte);
      nodeBox.position.set(nx, ny, nz);
      nodeBox.lookAt(-0.35, ny, 0);
      nodeBox.castShadow = true;

      const cap = new THREE.Mesh(nodeCapGeo, amdCrimson);
      cap.position.set(nx, ny + 0.064, nz);
      cap.lookAt(-0.35, ny + 0.064, 0);

      // Tiny copper cold-plate top insert
      const cpMini = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.12), mats.copper);
      cpMini.position.set(nx, ny + 0.078, nz);
      cpMini.lookAt(-0.35, ny + 0.078, 0);
      nodesGroup.add(nodeBox, cap, cpMini);

      // Crisp copper/cyan UALink radial conduit with metallic bulkhead collar
      const { mesh: beam, curve } = createSmoothPipe(
        [
          [nx, ny + 0.065, nz],
          [(-0.35 + nx) * 0.5, 0.96, nz * 0.5],
          [-0.35, 1.35, 0]
        ],
        0.012,
        i % 2 === 0 ? ualinkCyan : mats.copperWire
      );
      ualinkCurves.push(curve);

      const collar = new THREE.Mesh(collarGeo, mats.qdSteel);
      collar.position.set(nx, ny + 0.08, nz);
      nodesGroup.add(beam, collar);
    }
    root.add(nodesGroup);
    exp.add(nodesGroup, new THREE.Vector3(0, -0.10, 0.22));
    tag(nodesGroup, { partId: 'fabric_helios_nodes', specKey: 'helios_compute_trays', targetMode: 'compute_tray', label: '18× Helios 计算托盘阵列 (72× MI455X)', subLabel: '31.104 TB HBM4 · 1.678 PB/s 显存带宽 · 双击看托盘' });
    interactiveGroups.set('fabric_helios_nodes', nodesGroup);

    // 3. Right Stage: Ultra Ethernet (UEC) Scale-Out Leaf-Spine + Beveled Peer AMD Helios Racks
    const uecGroup = new THREE.Group();
    const uecCurves = [];

    // 3 Stacked CNC-Beveled UEC Leaf/Spine Switches with OSFP 800G Cage Rows & Optical Conduits
    for (let s = 0; s < 3; s++) {
      const sy = 0.65 + s * 0.48;
      const sw = createBeveledBox(0.98, 0.23, 0.74, 0.022, 0.007, carbonShell);
      sw.position.set(2.35, sy, 0);
      const swVent = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.016), mats.bezelVent);
      swVent.position.set(2.35, sy, 0.372);
      const swPorts = createOSFPCageRow(8, 0.102, mats, 0x38bdf8);
      swPorts.scale.set(1.0, 1.05, 0.42);
      swPorts.position.set(2.35, sy - 0.01, 0.376);
      const accentBar = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.018, 0.76), uecBlue);
      accentBar.position.set(2.35, sy + 0.088, 0);
      uecGroup.add(sw, swVent, swPorts, accentBar);

      // Multi-strand Ultra Ethernet optical fiber conduit arcing from Helios domain to UEC Spine
      const { mesh: fiber, curve: arc } = createSmoothPipe(
        [
          [0.55, 0.85 + s * 0.25, (s - 1) * 0.45],
          [1.35, 1.58 + s * 0.34, (s - 1) * 0.32],
          [1.88, sy, (s - 1) * 0.18]
        ],
        0.022,
        uecBlue
      );
      uecCurves.push(arc);

      // Companion metallic optical conduit ferrule collars
      const ferIn = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.055, 10), mats.qdSteel);
      ferIn.rotation.z = Math.PI / 2;
      ferIn.position.set(1.86, sy, (s - 1) * 0.18);
      uecGroup.add(fiber, ferIn);
    }

    // Beveled Peer AMD Helios ORW Racks behind UEC Spine showing multi-rack 10,000+ GPU AI Factory scaling
    for (const pz of [-0.95, 0.95]) {
      const peerChassis = createBeveledBox(0.62, 1.48, 0.56, 0.024, 0.008, carbonShell);
      peerChassis.position.set(3.32, 0.74, pz);
      const peerVent = new THREE.Mesh(new THREE.BoxGeometry(0.50, 1.28, 0.018), mats.bezelVent);
      peerVent.position.set(3.32, 0.74, pz + (pz > 0 ? 0.28 : -0.28));
      const peerHeader = createBeveledBox(0.64, 0.09, 0.58, 0.018, 0.005, amdCrimson);
      peerHeader.position.set(3.32, 1.42, pz);
      // Signature crimson vertical side trim rails on each peer Helios rack
      for (const rx of [-0.30, 0.30]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 1.42, 0.026), amdCrimson);
        rail.position.set(3.32 + rx, 0.74, pz + 0.27);
        uecGroup.add(rail);
      }
      // Crisp optical trunk conduit from UEC Spine to each Peer Helios Rack
      const { mesh: peerTrunk } = createSmoothPipe(
        [
          [2.82, 1.15, pz * 0.22],
          [3.06, 1.32, pz * 0.62],
          [3.22, 1.22, pz]
        ],
        0.018,
        uecBlue
      );
      uecGroup.add(peerChassis, peerVent, peerHeader, peerTrunk);
    }
    root.add(uecGroup);
    exp.add(uecGroup, new THREE.Vector3(0.48, 0.12, 0));
    tag(uecGroup, { partId: 'fabric_uec_spine', specKey: 'fabric_uec_spine', label: 'Ultra Ethernet (UEC) 216× 800G 跨柜脊骨', subLabel: 'Pensando Vulcano 800G · 172.8单 / 345.6双 Tb/s (43.2 TB/s 双向 · +50%)' });
    interactiveGroups.set('fabric_uec_spine', uecGroup);

    // 4. Far-Left Reference Pedestal: Beveled NVIDIA Vera Rubin NVL72 Comparison Rack (Closed Proprietary NVLink 6)
    const compareGroup = new THREE.Group();
    const nvX = -2.68, nvZ = -0.55;
    const nvPlinth = createBeveledBox(0.92, 0.08, 0.84, 0.024, 0.007, mats.rackFrame);
    nvPlinth.position.set(nvX, 0.04, nvZ);
    const nvChassis = createBeveledBox(0.78, 1.62, 0.70, 0.024, 0.008, mats.anodizedObsidian);
    nvChassis.position.set(nvX, 0.89, nvZ);
    const nvFrontVent = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.42, 0.018), mats.bezelVent);
    nvFrontVent.position.set(nvX, 0.89, nvZ + 0.352);

    // Champagne-gold & NVIDIA green MGX vertical trim rails
    for (const rx of [-0.37, 0.37]) {
      const goldTrim = createBeveledBox(0.028, 1.56, 0.032, 0.006, 0.003, mats.nvGold);
      goldTrim.position.set(nvX + rx, 0.89, nvZ + 0.35);
      compareGroup.add(goldTrim);
    }
    // Central Proprietary NVLink 6 Switch Bank + Rear Copper Cable Cartridge Spine
    const nvCore = createBeveledBox(0.72, 0.25, 0.73, 0.014, 0.005, mats.nvGreenEmissive);
    nvCore.position.set(nvX, 0.89, nvZ);
    const nvCopperSpine = createBeveledBox(0.46, 1.44, 0.055, 0.010, 0.004, mats.copper);
    nvCopperSpine.position.set(nvX, 0.89, nvZ - 0.365);

    // Subtle green wireframe boundary representing closed proprietary NVLink 6 domain
    const nvWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.96, 1.78, 0.88)),
      new THREE.LineBasicMaterial({ color: 0x76b900, transparent: true, opacity: 0.78 })
    );
    nvWire.position.set(nvX, 0.90, nvZ);
    compareGroup.add(nvPlinth, nvChassis, nvFrontVent, nvCore, nvCopperSpine, nvWire);

    root.add(compareGroup);
    exp.add(compareGroup, new THREE.Vector3(-0.38, 0.08, -0.22));
    tag(compareGroup, { partId: 'fabric_nvlink_compare', specKey: 'fabric_nvlink_compare', label: '对比参照：封闭 NVLink 6 (Vera Rubin NVL72)', subLabel: 'Scale-Up 同 260 TB/s · 但 HBM4 (20.7T) 与 Scale-Out (28.8T) 均低于 Helios' });
    interactiveGroups.set('fabric_nvlink_compare', compareGroup);

    // Animated Data Packets along UALink Scale-Up Beams & Ultra Ethernet Scale-Out Arcs
    const upPackets = [];
    const outPackets = [];
    const pGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const pCyan = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pBlue = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(pGeo, pCyan);
      root.add(m);
      upPackets.push({ m, idx: i, t: (i * 0.13) % 1, dir: i % 2 === 0 ? 1 : -1 });
    }
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(pGeo, pBlue);
      root.add(m);
      outPackets.push({ m, idx: i % 3, t: (i * 0.31) % 1, dir: i % 2 === 0 ? 1 : -1 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.35,
      defaultCamera: { pos: new THREE.Vector3(0.45, 3.65, 6.25), target: new THREE.Vector3(0.15, 0.95, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(0.45, 3.65, 6.25), target: new THREE.Vector3(0.15, 0.95, 0) },
        front: { pos: new THREE.Vector3(0.15, 1.45, 7.1), target: new THREE.Vector3(0.15, 0.95, 0) },
        rear: { pos: new THREE.Vector3(0.15, 1.55, -6.9), target: new THREE.Vector3(0.15, 0.95, 0) },
        side: { pos: new THREE.Vector3(6.8, 1.8, 0.2), target: new THREE.Vector3(0.25, 0.95, 0) },
        top: { pos: new THREE.Vector3(0.15, 7.4, 0.8), target: new THREE.Vector3(0.15, 0.6, 0) }
      },
      callouts: [
        { id: 'fabric_ualink_core', specKey: 'fabric_ualink_core', label: 'UALink 开放单跳核心 (260 TB/s 双)', pos: new THREE.Vector3(-0.35, 2.08, 0) },
        { id: 'fabric_helios_nodes', specKey: 'helios_compute_trays', mode: 'compute_tray', label: '18× 计算托盘 (72× MI455X)', pos: new THREE.Vector3(-0.35, 0.42, 1.62) },
        { id: 'fabric_uec_spine', specKey: 'fabric_uec_spine', label: 'Ultra Ethernet 216× 800G (43.2 TB/s)', pos: new THREE.Vector3(2.85, 1.98, 0) },
        { id: 'fabric_nvlink_compare', specKey: 'fabric_nvlink_compare', label: '对照：封闭 NVLink 6 (Rubin NVL72)', pos: new THREE.Vector3(-3.02, 1.88, -0.78) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, _coolant, showFabric) {
        for (const p of upPackets) {
          p.m.visible = showFabric;
          if (!showFabric) continue;
          p.t = (p.t + dt * 0.62 * p.dir + 1) % 1;
          ualinkCurves[p.idx].getPoint(p.t, p.m.position);
          p.m.position.add(nodesGroup.position);
        }
        for (const p of outPackets) {
          p.m.visible = showFabric;
          if (!showFabric) continue;
          p.t = (p.t + dt * 0.55 * p.dir + 1) % 1;
          uecCurves[p.idx].getPoint(p.t, p.m.position);
          p.m.position.add(uecGroup.position);
        }
      }
    };
  }

  return {
    rack: buildRack(),
    compute_tray: buildComputeTray(),
    mi455x_chip: buildMi455xChip(),
    open_fabric: buildOpenFabric()
  };
}
