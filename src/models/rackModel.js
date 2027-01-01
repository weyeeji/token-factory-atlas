import * as THREE from 'three';

// Builds the full 48U NVIDIA GB300 NVL72 Liquid-Cooled Rack (real physical proportions: 2.495m H x 0.600m W x 1.068m D)
// Authentic elevation:
//   U47-U48: 2x SN2201 ToR Management Switches
//   U43-U46: 4x Upper 33kW Power Shelves
//   U33-U42: 10x Upper 1U GB300 Compute Trays (Bianca)
//   U24-U32: 9x Central 1U NVLink 5 Switch Trays
//   U16-U23: 8x Lower 1U GB300 Compute Trays (Bianca)
//   U12-U15: 4x Lower 33kW Power Shelves
//   U08-U11: BBU / Supercapacitor Peak-Shaving Shelf
//   U01-U07: Liquid Cooling Base Header / CDU Interface & Leak Detection Basin
// Rear:
//   - Modular NVLink 5 Passive Copper Cable Cartridges (5,184 twinax copper cables)
//   - Center 1400A 50V DC Vertical Copper Busbar
//   - Blue Cold Supply Manifold (Rear Left) & Red Hot Return Manifold (Rear Right) with 27+ QD valves

const RACK_W = 0.60;
const RACK_H = 2.495;
const RACK_D = 1.068;
const U_H = 0.04445;
const BASE_Y = 0.14; // Bottom plinth height

function uToY(uIndex) {
  // uIndex 1..48 (bottom to top), returns center Y of that U slot
  return BASE_Y + (uIndex - 0.5) * U_H;
}

function tagInteractive(obj, meta) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.userData = { ...child.userData, ...meta };
    }
  });
  obj.userData = { ...obj.userData, ...meta };
}

function registerExplodable(list, group, offset) {
  list.push({
    object: group,
    basePos: group.position.clone(),
    explodeOffset: offset.clone()
  });
}

