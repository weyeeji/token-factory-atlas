import * as THREE from 'three';
import { createCustomChipTexture, createBadgeTexture, createSiliconDieMaterial } from '../../utils/materials.js';
import {
  createBeveledBox,
  createVRMStageBank,
  createDieMLCCRing,
  createTorxScrewCluster,
  createUQDValve,
  createOSFPCageRow,
  createSmoothPipe
} from '../../utils/realisticParts.js';

// Museum-Grade 3D Interactive Studio Models for Google Cloud TPU v7 Ironwood (TPU7x)
// Aesthetic Palette: Google Blue (#4285f4) / Electric Cyan (#06b6d4) / Warm Gold (#f59e0b)
// 4 Interactive Views:
//   1. torus_cube  — 64-Chip 4×4×4 3D Torus Cube Rack (64 glowing TPU7x nodes, X/Y/Z axis ICI links, wrap-around torus arcs, liquid-cooled rack frame & CDU manifolds)
//   2. ocs_pod     — 9,216-Chip (144-Rack) SuperPod + MEMS Optical Circuit Switch (OCS) Mirror Fabric (multiple 4×4×4 cube racks stitched via glowing optical fibers into elevated MEMS mirror switch towers!)
//   3. tpu_board   — 4-Chip Liquid-Cooled Ironwood Tray / PCB (4× TPU7x packages, copper micro-channel cold plates, ICI connectors, 2-NUMA custom host & 100 Gb/s/chip DCN links)
//   4. chiplet_die — Ironwood Dual-Chiplet Package Exploded View (2× compute dies = 2× TensorCores + 4× SparseCores, 8× HBM3e stacks = 192 GiB @ 7,380 GB/s, 6-axis ICI 1,200 GB/s bi SerDes)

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

