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

// Authentic 3D Studio Models for Huawei Atlas 950 SuperPoD (8,192× Ascend 950DT)
// Aesthetic: Huawei Vermilion/Crimson (#e11d48) + Amber (#f97316) + Optical Cyan (#00f5d4)
// 4 Interactive Views:
//   1. superpod_hall: 160-Cabinet Atlas 950 SuperPoD (~1,000 m² Hall): 128 Liquid Compute Cabs (64L + 64R in 8 crisp rows) + 32 Central UB 2.0 Optical Comms Cabs (2 rows × 16) + Overhead UB-Mesh Optical Bridges + Rear Liquid CDU Headers
//   2. compute_cab: Single 64-NPU Liquid-Cooled Compute Cabinet (8× 8-NPU liquid drawers = 64× 950DT, 128 PF FP4, 9 TiB HiZQ 2.0, 256 TB/s + CDU & manifolds + UB 2.0 backplane + ~100 kW power shelf)
//   3. ub_mesh_node: Exploded 8× Full-Spec Ascend 950DT (144 GB HiZQ 2.0 @ 4.0 TB/s) Liquid Drawer + Micro-Channel Copper Cold Plates + Kunpeng 950 UBMMU + UB 2.0 Optical Engine & 400G UBoE/RoCE
//   4. gen_evolution: 1:1 True-Scale 3D Leap Comparison — CloudMatrix 384 (16 Cabs, 384× 910C) vs Atlas 950 SuperPoD (160 Cabs, 8,192× 950DT) with Luminous Metric Pillars & Evolution Bridge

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

