import * as THREE from 'three';
import { createCustomChipTexture, createBadgeTexture } from '../../utils/materials.js';

// Interactive 3D Studio Models for NVIDIA RTX PRO 6000D (Blackwell GB202) + GLM-5.4 Full-Stack Deployment
// 4 Distinct Interactive Views:
//   1. card       : Single RTX PRO 6000D 84GB PCIe Gen5 x16 Card (28x GDDR7 ECC, GB202 156 SM, VRM, NO NVLink)
//   2. die_sm     : Deep Inside GB202 Die (10 active GPC/156 SM, 128MB L2, 14x MC) + 10x Magnified Blackwell SM Cutaway
//   3. cluster    : Multi-Node 8-GPU RTX PRO 6000D Interconnect (Dual-Root 4+4 PCIe Gen5 Switch + 1:1 400G RDMA Leaf-Spine)
//   4. glm54_flow : GLM-5.4 (754B Loop MoE) 32-GPU Deployment, Prefill/Decode, Batching/Long-Tail & PD-Disaggregation Sandbox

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

function makeParticleFlow(root, curve, count, color, radius = 0.015, speed = 0.45) {
  const geo = new THREE.SphereGeometry(radius, 8, 8);
  const mat = new THREE.MeshBasicMaterial({ color });
  const particles = [];
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, mat);
    root.add(mesh);
    particles.push({ mesh, curve, t: i / count, speed, baseSpeed: speed });
  }
  return { particles, mat };
}

function makeTube(root, curve, radius, color, opacity = 0.65) {
  const geo = new THREE.TubeGeometry(curve, 24, radius, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.4,
    transparent: opacity < 1,
    opacity
  });
  const mesh = new THREE.Mesh(geo, mat);
  root.add(mesh);
  return mesh;
}

