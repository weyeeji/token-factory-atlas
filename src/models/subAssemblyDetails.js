import * as THREE from 'three';

// Detailed Exploded Studio Models for the other 4 core GB300 NVL72 sub-assemblies:
// 1. NVLink 5 Switch Tray (2x 5th-Gen NVSwitch ASICs + Dual Copper Cold Plates + Blind-Mate Array)
// 2. NVLink 5 Copper Cable Cartridge (5,184 Passive Twinax Copper Cables + Aluminum Shroud + Floating Blocks)
// 3. 33 kW 1U Power Shelf (6x 5.5 kW Hot-Swap Titanium PSU Modules + AC Backplane + 50V DC Busbar Clip)
// 4. Liquid Cooling Manifold & BBU/Supercapacitor Peak-Shaving System

function tagPart(group, meta) {
  group.traverse((c) => {
    if (c.isMesh) {
      c.userData = { ...c.userData, ...meta };
    }
  });
  group.userData = { ...group.userData, ...meta };
}

function makeExploder() {
  const explodables = [];
  return {
    add(obj, offset) {
      explodables.push({
        object: obj,
        basePos: obj.position.clone(),
        explodeOffset: offset.clone()
      });
    },
    apply(amount) {
      for (const item of explodables) {
        item.object.position.copy(item.basePos).addScaledVector(item.explodeOffset, amount);
      }
    }
  };
}

