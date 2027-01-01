import * as THREE from 'three';
import { createCustomChipTexture, createBadgeTexture } from '../../utils/materials.js';

// Authentic 3D Studio Models for AMD Helios Rack (72× Instinct MI455X · CDNA 5 + 18× EPYC Venice · Zen 6)
// Signature Aesthetic: AMD Crimson (#ef4444) / Carbon Obsidian / CNC Copper / Open UALink Cyan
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
  // Signature AMD Crimson / Carbon / Open-Cyan PBR Materials
  const amdCrimson = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.42,
    metalness: 0.58,
    roughness: 0.26
  });
  const amdCrimsonGlow = new THREE.MeshStandardMaterial({
    color: 0xf87171,
    emissive: 0xef4444,
    emissiveIntensity: 1.45,
    roughness: 0.25
  });
  const carbonShell = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    metalness: 0.78,
    roughness: 0.34
  });
  const carbonMatte = new THREE.MeshStandardMaterial({
    color: 0x1f2633,
    metalness: 0.68,
    roughness: 0.42
  });
  const ualinkCyan = new THREE.MeshStandardMaterial({
    color: 0x00f5d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.68,
    metalness: 0.3,
    roughness: 0.24
  });
  const uecBlue = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.62,
    metalness: 0.35,
    roughness: 0.26
  });
  const hbm4Mat = new THREE.MeshStandardMaterial({
    color: 0x182538,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.28,
    metalness: 0.82,
    roughness: 0.2
  });
  const iodMat = new THREE.MeshStandardMaterial({
    color: 0x262f42,
    emissive: 0x7c2d12,
    emissiveIntensity: 0.22,
    metalness: 0.76,
    roughness: 0.24
  });
  const interposerMat = new THREE.MeshStandardMaterial({
    color: 0x0f2b3c,
    emissive: 0x0369a1,
    emissiveIntensity: 0.25,
    metalness: 0.65,
    roughness: 0.22
  });

  // Procedural High-Res Chip & Rack Badge Textures
  const mi455xDieMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('AMD INSTINCT', 'MI455X · CDNA 5', '432GB HBM4 · 23.3TB/s', '320B · 40.3PF MXFP4', '#ef4444', false),
    metalness: 0.74,
    roughness: 0.18
  });
  const xcdTileMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('TSMC 2nm', 'CDNA 5 XCD', '3D HYBRID-BONDED', 'MXFP4 / MXFP8 DENSE', '#ef4444', false),
    metalness: 0.78,
    roughness: 0.16
  });
  const veniceCpuMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('AMD EPYC', 'VENICE · ZEN 6', 'UP TO 256 CORES', 'PCIe 6 · 1.6TB/s MRDIMM', '#ef4444', true),
    metalness: 0.88,
    roughness: 0.22
  });
  const rackHeaderMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('AMD HELIOS', '44 OU ORW · 72× MI455X · 31.1TB HBM4', '#ef4444'),
    metalness: 0.42,
    roughness: 0.32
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

    // 1. 44 OU OCP Open Rack Wide (ORW) Double-Wide Frame
    const frameGroup = new THREE.Group();
    const postGeo = new THREE.BoxGeometry(0.065, H, 0.065);
    for (const sx of [-W / 2 + 0.035, W / 2 - 0.035]) {
      for (const sz of [-D / 2 + 0.035, D / 2 - 0.035]) {
        const post = new THREE.Mesh(postGeo, carbonShell);
        post.position.set(sx, H / 2, sz);
        post.castShadow = true;
        frameGroup.add(post);
      }
    }
    // Signature AMD Crimson vertical accent edge strips on front ORW posts
    for (const sx of [-W / 2 + 0.008, W / 2 - 0.008]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, H - 0.08, 0.028), amdCrimson);
      strip.position.set(sx, H / 2, D / 2 + 0.014);
      frameGroup.add(strip);
    }
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.06, D + 0.04), carbonShell);
    topCap.position.set(0, H + 0.02, 0);
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.08, D + 0.06), mats.rackFrame);
    basePlinth.position.set(0, 0.04, 0);
    basePlinth.receiveShadow = true;
    const headerPlate = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, 0.15, 0.035), rackHeaderMat);
    headerPlate.position.set(0, H - 0.08, D / 2 + 0.025);
    frameGroup.add(topCap, basePlinth, headerPlate);

    // Removable/X-Ray Perforated Side Panels
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.022, H - 0.12, D - 0.1), carbonMatte);
    sideL.position.set(-W / 2 - 0.01, H / 2, 0);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.022, H - 0.12, D - 0.1), carbonMatte);
    sideR.position.set(W / 2 + 0.01, H / 2, 0);
    frameGroup.add(sideL, sideR);
    xrayTargets.push(sideL, sideR, topCap);
    exp.add(sideL, new THREE.Vector3(-0.62, 0, 0));
    exp.add(sideR, new THREE.Vector3(0.62, 0, 0));
    exp.add(topCap, new THREE.Vector3(0, 0.35, 0));

    root.add(frameGroup);
    tag(frameGroup, { partId: 'helios_orw_frame', specKey: 'helios_orw_frame', label: '44 OU OCP Open Rack Wide (ORW) 开放双宽机架', subLabel: 'OCP 开源双宽结构 · 适配 245–246 kW 级 HPE 参考配置' });
    interactiveGroups.set('helios_orw_frame', frameGroup);

    // 2. 18× Helios 1P:4G Compute Trays (9 Lower + 9 Upper = 72× MI455X + 18× EPYC Venice)
    const traysGroup = new THREE.Group();
    const trayYs = [];
    for (let i = 0; i < 9; i++) trayYs.push(0.45 + i * 0.116);
    for (let i = 0; i < 9; i++) trayYs.push(2.14 + i * 0.116);

    const trayBodyGeo = new THREE.BoxGeometry(W - 0.18, 0.092, D - 0.18);
    const trayFaceGeo = new THREE.BoxGeometry(W - 0.16, 0.088, 0.032);
    const latchGeo = new THREE.BoxGeometry(0.036, 0.072, 0.048);
    const coldPlateMiniGeo = new THREE.BoxGeometry(0.22, 0.022, 0.24);
    const qsfpMiniGeo = new THREE.BoxGeometry(0.058, 0.024, 0.028);

    trayYs.forEach((ty, idx) => {
      const tray = new THREE.Group();
      tray.position.set(0, ty, 0.01);

      const body = new THREE.Mesh(trayBodyGeo, mats.chassisSteel);
      body.castShadow = true;
      tray.add(body);

      const face = new THREE.Mesh(trayFaceGeo, mats.bezelVent);
      face.position.set(0, 0, (D - 0.18) / 2 + 0.012);
      tray.add(face);

      // Left & Right AMD Crimson Ejector Handles
      for (const lx of [-(W - 0.16) / 2 + 0.025, (W - 0.16) / 2 - 0.025]) {
        const latch = new THREE.Mesh(latchGeo, amdCrimson);
        latch.position.set(lx, 0, (D - 0.18) / 2 + 0.026);
        tray.add(latch);
      }

      // 12× Front Pensando Vulcano 800G optical port LEDs along tray bezel
      for (let n = 0; n < 12; n++) {
        const nx = -0.52 + n * 0.094;
        const port = new THREE.Mesh(qsfpMiniGeo, n % 3 === 0 ? uecBlue : mats.darkPlastic);
        port.position.set(nx, 0, (D - 0.18) / 2 + 0.028);
        tray.add(port);
      }

      // Internal 4× MI455X Copper Cold Plate tops + 1× EPYC Venice visible on tray top when slid out
      for (let g = 0; g < 4; g++) {
        const cp = new THREE.Mesh(coldPlateMiniGeo, mats.copper);
        cp.position.set(-0.48 + g * 0.32, 0.052, -0.14);
        tray.add(cp);
      }
      const cpuMini = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.18), mats.purpleAccent);
      cpuMini.position.set(0, 0.052, 0.24);
      tray.add(cpuMini);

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

    // 3. Central UALink / UALoE Open Switch Bank + Orthogonal Rear Backplane Spine
    const switchGroup = new THREE.Group();
    for (let s = 0; s < 4; s++) {
      const sy = 1.62 + s * 0.105;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, 0.084, D - 0.2), carbonShell);
      sw.position.set(0, sy, -0.01);
      const swBar = new THREE.Mesh(new THREE.BoxGeometry(W - 0.30, 0.022, 0.03), ualinkCyan);
      swBar.position.set(0, sy, (D - 0.2) / 2 + 0.015);
      const swTag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.04), amdCrimsonGlow);
      swTag.position.set(-(W - 0.22) / 2 + 0.03, sy, (D - 0.2) / 2 + 0.018);
      switchGroup.add(sw, swBar, swTag);
    }
    // Rear Orthogonal Blind-Mate UALink Copper/Optical Spine Plane
    const spinePlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.86, 0.045), mats.copper);
    spinePlate.position.set(0, 1.80, -D / 2 + 0.07);
    switchGroup.add(spinePlate);
    for (let col = -3; col <= 3; col++) {
      const trace = new THREE.Mesh(new THREE.BoxGeometry(0.024, 2.82, 0.06), ualinkCyan);
      trace.position.set(col * 0.12, 1.80, -D / 2 + 0.055);
      switchGroup.add(trace);
    }
    root.add(switchGroup);
    exp.add(switchGroup, new THREE.Vector3(0, 0, -0.52));
    tag(switchGroup, { partId: 'helios_ualink_switches', specKey: 'helios_ualink_switches', targetMode: 'open_fabric', label: 'UALink / UALoE 开放交换托盘 & 正交背板', subLabel: '72 卡单跳一致性域 · 129.6单 / 259.2双 TB/s (标称 260) · 双击看开放互联' });
    interactiveGroups.set('helios_ualink_switches', switchGroup);

    // 4. OCP 50V DC Power Shelves (Bottom & Top) + Heavy Vertical 50V DC Copper Busbars
    const powerGroup = new THREE.Group();
    for (const py of [0.24, 3.32]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - 0.16, 0.19, D - 0.18), mats.chassisSteel);
      shelf.position.set(0, py, 0);
      powerGroup.add(shelf);
      for (let p = 0; p < 6; p++) {
        const px = -0.58 + p * 0.232;
        const recti = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.15, 0.045), mats.busbarSilverCopper);
        recti.position.set(px, py, (D - 0.18) / 2 + 0.015);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.016, 0.02), mats.ledAmber);
        led.position.set(px, py + 0.045, (D - 0.18) / 2 + 0.04);
        powerGroup.add(recti, led);
      }
    }
    // Dual Vertical 50V DC Busbar Rails in Rear Center
    for (const bx of [-0.54, 0.54]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 3.16, 0.04), mats.busbarSilverCopper);
      bar.position.set(bx, 1.78, -D / 2 + 0.02);
      powerGroup.add(bar);
    }
    root.add(powerGroup);
    exp.add(powerGroup, new THREE.Vector3(0, 0, -0.82));
    tag(powerGroup, { partId: 'helios_power_50v', specKey: 'helios_power_50v', label: 'OCP 电源框 & 50V DC 垂直盲插铜母排', subLabel: '74kW AIPS / 72kW HPRv2 · 官方未披露固定值 (HPE 参考 245–246 kW)' });
    interactiveGroups.set('helios_power_50v', powerGroup);

    // 5. Dual-Side ORW Direct Liquid Cooling (DLC) Manifolds + 18 Pairs of Blind-Mate QD Couplings
    const dlcGroup = new THREE.Group();
    const pipeGeo = new THREE.CylinderGeometry(0.042, 0.042, 3.22, 16);
    const supplyPipe = new THREE.Mesh(pipeGeo, mats.coolantBlue);
    supplyPipe.position.set(-W / 2 + 0.08, 1.78, -D / 2 + 0.14);
    const returnPipe = new THREE.Mesh(pipeGeo, mats.coolantRed);
    returnPipe.position.set(W / 2 - 0.08, 1.78, -D / 2 + 0.14);
    dlcGroup.add(supplyPipe, returnPipe);

    const qdGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.14, 10);
    qdGeo.rotateZ(Math.PI / 2);
    for (const ty of trayYs) {
      const qdL = new THREE.Mesh(qdGeo, mats.qdSteel);
      qdL.position.set(-W / 2 + 0.14, ty, -D / 2 + 0.14);
      const qdR = new THREE.Mesh(qdGeo, mats.qdSteel);
      qdR.position.set(W / 2 - 0.14, ty, -D / 2 + 0.14);
      dlcGroup.add(qdL, qdR);
    }
    root.add(dlcGroup);
    exp.add(dlcGroup, new THREE.Vector3(0, 0, -0.36));
    tag(dlcGroup, { partId: 'helios_dlc_manifolds', specKey: 'helios_dlc_manifolds', label: 'ORW 双宽直触液冷 (DLC) 冷热总管', subLabel: '18 组盲插无滴漏快换接头 (QD) · 100% 机柜级液冷' });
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
      setXRay(on) { for (const m of xrayTargets) m.material = on ? mats.rackFrameXray : carbonMatte; },
      update(dt, showCoolant, showFabric) {
        const dlcOffZ = dlcGroup.position.z;
        for (const d of coolantDrops) {
          d.m.visible = showCoolant;
          if (!showCoolant) continue;
          d.t = (d.t + dt * 0.42) % 1;
          const y = d.isSupply ? THREE.MathUtils.lerp(0.24, 3.34, d.t) : THREE.MathUtils.lerp(3.34, 0.24, d.t);
          d.m.position.set(d.isSupply ? -W / 2 + 0.08 : W / 2 - 0.08, y, -D / 2 + 0.14 + dlcOffZ);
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

    // Tray Sled Carrier & HDI Motherboard
    const sledBase = new THREE.Mesh(new THREE.BoxGeometry(TW + 0.06, 0.036, TD + 0.06), carbonShell);
    sledBase.position.set(0, -0.02, 0);
    sledBase.receiveShadow = true;
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(TW, 0.028, TD), mats.pcbBianca);
    pcb.position.set(0, 0.014, 0);
    pcb.receiveShadow = true;
    root.add(sledBase, pcb);

    // Signature AMD Crimson Front Tray Pull Handles
    for (const sx of [-TW / 2 - 0.015, TW / 2 + 0.015]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.09, 0.12), amdCrimson);
      handle.position.set(sx, 0.03, TD / 2 + 0.04);
      root.add(handle);
    }

    // 1. 4× AMD Instinct MI455X EAM Modules (Rear-Mid Row, 4 across on Double-Wide Tray!)
    const gpuGroup = new THREE.Group();
    const gpuXs = [-0.72, -0.24, 0.24, 0.72];
    for (const gx of gpuXs) {
      // EAM Substrate
      const sub = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.022, 0.44), mats.b300Substrate);
      sub.position.set(gx, 0.042, -0.14);
      gpuGroup.add(sub);

      // CDNA 5 Die Array
      const die = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.016, 0.24), mi455xDieMat);
      die.position.set(gx, 0.061, -0.14);
      gpuGroup.add(die);

      // 12× HBM4 Mini-Stacks (6 left + 6 right around each MI455X!)
      for (const side of [-0.145, 0.145]) {
        for (let h = 0; h < 6; h++) {
          const hz = -0.14 - 0.125 + h * 0.05;
          const stack = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.038), hbm4Mat);
          stack.position.set(gx + side, 0.059, hz);
          gpuGroup.add(stack);
        }
      }

      // Crimson EAM Retention Bracket
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.415, 0.012, 0.02), amdCrimson);
      frame.position.set(gx, 0.054, -0.355);
      gpuGroup.add(frame);
    }
    root.add(gpuGroup);
    exp.add(gpuGroup, new THREE.Vector3(0, 0.12, -0.06));
    tag(gpuGroup, { partId: 'tray_mi455x_quad', specKey: 'tray_mi455x_quad', targetMode: 'mi455x_chip', label: '4× Instinct MI455X EAM 模组', subLabel: '单盘 1.728 TB HBM4 @ 93.2 TB/s · 161.2 PF MXFP4 · 双击拆解单颗芯片' });
    interactiveGroups.set('tray_mi455x_quad', gpuGroup);

    // 2. 1× AMD EPYC "Venice" (6th-Gen Zen 6, up to 256 Cores) + 16× DDR5 ECC MRDIMMs
    const cpuGroup = new THREE.Group();
    const cpuSock = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.024, 0.34), mats.chassisSteel);
    cpuSock.position.set(0, 0.04, 0.34);
    const cpuIhs = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.018, 0.30), veniceCpuMat);
    cpuIhs.position.set(0, 0.06, 0.34);
    cpuGroup.add(cpuSock, cpuIhs);

    // 16× DDR5 ECC MRDIMMs (8 Left + 8 Right of Venice)
    for (const bankSide of [-1, 1]) {
      for (let d = 0; d < 8; d++) {
        const dx = bankSide * (0.24 + d * 0.036);
        const dimm = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.09, 0.30), mats.purpleAccent);
        dimm.position.set(dx, 0.075, 0.34);
        cpuGroup.add(dimm);
      }
    }
    // PCIe Gen 6 + Infinity Fabric Coherent Bus Visual Bridges to the 4 GPUs
    for (const gx of gpuXs) {
      const linkCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.045, 0.18),
        new THREE.Vector3(gx * 0.5, 0.045, 0.12),
        new THREE.Vector3(gx, 0.045, 0.06)
      );
      const bus = new THREE.Mesh(new THREE.TubeGeometry(linkCurve, 12, 0.01, 6, false), mats.nvGold);
      cpuGroup.add(bus);
    }
    root.add(cpuGroup);
    exp.add(cpuGroup, new THREE.Vector3(0, 0.24, 0.18));
    tag(cpuGroup, { partId: 'tray_epyc_venice', specKey: 'tray_epyc_venice', label: '1× AMD EPYC "Venice" (6代 Zen 6) + MRDIMM', subLabel: '最高 256 核 · DDR5 ECC MRDIMM (≤1.6 TB/s) · PCIe Gen 6 + Infinity Fabric' });
    interactiveGroups.set('tray_epyc_venice', cpuGroup);

    // 3. 12× AMD Pensando "Vulcano" 800G AI NICs (3× 800G per GPU!) arrayed along front I/O edge
    const nicGroup = new THREE.Group();
    for (let n = 0; n < 12; n++) {
      const nx = -0.88 + n * 0.16;
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.078, 0.20), carbonMatte);
      card.position.set(nx, 0.07, 0.64);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.126, 0.014, 0.18), amdCrimson);
      stripe.position.set(nx, 0.112, 0.64);
      const osfp = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.036, 0.042), uecBlue);
      osfp.position.set(nx, 0.068, 0.755);
      nicGroup.add(card, stripe, osfp);
    }
    root.add(nicGroup);
    exp.add(nicGroup, new THREE.Vector3(0, 0.18, 0.44));
    tag(nicGroup, { partId: 'tray_vulcano_nics', specKey: 'tray_vulcano_nics', targetMode: 'open_fabric', label: '12× Pensando "Vulcano" 800G AI 网卡 (3/GPU)', subLabel: 'Ultra Ethernet (UEC) & RoCE · 单盘 9.6单 / 19.2双 Tb/s · 双击看集群互联' });
    interactiveGroups.set('tray_vulcano_nics', nicGroup);

    // 4. CNC Copper Direct Liquid Cold Plates (4× MI455X + 1× EPYC Venice) + Manifold Loops
    const coldGroup = new THREE.Group();
    for (const gx of gpuXs) {
      const cp = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.048, 0.42), mats.copper);
      cp.position.set(gx, 0.115, -0.14);
      cp.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.26), amdCrimson);
      cap.position.set(gx, 0.145, -0.14);
      coldGroup.add(cp, cap);
    }
    const cpuCp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.042, 0.32), mats.copper);
    cpuCp.position.set(0, 0.11, 0.34);
    coldGroup.add(cpuCp);

    // Blue Supply & Red Return Coolant Header Tubes across Tray Cold Plates
    const supplyTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.72, 12), mats.coolantBlue);
    supplyTube.rotation.z = Math.PI / 2;
    supplyTube.position.set(0, 0.155, -0.32);
    const returnTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.72, 12), mats.coolantRed);
    returnTube.rotation.z = Math.PI / 2;
    returnTube.position.set(0, 0.155, 0.04);
    // Branch tubes to Venice Cold Plate & Rear QD Couplings
    for (const [bx, mat] of [[-0.86, mats.coolantBlue], [0.86, mats.coolantRed]]) {
      const rearRun = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.82, 12), mat);
      rearRun.rotation.x = Math.PI / 2;
      rearRun.position.set(bx, 0.155, -0.34);
      const qd = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 12), mats.qdSteel);
      qd.rotation.x = Math.PI / 2;
      qd.position.set(bx, 0.155, -0.77);
      coldGroup.add(rearRun, qd);
    }
    coldGroup.add(supplyTube, returnTube);
    root.add(coldGroup);
    exp.add(coldGroup, new THREE.Vector3(0, 0.62, 0));
    tag(coldGroup, { partId: 'tray_cold_plates', specKey: 'tray_cold_plates', label: 'CNC 铜质直触液冷冷板 & 盲插水路', subLabel: '串联直冷 4× MI455X + 1× EPYC Venice · 零风扇静音散热' });
    interactiveGroups.set('tray_cold_plates', coldGroup);

    // 5. Rear Blind-Mate UALink Orthogonal Connectors & 50V DC Power Clips
    const dockGroup = new THREE.Group();
    for (let u = 0; u < 8; u++) {
      const ux = -0.62 + u * 0.178;
      const conn = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.068, 0.11), ualinkCyan);
      conn.position.set(ux, 0.055, -TD / 2 - 0.03);
      dockGroup.add(conn);
    }
    for (const px of [-0.74, 0.74]) {
      const clip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.075, 0.14), mats.busbarSilverCopper);
      clip.position.set(px, 0.05, -TD / 2 - 0.04);
      dockGroup.add(clip);
    }
    root.add(dockGroup);
    exp.add(dockGroup, new THREE.Vector3(0, 0.06, -0.34));
    tag(dockGroup, { partId: 'tray_ualink_dock', specKey: 'tray_ualink_dock', label: '背部 UALink 盲插背板口 & 50V DC 卡爪', subLabel: '单盘 14.4 TB/s 双向 Scale-Up · 50V DC 母排盲插取电' });
    interactiveGroups.set('tray_ualink_dock', dockGroup);

    // Animated Tray Coolant Flow Particles
    const flowDrops = [];
    const dropGeo = new THREE.SphereGeometry(0.022, 8, 8);
    const blueMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (let i = 0; i < 12; i++) {
      const isBlue = i < 6;
      const m = new THREE.Mesh(dropGeo, isBlue ? blueMat : redMat);
      root.add(m);
      flowDrops.push({ m, isBlue, t: (i % 6) / 6 });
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
          d.t = (d.t + dt * 0.48) % 1;
          const x = d.isBlue ? THREE.MathUtils.lerp(-0.84, 0.84, d.t) : THREE.MathUtils.lerp(0.84, -0.84, d.t);
          d.m.position.set(x, 0.155 + yOff, d.isBlue ? -0.32 : 0.04);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 3: INSTINCT MI455X 3D CHIPLET EXPLODED VIEW
  // 2nm CDNA 5 XCD + 3nm IOD (320B Transistors) + 12× HBM4 Stacks (432 GB @ 23.3 TB/s) + 3D Interposer + EAM + DLC Lid
  // ===========================================================================
  function buildMi455xChip() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // Layer 1: EAM Package Substrate + Gold Decoupling Capacitor Ring
    const subGroup = new THREE.Group();
    const subBase = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.056, 1.54), mats.b300Substrate);
    subBase.position.set(0, 0.028, 0);
    subBase.receiveShadow = true;
    subGroup.add(subBase);
    // Gold SMD decoupling capacitors around EAM perimeter
    const capGeo = new THREE.BoxGeometry(0.042, 0.022, 0.024);
    for (let i = 0; i < 16; i++) {
      const x = -0.75 + i * 0.10;
      const cF = new THREE.Mesh(capGeo, mats.nvGold);
      cF.position.set(x, 0.066, 0.68);
      const cB = new THREE.Mesh(capGeo, mats.nvGold);
      cB.position.set(x, 0.066, -0.68);
      subGroup.add(cF, cB);
    }
    // Perimeter Crimson EAM Stiffener Rim
    for (const sz of [-0.74, 0.74]) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.024, 0.035), amdCrimson);
      rim.position.set(0, 0.068, sz);
      subGroup.add(rim);
    }
    root.add(subGroup);
    exp.add(subGroup, new THREE.Vector3(0, -0.18, 0));
    tag(subGroup, { partId: 'chip_substrate', specKey: 'chip_substrate', label: 'EAM 增强型加速器封装基板', subLabel: 'Enhanced Accelerator Module · 承载 320B 供电与 UALink 扇出' });
    interactiveGroups.set('chip_substrate', subGroup);

    // Layer 2: 3D Hybrid-Bonded Active Silicon Interposer
    const interposerGroup = new THREE.Group();
    const ipSlab = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.032, 1.24), interposerMat);
    ipSlab.position.set(0, 0.088, 0);
    interposerGroup.add(ipSlab);
    // Glowing High-Speed Copper/Cyan Interposer Routing Channels connecting IOD to 12× HBM4
    for (let r = 0; r < 6; r++) {
      const rz = -0.45 + r * 0.18;
      const channel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.008, 0.028), ualinkCyan);
      channel.position.set(0, 0.107, rz);
      interposerGroup.add(channel);
    }
    root.add(interposerGroup);
    exp.add(interposerGroup, new THREE.Vector3(0, 0.04, 0));
    tag(interposerGroup, { partId: 'chip_interposer', specKey: 'chip_interposer', label: '3D 混合键合超高密度硅中介层', subLabel: '亚微米硅桥接通道 · 支撑 12 栈 HBM4 23.3 TB/s 全速互连' });
    interactiveGroups.set('chip_interposer', interposerGroup);

    // Layer 3: 4× TSMC 3nm Active I/O Dies (IOD Base Layer)
    const iodGroup = new THREE.Group();
    for (const ix of [-0.24, 0.24]) {
      for (const iz of [-0.28, 0.28]) {
        const iod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.038, 0.48), iodMat);
        iod.position.set(ix, 0.138, iz);
        iod.castShadow = true;
        const border = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.01, 0.49), mats.nvGold);
        border.position.set(ix, 0.122, iz);
        iodGroup.add(iod, border);
      }
    }
    root.add(iodGroup);
    exp.add(iodGroup, new THREE.Vector3(0, 0.28, 0));
    tag(iodGroup, { partId: 'chip_iod_layer', specKey: 'chip_iod_layer', label: '4× TSMC 3nm 主动 I/O 基础芯粒 (IOD)', subLabel: 'Infinity Cache + 12 路 HBM4 控制器 + UALink 3.6 TB/s SerDes' });
    interactiveGroups.set('chip_iod_layer', iodGroup);

    // Layer 4: 8× TSMC 2nm CDNA 5 Compute Chiplets (XCDs) 3D Hybrid-Bonded atop IODs
    const xcdGroup = new THREE.Group();
    for (const cx of [-0.33, -0.14, 0.14, 0.33]) {
      for (const cz of [-0.28, 0.28]) {
        const xcd = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.034, 0.42), xcdTileMat);
        xcd.position.set(cx, 0.188, cz);
        xcd.castShadow = true;
        // Thin crimson 3D hybrid-bond glow rim underneath each XCD
        const bond = new THREE.Mesh(new THREE.BoxGeometry(0.174, 0.008, 0.426), amdCrimsonGlow);
        bond.position.set(cx, 0.17, cz);
        xcdGroup.add(xcd, bond);
      }
    }
    root.add(xcdGroup);
    exp.add(xcdGroup, new THREE.Vector3(0, 0.62, 0));
    tag(xcdGroup, { partId: 'chip_xcd_chiplets', specKey: 'chip_xcd_chiplets', label: '8× TSMC 2nm CDNA 5 计算芯粒 (XCD)', subLabel: '320B 晶体管 · 40.3 PF MXFP4 / 20.1 PF MXFP8 / 5.0 PF BF16 稠密' });
    interactiveGroups.set('chip_xcd_chiplets', xcdGroup);

    // Layer 5: 12× HBM4 Memory Stacks (6 Left + 6 Right = 432 GB @ 23.3 TB/s!)
    const hbmGroup = new THREE.Group();
    const hbmLeft = new THREE.Group();
    const hbmRight = new THREE.Group();

    function createHbm4Stack(x, z) {
      const sg = new THREE.Group();
      // Base Logic Die (HBM4 custom logic base!)
      const logicBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.155), mats.copper);
      logicBase.position.set(x, 0.118, z);
      sg.add(logicBase);
      // 4 Visual DRAM Multi-Hi Tiers
      for (let tier = 0; tier < 4; tier++) {
        const dram = new THREE.Mesh(new THREE.BoxGeometry(0.154, 0.018, 0.148), hbm4Mat);
        dram.position.set(x, 0.140 + tier * 0.022, z);
        dram.castShadow = true;
        sg.add(dram);
      }
      // Top Cyan Accent Micro-Bevel
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.156, 0.008, 0.150), ualinkCyan);
      top.position.set(x, 0.228, z);
      sg.add(top);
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
    tag(hbmGroup, { partId: 'chip_hbm4_12stacks', specKey: 'chip_hbm4_12stacks', label: '12× HBM4 高带宽显存堆栈 (左6 + 右6)', subLabel: '432 GB @ 23.3 TB/s · 容量比 Vera Rubin NVL72 (288 GB) 多 +50%！' });
    interactiveGroups.set('chip_hbm4_12stacks', hbmGroup);

    // Layer 6: Machined Copper Micro-Channel DLC Cold Plate Lid
    const lidGroup = new THREE.Group();
    const lidPlate = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.072, 1.32), mats.copper);
    lidPlate.position.set(0, 0.295, 0);
    lidPlate.castShadow = true;
    const lidFrame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.036, 1.38), amdCrimson);
    lidFrame.position.set(0, 0.325, 0);
    const inlet = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 16), mats.coolantBlue);
    inlet.position.set(-0.48, 0.39, -0.42);
    const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 16), mats.coolantRed);
    outlet.position.set(0.48, 0.39, 0.42);
    lidGroup.add(lidPlate, lidFrame, inlet, outlet);
    root.add(lidGroup);
    exp.add(lidGroup, new THREE.Vector3(0, 1.05, 0));
    tag(lidGroup, { partId: 'chip_lid_coldplate', specKey: 'chip_lid_coldplate', label: 'CNC 铜质微通道直触液冷冷板盖', subLabel: '全覆盖 3D XCD 计算热点与 12 栈 HBM4 均温散热' });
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
    const coreOct = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.42, 8), carbonShell);
    coreOct.position.set(-0.35, 1.38, 0);
    coreOct.castShadow = true;
    const coreRingTop = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.036, 12, 32), ualinkCyan);
    coreRingTop.rotation.x = Math.PI / 2;
    coreRingTop.position.set(-0.35, 1.60, 0);
    const coreRingBot = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.036, 12, 32), amdCrimsonGlow);
    coreRingBot.rotation.x = Math.PI / 2;
    coreRingBot.position.set(-0.35, 1.16, 0);
    const corePillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.96, 16), mats.copper);
    corePillar.position.set(-0.35, 0.68, 0);
    ualinkGroup.add(coreOct, coreRingTop, coreRingBot, corePillar);
    root.add(ualinkGroup);
    exp.add(ualinkGroup, new THREE.Vector3(0, 0.36, 0));
    tag(ualinkGroup, { partId: 'fabric_ualink_core', specKey: 'fabric_ualink_core', label: 'UALink / UALoE 开放 Scale-Up 单跳核心', subLabel: '72× MI455X · 129.6单 / 259.2双 TB/s (标称 260 TB/s)' });
    interactiveGroups.set('fabric_ualink_core', ualinkGroup);

    // 2. 18× Helios Compute Tray Nodes arranged in a 3D ring around the UALink Core (72× MI455X!)
    const nodesGroup = new THREE.Group();
    const ualinkCurves = [];
    const trayRadius = 1.38;
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const nx = -0.35 + Math.cos(ang) * trayRadius;
      const nz = Math.sin(ang) * trayRadius;
      const ny = 0.28 + (i % 2) * 0.16;

      const nodeBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.11, 0.22), carbonMatte);
      nodeBox.position.set(nx, ny, nz);
      nodeBox.lookAt(-0.35, ny, 0);
      nodeBox.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.20), amdCrimson);
      cap.position.set(nx, ny + 0.064, nz);
      cap.lookAt(-0.35, ny + 0.064, 0);
      nodesGroup.add(nodeBox, cap);

      // UALink radial beam from each compute tray to central UALink switch core
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(nx, ny + 0.06, nz),
        new THREE.Vector3((nx - 0.35) * 0.5, 0.96, nz * 0.5),
        new THREE.Vector3(-0.35, 1.35, 0)
      );
      ualinkCurves.push(curve);
      const beam = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.011, 6, false), ualinkCyan);
      nodesGroup.add(beam);
    }
    root.add(nodesGroup);
    exp.add(nodesGroup, new THREE.Vector3(0, -0.10, 0.22));
    tag(nodesGroup, { partId: 'fabric_helios_nodes', specKey: 'helios_compute_trays', targetMode: 'compute_tray', label: '18× Helios 计算托盘阵列 (72× MI455X)', subLabel: '31.104 TB HBM4 · 1.678 PB/s 显存带宽 · 双击看托盘' });
    interactiveGroups.set('fabric_helios_nodes', nodesGroup);

    // 3. Right Stage: Ultra Ethernet (UEC) Scale-Out Leaf-Spine (216× 800G Pensando Vulcano = 43.2 TB/s bi)
    const uecGroup = new THREE.Group();
    const uecCurves = [];
    // 3 Stacked UEC Leaf/Spine Switches representing 43.2 TB/s bidirectional fabric
    for (let s = 0; s < 3; s++) {
      const sy = 0.65 + s * 0.48;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.72), carbonShell);
      sw.position.set(2.35, sy, 0);
      sw.castShadow = true;
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.055, 0.75), uecBlue);
      face.position.set(2.35, sy, 0);
      uecGroup.add(sw, face);

      // High-bandwidth Ultra Ethernet optical fiber arcs from Helios rack domain to UEC Spine!
      const arc = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0.55, 0.85 + s * 0.25, (s - 1) * 0.45),
        new THREE.Vector3(1.45, 1.55 + s * 0.35, (s - 1) * 0.32),
        new THREE.Vector3(1.92, sy, (s - 1) * 0.18)
      );
      uecCurves.push(arc);
      const fiber = new THREE.Mesh(new THREE.TubeGeometry(arc, 24, 0.022, 8, false), uecBlue);
      uecGroup.add(fiber);
    }
    // Peer Helios Rack silhouette behind UEC Spine showing multi-rack 10,000+ GPU AI Factory scaling
    for (const pz of [-0.95, 0.95]) {
      const peer = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.32, 0.46), mats.rackFrame);
      peer.position.set(3.25, 0.66, pz);
      const peerStripe = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.06, 0.48), amdCrimson);
      peerStripe.position.set(3.25, 1.24, pz);
      uecGroup.add(peer, peerStripe);
    }
    root.add(uecGroup);
    exp.add(uecGroup, new THREE.Vector3(0.48, 0.12, 0));
    tag(uecGroup, { partId: 'fabric_uec_spine', specKey: 'fabric_uec_spine', label: 'Ultra Ethernet (UEC) 216× 800G 跨柜脊骨', subLabel: 'Pensando Vulcano 800G · 172.8单 / 345.6双 Tb/s (43.2 TB/s 双向 · +50%)' });
    interactiveGroups.set('fabric_uec_spine', uecGroup);

    // 4. Far-Left Reference Pedestal: Closed Proprietary NVLink 6 Domain (Vera Rubin NVL72 Comparison)
    const compareGroup = new THREE.Group();
    const nvBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.56, 0.68), mats.rackFrame);
    nvBox.position.set(-2.65, 0.78, -0.55);
    const nvWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.88, 1.68, 0.80)),
      new THREE.LineBasicMaterial({ color: 0x76b900, transparent: true, opacity: 0.85 })
    );
    nvWire.position.set(-2.65, 0.84, -0.55);
    const nvCore = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.70), mats.nvGreenEmissive);
    nvCore.position.set(-2.65, 0.82, -0.55);
    compareGroup.add(nvBox, nvWire, nvCore);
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
