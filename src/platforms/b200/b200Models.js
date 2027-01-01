import * as THREE from 'three';
import { createCustomChipTexture, createBadgeTexture, createSiliconDieMaterial } from '../../utils/materials.js';
import {
  createBeveledBox,
  createSkivedFinArray,
  createVRMStageBank,
  createDieMLCCRing,
  createTorxScrewCluster,
  createOSFPCageRow,
  createAxialFan,
  createSmoothPipe
} from '../../utils/realisticParts.js';

// Authentic 3D Studio Models for NVIDIA DGX B200 (10U Air-Cooled 8-GPU Flagship Server)
// 4 Interactive Views:
//   1. chassis: Full 10U DGX B200 (Gold Bezel, 5 Front Fans, 8 U.2 SSDs, Top 4U Xeon Tray, Bottom 6U HGX B200 Tray, Rear CX-7/BF-3 & 6x 3.3kW PSUs)
//   2. hgx: Detailed HGX B200 8-GPU Baseboard (8x Dual-Die B200 SXM6 + 8x HBM3e + 2x NVSwitch 5 + 8x Giant Copper Vapor-Chamber Heatsinks)
//   3. host: Upper 4U Dual Xeon 8570 Motherboard (2x Xeon 8570 + 32x DDR5 + PCIe Gen5 Switches + 8x CX-7 + 2x BF-3 + M.2/U.2)
//   4. cooling: 5x Dual-Rotor Fan Wall + Thermal Airflow Streamlines + 6x 3.3kW (5+1) PSU Bay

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

function toggleXRayList(meshes, enabled, xrayMat) {
  for (const m of meshes) {
    if (!m.userData._origMat) m.userData._origMat = m.material;
    m.material = enabled ? xrayMat : m.userData._origMat;
  }
}