// =============================================================================
// 1. NVLINK 5 SWITCH TRAY EXPLODED VIEW
// =============================================================================
export function buildSwitchTrayDetail(mats) {
  const root = new THREE.Group();
  const exp = makeExploder();
  const interactiveGroups = new Map();

  const W = 1.42;
  const D = 1.95;

  // Bottom Chassis
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.018, D), mats.chassisSteel);
  base.position.set(0, -0.05, 0);
  root.add(base);
  exp.add(base, new THREE.Vector3(0, -0.36, 0));

  // Switch High-Speed Mainboard PCB
  const pcbGroup = new THREE.Group();
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.018, D - 0.14), mats.pcbSwitch);
  pcb.position.set(0, -0.015, 0);
  pcbGroup.add(pcb);
  // Retimers / VRM arrays
  for (let i = 0; i < 16; i++) {
    const vrm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.032), mats.brushedDarkMetal);
    vrm.position.set(-0.56 + (i % 8) * 0.16, 0.002, i < 8 ? 0.45 : -0.45);
    pcbGroup.add(vrm);
  }
  root.add(pcbGroup);
  exp.add(pcbGroup, new THREE.Vector3(0, -0.10, 0));
  tagPart(pcbGroup, { partId: 'sw_pcb', specKey: 'sw_pcb', label: 'NVLink 5 交换主板 PCB', subLabel: '200G PAM4 超低损耗背板路由' });
  interactiveGroups.set('sw_pcb', pcbGroup);

  // 2× 5th-Gen NVSwitch ASICs (50B Transistors each)
  const asicGroup = new THREE.Group();
  for (const sx of [-0.34, 0.34]) {
    const pkg = new THREE.Group();
    pkg.position.set(sx, 0.004, -0.04);
    const sub = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.32), mats.b300Substrate);
    const die = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.014, 0.19), mats.b300Die);
    die.position.set(0, 0.012, 0);
    const ring = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.016, 0.016), mats.nvGold);
    ring.position.set(0, 0.004, 0.155);
    pkg.add(sub, die, ring);
    asicGroup.add(pkg);
  }
  root.add(asicGroup);
  exp.add(asicGroup, new THREE.Vector3(0, 0.12, 0));
  tagPart(asicGroup, { partId: 'sw_asic', specKey: 'sw_asic', label: '2× 第五代 NVSwitch ASIC', subLabel: '单托盘 14.4 TB/s 双向交换 · SHARP v4 网内计算' });
  interactiveGroups.set('sw_asic', asicGroup);

  // Dual Copper Cold Plates + Blue/Red Liquid Loop
  const cpGroup = new THREE.Group();
  for (const sx of [-0.34, 0.34]) {
    const cp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.028, 0.34), mats.copper);
    cp.position.set(sx, 0.048, -0.04);
    cpGroup.add(cp);
  }
  const bluePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.05, 12), mats.coolantBlue);
  bluePipe.rotation.x = Math.PI / 2;
  bluePipe.position.set(-0.46, 0.068, -0.52);
  const redPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.05, 12), mats.coolantRed);
  redPipe.rotation.x = Math.PI / 2;
  redPipe.position.set(0.46, 0.068, -0.52);
  const crossPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.94, 12), mats.qdSteel);
  crossPipe.rotation.z = Math.PI / 2;
  crossPipe.position.set(0, 0.072, -0.04);
  cpGroup.add(bluePipe, redPipe, crossPipe);
  root.add(cpGroup);
  exp.add(cpGroup, new THREE.Vector3(0, 0.38, 0));
  tagPart(cpGroup, { partId: 'sw_coldplate', specKey: 'sw_coldplate', label: '交换托盘双铜冷板液冷模组', subLabel: '盲插红蓝液冷直触双 NVSwitch 芯片' });
  interactiveGroups.set('sw_coldplate', cpGroup);

  // Rear Blind-Mate NVLink Connector Array
  const rearGroup = new THREE.Group();
  for (let c = 0; c < 6; c++) {
    const cx = -0.50 + c * 0.20;
    const conn = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.062, 0.095), mats.nvGold);
    conn.position.set(cx, 0.008, -D / 2);
    rearGroup.add(conn);
  }
  root.add(rearGroup);
  exp.add(rearGroup, new THREE.Vector3(0, 0, -0.45));
  tagPart(rearGroup, { partId: 'sw_backplane', specKey: 'sw_backplane', label: '尾部高密度盲插背板端口', subLabel: '直插背部 5,184 根无源铜缆脊柱' });
  interactiveGroups.set('sw_backplane', rearGroup);

  // Top Cover Lid with Gold Accent
  const lid = new THREE.Group();
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(W, 0.014, D), mats.brushedDarkMetal);
  lidMesh.position.set(0, 0.09, 0);
  const goldBar = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.018, 0.06), mats.nvGold);
  goldBar.position.set(0, 0.092, D / 2 - 0.04);
  const lidMat = mats.brushedDarkMetal.clone();
  lidMat.transparent = true;
  lidMesh.material = lidMat;
  lid.add(lidMesh, goldBar);
  root.add(lid);
  exp.add(lid, new THREE.Vector3(0, 0.88, -0.52));

  const calloutDefs = [
    { id: 'sw_coldplate', label: '双紫铜微通道冷板', base: new THREE.Vector3(-0.34, 0.08, -0.04), offset: new THREE.Vector3(0, 0.38, 0), specKey: 'sw_coldplate' },
    { id: 'sw_asic', label: '第五代 NVSwitch ASIC (×2)', base: new THREE.Vector3(0.34, 0.04, -0.04), offset: new THREE.Vector3(0, 0.12, 0), specKey: 'sw_asic' },
    { id: 'sw_pcb', label: '高速背板交换主板 PCB', base: new THREE.Vector3(0.55, -0.01, 0.5), offset: new THREE.Vector3(0, -0.10, 0), specKey: 'sw_pcb' },
    { id: 'sw_backplane', label: 'NVLink 5 盲插背板阵列', base: new THREE.Vector3(0, 0.05, -D / 2), offset: new THREE.Vector3(0, 0, -0.45), specKey: 'sw_backplane' }
  ];
  const callouts = calloutDefs.map((c) => ({ ...c, pos: c.base.clone() }));

  return {
    root,
    interactiveGroups,
    callouts,
    defaultExplode: 0.72,
    setExplode(a) {
      exp.apply(a);
      callouts.forEach((c, i) => c.pos.copy(calloutDefs[i].base).addScaledVector(calloutDefs[i].offset, a));
      lidMat.opacity = THREE.MathUtils.lerp(1.0, 0.30, a);
      lidMat.depthWrite = a < 0.15;
    },
    setXRay(en) {
      lidMat.opacity = en ? 0.14 : 0.35;
      lidMat.depthWrite = false;
    },
    update: () => {},
    defaultCamera: { pos: new THREE.Vector3(2.1, 1.65, 2.25), target: new THREE.Vector3(0, 0.15, 0) },
    cameraPresets: {
      front: { pos: new THREE.Vector3(0, 0.65, 2.55), target: new THREE.Vector3(0, 0.12, 0) },
      rear: { pos: new THREE.Vector3(0.35, 0.85, -2.45), target: new THREE.Vector3(0, 0.12, 0) },
      iso: { pos: new THREE.Vector3(1.75, 1.35, 1.85), target: new THREE.Vector3(0, 0.12, 0) },
      side: { pos: new THREE.Vector3(-2.5, 0.72, 0.15), target: new THREE.Vector3(0, 0.12, 0) },
      top: { pos: new THREE.Vector3(0.05, 2.75, 0.3), target: new THREE.Vector3(0, 0.08, 0) }
    }
  };
}

