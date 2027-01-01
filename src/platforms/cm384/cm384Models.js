import * as THREE from 'three';
import { createCustomChipTexture, createBadgeTexture } from '../../utils/materials.js';

// Authentic 3D Studio Models for Huawei CloudMatrix 384 (Atlas 900 A3 SuperPoD)
// 4 Interactive Views:
//   1. pod: Full 16-Rack SuperPoD (6 Left Liquid Compute Racks + 4 Center Air-Cooled UB Optical Bus Racks + 6 Right Liquid Compute Racks + 6,912 LPO Overhead Optical Bridges + Liquid Headers)
//   2. compute_rack: Single 47U Atlas 900 A3 Liquid Compute Rack (4x 8-NPU Nodes = 32x 910C + 16x Kunpeng 920 + 576 LPO Patch + Blue/Red Liquid Manifolds + 380V Power)
//   3. node_910c: Exploded 8x Dual-Die Ascend 910C + 4x Kunpeng 920 Liquid Node (Copper Cold Plates + 400G LPO Optical Front Bank)
//   4. ub_rack: Exploded 47U Air-Cooled UnifiedBus Optical Switch Rack (Dense UB Switch Blades + 1,728x 400G LPO Ports + Rear Fan Wall + PSUs)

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

export function buildCm384Views(mats) {
  const hwCrimson = new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.45, metalness: 0.55, roughness: 0.28 });
  const hwAmber = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.4, metalness: 0.55, roughness: 0.3 });
  const fiberCyan = new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x06b6d4, emissiveIntensity: 0.55, metalness: 0.2, roughness: 0.3 });
  const fiberYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.35, roughness: 0.42 });

  const die910cMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('HUAWEI', 'ASCEND 910C', '128GB HBM · 3.2TB/s', 'DUAL-DIE · UB 784GB/s', '#fb7185', false),
    metalness: 0.72, roughness: 0.18
  });
  const kunpengMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('HUAWEI', 'KUNPENG 920', 'ARM64 HOST CPU', 'UNIFIEDBUS COHERENT', '#a855f7', true),
    metalness: 0.86, roughness: 0.24
  });
  const ubAsicMat = new THREE.MeshStandardMaterial({
    map: createCustomChipTexture('HUAWEI', 'UNIFIEDBUS', 'OPTICAL SWITCH ASIC', 'LOAD/STORE MEMORY FAB', '#f97316', false),
    metalness: 0.72, roughness: 0.2
  });
  const computeBadgeMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('HUAWEI ATLAS', '900 A3 · LIQUID COMPUTE', '#e11d48'),
    roughness: 0.35, metalness: 0.45
  });
  const ubBadgeMat = new THREE.MeshStandardMaterial({
    map: createBadgeTexture('HUAWEI', 'UNIFIEDBUS · 400G LPO', '#f97316'),
    roughness: 0.35, metalness: 0.45
  });

  // ===========================================================================
  // VIEW 1: 16-RACK CLOUDMATRIX 384 SUPERPOD (6 Left + 4 Center UB + 6 Right)
  // ===========================================================================
  function buildPod() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    const RW = 0.48, RH = 2.15, RD = 0.86, GAP = 0.54;
    // 16 racks positioned along X from -4.05 to +4.05:
    // indices 0..5 = Left Compute Racks (6)
    // indices 6..9 = Center UB Air-Cooled Optical Switch Racks (4)
    // indices 10..15 = Right Compute Racks (6)
    const rackX = (idx) => (idx - 7.5) * GAP;

    const leftWing = new THREE.Group();
    const centerUb = new THREE.Group();
    const rightWing = new THREE.Group();

    function makeMiniRack(idx, isBus) {
      const g = new THREE.Group();
      const x = rackX(idx);
      g.position.set(x, 0, 0);

      const shell = new THREE.Mesh(new THREE.BoxGeometry(RW, RH, RD), mats.rackFrame);
      shell.position.set(0, RH / 2, 0);
      shell.castShadow = true;
      shell.receiveShadow = true;
      g.add(shell);
      xrayTargets.push(shell);

      // Front door louver
      const door = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.04, RH - 0.16, 0.025), mats.bezelVent);
      door.position.set(0, RH / 2 - 0.03, RD / 2 + 0.012);
      g.add(door);

      // Top brand accent strip
      const strip = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.03, 0.055, 0.032), isBus ? hwAmber : hwCrimson);
      strip.position.set(0, RH - 0.045, RD / 2 + 0.016);
      g.add(strip);

      if (isBus) {
        // Dense glowing 400G LPO switch blades across front
        for (let b = 0; b < 8; b++) {
          const by = 0.36 + b * 0.21;
          const blade = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.08, 0.14, 0.03), mats.brushedDarkMetal);
          blade.position.set(0, by, RD / 2 + 0.022);
          g.add(blade);
          const lpoStrip = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.12, 0.032, 0.036), fiberCyan);
          lpoStrip.position.set(0, by, RD / 2 + 0.026);
          g.add(lpoStrip);
        }
      } else {
        // 4x Atlas 900 A3 8-NPU Liquid Compute Nodes stacked inside each compute rack
        for (let n = 0; n < 4; n++) {
          const ny = 0.38 + n * 0.41;
          const node = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.07, 0.32, RD - 0.08), mats.chassisCover);
          node.position.set(0, ny, 0.02);
          g.add(node);
          const nodeFront = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.11, 0.04, 0.03), hwCrimson);
          nodeFront.position.set(0, ny + 0.10, RD / 2 + 0.022);
          g.add(nodeFront);
          const lpoRow = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.13, 0.028, 0.03), fiberCyan);
          lpoRow.position.set(0, ny - 0.06, RD / 2 + 0.022);
          g.add(lpoRow);
        }
        // Rear mini blue/red vertical manifolds for liquid compute racks
        const coldM = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, RH - 0.18, 8), mats.coolantBlue);
        coldM.position.set(-RW * 0.32, RH / 2, -RD / 2 - 0.025);
        const hotM = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, RH - 0.18, 8), mats.coolantRed);
        hotM.position.set(RW * 0.32, RH / 2, -RD / 2 - 0.025);
        g.add(coldM, hotM);
      }

      // Top fiber exit chute
      const chute = new THREE.Mesh(new THREE.BoxGeometry(RW * 0.42, 0.14, 0.16), isBus ? hwAmber : fiberYellow);
      chute.position.set(0, RH + 0.07, 0.12);
      g.add(chute);

      return g;
    }

    for (let i = 0; i < 6; i++) leftWing.add(makeMiniRack(i, false));
    for (let i = 6; i < 10; i++) centerUb.add(makeMiniRack(i, true));
    for (let i = 10; i < 16; i++) rightWing.add(makeMiniRack(i, false));

    root.add(leftWing, centerUb, rightWing);
    exp.add(leftWing, new THREE.Vector3(-0.48, 0, 0));
    exp.add(centerUb, new THREE.Vector3(0, 0, 0.56));
    exp.add(rightWing, new THREE.Vector3(0.48, 0, 0));

    tag(leftWing, { partId: 'cm_compute_left', specKey: 'cm_compute_wing', targetMode: 'compute_rack', label: '左翼 6× 液冷计算柜 (#1–#6)', subLabel: '192× 昇腾 910C + 96× 鲲鹏 920 · 双击拆解单计算柜' });
    tag(centerUb, { partId: 'cm_ub_center', specKey: 'cm_ub_racks', targetMode: 'ub_rack', label: '中央 4× 灵衢 UB 全光交换柜', subLabel: '承接 6,912× 400G LPO 硅光 · 纯风冷 · 双击拆解交换柜' });
    tag(rightWing, { partId: 'cm_compute_right', specKey: 'cm_compute_wing', targetMode: 'compute_rack', label: '右翼 6× 液冷计算柜 (#7–#12)', subLabel: '192× 昇腾 910C + 96× 鲲鹏 920 · 双击拆解单计算柜' });
    interactiveGroups.set('cm_compute_left', leftWing);
    interactiveGroups.set('cm_ub_center', centerUb);
    interactiveGroups.set('cm_compute_right', rightWing);

    // Overhead Dual-Tier 6,912× 400G LPO Optical Raceway Bridge
    const bridgeGroup = new THREE.Group();
    const spanW = 16 * GAP + 0.1;
    for (const bz of [-0.14, 0.16]) {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.06, 0.16), fiberYellow);
      tray.position.set(0, RH + 0.18, bz);
      bridgeGroup.add(tray);
      const fiberCore = new THREE.Mesh(new THREE.BoxGeometry(spanW - 0.1, 0.035, 0.10), fiberCyan);
      fiberCore.position.set(0, RH + 0.22, bz);
      bridgeGroup.add(fiberCore);
    }
    root.add(bridgeGroup);
    exp.add(bridgeGroup, new THREE.Vector3(0, 0.48, 0));
    tag(bridgeGroup, { partId: 'cm_fiber_bridge', specKey: 'cm_lpo_optics', targetMode: 'ub_rack', label: '顶部 6,912× 400G LPO 光纤桥架', subLabel: '全光灵衢 UB 互连 · 384 卡零铜缆限制 · 双击看交换柜' });
    interactiveGroups.set('cm_fiber_bridge', bridgeGroup);

    // Rear Liquid Cooling Header Trunks feeding ONLY Left 6 & Right 6 Compute Racks (Skipping Center 4 Air-Cooled UB Racks!)
    const liquidGroup = new THREE.Group();
    for (const wingX of [-2.70, 2.70]) {
      const coldPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 3.2, 12), mats.coolantBlue);
      coldPipe.rotation.z = Math.PI / 2;
      coldPipe.position.set(wingX, 0.28, -RD / 2 - 0.18);
      const hotPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 3.2, 12), mats.coolantRed);
      hotPipe.rotation.z = Math.PI / 2;
      hotPipe.position.set(wingX, 0.46, -RD / 2 - 0.18);
      liquidGroup.add(coldPipe, hotPipe);
    }
    root.add(liquidGroup);
    exp.add(liquidGroup, new THREE.Vector3(0, 0, -0.45));
    tag(liquidGroup, { partId: 'cm_liquid_trunk', specKey: 'cm_cooling_hybrid', targetMode: 'compute_rack', label: '12 液冷计算柜供回水干管', subLabel: '仅接入左右 12 计算柜，中央 4 座光交换柜采用纯风冷' });
    interactiveGroups.set('cm_liquid_trunk', liquidGroup);

    // Animated LPO Optical Pulses along Overhead Bridge + Liquid Coolant Particles along Rear Trunks
    const opticalParticles = [];
    const optGeo = new THREE.SphereGeometry(0.034, 8, 8);
    const optMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(optGeo, optMat);
      const fromLeft = i < 12;
      root.add(m);
      opticalParticles.push({ m, t: (i % 12) / 12, fromLeft, z: i % 2 === 0 ? 0.16 : -0.14 });
    }

    const liqParticles = [];
    const liqGeo = new THREE.SphereGeometry(0.028, 8, 8);
    const coldMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const hotMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (let i = 0; i < 16; i++) {
      const isHot = i % 2 === 1;
      const isRight = i >= 8;
      const m = new THREE.Mesh(liqGeo, isHot ? hotMat : coldMat);
      root.add(m);
      liqParticles.push({ m, t: (i % 8) / 8, isHot, isRight });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0,
      defaultCamera: { pos: new THREE.Vector3(1.8, 5.1, 15.8), target: new THREE.Vector3(0, 1.15, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(6.8, 4.8, 13.8), target: new THREE.Vector3(0, 1.15, 0) },
        front: { pos: new THREE.Vector3(0, 1.65, 16.5), target: new THREE.Vector3(0, 1.15, 0) },
        rear: { pos: new THREE.Vector3(0, 1.85, -16.5), target: new THREE.Vector3(0, 1.1, 0) },
        side: { pos: new THREE.Vector3(13.5, 2.4, 1.6), target: new THREE.Vector3(0, 1.15, 0) },
        top: { pos: new THREE.Vector3(0, 14.5, 2.2), target: new THREE.Vector3(0, 0.8, 0) }
      },
      callouts: [
        { id: 'cm_compute_left', specKey: 'cm_compute_wing', mode: 'compute_rack', label: '左 6× 液冷计算柜 (192× 910C)', pos: new THREE.Vector3(-2.7, 1.45, 0.5) },
        { id: 'cm_ub_center', specKey: 'cm_ub_racks', mode: 'ub_rack', label: '中 4× 灵衢 UB 光交换柜 (风冷)', pos: new THREE.Vector3(0, 1.55, 0.55) },
        { id: 'cm_compute_right', specKey: 'cm_compute_wing', mode: 'compute_rack', label: '右 6× 液冷计算柜 (192× 910C)', pos: new THREE.Vector3(2.7, 1.45, 0.5) },
        { id: 'cm_fiber_bridge', specKey: 'cm_lpo_optics', mode: 'ub_rack', label: '6,912× 400G LPO 全光桥架', pos: new THREE.Vector3(0, 2.48, 0.16) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) { for (const m of xrayTargets) m.material = on ? mats.rackFrameXray : mats.rackFrame; },
      update(dt, showLiq, showOpt) {
        for (const p of opticalParticles) {
          p.m.visible = showOpt;
          if (!showOpt) continue;
          p.t = (p.t + dt * 0.42) % 1;
          const x = p.fromLeft ? THREE.MathUtils.lerp(-4.0, 0.0, p.t) : THREE.MathUtils.lerp(4.0, 0.0, p.t);
          p.m.position.set(x, RH + 0.25 + bridgeGroup.position.y, p.z);
        }
        for (const p of liqParticles) {
          p.m.visible = showLiq;
          if (!showLiq) continue;
          p.t = (p.t + dt * 0.45) % 1;
          const x0 = p.isRight ? 1.15 : -4.25;
          const x1 = p.isRight ? 4.25 : -1.15;
          const x = p.isHot ? THREE.MathUtils.lerp(x1, x0, p.t) : THREE.MathUtils.lerp(x0, x1, p.t);
          p.m.position.set(x, p.isHot ? 0.46 : 0.28, -RD / 2 - 0.18 + liquidGroup.position.z);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 2: SINGLE 47U LIQUID-COOLED COMPUTE RACK (32× Ascend 910C + 16× Kunpeng 920)
  // ===========================================================================
  function buildComputeRack() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    const RW = 0.72, RH = 2.38, RD = 1.04;

    // Outer 47U Rack Frame
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.035, RH, RD), mats.rackFrame);
    frameL.position.set(-RW / 2, RH / 2, 0);
    const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.035, RH, RD), mats.rackFrame);
    frameR.position.set(RW / 2, RH / 2, 0);
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.05, RD), mats.rackFrame);
    frameTop.position.set(0, RH, 0);
    const frameBot = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.05, RD), mats.rackFrame);
    frameBot.position.set(0, 0.025, 0);
    root.add(frameL, frameR, frameTop, frameBot);
    xrayTargets.push(frameL, frameR);

    const header = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.04, 0.12, 0.04), computeBadgeMat);
    header.position.set(0, RH - 0.06, RD / 2 + 0.015);
    root.add(header);

    // 1. 4x Atlas 900 A3 8-NPU Liquid Nodes
    const nodesGroup = new THREE.Group();
    for (let n = 0; n < 4; n++) {
      const ny = 0.56 + n * 0.39;
      const ng = new THREE.Group();
      ng.position.set(0, ny, 0);

      const box = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.09, 0.31, RD - 0.14), mats.chassisCover);
      box.castShadow = true;
      ng.add(box);
      const redBar = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.12, 0.038, 0.03), hwCrimson);
      redBar.position.set(0, 0.11, (RD - 0.14) / 2 + 0.01);
      ng.add(redBar);
      // Front 144x LPO optical ports per node
      for (let p = 0; p < 8; p++) {
        const port = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.048, 0.035), fiberCyan);
        port.position.set(-0.24 + p * 0.068, -0.05, (RD - 0.14) / 2 + 0.015);
        ng.add(port);
      }
      // Rear blind-mate liquid QDs
      for (const qx of [-0.18, 0.18]) {
        const qd = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 10), qx < 0 ? mats.coolantBlue : mats.coolantRed);
        qd.rotation.x = Math.PI / 2;
        qd.position.set(qx, 0, -(RD - 0.14) / 2 - 0.04);
        ng.add(qd);
      }
      nodesGroup.add(ng);
      exp.add(ng, new THREE.Vector3(0, (n - 1.5) * 0.06, 0.36 + n * 0.14));
    }
    root.add(nodesGroup);
    tag(nodesGroup, { partId: 'rack_nodes', specKey: 'cm_node_overview', targetMode: 'node_910c', label: '4× Atlas 900 A3 8卡液冷节点', subLabel: '共 32× 昇腾 910C + 16× 鲲鹏 920 · 双击进入单节点爆炸图' });
    interactiveGroups.set('rack_nodes', nodesGroup);

    // 2. Top-of-Rack 576-port 400G LPO Optical Patch Panel
    const optGroup = new THREE.Group();
    const patchBox = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.09, 0.22, RD - 0.22), mats.brushedDarkMetal);
    patchBox.position.set(0, 2.12, 0);
    optGroup.add(patchBox);
    const lpoBank = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.14, 0.11, 0.04), fiberCyan);
    lpoBank.position.set(0, 2.12, (RD - 0.22) / 2 + 0.015);
    optGroup.add(lpoBank);
    root.add(optGroup);
    exp.add(optGroup, new THREE.Vector3(0, 0.32, 0.26));
    tag(optGroup, { partId: 'rack_optics', specKey: 'cm_lpo_optics', targetMode: 'ub_rack', label: '柜顶 576 路 400G LPO 光汇聚架', subLabel: '通过顶部桥架连接至中央 4 座灵衢 UB 交换柜' });
    interactiveGroups.set('rack_optics', optGroup);

    // 3. Rear Dual Vertical Stainless Liquid Manifolds
    const manGroup = new THREE.Group();
    const coldM = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, RH - 0.22, 16), mats.coolantBlue);
    coldM.position.set(-0.22, RH / 2, -RD / 2 - 0.05);
    const hotM = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, RH - 0.22, 16), mats.coolantRed);
    hotM.position.set(0.22, RH / 2, -RD / 2 - 0.05);
    manGroup.add(coldM, hotM);
    root.add(manGroup);
    exp.add(manGroup, new THREE.Vector3(0, 0, -0.42));
    tag(manGroup, { partId: 'rack_manifolds', specKey: 'cm_cooling_hybrid', label: '直触液冷供/回水分水器', subLabel: '单柜承载 ~42 kW 散热负荷 · 盲插防滴漏' });
    interactiveGroups.set('rack_manifolds', manGroup);

    // 4. Bottom 380V AC → 48V DC Power Shelf
    const pwrGroup = new THREE.Group();
    const pwrBox = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.09, 0.26, RD - 0.18), mats.rackFrame);
    pwrBox.position.set(0, 0.22, 0);
    pwrGroup.add(pwrBox);
    for (let p = 0; p < 6; p++) {
      const pm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.18, 0.04), mats.busbarSilverCopper);
      pm.position.set(-0.23 + p * 0.092, 0.22, (RD - 0.18) / 2 + 0.015);
      pwrGroup.add(pm);
    }
    root.add(pwrGroup);
    exp.add(pwrGroup, new THREE.Vector3(0, -0.15, 0.35));
    tag(pwrGroup, { partId: 'rack_power', specKey: 'cm_power_system', label: '380V 三相供电框 (48V 冗余母排)', subLabel: '单计算柜 ~42 kW 供电 · N+1 热插拔冗余' });
    interactiveGroups.set('rack_power', pwrGroup);

    // Vertical Coolant Particles
    const liqP = [];
    const geo = new THREE.SphereGeometry(0.025, 8, 8);
    const cM = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const hM = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    for (let i = 0; i < 12; i++) {
      const hot = i >= 6;
      const m = new THREE.Mesh(geo, hot ? hM : cM);
      root.add(m);
      liqP.push({ m, t: (i % 6) / 6, hot });
    }

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.35,
      defaultCamera: { pos: new THREE.Vector3(3.45, 2.45, 3.95), target: new THREE.Vector3(0, 1.18, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(3.45, 2.45, 3.95), target: new THREE.Vector3(0, 1.18, 0) },
        front: { pos: new THREE.Vector3(0, 1.28, 4.5), target: new THREE.Vector3(0, 1.18, 0) },
        rear: { pos: new THREE.Vector3(0, 1.28, -4.5), target: new THREE.Vector3(0, 1.18, 0) },
        side: { pos: new THREE.Vector3(4.4, 1.28, 0.2), target: new THREE.Vector3(0, 1.18, 0) },
        top: { pos: new THREE.Vector3(0, 4.9, 0.8), target: new THREE.Vector3(0, 1.1, 0) }
      },
      callouts: [
        { id: 'rack_nodes', specKey: 'cm_node_overview', mode: 'node_910c', label: '4× 8卡 910C 节点 (32卡/柜)', pos: new THREE.Vector3(0, 1.32, 0.56) },
        { id: 'rack_optics', specKey: 'cm_lpo_optics', mode: 'ub_rack', label: '576× 400G LPO 汇聚架', pos: new THREE.Vector3(0, 2.15, 0.5) },
        { id: 'rack_manifolds', specKey: 'cm_cooling_hybrid', label: '蓝冷/红热液冷集管', pos: new THREE.Vector3(-0.24, 1.2, -0.62) },
        { id: 'rack_power', specKey: 'cm_power_system', label: '380V 供电框 (~42 kW)', pos: new THREE.Vector3(0, 0.22, 0.54) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) { for (const m of xrayTargets) m.material = on ? mats.rackFrameXray : mats.rackFrame; },
      update(dt, showLiq) {
        for (const p of liqP) {
          p.m.visible = showLiq;
          if (!showLiq) continue;
          p.t = (p.t + dt * 0.45) % 1;
          const y = p.hot ? THREE.MathUtils.lerp(0.22, 2.18, p.t) : THREE.MathUtils.lerp(2.18, 0.22, p.t);
          p.m.position.set(p.hot ? 0.22 : -0.22, y, -RD / 2 - 0.05 + manGroup.position.z);
        }
      }
    };
  }

  // ===========================================================================
  // VIEW 3: EXPLODED 8× ASCEND 910C + 4× KUNPENG 920 LIQUID COMPUTE NODE
  // ===========================================================================
  function buildNode910c() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();

    // Base HDI Multi-Layer Motherboard (W=1.54, D=1.52)
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.032, 1.52), mats.pcbBianca);
    pcb.receiveShadow = true;
    root.add(pcb);

    // 1. 8× Dual-Die Ascend 910C NPUs (2 rows × 4 cols across center/front)
    const chipsGroup = new THREE.Group();
    const coldplatesGroup = new THREE.Group();
    const npuPos = [];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const x = -0.51 + c * 0.34;
        const z = -0.14 + r * 0.44;
        npuPos.push([x, z]);

        const sub = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.018, 0.28), mats.b300Substrate);
        sub.position.set(x, 0.025, z);
        chipsGroup.add(sub);

        // Dual Compute Dies side-by-side (Authentic 910C dual-die packaging!)
        for (const dx of [-0.052, 0.052]) {
          const die = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.015, 0.14), die910cMat);
          die.position.set(x + dx, 0.042, z);
          chipsGroup.add(die);
        }
        // Surrounding HBM stacks (128 GB total per 910C)
        for (const sz of [-0.105, 0.105]) {
          for (const sx of [-0.075, 0, 0.075]) {
            const hbm = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.014, 0.032), mats.hbmStack);
            hbm.position.set(x + sx, 0.04, z + sz);
            chipsGroup.add(hbm);
          }
        }

        // Copper Micro-Channel Liquid Cold Plate lifting above each 910C
        const cp = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.034, 0.27), mats.copper);
        cp.position.set(x, 0.085, z);
        cp.castShadow = true;
        coldplatesGroup.add(cp);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.05), mats.qdSteel);
        cap.position.set(x, 0.108, z);
        coldplatesGroup.add(cap);
      }
    }
    // Copper coolant manifold pipes linking cold plates
    for (const rz of [-0.14, 0.30]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.38, 10), rz < 0 ? mats.coolantBlue : mats.coolantRed);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(0, 0.118, rz);
      coldplatesGroup.add(pipe);
    }

    root.add(chipsGroup, coldplatesGroup);
    exp.add(chipsGroup, new THREE.Vector3(0, 0.08, 0));
    exp.add(coldplatesGroup, new THREE.Vector3(0, 0.62, 0));
    tag(chipsGroup, { partId: 'node_910c_chips', specKey: 'cm_910c_chip', label: '8× 昇腾 910C 双芯 NPU 阵列', subLabel: '单卡双裸晶 + 128 GB HBM @ 3.2 TB/s · 总计 1 TB HBM' });
    tag(coldplatesGroup, { partId: 'node_coldplates', specKey: 'cm_coldplate', label: '8× 微通道紫铜直触液冷板', subLabel: '并联冷却 8× 600W 双芯 910C 与周边 HBM' });
    interactiveGroups.set('node_910c_chips', chipsGroup);
    interactiveGroups.set('node_coldplates', coldplatesGroup);

    // 2. 4× Kunpeng 920 Host CPUs + DDR5 Banks (Rear Zone, z = -0.56)
    const cpuGroup = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const kx = -0.51 + k * 0.34;
      const cpu = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.18), kunpengMat);
      cpu.position.set(kx, 0.028, -0.56);
      cpuGroup.add(cpu);
      // DDR5 DIMM banks flanking each Kunpeng CPU
      for (const dz of [-0.69, -0.43]) {
        const dimm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.042, 0.026), mats.purpleAccent);
        dimm.position.set(kx, 0.036, dz);
        cpuGroup.add(dimm);
      }
    }
    root.add(cpuGroup);
    exp.add(cpuGroup, new THREE.Vector3(0, 0.24, -0.22));
    tag(cpuGroup, { partId: 'node_kunpeng', specKey: 'cm_kunpeng920', label: '4× 鲲鹏 920 主机 CPU + DDR5', subLabel: '1:2 黄金 CPU:NPU 配比 · 统一接入灵衢总线内存池' });
    interactiveGroups.set('node_kunpeng', cpuGroup);

    // 3. Front 400G OSFP LPO Silicon-Photonics Optical Interface Bank (z = +0.68)
    const lpoGroup = new THREE.Group();
    const lpoBar = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.085, 0.14), mats.chassisSteel);
    lpoBar.position.set(0, 0.06, 0.68);
    lpoGroup.add(lpoBar);
    for (let i = 0; i < 16; i++) {
      const cage = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.048, 0.16), fiberCyan);
      cage.position.set(-0.64 + i * 0.085, 0.06, 0.72);
      lpoGroup.add(cage);
    }
    root.add(lpoGroup);
    exp.add(lpoGroup, new THREE.Vector3(0, 0.08, 0.34));
    tag(lpoGroup, { partId: 'node_lpo_front', specKey: 'cm_lpo_optics', label: '前置 400G OSFP LPO 硅光接口阵列', subLabel: '每卡 392单/784双 GB/s 全光直连中央 4 座 UB 总线柜' });
    interactiveGroups.set('node_lpo_front', lpoGroup);

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.75,
      defaultCamera: { pos: new THREE.Vector3(2.65, 2.18, 2.95), target: new THREE.Vector3(0, 0.28, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(2.65, 2.18, 2.95), target: new THREE.Vector3(0, 0.28, 0) },
        front: { pos: new THREE.Vector3(0, 1.15, 3.45), target: new THREE.Vector3(0, 0.24, 0) },
        rear: { pos: new THREE.Vector3(0, 1.18, -3.45), target: new THREE.Vector3(0, 0.24, 0) },
        side: { pos: new THREE.Vector3(3.45, 1.18, 0), target: new THREE.Vector3(0, 0.25, 0) },
        top: { pos: new THREE.Vector3(0, 3.9, 0.28), target: new THREE.Vector3(0, 0.1, 0) }
      },
      callouts: [
        { id: 'node_910c_chips', specKey: 'cm_910c_chip', label: '8× 双芯 910C (1 TB HBM)', pos: new THREE.Vector3(-0.34, 0.16, 0.12) },
        { id: 'node_coldplates', specKey: 'cm_coldplate', label: '微通道紫铜冷板 (已上浮)', pos: new THREE.Vector3(0.32, 0.78, 0.1) },
        { id: 'node_kunpeng', specKey: 'cm_kunpeng920', label: '4× 鲲鹏 920 CPU', pos: new THREE.Vector3(0, 0.36, -0.74) },
        { id: 'node_lpo_front', specKey: 'cm_lpo_optics', label: '400G LPO 硅光口阵列', pos: new THREE.Vector3(0, 0.2, 0.98) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay() {},
      update() {}
    };
  }

  // ===========================================================================
  // VIEW 4: 47U AIR-COOLED UNIFIEDBUS OPTICAL SWITCH RACK (1,728× 400G LPO/Rack)
  // ===========================================================================
  function buildUbRack() {
    const root = new THREE.Group();
    const exp = makeExploder();
    const interactiveGroups = new Map();
    const xrayTargets = [];

    const RW = 0.74, RH = 2.38, RD = 1.02;
    const fL = new THREE.Mesh(new THREE.BoxGeometry(0.035, RH, RD), mats.rackFrame);
    fL.position.set(-RW / 2, RH / 2, 0);
    const fR = new THREE.Mesh(new THREE.BoxGeometry(0.035, RH, RD), mats.rackFrame);
    fR.position.set(RW / 2, RH / 2, 0);
    const fT = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.05, RD), mats.rackFrame);
    fT.position.set(0, RH, 0);
    const fB = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.05, RD), mats.rackFrame);
    fB.position.set(0, 0.025, 0);
    root.add(fL, fR, fT, fB);
    xrayTargets.push(fL, fR);

    const hdr = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.04, 0.12, 0.04), ubBadgeMat);
    hdr.position.set(0, RH - 0.06, RD / 2 + 0.015);
    root.add(hdr);

    // 1. 8× High-Density UB Optical Switch Blades + Internal ASICs
    const bladesGroup = new THREE.Group();
    const lpoFrontGroup = new THREE.Group();
    for (let b = 0; b < 8; b++) {
      const by = 0.48 + b * 0.21;
      const bg = new THREE.Group();
      bg.position.set(0, by, 0);
      const bladePcb = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.10, 0.03, RD - 0.18), mats.pcbSwitch);
      bg.add(bladePcb);
      for (const ax of [-0.16, 0.16]) {
        const asic = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.16), ubAsicMat);
        asic.position.set(ax, 0.038, -0.04);
        bg.add(asic);
      }
      bladesGroup.add(bg);
      exp.add(bg, new THREE.Vector3(0, (b - 3.5) * 0.035, 0.28 + (b % 2) * 0.18));

      // Front 400G LPO Transceiver Bank per blade
      const fg = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.11, 0.11, 0.065), fiberCyan);
      fg.position.set(0, by + 0.02, RD / 2 + 0.01);
      lpoFrontGroup.add(fg);
    }
    root.add(bladesGroup, lpoFrontGroup);
    exp.add(lpoFrontGroup, new THREE.Vector3(0, 0, 0.62));
    tag(bladesGroup, { partId: 'ub_blades', specKey: 'cm_ub_switch_blade', label: '灵衢 UB 核心全光交换刀片', subLabel: '支持内存级 Load/Store 转发 · 无阻塞 384 卡全互联' });
    tag(lpoFrontGroup, { partId: 'ub_transceivers', specKey: 'cm_lpo_optics', label: '1,728× 400G OSFP LPO 光模块/柜', subLabel: '4 座总线柜共 6,912 路 LPO 硅光 · 去 DSP 低功耗' });
    interactiveGroups.set('ub_blades', bladesGroup);
    interactiveGroups.set('ub_transceivers', lpoFrontGroup);

    // 2. Rear High-Static-Pressure Fan Tray Wall (Air-Cooled Optimization!)
    const fanGroup = new THREE.Group();
    for (let r = 0; r < 6; r++) {
      for (const fx of [-0.18, 0.18]) {
        const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), mats.chassisSteel);
        fan.rotation.x = Math.PI / 2;
        fan.position.set(fx, 0.52 + r * 0.28, -RD / 2 - 0.02);
        fanGroup.add(fan);
      }
    }
    root.add(fanGroup);
    exp.add(fanGroup, new THREE.Vector3(0, 0, -0.45));
    tag(fanGroup, { partId: 'ub_fans', specKey: 'cm_ub_airflow', label: '背部高风量热插拔散热风扇墙', subLabel: '纯风冷恒温冷却 1,728 颗硅光模块，维护零放水' });
    interactiveGroups.set('ub_fans', fanGroup);

    // 3. Bottom Redundant Power Shelf
    const pwrGroup = new THREE.Group();
    const pBox = new THREE.Mesh(new THREE.BoxGeometry(RW - 0.1, 0.22, RD - 0.18), mats.busbarSilverCopper);
    pBox.position.set(0, 0.18, 0);
    pwrGroup.add(pBox);
    root.add(pwrGroup);
    exp.add(pwrGroup, new THREE.Vector3(0, -0.15, 0.25));
    tag(pwrGroup, { partId: 'ub_power', specKey: 'cm_power_system', label: '双路冗余开关电源架', subLabel: '保障全光交换平面 7×24 零中断' });
    interactiveGroups.set('ub_power', pwrGroup);

    return {
      root,
      interactiveGroups,
      defaultExplode: 0.62,
      defaultCamera: { pos: new THREE.Vector3(3.45, 2.45, 3.95), target: new THREE.Vector3(0, 1.18, 0) },
      cameraPresets: {
        iso: { pos: new THREE.Vector3(3.45, 2.45, 3.95), target: new THREE.Vector3(0, 1.18, 0) },
        front: { pos: new THREE.Vector3(0, 1.28, 4.5), target: new THREE.Vector3(0, 1.18, 0) },
        rear: { pos: new THREE.Vector3(0, 1.28, -4.5), target: new THREE.Vector3(0, 1.18, 0) },
        side: { pos: new THREE.Vector3(4.4, 1.28, 0.1), target: new THREE.Vector3(0, 1.18, 0) },
        top: { pos: new THREE.Vector3(0, 4.9, 0.8), target: new THREE.Vector3(0, 1.1, 0) }
      },
      callouts: [
        { id: 'ub_transceivers', specKey: 'cm_lpo_optics', label: '1,728× 400G LPO 光模块阵', pos: new THREE.Vector3(0, 1.45, 0.92) },
        { id: 'ub_blades', specKey: 'cm_ub_switch_blade', label: '灵衢 UB 交换 ASIC 刀片', pos: new THREE.Vector3(0, 1.1, 0.18) },
        { id: 'ub_fans', specKey: 'cm_ub_airflow', label: '纯风冷高静压风扇墙', pos: new THREE.Vector3(0, 1.2, -0.82) }
      ],
      setExplode(a) { exp.apply(a); },
      setXRay(on) { for (const m of xrayTargets) m.material = on ? mats.rackFrameXray : mats.rackFrame; },
      update() {}
    };
  }

  return {
    pod: buildPod(),
    compute_rack: buildComputeRack(),
    node_910c: buildNode910c(),
    ub_rack: buildUbRack()
  };
}