export function buildRTX6000DViews(mats, simState) {
  // Custom PBR Chip & Badge Textures
  const gb202DieMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('NVIDIA BLACKWELL', 'GB202 · 6000D', '156 SM · 19,968 CUDA', '84GB GDDR7 · 128MB L2', '#76b900', false),
    metalness: 0.78,
    roughness: 0.16
  });
  const gddr7ChipMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x00333a,
    emissiveIntensity: 0.35,
    metalness: 0.45,
    roughness: 0.35
  });
  const pcieSwChipMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('BROADCOM', 'PEX89000', 'PCIE GEN5 SWITCH', 'P2P 64GB/s UNI', '#a855f7', false),
    metalness: 0.7,
    roughness: 0.25
  });
  const nicChipMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('NVIDIA', 'CONNECTX-7', '400GbE / IB NDR', 'GPUDIRECT RDMA', '#00f5d4', false),
    metalness: 0.7,
    roughness: 0.25
  });
  const cardBadgeMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('NVIDIA RTX PRO 6000D', 'BLACKWELL GB202 · 84GB GDDR7 ECC · 400W', '#76b900'),
    roughness: 0.35,
    metalness: 0.48
  });

  // ===========================================================================
  // VIEW 1: SINGLE RTX PRO 6000D 84GB PCIE GEN5 x16 GPU CARD EXPLODED VIEW
  // ===========================================================================
  function buildCardView() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];
    const flowParticles = [];

    // Dimensions: Full-Height Full-Length Dual-Slot Card (267mm x 111mm x 40mm scaled ~8x)
    const L = 2.42, W = 1.02;

    // 1. Rear Die-Cast Backplate (Bottom layer in flat bench view)
    const backplateGroup = new THREE.Group();
    const backplate = new THREE.Mesh(new THREE.BoxGeometry(L, 0.022, W), mats.brushedDarkMetal);
    backplate.position.set(0, 0.04, 0);
    backplate.castShadow = true;
    const goldStrip = new THREE.Mesh(new THREE.BoxGeometry(L - 0.16, 0.025, 0.04), mats.nvGold);
    goldStrip.position.set(0, 0.042, -W / 2 + 0.09);
    backplateGroup.add(backplate, goldStrip);

    // 14x Rear-side GDDR7 Clamshell Modules + Thermal Pads (between backplate and PCB)
    const rearMemPos = [
      [-0.42, -0.32], [-0.26, -0.32], [-0.10, -0.32], [0.06, -0.32], [0.22, -0.32],
      [-0.42, 0.32], [-0.26, 0.32], [-0.10, 0.32], [0.06, 0.32], [0.22, 0.32],
      [-0.50, -0.16], [-0.50, 0.0], [-0.50, 0.16],
      [0.34, 0.0]
    ];
    for (const [mx, mz] of rearMemPos) {
      const chip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.13), gddr7ChipMat);
      chip.position.set(mx, 0.11, mz);
      backplateGroup.add(chip);
    }
    root.add(backplateGroup);
    exp.add(backplateGroup, new THREE.Vector3(0, -0.44, 0));

    // 2. Main 14-Layer High-Density HDI PCB
    const pcbGroup = new THREE.Group();
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(L - 0.04, 0.032, W - 0.04), mats.pcbBianca);
    pcb.position.set(0, 0.18, 0);
    pcb.castShadow = true;
    pcb.receiveShadow = true;
    pcbGroup.add(pcb);

    // Rear Dual-Slot Steel I/O Bracket (Left side, x = -L/2)
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, W + 0.08), mats.chassisSteel);
    bracket.position.set(-L / 2 - 0.01, 0.28, 0);
    pcbGroup.add(bracket);
    root.add(pcbGroup);
    exp.add(pcbGroup, new THREE.Vector3(0, 0, 0));
    tag(pcbGroup, { partId: 'card_pcb', specKey: 'card_pcb', label: '14 层高密度 HDI PCB & 金属背板', subLabel: '双面 14+14 GDDR7 Clamshell 布线 · 28 Gbps PAM3' });
    interactiveGroups.set('card_pcb', pcbGroup);

    // 3. PCIe Gen5 x16 Gold Fingers (Bottom edge, +Z side) + NO NVLink marker on -Z edge
    const pcieGroup = new THREE.Group();
    const pcieTab = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.034, 0.10), mats.pcbBianca);
    pcieTab.position.set(-0.36, 0.18, W / 2 + 0.03);
    const goldFingers = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.037, 0.065), mats.nvGold);
    goldFingers.position.set(-0.36, 0.18, W / 2 + 0.048);
    // Explicit "NO NVLink" dim red/slate cap on top edge (-Z)
    const noNvlinkBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.024, 0.035),
      new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0xef4444, emissiveIntensity: 0.35, roughness: 0.5 })
    );
    noNvlinkBar.position.set(-0.25, 0.20, -W / 2 + 0.03);
    pcieGroup.add(pcieTab, goldFingers, noNvlinkBar);
    root.add(pcieGroup);
    exp.add(pcieGroup, new THREE.Vector3(0, -0.14, 0.24));
    tag(pcieGroup, { partId: 'card_pcie', specKey: 'card_pcie', targetMode: 'cluster', label: 'PCIe Gen5 x16 金手指 (❌ 无 NVLink!)', subLabel: '单向 64 GB/s · 双击查看多台 8卡互联拓扑' });
    interactiveGroups.set('card_pcie', pcieGroup);

    // 4. Blackwell GB202 Monolithic Die + Substrate Package (Center)
    const dieGroup = new THREE.Group();
    const pkgSubstrate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.028, 0.54), mats.pcbBianca);
    pkgSubstrate.position.set(-0.10, 0.212, 0);
    const retentionShim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.034, 0.56), mats.chassisSteel);
    retentionShim.position.set(-0.10, 0.21, 0);
    const siliconDie = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.042, 0.36), gb202DieMat);
    siliconDie.position.set(-0.10, 0.236, 0);
    siliconDie.castShadow = true;
    // Subtle glowing green silicon perimeter ring
    const dieGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.385, 0.012, 0.385),
      new THREE.MeshBasicMaterial({ color: 0x76b900, transparent: true, opacity: 0.55 })
    );
    dieGlow.position.set(-0.10, 0.228, 0);
    dieGroup.add(retentionShim, pkgSubstrate, siliconDie, dieGlow);
    root.add(dieGroup);
    exp.add(dieGroup, new THREE.Vector3(0, 0.26, 0));
    tag(dieGroup, { partId: 'card_gb202', specKey: 'card_gb202', targetMode: 'die_sm', label: 'Blackwell GB202 裸晶 (156 SM)', subLabel: '19,968 CUDA · 624 Tensor Core · 128MB L2 · 双击钻入芯片内部' });
    interactiveGroups.set('card_gb202', dieGroup);

    // 5. 14x Front-Side GDDR7 ECC Chips (28 total with rear = 84 GB) + 2 Unpopulated Pads (contrast 96GB)
    const gddrGroup = new THREE.Group();
    const frontMemSlots = [
      // Top row (-Z): 5 active
      { x: -0.40, z: -0.36, active: true }, { x: -0.25, z: -0.36, active: true }, { x: -0.10, z: -0.36, active: true },
      { x: 0.05, z: -0.36, active: true }, { x: 0.20, z: -0.36, active: true },
      // Bottom row (+Z): 5 active
      { x: -0.40, z: 0.36, active: true }, { x: -0.25, z: 0.36, active: true }, { x: -0.10, z: 0.36, active: true },
      { x: 0.05, z: 0.36, active: true }, { x: 0.20, z: 0.36, active: true },
      // Left column (-X): 3 active
      { x: -0.52, z: -0.18, active: true }, { x: -0.52, z: 0.0, active: true }, { x: -0.52, z: 0.18, active: true },
      // Right column (+X): 1 active + 2 unpopulated (showing 448-bit cut-down vs 512-bit 96GB!)
      { x: 0.32, z: 0.0, active: true },
      { x: 0.32, z: -0.18, active: false }, { x: 0.32, z: 0.18, active: false }
    ];
    const unpopMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.2, transparent: true, opacity: 0.45 });
    const gddrAccentMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });

    for (const slot of frontMemSlots) {
      if (slot.active) {
        const pkg = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.024, 0.13), gddr7ChipMat);
        pkg.position.set(slot.x, 0.21, slot.z);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.004, 0.016), gddrAccentMat);
        strip.position.set(slot.x, 0.224, slot.z);
        gddrGroup.add(pkg, strip);
      } else {
        // Unpopulated solder pad showing 84GB (28 chips) vs 96GB (32 chips)
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.005, 0.125), unpopMat);
        pad.position.set(slot.x, 0.20, slot.z);
        gddrGroup.add(pad);
      }
    }
    root.add(gddrGroup);
    exp.add(gddrGroup, new THREE.Vector3(0, 0.16, 0));
    tag(gddrGroup, { partId: 'card_gddr7', specKey: 'card_gddr7', targetMode: 'die_sm', label: '28× 3GB GDDR7 ECC (84 GB · 非 HBM!)', subLabel: '448-bit · ~1.57 TB/s (右留空焊位对比 96GB 版)' });
    interactiveGroups.set('card_gddr7', gddrGroup);

    // 6. 18+4 Phase VRM Power Delivery & 12V-2x6 16-Pin Connector (Right side +X)
    const vrmGroup = new THREE.Group();
    for (let r = 0; r < 6; r++) {
      const z = -0.34 + r * 0.136;
      const choke = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.08), mats.rackFrame);
      choke.position.set(0.56, 0.225, z);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 12), mats.chassisSteel);
      cap.position.set(0.68, 0.23, z);
      const drmos = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, 0.055), mats.darkPlastic);
      drmos.position.set(0.47, 0.208, z);
      vrmGroup.add(choke, cap, drmos);
    }
    // 16-pin 12V-2x6 Power Header at far right edge
    const pwrConn = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.20), mats.darkPlastic);
    pwrConn.position.set(1.06, 0.24, -0.10);
    const pwrGold = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.16), mats.nvGold);
    pwrGold.position.set(1.13, 0.24, -0.10);
    vrmGroup.add(pwrConn, pwrGold);
    root.add(vrmGroup);
    exp.add(vrmGroup, new THREE.Vector3(0.24, 0.12, 0));
    tag(vrmGroup, { partId: 'card_vrm', specKey: 'card_vrm', label: '18+4 相 DrMOS VRM & 12V-2×6 接口', subLabel: '400W TDP 低纹波大电流数字供电' });
    interactiveGroups.set('card_vrm', vrmGroup);

    // 7. Vapor-Chamber Copper Base + High-Density Skived Fin Stack + Dual-Slot Enterprise Shroud
    const shroudGroup = new THREE.Group();
    const vaporBase = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.03, 0.84), mats.copper);
    vaporBase.position.set(-0.08, 0.29, 0);
    shroudGroup.add(vaporBase);

    // Dense Copper/Aluminum Fin Stack across card length
    const finMat = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.82, roughness: 0.28 });
    for (let i = 0; i < 28; i++) {
      const fx = -1.06 + i * 0.076;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.22, 0.88), finMat);
      fin.position.set(fx, 0.415, 0);
      shroudGroup.add(fin);
    }

    // Outer Sleek Matte-Black & Gold Enterprise Server Shroud Cover
    const shroudTop = new THREE.Mesh(new THREE.BoxGeometry(L, 0.028, W), mats.chassisCover);
    shroudTop.position.set(0, 0.545, 0);
    const shroudFront = new THREE.Mesh(new THREE.BoxGeometry(L, 0.26, 0.022), mats.brushedDarkMetal);
    shroudFront.position.set(0, 0.41, W / 2 - 0.01);
    const shroudBack = new THREE.Mesh(new THREE.BoxGeometry(L, 0.26, 0.022), mats.brushedDarkMetal);
    shroudBack.position.set(0, 0.41, -W / 2 + 0.01);
    const badgePlate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.015, 0.28), cardBadgeMat);
    badgePlate.position.set(0.05, 0.562, 0);
    const accentStripe = new THREE.Mesh(new THREE.BoxGeometry(L - 0.08, 0.022, 0.032), mats.nvGold);
    accentStripe.position.set(0, 0.555, W / 2 - 0.04);
    shroudGroup.add(shroudTop, shroudFront, shroudBack, badgePlate, accentStripe);
    xrayTargets.push(shroudTop, shroudFront, shroudBack);

    root.add(shroudGroup);
    exp.add(shroudGroup, new THREE.Vector3(0, 0.72, 0));
    tag(shroudGroup, { partId: 'card_shroud', specKey: 'card_shroud', label: '双槽 400W 均热板铜鳍散热模组', subLabel: '标准 4U 8卡服务器直通风道 · 前吸后排' });
    interactiveGroups.set('card_shroud', shroudGroup);

    // Animated Data & Airflow Particles
    const memCurves = [
      new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.40, 0.24, -0.35), new THREE.Vector3(-0.25, 0.34, -0.18), new THREE.Vector3(-0.10, 0.26, 0)),
      new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.20, 0.24, 0.35), new THREE.Vector3(0.05, 0.34, 0.18), new THREE.Vector3(-0.10, 0.26, 0)),
      new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.52, 0.24, 0), new THREE.Vector3(-0.31, 0.34, 0), new THREE.Vector3(-0.10, 0.26, 0))
    ];
    for (const c of memCurves) {
      flowParticles.push(...makeParticleFlow(root, c, 3, 0x00f5d4, 0.015, 0.65).particles);
    }
    const airCurve = new THREE.LineCurve3(new THREE.Vector3(1.45, 0.42, 0), new THREE.Vector3(-1.45, 0.42, 0));
    const airFlow = makeParticleFlow(root, airCurve, 7, 0x38bdf8, 0.014, 0.55);

    const callouts = [
      { id: 'card_gb202', specKey: 'card_gb202', mode: 'die_sm', label: 'GB202 裸晶 · 156 SM / 128MB L2', pos: new THREE.Vector3(-0.10, 0.46, 0) },
      { id: 'card_gddr7', specKey: 'card_gddr7', mode: 'die_sm', label: '28× GDDR7 (84GB · 1.57 TB/s · 非 HBM)', pos: new THREE.Vector3(-0.48, 0.32, 0.40) },
      { id: 'card_pcie', specKey: 'card_pcie', mode: 'cluster', label: 'PCIe Gen5 x16 (❌ 无 NVLink)', pos: new THREE.Vector3(-0.35, 0.14, 0.62) },
      { id: 'card_vrm', specKey: 'card_vrm', label: '18+4 相 VRM · 400W 12V-2×6', pos: new THREE.Vector3(0.95, 0.36, -0.15) },
      { id: 'card_shroud', specKey: 'card_shroud', label: '双槽 400W 均热板铜鳍导流罩', pos: new THREE.Vector3(0.25, 0.92, 0) }
    ];

    return {
      root,
      interactiveGroups,
      callouts,
      defaultExplode: 0.68,
      defaultCamera: { pos: new THREE.Vector3(2.35, 2.05, 2.55), target: new THREE.Vector3(0, 0.35, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(2.35, 2.05, 2.55), target: new THREE.Vector3(0, 0.35, 0) },
        front: { pos: new THREE.Vector3(0, 0.85, 3.25), target: new THREE.Vector3(0, 0.35, 0) },
        rear: { pos: new THREE.Vector3(0, 0.85, -3.25), target: new THREE.Vector3(0, 0.35, 0) },
        side: { pos: new THREE.Vector3(3.45, 0.72, 0.1), target: new THREE.Vector3(0, 0.35, 0) },
        top: { pos: new THREE.Vector3(0, 3.85, 0.01), target: new THREE.Vector3(0, 0.25, 0) }
      },
      setExplode(a) { exp.apply(a); },
      setXRay(on) {
        for (const m of xrayTargets) {
          m.material.transparent = on;
          m.material.opacity = on ? 0.22 : 1.0;
          m.material.depthWrite = !on;
        }
      },
      update(dt, flow1, flow2) {
        for (const p of airFlow.particles) {
          p.mesh.visible = flow1;
          p.t = (p.t + dt * p.speed) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
        for (const p of flowParticles) {
          p.mesh.visible = flow2;
          p.t = (p.t + dt * p.speed) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 2: DEEP INSIDE GPU — GB202 DIE FLOORPLAN + 10x MAGNIFIED BLACKWELL SM
  // ===========================================================================
  function buildDieSmView() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    // --- LEFT HALF (x = -0.85): GB202 MONOLITHIC DIE FLOORPLAN ---
    const dieOffsetX = -0.85;
    const substrate = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.05, 1.95), mats.pcbBianca);
    substrate.position.set(dieOffsetX, 0.025, 0);
    substrate.receiveShadow = true;
    root.add(substrate);

    // 1. 14x 32-bit GDDR7 Memory Controllers + External GDDR7 Chips (Left & Right edges of Die)
    const mcGroup = new THREE.Group();
    const mcMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x00a8b5, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.65 });
    for (let i = 0; i < 7; i++) {
      const z = -0.66 + i * 0.22;
      // Left 7 MCs + 7 GDDR7 packages
      const mcL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.16), mcMat);
      mcL.position.set(dieOffsetX - 0.72, 0.09, z);
      const chipL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.17), gddr7ChipMat);
      chipL.position.set(dieOffsetX - 0.94, 0.08, z);
      // Right 7 MCs + 7 GDDR7 packages
      const mcR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.16), mcMat);
      mcR.position.set(dieOffsetX + 0.72, 0.09, z);
      const chipR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 0.17), gddr7ChipMat);
      chipR.position.set(dieOffsetX + 0.94, 0.08, z);
      mcGroup.add(mcL, chipL, mcR, chipR);
    }
    root.add(mcGroup);
    exp.add(mcGroup, new THREE.Vector3(-0.22, 0.04, 0));
    tag(mcGroup, { partId: 'die_mc', specKey: 'die_mc', label: '14× 32-bit GDDR7 显存控制器 (448-bit)', subLabel: '~1.57 TB/s 显存通道 · Decode 阶段绝对带宽瓶颈' });
    interactiveGroups.set('die_mc', mcGroup);

    // 2. 128 MB Shared L2 Cache & Crossbar Spine (Center of GB202 Die)
    const l2Group = new THREE.Group();
    const l2Mat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.48, roughness: 0.28, metalness: 0.65 });
    for (let s = 0; s < 6; s++) {
      const z = -0.58 + s * 0.23;
      const slice = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.18), l2Mat);
      slice.position.set(dieOffsetX, 0.105, z);
      l2Group.add(slice);
    }
    root.add(l2Group);
    exp.add(l2Group, new THREE.Vector3(0, 0.18, 0));
    tag(l2Group, { partId: 'die_l2', specKey: 'die_l2', label: '128 MB 共享 L2 Cache & Crossbar', subLabel: '所有 156 SM 共享片内中转 (~5 TB/s) · 缓热点专家与 KV' });
    interactiveGroups.set('die_l2', l2Group);

    // 3. 10x Active GPCs (156 SMs) + 2x Harvested/Disabled GPCs (Left & Right of L2 Spine)
    const gpcGroup = new THREE.Group();
    const activeSmMat = new THREE.MeshStandardMaterial({ color: 0x76b900, emissive: 0x4d7c0f, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.55 });
    const disabledGpcMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.3, transparent: true, opacity: 0.55 });
    const activeSmMeshes = [];

    for (let side = 0; side < 2; side++) {
      const bx = dieOffsetX + (side === 0 ? -0.38 : 0.38);
      for (let row = 0; row < 6; row++) {
        const bz = -0.60 + row * 0.24;
        const isDisabled = row === 5; // 2 harvested GPCs out of 12 (156 SM vs 188 SM)
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.19), isDisabled ? disabledGpcMat : mats.rackFrame);
        base.position.set(bx, 0.07, bz);
        gpcGroup.add(base);
        if (!isDisabled) {
          // Draw 2x4 micro-SM tiles per GPC
          for (let gx = 0; gx < 4; gx++) {
            for (let gz = 0; gz < 2; gz++) {
              const sm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.072), activeSmMat);
              sm.position.set(bx - 0.145 + gx * 0.097, 0.115, bz - 0.042 + gz * 0.084);
              gpcGroup.add(sm);
              activeSmMeshes.push(sm);
            }
          }
        }
      }
    }
    root.add(gpcGroup);
    exp.add(gpcGroup, new THREE.Vector3(0, 0.10, 0));
    tag(gpcGroup, { partId: 'die_gpcs', specKey: 'die_gpcs', label: '10× 启用 GPC 阵列 (156 SM / 19,968 CUDA)', subLabel: '后排 2× 灰色为 6000D 屏蔽 GPC (对比满血 188 SM)' });
    interactiveGroups.set('die_gpcs', gpcGroup);

    // 4. GigaThread Global Engine + PCIe Gen5 DMA Front-End (+Z edge)
    const gigaGroup = new THREE.Group();
    const gigaMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.6 });
    const gigaBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.09, 0.18), gigaMat);
    gigaBox.position.set(dieOffsetX, 0.095, 0.82);
    gigaGroup.add(gigaBox);
    root.add(gigaGroup);
    exp.add(gigaGroup, new THREE.Vector3(0, 0.08, 0.25));
    tag(gigaGroup, { partId: 'die_giga', specKey: 'die_giga', label: 'GigaThread 全局线程块调度器 + PCIe DMA', subLabel: '将大矩阵 Kernel 切为 128×128 Tile 分派给 156 SM' });
    interactiveGroups.set('die_giga', gigaGroup);

    // --- RIGHT HALF (x = +1.15): 10x MAGNIFIED BLACKWELL SM CUTAWAY ---
    const smX = 1.15;
    const smFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.38, 1.18),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, transparent: true, opacity: 0.16, roughness: 0.2, metalness: 0.5, depthWrite: false })
    );
    smFrame.position.set(smX, 0.72, 0);
    root.add(smFrame);
    xrayTargets.push(smFrame);

    // SM Layer 1 (Bottom): TMA Async Engine + 128 KB L1 Cache / Shared Memory (4-Stage Double Buffer)
    const smTmaGroup = new THREE.Group();
    const smemBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.12, 1.06),
      new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0x7e22ce, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.55 })
    );
    smemBase.position.set(smX, 0.14, 0);
    smTmaGroup.add(smemBase);
    // 4-Stage Pipeline Buffer Banks + TMA Engine Block
    for (let b = 0; b < 4; b++) {
      const bank = new THREE.Mesh(
        new THREE.BoxGeometry(0.21, 0.08, 0.86),
        new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 0.5, roughness: 0.2 })
      );
      bank.position.set(smX - 0.36 + b * 0.24, 0.23, 0);
      smTmaGroup.add(bank);
    }
    const tmaBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00d4b8, emissiveIntensity: 0.65 })
    );
    tmaBlock.position.set(smX - 0.62, 0.18, 0);
    smTmaGroup.add(tmaBlock);
    root.add(smTmaGroup);
    exp.add(smTmaGroup, new THREE.Vector3(0.18, -0.10, 0));
    tag(smTmaGroup, { partId: 'sm_tma', specKey: 'sm_tma', label: 'SM 底层：TMA 异步搬运 + 128KB L1/SMEM', subLabel: '双缓冲预取下一块权重 Tile · 计算与搬运 100% 重叠' });
    interactiveGroups.set('sm_tma', smTmaGroup);

    // SM Layer 2 (Mid): 4x 5th-Gen Tensor Cores + 128 CUDA Cores + 16 SFUs (in 4 Sub-Cores)
    const smTensorGroup = new THREE.Group();
    const tensorMat = new THREE.MeshStandardMaterial({ color: 0x95e600, emissive: 0x76b900, emissiveIntensity: 0.72, roughness: 0.18, metalness: 0.5 });
    const cudaMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4, roughness: 0.3 });
    const sfuMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.3 });

    const subCoords = [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]];
    for (const [sx, sz] of subCoords) {
      // Big 5th-Gen Tensor Core Cube
      const tc = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), tensorMat);
      tc.position.set(smX + sx - 0.08, 0.62, sz - 0.05);
      // 32 CUDA Core block per Sub-Core (4 x 32 = 128 CUDA Cores/SM)
      const cuda = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.24), cudaMat);
      cuda.position.set(smX + sx + 0.14, 0.60, sz - 0.05);
      // 4 SFU units (Softmax exp / RMSNorm rsqrt / SiLU)
      const sfu = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.10), sfuMat);
      sfu.position.set(smX + sx, 0.56, sz + 0.15);
      smTensorGroup.add(tc, cuda, sfu);
    }
    root.add(smTensorGroup);
    exp.add(smTensorGroup, new THREE.Vector3(0.18, 0.24, 0));
    tag(smTensorGroup, { partId: 'sm_tensor', specKey: 'sm_tensor', label: 'SM 核心：4× 第五代 Tensor Core + 128 CUDA + 16 SFU', subLabel: 'FP4/FP8/BF16 矩阵乘累加 · SFU 算 Softmax/SiLU' });
    interactiveGroups.set('sm_tensor', smTensorGroup);

    // SM Layer 3 (Top): 4x Warp Schedulers + 256 KB Register File (65,536 x 32-bit)
    const smSchedGroup = new THREE.Group();
    const regMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.48, roughness: 0.25 });
    const warpMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x3b82f6, emissiveIntensity: 0.62, roughness: 0.2 });
    for (const [sx, sz] of subCoords) {
      // 64KB Register File per Sub-Core
      const reg = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.11, 0.36), regMat);
      reg.position.set(smX + sx, 0.96, sz);
      // Warp Scheduler & Dispatch Unit on top
      const ws = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.26), warpMat);
      ws.position.set(smX + sx, 1.14, sz);
      smSchedGroup.add(reg, ws);
    }
    root.add(smSchedGroup);
    exp.add(smSchedGroup, new THREE.Vector3(0.18, 0.56, 0));
    tag(smSchedGroup, { partId: 'sm_sched', specKey: 'sm_sched', label: 'SM 顶层：4× Warp 调度器 + 256KB 寄存器堆', subLabel: '单周期零开销切换 32-Thread Warp 掩盖 400 周期显存延迟' });
    interactiveGroups.set('sm_sched', smSchedGroup);

    // Glowing Curved Data Bridge: GDDR7 MC -> L2 -> Magnified SM TMA -> SMEM -> Tensor Core
    const cGddrToL2 = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(dieOffsetX - 0.94, 0.14, 0),
      new THREE.Vector3(dieOffsetX - 0.45, 0.44, 0.18),
      new THREE.Vector3(dieOffsetX, 0.18, 0)
    );
    const cL2ToTma = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(dieOffsetX, 0.18, 0),
      new THREE.Vector3(0.15, 0.72, 0.22),
      new THREE.Vector3(smX - 0.55, 0.22, 0)
    );
    const cSmemToTc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(smX, 0.26, 0),
      new THREE.Vector3(smX + 0.24, 0.48, 0.24),
      new THREE.Vector3(smX, 0.66, 0)
    );
    const cSchedToTc = new THREE.LineCurve3(new THREE.Vector3(smX, 1.12, 0), new THREE.Vector3(smX, 0.68, 0));

    makeTube(root, cGddrToL2, 0.015, 0x00f5d4, 0.55);
    makeTube(root, cL2ToTma, 0.016, 0xa855f7, 0.6);
    makeTube(root, cSmemToTc, 0.015, 0x95e600, 0.55);

    const fMem = makeParticleFlow(root, cGddrToL2, 8, 0x00f5d4, 0.022, 0.55);
    const fTma = makeParticleFlow(root, cL2ToTma, 7, 0xc084fc, 0.022, 0.55);
    const fComp = makeParticleFlow(root, cSmemToTc, 8, 0x95e600, 0.024, 0.7);
    const fWarp = makeParticleFlow(root, cSchedToTc, 4, 0x60a5fa, 0.018, 0.8);

    const callouts = [
      { id: 'die_mc', specKey: 'die_mc', label: '14× GDDR7 控制器 (1.57 TB/s)', pos: new THREE.Vector3(dieOffsetX - 0.92, 0.26, -0.52) },
      { id: 'die_l2', specKey: 'die_l2', label: '128 MB 共享 L2 Cache', pos: new THREE.Vector3(dieOffsetX, 0.36, -0.42) },
      { id: 'die_gpcs', specKey: 'die_gpcs', label: '10× 启用 GPC (156 SM)', pos: new THREE.Vector3(dieOffsetX + 0.38, 0.28, 0.30) },
      { id: 'sm_tma', specKey: 'sm_tma', label: 'TMA 异步搬运 + 128KB SMEM', pos: new THREE.Vector3(smX - 0.56, 0.35, 0.42) },
      { id: 'sm_tensor', specKey: 'sm_tensor', label: '4× 5th-Gen Tensor Core', pos: new THREE.Vector3(smX + 0.45, 0.78, 0.35) },
      { id: 'sm_sched', specKey: 'sm_sched', label: '4× Warp 调度器 + 256KB Reg', pos: new THREE.Vector3(smX, 1.48, 0) }
    ];

    let pulseClock = 0;

    return {
      root,
      interactiveGroups,
      callouts,
      defaultExplode: 0.28,
      defaultCamera: { pos: new THREE.Vector3(0.45, 2.35, 3.35), target: new THREE.Vector3(0.10, 0.48, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(0.45, 2.35, 3.35), target: new THREE.Vector3(0.10, 0.48, 0) },
        front: { pos: new THREE.Vector3(0.15, 0.95, 3.65), target: new THREE.Vector3(0.15, 0.52, 0) },
        rear: { pos: new THREE.Vector3(0.15, 0.95, -3.65), target: new THREE.Vector3(0.15, 0.52, 0) },
        side: { pos: new THREE.Vector3(3.4, 1.05, 0.6), target: new THREE.Vector3(0.85, 0.62, 0) },
        top: { pos: new THREE.Vector3(0.1, 4.3, 0.01), target: new THREE.Vector3(0.1, 0.2, 0) }
      },
      setExplode(a) { exp.apply(a); },
      setXRay(on) {
        for (const m of xrayTargets) m.material.opacity = on ? 0.06 : 0.16;
      },
      update(dt, flow1, flow2) {
        pulseClock += dt;
        const isPrefill = simState.smWorkload === 'prefill';

        // Visually dramatize Prefill (Compute-Bound: blazing Tensor Cores!) vs Decode (Memory-Bound: flooded GDDR7 MC!)
        tensorMat.emissiveIntensity = isPrefill
          ? 0.95 + Math.sin(pulseClock * 9) * 0.25
          : 0.18 + Math.max(0, Math.sin(pulseClock * 3.5)) * 0.25;
        activeSmMat.emissiveIntensity = isPrefill ? 0.72 + Math.sin(pulseClock * 7) * 0.18 : 0.22;
        mcMat.emissiveIntensity = isPrefill ? 0.35 : 0.95 + Math.sin(pulseClock * 11) * 0.25;
        l2Mat.emissiveIntensity = isPrefill ? 0.52 : 0.78 + Math.sin(pulseClock * 8) * 0.18;

        const memSpd = isPrefill ? 0.45 : 1.35;
        const compSpd = isPrefill ? 1.35 : 0.32;

        for (const p of fMem.particles) {
          p.mesh.visible = flow1 || flow2;
          p.t = (p.t + dt * memSpd) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
        for (const p of fTma.particles) {
          p.mesh.visible = flow1 || flow2;
          p.t = (p.t + dt * (isPrefill ? 0.75 : 1.15)) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
        for (const p of fComp.particles) {
          p.mesh.visible = flow2;
          p.t = (p.t + dt * compSpd) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
        for (const p of fWarp.particles) {
          p.mesh.visible = flow2;
          p.t = (p.t + dt * compSpd) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 3: MULTI-NODE 8-GPU RTX PRO 6000D CLUSTER (PCIe Switch + 400G RDMA)
  // ===========================================================================
  function buildClusterView() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];
    const p2pFlows = [];
    const rdmaFlows = [];

    const pcieSwGroup = new THREE.Group();
    const nicAllGroup = new THREE.Group();

    // Helper to build one complete 4U 8-GPU PCIe Server Node
    function build8GpuServer(nodeIdx, centerX) {
      const nodeGroup = new THREE.Group();
      const W = 1.85, H = 0.76, D = 1.55;

      // Chassis floor & semi-transparent top cover
      const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.03, D), mats.chassisSteel);
      base.position.set(centerX, 0.015, 0);
      base.receiveShadow = true;
      const mb = new THREE.Mesh(new THREE.BoxGeometry(W - 0.10, 0.025, D - 0.12), mats.pcbBianca);
      mb.position.set(centerX, 0.045, 0);
      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(W, H, D),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, transparent: true, opacity: 0.16, roughness: 0.3, depthWrite: false })
      );
      shell.position.set(centerX, H / 2 + 0.02, 0);
      xrayTargets.push(shell);
      nodeGroup.add(base, mb, shell);

      // Dual-Socket Host CPUs (Rear half: z = -0.38)
      for (const cx of [-0.42, 0.42]) {
        const cpu = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.28), mats.chassisSteel);
        cpu.position.set(centerX + cx, 0.10, -0.38);
        nodeGroup.add(cpu);
        for (const dx of [-0.17, -0.14, 0.14, 0.17]) {
          const dimm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.07, 0.26), mats.darkPlastic);
          dimm.position.set(centerX + cx + dx, 0.095, -0.38);
          nodeGroup.add(dimm);
        }
      }

      // 4x Broadcom PEX89000 PCIe Gen5 Switches (Dual-Root 4+4: 2 switches per CPU tree)
      for (let s = 0; s < 4; s++) {
        const sx = centerX - 0.63 + s * 0.42;
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.18), pcieSwChipMat);
        sw.position.set(sx, 0.085, -0.02);
        pcieSwGroup.add(sw);

        // Local P2P bridge curve between the 2 GPUs sharing this PCIe Switch
        const g1 = new THREE.Vector3(sx - 0.08, 0.32, 0.36);
        const g2 = new THREE.Vector3(sx + 0.08, 0.32, 0.36);
        const cP2P = new THREE.QuadraticBezierCurve3(g1, new THREE.Vector3(sx, 0.16, 0.05), g2);
        makeTube(root, cP2P, 0.008, 0xa855f7, 0.65);
        p2pFlows.push(...makeParticleFlow(root, cP2P, 2, 0xc084fc, 0.014, 0.7).particles);
      }

      // 8x Vertically Mounted RTX PRO 6000D Dual-Slot PCIe Cards (Front half: z = +0.36)
      for (let g = 0; g < 8; g++) {
        const gx = centerX - 0.735 + g * 0.21;
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.62), mats.brushedDarkMetal);
        card.position.set(gx, 0.29, 0.36);
        card.castShadow = true;
        const topBar = new THREE.Mesh(
          new THREE.BoxGeometry(0.084, 0.028, 0.62),
          new THREE.MeshStandardMaterial({ color: 0x76b900, emissive: 0x4d7c0f, emissiveIntensity: 0.6 })
        );
        topBar.position.set(gx, 0.515, 0.36);
        nodeGroup.add(card, topBar);

        // 1:1 Paired 400G ConnectX-7/8 NIC at Rear (z = -0.64) — Rail-Optimized!
        const nic = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.16, 0.22), nicChipMat);
        nic.position.set(gx, 0.20, -0.64);
        nicAllGroup.add(nic);
      }

      root.add(nodeGroup);
      exp.add(nodeGroup, new THREE.Vector3(nodeIdx === 0 ? -0.35 : 0.35, 0, 0));
      const nid = nodeIdx === 0 ? 'cl_node0' : 'cl_node1';
      tag(nodeGroup, {
        partId: nid,
        specKey: nid,
        label: `4U 8卡 RTX PRO 6000D 服务器 #${nodeIdx}`,
        subLabel: '8× 84GB = 672GB GDDR7 · Dual-Root 4+4 PCIe Gen5 Switch'
      });
      interactiveGroups.set(nid, nodeGroup);
    }

    build8GpuServer(0, -1.25);
    build8GpuServer(1, 1.25);

    root.add(pcieSwGroup, nicAllGroup);
    exp.add(pcieSwGroup, new THREE.Vector3(0, 0.14, 0));
    exp.add(nicAllGroup, new THREE.Vector3(0, 0.10, -0.26));
    tag(pcieSwGroup, { partId: 'cl_pcie_sw', specKey: 'cl_pcie_sw', label: 'Broadcom PCIe Gen5 Switch (Dual-Root 4+4)', subLabel: '机内 GPU-to-GPU P2P 64单/128双 GB/s (绕开 CPU!)' });
    tag(nicAllGroup, { partId: 'cl_nics', specKey: 'cl_nics', label: '16× 400G ConnectX-7/8 网卡 (1:1 轨道绑定)', subLabel: 'GPUDirect RDMA 零拷贝直通显存 · 50 GB/s/卡' });
    interactiveGroups.set('cl_pcie_sw', pcieSwGroup);
    interactiveGroups.set('cl_nics', nicAllGroup);

    // Overhead 400G/800G Rail-Optimized Leaf-Spine Switch Fabric
    const fabricGroup = new THREE.Group();
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.65 });
    const leafLedMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    const spineLedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // 4x Leaf Switches (Rails) at y = 1.65
    for (let l = 0; l < 4; l++) {
      const lx = -1.35 + l * 0.90;
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.56), leafMat);
      sw.position.set(lx, 1.65, -0.58);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.025, 0.02), leafLedMat);
      led.position.set(lx, 1.65, -0.295);
      fabricGroup.add(sw, led);
    }
    // 2x Spine Switches at y = 2.15
    for (const sx of [-0.65, 0.65]) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.18, 0.58), leafMat);
      sp.position.set(sx, 2.15, -0.58);
      const led = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.03, 0.02), spineLedMat);
      led.position.set(sx, 2.15, -0.285);
      fabricGroup.add(sp, led);
    }
    root.add(fabricGroup);
    exp.add(fabricGroup, new THREE.Vector3(0, 0.45, -0.15));
    tag(fabricGroup, { partId: 'cl_fabric', specKey: 'cl_fabric', targetMode: 'glm54_flow', label: '400G/800G Leaf-Spine 无损 RoCEv2/IB 交换网', subLabel: '同号 GPU 一跳直达 (< 2 μs) · 双击进入 GLM-5.4 沙盘' });
    interactiveGroups.set('cl_fabric', fabricGroup);

    // Optical Fiber Bundles: Rail-Optimized (GPU #g on Node 0 & Node 1 -> same Leaf Switch!)
    const railColors = [0x00f5d4, 0x38bdf8, 0xa855f7, 0xf59e0b];
    for (let r = 0; r < 4; r++) {
      const lx = -1.35 + r * 0.90;
      const col = railColors[r];
      // Connect pair from Node 0 and Node 1 to Leaf #r
      const n0x = -1.25 - 0.63 + r * 0.42;
      const n1x = 1.25 - 0.63 + r * 0.42;
      const c0 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(n0x, 0.28, -0.64), new THREE.Vector3((n0x + lx) / 2, 1.05, -0.82), new THREE.Vector3(lx - 0.14, 1.58, -0.58));
      const c1 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(n1x, 0.28, -0.64), new THREE.Vector3((n1x + lx) / 2, 1.05, -0.82), new THREE.Vector3(lx + 0.14, 1.58, -0.58));
      makeTube(root, c0, 0.011, col, 0.62);
      makeTube(root, c1, 0.011, col, 0.62);
      rdmaFlows.push(...makeParticleFlow(root, c0, 2, col, 0.018, 0.52).particles);
      rdmaFlows.push(...makeParticleFlow(root, c1, 2, col, 0.018, 0.52).particles);

      // Leaf -> Spine uplinks
      for (const sx of [-0.65, 0.65]) {
        const cs = new THREE.LineCurve3(new THREE.Vector3(lx, 1.73, -0.58), new THREE.Vector3(sx, 2.06, -0.58));
        makeTube(root, cs, 0.007, 0x38bdf8, 0.45);
      }
    }

    const callouts = [
      { id: 'cl_node0', specKey: 'cl_node0', label: 'Node 0 · 8× 6000D (672 GB)', pos: new THREE.Vector3(-1.25, 0.82, 0.45) },
      { id: 'cl_node1', specKey: 'cl_node1', label: 'Node 1 · 8× 6000D (双机 1.34 TB)', pos: new THREE.Vector3(1.25, 0.82, 0.45) },
      { id: 'cl_pcie_sw', specKey: 'cl_pcie_sw', label: '4× PCIe Gen5 Switch (P2P 64GB/s)', pos: new THREE.Vector3(-1.25, 0.34, -0.05) },
      { id: 'cl_nics', specKey: 'cl_nics', label: '8× 400G CX-7 (1:1 GPUDirect RDMA)', pos: new THREE.Vector3(1.25, 0.34, -0.82) },
      { id: 'cl_fabric', specKey: 'cl_fabric', mode: 'glm54_flow', label: '400G/800G Rail-Optimized Leaf-Spine', pos: new THREE.Vector3(0, 2.42, -0.58) }
    ];

    return {
      root,
      interactiveGroups,
      callouts,
      defaultExplode: 0.2,
      defaultCamera: { pos: new THREE.Vector3(0.1, 2.45, 4.45), target: new THREE.Vector3(0, 0.85, -0.15) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(0.1, 2.45, 4.45), target: new THREE.Vector3(0, 0.85, -0.15) },
        front: { pos: new THREE.Vector3(0, 1.15, 4.85), target: new THREE.Vector3(0, 0.85, 0) },
        rear: { pos: new THREE.Vector3(0, 1.35, -4.85), target: new THREE.Vector3(0, 0.95, -0.3) },
        side: { pos: new THREE.Vector3(4.85, 1.25, 0.2), target: new THREE.Vector3(0, 0.85, -0.1) },
        top: { pos: new THREE.Vector3(0, 5.4, 0.01), target: new THREE.Vector3(0, 0.5, -0.1) }
      },
      setExplode(a) { exp.apply(a); },
      setXRay(on) {
        for (const m of xrayTargets) m.material.opacity = on ? 0.05 : 0.16;
      },
      update(dt, flow1, flow2) {
        for (const p of p2pFlows) {
          p.mesh.visible = flow1;
          p.t = (p.t + dt * p.speed) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
        for (const p of rdmaFlows) {
          p.mesh.visible = flow2;
          p.t = (p.t + dt * p.speed) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 4: GLM-5.4 (753.99B) 32-GPU DEPLOYMENT, BATCH/LONG-TAIL & PD DISAGG
  // ===========================================================================
  function buildGlm54FlowView() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    // 1. Far Left: Ingress Smart Router & Radix Prefix Cache Tower (x = -2.45)
    const routerGroup = new THREE.Group();
    const routerCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.92, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x0c2d48, emissive: 0x0284c7, emissiveIntensity: 0.42, roughness: 0.3, metalness: 0.6 })
    );
    routerCore.position.set(-2.45, 0.52, 0);
    const radixGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.50, 0.08, 0.88),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    radixGlow.position.set(-2.45, 0.98, 0);
    routerGroup.add(routerCore, radixGlow);
    root.add(routerGroup);
    exp.add(routerGroup, new THREE.Vector3(-0.35, 0, 0));
    tag(routerGroup, { partId: 'glm_router', specKey: 'glm_router', label: '入口智能网关 & Radix Prefix Cache 调度', subLabel: '前缀缓存命中路由 · Chunked Prefill 切块 · 防长尾阻塞' });
    interactiveGroups.set('glm_router', routerGroup);

    // 2. Left-Center: PREFILL POOL (Node 0 & Node 1 = 16x RTX PRO 6000D, x = -1.15)
    const prefillGroup = new THREE.Group();
    const pCardMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.62, roughness: 0.25, metalness: 0.5 });
    const pRackFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 1.08, 1.38),
      new THREE.MeshStandardMaterial({ color: 0x2a1508, transparent: true, opacity: 0.22, depthWrite: false })
    );
    pRackFrame.position.set(-1.15, 0.56, 0);
    xrayTargets.push(pRackFrame);
    prefillGroup.add(pRackFrame);

    // Two 8-GPU servers stacked vertically inside Prefill Pool (PP Stage 0 bottom, PP Stage 1 top)
    for (let n = 0; n < 2; n++) {
      const ny = 0.18 + n * 0.46;
      const tray = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.03, 1.24), mats.chassisSteel);
      tray.position.set(-1.15, ny, 0);
      prefillGroup.add(tray);
      for (let g = 0; g < 8; g++) {
        const gx = -1.67 + g * 0.148;
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.26, 0.92), pCardMat);
        card.position.set(gx, ny + 0.15, 0);
        prefillGroup.add(card);
      }
    }
    // Floating Loop Core 2-Pass Ring above Prefill Pool (Prelude -> Loop x2 + Gate -> Coda)
    const loopRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.026, 12, 36),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.85 })
    );
    loopRing.rotation.x = Math.PI / 2;
    loopRing.position.set(-1.15, 1.24, 0);
    prefillGroup.add(loopRing);
    root.add(prefillGroup);
    exp.add(prefillGroup, new THREE.Vector3(-0.22, 0.08, 0));
    tag(prefillGroup, { partId: 'glm_prefill', specKey: 'glm_prefill', label: 'Prefill 池 (2×8卡 = 16卡 · TP8×PP2)', subLabel: '算力密集压 TTFT · 跑 106 步 (Loop×2) · 显式升维 kv_b_proj' });
    interactiveGroups.set('glm_prefill', prefillGroup);

    // 3. Center-Bottom: GLM-5.4 Three-Bank KV Cache Cube (Pool 1 / Pool 2 / Pool 3)
    const kvPoolsGroup = new THREE.Group();
    const p1Mat = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00bfa5, emissiveIntensity: 0.65, transparent: true, opacity: 0.88 });
    const p2Mat = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.65, transparent: true, opacity: 0.88 });
    const p3Mat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.65, transparent: true, opacity: 0.88 });
    const pool1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.42), p1Mat);
    pool1.position.set(0, 0.20, 0);
    const pool2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.34), p2Mat);
    pool2.position.set(0, 0.44, 0);
    const pool3 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.22), p3Mat);
    pool3.position.set(0, 0.60, 0);
    kvPoolsGroup.add(pool1, pool2, pool3);
    root.add(kvPoolsGroup);
    exp.add(kvPoolsGroup, new THREE.Vector3(0, -0.14, 0.35));
    tag(kvPoolsGroup, { partId: 'glm_kv_pools', specKey: 'glm_kv_pools', label: 'Three-Bank 物理 KV 池 (Pool 1/2/3)', subLabel: '79L×576d MLA + 22L×128d Indexer + 28L×128 SWA (1M 仅 24.97 GB)' });
    interactiveGroups.set('glm_kv_pools', kvPoolsGroup);

    // 4. Center-Top: 400G RDMA Layer-Wise KV Transfer Bridge (Mooncake / NIXL)
    const bridgeGroup = new THREE.Group();
    const bridgeCurves = [
      new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.46, 0.88, -0.25), new THREE.Vector3(0, 1.38, -0.25), new THREE.Vector3(0.46, 0.88, -0.25)),
      new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.46, 0.88, 0), new THREE.Vector3(0, 1.48, 0), new THREE.Vector3(0.46, 0.88, 0)),
      new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.46, 0.88, 0.25), new THREE.Vector3(0, 1.38, 0.25), new THREE.Vector3(0.46, 0.88, 0.25))
    ];
    for (const c of bridgeCurves) makeTube(bridgeGroup, c, 0.018, 0x00f5d4, 0.72);
    root.add(bridgeGroup);
    exp.add(bridgeGroup, new THREE.Vector3(0, 0.28, 0));
    tag(bridgeGroup, { partId: 'glm_kv_bridge', specKey: 'glm_kv_bridge', label: '400G RDMA 逐层异步 KV 传输桥', subLabel: '32K FP8 仅 1.47 GB (~33 ms) · 计算与传输流水线重叠' });
    interactiveGroups.set('glm_kv_bridge', bridgeGroup);

    // 5. Right-Center: DECODE POOL (Node 2 & Node 3 = 16x RTX PRO 6000D · AttnDP16 + EP16, x = +1.15)
    const decodeGroup = new THREE.Group();
    const dCardMat = new THREE.MeshStandardMaterial({ color: 0x76b900, emissive: 0x4d7c0f, emissiveIntensity: 0.58, roughness: 0.25, metalness: 0.5 });
    const hotExpertMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.75, roughness: 0.25 });
    const dRackFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 1.08, 1.38),
      new THREE.MeshStandardMaterial({ color: 0x102a14, transparent: true, opacity: 0.22, depthWrite: false })
    );
    dRackFrame.position.set(1.15, 0.56, 0);
    xrayTargets.push(dRackFrame);
    decodeGroup.add(dRackFrame);

    const decodeCards = [];
    for (let n = 0; n < 2; n++) {
      const ny = 0.18 + n * 0.46;
      const tray = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.03, 1.24), mats.chassisSteel);
      tray.position.set(1.15, ny, 0);
      decodeGroup.add(tray);
      for (let g = 0; g < 8; g++) {
        const gx = 0.63 + g * 0.148;
        const matClone = dCardMat.clone();
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.26, 0.92), matClone);
        card.position.set(gx, ny + 0.15, 0);
        decodeGroup.add(card);
        decodeCards.push(card);
      }
    }
    // Floating L78 EAGLE MTP Speculative Draft Halo above Decode Pool
    const mtpHalo = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({ color: 0x95e600, emissive: 0x76b900, emissiveIntensity: 0.85, wireframe: false })
    );
    mtpHalo.position.set(1.15, 1.28, 0);
    decodeGroup.add(mtpHalo);
    root.add(decodeGroup);
    exp.add(decodeGroup, new THREE.Vector3(0.22, 0.08, 0));
    tag(decodeGroup, { partId: 'glm_decode', specKey: 'glm_decode', label: 'Decode 池 (2×8卡 = 16卡 · AttnDP16+EP16)', subLabel: '每卡 16 完整专家 · Matrix Absorption + L78 EAGLE MTP' });
    interactiveGroups.set('glm_decode', decodeGroup);

    // Animated Data Streams for all 4 Scenarios
    const cIngress = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-2.20, 0.65, 0), new THREE.Vector3(-1.90, 0.95, 0.12), new THREE.Vector3(-1.65, 0.65, 0));
    const cEpA2A1 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.70, 0.86, -0.35), new THREE.Vector3(1.15, 1.18, 0), new THREE.Vector3(1.62, 0.36, 0.35));
    const cEpA2A2 = new THREE.QuadraticBezierCurve3(new THREE.Vector3(1.62, 0.86, -0.35), new THREE.Vector3(1.15, 1.18, 0), new THREE.Vector3(0.70, 0.36, 0.35));
    const cOutTokens = new THREE.LineCurve3(new THREE.Vector3(1.85, 0.68, 0), new THREE.Vector3(2.68, 0.68, 0));

    makeTube(root, cEpA2A1, 0.011, 0x95e600, 0.55);
    makeTube(root, cEpA2A2, 0.011, 0xa855f7, 0.55);

    const fIngress = makeParticleFlow(root, cIngress, 5, 0x38bdf8, 0.025, 0.65);
    const fKvBridge = [];
    for (const c of bridgeCurves) fKvBridge.push(...makeParticleFlow(root, c, 4, 0x00f5d4, 0.024, 0.72).particles);
    const fEpA2A = [
      ...makeParticleFlow(root, cEpA2A1, 5, 0x95e600, 0.022, 0.85).particles,
      ...makeParticleFlow(root, cEpA2A2, 5, 0xc084fc, 0.022, 0.85).particles
    ];
    const fOut = makeParticleFlow(root, cOutTokens, 6, 0x95e600, 0.022, 0.78);

    const callouts = [
      { id: 'glm_router', specKey: 'glm_router', label: '智能网关 & Radix Cache', pos: new THREE.Vector3(-2.45, 1.12, 0) },
      { id: 'glm_prefill', specKey: 'glm_prefill', label: 'Prefill 池 (16× 6000D · Loop×2)', pos: new THREE.Vector3(-1.15, 1.44, 0) },
      { id: 'glm_kv_bridge', specKey: 'glm_kv_bridge', label: '400G RDMA KV 桥 (32K ≈ 33ms)', pos: new THREE.Vector3(0, 1.66, 0) },
      { id: 'glm_kv_pools', specKey: 'glm_kv_pools', label: 'Pool 1/2/3 三大物理 KV 池', pos: new THREE.Vector3(0, 0.74, 0.35) },
      { id: 'glm_decode', specKey: 'glm_decode', label: 'Decode 池 (AttnDP16 + EP16 + MTP)', pos: new THREE.Vector3(1.15, 1.48, 0) }
    ];

    let animTime = 0;

    return {
      root,
      interactiveGroups,
      callouts,
      defaultExplode: 0.16,
      defaultCamera: { pos: new THREE.Vector3(0.05, 2.35, 4.95), target: new THREE.Vector3(0, 0.68, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(0.05, 2.35, 4.95), target: new THREE.Vector3(0, 0.68, 0) },
        front: { pos: new THREE.Vector3(0, 0.95, 5.25), target: new THREE.Vector3(0, 0.68, 0) },
        rear: { pos: new THREE.Vector3(0, 0.95, -5.25), target: new THREE.Vector3(0, 0.68, 0) },
        side: { pos: new THREE.Vector3(5.2, 1.2, 0.2), target: new THREE.Vector3(0, 0.68, 0) },
        top: { pos: new THREE.Vector3(0, 5.6, 0.01), target: new THREE.Vector3(0, 0.4, 0) }
      },
      setExplode(a) { exp.apply(a); },
      setXRay(on) {
        for (const m of xrayTargets) m.material.opacity = on ? 0.06 : 0.22;
      },
      update(dt, flow1, flow2) {
        animTime += dt;
        const sc = simState.glmScenario; // 'prefill' | 'decode' | 'batch_tail' | 'pd_disagg'

        loopRing.rotation.z = animTime * (sc === 'prefill' || sc === 'pd_disagg' ? 2.4 : 0.6);
        mtpHalo.rotation.y = animTime * (sc === 'decode' || sc === 'pd_disagg' ? 2.8 : 0.8);

        // Modulate visual intensity by active scenario
        pCardMat.emissiveIntensity = (sc === 'prefill' || sc === 'pd_disagg' || sc === 'batch_tail')
          ? 0.82 + Math.sin(animTime * 8) * 0.22
          : 0.16;

        decodeCards.forEach((card, idx) => {
          if (sc === 'batch_tail' && (idx === 3 || idx === 11)) {
            // Highlight MoE hotspot expert & long-tail straggler cards in pulsing red/amber!
            card.material.color.setHex(0xef4444);
            card.material.emissive.setHex(0xdc2626);
            card.material.emissiveIntensity = 0.8 + Math.sin(animTime * 11) * 0.35;
          } else {
            card.material.color.setHex(0x76b900);
            card.material.emissive.setHex(0x4d7c0f);
            card.material.emissiveIntensity = (sc === 'decode' || sc === 'pd_disagg' || sc === 'batch_tail')
              ? 0.68 + Math.sin(animTime * 6 + idx) * 0.18
              : 0.15;
          }
        });

        const showIngress = flow1 && (sc === 'prefill' || sc === 'batch_tail' || sc === 'pd_disagg');
        const showKv = (flow1 || flow2) && (sc === 'pd_disagg' || sc === 'prefill');
        const showEp = flow2 && (sc === 'decode' || sc === 'batch_tail' || sc === 'pd_disagg');
        const showOut = flow2 && (sc === 'decode' || sc === 'batch_tail' || sc === 'pd_disagg');

        for (const p of fIngress.particles) {
          p.mesh.visible = showIngress;
          p.t = (p.t + dt * (sc === 'batch_tail' ? 1.1 : 0.65)) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
        for (const p of fKvBridge) {
          p.mesh.visible = showKv;
          p.t = (p.t + dt * (sc === 'pd_disagg' ? 1.2 : 0.5)) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
        for (const p of fEpA2A) {
          p.mesh.visible = showEp;
          p.t = (p.t + dt * (sc === 'batch_tail' ? 1.35 : 0.85)) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
        for (const p of fOut.particles) {
          p.mesh.visible = showOut;
          p.t = (p.t + dt * (sc === 'decode' ? 1.1 : 0.85)) % 1;
          p.curve.getPoint(p.t, p.mesh.position);
        }
      }
    };
  }

  return {
    card: buildCardView(),
    die_sm: buildDieSmView(),
    cluster: buildClusterView(),
    glm54_flow: buildGlm54FlowView()
  };
}