// =============================================================================
// 2. NVLINK 5 COPPER CABLE CARTRIDGE EXPLODED VIEW
// =============================================================================
export function buildCartridgeDetail(mats) {
  const root = new THREE.Group();
  const exp = makeExploder();
  const interactiveGroups = new Map();

  // Rear CNC Aluminum Shroud
  const shroudGroup = new THREE.Group();
  const backShell = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.04), mats.brushedDarkMetal);
  backShell.position.set(0, 0, -0.14);
  shroudGroup.add(backShell);
  for (const sx of [-0.57, 0.57]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.15, 0.24), mats.chassisSteel);
    sideWall.position.set(sx, 0, -0.04);
    shroudGroup.add(sideWall);
  }
  root.add(shroudGroup);
  exp.add(shroudGroup, new THREE.Vector3(0, 0, -0.52));
  tagPart(shroudGroup, { partId: 'cart_shroud', specKey: 'cart_shroud', label: 'CNC 精密铝制缆盒外壳', subLabel: '模块化盲插封装框架 · 弯曲半径保护与 EMI 屏蔽' });
  interactiveGroups.set('cart_shroud', shroudGroup);

  // Dense Braided Passive Copper Twinax Cable Bundles (Representing 5,184 cables!)
  const bundleGroup = new THREE.Group();
  for (let i = 0; i < 36; i++) {
    const col = (i % 9) - 4;
    const x = col * 0.105;
    const isUpper = i < 18;
    const yStart = isUpper ? (0.28 + (i % 9) * 0.085) : (-0.28 - (i % 9) * 0.085);
    const yEnd = ((i % 9) - 4) * 0.065;
    const zArc = -0.05 - (i % 4) * 0.042;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, yStart, 0.06),
      new THREE.Vector3(x * 1.06, yStart * 0.65 + yEnd * 0.35, zArc),
      new THREE.Vector3(x * 1.06, yStart * 0.3 + yEnd * 0.7, zArc),
      new THREE.Vector3(x, yEnd, 0.06)
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.014, 8, false), i % 2 === 0 ? mats.copper : mats.copperWire);
    bundleGroup.add(tube);
  }
  root.add(bundleGroup);
  exp.add(bundleGroup, new THREE.Vector3(0, 0, 0));
  tagPart(bundleGroup, { partId: 'cart_bundles', specKey: 'cart_bundles', label: '5,184 根双轴无源铜缆阵列', subLabel: '总长超 3.2 公里 · 200G PAM4 零光模块直连' });
  interactiveGroups.set('cart_bundles', bundleGroup);

  // Front Floating Blind-Mate High-Density Connector Plate (27 tray rows)
  const blockGroup = new THREE.Group();
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.12, 0.025), mats.rackFrame);
  frontPlate.position.set(0, 0, 0.10);
  blockGroup.add(frontPlate);
  for (let r = 0; r < 18; r++) {
    const ry = -0.94 + r * 0.11;
    for (const bx of [-0.30, 0.30]) {
      const conn = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.065), mats.nvGold);
      conn.position.set(bx, ry, 0.13);
      blockGroup.add(conn);
    }
  }
  root.add(blockGroup);
  exp.add(blockGroup, new THREE.Vector3(0, 0, 0.56));
  tagPart(blockGroup, { partId: 'cart_blocks', specKey: 'cart_blocks', label: '高密度浮动盲插连接器座', subLabel: '27 层计算/交换托盘同步微米级自对准对接' });
  interactiveGroups.set('cart_blocks', blockGroup);

  const calloutDefs = [
    { id: 'cart_shroud', label: 'CNC 铝制缆盒外壳', base: new THREE.Vector3(-0.52, 0.75, -0.15), offset: new THREE.Vector3(0, 0, -0.52), specKey: 'cart_shroud' },
    { id: 'cart_bundles', label: '5,184 根无源铜缆束', base: new THREE.Vector3(0.45, 0.15, -0.08), offset: new THREE.Vector3(0, 0, 0), specKey: 'cart_bundles' },
    { id: 'cart_blocks', label: '浮动式高频盲插端口座', base: new THREE.Vector3(0.35, -0.55, 0.15), offset: new THREE.Vector3(0, 0, 0.56), specKey: 'cart_blocks' }
  ];
  const callouts = calloutDefs.map((c) => ({ ...c, pos: c.base.clone() }));

  return {
    root,
    interactiveGroups,
    callouts,
    defaultExplode: 0.70,
    setExplode(a) {
      exp.apply(a);
      callouts.forEach((c, i) => c.pos.copy(calloutDefs[i].base).addScaledVector(calloutDefs[i].offset, a));
    },
    setXRay(en) {
      backShell.material = en ? mats.rackFrameXray : mats.brushedDarkMetal;
    },
    update: () => {},
    defaultCamera: { pos: new THREE.Vector3(2.1, 0.55, 1.95), target: new THREE.Vector3(0, 0, 0) },
    cameraPresets: {
      front: { pos: new THREE.Vector3(0, 0, 3.0), target: new THREE.Vector3(0, 0, 0) },
      rear: { pos: new THREE.Vector3(0, 0, -3.0), target: new THREE.Vector3(0, 0, 0) },
      iso: { pos: new THREE.Vector3(2.1, 0.55, 1.95), target: new THREE.Vector3(0, 0, 0) },
      side: { pos: new THREE.Vector3(2.8, 0.15, 0), target: new THREE.Vector3(0, 0, 0) },
      top: { pos: new THREE.Vector3(0, 3.0, 0.8), target: new THREE.Vector3(0, 0, 0) }
    }
  };
}

