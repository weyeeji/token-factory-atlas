import * as THREE from 'three';
import { createCustomChipTexture, createBadgeTexture, createSiliconDieMaterial } from '../../utils/materials.js';
import {
  createBeveledBox,
  createSkivedFinArray,
  createVRMStageBank,
  createDieMLCCRing,
  createPCIeBracket,
  createPCIeGoldFingers,
  createTorxScrewCluster,
  createOSFPCageRow,
  createSmoothPipe
} from '../../utils/realisticParts.js';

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

// Procedural ENIG gold BGA footprint texture for the 2 unpopulated GDDR7 pads (84GB vs 96GB contrast)
function createUnpopulatedBGATexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#071b16';
  ctx.fillRect(0, 0, 256, 256);

  // Silkscreen outline
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 236, 236);

  // ENIG gold BGA pad matrix (10x10 with center depopulated channel)
  ctx.fillStyle = '#d9b14e';
  for (let r = 0; r < 10; r++) {
    for (let col = 0; col < 10; col++) {
      if (col >= 4 && col <= 5) continue;
      const px = 28 + col * 22;
      const py = 28 + r * 22;
      ctx.beginPath();
      ctx.arc(px, py, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle silkscreen reference label in center channel
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('GDDR7 DNP', 0, 6);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function buildRTX6000DViews(mats, simState) {
  // Custom Photorealistic PBR Chip & Badge Materials
  const gb202DieMat = createSiliconDieMaterial(
    'NVIDIA BLACKWELL',
    'GB202 · 6000D',
    '156 SM · 19,968 CUDA',
    '84GB GDDR7 · 128MB L2',
    '#76b900'
  );
  const gddr7ChipMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d121c,
    emissive: 0x001b22,
    emissiveIntensity: 0.22,
    metalness: 0.28,
    roughness: 0.32,
    clearcoat: 0.42,
    clearcoatRoughness: 0.24
  });
  const gddrUnderfillMat = new THREE.MeshStandardMaterial({
    color: 0x1e2530,
    metalness: 0.35,
    roughness: 0.58
  });
  const thermalPadMat = new THREE.MeshStandardMaterial({
    color: 0x5d7691,
    metalness: 0.04,
    roughness: 0.78
  });
  const unpopBgaMat = new THREE.MeshPhysicalMaterial({
    map: createUnpopulatedBGATexture(),
    metalness: 0.68,
    roughness: 0.32,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22
  });
  const pcieSwChipMat = new THREE.MeshPhysicalMaterial({
    map: createCustomChipTexture('BROADCOM', 'PEX89000', 'PCIE GEN5 SWITCH', 'P2P 64GB/s UNI', '#a855f7', false),
    metalness: 0.74,
    roughness: 0.22,
    clearcoat: 0.6
  });
  const nicChipMat = new THREE.MeshPhysicalMaterial({
    map: createCustomChipTexture('NVIDIA', 'CONNECTX-7', '400GbE / IB NDR', 'GPUDIRECT RDMA', '#00f5d4', false),
    metalness: 0.74,
    roughness: 0.22,
    clearcoat: 0.6
  });
  const cardBadgeMat = new THREE.MeshPhysicalMaterial({
    map: createBadgeTexture('NVIDIA RTX PRO 6000D', 'BLACKWELL GB202 · 84GB GDDR7 ECC · 400W', '#76b900'),
    roughness: 0.24,
    metalness: 0.62,
    clearcoat: 0.48,
    clearcoatRoughness: 0.16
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

    // Dimensions: Full-Height Full-Length Dual-Slot Passive Server Card (267mm x 111mm x 40mm)
    const L = 2.42, W = 1.02;

    // 1. CNC-Beveled Die-Cast Backplate + Stiffening Ribs + Rear Thermal Pads + Torx Fasteners
    const backplateGroup = new THREE.Group();
    const backplate = createBeveledBox(L, 0.024, W, 0.04, 0.008, mats.anodizedObsidian);
    backplate.position.set(0, 0.04, 0);
    backplateGroup.add(backplate);

    // Machined longitudinal structural stiffening ribs on outer backplate face
    for (const rz of [-0.34, -0.14, 0.14, 0.34]) {
      const rib = createBeveledBox(L - 0.22, 0.008, 0.028, 0.008, 0.002, mats.brushedDarkMetal);
      rib.position.set(0.02, 0.026, rz);
      backplateGroup.add(rib);
    }

    // Recessed GPU die rear MLCC pocket window on backplate underside
    const rearPocketFrame = createBeveledBox(0.36, 0.008, 0.36, 0.018, 0.003, mats.chassisSteel);
    rearPocketFrame.position.set(-0.10, 0.026, 0);
    const rearPocketInner = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.010, 0.30), mats.pcbBianca);
    rearPocketInner.position.set(-0.10, 0.027, 0);
    const rearDieCaps = createDieMLCCRing(0.11, 8, 0.022, mats);
    rearDieCaps.position.set(-0.10, 0, 0);
    backplateGroup.add(rearPocketFrame, rearPocketInner, rearDieCaps);

    // Signature NVIDIA champagne-gold recessed perimeter trim grooves
    const goldGrooveTop = createBeveledBox(L - 0.16, 0.010, 0.032, 0.010, 0.002, mats.nvGold);
    goldGrooveTop.position.set(0, 0.048, -W / 2 + 0.072);
    const goldGrooveBot = createBeveledBox(L - 0.16, 0.010, 0.024, 0.008, 0.002, mats.nvGold);
    goldGrooveBot.position.set(0, 0.048, W / 2 - 0.072);
    backplateGroup.add(goldGrooveTop, goldGrooveBot);

    // Full perimeter of countersunk Torx screws + 4 spring-loaded GPU X-clamp screws
    const bpScrewCoords = [];
    for (const sx of [-1.11, -0.68, -0.22, 0.24, 0.70, 1.11]) {
      bpScrewCoords.push([sx, 0.052, -W / 2 + 0.042]);
      bpScrewCoords.push([sx, 0.052, W / 2 - 0.042]);
    }
    bpScrewCoords.push([-1.11, 0.052, 0], [1.11, 0.052, 0]);
    // 4 GPU retention X-clamp fasteners
    for (const dx of [-0.21, 0.21]) {
      for (const dz of [-0.21, 0.21]) {
        bpScrewCoords.push([-0.10 + dx, 0.052, dz]);
      }
    }
    backplateGroup.add(createTorxScrewCluster(bpScrewCoords, 0.016, mats));

    // 14x Rear-side GDDR7 Clamshell FBGA Modules + Soft Silicone Thermal Pad Pillows
    const rearMemPos = [
      [-0.40, -0.36], [-0.25, -0.36], [-0.10, -0.36], [0.05, -0.36], [0.20, -0.36],
      [-0.40, 0.36], [-0.25, 0.36], [-0.10, 0.36], [0.05, 0.36], [0.20, 0.36],
      [-0.52, -0.18], [-0.52, 0.0], [-0.52, 0.18],
      [0.32, 0.0]
    ];
    for (const [mx, mz] of rearMemPos) {
      // Soft thermal pad pillow coupling rear GDDR7 to CNC backplate
      const pad = createBeveledBox(0.118, 0.022, 0.132, 0.012, 0.004, thermalPadMat);
      pad.position.set(mx, 0.072, mz);
      // Rear GDDR7 FBGA chip package + underfill rim
      const underfill = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.005, 0.130), gddrUnderfillMat);
      underfill.position.set(mx, 0.118, mz);
      const chip = createBeveledBox(0.110, 0.020, 0.124, 0.008, 0.003, gddr7ChipMat);
      chip.position.set(mx, 0.104, mz);
      backplateGroup.add(pad, underfill, chip);
    }
    tag(backplateGroup, { partId: 'card_pcb', specKey: 'card_pcb', label: '14 层高密度 HDI PCB & CNC 压铸背板', subLabel: '双面 14+14 GDDR7 Clamshell 布线 · 28 Gbps PAM3' });
    root.add(backplateGroup);
    exp.add(backplateGroup, new THREE.Vector3(0, -0.44, 0));

    // 2. Main 14-Layer High-Density HDI PCB + Authentic Stamped Stainless Dual-Slot Passive Exhaust Bracket
    const pcbGroup = new THREE.Group();
    const pcb = createBeveledBox(L - 0.04, 0.032, W - 0.04, 0.020, 0.004, mats.pcbBianca);
    pcb.position.set(0, 0.18, 0);
    pcbGroup.add(pcb);

    // Authentic stamped stainless dual-slot passive airflow I/O bracket (open exhaust louvers + mounting flange + tongue)
    const bracket = createPCIeBracket(0.42, W, mats, false);
    bracket.position.set(-L / 2 - 0.012, 0.335, 0);
    pcbGroup.add(bracket);

    // Board-level micro-details: BIOS SPI flash IC, PWM controller IC, and brass mounting standoffs
    const pwmIc = createBeveledBox(0.085, 0.012, 0.085, 0.006, 0.002, mats.darkPlastic);
    pwmIc.position.set(0.88, 0.202, -0.30);
    const spiIc = createBeveledBox(0.055, 0.010, 0.045, 0.004, 0.002, mats.darkPlastic);
    spiIc.position.set(-0.92, 0.201, 0.30);
    pcbGroup.add(pwmIc, spiIc);
    pcbGroup.add(createTorxScrewCluster([
      [-1.08, 0.200, -0.42], [-1.08, 0.200, 0.42],
      [1.08, 0.200, -0.42], [1.08, 0.200, 0.42]
    ], 0.018, mats));

    root.add(pcbGroup);
    exp.add(pcbGroup, new THREE.Vector3(0, 0, 0));
    tag(pcbGroup, { partId: 'card_pcb', specKey: 'card_pcb', label: '14 层高密度 HDI PCB & 金属背板', subLabel: '双面 14+14 GDDR7 Clamshell 布线 · 28 Gbps PAM3' });
    interactiveGroups.set('card_pcb', pcbGroup);

    // 3. Notched PCIe Gen5 x16 Individual Gold Fingers (+Z edge) + NO NVLink Marker (-Z edge)
    const pcieGroup = new THREE.Group();
    const goldFingers = createPCIeGoldFingers(0.92, mats);
    goldFingers.position.set(-0.34, 0.18, W / 2 + 0.032);
    // Explicit "NO NVLink" structural blanking plate on top edge (-Z)
    const noNvlinkFrame = createBeveledBox(0.48, 0.022, 0.042, 0.008, 0.003, mats.anodizedObsidian);
    noNvlinkFrame.position.set(-0.25, 0.198, -W / 2 + 0.034);
    const noNvlinkBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.010, 0.022),
      new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0xef4444, emissiveIntensity: 0.42, roughness: 0.45 })
    );
    noNvlinkBar.position.set(-0.25, 0.208, -W / 2 + 0.034);
    pcieGroup.add(goldFingers, noNvlinkFrame, noNvlinkBar);
    root.add(pcieGroup);
    exp.add(pcieGroup, new THREE.Vector3(0, -0.14, 0.24));
    tag(pcieGroup, { partId: 'card_pcie', specKey: 'card_pcie', targetMode: 'cluster', label: 'PCIe Gen5 x16 金手指 (❌ 无 NVLink!)', subLabel: '单向 64 GB/s · 双击查看多台 8卡互联拓扑' });
    interactiveGroups.set('card_pcie', pcieGroup);

    // 4. Iridescent Blackwell GB202 Monolithic Silicon Die + Chamfered Stainless Retention Shim + SMD MLCC Ring
    const dieGroup = new THREE.Group();
    // Stepped chamfered stainless steel retention shim framing the organic package
    const retentionShim = createBeveledBox(0.585, 0.026, 0.585, 0.022, 0.006, mats.chassisSteel);
    retentionShim.position.set(-0.10, 0.206, 0);
    // 4 raised stainless retention rim rails around substrate edge
    const rimSpecs = [
      [0.57, 0.012, 0.026, -0.10, 0.224, -0.272],
      [0.57, 0.012, 0.026, -0.10, 0.224, 0.272],
      [0.026, 0.012, 0.52, -0.372, 0.224, 0],
      [0.026, 0.012, 0.52, 0.172, 0.224, 0]
    ];
    for (const [rw, rh, rd, rx, ry, rz] of rimSpecs) {
      const rail = createBeveledBox(rw, rh, rd, 0.006, 0.002, mats.qdSteel);
      rail.position.set(rx, ry, rz);
      dieGroup.add(rail);
    }

    // Organic FC-BGA Package Substrate
    const pkgSubstrate = createBeveledBox(0.535, 0.024, 0.535, 0.014, 0.004, mats.b300Substrate);
    pkgSubstrate.position.set(-0.10, 0.214, 0);

    // Dense Golden SMD MLCC Bypass Capacitor Ring surrounding the bare GB202 die
    const mlccRing = createDieMLCCRing(0.222, 18, 0.230, mats);
    mlccRing.position.set(-0.10, 0, 0);

    // Beveled silicon die plinth + UV-accurate iridescent GB202 wafer top surface
    const diePlinth = createBeveledBox(0.368, 0.026, 0.368, 0.006, 0.004, mats.hbmStack);
    diePlinth.position.set(-0.10, 0.238, 0);
    const siliconDie = new THREE.Mesh(new THREE.BoxGeometry(0.356, 0.010, 0.356), gb202DieMat);
    siliconDie.position.set(-0.10, 0.252, 0);
    siliconDie.castShadow = true;

    // Subtle glowing green silicon perimeter accent
    const dieGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.382, 0.006, 0.382),
      new THREE.MeshBasicMaterial({ color: 0x76b900, transparent: true, opacity: 0.48 })
    );
    dieGlow.position.set(-0.10, 0.228, 0);

    dieGroup.add(retentionShim, pkgSubstrate, mlccRing, diePlinth, siliconDie, dieGlow);
    root.add(dieGroup);
    exp.add(dieGroup, new THREE.Vector3(0, 0.26, 0));
    tag(dieGroup, { partId: 'card_gb202', specKey: 'card_gb202', targetMode: 'die_sm', label: 'Blackwell GB202 裸晶 (156 SM)', subLabel: '19,968 CUDA · 624 Tensor Core · 128MB L2 · 双击钻入芯片内部' });
    interactiveGroups.set('card_gb202', dieGroup);

    // 5. 14x Detailed Front-Side GDDR7 ECC FBGA Chips + 2 Distinct Copper-Gold Unpopulated ENIG Solder Pads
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
      // Right column (+X): 1 active + 2 unpopulated ENIG BGA footprints (84GB vs 96GB!)
      { x: 0.32, z: 0.0, active: true },
      { x: 0.32, z: -0.18, active: false }, { x: 0.32, z: 0.18, active: false }
    ];
    const gddrAccentMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });

    for (const slot of frontMemSlots) {
      if (slot.active) {
        // Solder-ball underfill trim beneath FBGA package
        const underfill = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.006, 0.132), gddrUnderfillMat);
        underfill.position.set(slot.x, 0.199, slot.z);
        // Micro-chamfered GDDR7 FBGA epoxy body
        const pkg = createBeveledBox(0.113, 0.022, 0.127, 0.009, 0.003, gddr7ChipMat);
        pkg.position.set(slot.x, 0.213, slot.z);
        // Laser-etched markings stripe + Pin-1 gold indicator
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.003, 0.012), gddrAccentMat);
        strip.position.set(slot.x, 0.225, slot.z);
        const pin1 = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.003, 0.011), mats.nvGold);
        pin1.position.set(slot.x - 0.040, 0.225, slot.z - 0.045);
        gddrGroup.add(underfill, pkg, strip, pin1);
      } else {
        // Authentic unpopulated ENIG copper-gold BGA solder pad array (shows 84GB = 28 chips vs 96GB = 32 chips)
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.005, 0.128), unpopBgaMat);
        pad.position.set(slot.x, 0.199, slot.z);
        const padRim = createBeveledBox(0.120, 0.003, 0.134, 0.006, 0.001, mats.nvGold);
        padRim.position.set(slot.x, 0.197, slot.z);
        gddrGroup.add(padRim, pad);
      }
    }
    root.add(gddrGroup);
    exp.add(gddrGroup, new THREE.Vector3(0, 0.16, 0));
    tag(gddrGroup, { partId: 'card_gddr7', specKey: 'card_gddr7', targetMode: 'die_sm', label: '28× 3GB GDDR7 ECC (84 GB · 非 HBM!)', subLabel: '448-bit · ~1.57 TB/s (右留空焊位对比 96GB 版)' });
    interactiveGroups.set('card_gddr7', gddrGroup);

    // 6. 20-Phase Real VRM Power Delivery (Both Sides of GPU) + Detailed 12V-2x6 16-Pin Rear Power Receptacle
    const vrmGroup = new THREE.Group();
    // Primary Right-Side 10-Phase GPU Core VRM Bank (DrMOS facing GPU at -X, chokes center, polymer caps outer +X)
    const vrmRightMain = createVRMStageBank(10, 0.082, mats, 'z');
    vrmRightMain.position.set(0.57, 0.196, 0);
    vrmRightMain.rotation.y = Math.PI;
    // Secondary Right-Side 4-Phase Memory/Aux VRM Bank
    const vrmRightAux = createVRMStageBank(4, 0.086, mats, 'z');
    vrmRightAux.position.set(0.81, 0.196, 0.18);
    vrmRightAux.rotation.y = Math.PI;
    // Left-Side 6-Phase GPU Core & PCIe Rail VRM Bank (DrMOS facing GPU at +X)
    const vrmLeft = createVRMStageBank(6, 0.086, mats, 'z');
    vrmLeft.position.set(-0.84, 0.196, 0);
    vrmGroup.add(vrmRightMain, vrmRightAux, vrmLeft);

    // Detailed 16-Pin 12V-2x6 Rear Server Power Header Housing (+X rear edge)
    const pwrGroup = new THREE.Group();
    pwrGroup.position.set(1.07, 0.244, -0.10);
    const pwrHousing = createBeveledBox(0.155, 0.088, 0.225, 0.012, 0.005, mats.darkPlastic);
    const pwrCavity = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.066, 0.192), mats.ferriteDark);
    pwrCavity.position.set(0.068, 0, 0);
    const pwrLatch = createBeveledBox(0.095, 0.018, 0.056, 0.005, 0.002, mats.brushedDarkMetal);
    pwrLatch.position.set(0.01, 0.050, 0);
    pwrGroup.add(pwrHousing, pwrCavity, pwrLatch);

    // 12 Heavy Gold Power Pins (2 rows x 6 cols) + 4 Recessed Gold Sense Pins
    const pwrPinGeo = new THREE.BoxGeometry(0.042, 0.014, 0.014);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 6; c++) {
        const pin = new THREE.Mesh(pwrPinGeo, mats.nvGold);
        pin.position.set(0.072, -0.014 + r * 0.024, -0.070 + c * 0.028);
        pwrGroup.add(pin);
      }
    }
    const sensePinGeo = new THREE.BoxGeometry(0.032, 0.007, 0.007);
    for (let s = 0; s < 4; s++) {
      const spin = new THREE.Mesh(sensePinGeo, mats.nvGold);
      spin.position.set(0.068, 0.024, -0.030 + s * 0.020);
      pwrGroup.add(spin);
    }
    vrmGroup.add(pwrGroup);

    root.add(vrmGroup);
    exp.add(vrmGroup, new THREE.Vector3(0.24, 0.12, 0));
    tag(vrmGroup, { partId: 'card_vrm', specKey: 'card_vrm', label: '20 相 DrMOS VRM & 12V-2×6 尾部接口', subLabel: '400W TDP 低纹波大电流数字供电 · 铁素体电感 + 固态电容' });
    interactiveGroups.set('card_vrm', vrmGroup);

    // 7. Stepped Copper Vapor Chamber + 5 Bent Sintered Copper Heatpipes + 85-Fin Skived Aluminum Tunnel + CNC Obsidian/Gold Shroud
    const shroudGroup = new THREE.Group();

    // Stepped CNC Copper Vapor Chamber Cold Plate + Die Pedestal + VRM Thermal Plate
    const vaporBase = createBeveledBox(0.98, 0.034, 0.86, 0.034, 0.006, mats.copper);
    vaporBase.position.set(-0.10, 0.288, 0);
    const dieContactPad = createBeveledBox(0.42, 0.018, 0.42, 0.014, 0.004, mats.copper);
    dieContactPad.position.set(-0.10, 0.266, 0);
    const vrmColdBridge = createBeveledBox(0.32, 0.020, 0.78, 0.018, 0.004, mats.copper);
    vrmColdBridge.position.set(0.58, 0.284, 0);
    shroudGroup.add(vaporBase, dieContactPad, vrmColdBridge);

    // 5 Smooth Bent Sintered Copper Heatpipes snaking from Vapor Chamber through the 85-fin tunnel
    const pipeZOffsets = [-0.30, -0.15, 0.0, 0.15, 0.30];
    for (let i = 0; i < pipeZOffsets.length; i++) {
      const pz = pipeZOffsets[i];
      const archY = 0.385 + (i % 2 === 0 ? 0.032 : -0.012);
      const pts = [
        [-1.06, archY, pz * 1.04],
        [-0.72, archY + 0.015, pz * 0.96],
        [-0.36, 0.302, pz * 0.72],
        [-0.10, 0.296, pz * 0.62],
        [0.24, 0.306, pz * 0.78],
        [0.64, archY + 0.012, pz * 0.98],
        [1.06, archY, pz * 1.04]
      ];
      const { mesh: pipeMesh } = createSmoothPipe(pts, 0.016, mats.copper);
      shroudGroup.add(pipeMesh);
    }

    // 85-Fin Ultra-Thin Skived Linear-Flow Aluminum Heatsink Tunnel (front-to-back server airflow!)
    const finTunnel = createSkivedFinArray(2.18, 0.218, 0.88, 85, mats.alFin, 'x');
    finTunnel.position.set(0.0, 0.416, 0);
    shroudGroup.add(finTunnel);

    // Transverse brazed aluminum fin-stiffener tie bars across top of fin stack
    for (const bx of [-0.78, 0.0, 0.78]) {
      const tieBar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.89), mats.chassisSteel);
      tieBar.position.set(bx, 0.526, 0);
      shroudGroup.add(tieBar);
    }

    // Dedicated cloned shroud shell materials so X-Ray ghosts ONLY the shroud without affecting the backplate!
    const shroudShellMat = mats.anodizedObsidian.clone();
    const shroudInsetMat = mats.brushedDarkMetal.clone();
    const shroudGoldMat = mats.nvGold.clone();

    // Multi-Piece Open-Ended CNC-Beveled Matte-Obsidian Server Shroud (Open +X intake & -X exhaust!)
    const shroudTop = createBeveledBox(L, 0.030, W, 0.042, 0.009, shroudShellMat);
    shroudTop.position.set(0, 0.548, 0);
    const shroudCenterChannel = createBeveledBox(1.56, 0.010, 0.46, 0.024, 0.004, shroudInsetMat);
    shroudCenterChannel.position.set(0.04, 0.562, 0);

    // Left & Right Sculpted Side Walls (+Z and -Z) leaving front/rear airflow tunnel wide open
    const shroudFront = createBeveledBox(L - 0.02, 0.252, 0.032, 0.014, 0.006, shroudShellMat);
    shroudFront.position.set(0, 0.416, W / 2 - 0.016);
    const shroudBack = createBeveledBox(L - 0.02, 0.252, 0.032, 0.014, 0.006, shroudShellMat);
    shroudBack.position.set(0, 0.416, -W / 2 + 0.016);

    // Signature NVIDIA Champagne-Gold Anodized Perimeter Bezel Rails & Side Inlays
    const goldTopFrontRail = createBeveledBox(L - 0.08, 0.016, 0.028, 0.008, 0.003, shroudGoldMat);
    goldTopFrontRail.position.set(0, 0.558, W / 2 - 0.038);
    const goldTopBackRail = createBeveledBox(L - 0.08, 0.016, 0.028, 0.008, 0.003, shroudGoldMat);
    goldTopBackRail.position.set(0, 0.558, -W / 2 + 0.038);
    const goldSideFrontInlay = createBeveledBox(L - 0.26, 0.030, 0.010, 0.008, 0.002, shroudGoldMat);
    goldSideFrontInlay.position.set(0, 0.422, W / 2 + 0.001);
    const goldSideBackInlay = createBeveledBox(L - 0.26, 0.030, 0.010, 0.008, 0.002, shroudGoldMat);
    goldSideBackInlay.position.set(0, 0.422, -W / 2 - 0.001);

    // Front (+X) intake champagne-gold vertical corner cheek bezels framing the open 85-fin aluminum tunnel
    const intakeCheekL = createBeveledBox(0.024, 0.242, 0.038, 0.008, 0.003, shroudGoldMat);
    intakeCheekL.position.set(L / 2 - 0.012, 0.416, -W / 2 + 0.022);
    const intakeCheekR = createBeveledBox(0.024, 0.242, 0.038, 0.008, 0.003, shroudGoldMat);
    intakeCheekR.position.set(L / 2 - 0.012, 0.416, W / 2 - 0.022);

    // Engraved Metallic NVIDIA RTX PRO 6000D Nameplate inside Champagne-Gold Bezel
    const badgeBezel = createBeveledBox(1.22, 0.012, 0.31, 0.016, 0.003, shroudGoldMat);
    badgeBezel.position.set(0.04, 0.566, 0);
    const badgePlate = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.010, 0.27), cardBadgeMat);
    badgePlate.position.set(0.04, 0.571, 0);

    // Countersunk Torx screws securing top shroud cover
    const shroudScrews = createTorxScrewCluster([
      [-1.12, 0.564, -0.44], [-1.12, 0.564, 0.44],
      [0.0, 0.564, -0.44], [0.0, 0.564, 0.44],
      [1.12, 0.564, -0.44], [1.12, 0.564, 0.44]
    ], 0.015, mats);

    shroudGroup.add(
      shroudTop, shroudCenterChannel, shroudFront, shroudBack,
      goldTopFrontRail, goldTopBackRail, goldSideFrontInlay, goldSideBackInlay,
      intakeCheekL, intakeCheekR, badgeBezel, badgePlate, shroudScrews
    );
    xrayTargets.push(
      shroudTop, shroudCenterChannel, shroudFront, shroudBack,
      goldTopFrontRail, goldTopBackRail, goldSideFrontInlay, goldSideBackInlay
    );

    root.add(shroudGroup);
    exp.add(shroudGroup, new THREE.Vector3(0, 0.72, 0));
    tag(shroudGroup, { partId: 'card_shroud', specKey: 'card_shroud', label: '双槽 400W 均热板铜管铝鳍散热模组', subLabel: '均热板 + 5 热管 + 85 片铲齿铝鳍直通风道 · 前吸后排' });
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
      { id: 'card_vrm', specKey: 'card_vrm', label: '20 相 VRM · 400W 12V-2×6', pos: new THREE.Vector3(0.95, 0.36, -0.15) },
      { id: 'card_shroud', specKey: 'card_shroud', label: '双槽 400W 均热板 85 鳍直通导流罩', pos: new THREE.Vector3(0.25, 0.92, 0) }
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
        const seen = new Set();
        for (const m of xrayTargets) {
          if (seen.has(m.material)) continue;
          seen.add(m.material);
          m.material.transparent = on;
          m.material.opacity = on ? 0.20 : 1.0;
          m.material.depthWrite = !on;
          m.material.needsUpdate = true;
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
    // Beveled FC-BGA organic package substrate + machined stainless heatspreader bezel + MLCC ring
    const substrate = createBeveledBox(2.22, 0.056, 2.02, 0.045, 0.009, mats.b300Substrate);
    substrate.position.set(dieOffsetX, 0.025, 0);
    root.add(substrate);

    // Metallic stainless heatspreader perimeter bezel around substrate
    const bezelRails = [
      [2.24, 0.024, 0.055, dieOffsetX, 0.054, -0.985],
      [2.24, 0.024, 0.055, dieOffsetX, 0.054, 0.985],
      [0.055, 0.024, 1.94, dieOffsetX - 1.085, 0.054, 0],
      [0.055, 0.024, 1.94, dieOffsetX + 1.085, 0.054, 0]
    ];
    for (const [bw, bh, bd, bx, by, bz] of bezelRails) {
      const bRail = createBeveledBox(bw, bh, bd, 0.010, 0.003, mats.chassisSteel);
      bRail.position.set(bx, by, bz);
      root.add(bRail);
    }
    root.add(createTorxScrewCluster([
      [dieOffsetX - 1.03, 0.068, -0.93],
      [dieOffsetX + 1.03, 0.068, -0.93],
      [dieOffsetX - 1.03, 0.068, 0.93],
      [dieOffsetX + 1.03, 0.068, 0.93]
    ], 0.024, mats));

    // Iridescent monolithic GB202 silicon base floorplate (shimmers as camera orbits!)
    const siliconBaseMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d192b,
      metalness: 0.78,
      roughness: 0.13,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 1.0,
      iridescenceIOR: 1.78,
      iridescenceThicknessRange: [180, 540]
    });
    const siliconBase = createBeveledBox(1.56, 0.022, 1.56, 0.018, 0.004, siliconBaseMat);
    siliconBase.position.set(dieOffsetX, 0.060, 0.02);
    root.add(siliconBase);

    const dieMlccRing = createDieMLCCRing(0.84, 18, 0.058, mats);
    dieMlccRing.position.set(dieOffsetX, 0, 0);
    root.add(dieMlccRing);

    // 1. 14x 32-bit GDDR7 Memory Controllers + External GDDR7 Chips (Left & Right edges of Die)
    const mcGroup = new THREE.Group();
    const mcMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x00a8b5, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.65 });
    for (let i = 0; i < 7; i++) {
      const z = -0.66 + i * 0.22;
      // Left 7 MCs + 7 beveled GDDR7 FBGA packages
      const mcL = createBeveledBox(0.11, 0.08, 0.16, 0.010, 0.003, mcMat);
      mcL.position.set(dieOffsetX - 0.72, 0.095, z);
      const chipL = createBeveledBox(0.15, 0.058, 0.17, 0.012, 0.004, gddr7ChipMat);
      chipL.position.set(dieOffsetX - 0.94, 0.084, z);
      // Right 7 MCs + 7 beveled GDDR7 FBGA packages
      const mcR = createBeveledBox(0.11, 0.08, 0.16, 0.010, 0.003, mcMat);
      mcR.position.set(dieOffsetX + 0.72, 0.095, z);
      const chipR = createBeveledBox(0.15, 0.058, 0.17, 0.012, 0.004, gddr7ChipMat);
      chipR.position.set(dieOffsetX + 0.94, 0.084, z);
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

      // CNC-beveled 4U chassis floorpan, corner structural rails, rack ears & semi-transparent cover
      const base = createBeveledBox(W, 0.036, D, 0.028, 0.006, mats.anodizedObsidian);
      base.position.set(centerX, 0.018, 0);
      const mb = createBeveledBox(W - 0.12, 0.024, D - 0.14, 0.016, 0.004, mats.pcbBianca);
      mb.position.set(centerX, 0.048, 0);

      // 4U Vertical Aluminum Corner Posts + Front Rack-Mount Ears with Teal Thumb Latches
      for (const px of [-W / 2 + 0.022, W / 2 - 0.022]) {
        for (const pz of [-D / 2 + 0.022, D / 2 - 0.022]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.032, H, 0.032), mats.chassisSteel);
          post.position.set(centerX + px, H / 2 + 0.02, pz);
          nodeGroup.add(post);
        }
        const ear = createBeveledBox(0.065, H * 0.88, 0.022, 0.006, 0.002, mats.chassisSteel);
        ear.position.set(centerX + px + (px < 0 ? -0.04 : 0.04), H / 2 + 0.02, D / 2 - 0.01);
        const latch = createBeveledBox(0.032, 0.10, 0.036, 0.006, 0.002, mats.tealLatch);
        latch.position.set(centerX + px + (px < 0 ? -0.045 : 0.045), H / 2 + 0.02, D / 2 + 0.014);
        nodeGroup.add(ear, latch);
      }
      // Front Top Brushed Bezel Bar with Server Health LEDs
      const topFrontBar = createBeveledBox(W - 0.04, 0.048, 0.038, 0.008, 0.003, mats.brushedDarkMetal);
      topFrontBar.position.set(centerX, H - 0.005, D / 2 - 0.018);
      const statusLed1 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 0.012), mats.nvGreenEmissive);
      statusLed1.position.set(centerX - W / 2 + 0.14, H - 0.005, D / 2 + 0.004);
      const statusLed2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 0.012), mats.ledBlue);
      statusLed2.position.set(centerX - W / 2 + 0.21, H - 0.005, D / 2 + 0.004);
      nodeGroup.add(topFrontBar, statusLed1, statusLed2);

      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(W - 0.01, H, D - 0.01),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, transparent: true, opacity: 0.14, roughness: 0.28, depthWrite: false })
      );
      shell.position.set(centerX, H / 2 + 0.02, 0);
      xrayTargets.push(shell);
      nodeGroup.add(base, mb, shell);

      // Dual-Socket Host CPUs with Skived Aluminum Heatsinks + DDR5 DIMM Banks (Rear half: z = -0.36)
      for (const cx of [-0.42, 0.42]) {
        const cpuBase = createBeveledBox(0.24, 0.022, 0.28, 0.012, 0.003, mats.copper);
        cpuBase.position.set(centerX + cx, 0.072, -0.36);
        const cpuFins = createSkivedFinArray(0.23, 0.085, 0.27, 16, mats.alFin, 'z');
        cpuFins.position.set(centerX + cx, 0.125, -0.36);
        nodeGroup.add(cpuBase, cpuFins);
        for (const dx of [-0.175, -0.145, 0.145, 0.175]) {
          const dimm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.078, 0.26), mats.anodizedObsidian);
          dimm.position.set(centerX + cx + dx, 0.10, -0.36);
          nodeGroup.add(dimm);
        }
      }

      // 4x Broadcom PEX89000 PCIe Gen5 Switches (Dual-Root 4+4: 2 switches per CPU tree)
      for (let s = 0; s < 4; s++) {
        const sx = centerX - 0.63 + s * 0.42;
        const swPkg = createBeveledBox(0.20, 0.020, 0.20, 0.010, 0.003, mats.b300Substrate);
        swPkg.position.set(sx, 0.070, -0.02);
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.036, 0.17), pcieSwChipMat);
        sw.position.set(sx, 0.092, -0.02);
        pcieSwGroup.add(swPkg, sw);

        // Local P2P bridge curve between the 2 GPUs sharing this PCIe Switch
        const g1 = new THREE.Vector3(sx - 0.08, 0.32, 0.36);
        const g2 = new THREE.Vector3(sx + 0.08, 0.32, 0.36);
        const cP2P = new THREE.QuadraticBezierCurve3(g1, new THREE.Vector3(sx, 0.16, 0.05), g2);
        makeTube(root, cP2P, 0.008, 0xa855f7, 0.65);
        p2pFlows.push(...makeParticleFlow(root, cP2P, 2, 0xc084fc, 0.014, 0.7).particles);
      }

      // 8x Vertically Mounted Gold-Accented Passive RTX PRO 6000D Dual-Slot PCIe Cards (Front half: z = +0.36)
      for (let g = 0; g < 8; g++) {
        const gx = centerX - 0.735 + g * 0.21;
        const cardBody = createBeveledBox(0.082, 0.44, 0.64, 0.012, 0.004, mats.anodizedObsidian);
        cardBody.position.set(gx, 0.295, 0.36);
        // Signature champagne-gold anodized perimeter rail along top of card
        const goldRail = createBeveledBox(0.086, 0.024, 0.61, 0.006, 0.002, mats.nvGold);
        goldRail.position.set(gx, 0.522, 0.36);
        // Subtle green Blackwell status accent + exposed passive aluminum intake fin face at +Z
        const greenStrip = new THREE.Mesh(
          new THREE.BoxGeometry(0.024, 0.010, 0.44),
          mats.nvGreenEmissive
        );
        greenStrip.position.set(gx, 0.536, 0.36);
        const frontFinMouth = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.34, 0.016), mats.alFin);
        frontFinMouth.position.set(gx, 0.295, 0.678);
        const rearPwrPlug = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.064, 0.036), mats.darkPlastic);
        rearPwrPlug.position.set(gx, 0.43, 0.032);
        nodeGroup.add(cardBody, goldRail, greenStrip, frontFinMouth, rearPwrPlug);

        // 1:1 Paired 400G ConnectX-7/8 NIC at Rear (z = -0.62) — Rail-Optimized!
        const nic = createBeveledBox(0.064, 0.16, 0.20, 0.008, 0.003, mats.anodizedObsidian);
        nic.position.set(gx, 0.195, -0.58);
        const nicDie = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.12, 0.14), nicChipMat);
        nicDie.position.set(gx, 0.195, -0.58);
        nicAllGroup.add(nic, nicDie);
      }

      // Rear ConnectX-7 8-Port 400G OSFP Optical Transceiver Cage Bank (facing -Z rear I/O!)
      const rearOsfpBank = createOSFPCageRow(8, 0.21, mats, 0x00f5d4);
      rearOsfpBank.position.set(centerX, 0.195, -0.71);
      rearOsfpBank.rotation.y = Math.PI;
      nicAllGroup.add(rearOsfpBank);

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

    // Overhead 400G/800G Rail-Optimized Leaf-Spine Switch Fabric with Realistic OSFP Cage Banks
    const fabricGroup = new THREE.Group();
    const leafLedMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    const spineLedMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    // 4x Leaf Switches (Rails) at y = 1.65
    for (let l = 0; l < 4; l++) {
      const lx = -1.35 + l * 0.90;
      const sw = createBeveledBox(0.78, 0.16, 0.56, 0.020, 0.005, mats.anodizedObsidian);
      sw.position.set(lx, 1.65, -0.58);
      const osfpFront = createOSFPCageRow(6, 0.11, mats, 0x00f5d4);
      osfpFront.position.set(lx, 1.64, -0.34);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.016, 0.014), leafLedMat);
      led.position.set(lx, 1.71, -0.295);
      fabricGroup.add(sw, osfpFront, led);
    }
    // 2x Spine Switches at y = 2.15
    for (const sx of [-0.65, 0.65]) {
      const sp = createBeveledBox(1.06, 0.18, 0.58, 0.022, 0.005, mats.anodizedObsidian);
      sp.position.set(sx, 2.15, -0.58);
      const spOsfp = createOSFPCageRow(8, 0.115, mats, 0x38bdf8);
      spOsfp.position.set(sx, 2.14, -0.33);
      const led = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.018, 0.014), spineLedMat);
      led.position.set(sx, 2.22, -0.285);
      fabricGroup.add(sp, spOsfp, led);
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
