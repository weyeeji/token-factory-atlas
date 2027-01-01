import * as THREE from 'three';
import { createCustomChipTexture, createBadgeTexture } from '../../utils/materials.js';

// Authentic 3D Studio Models for NVIDIA Vera Rubin NVL72 (VR200 / MGX Gen-2)
// 4 Interactive Views:
//   1. rack: Full 48U Vera Rubin NVL72 Liquid-Cooled Rack
//      (18× Compute Trays + 9× NVLink 6 Switch Trays + 800V DC Power Shelf + Rear Cableless Blind-Mate Backplane + 100% DLC Manifolds)
//   2. compute_tray: Vera Rubin Compute Tray (Bianca / MGX Gen-2)
//      (2× Vera CPUs w/ 3 TB SOCAMM LPDDR5X + 4× Rubin Dual-Die GPUs w/ 288 GB HBM4 + 8× ConnectX-9 + 1× BlueField-4 + Full-Coverage DLC Cold Plate)
//   3. rubin_die: Rubin Dual-Die Package Exploded View
//      (2× Reticle-Size 3nm Rubin Compute Dies [336B transistors] + 8× HBM4 Stacks [288 GB @ 22 TB/s] + CoWoS-L Interposer + NVLink 6 SerDes Bridges)
//   4. token_pod: 800V DC Dual-Rack NVL144-GPU / Gigawatt AI Factory Pod
//      (2× NVL72 Racks + ConnectX-9 Optical Scale-Out Fabric [28.8 TB/s bi/rack] + 800V DC Sidecar & Busbar vs Legacy 54V Busbar Contrast + CDU)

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
  const nvGreenGlow = new THREE.MeshStandardMaterial({ color: 0x76b900, emissive: 0x5c9400, emissiveIntensity: 0.65, metalness: 0.5, roughness: 0.25 });
  const nvCyanGlow = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x0891b2, emissiveIntensity: 0.62, metalness: 0.35, roughness: 0.22 });
  const hvdcGold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.52, metalness: 0.85, roughness: 0.22 });
  const legacyCopper54v = new THREE.MeshStandardMaterial({ color: 0x9a4d2a, metalness: 0.88, roughness: 0.34 });
  const siliconInterposer = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.22 });
  const obsidianFrame = new THREE.MeshStandardMaterial({ color: 0x101620, metalness: 0.82, roughness: 0.32 });

  const rubinDieMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('NVIDIA', 'RUBIN R100', '3nm · 336B · 224 SM', 'HBM4 22 TB/s · NVL6', '#95e600', false),
    metalness: 0.74, roughness: 0.16
  });
  const veraCpuMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('NVIDIA', 'VERA CPU', '88-CORE OLYMPUS SMT2', '1.5TB LPDDR5X · C2C', '#a855f7', true),
    metalness: 0.86, roughness: 0.22
  });
  const cx9Mat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('NVIDIA', 'CONNECTX-9', '800G × 2 = 1.6 Tb/s', 'QUANTUM-X800 / SP-6', '#00f5d4', false),
    metalness: 0.68, roughness: 0.24
  });
  const bf4Mat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('NVIDIA', 'BLUEFIELD-4', '800G DPU · ZERO-TRUST', 'STORAGE & TELEMETRY', '#38bdf8', false),
    metalness: 0.68, roughness: 0.24
  });
  const rackHeaderMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('NVIDIA', 'VERA RUBIN NVL72 · 48U', '#76b900'),
    metalness: 0.42, roughness: 0.32
  });
  const hvdcHeaderMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('800V DC', 'AI FACTORY POWER SIDECAR', '#f59e0b'),
    metalness: 0.45, roughness: 0.32
  });

  // Helper: Compact 48U Vera Rubin NVL72 Rack (reused inside token_pod dual-rack view!)
  function createCompactNvl72Rack(rackNum) {
    const g = new THREE.Group();
    const W = 0.88, H = 2.68, D = 1.12;

    const core = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), obsidianFrame);
    core.position.set(0, H / 2, 0);
    core.castShadow = true;
    core.receiveShadow = true;
    g.add(core);

    // Signature NVIDIA Gold/Green side bezel trim
    for (const sx of [-W / 2 + 0.02, W / 2 - 0.02]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.03, H - 0.06, 0.045), mats.nvGold);
      trim.position.set(sx, H / 2, D / 2 + 0.015);
      g.add(trim);
    }

    // Header badge
    const header = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.16, 0.04), rackHeaderMat);
    header.position.set(0, H - 0.11, D / 2 + 0.02);
    g.add(header);

    // Front tray slots: 10 upper compute + 9 center NVLink 6 switch + 8 lower compute + 800V power shelf
    for (let i = 0; i < 10; i++) {
      const y = 2.40 - i * 0.064;
      const tray = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.048, 0.04), mats.brushedDarkMetal);
      tray.position.set(0, y, D / 2 + 0.018);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.015), nvGreenGlow);
      led.position.set(-W / 2 + 0.13, y, D / 2 + 0.042);
      g.add(tray, led);
    }
    for (let i = 0; i < 9; i++) {
      const y = 1.70 - i * 0.062;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.046, 0.045), mats.chassisSteel);
      sw.position.set(0, y, D / 2 + 0.018);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.015), nvCyanGlow);
      led.position.set(0, y, D / 2 + 0.044);
      g.add(sw, led);
    }
    for (let i = 0; i < 8; i++) {
      const y = 1.08 - i * 0.064;
      const tray = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.048, 0.04), mats.brushedDarkMetal);
      tray.position.set(0, y, D / 2 + 0.018);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.015), nvGreenGlow);
      led.position.set(-W / 2 + 0.13, y, D / 2 + 0.042);
      g.add(tray, led);
    }
    // Bottom 800V DC Power Shelf
    const pwr = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.24, 0.05), hvdcGold);
    pwr.position.set(0, 0.26, D / 2 + 0.015);
    g.add(pwr);

    // Rear Dual Liquid Manifolds (Blue Supply + Red Return)
    const pipeGeo = new THREE.CylinderGeometry(0.032, 0.032, H - 0.18, 12);
    const bluePipe = new THREE.Mesh(pipeGeo, mats.coolantBlue);
    bluePipe.position.set(-W / 2 + 0.08, H / 2, -D / 2 - 0.04);
    const redPipe = new THREE.Mesh(pipeGeo, mats.coolantRed);
    redPipe.position.set(W / 2 - 0.08, H / 2, -D / 2 - 0.04);
    g.add(bluePipe, redPipe);

    g.userData.rackNum = rackNum;
    return g;
  }

  // ===========================================================================
  // VIEW 1: FULL 48U VERA RUBIN NVL72 LIQUID-COOLED RACK
  // ===========================================================================
  function buildRack() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    const W = 0.92, H = 2.74, D = 1.18;

    // Outer 48U MGX Frame (4 corner posts + top/bottom + side panels)
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.05, D + 0.04), obsidianFrame);
    topCap.position.set(0, H, 0);
    const botPlinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.07, D + 0.06), mats.rackFrame);
    botPlinth.position.set(0, 0.035, 0);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.024, H - 0.06, D), mats.brushedDarkMetal);
    sideL.position.set(-W / 2, H / 2, 0);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.024, H - 0.06, D), mats.brushedDarkMetal);
    sideR.position.set(W / 2, H / 2, 0);
    const headerSign = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 0.16, 0.04), rackHeaderMat);
    headerSign.position.set(0, H - 0.10, D / 2 + 0.025);
    root.add(topCap, botPlinth, sideL, sideR, headerSign);

    // Signature NVIDIA Gold vertical side trim rails
    for (const sx of [-W / 2 + 0.015, W / 2 - 0.015]) {
      const goldRail = new THREE.Mesh(new THREE.BoxGeometry(0.028, H - 0.08, 0.045), mats.nvGold);
      goldRail.position.set(sx, H / 2, D / 2 + 0.025);
      root.add(goldRail);
    }
    xrayTargets.push(sideL, sideR, topCap);
    exp.add(sideL, new THREE.Vector3(-0.55, 0, 0));
    exp.add(sideR, new THREE.Vector3(0.55, 0, 0));
    exp.add(topCap, new THREE.Vector3(0, 0.35, 0));
    exp.add(headerSign, new THREE.Vector3(0, 0.35, 0.25));

    // Helper to build a detailed 1U MGX Gen-2 Compute Tray inside the rack
    function makeComputeTray(y) {
      const tg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(W - 0.09, 0.052, D - 0.18), mats.chassisCover);
      body.position.set(0, y, 0.02);
      body.castShadow = true;
      tg.add(body);

      const frontFace = new THREE.Mesh(new THREE.BoxGeometry(W - 0.07, 0.054, 0.036), mats.bezelVent);
      frontFace.position.set(0, y, D / 2 - 0.02);
      tg.add(frontFace);

      // Green Vera Rubin status bar + 8× ConnectX-9 / 1× BF-4 front OSFP optical cages
      const statusBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.02), nvGreenGlow);
      statusBar.position.set(-W / 2 + 0.13, y, D / 2 + 0.005);
      tg.add(statusBar);

      for (let p = 0; p < 8; p++) {
        const cage = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.024), mats.qdSteel);
        cage.position.set(-0.18 + p * 0.056, y, D / 2 + 0.004);
        tg.add(cage);
      }
      const bfPort = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.022, 0.024), mats.ledBlue);
      bfPort.position.set(0.32, y, D / 2 + 0.004);
      tg.add(bfPort);

      // Copper cold-plate top hint visible when exploded
      const coldTop = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.01, D - 0.34), mats.copper);
      coldTop.position.set(0, y + 0.029, 0.02);
      tg.add(coldTop);

      return tg;
    }

    // 1. Upper 10× Vera Rubin Compute Trays (y = 2.48 down to 1.85)
    const upperComputeGroup = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const tray = makeComputeTray(2.47 - i * 0.068);
      upperComputeGroup.add(tray);
      // Staggered fan-out on explode so top trays slide forward cleanly
      exp.add(tray, new THREE.Vector3(0, (4.5 - i) * 0.022, 0.28 + (i % 2) * 0.18));
    }
    root.add(upperComputeGroup);
    tag(upperComputeGroup, { partId: 'rack_compute_upper', specKey: 'vr_compute_trays', targetMode: 'compute_tray', label: '上区 10× Vera Rubin 计算托盘', subLabel: '40× Rubin GPU + 20× Vera CPU · 100% 温水液冷 · 双击拆解托盘' });
    interactiveGroups.set('rack_compute_upper', upperComputeGroup);

    // 2. Center 9× NVLink 6 L1 Switch Trays (y = 1.74 down to 1.20)
    const switchGroup = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const y = 1.74 - i * 0.064;
      const sg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(W - 0.09, 0.048, D - 0.20), mats.chassisSteel);
      body.position.set(0, y, 0.02);
      const face = new THREE.Mesh(new THREE.BoxGeometry(W - 0.07, 0.050, 0.036), mats.brushedDarkMetal);
      face.position.set(0, y, D / 2 - 0.02);
      const cyanStrip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.014, 0.02), nvCyanGlow);
      cyanStrip.position.set(0, y, D / 2 + 0.006);
      const swPcb = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, 0.01, D - 0.34), mats.pcbSwitch);
      swPcb.position.set(0, y + 0.026, 0.02);
      sg.add(body, face, cyanStrip, swPcb);
      switchGroup.add(sg);
      exp.add(sg, new THREE.Vector3(0, 0, 0.56 + (i % 2) * 0.12));
    }
    root.add(switchGroup);
    tag(switchGroup, { partId: 'rack_nvlink6_switches', specKey: 'vr_nvlink6_switches', label: '中区 9× NVLink 6 交换托盘', subLabel: '非阻塞 72 GPU 全互联 · 129.6单 / 259.2双 TB/s (标称 260 TB/s)' });
    interactiveGroups.set('rack_nvlink6_switches', switchGroup);

    // 3. Lower 8× Vera Rubin Compute Trays (y = 1.11 down to 0.63)
    const lowerComputeGroup = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const tray = makeComputeTray(1.11 - i * 0.068);
      lowerComputeGroup.add(tray);
      exp.add(tray, new THREE.Vector3(0, -(i + 1) * 0.018, 0.28 + (i % 2) * 0.18));
    }
    root.add(lowerComputeGroup);
    tag(lowerComputeGroup, { partId: 'rack_compute_lower', specKey: 'vr_compute_trays', targetMode: 'compute_tray', label: '下区 8× Vera Rubin 计算托盘', subLabel: '32× Rubin GPU + 16× Vera CPU · 整柜合 72 GPU · 双击拆解托盘' });
    interactiveGroups.set('rack_compute_lower', lowerComputeGroup);

    // 4. Bottom 800V DC Power Shelf & Vertical 800V DC Busbar Spine
    const powerGroup = new THREE.Group();
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - 0.07, 0.34, D - 0.16), mats.brushedDarkMetal);
    shelf.position.set(0, 0.27, 0.02);
    powerGroup.add(shelf);
    for (let p = 0; p < 6; p++) {
      const psu = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.24, 0.05), hvdcGold);
      psu.position.set(-0.33 + p * 0.132, 0.27, D / 2 - 0.04);
      powerGroup.add(psu);
    }
    // Sleek High-Voltage 800V DC Rear Busbar (noticeably compact vs bulky 54V bars!)
    const busbar800 = new THREE.Mesh(new THREE.BoxGeometry(0.06, H - 0.36, 0.03), hvdcGold);
    busbar800.position.set(-0.28, H / 2 + 0.05, -D / 2 + 0.09);
    powerGroup.add(busbar800);
    root.add(powerGroup);
    exp.add(powerGroup, new THREE.Vector3(-0.30, -0.18, 0.15));
    tag(powerGroup, { partId: 'rack_power_800v', specKey: 'vr_power_800v', targetMode: 'token_pod', label: '800V DC 高压直流电源框 & 母排', subLabel: '固定 kW 官方未披露 (OEM ~180–230+ kW) · 双击看 800V 工厂' });
    interactiveGroups.set('rack_power_800v', powerGroup);

    // 5. Rear NVLink 6 Cableless Blind-Mate Backplane Cartridge
    const backplaneGroup = new THREE.Group();
    const bpPlate = new THREE.Mesh(new THREE.BoxGeometry(W - 0.22, 2.08, 0.065), mats.pcbBianca);
    bpPlate.position.set(0, 1.54, -D / 2 + 0.04);
    backplaneGroup.add(bpPlate);

    // High-density gold blind-mate backplane connector cartridges (27 rows for 18 compute + 9 switch)
    for (let r = 0; r < 27; r++) {
      const y = 2.47 - r * 0.072;
      const conn = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.024, 0.045), r >= 10 && r < 19 ? nvCyanGlow : mats.nvGold);
      conn.position.set(0, y, -D / 2 + 0.01);
      backplaneGroup.add(conn);
    }
    // Outer armored EMI shield frame
    const bpShield = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 2.14, 0.02), mats.chassisSteel);
    bpShield.position.set(0, 1.54, -D / 2 - 0.01);
    backplaneGroup.add(bpShield);

    root.add(backplaneGroup);
    exp.add(backplaneGroup, new THREE.Vector3(0, 0, -0.58));
    tag(backplaneGroup, { partId: 'rack_backplane', specKey: 'vr_cableless_backplane', label: '背部 NVLink 6 无缆盲插背板', subLabel: 'Cableless Blind-Mate · 承载 259.2 ≈ 260 TB/s 双向全互联' });
    interactiveGroups.set('rack_backplane', backplaneGroup);

    // 6. Dual Vertical 100% DLC Liquid Manifolds (Left Blue Supply, Right Red Return) + Blind-Mate QDs
    const manifoldGroup = new THREE.Group();
    const colGeo = new THREE.CylinderGeometry(0.036, 0.036, H - 0.18, 16);
    const supplyCol = new THREE.Mesh(colGeo, mats.coolantBlue);
    supplyCol.position.set(-W / 2 + 0.06, H / 2, -D / 2 - 0.07);
    const returnCol = new THREE.Mesh(colGeo, mats.coolantRed);
    returnCol.position.set(W / 2 - 0.06, H / 2, -D / 2 - 0.07);
    manifoldGroup.add(supplyCol, returnCol);

    const qdGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.09, 10);
    qdGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 18; i++) {
      const y = i < 10 ? 2.47 - i * 0.068 : 1.11 - (i - 10) * 0.068;
      const qdL = new THREE.Mesh(qdGeo, mats.qdSteel);
      qdL.position.set(-W / 2 + 0.06, y, -D / 2 - 0.015);
      const qdR = new THREE.Mesh(qdGeo, mats.qdSteel);
      qdR.position.set(W / 2 - 0.06, y, -D / 2 - 0.015);
      manifoldGroup.add(qdL, qdR);
    }
    root.add(manifoldGroup);
    exp.add(manifoldGroup, new THREE.Vector3(0, 0, -0.34));
    tag(manifoldGroup, { partId: 'rack_manifolds', specKey: 'vr_dlc_manifolds', label: '100% 温水直触液冷分水器 (DLC)', subLabel: '冷供蓝 / 热回红立式歧管 + 盲插快接头 · 零托盘风扇' });
    interactiveGroups.set('rack_manifolds', manifoldGroup);

    // Animated Coolant Particles (Blue rising supply, Red descending return)
    const coolantParticles = [];
    const pGeo = new THREE.SphereGeometry(0.022, 8, 8);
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
    const sGeo = new THREE.SphereGeometry(0.024, 8, 8);
    const sMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(sGeo, sMat);
      root.add(m);
      nvSignals.push({ m, x: -0.20 + (i % 4) * 0.133, t: (i * 0.19) % 1, dir: i % 2 === 0 ? 1 : -1 });
    }

    return {
      root,
      interactiveGroups,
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
        { id: 'rack_compute_upper', specKey: 'vr_compute_trays', mode: 'compute_tray', label: '18× 计算托盘 (72 Rubin + 36 Vera)', pos: new THREE.Vector3(0, 2.25, 0.62) },
        { id: 'rack_nvlink6_switches', specKey: 'vr_nvlink6_switches', label: '9× NVLink 6 交换托盘 (260 TB/s)', pos: new THREE.Vector3(0, 1.48, 0.64) },
        { id: 'rack_backplane', specKey: 'vr_cableless_backplane', label: '无缆盲插背板 (Cableless)', pos: new THREE.Vector3(0, 1.62, -0.72) },
        { id: 'rack_power_800v', specKey: 'vr_power_800v', mode: 'token_pod', label: '800V DC 电源框 (OEM ~180–230+ kW)', pos: new THREE.Vector3(-0.35, 0.28, 0.62) },
        { id: 'rack_manifolds', specKey: 'vr_dlc_manifolds', label: '100% 温水液冷歧管 (零风扇)', pos: new THREE.Vector3(0.45, 1.25, -0.72) }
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
          const y = p.isSupply ? THREE.MathUtils.lerp(0.18, H - 0.16, p.t) : THREE.MathUtils.lerp(H - 0.16, 0.18, p.t);
          const x = p.isSupply ? -W / 2 + 0.06 : W / 2 - 0.06;
          p.m.position.set(x, y, -D / 2 - 0.07 + manifoldGroup.position.z);
        }
        for (const s of nvSignals) {
          s.m.visible = showNvlink;
          if (!showNvlink) continue;
          s.t = (s.t + dt * 0.62 * s.dir + 1) % 1;
          const y = THREE.MathUtils.lerp(0.62, 2.46, s.t);
          s.m.position.set(s.x, y, -D / 2 - 0.02 + backplaneGroup.position.z);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 2: VERA RUBIN COMPUTE TRAY (BIANCA / MGX GEN-2)
  // 2× Vera CPUs (88 Olympus cores, 3 TB LPDDR5X) + 4× Rubin GPUs (288 GB HBM4)
  // + 8× ConnectX-9 (1.6 Tb/s) + 1× BlueField-4 DPU + Full-Coverage Cold Plate
  // ===========================================================================
  function buildComputeTray() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    const W = 1.62, D = 1.48;

    // MGX Gen-2 Obsidian Tray Pan + HDI Bianca Gen-2 Motherboard
    const trayPan = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.036, D + 0.06), mats.brushedDarkMetal);
    trayPan.position.set(0, -0.02, 0);
    trayPan.receiveShadow = true;
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(W, 0.026, D), mats.pcbBianca);
    pcb.position.set(0, 0.012, 0);
    pcb.receiveShadow = true;
    root.add(trayPan, pcb);

    // 1. 4× Rubin Dual-Die GPUs (Front-Middle Row, 2×2 symmetrical pairs linked to 2 Vera CPUs)
    const gpuGroup = new THREE.Group();
    const gpuPositions = [
      [-0.52, 0.22], [-0.18, 0.22],
      [0.18, 0.22], [0.52, 0.22]
    ];
    for (const [gx, gz] of gpuPositions) {
      const sub = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.02, 0.30), mats.b300Substrate);
      sub.position.set(gx, 0.036, gz);
      gpuGroup.add(sub);

      // Dual Reticle-Size Rubin Dies
      for (const dx of [-0.044, 0.044]) {
        const die = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.016, 0.165), rubinDieMat);
        die.position.set(gx + dx, 0.054, gz);
        gpuGroup.add(die);
      }
      // 8× HBM4 Stacks (4 left, 4 right)
      for (const sx of [-0.106, 0.106]) {
        for (let h = 0; h < 4; h++) {
          const hbm = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.015, 0.034), mats.hbmStack);
          hbm.position.set(gx + sx, 0.052, gz - 0.072 + h * 0.048);
          gpuGroup.add(hbm);
        }
      }
    }
    root.add(gpuGroup);
    exp.add(gpuGroup, new THREE.Vector3(0, 0.14, 0.06));
    tag(gpuGroup, { partId: 'tray_rubin_gpus', specKey: 'vr_rubin_gpu', targetMode: 'rubin_die', label: '4× NVIDIA Rubin 双芯 GPU (HBM4)', subLabel: '每卡 288 GB @ 22.0 TB/s · 双击进入 Rubin 3nm 双芯封装爆炸图' });
    interactiveGroups.set('tray_rubin_gpus', gpuGroup);

    // 2. 2× NVIDIA Vera CPUs (88 Olympus cores each) + 3 TB LPDDR5X SOCAMM Modules
    const veraGroup = new THREE.Group();
    for (const vx of [-0.35, 0.35]) {
      const cpuBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.24), mats.chassisSteel);
      cpuBase.position.set(vx, 0.036, -0.24);
      const cpuIhs = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.018, 0.20), veraCpuMat);
      cpuIhs.position.set(vx, 0.054, -0.24);
      veraGroup.add(cpuBase, cpuIhs);

      // SOCAMM LPDDR5X Modular Memory Packs flanking each Vera CPU (1.5 TB per CPU = 3 TB/tray)
      for (const sx of [-0.21, 0.21]) {
        for (let m = 0; m < 4; m++) {
          const mod = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 0.048), mats.purpleAccent);
          mod.position.set(vx + sx, 0.042, -0.34 + m * 0.066);
          veraGroup.add(mod);
        }
      }
      // NVLink-C2C high-speed bus traces connecting Vera to its 2 Rubin GPUs
      const c2cBus = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.008, 0.14), nvGreenGlow);
      c2cBus.position.set(vx, 0.029, -0.02);
      veraGroup.add(c2cBus);
    }
    root.add(veraGroup);
    exp.add(veraGroup, new THREE.Vector3(0, 0.18, -0.06));
    tag(veraGroup, { partId: 'tray_vera_cpus', specKey: 'vr_vera_cpu', label: '2× Vera CPU + 3 TB SOCAMM LPDDR5X', subLabel: '单颗 88 核 Olympus (SMT2 176线程) · 1.8 TB/s 双向 C2C' });
    interactiveGroups.set('tray_vera_cpus', veraGroup);

    // 3. 8× NVIDIA ConnectX-9 SuperNIC ASICs (Front Edge — 2 per Rubin GPU = 1.6 Tb/s uni/GPU)
    const cx9Group = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const x = -0.63 + i * 0.165;
      const nic = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.024, 0.17), cx9Mat);
      nic.position.set(x, 0.042, 0.56);
      const osfp = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.032, 0.075), mats.qdSteel);
      osfp.position.set(x, 0.046, 0.70);
      cx9Group.add(nic, osfp);
    }
    root.add(cx9Group);
    exp.add(cx9Group, new THREE.Vector3(0, 0.22, 0.26));
    tag(cx9Group, { partId: 'tray_cx9_nics', specKey: 'vr_cx9_bf4', label: '8× ConnectX-9 SuperNIC (1.6 Tb/s/GPU)', subLabel: '2× 800G/卡 · 单盘 6.4单 / 12.8双 Tb/s 东西向光网络' });
    interactiveGroups.set('tray_cx9_nics', cx9Group);

    // 4. 1× NVIDIA BlueField-4 800G DPU (Front-Right Corner)
    const bf4Group = new THREE.Group();
    const dpu = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.028, 0.22), bf4Mat);
    dpu.position.set(0.66, 0.045, 0.54);
    const dpuCage = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.034, 0.08), mats.ledBlue);
    dpuCage.position.set(0.66, 0.048, 0.70);
    bf4Group.add(dpu, dpuCage);
    root.add(bf4Group);
    exp.add(bf4Group, new THREE.Vector3(0.24, 0.24, 0.26));
    tag(bf4Group, { partId: 'tray_bf4_dpu', specKey: 'vr_bf4_dpu', label: '1× BlueField-4 800G DPU', subLabel: '800 Gb/s 单向 / 1.6 Tb/s 双向南北向存储与零信任卸载' });
    interactiveGroups.set('tray_bf4_dpu', bf4Group);

    // 5. Rear Cableless Blind-Mate NVLink 6 + 800V DC + Liquid QD Edge Connectors
    const rearIoGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const bm = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.045, 0.08), nvCyanGlow);
      bm.position.set(-0.48 + i * 0.192, 0.048, -D / 2 - 0.02);
      rearIoGroup.add(bm);
    }
    const pwrClip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.09), hvdcGold);
    pwrClip.position.set(-0.68, 0.05, -D / 2 - 0.02);
    rearIoGroup.add(pwrClip);
    root.add(rearIoGroup);
    exp.add(rearIoGroup, new THREE.Vector3(0, 0.08, -0.30));
    tag(rearIoGroup, { partId: 'tray_blindmate_io', specKey: 'vr_cableless_backplane', label: '尾部 NVLink 6 & 800V 盲插背板口', subLabel: '无缆滑入自动对准：14.4 TB/s 双向 NVLink 6 + 800V DC' });
    interactiveGroups.set('tray_blindmate_io', rearIoGroup);

    // 6. Full-Coverage 100% DLC Copper Micro-Channel Cold Plate Assembly (Lifts high on explode!)
    const coldPlateGroup = new THREE.Group();
    // Main copper GPU cold-plate bridge
    const gpuPlate = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.036, 0.36), mats.copper);
    gpuPlate.position.set(0, 0.098, 0.22);
    gpuPlate.castShadow = true;
    coldPlateGroup.add(gpuPlate);
    // Vera CPU copper cold plates
    for (const vx of [-0.35, 0.35]) {
      const cpuPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.032, 0.30), mats.copper);
      cpuPlate.position.set(vx, 0.096, -0.24);
      coldPlateGroup.add(cpuPlate);
    }
    // Front CX-9 & BF-4 liquid cooling bar
    const nicPlate = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.024, 0.20), mats.copper);
    nicPlate.position.set(0.02, 0.092, 0.55);
    coldPlateGroup.add(nicPlate);

    // Twin Stainless Coolant Supply (Blue) & Return (Red) Loops connecting all cold plates to rear blind-mate QDs
    const supplyLoop = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.03, 1.32), mats.coolantBlue);
    supplyLoop.position.set(-0.74, 0.118, -0.04);
    const returnLoop = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.03, 1.32), mats.coolantRed);
    returnLoop.position.set(0.74, 0.118, -0.04);
    const crossFront = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.022, 0.032), mats.qdSteel);
    crossFront.position.set(0, 0.122, 0.56);
    const crossMid = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.026, 0.036), mats.qdSteel);
    crossMid.position.set(0, 0.126, 0.22);
    const crossRear = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.024, 0.032), mats.qdSteel);
    crossRear.position.set(0, 0.122, -0.24);
    coldPlateGroup.add(supplyLoop, returnLoop, crossFront, crossMid, crossRear);

    root.add(coldPlateGroup);
    exp.add(coldPlateGroup, new THREE.Vector3(0, 0.68, 0));
    tag(coldPlateGroup, { partId: 'tray_coldplate', specKey: 'vr_tray_coldplate', label: '全覆盖 100% DLC 微通道铜冷板', subLabel: '零风扇温水直触液冷 · 覆盖 4× Rubin + 2× Vera + 8× CX-9 + BF-4' });
    interactiveGroups.set('tray_coldplate', coldPlateGroup);

    // Animated Warm-Water Coolant Particles inside Cold Plate Loops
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
        { id: 'tray_coldplate', specKey: 'vr_tray_coldplate', label: '100% DLC 全覆盖铜冷板 (已上浮)', pos: new THREE.Vector3(0, 0.92, 0.22) },
        { id: 'tray_rubin_gpus', specKey: 'vr_rubin_gpu', mode: 'rubin_die', label: '4× Rubin 双芯 GPU (22 TB/s/卡)', pos: new THREE.Vector3(-0.35, 0.26, 0.28) },
        { id: 'tray_vera_cpus', specKey: 'vr_vera_cpu', label: '2× Vera CPU (176核 · 3TB LPDDR5X)', pos: new THREE.Vector3(0.35, 0.30, -0.28) },
        { id: 'tray_cx9_nics', specKey: 'vr_cx9_bf4', label: '8× ConnectX-9 (1.6 Tb/s/卡)', pos: new THREE.Vector3(-0.22, 0.32, 0.88) },
        { id: 'tray_bf4_dpu', specKey: 'vr_bf4_dpu', label: '1× BlueField-4 800G DPU', pos: new THREE.Vector3(0.84, 0.34, 0.82) }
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
          if (p.t < 0.35) {
            const k = p.t / 0.35;
            p.m.position.set(-0.74, 0.145, THREE.MathUtils.lerp(-0.68, 0.56, k));
          } else if (p.t < 0.65) {
            const k = (p.t - 0.35) / 0.30;
            p.m.position.set(THREE.MathUtils.lerp(-0.74, 0.74, k), 0.145, 0.22);
          } else {
            const k = (p.t - 0.65) / 0.35;
            p.m.position.set(0.74, 0.145, THREE.MathUtils.lerp(0.56, -0.68, k));
          }
          p.m.material.color.lerpColors(cCool, cWarm, p.t);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 3: RUBIN DUAL-DIE PACKAGE EXPLODED VIEW
  // 2× Reticle-Size 3nm Compute Dies (336B) + 8× HBM4 Stacks (288 GB @ 22 TB/s)
  // + CoWoS-L Interposer + NVLink 6 SerDes Bridges + Copper DLC Cold Plate Lid
  // ===========================================================================
  function buildRubinDie() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // 1. CoWoS-L Organic Substrate + Interposer + LSI Local Silicon Bridges
    const cowosGroup = new THREE.Group();
    const substrate = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.06, 1.56), mats.b300Substrate);
    substrate.position.set(0, -0.05, 0);
    substrate.receiveShadow = true;
    cowosGroup.add(substrate);

    // Gold perimeter SMD decoupler ring on substrate
    for (let i = 0; i < 12; i++) {
      const x = -0.72 + i * 0.13;
      const cap1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.03), mats.nvGold);
      cap1.position.set(x, -0.01, 0.68);
      const cap2 = cap1.clone();
      cap2.position.z = -0.68;
      cowosGroup.add(cap1, cap2);
    }

    // CoWoS-L RDL Interposer Slab
    const interposer = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.042, 1.18), siliconInterposer);
    interposer.position.set(0, 0.03, 0);
    cowosGroup.add(interposer);

    // Embedded Local Silicon Interconnect (LSI) high-density bridges (center D2D + HBM4 edges)
    const centerBridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.86), mats.nvGold);
    centerBridge.position.set(0, 0.056, 0);
    cowosGroup.add(centerBridge);
    for (const bx of [-0.46, 0.46]) {
      const hbmBridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.94), nvCyanGlow);
      hbmBridge.position.set(bx, 0.055, 0);
      cowosGroup.add(hbmBridge);
    }

    root.add(cowosGroup);
    exp.add(cowosGroup, new THREE.Vector3(0, -0.22, 0));
    tag(cowosGroup, { partId: 'die_cowos_l', specKey: 'vr_cowos_l', label: 'CoWoS-L 硅中介层 & 有机基板', subLabel: 'RDL + LSI 局部硅桥无缝互连双光罩核心与 8× HBM4' });
    interactiveGroups.set('die_cowos_l', cowosGroup);

    // 2. 2× Reticle-Size TSMC 3nm Rubin Compute Dies (336B Transistors, 224 SMs, 896 Tensor Cores)
    const twinDieGroup = new THREE.Group();
    for (const dx of [-0.22, 0.22]) {
      const die = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.052, 0.92), rubinDieMat);
      die.position.set(dx, 0.12, 0);
      die.castShadow = true;
      twinDieGroup.add(die);
    }
    // Glowing high-bandwidth Die-to-Die coherent bridge link
    const d2dGlow = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.78), nvGreenGlow);
    d2dGlow.position.set(0, 0.115, 0);
    twinDieGroup.add(d2dGlow);

    root.add(twinDieGroup);
    exp.add(twinDieGroup, new THREE.Vector3(0, 0.26, 0));
    tag(twinDieGroup, { partId: 'die_compute_twin', specKey: 'vr_rubin_silicon', label: '2× 光罩级 3nm Rubin 计算硅片', subLabel: '336B 晶体管 · 224 SM · 896 Tensor Cores · 35 PF 稠 / 50 PF 稀' });
    interactiveGroups.set('die_compute_twin', twinDieGroup);

    // 3. 8× HBM4 Memory Stacks (4 Left + 4 Right = 288 GB @ 22.0 TB/s!)
    const hbm4Group = new THREE.Group();
    for (const side of [-1, 1]) {
      for (let h = 0; h < 4; h++) {
        const z = -0.36 + h * 0.24;
        const x = side * 0.59;
        // Logic base die + vertical HBM4 DRAM stack layers
        const baseLogic = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.016, 0.18), nvCyanGlow);
        baseLogic.position.set(x, 0.09, z);
        const dramCube = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.068, 0.17), mats.hbmStack);
        dramCube.position.set(x, 0.135, z);
        dramCube.castShadow = true;
        const topRim = new THREE.Mesh(new THREE.BoxGeometry(0.182, 0.008, 0.172), mats.qdSteel);
        topRim.position.set(x, 0.172, z);
        hbm4Group.add(baseLogic, dramCube, topRim);
      }
    }
    root.add(hbm4Group);
    exp.add(hbm4Group, new THREE.Vector3(0, 0.14, 0));
    tag(hbm4Group, { partId: 'die_hbm4_stacks', specKey: 'vr_hbm4_memory', label: '8× HBM4 显存堆栈 (288 GB)', subLabel: '22.0 TB/s 单卡带宽 (2.75× GB300 HBM3e) · 2048-bit 接口' });
    interactiveGroups.set('die_hbm4_stacks', hbm4Group);

    // 4. NVLink 6 SerDes I/O Bridges (North & South edges of the CoWoS-L interposer)
    const serdesGroup = new THREE.Group();
    for (const sz of [-0.53, 0.53]) {
      for (let s = 0; s < 4; s++) {
        const bx = -0.33 + s * 0.22;
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.032, 0.09), mats.ledBlue);
        bridge.position.set(bx, 0.105, sz);
        serdesGroup.add(bridge);
      }
    }
    root.add(serdesGroup);
    exp.add(serdesGroup, new THREE.Vector3(0, 0.06, 0));
    tag(serdesGroup, { partId: 'die_nvlink6_serdes', specKey: 'vr_nvlink6_serdes', label: 'NVLink 6 高速 SerDes 桥接阵', subLabel: '单卡 1.8单 / 3.6双 TB/s (14.4单 / 28.8双 Tb/s)' });
    interactiveGroups.set('die_nvlink6_serdes', serdesGroup);

    // 5. Top Stiffener Frame + Direct-Liquid Copper Micro-Channel Cold Plate Lid
    const lidGroup = new THREE.Group();
    const coldLid = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.085, 1.32), mats.copper);
    coldLid.position.set(0, 0.26, 0);
    coldLid.castShadow = true;
    const inletNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 16), mats.coolantBlue);
    inletNozzle.position.set(-0.46, 0.35, 0);
    const outletNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 16), mats.coolantRed);
    outletNozzle.position.set(0.46, 0.35, 0);
    lidGroup.add(coldLid, inletNozzle, outletNozzle);
    root.add(lidGroup);
    exp.add(lidGroup, new THREE.Vector3(0, 0.72, 0));
    tag(lidGroup, { partId: 'die_lid_coldplate', specKey: 'vr_tray_coldplate', label: '精密微通道直触液冷顶盖', subLabel: '100% 温水 DLC 微通道直压 3nm 双光罩芯片' });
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
        { id: 'die_lid_coldplate', specKey: 'vr_tray_coldplate', label: '100% DLC 微通道冷板顶盖', pos: new THREE.Vector3(0, 1.08, 0) },
        { id: 'die_compute_twin', specKey: 'vr_rubin_silicon', label: '2× 3nm 光罩级硅片 (336B)', pos: new THREE.Vector3(0, 0.45, 0.22) },
        { id: 'die_hbm4_stacks', specKey: 'vr_hbm4_memory', label: '8× HBM4 (288 GB @ 22 TB/s)', pos: new THREE.Vector3(0.65, 0.32, 0.12) },
        { id: 'die_nvlink6_serdes', specKey: 'vr_nvlink6_serdes', label: 'NVLink 6 SerDes (3.6 TB/s 双)', pos: new THREE.Vector3(0, 0.22, 0.62) },
        { id: 'die_cowos_l', specKey: 'vr_cowos_l', label: 'CoWoS-L 中介层 & 硅桥', pos: new THREE.Vector3(-0.72, -0.18, 0.42) }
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
  // 2× NVL72 Racks + 800V DC Sidecar & Overhead Busbar (vs Legacy 54V Contrast)
  // + ConnectX-9 Scale-Out Optical Fabric (28.8 TB/s bi per rack) + CDU
  // ===========================================================================
  function buildTokenPod() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // 1. Left & Right Vera Rubin NVL72 Racks (72 + 72 = 144 Rubin GPUs!)
    const rackA = createCompactNvl72Rack('#1');
    rackA.position.set(-1.38, 0, 0);
    root.add(rackA);
    exp.add(rackA, new THREE.Vector3(-0.42, 0, 0.18));
    tag(rackA, { partId: 'pod_rack_a', specKey: 'rack_overview', targetMode: 'rack', label: '左柜：Vera Rubin NVL72 #1 (72× GPU)', subLabel: '2.52 EF 稠 / 3.60 EF 稀 · 20.736 TB HBM4 · 双击进入单柜' });
    interactiveGroups.set('pod_rack_a', rackA);

    const rackB = createCompactNvl72Rack('#2');
    rackB.position.set(1.38, 0, 0);
    root.add(rackB);
    exp.add(rackB, new THREE.Vector3(0.42, 0, 0.18));
    tag(rackB, { partId: 'pod_rack_b', specKey: 'rack_overview', targetMode: 'rack', label: '右柜：Vera Rubin NVL72 #2 (72× GPU)', subLabel: '双柜合体 144 GPU · 5.04 EF 稠 / 7.20 EF 稀 · 双击进入单柜' });
    interactiveGroups.set('pod_rack_b', rackB);

    // 2. Central 800V DC Power Sidecar + Overhead 800V Busbar Spine + Visual Legacy 54V Busbar Contrast
    const powerSidecarGroup = new THREE.Group();
    const sidecarBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.58, 1.06), mats.brushedDarkMetal);
    sidecarBody.position.set(0, 1.29, 0);
    sidecarBody.castShadow = true;
    powerSidecarGroup.add(sidecarBody);

    const sidecarHeader = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.04), hvdcHeaderMat);
    sidecarHeader.position.set(0, 2.46, 0.55);
    powerSidecarGroup.add(sidecarHeader);

    // 6× 800V DC Power-Steering / SST Rectifier Modules inside sidecar
    for (let m = 0; m < 6; m++) {
      const mod = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.28, 0.06), hvdcGold);
      mod.position.set(0, 2.10 - m * 0.34, 0.53);
      powerSidecarGroup.add(mod);
    }

    // Sleek Compact Overhead 800V DC Busbar Feeding Both Racks (~250A @ 200 kW)
    const hvdcBusMain = new THREE.Mesh(new THREE.BoxGeometry(3.56, 0.075, 0.085), hvdcGold);
    hvdcBusMain.position.set(0, 2.86, -0.26);
    powerSidecarGroup.add(hvdcBusMain);
    for (const rx of [-1.38, 1.38]) {
      const drop = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.28, 0.065), hvdcGold);
      drop.position.set(rx, 2.74, -0.26);
      powerSidecarGroup.add(drop);
    }

    // Floor-Level Reference Callout Block: Legacy 54V Bulky Massive Copper Busbars (for educational visual contrast!)
    const legacyBase = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.24), legacyCopper54v);
    legacyBase.position.set(0, 0.10, 0.88);
    powerSidecarGroup.add(legacyBase);

    root.add(powerSidecarGroup);
    exp.add(powerSidecarGroup, new THREE.Vector3(0, 0.24, -0.22));
    tag(powerSidecarGroup, { partId: 'pod_800v_sidecar', specKey: 'vr_800v_vs_54v', label: '800V DC 高压直流边柜 & 顶部母排', subLabel: '对比底部笨重 54V 粗铜排：电流骤降 ~14.8× · 支撑吉瓦工厂' });
    interactiveGroups.set('pod_800v_sidecar', powerSidecarGroup);

    // 3. ConnectX-9 Scale-Out Optical Fabric (Overhead Quantum-X800 / Spectrum-6 Spine + Fiber Arches)
    const opticalGroup = new THREE.Group();
    const spineSwitch = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.24, 0.62), mats.chassisSteel);
    spineSwitch.position.set(0, 3.24, 0.18);
    const spineStrip = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.04, 0.04), nvCyanGlow);
    spineStrip.position.set(0, 3.24, 0.50);
    opticalGroup.add(spineSwitch, spineStrip);

    // 6 Optical Fiber Trunks arching from Left & Right NVL72 Racks to Overhead Spine Switch
    const fiberCurves = [];
    for (let f = 0; f < 6; f++) {
      const side = f < 3 ? -1 : 1;
      const zOff = -0.18 + (f % 3) * 0.18;
      const p0 = new THREE.Vector3(side * 1.38, 2.66, zOff + 0.16);
      const pMid = new THREE.Vector3(side * 0.96, 3.44, zOff + 0.22);
      const p1 = new THREE.Vector3(side * 0.42, 3.24, zOff + 0.18);
      const curve = new THREE.QuadraticBezierCurve3(p0, pMid, p1);
      fiberCurves.push(curve);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.022, 8, false), f % 2 === 0 ? nvCyanGlow : mats.ledBlue);
      opticalGroup.add(tube);
    }

    root.add(opticalGroup);
    exp.add(opticalGroup, new THREE.Vector3(0, 0.55, 0.12));
    tag(opticalGroup, { partId: 'pod_cx9_optical', specKey: 'vr_pod_scaleout', label: 'ConnectX-9 全光 Scale-Out 网络', subLabel: '每柜 144× CX-9 → 14.4单 / 28.8双 TB/s (Quantum-X800 / Spectrum-6)' });
    interactiveGroups.set('pod_cx9_optical', opticalGroup);

    // 4. Rear Warm-Water CDU & Facility Liquid Supply/Return Headers
    const cduGroup = new THREE.Group();
    const headerGeo = new THREE.CylinderGeometry(0.058, 0.058, 3.8, 16);
    headerGeo.rotateZ(Math.PI / 2);
    const blueHeader = new THREE.Mesh(headerGeo, mats.coolantBlue);
    blueHeader.position.set(0, 0.24, -0.96);
    const redHeader = new THREE.Mesh(headerGeo, mats.coolantRed);
    redHeader.position.set(0, 0.46, -0.96);
    cduGroup.add(blueHeader, redHeader);
    root.add(cduGroup);
    exp.add(cduGroup, new THREE.Vector3(0, 0, -0.45));
    tag(cduGroup, { partId: 'pod_cdu_loop', specKey: 'vr_dlc_manifolds', label: 'AI 工厂级温水液冷总管 (CDU)', subLabel: '100% 温水 DLC 闭环冷却双柜 144× Rubin GPU' });
    interactiveGroups.set('pod_cdu_loop', cduGroup);

    // Animated Photons along ConnectX-9 Fiber Arches + 800V DC Pulses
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
        { id: 'pod_800v_sidecar', specKey: 'vr_800v_vs_54v', label: '800V DC 边柜 & 顶部直流母排', pos: new THREE.Vector3(0, 2.98, -0.25) },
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
          dc.m.position.set(THREE.MathUtils.lerp(0, dc.side * 1.48, dc.t), 2.86, -0.26);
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