// =============================================================================
// 3. 33 kW 1U POWER SHELF EXPLODED VIEW
// =============================================================================
export function buildPowerShelfDetail(mats) {
  const root = new THREE.Group();
  const exp = makeExploder();
  const interactiveGroups = new Map();

  const W = 1.48;
  const D = 1.65;

  // Outer 1U Shelf Frame
  const shell = new THREE.Mesh(new THREE.BoxGeometry(W, 0.02, D), mats.chassisSteel);
  shell.position.set(0, -0.075, 0);
  const topCover = new THREE.Mesh(new THREE.BoxGeometry(W, 0.014, D), mats.chassisCover);
  topCover.position.set(0, 0.09, 0);
  root.add(shell, topCover);
  exp.add(shell, new THREE.Vector3(0, -0.28, 0));
  exp.add(topCover, new THREE.Vector3(0, 0.55, 0));

  // 6× Hot-Swap 5.5 kW Titanium PSU Modules (Sliding out forward in a wave!)
  const psuGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const px = -0.575 + i * 0.23;
    const psu = new THREE.Group();
    psu.position.set(px, 0.005, 0.15);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.115, 1.15), mats.brushedDarkMetal);
    body.castShadow = true;
    psu.add(body);

    const frontFace = new THREE.Mesh(new THREE.BoxGeometry(0.208, 0.118, 0.02), mats.bezelVent);
    frontFace.position.set(0, 0, 0.58);
    psu.add(frontFace);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.055), mats.ledAmber);
    handle.position.set(0, -0.025, 0.61);
    psu.add(handle);

    const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.012), mats.nvGreenEmissive);
    statusLed.position.set(0.07, 0.032, 0.595);
    psu.add(statusLed);

    psuGroup.add(psu);
    exp.add(psu, new THREE.Vector3((i - 2.5) * 0.06, 0.02, 0.42 + (i % 2) * 0.22));
  }
  root.add(psuGroup);
  tagPart(psuGroup, { partId: 'psu_modules', specKey: 'psu_modules', label: '6× 5.5kW 钛金热插拔 PSU 模块', subLabel: '单框 33 kW · >97.5% 效率 · 在线热更换' });
  interactiveGroups.set('psu_modules', psuGroup);

  // Rear AC Distribution Backplane & Power Shelf Controller (PMC)
  const bpGroup = new THREE.Group();
  const bpPcb = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.11, 0.03), mats.pcbBianca);
  bpPcb.position.set(0, 0.005, -0.52);
  bpGroup.add(bpPcb);
  const pmcBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.22), mats.chassisSteel);
  pmcBox.position.set(-0.48, 0.005, -0.66);
  bpGroup.add(pmcBox);
  root.add(bpGroup);
  exp.add(bpGroup, new THREE.Vector3(0, 0.08, -0.22));
  tagPart(bpGroup, { partId: 'psu_backplane', specKey: 'psu_backplane', label: '三相 AC 配电背板 & PMC 控制器', subLabel: '415V 三相平衡分配 · PMBus / Redfish 实时遥测' });
  interactiveGroups.set('psu_backplane', bpGroup);

  // Rear 50V DC High-Current Busbar Blade Connector + Busbar Segment
  const clipGroup = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.095, 0.18), mats.busbarSilverCopper);
  blade.position.set(0, 0.005, -0.78);
  const vertBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.05), mats.busbarSilverCopper);
  vertBar.position.set(0, 0.005, -0.94);
  clipGroup.add(blade, vertBar);
  root.add(clipGroup);
  exp.add(clipGroup, new THREE.Vector3(0, 0, -0.52));
  tagPart(clipGroup, { partId: 'psu_busbar_clip', specKey: 'psu_busbar_clip', label: '50V DC 中心母排大电流刀片接口', subLabel: '大电流镀银铜夹直连机柜双区 2,800A (各1400A) 垂直母排' });
  interactiveGroups.set('psu_busbar_clip', clipGroup);

  const calloutDefs = [
    { id: 'psu_modules', label: '6× 5.5kW 热插拔电源模块', base: new THREE.Vector3(0.35, 0.09, 0.55), offset: new THREE.Vector3(0.06, 0.02, 0.55), specKey: 'psu_modules' },
    { id: 'psu_backplane', label: '三相 AC 配电背板 & 控制器', base: new THREE.Vector3(-0.48, 0.08, -0.56), offset: new THREE.Vector3(0, 0.08, -0.22), specKey: 'psu_backplane' },
    { id: 'psu_busbar_clip', label: '50V DC 中心母排大电流夹片', base: new THREE.Vector3(0, 0.16, -0.88), offset: new THREE.Vector3(0, 0, -0.52), specKey: 'psu_busbar_clip' }
  ];
  const callouts = calloutDefs.map((c) => ({ ...c, pos: c.base.clone() }));

  return {
    root,
    interactiveGroups,
    callouts,
    defaultExplode: 0.72,
    setExplode(a) {
      exp.apply(a);
      callouts.forEach((c, i) => c.pos.copy(calloutDefs[i].base).addScaledVector(calloutDefs[i].offset, a));
    },
    setXRay(en) {
      topCover.material = en ? mats.rackFrameXray : mats.chassisCover;
    },
    update: () => {},
    defaultCamera: { pos: new THREE.Vector3(1.8, 1.15, 2.05), target: new THREE.Vector3(0, 0.05, 0) },
    cameraPresets: {
      front: { pos: new THREE.Vector3(0, 0.5, 2.75), target: new THREE.Vector3(0, 0.05, 0) },
      rear: { pos: new THREE.Vector3(0.4, 0.7, -2.65), target: new THREE.Vector3(0, 0.05, -0.2) },
      iso: { pos: new THREE.Vector3(1.8, 1.15, 2.05), target: new THREE.Vector3(0, 0.05, 0) },
      side: { pos: new THREE.Vector3(2.6, 0.55, 0), target: new THREE.Vector3(0, 0.05, 0) },
      top: { pos: new THREE.Vector3(0, 2.8, 0.4), target: new THREE.Vector3(0, 0, 0) }
    }
  };
}

