import * as THREE from 'three';
import { createCustomChipTexture, createBadgeTexture } from '../../utils/materials.js';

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

export function buildA950dtViews(mats) {
  const hwOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.45, metalness: 0.55, roughness: 0.28 });
  const ubCyan = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x06b6d4, emissiveIntensity: 0.55, metalness: 0.25, roughness: 0.28 });
  const titaniumShell = new THREE.MeshStandardMaterial({ color: 0x3b4452, metalness: 0.84, roughness: 0.28 });

  const die950Mat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('HUAWEI', 'ASCEND 950DT', 'HiZQ 2.0 · 4.0TB/s', 'DA VINCI v3 · UB 2.0', '#fb923c', false),
    metalness: 0.72, roughness: 0.18
  });
  const kp950Mat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('HUAWEI', 'KUNPENG 950', '96-CORE · 2.3GHz', 'DDR5-6400 · ARM64', '#a855f7', true),
    metalness: 0.86, roughness: 0.24
  });
  const badge650eMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('HUAWEI ATLAS', '650E · 14U 8× 950DT', '#f97316'),
    roughness: 0.35, metalness: 0.45
  });

  // Helper to construct a compact 14U Atlas 650E chassis shell (reused in dual_16 view!)
  function createCompact650e(labelSuffix) {
    const g = new THREE.Group();
    const W = 1.12, H = 1.24, D = 1.56;
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), titaniumShell);
    body.position.set(0, H / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, H - 0.04, 0.04), mats.bezelVent);
    bezel.position.set(0, H / 2, D / 2 + 0.02);
    g.add(bezel);

    // Signature Huawei side orange-titanium trim rails & drawer split line
    for (const sx of [-W / 2 + 0.02, W / 2 - 0.02]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.036, H, 0.045), hwOrange);
      rail.position.set(sx, H / 2, D / 2 + 0.03);
      g.add(rail);
    }
    const splitLine = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.022, 0.045), hwOrange);
    splitLine.position.set(0, H * 0.68, D / 2 + 0.035);
    g.add(splitLine);

    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.025), badge650eMat);
    badge.position.set(0, H - 0.11, D / 2 + 0.048);
    g.add(badge);

    // Rear UB 2.0 + 400G + PSU faces
    for (let p = 0; p < 6; p++) {
      const psu = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.05), mats.busbarSilverCopper);
      psu.position.set(-0.42 + p * 0.168, 0.14, -D / 2 - 0.01);
      g.add(psu);
    }
    for (let u = 0; u < 8; u++) {
      const ubPort = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.055, 0.05), ubCyan);
      ubPort.position.set(-0.38 + u * 0.108, 0.52, -D / 2 - 0.015);
      g.add(ubPort);
    }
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

    const W = 1.14, H = 1.34, D = 1.64;

    // Outer 14U Titanium Enclosure
    const topLid = new THREE.Mesh(new THREE.BoxGeometry(W, 0.024, D), titaniumShell);
    topLid.position.set(0, H, 0);
    const botBase = new THREE.Mesh(new THREE.BoxGeometry(W, 0.026, D), mats.chassisSteel);
    botBase.position.set(0, 0.013, 0);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.022, H, D), mats.brushedDarkMetal);
    sideL.position.set(-W / 2, H / 2, 0);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.022, H, D), mats.brushedDarkMetal);
    sideR.position.set(W / 2, H / 2, 0);
    root.add(topLid, botBase, sideL, sideR);
    xrayTargets.push(topLid, sideL, sideR);
    exp.add(topLid, new THREE.Vector3(0, 0.65, 0));
    exp.add(sideL, new THREE.Vector3(-0.48, 0, 0));
    exp.add(sideR, new THREE.Vector3(0.48, 0, 0));

    // 1. 14U Huawei Titanium & Orange-Accent Front Bezel
    const bezelGroup = new THREE.Group();
    const bezelGrid = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, H, 0.042), mats.bezelVent);
    bezelGrid.position.set(0, H / 2, D / 2 + 0.06);
    bezelGroup.add(bezelGrid);
    for (const sx of [-W / 2 + 0.018, W / 2 - 0.018]) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.042, H, 0.055), hwOrange);
      handle.position.set(sx, H / 2, D / 2 + 0.078);
      bezelGroup.add(handle);
    }
    // Drawer separator accent bar (Upper 4U Host vs Lower 10U 8-NPU VCE Drawer)
    const sep = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.028, 0.04), hwOrange);
    sep.position.set(0, 0.90, D / 2 + 0.088);
    bezelGroup.add(sep);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.12, 0.025), badge650eMat);
    badge.position.set(0, H - 0.11, D / 2 + 0.095);
    bezelGroup.add(badge);
    root.add(bezelGroup);
    exp.add(bezelGroup, new THREE.Vector3(0, 0, 0.84));
    tag(bezelGroup, { partId: 'a950_bezel', specKey: 'a950_bezel', label: '14U 钛灰抽屉式高通透前面板', subLabel: '4U 上主机抽屉 + 10U 下 8卡 VCE 抽屉 · 免液冷部署' });
    interactiveGroups.set('a950_bezel', bezelGroup);

    // 2. Front High-Static-Pressure Fan Wall (2 rows × 5 dual-rotor fans for 14U VCE air cooling)
    const fanGroup = new THREE.Group();
    for (let f = 0; f < 5; f++) {
      const fx = -0.43 + f * 0.215;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.80, 0.14), mats.rackFrame);
      box.position.set(fx, 0.45, D / 2 - 0.07);
      fanGroup.add(box);
      for (const fy of [0.22, 0.46, 0.70]) {
        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.15, 16), mats.chassisSteel);
        rotor.rotation.x = Math.PI / 2;
        rotor.position.set(fx, fy, D / 2 - 0.07);
        fanGroup.add(rotor);
      }
    }
    root.add(fanGroup);
    exp.add(fanGroup, new THREE.Vector3(0, 0, 0.50));
    tag(fanGroup, { partId: 'a950_fans', specKey: 'a950_vce_cooling', label: '前部 14U 高静压热插拔风扇墙', subLabel: '协同 VCE 相变均热板纯风冷压制 14.5–15.6 kW' });
    interactiveGroups.set('a950_fans', fanGroup);

    // 3. Upper 4U Dual Kunpeng 950 Host Drawer (y = 0.94..1.28)
    const hostDrawer = new THREE.Group();
    const hostTray = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.025, D - 0.22), mats.pcbSwitch);
    hostTray.position.set(0, 0.96, -0.02);
    hostDrawer.add(hostTray);
    for (const cx of [-0.26, 0.26]) {
      const cpu = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.032, 0.17), kp950Mat);
      cpu.position.set(cx, 0.99, 0.04);
      const hs = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), mats.chassisSteel);
      hs.position.set(cx, 1.08, 0.04);
      hostDrawer.add(cpu, hs);
      // 12x DDR5-6400 DIMMs per Kunpeng 950
      for (const dz of [-0.14, 0.22]) {
        const dimmBank = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.085, 0.06), mats.purpleAccent);
        dimmBank.position.set(cx, 1.01, dz);
        hostDrawer.add(dimmBank);
      }
    }
    // Front NVMe drive bays on upper drawer
    for (let s = 0; s < 8; s++) {
      const ssd = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.16, 0.22), mats.brushedDarkMetal);
      ssd.position.set(-0.44 + s * 0.125, 1.08, D / 2 - 0.14);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, 0.02), mats.ledBlue);
      led.position.set(-0.44 + s * 0.125, 1.08, D / 2 - 0.02);
      hostDrawer.add(ssd, led);
    }
    root.add(hostDrawer);
    exp.add(hostDrawer, new THREE.Vector3(0, 0.34, 0.18));
    tag(hostDrawer, { partId: 'a950_host_drawer', specKey: 'a950_kunpeng950', targetMode: 'cpu_power', label: '上层 4U 鲲鹏 950 双路主机抽屉', subLabel: '2× 鲲鹏 950 (192核) + 24× DDR5-6400 · 双击进入详情' });
    interactiveGroups.set('a950_host_drawer', hostDrawer);

    // 4. Lower 10U 8× Ascend 950DT VCE Phase-Change Air-Cooled Drawer (y = 0.06..0.86)
    const npuDrawer = new THREE.Group();
    const npuPcb = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.032, D - 0.36), mats.pcbBianca);
    npuPcb.position.set(0, 0.12, -0.05);
    npuDrawer.add(npuPcb);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const x = -0.375 + c * 0.25;
        const z = -0.34 + r * 0.54;
        const die = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.20), die950Mat);
        die.position.set(x, 0.15, z);
        npuDrawer.add(die);
        // Oversized 14U VCE Phase-Change Copper/Vapor Heatsink Tower!
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.56, 0.34), mats.copper);
        tower.position.set(x, 0.46, z);
        tower.castShadow = true;
        npuDrawer.add(tower);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.026, 0.345), titaniumShell);
        cap.position.set(x, 0.75, z);
        npuDrawer.add(cap);
      }
    }
    root.add(npuDrawer);
    exp.add(npuDrawer, new THREE.Vector3(0, -0.18, 0.30));
    tag(npuDrawer, { partId: 'a950_npu_drawer', specKey: 'a950_npu_overview', targetMode: 'npu_board', label: '下层 10U · 8× 昇腾 950DT VCE 模组抽屉', subLabel: '8 座巨型相变均热铜塔 + 13.4 TB/s UB 2.0 · 双击拆解主板' });
    interactiveGroups.set('a950_npu_drawer', npuDrawer);

    // 5. Rear External UB 2.0 Cascade Ports & 8× 400G UBoE/RoCE Cages
    const rearIoGroup = new THREE.Group();
    const ioPlate = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.42, 0.05), mats.chassisSteel);
    ioPlate.position.set(0, 0.74, -D / 2 - 0.01);
    rearIoGroup.add(ioPlate);
    for (let i = 0; i < 8; i++) {
      const ubPort = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.08), ubCyan);
      ubPort.position.set(-0.42 + i * 0.12, 0.62, -D / 2 - 0.03);
      const nicPort = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.08), mats.ledBlue);
      nicPort.position.set(-0.42 + i * 0.12, 0.84, -D / 2 - 0.03);
      rearIoGroup.add(ubPort, nicPort);
    }
    root.add(rearIoGroup);
    exp.add(rearIoGroup, new THREE.Vector3(0, 0, -0.45));
    tag(rearIoGroup, { partId: 'a950_ub_rear', specKey: 'a950_ub2_ports', targetMode: 'dual_16', label: '背板 UB 2.0 级联口 & 8× 400G UBoE', subLabel: '双机无交换直连 16 卡 + 3.2单/6.4双 Tb/s 出机 · 双击看 16卡直连' });
    interactiveGroups.set('a950_ub_rear', rearIoGroup);

    // 6. Rear Bottom 6× 3.0 kW (5+1) AC/HVDC Hot-Swap PSUs
    const psuGroup = new THREE.Group();
    for (let p = 0; p < 6; p++) {
      const px = -0.43 + p * 0.172;
      const psu = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.24, 0.34), mats.busbarSilverCopper);
      psu.position.set(px, 0.18, -D / 2 + 0.12);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.04), hwOrange);
      handle.position.set(px, 0.18, -D / 2 - 0.06);
      psuGroup.add(psu, handle);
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
      setXRay(on) { for (const m of xrayTargets) m.material = on ? mats.rackFrameXray : titaniumShell; },
      update(dt, showAir) {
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

    // Base HDI Board (W=1.56, D=1.42)
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.036, 1.42), mats.pcbBianca);
    pcb.receiveShadow = true;
    root.add(pcb);

    // 1. Golden Full-Mesh UB 2.0 On-Board Trace Fabric (Direct 8-NPU Mesh!)
    const meshGroup = new THREE.Group();
    for (let z of [-0.26, 0.26]) {
      const bus = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.014, 0.06), ubCyan);
      bus.position.set(0, 0.025, z);
      meshGroup.add(bus);
    }
    for (let c = 0; c < 4; c++) {
      const x = -0.51 + c * 0.34;
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.62), ubCyan);
      cross.position.set(x, 0.025, 0);
      meshGroup.add(cross);
    }
    root.add(meshGroup);
    tag(meshGroup, { partId: 'board_ub2_mesh', specKey: 'a950_ub2_mesh', label: '板载灵衢 UB 2.0 全互联网格', subLabel: '8 卡 Full-Mesh 13.4 TB/s 双向 (单卡 840单/1,680双 GB/s)' });
    interactiveGroups.set('board_ub2_mesh', meshGroup);

    // 2. 8× Ascend 950DT Da Vinci v3 OAM Modules + HiZQ 2.0 HBM + VCE Vapor-Chamber Towers
    const chipsGroup = new THREE.Group();
    const towersGroup = new THREE.Group();
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const x = -0.51 + c * 0.34;
        const z = -0.26 + r * 0.52;

        // OAM Substrate + Da Vinci v3 Die + 6/8 HiZQ 2.0 HBM stacks
        const sub = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.30), mats.b300Substrate);
        sub.position.set(x, 0.032, z);
        chipsGroup.add(sub);

        const die = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.016, 0.165), die950Mat);
        die.position.set(x, 0.048, z);
        chipsGroup.add(die);

        for (const sx of [-0.098, 0.098]) {
          for (const sz of [-0.07, 0, 0.07]) {
            const hbm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.015, 0.05), mats.hbmStack);
            hbm.position.set(x + sx, 0.046, z + sz);
            chipsGroup.add(hbm);
          }
        }

        // Giant 14U VCE Phase-Change Vapor-Chamber Copper Fin Tower!
        const baseVC = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.036, 0.29), mats.copper);
        baseVC.position.set(x, 0.095, z);
        towersGroup.add(baseVC);
        // Stacked skived fins (3 visual layers for rich architectural silhouette)
        const finCore = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.28), mats.copper);
        finCore.position.set(x, 0.30, z);
        finCore.castShadow = true;
        towersGroup.add(finCore);
        const topShroud = new THREE.Mesh(new THREE.BoxGeometry(0.246, 0.025, 0.286), hwOrange);
        topShroud.position.set(x, 0.50, z);
        towersGroup.add(topShroud);
      }
    }
    root.add(chipsGroup, towersGroup);
    exp.add(chipsGroup, new THREE.Vector3(0, 0.08, 0));
    exp.add(towersGroup, new THREE.Vector3(0, 0.68, 0));
    tag(chipsGroup, { partId: 'board_950dt_chips', specKey: 'a950_chip', label: '8× 昇腾 950DT (达芬奇 v3) + HiZQ 2.0 HBM', subLabel: '4.0 TB/s/卡 · 实机 96GB / 满血 144GB · SIMD/SIMT 双模' });
    tag(towersGroup, { partId: 'board_vce_towers', specKey: 'a950_vce_cooling', label: '8× VCE 相变均热板高密铜塔', subLabel: '依托 14U 超高机箱，免液冷压制 600–700W/卡' });
    interactiveGroups.set('board_950dt_chips', chipsGroup);
    interactiveGroups.set('board_vce_towers', towersGroup);

    // 3. Rear External UB 2.0 Blind-Mate / Direct-Attach Cascade Connectors
    const extGroup = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const conn = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.065, 0.14), ubCyan);
      conn.position.set(-0.56 + i * 0.16, 0.055, -0.68);
      extGroup.add(conn);
    }
    root.add(extGroup);
    exp.add(extGroup, new THREE.Vector3(0, 0.08, -0.32));
    tag(extGroup, { partId: 'board_ub2_ext', specKey: 'a950_ub2_ports', targetMode: 'dual_16', label: '外部灵衢 UB 2.0 无交换级联连座', subLabel: '双机直连 16 卡 Full-Mesh · 双击查看 16卡直连拓扑' });
    interactiveGroups.set('board_ub2_ext', extGroup);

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
      setXRay() {},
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

    const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.03, 1.38), mats.pcbSwitch);
    pcb.position.set(0, 0.08, 0);
    root.add(pcb);

    // 1. 2× Kunpeng 950 CPUs (Up to 96 cores each = 192 cores)
    const cpuGroup = new THREE.Group();
    for (const cx of [-0.36, 0.36]) {
      const sock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.26), mats.chassisSteel);
      sock.position.set(cx, 0.11, 0.02);
      const ihs = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.02, 0.23), kp950Mat);
      ihs.position.set(cx, 0.132, 0.02);
      cpuGroup.add(sock, ihs);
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

    // 3. 8× 400G UBoE / RoCE Scale-Out NICs (Rear Edge)
    const nicGroup = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const nic = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.26), mats.brushedDarkMetal);
      nic.position.set(-0.56 + i * 0.16, 0.16, -0.52);
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.04), ubCyan);
      port.position.set(-0.56 + i * 0.16, 0.16, -0.66);
      nicGroup.add(nic, port);
    }
    root.add(nicGroup);
    exp.add(nicGroup, new THREE.Vector3(0, 0.22, -0.35));
    tag(nicGroup, { partId: 'host_uboe_nics', specKey: 'a950_uboe_nics', label: '8× 400G UBoE / RoCE 计算网卡', subLabel: '1:1 匹配 8 卡 · 3.2单 / 6.4双 Tb/s Scale-Out' });
    interactiveGroups.set('host_uboe_nics', nicGroup);

    // 4. 6× 3.0 kW (5+1) AC/HVDC Hot-Swap Power Supply Bank (Mounted underneath rear)
    const psuGroup = new THREE.Group();
    for (let p = 0; p < 6; p++) {
      const px = -0.55 + p * 0.22;
      const psu = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.20, 0.44), mats.busbarSilverCopper);
      psu.position.set(px, -0.18, -0.44);
      const pull = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.04), hwOrange);
      pull.position.set(px, -0.18, -0.68);
      psuGroup.add(psu, pull);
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
      const x = -0.38 + u * 0.108;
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