export function buildIronwoodViews(mats) {
  // Signature Google TPU v7 Ironwood PBR Materials
  const gBlue = new THREE.MeshStandardMaterial({
    color: 0x4285f4, emissive: 0x1d4ed8, emissiveIntensity: 0.62, metalness: 0.45, roughness: 0.24
  });
  const gBlueGlow = new THREE.MeshStandardMaterial({
    color: 0x60a5fa, emissive: 0x4285f4, emissiveIntensity: 1.35, metalness: 0.2, roughness: 0.2
  });
  const gCyan = new THREE.MeshStandardMaterial({
    color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.72, metalness: 0.35, roughness: 0.22
  });
  const gGold = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.65, metalness: 0.68, roughness: 0.22
  });
  const memsMirrorMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.38, metalness: 0.96, roughness: 0.08
  });
  const googleSlate = new THREE.MeshPhysicalMaterial({
    color: 0x1b2434, metalness: 0.84, roughness: 0.30, clearcoat: 0.18, clearcoatRoughness: 0.36
  });
  const googleAnodized = new THREE.MeshPhysicalMaterial({
    color: 0x2a364c, metalness: 0.88, roughness: 0.24, clearcoat: 0.25, clearcoatRoughness: 0.28
  });
  const glassDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd, metalness: 0.1, roughness: 0.12, transparent: true, opacity: 0.22, depthWrite: false
  });
  const pcbBlue = new THREE.MeshPhysicalMaterial({
    color: 0x0a2142, metalness: 0.28, roughness: 0.34, clearcoat: 0.62, clearcoatRoughness: 0.16
  });
  const siliconInterposer = new THREE.MeshPhysicalMaterial({
    color: 0x142238, metalness: 0.82, roughness: 0.18, clearcoat: 0.55, clearcoatRoughness: 0.14
  });
  const fiberYellowMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308, emissive: 0x854d0e, emissiveIntensity: 0.25, metalness: 0.12, roughness: 0.34, clearcoat: 0.45
  });
  const fiberAquaMat = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 0.28, metalness: 0.12, roughness: 0.32, clearcoat: 0.45
  });
  const braidedHoseMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c2533, metalness: 0.55, roughness: 0.42, clearcoat: 0.22
  });
  const hbmSpacerMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1, metalness: 0.92, roughness: 0.20
  });

  const tpu7xDieMat = createSiliconDieMaterial('GOOGLE CLOUD', 'TPU v7 IRONWOOD', '4,614 TF FP8 DENSE', '192 GiB HBM3e · 7.38TB/s', '#4285f4');
  const tensorCoreMat = createSiliconDieMaterial('IRONWOOD', 'TENSORCORE', 'MXU + VPU · DENSE', '2,307 TF FP8 / DIE', '#60a5fa');
  const sparseCoreMat = createSiliconDieMaterial('TPU7x', 'SPARSECORE', 'MoE / EMBEDDING', 'IRREGULAR MEMORY', '#f59e0b');
  const hostCpuMat = new THREE.MeshPhysicalMaterial({
    map: createCustomChipTexture('GOOGLE', 'CUSTOM HOST', '2-NUMA · 4× TPU7x', '400 Gb/s DCN', '#38bdf8', true),
    metalness: 0.88, roughness: 0.22, clearcoat: 0.18
  });
  const badgeIronwoodMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('GOOGLE CLOUD', 'TPU v7 IRONWOOD · 4×4×4 TORUS', '#4285f4'),
    roughness: 0.32, metalness: 0.45
  });
  const badgeOcsMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('MEMS OCS', 'OPTICAL CIRCUIT SWITCH · 9,216 TPU', '#f59e0b'),
    roughness: 0.3, metalness: 0.5
  });

  // ===========================================================================
  // VIEW 1: 64-CHIP 4×4×4 3D TORUS CUBE RACK (THE SHOWSTOPPER!)
  // 64 glowing TPU7x nodes in 4×4×4 lattice + X/Y/Z ICI links + wrap-around torus arcs + liquid-cooled rack frame & CDU
  // ===========================================================================
  function buildTorusCube() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    const RACK_W = 1.66, RACK_H = 2.38, RACK_D = 1.66;
    const CENTER_Y = 1.18;
    const STEP = 0.34;
    const coord = (i) => (i - 1.5) * STEP;

    // 1. Liquid-Cooled Rack Frame (beveled plinth, top-mounted stainless drip pan, corner posts, 4× shelf rails)
    const rackGroup = new THREE.Group();
    const plinth = createBeveledBox(RACK_W, 0.09, RACK_D, 0.04, 0.012, googleSlate);
    plinth.position.set(0, 0.045, 0);
    rackGroup.add(plinth);

    const topCap = createBeveledBox(RACK_W, 0.10, RACK_D, 0.04, 0.012, googleSlate);
    topCap.position.set(0, RACK_H - 0.05, 0);
    rackGroup.add(topCap);

    // Authentic Top-Mounted Stainless Steel Drip Pan (Google liquid-cooled rack leak-containment tray!)
    const dripPanGroup = new THREE.Group();
    dripPanGroup.position.set(0, RACK_H + 0.008, 0);
    const dripBase = createBeveledBox(RACK_W + 0.06, 0.018, RACK_D + 0.06, 0.03, 0.004, mats.chassisSteel);
    dripPanGroup.add(dripBase);
    const lipH = 0.052, lipT = 0.018;
    const lipF = new THREE.Mesh(new THREE.BoxGeometry(RACK_W + 0.06, lipH, lipT), mats.chassisSteel);
    lipF.position.set(0, lipH / 2, (RACK_D + 0.06) / 2 - lipT / 2);
    const lipB = new THREE.Mesh(new THREE.BoxGeometry(RACK_W + 0.06, lipH, lipT), mats.chassisSteel);
    lipB.position.set(0, lipH / 2, -(RACK_D + 0.06) / 2 + lipT / 2);
    const lipL = new THREE.Mesh(new THREE.BoxGeometry(lipT, lipH, RACK_D + 0.024), mats.chassisSteel);
    lipL.position.set(-(RACK_W + 0.06) / 2 + lipT / 2, lipH / 2, 0);
    const lipR = new THREE.Mesh(new THREE.BoxGeometry(lipT, lipH, RACK_D + 0.024), mats.chassisSteel);
    lipR.position.set((RACK_W + 0.06) / 2 - lipT / 2, lipH / 2, 0);
    dripPanGroup.add(lipF, lipB, lipL, lipR);
    // Stainless pan floor stiffening ribs + rear corner drain spouts + Torx corner fasteners
    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(RACK_W - 0.14, 0.010, 0.018), mats.qdSteel);
      rib.position.set(0, 0.012, r * 0.28);
      dripPanGroup.add(rib);
    }
    for (const sx of [-1, 1]) {
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.08, 12), mats.qdSteel);
      spout.rotation.x = Math.PI / 2;
      spout.position.set(sx * (RACK_W / 2 - 0.18), 0.022, -(RACK_D / 2 + 0.055));
      dripPanGroup.add(spout);
    }
    const dripScrews = createTorxScrewCluster([
      [-RACK_W / 2 + 0.06, 0.014, -RACK_D / 2 + 0.06],
      [RACK_W / 2 - 0.06, 0.014, -RACK_D / 2 + 0.06],
      [-RACK_W / 2 + 0.06, 0.014, RACK_D / 2 - 0.06],
      [RACK_W / 2 - 0.06, 0.014, RACK_D / 2 - 0.06]
    ], 0.016, mats);
    dripPanGroup.add(dripScrews);
    rackGroup.add(dripPanGroup);

    const headerBadge = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.03), badgeIronwoodMat);
    headerBadge.position.set(0, RACK_H - 0.048, RACK_D / 2 + 0.018);
    rackGroup.add(headerBadge);

    // 4 Corner Structural Columns + Google Blue Accent Strips + Side Cable Raceways
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const col = createBeveledBox(0.072, RACK_H, 0.072, 0.014, 0.006, googleAnodized);
        col.position.set(sx * (RACK_W / 2 - 0.036), RACK_H / 2, sz * (RACK_D / 2 - 0.036));
        rackGroup.add(col);
        if (sz === 1) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.015, RACK_H - 0.22, 0.018), gBlueGlow);
          strip.position.set(sx * (RACK_W / 2 - 0.008), RACK_H / 2, RACK_D / 2 + 0.004);
          rackGroup.add(strip);
        }
      }
    }

    // 4 Horizontal Shelf Guide Trays + Machined Front Crossbars (16 hosts × 4 chips in 4 vertical layers)
    for (let ly = 0; ly < 4; ly++) {
      const y = CENTER_Y + coord(ly) - 0.062;
      const shelfRing = new THREE.Mesh(new THREE.BoxGeometry(RACK_W - 0.16, 0.012, RACK_D - 0.16), glassDomeMat);
      shelfRing.position.set(0, y, 0);
      const frontRail = new THREE.Mesh(new THREE.BoxGeometry(RACK_W - 0.14, 0.022, 0.032), googleAnodized);
      frontRail.position.set(0, y, RACK_D / 2 - 0.045);
      rackGroup.add(shelfRing, frontRail);
    }

    // X-Ray translucent side panels
    const sideShieldL = new THREE.Mesh(new THREE.BoxGeometry(0.014, RACK_H - 0.2, RACK_D - 0.14), glassDomeMat);
    sideShieldL.position.set(-RACK_W / 2 + 0.01, RACK_H / 2, 0);
    const sideShieldR = new THREE.Mesh(new THREE.BoxGeometry(0.014, RACK_H - 0.2, RACK_D - 0.14), glassDomeMat);
    sideShieldR.position.set(RACK_W / 2 - 0.01, RACK_H / 2, 0);
    rackGroup.add(sideShieldL, sideShieldR);
    xrayTargets.push(sideShieldL, sideShieldR, topCap);

    root.add(rackGroup);
    exp.add(topCap, new THREE.Vector3(0, 0.45, 0));
    exp.add(dripPanGroup, new THREE.Vector3(0, 0.62, 0));
    exp.add(sideShieldL, new THREE.Vector3(-0.48, 0, 0));
    exp.add(sideShieldR, new THREE.Vector3(0.48, 0, 0));
    tag(rackGroup, { partId: 'torus_rack_frame', specKey: 'iw_liquid_rack', targetMode: 'tpu_board', label: '全液冷 64芯魔方机柜框架', subLabel: '16× 定制主机托盘 (4芯/主机) · 顶部不锈钢接水盘 · 双击拆解 4芯托盘' });
    interactiveGroups.set('torus_rack_frame', rackGroup);

    // 2. Heavy 416V Power Shelf, Base Battery Backup Units (BBUs), Liquid CDU & Stäubli UQD Manifolds
    const cduGroup = new THREE.Group();

    // Base Battery Backup Units (BBUs) Bay (y = 0.10..0.28): 4× hot-swap modular BBU packs
    const bbuChassis = createBeveledBox(RACK_W - 0.16, 0.17, RACK_D - 0.18, 0.025, 0.008, googleSlate);
    bbuChassis.position.set(0, 0.185, 0);
    cduGroup.add(bbuChassis);
    for (let b = 0; b < 4; b++) {
      const bx = -0.52 + b * 0.346;
      const bbuPack = createBeveledBox(0.31, 0.135, 0.06, 0.012, 0.004, googleAnodized);
      bbuPack.position.set(bx, 0.185, RACK_D / 2 - 0.085);
      const bbuVent = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.072, 0.015), mats.bezelVent);
      bbuVent.position.set(bx, 0.182, RACK_D / 2 - 0.052);
      const bbuHandle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.016, 0.032), mats.chassisSteel);
      bbuHandle.position.set(bx, 0.140, RACK_D / 2 - 0.042);
      const bbuLed = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.014), mats.nvGreenEmissive);
      bbuLed.position.set(bx + 0.105, 0.232, RACK_D / 2 - 0.052);
      cduGroup.add(bbuPack, bbuVent, bbuHandle, bbuLed);
    }

    // Heavy 416V AC/48V DC Power Shelf + CDU Pump Control Module (y = 0.29..0.47)
    const pwrShelf = createBeveledBox(RACK_W - 0.16, 0.16, RACK_D - 0.18, 0.025, 0.008, googleAnodized);
    pwrShelf.position.set(0, 0.375, 0);
    cduGroup.add(pwrShelf);
    for (let p = 0; p < 6; p++) {
      const px = -0.575 + p * 0.23;
      const rect = createBeveledBox(0.20, 0.125, 0.055, 0.01, 0.004, mats.brushedDarkMetal);
      rect.position.set(px, 0.375, RACK_D / 2 - 0.085);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.072, 0.014), mats.bezelVent);
      vent.position.set(px, 0.372, RACK_D / 2 - 0.054);
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.095, 0.028), p < 2 ? mats.ledBlue : gGold);
      latch.position.set(px - 0.082, 0.375, RACK_D / 2 - 0.048);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.010, 0.014), p < 2 ? mats.ledBlue : mats.ledAmber);
      led.position.set(px + 0.062, 0.422, RACK_D / 2 - 0.054);
      cduGroup.add(rect, vent, latch, led);
    }

    // Vertical Supply (Anodized Blue) & Return (Anodized Red) Liquid Manifolds on right pillar + Heavy 416V Busbar on left
    const manifoldGeo = new THREE.CylinderGeometry(0.036, 0.036, RACK_H - 0.36, 18);
    const supplyPipe = new THREE.Mesh(manifoldGeo, mats.coolantBlue);
    supplyPipe.position.set(RACK_W / 2 + 0.065, CENTER_Y, 0.26);
    const returnPipe = new THREE.Mesh(manifoldGeo, mats.coolantRed);
    returnPipe.position.set(RACK_W / 2 + 0.065, CENTER_Y, -0.26);
    // CNC end-caps and clamp collars on manifolds
    for (const mz of [0.26, -0.26]) {
      for (const my of [0.20, RACK_H - 0.16]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.045, 16), mats.qdSteel);
        cap.position.set(RACK_W / 2 + 0.065, my, mz);
        cduGroup.add(cap);
      }
      for (const my of [0.55, 1.18, 1.82]) {
        const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.088), mats.chassisSteel);
        clamp.position.set(RACK_W / 2 + 0.035, my, mz);
        cduGroup.add(clamp);
      }
    }
    const busbarPipe = createBeveledBox(0.048, RACK_H - 0.36, 0.14, 0.012, 0.004, mats.busbarSilverCopper);
    busbarPipe.position.set(-RACK_W / 2 - 0.058, CENTER_Y, 0);
    cduGroup.add(supplyPipe, returnPipe, busbarPipe);

    // Real Stäubli Active Flow-Control UQD Quick-Disconnect Valves + Braided Feeder Hoses at each of the 4 torus layers!
    for (let ly = 0; ly < 4; ly++) {
      const y = CENTER_Y + coord(ly);
      const uqdBlue = createUQDValve(0x0284c7, 1.05, mats);
      uqdBlue.rotation.z = Math.PI / 2;
      uqdBlue.position.set(RACK_W / 2 + 0.045, y, 0.26);
      const uqdRed = createUQDValve(0xe11d48, 1.05, mats);
      uqdRed.rotation.z = Math.PI / 2;
      uqdRed.position.set(RACK_W / 2 + 0.045, y, -0.26);
      cduGroup.add(uqdBlue, uqdRed);

      // Smooth braided feeder hose bridging each UQD valve into the layer cold-plate rail
      const { mesh: hoseIn } = createSmoothPipe([
        [RACK_W / 2 - 0.055, y, 0.26],
        [RACK_W / 2 - 0.14, y - 0.03, 0.30],
        [RACK_W / 2 - 0.24, y - 0.04, 0.38]
      ], 0.014, braidedHoseMat);
      const { mesh: hoseOut } = createSmoothPipe([
        [RACK_W / 2 - 0.055, y, -0.26],
        [RACK_W / 2 - 0.14, y - 0.03, -0.30],
        [RACK_W / 2 - 0.24, y - 0.04, -0.38]
      ], 0.014, braidedHoseMat);
      cduGroup.add(hoseIn, hoseOut);
    }
    root.add(cduGroup);
    exp.add(cduGroup, new THREE.Vector3(0.32, -0.06, 0));
    tag(cduGroup, { partId: 'torus_cdu_manifolds', specKey: 'iw_cdu_power', label: '416V 电源框/BBU、液冷歧管 & Stäubli UQD 阀', subLabel: '均值 ~69.4 kW/柜 · 峰值 High TDP >100 kW · <15ms 功耗封顶' });
    interactiveGroups.set('torus_cdu_manifolds', cduGroup);

    // 3. THE 64-CHIP 4×4×4 3D TORUS LATTICE!
    const latticeGroup = new THREE.Group();
    const nodeGeo = new THREE.BoxGeometry(0.125, 0.068, 0.125);
    const capGeo = new THREE.BoxGeometry(0.106, 0.018, 0.106);
    const hbmRimGeo = new THREE.BoxGeometry(0.138, 0.022, 0.088);

    for (let ix = 0; ix < 4; ix++) {
      for (let iy = 0; iy < 4; iy++) {
        for (let iz = 0; iz < 4; iz++) {
          const nodeWrap = new THREE.Group();
          const px = coord(ix);
          const py = CENTER_Y + coord(iy);
          const pz = coord(iz);
          nodeWrap.position.set(px, py, pz);

          const body = new THREE.Mesh(nodeGeo, tpu7xDieMat);
          body.castShadow = true;
          const glowCap = new THREE.Mesh(capGeo, gBlueGlow);
          glowCap.position.y = 0.042;
          const hbmRim = new THREE.Mesh(hbmRimGeo, gCyan);
          hbmRim.position.y = -0.008;
          nodeWrap.add(body, glowCap, hbmRim);

          latticeGroup.add(nodeWrap);
          // Smooth radial + vertical layer explosion so users can peer deep inside the 4×4×4 cube!
          exp.add(nodeWrap, new THREE.Vector3(px * 0.62, (iy - 1.5) * 0.24, pz * 0.62));
        }
      }
    }
    root.add(latticeGroup);
    tag(latticeGroup, { partId: 'torus_lattice', specKey: 'iw_torus_nodes', targetMode: 'chiplet_die', label: '64× Ironwood TPU7x (4×4×4 3D 环面魔方)', subLabel: '295.3 PF FP8 稠密 · 12 TiB HBM3e · 双击解剖双芯粒' });
    interactiveGroups.set('torus_lattice', latticeGroup);

    // 4. ±X (Blue), ±Y (Cyan), ±Z (Gold) Orthogonal ICI Interconnect Rods inside the 4×4×4 Cube
    const iciAxesGroup = new THREE.Group();
    const span = STEP * 3;
    const xRodGeo = new THREE.CylinderGeometry(0.010, 0.010, span, 8);
    xRodGeo.rotateZ(Math.PI / 2);
    const yRodGeo = new THREE.CylinderGeometry(0.010, 0.010, span, 8);
    const zRodGeo = new THREE.CylinderGeometry(0.010, 0.010, span, 8);
    zRodGeo.rotateX(Math.PI / 2);

    const axisLinesX = [];
    const axisLinesY = [];
    const axisLinesZ = [];

    for (let a = 0; a < 4; a++) {
      for (let b = 0; b < 4; b++) {
        // X-axis ICI links (Blue)
        const rx = new THREE.Mesh(xRodGeo, gBlue);
        rx.position.set(0, CENTER_Y + coord(a), coord(b));
        iciAxesGroup.add(rx);
        axisLinesX.push(rx);
        exp.add(rx, new THREE.Vector3(0, (a - 1.5) * 0.24, coord(b) * 0.62));

        // Y-axis ICI links (Cyan)
        const ry = new THREE.Mesh(yRodGeo, gCyan);
        ry.position.set(coord(a), CENTER_Y, coord(b));
        iciAxesGroup.add(ry);
        axisLinesY.push(ry);
        exp.add(ry, new THREE.Vector3(coord(a) * 0.62, 0, coord(b) * 0.62));

        // Z-axis ICI links (Gold)
        const rz = new THREE.Mesh(zRodGeo, gGold);
        rz.position.set(coord(a), CENTER_Y + coord(b), 0);
        iciAxesGroup.add(rz);
        axisLinesZ.push(rz);
        exp.add(rz, new THREE.Vector3(coord(a) * 0.62, (b - 1.5) * 0.24, 0));
      }
    }
    root.add(iciAxesGroup);
    tag(iciAxesGroup, { partId: 'torus_ici_axes', specKey: 'iw_ici_3d', label: '±X / ±Y / ±Z 六向 ICI 高速互联总线', subLabel: '单芯 600单 / 1,200双 GB/s · 整柜 76.8 TB/s 双向' });
    interactiveGroups.set('torus_ici_axes', iciAxesGroup);

    // 5. Front OSFP Optical Cage Banks, Yellow/Aqua Fiber Harness Bundles & 3D Torus Wrap-Around Arcs
    const wrapGroup = new THREE.Group();
    const wrapCurves = [];
    const half = STEP * 1.5;

    // Front OSFP Optical Transceiver Cage Banks flanking each torus layer (left & right front patch banks)
    for (let ly = 0; ly < 4; ly++) {
      const y = CENTER_Y + coord(ly) - 0.035;
      const bankL = createOSFPCageRow(4, 0.068, mats, 0xeab308);
      bankL.position.set(-0.56, y, RACK_D / 2 - 0.065);
      const bankR = createOSFPCageRow(4, 0.068, mats, 0x22d3ee);
      bankR.position.set(0.56, y, RACK_D / 2 - 0.065);
      wrapGroup.add(bankL, bankR);

      // Curved yellow (single-mode) & aqua (OM4) optical fiber harness bundles wrapping the 4×4×4 glowing TPU cube!
      const { mesh: yellowBundle } = createSmoothPipe([
        [-0.56, y - 0.01, RACK_D / 2 + 0.03],
        [-0.76, y - 0.03, RACK_D / 2 + 0.09],
        [-RACK_W / 2 - 0.03, y, 0.42],
        [-RACK_W / 2 - 0.04, y + 0.04, -0.36],
        [-half, y + 0.03, -half]
      ], 0.013, fiberYellowMat);
      const { mesh: aquaBundle } = createSmoothPipe([
        [0.56, y - 0.01, RACK_D / 2 + 0.03],
        [0.76, y - 0.03, RACK_D / 2 + 0.09],
        [RACK_W / 2 + 0.03, y, 0.46],
        [RACK_W / 2 + 0.04, y + 0.04, -0.38],
        [half, y + 0.03, -half]
      ], 0.013, fiberAquaMat);
      wrapGroup.add(yellowBundle, aquaBundle);
    }

    // Top-front OCS Optical Trunk Patch Header (12× OSFP bank feeding out to the MEMS OCS switches!)
    const topOsfpBank = createOSFPCageRow(12, 0.072, mats, 0x38bdf8);
    topOsfpBank.position.set(0, RACK_H - 0.145, RACK_D / 2 - 0.065);
    wrapGroup.add(topOsfpBank);

    // X-wrap arcs looping gracefully over the rear/top exterior for each layer
    for (let iy = 0; iy < 4; iy++) {
      const y = CENTER_Y + coord(iy);
      const z = -half;
      const curve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(-half, y, z),
        new THREE.Vector3(-half - 0.14, y, z - 0.36),
        new THREE.Vector3(half + 0.14, y, z - 0.36),
        new THREE.Vector3(half, y, z)
      );
      wrapCurves.push({ curve, color: 0x60a5fa });
      wrapGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.011, 8, false), gBlueGlow));
    }
    // Y-wrap arcs looping around the left/right edges (connecting bottom layer 0 ↔ top layer 3)
    for (let iz = 0; iz < 4; iz += 3) {
      const z = coord(iz);
      const side = iz === 0 ? -1 : 1;
      const curve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(side * half, CENTER_Y - half, z),
        new THREE.Vector3(side * (half + 0.34), CENTER_Y - half * 0.45, z),
        new THREE.Vector3(side * (half + 0.34), CENTER_Y + half * 0.45, z),
        new THREE.Vector3(side * half, CENTER_Y + half, z)
      );
      wrapCurves.push({ curve, color: 0x06b6d4 });
      wrapGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.011, 8, false), gCyan));
    }
    // Z-wrap arcs arching over the top of the 4×4×4 cube (connecting front z=+half ↔ rear z=-half)
    for (let ix = 0; ix < 4; ix++) {
      const x = coord(ix);
      const y = CENTER_Y + half;
      const curve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(x, y, half),
        new THREE.Vector3(x, y + 0.34, half * 0.45),
        new THREE.Vector3(x, y + 0.34, -half * 0.45),
        new THREE.Vector3(x, y, -half)
      );
      wrapCurves.push({ curve, color: 0xf59e0b });
      wrapGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.011, 8, false), gGold));
    }
    root.add(wrapGroup);
    exp.add(wrapGroup, new THREE.Vector3(0, 0.16, -0.18));
    tag(wrapGroup, { partId: 'torus_wrap_arcs', specKey: 'iw_torus_wrap', targetMode: 'ocs_pod', label: '前置 OSFP 光笼阵列、黄/水蓝光纤束 & 3D 环面回绕', subLabel: '消除网格边缘跳数 · 双击展开 9,216 芯 OCS SuperPod' });
    interactiveGroups.set('torus_wrap_arcs', wrapGroup);

    // Animated ICI Data Packets zipping around Wrap-Around Arcs & Liquid Coolant Flow in Manifolds
    const iciPackets = [];
    const pktGeo = new THREE.SphereGeometry(0.025, 8, 8);
    for (let i = 0; i < wrapCurves.length * 2; i++) {
      const cObj = wrapCurves[i % wrapCurves.length];
      const m = new THREE.Mesh(pktGeo, new THREE.MeshBasicMaterial({ color: cObj.color }));
      root.add(m);
      iciPackets.push({ m, curve: cObj.curve, t: (i * 0.19) % 1, dir: i % 2 === 0 ? 1 : -1 });
    }

    const coolantParticles = [];
    const coolGeo = new THREE.SphereGeometry(0.024, 8, 8);
    for (let i = 0; i < 14; i++) {
      const isSupply = i < 7;
      const m = new THREE.Mesh(coolGeo, new THREE.MeshBasicMaterial({ color: isSupply ? 0x38bdf8 : 0xf43f5e }));
      root.add(m);
      coolantParticles.push({ m, isSupply, t: (i % 7) / 7 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0,
      defaultCamera: { pos: new THREE.Vector3(3.85, 2.55, 4.35), target: new THREE.Vector3(0, 1.18, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(3.85, 2.55, 4.35), target: new THREE.Vector3(0, 1.18, 0) },
        front: { pos: new THREE.Vector3(0, 1.25, 5.15), target: new THREE.Vector3(0, 1.18, 0) },
        rear: { pos: new THREE.Vector3(0, 1.25, -5.15), target: new THREE.Vector3(0, 1.18, 0) },
        side: { pos: new THREE.Vector3(5.1, 1.35, 0.1), target: new THREE.Vector3(0, 1.18, 0) },
        top: { pos: new THREE.Vector3(0, 5.6, 0.65), target: new THREE.Vector3(0, 1.1, 0) }
      },
      callouts: [
        { id: 'torus_lattice', specKey: 'iw_torus_nodes', mode: 'chiplet_die', label: '64× TPU7x · 4×4×4 3D 魔方阵', pos: new THREE.Vector3(-0.48, 1.56, 0.56) },
        { id: 'torus_ici_axes', specKey: 'iw_ici_3d', label: '±X/±Y/±Z ICI · 76.8 TB/s 双向', pos: new THREE.Vector3(0.54, 1.12, 0.54) },
        { id: 'torus_wrap_arcs', specKey: 'iw_torus_wrap', mode: 'ocs_pod', label: '环面回绕 → 144 柜 OCS Pod', pos: new THREE.Vector3(0, 2.16, -0.35) },
        { id: 'torus_cdu_manifolds', specKey: 'iw_cdu_power', label: '全液冷 CDU & <15ms 功耗封顶', pos: new THREE.Vector3(0.95, 0.72, 0.25) }
      ],
      setExplode(a) {
        exp.apply(a);
        // Slightly stretch internal ICI rods to match exploded lattice cleanly
        const s = 1 + a * 0.62;
        const sy = 1 + a * 0.48;
        for (const m of axisLinesX) m.scale.set(s, 1, 1);
        for (const m of axisLinesY) m.scale.set(1, sy, 1);
        for (const m of axisLinesZ) m.scale.set(1, 1, s);
      },
      setXRay(on) {
        sideShieldL.material = on ? mats.rackFrameXray : glassDomeMat;
        sideShieldR.material = on ? mats.rackFrameXray : glassDomeMat;
        topCap.material = on ? mats.rackFrameXray : googleSlate;
      },
      update(dt, showCoolant, showIci) {
        for (const p of iciPackets) {
          p.m.visible = showIci;
          if (!showIci) continue;
          p.t = (p.t + dt * 0.55 * p.dir + 1) % 1;
          p.curve.getPoint(p.t, p.m.position);
          p.m.position.add(wrapGroup.position);
        }
        for (const c of coolantParticles) {
          c.m.visible = showCoolant;
          if (!showCoolant) continue;
          c.t = (c.t + dt * 0.46) % 1;
          const y = c.isSupply
            ? THREE.MathUtils.lerp(0.28, RACK_H - 0.22, c.t)
            : THREE.MathUtils.lerp(RACK_H - 0.22, 0.28, c.t);
          c.m.position.set(RACK_W / 2 + 0.065 + cduGroup.position.x, y, c.isSupply ? 0.26 : -0.26);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 2: 9,216-CHIP (144-RACK) SUPERPOD + MEMS OPTICAL CIRCUIT SWITCH (OCS)
  // Multiple 4×4×4 cube racks stitched via glowing optical fibers into elevated MEMS mirror OCS switch towers!
  // ===========================================================================
  function buildOcsPod() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // Floor SuperPod Matrix Baseplate representing the 144-rack (12×12) Pod grid footprint
    const podPad = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.05, 6.2), googleSlate);
    podPad.position.set(0, 0.025, 0);
    podPad.receiveShadow = true;
    root.add(podPad);

    // Subtle glowing 12×12 tile markings for the full 144-rack SuperPod scale
    const padBorder = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(8.5, 0.06, 6.1)),
      new THREE.LineBasicMaterial({ color: 0x4285f4, transparent: true, opacity: 0.65 })
    );
    padBorder.position.set(0, 0.05, 0);
    root.add(padBorder);

    // 1. 8× Hero Representative 64-Chip 4×4×4 Cube Racks arranged in 2 rows × 4 columns (representing 144-Rack SuperPod)
    const racksGroup = new THREE.Group();
    const rackAnchors = [];
    const miniCubeGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        const rx = -2.85 + col * 1.90;
        const rz = row === 0 ? 1.55 : -1.55;
        const rWrap = new THREE.Group();
        rWrap.position.set(rx, 0.06, rz);

        // Sleek liquid rack skeleton
        const shell = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.48, 0.92), mats.rackFrameXray);
        shell.position.y = 0.74;
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(0.94, 1.50, 0.94)),
          new THREE.LineBasicMaterial({ color: 0x4285f4 })
        );
        edges.position.y = 0.75;
        const topPl = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.07, 0.94), googleAnodized);
        topPl.position.y = 1.50;
        const botPl = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.07, 0.94), googleSlate);
        botPl.position.y = 0.035;
        rWrap.add(shell, edges, topPl, botPl);

        // Glowing miniature 3×3×3 visual core inside each rack evoking the 4×4×4 64-chip lattice
        for (let mx = -1; mx <= 1; mx++) {
          for (let my = -1; my <= 1; my++) {
            for (let mz = -1; mz <= 1; mz++) {
              const dot = new THREE.Mesh(miniCubeGeo, (mx + my + mz) % 2 === 0 ? gBlueGlow : gCyan);
              dot.position.set(mx * 0.22, 0.76 + my * 0.34, mz * 0.22);
              rWrap.add(dot);
            }
          }
        }
        racksGroup.add(rWrap);
        exp.add(rWrap, new THREE.Vector3((col - 1.5) * 0.24, 0, row === 0 ? 0.34 : -0.34));
        rackAnchors.push(new THREE.Vector3(rx, 1.54, rz));
      }
    }
    root.add(racksGroup);
    tag(racksGroup, { partId: 'pod_cube_racks', specKey: 'iw_pod_racks', targetMode: 'torus_cube', label: '144× 64芯 4×4×4 魔方液冷柜方阵 (9,216 芯)', subLabel: '42.523 EF FP8 稠密 · 1,728 TiB (标称 1.77 PB) · 双击看单柜' });
    interactiveGroups.set('pod_cube_racks', racksGroup);

    // 2. Elevated Optical Circuit Switch (OCS) MEMS Mirror Towers (3 grand suspended optical switching domes!)
    const ocsGroup = new THREE.Group();
    const ocsPositions = [
      new THREE.Vector3(-1.95, 3.35, 0),
      new THREE.Vector3(0, 3.55, 0),
      new THREE.Vector3(1.95, 3.35, 0)
    ];
    const memsMirrors = [];

    // Overhead Optical Gantry Bridge holding the MEMS OCS Towers
    const gantry = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 0.56), googleAnodized);
    gantry.position.set(0, 3.05, 0);
    ocsGroup.add(gantry);

    for (let t = 0; t < ocsPositions.length; t++) {
      const pos = ocsPositions[t];
      const tower = new THREE.Group();
      tower.position.copy(pos);

      const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.60, 0.14, 24), googleSlate);
      baseRing.position.y = -0.24;
      const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.025, 10, 32), gGold);
      goldTrim.rotation.x = Math.PI / 2;
      goldTrim.position.y = -0.17;
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.62, 24), glassDomeMat);
      dome.position.y = 0.14;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.08, 24), googleAnodized);
      cap.position.y = 0.48;
      tower.add(baseRing, goldTrim, dome, cap);

      if (t === 1) {
        const ocsBadge = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 0.03), badgeOcsMat);
        ocsBadge.position.set(0, 0.68, 0.35);
        tower.add(ocsBadge);
      }

      // 4×4 Tiltable Golden MEMS Micromirror Array inside each OCS dome!
      for (let mx = -1; mx <= 1; mx++) {
        for (let mz = -1; mz <= 1; mz++) {
          const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.11), memsMirrorMat);
          mirror.position.set(mx * 0.16, 0.14, mz * 0.16);
          tower.add(mirror);
          memsMirrors.push({ mesh: mirror, phase: (t * 1.7) + (mx + 2) * 0.6 + (mz + 2) * 0.9 });
        }
      }
      ocsGroup.add(tower);
    }
    root.add(ocsGroup);
    exp.add(ocsGroup, new THREE.Vector3(0, 0.72, 0));
    tag(ocsGroup, { partId: 'pod_ocs_towers', specKey: 'iw_ocs_mems', label: 'MEMS 微镜阵列全光电路交换机 (OCS)', subLabel: '纯光束反射动态重构 3D Torus · 毫秒级光路绕障' });
    interactiveGroups.set('pod_ocs_towers', ocsGroup);

    // 3. Glowing Optical Fiber Bundles stitching every 4×4×4 Cube Rack into the Elevated MEMS OCS Towers!
    const fiberGroup = new THREE.Group();
    const fiberCurves = [];
    for (let r = 0; r < rackAnchors.length; r++) {
      const start = rackAnchors[r];
      // Each rack connects to 2 OCS towers to illustrate redundant 3D Torus optical reconfigurability
      const targets = r % 4 < 2 ? [ocsPositions[0], ocsPositions[1]] : [ocsPositions[1], ocsPositions[2]];
      for (let k = 0; k < targets.length; k++) {
        const end = targets[k].clone().add(new THREE.Vector3(0, -0.22, 0));
        const mid = start.clone().lerp(end, 0.5);
        mid.y += 0.65 + k * 0.25;
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        fiberCurves.push({ curve, gold: k === 1 });
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 24, 0.017, 8, false),
          k === 0 ? gCyan : gGold
        );
        fiberGroup.add(tube);
      }
    }
    root.add(fiberGroup);
    exp.add(fiberGroup, new THREE.Vector3(0, 0.28, 0));
    tag(fiberGroup, { partId: 'pod_optical_fibers', specKey: 'iw_pod_ici', label: '跨柜高密全光 ICI 光纤矩阵', subLabel: '9,216 芯聚合 5.53单 / 11.06双 PB/s 双向 ICI' });
    interactiveGroups.set('pod_optical_fibers', fiberGroup);

    // 4. Perimeter Google DCN Scale-Out Backbone Trunk (921.6 Tb/s uni across 2,304 hosts)
    const dcnGroup = new THREE.Group();
    for (const sz of [-2.65, 2.65]) {
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.10, 0.14), mats.ledBlue);
      trunk.position.set(0, 0.12, sz);
      dcnGroup.add(trunk);
    }
    root.add(dcnGroup);
    exp.add(dcnGroup, new THREE.Vector3(0, 0, 0.2));
    tag(dcnGroup, { partId: 'pod_dcn_backbone', specKey: 'iw_dcn_scaleout', label: 'Google DCN 数据中心集群骨干网', subLabel: '单芯 100单/200双 Gb/s · 整 Pod 921.6 Tb/s 单向' });
    interactiveGroups.set('pod_dcn_backbone', dcnGroup);

    // Live Optical Photons racing between Cube Racks and MEMS OCS Towers
    const photons = [];
    const phGeo = new THREE.SphereGeometry(0.042, 8, 8);
    const phWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < fiberCurves.length * 2; i++) {
      const fc = fiberCurves[i % fiberCurves.length];
      const m = new THREE.Mesh(phGeo, phWhite);
      root.add(m);
      photons.push({ m, curve: fc.curve, t: (i * 0.17) % 1, dir: i % 2 === 0 ? 1 : -1 });
    }

    let elapsed = 0;
    return {
      root,
      interactiveGroups,
      defaultExplode: 0.20,
      defaultCamera: { pos: new THREE.Vector3(6.8, 5.2, 7.6), target: new THREE.Vector3(0, 1.75, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(6.8, 5.2, 7.6), target: new THREE.Vector3(0, 1.75, 0) },
        front: { pos: new THREE.Vector3(0, 2.35, 9.8), target: new THREE.Vector3(0, 1.75, 0) },
        rear: { pos: new THREE.Vector3(0, 2.35, -9.8), target: new THREE.Vector3(0, 1.75, 0) },
        side: { pos: new THREE.Vector3(10.2, 2.8, 0.2), target: new THREE.Vector3(0, 1.75, 0) },
        top: { pos: new THREE.Vector3(0, 11.2, 1.6), target: new THREE.Vector3(0, 1.2, 0) }
      },
      callouts: [
        { id: 'pod_ocs_towers', specKey: 'iw_ocs_mems', label: 'MEMS 微镜全光 OCS (动态重构)', pos: new THREE.Vector3(0, 4.35, 0) },
        { id: 'pod_optical_fibers', specKey: 'iw_pod_ici', label: '11.06 PB/s 双向全光 ICI 光纤', pos: new THREE.Vector3(1.6, 2.65, 0.9) },
        { id: 'pod_cube_racks', specKey: 'iw_pod_racks', mode: 'torus_cube', label: '144× 64芯魔方柜 (42.523 EF)', pos: new THREE.Vector3(-2.85, 1.75, 1.55) },
        { id: 'pod_dcn_backbone', specKey: 'iw_dcn_scaleout', label: '921.6 Tb/s DCN · 近 10 MW', pos: new THREE.Vector3(0, 0.32, 2.65) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, _showCool, showOptical) {
        elapsed += dt;
        // Dynamically oscillate MEMS micromirrors to visualize optical circuit switching!
        for (const mm of memsMirrors) {
          mm.mesh.rotation.x = Math.sin(elapsed * 1.4 + mm.phase) * 0.28;
          mm.mesh.rotation.z = Math.cos(elapsed * 1.1 + mm.phase) * 0.28;
        }
        for (const p of photons) {
          p.m.visible = showOptical;
          if (!showOptical) continue;
          p.t = (p.t + dt * 0.48 * p.dir + 1) % 1;
          p.curve.getPoint(p.t, p.m.position);
          p.m.position.add(fiberGroup.position);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 3: 4-CHIP LIQUID-COOLED IRONWOOD TRAY / PCB
  // 4× TPU7x packages + copper micro-channel cold plates + ICI blind-mate connectors + 2-NUMA host & 100 Gb/s/chip DCN
  // ===========================================================================
  function buildTpuBoard() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // Main High-Layer-Count Deep Google-Blue HDI Tray PCB Sled (CNC Beveled + Brushed Steel Side Rails)
    const pcb = createBeveledBox(1.66, 0.038, 1.54, 0.03, 0.008, pcbBlue);
    root.add(pcb);

    // Machined brushed-steel tray sled side rails, front ejector latches & Torx mounting fasteners
    for (const sx of [-0.85, 0.85]) {
      const rail = createBeveledBox(0.042, 0.056, 1.56, 0.008, 0.004, mats.chassisSteel);
      rail.position.set(sx, 0.010, 0);
      const latch = createBeveledBox(0.058, 0.048, 0.075, 0.01, 0.004, gBlue);
      latch.position.set(sx * 0.99, 0.016, 0.79);
      root.add(rail, latch);
    }
    const trayScrews = createTorxScrewCluster([
      [-0.78, 0.022, -0.70], [0.78, 0.022, -0.70],
      [-0.78, 0.022, 0.70],  [0.78, 0.022, 0.70],
      [-0.78, 0.022, 0.0],   [0.78, 0.022, 0.0]
    ], 0.015, mats);
    root.add(trayScrews);

    // Multi-Phase VRM Ferrite Choke + DrMOS + Solid Capacitor Power Delivery Banks flanking all 4 Ironwood TPUs!
    const vrmCoords = [
      [-0.70, -0.34, 0.72, 'z'], [0.70, -0.34, 0.72, 'z'],
      [-0.70,  0.18, 0.72, 'z'], [0.70,  0.18, 0.72, 'z'],
      [-0.42, -0.58, 0.68, 'x'], [0.42, -0.58, 0.68, 'x']
    ];
    for (const [vx, vz, sc, ax] of vrmCoords) {
      const vrm = createVRMStageBank(5, 0.068, mats, ax);
      vrm.scale.setScalar(sc);
      vrm.position.set(vx, 0.019, vz);
      root.add(vrm);
    }
    // Center high-current silver-copper DC power busbar distribution spine
    const pwrSpine = createBeveledBox(0.055, 0.024, 0.88, 0.008, 0.003, mats.busbarSilverCopper);
    pwrSpine.position.set(0, 0.028, -0.08);
    root.add(pwrSpine);

    // Subtle glowing gold/cyan PCB differential bus traces linking the 4 TPU7x packages
    const busH = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.008, 0.045), gCyan);
    busH.position.set(0, 0.022, -0.08);
    const busV = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.008, 0.72), gBlueGlow);
    busV.position.set(0, 0.022, -0.08);
    root.add(busH, busV);

    // 1. 4× Ironwood TPU7x Iridescent Dual-Chiplet Packages (2×2 layout on tray)
    const tpuGroup = new THREE.Group();
    const coldPlateGroup = new THREE.Group();
    const chipCoords = [
      [-0.42, -0.34], [0.42, -0.34],
      [-0.42, 0.18],  [0.42, 0.18]
    ];

    for (const [cx, cz] of chipCoords) {
      // Chamfered package substrate + golden SMD MLCC perimeter ring
      const sub = createBeveledBox(0.46, 0.024, 0.36, 0.018, 0.005, siliconInterposer);
      sub.position.set(cx, 0.032, cz);
      tpuGroup.add(sub);

      const mlcc = createDieMLCCRing(0.155, 6, 0.047, mats);
      mlcc.position.set(cx, 0, cz);
      mlcc.scale.set(1.36, 0.85, 1.02);
      tpuGroup.add(mlcc);

      // Dual-chiplet iridescent silicon dies side by side
      for (const dx of [-0.088, 0.088]) {
        const die = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.019, 0.22), tpu7xDieMat);
        die.position.set(cx + dx, 0.052, cz);
        die.castShadow = true;
        tpuGroup.add(die);
      }
      // 8× HBM3e stacks (4 along left edge + 4 along right edge of the dual-chiplet package)
      for (const hx of [-0.195, 0.195]) {
        for (let k = 0; k < 4; k++) {
          const hz = cz - 0.105 + k * 0.07;
          const hbm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.052), mats.hbmStack);
          hbm.position.set(cx + hx, 0.050, hz);
          const hbmCap = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.004, 0.048), gCyan);
          hbmCap.position.set(cx + hx, 0.060, hz);
          tpuGroup.add(hbm, hbmCap);
        }
      }

      // CNC Beveled Copper Micro-Channel Liquid Cold Plate + Retention Bracket + Torx Fasteners
      const plate = createBeveledBox(0.48, 0.054, 0.38, 0.025, 0.008, mats.copper);
      plate.position.set(cx, 0.115, cz);
      const clamp = createBeveledBox(0.50, 0.018, 0.065, 0.008, 0.003, googleAnodized);
      clamp.position.set(cx, 0.149, cz);
      const cpScrews = createTorxScrewCluster([
        [cx - 0.20, 0.146, cz - 0.15],
        [cx + 0.20, 0.146, cz - 0.15],
        [cx - 0.20, 0.146, cz + 0.15],
        [cx + 0.20, 0.146, cz + 0.15]
      ], 0.014, mats);
      // Machined stainless hose-barb ports atop cold plate
      for (const bx of [-0.16, 0.16]) {
        const barb = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.021, 0.028, 12), mats.qdSteel);
        barb.position.set(cx + bx, 0.152, cz - 0.09);
        coldPlateGroup.add(barb);
      }
      coldPlateGroup.add(plate, clamp, cpScrews);
    }

    // Supply (Blue) & Return (Red) Liquid Loop Pipes + Smooth Braided Coolant Tubes + Stäubli UQD Quick-Disconnects!
    for (const [isSupply, xOff] of [[true, -0.72], [false, 0.72]]) {
      const pipeMat = isSupply ? mats.coolantBlue : mats.coolantRed;
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.96, 14), pipeMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(xOff, 0.135, -0.14);
      coldPlateGroup.add(rail);

      for (const cz of [-0.34, 0.18]) {
        const targetX = isSupply ? -0.58 : 0.58;
        const { mesh: braidedTube } = createSmoothPipe([
          [xOff, 0.135, cz - 0.02],
          [isSupply ? -0.66 : 0.66, 0.175, cz - 0.06],
          [targetX, 0.158, cz - 0.09]
        ], 0.015, braidedHoseMat);
        coldPlateGroup.add(braidedTube);
      }
      // Authentic Stäubli UQD quick-disconnect coupler at rear blind-mate bulkhead
      const uqd = createUQDValve(isSupply ? 0x0284c7 : 0xe11d48, 1.15, mats);
      uqd.rotation.x = -Math.PI / 2;
      uqd.position.set(xOff, 0.135, -0.64);
      coldPlateGroup.add(uqd);
    }
    // Cross-bridge braided jumper connecting left & right cold plates in parallel
    for (const cz of [-0.34, 0.18]) {
      const { mesh: crossTube } = createSmoothPipe([
        [-0.26, 0.156, cz - 0.09],
        [0, 0.195, cz - 0.12],
        [0.26, 0.156, cz - 0.09]
      ], 0.014, braidedHoseMat);
      coldPlateGroup.add(crossTube);
    }

    root.add(tpuGroup, coldPlateGroup);
    exp.add(tpuGroup, new THREE.Vector3(0, 0.08, 0));
    exp.add(coldPlateGroup, new THREE.Vector3(0, 0.58, 0));
    tag(tpuGroup, { partId: 'tray_tpu_packages', specKey: 'iw_tpu_chip', targetMode: 'chiplet_die', label: '4× Ironwood TPU7x 双芯粒封装 & 多相 VRM', subLabel: '768 GiB HBM3e @ 29.52 TB/s · 18.46 PF FP8 · 双击解剖单芯' });
    tag(coldPlateGroup, { partId: 'tray_cold_plates', specKey: 'iw_cold_plate', label: 'CNC 铜液冷板、编织液冷管 & Stäubli UQD 快插', subLabel: '100% 液冷覆盖 4× TPU7x 与供电模块' });
    interactiveGroups.set('tray_tpu_packages', tpuGroup);
    interactiveGroups.set('tray_cold_plates', coldPlateGroup);

    // 2. High-Density ICI Blind-Mate Connectors (Rear) + Front ICI OSFP Optical Cage Bank!
    const iciConnGroup = new THREE.Group();
    // Rear blind-mate orthogonal ICI backplane headers with stainless EMI shields
    for (let i = 0; i < 6; i++) {
      const conn = createBeveledBox(0.155, 0.072, 0.145, 0.01, 0.004, mats.chassisSteel);
      conn.position.set(-0.50 + i * 0.20, 0.058, -0.72);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.044, 0.03), i % 2 === 0 ? gCyan : gBlue);
      core.position.set(-0.50 + i * 0.20, 0.058, -0.79);
      iciConnGroup.add(conn, core);
    }
    // Front ICI OSFP 800G optical transceiver cage bank (central front faceplate!)
    const frontIciOsfp = createOSFPCageRow(6, 0.076, mats, 0x38bdf8);
    frontIciOsfp.position.set(0, 0.054, 0.72);
    iciConnGroup.add(frontIciOsfp);

    root.add(iciConnGroup);
    exp.add(iciConnGroup, new THREE.Vector3(0, 0.06, -0.28));
    tag(iciConnGroup, { partId: 'tray_ici_connectors', specKey: 'iw_ici_3d', label: '前置 OSFP 光笼 & 背板盲插 ICI 互联连座', subLabel: '单芯 600单 / 1,200双 GB/s · 编织 4×4×4 3D 环面' });
    interactiveGroups.set('tray_ici_connectors', iciConnGroup);

    // 3. Front 2-NUMA Custom Host CPU Section + 2× 200G DCN OSFP NIC Cages (400 Gb/s per host = 100 Gb/s per chip)
    const hostGroup = new THREE.Group();
    for (const hx of [-0.46, 0.46]) {
      const cpuBase = createBeveledBox(0.25, 0.024, 0.23, 0.012, 0.004, mats.chassisSteel);
      cpuBase.position.set(hx, 0.034, 0.54);
      const cpu = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.016, 0.21), hostCpuMat);
      cpu.position.set(hx, 0.048, 0.54);
      const nicCages = createOSFPCageRow(3, 0.074, mats, 0xf59e0b);
      nicCages.position.set(hx, 0.054, 0.72);
      hostGroup.add(cpuBase, cpu, nicCages);
    }
    root.add(hostGroup);
    exp.add(hostGroup, new THREE.Vector3(0, 0.14, 0.30));
    tag(hostGroup, { partId: 'tray_host_dcn', specKey: 'iw_host_dcn', label: '2× NUMA 定制主机 & 2× DCN OSFP 网卡', subLabel: '400 Gb/s 单向/主机 (单芯 100单/200双 Gb/s DCN)' });
    interactiveGroups.set('tray_host_dcn', hostGroup);

    // Animated Coolant Particles along tray liquid pipes
    const trayCoolant = [];
    const tcGeo = new THREE.SphereGeometry(0.022, 8, 8);
    for (let i = 0; i < 10; i++) {
      const supply = i < 5;
      const m = new THREE.Mesh(tcGeo, new THREE.MeshBasicMaterial({ color: supply ? 0x38bdf8 : 0xf43f5e }));
      root.add(m);
      trayCoolant.push({ m, supply, t: (i % 5) / 5 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.72,
      defaultCamera: { pos: new THREE.Vector3(2.85, 2.35, 3.15), target: new THREE.Vector3(0, 0.28, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(2.85, 2.35, 3.15), target: new THREE.Vector3(0, 0.28, 0) },
        front: { pos: new THREE.Vector3(0, 1.15, 3.65), target: new THREE.Vector3(0, 0.25, 0.1) },
        rear: { pos: new THREE.Vector3(0, 1.15, -3.65), target: new THREE.Vector3(0, 0.25, -0.1) },
        side: { pos: new THREE.Vector3(3.65, 1.2, 0), target: new THREE.Vector3(0, 0.25, 0) },
        top: { pos: new THREE.Vector3(0, 4.2, 0.3), target: new THREE.Vector3(0, 0.15, 0) }
      },
      callouts: [
        { id: 'tray_tpu_packages', specKey: 'iw_tpu_chip', mode: 'chiplet_die', label: '4× Ironwood TPU7x (768 GiB)', pos: new THREE.Vector3(-0.42, 0.18, 0.18) },
        { id: 'tray_cold_plates', specKey: 'iw_cold_plate', label: '微通道液冷冷板 (已上浮)', pos: new THREE.Vector3(0.42, 0.85, -0.15) },
        { id: 'tray_ici_connectors', specKey: 'iw_ici_3d', label: '高密 ICI 盲插连座', pos: new THREE.Vector3(0, 0.18, -0.96) },
        { id: 'tray_host_dcn', specKey: 'iw_host_dcn', label: '2 NUMA 主机 · 400G DCN', pos: new THREE.Vector3(0, 0.24, 0.96) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, showCoolant) {
        for (const c of trayCoolant) {
          c.m.visible = showCoolant;
          if (!showCoolant) continue;
          c.t = (c.t + dt * 0.55) % 1;
          const z = c.supply
            ? THREE.MathUtils.lerp(-0.62, 0.34, c.t)
            : THREE.MathUtils.lerp(0.34, -0.62, c.t);
          c.m.position.set(c.supply ? -0.72 : 0.72, 0.135 + coldPlateGroup.position.y, z);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 4: IRONWOOD DUAL-CHIPLET PACKAGE EXPLODED VIEW
  // 2× Compute Dies (2× TensorCores + 4× SparseCores) + 8× HBM3e Stacks (192 GiB @ 7,380 GB/s) + 6-Axis ICI 1,200 GB/s Bi SerDes
  // ===========================================================================
  function buildChipletDie() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // Layer 0 (Bottom): Beveled Organic BGA Package Substrate + Golden SMD MLCC Ring + 6-Axis ICI SerDes + Torx Studs
    const serdesGroup = new THREE.Group();
    const pkgSub = createBeveledBox(1.78, 0.056, 1.48, 0.035, 0.008, pcbBlue);
    pkgSub.position.set(0, -0.02, 0);
    serdesGroup.add(pkgSub);

    // Chamfered Gold BGA perimeter trim
    const goldFrame = createBeveledBox(1.80, 0.016, 1.50, 0.035, 0.004, mats.nvGold);
    goldFrame.position.set(0, -0.048, 0);
    serdesGroup.add(goldFrame);

    // Dense Golden SMD MLCC Ceramic Capacitor Ring surrounding the CoWoS silicon interposer!
    const mlccOuter = createDieMLCCRing(0.79, 24, 0.015, mats);
    mlccOuter.scale.set(1.04, 1.2, 0.74);
    const mlccInner = createDieMLCCRing(0.74, 20, 0.015, mats);
    mlccInner.scale.set(1.02, 1.1, 0.70);
    serdesGroup.add(mlccOuter, mlccInner);

    // 4 Corner Machined Torx Standoff Fastener Studs on the package substrate
    const pkgStandoffs = createTorxScrewCluster([
      [-0.81, 0.018, -0.66], [0.81, 0.018, -0.66],
      [-0.81, 0.018, 0.66],  [0.81, 0.018, 0.66]
    ], 0.024, mats);
    serdesGroup.add(pkgStandoffs);

    // 6-Axis ICI SerDes PHY Blocks along top & bottom edges (6 bidirectional links = 600 uni / 1,200 bi GB/s)
    for (let i = 0; i < 6; i++) {
      const sx = -0.625 + i * 0.25;
      const topPhy = createBeveledBox(0.18, 0.034, 0.12, 0.008, 0.004, gBlueGlow);
      topPhy.position.set(sx, 0.024, -0.62);
      const botPhy = createBeveledBox(0.18, 0.034, 0.12, 0.008, 0.004, gBlueGlow);
      botPhy.position.set(sx, 0.024, 0.62);
      serdesGroup.add(topPhy, botPhy);
    }
    // Chamfered Silicon Interposer / Dual-Chiplet High-Density Bridge
    const interposer = createBeveledBox(1.48, 0.028, 1.04, 0.018, 0.004, siliconInterposer);
    interposer.position.set(0, 0.035, 0);
    serdesGroup.add(interposer);

    root.add(serdesGroup);
    exp.add(serdesGroup, new THREE.Vector3(0, -0.22, 0));
    tag(serdesGroup, { partId: 'die_ici_serdes', specKey: 'iw_ici_serdes', label: '6 轴 ICI SerDes (1,200 GB/s 双)、MLCC 电容环 & 基板', subLabel: '±X / ±Y / ±Z 6 路双向高速通道 · 600单 / 1,200双 GB/s' });
    interactiveGroups.set('die_ici_serdes', serdesGroup);

    // Layer 1A: 2× Iridescent TensorCore Compute Dies (1 large TensorCore MXU+VPU per chiplet = 2× TensorCores total!)
    const tensorGroup = new THREE.Group();
    // High-bandwidth Chiplet-to-Chiplet Bridge Glow Bar
    const bridgeBar = createBeveledBox(0.12, 0.024, 0.72, 0.008, 0.003, gBlueGlow);
    bridgeBar.position.set(0, 0.12, 0);
    tensorGroup.add(bridgeBar);

    for (const dx of [-0.24, 0.24]) {
      const tcBase = createBeveledBox(0.405, 0.046, 0.565, 0.012, 0.005, siliconInterposer);
      tcBase.position.set(dx, 0.130, -0.10);
      const tcDie = new THREE.Mesh(new THREE.BoxGeometry(0.392, 0.016, 0.552), tensorCoreMat);
      tcDie.position.set(dx, 0.156, -0.10);
      tcDie.castShadow = true;
      const tcRim = new THREE.Mesh(new THREE.BoxGeometry(0.418, 0.012, 0.578), gBlueGlow);
      tcRim.position.set(dx, 0.110, -0.10);
      tensorGroup.add(tcBase, tcDie, tcRim);
    }
    root.add(tensorGroup);
    exp.add(tensorGroup, new THREE.Vector3(0, 0.18, -0.06));
    tag(tensorGroup, { partId: 'die_tensor_cores', specKey: 'iw_tensor_cores', label: '2× TensorCore (MXU + VPU) 虹彩双芯粒', subLabel: '4,614 TFLOPS FP8 / 2,307 TFLOPS BF16 · 100% 纯稠密' });
    interactiveGroups.set('die_tensor_cores', tensorGroup);

    // Layer 1B: 4× Iridescent SparseCores (2× SparseCores per chiplet = 4× SparseCores total for MoE/Embedding acceleration!)
    const sparseGroup = new THREE.Group();
    const scPositions = [
      [-0.34, 0.31], [-0.14, 0.31],
      [0.14, 0.31],  [0.34, 0.31]
    ];
    for (const [sx, sz] of scPositions) {
      const scBase = createBeveledBox(0.174, 0.048, 0.214, 0.008, 0.004, siliconInterposer);
      scBase.position.set(sx, 0.131, sz);
      const scDie = new THREE.Mesh(new THREE.BoxGeometry(0.164, 0.016, 0.204), sparseCoreMat);
      scDie.position.set(sx, 0.158, sz);
      scDie.castShadow = true;
      const scHalo = new THREE.Mesh(new THREE.BoxGeometry(0.184, 0.012, 0.224), gGold);
      scHalo.position.set(sx, 0.110, sz);
      sparseGroup.add(scBase, scDie, scHalo);
    }
    root.add(sparseGroup);
    exp.add(sparseGroup, new THREE.Vector3(0, 0.32, 0.26));
    tag(sparseGroup, { partId: 'die_sparse_cores', specKey: 'iw_sparse_cores', label: '4× SparseCore 稀疏/嵌入专用加速核', subLabel: 'MoE 专家路由、超大嵌入表与不规则访存硬件卸载' });
    interactiveGroups.set('die_sparse_cores', sparseGroup);

    // Layer 1C: 8× Visibly Laminated HBM3e 3D Memory Stacks (4 on left + 4 on right = 192 GiB @ 7,380 GB/s!)
    const hbmGroup = new THREE.Group();
    for (const side of [-1, 1]) {
      const hx = side * 0.61;
      for (let k = 0; k < 4; k++) {
        const hz = -0.345 + k * 0.23;
        const stackWrap = new THREE.Group();
        stackWrap.position.set(hx, 0.115, hz);
        // Base logic buffer die
        const baseDie = createBeveledBox(0.208, 0.014, 0.182, 0.006, 0.002, siliconInterposer);
        baseDie.position.y = -0.004;
        stackWrap.add(baseDie);
        // 8 visibly laminated HBM3e DRAM die tiers with metallic TSV micro-bump seams!
        for (let tier = 0; tier < 8; tier++) {
          const yT = 0.008 + tier * 0.0125;
          const dram = new THREE.Mesh(
            new THREE.BoxGeometry(0.20, 0.0085, 0.175),
            tier === 7 ? gCyan : mats.hbmStack
          );
          dram.position.y = yT;
          dram.castShadow = true;
          stackWrap.add(dram);
          if (tier < 7) {
            const seam = new THREE.Mesh(new THREE.BoxGeometry(0.194, 0.0032, 0.169), hbmSpacerMat);
            seam.position.y = yT + 0.0062;
            stackWrap.add(seam);
          }
        }
        // Glowing Cyan HBM3e PHY bus bar connecting stack to compute chiplet
        const phyBus = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.11), gCyan);
        phyBus.position.set(-side * 0.13, 0.008, 0);
        stackWrap.add(phyBus);

        hbmGroup.add(stackWrap);
        exp.add(stackWrap, new THREE.Vector3(side * 0.28, 0.16, 0));
      }
    }
    root.add(hbmGroup);
    tag(hbmGroup, { partId: 'die_hbm3e_stacks', specKey: 'iw_hbm3e', label: '8× HBM3e 多层叠封 3D 显存 (192 GiB)', subLabel: '7,380 GB/s (7.38 TB/s) 显存带宽 · ~206.2 GB 十进制' });
    interactiveGroups.set('die_hbm3e_stacks', hbmGroup);

    // Layer 2 (Top): CNC Beveled Copper Liquid-Cooled Cold Plate Lid + Perimeter Torx Fasteners
    const lidGroup = new THREE.Group();
    const ihsLid = createBeveledBox(1.68, 0.062, 1.32, 0.045, 0.012, mats.copper);
    ihsLid.position.set(0, 0.268, 0);
    const lidFrame = createBeveledBox(1.74, 0.026, 1.38, 0.045, 0.006, googleAnodized);
    lidFrame.position.set(0, 0.305, 0);
    const lidBadge = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.012, 0.22), badgeIronwoodMat);
    lidBadge.position.set(0, 0.320, 0);
    // 8 CNC perimeter Torx clamping bolts + dual machined coolant manifold bosses
    const lidScrews = createTorxScrewCluster([
      [-0.78, 0.320, -0.60], [0, 0.320, -0.60], [0.78, 0.320, -0.60],
      [-0.78, 0.320,  0.00],                    [0.78, 0.320,  0.00],
      [-0.78, 0.320,  0.60], [0, 0.320,  0.60], [0.78, 0.320,  0.60]
    ], 0.022, mats);
    for (const [bx, colMat] of [[-0.62, mats.coolantBlue], [0.62, mats.coolantRed]]) {
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.042, 16), mats.qdSteel);
      boss.position.set(bx, 0.335, 0);
      const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.009, 10, 20), colMat);
      oRing.rotation.x = Math.PI / 2;
      oRing.position.set(bx, 0.354, 0);
      lidGroup.add(boss, oRing);
    }
    lidGroup.add(ihsLid, lidFrame, lidBadge, lidScrews);
    root.add(lidGroup);
    exp.add(lidGroup, new THREE.Vector3(0, 0.78, 0));
    tag(lidGroup, { partId: 'die_lid_coldplate', specKey: 'iw_cold_plate', label: 'CNC 倒角铜液冷微通道顶盖 (IHS Cold-Plate)', subLabel: '单芯 TDP 官方未披露 · 支持 <15ms 双模动态功耗封顶' });
    interactiveGroups.set('die_lid_coldplate', lidGroup);

    // Live Data Pulses flowing between HBM3e ↔ TensorCores and between the Dual Chiplets
    const diePulses = [];
    const dpGeo = new THREE.SphereGeometry(0.024, 8, 8);
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1;
      const hz = -0.345 + (i % 4) * 0.23;
      const m = new THREE.Mesh(dpGeo, new THREE.MeshBasicMaterial({ color: 0x06b6d4 }));
      root.add(m);
      diePulses.push({ m, side, hz, t: (i * 0.21) % 1 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.82,
      defaultCamera: { pos: new THREE.Vector3(2.75, 2.25, 3.05), target: new THREE.Vector3(0, 0.36, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(2.75, 2.25, 3.05), target: new THREE.Vector3(0, 0.36, 0) },
        front: { pos: new THREE.Vector3(0, 1.05, 3.55), target: new THREE.Vector3(0, 0.34, 0) },
        rear: { pos: new THREE.Vector3(0, 1.05, -3.55), target: new THREE.Vector3(0, 0.34, 0) },
        side: { pos: new THREE.Vector3(3.55, 1.05, 0), target: new THREE.Vector3(0, 0.34, 0) },
        top: { pos: new THREE.Vector3(0, 4.15, 0.35), target: new THREE.Vector3(0, 0.22, 0) }
      },
      callouts: [
        { id: 'die_tensor_cores', specKey: 'iw_tensor_cores', label: '2× TensorCore (4,614 TF FP8)', pos: new THREE.Vector3(-0.24, 0.44, -0.18) },
        { id: 'die_sparse_cores', specKey: 'iw_sparse_cores', label: '4× SparseCore (MoE/嵌入)', pos: new THREE.Vector3(0.24, 0.54, 0.56) },
        { id: 'die_hbm3e_stacks', specKey: 'iw_hbm3e', label: '8× HBM3e (192 GiB · 7,380 GB/s)', pos: new THREE.Vector3(-0.88, 0.34, 0) },
        { id: 'die_ici_serdes', specKey: 'iw_ici_serdes', label: '6向 ICI SerDes (1,200 GB/s)', pos: new THREE.Vector3(0.45, -0.16, 0.68) },
        { id: 'die_lid_coldplate', specKey: 'iw_cold_plate', label: '液冷微通道顶盖 (已上浮)', pos: new THREE.Vector3(0, 1.08, 0) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update(dt, _showCool, showBus) {
        for (const p of diePulses) {
          p.m.visible = showBus;
          if (!showBus) continue;
          p.t = (p.t + dt * 0.72) % 1;
          const x = THREE.MathUtils.lerp(p.side * 0.62, p.side * 0.24, p.t);
          p.m.position.set(x, 0.26, p.hz);
        }
      }
    };
  }

  return {
    torus_cube: buildTorusCube(),
    ocs_pod: buildOcsPod(),
    tpu_board: buildTpuBoard(),
    chiplet_die: buildChipletDie()
  };
}