// =============================================================================
// 4. LIQUID COOLING MANIFOLD & BBU / CAPACITOR SHELF EXPLODED VIEW
// =============================================================================
export function buildCoolingBbuDetail(mats) {
  const root = new THREE.Group();
  const exp = makeExploder();
  const interactiveGroups = new Map();

  // Blue Cold Supply Vertical Manifold
  const supplyGroup = new THREE.Group();
  const blueMain = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 2.15, 24), mats.coolantBlue);
  blueMain.position.set(-0.62, 0.25, -0.25);
  supplyGroup.add(blueMain);
  for (let i = 0; i < 12; i++) {
    const qd = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 14), mats.qdSteel);
    qd.rotation.x = Math.PI / 2;
    qd.position.set(-0.56, -0.62 + i * 0.16, -0.15);
    supplyGroup.add(qd);
  }
  root.add(supplyGroup);
  exp.add(supplyGroup, new THREE.Vector3(-0.38, 0.05, -0.18));
  tagPart(supplyGroup, { partId: 'cool_supply', specKey: 'cool_supply', label: '蓝色进液分水总管 (Supply)', subLabel: '25°C–32°C 低温冷却液分配干线' });
  interactiveGroups.set('cool_supply', supplyGroup);

  // Red Hot Return Vertical Manifold
  const returnGroup = new THREE.Group();
  const redMain = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 2.15, 24), mats.coolantRed);
  redMain.position.set(0.62, 0.25, -0.25);
  returnGroup.add(redMain);
  for (let i = 0; i < 12; i++) {
    const qd = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 14), mats.qdSteel);
    qd.rotation.x = Math.PI / 2;
    qd.position.set(0.56, -0.62 + i * 0.16, -0.15);
    returnGroup.add(qd);
  }
  root.add(returnGroup);
  exp.add(returnGroup, new THREE.Vector3(0.38, 0.05, -0.18));
  tagPart(returnGroup, { partId: 'cool_return', specKey: 'cool_return', label: '红色回液汇流总管 (Return)', subLabel: '40°C–48°C 高温回液送返 CDU 换热器' });
  interactiveGroups.set('cool_return', returnGroup);

  // Center Dripless Blind-Mate QD Valve & Leak Sensor Header Assembly
  const qdGroup = new THREE.Group();
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.72), mats.brushedDarkMetal);
  basePlate.position.set(0, -0.78, 0.12);
  qdGroup.add(basePlate);
  // Prominent magnified Quick-Disconnect Valves + Pressure/Flow Gauges
  for (const side of [-1, 1]) {
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.24, 20), side < 0 ? mats.coolantBlue : mats.coolantRed);
    valve.rotation.x = Math.PI / 2;
    valve.position.set(side * 0.30, -0.68, 0.42);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 20), mats.qdSteel);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(side * 0.30, -0.68, 0.49);
    qdGroup.add(valve, collar);
  }
  // Leak detection glowing sensor rope around base perimeter
  const leakRope = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.01, 10, 40), mats.nvGreenEmissive);
  leakRope.rotation.x = Math.PI / 2;
  leakRope.position.set(0, -0.74, 0.12);
  qdGroup.add(leakRope);
  root.add(qdGroup);
  exp.add(qdGroup, new THREE.Vector3(0, -0.25, 0.35));
  tagPart(qdGroup, { partId: 'cool_qd', specKey: 'cool_qd', label: '无滴漏盲插快接头 & 漏液感应底座', subLabel: '带液热插拔自动闭锁阀门 + 底座全周漏液传感线' });
  interactiveGroups.set('cool_qd', qdGroup);

  // Center-Upper BBU / Supercapacitor Peak-Shaving Modules (65 J/GPU)
  const bbuGroup = new THREE.Group();
  const bbuFrame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.46, 0.85), mats.rackFrame);
  bbuFrame.position.set(0, 0.18, 0.22);
  bbuGroup.add(bbuFrame);

  for (let m = 0; m < 6; m++) {
    const mx = -0.40 + m * 0.16;
    const capBank = new THREE.Group();
    capBank.position.set(mx, 0.18, 0.26);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.38, 0.78), mats.brushedDarkMetal);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.02), mats.purpleAccent);
    strip.position.set(0, 0.12, 0.40);
    // Visible supercapacitor cylinders inside
    for (let c = 0; c < 3; c++) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.28, 14), mats.nvGold);
      cyl.position.set(0, 0, -0.22 + c * 0.22);
      capBank.add(cyl);
    }
    capBank.add(housing, strip);
    bbuGroup.add(capBank);
    exp.add(capBank, new THREE.Vector3((m - 2.5) * 0.05, 0.05, 0.36 + (m % 2) * 0.18));
  }
  root.add(bbuGroup);
  exp.add(bbuFrame, new THREE.Vector3(0, 0.14, 0));
  tagPart(bbuGroup, { partId: 'cool_bbu', specKey: 'cool_bbu', label: '超级电容 / BBU 瞬态削峰储能框', subLabel: '65 J/GPU 瞬间补峰 · 降低 ~30% 电网突发负载冲击' });
  interactiveGroups.set('cool_bbu', bbuGroup);

  const calloutDefs = [
    { id: 'cool_supply', label: '蓝色进液总管 (25–32°C)', base: new THREE.Vector3(-0.62, 0.85, -0.25), offset: new THREE.Vector3(-0.38, 0.05, -0.18), specKey: 'cool_supply' },
    { id: 'cool_return', label: '红色回液总管 (40–48°C)', base: new THREE.Vector3(0.62, 0.85, -0.25), offset: new THREE.Vector3(0.38, 0.05, -0.18), specKey: 'cool_return' },
    { id: 'cool_bbu', label: 'BBU / 超级电容储能模组', base: new THREE.Vector3(0, 0.45, 0.55), offset: new THREE.Vector3(0, 0.14, 0.42), specKey: 'cool_bbu' },
    { id: 'cool_qd', label: '盲插无滴漏快接头 & 漏液检测', base: new THREE.Vector3(0, -0.62, 0.52), offset: new THREE.Vector3(0, -0.25, 0.35), specKey: 'cool_qd' }
  ];
  const callouts = calloutDefs.map((c) => ({ ...c, pos: c.base.clone() }));

  return {
    root,
    interactiveGroups,
    callouts,
    defaultExplode: 0.68,
    setExplode(a) {
      exp.apply(a);
      callouts.forEach((c, i) => c.pos.copy(calloutDefs[i].base).addScaledVector(calloutDefs[i].offset, a));
    },
    setXRay(en) {
      bbuFrame.material = en ? mats.rackFrameXray : mats.rackFrame;
    },
    update: () => {},
    defaultCamera: { pos: new THREE.Vector3(2.15, 0.95, 2.35), target: new THREE.Vector3(0, 0.05, 0) },
    cameraPresets: {
      front: { pos: new THREE.Vector3(0, 0.25, 3.1), target: new THREE.Vector3(0, 0.05, 0) },
      rear: { pos: new THREE.Vector3(0, 0.35, -3.1), target: new THREE.Vector3(0, 0.05, 0) },
      iso: { pos: new THREE.Vector3(2.15, 0.95, 2.35), target: new THREE.Vector3(0, 0.05, 0) },
      side: { pos: new THREE.Vector3(-2.9, 0.3, 0.2), target: new THREE.Vector3(0, 0.05, 0) },
      top: { pos: new THREE.Vector3(0, 3.2, 0.6), target: new THREE.Vector3(0, 0, 0) }
    }
  };
}