export function buildRackModel(mats) {
  const root = new THREE.Group();
  root.name = 'GB300_NVL72_Rack';

  const explodables = [];
  const xrayTargets = [];
  const interactiveGroups = new Map();

  // ---------------------------------------------------------------------------
  // 1. 48U MGX Structural Frame, Casters, Header Badge & Side Panels
  // ---------------------------------------------------------------------------
  const frameGroup = new THREE.Group();
  root.add(frameGroup);

  // Heavy base plinth + 4 leveling feet/casters
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(RACK_W, 0.11, RACK_D), mats.rackFrame);
  plinth.position.set(0, 0.075, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  frameGroup.add(plinth);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.04, 16), mats.chassisSteel);
      foot.position.set(sx * (RACK_W / 2 - 0.06), 0.02, sz * (RACK_D / 2 - 0.08));
      frameGroup.add(foot);
    }
  }

  // Top roof cap + NVIDIA DGX GB300 NVL72 fascia header
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(RACK_W, 0.10, RACK_D), mats.rackFrame);
  topCap.position.set(0, RACK_H - 0.05, 0);
  topCap.castShadow = true;
  frameGroup.add(topCap);

  const headerPlate = new THREE.Mesh(new THREE.BoxGeometry(RACK_W - 0.04, 0.082, 0.018), mats.rackHeader);
  headerPlate.position.set(0, RACK_H - 0.05, RACK_D / 2 + 0.005);
  frameGroup.add(headerPlate);

  // 4 Vertical Corner Posts
  const postGeo = new THREE.BoxGeometry(0.034, RACK_H - 0.16, 0.038);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, mats.rackFrame);
      post.position.set(sx * (RACK_W / 2 - 0.017), RACK_H / 2, sz * (RACK_D / 2 - 0.019));
      post.castShadow = true;
      frameGroup.add(post);
    }
  }

  // Iconic NVIDIA DGX Gold Vertical Front Accent Trim Pillars
  const goldTrimLeft = new THREE.Group();
  const goldTrimRight = new THREE.Group();
  const trimBarGeo = new THREE.BoxGeometry(0.014, RACK_H - 0.24, 0.024);
  const trimMeshL = new THREE.Mesh(trimBarGeo, mats.nvGold);
  const trimMeshR = new THREE.Mesh(trimBarGeo, mats.nvGold);
  goldTrimLeft.add(trimMeshL);
  goldTrimRight.add(trimMeshR);

  // Add subtle glowing green vertical status strips inset inside gold pillars
  const greenStripGeo = new THREE.BoxGeometry(0.004, RACK_H - 0.34, 0.006);
  const gStripL = new THREE.Mesh(greenStripGeo, mats.nvGreenEmissive);
  gStripL.position.set(0.008, 0, 0.01);
  goldTrimLeft.add(gStripL);
  const gStripR = new THREE.Mesh(greenStripGeo, mats.nvGreenEmissive);
  gStripR.position.set(-0.008, 0, 0.01);
  goldTrimRight.add(gStripR);

  goldTrimLeft.position.set(-(RACK_W / 2 - 0.012), RACK_H / 2, RACK_D / 2 + 0.014);
  goldTrimRight.position.set(RACK_W / 2 - 0.012, RACK_H / 2, RACK_D / 2 + 0.014);
  root.add(goldTrimLeft, goldTrimRight);
  registerExplodable(explodables, goldTrimLeft, new THREE.Vector3(-0.22, 0, 0.35));
  registerExplodable(explodables, goldTrimRight, new THREE.Vector3(0.22, 0, 0.35));

  // Side Enclosure Panels (Explodable + X-Ray capable)
  const sidePanelGeo = new THREE.BoxGeometry(0.012, RACK_H - 0.20, RACK_D - 0.08);
  const leftSidePanel = new THREE.Mesh(sidePanelGeo, mats.brushedDarkMetal);
  leftSidePanel.position.set(-RACK_W / 2 - 0.006, RACK_H / 2, 0);
  leftSidePanel.castShadow = true;
  leftSidePanel.receiveShadow = true;
  root.add(leftSidePanel);
  xrayTargets.push(leftSidePanel);
  registerExplodable(explodables, leftSidePanel, new THREE.Vector3(-0.52, 0, 0));

  const rightSidePanel = new THREE.Mesh(sidePanelGeo, mats.brushedDarkMetal);
  rightSidePanel.position.set(RACK_W / 2 + 0.006, RACK_H / 2, 0);
  rightSidePanel.castShadow = true;
  rightSidePanel.receiveShadow = true;
  root.add(rightSidePanel);
  xrayTargets.push(rightSidePanel);
  registerExplodable(explodables, rightSidePanel, new THREE.Vector3(0.52, 0, 0));

  // ---------------------------------------------------------------------------
  // Helper: Build a detailed 1U GB300 Compute Tray for the Rack
  // ---------------------------------------------------------------------------
  const trayW = 0.528;
  const trayH = U_H * 0.89;
  const trayD = 0.86;
  const trayBodyGeo = new THREE.BoxGeometry(trayW, trayH, trayD);
  const bezelGeo = new THREE.BoxGeometry(trayW + 0.008, trayH, 0.018);
  const latchGeo = new THREE.BoxGeometry(0.016, trayH * 0.78, 0.022);
  const ssdBayGeo = new THREE.BoxGeometry(0.044, trayH * 0.62, 0.012);
  const osfpGeo = new THREE.BoxGeometry(0.024, trayH * 0.52, 0.012);
  const ledGeo = new THREE.BoxGeometry(0.007, 0.007, 0.006);
  const coldPlateTopGeo = new THREE.BoxGeometry(0.11, 0.004, 0.14);

  function createComputeTrayMesh(trayIndex, uSlot) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(trayBodyGeo, mats.chassisCover);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Front dark anodized bezel
    const bezel = new THREE.Mesh(bezelGeo, mats.bezelVent);
    bezel.position.set(0, 0, trayD / 2 + 0.008);
    g.add(bezel);

    // Iconic teal/cyan quick-release front latches on left & right
    const latchL = new THREE.Mesh(latchGeo, mats.tealLatch);
    latchL.position.set(-trayW / 2 + 0.012, 0, trayD / 2 + 0.018);
    const latchR = new THREE.Mesh(latchGeo, mats.tealLatch);
    latchR.position.set(trayW / 2 - 0.012, 0, trayD / 2 + 0.018);
    g.add(latchL, latchR);

    // 4x E1.S NVMe Drive Bays on Left-Center
    for (let i = 0; i < 4; i++) {
      const bay = new THREE.Mesh(ssdBayGeo, mats.brushedDarkMetal);
      bay.position.set(-0.18 + i * 0.052, 0, trayD / 2 + 0.017);
      g.add(bay);
    }

    // 4x OSFP 800G ConnectX-8 Network Cages on Right-Center
    for (let i = 0; i < 4; i++) {
      const cage = new THREE.Mesh(osfpGeo, mats.chassisSteel);
      cage.position.set(0.06 + i * 0.036, 0, trayD / 2 + 0.017);
      g.add(cage);
    }

    // Green Power LED & Blue ID LED
    const pwrLed = new THREE.Mesh(ledGeo, mats.nvGreenEmissive);
    pwrLed.position.set(0.215, 0.006, trayD / 2 + 0.019);
    const idLed = new THREE.Mesh(ledGeo, mats.ledBlue);
    idLed.position.set(0.215, -0.006, trayD / 2 + 0.019);
    g.add(pwrLed, idLed);

    // Visible internal copper cold plate accents peeking on top when exploded!
    for (const cx of [-0.13, 0.13]) {
      for (const cz of [-0.14, 0.12]) {
        const cp = new THREE.Mesh(coldPlateTopGeo, mats.copper);
        cp.position.set(cx, trayH / 2 + 0.002, cz);
        g.add(cp);
      }
    }

    // Rear blue/red blind-mate QD nozzles
    const qdBlue = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.035, 10), mats.coolantBlue);
    qdBlue.rotation.x = Math.PI / 2;
    qdBlue.position.set(-0.22, 0, -trayD / 2 - 0.016);
    const qdRed = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.035, 10), mats.coolantRed);
    qdRed.rotation.x = Math.PI / 2;
    qdRed.position.set(0.22, 0, -trayD / 2 - 0.016);
    g.add(qdBlue, qdRed);

    g.position.set(0, uToY(uSlot), 0.065);
    return g;
  }

  // ---------------------------------------------------------------------------
  // 2. Upper 10 Compute Trays (U33–U42) & Lower 8 Compute Trays (U16–U23)
  // ---------------------------------------------------------------------------
  const upperComputeGroup = new THREE.Group();
  root.add(upperComputeGroup);
  for (let i = 0; i < 10; i++) {
    const uSlot = 42 - i; // U42 down to U33
    const tray = createComputeTrayMesh(i + 1, uSlot);
    upperComputeGroup.add(tray);
    // Staggered pull-out during rack explosion so user sees inside the trays!
    const pullZ = 0.42 + (i % 2) * 0.12;
    const fanY = (4.5 - i) * 0.018 + 0.08;
    registerExplodable(explodables, tray, new THREE.Vector3(0, fanY, pullZ));
  }
  tagInteractive(upperComputeGroup, {
    partId: 'compute_upper',
    specKey: 'compute_tray',
    targetMode: 'compute',
    label: '上部 GB300 计算托盘区 (10× 1U)',
    subLabel: '40× B300 GPU + 20× Grace CPU · 双击查看 Bianca 主板爆炸图'
  });
  interactiveGroups.set('compute_upper', upperComputeGroup);

  const lowerComputeGroup = new THREE.Group();
  root.add(lowerComputeGroup);
  for (let i = 0; i < 8; i++) {
    const uSlot = 23 - i; // U23 down to U16
    const tray = createComputeTrayMesh(11 + i, uSlot);
    lowerComputeGroup.add(tray);
    const pullZ = 0.42 + (i % 2) * 0.12;
    const fanY = -(i * 0.016) - 0.08;
    registerExplodable(explodables, tray, new THREE.Vector3(0, fanY, pullZ));
  }
  tagInteractive(lowerComputeGroup, {
    partId: 'compute_lower',
    specKey: 'compute_tray',
    targetMode: 'compute',
    label: '下部 GB300 计算托盘区 (8× 1U)',
    subLabel: '32× B300 GPU + 16× Grace CPU · 双击查看 Bianca 主板爆炸图'
  });
  interactiveGroups.set('compute_lower', lowerComputeGroup);

  // ---------------------------------------------------------------------------
  // 3. Central 9 NVLink 5 Switch Trays (U24–U32)
  // ---------------------------------------------------------------------------
  const switchCoreGroup = new THREE.Group();
  root.add(switchCoreGroup);
  const swBodyGeo = new THREE.BoxGeometry(trayW, trayH, trayD * 0.94);
  const swGoldStripeGeo = new THREE.BoxGeometry(trayW - 0.05, 0.008, 0.012);

  for (let i = 0; i < 9; i++) {
    const uSlot = 32 - i; // U32 down to U24
    const sw = new THREE.Group();
    const body = new THREE.Mesh(swBodyGeo, mats.brushedDarkMetal);
    body.castShadow = true;
    sw.add(body);

    const bezel = new THREE.Mesh(bezelGeo, mats.rackFrame);
    bezel.position.set(0, 0, (trayD * 0.94) / 2 + 0.008);
    sw.add(bezel);

    // Signature gold accent stripe distinguishing the central NVSwitch core
    const stripe = new THREE.Mesh(swGoldStripeGeo, mats.nvGold);
    stripe.position.set(0, 0, (trayD * 0.94) / 2 + 0.018);
    sw.add(stripe);

    // Gold latches
    const lL = new THREE.Mesh(latchGeo, mats.nvGold);
    lL.position.set(-trayW / 2 + 0.012, 0, (trayD * 0.94) / 2 + 0.018);
    const lR = new THREE.Mesh(latchGeo, mats.nvGold);
    lR.position.set(trayW / 2 - 0.012, 0, (trayD * 0.94) / 2 + 0.018);
    sw.add(lL, lR);

    // Dual amber/green NVLink status LEDs
    const led1 = new THREE.Mesh(ledGeo, mats.ledAmber);
    led1.position.set(0.205, 0, (trayD * 0.94) / 2 + 0.02);
    const led2 = new THREE.Mesh(ledGeo, mats.nvGreenEmissive);
    led2.position.set(0.19, 0, (trayD * 0.94) / 2 + 0.02);
    sw.add(led1, led2);

    sw.position.set(0, uToY(uSlot), 0.09);
    switchCoreGroup.add(sw);
    registerExplodable(explodables, sw, new THREE.Vector3(0, (4 - i) * 0.012, 0.25));
  }
  tagInteractive(switchCoreGroup, {
    partId: 'switch_core',
    specKey: 'switch_tray',
    targetMode: 'switch',
    label: '中央 NVLink 5 交换托盘 (9× 1U)',
    subLabel: '18× 第五代 NVSwitch · 130 TB/s 双向带宽 · 双击展开爆炸图'
  });
  interactiveGroups.set('switch_core', switchCoreGroup);

  // ---------------------------------------------------------------------------
  // 4. Upper (U43–U46) & Lower (U12–U15) 33 kW Power Shelves (8 total)
  // ---------------------------------------------------------------------------
  function buildPowerShelfBlock(uStart, count, partId, label, fanDirY) {
    const group = new THREE.Group();
    root.add(group);
    const shelfGeo = new THREE.BoxGeometry(trayW, trayH, trayD * 0.90);
    const psuFrontGeo = new THREE.BoxGeometry(0.076, trayH * 0.78, 0.016);
    const handleGeo = new THREE.BoxGeometry(0.048, 0.005, 0.014);

    for (let s = 0; s < count; s++) {
      const uSlot = uStart + s;
      const shelf = new THREE.Group();
      const chassis = new THREE.Mesh(shelfGeo, mats.chassisSteel);
      chassis.castShadow = true;
      shelf.add(chassis);

      // 6x 5.5 kW Hot-swap PSU bays across front
      for (let p = 0; p < 6; p++) {
        const px = -0.21 + p * 0.084;
        const psuFace = new THREE.Mesh(psuFrontGeo, mats.brushedDarkMetal);
        psuFace.position.set(px, 0, (trayD * 0.90) / 2 + 0.006);
        shelf.add(psuFace);

        const handle = new THREE.Mesh(handleGeo, mats.ledAmber);
        handle.position.set(px, -0.007, (trayD * 0.90) / 2 + 0.016);
        shelf.add(handle);

        const pLed = new THREE.Mesh(ledGeo, mats.nvGreenEmissive);
        pLed.position.set(px + 0.025, 0.008, (trayD * 0.90) / 2 + 0.016);
        shelf.add(pLed);
      }

      shelf.position.set(0, uToY(uSlot), 0.105);
      group.add(shelf);
      registerExplodable(explodables, shelf, new THREE.Vector3(0, fanDirY * (0.14 + s * 0.015), 0.34));
    }

    tagInteractive(group, {
      partId,
      specKey: 'power_shelf',
      targetMode: 'power',
      label,
      subLabel: '4× 33kW 电源框 (24× 5.5kW 钛金 PSU) · 双击打开爆炸图'
    });
    interactiveGroups.set(partId, group);
    return group;
  }

  buildPowerShelfBlock(43, 4, 'power_upper', '上部 33kW 直流电源框 (U43–U46)', 1);
  buildPowerShelfBlock(12, 4, 'power_lower', '下部 33kW 直流电源框 (U12–U15)', -1);

  // ---------------------------------------------------------------------------
  // 5. Top-of-Rack Management Switches (U47–U48: 2× SN2201)
  // ---------------------------------------------------------------------------
  const torGroup = new THREE.Group();
  root.add(torGroup);
  for (let i = 0; i < 2; i++) {
    const sw = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(trayW, trayH, 0.56), mats.brushedDarkMetal);
    sw.add(box);
    // RJ-45 / QSFP port bank visual
    const portBank = new THREE.Mesh(new THREE.BoxGeometry(0.38, trayH * 0.62, 0.014), mats.darkPlastic);
    portBank.position.set(-0.04, 0, 0.285);
    sw.add(portBank);
    const led = new THREE.Mesh(ledGeo, mats.ledBlue);
    led.position.set(0.21, 0, 0.288);
    sw.add(led);
    sw.position.set(0, uToY(47 + i), 0.24);
    torGroup.add(sw);
    registerExplodable(explodables, sw, new THREE.Vector3(0, 0.24 + i * 0.03, 0.24));
  }
  tagInteractive(torGroup, {
    partId: 'tor_mgmt',
    specKey: 'tor_mgmt',
    targetMode: 'rack',
    label: '2× NVIDIA SN2201 带外管理交换机 (U47–U48)',
    subLabel: '全机柜 BMC 遥测、电源与液冷监控管理'
  });
  interactiveGroups.set('tor_mgmt', torGroup);

  // ---------------------------------------------------------------------------
  // 6. BBU / Supercapacitor Peak-Shaving Shelf (U08–U11)
  // ---------------------------------------------------------------------------
  const bbuGroup = new THREE.Group();
  root.add(bbuGroup);
  const bbuH = 4 * U_H * 0.94;
  const bbuBox = new THREE.Mesh(new THREE.BoxGeometry(trayW, bbuH, trayD * 0.88), mats.rackFrame);
  bbuBox.position.set(0, uToY(9.5), 0.11);
  bbuGroup.add(bbuBox);

  // 6 vertical capacitor cartridge doors with purple/gold indicator accent
  for (let c = 0; c < 6; c++) {
    const cx = -0.21 + c * 0.084;
    const mod = new THREE.Mesh(new THREE.BoxGeometry(0.074, bbuH * 0.84, 0.018), mats.brushedDarkMetal);
    mod.position.set(cx, uToY(9.5), 0.11 + (trayD * 0.88) / 2 + 0.008);
    bbuGroup.add(mod);

    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.008, 0.02), mats.purpleAccent);
    accent.position.set(cx, uToY(9.5) + 0.05, 0.11 + (trayD * 0.88) / 2 + 0.012);
    bbuGroup.add(accent);
  }
  registerExplodable(explodables, bbuGroup, new THREE.Vector3(0, -0.18, 0.36));
  tagInteractive(bbuGroup, {
    partId: 'bbu_shelf',
    specKey: 'bbu_shelf',
    targetMode: 'cooling',
    label: 'BBU / 超级电容储能框 (U08–U11)',
    subLabel: '65 J/GPU AI 瞬态电流削峰 · 双击查看内部模块'
  });
  interactiveGroups.set('bbu_shelf', bbuGroup);

  // ---------------------------------------------------------------------------
  // 7. Rear Center 1400A 50V DC Vertical Copper Busbar
  // ---------------------------------------------------------------------------
  const busbarGroup = new THREE.Group();
  root.add(busbarGroup);
  const busbarH = 42 * U_H;
  const busbarMain = new THREE.Mesh(new THREE.BoxGeometry(0.048, busbarH, 0.018), mats.busbarSilverCopper);
  busbarMain.position.set(0, BASE_Y + 25 * U_H, -0.39);
  busbarGroup.add(busbarMain);

  // Insulated spine rails flanking the copper busbar
  for (const sx of [-0.032, 0.032]) {
    const ins = new THREE.Mesh(new THREE.BoxGeometry(0.012, busbarH, 0.024), mats.darkPlastic);
    ins.position.set(sx, BASE_Y + 25 * U_H, -0.39);
    busbarGroup.add(ins);
  }
  registerExplodable(explodables, busbarGroup, new THREE.Vector3(0, 0, -0.34));
  tagInteractive(busbarGroup, {
    partId: 'dc_busbar',
    specKey: 'dc_busbar',
    targetMode: 'power',
    label: '50V DC 上下分区直流铜母排 (各 1400A · 合共 2,800A)',
    subLabel: '上 4 框 + 下 4 框双区 50V DC 盲插干线 (支撑 142 kW)'
  });
  interactiveGroups.set('dc_busbar', busbarGroup);

  // ---------------------------------------------------------------------------
  // 8. Rear Iconic NVLink 5 Passive Copper Cable Cartridges (5,184 Twinax Cables!)
  // ---------------------------------------------------------------------------
  const spineGroup = new THREE.Group();
  root.add(spineGroup);

  // Upper + Lower + Center cartridge frames covering U16..U42
  const spineCenterY = uToY(29);
  const spineH = 27 * U_H + 0.04;
  const spineZ = -0.465;

  // Precision aluminum left/right cartridge shrouds flanking center busbar
  for (const side of [-1, 1]) {
    const shroudX = side * 0.145;
    const frameBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, spineH, 0.022), mats.brushedDarkMetal);
    frameBack.position.set(shroudX, spineCenterY, spineZ - 0.03);
    spineGroup.add(frameBack);

    // Side structural rails of cartridge
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.016, spineH, 0.08), mats.chassisSteel);
    rail.position.set(shroudX + side * 0.088, spineCenterY, spineZ);
    spineGroup.add(rail);

    // Dense curved copper twinax cable bundles weaving from compute trays (U33-U42 & U16-U23) into central switch core (U24-U32)!
    for (let b = 0; b < 14; b++) {
      const startU = b < 7 ? (33 + b * 1.4) : (16 + (b - 7) * 1.1);
      const endU = 24 + (b % 9);
      const y1 = uToY(startU);
      const y2 = uToY(endU);
      const xOffset = shroudX + ((b % 5) - 2) * 0.028;
      const arcOutZ = spineZ - 0.02 - (b % 4) * 0.015;

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xOffset, y1, spineZ + 0.035),
        new THREE.Vector3(xOffset + side * 0.012, (y1 * 0.7 + y2 * 0.3), arcOutZ),
        new THREE.Vector3(xOffset + side * 0.015, (y1 * 0.3 + y2 * 0.7), arcOutZ),
        new THREE.Vector3(xOffset, y2, spineZ + 0.035)
      ]);
      const tubeGeo = new THREE.TubeGeometry(curve, 18, 0.0058, 6, false);
      const cableMesh = new THREE.Mesh(tubeGeo, b % 3 === 0 ? mats.copper : mats.copperWire);
      spineGroup.add(cableMesh);
    }

    // Blind-mate high-density connector blocks facing inward (+Z)
    for (let u = 16; u <= 42; u += 2) {
      const conn = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.024), mats.nvGold);
      conn.position.set(shroudX, uToY(u), spineZ + 0.04);
      spineGroup.add(conn);
    }
  }

  registerExplodable(explodables, spineGroup, new THREE.Vector3(0, 0, -0.68));
  tagInteractive(spineGroup, {
    partId: 'nvlink_spine',
    specKey: 'nvlink_spine',
    targetMode: 'cartridge',
    label: 'NVLink 5 铜缆背板盒 (5,184 根无源铜缆)',
    subLabel: '全机柜 130 TB/s 无光模块铜缆互联脊柱 · 双击展开爆炸图'
  });
  interactiveGroups.set('nvlink_spine', spineGroup);

  // ---------------------------------------------------------------------------
  // 9. Vertical Blue Supply & Red Return Liquid Cooling Manifolds + Base Header (U01-U07)
  // ---------------------------------------------------------------------------
  const coolingGroup = new THREE.Group();
  root.add(coolingGroup);

  const manifoldLeftGroup = new THREE.Group();
  const manifoldRightGroup = new THREE.Group();
  const baseCduGroup = new THREE.Group();
  coolingGroup.add(manifoldLeftGroup, manifoldRightGroup, baseCduGroup);

  const manifoldH = 44 * U_H;
  const manifoldY = BASE_Y + 22 * U_H;

  // Blue Cold Supply Vertical Pipe (Rear Left)
  const bluePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, manifoldH, 18), mats.coolantBlue);
  bluePipe.position.set(-0.265, manifoldY, -0.455);
  manifoldLeftGroup.add(bluePipe);

  // Red Hot Return Vertical Pipe (Rear Right)
  const redPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, manifoldH, 18), mats.coolantRed);
  redPipe.position.set(0.265, manifoldY, -0.455);
  manifoldRightGroup.add(redPipe);

  // 27 pairs of Quick-Disconnect (QD) dripless ports along U16..U42
  const qdGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.048, 10);
  qdGeo.rotateX(Math.PI / 2);
  for (let u = 16; u <= 42; u++) {
    const y = uToY(u);
    const qL = new THREE.Mesh(qdGeo, mats.qdSteel);
    qL.position.set(-0.24, y, -0.43);
    manifoldLeftGroup.add(qL);

    const qR = new THREE.Mesh(qdGeo, mats.qdSteel);
    qR.position.set(0.24, y, -0.43);
    manifoldRightGroup.add(qR);
  }

  // Bottom U01-U07 Base Cooling Interface / Leak Detection Header Basin
  const baseHeaderH = 6.5 * U_H;
  const cduBox = new THREE.Mesh(new THREE.BoxGeometry(trayW, baseHeaderH, trayD * 0.92), mats.brushedDarkMetal);
  cduBox.position.set(0, uToY(4), 0.08);
  baseCduGroup.add(cduBox);

  // Prominent Front Blue/Red Primary Facility CDU Coupling Ports at Rack Base
  const mainBluePort = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 18), mats.coolantBlue);
  mainBluePort.rotation.x = Math.PI / 2;
  mainBluePort.position.set(-0.14, uToY(4), 0.50);
  const mainRedPort = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 18), mats.coolantRed);
  mainRedPort.rotation.x = Math.PI / 2;
  mainRedPort.position.set(0.14, uToY(4), 0.50);
  baseCduGroup.add(mainBluePort, mainRedPort);

  // Base pressure gauge / LCD status display
  const lcdScreen = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 0.015), mats.ledBlue);
  lcdScreen.position.set(0, uToY(4), 0.485);
  baseCduGroup.add(lcdScreen);

  registerExplodable(explodables, manifoldLeftGroup, new THREE.Vector3(-0.38, 0, -0.22));
  registerExplodable(explodables, manifoldRightGroup, new THREE.Vector3(0.38, 0, -0.22));
  registerExplodable(explodables, baseCduGroup, new THREE.Vector3(0, -0.14, 0.30));

  tagInteractive(coolingGroup, {
    partId: 'cooling_manifold',
    specKey: 'cooling_manifold',
    targetMode: 'cooling',
    label: '红蓝液冷分水器 & CDU 底座接口',
    subLabel: '蓝色供液 / 红色回液 · 27 对无滴漏盲插快接头 · 双击展开'
  });
  interactiveGroups.set('cooling_manifold', coolingGroup);

  // ---------------------------------------------------------------------------
  // 10. Animated Flow Particles (Coolant Flow & NVLink 5 Data Pulses)
  // ---------------------------------------------------------------------------
  const coolantParticlesGroup = new THREE.Group();
  root.add(coolantParticlesGroup);
  const dropGeo = new THREE.SphereGeometry(0.011, 8, 8);
  const blueDropMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const redDropMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
  const coolantDrops = [];

  for (let i = 0; i < 18; i++) {
    const t = i / 18;
    const bDrop = new THREE.Mesh(dropGeo, blueDropMat);
    coolantParticlesGroup.add(bDrop);
    coolantDrops.push({ mesh: bDrop, t, dir: 1, x: -0.265, z: -0.455 });

    const rDrop = new THREE.Mesh(dropGeo, redDropMat);
    coolantParticlesGroup.add(rDrop);
    coolantDrops.push({ mesh: rDrop, t, dir: -1, x: 0.265, z: -0.455 });
  }

  const nvlinkParticlesGroup = new THREE.Group();
  root.add(nvlinkParticlesGroup);
  const pulseGeo = new THREE.SphereGeometry(0.009, 8, 8);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xa3ff00 });
  const nvPulses = [];
  for (let i = 0; i < 20; i++) {
    const mesh = new THREE.Mesh(pulseGeo, pulseMat);
    nvlinkParticlesGroup.add(mesh);
    nvPulses.push({
      mesh,
      t: Math.random(),
      speed: 0.45 + Math.random() * 0.35,
      side: i % 2 === 0 ? -1 : 1,
      upper: i < 10,
      laneOffset: ((i % 5) - 2) * 0.028
    });
  }

  // 3D Callout Anchor Definitions for Full Rack Mode
  const callouts = [
    { id: 'tor_mgmt', label: 'SN2201 管理交换机 (U47–U48)', pos: new THREE.Vector3(0.32, uToY(47.5), 0.35), specKey: 'tor_mgmt' },
    { id: 'power_upper', label: '33kW 电源框 ×4 (U43–U46)', pos: new THREE.Vector3(-0.32, uToY(44.5), 0.45), specKey: 'power_shelf' },
    { id: 'compute_upper', label: 'GB300 计算托盘 ×10 (点击拆主板)', pos: new THREE.Vector3(0.33, uToY(37.5), 0.48), specKey: 'compute_tray', mode: 'compute' },
    { id: 'switch_core', label: '中央 NVLink 5 交换托盘 ×9', pos: new THREE.Vector3(-0.33, uToY(28), 0.48), specKey: 'switch_tray', mode: 'switch' },
    { id: 'compute_lower', label: 'GB300 计算托盘 ×8 (U16–U23)', pos: new THREE.Vector3(0.33, uToY(19.5), 0.48), specKey: 'compute_tray', mode: 'compute' },
    { id: 'nvlink_spine', label: 'NVLink 5 铜缆背板盒 (5,184 根)', pos: new THREE.Vector3(0, uToY(28), -0.58), specKey: 'nvlink_spine', mode: 'cartridge' },
    { id: 'cooling_manifold', label: '红蓝液冷分水器 (DLC 90%)', pos: new THREE.Vector3(-0.35, uToY(12), -0.46), specKey: 'cooling_manifold', mode: 'cooling' },
    { id: 'bbu_shelf', label: 'BBU / 超级电容削峰框 (U08–U11)', pos: new THREE.Vector3(0.32, uToY(9.5), 0.45), specKey: 'bbu_shelf', mode: 'cooling' }
  ];

  let currentExplode = 0;

  function setExplode(amount) {
    currentExplode = amount;
    for (const item of explodables) {
      item.object.position.copy(item.basePos).addScaledVector(item.explodeOffset, amount);
    }
  }

  function setXRay(enabled) {
    for (const mesh of xrayTargets) {
      mesh.material = enabled ? mats.rackFrameXray : mats.brushedDarkMetal;
    }
  }

  function update(dt, showCoolant, showNvlink) {
    coolantParticlesGroup.visible = showCoolant;
    nvlinkParticlesGroup.visible = showNvlink;

    if (showCoolant) {
      const yMin = BASE_Y + 2 * U_H;
      const yMax = BASE_Y + 44 * U_H;
      for (const d of coolantDrops) {
        d.t = (d.t + dt * 0.28 * d.dir + 1) % 1;
        const xOff = (d.x < 0 ? -0.38 : 0.38) * currentExplode;
        const zOff = -0.22 * currentExplode;
        d.mesh.position.set(d.x + xOff, yMin + d.t * (yMax - yMin), d.z + zOff);
      }
    }

    if (showNvlink) {
      const zBase = -0.515 - 0.68 * currentExplode;
      for (const p of nvPulses) {
        p.t = (p.t + dt * p.speed) % 1;
        const yFrom = p.upper ? uToY(42) : uToY(16);
        const yTo = uToY(28);
        const y = THREE.MathUtils.lerp(yFrom, yTo, p.t);
        const bulge = Math.sin(p.t * Math.PI) * 0.04;
        p.mesh.position.set(p.side * 0.145 + p.laneOffset, y, zBase - bulge);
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
    defaultCamera: { pos: new THREE.Vector3(2.85, 1.68, 3.05), target: new THREE.Vector3(0, 1.24, 0) },
    cameraPresets: {
      front: { pos: new THREE.Vector3(0, 1.26, 3.85), target: new THREE.Vector3(0, 1.24, 0) },
      rear: { pos: new THREE.Vector3(0.55, 1.38, -3.75), target: new THREE.Vector3(0, 1.24, -0.15) },
      iso: { pos: new THREE.Vector3(2.85, 1.68, 3.05), target: new THREE.Vector3(0, 1.24, 0) },
      side: { pos: new THREE.Vector3(-3.55, 1.32, 0.25), target: new THREE.Vector3(0, 1.24, 0) },
      top: { pos: new THREE.Vector3(0.1, 4.45, 1.65), target: new THREE.Vector3(0, 1.15, 0) }
    }
  };
}
