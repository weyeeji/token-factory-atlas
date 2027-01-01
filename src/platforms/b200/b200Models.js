import * as THREE from 'three';
import { createCustomChipTexture, createBadgeTexture } from '../../utils/materials.js';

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

export function buildB200Views(mats) {
  const b200DieMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('NVIDIA', 'B200 SXM6', '180GB HBM3e · 8TB/s', '1,000W · NV-HBI 10TB/s', '#95e600', false),
    metalness: 0.72, roughness: 0.18
  });
  const xeonIhsMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('INTEL', 'XEON 8570', '56-CORE · 2.1-4.0GHz', 'PCIE GEN5 · DDR5', '#38bdf8', true),
    metalness: 0.86, roughness: 0.24
  });
  const dgxBadgeMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('NVIDIA DGX', 'B200 · 10U 8× BLACKWELL', '#76b900'),
    roughness: 0.35, metalness: 0.45
  });

  // ===========================================================================
  // VIEW 1: FULL 10U DGX B200 CHASSIS (Scaled 2.4x: W=1.16, H=1.06, D=1.68)
  // ===========================================================================
  function buildChassis() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    const W = 1.16, H = 1.04, D = 1.68;

    // Outer 10U Sheet-Metal Enclosure (Top + Sides)
    const topLid = new THREE.Mesh(new THREE.BoxGeometry(W, 0.022, D), mats.chassisCover);
    topLid.position.set(0, H, 0);
    const botBase = new THREE.Mesh(new THREE.BoxGeometry(W, 0.024, D), mats.chassisSteel);
    botBase.position.set(0, 0.012, 0);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.02, H, D), mats.brushedDarkMetal);
    sideL.position.set(-W / 2, H / 2, 0);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.02, H, D), mats.brushedDarkMetal);
    sideR.position.set(W / 2, H / 2, 0);
    root.add(topLid, botBase, sideL, sideR);
    xrayTargets.push(topLid, sideL, sideR);
    exp.add(topLid, new THREE.Vector3(0, 0.65, 0));
    exp.add(sideL, new THREE.Vector3(-0.48, 0, 0));
    exp.add(sideR, new THREE.Vector3(0.48, 0, 0));

    // 1. Iconic NVIDIA DGX Gold Geometric Faceted Front Bezel
    const bezelGroup = new THREE.Group();
    const bezelFrame = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, H + 0.02, 0.045), mats.bezelVent);
    bezelFrame.position.set(0, H / 2, D / 2 + 0.06);
    bezelGroup.add(bezelFrame);
    // Iconic gold triangular/angled louver accent ribs across front
    for (let r = 0; r < 6; r++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.028, 0.03), mats.nvGold);
      bar.position.set(0, 0.14 + r * 0.155, D / 2 + 0.088);
      bezelGroup.add(bar);
    }
    for (const sx of [-W / 2 + 0.02, W / 2 - 0.02]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.045, H, 0.05), mats.nvGold);
      ear.position.set(sx, H / 2, D / 2 + 0.075);
      bezelGroup.add(ear);
    }
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.025), dgxBadgeMat);
    badge.position.set(0, H - 0.12, D / 2 + 0.095);
    bezelGroup.add(badge);
    root.add(bezelGroup);
    exp.add(bezelGroup, new THREE.Vector3(0, 0, 0.82));
    tag(bezelGroup, { partId: 'b200_bezel', specKey: 'b200_bezel', label: 'DGX 经典阳极金蜂窝前面板', subLabel: '磁吸快拆高通透进风导流罩' });
    interactiveGroups.set('b200_bezel', bezelGroup);

    // 2. 5x Front Hot-Swap Dual-Rotor Fan Modules
    const fanGroup = new THREE.Group();
    for (let f = 0; f < 5; f++) {
      const fx = -0.44 + f * 0.22;
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.62, 0.14), mats.rackFrame);
      housing.position.set(fx, 0.36, D / 2 - 0.06);
      fanGroup.add(housing);
      for (const fy of [0.22, 0.50]) {
        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.15, 18), mats.chassisSteel);
        rotor.rotation.x = Math.PI / 2;
        rotor.position.set(fx, fy, D / 2 - 0.06);
        fanGroup.add(rotor);
      }
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.02), mats.nvGold);
      handle.position.set(fx, 0.64, D / 2 + 0.015);
      fanGroup.add(handle);
    }
    root.add(fanGroup);
    exp.add(fanGroup, new THREE.Vector3(0, 0, 0.48));
    tag(fanGroup, { partId: 'b200_fans', specKey: 'b200_fans', targetMode: 'cooling', label: '5× 高静压双转子热插拔风扇墙', subLabel: '纯风冷前吸后排压制 14.3 kW · 双击看风道与供电' });
    interactiveGroups.set('b200_fans', fanGroup);

    // 3. 8x Front 3.84TB U.2 NVMe SSD Bays (Top Front Row)
    const ssdGroup = new THREE.Group();
    for (let d = 0; d < 8; d++) {
      const dx = -0.455 + d * 0.13;
      const drv = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.22), mats.brushedDarkMetal);
      drv.position.set(dx, 0.84, D / 2 - 0.10);
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.02), mats.ledBlue);
      latch.position.set(dx, 0.84, D / 2 + 0.015);
      ssdGroup.add(drv, latch);
    }
    root.add(ssdGroup);
    exp.add(ssdGroup, new THREE.Vector3(0, 0.22, 0.56));
    tag(ssdGroup, { partId: 'b200_ssds', specKey: 'b200_ssds', targetMode: 'host', label: '8× 3.84TB U.2 NVMe SSD (RAID0)', subLabel: '30.72 TB 本地数据缓存盘 · 前抽热插拔' });
    interactiveGroups.set('b200_ssds', ssdGroup);

    // 4. Upper 4U Host Motherboard Drawer (2x Xeon 8570 + 32 DDR5)
    const hostGroup = new THREE.Group();
    const hostFloor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.02, D - 0.42), mats.pcbBianca);
    hostFloor.position.set(0, 0.66, -0.08);
    hostGroup.add(hostFloor);
    for (const sx of [-0.26, 0.26]) {
      const cpu = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.026, 0.22), xeonIhsMat);
      cpu.position.set(sx, 0.69, 0.02);
      const sink = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.23), mats.chassisSteel);
      sink.position.set(sx, 0.76, 0.02);
      hostGroup.add(cpu, sink);
      // 16 DDR5 DIMMs per CPU (8 left + 8 right)
      for (const side of [-1, 1]) {
        for (let m = 0; m < 4; m++) {
          const dimm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.24), mats.darkPlastic);
          dimm.position.set(sx + side * (0.125 + m * 0.02), 0.71, 0.02);
          hostGroup.add(dimm);
        }
      }
    }
    root.add(hostGroup);
    exp.add(hostGroup, new THREE.Vector3(0, 0.42, 0));
    tag(hostGroup, { partId: 'b200_host_tray', specKey: 'b200_host_tray', targetMode: 'host', label: '上层 4U 双路 Xeon 8570 主板抽屉', subLabel: '112 核 + 2–4 TB DDR5 (32槽) · 双击进入精细爆炸图' });
    interactiveGroups.set('b200_host_tray', hostGroup);

    // 5. Lower 6U HGX B200 8-GPU Baseboard + Towering Copper Heatsinks
    const hgxGroup = new THREE.Group();
    const hgxBoard = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.024, D - 0.36), mats.pcbBianca);
    hgxBoard.position.set(0, 0.08, -0.04);
    hgxGroup.add(hgxBoard);

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const gx = -0.39 + c * 0.26;
        const gz = -0.30 + r * 0.44;
        const gpu = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.025, 0.20), b200DieMat);
        gpu.position.set(gx, 0.11, gz);
        // Giant 1,000W Skived Copper Vapor-Chamber Heatsink Tower
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.36, 0.24), mats.copper);
        tower.position.set(gx, 0.30, gz);
        tower.castShadow = true;
        hgxGroup.add(gpu, tower);
      }
    }
    // 2x NVSwitch 5 in center
    for (const sx of [-0.22, 0.22]) {
      const nvs = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), mats.nvGold);
      nvs.position.set(sx, 0.16, -0.08);
      hgxGroup.add(nvs);
    }
    root.add(hgxGroup);
    exp.add(hgxGroup, new THREE.Vector3(0, -0.26, 0.28));
    tag(hgxGroup, { partId: 'b200_hgx_tray', specKey: 'b200_hgx_tray', targetMode: 'hgx', label: '下层 6U HGX B200 8卡底板', subLabel: '8× B200 (1.44TB HBM3e) + 2× NVSwitch 5 · 双击拆解底板' });
    interactiveGroups.set('b200_hgx_tray', hgxGroup);

    // 6. Rear Top Networking Bay: 8x ConnectX-7 (4x OSFP) + 2x BlueField-3
    const nicGroup = new THREE.Group();
    for (let n = 0; n < 4; n++) {
      const nx = -0.36 + n * 0.18;
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, 0.24), mats.pcbSwitch);
      card.position.set(nx, 0.78, -D / 2 + 0.14);
      const osfp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.06), mats.nvGreenEmissive);
      osfp.position.set(nx, 0.78, -D / 2 - 0.01);
      nicGroup.add(card, osfp);
    }
    for (let b = 0; b < 2; b++) {
      const bx = 0.34 + b * 0.14;
      const bf = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.20, 0.24), mats.purpleAccent);
      bf.position.set(bx, 0.78, -D / 2 + 0.14);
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
      const psu = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.36), mats.brushedDarkMetal);
      psu.position.set(px, 0.20, -D / 2 + 0.18);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.04), mats.ledAmber);
      handle.position.set(px, 0.14, -D / 2 - 0.01);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.02), mats.nvGreenEmissive);
      led.position.set(px + 0.045, 0.28, -D / 2 - 0.01);
      psuGroup.add(psu, handle, led);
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
      setXRay(en) { xrayTargets.forEach((m) => { m.material = en ? mats.rackFrameXray : mats.brushedDarkMetal; }); },
      update(dt, showAir) {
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

    // Baseboard PCB
    const pcbGroup = new THREE.Group();
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.028, 1.42), mats.pcbBianca);
    pcb.position.set(0, -0.02, 0);
    pcbGroup.add(pcb);
    // VRM chokes around perimeter
    for (let i = 0; i < 16; i++) {
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.036), mats.brushedDarkMetal);
      ch.position.set(-0.75 + i * 0.10, 0.004, -0.64);
      pcbGroup.add(ch);
      const ch2 = ch.clone(); ch2.position.z = 0.64; pcbGroup.add(ch2);
    }
    root.add(pcbGroup);
    exp.add(pcbGroup, new THREE.Vector3(0, -0.26, 0));
    tag(pcbGroup, { partId: 'hgx_pcb', specKey: 'hgx_pcb', label: 'HGX B200 高层数大电流底板', subLabel: '8,000W GPU 供电 + 14.4 TB/s NVLink 5 走线' });
    interactiveGroups.set('hgx_pcb', pcbGroup);

    // 8x Dual-Die B200 SXM6 GPUs (2 rows x 4 cols)
    const gpusGroup = new THREE.Group();
    const sinksGroup = new THREE.Group();
    const subGeo = new THREE.BoxGeometry(0.30, 0.018, 0.30);
    const dieGeo = new THREE.BoxGeometry(0.118, 0.014, 0.155);
    const hbmGeo = new THREE.BoxGeometry(0.034, 0.014, 0.04);

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const gx = -0.58 + c * 0.386;
        const gz = -0.36 + r * 0.72;
        const gpu = new THREE.Group();
        gpu.position.set(gx, 0.01, gz);

        gpu.add(new THREE.Mesh(subGeo, mats.b300Substrate));
        const dL = new THREE.Mesh(dieGeo, b200DieMat); dL.position.set(-0.064, 0.014, 0);
        const dR = new THREE.Mesh(dieGeo, b200DieMat); dR.position.set(0.064, 0.014, 0);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.14), mats.nvGold); bridge.position.set(0, 0.013, 0);
        gpu.add(dL, dR, bridge);
        for (const rs of [-1, 1]) {
          for (let h = 0; h < 4; h++) {
            const hbm = new THREE.Mesh(hbmGeo, mats.hbmStack);
            hbm.position.set(-0.09 + h * 0.06, 0.014, rs * 0.105);
            gpu.add(hbm);
          }
        }
        gpusGroup.add(gpu);

        // Skived Copper Vapor-Chamber Heatsink Tower
        const tower = new THREE.Group();
        tower.position.set(gx, 0.24, gz);
        const vcBase = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.025, 0.30), mats.copper);
        vcBase.position.y = -0.17;
        tower.add(vcBase);
        for (let f = -5; f <= 5; f++) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.34, 0.29), mats.copper);
          fin.position.set(f * 0.026, 0.01, 0);
          tower.add(fin);
        }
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

    // 2x 5th-Gen NVSwitch ASICs in Center Corridor
    const nvsGroup = new THREE.Group();
    for (const sx of [-0.34, 0.34]) {
      const sw = new THREE.Group();
      sw.position.set(sx, 0.015, 0);
      sw.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.016, 0.24), mats.b300Substrate));
      const die = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.14), mats.nvGold);
      die.position.y = 0.014;
      sw.add(die);
      nvsGroup.add(sw);
    }
    root.add(nvsGroup);
    exp.add(nvsGroup, new THREE.Vector3(0, 0.16, 0));
    tag(nvsGroup, { partId: 'hgx_nvswitch', specKey: 'hgx_nvswitch', label: '2× 第五代 NVSwitch ASIC', subLabel: '8 卡全互连 7.2单 / 14.4双 TB/s · SHARP v4' });
    interactiveGroups.set('hgx_nvswitch', nvsGroup);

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
      setXRay(en) { sinksGroup.traverse((c) => { if (c.isMesh) c.material = en ? mats.rackFrameXray : mats.copper; }); },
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

    const mobo = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.022, 1.48), mats.pcbBianca);
    mobo.position.set(0, -0.02, 0);
    root.add(mobo);
    exp.add(mobo, new THREE.Vector3(0, -0.22, 0));

    // 2x Xeon 8570
    const cpuGroup = new THREE.Group();
    for (const sx of [-0.36, 0.36]) {
      const cpu = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.28), xeonIhsMat);
      cpu.position.set(sx, 0.015, 0.08);
      cpuGroup.add(cpu);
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
          d.position.set(sx + side * (0.155 + m * 0.018), 0.04, 0.08);
          dimmGroup.add(d);
        }
      }
    }
    root.add(dimmGroup);
    exp.add(dimmGroup, new THREE.Vector3(0, 0.28, 0.05));
    tag(dimmGroup, { partId: 'host_dimms', specKey: 'host_dimms', label: '32× DDR5 ECC 内存插槽', subLabel: '2 TB 标配 / 最高 4 TB 系统内存' });
    interactiveGroups.set('host_dimms', dimmGroup);

    // 8x ConnectX-7 (4x dual-port OSFP cards)
    const cx7Group = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const x = -0.48 + i * 0.24;
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.36), mats.pcbSwitch);
      card.position.set(x, 0.06, -0.52);
      const sink = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.036, 0.14), mats.copper);
      sink.position.set(x, 0.088, -0.48);
      const cage = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.042, 0.09), mats.nvGreenEmissive);
      cage.position.set(x, 0.08, -0.71);
      cx7Group.add(card, sink, cage);
    }
    root.add(cx7Group);
    exp.add(cx7Group, new THREE.Vector3(0, 0.22, -0.35));
    tag(cx7Group, { partId: 'host_cx7', specKey: 'host_cx7', label: '8× ConnectX-7 400G VPI (4× OSFP)', subLabel: '每 GPU 独享 400G · 合计 3.2单/6.4双 Tb/s' });
    interactiveGroups.set('host_cx7', cx7Group);

    // 2x BlueField-3 DPUs
    const bf3Group = new THREE.Group();
    for (let i = 0; i < 2; i++) {
      const x = 0.44 + i * 0.22;
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.02, 0.36), mats.purpleAccent);
      card.position.set(x, 0.06, -0.52);
      const sink = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.04, 0.15), mats.nvGold);
      sink.position.set(x, 0.09, -0.48);
      bf3Group.add(card, sink);
    }
    root.add(bf3Group);
    exp.add(bf3Group, new THREE.Vector3(0.15, 0.18, -0.35));
    tag(bf3Group, { partId: 'host_bf3', specKey: 'host_bf3', label: '2× 双口 400G BlueField-3 DPU', subLabel: 'RoCEv2 存储 & 带内管理卸载' });
    interactiveGroups.set('host_bf3', bf3Group);

    // Front Storage: 8x U.2 + 2x M.2
    const stGroup = new THREE.Group();
    for (let d = 0; d < 8; d++) {
      const ssd = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.042, 0.24), mats.brushedDarkMetal);
      ssd.position.set(-0.56 + d * 0.16, 0.015, 0.56);
      stGroup.add(ssd);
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

    const fanWall = new THREE.Group();
    for (let f = 0; f < 5; f++) {
      const fx = -0.64 + f * 0.32;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.22), mats.rackFrame);
      box.position.set(fx, 0.22, 0.72);
      const r1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 20), mats.chassisSteel);
      r1.rotation.x = Math.PI / 2; r1.position.set(fx, 0.04, 0.72);
      const r2 = r1.clone(); r2.position.y = 0.40;
      fanWall.add(box, r1, r2);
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
      mod.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.52), mats.brushedDarkMetal));
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.05), mats.ledAmber);
      h.position.set(0, -0.08, -0.27);
      mod.add(h);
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
      update: () => {},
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
