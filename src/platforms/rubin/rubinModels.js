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

// Authentic Photorealistic 3D Hardware CAD Models for NVIDIA Vera Rubin NVL72 (VR200 / MGX Gen-2)
// 4 Interactive Views:
//   1. rack: Full 48U Vera Rubin NVL72 Liquid-Cooled Rack
//      (CNC-Beveled MGX Gen-2 Obsidian & Champagne-Gold Frame + Honeycomb Bezels + Front Anodized Blue/Crimson
//       Liquid Manifolds w/ Stäubli UQD Valves + 18× Compute Trays + 9× NVLink 6 Switch Trays w/ OSFP 800G Cages
//       + 800V DC Power Shelf & Laminated Silver-Copper Busbar + Rear Orthogonal Cableless Blind-Mate Spine)
//   2. compute_tray: Cableless Fanless Vera Rubin Compute Tray (Bianca / MGX Gen-2)
//      (Machined Aluminum Sled + 4× Iridescent Rubin Dual-Die GPUs w/ HBM4 & VRM Stage Banks
//       + 2× Brushed-Nickel Vera CPUs w/ Torx Clamps & Vertical SOCAMM LPDDR5X Modules
//       + 8× ConnectX-9 1.6T OSFP Front Cages + 1× BlueField-4 DPU + Liftable CNC Copper Cold Plates w/ Braided Tubes & UQDs)
//   3. rubin_die: Rubin Dual-Die + 8-Stack HBM4 Exploded Package
//      (2× Reticle-Size Iridescent 3nm Rubin Dies + 8× Multi-Layer Laminated 12-Hi HBM4 Stacks w/ Micro-Bump Seams
//       + CoWoS-L Interposer & Dense Golden SMD MLCC Rings + Metallic Stiffener w/ Torx Pins + Beveled Micro-Channel Lid)
//   4. token_pod: 800V DC Dual-Rack NVL144-GPU / Gigawatt AI Factory Pod
//      (2× Beveled NVL72 Racks + 800V DC Power Sidecar & Overhead Laminated Busway vs Legacy 54V Copper Contrast
//       + ConnectX-9 Optical Scale-Out Spine w/ Crisp Optical Trunk Conduits + Facility Warm-Water CDU)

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

