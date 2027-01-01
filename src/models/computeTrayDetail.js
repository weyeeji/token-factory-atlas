import * as THREE from 'three';

// Ultra-Detailed Exploded Model of the NVIDIA GB300 1U Compute Tray & Dual Bianca Motherboards!
// Scaled up ~2.6x in Studio Workbench space so every chip, HBM3e stack, NV-HBI bridge,
// Grace CPU, LPDDR5X bank, VRM choke, micro-channel copper cold plate, ConnectX-8 SuperNIC,
// BlueField-3 DPU, 8x E1.S NVMe SSDs, and rear blind-mate NVLink 5 connector is crystal clear.

function tagPart(group, meta) {
  group.traverse((c) => {
    if (c.isMesh) {
      c.userData = { ...c.userData, ...meta };
    }
  });
  group.userData = { ...group.userData, ...meta };
}

export function buildComputeTrayDetail(mats) {
  const root = new THREE.Group();
  root.name = 'GB300_ComputeTray_Detail';

  const explodables = [];
  const interactiveGroups = new Map();

  function addExplode(obj, offset) {
    explodables.push({
      object: obj,
      basePos: obj.position.clone(),
      explodeOffset: offset.clone()
    });
  }

  // Tray Studio Dimensions: W = 1.45, D = 2.15, 1U Height = 0.13
  const W = 1.45;
  const D = 2.15;

  // ===========================================================================
  // LAYER 5 (BOTTOM): CNC 1U Sheet-Metal Chassis Base + Front Latches
  // ===========================================================================
  const baseGroup = new THREE.Group();
  root.add(baseGroup);

  const floorPlate = new THREE.Mesh(new THREE.BoxGeometry(W, 0.016, D), mats.chassisSteel);
  floorPlate.position.set(0, -0.05, 0);
  floorPlate.receiveShadow = true;
  baseGroup.add(floorPlate);

  // Left & Right 1U Side Rails
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.11, D), mats.chassisSteel);
    rail.position.set(sx * (W / 2 - 0.011), 0, 0);
    baseGroup.add(rail);

    // Front Teal Quick-Release Locking Lever
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.095, 0.055), mats.tealLatch);
    lever.position.set(sx * (W / 2 - 0.015), 0, D / 2 + 0.025);
    baseGroup.add(lever);
  }
  addExplode(baseGroup, new THREE.Vector3(0, -0.42, 0));

  // ===========================================================================
  // LAYER 4 (CORE): Dual Bianca HDI Motherboards + 4× B300 GPUs + 2× Grace CPUs
  // ===========================================================================
  const pcbGroup = new THREE.Group();
  root.add(pcbGroup);

  // Two symmetric Bianca Motherboards (Left Bianca Board & Right Bianca Board)
  for (const side of [-1, 1]) {
    const bx = side * 0.345;
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.018, 1.42), mats.pcbBianca);
    pcb.position.set(bx, -0.018, -0.06);
    pcb.castShadow = true;
    pcb.receiveShadow = true;
    pcbGroup.add(pcb);

    // Multi-phase VRM Inductor Chokes & Solid Capacitors flanking each Bianca board
    const chokeGeo = new THREE.BoxGeometry(0.028, 0.02, 0.028);
    const capGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.022, 10);
    for (let v = 0; v < 12; v++) {
      const vz = -0.62 + v * 0.105;
      const choke = new THREE.Mesh(chokeGeo, mats.brushedDarkMetal);
      choke.position.set(bx + side * 0.285, 0.001, vz);
      pcbGroup.add(choke);

      const cap = new THREE.Mesh(capGeo, mats.nvGold);
      cap.position.set(bx + side * 0.248, 0.002, vz);
      pcbGroup.add(cap);
    }

    // M.2 NVMe OS SSD & BMC AST2600 Chip on center bridge
    const bmc = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.012, 0.065), mats.darkPlastic);
    bmc.position.set(bx - side * 0.22, -0.003, 0.56);
    pcbGroup.add(bmc);
  }

  // Central Interconnect Mid-Bridge PCB linking Left & Right Bianca boards
  const bridgePcb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.014, 1.15), mats.pcbBianca);
  bridgePcb.position.set(0, -0.02, -0.08);
  pcbGroup.add(bridgePcb);

  addExplode(pcbGroup, new THREE.Vector3(0, -0.14, 0));
  tagPart(pcbGroup, {
    partId: 'part_bianca_pcb',
    specKey: 'part_bianca_pcb',
    label: '双 Bianca 高密度 24 层 HDI 主板',
    subLabel: 'Megtron 8 超低损耗基材 · PCIe Gen6 & NVLink-C2C 走线'
  });
  interactiveGroups.set('part_bianca_pcb', pcbGroup);

  // ---------------------------------------------------------------------------
  // 4× NVIDIA Blackwell Ultra (B300) Dual-Die GPUs + 8× HBM3e Stacks each!
  // ---------------------------------------------------------------------------
  const b300Group = new THREE.Group();
  root.add(b300Group);

  const b300Coords = [
    [-0.345, -0.46],
    [-0.345, -0.04],
    [0.345, -0.46],
    [0.345, -0.04]
  ];

  const substrateGeo = new THREE.BoxGeometry(0.28, 0.014, 0.28);
  const dieGeo = new THREE.BoxGeometry(0.112, 0.012, 0.145);
  const bridgeSiliconGeo = new THREE.BoxGeometry(0.012, 0.01, 0.13);
  const hbmGeo = new THREE.BoxGeometry(0.032, 0.013, 0.038);
  const smdCapGeo = new THREE.BoxGeometry(0.008, 0.005, 0.014);

  for (const [gx, gz] of b300Coords) {
    const gpu = new THREE.Group();
    gpu.position.set(gx, 0.001, gz);

    // Organic CoWoS-L BGA Interposer Substrate
    const sub = new THREE.Mesh(substrateGeo, mats.b300Substrate);
    sub.castShadow = true;
    gpu.add(sub);

    // Metal Stiffener Retention Ring around package perimeter
    const ringMat = mats.chassisSteel;
    for (const s of [-1, 1]) {
      const barH = new THREE.Mesh(new THREE.BoxGeometry(0.282, 0.017, 0.014), ringMat);
      barH.position.set(0, 0.004, s * 0.134);
      gpu.add(barH);
      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.017, 0.255), ringMat);
      barV.position.set(s * 0.134, 0.004, 0);
      gpu.add(barV);
    }

    // Iconic Dual Reticle-Sized B300 Silicon Dies + 10 TB/s NV-HBI Bridge
    const dieL = new THREE.Mesh(dieGeo, mats.b300Die);
    dieL.position.set(-0.06, 0.012, 0);
    const dieR = new THREE.Mesh(dieGeo, mats.b300Die);
    dieR.position.set(0.06, 0.012, 0);
    const nvHbi = new THREE.Mesh(bridgeSiliconGeo, mats.nvGold);
    nvHbi.position.set(0, 0.011, 0);
    gpu.add(dieL, dieR, nvHbi);

    // 8× 12-Hi HBM3e Memory Stacks (4 on Top edge, 4 on Bottom edge = 288 GB per GPU!)
    for (const rowSign of [-1, 1]) {
      for (let h = 0; h < 4; h++) {
        const hx = -0.084 + h * 0.056;
        const hbm = new THREE.Mesh(hbmGeo, mats.hbmStack);
        hbm.position.set(hx, 0.012, rowSign * 0.098);
        gpu.add(hbm);
      }
    }

    // Gold Decoupling MLCC Capacitors on substrate corners
    for (const cx of [-0.115, 0.115]) {
      for (let k = -2; k <= 2; k++) {
        const mlcc = new THREE.Mesh(smdCapGeo, mats.nvGold);
        mlcc.position.set(cx, 0.009, k * 0.026);
        gpu.add(mlcc);
      }
    }

    b300Group.add(gpu);
  }

  addExplode(b300Group, new THREE.Vector3(0, 0.08, 0));
  tagPart(b300Group, {
    partId: 'part_b300',
    specKey: 'part_b300',
    label: '4× NVIDIA Blackwell Ultra (B300) GPU',
    subLabel: '双光罩封装硅片 + 8× HBM3e (288GB/GPU) · 10 TB/s NV-HBI'
  });
  interactiveGroups.set('part_b300', b300Group);

  // ---------------------------------------------------------------------------
  // 2× NVIDIA Grace CPUs (72-Core Arm Neoverse V2) + Surrounding LPDDR5X
  // ---------------------------------------------------------------------------
  const graceGroup = new THREE.Group();
  root.add(graceGroup);

  const graceIhsGeo = new THREE.BoxGeometry(0.21, 0.018, 0.21);
  const lpddrGeo = new THREE.BoxGeometry(0.042, 0.011, 0.032);

  for (const side of [-1, 1]) {
    const cx = side * 0.345;
    const cz = 0.36;
    const cpuSub = new THREE.Group();
    cpuSub.position.set(cx, 0.002, cz);

    // CPU Substrate
    const sub = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.26), mats.b300Substrate);
    cpuSub.add(sub);

    // Laser-etched Nickel Grace IHS
    const ihs = new THREE.Mesh(graceIhsGeo, mats.graceIHS);
    ihs.position.set(0, 0.013, 0);
    ihs.castShadow = true;
    cpuSub.add(ihs);

    // High-density soldered LPDDR5X ECC Memory Chips surrounding Grace CPU
    for (let m = 0; m < 4; m++) {
      const mx = -0.09 + m * 0.06;
      const ramTop = new THREE.Mesh(lpddrGeo, mats.darkPlastic);
      ramTop.position.set(mx, 0.006, -0.155);
      const ramBot = new THREE.Mesh(lpddrGeo, mats.darkPlastic);
      ramBot.position.set(mx, 0.006, 0.155);
      cpuSub.add(ramTop, ramBot);
    }

    graceGroup.add(cpuSub);
  }

  addExplode(graceGroup, new THREE.Vector3(0, 0.08, 0.06));
  tagPart(graceGroup, {
    partId: 'part_grace',
    specKey: 'part_grace',
    label: '2× NVIDIA Grace CPU (144 Arm 核)',
    subLabel: 'LPDDR5X ECC 内存阵列 · 900 GB/s NVLink-C2C 直连 B300'
  });
  interactiveGroups.set('part_grace', graceGroup);

  // ===========================================================================
  // LAYER 3: Direct-to-Chip Copper Cold Plates & Internal Blue/Red Coolant Loops
  // ===========================================================================
  const coldPlateGroup = new THREE.Group();
  root.add(coldPlateGroup);

  const gpuCpGeo = new THREE.BoxGeometry(0.285, 0.026, 0.285);
  const cpuCpGeo = new THREE.BoxGeometry(0.23, 0.024, 0.23);
  const fittingGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.028, 12);

  // 4x B300 Copper Micro-Channel Cold Plates
  for (const [gx, gz] of b300Coords) {
    const cp = new THREE.Mesh(gpuCpGeo, mats.copper);
    cp.position.set(gx, 0.042, gz);
    cp.castShadow = true;
    coldPlateGroup.add(cp);

    // 4 Spring-loaded Mounting Screws
    for (const sx of [-0.125, 0.125]) {
      for (const sz of [-0.125, 0.125]) {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.032, 8), mats.qdSteel);
        screw.position.set(gx + sx, 0.044, gz + sz);
        coldPlateGroup.add(screw);
      }
    }
    // Inlet & Outlet Brass/Steel Barbs
    const f1 = new THREE.Mesh(fittingGeo, mats.qdSteel);
    f1.position.set(gx - 0.08, 0.06, gz - 0.09);
    const f2 = new THREE.Mesh(fittingGeo, mats.qdSteel);
    f2.position.set(gx + 0.08, 0.06, gz + 0.09);
    coldPlateGroup.add(f1, f2);
  }

  // 2x Grace CPU Copper Cold Plates
  for (const side of [-1, 1]) {
    const cx = side * 0.345;
    const cz = 0.36;
    const cp = new THREE.Mesh(cpuCpGeo, mats.copper);
    cp.position.set(cx, 0.042, cz);
    cp.castShadow = true;
    coldPlateGroup.add(cp);
  }

  // Internal Blue Supply & Red Return Liquid Cooling Tubes routing to Rear Blind-Mate QDs
  for (const side of [-1, 1]) {
    const baseX = side * 0.56;
    // Blue Supply Tube (Left-side of each Bianca board)
    const blueCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(baseX, 0.048, -D / 2 - 0.05),
      new THREE.Vector3(baseX, 0.064, -0.46),
      new THREE.Vector3(side * 0.42, 0.064, -0.04),
      new THREE.Vector3(side * 0.42, 0.064, 0.36)
    ]);
    const blueTube = new THREE.Mesh(new THREE.TubeGeometry(blueCurve, 24, 0.012, 10, false), mats.coolantBlue);
    coldPlateGroup.add(blueTube);

    // Red Return Tube (Center-side returning to Rear)
    const redCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.25, 0.064, 0.36),
      new THREE.Vector3(side * 0.25, 0.064, -0.04),
      new THREE.Vector3(side * 0.25, 0.064, -0.46),
      new THREE.Vector3(side * 0.20, 0.048, -D / 2 - 0.05)
    ]);
    const redTube = new THREE.Mesh(new THREE.TubeGeometry(redCurve, 24, 0.012, 10, false), mats.coolantRed);
    coldPlateGroup.add(redTube);

    // Rear Dripless Blind-Mate QD Valves
    const qdIn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 14), mats.coolantBlue);
    qdIn.rotation.x = Math.PI / 2;
    qdIn.position.set(baseX, 0.048, -D / 2 - 0.06);
    const qdOut = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 14), mats.coolantRed);
    qdOut.rotation.x = Math.PI / 2;
    qdOut.position.set(side * 0.20, 0.048, -D / 2 - 0.06);
    coldPlateGroup.add(qdIn, qdOut);
  }

  addExplode(coldPlateGroup, new THREE.Vector3(0, 0.36, 0));
  tagPart(coldPlateGroup, {
    partId: 'part_coldplate',
    specKey: 'part_coldplate',
    label: '6× 微通道纯铜液冷板 & 蓝/红液冷管路',
    subLabel: '直触 4× B300 + 2× Grace · 尾部无滴漏盲插 QD 快接头'
  });
  interactiveGroups.set('part_coldplate', coldPlateGroup);

  // ===========================================================================
  // LAYER 3B (FRONT): 4× ConnectX-8 800G SuperNIC Mezzanine Cards
  // ===========================================================================
  const cx8Group = new THREE.Group();
  root.add(cx8Group);

  for (let i = 0; i < 4; i++) {
    const nx = -0.48 + i * 0.32;
    const card = new THREE.Group();
    card.position.set(nx, 0.015, 0.78);

    const cPcb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.28), mats.pcbSwitch);
    card.add(cPcb);

    // ConnectX-8 ASIC + Copper Finned Heatsink
    const sink = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.11), mats.copper);
    sink.position.set(0, 0.02, -0.02);
    card.add(sink);

    // Front 800G OSFP Optical Transceiver Cage protruding to Front Panel
    const osfp = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.036, 0.14), mats.chassisSteel);
    osfp.position.set(0, 0.02, 0.16);
    card.add(osfp);

    const pullTab = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.008, 0.03), mats.nvGreenEmissive);
    pullTab.position.set(0, 0.02, 0.24);
    card.add(pullTab);

    cx8Group.add(card);
  }

  addExplode(cx8Group, new THREE.Vector3(0, 0.18, 0.38));
  tagPart(cx8Group, {
    partId: 'part_cx8',
    specKey: 'part_cx8',
    label: '4× ConnectX-8 800Gb/s SuperNIC 夹层网卡',
    subLabel: '每颗 B300 独享 800G OSFP 横向扩展高速网络通道'
  });
  interactiveGroups.set('part_cx8', cx8Group);

  // ===========================================================================
  // LAYER 3C (FRONT I/O): BlueField-3 DPU + 8× E1.S NVMe SSDs + Dual-Rotor Fans
  // ===========================================================================
  const bf3Group = new THREE.Group();
  root.add(bf3Group);

  // BlueField-3 DPU Center Front Module
  const bfPcb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.014, 0.24), mats.pcbBianca);
  bfPcb.position.set(0, -0.012, 0.78);
  const bfSink = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.14), mats.nvGold);
  bfSink.position.set(0, 0.01, 0.78);
  bf3Group.add(bfPcb, bfSink);

  // 8× E1.S Hot-Swap NVMe SSDs along Front Edge
  for (let d = 0; d < 8; d++) {
    const dx = -0.56 + d * 0.16;
    const ssd = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.032, 0.22), mats.brushedDarkMetal);
    ssd.position.set(dx, -0.018, 0.96);
    bf3Group.add(ssd);

    const ssdLatch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.016), mats.ledBlue);
    ssdLatch.position.set(dx, -0.018, 1.078);
    bf3Group.add(ssdLatch);
  }

  addExplode(bf3Group, new THREE.Vector3(0, -0.08, 0.56));
  tagPart(bf3Group, {
    partId: 'part_bf3',
    specKey: 'part_bf3',
    label: 'BlueField-3 DPU & 8× E1.S 热插拔 NVMe SSD',
    subLabel: '基础设施安全卸载引擎 + 高速本地 Checkpoint 缓存'
  });
  interactiveGroups.set('part_bf3', bf3Group);

  // ===========================================================================
  // LAYER 3D (REAR): Blind-Mate NVLink 5 Overpass Connectors & 50V DC Busbar Clip
  // ===========================================================================
  const rearConnGroup = new THREE.Group();
  root.add(rearConnGroup);

  // Left & Right High-Density NVLink 5 Blind-Mate Backplane Blocks
  for (const side of [-1, 1]) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.068, 0.085), mats.darkPlastic);
    block.position.set(side * 0.34, 0.005, -D / 2 + 0.02);
    rearConnGroup.add(block);

    // Gold high-frequency pin strips
    for (let p = 0; p < 4; p++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.044, 0.095), mats.nvGold);
      strip.position.set(side * 0.34 - 0.12 + p * 0.08, 0.005, -D / 2 + 0.012);
      rearConnGroup.add(strip);
    }
  }

  // Center 50V DC High-Current Busbar Blind-Mate Clip
  const busClip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.062, 0.12), mats.busbarSilverCopper);
  busClip.position.set(0, 0.005, -D / 2 - 0.02);
  rearConnGroup.add(busClip);

  addExplode(rearConnGroup, new THREE.Vector3(0, 0, -0.45));
  tagPart(rearConnGroup, {
    partId: 'part_nvlink_conn',
    specKey: 'part_nvlink_conn',
    label: '4× NVLink 5 盲插背板接口 & 50V 电源夹',
    subLabel: '每卡 1 个盲插块 (共 72 链路 / 288 对铜缆) + 50V DC 母排夹'
  });
  interactiveGroups.set('part_nvlink_conn', rearConnGroup);

  // ===========================================================================
  // LAYER 1 (TOP): 1U EMI Shield Top Cover Lid (with Airflow Cutouts)
  // ===========================================================================
  const lidGroup = new THREE.Group();
  root.add(lidGroup);

  const lidPlate = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, 0.012, D - 0.04), mats.chassisCover);
  lidPlate.position.set(0, 0.085, 0);
  lidPlate.castShadow = true;
  lidGroup.add(lidPlate);

  // NVIDIA GB300 Top Lid Identification Plate
  const lidBadge = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.006, 0.14), mats.rackHeader);
  lidBadge.position.set(0, 0.094, 0.45);
  lidGroup.add(lidBadge);

  // Gold accent rails on top lid
  for (const sx of [-0.68, 0.68]) {
    const gRail = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.015, D - 0.08), mats.nvGold);
    gRail.position.set(sx, 0.085, 0);
    lidGroup.add(gRail);
  }

  // Make top lid smoothly glide up and back + fade semi-translucent when exploded so all 6 copper cold plates & 4 B300 GPUs stay 100% unobstructed!
  const lidMat = mats.chassisCover.clone();
  lidMat.transparent = true;
  lidPlate.material = lidMat;
  addExplode(lidGroup, new THREE.Vector3(0, 0.96, -0.58));

  // Callouts dynamically shift with explode factor!
  const calloutDefs = [
    { id: 'part_coldplate', label: '微通道纯铜液冷板 (×6)', base: new THREE.Vector3(-0.35, 0.08, -0.46), offset: new THREE.Vector3(0, 0.42, 0), specKey: 'part_coldplate' },
    { id: 'part_b300', label: 'Blackwell Ultra B300 GPU (288GB HBM3e)', base: new THREE.Vector3(0.35, 0.03, -0.46), offset: new THREE.Vector3(0, 0.08, 0), specKey: 'part_b300' },
    { id: 'part_grace', label: 'Grace 72核 CPU + LPDDR5X', base: new THREE.Vector3(-0.35, 0.03, 0.36), offset: new THREE.Vector3(0, 0.08, 0.06), specKey: 'part_grace' },
    { id: 'part_bianca_pcb', label: '双 Bianca 24层 HDI 主板', base: new THREE.Vector3(0.64, -0.01, 0.15), offset: new THREE.Vector3(0, -0.14, 0), specKey: 'part_bianca_pcb' },
    { id: 'part_cx8', label: 'ConnectX-8 800G SuperNIC (×4)', base: new THREE.Vector3(0.48, 0.06, 0.85), offset: new THREE.Vector3(0, 0.18, 0.38), specKey: 'part_cx8' },
    { id: 'part_bf3', label: 'BlueField-3 DPU & 8× E1.S SSD', base: new THREE.Vector3(-0.38, 0.01, 1.02), offset: new THREE.Vector3(0, -0.08, 0.56), specKey: 'part_bf3' },
    { id: 'part_nvlink_conn', label: 'NVLink 5 盲插背板 & 50V 电源夹', base: new THREE.Vector3(0, 0.05, -1.08), offset: new THREE.Vector3(0, 0, -0.45), specKey: 'part_nvlink_conn' }
  ];

  const callouts = calloutDefs.map((c) => ({
    ...c,
    pos: c.base.clone()
  }));

  let xrayMode = false;
  let lastAmount = 0;

  function updateLidOpacity() {
    if (xrayMode) {
      lidMat.opacity = 0.14;
      lidMat.depthWrite = false;
    } else {
      // Smoothly transition top cover to subtle translucent blueprint glass as it explodes away
      lidMat.opacity = THREE.MathUtils.lerp(1.0, 0.32, lastAmount);
      lidMat.depthWrite = lastAmount < 0.15;
    }
  }

  function setExplode(amount) {
    lastAmount = amount;
    for (const item of explodables) {
      item.object.position.copy(item.basePos).addScaledVector(item.explodeOffset, amount);
    }
    for (let i = 0; i < callouts.length; i++) {
      callouts[i].pos.copy(calloutDefs[i].base).addScaledVector(calloutDefs[i].offset, amount);
    }
    updateLidOpacity();
  }

  function setXRay(enabled) {
    xrayMode = enabled;
    updateLidOpacity();
  }

  return {
    root,
    interactiveGroups,
    callouts,
    setExplode,
    setXRay,
    update: () => {},
    defaultExplode: 0.72,
    defaultCamera: { pos: new THREE.Vector3(2.25, 1.78, 2.45), target: new THREE.Vector3(0, 0.16, 0.05) },
    cameraPresets: {
      front: { pos: new THREE.Vector3(0, 0.72, 3.05), target: new THREE.Vector3(0, 0.12, 0) },
      rear: { pos: new THREE.Vector3(0.45, 1.0, -2.85), target: new THREE.Vector3(0, 0.12, 0) },
      iso: { pos: new THREE.Vector3(2.25, 1.78, 2.45), target: new THREE.Vector3(0, 0.16, 0.05) },
      side: { pos: new THREE.Vector3(-2.95, 0.88, 0.2), target: new THREE.Vector3(0, 0.12, 0) },
      top: { pos: new THREE.Vector3(0.05, 3.35, 0.4), target: new THREE.Vector3(0, 0.05, 0) }
    }
  };
}