export function buildAtlas950Views(mats) {
  const hwCrimson = new THREE.MeshPhysicalMaterial({
    color: 0xe11d48,
    emissive: 0xbe123c,
    emissiveIntensity: 0.72,
    metalness: 0.50,
    roughness: 0.22,
    clearcoat: 0.35
  });
  const hwAmber = new THREE.MeshPhysicalMaterial({
    color: 0xf97316,
    emissive: 0xc2410c,
    emissiveIntensity: 0.58,
    metalness: 0.55,
    roughness: 0.26,
    clearcoat: 0.30
  });
  const optCyan = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x06b6d4, emissiveIntensity: 0.72, metalness: 0.2, roughness: 0.24 });
  const optBridgeMat = new THREE.MeshStandardMaterial({ color: 0x0b2a34, emissive: 0x083344, emissiveIntensity: 0.35, metalness: 0.7, roughness: 0.35 });
  const hallSlabMat = new THREE.MeshStandardMaterial({ color: 0x0a111c, metalness: 0.35, roughness: 0.72 });
  const aisleGlowRed = new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.48 });
  const aisleGlowCyan = new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.58 });
  const scaleOutBlue = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, metalness: 0.45, roughness: 0.3 });

  // Braided PTFE coolant loop hose materials (matte woven sleeve over liquid supply/return lines)
  const ptfeBlue = new THREE.MeshPhysicalMaterial({
    color: 0x0c4a6e,
    emissive: 0x0284c7,
    emissiveIntensity: 0.22,
    metalness: 0.35,
    roughness: 0.44,
    clearcoat: 0.25
  });
  const ptfeRed = new THREE.MeshPhysicalMaterial({
    color: 0x881337,
    emissive: 0xe11d48,
    emissiveIntensity: 0.22,
    metalness: 0.35,
    roughness: 0.44,
    clearcoat: 0.25
  });

  const die950dtMat = createSiliconDieMaterial('HUAWEI', 'ASCEND 950DT', '144GB HiZQ 2.0 · 4.0TB/s', 'DA VINCI v3 · UB 2.0 2TB/s', '#fb7185');
  const kunpeng950Mat = new THREE.MeshPhysicalMaterial({
    map: createCustomChipTexture('HUAWEI', 'KUNPENG 950', 'HOST CPU · UBMMU', 'UNIFIED MEMORY POOL', '#c084fc', true),
    metalness: 0.90,
    roughness: 0.20,
    clearcoat: 0.16
  });
  const cabBadgeMat = new THREE.MeshPhysicalMaterial({
    map: createBadgeTexture('HUAWEI ATLAS 950', '64× 950DT · 128 PF FP4', '#e11d48'),
    roughness: 0.26,
    metalness: 0.50,
    clearcoat: 0.36
  });
  const ub2BadgeMat = new THREE.MeshPhysicalMaterial({
    map: createBadgeTexture('UNIFIEDBUS 2.0', 'UB-MESH · 16 PB/s · 2.1µs', '#f97316'),
    roughness: 0.26,
    metalness: 0.50,
    clearcoat: 0.36
  });
  const evoCmBadgeMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('CLOUDMATRIX 384', '16 CABS · 384× 910C · 49.2 TB', '#f97316'),
    roughness: 0.35, metalness: 0.45
  });
  const evo950BadgeMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('ATLAS 950 SUPERPOD', '160 CABS · 8,192× 950DT · 1,152 TiB', '#e11d48'),
    roughness: 0.35, metalness: 0.45
  });

  // Shared lightweight geometries for 160-cabinet hall & evolution views (60 FPS smooth!)
  const miniCabShellGeo = new THREE.BoxGeometry(0.32, 1.18, 0.42);
  const miniCabStripGeo = new THREE.BoxGeometry(0.28, 0.055, 0.025);
  const miniCabOptGeo = new THREE.BoxGeometry(0.24, 0.032, 0.025);
  const miniCabChuteGeo = new THREE.BoxGeometry(0.14, 0.12, 0.14);

  function buildCabinetRow(count, xPos, zStart, zStep, isComms, xrayList) {
    const rowGroup = new THREE.Group();
    const accentMat = isComms ? hwAmber : hwCrimson;
    for (let i = 0; i < count; i++) {
      const z = zStart + i * zStep;
      const cab = new THREE.Group();
      cab.position.set(xPos, 0, z);

      const shell = new THREE.Mesh(miniCabShellGeo, mats.anodizedObsidian);
      shell.position.set(0, 0.59, 0);
      shell.castShadow = i % 2 === 0;
      shell.receiveShadow = true;
      cab.add(shell);
      if (xrayList) xrayList.push(shell);

      const topStrip = new THREE.Mesh(miniCabStripGeo, accentMat);
      topStrip.position.set(0, 1.12, 0.215);
      cab.add(topStrip);

      const optBar = new THREE.Mesh(miniCabOptGeo, optCyan);
      optBar.position.set(0, isComms ? 0.62 : 0.88, 0.215);
      cab.add(optBar);

      if (isComms) {
        const optBar2 = new THREE.Mesh(miniCabOptGeo, optCyan);
        optBar2.position.set(0, 0.36, 0.215);
        cab.add(optBar2);
      }

      const chute = new THREE.Mesh(miniCabChuteGeo, isComms ? hwAmber : optCyan);
      chute.position.set(0, 1.24, 0);
      cab.add(chute);

      rowGroup.add(cab);
    }
    return rowGroup;
  }

  // ===========================================================================
  // VIEW 1: 160-CABINET ATLAS 950 SUPERPOD (~1,000 m² HALL LAYOUT)
  // Layout: 10 rows × 16 cabinets = 160 cabinets total!
  //   - Left Wing Compute Aisles: 4 rows × 16 cabs = 64 Liquid Compute Cabinets
  //   - Central UB 2.0 Optical Spine: 2 rows × 16 cabs = 32 Comms Cabinets
  //   - Right Wing Compute Aisles: 4 rows × 16 cabs = 64 Liquid Compute Cabinets
  // ===========================================================================
  function buildSuperpodHall() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    // ~1,000 m² Architectural Hall Base Slab
    const slab = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.08, 9.2), hallSlabMat);
    slab.position.set(0, -0.04, 0);
    slab.receiveShadow = true;
    root.add(slab);

    // Subtle glowing floor lane guides demarcating Left Compute, Central UB Spine, Right Compute
    for (const gx of [-1.25, 1.25]) {
      const lane = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 8.6), aisleGlowCyan);
      lane.position.set(gx, 0.006, 0);
      root.add(lane);
    }
    for (const gx of [-5.85, 5.85]) {
      const border = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 8.6), aisleGlowRed);
      border.position.set(gx, 0.006, 0);
      root.add(border);
    }

    const Z_START = -3.60;
    const Z_STEP = 0.48; // 16 cabinets span 7.20 units along Z
    const leftXs = [-5.25, -4.35, -3.15, -2.25];
    const commsXs = [-0.48, 0.48];
    const rightXs = [2.25, 3.15, 4.35, 5.25];

    const leftWing = new THREE.Group();
    for (const x of leftXs) leftWing.add(buildCabinetRow(16, x, Z_START, Z_STEP, false, xrayTargets));

    const commsSpine = new THREE.Group();
    for (const x of commsXs) commsSpine.add(buildCabinetRow(16, x, Z_START, Z_STEP, true, xrayTargets));
    // Central UB 2.0 Illuminated Spine Banner
    const spineBanner = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.06), ub2BadgeMat);
    spineBanner.position.set(0, 1.44, 3.92);
    commsSpine.add(spineBanner);

    const rightWing = new THREE.Group();
    for (const x of rightXs) rightWing.add(buildCabinetRow(16, x, Z_START, Z_STEP, false, xrayTargets));

    root.add(leftWing, commsSpine, rightWing);
    exp.add(leftWing, new THREE.Vector3(-0.95, 0, 0));
    exp.add(commsSpine, new THREE.Vector3(0, 0, 0.65));
    exp.add(rightWing, new THREE.Vector3(0.95, 0, 0));

    tag(leftWing, { partId: 'hall_left_wing', specKey: 'hall_left_wing', targetMode: 'compute_cab', label: '左翼 64× 液冷计算柜 (4列×16柜)', subLabel: '4,096× 昇腾 950DT · 576 TiB HiZQ 2.0 · 双击钻取单计算柜' });
    tag(commsSpine, { partId: 'hall_comms_spine', specKey: 'hall_comms_spine', targetMode: 'ub_mesh_node', label: '中央 32× 灵衢 UB 2.0 通信柜', subLabel: 'UB-Mesh 2.0 全光交换脊 · 16 PB/s · 2.1 µs 跨 8,192 卡' });
    tag(rightWing, { partId: 'hall_right_wing', specKey: 'hall_right_wing', targetMode: 'compute_cab', label: '右翼 64× 液冷计算柜 (4列×16柜)', subLabel: '4,096× 昇腾 950DT · 576 TiB HiZQ 2.0 · 双击钻取单计算柜' });
    interactiveGroups.set('hall_left_wing', leftWing);
    interactiveGroups.set('hall_comms_spine', commsSpine);
    interactiveGroups.set('hall_right_wing', rightWing);

    // Overhead UB-Mesh All-Optical Trunk Bridges (5 cross-hall optical bridges + 10 longitudinal optical rails)
    const bridgeGroup = new THREE.Group();
    const bridgeZs = [-3.2, -1.6, 0, 1.6, 3.2];
    for (const bz of bridgeZs) {
      const span = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.09, 0.24), optBridgeMat);
      span.position.set(0, 1.52, bz);
      bridgeGroup.add(span);
      const fiberCore = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.042, 0.12), optCyan);
      fiberCore.position.set(0, 1.57, bz);
      bridgeGroup.add(fiberCore);
    }
    for (const rx of [...leftXs, ...commsXs, ...rightXs]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 7.6), rx === -0.48 || rx === 0.48 ? hwAmber : optBridgeMat);
      rail.position.set(rx, 1.38, 0);
      bridgeGroup.add(rail);
    }
    root.add(bridgeGroup);
    exp.add(bridgeGroup, new THREE.Vector3(0, 0.92, 0));
    tag(bridgeGroup, { partId: 'hall_optical_bridges', specKey: 'hall_optical_bridges', targetMode: 'ub_mesh_node', label: '顶部全光 UB-Mesh 跨列主干桥架', subLabel: '8.19单 / 16.38双 PB/s 硅上限 · 零铜缆距离瓶颈' });
    interactiveGroups.set('hall_optical_bridges', bridgeGroup);

    // Rear/Aisle Liquid Cooling Main Headers + End-of-Row CDU Units for all 128 Compute Cabinets
    const cduGroup = new THREE.Group();
    const aislePipeXs = [-4.80, -2.70, 2.70, 4.80];
    for (const ax of aislePipeXs) {
      const coldPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 8.2, 10), mats.coolantBlue);
      coldPipe.rotation.x = Math.PI / 2;
      coldPipe.position.set(ax - 0.06, 0.14, 0);
      const hotPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 8.2, 10), mats.coolantRed);
      hotPipe.rotation.x = Math.PI / 2;
      hotPipe.position.set(ax + 0.06, 0.24, 0);
      cduGroup.add(coldPipe, hotPipe);

      // End-of-row CDU manifold station at rear (-Z)
      const cduBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.12, 0.48), mats.chassisSteel);
      cduBox.position.set(ax, 0.56, -4.22);
      const cduCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.44), mats.coolantBlue);
      cduCap.position.set(ax, 1.12, -4.22);
      cduGroup.add(cduBox, cduCap);
    }
    // Main rear cross-header linking all 4 liquid CDU rows
    const mainCold = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 10.6, 12), mats.coolantBlue);
    mainCold.rotation.z = Math.PI / 2;
    mainCold.position.set(0, 0.18, -4.38);
    const mainHot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 10.6, 12), mats.coolantRed);
    mainHot.rotation.z = Math.PI / 2;
    mainHot.position.set(0, 0.34, -4.38);
    cduGroup.add(mainCold, mainHot);

    root.add(cduGroup);
    exp.add(cduGroup, new THREE.Vector3(0, 0, -0.78));
    tag(cduGroup, { partId: 'hall_cdu_headers', specKey: 'hall_cdu_headers', targetMode: 'compute_cab', label: '128 计算柜液冷分配干管 & CDU', subLabel: '单计算柜 ~100 kW 级 · 160 柜总功耗官方未披露 (估 12–16+ MW)' });
    interactiveGroups.set('hall_cdu_headers', cduGroup);

    // Animated Optical Pulses along all 5 Overhead UB-Mesh Cross-Bridges
    const optPulses = [];
    const pGeo = new THREE.SphereGeometry(0.055, 8, 8);
    const pCyanMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    const pAmberMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    for (let b = 0; b < bridgeZs.length; b++) {
      for (let k = 0; k < 6; k++) {
        const fromLeft = k % 2 === 0;
        const m = new THREE.Mesh(pGeo, k % 3 === 0 ? pAmberMat : pCyanMat);
        root.add(m);
        optPulses.push({ m, t: (k / 6 + b * 0.13) % 1, fromLeft, z: bridgeZs[b] });
      }
    }

    // Animated Liquid Coolant Particles along the 4 Compute Aisle Headers
    const liqPulses = [];
    const lGeo = new THREE.SphereGeometry(0.048, 8, 8);
    const cMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const hMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (let a = 0; a < aislePipeXs.length; a++) {
      for (let k = 0; k < 4; k++) {
        const isHot = k % 2 === 1;
        const m = new THREE.Mesh(lGeo, isHot ? hMat : cMat);
        root.add(m);
        liqPulses.push({ m, t: (k / 4 + a * 0.2) % 1, isHot, x: aislePipeXs[a] + (isHot ? 0.06 : -0.06) });
      }
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0,
      defaultCamera: { pos: new THREE.Vector3(8.8, 7.6, 13.8), target: new THREE.Vector3(0, 0.75, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(8.8, 7.6, 13.8), target: new THREE.Vector3(0, 0.75, 0) },
        front: { pos: new THREE.Vector3(0, 3.4, 15.8), target: new THREE.Vector3(0, 0.75, 0) },
        rear: { pos: new THREE.Vector3(0, 3.8, -15.8), target: new THREE.Vector3(0, 0.75, 0) },
        side: { pos: new THREE.Vector3(15.6, 3.8, 1.4), target: new THREE.Vector3(0, 0.75, 0) },
        top: { pos: new THREE.Vector3(0, 17.8, 1.6), target: new THREE.Vector3(0, 0.2, 0) }
      },
      callouts: [
        { id: 'hall_left_wing', specKey: 'hall_left_wing', mode: 'compute_cab', label: '左 64× 液冷计算柜 (4,096× 950DT)', pos: new THREE.Vector3(-3.75, 1.35, 1.4) },
        { id: 'hall_comms_spine', specKey: 'hall_comms_spine', mode: 'ub_mesh_node', label: '中 32× UB 2.0 通信柜 (2.1 µs 域)', pos: new THREE.Vector3(0, 1.55, 2.2) },
        { id: 'hall_right_wing', specKey: 'hall_right_wing', mode: 'compute_cab', label: '右 64× 液冷计算柜 (4,096× 950DT)', pos: new THREE.Vector3(3.75, 1.35, 1.4) },
        { id: 'hall_optical_bridges', specKey: 'hall_optical_bridges', mode: 'ub_mesh_node', label: 'UB-Mesh 全光桥架 (16 PB/s 双)', pos: new THREE.Vector3(0, 1.88, -1.6) },
        { id: 'hall_cdu_headers', specKey: 'hall_cdu_headers', mode: 'compute_cab', label: '128 计算柜液冷干管 & CDU', pos: new THREE.Vector3(-2.7, 0.75, -4.2) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) { toggleXRayList(xrayTargets, on, mats.rackFrameXray); },
      update(dt, showLiq, showOpt) {
        const by = bridgeGroup.position.y;
        for (const p of optPulses) {
          p.m.visible = showOpt;
          if (!showOpt) continue;
          p.t = (p.t + dt * 0.38) % 1;
          const x = p.fromLeft ? THREE.MathUtils.lerp(-5.3, 0.0, p.t) : THREE.MathUtils.lerp(5.3, 0.0, p.t);
          p.m.position.set(x, 1.61 + by, p.z);
        }
        const cz = cduGroup.position.z;
        for (const p of liqPulses) {
          p.m.visible = showLiq;
          if (!showLiq) continue;
          p.t = (p.t + dt * 0.42) % 1;
          const z = p.isHot ? THREE.MathUtils.lerp(3.6, -4.1, p.t) : THREE.MathUtils.lerp(-4.1, 3.6, p.t);
          p.m.position.set(p.x, p.isHot ? 0.28 : 0.16, z + cz);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 2: SINGLE 64-NPU LIQUID-COOLED COMPUTE CABINET (8× 8-NPU Drawers)
  // ===========================================================================
  function buildComputeCab() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    const RW = 0.76, RH = 2.46, RD = 1.08;

    // 48U-class Beveled Dark-Titanium Structural Frame + Full-Height Huawei Vermilion Indicator Bars
    const frameL = createBeveledBox(0.044, RH, RD, 0.012, 0.005, mats.anodizedObsidian);
    frameL.position.set(-RW / 2, RH / 2, 0);
    const frameR = createBeveledBox(0.044, RH, RD, 0.012, 0.005, mats.anodizedObsidian);
    frameR.position.set(RW / 2, RH / 2, 0);
    const frameTop = createBeveledBox(RW + 0.036, 0.064, RD + 0.02, 0.016, 0.007, mats.anodizedObsidian);
    frameTop.position.set(0, RH, 0);
    const frameBot = createBeveledBox(RW + 0.036, 0.062, RD + 0.02, 0.016, 0.006, mats.anodizedObsidian);
    frameBot.position.set(0, 0.031, 0);
    root.add(frameL, frameR, frameTop, frameBot);
    xrayTargets.push(frameL, frameR);

    // Beveled dark-titanium front trim bezels + illuminated vermilion vertical indicator bars
    for (const sx of [-1, 1]) {
      const trimBar = createBeveledBox(0.026, RH - 0.14, 0.034, 0.006, 0.004, mats.anodizedObsidian);
      trimBar.position.set(sx * (RW / 2 - 0.004), RH / 2, RD / 2 + 0.014);
      const vermInd = new THREE.Mesh(new THREE.BoxGeometry(0.010, RH - 0.22, 0.012), hwCrimson);
      vermInd.position.set(sx * (RW / 2 - 0.018), RH / 2, RD / 2 + 0.030);
      root.add(trimBar, vermInd);
    }

    const headerBack = createBeveledBox(RW - 0.02, 0.145, 0.038, 0.010, 0.004, mats.anodizedObsidian);
    headerBack.position.set(0, RH - 0.068, RD / 2 + 0.012);
    const header = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.06, 0.118, 0.014), cabBadgeMat);
    header.position.set(0, RH - 0.068, RD / 2 + 0.031);
    root.add(headerBack, header);

    // 1. 8× 8-NPU Liquid-Cooled Compute Drawers (64× Ascend 950DT)
    const drawersGroup = new THREE.Group();
    const drawerD = RD - 0.16;
    for (let d = 0; d < 8; d++) {
      const dy = 0.56 + d * 0.205;
      const dg = new THREE.Group();
      dg.position.set(0, dy, 0);

      // CNC-beveled dark-titanium liquid compute drawer body
      const box = createBeveledBox(RW - 0.09, 0.168, drawerD, 0.012, 0.004, mats.anodizedObsidian);
      dg.add(box);

      // Front faceplate bezel + vermilion/amber status indicator bar + ergonomic brushed pull latches
      const faceVent = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.18, 0.042, 0.010), mats.bezelVent);
      faceVent.position.set(0, 0.038, drawerD / 2 + 0.004);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.14, 0.012, 0.016), d % 2 === 0 ? hwCrimson : hwAmber);
      trim.position.set(0, 0.066, drawerD / 2 + 0.010);
      dg.add(faceVent, trim);

      for (const sx of [-1, 1]) {
        const latch = createBeveledBox(0.022, 0.125, 0.032, 0.005, 0.003, mats.chassisSteel);
        latch.position.set(sx * ((RW - 0.12) / 2), 0, drawerD / 2 + 0.016);
        dg.add(latch);
      }

      // Dense Front UB 2.0 (6× Cyan OSFP) + 400G UBoE (2× Blue OSFP) Optical Cages
      const ubCages = createOSFPCageRow(6, 0.064, mats, 0x00f5d4);
      ubCages.scale.set(0.92, 0.85, 0.65);
      ubCages.position.set(-0.075, -0.026, drawerD / 2 - 0.022);
      const uboeCages = createOSFPCageRow(2, 0.064, mats, 0x38bdf8);
      uboeCages.scale.set(0.92, 0.85, 0.65);
      uboeCages.position.set(0.205, -0.026, drawerD / 2 - 0.022);
      dg.add(ubCages, uboeCages);

      // Rear Blind-Mate Stäubli UQD Quick-Disconnect Couplers (Blue Supply / Red Return)
      const qdCold = createUQDValve(0x0284c7, 0.78, mats);
      qdCold.rotation.x = -Math.PI / 2;
      qdCold.position.set(-0.22, 0, -drawerD / 2 - 0.004);
      const qdHot = createUQDValve(0xe11d48, 0.78, mats);
      qdHot.rotation.x = -Math.PI / 2;
      qdHot.position.set(0.22, 0, -drawerD / 2 - 0.004);
      dg.add(qdCold, qdHot);

      drawersGroup.add(dg);
      exp.add(dg, new THREE.Vector3(0, (d - 3.5) * 0.038, 0.28 + d * 0.095));
    }
    root.add(drawersGroup);
    tag(drawersGroup, { partId: 'cab_drawers', specKey: 'cab_drawers', targetMode: 'ub_mesh_node', label: '8× 8卡液冷计算抽屉 (64× 950DT)', subLabel: '128 PF FP4 · 64 PF FP8 · 9 TiB HiZQ 2.0 · 双击钻取单层抽屉' });
    interactiveGroups.set('cab_drawers', drawersGroup);

    // 2. Rear High-Density UB 2.0 Backplane & Top Optical Spine (53.76单 / 107.52双 TB/s)
    const ubBackGroup = new THREE.Group();
    const backSpine = createBeveledBox(0.28, 1.72, 0.046, 0.012, 0.004, optBridgeMat);
    backSpine.position.set(0, 1.32, -RD / 2 + 0.05);
    ubBackGroup.add(backSpine);
    for (let s = 0; s < 5; s++) {
      const trace = new THREE.Mesh(new THREE.BoxGeometry(0.020, 1.66, 0.056), s % 2 === 0 ? optCyan : hwAmber);
      trace.position.set(-0.10 + s * 0.05, 1.32, -RD / 2 + 0.05);
      ubBackGroup.add(trace);
    }
    // Top optical exit manifold with dense front UB 2.0 OSFP optical cages
    const topOptBox = createBeveledBox(RW - 0.09, 0.18, RD - 0.24, 0.012, 0.004, mats.anodizedObsidian);
    topOptBox.position.set(0, 2.24, -0.02);
    const topOptCages = createOSFPCageRow(8, 0.068, mats, 0x00f5d4);
    topOptCages.scale.set(0.95, 0.92, 0.65);
    topOptCages.position.set(0, 2.24, (RD - 0.24) / 2 - 0.04);
    const topOptTrim = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.14, 0.012, 0.016), optCyan);
    topOptTrim.position.set(0, 2.305, (RD - 0.24) / 2 + 0.004);
    ubBackGroup.add(topOptBox, topOptCages, topOptTrim);

    root.add(ubBackGroup);
    exp.add(ubBackGroup, new THREE.Vector3(0, 0.22, -0.32));
    tag(ubBackGroup, { partId: 'cab_ub2_backplane', specKey: 'cab_ub2_backplane', targetMode: 'ub_mesh_node', label: 'UB 2.0 柜背全光交换背板 & 顶部光脊', subLabel: '53.76单 / 107.52双 TB/s 柜口带宽 · 直连中央 32 通信柜' });
    interactiveGroups.set('cab_ub2_backplane', ubBackGroup);

    // 3. Cabinet CDU Module + Blind-Mate Vertical Liquid Manifolds + Stäubli UQD Couplers + Braided PTFE Loops
    const cduManGroup = new THREE.Group();
    const manZ = -RD / 2 - 0.06;
    const coldM = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, RH - 0.26, 18), mats.coolantBlue);
    coldM.position.set(-0.22, RH / 2 + 0.02, manZ);
    const hotM = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, RH - 0.26, 18), mats.coolantRed);
    hotM.position.set(0.22, RH / 2 + 0.02, manZ);
    cduManGroup.add(coldM, hotM);

    // 8 pairs of manifold-side Stäubli UQD blind-mate couplers mating into the 8 compute drawers!
    for (let d = 0; d < 8; d++) {
      const dy = 0.56 + d * 0.205;
      const uqdC = createUQDValve(0x0284c7, 0.84, mats);
      uqdC.rotation.x = Math.PI / 2;
      uqdC.position.set(-0.22, dy, manZ + 0.022);
      const uqdH = createUQDValve(0xe11d48, 0.84, mats);
      uqdH.rotation.x = Math.PI / 2;
      uqdH.position.set(0.22, dy, manZ + 0.022);
      cduManGroup.add(uqdC, uqdH);
    }

    // Cabinet CDU Pump & Heat-Exchanger Base + Braided PTFE Feed Loops
    const cduUnit = createBeveledBox(RW - 0.10, 0.19, 0.34, 0.012, 0.005, mats.chassisSteel);
    cduUnit.position.set(0, 0.16, manZ + 0.02);
    const cduGlow = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.18, 0.018, 0.35), mats.coolantBlue);
    cduGlow.position.set(0, 0.24, manZ + 0.02);
    const { mesh: ptfeSupply } = createSmoothPipe(
      [
        [-0.12, 0.24, manZ - 0.02],
        [-0.22, 0.30, manZ - 0.10],
        [-0.22, 0.38, manZ]
      ],
      0.022,
      ptfeBlue
    );
    const { mesh: ptfeReturn } = createSmoothPipe(
      [
        [0.12, 0.24, manZ - 0.02],
        [0.22, 0.30, manZ - 0.10],
        [0.22, 0.38, manZ]
      ],
      0.022,
      ptfeRed
    );
    cduManGroup.add(cduUnit, cduGlow, ptfeSupply, ptfeReturn);

    root.add(cduManGroup);
    exp.add(cduManGroup, new THREE.Vector3(0, 0, -0.58));
    tag(cduManGroup, { partId: 'cab_cdu_manifold', specKey: 'cab_cdu_manifold', label: '机柜级 CDU & 蓝冷/红热集管', subLabel: '承载 ~100 kW 级全液冷散热 · 8 层盲插快接头' });
    interactiveGroups.set('cab_cdu_manifold', cduManGroup);

    // 4. Bottom ~100 kW Class Power Shelf & Dual DC Busbars
    const pwrGroup = new THREE.Group();
    const pwrBox = createBeveledBox(RW - 0.09, 0.24, RD - 0.22, 0.012, 0.005, mats.anodizedObsidian);
    pwrBox.position.set(0, 0.24, 0.06);
    pwrGroup.add(pwrBox);
    for (let p = 0; p < 6; p++) {
      const px = -0.24 + p * 0.096;
      const mod = createBeveledBox(0.086, 0.17, 0.036, 0.006, 0.003, mats.brushedDarkMetal);
      mod.position.set(px, 0.24, (RD - 0.22) / 2 + 0.075);
      const pVent = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.08, 0.010), mats.bezelVent);
      pVent.position.set(px, 0.26, (RD - 0.22) / 2 + 0.095);
      const pLever = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.016, 0.018), hwCrimson);
      pLever.position.set(px, 0.185, (RD - 0.22) / 2 + 0.098);
      pwrGroup.add(mod, pVent, pLever);
    }
    root.add(pwrGroup);
    exp.add(pwrGroup, new THREE.Vector3(0, -0.18, 0.38));
    tag(pwrGroup, { partId: 'cab_power_shelf', specKey: 'cab_power_shelf', label: '~100 kW 级直流供电框 & 冗余母排', subLabel: '驱动 64 颗 950DT 与全光引擎 · 热插拔冗余' });
    interactiveGroups.set('cab_power_shelf', pwrGroup);

    // Animated Coolant Particles + Optical Backplane Pulses
    const liqP = [];
    const lGeo = new THREE.SphereGeometry(0.025, 8, 8);
    const cMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const hMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (let i = 0; i < 12; i++) {
      const hot = i >= 6;
      const m = new THREE.Mesh(lGeo, hot ? hMat : cMat);
      root.add(m);
      liqP.push({ m, t: (i % 6) / 6, hot });
    }

    const optP = [];
    const oGeo = new THREE.SphereGeometry(0.022, 8, 8);
    const oMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(oGeo, oMat);
      root.add(m);
      optP.push({ m, t: i / 8, x: -0.09 + (i % 4) * 0.06 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.38,
      defaultCamera: { pos: new THREE.Vector3(3.55, 2.5, 4.15), target: new THREE.Vector3(0, 1.24, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(3.55, 2.5, 4.15), target: new THREE.Vector3(0, 1.24, 0) },
        front: { pos: new THREE.Vector3(0, 1.32, 4.7), target: new THREE.Vector3(0, 1.24, 0) },
        rear: { pos: new THREE.Vector3(0, 1.32, -4.7), target: new THREE.Vector3(0, 1.24, 0) },
        side: { pos: new THREE.Vector3(4.6, 1.32, 0.2), target: new THREE.Vector3(0, 1.24, 0) },
        top: { pos: new THREE.Vector3(0, 5.1, 0.8), target: new THREE.Vector3(0, 1.15, 0) }
      },
      callouts: [
        { id: 'cab_drawers', specKey: 'cab_drawers', mode: 'ub_mesh_node', label: '8× 8卡抽屉 (64× 950DT · 128 PF FP4)', pos: new THREE.Vector3(0, 1.38, 0.62) },
        { id: 'cab_ub2_backplane', specKey: 'cab_ub2_backplane', mode: 'ub_mesh_node', label: 'UB 2.0 光脊 (107.52 TB/s 双)', pos: new THREE.Vector3(0, 2.28, 0.52) },
        { id: 'cab_cdu_manifold', specKey: 'cab_cdu_manifold', label: 'CDU & 蓝冷/红热液冷集管', pos: new THREE.Vector3(-0.26, 1.22, -0.78) },
        { id: 'cab_power_shelf', specKey: 'cab_power_shelf', label: '~100 kW 级直流供电框', pos: new THREE.Vector3(0, 0.22, 0.58) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) { toggleXRayList(xrayTargets, on, mats.rackFrameXray); },
      update(dt, showLiq, showOpt) {
        const mz = cduManGroup.position.z;
        for (const p of liqP) {
          p.m.visible = showLiq;
          if (!showLiq) continue;
          p.t = (p.t + dt * 0.45) % 1;
          const y = p.hot ? THREE.MathUtils.lerp(0.24, 2.22, p.t) : THREE.MathUtils.lerp(2.22, 0.24, p.t);
          p.m.position.set(p.hot ? 0.22 : -0.22, y, manZ + mz);
        }
        const bz = ubBackGroup.position.z;
        const by = ubBackGroup.position.y;
        for (const p of optP) {
          p.m.visible = showOpt;
          if (!showOpt) continue;
          p.t = (p.t + dt * 0.55) % 1;
          p.m.position.set(p.x, THREE.MathUtils.lerp(0.48, 2.20, p.t) + by, -RD / 2 + 0.08 + bz);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 3: 8× ASCEND 950DT LIQUID DRAWER & UB 2.0 OPTICAL ENGINE
  // Highlights full-spec 144 GB HiZQ 2.0 @ 4.0 TB/s per NPU + UB 2.0 + 400G UBoE
  // ===========================================================================
  function buildUbMeshNode() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // Base HDI Multi-Layer Liquid Drawer PCB + Multi-Phase VRM Choke Banks
    const pcb = createBeveledBox(1.64, 0.034, 1.58, 0.020, 0.005, mats.pcbBianca);
    pcb.receiveShadow = true;
    root.add(pcb);

    // Multi-phase VRM ferrite choke banks flanking the 8-NPU compute array
    const vrmFront = createVRMStageBank(14, 0.098, mats, 'x');
    vrmFront.scale.setScalar(0.76);
    vrmFront.position.set(0, 0.018, 0.54);
    const vrmMid = createVRMStageBank(14, 0.098, mats, 'x');
    vrmMid.scale.setScalar(0.72);
    vrmMid.position.set(0, 0.018, -0.36);
    const vrmSideL = createVRMStageBank(6, 0.095, mats, 'z');
    vrmSideL.scale.setScalar(0.72);
    vrmSideL.position.set(-0.74, 0.018, 0.08);
    const vrmSideR = createVRMStageBank(6, 0.095, mats, 'z');
    vrmSideR.scale.setScalar(0.72);
    vrmSideR.position.set(0.74, 0.018, 0.08);
    root.add(vrmFront, vrmMid, vrmSideL, vrmSideR);

    // 1. 8× Full-Spec Iridescent Ascend 950DT Modules (2×4 array) + 144 GB HiZQ 2.0 HBM Stacks
    //    + CNC-Beveled Micro-Channel Copper Cold Plates + Braided PTFE Coolant Loops + Stäubli UQD Couplers
    const npuGroup = new THREE.Group();
    const coldplateGroup = new THREE.Group();

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const x = -0.54 + c * 0.36;
        const z = -0.14 + r * 0.44;

        // Beveled OAM interposer substrate
        const mod = new THREE.Group();
        mod.position.set(x, 0.025, z);

        const sub = createBeveledBox(0.28, 0.018, 0.30, 0.014, 0.003, mats.b300Substrate);
        mod.add(sub);

        // Iridescent Ascend 950DT Da Vinci v3 Compute Die
        const die = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.16), die950dtMat);
        die.position.set(0, 0.018, 0);
        mod.add(die);

        // Dense gold SMD MLCC ceramic capacitor ring around compute die
        mod.add(createDieMLCCRing(0.125, 8, 0.014, mats));

        // 6× HiZQ 2.0 Self-Developed Zhuque HBM Stacks flanking compute die (144 GB @ 4.0 TB/s!)
        for (const sz of [-0.11, 0.11]) {
          for (const sx of [-0.082, 0, 0.082]) {
            const hbm = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.017, 0.038), mats.hbmStack);
            hbm.position.set(sx, 0.017, sz);
            mod.add(hbm);
            const hbmRim = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.004, 0.008), hwCrimson);
            hbmRim.position.set(sx, 0.027, sz);
            mod.add(hbmRim);
          }
        }
        // Corner Torx fasteners
        mod.add(createTorxScrewCluster(
          [[-0.125, 0.014, -0.135], [0.125, 0.014, -0.135], [-0.125, 0.014, 0.135], [0.125, 0.014, 0.135]],
          0.010,
          mats
        ));
        npuGroup.add(mod);

        // Beveled CNC Micro-Channel Copper Liquid Cold Plate lifting above each 950DT
        const cpGrp = new THREE.Group();
        cpGrp.position.set(x, 0.095, z);

        const cpBody = createBeveledBox(0.275, 0.036, 0.295, 0.018, 0.005, mats.copper);
        cpGrp.add(cpBody);

        // Raised machined micro-channel plenum lid + stainless steel retention leaf-spring clamp
        const cpPlenum = createBeveledBox(0.20, 0.014, 0.21, 0.012, 0.003, mats.copper);
        cpPlenum.position.y = 0.022;
        const clamp = createBeveledBox(0.26, 0.010, 0.048, 0.006, 0.002, mats.qdSteel);
        clamp.position.y = 0.030;
        const cpScrews = createTorxScrewCluster(
          [[-0.11, 0.024, -0.12], [0.11, 0.024, -0.12], [-0.11, 0.024, 0.12], [0.11, 0.024, 0.12]],
          0.011,
          mats
        );
        // Inlet/outlet stainless hose barb fittings
        const barbIn = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.024, 12), mats.qdSteel);
        barbIn.position.set(-0.085, 0.032, -0.07);
        const barbOut = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.024, 12), mats.qdSteel);
        barbOut.position.set(0.085, 0.032, 0.07);
        cpGrp.add(cpPlenum, clamp, cpScrews, barbIn, barbOut);
        coldplateGroup.add(cpGrp);

        // Braided PTFE coolant jumper loops connecting each cold plate's barbs to the supply/return rails
        const { mesh: inLoop } = createSmoothPipe(
          [
            [x - 0.085, 0.132, z - 0.07],
            [x - 0.085, 0.175, z - 0.095],
            [x - 0.045, 0.175, z - 0.135],
            [x, 0.155, z - 0.165]
          ],
          0.010,
          ptfeBlue
        );
        const { mesh: outLoop } = createSmoothPipe(
          [
            [x + 0.085, 0.132, z + 0.07],
            [x + 0.085, 0.175, z + 0.095],
            [x + 0.045, 0.175, z + 0.135],
            [x, 0.155, z + 0.165]
          ],
          0.010,
          ptfeRed
        );
        coldplateGroup.add(inLoop, outLoop);
      }
    }

    // Parallel stainless/PTFE distribution headers + rear blind-mate Stäubli UQD couplers
    for (const r of [0, 1]) {
      const z = -0.14 + r * 0.44;
      const coldRail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.44, 12), mats.coolantBlue);
      coldRail.rotation.z = Math.PI / 2;
      coldRail.position.set(0, 0.155, z - 0.165);
      const hotRail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.44, 12), mats.coolantRed);
      hotRail.rotation.z = Math.PI / 2;
      hotRail.position.set(0, 0.155, z + 0.165);
      coldplateGroup.add(coldRail, hotRail);
    }
    // Braided PTFE side trunk loops sweeping back to rear blind-mate Stäubli UQD couplers
    const { mesh: trunkCold } = createSmoothPipe(
      [
        [-0.72, 0.155, 0.135],
        [-0.74, 0.155, -0.305],
        [-0.68, 0.145, -0.62],
        [-0.58, 0.125, -0.78]
      ],
      0.018,
      ptfeBlue
    );
    const { mesh: trunkHot } = createSmoothPipe(
      [
        [0.72, 0.155, 0.465],
        [0.74, 0.155, 0.025],
        [0.68, 0.145, -0.60],
        [0.58, 0.125, -0.78]
      ],
      0.018,
      ptfeRed
    );
    const uqdSupply = createUQDValve(0x0284c7, 1.15, mats);
    uqdSupply.rotation.x = -Math.PI / 2;
    uqdSupply.position.set(-0.58, 0.125, -0.78);
    const uqdReturn = createUQDValve(0xe11d48, 1.15, mats);
    uqdReturn.rotation.x = -Math.PI / 2;
    uqdReturn.position.set(0.58, 0.125, -0.78);
    coldplateGroup.add(trunkCold, trunkHot, uqdSupply, uqdReturn);

    root.add(npuGroup, coldplateGroup);
    exp.add(npuGroup, new THREE.Vector3(0, 0.09, 0));
    exp.add(coldplateGroup, new THREE.Vector3(0, 0.66, 0));
    tag(npuGroup, { partId: 'node_950dt_array', specKey: 'node_950dt_array', label: '8× 满血昇腾 950DT (144 GB HiZQ 2.0)', subLabel: '4.0 TB/s/卡 · 达芬奇 v3 · 区别于风冷 Atlas 650E 96 GB SKU' });
    tag(coldplateGroup, { partId: 'node_coldplates', specKey: 'node_coldplates', label: '8× 微通道紫铜直触液冷板', subLabel: '并联冷却 8 颗满血 950DT 与 144 GB 朱雀 HBM 堆栈' });
    interactiveGroups.set('node_950dt_array', npuGroup);
    interactiveGroups.set('node_coldplates', coldplateGroup);

    // 2. Kunpeng 950 Host CPU + UBMMU Unified Memory Complex (Rear Zone)
    const hostGroup = new THREE.Group();
    for (const kx of [-0.42, 0.42]) {
      const sock = createBeveledBox(0.245, 0.016, 0.245, 0.012, 0.003, mats.chassisSteel);
      sock.position.set(kx, 0.024, -0.56);
      const cpu = createBeveledBox(0.215, 0.022, 0.215, 0.010, 0.003, kunpeng950Mat);
      cpu.position.set(kx, 0.038, -0.56);
      const cpuVrm = createVRMStageBank(5, 0.048, mats, 'z');
      cpuVrm.scale.setScalar(0.62);
      cpuVrm.position.set(kx + (kx < 0 ? -0.185 : 0.185), 0.018, -0.56);
      hostGroup.add(sock, cpu, cpuVrm);
      for (const dz of [-0.70, -0.42]) {
        const dimm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.044, 0.028), mats.purpleAccent);
        dimm.position.set(kx, 0.038, dz);
        hostGroup.add(dimm);
      }
    }
    const ubmmuBridge = createBeveledBox(0.46, 0.024, 0.145, 0.010, 0.003, optCyan);
    ubmmuBridge.position.set(0, 0.032, -0.56);
    hostGroup.add(ubmmuBridge);

    root.add(hostGroup);
    exp.add(hostGroup, new THREE.Vector3(0, 0.24, -0.24));
    tag(hostGroup, { partId: 'node_kunpeng_ubmmu', specKey: 'node_kunpeng_ubmmu', label: '鲲鹏 950 主机域 & UBMMU 统一编址', subLabel: 'NPU HBM 与主机内存全局统一寻址 (整套 CPU 数官方未披露)' });
    interactiveGroups.set('node_kunpeng_ubmmu', hostGroup);

    // 3. Dense Front UB 2.0 All-Optical Engine (Cyan OSFP) + 400G UBoE/RoCE Scale-Out Bank (Blue OSFP)
    const opticsGroup = new THREE.Group();
    const frontChassis = createBeveledBox(1.58, 0.095, 0.155, 0.012, 0.004, mats.anodizedObsidian);
    frontChassis.position.set(0, 0.062, 0.70);
    const frontVermBar = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.010, 0.012), hwCrimson);
    frontVermBar.position.set(0, 0.106, 0.775);
    opticsGroup.add(frontChassis, frontVermBar);

    // 12× Center UB 2.0 All-Optical OSFP Transceiver Cages (Cyan pull tabs!)
    const ub2Cages = createOSFPCageRow(12, 0.082, mats, 0x00f5d4);
    ub2Cages.position.set(0, 0.062, 0.74);
    opticsGroup.add(ub2Cages);

    // 2× Left + 2× Right 400G UBoE/RoCE OSFP Scale-Out Cages (Blue pull tabs!)
    const soLeft = createOSFPCageRow(2, 0.095, mats, 0x38bdf8);
    soLeft.position.set(-0.645, 0.062, 0.74);
    const soRight = createOSFPCageRow(2, 0.095, mats, 0x38bdf8);
    soRight.position.set(0.645, 0.062, 0.74);
    opticsGroup.add(soLeft, soRight);

    // Ergonomic drawer pull handles on front left & right flanks
    for (const sx of [-1, 1]) {
      const pull = createBeveledBox(0.032, 0.082, 0.048, 0.006, 0.003, mats.chassisSteel);
      pull.position.set(sx * 0.775, 0.062, 0.785);
      opticsGroup.add(pull);
    }

    root.add(opticsGroup);
    exp.add(opticsGroup, new THREE.Vector3(0, 0.08, 0.36));
    tag(opticsGroup, { partId: 'node_ub2_optics', specKey: 'node_ub2_optics', label: 'UB 2.0 全光引擎 & 400G UBoE/RoCE', subLabel: 'Scale-Up 1.0/2.0 硅上限 (0.84/1.68 柜口) + 400G/800G 出域' });
    interactiveGroups.set('node_ub2_optics', opticsGroup);

    // Animated optical pulses flowing between 950DT array and Front UB 2.0 Optical Engine
    const optPulses = [];
    const pGeo = new THREE.SphereGeometry(0.02, 8, 8);
    const pMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      root.add(m);
      optPulses.push({ m, t: i / 8, x: -0.54 + (i % 4) * 0.36 });
    }

    const cpMeshes = [];
    coldplateGroup.traverse((c) => { if (c.isMesh) cpMeshes.push(c); });

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.76,
      defaultCamera: { pos: new THREE.Vector3(2.75, 2.25, 3.05), target: new THREE.Vector3(0, 0.28, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(2.75, 2.25, 3.05), target: new THREE.Vector3(0, 0.28, 0) },
        front: { pos: new THREE.Vector3(0, 1.18, 3.55), target: new THREE.Vector3(0, 0.24, 0) },
        rear: { pos: new THREE.Vector3(0, 1.22, -3.55), target: new THREE.Vector3(0, 0.24, 0) },
        side: { pos: new THREE.Vector3(3.55, 1.22, 0), target: new THREE.Vector3(0, 0.25, 0) },
        top: { pos: new THREE.Vector3(0, 4.05, 0.28), target: new THREE.Vector3(0, 0.1, 0) }
      },
      callouts: [
        { id: 'node_950dt_array', specKey: 'node_950dt_array', label: '8× 满血 950DT (144 GB HiZQ 2.0)', pos: new THREE.Vector3(-0.36, 0.16, 0.14) },
        { id: 'node_coldplates', specKey: 'node_coldplates', label: '紫铜微通道液冷板 (已上浮)', pos: new THREE.Vector3(0.36, 0.82, 0.12) },
        { id: 'node_kunpeng_ubmmu', specKey: 'node_kunpeng_ubmmu', label: '鲲鹏 950 + UBMMU 统一编址', pos: new THREE.Vector3(0, 0.36, -0.76) },
        { id: 'node_ub2_optics', specKey: 'node_ub2_optics', label: 'UB 2.0 全光引擎 & 400G UBoE', pos: new THREE.Vector3(0, 0.22, 1.04) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) { toggleXRayList(cpMeshes, on, mats.rackFrameXray); },
      update(dt, _showLiq, showOpt) {
        const oz = opticsGroup.position.z;
        for (const p of optPulses) {
          p.m.visible = showOpt;
          if (!showOpt) continue;
          p.t = (p.t + dt * 0.55) % 1;
          p.m.position.set(p.x, 0.08 + npuGroup.position.y, THREE.MathUtils.lerp(0.28, 0.74 + oz, p.t));
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 4: 3D SCALE LEAP — CLOUDMATRIX 384 (16 CABS) → ATLAS 950 (160 CABS)
  // Exact 1:1 per-cabinet scale side-by-side so 10× cabs, 21.3× NPU, 23.4× HBM are visceral!
  // ===========================================================================
  function buildGenEvolution() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    // Unified Comparison Stage Slab
    const stage = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.08, 9.2), hallSlabMat);
    stage.position.set(0, -0.04, 0);
    stage.receiveShadow = true;
    root.add(stage);

    const Z_START = -3.60;
    const Z_STEP = 0.48;

    // LEFT SIDE: CloudMatrix 384 — 16 Cabinets (1 Single Row of 16: 6 Compute + 4 UB + 6 Compute, exact same cabinet scale!)
    const cm384Group = new THREE.Group();
    cm384Group.position.set(-5.6, 0, 0);

    const cmPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 8.2), new THREE.MeshStandardMaterial({ color: 0x26140a, roughness: 0.6 }));
    cmPlinth.position.set(0, 0.015, 0);
    cm384Group.add(cmPlinth);

    for (let i = 0; i < 16; i++) {
      const isBus = i >= 6 && i <= 9;
      const z = Z_START + i * Z_STEP;
      const shell = new THREE.Mesh(miniCabShellGeo, mats.anodizedObsidian);
      shell.position.set(0, 0.59, z);
      shell.castShadow = i % 2 === 0;
      cm384Group.add(shell);
      xrayTargets.push(shell);

      const strip = new THREE.Mesh(miniCabStripGeo, isBus ? hwAmber : hwCrimson);
      strip.position.set(0, 1.12, z + 0.215);
      cm384Group.add(strip);

      const opt = new THREE.Mesh(miniCabOptGeo, optCyan);
      opt.position.set(0, 0.86, z + 0.215);
      cm384Group.add(opt);
    }
    const cmBridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 7.6), optCyan);
    cmBridge.position.set(0, 1.32, 0);
    cm384Group.add(cmBridge);

    const cmSign = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.06), evoCmBadgeMat);
    cmSign.position.set(0, 1.72, 3.85);
    cm384Group.add(cmSign);

    root.add(cm384Group);
    exp.add(cm384Group, new THREE.Vector3(-0.9, 0, 0));
    tag(cm384Group, { partId: 'evo_cm384', specKey: 'evo_cm384', label: 'CloudMatrix 384 (16 柜 · 384× 910C)', subLabel: '49.2 TB HBM · ~300 PF BF16 · 上代全光超节点基准' });
    interactiveGroups.set('evo_cm384', cm384Group);

    // RIGHT SIDE: Atlas 950 SuperPoD — Full 160 Cabinets (10 Rows × 16 Cabs at identical cabinet scale!)
    const atlasGroup = new THREE.Group();
    atlasGroup.position.set(2.45, 0, 0);

    const aPlinth = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.03, 8.2), new THREE.MeshStandardMaterial({ color: 0x220c14, roughness: 0.6 }));
    aPlinth.position.set(0, 0.015, 0);
    atlasGroup.add(aPlinth);

    const rowXs = [-3.96, -3.24, -2.28, -1.56, -0.38, 0.38, 1.56, 2.28, 3.24, 3.96];
    for (let r = 0; r < rowXs.length; r++) {
      const isComms = r === 4 || r === 5;
      atlasGroup.add(buildCabinetRow(16, rowXs[r], Z_START, Z_STEP, isComms, xrayTargets));
    }
    for (const bz of [-2.8, 0, 2.8]) {
      const bSpan = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.07, 0.18), optCyan);
      bSpan.position.set(0, 1.46, bz);
      atlasGroup.add(bSpan);
    }
    const aSign = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.24, 0.06), evo950BadgeMat);
    aSign.position.set(0, 1.92, 3.85);
    atlasGroup.add(aSign);

    root.add(atlasGroup);
    exp.add(atlasGroup, new THREE.Vector3(0.85, 0, 0));
    tag(atlasGroup, { partId: 'evo_atlas950', specKey: 'evo_atlas950', targetMode: 'superpod_hall', label: 'Atlas 950 SuperPoD (160 柜 · 8,192× 950DT)', subLabel: '1,152 TiB HiZQ 2.0 · 16 EF FP4 / 8 EF FP8 · 双击进入大厅' });
    interactiveGroups.set('evo_atlas950', atlasGroup);

    // CENTER: 3D Luminous Leap Pillars & Evolution Bridge (10× Cabs, 21.3× NPU, 23.4× HBM, 26.7× BW)
    const leapGroup = new THREE.Group();
    leapGroup.position.set(-3.35, 0, 0);

    // Comparative height bars (CM384 tiny bar vs Atlas 950 soaring pillar!)
    const bars = [
      { z: -2.0, hOld: 0.18, hNew: 1.80, mat: hwAmber },  // 10× Cabinets
      { z: -0.65, hOld: 0.14, hNew: 2.98, mat: hwCrimson }, // 21.3× NPUs (384 -> 8,192)
      { z: 0.70, hOld: 0.13, hNew: 3.15, mat: optCyan },   // 23.4× HBM Pool (49.2 TB -> 1,152 TiB)
      { z: 2.05, hOld: 0.12, hNew: 3.32, mat: scaleOutBlue } // 26.7× HBM BW (1.2 -> 32.77 PB/s)
    ];
    for (const b of bars) {
      const oldBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, b.hOld, 0.22), mats.chassisSteel);
      oldBar.position.set(-0.28, b.hOld / 2, b.z);
      const newBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, b.hNew, 0.26), b.mat);
      newBar.position.set(0.28, b.hNew / 2, b.z);
      leapGroup.add(oldBar, newBar);
    }

    // Glowing Evolution Beam bridging CM384 → Atlas 950
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 0.16), optCyan);
    beam.position.set(-0.1, 0.08, 0);
    leapGroup.add(beam);

    root.add(leapGroup);
    exp.add(leapGroup, new THREE.Vector3(0, 0.45, 0));
    tag(leapGroup, { partId: 'evo_leap_bridge', specKey: 'evo_leap_bridge', label: '代际跨越：21.3× NPU · 23.4× 显存池', subLabel: '384→8,192 卡 · 49.2 TB→1,152 TiB · 1.2→32.77 PB/s' });
    interactiveGroups.set('evo_leap_bridge', leapGroup);

    // Animated pulses flying from CM384 to Atlas 950
    const leapPulses = [];
    const pGeo = new THREE.SphereGeometry(0.06, 8, 8);
    const pMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      root.add(m);
      leapPulses.push({ m, t: i / 8, z: -2.4 + (i % 4) * 1.6 });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0,
      defaultCamera: { pos: new THREE.Vector3(0.5, 8.6, 16.5), target: new THREE.Vector3(0, 0.9, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(0.5, 8.6, 16.5), target: new THREE.Vector3(0, 0.9, 0) },
        front: { pos: new THREE.Vector3(0, 3.6, 18.8), target: new THREE.Vector3(0, 0.9, 0) },
        rear: { pos: new THREE.Vector3(0, 4.0, -18.8), target: new THREE.Vector3(0, 0.9, 0) },
        side: { pos: new THREE.Vector3(18.5, 4.5, 1.8), target: new THREE.Vector3(0, 0.9, 0) },
        top: { pos: new THREE.Vector3(0, 21.5, 1.8), target: new THREE.Vector3(0, 0.2, 0) }
      },
      callouts: [
        { id: 'evo_cm384', specKey: 'evo_cm384', label: 'CloudMatrix 384 (16 柜 · 384× 910C)', pos: new THREE.Vector3(-5.6, 1.95, 1.6) },
        { id: 'evo_leap_bridge', specKey: 'evo_leap_bridge', label: '21.3× NPU · 23.4× 显存 · 26.7× 带宽', pos: new THREE.Vector3(-3.1, 3.35, 0.2) },
        { id: 'evo_atlas950', specKey: 'evo_atlas950', mode: 'superpod_hall', label: 'Atlas 950 SuperPoD (160 柜 · 8,192× 950DT)', pos: new THREE.Vector3(2.5, 2.15, 1.6) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) { toggleXRayList(xrayTargets, on, mats.rackFrameXray); },
      update(dt, _showLiq, showOpt) {
        for (const p of leapPulses) {
          p.m.visible = showOpt;
          if (!showOpt) continue;
          p.t = (p.t + dt * 0.42) % 1;
          const x = THREE.MathUtils.lerp(-5.3 + cm384Group.position.x + 5.6, -1.6 + atlasGroup.position.x - 2.45, p.t);
          const y = 0.55 + Math.sin(p.t * Math.PI) * 1.1;
          p.m.position.set(x, y, p.z);
        }
      }
    };
  }

  return {
    superpod_hall: buildSuperpodHall(),
    compute_cab: buildComputeCab(),
    ub_mesh_node: buildUbMeshNode(),
    gen_evolution: buildGenEvolution()
  };
}