export function buildB200Views(mats) {
  const b200DieMat = createSiliconDieMaterial('NVIDIA', 'B200 SXM6', '180GB HBM3e · 8TB/s', '1,000W · NV-HBI 10TB/s', '#95e600');
  const nvSwitchDieMat = createSiliconDieMaterial('NVIDIA', 'NVSWITCH 5', '1.8 TB/s / GPU', 'SHARP v4 · 14.4 TB/s', '#d8b454');
  const xeonIhsMat = new THREE.MeshPhysicalMaterial({
    map: createCustomChipTexture('INTEL', 'XEON 8570', '56-CORE · 2.1-4.0GHz', 'PCIE GEN5 · DDR5', '#38bdf8', true),
    metalness: 0.90,
    roughness: 0.20,
    clearcoat: 0.16
  });
  const dgxBadgeMat = new THREE.MeshPhysicalMaterial({
    map: createBadgeTexture('NVIDIA DGX', 'B200 · 10U 8× BLACKWELL', '#76b900'),
    roughness: 0.26,
    metalness: 0.52,
    clearcoat: 0.38
  });

  // Helper: Build a detailed skived copper/aluminum vapor-chamber heatsink tower
  function buildB200HeatsinkTower(w, h, d, finCount, withHeatpipes = false) {
    const tower = new THREE.Group();
    const baseH = Math.max(0.022, h * 0.085);
    const finH = h - baseH - 0.014;

    // CNC-beveled copper vapor-chamber cold base
    const vcBase = createBeveledBox(w, baseH, d, 0.016, 0.004, mats.copper);
    vcBase.position.y = -h / 2 + baseH / 2;
    tower.add(vcBase);

    // Ultra-dense skived copper core fins + outer brushed aluminum shroud plates
    const fins = createSkivedFinArray(w * 0.94, finH, d * 0.94, finCount, mats.copper, 'z');
    fins.position.y = -h / 2 + baseH + finH / 2;
    tower.add(fins);

    // Machined brushed-aluminum airflow side cheek plates
    for (const sx of [-w / 2 + 0.005, w / 2 - 0.005]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.008, finH * 0.88, d * 0.92), mats.alFin);
      cheek.position.set(sx, -h / 2 + baseH + finH / 2, 0);
      tower.add(cheek);
    }

    // CNC-beveled anodized top retention cap with chamfered copper accent stripe
    const topCap = createBeveledBox(w * 0.98, 0.014, d * 0.96, 0.012, 0.003, mats.anodizedObsidian);
    topCap.position.y = h / 2 - 0.007;
    tower.add(topCap);

    // Corner spring-loaded Torx mounting screws on the base flanges
    const sx = w * 0.43;
    const sz = d * 0.43;
    const screws = createTorxScrewCluster(
      [
        [-sx, -h / 2 + baseH + 0.004, -sz],
        [sx, -h / 2 + baseH + 0.004, -sz],
        [-sx, -h / 2 + baseH + 0.004, sz],
        [sx, -h / 2 + baseH + 0.004, sz]
      ],
      w * 0.042,
      mats
    );
    tower.add(screws);

    // Optional sintered copper heatpipes arcing from vapor base into upper fin stack
    if (withHeatpipes) {
      for (const side of [-1, 1]) {
        for (const pz of [-d * 0.24, d * 0.24]) {
          const { mesh: pipe } = createSmoothPipe(
            [
              [side * w * 0.22, -h / 2 + baseH * 0.5, pz],
              [side * w * 0.47, -h / 2 + baseH + finH * 0.16, pz],
              [side * w * 0.47, -h / 2 + baseH + finH * 0.84, pz],
              [side * w * 0.28, h / 2 - 0.022, pz]
            ],
            0.008,
            mats.copper
          );
          tower.add(pipe);
        }
      }
    }

    return tower;
  }

  // Helper: Ergonomic brushed aluminum rack pull handle (D-handle)
  function buildRackPullHandle(height, depth, sideSign) {
    const grp = new THREE.Group();
    const mountH = 0.042;
    const topStand = createBeveledBox(0.026, mountH, depth, 0.006, 0.003, mats.chassisSteel);
    topStand.position.set(0, height / 2 - mountH / 2, depth / 2);
    const botStand = createBeveledBox(0.026, mountH, depth, 0.006, 0.003, mats.chassisSteel);
    botStand.position.set(0, -height / 2 + mountH / 2, depth / 2);
    const grip = createBeveledBox(0.022, height, 0.024, 0.008, 0.004, mats.alFin);
    grip.position.set(0, 0, depth);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.008, height * 0.62, 0.008), mats.nvGold);
    accent.position.set(sideSign * 0.011, 0, depth + 0.008);
    grp.add(topStand, botStand, grip, accent);
    return grp;
  }

  // ===========================================================================
  // VIEW 1: FULL 10U DGX B200 CHASSIS (Scaled 2.4x: W=1.16, H=1.06, D=1.68)
  // ===========================================================================
  function buildChassis() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];
    const fanRotors = [];

    const W = 1.16, H = 1.04, D = 1.68;

    // Outer 10U Sheet-Metal Enclosure (Top + Sides)
    const topLid = createBeveledBox(W, 0.024, D, 0.016, 0.005, mats.chassisCover);
    topLid.position.set(0, H, 0);
    const botBase = createBeveledBox(W, 0.026, D, 0.014, 0.005, mats.chassisSteel);
    botBase.position.set(0, 0.013, 0);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.02, H, D), mats.brushedDarkMetal);
    sideL.position.set(-W / 2, H / 2, 0);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.02, H, D), mats.brushedDarkMetal);
    sideR.position.set(W / 2, H / 2, 0);
    root.add(topLid, botBase, sideL, sideR);
    xrayTargets.push(topLid, sideL, sideR);
    exp.add(topLid, new THREE.Vector3(0, 0.65, 0));
    exp.add(sideL, new THREE.Vector3(-0.48, 0, 0));
    exp.add(sideR, new THREE.Vector3(0.48, 0, 0));

    // 1. Iconic NVIDIA DGX Champagne-Gold CNC-Beveled Perimeter Frame + Honeycomb Vent Mesh
    const bezelGroup = new THREE.Group();
    const bezelZ = D / 2 + 0.062;
    const frameThick = 0.052;
    const frameDepth = 0.056;

    // Recessed hexagonal honeycomb perforated vent mesh panel
    const ventMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, H - 0.06, 0.026), mats.bezelVent);
    ventMesh.position.set(0, H / 2, bezelZ - 0.004);
    bezelGroup.add(ventMesh);

    // CNC-beveled champagne-gold perimeter frame (top, bottom, left, right rails)
    const topRail = createBeveledBox(W + 0.04, frameThick, frameDepth, 0.012, 0.008, mats.nvGold);
    topRail.position.set(0, H - frameThick / 2 + 0.012, bezelZ);
    const botRail = createBeveledBox(W + 0.04, frameThick, frameDepth, 0.012, 0.008, mats.nvGold);
    botRail.position.set(0, frameThick / 2 - 0.012, bezelZ);
    const leftRail = createBeveledBox(frameThick, H + 0.024, frameDepth, 0.012, 0.008, mats.nvGold);
    leftRail.position.set(-W / 2 + frameThick / 2 - 0.02, H / 2, bezelZ);
    const rightRail = createBeveledBox(frameThick, H + 0.024, frameDepth, 0.012, 0.008, mats.nvGold);
    rightRail.position.set(W / 2 - frameThick / 2 + 0.02, H / 2, bezelZ);
    bezelGroup.add(topRail, botRail, leftRail, rightRail);

    // Signature NVIDIA DGX gold geometric faceted chevron ribs framing the honeycomb grille
    for (let r = 0; r < 5; r++) {
      const barY = 0.16 + r * 0.165;
      const bar = createBeveledBox(W - 0.11, 0.020, 0.024, 0.006, 0.004, mats.nvGold);
      bar.position.set(0, barY, bezelZ + 0.018);
      bezelGroup.add(bar);
    }
    // Diagonal sculpted champagne-gold accent struts (signature DGX triangulation)
    for (const sx of [-1, 1]) {
      const diag = createBeveledBox(0.022, H * 0.72, 0.022, 0.006, 0.004, mats.nvGold);
      diag.position.set(sx * (W * 0.30), H * 0.48, bezelZ + 0.020);
      diag.rotation.z = sx * 0.24;
      bezelGroup.add(diag);
    }

    // Brushed aluminum ergonomic rack pull handles + Torx rack-ear fasteners
    for (const sx of [-1, 1]) {
      const handle = buildRackPullHandle(H * 0.74, 0.058, sx);
      handle.position.set(sx * (W / 2 + 0.014), H / 2, bezelZ + 0.014);
      bezelGroup.add(handle);
    }
    for (const sx of [-W / 2 - 0.002, W / 2 + 0.002]) {
      for (const sy of [H * 0.10, H * 0.90]) {
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.012, 6), mats.qdSteel);
        sc.rotation.x = Math.PI / 2;
        sc.position.set(sx, sy, bezelZ + 0.031);
        bezelGroup.add(sc);
      }
    }

    // Embossed DGX B200 badge on beveled champagne-gold carrier plate + status LED bar
    const badgeBack = createBeveledBox(0.50, 0.142, 0.026, 0.012, 0.005, mats.nvGold);
    badgeBack.position.set(0, H - 0.125, bezelZ + 0.024);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.116, 0.012), dgxBadgeMat);
    badge.position.set(0, H - 0.125, bezelZ + 0.036);
    const pwrLed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.010, 0.010), mats.nvGreenEmissive);
    pwrLed.position.set(0, H - 0.205, bezelZ + 0.032);
    bezelGroup.add(badgeBack, badge, pwrLed);

    root.add(bezelGroup);
    exp.add(bezelGroup, new THREE.Vector3(0, 0, 0.82));
    tag(bezelGroup, { partId: 'b200_bezel', specKey: 'b200_bezel', label: 'DGX 经典阳极金蜂窝前面板', subLabel: '磁吸快拆高通透进风导流罩' });
    interactiveGroups.set('b200_bezel', bezelGroup);

    // 2. 5x Front Hot-Swap Counter-Rotating Dual-Rotor Axial Fan Modules
    const fanGroup = new THREE.Group();
    for (let f = 0; f < 5; f++) {
      const fx = -0.44 + f * 0.22;
      const housing = createBeveledBox(0.205, 0.62, 0.14, 0.012, 0.005, mats.anodizedObsidian);
      housing.position.set(fx, 0.36, D / 2 - 0.06);
      fanGroup.add(housing);

      // 2 stacked swept 9-blade counter-rotating axial fans per hot-swap module
      const fanPositions = [0.22, 0.50];
      for (let idx = 0; idx < fanPositions.length; idx++) {
        const { group: fanObj, rotor } = createAxialFan(0.088, 0.145, mats);
        fanObj.position.set(fx, fanPositions[idx], D / 2 - 0.06);
        fanGroup.add(fanObj);
        fanRotors.push({ rotor, dir: (f + idx) % 2 === 0 ? 1 : -1 });
      }

      // Champagne-gold hot-swap extraction handle + status LED
      const handle = createBeveledBox(0.145, 0.022, 0.024, 0.006, 0.003, mats.nvGold);
      handle.position.set(fx, 0.655, D / 2 + 0.018);
      const fanLed = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.012), mats.nvGreenEmissive);
      fanLed.position.set(fx + 0.068, 0.655, D / 2 + 0.024);
      fanGroup.add(handle, fanLed);
    }
    root.add(fanGroup);
    exp.add(fanGroup, new THREE.Vector3(0, 0, 0.48));
    tag(fanGroup, { partId: 'b200_fans', specKey: 'b200_fans', targetMode: 'cooling', label: '5× 高静压双转子热插拔风扇墙', subLabel: '纯风冷前吸后排压制 14.3 kW · 双击看风道与供电' });
    interactiveGroups.set('b200_fans', fanGroup);

    // 3. 8x Front 3.84TB U.2 NVMe SSD Bays (Top Front Row)
    const ssdGroup = new THREE.Group();
    for (let d = 0; d < 8; d++) {
      const dx = -0.455 + d * 0.13;
      const drv = createBeveledBox(0.112, 0.165, 0.22, 0.008, 0.004, mats.anodizedObsidian);
      drv.position.set(dx, 0.84, D / 2 - 0.10);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.085, 0.012), mats.bezelVent);
      vent.position.set(dx, 0.855, D / 2 + 0.012);
      const latch = createBeveledBox(0.084, 0.022, 0.022, 0.004, 0.003, mats.chassisSteel);
      latch.position.set(dx, 0.785, D / 2 + 0.016);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.010, 0.012), mats.ledBlue);
      led.position.set(dx, 0.908, D / 2 + 0.014);
      ssdGroup.add(drv, vent, latch, led);
    }
    root.add(ssdGroup);
    exp.add(ssdGroup, new THREE.Vector3(0, 0.22, 0.56));
    tag(ssdGroup, { partId: 'b200_ssds', specKey: 'b200_ssds', targetMode: 'host', label: '8× 3.84TB U.2 NVMe SSD (RAID0)', subLabel: '30.72 TB 本地数据缓存盘 · 前抽热插拔' });
    interactiveGroups.set('b200_ssds', ssdGroup);

    // 4. Upper 4U Host Motherboard Drawer (2x Xeon 8570 + 32 DDR5)
    const hostGroup = new THREE.Group();
    const hostFloor = createBeveledBox(W - 0.06, 0.022, D - 0.42, 0.012, 0.004, mats.pcbBianca);
    hostFloor.position.set(0, 0.66, -0.08);
    hostGroup.add(hostFloor);
    for (const sx of [-0.26, 0.26]) {
      const cpu = createBeveledBox(0.18, 0.024, 0.22, 0.010, 0.003, xeonIhsMat);
      cpu.position.set(sx, 0.688, 0.02);
      const sinkBase = createBeveledBox(0.19, 0.018, 0.23, 0.008, 0.003, mats.copper);
      sinkBase.position.set(sx, 0.71, 0.02);
      const sinkFins = createSkivedFinArray(0.185, 0.095, 0.225, 18, mats.alFin, 'z');
      sinkFins.position.set(sx, 0.768, 0.02);
      hostGroup.add(cpu, sinkBase, sinkFins);
      // 16 DDR5 DIMMs per CPU
      for (const side of [-1, 1]) {
        for (let m = 0; m < 4; m++) {
          const dimm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.24), mats.anodizedObsidian);
          dimm.position.set(sx + side * (0.125 + m * 0.02), 0.71, 0.02);
          hostGroup.add(dimm);
        }
      }
    }
    root.add(hostGroup);
    exp.add(hostGroup, new THREE.Vector3(0, 0.42, 0));
    tag(hostGroup, { partId: 'b200_host_tray', specKey: 'b200_host_tray', targetMode: 'host', label: '上层 4U 双路 Xeon 8570 主板抽屉', subLabel: '112 核 + 2–4 TB DDR5 (32槽) · 双击进入精细爆炸图' });
    interactiveGroups.set('b200_host_tray', hostGroup);

    // 5. Lower 6U HGX B200 8-GPU Baseboard + Skived Copper/Al Fin Towers + Iridescent Dies + VRMs
    const hgxGroup = new THREE.Group();
    const hgxBoard = createBeveledBox(W - 0.06, 0.026, D - 0.36, 0.014, 0.005, mats.pcbBianca);
    hgxBoard.position.set(0, 0.08, -0.04);
    hgxGroup.add(hgxBoard);

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const gx = -0.39 + c * 0.26;
        const gz = -0.30 + r * 0.44;
        const sub = createBeveledBox(0.21, 0.014, 0.21, 0.010, 0.003, mats.b300Substrate);
        sub.position.set(gx, 0.10, gz);
        const gpu = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.15), b200DieMat);
        gpu.position.set(gx, 0.112, gz);
        const tower = buildB200HeatsinkTower(0.21, 0.36, 0.24, 18, false);
        tower.position.set(gx, 0.30, gz);
        hgxGroup.add(sub, gpu, tower);
      }
    }
    // 2x Iridescent NVSwitch 5 in center corridor
    for (const sx of [-0.22, 0.22]) {
      const nvsSub = createBeveledBox(0.16, 0.014, 0.16, 0.008, 0.003, mats.b300Substrate);
      nvsSub.position.set(sx, 0.10, -0.08);
      const nvsDie = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.11), nvSwitchDieMat);
      nvsDie.position.set(sx, 0.114, -0.08);
      const nvsFins = createSkivedFinArray(0.13, 0.075, 0.13, 12, mats.nvGold, 'z');
      nvsFins.position.set(sx, 0.16, -0.08);
      hgxGroup.add(nvsSub, nvsDie, nvsFins);
    }
    // Multi-phase VRM ferrite choke banks along front/rear baseboard edges
    const vrmFront = createVRMStageBank(10, 0.095, mats, 'x');
    vrmFront.scale.setScalar(0.68);
    vrmFront.position.set(0, 0.094, 0.50);
    const vrmRear = createVRMStageBank(10, 0.095, mats, 'x');
    vrmRear.scale.setScalar(0.68);
    vrmRear.position.set(0, 0.094, -0.58);
    hgxGroup.add(vrmFront, vrmRear);

    root.add(hgxGroup);
    exp.add(hgxGroup, new THREE.Vector3(0, -0.26, 0.28));
    tag(hgxGroup, { partId: 'b200_hgx_tray', specKey: 'b200_hgx_tray', targetMode: 'hgx', label: '下层 6U HGX B200 8卡底板', subLabel: '8× B200 (1.44TB HBM3e) + 2× NVSwitch 5 · 双击拆解底板' });
    interactiveGroups.set('b200_hgx_tray', hgxGroup);

    // 6. Rear Top Networking Bay: 8x ConnectX-7 (400G OSFP cages) + 2x BlueField-3
    const nicGroup = new THREE.Group();
    const nicFaceplate = createBeveledBox(W - 0.08, 0.24, 0.025, 0.008, 0.003, mats.chassisSteel);
    nicFaceplate.position.set(0, 0.78, -D / 2 + 0.015);
    nicGroup.add(nicFaceplate);

    // 8x ConnectX-7 400G OSFP rear cages (facing -Z!)
    const cx7Cages = createOSFPCageRow(8, 0.092, mats, 0x76b900);
    cx7Cages.rotation.y = Math.PI;
    cx7Cages.position.set(-0.14, 0.78, -D / 2 + 0.04);
    nicGroup.add(cx7Cages);

    // 4 internal dual-port ConnectX-7 cards with skived copper heatsinks
    for (let n = 0; n < 4; n++) {
      const nx = -0.41 + n * 0.184;
      const card = createBeveledBox(0.155, 0.18, 0.22, 0.008, 0.003, mats.pcbSwitch);
      card.position.set(nx, 0.78, -D / 2 + 0.15);
      nicGroup.add(card);
    }
    // 2x BlueField-3 DPUs with OSFP cages
    const bfCages = createOSFPCageRow(2, 0.11, mats, 0xa855f7);
    bfCages.rotation.y = Math.PI;
    bfCages.position.set(0.41, 0.78, -D / 2 + 0.04);
    nicGroup.add(bfCages);
    for (let b = 0; b < 2; b++) {
      const bx = 0.355 + b * 0.11;
      const bf = createBeveledBox(0.095, 0.19, 0.22, 0.008, 0.003, mats.purpleAccent);
      bf.position.set(bx, 0.78, -D / 2 + 0.15);
      nicGroup.add(bf);
    }
    root.add(nicGroup);
    exp.add(nicGroup, new THREE.Vector3(0, 0.32, -0.52));
    tag(nicGroup, { partId: 'b200_nics', specKey: 'b200_nics', targetMode: 'host', label: '8× ConnectX-7 (400G) + 2× BlueField-3', subLabel: '4× 双口 OSFP (3.2单/6.4双 Tb/s) + 2× 双口 DPU' });
    interactiveGroups.set('b200_nics', nicGroup);

    // 7. Rear Bottom 6x 3.3kW Hot-Swap PSUs (5+1 Redundancy)
    const psuGroup = new THREE.Group();
    for (let p = 0; p < 6; p++) {
      const px = -0.45 + p * 0.18;
      const psu = createBeveledBox(0.162, 0.265, 0.36, 0.010, 0.004, mats.anodizedObsidian);
      psu.position.set(px, 0.20, -D / 2 + 0.18);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.11, 0.012), mats.bezelVent);
      vent.position.set(px, 0.24, -D / 2 - 0.003);
      const handle = createBeveledBox(0.115, 0.024, 0.042, 0.005, 0.003, mats.ledAmber);
      handle.position.set(px, 0.125, -D / 2 - 0.018);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.014), mats.nvGreenEmissive);
      led.position.set(px + 0.052, 0.305, -D / 2 - 0.005);
      psuGroup.add(psu, vent, handle, led);
    }
    root.add(psuGroup);
    exp.add(psuGroup, new THREE.Vector3(0, -0.15, -0.56));
    tag(psuGroup, { partId: 'b200_psus', specKey: 'b200_psus', targetMode: 'cooling', label: '6× 3.3kW 热插拔电源 (5+1 冗余)', subLabel: '200–240V AC · 覆盖 14.3 kW 满载峰值' });
    interactiveGroups.set('b200_psus', psuGroup);

    // Animated Thermal Airflow Particles (Front Blue Cold -> Rear Red Hot!)
    const airGroup = new THREE.Group();
    root.add(airGroup);
    const airGeo = new THREE.SphereGeometry(0.018, 8, 8);
    const airDrops = [];
    for (let i = 0; i < 24; i++) {
      const m = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const mesh = new THREE.Mesh(airGeo, m);
      airGroup.add(mesh);
      airDrops.push({ mesh, mat: m, t: Math.random(), x: ((i % 6) - 2.5) * 0.18, y: 0.18 + Math.floor(i / 6) * 0.18 });
    }

    const calloutDefs = [
      { id: 'b200_bezel', label: 'DGX 阳极金蜂窝面板', base: new THREE.Vector3(0, 0.96, D / 2 + 0.09), offset: new THREE.Vector3(0, 0, 0.82), specKey: 'b200_bezel' },
      { id: 'b200_host_tray', label: '上4U 双路 Xeon 8570 + DDR5', base: new THREE.Vector3(-0.36, 0.85, 0.1), offset: new THREE.Vector3(0, 0.42, 0), specKey: 'b200_host_tray', mode: 'host' },
      { id: 'b200_hgx_tray', label: '下6U HGX B200 8卡底板 (双击拆解)', base: new THREE.Vector3(0.36, 0.35, 0.2), offset: new THREE.Vector3(0, -0.26, 0.28), specKey: 'b200_hgx_tray', mode: 'hgx' },
      { id: 'b200_nics', label: '8× CX-7 400G + 2× BlueField-3', base: new THREE.Vector3(0, 0.86, -D / 2), offset: new THREE.Vector3(0, 0.32, -0.52), specKey: 'b200_nics', mode: 'host' },
      { id: 'b200_psus', label: '6× 3.3kW 电源 (5+1 冗余)', base: new THREE.Vector3(-0.25, 0.22, -D / 2), offset: new THREE.Vector3(0, -0.15, -0.56), specKey: 'b200_psus', mode: 'cooling' }
    ];
    const callouts = calloutDefs.map((c) => ({ ...c, pos: c.base.clone() }));

    return {
      root, interactiveGroups, callouts, defaultExplode: 0,
      setExplode(a) { exp.apply(a); callouts.forEach((c, i) => c.pos.copy(calloutDefs[i].base).addScaledVector(calloutDefs[i].offset, a)); },
      setXRay(en) { toggleXRayList(xrayTargets, en, mats.rackFrameXray); },
      update(dt, showAir) {
        // Always spin the 5× counter-rotating axial fans smoothly
        for (const f of fanRotors) {
          f.rotor.rotation.z += dt * f.dir * 10.5;
        }
        airGroup.visible = showAir;
        if (!showAir) return;
        const cCold = new THREE.Color(0x38bdf8), cHot = new THREE.Color(0xf43f5e);
        for (const d of airDrops) {
          d.t = (d.t + dt * 0.42) % 1;
          const z = THREE.MathUtils.lerp(D / 2 + 0.1, -D / 2 - 0.15, d.t);
          d.mesh.position.set(d.x, d.y, z);
          d.mat.color.copy(cCold).lerp(cHot, d.t);
        }
      },
      defaultCamera: { pos: new THREE.Vector3(3.35, 2.15, 3.85), target: new THREE.Vector3(0, 0.52, 0) },
      cameraPresets: {
        front: { pos: new THREE.Vector3(0, 0.62, 4.35), target: new THREE.Vector3(0, 0.52, 0) },
        rear: { pos: new THREE.Vector3(0.45, 0.85, -4.25), target: new THREE.Vector3(0, 0.52, 0) },
        iso: { pos: new THREE.Vector3(3.35, 2.15, 3.85), target: new THREE.Vector3(0, 0.52, 0) },
        side: { pos: new THREE.Vector3(-4.2, 0.72, 0.1), target: new THREE.Vector3(0, 0.52, 0) },
        top: { pos: new THREE.Vector3(0.05, 4.6, 0.45), target: new THREE.Vector3(0, 0.42, 0) }
      }
    };
  }

  // ===========================================================================
  // VIEW 2: HGX B200 8-GPU BASEBOARD DETAILED EXPLODED VIEW
  // ===========================================================================
  function buildHgxDetail() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // Baseboard PCB + Multi-Phase VRM Choke Banks + 8× ConnectX-7 400G OSFP Rear Cages
    const pcbGroup = new THREE.Group();
    const pcb = createBeveledBox(1.78, 0.032, 1.46, 0.020, 0.005, mats.pcbBianca);
    pcb.position.set(0, -0.02, 0);
    pcbGroup.add(pcb);

    // Multi-phase VRM ferrite choke + DrMOS + solid polymer capacitor banks (front & rear rows)
    const vrmFront = createVRMStageBank(16, 0.10, mats, 'x');
    vrmFront.scale.setScalar(0.86);
    vrmFront.position.set(0, -0.004, 0.61);
    const vrmRear = createVRMStageBank(16, 0.10, mats, 'x');
    vrmRear.scale.setScalar(0.86);
    vrmRear.position.set(0, -0.004, -0.58);
    // Center inter-row VRM power distribution banks flanking NVSwitches
    const vrmMidL = createVRMStageBank(6, 0.088, mats, 'z');
    vrmMidL.scale.setScalar(0.75);
    vrmMidL.position.set(-0.78, -0.004, 0);
    const vrmMidR = createVRMStageBank(6, 0.088, mats, 'z');
    vrmMidR.scale.setScalar(0.75);
    vrmMidR.position.set(0.78, -0.004, 0);
    pcbGroup.add(vrmFront, vrmRear, vrmMidL, vrmMidR);

    // High-current plated copper power busbars
    for (const bz of [-0.66, 0.68]) {
      const busbar = createBeveledBox(1.58, 0.016, 0.028, 0.006, 0.003, mats.busbarSilverCopper);
      busbar.position.set(0, 0.004, bz);
      pcbGroup.add(busbar);
    }

    // 8× ConnectX-7 400G OSFP Rear Cages along rear mezzanine edge
    const osfpRear = createOSFPCageRow(8, 0.185, mats, 0x76b900);
    osfpRear.rotation.y = Math.PI;
    osfpRear.position.set(0, 0.024, -0.71);
    pcbGroup.add(osfpRear);

    // Board perimeter Torx mounting standoffs
    const boardScrews = createTorxScrewCluster(
      [
        [-0.84, 0.002, -0.68], [0.84, 0.002, -0.68],
        [-0.84, 0.002, 0.68], [0.84, 0.002, 0.68],
        [0, 0.002, -0.68], [0, 0.002, 0.68]
      ],
      0.018,
      mats
    );
    pcbGroup.add(boardScrews);

    root.add(pcbGroup);
    exp.add(pcbGroup, new THREE.Vector3(0, -0.26, 0));
    tag(pcbGroup, { partId: 'hgx_pcb', specKey: 'hgx_pcb', label: 'HGX B200 高层数大电流底板', subLabel: '8,000W GPU 供电 + 14.4 TB/s NVLink 5 走线' });
    interactiveGroups.set('hgx_pcb', pcbGroup);

    // 8x Dual-Die B200 SXM6 GPUs (2 rows x 4 cols) + Ultra-Dense Skived Copper/Al Fin Towers
    const gpusGroup = new THREE.Group();
    const sinksGroup = new THREE.Group();
    const dieGeo = new THREE.BoxGeometry(0.118, 0.014, 0.155);
    const hbmGeo = new THREE.BoxGeometry(0.034, 0.014, 0.04);

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const gx = -0.58 + c * 0.386;
        const gz = -0.34 + r * 0.68;
        const gpu = new THREE.Group();
        gpu.position.set(gx, 0.01, gz);

        // Beveled OAM/SXM6 organic substrate + metallic stiffener ring
        const sub = createBeveledBox(0.30, 0.018, 0.30, 0.014, 0.003, mats.b300Substrate);
        gpu.add(sub);

        // Dual iridescent Blackwell B200 silicon dies + 10 TB/s NV-HBI bridge
        const dL = new THREE.Mesh(dieGeo, b200DieMat); dL.position.set(-0.064, 0.015, 0);
        const dR = new THREE.Mesh(dieGeo, b200DieMat); dR.position.set(0.064, 0.015, 0);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.013, 0.145), mats.nvGold); bridge.position.set(0, 0.014, 0);
        gpu.add(dL, dR, bridge);

        // 8x HBM3e stacks (4 top + 4 bottom)
        for (const rs of [-1, 1]) {
          for (let h = 0; h < 4; h++) {
            const hbm = new THREE.Mesh(hbmGeo, mats.hbmStack);
            hbm.position.set(-0.09 + h * 0.06, 0.015, rs * 0.105);
            gpu.add(hbm);
          }
        }

        // Dense SMD MLCC ceramic capacitor ring + 4 corner SXM6 Torx fasteners
        gpu.add(createDieMLCCRing(0.132, 9, 0.013, mats));
        gpu.add(createTorxScrewCluster(
          [[-0.13, 0.014, -0.13], [0.13, 0.014, -0.13], [-0.13, 0.014, 0.13], [0.13, 0.014, 0.13]],
          0.011,
          mats
        ));
        gpusGroup.add(gpu);

        // Ultra-Dense Skived Copper/Aluminum Heatsink Fin Tower (28 fins + sintered copper heatpipes!)
        const tower = buildB200HeatsinkTower(0.30, 0.36, 0.30, 28, true);
        tower.position.set(gx, 0.24, gz);
        sinksGroup.add(tower);
      }
    }
    root.add(gpusGroup, sinksGroup);
    exp.add(gpusGroup, new THREE.Vector3(0, 0.04, 0));
    exp.add(sinksGroup, new THREE.Vector3(0, 0.62, 0));
    tag(gpusGroup, { partId: 'hgx_gpus', specKey: 'hgx_gpus', label: '8× NVIDIA Blackwell B200 SXM6', subLabel: '每卡 180GB HBM3e @ 8 TB/s · 双硅片 10 TB/s · 1,000W' });
    tag(sinksGroup, { partId: 'hgx_heatsinks', specKey: 'hgx_heatsinks', label: '8× 巨型纯铜铲齿均热板散热塔', subLabel: '3D 均热板 + 铜鳍阵列 · 压制 8× 1,000W 风冷热耗' });
    interactiveGroups.set('hgx_gpus', gpusGroup);
    interactiveGroups.set('hgx_heatsinks', sinksGroup);

    // 2x 5th-Gen Iridescent NVSwitch ASICs in Center Corridor
    const nvsGroup = new THREE.Group();
    for (const sx of [-0.34, 0.34]) {
      const sw = new THREE.Group();
      sw.position.set(sx, 0.015, 0);
      sw.add(createBeveledBox(0.24, 0.016, 0.24, 0.012, 0.003, mats.b300Substrate));
      // Chamfered champagne-gold stiffener rim framing the iridescent NVSwitch 5 die
      const rim = createBeveledBox(0.185, 0.010, 0.185, 0.008, 0.002, mats.nvGold);
      rim.position.y = 0.011;
      const die = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.016, 0.15), nvSwitchDieMat);
      die.position.y = 0.015;
      sw.add(rim, die, createDieMLCCRing(0.105, 7, 0.012, mats));
      nvsGroup.add(sw);
    }
    root.add(nvsGroup);
    exp.add(nvsGroup, new THREE.Vector3(0, 0.16, 0));
    tag(nvsGroup, { partId: 'hgx_nvswitch', specKey: 'hgx_nvswitch', label: '2× 第五代 NVSwitch ASIC', subLabel: '8 卡全互连 7.2单 / 14.4双 TB/s · SHARP v4' });
    interactiveGroups.set('hgx_nvswitch', nvsGroup);

    const sinkMeshes = [];
    sinksGroup.traverse((c) => { if (c.isMesh) sinkMeshes.push(c); });

    const calloutDefs = [
      { id: 'hgx_heatsinks', label: '8× 巨型 1000W 纯铜风冷塔', base: new THREE.Vector3(-0.55, 0.42, -0.36), offset: new THREE.Vector3(0, 0.62, 0), specKey: 'hgx_heatsinks' },
      { id: 'hgx_gpus', label: '8× B200 SXM6 (180GB HBM3e)', base: new THREE.Vector3(0.55, 0.05, 0.36), offset: new THREE.Vector3(0, 0.04, 0), specKey: 'hgx_gpus' },
      { id: 'hgx_nvswitch', label: '2× NVSwitch 5 (14.4 TB/s*)', base: new THREE.Vector3(0.34, 0.06, 0), offset: new THREE.Vector3(0, 0.16, 0), specKey: 'hgx_nvswitch' },
      { id: 'hgx_pcb', label: 'HGX B200 高速大电流底板', base: new THREE.Vector3(-0.78, -0.02, 0.55), offset: new THREE.Vector3(0, -0.26, 0), specKey: 'hgx_pcb' }
    ];
    const callouts = calloutDefs.map((c) => ({ ...c, pos: c.base.clone() }));

    return {
      root, interactiveGroups, callouts, defaultExplode: 0.72,
      setExplode(a) { exp.apply(a); callouts.forEach((c, i) => c.pos.copy(calloutDefs[i].base).addScaledVector(calloutDefs[i].offset, a)); },
      setXRay(en) { toggleXRayList(sinkMeshes, en, mats.rackFrameXray); },
      update: () => {},
      defaultCamera: { pos: new THREE.Vector3(2.85, 2.35, 3.25), target: new THREE.Vector3(0, 0.25, 0) },
      cameraPresets: {
        front: { pos: new THREE.Vector3(0, 1.05, 3.75), target: new THREE.Vector3(0, 0.25, 0) },
        rear: { pos: new THREE.Vector3(0.35, 1.15, -3.65), target: new THREE.Vector3(0, 0.25, 0) },
        iso: { pos: new THREE.Vector3(2.85, 2.35, 3.25), target: new THREE.Vector3(0, 0.25, 0) },
        side: { pos: new THREE.Vector3(-3.75, 1.05, 0.1), target: new THREE.Vector3(0, 0.25, 0) },
        top: { pos: new THREE.Vector3(0.05, 4.15, 0.45), target: new THREE.Vector3(0, 0.1, 0) }
      }
    };
  }

  // ===========================================================================
  // VIEW 3: UPPER 4U DUAL XEON 8570 MOTHERBOARD & NETWORKING
  // ===========================================================================
  function buildHostDetail() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    const mobo = createBeveledBox(1.64, 0.024, 1.50, 0.018, 0.004, mats.pcbBianca);
    mobo.position.set(0, -0.02, 0);
    root.add(mobo);
    exp.add(mobo, new THREE.Vector3(0, -0.22, 0));

    // 2x Xeon 8570 + LGA4677 retention sockets + VRM banks
    const cpuGroup = new THREE.Group();
    for (const sx of [-0.36, 0.36]) {
      const sock = createBeveledBox(0.28, 0.016, 0.32, 0.012, 0.003, mats.chassisSteel);
      sock.position.set(sx, 0.004, 0.08);
      const cpu = createBeveledBox(0.24, 0.022, 0.28, 0.010, 0.003, xeonIhsMat);
      cpu.position.set(sx, 0.020, 0.08);
      const vrm = createVRMStageBank(6, 0.052, mats, 'x');
      vrm.scale.setScalar(0.65);
      vrm.position.set(sx, 0.002, -0.14);
      cpuGroup.add(sock, cpu, vrm);
    }
    root.add(cpuGroup);
    exp.add(cpuGroup, new THREE.Vector3(0, 0.12, 0));
    tag(cpuGroup, { partId: 'host_cpus', specKey: 'host_cpus', label: '2× Intel Xeon Platinum 8570', subLabel: '共 112 核 · 第五代至强 · PCIe Gen5' });
    interactiveGroups.set('host_cpus', cpuGroup);

    // 32x DDR5 DIMMs
    const dimmGroup = new THREE.Group();
    for (const sx of [-0.36, 0.36]) {
      for (const side of [-1, 1]) {
        for (let m = 0; m < 8; m++) {
          const d = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.085, 0.30), mats.purpleAccent);
          d.position.set(sx + side * (0.165 + m * 0.018), 0.04, 0.08);
          dimmGroup.add(d);
        }
      }
    }
    root.add(dimmGroup);
    exp.add(dimmGroup, new THREE.Vector3(0, 0.28, 0.05));
    tag(dimmGroup, { partId: 'host_dimms', specKey: 'host_dimms', label: '32× DDR5 ECC 内存插槽', subLabel: '2 TB 标配 / 最高 4 TB 系统内存' });
    interactiveGroups.set('host_dimms', dimmGroup);

    // 8x ConnectX-7 (4x dual-port cards + 8x 400G OSFP rear cages!)
    const cx7Group = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const x = -0.48 + i * 0.24;
      const card = createBeveledBox(0.19, 0.018, 0.36, 0.008, 0.003, mats.pcbSwitch);
      card.position.set(x, 0.06, -0.52);
      const sink = createSkivedFinArray(0.11, 0.038, 0.15, 12, mats.copper, 'z');
      sink.position.set(x, 0.088, -0.48);
      const cages = createOSFPCageRow(2, 0.084, mats, 0x76b900);
      cages.rotation.y = Math.PI;
      cages.position.set(x, 0.082, -0.68);
      cx7Group.add(card, sink, cages);
    }
    root.add(cx7Group);
    exp.add(cx7Group, new THREE.Vector3(0, 0.22, -0.35));
    tag(cx7Group, { partId: 'host_cx7', specKey: 'host_cx7', label: '8× ConnectX-7 400G VPI (4× OSFP)', subLabel: '每 GPU 独享 400G · 合计 3.2单/6.4双 Tb/s' });
    interactiveGroups.set('host_cx7', cx7Group);

    // 2x BlueField-3 DPUs with skived gold heatsinks + OSFP cages
    const bf3Group = new THREE.Group();
    for (let i = 0; i < 2; i++) {
      const x = 0.44 + i * 0.22;
      const card = createBeveledBox(0.175, 0.018, 0.36, 0.008, 0.003, mats.purpleAccent);
      card.position.set(x, 0.06, -0.52);
      const sink = createSkivedFinArray(0.105, 0.042, 0.155, 12, mats.nvGold, 'z');
      sink.position.set(x, 0.09, -0.48);
      const cages = createOSFPCageRow(2, 0.076, mats, 0xa855f7);
      cages.rotation.y = Math.PI;
      cages.position.set(x, 0.082, -0.68);
      bf3Group.add(card, sink, cages);
    }
    root.add(bf3Group);
    exp.add(bf3Group, new THREE.Vector3(0.15, 0.18, -0.35));
    tag(bf3Group, { partId: 'host_bf3', specKey: 'host_bf3', label: '2× 双口 400G BlueField-3 DPU', subLabel: 'RoCEv2 存储 & 带内管理卸载' });
    interactiveGroups.set('host_bf3', bf3Group);

    // Front Storage: 8x U.2 + 2x M.2
    const stGroup = new THREE.Group();
    for (let d = 0; d < 8; d++) {
      const ssd = createBeveledBox(0.142, 0.044, 0.24, 0.008, 0.003, mats.anodizedObsidian);
      ssd.position.set(-0.56 + d * 0.16, 0.018, 0.56);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.010, 0.012), mats.ledBlue);
      led.position.set(-0.56 + d * 0.16, 0.024, 0.682);
      stGroup.add(ssd, led);
    }
    root.add(stGroup);
    exp.add(stGroup, new THREE.Vector3(0, 0.04, 0.36));
    tag(stGroup, { partId: 'host_storage', specKey: 'host_storage', label: '8× 3.84TB U.2 + 2× 1.92TB M.2', subLabel: '30.72 TB RAID0 缓存 + RAID1 系统盘' });
    interactiveGroups.set('host_storage', stGroup);

    const calloutDefs = [
      { id: 'host_cpus', label: '2× Intel Xeon 8570 (112核)', base: new THREE.Vector3(-0.36, 0.06, 0.08), offset: new THREE.Vector3(0, 0.12, 0), specKey: 'host_cpus' },
      { id: 'host_dimms', label: '32× DDR5 槽 (2–4 TB)', base: new THREE.Vector3(0.56, 0.10, 0.08), offset: new THREE.Vector3(0, 0.28, 0.05), specKey: 'host_dimms' },
      { id: 'host_cx7', label: '8× ConnectX-7 400G (4× OSFP)', base: new THREE.Vector3(-0.18, 0.12, -0.58), offset: new THREE.Vector3(0, 0.22, -0.35), specKey: 'host_cx7' },
      { id: 'host_bf3', label: '2× 双口 400G BlueField-3', base: new THREE.Vector3(0.55, 0.12, -0.55), offset: new THREE.Vector3(0.15, 0.18, -0.35), specKey: 'host_bf3' },
      { id: 'host_storage', label: '8× 3.84TB U.2 NVMe (RAID0)', base: new THREE.Vector3(0, 0.06, 0.62), offset: new THREE.Vector3(0, 0.04, 0.36), specKey: 'host_storage' }
    ];
    const callouts = calloutDefs.map((c) => ({ ...c, pos: c.base.clone() }));

    return {
      root, interactiveGroups, callouts, defaultExplode: 0.7,
      setExplode(a) { exp.apply(a); callouts.forEach((c, i) => c.pos.copy(calloutDefs[i].base).addScaledVector(calloutDefs[i].offset, a)); },
      setXRay: () => {},
      update: () => {},
      defaultCamera: { pos: new THREE.Vector3(2.75, 2.15, 3.05), target: new THREE.Vector3(0, 0.1, 0) },
      cameraPresets: {
        front: { pos: new THREE.Vector3(0, 0.95, 3.55), target: new THREE.Vector3(0, 0.1, 0) },
        rear: { pos: new THREE.Vector3(0.25, 1.05, -3.55), target: new THREE.Vector3(0, 0.1, 0) },
        iso: { pos: new THREE.Vector3(2.75, 2.15, 3.05), target: new THREE.Vector3(0, 0.1, 0) },
        side: { pos: new THREE.Vector3(-3.55, 1.0, 0), target: new THREE.Vector3(0, 0.1, 0) },
        top: { pos: new THREE.Vector3(0.05, 4.0, 0.4), target: new THREE.Vector3(0, 0.05, 0) }
      }
    };
  }

  // ===========================================================================
  // VIEW 4: 5-FAN AIRFLOW WALL & 6× 3.3kW PSU BAY
  // ===========================================================================
  function buildCoolingDetail() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const wallRotors = [];

    const fanWall = new THREE.Group();
    for (let f = 0; f < 5; f++) {
      const fx = -0.64 + f * 0.32;
      const box = createBeveledBox(0.285, 0.78, 0.22, 0.016, 0.006, mats.anodizedObsidian);
      box.position.set(fx, 0.22, 0.72);
      fanWall.add(box);

      const ys = [0.04, 0.40];
      for (let idx = 0; idx < ys.length; idx++) {
        const { group: fanObj, rotor } = createAxialFan(0.118, 0.23, mats);
        fanObj.position.set(fx, ys[idx], 0.72);
        fanWall.add(fanObj);
        wallRotors.push({ rotor, dir: (f + idx) % 2 === 0 ? 1 : -1 });
      }

      const latch = createBeveledBox(0.19, 0.028, 0.032, 0.006, 0.004, mats.nvGold);
      latch.position.set(fx, 0.625, 0.80);
      fanWall.add(latch);
    }
    root.add(fanWall);
    exp.add(fanWall, new THREE.Vector3(0, 0, 0.48));
    tag(fanWall, { partId: 'cool_fanwall', specKey: 'cool_fanwall', label: '5× 高静压双转子热插拔风扇墙', subLabel: '纯风冷压制 14.3 kW · N+1 热维护' });
    interactiveGroups.set('cool_fanwall', fanWall);

    // Center thermal duct silhouette
    const duct = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.65, 1.0), mats.rackFrameXray);
    duct.position.set(0, 0.18, 0);
    root.add(duct);

    const psuBay = new THREE.Group();
    for (let p = 0; p < 6; p++) {
      const px = -0.625 + p * 0.25;
      const mod = new THREE.Group();
      mod.position.set(px, 0.05, -0.78);
      mod.add(createBeveledBox(0.225, 0.365, 0.52, 0.012, 0.005, mats.anodizedObsidian));
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.16, 0.014), mats.bezelVent);
      vent.position.set(0, 0.06, -0.264);
      const h = createBeveledBox(0.155, 0.032, 0.055, 0.006, 0.003, mats.ledAmber);
      h.position.set(0, -0.095, -0.28);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.014), mats.nvGreenEmissive);
      led.position.set(0.072, 0.145, -0.266);
      mod.add(vent, h, led);
      psuBay.add(mod);
      exp.add(mod, new THREE.Vector3(0, 0, -0.35 - (p % 2) * 0.2));
    }
    root.add(psuBay);
    tag(psuBay, { partId: 'cool_psubay', specKey: 'cool_psubay', label: '6× 3.3kW 钛金热插拔电源 (5+1)', subLabel: '总装机 19.8 kW · 满足 14.3 kW 满载' });
    interactiveGroups.set('cool_psubay', psuBay);

    const calloutDefs = [
      { id: 'cool_fanwall', label: '5× 双转子暴力风扇墙', base: new THREE.Vector3(0, 0.66, 0.72), offset: new THREE.Vector3(0, 0, 0.48), specKey: 'cool_fanwall' },
      { id: 'cool_psubay', label: '6× 3.3kW 电源 (5+1 冗余)', base: new THREE.Vector3(0, 0.28, -0.82), offset: new THREE.Vector3(0, 0, -0.45), specKey: 'cool_psubay' }
    ];
    const callouts = calloutDefs.map((c) => ({ ...c, pos: c.base.clone() }));

    return {
      root, interactiveGroups, callouts, defaultExplode: 0.68,
      setExplode(a) { exp.apply(a); callouts.forEach((c, i) => c.pos.copy(calloutDefs[i].base).addScaledVector(calloutDefs[i].offset, a)); },
      setXRay: () => {},
      update(dt) {
        for (const f of wallRotors) {
          f.rotor.rotation.z += dt * f.dir * 11.0;
        }
      },
      defaultCamera: { pos: new THREE.Vector3(3.15, 1.85, 3.35), target: new THREE.Vector3(0, 0.2, 0) },
      cameraPresets: {
        front: { pos: new THREE.Vector3(0, 0.65, 4.0), target: new THREE.Vector3(0, 0.2, 0) },
        rear: { pos: new THREE.Vector3(0.35, 0.75, -4.0), target: new THREE.Vector3(0, 0.2, 0) },
        iso: { pos: new THREE.Vector3(3.15, 1.85, 3.35), target: new THREE.Vector3(0, 0.2, 0) },
        side: { pos: new THREE.Vector3(-4.0, 0.65, 0), target: new THREE.Vector3(0, 0.2, 0) },
        top: { pos: new THREE.Vector3(0, 4.15, 0.45), target: new THREE.Vector3(0, 0.1, 0) }
      }
    };
  }

  return {
    chassis: buildChassis(),
    hgx: buildHgxDetail(),
    host: buildHostDetail(),
    cooling: buildCoolingDetail()
  };
}
