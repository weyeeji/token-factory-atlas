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

// Authentic 3D Studio Models for Huawei Ascend 950DT 8-Card Air-Cooled Server (Atlas 650E / 850E)
// 4 Interactive Views:
//   1. chassis: Full 14U VCE Pure Air-Cooled Drawer Server (Titanium/Obsidian Huawei Bezel, Front Fan Wall, Upper 4U Kunpeng 950 Drawer, Lower 10U 8x 950DT VCE Drawer, Rear UB 2.0 + 8x 400G + 6x 3.0kW PSUs)
//   2. npu_board: Detailed 8x Ascend 950DT Full-Mesh UB 2.0 Baseboard (8x Da Vinci v3 OAM + HiZQ 2.0 HBM + 8x Giant VCE Vapor-Chamber Copper Towers + External UB 2.0 Connectors)
//   3. cpu_power: Upper 4U 2x Kunpeng 950 (192-Core) + 24x DDR5-6400 + 8x 400G UBoE/RoCE + 6x 3.0kW AC/HVDC PSU Bay
//   4. dual_16: Dual Stacked 14U Atlas 650E Servers linked via Switchless UnifiedBus 2.0 Direct-Attach Cables (16-NPU Full-Mesh, ZERO external switches!)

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

export function buildA950dtViews(mats) {
  const hwVermilion = new THREE.MeshPhysicalMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.95,
    metalness: 0.45,
    roughness: 0.22,
    clearcoat: 0.4
  });
  const hwOrange = new THREE.MeshPhysicalMaterial({
    color: 0xf97316,
    emissive: 0xc2410c,
    emissiveIntensity: 0.50,
    metalness: 0.55,
    roughness: 0.26,
    clearcoat: 0.3
  });
  const ubCyan = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x06b6d4, emissiveIntensity: 0.55, metalness: 0.25, roughness: 0.28 });
  const titaniumShell = new THREE.MeshPhysicalMaterial({
    color: 0x2b3340,
    metalness: 0.86,
    roughness: 0.28,
    clearcoat: 0.22,
    clearcoatRoughness: 0.32
  });

  const die950Mat = createSiliconDieMaterial('HUAWEI', 'ASCEND 950DT', 'HiZQ 2.0 · 4.0TB/s', 'DA VINCI v3 · UB 2.0', '#fb923c');
  const kp950Mat = new THREE.MeshPhysicalMaterial({
    map: createCustomChipTexture('HUAWEI', 'KUNPENG 950', '96-CORE · 2.3GHz', 'DDR5-6400 · ARM64', '#a855f7', true),
    metalness: 0.90,
    roughness: 0.20,
    clearcoat: 0.16
  });
  const badge650eMat = new THREE.MeshPhysicalMaterial({
    map: createBadgeTexture('HUAWEI ATLAS', '650E · 14U 8× 950DT', '#f97316'),
    roughness: 0.26,
    metalness: 0.52,
    clearcoat: 0.38
  });

  // Helper: Massive 14U VCE Phase-Change Skived Copper-Fin Vapor-Chamber Tower + Bent Sintered Copper Heatpipes
  function buildVCETower(w, h, d, finCount, withHeatpipes = true) {
    const tower = new THREE.Group();
    const baseH = Math.max(0.028, h * 0.085);
    const capH = 0.022;
    const finH = h - baseH - capH;

    // CNC-beveled copper vapor-chamber base
    const vcBase = createBeveledBox(w, baseH, d, 0.016, 0.005, mats.copper);
    vcBase.position.y = -h / 2 + baseH / 2;
    tower.add(vcBase);

    // Ultra-dense skived copper fin array (airflow front-to-back along Z!)
    const fins = createSkivedFinArray(w * 0.94, finH, d * 0.94, finCount, mats.copper, 'z');
    fins.position.y = -h / 2 + baseH + finH / 2;
    tower.add(fins);

    // Dark-titanium beveled aerodynamic top shroud + Huawei vermilion accent inlay
    const topShroud = createBeveledBox(w * 1.01, capH, d * 1.01, 0.014, 0.004, mats.anodizedObsidian);
    topShroud.position.y = h / 2 - capH / 2;
    const topAccent = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.006, 0.016), hwVermilion);
    topAccent.position.set(0, h / 2 + 0.002, d * 0.32);
    tower.add(topShroud, topAccent);

    // 4× bent sintered copper heatpipes looping up the sides of the VCE tower
    if (withHeatpipes) {
      for (const side of [-1, 1]) {
        for (const pz of [-d * 0.25, d * 0.25]) {
          const { mesh: pipe } = createSmoothPipe(
            [
              [side * w * 0.18, -h / 2 + baseH * 0.5, pz],
              [side * w * 0.49, -h / 2 + baseH + finH * 0.14, pz],
              [side * w * 0.51, 0, pz],
              [side * w * 0.48, h / 2 - capH - finH * 0.10, pz],
              [side * w * 0.22, h / 2 - capH * 0.6, pz]
            ],
            Math.max(0.007, w * 0.036),
            mats.copper
          );
          tower.add(pipe);
        }
      }
    }

    // 4 corner Torx retention screws on the vapor-chamber base
    const sx = w * 0.42;
    const sz = d * 0.42;
    tower.add(createTorxScrewCluster(
      [
        [-sx, -h / 2 + baseH + 0.004, -sz],
        [sx, -h / 2 + baseH + 0.004, -sz],
        [-sx, -h / 2 + baseH + 0.004, sz],
        [sx, -h / 2 + baseH + 0.004, sz]
      ],
      w * 0.042,
      mats
    ));

    return tower;
  }

  // Helper: Ergonomic Huawei Drawer Pull Latch
  function buildDrawerLatch(height, depth) {
    const grp = new THREE.Group();
    const mountH = 0.036;
    const topM = createBeveledBox(0.028, mountH, depth, 0.006, 0.003, mats.chassisSteel);
    topM.position.set(0, height / 2 - mountH / 2, depth / 2);
    const botM = createBeveledBox(0.028, mountH, depth, 0.006, 0.003, mats.chassisSteel);
    botM.position.set(0, -height / 2 + mountH / 2, depth / 2);
    const bar = createBeveledBox(0.024, height, 0.022, 0.007, 0.003, mats.anodizedObsidian);
    bar.position.set(0, 0, depth);
    const thumb = createBeveledBox(0.028, height * 0.22, 0.016, 0.004, 0.002, hwOrange);
    thumb.position.set(0, 0, depth + 0.012);
    grp.add(topM, botM, bar, thumb);
    return grp;
  }

  // Helper to construct a compact 14U Atlas 650E chassis shell (reused in dual_16 view!)
  function createCompact650e(labelSuffix) {
    const g = new THREE.Group();
    const W = 1.12, H = 1.24, D = 1.56;
    const body = createBeveledBox(W, H, D, 0.018, 0.006, titaniumShell);
    body.position.set(0, H / 2, 0);
    g.add(body);

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, H - 0.08, 0.028), mats.bezelVent);
    bezel.position.set(0, H / 2, D / 2 + 0.018);
    g.add(bezel);

    // Beveled dark-titanium perimeter trim + illuminated Huawei vermilion vertical accent strips
    for (const sx of [-W / 2 + 0.024, W / 2 - 0.024]) {
      const trim = createBeveledBox(0.048, H, 0.044, 0.008, 0.004, mats.anodizedObsidian);
      trim.position.set(sx, H / 2, D / 2 + 0.024);
      const vermStrip = new THREE.Mesh(new THREE.BoxGeometry(0.012, H - 0.08, 0.014), hwVermilion);
      vermStrip.position.set(sx + (sx < 0 ? 0.022 : -0.022), H / 2, D / 2 + 0.046);
      g.add(trim, vermStrip);
    }
    const splitLine = createBeveledBox(W - 0.08, 0.028, 0.042, 0.006, 0.003, mats.anodizedObsidian);
    splitLine.position.set(0, H * 0.68, D / 2 + 0.028);
    const splitGlow = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 0.008, 0.012), hwVermilion);
    splitGlow.position.set(0, H * 0.68, D / 2 + 0.048);
    g.add(splitLine, splitGlow);

    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.025), badge650eMat);
    badge.position.set(0, H - 0.11, D / 2 + 0.048);
    g.add(badge);

    // Rear UB 2.0 OSFP cages + 6x PSU faces
    for (let p = 0; p < 6; p++) {
      const psu = createBeveledBox(0.15, 0.16, 0.05, 0.006, 0.003, mats.anodizedObsidian);
      psu.position.set(-0.42 + p * 0.168, 0.14, -D / 2 - 0.01);
      g.add(psu);
    }
    const ubRow = createOSFPCageRow(8, 0.108, mats, 0x00f5d4);
    ubRow.rotation.y = Math.PI;
    ubRow.position.set(0, 0.52, -D / 2 + 0.04);
    g.add(ubRow);

    g.userData.labelSuffix = labelSuffix;
    return g;
  }

  // ===========================================================================
  // VIEW 1: FULL 14U ATLAS 650E PURE AIR-COOLED DRAWER SERVER
  // (Taller 14U proportion vs 10U DGX B200: W=1.14, H=1.34, D=1.64)
  // ===========================================================================
  function buildChassis() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];
    const fanRotors = [];

    const W = 1.14, H = 1.34, D = 1.64;

    // Outer 14U Dark-Titanium Enclosure
    const topLid = createBeveledBox(W, 0.026, D, 0.016, 0.005, titaniumShell);
    topLid.position.set(0, H, 0);
    const botBase = createBeveledBox(W, 0.028, D, 0.014, 0.005, mats.chassisSteel);
    botBase.position.set(0, 0.014, 0);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.022, H, D), mats.brushedDarkMetal);
    sideL.position.set(-W / 2, H / 2, 0);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.022, H, D), mats.brushedDarkMetal);
    sideR.position.set(W / 2, H / 2, 0);
    root.add(topLid, botBase, sideL, sideR);
    xrayTargets.push(topLid, sideL, sideR);
    exp.add(topLid, new THREE.Vector3(0, 0.65, 0));
    exp.add(sideL, new THREE.Vector3(-0.48, 0, 0));
    exp.add(sideR, new THREE.Vector3(0.48, 0, 0));

    // 1. 14U Matte Dark-Titanium Beveled Drawer Faceplate + Honeycomb Vent + Vermilion Accent Strips + Ergonomic Pull Latches
    const bezelGroup = new THREE.Group();
    const bz = D / 2 + 0.062;
    const frameW = 0.056;
    const frameD = 0.054;

    // Recessed hexagonal honeycomb vent meshes (Upper 4U Host + Lower 10U 8-NPU VCE)
    const ventUpper = new THREE.Mesh(new THREE.BoxGeometry(W - 0.11, 0.36, 0.024), mats.bezelVent);
    ventUpper.position.set(0, 1.11, bz - 0.006);
    const ventLower = new THREE.Mesh(new THREE.BoxGeometry(W - 0.11, 0.80, 0.024), mats.bezelVent);
    ventLower.position.set(0, 0.46, bz - 0.006);
    bezelGroup.add(ventUpper, ventLower);

    // CNC-beveled matte dark-titanium perimeter rails + drawer split rail
    const railTop = createBeveledBox(W + 0.032, 0.052, frameD, 0.012, 0.008, mats.anodizedObsidian);
    railTop.position.set(0, H - 0.018, bz);
    const railBot = createBeveledBox(W + 0.032, 0.052, frameD, 0.012, 0.008, mats.anodizedObsidian);
    railBot.position.set(0, 0.026, bz);
    const railL = createBeveledBox(frameW, H + 0.016, frameD, 0.012, 0.008, mats.anodizedObsidian);
    railL.position.set(-W / 2 + frameW / 2 - 0.016, H / 2, bz);
    const railR = createBeveledBox(frameW, H + 0.016, frameD, 0.012, 0.008, mats.anodizedObsidian);
    railR.position.set(W / 2 - frameW / 2 + 0.016, H / 2, bz);
    const sepBar = createBeveledBox(W - 0.04, 0.044, frameD * 0.92, 0.008, 0.006, mats.anodizedObsidian);
    sepBar.position.set(0, 0.90, bz + 0.004);
    bezelGroup.add(railTop, railBot, railL, railR, sepBar);

    // Illuminated Huawei vermilion vertical accent strips + drawer divider light strip
    for (const sx of [-1, 1]) {
      const vStrip = new THREE.Mesh(new THREE.BoxGeometry(0.014, H - 0.08, 0.014), hwVermilion);
      vStrip.position.set(sx * (W / 2 - 0.044), H / 2, bz + 0.026);
      bezelGroup.add(vStrip);

      // Ergonomic pull latches for Upper 4U Host Drawer & Lower 10U VCE Drawer
      const upperLatch = buildDrawerLatch(0.24, 0.048);
      upperLatch.position.set(sx * (W / 2 + 0.006), 1.11, bz + 0.016);
      const lowerLatch = buildDrawerLatch(0.62, 0.056);
      lowerLatch.position.set(sx * (W / 2 + 0.006), 0.46, bz + 0.016);
      bezelGroup.add(upperLatch, lowerLatch);
    }
    const sepGlow = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 0.010, 0.014), hwVermilion);
    sepGlow.position.set(0, 0.90, bz + 0.028);
    bezelGroup.add(sepGlow);

    // Embossed Atlas 650E badge on beveled titanium carrier
    const badgeCarrier = createBeveledBox(0.54, 0.14, 0.024, 0.010, 0.004, mats.anodizedObsidian);
    badgeCarrier.position.set(0, H - 0.115, bz + 0.024);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.116, 0.012), badge650eMat);
    badge.position.set(0, H - 0.115, bz + 0.036);
    bezelGroup.add(badgeCarrier, badge);

    root.add(bezelGroup);
    exp.add(bezelGroup, new THREE.Vector3(0, 0, 0.84));
    tag(bezelGroup, { partId: 'a950_bezel', specKey: 'a950_bezel', label: '14U 钛灰抽屉式高通透前面板', subLabel: '4U 上主机抽屉 + 10U 下 8卡 VCE 抽屉 · 免液冷部署' });
    interactiveGroups.set('a950_bezel', bezelGroup);

    // 2. Front High-Static-Pressure Swept Axial Fan Wall (5 cols × 3 stacked swept 9-blade fans!)
    const fanGroup = new THREE.Group();
    for (let f = 0; f < 5; f++) {
      const fx = -0.43 + f * 0.215;
      const box = createBeveledBox(0.198, 0.80, 0.14, 0.012, 0.005, mats.anodizedObsidian);
      box.position.set(fx, 0.45, D / 2 - 0.07);
      fanGroup.add(box);

      const fanYs = [0.21, 0.45, 0.69];
      for (let idx = 0; idx < fanYs.length; idx++) {
        const { group: fanObj, rotor } = createAxialFan(0.086, 0.146, mats);
        fanObj.position.set(fx, fanYs[idx], D / 2 - 0.07);
        fanGroup.add(fanObj);
        fanRotors.push({ rotor, dir: (f + idx) % 2 === 0 ? 1 : -1 });
      }

      const pull = createBeveledBox(0.125, 0.020, 0.022, 0.005, 0.003, hwOrange);
      pull.position.set(fx, 0.825, D / 2 + 0.012);
      fanGroup.add(pull);
    }
    root.add(fanGroup);
    exp.add(fanGroup, new THREE.Vector3(0, 0, 0.50));
    tag(fanGroup, { partId: 'a950_fans', specKey: 'a950_vce_cooling', label: '前部 14U 高静压热插拔风扇墙', subLabel: '协同 VCE 相变均热板纯风冷压制 14.5–15.6 kW' });
    interactiveGroups.set('a950_fans', fanGroup);

    // 3. Upper 4U Dual Kunpeng 950 Host Drawer (y = 0.94..1.28)
    const hostDrawer = new THREE.Group();
    const hostTray = createBeveledBox(W - 0.08, 0.026, D - 0.22, 0.012, 0.004, mats.pcbSwitch);
    hostTray.position.set(0, 0.96, -0.02);
    hostDrawer.add(hostTray);
    for (const cx of [-0.26, 0.26]) {
      const cpu = createBeveledBox(0.17, 0.028, 0.17, 0.010, 0.003, kp950Mat);
      cpu.position.set(cx, 0.99, 0.04);
      const hsBase = createBeveledBox(0.18, 0.018, 0.18, 0.008, 0.003, mats.copper);
      hsBase.position.set(cx, 1.015, 0.04);
      const hsFins = createSkivedFinArray(0.175, 0.12, 0.175, 16, mats.alFin, 'z');
      hsFins.position.set(cx, 1.085, 0.04);
      hostDrawer.add(cpu, hsBase, hsFins);
      // 12x DDR5-6400 DIMMs per Kunpeng 950
      for (const dz of [-0.14, 0.22]) {
        const dimmBank = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.085, 0.06), mats.purpleAccent);
        dimmBank.position.set(cx, 1.01, dz);
        hostDrawer.add(dimmBank);
      }
    }
    // Front NVMe drive bays on upper drawer
    for (let s = 0; s < 8; s++) {
      const ssd = createBeveledBox(0.105, 0.16, 0.22, 0.008, 0.003, mats.anodizedObsidian);
      ssd.position.set(-0.44 + s * 0.125, 1.08, D / 2 - 0.14);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.016), mats.ledBlue);
      led.position.set(-0.44 + s * 0.125, 1.08, D / 2 - 0.025);
      hostDrawer.add(ssd, led);
    }
    root.add(hostDrawer);
    exp.add(hostDrawer, new THREE.Vector3(0, 0.34, 0.18));
    tag(hostDrawer, { partId: 'a950_host_drawer', specKey: 'a950_kunpeng950', targetMode: 'cpu_power', label: '上层 4U 鲲鹏 950 双路主机抽屉', subLabel: '2× 鲲鹏 950 (192核) + 24× DDR5-6400 · 双击进入详情' });
    interactiveGroups.set('a950_host_drawer', hostDrawer);

    // 4. Lower 10U 8× Ascend 950DT VCE Phase-Change Skived Copper Fin Towers (y = 0.06..0.86)
    const npuDrawer = new THREE.Group();
    const npuPcb = createBeveledBox(W - 0.08, 0.032, D - 0.36, 0.014, 0.005, mats.pcbBianca);
    npuPcb.position.set(0, 0.12, -0.05);
    npuDrawer.add(npuPcb);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const x = -0.375 + c * 0.25;
        const z = -0.34 + r * 0.54;
        const sub = createBeveledBox(0.20, 0.016, 0.22, 0.010, 0.003, mats.b300Substrate);
        sub.position.set(x, 0.145, z);
        const die = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.16), die950Mat);
        die.position.set(x, 0.158, z);
        npuDrawer.add(sub, die);

        // Oversized 14U VCE Phase-Change Skived Copper Fin Tower + Sintered Heatpipes!
        const tower = buildVCETower(0.205, 0.58, 0.34, 18, true);
        tower.position.set(x, 0.46, z);
        npuDrawer.add(tower);
      }
    }
    // VRM choke banks along front/rear of NPU baseboard
    const npuVrmF = createVRMStageBank(10, 0.095, mats, 'x');
    npuVrmF.scale.setScalar(0.68);
    npuVrmF.position.set(0, 0.136, 0.52);
    const npuVrmR = createVRMStageBank(10, 0.095, mats, 'x');
    npuVrmR.scale.setScalar(0.68);
    npuVrmR.position.set(0, 0.136, -0.62);
    npuDrawer.add(npuVrmF, npuVrmR);

    root.add(npuDrawer);
    exp.add(npuDrawer, new THREE.Vector3(0, -0.18, 0.30));
    tag(npuDrawer, { partId: 'a950_npu_drawer', specKey: 'a950_npu_overview', targetMode: 'npu_board', label: '下层 10U · 8× 昇腾 950DT VCE 模组抽屉', subLabel: '8 座巨型相变均热铜塔 + 13.4 TB/s UB 2.0 · 双击拆解主板' });
    interactiveGroups.set('a950_npu_drawer', npuDrawer);

    // 5. Rear External UB 2.0 Cascade Ports & 8× 400G UBoE/RoCE OSFP Cages
    const rearIoGroup = new THREE.Group();
    const ioPlate = createBeveledBox(W - 0.08, 0.42, 0.036, 0.008, 0.004, mats.chassisSteel);
    ioPlate.position.set(0, 0.74, -D / 2 + 0.005);
    rearIoGroup.add(ioPlate);

    const ubRow = createOSFPCageRow(8, 0.116, mats, 0x00f5d4);
    ubRow.rotation.y = Math.PI;
    ubRow.position.set(0, 0.62, -D / 2 + 0.045);

    const uboeRow = createOSFPCageRow(8, 0.116, mats, 0x38bdf8);
    uboeRow.rotation.y = Math.PI;
    uboeRow.position.set(0, 0.84, -D / 2 + 0.045);
    rearIoGroup.add(ubRow, uboeRow);

    root.add(rearIoGroup);
    exp.add(rearIoGroup, new THREE.Vector3(0, 0, -0.45));
    tag(rearIoGroup, { partId: 'a950_ub_rear', specKey: 'a950_ub2_ports', targetMode: 'dual_16', label: '背板 UB 2.0 级联口 & 8× 400G UBoE', subLabel: '双机无交换直连 16 卡 + 3.2单/6.4双 Tb/s 出机 · 双击看 16卡直连' });
    interactiveGroups.set('a950_ub_rear', rearIoGroup);

    // 6. Rear Bottom 6× 3.0 kW (5+1) AC/HVDC Hot-Swap PSUs
    const psuGroup = new THREE.Group();
    for (let p = 0; p < 6; p++) {
      const px = -0.43 + p * 0.172;
      const psu = createBeveledBox(0.154, 0.245, 0.34, 0.010, 0.004, mats.anodizedObsidian);
      psu.position.set(px, 0.18, -D / 2 + 0.12);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.11, 0.012), mats.bezelVent);
      vent.position.set(px, 0.22, -D / 2 - 0.052);
      const handle = createBeveledBox(0.112, 0.026, 0.044, 0.005, 0.003, hwOrange);
      handle.position.set(px, 0.125, -D / 2 - 0.068);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.012), mats.nvGreenEmissive);
      led.position.set(px + 0.048, 0.275, -D / 2 - 0.054);
      psuGroup.add(psu, vent, handle, led);
    }
    root.add(psuGroup);
    exp.add(psuGroup, new THREE.Vector3(0, -0.14, -0.52));
    tag(psuGroup, { partId: 'a950_psus', specKey: 'a950_psu_bay', targetMode: 'cpu_power', label: '6× 3.0 kW (5+1) AC/HVDC 冗余电源', subLabel: '14.5–15.6 kW · 兼容 220V 交流 / 240·336V 高压直流' });
    interactiveGroups.set('a950_psus', psuGroup);

    // Animated Thermal Airflow Particles (Cool Blue Front → Hot Orange-Red Rear)
    const airParticles = [];
    const airGeo = new THREE.SphereGeometry(0.026, 8, 8);
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(airGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      root.add(m);
      airParticles.push({ m, t: (i % 10) / 10, x: -0.38 + (i % 5) * 0.19, y: i < 10 ? 0.45 : 1.08 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0,
      defaultCamera: { pos: new THREE.Vector3(3.55, 2.38, 4.15), target: new THREE.Vector3(0, 0.66, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(3.55, 2.38, 4.15), target: new THREE.Vector3(0, 0.66, 0) },
        front: { pos: new THREE.Vector3(0, 0.78, 4.55), target: new THREE.Vector3(0, 0.66, 0) },
        rear: { pos: new THREE.Vector3(0, 0.82, -4.55), target: new THREE.Vector3(0, 0.66, 0) },
        side: { pos: new THREE.Vector3(4.5, 0.92, 0.1), target: new THREE.Vector3(0, 0.66, 0) },
        top: { pos: new THREE.Vector3(0, 4.8, 0.55), target: new THREE.Vector3(0, 0.55, 0) }
      },
      callouts: [
        { id: 'a950_bezel', specKey: 'a950_bezel', label: '14U 钛灰抽屉风冷机箱', pos: new THREE.Vector3(0, 1.38, 0.86) },
        { id: 'a950_host_drawer', specKey: 'a950_kunpeng950', mode: 'cpu_power', label: '上 4U · 2× 鲲鹏 950 (192核)', pos: new THREE.Vector3(-0.35, 1.15, 0.2) },
        { id: 'a950_npu_drawer', specKey: 'a950_npu_overview', mode: 'npu_board', label: '下 10U · 8× 950DT VCE 相变铜塔', pos: new THREE.Vector3(0.35, 0.52, 0.25) },
        { id: 'a950_ub_rear', specKey: 'a950_ub2_ports', mode: 'dual_16', label: '背板 UB 2.0 级联 + 8× 400G', pos: new THREE.Vector3(0, 0.78, -0.92) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) { toggleXRayList(xrayTargets, on, mats.rackFrameXray); },
      update(dt, showAir) {
        for (const f of fanRotors) {
          f.rotor.rotation.z += dt * f.dir * 10.5;
        }
        const cCool = new THREE.Color(0x38bdf8);
        const cHot = new THREE.Color(0xf97316);
        for (const p of airParticles) {
          p.m.visible = showAir;
          if (!showAir) continue;
          p.t = (p.t + dt * 0.52) % 1;
          p.m.position.set(p.x, p.y, THREE.MathUtils.lerp(D / 2 + 0.22, -D / 2 - 0.24, p.t));
          p.m.material.color.lerpColors(cCool, cHot, p.t);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 2: 8× ASCEND 950DT FULL-MESH UB 2.0 BASEBOARD + VCE TOWERS
  // ===========================================================================
  function buildNpuBoard() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // Base HDI Board (W=1.56, D=1.42) + Multi-Phase VRM Ferrite Choke Banks
    const pcb = createBeveledBox(1.58, 0.036, 1.44, 0.020, 0.005, mats.pcbBianca);
    pcb.receiveShadow = true;
    root.add(pcb);

    // Multi-phase VRM ferrite choke banks along front, rear, and sides of NPU baseboard
    const vrmFront = createVRMStageBank(14, 0.10, mats, 'x');
    vrmFront.scale.setScalar(0.82);
    vrmFront.position.set(0, 0.018, 0.58);
    const vrmRear = createVRMStageBank(14, 0.10, mats, 'x');
    vrmRear.scale.setScalar(0.82);
    vrmRear.position.set(0, 0.018, -0.54);
    const vrmSideL = createVRMStageBank(8, 0.095, mats, 'z');
    vrmSideL.scale.setScalar(0.75);
    vrmSideL.position.set(-0.71, 0.018, 0);
    const vrmSideR = createVRMStageBank(8, 0.095, mats, 'z');
    vrmSideR.scale.setScalar(0.75);
    vrmSideR.position.set(0.71, 0.018, 0);
    root.add(vrmFront, vrmRear, vrmSideL, vrmSideR);

    // Board perimeter Torx fasteners
    root.add(createTorxScrewCluster(
      [
        [-0.74, 0.020, -0.66], [0.74, 0.020, -0.66],
        [-0.74, 0.020, 0.66], [0.74, 0.020, 0.66]
      ],
      0.016,
      mats
    ));

    // 1. Full-Mesh UB 2.0 On-Board Trace Fabric (Direct 8-NPU Mesh!)
    const meshGroup = new THREE.Group();
    for (const z of [-0.26, 0.26]) {
      const bus = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.012, 0.052), ubCyan);
      bus.position.set(0, 0.024, z);
      meshGroup.add(bus);
    }
    for (let c = 0; c < 4; c++) {
      const x = -0.51 + c * 0.34;
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.62), ubCyan);
      cross.position.set(x, 0.024, 0);
      meshGroup.add(cross);
    }
    root.add(meshGroup);
    tag(meshGroup, { partId: 'board_ub2_mesh', specKey: 'a950_ub2_mesh', label: '板载灵衢 UB 2.0 全互联网格', subLabel: '8 卡 Full-Mesh 13.4 TB/s 双向 (单卡 840单/1,680双 GB/s)' });
    interactiveGroups.set('board_ub2_mesh', meshGroup);

    // 2. 8× Ascend 950DT Da Vinci v3 OAM Modules + HiZQ 2.0 HBM + VCE Vapor-Chamber Skived Copper Towers
    const chipsGroup = new THREE.Group();
    const towersGroup = new THREE.Group();
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const x = -0.51 + c * 0.34;
        const z = -0.26 + r * 0.52;

        // OAM Beveled Substrate + Iridescent Da Vinci v3 Die + SMD MLCC Ring + 6× HiZQ 2.0 HBM stacks
        const oam = new THREE.Group();
        oam.position.set(x, 0.032, z);

        const sub = createBeveledBox(0.265, 0.020, 0.305, 0.014, 0.003, mats.b300Substrate);
        oam.add(sub);

        const die = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.016, 0.165), die950Mat);
        die.position.set(0, 0.016, 0);
        oam.add(die);

        // Dense SMD MLCC ceramic capacitors surrounding the 950DT silicon die
        oam.add(createDieMLCCRing(0.118, 8, 0.014, mats));

        for (const sx of [-0.098, 0.098]) {
          for (const sz of [-0.07, 0, 0.07]) {
            const hbm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.015, 0.05), mats.hbmStack);
            hbm.position.set(sx, 0.014, sz);
            oam.add(hbm);
          }
        }
        // Corner OAM Torx retention screws
        oam.add(createTorxScrewCluster(
          [[-0.115, 0.015, -0.135], [0.115, 0.015, -0.135], [-0.115, 0.015, 0.135], [0.115, 0.015, 0.135]],
          0.010,
          mats
        ));
        chipsGroup.add(oam);

        // Massive High-Density 14U VCE Skived Copper-Fin Vapor-Chamber Tower + Bent Copper Heatpipes!
        const tower = buildVCETower(0.255, 0.44, 0.295, 26, true);
        tower.position.set(x, 0.30, z);
        towersGroup.add(tower);
      }
    }
    root.add(chipsGroup, towersGroup);
    exp.add(chipsGroup, new THREE.Vector3(0, 0.08, 0));
    exp.add(towersGroup, new THREE.Vector3(0, 0.68, 0));
    tag(chipsGroup, { partId: 'board_950dt_chips', specKey: 'a950_chip', label: '8× 昇腾 950DT (达芬奇 v3) + HiZQ 2.0 HBM', subLabel: '4.0 TB/s/卡 · 实机 96GB / 满血 144GB · SIMD/SIMT 双模' });
    tag(towersGroup, { partId: 'board_vce_towers', specKey: 'a950_vce_cooling', label: '8× VCE 相变均热板高密铜塔', subLabel: '依托 14U 超高机箱，免液冷压制 600–700W/卡' });
    interactiveGroups.set('board_950dt_chips', chipsGroup);
    interactiveGroups.set('board_vce_towers', towersGroup);

    // 3. Rear External 8× 400G UBoE + UB 2.0 OSFP Optical Cage Bank
    const extGroup = new THREE.Group();
    const extBracket = createBeveledBox(1.42, 0.085, 0.032, 0.008, 0.003, mats.chassisSteel);
    extBracket.position.set(0, 0.056, -0.68);
    const osfpCages = createOSFPCageRow(8, 0.16, mats, 0x00f5d4);
    osfpCages.rotation.y = Math.PI;
    osfpCages.position.set(0, 0.056, -0.66);
    extGroup.add(extBracket, osfpCages);

    root.add(extGroup);
    exp.add(extGroup, new THREE.Vector3(0, 0.08, -0.32));
    tag(extGroup, { partId: 'board_ub2_ext', specKey: 'a950_ub2_ports', targetMode: 'dual_16', label: '外部灵衢 UB 2.0 无交换级联连座', subLabel: '双机直连 16 卡 Full-Mesh · 双击查看 16卡直连拓扑' });
    interactiveGroups.set('board_ub2_ext', extGroup);

    const towerMeshes = [];
    towersGroup.traverse((c) => { if (c.isMesh) towerMeshes.push(c); });

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.78,
      defaultCamera: { pos: new THREE.Vector3(2.75, 2.28, 3.1), target: new THREE.Vector3(0, 0.36, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(2.75, 2.28, 3.1), target: new THREE.Vector3(0, 0.36, 0) },
        front: { pos: new THREE.Vector3(0, 1.15, 3.65), target: new THREE.Vector3(0, 0.34, 0) },
        rear: { pos: new THREE.Vector3(0, 1.18, -3.65), target: new THREE.Vector3(0, 0.34, 0) },
        side: { pos: new THREE.Vector3(3.65, 1.18, 0), target: new THREE.Vector3(0, 0.35, 0) },
        top: { pos: new THREE.Vector3(0, 4.1, 0.35), target: new THREE.Vector3(0, 0.18, 0) }
      },
      callouts: [
        { id: 'board_950dt_chips', specKey: 'a950_chip', label: '8× 昇腾 950DT (4.0 TB/s HBM)', pos: new THREE.Vector3(-0.34, 0.18, 0.26) },
        { id: 'board_vce_towers', specKey: 'a950_vce_cooling', label: 'VCE 相变均热铜塔 (已上浮)', pos: new THREE.Vector3(0.34, 1.05, 0.22) },
        { id: 'board_ub2_mesh', specKey: 'a950_ub2_mesh', label: '13.4 TB/s UB 2.0 全互联', pos: new THREE.Vector3(0, 0.12, 0) },
        { id: 'board_ub2_ext', specKey: 'a950_ub2_ports', mode: 'dual_16', label: '外部 UB 2.0 级联口 (16卡)', pos: new THREE.Vector3(0, 0.2, -0.94) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) { toggleXRayList(towerMeshes, on, mats.rackFrameXray); },
      update() {}
    };
  }

  // ===========================================================================
  // VIEW 3: UPPER 4U KUNPENG 950 HOST MOTHERBOARD + 8× 400G + 6× 3.0kW PSUs
  // ===========================================================================
  function buildCpuPower() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    const pcb = createBeveledBox(1.50, 0.032, 1.40, 0.018, 0.004, mats.pcbSwitch);
    pcb.position.set(0, 0.08, 0);
    root.add(pcb);

    // 1. 2× Kunpeng 950 CPUs (Up to 96 cores each = 192 cores) + VRM banks
    const cpuGroup = new THREE.Group();
    for (const cx of [-0.36, 0.36]) {
      const sock = createBeveledBox(0.25, 0.024, 0.27, 0.012, 0.003, mats.chassisSteel);
      sock.position.set(cx, 0.11, 0.02);
      const ihs = createBeveledBox(0.21, 0.020, 0.23, 0.010, 0.003, kp950Mat);
      ihs.position.set(cx, 0.132, 0.02);
      const vrm = createVRMStageBank(6, 0.052, mats, 'z');
      vrm.scale.setScalar(0.65);
      vrm.position.set(cx + (cx < 0 ? -0.22 : 0.22), 0.098, 0.02);
      cpuGroup.add(sock, ihs, vrm);
    }
    root.add(cpuGroup);
    exp.add(cpuGroup, new THREE.Vector3(0, 0.28, 0));
    tag(cpuGroup, { partId: 'host_kp950', specKey: 'a950_kunpeng950', label: '2× 华为 鲲鹏 950 处理器 (192 核)', subLabel: '单颗最高 96 核 @ 2.3 GHz · 高并发主机调度' });
    interactiveGroups.set('host_kp950', cpuGroup);

    // 2. 24× DDR5-6400 DIMM Slots (12 per CPU)
    const ddrGroup = new THREE.Group();
    for (const cx of [-0.36, 0.36]) {
      for (const sideZ of [-0.24, 0.28]) {
        for (let d = 0; d < 6; d++) {
          const stick = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.095, 0.014), mats.purpleAccent);
          stick.position.set(cx, 0.15, sideZ + (d - 2.5) * 0.028);
          ddrGroup.add(stick);
        }
      }
    }
    root.add(ddrGroup);
    exp.add(ddrGroup, new THREE.Vector3(0, 0.44, 0.14));
    tag(ddrGroup, { partId: 'host_ddr5', specKey: 'a950_ddr5', label: '24× DDR5-6400 高速系统内存', subLabel: '单条支持 96 GB · 最高 ~2.3 TB 主机内存池' });
    interactiveGroups.set('host_ddr5', ddrGroup);

    // 3. 8× 400G UBoE / RoCE Scale-Out NICs + Authentic OSFP Cages (Rear Edge)
    const nicGroup = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const nx = -0.56 + i * 0.16;
      const nic = createBeveledBox(0.132, 0.088, 0.26, 0.008, 0.003, mats.anodizedObsidian);
      nic.position.set(nx, 0.16, -0.50);
      const sink = createSkivedFinArray(0.085, 0.026, 0.12, 9, mats.copper, 'z');
      sink.position.set(nx, 0.214, -0.48);
      nicGroup.add(nic, sink);
    }
    const osfpBank = createOSFPCageRow(8, 0.16, mats, 0x00f5d4);
    osfpBank.rotation.y = Math.PI;
    osfpBank.position.set(0, 0.16, -0.63);
    nicGroup.add(osfpBank);

    root.add(nicGroup);
    exp.add(nicGroup, new THREE.Vector3(0, 0.22, -0.35));
    tag(nicGroup, { partId: 'host_uboe_nics', specKey: 'a950_uboe_nics', label: '8× 400G UBoE / RoCE 计算网卡', subLabel: '1:1 匹配 8 卡 · 3.2单 / 6.4双 Tb/s Scale-Out' });
    interactiveGroups.set('host_uboe_nics', nicGroup);

    // 4. 6× 3.0 kW (5+1) AC/HVDC Hot-Swap Power Supply Bank (Mounted underneath rear)
    const psuGroup = new THREE.Group();
    for (let p = 0; p < 6; p++) {
      const px = -0.55 + p * 0.22;
      const psu = createBeveledBox(0.195, 0.205, 0.44, 0.010, 0.004, mats.anodizedObsidian);
      psu.position.set(px, -0.18, -0.44);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.095, 0.012), mats.bezelVent);
      vent.position.set(px, -0.14, -0.663);
      const pull = createBeveledBox(0.132, 0.030, 0.044, 0.005, 0.003, hwOrange);
      pull.position.set(px, -0.22, -0.682);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.012), mats.nvGreenEmissive);
      led.position.set(px + 0.062, -0.105, -0.664);
      psuGroup.add(psu, vent, pull, led);
    }
    root.add(psuGroup);
    exp.add(psuGroup, new THREE.Vector3(0, -0.26, -0.32));
    tag(psuGroup, { partId: 'host_psu_bank', specKey: 'a950_psu_bay', label: '6× 3.0 kW (5+1) AC/HVDC 冗余电源', subLabel: '14.5–15.6 kW · 兼容 220V AC 与 240/336V 高压直流' });
    interactiveGroups.set('host_psu_bank', psuGroup);

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.65,
      defaultCamera: { pos: new THREE.Vector3(2.65, 2.08, 3.0), target: new THREE.Vector3(0, 0.12, -0.05) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(2.65, 2.08, 3.0), target: new THREE.Vector3(0, 0.12, -0.05) },
        front: { pos: new THREE.Vector3(0, 1.0, 3.4), target: new THREE.Vector3(0, 0.1, 0) },
        rear: { pos: new THREE.Vector3(0, 0.85, -3.55), target: new THREE.Vector3(0, 0.05, -0.2) },
        side: { pos: new THREE.Vector3(3.45, 1.0, 0), target: new THREE.Vector3(0, 0.1, 0) },
        top: { pos: new THREE.Vector3(0, 3.9, 0.28), target: new THREE.Vector3(0, 0.05, 0) }
      },
      callouts: [
        { id: 'host_kp950', specKey: 'a950_kunpeng950', label: '2× 鲲鹏 950 (192 核)', pos: new THREE.Vector3(-0.36, 0.42, 0.05) },
        { id: 'host_ddr5', specKey: 'a950_ddr5', label: '24× DDR5-6400 (~2.3TB)', pos: new THREE.Vector3(0.38, 0.56, 0.35) },
        { id: 'host_uboe_nics', specKey: 'a950_uboe_nics', label: '8× 400G UBoE / RoCE', pos: new THREE.Vector3(0, 0.42, -0.82) },
        { id: 'host_psu_bank', specKey: 'a950_psu_bay', label: '6× 3.0 kW AC/HVDC 电源', pos: new THREE.Vector3(0, -0.35, -0.78) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update() {}
    };
  }

  // ===========================================================================
  // VIEW 4: SWITCHLESS DUAL-CHASSIS 16-NPU UNIFIEDBUS 2.0 FULL-MESH
  // (2× 14U Atlas 650E stacked in a 42U standard air-cooled rack, direct rear UB 2.0 cables!)
  // ===========================================================================
  function buildDual16() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // Subtle 42U Rack Outline Frame (showing 2× 14U = 28U fits effortlessly inside 1 standard rack!)
    const rackOutline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.26, 2.95, 1.72)),
      new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.55 })
    );
    rackOutline.position.set(0, 1.475, 0);
    root.add(rackOutline);

    // Lower Atlas 650E #2 (U1..U14)
    const nodeB = createCompact650e('#2');
    nodeB.position.set(0, 0.08, 0);
    root.add(nodeB);
    exp.add(nodeB, new THREE.Vector3(0, -0.10, 0.25));
    tag(nodeB, { partId: 'dual_node_b', specKey: 'chassis_overview', targetMode: 'chassis', label: '下机：Atlas 650E #2 (8× 昇腾 950DT)', subLabel: '14U 纯风冷 · 768 GB / 1.15 TB HBM · 双击看整机' });
    interactiveGroups.set('dual_node_b', nodeB);

    // Upper Atlas 650E #1 (U15..U28)
    const nodeA = createCompact650e('#1');
    nodeA.position.set(0, 1.44, 0);
    root.add(nodeA);
    exp.add(nodeA, new THREE.Vector3(0, 0.22, 0.25));
    tag(nodeA, { partId: 'dual_node_a', specKey: 'chassis_overview', targetMode: 'chassis', label: '上机：Atlas 650E #1 (8× 昇腾 950DT)', subLabel: '14U 纯风冷 · 768 GB / 1.15 TB HBM · 双击看整机' });
    interactiveGroups.set('dual_node_a', nodeA);

    // Direct Rear Switchless UB 2.0 High-Speed Interconnect Cable Harness (8 arched bundles!)
    const cableGroup = new THREE.Group();
    const cableCurves = [];
    for (let u = 0; u < 8; u++) {
      const x = -0.378 + u * 0.108;
      const p0 = new THREE.Vector3(x, 0.08 + 0.52, -0.80);
      const pMid = new THREE.Vector3(x, 1.28, -1.26 - (u % 2) * 0.08);
      const p1 = new THREE.Vector3(x, 1.44 + 0.52, -0.80);
      const curve = new THREE.QuadraticBezierCurve3(p0, pMid, p1);
      cableCurves.push(curve);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.018, 8, false), u % 2 === 0 ? ubCyan : hwOrange);
      cableGroup.add(tube);
    }
    root.add(cableGroup);
    exp.add(cableGroup, new THREE.Vector3(0, 0, -0.35));
    tag(cableGroup, { partId: 'dual_ub2_cables', specKey: 'a950_switchless_16', label: '灵衢 UB 2.0 双机无交换直连高速线束', subLabel: '0 台外部交换机！两台 14U 服务器直连合成 16 卡全互联域' });
    interactiveGroups.set('dual_ub2_cables', cableGroup);

    // Live Bidirectional UB 2.0 Data Packets flowing along all 8 cable arches
    const packets = [];
    const pGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      root.add(m);
      packets.push({ m, curveIdx: i % 8, t: (i * 0.23) % 1, dir: i < 8 ? 1 : -1 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.25,
      defaultCamera: { pos: new THREE.Vector3(-4.65, 3.15, -5.05), target: new THREE.Vector3(0, 1.38, -0.15) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(-4.65, 3.15, -5.05), target: new THREE.Vector3(0, 1.38, -0.15) },
        front: { pos: new THREE.Vector3(0, 1.5, 5.6), target: new THREE.Vector3(0, 1.38, 0) },
        rear: { pos: new THREE.Vector3(0, 1.55, -5.4), target: new THREE.Vector3(0, 1.38, -0.25) },
        side: { pos: new THREE.Vector3(5.4, 1.55, -0.2), target: new THREE.Vector3(0, 1.38, -0.15) },
        top: { pos: new THREE.Vector3(0, 6.2, -1.1), target: new THREE.Vector3(0, 1.2, -0.2) }
      },
      callouts: [
        { id: 'dual_node_a', specKey: 'chassis_overview', mode: 'chassis', label: 'Atlas 650E #1 (8× 950DT)', pos: new THREE.Vector3(0, 2.55, 0.35) },
        { id: 'dual_node_b', specKey: 'chassis_overview', mode: 'chassis', label: 'Atlas 650E #2 (8× 950DT)', pos: new THREE.Vector3(0, 0.65, 0.35) },
        { id: 'dual_ub2_cables', specKey: 'a950_switchless_16', label: 'UB 2.0 零交换直连 16 卡域!', pos: new THREE.Vector3(0, 1.32, -1.45) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, _flow1, showUb) {
        for (const p of packets) {
          p.m.visible = showUb;
          if (!showUb) continue;
          p.t = (p.t + dt * 0.55 * p.dir + 1) % 1;
          cableCurves[p.curveIdx].getPoint(p.t, p.m.position);
          p.m.position.add(cableGroup.position);
        }
      }
    };
  }

  return {
    chassis: buildChassis(),
    npu_board: buildNpuBoard(),
    cpu_power: buildCpuPower(),
    dual_16: buildDual16()
  };
}