export function buildRubinViews(mats) {
  // High-grade PBR custom materials for Vera Rubin NVL72
  const nvGreenGlow = new THREE.MeshStandardMaterial({
    color: 0x76b900, emissive: 0x5c9400, emissiveIntensity: 0.95, metalness: 0.45, roughness: 0.22
  });
  const nvCyanGlow = new THREE.MeshStandardMaterial({
    color: 0x00f5d4, emissive: 0x0891b2, emissiveIntensity: 0.85, metalness: 0.35, roughness: 0.20
  });
  const hvdcGold = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.35,
    metalness: 0.92, roughness: 0.20, clearcoat: 0.32, clearcoatRoughness: 0.22
  });
  const legacyCopper54v = new THREE.MeshPhysicalMaterial({
    color: 0x9a4d2a, metalness: 0.90, roughness: 0.32, clearcoat: 0.12
  });
  const siliconInterposer = new THREE.MeshPhysicalMaterial({
    color: 0x162032, metalness: 0.82, roughness: 0.16,
    clearcoat: 0.80, clearcoatRoughness: 0.10, iridescence: 0.48, iridescenceIOR: 1.55
  });
  const obsidianFrame = mats.anodizedObsidian || new THREE.MeshPhysicalMaterial({
    color: 0x101620, metalness: 0.86, roughness: 0.30, clearcoat: 0.25
  });
  const braidedSupplyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0369a1, metalness: 0.42, roughness: 0.36, clearcoat: 0.38
  });
  const braidedReturnMat = new THREE.MeshPhysicalMaterial({
    color: 0xbe123c, metalness: 0.42, roughness: 0.36, clearcoat: 0.38
  });
  const hbmMicroBumpMat = new THREE.MeshStandardMaterial({
    color: 0xd9b36c, metalness: 0.92, roughness: 0.24
  });
  const opticalJacketCyan = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.28,
    metalness: 0.28, roughness: 0.26, clearcoat: 0.65
  });
  const opticalJacketBlue = new THREE.MeshPhysicalMaterial({
    color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.25,
    metalness: 0.28, roughness: 0.26, clearcoat: 0.65
  });
  const socammPcbMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c3c34, metalness: 0.26, roughness: 0.34, clearcoat: 0.55
  });

  // Iridescent photorealistic silicon dies + brushed nickel Vera CPU IHS
  const rubinDieMat = createSiliconDieMaterial(
    'NVIDIA', 'RUBIN R100', '3nm · 336B · 224 SM', 'HBM4 22 TB/s · NVL6', '#95e600'
  );
  const veraCpuMat = new THREE.MeshPhysicalMaterial({
    map: createCustomChipTexture('NVIDIA', 'VERA CPU', '88-CORE OLYMPUS SMT2', '1.5TB LPDDR5X · C2C', '#a855f7', true),
    bumpMap: mats.graceIHS?.bumpMap || null,
    bumpScale: 0.0026,
    metalness: 0.92,
    roughness: 0.20,
    clearcoat: 0.24,
    clearcoatRoughness: 0.22
  });
  const cx9Mat = createSiliconDieMaterial(
    'NVIDIA', 'CONNECTX-9', '800G × 2 = 1.6 Tb/s', 'QUANTUM-X800 / SP-6', '#00f5d4'
  );
  const bf4Mat = createSiliconDieMaterial(
    'NVIDIA', 'BLUEFIELD-4', '800G DPU · ZERO-TRUST', 'STORAGE & TELEMETRY', '#38bdf8'
  );
  const rackHeaderMat = new THREE.MeshPhysicalMaterial({
    map: createBadgeTexture('NVIDIA', 'VERA RUBIN NVL72 · 48U MGX-2', '#76b900'),
    metalness: 0.52, roughness: 0.26, clearcoat: 0.42
  });
  const hvdcHeaderMat = new THREE.MeshPhysicalMaterial({
    map: createBadgeTexture('800V DC', 'AI FACTORY POWER SIDECAR', '#f59e0b'),
    metalness: 0.52, roughness: 0.26, clearcoat: 0.42
  });

  // Helper: Compact Photorealistic 48U Vera Rubin NVL72 Rack (reused inside token_pod dual-rack view!)
  function createCompactNvl72Rack(rackNum) {
    const g = new THREE.Group();
    const W = 0.88, H = 2.68, D = 1.12;

    // Beveled obsidian rack enclosure + plinth + gold-trimmed crown
    const core = createBeveledBox(W, H - 0.08, D, 0.025, 0.008, obsidianFrame);
    core.position.set(0, H / 2, 0);
    g.add(core);

    const crown = createBeveledBox(W + 0.05, 0.068, D + 0.05, 0.03, 0.01, obsidianFrame);
    crown.position.set(0, H - 0.02, 0);
    const crownGold = createBeveledBox(W + 0.02, 0.018, 0.038, 0.008, 0.004, mats.nvGold);
    crownGold.position.set(0, H + 0.015, D / 2 + 0.012);
    const plinth = createBeveledBox(W + 0.06, 0.065, D + 0.06, 0.025, 0.008, mats.rackFrame);
    plinth.position.set(0, 0.032, 0);
    g.add(crown, crownGold, plinth);

    // Signature NVIDIA Champagne-Gold beveled front vertical rails + honeycomb side accents
    for (const sx of [-W / 2 + 0.02, W / 2 - 0.02]) {
      const trim = createBeveledBox(0.034, H - 0.08, 0.048, 0.008, 0.004, mats.nvGold);
      trim.position.set(sx, H / 2, D / 2 + 0.016);
      g.add(trim);
    }

    // Beveled Header Badge in gold bezel
    const headerBezel = createBeveledBox(W - 0.06, 0.175, 0.042, 0.012, 0.005, mats.nvGold);
    headerBezel.position.set(0, H - 0.12, D / 2 + 0.016);
    const header = new THREE.Mesh(new THREE.BoxGeometry(W - 0.09, 0.145, 0.02), rackHeaderMat);
    header.position.set(0, H - 0.12, D / 2 + 0.032);
    g.add(headerBezel, header);

    // Front anodized vertical liquid manifolds (left blue supply, right crimson return)
    const fPipeGeo = new THREE.CylinderGeometry(0.022, 0.022, H - 0.28, 12);
    const fBlue = new THREE.Mesh(fPipeGeo, mats.coolantBlue);
    fBlue.position.set(-W / 2 + 0.052, H / 2 - 0.04, D / 2 + 0.018);
    const fRed = new THREE.Mesh(fPipeGeo, mats.coolantRed);
    fRed.position.set(W / 2 - 0.052, H / 2 - 0.04, D / 2 + 0.018);
    g.add(fBlue, fRed);

    // Front tray slots: 10 upper compute + 9 center NVLink 6 switch + 8 lower compute + 800V power shelf
    for (let i = 0; i < 10; i++) {
      const y = 2.38 - i * 0.064;
      const tray = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.046, 0.038), mats.bezelVent);
      tray.position.set(0, y, D / 2 + 0.016);
      const cages = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.022, 0.018), mats.qdSteel);
      cages.position.set(0.04, y, D / 2 + 0.035);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.010, 0.014), nvGreenGlow);
      led.position.set(-W / 2 + 0.16, y, D / 2 + 0.038);
      g.add(tray, cages, led);
    }
    for (let i = 0; i < 9; i++) {
      const y = 1.69 - i * 0.062;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.044, 0.042), mats.chassisSteel);
      sw.position.set(0, y, D / 2 + 0.018);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.011, 0.016), nvCyanGlow);
      led.position.set(0, y, D / 2 + 0.040);
      g.add(sw, led);
    }
    for (let i = 0; i < 8; i++) {
      const y = 1.07 - i * 0.064;
      const tray = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.046, 0.038), mats.bezelVent);
      tray.position.set(0, y, D / 2 + 0.016);
      const cages = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.022, 0.018), mats.qdSteel);
      cages.position.set(0.04, y, D / 2 + 0.035);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.010, 0.014), nvGreenGlow);
      led.position.set(-W / 2 + 0.16, y, D / 2 + 0.038);
      g.add(tray, cages, led);
    }

    // Bottom 800V DC Power Shelf with individual gold rectifier bezels
    const pwrFrame = createBeveledBox(W - 0.12, 0.25, 0.055, 0.01, 0.004, mats.brushedDarkMetal);
    pwrFrame.position.set(0, 0.25, D / 2 + 0.015);
    g.add(pwrFrame);
    for (let p = 0; p < 4; p++) {
      const psu = createBeveledBox(0.155, 0.18, 0.032, 0.006, 0.003, hvdcGold);
      psu.position.set(-0.255 + p * 0.17, 0.25, D / 2 + 0.036);
      g.add(psu);
    }

    // Rear Dual Liquid Manifolds + Laminated Silver-Copper 800V Busbar
    const pipeGeo = new THREE.CylinderGeometry(0.030, 0.030, H - 0.20, 12);
    const bluePipe = new THREE.Mesh(pipeGeo, mats.coolantBlue);
    bluePipe.position.set(-W / 2 + 0.09, H / 2, -D / 2 - 0.04);
    const redPipe = new THREE.Mesh(pipeGeo, mats.coolantRed);
    redPipe.position.set(W / 2 - 0.09, H / 2, -D / 2 - 0.04);
    const rearBus = new THREE.Mesh(new THREE.BoxGeometry(0.05, H - 0.32, 0.025), mats.busbarSilverCopper);
    rearBus.position.set(-0.22, H / 2, -D / 2 - 0.02);
    g.add(bluePipe, redPipe, rearBus);

    g.userData.rackNum = rackNum;
    return g;
  }

  // ===========================================================================
  // VIEW 1: FULL 48U VERA RUBIN NVL72 LIQUID-COOLED RACK (MGX GEN-2)
  // ===========================================================================
  function buildRack() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    const W = 0.96, H = 2.76, D = 1.20;

    // CNC-Beveled MGX Gen-2 Obsidian & Champagne-Gold Structural Frame
    const topCap = createBeveledBox(W + 0.06, 0.072, D + 0.06, 0.032, 0.011, obsidianFrame);
    topCap.position.set(0, H + 0.01, 0);

    const topGoldTrim = createBeveledBox(W + 0.03, 0.018, 0.052, 0.008, 0.004, mats.nvGold);
    topGoldTrim.position.set(0, H + 0.038, D / 2 + 0.012);

    const botPlinth = createBeveledBox(W + 0.08, 0.076, D + 0.08, 0.03, 0.01, mats.rackFrame);
    botPlinth.position.set(0, 0.038, 0);

    // 4 Machined Heavy-Duty Leveling Feet
    for (const fx of [-W / 2 + 0.06, W / 2 - 0.06]) {
      for (const fz of [-D / 2 + 0.08, D / 2 - 0.08]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.028, 12), mats.qdSteel);
        foot.position.set(fx, 0.012, fz);
        root.add(foot);
      }
    }

    // CNC-Beveled Side Panels (tracked in xrayTargets)
    const sideL = createBeveledBox(0.026, H - 0.07, D - 0.02, 0.012, 0.004, mats.brushedDarkMetal);
    sideL.position.set(-W / 2 - 0.004, H / 2, 0);
    const sideR = createBeveledBox(0.026, H - 0.07, D - 0.02, 0.012, 0.004, mats.brushedDarkMetal);
    sideR.position.set(W / 2 + 0.004, H / 2, 0);

    // Beveled Header Nameplate framed in Champagne-Gold MGX bezel
    const headerGroup = new THREE.Group();
    const headerFrame = createBeveledBox(W - 0.02, 0.175, 0.048, 0.016, 0.006, mats.nvGold);
    const headerSign = new THREE.Mesh(new THREE.BoxGeometry(W - 0.065, 0.142, 0.022), rackHeaderMat);
    headerSign.position.z = 0.018;
    headerGroup.add(headerFrame, headerSign);
    headerGroup.position.set(0, H - 0.105, D / 2 + 0.022);

    root.add(topCap, topGoldTrim, botPlinth, sideL, sideR, headerGroup);

    // Sculpted Obsidian + Champagne-Gold Front MGX Vertical Rails w/ Hex Honeycomb Strips & Torx Fasteners
    const frontScrewCoords = [];
    for (const sx of [-1, 1]) {
      const rx = sx * (W / 2 - 0.016);
      const goldRail = createBeveledBox(0.032, H - 0.09, 0.056, 0.009, 0.004, mats.nvGold);
      goldRail.position.set(rx, H / 2, D / 2 + 0.022);
      const hexStrip = new THREE.Mesh(new THREE.BoxGeometry(0.016, H - 0.28, 0.016), mats.bezelVent);
      hexStrip.position.set(rx - sx * 0.022, H / 2 - 0.05, D / 2 + 0.030);
      const rearPost = createBeveledBox(0.042, H - 0.08, 0.052, 0.01, 0.004, obsidianFrame);
      rearPost.position.set(sx * (W / 2 - 0.02), H / 2, -D / 2 + 0.02);
      root.add(goldRail, hexStrip, rearPost);

      for (let s = 0; s < 10; s++) {
        frontScrewCoords.push([rx, 0, -(0.22 + s * 0.25)]);
      }
    }
    const frontTorxGroup = new THREE.Group();
    const frontScrewsMesh = createTorxScrewCluster(frontScrewCoords, 0.0085, mats);
    frontScrewsMesh.rotation.x = Math.PI / 2;
    frontTorxGroup.position.set(0, 0, D / 2 + 0.050);
    frontTorxGroup.add(frontScrewsMesh);
    root.add(frontTorxGroup);

    xrayTargets.push(sideL, sideR, topCap);
    exp.add(sideL, new THREE.Vector3(-0.58, 0, 0));
    exp.add(sideR, new THREE.Vector3(0.58, 0, 0));
    exp.add(topCap, new THREE.Vector3(0, 0.36, 0));
    exp.add(topGoldTrim, new THREE.Vector3(0, 0.36, 0));
    exp.add(headerGroup, new THREE.Vector3(0, 0.36, 0.24));

    // Helper: Detailed 1U MGX Gen-2 Vera Rubin Compute Tray inside the Rack
    const trayInnerW = W - 0.18;
    function makeComputeTray(y) {
      const tg = new THREE.Group();

      // CNC-beveled tray chassis body
      const body = createBeveledBox(trayInnerW, 0.050, D - 0.18, 0.014, 0.004, mats.chassisCover);
      body.position.set(0, y, 0.01);
      tg.add(body);

      // Authentic Hexagonal Honeycomb Front Bezel Plate + Left/Right Ejector Latches
      const frontBezel = createBeveledBox(trayInnerW + 0.014, 0.052, 0.032, 0.008, 0.003, mats.bezelVent);
      frontBezel.position.set(0, y, D / 2 - 0.015);
      tg.add(frontBezel);

      for (const lx of [-1, 1]) {
        const latch = createBeveledBox(0.022, 0.044, 0.024, 0.004, 0.002, lx < 0 ? mats.tealLatch : mats.nvGold);
        latch.position.set(lx * (trayInnerW / 2 - 0.006), y, D / 2 + 0.008);
        tg.add(latch);
      }

      // NVIDIA Green Status Bar
      const statusBar = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.011, 0.016), nvGreenGlow);
      statusBar.position.set(-trayInnerW / 2 + 0.068, y + 0.012, D / 2 + 0.006);
      tg.add(statusBar);

      // Authentic 8× ConnectX-9 800G/1.6T OSFP Cage Bank (createOSFPCageRow!)
      const osfpRow = createOSFPCageRow(8, 0.056, mats, 0x38bdf8);
      osfpRow.scale.set(1, 0.54, 0.36);
      osfpRow.position.set(-0.02, y, D / 2 - 0.012);
      tg.add(osfpRow);

      // 1× BlueField-4 DPU Optical Port Cage (Right side)
      const bfRow = createOSFPCageRow(1, 0.058, mats, 0x00f5d4);
      bfRow.scale.set(1.05, 0.54, 0.36);
      bfRow.position.set(0.285, y, D / 2 - 0.012);
      tg.add(bfRow);

      // Machined Copper DLC Cold-Plate Deck visible when trays fan out on explode
      const coldTop = createBeveledBox(trayInnerW - 0.08, 0.012, D - 0.34, 0.012, 0.003, mats.copper);
      coldTop.position.set(0, y + 0.028, 0.01);
      tg.add(coldTop);

      return tg;
    }

    // 1. Upper 10× Vera Rubin Compute Trays (y = 2.47 down to 1.858)
    const upperComputeGroup = new THREE.Group();
    const computeYList = [];
    for (let i = 0; i < 10; i++) {
      const y = 2.47 - i * 0.068;
      computeYList.push(y);
      const tray = makeComputeTray(y);
      upperComputeGroup.add(tray);
      exp.add(tray, new THREE.Vector3(0, (4.5 - i) * 0.022, 0.30 + (i % 2) * 0.18));
    }
    root.add(upperComputeGroup);
    tag(upperComputeGroup, {
      partId: 'rack_compute_upper',
      specKey: 'vr_compute_trays',
      targetMode: 'compute_tray',
      label: '上区 10× Vera Rubin 计算托盘',
      subLabel: '40× Rubin GPU + 20× Vera CPU · 100% 温水液冷 · 双击拆解托盘'
    });
    interactiveGroups.set('rack_compute_upper', upperComputeGroup);

    // 2. Center 9× NVLink 6 L1 Switch Trays (y = 1.74 down to 1.228)
    const switchGroup = new THREE.Group();
    const switchYList = [];
    for (let i = 0; i < 9; i++) {
      const y = 1.74 - i * 0.064;
      switchYList.push(y);
      const sg = new THREE.Group();

      const body = createBeveledBox(trayInnerW, 0.046, D - 0.20, 0.014, 0.004, mats.chassisSteel);
      body.position.set(0, y, 0.01);

      const face = createBeveledBox(trayInnerW + 0.014, 0.048, 0.032, 0.008, 0.003, mats.brushedDarkMetal);
      face.position.set(0, y, D / 2 - 0.015);

      // Left/Right honeycomb EMI vent strips on switch faceplate
      const hexL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.034, 0.014), mats.bezelVent);
      hexL.position.set(-trayInnerW / 2 + 0.045, y, D / 2 + 0.002);
      const hexR = hexL.clone();
      hexR.position.x = trayInnerW / 2 - 0.045;

      // High-density 10× OSFP 800G / NVLink Management Cage Bank
      const swCages = createOSFPCageRow(10, 0.052, mats, 0x00f5d4);
      swCages.scale.set(1, 0.50, 0.36);
      swCages.position.set(0, y, D / 2 - 0.012);

      const cyanStrip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.008, 0.016), nvCyanGlow);
      cyanStrip.position.set(0, y + 0.018, D / 2 + 0.008);

      const swPcb = new THREE.Mesh(new THREE.BoxGeometry(trayInnerW - 0.10, 0.010, D - 0.34), mats.pcbSwitch);
      swPcb.position.set(0, y + 0.025, 0.01);

      sg.add(body, face, hexL, hexR, swCages, cyanStrip, swPcb);
      switchGroup.add(sg);
      exp.add(sg, new THREE.Vector3(0, 0, 0.56 + (i % 2) * 0.12));
    }
    root.add(switchGroup);
    tag(switchGroup, {
      partId: 'rack_nvlink6_switches',
      specKey: 'vr_nvlink6_switches',
      label: '中区 9× NVLink 6 交换托盘',
      subLabel: '非阻塞 72 GPU 全互联 · 129.6单 / 259.2双 TB/s (标称 260 TB/s)'
    });
    interactiveGroups.set('rack_nvlink6_switches', switchGroup);

    // 3. Lower 8× Vera Rubin Compute Trays (y = 1.11 down to 0.634)
    const lowerComputeGroup = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const y = 1.11 - i * 0.068;
      computeYList.push(y);
      const tray = makeComputeTray(y);
      lowerComputeGroup.add(tray);
      exp.add(tray, new THREE.Vector3(0, -(i + 1) * 0.018, 0.30 + (i % 2) * 0.18));
    }
    root.add(lowerComputeGroup);
    tag(lowerComputeGroup, {
      partId: 'rack_compute_lower',
      specKey: 'vr_compute_trays',
      targetMode: 'compute_tray',
      label: '下区 8× Vera Rubin 计算托盘',
      subLabel: '32× Rubin GPU + 16× Vera CPU · 整柜合 72 GPU · 双击拆解托盘'
    });
    interactiveGroups.set('rack_compute_lower', lowerComputeGroup);

    // 4. Bottom 800V DC Power Shelf & Rear 800V DC Laminated Silver-Copper Vertical Busbar
    const powerGroup = new THREE.Group();
    const shelf = createBeveledBox(W - 0.10, 0.35, D - 0.16, 0.018, 0.006, mats.brushedDarkMetal);
    shelf.position.set(0, 0.275, 0.01);
    powerGroup.add(shelf);

    // 6× Beveled 800V DC Solid-State Rectifier Cassettes w/ Honeycomb Intake & Handles
    for (let p = 0; p < 6; p++) {
      const px = -0.325 + p * 0.13;
      const psu = createBeveledBox(0.114, 0.255, 0.056, 0.008, 0.003, hvdcGold);
      psu.position.set(px, 0.275, D / 2 - 0.032);
      const psuVent = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.155, 0.016), mats.bezelVent);
      psuVent.position.set(px, 0.265, D / 2 - 0.002);
      const psuLed = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.010, 0.014), mats.ledAmber);
      psuLed.position.set(px - 0.025, 0.375, D / 2 + 0.002);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.012, 0.022), mats.qdSteel);
      handle.position.set(px, 0.175, D / 2 + 0.008);
      powerGroup.add(psu, psuVent, psuLed, handle);
    }

    // Rear 800V DC Laminated Silver-Copper Vertical Busbar (+ / - insulated laminated stack!)
    const busPos = createBeveledBox(0.056, H - 0.34, 0.016, 0.004, 0.002, mats.busbarSilverCopper);
    busPos.position.set(-0.30, H / 2 + 0.06, -D / 2 + 0.095);
    const busInsulator = new THREE.Mesh(new THREE.BoxGeometry(0.064, H - 0.32, 0.008), mats.darkPlastic);
    busInsulator.position.set(-0.30, H / 2 + 0.06, -D / 2 + 0.082);
    const busNeg = createBeveledBox(0.056, H - 0.34, 0.016, 0.004, 0.002, hvdcGold);
    busNeg.position.set(-0.30, H / 2 + 0.06, -D / 2 + 0.068);
    powerGroup.add(busPos, busInsulator, busNeg);

    // Busbar Tray Power Tap Clamps + Fasteners
    const busClampCoords = [];
    for (let i = 0; i < 18; i++) {
      const y = computeYList[i];
      const tap = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.018, 0.044), mats.qdSteel);
      tap.position.set(-0.30, y, -D / 2 + 0.082);
      powerGroup.add(tap);
      busClampCoords.push([-0.30, 0, y]);
    }
    const busTorx = createTorxScrewCluster(busClampCoords, 0.008, mats);
    busTorx.rotation.x = -Math.PI / 2;
    busTorx.position.set(0, 0, -D / 2 + 0.056);
    powerGroup.add(busTorx);

    root.add(powerGroup);
    exp.add(powerGroup, new THREE.Vector3(-0.32, -0.18, 0.14));
    tag(powerGroup, {
      partId: 'rack_power_800v',
      specKey: 'vr_power_800v',
      targetMode: 'token_pod',
      label: '800V DC 高压直流电源框 & 母排',
      subLabel: '固定 kW 官方未披露 (OEM ~180–230+ kW) · 双击看 800V 工厂'
    });
    interactiveGroups.set('rack_power_800v', powerGroup);

    // 5. Rear Cableless Orthogonal NVLink 6 Blind-Mate Cartridge Spine w/ Torx Fastener Grids
    const backplaneGroup = new THREE.Group();
    const bpPlate = createBeveledBox(W - 0.24, 2.12, 0.058, 0.016, 0.005, mats.pcbBianca);
    bpPlate.position.set(0.03, 1.54, -D / 2 + 0.04);
    backplaneGroup.add(bpPlate);

    // Outer Armored CNC EMI Spine Frame + Vertical Rib Stiffeners
    const bpShield = createBeveledBox(W - 0.18, 2.18, 0.022, 0.018, 0.004, mats.chassisSteel);
    bpShield.position.set(0.03, 1.54, -D / 2 - 0.010);
    backplaneGroup.add(bpShield);

    for (const rx of [-0.31, -0.10, 0.16, 0.37]) {
      const rib = createBeveledBox(0.026, 2.16, 0.034, 0.004, 0.002, mats.brushedDarkMetal);
      rib.position.set(rx, 1.54, -D / 2 - 0.024);
      backplaneGroup.add(rib);
    }

    // 27 Rows of Precision Orthogonal Blind-Mate NVLink 6 Connector Cartridges
    const allSpineY = [...computeYList.slice(0, 10), ...switchYList, ...computeYList.slice(10)];
    for (let r = 0; r < allSpineY.length; r++) {
      const y = allSpineY[r];
      const isSw = r >= 10 && r < 19;
      const shroud = createBeveledBox(0.46, 0.032, 0.048, 0.005, 0.002, mats.darkPlastic);
      shroud.position.set(0.03, y, -D / 2 + 0.002);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.014, 0.056),
        isSw ? nvCyanGlow : mats.nvGold
      );
      blade.position.set(0.03, y, -D / 2 - 0.008);
      backplaneGroup.add(shroud, blade);
    }

    // Dense Torx Fastener Grid across the Rear Blind-Mate Cartridge Spine
    const spineTorxCoords = [];
    for (const rx of [-0.31, -0.10, 0.16, 0.37]) {
      for (let row = 0; row < 16; row++) {
        const y = 0.56 + row * 0.132;
        spineTorxCoords.push([rx, 0, y]);
      }
    }
    const spineTorx = createTorxScrewCluster(spineTorxCoords, 0.0085, mats);
    spineTorx.rotation.x = -Math.PI / 2;
    spineTorx.position.set(0, 0, -D / 2 - 0.042);
    backplaneGroup.add(spineTorx);

    root.add(backplaneGroup);
    exp.add(backplaneGroup, new THREE.Vector3(0, 0, -0.58));
    tag(backplaneGroup, {
      partId: 'rack_backplane',
      specKey: 'vr_cableless_backplane',
      label: '背部 NVLink 6 无缆盲插背板',
      subLabel: 'Cableless Blind-Mate · 承载 259.2 ≈ 260 TB/s 双向全互联'
    });
    interactiveGroups.set('rack_backplane', backplaneGroup);

    // 6. Front-Mounted Anodized Blue (Supply) & Crimson (Return) Vertical Liquid Manifolds + Stäubli UQD Valves!
    const manifoldGroup = new THREE.Group();
    const frontSupplyX = -W / 2 + 0.058;
    const frontReturnX = W / 2 - 0.058;
    const frontManifoldZ = D / 2 - 0.032;

    const colGeo = new THREE.CylinderGeometry(0.028, 0.028, H - 0.28, 16);
    const frontSupplyCol = new THREE.Mesh(colGeo, mats.coolantBlue);
    frontSupplyCol.position.set(frontSupplyX, H / 2 - 0.04, frontManifoldZ);
    const frontReturnCol = new THREE.Mesh(colGeo, mats.coolantRed);
    frontReturnCol.position.set(frontReturnX, H / 2 - 0.04, frontManifoldZ);
    manifoldGroup.add(frontSupplyCol, frontReturnCol);

    // Top & Bottom CNC Manifold End-Cap Distribution Blocks
    for (const my of [0.14, H - 0.16]) {
      const capL = createBeveledBox(0.072, 0.064, 0.072, 0.012, 0.004, mats.qdSteel);
      capL.position.set(frontSupplyX, my, frontManifoldZ);
      const capR = createBeveledBox(0.072, 0.064, 0.072, 0.012, 0.004, mats.qdSteel);
      capR.position.set(frontReturnX, my, frontManifoldZ);
      manifoldGroup.add(capL, capR);
    }

    // Real Stäubli UQD Quick-Disconnect Couplers (createUQDValve) at EVERY Tray (18 Compute + 9 Switch = 27 pairs!)
    for (const y of allSpineY) {
      const uqdL = createUQDValve(0x0284c7, 0.56, mats);
      uqdL.rotation.z = -Math.PI / 2; // points +X toward tray inlet
      uqdL.position.set(frontSupplyX + 0.016, y, frontManifoldZ + 0.004);
      const uqdR = createUQDValve(0xe11d48, 0.56, mats);
      uqdR.rotation.z = Math.PI / 2;  // points -X toward tray return
      uqdR.position.set(frontReturnX - 0.016, y, frontManifoldZ + 0.004);
      manifoldGroup.add(uqdL, uqdR);
    }

    // Secondary Rear Facility Riser Manifolds linked via overhead smooth braided elbows
    const rearColGeo = new THREE.CylinderGeometry(0.034, 0.034, H - 0.20, 16);
    const rearSupplyCol = new THREE.Mesh(rearColGeo, mats.coolantBlue);
    rearSupplyCol.position.set(-W / 2 + 0.065, H / 2, -D / 2 - 0.072);
    const rearReturnCol = new THREE.Mesh(rearColGeo, mats.coolantRed);
    rearReturnCol.position.set(W / 2 - 0.065, H / 2, -D / 2 - 0.072);
    manifoldGroup.add(rearSupplyCol, rearReturnCol);

    const supplyBridge = createSmoothPipe([
      [frontSupplyX, H - 0.16, frontManifoldZ],
      [frontSupplyX, H - 0.04, frontManifoldZ - 0.14],
      [-W / 2 + 0.065, H - 0.04, -D / 2 + 0.06],
      [-W / 2 + 0.065, H - 0.12, -D / 2 - 0.072]
    ], 0.020, braidedSupplyMat);
    const returnBridge = createSmoothPipe([
      [frontReturnX, H - 0.16, frontManifoldZ],
      [frontReturnX, H - 0.04, frontManifoldZ - 0.14],
      [W / 2 - 0.065, H - 0.04, -D / 2 + 0.06],
      [W / 2 - 0.065, H - 0.12, -D / 2 - 0.072]
    ], 0.020, braidedReturnMat);
    manifoldGroup.add(supplyBridge.mesh, returnBridge.mesh);

    root.add(manifoldGroup);
    exp.add(manifoldGroup, new THREE.Vector3(0, 0, 0.28));
    tag(manifoldGroup, {
      partId: 'rack_manifolds',
      specKey: 'vr_dlc_manifolds',
      label: '100% 温水直触液冷分水器 (DLC)',
      subLabel: '前置阳极蓝供 / 红回立式歧管 + Stäubli UQD 快接头 · 零托盘风扇'
    });
    interactiveGroups.set('rack_manifolds', manifoldGroup);

    // Animated Coolant Particles (Blue rising front supply, Red descending front return)
    const coolantParticles = [];
    const pGeo = new THREE.SphereGeometry(0.021, 8, 8);
    const pBlueMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const pRedMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    for (let i = 0; i < 16; i++) {
      const isSupply = i < 8;
      const m = new THREE.Mesh(pGeo, isSupply ? pBlueMat : pRedMat);
      root.add(m);
      coolantParticles.push({ m, isSupply, t: (i % 8) / 8 });
    }

    // Animated NVLink 6 Backplane Signal Pulses
    const nvSignals = [];
    const sGeo = new THREE.SphereGeometry(0.023, 8, 8);
    const sMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(sGeo, sMat);
      root.add(m);
      nvSignals.push({ m, x: -0.18 + (i % 4) * 0.135, t: (i * 0.19) % 1, dir: i % 2 === 0 ? 1 : -1 });
    }

    return {
      root,
      interactiveGroups,
      xrayTargets,
      defaultExplode: 0,
      defaultCamera: { pos: new THREE.Vector3(3.65, 2.55, 4.25), target: new THREE.Vector3(0, 1.38, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(3.65, 2.55, 4.25), target: new THREE.Vector3(0, 1.38, 0) },
        front: { pos: new THREE.Vector3(0, 1.45, 4.9), target: new THREE.Vector3(0, 1.38, 0) },
        rear: { pos: new THREE.Vector3(0, 1.48, -4.9), target: new THREE.Vector3(0, 1.38, 0) },
        side: { pos: new THREE.Vector3(4.8, 1.48, 0.15), target: new THREE.Vector3(0, 1.38, 0) },
        top: { pos: new THREE.Vector3(0, 5.4, 0.75), target: new THREE.Vector3(0, 1.2, 0) }
      },
      callouts: [
        { id: 'rack_compute_upper', specKey: 'vr_compute_trays', mode: 'compute_tray', label: '18× 计算托盘 (72 Rubin + 36 Vera)', pos: new THREE.Vector3(0, 2.25, 0.65) },
        { id: 'rack_nvlink6_switches', specKey: 'vr_nvlink6_switches', label: '9× NVLink 6 交换托盘 (260 TB/s)', pos: new THREE.Vector3(0, 1.48, 0.66) },
        { id: 'rack_backplane', specKey: 'vr_cableless_backplane', label: '无缆盲插背板 (Cableless)', pos: new THREE.Vector3(0, 1.62, -0.74) },
        { id: 'rack_power_800v', specKey: 'vr_power_800v', mode: 'token_pod', label: '800V DC 电源框 (OEM ~180–230+ kW)', pos: new THREE.Vector3(-0.35, 0.28, 0.65) },
        { id: 'rack_manifolds', specKey: 'vr_dlc_manifolds', label: '100% 温水液冷歧管 + UQD (零风扇)', pos: new THREE.Vector3(0.50, 1.25, 0.62) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) {
        sideL.material = on ? mats.rackFrameXray : mats.brushedDarkMetal;
        sideR.material = on ? mats.rackFrameXray : mats.brushedDarkMetal;
        topCap.material = on ? mats.rackFrameXray : obsidianFrame;
      },
      update(dt, showCoolant, showNvlink) {
        for (const p of coolantParticles) {
          p.m.visible = showCoolant;
          if (!showCoolant) continue;
          p.t = (p.t + dt * 0.42) % 1;
          const y = p.isSupply ? THREE.MathUtils.lerp(0.18, H - 0.18, p.t) : THREE.MathUtils.lerp(H - 0.18, 0.18, p.t);
          const x = p.isSupply ? frontSupplyX : frontReturnX;
          p.m.position.set(x, y, frontManifoldZ + 0.025 + manifoldGroup.position.z);
        }
        for (const s of nvSignals) {
          s.m.visible = showNvlink;
          if (!showNvlink) continue;
          s.t = (s.t + dt * 0.62 * s.dir + 1) % 1;
          const y = THREE.MathUtils.lerp(0.62, 2.46, s.t);
          s.m.position.set(s.x, y, -D / 2 - 0.036 + backplaneGroup.position.z);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 2: CABLELESS FANLESS VERA RUBIN COMPUTE TRAY (BIANCA / MGX GEN-2)
  // ===========================================================================
  function buildComputeTray() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    const W = 1.66, D = 1.52;

    // Machined Aluminum MGX Gen-2 Tray Sled + Anodized Side Guide Rails + Front Latches
    const trayPan = createBeveledBox(W + 0.08, 0.038, D + 0.08, 0.032, 0.008, mats.chassisSteel);
    trayPan.position.set(0, -0.022, 0);
    root.add(trayPan);

    for (const sx of [-1, 1]) {
      const sideRail = createBeveledBox(0.038, 0.082, D + 0.06, 0.01, 0.004, obsidianFrame);
      sideRail.position.set(sx * (W / 2 + 0.022), 0.022, 0);
      const ejector = createBeveledBox(0.036, 0.064, 0.062, 0.008, 0.003, sx < 0 ? mats.tealLatch : mats.nvGold);
      ejector.position.set(sx * (W / 2 + 0.022), 0.028, D / 2 + 0.05);
      root.add(sideRail, ejector);
    }

    // Front Honeycomb EMI Bulkhead Strip
    const frontBulkhead = createBeveledBox(W, 0.066, 0.024, 0.008, 0.003, mats.bezelVent);
    frontBulkhead.position.set(0, 0.026, D / 2 + 0.024);
    root.add(frontBulkhead);

    // 24-Layer HDI Bianca Gen-2 Motherboard + Perimeter Torx Fasteners
    const pcb = createBeveledBox(W - 0.02, 0.026, D - 0.02, 0.018, 0.004, mats.pcbBianca);
    pcb.position.set(0, 0.012, 0);
    root.add(pcb);

    const pcbScrews = [];
    for (const sx of [-0.76, -0.25, 0.25, 0.76]) {
      for (const sz of [-0.68, 0.02, 0.68]) {
        pcbScrews.push([sx, 0.028, sz]);
      }
    }
    root.add(createTorxScrewCluster(pcbScrews, 0.012, mats));

    // 1. 4× Iridescent Rubin Dual-Die GPUs + HBM4 + Dedicated VRM Power Stage Banks
    const gpuGroup = new THREE.Group();
    const gpuPositions = [
      [-0.54, 0.20], [-0.18, 0.20],
      [0.18, 0.20], [0.54, 0.20]
    ];
    for (const [gx, gz] of gpuPositions) {
      // Beveled CoWoS-L Organic Substrate + Metallic Stiffener Frame
      const sub = createBeveledBox(0.28, 0.020, 0.31, 0.012, 0.004, mats.b300Substrate);
      sub.position.set(gx, 0.036, gz);
      gpuGroup.add(sub);

      // Miniature SMD MLCC perimeter capacitor ring around each Rubin package
      const miniMlcc = createDieMLCCRing(0.125, 8, 0.049, mats);
      miniMlcc.position.set(gx, 0, gz);
      miniMlcc.scale.set(1.0, 1.0, 1.08);
      gpuGroup.add(miniMlcc);

      // Dual Reticle-Size Iridescent 3nm Rubin Dies
      for (const dx of [-0.045, 0.045]) {
        const die = createBeveledBox(0.082, 0.016, 0.172, 0.005, 0.002, rubinDieMat);
        die.position.set(gx + dx, 0.054, gz);
        gpuGroup.add(die);
      }
      // Coherent NV-HBI bridge seam
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.155), nvGreenGlow);
      bridge.position.set(gx, 0.052, gz);
      gpuGroup.add(bridge);

      // 8× HBM4 Stacks (4 left, 4 right) w/ silver top caps
      for (const sx of [-0.106, 0.106]) {
        for (let h = 0; h < 4; h++) {
          const hz = gz - 0.072 + h * 0.048;
          const hbm = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.016, 0.034), mats.hbmStack);
          hbm.position.set(gx + sx, 0.053, hz);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.003, 0.035), mats.qdSteel);
          cap.position.set(gx + sx, 0.062, hz);
          gpuGroup.add(hbm, cap);
        }
      }

      // Authentic Multi-Phase VRM Power Stage Bank (ferrite chokes + DrMOS + solid polymer caps) below each GPU!
      const gpuVrm = createVRMStageBank(6, 0.092, mats, 'x');
      gpuVrm.scale.set(0.46, 0.56, 0.46);
      gpuVrm.position.set(gx, 0.026, gz + 0.205);
      gpuGroup.add(gpuVrm);
    }

    // Flanking Heavy VRM Banks on Left & Right Edges of GPU Row
    for (const sx of [-0.74, 0.74]) {
      const sideVrm = createVRMStageBank(7, 0.088, mats, 'z');
      sideVrm.scale.set(0.48, 0.58, 0.48);
      sideVrm.position.set(sx, 0.026, 0.20);
      gpuGroup.add(sideVrm);
    }

    root.add(gpuGroup);
    exp.add(gpuGroup, new THREE.Vector3(0, 0.14, 0.05));
    tag(gpuGroup, {
      partId: 'tray_rubin_gpus',
      specKey: 'vr_rubin_gpu',
      targetMode: 'rubin_die',
      label: '4× NVIDIA Rubin 双芯 GPU (HBM4)',
      subLabel: '每卡 288 GB @ 22.0 TB/s · 双击进入 Rubin 3nm 双芯封装爆炸图'
    });
    interactiveGroups.set('tray_rubin_gpus', gpuGroup);

    // 2. 2× Brushed-Nickel Vera CPUs w/ Torx Clamp Screws + VRM Banks + Vertical SOCAMM LPDDR5X Modules
    const veraGroup = new THREE.Group();
    for (const vx of [-0.36, 0.36]) {
      // Machined stainless steel bolster plate & retention frame
      const cpuBase = createBeveledBox(0.26, 0.020, 0.26, 0.014, 0.004, mats.chassisSteel);
      cpuBase.position.set(vx, 0.036, -0.25);

      // Brushed Nickel Vera CPU IHS (beveled!)
      const cpuIhs = createBeveledBox(0.205, 0.018, 0.205, 0.012, 0.004, veraCpuMat);
      cpuIhs.position.set(vx, 0.055, -0.25);
      veraGroup.add(cpuBase, cpuIhs);

      // Torx Clamp Screws around Vera CPU retention frame (8-point authentic bolster pattern)
      const clampCoords = [];
      for (const cx of [-0.112, 0, 0.112]) {
        for (const cz of [-0.112, 0.112]) {
          clampCoords.push([vx + cx, 0.049, -0.25 + cz]);
        }
      }
      clampCoords.push([vx - 0.112, 0.049, -0.25], [vx + 0.112, 0.049, -0.25]);
      veraGroup.add(createTorxScrewCluster(clampCoords, 0.010, mats));

      // Dedicated VRM Power Stage Bank above each Vera CPU
      const cpuVrm = createVRMStageBank(6, 0.088, mats, 'x');
      cpuVrm.scale.set(0.45, 0.54, 0.45);
      cpuVrm.position.set(vx, 0.026, -0.44);
      veraGroup.add(cpuVrm);

      // Vertical SOCAMM LPDDR5X Modular Memory Blades flanking each Vera CPU (1.5 TB per CPU = 3 TB/tray)
      for (const sx of [-0.205, 0.205]) {
        for (let m = 0; m < 4; m++) {
          const mz = -0.355 + m * 0.070;
          // Socket rail on PCB
          const sock = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.012, 0.018), mats.darkPlastic);
          sock.position.set(vx + sx, 0.030, mz);
          // Upright vertical SOCAMM PCB blade
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.052, 0.008), socammPcbMat);
          blade.position.set(vx + sx, 0.060, mz);
          // Anodized purple-silver thermal spreader jacket on vertical SOCAMM module
          const jacket = createBeveledBox(0.102, 0.042, 0.016, 0.003, 0.002, mats.purpleAccent);
          jacket.position.set(vx + sx, 0.064, mz);
          // Retention clip ears
          const clipL = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.034, 0.014), mats.qdSteel);
          clipL.position.set(vx + sx - 0.056, 0.050, mz);
          const clipR = clipL.clone();
          clipR.position.x = vx + sx + 0.056;
          veraGroup.add(sock, blade, jacket, clipL, clipR);
        }
      }

      // NVLink-C2C high-speed bus traces connecting Vera to its 2 Rubin GPUs
      const c2cBus = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.007, 0.13), nvGreenGlow);
      c2cBus.position.set(vx, 0.028, -0.025);
      veraGroup.add(c2cBus);
    }
    root.add(veraGroup);
    exp.add(veraGroup, new THREE.Vector3(0, 0.18, -0.05));
    tag(veraGroup, {
      partId: 'tray_vera_cpus',
      specKey: 'vr_vera_cpu',
      label: '2× Vera CPU + 3 TB SOCAMM LPDDR5X',
      subLabel: '单颗 88 核 Olympus (SMT2 176线程) · 1.8 TB/s 双向 C2C'
    });
    interactiveGroups.set('tray_vera_cpus', veraGroup);

    // 3. 8× NVIDIA ConnectX-9 1.6T SuperNIC ASICs + Front OSFP 1.6T Cage Bank (createOSFPCageRow!)
    const cx9Group = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const x = -0.64 + i * 0.162;
      const sub = createBeveledBox(0.134, 0.014, 0.168, 0.006, 0.002, mats.b300Substrate);
      sub.position.set(x, 0.032, 0.56);
      const nic = createBeveledBox(0.096, 0.014, 0.112, 0.005, 0.002, cx9Mat);
      nic.position.set(x, 0.045, 0.56);
      cx9Group.add(sub, nic);
    }
    // Real 8× ConnectX-9 1.6T OSFP Front Cages with EMI Bezel, Pull Tabs & LEDs
    const cx9OsfpRow = createOSFPCageRow(8, 0.162, mats, 0x00f5d4);
    cx9OsfpRow.scale.set(0.95, 0.86, 0.92);
    cx9OsfpRow.position.set(-0.073, 0.050, 0.725);
    cx9Group.add(cx9OsfpRow);

    root.add(cx9Group);
    exp.add(cx9Group, new THREE.Vector3(0, 0.22, 0.24));
    tag(cx9Group, {
      partId: 'tray_cx9_nics',
      specKey: 'vr_cx9_bf4',
      label: '8× ConnectX-9 SuperNIC (1.6 Tb/s/GPU)',
      subLabel: '2× 800G/卡 · 单盘 6.4单 / 12.8双 Tb/s 东西向光网络'
    });
    interactiveGroups.set('tray_cx9_nics', cx9Group);

    // 4. 1× NVIDIA BlueField-4 800G DPU (Front-Right Corner) + Cobalt OSFP Cages
    const bf4Group = new THREE.Group();
    const dpuSub = createBeveledBox(0.20, 0.016, 0.22, 0.008, 0.003, mats.b300Substrate);
    dpuSub.position.set(0.68, 0.034, 0.54);
    const dpu = createBeveledBox(0.145, 0.018, 0.155, 0.006, 0.003, bf4Mat);
    dpu.position.set(0.68, 0.048, 0.54);
    const bfCages = createOSFPCageRow(2, 0.088, mats, 0x38bdf8);
    bfCages.scale.set(0.92, 0.86, 0.92);
    bfCages.position.set(0.68, 0.050, 0.725);
    bf4Group.add(dpuSub, dpu, bfCages);

    root.add(bf4Group);
    exp.add(bf4Group, new THREE.Vector3(0.24, 0.24, 0.24));
    tag(bf4Group, {
      partId: 'tray_bf4_dpu',
      specKey: 'vr_bf4_dpu',
      label: '1× BlueField-4 800G DPU',
      subLabel: '800 Gb/s 单向 / 1.6 Tb/s 双向南北向存储与零信任卸载'
    });
    interactiveGroups.set('tray_bf4_dpu', bf4Group);

    // 5. Rear Cableless Blind-Mate NVLink 6 + 800V DC Edge Connectors
    const rearIoGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const bx = -0.46 + i * 0.19;
      const shroud = createBeveledBox(0.165, 0.048, 0.082, 0.006, 0.003, mats.darkPlastic);
      shroud.position.set(bx, 0.048, -D / 2 - 0.02);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.016, 0.095), nvCyanGlow);
      blade.position.set(bx, 0.048, -D / 2 - 0.032);
      rearIoGroup.add(shroud, blade);
    }
    // Laminated silver-copper 800V DC blind-mate power clip + guide pins
    const pwrClip = createBeveledBox(0.13, 0.052, 0.095, 0.008, 0.003, mats.busbarSilverCopper);
    pwrClip.position.set(-0.69, 0.050, -D / 2 - 0.022);
    const pwrGold = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.018, 0.108), hvdcGold);
    pwrGold.position.set(-0.69, 0.050, -D / 2 - 0.030);
    for (const gx of [-0.79, 0.74]) {
      const guidePin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.09, 12), mats.qdSteel);
      guidePin.rotation.x = Math.PI / 2;
      guidePin.position.set(gx, 0.046, -D / 2 - 0.038);
      rearIoGroup.add(guidePin);
    }
    rearIoGroup.add(pwrClip, pwrGold);

    root.add(rearIoGroup);
    exp.add(rearIoGroup, new THREE.Vector3(0, 0.08, -0.30));
    tag(rearIoGroup, {
      partId: 'tray_blindmate_io',
      specKey: 'vr_cableless_backplane',
      label: '尾部 NVLink 6 & 800V 盲插背板口',
      subLabel: '无缆滑入自动对准：14.4 TB/s 双向 NVLink 6 + 800V DC'
    });
    interactiveGroups.set('tray_blindmate_io', rearIoGroup);

    // 6. Liftable CNC-Milled Copper Micro-Channel Cold Plate Assembly + Braided Smooth Liquid Tubes + Front Stäubli UQDs!
    const coldPlateGroup = new THREE.Group();

    // Main CNC-Beveled Copper GPU Micro-Channel Cold Plate Bar (4× Rubin GPUs)
    const gpuPlate = createBeveledBox(1.44, 0.038, 0.35, 0.022, 0.007, mats.copper);
    gpuPlate.position.set(0, 0.100, 0.20);
    coldPlateGroup.add(gpuPlate);

    // Individual CNC machined micro-channel plenum caps & Torx retention screws on each GPU cold block
    const cpScrewCoords = [];
    for (const [gx, gz] of gpuPositions) {
      const plenum = createBeveledBox(0.24, 0.018, 0.25, 0.012, 0.004, mats.qdSteel);
      plenum.position.set(gx, 0.124, gz);
      coldPlateGroup.add(plenum);
      for (const ox of [-0.10, 0.10]) {
        for (const oz of [-0.105, 0.105]) {
          cpScrewCoords.push([gx + ox, 0.135, gz + oz]);
        }
      }
    }

    // 2× Vera CPU CNC-Beveled Copper Cold Plates w/ Torx Clamp Screws
    for (const vx of [-0.36, 0.36]) {
      const cpuPlate = createBeveledBox(0.32, 0.034, 0.30, 0.018, 0.006, mats.copper);
      cpuPlate.position.set(vx, 0.100, -0.25);
      const cpuCap = createBeveledBox(0.21, 0.016, 0.21, 0.010, 0.003, mats.qdSteel);
      cpuCap.position.set(vx, 0.122, -0.25);
      coldPlateGroup.add(cpuPlate, cpuCap);
      for (const ox of [-0.085, 0.085]) {
        for (const oz of [-0.085, 0.085]) {
          cpScrewCoords.push([vx + ox, 0.133, -0.25 + oz]);
        }
      }
    }

    // Front ConnectX-9 & BlueField-4 CNC Copper Cold-Plate Strip
    const nicPlate = createBeveledBox(1.50, 0.026, 0.19, 0.014, 0.005, mats.copper);
    nicPlate.position.set(0.02, 0.094, 0.55);
    coldPlateGroup.add(nicPlate);
    coldPlateGroup.add(createTorxScrewCluster(cpScrewCoords, 0.009, mats));

    // Smooth Braided PTFE Coolant Supply (Blue) & Return (Red) Tubes (createSmoothPipe!)
    const supplyTrunk = createSmoothPipe([
      [-0.78, 0.085, 0.78],
      [-0.78, 0.132, 0.62],
      [-0.78, 0.134, 0.20],
      [-0.78, 0.134, -0.25],
      [-0.68, 0.130, -0.62]
    ], 0.020, braidedSupplyMat);
    const returnTrunk = createSmoothPipe([
      [0.78, 0.085, 0.78],
      [0.78, 0.132, 0.62],
      [0.78, 0.134, 0.20],
      [0.78, 0.134, -0.25],
      [0.68, 0.130, -0.62]
    ], 0.020, braidedReturnMat);

    // Smooth stainless cross-distribution feeder tubes feeding NICs, GPUs, and Vera CPUs
    const crossNic = createSmoothPipe([
      [-0.78, 0.132, 0.55],
      [-0.38, 0.138, 0.55],
      [0.38, 0.138, 0.55],
      [0.78, 0.132, 0.55]
    ], 0.013, mats.qdSteel);
    const crossGpu = createSmoothPipe([
      [-0.78, 0.134, 0.20],
      [-0.40, 0.146, 0.20],
      [0.40, 0.146, 0.20],
      [0.78, 0.134, 0.20]
    ], 0.016, mats.qdSteel);
    const crossCpu = createSmoothPipe([
      [-0.78, 0.134, -0.25],
      [-0.36, 0.142, -0.25],
      [0.36, 0.142, -0.25],
      [0.78, 0.134, -0.25]
    ], 0.014, mats.qdSteel);
    coldPlateGroup.add(supplyTrunk.mesh, returnTrunk.mesh, crossNic.mesh, crossGpu.mesh, crossCpu.mesh);

    // Front-Mounted Stäubli UQD Quick-Disconnect Couplers (Blue Supply Left, Crimson Return Right)
    const frontUqdSupply = createUQDValve(0x0284c7, 0.92, mats);
    frontUqdSupply.rotation.x = Math.PI / 2;
    frontUqdSupply.position.set(-0.78, 0.085, 0.78);
    const frontUqdReturn = createUQDValve(0xe11d48, 0.92, mats);
    frontUqdReturn.rotation.x = Math.PI / 2;
    frontUqdReturn.position.set(0.78, 0.085, 0.78);
    coldPlateGroup.add(frontUqdSupply, frontUqdReturn);

    root.add(coldPlateGroup);
    exp.add(coldPlateGroup, new THREE.Vector3(0, 0.70, 0));
    tag(coldPlateGroup, {
      partId: 'tray_coldplate',
      specKey: 'vr_tray_coldplate',
      label: '全覆盖 100% DLC 微通道铜冷板',
      subLabel: '零风扇温水直触液冷 · 覆盖 4× Rubin + 2× Vera + 8× CX-9 + BF-4'
    });
    interactiveGroups.set('tray_coldplate', coldPlateGroup);

    // Animated Warm-Water Coolant Particles inside Braided Cold Plate Loops
    const flowParticles = [];
    const fpGeo = new THREE.SphereGeometry(0.022, 8, 8);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(fpGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      coldPlateGroup.add(m);
      flowParticles.push({ m, t: i / 12 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.72,
      defaultCamera: { pos: new THREE.Vector3(2.85, 2.32, 3.15), target: new THREE.Vector3(0, 0.28, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(2.85, 2.32, 3.15), target: new THREE.Vector3(0, 0.28, 0) },
        front: { pos: new THREE.Vector3(0, 1.15, 3.75), target: new THREE.Vector3(0, 0.26, 0) },
        rear: { pos: new THREE.Vector3(0, 1.15, -3.75), target: new THREE.Vector3(0, 0.26, 0) },
        side: { pos: new THREE.Vector3(3.75, 1.18, 0), target: new THREE.Vector3(0, 0.26, 0) },
        top: { pos: new THREE.Vector3(0, 4.2, 0.35), target: new THREE.Vector3(0, 0.12, 0) }
      },
      callouts: [
        { id: 'tray_coldplate', specKey: 'vr_tray_coldplate', label: '100% DLC 全覆盖铜冷板 (已上浮)', pos: new THREE.Vector3(0, 0.94, 0.22) },
        { id: 'tray_rubin_gpus', specKey: 'vr_rubin_gpu', mode: 'rubin_die', label: '4× Rubin 双芯 GPU (22 TB/s/卡)', pos: new THREE.Vector3(-0.35, 0.26, 0.28) },
        { id: 'tray_vera_cpus', specKey: 'vr_vera_cpu', label: '2× Vera CPU (176核 · 3TB LPDDR5X)', pos: new THREE.Vector3(0.35, 0.30, -0.28) },
        { id: 'tray_cx9_nics', specKey: 'vr_cx9_bf4', label: '8× ConnectX-9 (1.6 Tb/s/卡)', pos: new THREE.Vector3(-0.22, 0.32, 0.90) },
        { id: 'tray_bf4_dpu', specKey: 'vr_bf4_dpu', label: '1× BlueField-4 800G DPU', pos: new THREE.Vector3(0.86, 0.34, 0.84) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, showCoolant) {
        const cCool = new THREE.Color(0x38bdf8);
        const cWarm = new THREE.Color(0xfb7185);
        for (const p of flowParticles) {
          p.m.visible = showCoolant;
          if (!showCoolant) continue;
          p.t = (p.t + dt * 0.45) % 1;
          if (p.t < 0.34) {
            const k = p.t / 0.34;
            supplyTrunk.curve.getPoint(k, p.m.position);
            p.m.position.y += 0.025;
          } else if (p.t < 0.66) {
            const k = (p.t - 0.34) / 0.32;
            crossGpu.curve.getPoint(k, p.m.position);
            p.m.position.y += 0.022;
          } else {
            const k = 1 - (p.t - 0.66) / 0.34;
            returnTrunk.curve.getPoint(k, p.m.position);
            p.m.position.y += 0.025;
          }
          p.m.material.color.lerpColors(cCool, cWarm, p.t);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 3: RUBIN DUAL-DIE + 8-STACK HBM4 EXPLODED PACKAGE
  // ===========================================================================
  function buildRubinDie() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // 1. CoWoS-L Organic Substrate + Dense Golden SMD MLCC Bypass Rings + Interposer + Metallic Stiffener Ring
    const cowosGroup = new THREE.Group();
    const substrate = createBeveledBox(1.86, 0.064, 1.62, 0.042, 0.010, mats.b300Substrate);
    substrate.position.set(0, -0.052, 0);
    cowosGroup.add(substrate);

    // Pin-1 Gold Chamfer Corner Fiducial on Substrate
    const fiducial = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 3), mats.nvGold);
    fiducial.position.set(-0.82, -0.016, 0.70);
    fiducial.rotation.y = Math.PI / 4;
    cowosGroup.add(fiducial);

    // Dense Golden SMD MLCC Bypass Capacitor Rings (createDieMLCCRing!)
    const outerMlcc = createDieMLCCRing(0.76, 22, -0.012, mats);
    outerMlcc.scale.set(1.06, 1.65, 0.92);
    const innerMlcc = createDieMLCCRing(0.71, 18, -0.012, mats);
    innerMlcc.scale.set(1.04, 1.65, 0.88);
    cowosGroup.add(outerMlcc, innerMlcc);

    // CNC Metallic Stiffener Ring Framing the CoWoS-L Interposer w/ Torx Alignment Pins
    const stiffH = 0.038;
    const stiffY = 0.004;
    const barN = createBeveledBox(1.76, stiffH, 0.082, 0.010, 0.004, mats.chassisSteel);
    barN.position.set(0, stiffY, -0.73);
    const barS = barN.clone();
    barS.position.z = 0.73;
    const barW = createBeveledBox(0.082, stiffH, 1.38, 0.010, 0.004, mats.chassisSteel);
    barW.position.set(-0.84, stiffY, 0);
    const barE = barW.clone();
    barE.position.x = 0.84;
    cowosGroup.add(barN, barS, barW, barE);

    const stiffTorxCoords = [
      [-0.84, stiffY + 0.022, -0.73], [0, stiffY + 0.022, -0.73], [0.84, stiffY + 0.022, -0.73],
      [-0.84, stiffY + 0.022, 0.73], [0, stiffY + 0.022, 0.73], [0.84, stiffY + 0.022, 0.73],
      [-0.84, stiffY + 0.022, 0], [0.84, stiffY + 0.022, 0]
    ];
    cowosGroup.add(createTorxScrewCluster(stiffTorxCoords, 0.022, mats));

    // CoWoS-L RDL Silicon Interposer Slab
    const interposer = createBeveledBox(1.48, 0.042, 1.20, 0.020, 0.006, siliconInterposer);
    interposer.position.set(0, 0.032, 0);
    cowosGroup.add(interposer);

    // Embedded Local Silicon Interconnect (LSI) High-Density Bridges (Center NV-HBI + 8× HBM4 PHY Bridges)
    const centerBridge = createBeveledBox(0.14, 0.018, 0.88, 0.005, 0.002, mats.nvGold);
    centerBridge.position.set(0, 0.056, 0);
    cowosGroup.add(centerBridge);
    for (const bx of [-0.46, 0.46]) {
      for (let h = 0; h < 4; h++) {
        const hz = -0.36 + h * 0.24;
        const hbmBridge = createBeveledBox(0.10, 0.016, 0.19, 0.004, 0.002, nvCyanGlow);
        hbmBridge.position.set(bx, 0.056, hz);
        cowosGroup.add(hbmBridge);
      }
    }

    root.add(cowosGroup);
    exp.add(cowosGroup, new THREE.Vector3(0, -0.22, 0));
    tag(cowosGroup, {
      partId: 'die_cowos_l',
      specKey: 'vr_cowos_l',
      label: 'CoWoS-L 硅中介层 & 有机基板',
      subLabel: 'RDL + LSI 局部硅桥 + 金色 MLCC 退耦环 + 金属加强框'
    });
    interactiveGroups.set('die_cowos_l', cowosGroup);

    // 2. 2× Reticle-Size Iridescent TSMC 3nm Rubin Compute Dies (336B Transistors, 224 SMs, 896 Tensor Cores)
    const twinDieGroup = new THREE.Group();
    for (const dx of [-0.225, 0.225]) {
      // Micro-bump underfill interface slab beneath each compute die
      const underfill = new THREE.Mesh(new THREE.BoxGeometry(0.398, 0.010, 0.928), hbmMicroBumpMat);
      underfill.position.set(dx, 0.095, 0);
      // Chamfered iridescent 3nm Rubin Silicon Die!
      const die = createBeveledBox(0.392, 0.052, 0.922, 0.012, 0.005, rubinDieMat);
      die.position.set(dx, 0.126, 0);
      twinDieGroup.add(underfill, die);
    }
    // Glowing High-Bandwidth Die-to-Die Coherent NV-HBI Bridge
    const d2dGlow = createBeveledBox(0.058, 0.022, 0.80, 0.005, 0.002, nvGreenGlow);
    d2dGlow.position.set(0, 0.118, 0);
    twinDieGroup.add(d2dGlow);

    root.add(twinDieGroup);
    exp.add(twinDieGroup, new THREE.Vector3(0, 0.26, 0));
    tag(twinDieGroup, {
      partId: 'die_compute_twin',
      specKey: 'vr_rubin_silicon',
      label: '2× 光罩级 3nm Rubin 计算硅片',
      subLabel: '336B 晶体管 · 224 SM · 896 Tensor Cores · 35 PF 稠 / 50 PF 稀'
    });
    interactiveGroups.set('die_compute_twin', twinDieGroup);

    // 3. 8× Multi-Layer Laminated HBM4 12-Hi Die Stacks (Distinct Stacked Silicon Wafers + Micro-Bump Seams!)
    const hbm4Group = new THREE.Group();
    const layersPerStack = 6; // 6 distinct visible laminated dual-die tiers (= 12-Hi stack silhouette!)
    const totalLayers = 8 * layersPerStack;

    const waferGeo = new THREE.BoxGeometry(0.184, 0.0095, 0.174);
    const bumpGeo = new THREE.BoxGeometry(0.176, 0.0038, 0.166);
    const waferInst = new THREE.InstancedMesh(waferGeo, mats.hbmStack, totalLayers);
    const bumpInst = new THREE.InstancedMesh(bumpGeo, hbmMicroBumpMat, totalLayers);
    waferInst.castShadow = true;
    waferInst.receiveShadow = true;

    const _m = new THREE.Object3D();
    let idx = 0;
    for (const side of [-1, 1]) {
      for (let h = 0; h < 4; h++) {
        const z = -0.36 + h * 0.24;
        const x = side * 0.595;

        // Active 2048-bit HBM4 Logic Base Die
        const baseLogic = createBeveledBox(0.194, 0.016, 0.184, 0.006, 0.002, nvCyanGlow);
        baseLogic.position.set(x, 0.090, z);
        hbm4Group.add(baseLogic);

        // Stacked DRAM silicon wafer tiers alternating with golden copper-bump TSV seams
        for (let l = 0; l < layersPerStack; l++) {
          const baseY = 0.103 + l * 0.0138;
          _m.position.set(x, baseY, z);
          _m.rotation.set(0, 0, 0);
          _m.scale.set(1, 1, 1);
          _m.updateMatrix();
          bumpInst.setMatrixAt(idx, _m.matrix);

          _m.position.set(x, baseY + 0.0066, z);
          _m.updateMatrix();
          waferInst.setMatrixAt(idx, _m.matrix);
          idx++;
        }

        // Precision Thermal Top Silicon/Nickel Cap
        const topRim = createBeveledBox(0.186, 0.008, 0.176, 0.005, 0.002, mats.qdSteel);
        topRim.position.set(x, 0.103 + layersPerStack * 0.0138 + 0.004, z);
        hbm4Group.add(topRim);
      }
    }
    waferInst.instanceMatrix.needsUpdate = true;
    bumpInst.instanceMatrix.needsUpdate = true;
    hbm4Group.add(waferInst, bumpInst);

    root.add(hbm4Group);
    exp.add(hbm4Group, new THREE.Vector3(0, 0.14, 0));
    tag(hbm4Group, {
      partId: 'die_hbm4_stacks',
      specKey: 'vr_hbm4_memory',
      label: '8× HBM4 12-Hi 叠层显存堆栈 (288 GB)',
      subLabel: '22.0 TB/s 单卡带宽 (2.75× GB300 HBM3e) · 2048-bit 微凸点堆叠'
    });
    interactiveGroups.set('die_hbm4_stacks', hbm4Group);

    // 4. NVLink 6 SerDes I/O Bridges (North & South edges of CoWoS-L interposer)
    const serdesGroup = new THREE.Group();
    for (const sz of [-0.53, 0.53]) {
      for (let s = 0; s < 4; s++) {
        const bx = -0.33 + s * 0.22;
        const phyBase = createBeveledBox(0.176, 0.026, 0.092, 0.006, 0.002, mats.hbmStack);
        phyBase.position.set(bx, 0.102, sz);
        const phyBar = new THREE.Mesh(new THREE.BoxGeometry(0.156, 0.012, 0.044), mats.ledBlue);
        phyBar.position.set(bx, 0.118, sz);
        serdesGroup.add(phyBase, phyBar);
      }
    }
    root.add(serdesGroup);
    exp.add(serdesGroup, new THREE.Vector3(0, 0.06, 0));
    tag(serdesGroup, {
      partId: 'die_nvlink6_serdes',
      specKey: 'vr_nvlink6_serdes',
      label: 'NVLink 6 高速 SerDes 桥接阵',
      subLabel: '单卡 1.8单 / 3.6双 TB/s (14.4单 / 28.8双 Tb/s)'
    });
    interactiveGroups.set('die_nvlink6_serdes', serdesGroup);

    // 5. Beveled Micro-Channel Direct-Liquid Copper Cold-Plate Lid w/ Skived Internal Channels & UQD Ports
    const lidGroup = new THREE.Group();
    const coldLid = createBeveledBox(1.62, 0.088, 1.36, 0.042, 0.014, mats.copper);
    coldLid.position.set(0, 0.275, 0);
    lidGroup.add(coldLid);

    // Exposed CNC-machined copper micro-channel array recessed in top manifold window
    const microFins = createSkivedFinArray(0.76, 0.022, 0.88, 28, mats.copper, 'x');
    microFins.position.set(0, 0.324, 0);
    const colBarN = createBeveledBox(0.90, 0.020, 0.055, 0.008, 0.003, mats.qdSteel);
    colBarN.position.set(0, 0.325, -0.47);
    const colBarS = colBarN.clone(); colBarS.position.z = 0.47;
    const colBarW = createBeveledBox(0.055, 0.020, 0.89, 0.008, 0.003, mats.qdSteel);
    colBarW.position.set(-0.425, 0.325, 0);
    const colBarE = colBarW.clone(); colBarE.position.x = 0.425;
    lidGroup.add(microFins, colBarN, colBarS, colBarW, colBarE);

    // Perimeter Torx Lid Fasteners
    const lidTorx = [
      [-0.68, 0.324, -0.56], [0.68, 0.324, -0.56],
      [-0.68, 0.324, 0.56], [0.68, 0.324, 0.56],
      [-0.68, 0.324, 0], [0.68, 0.324, 0]
    ];
    lidGroup.add(createTorxScrewCluster(lidTorx, 0.022, mats));

    // Stäubli-Style Anodized Inlet (Blue) & Outlet (Crimson) Coolant Nozzles
    const inletUqd = createUQDValve(0x0284c7, 1.85, mats);
    inletUqd.position.set(-0.58, 0.335, 0);
    const outletUqd = createUQDValve(0xe11d48, 1.85, mats);
    outletUqd.position.set(0.58, 0.335, 0);
    lidGroup.add(inletUqd, outletUqd);

    root.add(lidGroup);
    exp.add(lidGroup, new THREE.Vector3(0, 0.72, 0));
    tag(lidGroup, {
      partId: 'die_lid_coldplate',
      specKey: 'vr_tray_coldplate',
      label: '精密微通道直触液冷顶盖',
      subLabel: '100% 温水 DLC 微通道直压 3nm 双光罩芯片'
    });
    interactiveGroups.set('die_lid_coldplate', lidGroup);

    // Animated HBM4 <-> Rubin Die data pulses
    const hbmPulses = [];
    const hpGeo = new THREE.SphereGeometry(0.022, 8, 8);
    const hpMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(hpGeo, hpMat);
      root.add(m);
      hbmPulses.push({ m, side: i < 4 ? -1 : 1, z: -0.36 + (i % 4) * 0.24, t: (i * 0.21) % 1 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.78,
      defaultCamera: { pos: new THREE.Vector3(2.65, 2.25, 2.95), target: new THREE.Vector3(0, 0.28, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(2.65, 2.25, 2.95), target: new THREE.Vector3(0, 0.28, 0) },
        front: { pos: new THREE.Vector3(0, 0.95, 3.45), target: new THREE.Vector3(0, 0.26, 0) },
        rear: { pos: new THREE.Vector3(0, 0.95, -3.45), target: new THREE.Vector3(0, 0.26, 0) },
        side: { pos: new THREE.Vector3(3.45, 0.98, 0), target: new THREE.Vector3(0, 0.26, 0) },
        top: { pos: new THREE.Vector3(0, 3.95, 0.35), target: new THREE.Vector3(0, 0.15, 0) }
      },
      callouts: [
        { id: 'die_lid_coldplate', specKey: 'vr_tray_coldplate', label: '100% DLC 微通道冷板顶盖', pos: new THREE.Vector3(0, 1.12, 0) },
        { id: 'die_compute_twin', specKey: 'vr_rubin_silicon', label: '2× 3nm 光罩级硅片 (336B)', pos: new THREE.Vector3(0, 0.45, 0.22) },
        { id: 'die_hbm4_stacks', specKey: 'vr_hbm4_memory', label: '8× HBM4 12-Hi (288 GB @ 22 TB/s)', pos: new THREE.Vector3(0.65, 0.34, 0.12) },
        { id: 'die_nvlink6_serdes', specKey: 'vr_nvlink6_serdes', label: 'NVLink 6 SerDes (3.6 TB/s 双)', pos: new THREE.Vector3(0, 0.22, 0.62) },
        { id: 'die_cowos_l', specKey: 'vr_cowos_l', label: 'CoWoS-L 中介层 & MLCC 环', pos: new THREE.Vector3(-0.74, -0.18, 0.44) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, _coolant, showNvlink) {
        for (const p of hbmPulses) {
          p.m.visible = showNvlink;
          if (!showNvlink) continue;
          p.t = (p.t + dt * 0.9) % 1;
          const x = THREE.MathUtils.lerp(p.side * 0.56, p.side * 0.24, p.t);
          p.m.position.set(x, 0.14 + twinDieGroup.position.y * 0.65, p.z);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 4: 800V DC DUAL-RACK NVL144-GPU / GIGAWATT AI FACTORY POD
  // ===========================================================================
  function buildTokenPod() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // 1. Left & Right Beveled Vera Rubin NVL72 Racks (72 + 72 = 144 Rubin GPUs!)
    const rackA = createCompactNvl72Rack('#1');
    rackA.position.set(-1.38, 0, 0);
    root.add(rackA);
    exp.add(rackA, new THREE.Vector3(-0.42, 0, 0.18));
    tag(rackA, {
      partId: 'pod_rack_a',
      specKey: 'rack_overview',
      targetMode: 'rack',
      label: '左柜：Vera Rubin NVL72 #1 (72× GPU)',
      subLabel: '2.52 EF 稠 / 3.60 EF 稀 · 20.736 TB HBM4 · 双击进入单柜'
    });
    interactiveGroups.set('pod_rack_a', rackA);

    const rackB = createCompactNvl72Rack('#2');
    rackB.position.set(1.38, 0, 0);
    root.add(rackB);
    exp.add(rackB, new THREE.Vector3(0.42, 0, 0.18));
    tag(rackB, {
      partId: 'pod_rack_b',
      specKey: 'rack_overview',
      targetMode: 'rack',
      label: '右柜：Vera Rubin NVL72 #2 (72× GPU)',
      subLabel: '双柜合体 144 GPU · 5.04 EF 稠 / 7.20 EF 稀 · 双击进入单柜'
    });
    interactiveGroups.set('pod_rack_b', rackB);

    // 2. Central 800V DC Power Sidecar + Visible Overhead 800V DC Busway Copper Bars + Legacy 54V Contrast
    const powerSidecarGroup = new THREE.Group();
    const sidecarBody = createBeveledBox(0.78, 2.58, 1.08, 0.026, 0.008, obsidianFrame);
    sidecarBody.position.set(0, 1.29, 0);
    const sidecarCrown = createBeveledBox(0.82, 0.064, 1.12, 0.028, 0.009, mats.brushedDarkMetal);
    sidecarCrown.position.set(0, 2.59, 0);
    const sidecarGoldTrim = createBeveledBox(0.80, 0.018, 0.042, 0.006, 0.003, hvdcGold);
    sidecarGoldTrim.position.set(0, 2.615, 0.54);
    powerSidecarGroup.add(sidecarBody, sidecarCrown, sidecarGoldTrim);

    // Beveled Gold-Framed 800V DC Header Sign
    const scHeaderFrame = createBeveledBox(0.74, 0.175, 0.042, 0.012, 0.004, hvdcGold);
    scHeaderFrame.position.set(0, 2.45, 0.545);
    const sidecarHeader = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.145, 0.02), hvdcHeaderMat);
    sidecarHeader.position.set(0, 2.45, 0.562);
    powerSidecarGroup.add(scHeaderFrame, sidecarHeader);

    // 6× Beveled 800V DC Solid-State Transformer / Rectifier Modules w/ Honeycomb Cooling Grilles
    for (let m = 0; m < 6; m++) {
      const my = 2.08 - m * 0.34;
      const mod = createBeveledBox(0.66, 0.27, 0.056, 0.010, 0.004, hvdcGold);
      mod.position.set(0, my, 0.535);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.016), mats.bezelVent);
      grille.position.set(-0.04, my, 0.562);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.016), mats.ledAmber);
      led.position.set(0.24, my + 0.06, 0.564);
      powerSidecarGroup.add(mod, grille, led);
    }

    // Visible Overhead 800V DC Busway Channel + Twin Laminated Copper/Silver Busbars
    const buswayTray = createBeveledBox(3.66, 0.036, 0.22, 0.010, 0.004, mats.rackFrame);
    buswayTray.position.set(0, 2.82, -0.26);
    const hvdcBarPos = createBeveledBox(3.56, 0.032, 0.048, 0.004, 0.002, mats.copper);
    hvdcBarPos.position.set(0, 2.875, -0.305);
    const hvdcBarNeg = createBeveledBox(3.56, 0.032, 0.048, 0.004, 0.002, mats.busbarSilverCopper);
    hvdcBarNeg.position.set(0, 2.875, -0.215);
    powerSidecarGroup.add(buswayTray, hvdcBarPos, hvdcBarNeg);

    // Ceramic Stand-Off Insulators along Busway + Vertical Rack Tap-Off Copper Drops
    for (const ix of [-1.62, -0.82, 0, 0.82, 1.62]) {
      const ins = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.048, 0.18), mats.darkPlastic);
      ins.position.set(ix, 2.855, -0.26);
      powerSidecarGroup.add(ins);
    }
    for (const rx of [-1.38, 1.38]) {
      const dropPos = createBeveledBox(0.042, 0.26, 0.036, 0.004, 0.002, mats.copper);
      dropPos.position.set(rx - 0.035, 2.74, -0.305);
      const dropNeg = createBeveledBox(0.042, 0.26, 0.036, 0.004, 0.002, mats.busbarSilverCopper);
      dropNeg.position.set(rx + 0.035, 2.74, -0.215);
      const tapBox = createBeveledBox(0.18, 0.08, 0.18, 0.010, 0.004, hvdcGold);
      tapBox.position.set(rx, 2.86, -0.26);
      powerSidecarGroup.add(dropPos, dropNeg, tapBox);
    }

    // Floor-Level Reference Callout Block: Legacy 54V Bulky Massive Stacked Copper Busbars (Visual Contrast!)
    const legacyPlinth = createBeveledBox(0.72, 0.045, 0.30, 0.012, 0.004, mats.rackFrame);
    legacyPlinth.position.set(0, 0.025, 0.90);
    powerSidecarGroup.add(legacyPlinth);
    for (let b = 0; b < 3; b++) {
      const heavyBar = createBeveledBox(0.64, 0.046, 0.22, 0.006, 0.003, legacyCopper54v);
      heavyBar.position.set(0, 0.078 + b * 0.056, 0.90);
      powerSidecarGroup.add(heavyBar);
    }

    root.add(powerSidecarGroup);
    exp.add(powerSidecarGroup, new THREE.Vector3(0, 0.24, -0.22));
    tag(powerSidecarGroup, {
      partId: 'pod_800v_sidecar',
      specKey: 'vr_800v_vs_54v',
      label: '800V DC 高压直流边柜 & 顶部母排',
      subLabel: '对比底部笨重 54V 粗铜排：电流骤降 ~14.8× · 支撑吉瓦工厂'
    });
    interactiveGroups.set('pod_800v_sidecar', powerSidecarGroup);

    // 3. ConnectX-9 Scale-Out Optical Fabric (Beveled Quantum-X800 / Spectrum-6 Spine + Crisp Optical Trunk Conduits)
    const opticalGroup = new THREE.Group();
    const spineSwitch = createBeveledBox(1.96, 0.25, 0.64, 0.024, 0.008, mats.chassisSteel);
    spineSwitch.position.set(0, 3.24, 0.18);
    const spineBezel = createBeveledBox(1.90, 0.21, 0.032, 0.010, 0.004, obsidianFrame);
    spineBezel.position.set(0, 3.24, 0.50);
    const spineStrip = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.022, 0.02), nvCyanGlow);
    spineStrip.position.set(0, 3.31, 0.515);

    // Dense OSFP 800G/1.6T Optical Cage Bank across the Overhead Spine Switch!
    const spineOsfp = createOSFPCageRow(16, 0.105, mats, 0x00f5d4);
    spineOsfp.scale.set(1.0, 1.15, 0.72);
    spineOsfp.position.set(0, 3.21, 0.49);
    opticalGroup.add(spineSwitch, spineBezel, spineStrip, spineOsfp);

    // Overhead Fiber Raceway Conduit Shelf
    const raceway = createBeveledBox(3.45, 0.026, 0.46, 0.012, 0.004, mats.brushedDarkMetal);
    raceway.position.set(0, 3.07, 0.18);
    opticalGroup.add(raceway);

    // 6 Crisp Armored Optical Trunk Conduits (createSmoothPipe) with Bulkhead Strain Collars
    const fiberCurves = [];
    for (let f = 0; f < 6; f++) {
      const side = f < 3 ? -1 : 1;
      const zOff = -0.16 + (f % 3) * 0.16;
      const pts = [
        [side * 1.38, 2.66, zOff + 0.18],
        [side * 1.34, 3.18, zOff + 0.20],
        [side * 0.96, 3.42, zOff + 0.22],
        [side * 0.48, 3.24, zOff + 0.18]
      ];
      const { mesh, curve } = createSmoothPipe(
        pts,
        0.023,
        f % 2 === 0 ? opticalJacketCyan : opticalJacketBlue
      );
      fiberCurves.push(curve);
      opticalGroup.add(mesh);

      // Metallic Strain-Relief Bulkhead Collars at Rack Crown Exit
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.048, 12), mats.qdSteel);
      collar.position.set(side * 1.38, 2.70, zOff + 0.18);
      opticalGroup.add(collar);
    }

    root.add(opticalGroup);
    exp.add(opticalGroup, new THREE.Vector3(0, 0.55, 0.12));
    tag(opticalGroup, {
      partId: 'pod_cx9_optical',
      specKey: 'vr_pod_scaleout',
      label: 'ConnectX-9 全光 Scale-Out 网络',
      subLabel: '每柜 144× CX-9 → 14.4单 / 28.8双 TB/s (Quantum-X800 / Spectrum-6)'
    });
    interactiveGroups.set('pod_cx9_optical', opticalGroup);

    // 4. Rear Warm-Water CDU & Facility Liquid Supply/Return Headers w/ Flanged Risers & Isolation Valves
    const cduGroup = new THREE.Group();
    const headerGeo = new THREE.CylinderGeometry(0.058, 0.058, 3.9, 16);
    headerGeo.rotateZ(Math.PI / 2);
    const blueHeader = new THREE.Mesh(headerGeo, mats.coolantBlue);
    blueHeader.position.set(0, 0.24, -0.96);
    const redHeader = new THREE.Mesh(headerGeo, mats.coolantRed);
    redHeader.position.set(0, 0.46, -0.96);
    cduGroup.add(blueHeader, redHeader);

    // Flanged Steel Couplings & Smooth Rack Drop Pipes
    for (const rx of [-1.38, 1.38]) {
      const supplyTap = createSmoothPipe([
        [rx - 0.35, 0.24, -0.96],
        [rx - 0.35, 0.24, -0.68],
        [rx - 0.35, 0.44, -0.60]
      ], 0.028, braidedSupplyMat);
      const returnTap = createSmoothPipe([
        [rx + 0.35, 0.46, -0.96],
        [rx + 0.35, 0.46, -0.68],
        [rx + 0.35, 0.62, -0.60]
      ], 0.028, braidedReturnMat);
      const valBlue = createUQDValve(0x0284c7, 1.15, mats);
      valBlue.position.set(rx - 0.35, 0.28, -0.96);
      const valRed = createUQDValve(0xe11d48, 1.15, mats);
      valRed.position.set(rx + 0.35, 0.50, -0.96);
      cduGroup.add(supplyTap.mesh, returnTap.mesh, valBlue, valRed);
    }

    root.add(cduGroup);
    exp.add(cduGroup, new THREE.Vector3(0, 0, -0.45));
    tag(cduGroup, {
      partId: 'pod_cdu_loop',
      specKey: 'vr_dlc_manifolds',
      label: 'AI 工厂级温水液冷总管 (CDU)',
      subLabel: '100% 温水 DLC 闭环冷却双柜 144× Rubin GPU'
    });
    interactiveGroups.set('pod_cdu_loop', cduGroup);

    // Animated Photons along ConnectX-9 Fiber Conduits + 800V DC Busway Pulses
    const photons = [];
    const phGeo = new THREE.SphereGeometry(0.036, 8, 8);
    const phMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(phGeo, phMat);
      opticalGroup.add(m);
      photons.push({ m, curveIdx: i % 6, t: (i * 0.27) % 1, dir: i < 6 ? 1 : -1 });
    }

    const dcPulses = [];
    const dcMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), dcMat);
      powerSidecarGroup.add(m);
      dcPulses.push({ m, side: i < 4 ? -1 : 1, t: (i % 4) / 4 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.22,
      defaultCamera: { pos: new THREE.Vector3(5.65, 3.65, 6.45), target: new THREE.Vector3(0, 1.65, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(5.65, 3.65, 6.45), target: new THREE.Vector3(0, 1.65, 0) },
        front: { pos: new THREE.Vector3(0, 1.85, 7.6), target: new THREE.Vector3(0, 1.65, 0) },
        rear: { pos: new THREE.Vector3(0, 1.85, -7.6), target: new THREE.Vector3(0, 1.65, 0) },
        side: { pos: new THREE.Vector3(7.6, 1.95, 0.2), target: new THREE.Vector3(0, 1.65, 0) },
        top: { pos: new THREE.Vector3(0, 8.2, 1.2), target: new THREE.Vector3(0, 1.5, 0) }
      },
      callouts: [
        { id: 'pod_rack_a', specKey: 'rack_overview', mode: 'rack', label: 'NVL72 #1 (72× Rubin)', pos: new THREE.Vector3(-1.45, 2.75, 0.35) },
        { id: 'pod_rack_b', specKey: 'rack_overview', mode: 'rack', label: 'NVL72 #2 (72× Rubin)', pos: new THREE.Vector3(1.45, 2.75, 0.35) },
        { id: 'pod_800v_sidecar', specKey: 'vr_800v_vs_54v', label: '800V DC 边柜 & 顶部直流母排', pos: new THREE.Vector3(0, 3.00, -0.25) },
        { id: 'pod_cx9_optical', specKey: 'vr_pod_scaleout', label: 'CX-9 全光网 (28.8 TB/s 双/柜)', pos: new THREE.Vector3(0, 3.68, 0.25) },
        { id: 'pod_cdu_loop', specKey: 'vr_dlc_manifolds', label: '100% 温水液冷 CDU 总管', pos: new THREE.Vector3(0, 0.56, -1.25) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, showCoolant, showNvlink) {
        for (const ph of photons) {
          ph.m.visible = showNvlink;
          if (!showNvlink) continue;
          ph.t = (ph.t + dt * 0.65 * ph.dir + 1) % 1;
          fiberCurves[ph.curveIdx].getPoint(ph.t, ph.m.position);
        }
        for (const dc of dcPulses) {
          dc.m.visible = showCoolant || showNvlink;
          if (!dc.m.visible) continue;
          dc.t = (dc.t + dt * 0.55) % 1;
          dc.m.position.set(THREE.MathUtils.lerp(0, dc.side * 1.48, dc.t), 2.88, -0.26);
        }
      }
    };
  }

  return {
    rack: buildRack(),
    compute_tray: buildComputeTray(),
    rubin_die: buildRubinDie(),
    token_pod: buildTokenPod()
  };
}
