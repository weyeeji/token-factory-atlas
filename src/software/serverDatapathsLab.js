import * as THREE from 'three';
import { createInfraLab } from '../infra/infraShell.js';
import {
  createBeveledBox,
  createOSFPCageRow,
  createSmoothPipe,
  createSkivedFinArray
} from '../utils/realisticParts.js';
import { createMaterials } from '../utils/materials.js';

// ============================================================================
// SHARED PBR MATERIAL CACHE (marked sharedMat=true so clearGroup keeps them)
// ============================================================================

let _sharedMats = null;
function getSharedMats() {
  if (!_sharedMats) {
    _sharedMats = createMaterials();
    for (const mat of Object.values(_sharedMats)) {
      if (mat && mat.userData) mat.userData.sharedMat = true;
    }
  }
  return _sharedMats;
}

// ============================================================================
// UI HELPER: COPY-READY BASH `export ...` SNIPPET BLOCK FOR INSPECTOR
// ============================================================================

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderExportBlock(headerLabel, lines) {
  const codeText = Array.isArray(lines) ? lines.join('\n') : String(lines);
  return (
    `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;">` +
    `<span style="color:var(--accent);font-weight:800;font-size:10.5px;letter-spacing:0.05em;">${escapeHtml(headerLabel)}</span>` +
    `<button type="button" style="padding:2px 8px;border-radius:6px;border:1px solid var(--accent);background:var(--accent-soft);color:var(--accent);font-family:var(--mono);font-size:10px;font-weight:700;cursor:pointer;" ` +
    `onclick="(function(b){var pre=b.parentElement.nextElementSibling;if(navigator.clipboard){navigator.clipboard.writeText(pre.textContent);}var o=b.textContent;b.textContent='✅ 已复制';setTimeout(function(){b.textContent=o;},1400);})(this)">📋 复制 export</button>` +
    `</div>` +
    `<pre style="margin:0;white-space:pre-wrap;word-break:break-all;font-family:var(--mono);font-size:11px;line-height:1.52;color:var(--text);">${escapeHtml(codeText)}</pre>`
  );
}

// ============================================================================
// VENDOR & PROTOCOL VERIFIED REFERENCE DATA
// ============================================================================

const VENDOR_SPEC = {
  nvidia: {
    id: 'nvidia',
    label: 'NVIDIA 8×B200 (CUDA / NCCL)',
    short: 'NVIDIA 8×B200',
    accelName: 'B200',
    cpuName: 'Xeon / EPYC',
    bridgeName: 'UPI / xGMI',
    fabricName: 'NVLink 5 + NVSwitch SHARP',
    fabricBw: '900 GB/s uni · 1,800 GB/s bi',
    nicName: '8× ConnectX-7/8 400G/800G IB/RoCE',
    hbmName: '192 GB HBM3e @ 8.0 TB/s',
    accentHex: '#76b900',
    accentNum: 0x76b900
  },
  ascend: {
    id: 'ascend',
    label: '华为 8×950DT (CANN / HCCL)',
    short: '华为 8×950DT',
    accelName: '950DT',
    cpuName: 'Kunpeng 920',
    bridgeName: 'HCCS / Hydra',
    fabricName: 'UnifiedBus (UB 2.0) 全互连',
    fabricBw: '840 GB/s uni · 1,680 GB/s bi',
    nicName: '8× 400G RoCE v2 / UB NIC',
    hbmName: '144 GB HiZQ 2.0 @ 4.0 TB/s',
    accentHex: '#ef4444',
    accentNum: 0xef4444
  }
};

const PROTO_SPEC = {
  Simple: {
    id: 'Simple',
    effPct: '100.0%',
    effRatio: 1.0,
    color: '#10b981',
    hex: 0x10b981,
    desc: '纯载荷大包流式协议（大消息高吞吐，带宽利用率 100%）'
  },
  LL128: {
    id: 'LL128',
    effPct: '93.75%',
    effRatio: 0.9375,
    color: '#38bdf8',
    hex: 0x38bdf8,
    desc: '128B 缓存行原子协议（120B 数据 + 8B 标志位，中小消息低延迟兼顾高带宽）'
  },
  LL: {
    id: 'LL',
    effPct: '50.0%',
    effRatio: 0.5,
    color: '#f59e0b',
    hex: 0xf59e0b,
    desc: '8B 原子帧超低延迟协议（4B 数据 + 4B 标志位，牺牲一半带宽换超小包极速同步）'
  }
};

// ============================================================================
// 3D ANIMATION & PATH STREAMING HELPERS
// ============================================================================

function ensureAnimState(ctx) {
  if (!ctx.modeState.packets) ctx.modeState.packets = [];
  if (!ctx.modeState.pulses) ctx.modeState.pulses = [];
  if (!ctx.modeState.explodables) ctx.modeState.explodables = [];
}

function registerExplodable(ctx, obj, offsetVec, labelRef = null) {
  ensureAnimState(ctx);
  ctx.modeState.explodables.push({
    obj,
    basePos: obj.position.clone(),
    offset: new THREE.Vector3(...offsetVec),
    labelRef,
    labelBase: labelRef ? labelRef.pos.clone() : null
  });
}

function addGlowRoute(ctx, points, opts = {}) {
  ensureAnimState(ctx);
  const {
    radius = 0.042,
    color = 0x00f5d4,
    opacity = 0.85,
    emissiveIntensity = 0.55,
    packetCount = 2,
    packetColor = 0xffffff,
    packetRadius = 0.065,
    speed = 0.42,
    bidirectional = false,
    phaseOffset = 0,
    nodeId = null,
    explodeY = 0,
    flagOverlay = false
  } = opts;

  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity,
    roughness: 0.22,
    metalness: 0.18,
    transparent: opacity < 1,
    opacity
  });
  const { mesh, curve } = createSmoothPipe(points, radius, mat);
  const grp = new THREE.Group();
  grp.add(mesh);
  ctx.rootGroup.add(grp);

  if (nodeId) ctx.registerPickable(mesh, nodeId);
  if (explodeY !== 0) registerExplodable(ctx, grp, [0, explodeY, 0]);

  if (packetCount > 0 && opacity > 0.22) {
    for (let i = 0; i < packetCount; i++) {
      const isFlag = flagOverlay && i % 2 === 1;
      const pMesh = ctx.makePulsePacket(
        isFlag ? packetRadius * 0.72 : packetRadius,
        isFlag ? 0xfbbf24 : packetColor
      );
      grp.add(pMesh);
      ctx.modeState.packets.push({
        mesh: pMesh,
        curve,
        speed,
        phase: (i / packetCount + phaseOffset) % 1,
        reverse: bidirectional && i % 2 === 1
      });
    }
  }
  return { grp, mesh, curve };
}

function registerPulseMesh(ctx, mesh, baseIntensity = 0.45, amp = 0.35, freq = 3.2) {
  ensureAnimState(ctx);
  ctx.modeState.pulses.push({ mesh, baseIntensity, amp, freq });
}

function updateCommonAnimations(ctx, t) {
  const st = ctx.modeState;
  if (st.packets) {
    for (const p of st.packets) {
      let u = (t * p.speed + p.phase) % 1;
      if (u < 0) u += 1;
      if (p.reverse) u = 1 - u;
      p.curve.getPointAt(u, p.mesh.position);
    }
  }
  if (st.pulses) {
    for (const item of st.pulses) {
      if (item.mesh && item.mesh.material && 'emissiveIntensity' in item.mesh.material) {
        item.mesh.material.emissiveIntensity =
          item.baseIntensity + Math.sin(t * item.freq) * item.amp;
      }
    }
  }
  if (st.explodables) {
    const e = ctx.explode || 0;
    for (const ex of st.explodables) {
      ex.obj.position.set(
        ex.basePos.x + ex.offset.x * e,
        ex.basePos.y + ex.offset.y * e,
        ex.basePos.z + ex.offset.z * e
      );
      if (ex.labelRef && ex.labelBase) {
        ex.labelRef.pos.set(
          ex.labelBase.x + ex.offset.x * e,
          ex.labelBase.y + ex.offset.y * e,
          ex.labelBase.z + ex.offset.z * e
        );
      }
    }
  }
}

// ============================================================================
// PHOTOREALISTIC CUTAWAY DUAL-SOCKET 8-GPU / 8-NPU AI SERVER BUILDER
// Uses createBeveledBox, createOSFPCageRow, createSmoothPipe, createSkivedFinArray
// ============================================================================

function buildServerCutaway(ctx, opts = {}) {
  const mats = getSharedMats();
  const vendor = opts.vendor || 'nvidia';
  const vSpec = VENDOR_SPEC[vendor] || VENDOR_SPEC.nvidia;
  const nodeMap = opts.nodeMap || {};
  const dimMask = opts.dimMask || {};
  const showLabels = opts.showLabels !== false;

  const anchors = {
    cpus: [],
    ddrs: [],
    upi: new THREE.Vector3(0, 0.56, -2.55),
    pcieSw: [],
    gpus: [],
    nvSwitch: new THREE.Vector3(0, 0.36, 1.48),
    nics: [],
    nvmes: [],
    bmc: new THREE.Vector3(-4.95, 0.42, -3.35),
    psu: new THREE.Vector3(4.95, 0.48, -3.35)
  };

  // 1. Cutaway Industrial 4U/8U Server Chassis Baseplate & Side Rails
  const chassisGrp = new THREE.Group();
  const basePlate = createBeveledBox(11.8, 0.18, 8.6, 0.14, 0.024, mats.anodizedObsidian);
  basePlate.position.set(0, 0.09, 0.05);
  chassisGrp.add(basePlate);

  // Brushed metallic cutaway side rails & rear I/O steel lip
  const leftRail = createBeveledBox(0.16, 0.52, 8.4, 0.03, 0.01, mats.brushedDarkMetal);
  leftRail.position.set(-5.82, 0.34, 0.05);
  const rightRail = createBeveledBox(0.16, 0.52, 8.4, 0.03, 0.01, mats.brushedDarkMetal);
  rightRail.position.set(5.82, 0.34, 0.05);
  const rearBulkhead = createBeveledBox(11.6, 0.62, 0.14, 0.03, 0.01, mats.chassisSteel);
  rearBulkhead.position.set(0, 0.40, -4.18);
  chassisGrp.add(leftRail, rightRail, rearBulkhead);

  // Host Mainboard HDI PCB (rear section) + Accelerator OAM/HGX Baseboard PCB (front-mid)
  const hostPcb = createBeveledBox(10.9, 0.07, 3.65, 0.08, 0.008, mats.pcbBianca);
  hostPcb.position.set(0, 0.22, -2.18);
  const gpuPcb = createBeveledBox(9.2, 0.08, 3.95, 0.08, 0.008, mats.pcbSwitch);
  gpuPcb.position.set(0.45, 0.22, 1.62);
  chassisGrp.add(hostPcb, gpuPcb);
  ctx.rootGroup.add(chassisGrp);

  // 2. Dual CPU Sockets (NUMA 0 & NUMA 1) + UPI/xGMI/HCCS Inter-Socket Bridge
  const cpuXs = [-2.45, 2.45];
  cpuXs.forEach((cx, idx) => {
    const cpuGrp = new THREE.Group();
    cpuGrp.position.set(cx, 0.26, -2.55);

    const socket = createBeveledBox(1.48, 0.10, 1.48, 0.05, 0.01, mats.darkPlastic);
    socket.position.y = 0.05;
    const ihs = createBeveledBox(1.22, 0.10, 1.22, 0.06, 0.012, mats.graceIHS);
    ihs.position.y = 0.15;

    // Skived aluminum heatsink that lifts with Explode slider!
    const hsGrp = new THREE.Group();
    hsGrp.position.set(0, 0.36, 0);
    const hsBase = createBeveledBox(1.36, 0.07, 1.36, 0.04, 0.008, mats.copper);
    const fins = createSkivedFinArray(1.32, 0.28, 1.30, 18, mats.alFin, 'x');
    fins.position.y = 0.17;
    hsGrp.add(hsBase, fins);
    registerExplodable(ctx, hsGrp, [0, 0.95, 0]);

    cpuGrp.add(socket, ihs, hsGrp);
    ctx.rootGroup.add(cpuGrp);
    if (nodeMap.cpu) ctx.registerPickable(cpuGrp, nodeMap.cpu);

    anchors.cpus.push(new THREE.Vector3(cx, 0.62, -2.55));
    if (showLabels) {
      ctx.addLabel(
        [cx, 1.05, -2.55],
        `CPU${idx} (${vSpec.cpuName} · NUMA ${idx})`,
        dimMask.host ? '#64748b' : '#38bdf8'
      );
    }

    // 8× DDR5 NUMA RDIMM modules flanking each socket (4 left + 4 right)
    const ddrGrp = new THREE.Group();
    const bankOffsets = [-1.15, -0.97, 0.97, 1.15];
    bankOffsets.forEach((dx) => {
      const dimm = createBeveledBox(0.08, 0.42, 1.44, 0.012, 0.005, mats.anodizedObsidian);
      dimm.position.set(cx + dx, 0.47, -2.55);
      const topBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.03, 1.38),
        new THREE.MeshStandardMaterial({
          color: dimMask.host ? 0x334155 : 0x38bdf8,
          emissive: dimMask.host ? 0x000000 : 0x0ea5e9,
          emissiveIntensity: dimMask.host ? 0 : 0.65
        })
      );
      topBar.position.set(cx + dx, 0.69, -2.55);
      ddrGrp.add(dimm, topBar);
    });
    ctx.rootGroup.add(ddrGrp);
    if (nodeMap.ddr || nodeMap.cpu) ctx.registerPickable(ddrGrp, nodeMap.ddr || nodeMap.cpu);
    anchors.ddrs.push(new THREE.Vector3(cx + (idx === 0 ? -1.1 : 1.1), 0.72, -2.55));
  });

  // Inter-Socket UPI / xGMI / HCCS Bridge Bus
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: opts.upiHot ? 0xf43f5e : 0x38bdf8,
    emissive: opts.upiHot ? 0xf43f5e : 0x0284c7,
    emissiveIntensity: opts.upiHot ? 1.15 : dimMask.host ? 0.08 : 0.4,
    roughness: 0.25,
    metalness: 0.35
  });
  const bridgeBar = createBeveledBox(2.2, 0.10, 0.26, 0.03, 0.008, bridgeMat);
  bridgeBar.position.set(0, 0.34, -2.55);
  ctx.rootGroup.add(bridgeBar);
  if (nodeMap.upi || nodeMap.cpu) ctx.registerPickable(bridgeBar, nodeMap.upi || nodeMap.cpu);
  if (opts.upiHot) registerPulseMesh(ctx, bridgeBar, 0.9, 0.55, 6.0);
  if (showLabels) {
    ctx.addLabel(
      [0, 0.72, -2.55],
      opts.upiHot ? `⚠️ ${vSpec.bridgeName} 跨桥拥塞!` : `${vSpec.bridgeName} 桥`,
      opts.upiHot ? '#f43f5e' : dimMask.host ? '#64748b' : '#38bdf8'
    );
  }

  // 3. 4× PCIe Gen5 Switches (Rail-Optimized PIX Switch Fabric)
  const swXs = [-3.15, -0.75, 1.65, 4.05];
  swXs.forEach((sx, idx) => {
    const swGrp = new THREE.Group();
    swGrp.position.set(sx, 0.28, -0.62);
    const pkg = createBeveledBox(0.86, 0.12, 0.68, 0.04, 0.008, mats.brushedDarkMetal);
    pkg.position.y = 0.06;
    const fins = createSkivedFinArray(0.76, 0.14, 0.58, 11, mats.alFin, 'z');
    fins.position.y = 0.18;
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.025, 0.05),
      new THREE.MeshStandardMaterial({
        color: dimMask.pcie ? 0x334155 : 0x00f5d4,
        emissive: dimMask.pcie ? 0x000000 : 0x00f5d4,
        emissiveIntensity: dimMask.pcie ? 0 : 0.85
      })
    );
    led.position.set(0, 0.26, 0.28);
    swGrp.add(pkg, fins, led);
    ctx.rootGroup.add(swGrp);
    if (nodeMap.pcieSw) ctx.registerPickable(swGrp, nodeMap.pcieSw);
    anchors.pcieSw.push(new THREE.Vector3(sx, 0.52, -0.62));
  });
  if (showLabels) {
    ctx.addLabel(
      [0.45, 0.82, -0.62],
      '4× PCIe Gen5 Switch (PIX 域)',
      dimMask.pcie ? '#64748b' : '#38bdf8'
    );
  }

  // 4. Central NVSwitch Gen4 (SHARP) / UnifiedBus (UB 2.0) High-Speed Backplane
  const nvsGrp = new THREE.Group();
  nvsGrp.position.set(0.45, 0.30, 1.48);
  const nvsGlowColor = vendor === 'ascend' ? 0xf97316 : 0x10b981;
  const nvsActive = !dimMask.p2p;
  const spinePlate = createBeveledBox(8.2, 0.10, 0.58, 0.05, 0.01, mats.copper);
  nvsGrp.add(spinePlate);

  // 2× NVSwitch / UB Core ASICs along the central spine
  [-1.85, 1.85].forEach((ox) => {
    const asicMat = new THREE.MeshStandardMaterial({
      color: nvsActive ? nvsGlowColor : 0x1e293b,
      emissive: nvsActive ? nvsGlowColor : 0x000000,
      emissiveIntensity: opts.sharpGlow ? 1.05 : nvsActive ? 0.5 : 0.05,
      roughness: 0.22,
      metalness: 0.55
    });
    const asic = createBeveledBox(1.55, 0.16, 0.48, 0.04, 0.01, asicMat);
    asic.position.set(ox, 0.12, 0);
    nvsGrp.add(asic);
    if (opts.sharpGlow) registerPulseMesh(ctx, asic, 0.85, 0.45, 4.0);
  });
  ctx.rootGroup.add(nvsGrp);
  if (nodeMap.nvSwitch) ctx.registerPickable(nvsGrp, nodeMap.nvSwitch);
  anchors.nvSwitch.set(0.45, 0.52, 1.48);
  if (showLabels) {
    ctx.addLabel(
      [0.45, 0.92, 1.48],
      vendor === 'ascend' ? 'UB 2.0 / HCCS 全互连背板' : 'NVSwitch Gen4 (SHARP)',
      nvsActive ? (vendor === 'ascend' ? '#f97316' : '#10b981') : '#64748b'
    );
  }

  // 5. 8× GPU (B200) / 8× NPU (950DT) Accelerators (2 Rows × 4 Columns aligned to 4× PCIe Switches)
  const rowZs = [0.62, 2.34];
  let gIdx = 0;
  swXs.forEach((gx) => {
    rowZs.forEach((gz) => {
      const idx = gIdx++;
      const gpuGrp = new THREE.Group();
      gpuGrp.position.set(gx, 0.28, gz);

      // OAM / SXM Package Substrate
      const sub = createBeveledBox(1.58, 0.10, 1.18, 0.05, 0.01, mats.b300Substrate);
      sub.position.y = 0.05;

      // Iridescent Silicon Die (NVIDIA Blackwell / Huawei DaVinci)
      const dieMat =
        vendor === 'nvidia'
          ? mats.b300Die
          : new THREE.MeshStandardMaterial({
              color: 0x3b0d14,
              emissive: 0x991b1b,
              emissiveIntensity: 0.35,
              metalness: 0.78,
              roughness: 0.18
            });
      const die = createBeveledBox(0.68, 0.08, 0.56, 0.03, 0.008, dieMat);
      die.position.y = 0.13;

      // 8× HBM3e / HiZQ Stacks flanking the die
      const hbmColor = dimMask.chip ? 0x1e293b : 0xa855f7;
      for (let s = 0; s < 4; s++) {
        const zOff = (s - 1.5) * 0.19;
        [-0.50, 0.50].forEach((xOff) => {
          const stack = createBeveledBox(0.20, 0.09, 0.15, 0.01, 0.004, mats.hbmStack);
          stack.position.set(xOff, 0.13, zOff);
          gpuGrp.add(stack);
        });
      }

      // Glowing accent collar indicating chip activity
      const trimMat = new THREE.MeshStandardMaterial({
        color: dimMask.chip ? vSpec.accentNum : hbmColor,
        emissive: dimMask.chip ? vSpec.accentNum : hbmColor,
        emissiveIntensity: opts.highlightChip ? 1.05 : 0.4,
        roughness: 0.25
      });
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.024, 0.06), trimMat);
      trim.position.set(0, 0.12, 0.55);

      // Removable Copper Coldplate + Skived Fin Shroud (lifts up with Explode!)
      const shroudGrp = new THREE.Group();
      shroudGrp.position.set(0, 0.25, 0);
      const coldPlate = createBeveledBox(1.44, 0.06, 1.04, 0.04, 0.008, mats.copper);
      const skived = createSkivedFinArray(1.36, 0.16, 0.96, 16, mats.alFin, 'x');
      skived.position.y = 0.11;
      shroudGrp.add(coldPlate, skived);
      registerExplodable(ctx, shroudGrp, [0, 1.15, 0]);

      gpuGrp.add(sub, die, trim, shroudGrp);
      ctx.rootGroup.add(gpuGrp);
      if (nodeMap.gpu) ctx.registerPickable(gpuGrp, nodeMap.gpu);

      anchors.gpus.push(new THREE.Vector3(gx, 0.56, gz));
    });
  });

  if (showLabels) {
    ctx.addLabel(
      [-3.15, 0.88, 2.34],
      `8× ${vSpec.accelName} (NUMA0: 0-3 · NUMA1: 4-7)`,
      vSpec.accentHex
    );
  }

  // 6. 8× Front-Edge 400G/800G RDMA NICs (ConnectX-7/8 / RoCE) + OSFP Cage Row
  const nicGrp = new THREE.Group();
  const osfpRow = createOSFPCageRow(
    8,
    1.12,
    mats,
    dimMask.rdma ? 0x475569 : 0x00f5d4
  );
  osfpRow.position.set(0.45, 0.42, 3.86);
  nicGrp.add(osfpRow);

  // Individual NIC carrier PCBs behind the 8 OSFP cages
  for (let i = 0; i < 8; i++) {
    const nx = 0.45 + (i - 3.5) * 1.12;
    const nicCard = createBeveledBox(0.88, 0.10, 0.55, 0.03, 0.008, mats.brushedDarkMetal);
    nicCard.position.set(nx, 0.34, 3.55);
    nicGrp.add(nicCard);
    anchors.nics.push(new THREE.Vector3(nx, 0.48, 3.65));
  }
  ctx.rootGroup.add(nicGrp);
  if (nodeMap.nic) ctx.registerPickable(nicGrp, nodeMap.nic);
  if (showLabels) {
    ctx.addLabel(
      [0.45, 0.92, 3.92],
      vSpec.nicName,
      dimMask.rdma ? '#64748b' : '#00f5d4'
    );
  }

  // 7. 8× PCIe Gen5 NVMe SSD Hot-Swap Bay (Left Side Bay)
  const nvmeGrp = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const nz = -0.25 + i * 0.48;
    const caddy = createBeveledBox(1.05, 0.24, 0.38, 0.025, 0.008, mats.chassisCover);
    caddy.position.set(-4.95, 0.38, nz);
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.12, 0.06),
      new THREE.MeshStandardMaterial({
        color: dimMask.storage ? 0x334155 : 0xf59e0b,
        emissive: dimMask.storage ? 0x000000 : 0xf59e0b,
        emissiveIntensity: dimMask.storage ? 0 : 1.0
      })
    );
    led.position.set(-5.48, 0.40, nz);
    nvmeGrp.add(caddy, led);
    anchors.nvmes.push(new THREE.Vector3(-4.55, 0.48, nz));
  }
  ctx.rootGroup.add(nvmeGrp);
  if (nodeMap.nvme) ctx.registerPickable(nvmeGrp, nodeMap.nvme);
  if (showLabels) {
    ctx.addLabel(
      [-4.95, 0.98, 1.45],
      '8× PCIe Gen5 NVMe SSD',
      dimMask.storage ? '#64748b' : '#f59e0b'
    );
  }

  // 8. AST2600 BMC + Out-of-Band Mgmt NIC (Rear-Left) & Redundant PSU (Rear-Right)
  const bmcGrp = new THREE.Group();
  const bmcChip = createBeveledBox(0.95, 0.20, 0.85, 0.04, 0.01, mats.anodizedObsidian);
  bmcChip.position.set(-4.95, 0.34, -3.35);
  const bmcDie = createBeveledBox(0.42, 0.06, 0.42, 0.02, 0.005, mats.chassisSteel);
  bmcDie.position.set(-4.95, 0.46, -3.35);
  const bmcLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: dimMask.oob ? 0.12 : 1.2
    })
  );
  bmcLed.position.set(-5.32, 0.48, -3.65);
  bmcGrp.add(bmcChip, bmcDie, bmcLed);
  ctx.rootGroup.add(bmcGrp);
  if (nodeMap.bmc) ctx.registerPickable(bmcGrp, nodeMap.bmc);
  if (!dimMask.oob) registerPulseMesh(ctx, bmcLed, 0.9, 0.45, 3.0);
  if (showLabels) {
    ctx.addLabel(
      [-4.95, 0.92, -3.35],
      'AST2600 BMC (OOB)',
      dimMask.oob ? '#64748b' : '#f43f5e'
    );
  }

  // Rear-Right Dual 3.3kW PSU Brick (visual completeness + BMC telemetry sink)
  const psuBrick = createBeveledBox(1.15, 0.42, 1.35, 0.04, 0.01, mats.brushedDarkMetal);
  psuBrick.position.set(4.95, 0.42, -3.30);
  const psuStripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.04, 0.08),
    mats.nvGold
  );
  psuStripe.position.set(4.95, 0.64, -2.65);
  ctx.rootGroup.add(psuBrick, psuStripe);

  return { anchors, vSpec };
}

// ============================================================================
// MODE 1: ① 整机 6 大数据通路全景 (all_paths_map)
// ============================================================================

const MODE_ALL_PATHS_MAP = {
  id: 'all_paths_map',
  label: '① 整机 6 大数据通路全景',
  camera: [0.6, 10.6, 12.8],
  target: [0.0, 0.6, 0.25],
  controls: [
    {
      key: 'vendor',
      label: '服务器架构平台',
      type: 'select',
      options: [
        { value: 'nvidia', label: 'NVIDIA 8×B200' },
        { value: 'ascend', label: '华为 8×950DT' }
      ]
    },
    {
      key: 'pathFilter',
      label: '6 大数据通路高亮过滤',
      type: 'select',
      options: [
        { value: 'all', label: '全部 6 通路' },
        { value: 'p2p', label: '①卡间 NVLink/UB' },
        { value: 'rdma', label: '②跨机 RDMA' },
        { value: 'host', label: '③CPU/PCIe/NUMA' },
        { value: 'storage', label: '④NVMe/GDS' },
        { value: 'chip', label: '⑤芯片 HBM↔TC' },
        { value: 'oob', label: '⑥BMC/带外' }
      ]
    }
  ],
  nodes: [
    { id: 'p2p_fabric', name: '① 卡间互联 (NVLink / UB 2.0)', short: '机内 8 卡高密全互连与集合通信', color: '#10b981', camera: [0.5, 6.8, 7.6], target: [0.4, 0.5, 1.5] },
    { id: 'rdma_fabric', name: '② 跨机 RDMA 网络 (400G/800G)', short: 'GPUDirect RDMA / IBGDA / RoCE v2', color: '#00f5d4', camera: [0.6, 5.8, 9.6], target: [0.4, 0.5, 3.2] },
    { id: 'host_numa', name: '③ CPU · PCIe Gen5 · NUMA 域', short: '双路 Socket + UPI/HCCS + DDR5 亲和', color: '#38bdf8', camera: [0.2, 7.5, 5.2], target: [0.0, 0.5, -2.0] },
    { id: 'storage_nvme', name: '④ NVMe 存储与 GDS 零拷贝', short: '8× Gen5 NVMe → cuFile → GPU HBM', color: '#f59e0b', camera: [-8.2, 6.2, 5.8], target: [-3.2, 0.5, 1.2] },
    { id: 'chip_hbm', name: '⑤ 芯片内 HBM ↔ Tensor/Cube', short: '8.0 TB/s HBM3e / 4.0 TB/s HiZQ 片内流', color: '#a855f7', camera: [-3.8, 4.4, 5.6], target: [-2.0, 0.6, 1.6] },
    { id: 'bmc_oob', name: '⑥ AST2600 BMC 带外遥测', short: 'Redfish / IPMI / SMBus / DCGM 隔离面', color: '#f43f5e', camera: [-7.8, 6.4, -7.2], target: [-3.2, 0.5, -2.5] }
  ],
  build(ctx) {
    const { vendor, pathFilter } = ctx.params;
    const isOn = (key) => pathFilter === 'all' || pathFilter === key;

    const { anchors, vSpec } = buildServerCutaway(ctx, {
      vendor,
      dimMask: {
        p2p: !isOn('p2p'),
        rdma: !isOn('rdma'),
        host: !isOn('host'),
        pcie: !(isOn('host') || isOn('rdma') || isOn('storage')),
        storage: !isOn('storage'),
        chip: !isOn('chip'),
        oob: !isOn('oob')
      },
      highlightChip: isOn('chip') && pathFilter === 'chip',
      sharpGlow: isOn('p2p'),
      nodeMap: {
        cpu: 'host_numa',
        ddr: 'host_numa',
        upi: 'host_numa',
        pcieSw: 'host_numa',
        nvSwitch: 'p2p_fabric',
        gpu: 'chip_hbm',
        nic: 'rdma_fabric',
        nvme: 'storage_nvme',
        bmc: 'bmc_oob'
      }
    });

    // PATH ①: Intra-Node P2P (GPU/NPU ↔ Central NVSwitch / UB 2.0 Backplane)
    const p2pOn = isOn('p2p');
    const p2pColor = vendor === 'ascend' ? 0xf97316 : 0x10b981;
    anchors.gpus.forEach((gp, i) => {
      const targetSpine = new THREE.Vector3(gp.x, 0.48, 1.48);
      addGlowRoute(
        ctx,
        [
          new THREE.Vector3(gp.x, 0.55, gp.z),
          new THREE.Vector3(gp.x, 0.72, (gp.z + 1.48) * 0.5),
          targetSpine
        ],
        {
          radius: p2pOn ? 0.048 : 0.022,
          color: p2pColor,
          opacity: p2pOn ? 0.92 : 0.12,
          emissiveIntensity: p2pOn ? 0.75 : 0.05,
          packetCount: p2pOn ? 2 : 0,
          packetColor: 0xffffff,
          packetRadius: 0.068,
          speed: 0.65,
          bidirectional: true,
          phaseOffset: i * 0.12,
          nodeId: 'p2p_fabric',
          explodeY: 0.35
        }
      );
    });
    // Backbone horizontal spine link across NVSwitch/UB
    addGlowRoute(
      ctx,
      [
        new THREE.Vector3(-3.15, 0.54, 1.48),
        new THREE.Vector3(0.45, 0.62, 1.48),
        new THREE.Vector3(4.05, 0.54, 1.48)
      ],
      {
        radius: p2pOn ? 0.062 : 0.024,
        color: p2pColor,
        opacity: p2pOn ? 0.95 : 0.12,
        emissiveIntensity: p2pOn ? 0.85 : 0.05,
        packetCount: p2pOn ? 4 : 0,
        packetColor: 0xd1fae5,
        packetRadius: 0.08,
        speed: 0.55,
        bidirectional: true,
        nodeId: 'p2p_fabric',
        explodeY: 0.35
      }
    );

    // PATH ②: Scale-Out RDMA (GPU/PCIe Switch ↔ 8× Front 400G/800G OSFP NICs)
    const rdmaOn = isOn('rdma');
    anchors.nics.forEach((nicP, i) => {
      const gpuP = anchors.gpus[i];
      addGlowRoute(
        ctx,
        [
          new THREE.Vector3(gpuP.x, 0.58, gpuP.z),
          new THREE.Vector3((gpuP.x + nicP.x) * 0.5, 0.95, 3.05),
          nicP,
          new THREE.Vector3(nicP.x, 0.48, 4.65)
        ],
        {
          radius: rdmaOn ? 0.038 : 0.018,
          color: 0x00f5d4,
          opacity: rdmaOn ? 0.88 : 0.1,
          emissiveIntensity: rdmaOn ? 0.7 : 0.05,
          packetCount: rdmaOn ? 2 : 0,
          packetColor: 0xe0f2fe,
          packetRadius: 0.06,
          speed: 0.52,
          bidirectional: true,
          phaseOffset: i * 0.11,
          nodeId: 'rdma_fabric',
          explodeY: 0.55
        }
      );
    });

    // PATH ③: Host CPU ↔ DDR5 ↔ PCIe Gen5 Switches ↔ GPUs
    const hostOn = isOn('host');
    anchors.pcieSw.forEach((swP, idx) => {
      const cpuP = anchors.cpus[idx < 2 ? 0 : 1];
      addGlowRoute(
        ctx,
        [
          cpuP,
          new THREE.Vector3((cpuP.x + swP.x) * 0.5, 0.95, -1.55),
          swP
        ],
        {
          radius: hostOn ? 0.044 : 0.018,
          color: 0x38bdf8,
          opacity: hostOn ? 0.88 : 0.1,
          emissiveIntensity: hostOn ? 0.6 : 0.05,
          packetCount: hostOn ? 2 : 0,
          packetColor: 0xbae6fd,
          packetRadius: 0.062,
          speed: 0.44,
          bidirectional: true,
          phaseOffset: idx * 0.22,
          nodeId: 'host_numa',
          explodeY: 0.45
        }
      );
      // PCIe Switch → local 2 GPUs
      [idx * 2, idx * 2 + 1].forEach((gi) => {
        const gp = anchors.gpus[gi];
        addGlowRoute(
          ctx,
          [
            swP,
            new THREE.Vector3(swP.x, 0.74, (swP.z + gp.z) * 0.5),
            gp
          ],
          {
            radius: hostOn ? 0.032 : 0.015,
            color: 0x38bdf8,
            opacity: hostOn ? 0.78 : 0.09,
            emissiveIntensity: hostOn ? 0.5 : 0.04,
            packetCount: hostOn ? 1 : 0,
            packetColor: 0x7dd3fc,
            packetRadius: 0.052,
            speed: 0.48,
            phaseOffset: gi * 0.13,
            nodeId: 'host_numa',
            explodeY: 0.45
          }
        );
      });
    });

    // PATH ④: NVMe SSD Bay → PCIe Switches → GPUs (GPUDirect Storage)
    const storOn = isOn('storage');
    [0, 2, 4, 6].forEach((ni, idx) => {
      const nvmeP = anchors.nvmes[ni];
      const swP = anchors.pcieSw[idx < 2 ? 0 : 1];
      const gpuP = anchors.gpus[idx];
      addGlowRoute(
        ctx,
        [
          nvmeP,
          new THREE.Vector3(-3.85, 1.05, nvmeP.z),
          new THREE.Vector3(swP.x, 0.85, swP.z),
          new THREE.Vector3(gpuP.x, 0.72, gpuP.z)
        ],
        {
          radius: storOn ? 0.036 : 0.016,
          color: 0xf59e0b,
          opacity: storOn ? 0.88 : 0.1,
          emissiveIntensity: storOn ? 0.72 : 0.05,
          packetCount: storOn ? 2 : 0,
          packetColor: 0xfef3c7,
          packetRadius: 0.058,
          speed: 0.42,
          phaseOffset: idx * 0.24,
          nodeId: 'storage_nvme',
          explodeY: 0.7
        }
      );
    });

    // PATH ⑤: On-Chip HBM ↔ Tensor/Cube Core Micro-Loop Arcs above each GPU/NPU
    const chipOn = isOn('chip');
    anchors.gpus.forEach((gp, i) => {
      addGlowRoute(
        ctx,
        [
          new THREE.Vector3(gp.x - 0.48, 0.56, gp.z),
          new THREE.Vector3(gp.x, 1.08, gp.z),
          new THREE.Vector3(gp.x + 0.48, 0.56, gp.z)
        ],
        {
          radius: chipOn ? 0.036 : 0.014,
          color: 0xa855f7,
          opacity: chipOn ? 0.92 : 0.1,
          emissiveIntensity: chipOn ? 0.95 : 0.05,
          packetCount: chipOn ? 2 : 0,
          packetColor: 0xf3e8ff,
          packetRadius: 0.055,
          speed: 0.95,
          bidirectional: true,
          phaseOffset: i * 0.15,
          nodeId: 'chip_hbm',
          explodeY: 1.25
        }
      );
    });

    // PATH ⑥: Out-of-Band BMC Telemetry Bus (SMBus/I2C/NC-SI along rear & perimeter)
    const oobOn = isOn('oob');
    addGlowRoute(
      ctx,
      [
        anchors.bmc,
        new THREE.Vector3(-4.95, 0.68, -3.92),
        new THREE.Vector3(0.0, 0.68, -3.92),
        new THREE.Vector3(4.95, 0.68, -3.92),
        anchors.psu
      ],
      {
        radius: oobOn ? 0.034 : 0.015,
        color: 0xf43f5e,
        opacity: oobOn ? 0.9 : 0.1,
        emissiveIntensity: oobOn ? 0.8 : 0.04,
        packetCount: oobOn ? 3 : 0,
        packetColor: 0xffe4e6,
        packetRadius: 0.054,
        speed: 0.28,
        bidirectional: true,
        nodeId: 'bmc_oob',
        explodeY: 0.2
      }
    );
    addGlowRoute(
      ctx,
      [
        anchors.bmc,
        new THREE.Vector3(-5.58, 0.72, -1.2),
        new THREE.Vector3(-5.58, 0.72, 2.6),
        new THREE.Vector3(-3.15, 0.65, 3.65)
      ],
      {
        radius: oobOn ? 0.028 : 0.012,
        color: 0xf43f5e,
        opacity: oobOn ? 0.82 : 0.09,
        emissiveIntensity: oobOn ? 0.7 : 0.04,
        packetCount: oobOn ? 2 : 0,
        packetColor: 0xfda4af,
        packetRadius: 0.048,
        speed: 0.24,
        nodeId: 'bmc_oob',
        explodeY: 0.2
      }
    );

    ctx.setTelemetry(
      `${vSpec.short} · 全机 6 大数据通路 · 过滤: ${pathFilter.toUpperCase()}`
    );
  },
  update(ctx, t) {
    updateCommonAnimations(ctx, t);
  },
  getInspector(params, selectedId) {
    const vendor = params.vendor || 'nvidia';
    const vSpec = VENDOR_SPEC[vendor];
    const filterMap = {
      p2p: 'p2p_fabric',
      rdma: 'rdma_fabric',
      host: 'host_numa',
      storage: 'storage_nvme',
      chip: 'chip_hbm',
      oob: 'bmc_oob'
    };
    const pick =
      params.pathFilter !== 'all'
        ? filterMap[params.pathFilter]
        : selectedId || 'p2p_fabric';

    const specs = {
      p2p_fabric: {
        badges: ['通路 ① · 机内卡间 P2P', vSpec.short, '最高带宽域'],
        title: vendor === 'ascend' ? '① 卡间 UnifiedBus (UB 2.0) / HCCS 全互连' : '① 卡间 NVLink 5 & NVSwitch SHARP 背板',
        subtitle: `${vSpec.fabricName} · ${vSpec.fabricBw}`,
        eli5: '8 张加速卡之间真正的高速公路：TP（张量并行）与机内 AllReduce 必须死锁在这条背板上，绝不能因为环境变量配错退化到 PCIe 或 Host 内存！',
        kpis: [
          { k: '单卡双向互联带宽', v: vendor === 'ascend' ? '1,680 GB/s' : '1,800 GB/s', s: vendor === 'ascend' ? 'UB 2.0 840 GB/s uni' : 'NVLink 5 900 GB/s uni', color: '#10b981' },
          { k: '机内通信延迟', v: vendor === 'ascend' ? '~1.2–2.0 µs' : '~0.8–1.5 µs', s: '零 CPU 介入直连', color: '#00f5d4' },
          { k: '集合通信栈', v: vendor === 'ascend' ? 'HCCL' : 'NCCL 2.24+', s: vendor === 'ascend' ? 'level0:fullmesh' : 'NVLS SHARP 硬件规约', color: '#38bdf8' },
          { k: '错配退化代价', v: '14× ~ 25× 暴跌', s: '掉回 PCIe/SHM 立即崩盘', color: '#f43f5e' }
        ],
        formula: renderExportBlock(
          vendor === 'ascend' ? 'HCCL 机内卡间核心环境变量' : 'NCCL 机内卡间核心环境变量',
          vendor === 'ascend'
            ? [
                'export ASCEND_RT_VISIBLE_DEVICES=0,1,2,3,4,5,6,7',
                'export HCCL_ALGO="level0:fullmesh;level1:ring"',
                'export HCCL_BUFFSIZE=256'
              ]
            : [
                'export CUDA_VISIBLE_DEVICES=0,1,2,3,4,5,6,7',
                'export CUDA_DEVICE_ORDER=PCI_BUS_ID',
                'export NCCL_P2P_DISABLE=0',
                'export NCCL_P2P_LEVEL=NVL',
                'export NCCL_NVLS_ENABLE=1',
                'export NCCL_ALGO=NVLS',
                'export NCCL_PROTO=Simple'
              ]
        ),
        deepPoints: [
          '永远配合 `CUDA_DEVICE_ORDER=PCI_BUS_ID` 防止重启后 PCIe 枚举顺序漂移导致物理拓扑与逻辑 Rank 错位。',
          vendor === 'ascend'
            ? '昇腾 950DT 通过 UnifiedBus (UB 2.0) 实现高密全互连，设置 `HCCL_ALGO=level0:fullmesh` 可最大化机内带宽；注意调整 `HCCL_BUFFSIZE` 会直接占用每卡 NPU 显存。'
            : '在 B200 / H100 NVSwitch 机型上，开启 `NCCL_NVLS_ENABLE=1` 可启用 NVLink SHARP 在网硬件规约，等效 AllReduce 吞吐翻倍。'
        ]
      },
      rdma_fabric: {
        badges: ['通路 ② · 跨机 Scale-Out', vSpec.short, 'Rail-Optimized'],
        title: '② 跨机 RDMA 网络（GPUDirect RDMA / IBGDA / RoCE v2）',
        subtitle: `${vSpec.nicName} · 1:1 网卡-加速卡同 PCIe Switch 配对`,
        eli5: '8 张 400G/800G 网卡直接贴在每个 PCIe Switch 旁，让 GPU/NPU 绕过 CPU 直接把梯度和 KV Cache 甩到另一台服务器的显存里！',
        kpis: [
          { k: '单卡网络出口带宽', v: vendor === 'ascend' ? '400 Gb/s (50 GB/s)' : '400–800 Gb/s', s: '8 卡整机 3.2–6.4 Tb/s', color: '#00f5d4' },
          { k: '跨机 RDMA 延迟', v: '~2–5 µs', s: 'IBGDA 核内直发免 CPU 代理', color: '#10b981' },
          { k: '最优 PCIe 拓扑域', v: 'PIX (同 Switch)', s: '避免穿过 Host Root Complex', color: '#38bdf8' },
          { k: '禁用 IB 退化代价', v: '退化至 TCP ~3 GB/s', s: 'CPU 内核软中断打满', color: '#f43f5e' }
        ],
        formula: renderExportBlock(
          vendor === 'ascend' ? '昇腾 RoCE v2 / HCCL 跨机变量' : 'NVIDIA GDR / IBGDA / UCX 跨机变量',
          vendor === 'ascend'
            ? [
                'export HCCL_SOCKET_IFNAME=eth0',
                'export HCCL_IF_IP=<HOST_MGMT_IP>',
                'export HCCL_RDMA_TC=132',
                'export HCCL_RDMA_SL=4',
                'export HCCL_INTRA_ROCE_ENABLE=1'
              ]
            : [
                'export NCCL_IB_DISABLE=0',
                'export NCCL_NET_GDR_LEVEL=PIX',
                'export NCCL_IB_PCI_RELAXED_ORDERING=1',
                'export NCCL_IB_QPS_PER_CONNECTION=4',
                'export NVSHMEM_IB_ENABLE_IBGDA=1',
                'export UCX_TLS=rc_x,cuda_copy,cuda_ipc,gdr_copy'
              ]
        ),
        deepPoints: [
          '多 QP（`NCCL_IB_QPS_PER_CONNECTION=4`）在 Fat-Tree ECMP 网络中可把单流打散到多条等价路径，防止 Hash 极化造成的长尾抖动。',
          '昇腾 RoCE v2 集群务必对齐交换机侧 DSCP/PFC 队列与 `HCCL_RDMA_TC=132`（DSCP 33）/ `HCCL_RDMA_SL`，否则无损流控失效引发大规模重传。'
        ]
      },
      host_numa: {
        badges: ['通路 ③ · Host 控制与内存面', vSpec.short, 'NUMA 亲和'],
        title: '③ 双路 CPU · DDR5 NUMA · 4× PCIe Gen5 Switch',
        subtitle: `Socket 0 (GPU 0–3) ↔ ${vSpec.bridgeName} ↔ Socket 1 (GPU 4–7)`,
        eli5: '两颗 CPU 各自管着半边主板和 4 张卡，如果进程绑错 NUMA 节点，数据会被迫横穿窄窄的 UPI/HCCS 跨桥，让 PyTorch DataLoader 和下发队列卡到怀疑人生！',
        kpis: [
          { k: '单卡 PCIe Gen5 x16', v: '64 GB/s uni', s: '双向 128 GB/s', color: '#38bdf8' },
          { k: 'DDR5 NUMA 带宽', v: '~400–500 GB/s / Socket', s: '跨 Socket 延迟 +45~70%', color: '#10b981' },
          { k: '关键亲和绑定', v: vendor === 'ascend' ? 'CPU_AFFINITY_CONF=1' : 'numactl 本地绑定', s: '搭配 OMP_NUM_THREADS', color: '#00f5d4' },
          { k: '队列并发调优', v: vendor === 'ascend' ? 'TASK_QUEUE_ENABLE=2' : 'MAX_CONNECTIONS=1', s: '消除算子下发/通信串行', color: '#a855f7' }
        ],
        formula: renderExportBlock(
          vendor === 'ascend' ? '昇腾 Host NUMA & 队列调优' : 'NVIDIA Host NUMA & 显存队列调优',
          vendor === 'ascend'
            ? [
                'export CPU_AFFINITY_CONF=1',
                'export OMP_NUM_THREADS=8',
                'export TASK_QUEUE_ENABLE=2  # 注意：与 ACLGraph 捕获互斥',
                'export PYTORCH_NPU_ALLOC_CONF=expandable_segments:True'
              ]
            : [
                'export OMP_NUM_THREADS=8',
                'export CUDA_DEVICE_MAX_CONNECTIONS=1',
                'export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True',
                '# 本地 NUMA 亲和启动示例 (Socket 0 对应 GPU 0-3):',
                'numactl --cpunodebind=0 --membind=0 python train.py'
              ]
        ),
        deepPoints: [
          '在 Megatron-LM 张量并行训练中，`CUDA_DEVICE_MAX_CONNECTIONS=1` 强制单硬件队列保序，反而能消除多队列哈希冲突带来的 Compute-Comm 假依赖阻塞。',
          '开启 `expandable_segments:True` 让缓存分配器基于虚拟内存动态扩缩段，在变长序列推理/训练中大幅消除显存碎片 OOM。'
        ]
      },
      storage_nvme: {
        badges: ['通路 ④ · 存储与 KV 卸载', '8× PCIe Gen5 NVMe', 'GDS 零拷贝'],
        title: '④ 8× PCIe Gen5 NVMe 阵列 · GPUDirect Storage · KV 卸载',
        subtitle: 'NVMe SSD ↔ PCIe Gen5 Switch ↔ GPU HBM（绕过 CPU PageCache）',
        eli5: '传统读盘要把模型权重和 KV Cache 先拷进操作系统内存再拷给 GPU（浪费双倍 PCIe 带宽），开启 GPUDirect Storage 后，NVMe 盘直接走 DMA 把数据灌进显存！',
        kpis: [
          { k: '8× Gen5 NVMe 聚合读', v: '~100–112 GB/s', s: '单盘 14 GB/s 顺序读', color: '#f59e0b' },
          { k: 'GDS 零拷贝节省', v: '0 次 CPU 拷贝', s: 'POSIX 模式需 2 次内存拷贝', color: '#10b981' },
          { k: 'KV 卸载分级栈', v: 'LMCache / NIXL', s: 'L1 HBM → L2 DRAM → L3 NVMe', color: '#00f5d4' },
          { k: '权重冷启加速', v: 'SAFETENSORS_FAST_GPU=1', s: '直通显存缩短冷启动', color: '#38bdf8' }
        ],
        formula: renderExportBlock('GPUDirect Storage & LMCache / Safetensors 变量', [
          'export CUFILE_ENV_PATH_JSON=/etc/cufile.json',
          'export LMCACHE_CUFILE_BUFFER_SIZE=4096',
          'export LMCACHE_LOCAL_CPU=True',
          'export LMCACHE_MAX_LOCAL_CPU_SIZE=64',
          'export SAFETENSORS_FAST_GPU=1'
        ]),
        deepPoints: [
          'GDS 需要加载 `nvidia-fs` 内核模块并配置 `/etc/cufile.json`（允许 O_DIRECT 与 PCIe P2P DMA），否则会静默回退到 POSIX Bounce Buffer 兼容模式。',
          '超长上下文多轮对话推理中，LMCache 将冷 KV Cache 卸载到 L2 Host Pinned DRAM 与 L3 GDS NVMe，可将 TTFT 降低一个数量级。'
        ]
      },
      chip_hbm: {
        badges: ['通路 ⑤ · 芯片片内超宽总线', vSpec.short, 'Roofline 瓶颈线'],
        title: vendor === 'ascend' ? '⑤ 达芬奇片内 HiZQ 2.0 ↔ L1/L0/UB ↔ Cube/Vector' : '⑤ Blackwell 片内 HBM3e ↔ L2/SMEM/TMEM ↔ Tensor Core',
        subtitle: `${vSpec.hbmName} · 整机最高带宽层级`,
        eli5: '整台服务器最宽的管道就在芯片封装内部：HBM 到计算核每秒 4~8 TB 的洪流，任何一次没融合的算子写回 HBM 都会立刻把算力拖成内存受限！',
        kpis: [
          { k: '单卡 HBM 显存带宽', v: vendor === 'ascend' ? '4.0 TB/s' : '8.0 TB/s', s: vSpec.hbmName, color: '#a855f7' },
          { k: '整机 8 卡聚合显存带宽', v: vendor === 'ascend' ? '32 TB/s' : '64 TB/s', s: '比 PCIe Gen5 高 100×+', color: '#00f5d4' },
          { k: '片上缓存融合关键', v: vendor === 'ascend' ? 'L1/L0/UB 显式驻留' : 'SMEM + 256 KiB TMEM', s: 'FlashAttention / 算子融合', color: '#10b981' },
          { k: '动态显存防碎片', v: 'expandable_segments', s: 'PyTorch VMM 虚拟段映射', color: '#38bdf8' }
        ],
        formula: renderExportBlock(
          vendor === 'ascend' ? '片内显存分配与算子同步调试变量' : '片内显存分配与 CUDA 核函数同步变量',
          vendor === 'ascend'
            ? [
                'export PYTORCH_NPU_ALLOC_CONF=expandable_segments:True',
                'export TASK_QUEUE_ENABLE=2',
                '# 排查核内越界/算子异常时临时开启同步发射:',
                '# export ASCEND_LAUNCH_BLOCKING=1'
              ]
            : [
                'export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True',
                'export CUDA_DEVICE_MAX_CONNECTIONS=1',
                '# 排查 Device-Side Assert / NaN 算子定位时临时开启:',
                '# export CUDA_LAUNCH_BLOCKING=1',
                '# export TORCH_USE_CUDA_DSA=1'
              ]
        ),
        deepPoints: [
          'Decode 阶段（Batch 小）受限于通路 ⑤ 的 HBM 带宽；Prefill 与大 Batch 训练受限于 Tensor/Cube 峰值算力。',
          '生产环境切勿常驻 `CUDA_LAUNCH_BLOCKING=1` 或 `ASCEND_LAUNCH_BLOCKING=1`，否则会彻底消灭 CPU-GPU 异步发射流水线，吞吐暴跌 3~10×！'
        ]
      },
      bmc_oob: {
        badges: ['通路 ⑥ · 带外管理隔离面', 'AST2600 BMC', '独立物理网口'],
        title: '⑥ AST2600 BMC 带外管理、功耗遥测与硬复位通路',
        subtitle: '独立 MCU + SMBus / I2C / MCTP / NC-SI · 完全独立于主 OS 与业务网络',
        eli5: '就算双路 CPU 彻底死机、Linux 内核 Panic 蓝屏，这颗独立供电的 BMC 小芯片依然醒着，能通过 Redfish/IPMI 读出哪张 GPU 过温掉卡并远程硬重启整机！',
        kpis: [
          { k: '管理控制器', v: 'ASPEED AST2600', s: '独立 ARM Cortex-A7 核', color: '#f43f5e' },
          { k: '标准管理协议', v: 'Redfish / IPMI', s: '通过独立 OOB 千兆口访问', color: '#38bdf8' },
          { k: '板内传感器总线', v: 'SMBus / I2C / MCTP', s: '采集 GPU/VRM/PSU/液冷漏液', color: '#f59e0b' },
          { k: '带内可观测互补', v: vendor === 'ascend' ? 'npu-smi / MindCluster' : 'DCGM / nvidia-smi', s: 'Xid / ECC 故障隔离闭环', color: '#10b981' }
        ],
        formula: renderExportBlock('带内排障与故障转储配套环境变量（联动 BMC/DCGM 排障）', [
          'export NCCL_DEBUG=WARN',
          'export NCCL_DEBUG_SUBSYS=INIT,NET,P2P,ENV',
          'export TORCH_NCCL_ASYNC_ERROR_HANDLING=1',
          'export TORCH_NCCL_DUMP_ON_TIMEOUT=1',
          '# 带外 BMC 通过独立管理网 Redfish API 轮询，不依赖业务容器 env'
        ]),
        deepPoints: [
          'AI 集群坚持「四网物理隔离」：业务北向网、RDMA 参数面、存储网与 BMC 带外管理网绝不混用；BMC 永远通过独立 OOB 交换机接入。',
          '当出现 GPU Xid 79（GPU fallen off the bus）或不可纠正 ECC 错误时，业务侧触发 `TORCH_NCCL_DUMP_ON_TIMEOUT=1` 保留现场，运维平面通过 BMC Redfish 执行冷复位与隔离摘除。'
        ]
      }
    };

    return specs[pick] || specs.p2p_fabric;
  }
};

// ============================================================================
// MODE 2: ② 机内卡间 P2P & NCCL/HCCL (intra_node_p2p)
// ============================================================================

const MODE_INTRA_NODE_P2P = {
  id: 'intra_node_p2p',
  label: '② 机内卡间 P2P & NCCL/HCCL',
  camera: [0.4, 9.8, 11.4],
  target: [0.3, 0.7, 0.3],
  controls: [
    {
      key: 'vendor',
      label: '芯片与通信栈',
      type: 'select',
      options: [
        { value: 'nvidia', label: 'NVIDIA NCCL' },
        { value: 'ascend', label: '华为 HCCL' }
      ]
    },
    {
      key: 'p2pMode',
      label: '机内 P2P 路由策略 (实时改道!)',
      type: 'select',
      options: [
        { value: 'nvls', label: 'NVLS SHARP / UB 全互连' },
        { value: 'nvl_p2p', label: '直连 NVLink/HCCS P2P' },
        { value: 'pcie_pix', label: 'PCIe 同 Switch PIX' },
        { value: 'shm_fallback', label: '禁用 P2P 走 Host SHM!' }
      ]
    },
    {
      key: 'commProto',
      label: '集合通信协议 (NCCL_PROTO)',
      type: 'select',
      options: [
        { value: 'Simple', label: 'Simple 100%' },
        { value: 'LL128', label: 'LL128 93.75%' },
        { value: 'LL', label: 'LL 50.0%' }
      ]
    }
  ],
  nodes: [
    { id: 'nvls_core', name: 'NVSwitch SHARP / UB 2.0 核心', short: '在网硬件规约与全互连背板', color: '#10b981', camera: [0.4, 6.2, 7.2], target: [0.4, 0.6, 1.5] },
    { id: 'gpu_pair', name: '8× GPU / NPU 卡间 P2P 链路', short: '直连 NVLink / HCCS 环形通道', color: '#00f5d4', camera: [-2.5, 6.8, 8.8], target: [0.4, 0.5, 1.5] },
    { id: 'pcie_sw', name: '4× PCIe Gen5 Switch (PIX 降级)', short: '单向 64 GB/s 退化改道点', color: '#f59e0b', camera: [0.2, 7.2, 5.2], target: [0.4, 0.6, -0.6] },
    { id: 'host_shm', name: 'Host DDR5 /dev/shm (灾变回退)', short: 'P2P 禁用后被迫穿透 CPU 内存!', color: '#f43f5e', camera: [0.4, 8.6, 4.6], target: [0.0, 0.8, -2.2] }
  ],
  build(ctx) {
    const { vendor, p2pMode, commProto } = ctx.params;
    const pSpec = PROTO_SPEC[commProto] || PROTO_SPEC.Simple;
    const isShm = p2pMode === 'shm_fallback';
    const isPcie = p2pMode === 'pcie_pix';
    const isNvls = p2pMode === 'nvls';
    const isNvlP2p = p2pMode === 'nvl_p2p';

    const { anchors, vSpec } = buildServerCutaway(ctx, {
      vendor,
      sharpGlow: isNvls,
      upiHot: isShm,
      dimMask: {
        p2p: isPcie || isShm,
        rdma: true,
        host: !isShm,
        pcie: !(isPcie || isShm),
        storage: true,
        chip: true,
        oob: true
      },
      nodeMap: {
        nvSwitch: 'nvls_core',
        gpu: 'gpu_pair',
        pcieSw: 'pcie_sw',
        cpu: 'host_shm',
        ddr: 'host_shm',
        upi: 'host_shm'
      }
    });

    const flagOverlay = commProto !== 'Simple';
    const pktSpeedBase = commProto === 'LL' ? 0.95 : commProto === 'LL128' ? 0.72 : 0.56;

    if (isNvls) {
      // Glowing SHARP reduction sphere / UB Fullmesh Matrix in center!
      const coreColor = vendor === 'ascend' ? 0xf97316 : 0x00f5d4;
      const orbMat = new THREE.MeshStandardMaterial({
        color: coreColor,
        emissive: coreColor,
        emissiveIntensity: 1.2,
        roughness: 0.15,
        metalness: 0.4,
        transparent: true,
        opacity: 0.88
      });
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 2), orbMat);
      orb.position.set(0.45, 1.35, 1.48);
      ctx.rootGroup.add(orb);
      ctx.registerPickable(orb, 'nvls_core');
      registerPulseMesh(ctx, orb, 0.95, 0.5, 4.5);
      registerExplodable(ctx, orb, [0, 0.75, 0]);

      const lbl = ctx.addLabel(
        [0.45, 2.08, 1.48],
        vendor === 'ascend'
          ? '⚡ UB 2.0 FullMesh 硬件全互连 (1,680 GB/s bi)'
          : '⚡ NVSwitch SHARP 在网规约核心 (1,800 GB/s bi)',
        vendor === 'ascend' ? '#f97316' : '#00f5d4'
      );
      registerExplodable(ctx, new THREE.Object3D(), [0, 0.75, 0], lbl);

      anchors.gpus.forEach((gp, i) => {
        addGlowRoute(
          ctx,
          [
            new THREE.Vector3(gp.x, 0.62, gp.z),
            new THREE.Vector3((gp.x + 0.45) * 0.5, 1.15, (gp.z + 1.48) * 0.5),
            new THREE.Vector3(0.45, 1.35, 1.48)
          ],
          {
            radius: 0.052,
            color: coreColor,
            opacity: 0.94,
            emissiveIntensity: 0.85,
            packetCount: commProto === 'Simple' ? 3 : 4,
            packetColor: pSpec.hex,
            packetRadius: 0.072,
            speed: pktSpeedBase,
            bidirectional: true,
            phaseOffset: i * 0.125,
            nodeId: 'nvls_core',
            explodeY: 0.5,
            flagOverlay
          }
        );
      });
    } else if (isNvlP2p) {
      // Direct emerald P2P Ring + Cross-Pair links between GPUs!
      const ringOrder = [0, 2, 4, 6, 7, 5, 3, 1];
      const linkColor = vendor === 'ascend' ? 0xf97316 : 0x10b981;
      for (let k = 0; k < ringOrder.length; k++) {
        const a = anchors.gpus[ringOrder[k]];
        const b = anchors.gpus[ringOrder[(k + 1) % ringOrder.length]];
        addGlowRoute(
          ctx,
          [
            new THREE.Vector3(a.x, 0.65, a.z),
            new THREE.Vector3((a.x + b.x) * 0.5, 1.05, (a.z + b.z) * 0.5),
            new THREE.Vector3(b.x, 0.65, b.z)
          ],
          {
            radius: 0.05,
            color: linkColor,
            opacity: 0.92,
            emissiveIntensity: 0.8,
            packetCount: commProto === 'Simple' ? 2 : 4,
            packetColor: pSpec.hex,
            packetRadius: 0.07,
            speed: pktSpeedBase * 0.9,
            phaseOffset: k * 0.125,
            nodeId: 'gpu_pair',
            explodeY: 0.45,
            flagOverlay
          }
        );
      }
      ctx.addLabel(
        [0.45, 1.75, 1.48],
        vendor === 'ascend'
          ? '🟢 直连 HCCS / UB P2P Ring'
          : '🟢 直连 NVLink 5 P2P (NCCL_P2P_LEVEL=NVL)',
        '#10b981'
      );
    } else if (isPcie) {
      // Reroute through PCIe Gen5 Switches (amber bottleneck!)
      for (let s = 0; s < 4; s++) {
        const gA = anchors.gpus[s * 2];
        const gB = anchors.gpus[s * 2 + 1];
        const sw = anchors.pcieSw[s];
        addGlowRoute(
          ctx,
          [
            new THREE.Vector3(gA.x, 0.62, gA.z),
            new THREE.Vector3(sw.x - 0.18, 1.08, (gA.z + sw.z) * 0.5),
            new THREE.Vector3(sw.x, 0.72, sw.z),
            new THREE.Vector3(sw.x + 0.22, 1.25, (gB.z + sw.z) * 0.5),
            new THREE.Vector3(gB.x, 0.62, gB.z)
          ],
          {
            radius: 0.046,
            color: 0xf59e0b,
            opacity: 0.92,
            emissiveIntensity: 0.85,
            packetCount: 3,
            packetColor: 0xfef3c7,
            packetRadius: 0.068,
            speed: 0.34,
            bidirectional: true,
            phaseOffset: s * 0.22,
            nodeId: 'pcie_sw',
            explodeY: 0.5,
            flagOverlay
          }
        );
      }
      ctx.addLabel(
        [0.45, 1.85, -0.62],
        '⚠️ 退化至 PCIe Gen5 Switch PIX (仅 64 GB/s uni · 下降 14×!)',
        '#f59e0b'
      );
    } else if (isShm) {
      // CATASTROPHIC FALLBACK: Direct links dark; RED packets violently bounce UP through Host DDR5 /dev/shm!
      const shmBox = createBeveledBox(3.6, 0.42, 0.95, 0.08, 0.015, new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.82
      }));
      shmBox.position.set(0, 1.85, -2.55);
      ctx.rootGroup.add(shmBox);
      ctx.registerPickable(shmBox, 'host_shm');
      registerPulseMesh(ctx, shmBox, 0.85, 0.55, 6.5);
      registerExplodable(ctx, shmBox, [0, 0.6, 0]);

      anchors.gpus.forEach((gp, idx) => {
        const sw = anchors.pcieSw[Math.floor(idx / 2)];
        const cpu = anchors.cpus[idx < 4 ? 0 : 1];
        addGlowRoute(
          ctx,
          [
            new THREE.Vector3(gp.x, 0.62, gp.z),
            new THREE.Vector3(sw.x, 1.05, sw.z),
            new THREE.Vector3(cpu.x, 1.38, cpu.z),
            new THREE.Vector3(0, 1.88, -2.55)
          ],
          {
            radius: 0.044,
            color: 0xf43f5e,
            opacity: 0.92,
            emissiveIntensity: 0.95,
            packetCount: 3,
            packetColor: 0xfecdd3,
            packetRadius: 0.068,
            speed: 0.25,
            bidirectional: true,
            phaseOffset: idx * 0.14,
            nodeId: 'host_shm',
            explodeY: 0.55
          }
        );
      });
      ctx.addLabel(
        [0, 2.52, -2.55],
        '🚨 P2P 禁用! 流量被迫绕行 Host DDR5 /dev/shm (~35 GB/s · 暴跌 25×!)',
        '#f43f5e'
      );
    }

    const modeBw = isNvls
      ? vendor === 'ascend' ? '1,680 GB/s bi' : '1,800 GB/s bi'
      : isNvlP2p
      ? vendor === 'ascend' ? '840 GB/s uni' : '900 GB/s uni'
      : isPcie
      ? '64 GB/s uni (-14×)'
      : '~35 GB/s (-25× 灾变!)';
    ctx.setTelemetry(`${vSpec.short} · P2P=${p2pMode.toUpperCase()} · ${commProto} (${pSpec.effPct}) · ${modeBw}`);
  },
  update(ctx, t) {
    updateCommonAnimations(ctx, t);
  },
  getInspector(params, selectedId) {
    const { vendor, p2pMode, commProto } = params;
    const vSpec = VENDOR_SPEC[vendor];
    const pSpec = PROTO_SPEC[commProto] || PROTO_SPEC.Simple;

    const effectiveRatio = pSpec.effRatio;
    const rawUni =
      p2pMode === 'nvls'
        ? vendor === 'ascend' ? 840 : 900
        : p2pMode === 'nvl_p2p'
        ? vendor === 'ascend' ? 840 : 900
        : p2pMode === 'pcie_pix'
        ? 64
        : 35;
    const effUni = Math.round(rawUni * effectiveRatio);

    const exportLines =
      vendor === 'ascend'
        ? [
            'export ASCEND_RT_VISIBLE_DEVICES=0,1,2,3,4,5,6,7',
            p2pMode === 'nvls'
              ? 'export HCCL_ALGO="level0:fullmesh;level1:ring"'
              : p2pMode === 'nvl_p2p'
              ? 'export HCCL_ALGO="level0:ring"'
              : '# ⚠️ 生产切勿禁用机内 UB/HCCS 退化到 PCIe/SHM',
            'export HCCL_BUFFSIZE=256'
          ]
        : [
            'export CUDA_VISIBLE_DEVICES=0,1,2,3,4,5,6,7',
            'export CUDA_DEVICE_ORDER=PCI_BUS_ID',
            `export NCCL_P2P_DISABLE=${p2pMode === 'shm_fallback' ? '1' : '0'}`,
            `export NCCL_P2P_LEVEL=${p2pMode === 'pcie_pix' ? 'PIX' : 'NVL'}`,
            `export NCCL_NVLS_ENABLE=${p2pMode === 'nvls' ? '1' : '0'}`,
            `export NCCL_ALGO=${p2pMode === 'nvls' ? 'NVLS' : 'Ring'}`,
            `export NCCL_PROTO=${commProto}`,
            `export NCCL_SHM_DISABLE=${p2pMode === 'shm_fallback' ? '0' : '0'}`,
            'export NCCL_CUMEM_ENABLE=1'
          ];

    const nodeMeta = {
      nvls_core: {
        title: vendor === 'ascend' ? 'UB 2.0 FullMesh 硬件全互连背板' : 'NVSwitch Gen4 SHARP 在网规约核心',
        eli5:
          p2pMode === 'nvls'
            ? '所有 8 张卡同时把梯度送入中央 NVSwitch/UB 背板做多播硬件规约，彻底消除 Ring 环路的 N-1 跳延迟！'
            : '当前路由模式未激活 NVLS SHARP，中央背板已暗淡；切回「NVLS SHARP / UB 全互连」立即恢复满血 1,800 GB/s 双向带宽！'
      },
      gpu_pair: {
        title: `8× ${vSpec.accelName} 卡间 P2P 通道 (${commProto} 协议)`,
        eli5: `当前采用 ${commProto} 协议（有效载荷效率 ${pSpec.effPct}）：${pSpec.desc}。`
      },
      pcie_sw: {
        title: '4× PCIe Gen5 Switch (PIX 同交换机退化域)',
        eli5:
          p2pMode === 'pcie_pix'
            ? 'NCCL_P2P_LEVEL=PIX 强行绕开了 NVLink，把 900 GB/s 的洪流硬塞进 64 GB/s 的 PCIe Gen5 通道，带宽暴跌 14 倍！'
            : '正常情况下机内卡间通信不经过 PCIe Switch；只有在无 NVSwitch 的消费级/PCIe 机型上才会退而求其次走 PIX P2P。'
      },
      host_shm: {
        title: 'Host CPU DDR5 /dev/shm（禁用 P2P 灾变回退路径）',
        eli5:
          p2pMode === 'shm_fallback'
            ? '🚨 警报！NCCL_P2P_DISABLE=1 关闭了所有卡间直连，每张卡被迫经 PCIe 写进 Linux /dev/shm 内存再由另一张卡拉回，吞吐暴跌 25×，且容器默认 64MB /dev/shm 极易瞬间炸爆 Bus Error！'
            : '正常部署必须保持 NCCL_P2P_DISABLE=0，并确保 Docker/K8s 挂载足够大的 /dev/shm 作为兜底（不要乱设 NCCL_SHM_DISABLE=1 除非确知跨容器隔离需求）。'
      }
    };
    const pick = nodeMeta[selectedId] || nodeMeta.nvls_core;

    return {
      badges: ['模式 ② · 实时 P2P 改道', vSpec.short, `PROTO: ${commProto}`],
      title: pick.title,
      subtitle: `当前模式：${p2pMode} · 协议载荷效率：${pSpec.effPct}`,
      eli5: pick.eli5,
      kpis: [
        { k: '物理通道单向带宽', v: `${rawUni} GB/s`, s: p2pMode === 'nvls' ? `${rawUni * 2} GB/s 双向` : '单卡出口上限', color: p2pMode === 'shm_fallback' ? '#f43f5e' : p2pMode === 'pcie_pix' ? '#f59e0b' : '#10b981' },
        { k: `协议有效净吞吐 (${commProto})`, v: `${effUni} GB/s`, s: `${rawUni} × ${pSpec.effPct}`, color: pSpec.color },
        { k: '相对满血性能倍率', v: p2pMode === 'shm_fallback' ? '1 / 25× (灾变)' : p2pMode === 'pcie_pix' ? '1 / 14× (降级)' : '1.0× 满血', s: '对比 NVLink 5 / UB 2.0', color: p2pMode === 'shm_fallback' ? '#f43f5e' : '#00f5d4' },
        { k: 'CUDA VMM 内存句柄', v: vendor === 'ascend' ? 'HCCL Buff' : 'NCCL_CUMEM=1', s: vendor === 'ascend' ? 'HCCL_BUFFSIZE=256' : '支持多播/动态显存共享', color: '#38bdf8' }
      ],
      formula: renderExportBlock('实时生成 · 机内 P2P 与集合通信 Bash 片段', exportLines),
      deepPoints: [
        '容器部署铁律：若报错 `Bus error` 且使用共享内存回退，99% 是容器 `--shm-size` 默认仅 64 MB 撑爆了 `/dev/shm`；务必挂载 `--shm-size=64g` 或 `emptyDir: { medium: Memory }`。',
        '`NCCL_CUMEM_ENABLE=1` 启用 CUDA Virtual Memory Management 分配通信缓冲区，是 B200/H100 开启 NVLS SHARP 多播的必备前提。',
        '小包通信（如单请求 Decode TP AllReduce）可显式测试 `LL` / `LL128` 降低尾延迟；大包训练（AllReduce > 16 MB）应交给 `Simple` 吃满 100% 线速。'
      ]
    };
  }
};

// ============================================================================
// MODE 3: ③ 跨机 RDMA / GDR / IBGDA (rdma_gdr_ibgda)
// ============================================================================

const MODE_RDMA_GDR_IBGDA = {
  id: 'rdma_gdr_ibgda',
  label: '③ 跨机 RDMA / GDR / IBGDA',
  camera: [0.6, 8.8, 12.6],
  target: [0.4, 0.7, 1.4],
  controls: [
    {
      key: 'vendor',
      label: '硬件与网络栈',
      type: 'select',
      options: [
        { value: 'nvidia', label: 'NVIDIA IB / RoCE' },
        { value: 'ascend', label: '华为 RoCE v2 / HCCL' }
      ]
    },
    {
      key: 'gdrMode',
      label: '跨机 RDMA 路径模式 (实时改道!)',
      type: 'select',
      options: [
        { value: 'ibgda', label: 'IBGDA 核内直发零CPU' },
        { value: 'gdr_pix', label: 'GPUDirect RDMA 同Switch(PIX)' },
        { value: 'host_bounce', label: '禁用GDR走Host中转(LOC)' },
        { value: 'tcp_socket', label: '禁用IB退化TCP Socket!' }
      ]
    },
    {
      key: 'qpsPerConn',
      label: 'NCCL_IB_QPS_PER_CONNECTION',
      type: 'select',
      options: [
        { value: '1', label: '1 QP' },
        { value: '2', label: '2 QPs' },
        { value: '4', label: '4 QPs' },
        { value: '8', label: '8 QPs' }
      ]
    }
  ],
  nodes: [
    { id: 'nic_osfp', name: '8× 400G/800G RDMA NIC & OSFP', short: 'ConnectX-7/8 / RoCE v2 网卡阵列', color: '#00f5d4', camera: [0.5, 5.4, 9.6], target: [0.4, 0.5, 3.4] },
    { id: 'gpu_sm_db', name: 'GPU SM Doorbell / WQE 直发', short: 'IBGDA 绕过 CPU Proxy 核内按门铃', color: '#10b981', camera: [-2.8, 6.4, 9.4], target: [0.0, 0.7, 2.2] },
    { id: 'pcie_gdr', name: 'PCIe Gen5 Switch (PIX 零拷贝域)', short: 'GPU HBM ↔ Switch ↔ NIC 零中转', color: '#38bdf8', camera: [0.4, 7.2, 6.2], target: [0.4, 0.5, 0.8] },
    { id: 'host_kernel', name: 'Host DRAM 中转 / 内核 TCP 栈', short: 'LOC 回退与 IB 禁用灾难通道', color: '#f43f5e', camera: [0.4, 8.8, 6.0], target: [0.0, 0.9, -2.0] }
  ],
  build(ctx) {
    const { vendor, gdrMode, qpsPerConn } = ctx.params;
    const qpNum = Number(qpsPerConn) || 4;
    const isIbgda = gdrMode === 'ibgda';
    const isGdr = gdrMode === 'gdr_pix';
    const isBounce = gdrMode === 'host_bounce';
    const isTcp = gdrMode === 'tcp_socket';

    const { anchors, vSpec } = buildServerCutaway(ctx, {
      vendor,
      upiHot: isTcp,
      dimMask: {
        p2p: true,
        rdma: isTcp,
        host: isIbgda,
        pcie: isTcp,
        storage: true,
        chip: true,
        oob: true
      },
      nodeMap: {
        nic: 'nic_osfp',
        gpu: 'gpu_sm_db',
        pcieSw: 'pcie_gdr',
        cpu: 'host_kernel',
        ddr: 'host_kernel',
        upi: 'host_kernel'
      }
    });

    // Visual QP fan-out lanes (1..8) scaled cleanly to 1..4 parallel micro-arcs per pair
    const laneVisual = Math.min(4, Math.max(1, Math.ceil(qpNum / 2)));

    if (isIbgda) {
      // ULTRA-FAST CYAN DIRECT GPU SM -> NIC DOORBELL ARCS (ZERO HOST CPU PROXY!)
      anchors.gpus.forEach((gp, i) => {
        const nicP = anchors.nics[i];
        // Glowing Doorbell ring right on the NIC
        const dbRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.032, 10, 20),
          new THREE.MeshStandardMaterial({
            color: 0x00f5d4,
            emissive: 0x00f5d4,
            emissiveIntensity: 1.35
          })
        );
        dbRing.rotation.x = Math.PI / 2;
        dbRing.position.set(nicP.x, 0.62, nicP.z);
        ctx.rootGroup.add(dbRing);
        ctx.registerPickable(dbRing, 'nic_osfp');
        registerPulseMesh(ctx, dbRing, 1.1, 0.5, 5.5);

        for (let l = 0; l < laneVisual; l++) {
          const xSpread = (l - (laneVisual - 1) / 2) * 0.14;
          const yArc = 1.15 + l * 0.16;
          addGlowRoute(
            ctx,
            [
              new THREE.Vector3(gp.x + xSpread * 0.6, 0.62, gp.z),
              new THREE.Vector3((gp.x + nicP.x) * 0.5 + xSpread, yArc, (gp.z + nicP.z) * 0.5),
              new THREE.Vector3(nicP.x + xSpread * 0.4, 0.62, nicP.z),
              new THREE.Vector3(nicP.x + xSpread * 0.4, 0.52, 4.95)
            ],
            {
              radius: 0.034,
              color: 0x00f5d4,
              opacity: 0.94,
              emissiveIntensity: 0.95,
              packetCount: 2,
              packetColor: 0xffffff,
              packetRadius: 0.058,
              speed: 0.88,
              phaseOffset: (i * 0.11 + l * 0.25) % 1,
              nodeId: 'gpu_sm_db',
              explodeY: 0.55
            }
          );
        }
      });
      ctx.addLabel(
        [0.45, 2.08, 2.95],
        `⚡ IBGDA 核内直敲 NIC Doorbell · 0% CPU Proxy · ${qpNum} QPs/Conn`,
        '#00f5d4'
      );
    } else if (isGdr) {
      // ZERO-COPY GPU HBM <-> PCIe Switch (PIX) <-> ConnectX NIC + lightweight CPU control trigger
      anchors.gpus.forEach((gp, i) => {
        const swP = anchors.pcieSw[Math.floor(i / 2)];
        const nicP = anchors.nics[i];
        addGlowRoute(
          ctx,
          [
            new THREE.Vector3(gp.x, 0.6, gp.z),
            new THREE.Vector3(swP.x, 0.92, swP.z),
            new THREE.Vector3(nicP.x, 1.05, 1.85),
            new THREE.Vector3(nicP.x, 0.56, nicP.z),
            new THREE.Vector3(nicP.x, 0.52, 4.85)
          ],
          {
            radius: 0.038,
            color: 0x10b981,
            opacity: 0.9,
            emissiveIntensity: 0.78,
            packetCount: Math.min(3, Math.max(1, Math.ceil(qpNum / 2))),
            packetColor: 0xa7f3d0,
            packetRadius: 0.06,
            speed: 0.64,
            bidirectional: true,
            phaseOffset: i * 0.12,
            nodeId: 'pcie_gdr',
            explodeY: 0.5
          }
        );
      });
      // Thin blue control-plane signal from CPU proxy to NICs
      anchors.cpus.forEach((cpuP, idx) => {
        const swP = anchors.pcieSw[idx === 0 ? 0 : 2];
        addGlowRoute(
          ctx,
          [cpuP, new THREE.Vector3(cpuP.x, 1.05, -1.5), swP],
          {
            radius: 0.02,
            color: 0x38bdf8,
            opacity: 0.5,
            emissiveIntensity: 0.4,
            packetCount: 1,
            packetColor: 0x7dd3fc,
            packetRadius: 0.042,
            speed: 0.35,
            nodeId: 'host_kernel'
          }
        );
      });
      ctx.addLabel(
        [0.45, 1.85, 2.55],
        `🟢 GPUDirect RDMA (PIX 同 Switch 零拷贝) · ${qpNum} QPs/Conn`,
        '#10b981'
      );
    } else if (isBounce) {
      // RED-ORANGE DETOUR UP TO HOST DRAM BOUNCE BUFFER THEN BACK DOWN TO NIC (2× PCIe!)
      const bouncePad = createBeveledBox(5.6, 0.34, 1.05, 0.08, 0.015, new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.8
      }));
      bouncePad.position.set(0, 1.75, -2.55);
      ctx.rootGroup.add(bouncePad);
      ctx.registerPickable(bouncePad, 'host_kernel');
      registerPulseMesh(ctx, bouncePad, 0.75, 0.45, 5.0);

      anchors.gpus.forEach((gp, i) => {
        const cpuP = anchors.cpus[i < 4 ? 0 : 1];
        const nicP = anchors.nics[i];
        addGlowRoute(
          ctx,
          [
            new THREE.Vector3(gp.x, 0.6, gp.z),
            new THREE.Vector3(gp.x, 1.25, -0.6),
            new THREE.Vector3(cpuP.x, 1.78, -2.55),
            new THREE.Vector3(nicP.x, 1.55, 0.8),
            new THREE.Vector3(nicP.x, 0.56, nicP.z),
            new THREE.Vector3(nicP.x, 0.52, 4.65)
          ],
          {
            radius: 0.036,
            color: 0xf97316,
            opacity: 0.88,
            emissiveIntensity: 0.82,
            packetCount: 3,
            packetColor: 0xfed7aa,
            packetRadius: 0.062,
            speed: 0.3,
            phaseOffset: i * 0.13,
            nodeId: 'host_kernel',
            explodeY: 0.55
          }
        );
      });
      ctx.addLabel(
        [0, 2.45, -2.55],
        '⚠️ 禁用 GDR (LOC)! 流量绕道 Host DRAM 中转 · 2× PCIe 带宽腰斩!',
        '#f97316'
      );
    } else if (isTcp) {
      // CATASTROPHIC TCP SOCKET FALLBACK: RDMA NICs dark, red packets crawl through OS Kernel TCP -> single eth0!
      const kernelBox = createBeveledBox(4.2, 0.48, 1.15, 0.08, 0.015, new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xbe123c,
        emissiveIntensity: 1.05,
        transparent: true,
        opacity: 0.85
      }));
      kernelBox.position.set(0, 1.85, -2.55);
      ctx.rootGroup.add(kernelBox);
      ctx.registerPickable(kernelBox, 'host_kernel');
      registerPulseMesh(ctx, kernelBox, 0.9, 0.55, 6.5);

      anchors.gpus.forEach((gp, i) => {
        addGlowRoute(
          ctx,
          [
            new THREE.Vector3(gp.x, 0.58, gp.z),
            new THREE.Vector3(gp.x * 0.5, 1.35, -0.5),
            new THREE.Vector3(0, 1.85, -2.55)
          ],
          {
            radius: 0.032,
            color: 0xf43f5e,
            opacity: 0.88,
            emissiveIntensity: 0.88,
            packetCount: 2,
            packetColor: 0xfecdd3,
            packetRadius: 0.06,
            speed: 0.18,
            phaseOffset: i * 0.12,
            nodeId: 'host_kernel',
            explodeY: 0.5
          }
        );
      });
      // Single narrow eth0 bottleneck exit at rear
      addGlowRoute(
        ctx,
        [
          new THREE.Vector3(0, 1.85, -2.55),
          new THREE.Vector3(0, 1.35, -4.1),
          new THREE.Vector3(0, 0.95, -5.2)
        ],
        {
          radius: 0.07,
          color: 0xf43f5e,
          opacity: 0.95,
          emissiveIntensity: 1.05,
          packetCount: 4,
          packetColor: 0xffffff,
          packetRadius: 0.085,
          speed: 0.16,
          nodeId: 'host_kernel'
        }
      );
      ctx.addLabel(
        [0, 2.58, -2.55],
        '🚨 NCCL_IB_DISABLE=1! 8× RDMA 网卡熄火 · 退化至 OS 内核 TCP eth0!',
        '#f43f5e'
      );
    }

    ctx.setTelemetry(`${vSpec.short} · RDMA=${gdrMode.toUpperCase()} · QPs=${qpNum}`);
  },
  update(ctx, t) {
    updateCommonAnimations(ctx, t);
  },
  getInspector(params, selectedId) {
    const { vendor, gdrMode, qpsPerConn } = params;
    const vSpec = VENDOR_SPEC[vendor];

    const exportLines =
      vendor === 'ascend'
        ? [
            'export HCCL_SOCKET_IFNAME=eth0',
            'export HCCL_IF_IP=<HOST_NODE_IP>',
            'export HCCL_RDMA_TC=132',
            'export HCCL_RDMA_SL=4',
            `export HCCL_INTRA_ROCE_ENABLE=${gdrMode === 'tcp_socket' ? '0' : '1'}`,
            'export HCCL_CONNECT_TIMEOUT=1800',
            'export HCCL_EXEC_TIMEOUT=1800'
          ]
        : gdrMode === 'ibgda'
        ? [
            'export NVSHMEM_IB_ENABLE_IBGDA=1',
            'export NCCL_IB_DISABLE=0',
            'export NCCL_NET_GDR_LEVEL=PIX',
            'export NCCL_IB_PCI_RELAXED_ORDERING=1',
            `export NCCL_IB_QPS_PER_CONNECTION=${qpsPerConn}`,
            'export UCX_TLS=rc_x,cuda_copy,cuda_ipc,gdr_copy'
          ]
        : gdrMode === 'gdr_pix'
        ? [
            'export NCCL_IB_DISABLE=0',
            'export NCCL_NET_GDR_LEVEL=PIX',
            'export NCCL_IB_PCI_RELAXED_ORDERING=1',
            `export NCCL_IB_QPS_PER_CONNECTION=${qpsPerConn}`,
            'export UCX_TLS=rc_x,cuda_copy,cuda_ipc,gdr_copy'
          ]
        : gdrMode === 'host_bounce'
        ? [
            'export NCCL_IB_DISABLE=0',
            'export NCCL_NET_GDR_LEVEL=LOC   # ⚠️ 禁用 GDR，强制绕行 Host 内存!',
            `export NCCL_IB_QPS_PER_CONNECTION=${qpsPerConn}`
          ]
        : [
            'export NCCL_IB_DISABLE=1        # 🚨 禁用 IB/RoCE RDMA，退化至 TCP!',
            'export NCCL_SOCKET_IFNAME=eth0'
          ];

    const perf = {
      ibgda: { bw: '400–800 Gb/s 满速', lat: '~1.8–3.0 µs', cpu: '0% (GPU 核内直发)', col: '#00f5d4' },
      gdr_pix: { bw: '400–800 Gb/s 满速', lat: '~3.5–5.5 µs', cpu: '< 3% (轻量 Proxy)', col: '#10b981' },
      host_bounce: { bw: '~180–240 Gb/s (腰斩)', lat: '~12–22 µs', cpu: '35%+ (2× PCIe)', col: '#f97316' },
      tcp_socket: { bw: '~10–25 Gb/s (崩盘)', lat: '> 80–200 µs', cpu: '100% 软中断打满', col: '#f43f5e' }
    }[gdrMode];

    const nodeMeta = {
      nic_osfp: {
        title: `8× 400G/800G RDMA NIC (${qpsPerConn} QPs/Conn)`,
        eli5:
          gdrMode === 'tcp_socket'
            ? '所有 8 张 RDMA 网卡全部熄火！跨机梯度与 KV 传输被迫塞进 CPU 内核 TCP 协议栈。'
            : `8 张 RDMA 网卡各自维护 ${qpsPerConn} 条并行 Queue Pair，在多轨交换机 ECMP 负载下实现线速吞吐。`
      },
      gpu_sm_db: {
        title: 'GPU SM 核内 Doorbell / WQE 直发 (IBGDA)',
        eli5:
          gdrMode === 'ibgda'
            ? 'DeepEP / MoE All-to-All 与 PD 分离 KV 传输的终极神器：GPU Warp 直接在片上构造 RDMA WQE 并敲响 ConnectX 网卡 Doorbell，彻底踢掉 Host CPU 代理延迟！'
            : '切换至「IBGDA 核内直发零CPU」即可看到 GPU SM 绕开 CPU 代理直连网卡 Doorbell 的青色光弧。'
      },
      pcie_gdr: {
        title: 'PCIe Gen5 Switch PIX 零拷贝直通域',
        eli5: '开启 NCCL_NET_GDR_LEVEL=PIX + NCCL_IB_PCI_RELAXED_ORDERING=1，数据在 GPU HBM 与同 Switch 网卡之间直接 DMA 传输，绝不惊动 CPU Root Complex。'
      },
      host_kernel: {
        title: 'Host DRAM Bounce Buffer / OS 内核 TCP 协议栈',
        eli5:
          gdrMode === 'host_bounce'
            ? 'NCCL_NET_GDR_LEVEL=LOC 强行把 RDMA 缓冲区放回主机内存，每发 1 字节都要穿两次 PCIe 通道，延迟暴增且抢占 DataLoader 带宽。'
            : gdrMode === 'tcp_socket'
            ? 'NCCL_IB_DISABLE=1 彻底关闭 RDMA，数据走标准 Socket 进出 Linux 内核 TCP 栈，万卡训练立即变成龟速。'
            : '当前已启用零拷贝 GPUDirect RDMA / IBGDA，Host 内存与内核协议栈处于静默旁路状态。'
      }
    };
    const pick = nodeMeta[selectedId] || nodeMeta.nic_osfp;

    return {
      badges: ['模式 ③ · RDMA 实时改道', vSpec.short, `GDR: ${gdrMode.toUpperCase()}`],
      title: pick.title,
      subtitle: `有效单卡带宽：${perf.bw} · 延迟：${perf.lat}`,
      eli5: pick.eli5,
      kpis: [
        { k: '单卡跨机吞吐', v: perf.bw, s: `并行 QP 数: ${qpsPerConn}`, color: perf.col },
        { k: '端到端通信延迟', v: perf.lat, s: gdrMode === 'ibgda' ? '免 CPU Proxy 唤醒' : '含控制面开销', color: perf.col },
        { k: 'Host CPU 占用', v: perf.cpu, s: gdrMode === 'host_bounce' ? '双倍 PCIe 拷贝' : '数据面开销', color: gdrMode === 'tcp_socket' ? '#f43f5e' : '#38bdf8' },
        { k: 'Relaxed Ordering', v: gdrMode === 'tcp_socket' ? 'N/A' : 'PCI_RO=1', s: '放宽 PCIe 写保序释放吞吐', color: '#a855f7' }
      ],
      formula: renderExportBlock('实时生成 · 跨机 RDMA / GDR / IBGDA Bash 片段', exportLines),
      deepPoints: [
        '`NCCL_IB_PCI_RELAXED_ORDERING=1` 在 AMD EPYC / Intel Xeon 多 Root Complex 平台上尤为关键，开启后常可带来 20%~40% 的 GDR 带宽提升。',
        '`NVSHMEM_IB_ENABLE_IBGDA=1` 是 DeepSeek DeepEP 低延迟 MoE Dispatch/Combine 内核与超低延迟 KV 直传的底层基石，需配套支持 GPUDirect Async 的 ConnectX 驱动与固件。',
        vendor === 'ascend'
          ? '昇腾集群务必同时核对 `HCCL_RDMA_TC=132` 与交换机侧 PFC 优先级映射，避免 RoCE 无损网络丢包导致 HCCL 超时挂死。'
          : '排查网络退化最快方法：看 `NCCL_DEBUG=INFO` 日志里是否出现 `NET/IB` + `GDRDMA` 字样；一旦看到 `NET/Socket`，说明 RDMA 已失效！'
      ]
    };
  }
};

// ============================================================================
// MODE 4: ④ CPU · NUMA · 显存与队列 (cpu_numa_mem)
// ============================================================================

const MODE_CPU_NUMA_MEM = {
  id: 'cpu_numa_mem',
  label: '④ CPU · NUMA · 显存与队列',
  camera: [0.3, 9.6, 11.2],
  target: [0.2, 1.1, -0.3],
  controls: [
    {
      key: 'vendor',
      label: '运行时栈',
      type: 'select',
      options: [
        { value: 'nvidia', label: 'NVIDIA CUDA / PyTorch' },
        { value: 'ascend', label: '华为 CANN / torch_npu' }
      ]
    },
    {
      key: 'numaBind',
      label: 'NUMA 亲和性绑定',
      type: 'select',
      options: [
        { value: 'local', label: '正确本地 NUMA 亲和' },
        { value: 'cross_numa', label: '跨 Socket 错绑穿 UPI 桥!' }
      ]
    },
    {
      key: 'maxConn',
      label: '硬件队列 / 任务异步下发',
      type: 'select',
      options: [
        { value: '1', label: 'MAX_CONNECTIONS=1 / TASK_QUEUE=2' },
        { value: '8', label: '默认 8 队列 / TASK_QUEUE=0' }
      ]
    },
    {
      key: 'allocMode',
      label: 'PyTorch 显存分配器',
      type: 'select',
      options: [
        { value: 'expandable', label: 'expandable_segments:True' },
        { value: 'default_frag', label: '默认固定块碎片化' }
      ]
    }
  ],
  nodes: [
    { id: 'numa_bridge', name: '双路 CPU & UPI/HCCS 跨桥', short: '本地亲和 vs 跨 Socket 错绑流量对比', color: '#38bdf8', camera: [0.2, 7.2, 4.4], target: [0.0, 0.8, -2.3] },
    { id: 'stream_queue', name: 'Compute / Comm 硬件队列重叠', short: 'MAX_CONNECTIONS=1 vs TASK_QUEUE=2', color: '#00f5d4', camera: [0.4, 5.4, 7.4], target: [0.4, 2.3, -0.6] },
    { id: 'hbm_alloc', name: '3D HBM 虚拟内存碎片监视器', short: 'expandable_segments:True 消除 OOM', color: '#a855f7', camera: [0.4, 4.8, 9.8], target: [0.4, 1.8, 2.3] },
    { id: 'ddr5_numa', name: 'DDR5 NUMA 通道 & OMP 线程', short: 'numactl + CPU_AFFINITY_CONF + OMP', color: '#10b981', camera: [-5.4, 6.8, 3.8], target: [-2.2, 0.7, -2.4] }
  ],
  build(ctx) {
    const { vendor, numaBind, maxConn, allocMode } = ctx.params;
    const isCross = numaBind === 'cross_numa';
    const isOptQueue = maxConn === '1';
    const isExpAlloc = allocMode === 'expandable';

    const { anchors, vSpec } = buildServerCutaway(ctx, {
      vendor,
      upiHot: isCross,
      dimMask: {
        p2p: true,
        rdma: true,
        host: false,
        pcie: false,
        storage: true,
        chip: false,
        oob: true
      },
      nodeMap: {
        cpu: 'numa_bridge',
        upi: 'numa_bridge',
        ddr: 'ddr5_numa',
        pcieSw: 'numa_bridge',
        gpu: 'hbm_alloc'
      }
    });

    // 1. NUMA LOCAL vs CROSS-SOCKET X-SHAPED CONGESTION FLOW
    anchors.gpus.forEach((gp, idx) => {
      const localSocket = idx < 4 ? 0 : 1;
      const srcSocket = isCross ? (1 - localSocket) : localSocket;
      const cpuP = anchors.cpus[srcSocket];
      const swP = anchors.pcieSw[Math.floor(idx / 2)];

      const pts = isCross
        ? [
            cpuP,
            new THREE.Vector3(0, 1.05, -2.55), // Forced across UPI/HCCS bridge!
            new THREE.Vector3(swP.x, 0.92, swP.z),
            new THREE.Vector3(gp.x, 0.62, gp.z)
          ]
        : [
            cpuP,
            new THREE.Vector3((cpuP.x + swP.x) * 0.5, 0.98, -1.55),
            new THREE.Vector3(swP.x, 0.78, swP.z),
            new THREE.Vector3(gp.x, 0.62, gp.z)
          ];

      addGlowRoute(ctx, pts, {
        radius: isCross ? 0.044 : 0.036,
        color: isCross ? 0xf43f5e : 0x38bdf8,
        opacity: 0.9,
        emissiveIntensity: isCross ? 0.92 : 0.65,
        packetCount: isCross ? 3 : 2,
        packetColor: isCross ? 0xfecdd3 : 0xbae6fd,
        packetRadius: 0.06,
        speed: isCross ? 0.28 : 0.58,
        phaseOffset: idx * 0.13,
        nodeId: 'numa_bridge',
        explodeY: 0.35
      });
    });

    // 2. FLOATING 3D STREAM QUEUE OVERLAP VISUALIZER (above PCIe Switch row, y = 2.45)
    const queueGrp = new THREE.Group();
    queueGrp.position.set(0.45, 2.45, -0.62);
    const frame = createBeveledBox(6.8, 0.88, 0.12, 0.05, 0.01, new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.4,
      transparent: true,
      opacity: 0.78
    }));
    queueGrp.add(frame);

    // Top row: Compute GEMM kernels (emerald); Bottom row: Comm AllReduce / Async Dispatch (cyan)
    const blockCount = 5;
    for (let i = 0; i < blockCount; i++) {
      const bx = -2.55 + i * 1.24;
      const compMesh = createBeveledBox(0.95, 0.24, 0.18, 0.02, 0.005, new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.65
      }));
      // When serialized (maxConn='8'), stall gaps push blocks out of overlap!
      const stallShift = isOptQueue ? 0 : (i % 2 === 1 ? 0.22 : -0.1);
      compMesh.position.set(bx + stallShift * 0.3, 0.21, 0.06);
      queueGrp.add(compMesh);

      const commColor = isOptQueue ? 0x00f5d4 : 0xf43f5e;
      const commMesh = createBeveledBox(isOptQueue ? 0.92 : 0.48, 0.24, 0.18, 0.02, 0.005, new THREE.MeshStandardMaterial({
        color: commColor,
        emissive: commColor,
        emissiveIntensity: isOptQueue ? 0.7 : 0.95
      }));
      commMesh.position.set(bx + (isOptQueue ? 0.12 : 0.45), -0.19, 0.06);
      queueGrp.add(commMesh);
      if (!isOptQueue) registerPulseMesh(ctx, commMesh, 0.7, 0.45, 5.0);
    }
    ctx.rootGroup.add(queueGrp);
    ctx.registerPickable(queueGrp, 'stream_queue');
    registerExplodable(ctx, queueGrp, [0, 0.65, 0]);
    ctx.addLabel(
      [0.45, 3.12, -0.62],
      vendor === 'ascend'
        ? isOptQueue
          ? '🟢 TASK_QUEUE_ENABLE=2 · 二级异步下发零气泡 (禁配 ACLGraph!)'
          : '⚠️ TASK_QUEUE_ENABLE=0 · 同步下发气泡停顿'
        : isOptQueue
        ? '🟢 CUDA_DEVICE_MAX_CONNECTIONS=1 · 计算/通信完美重叠'
        : '⚠️ 默认 8 队列 · 哈希碰撞假依赖阻塞通信重叠',
      isOptQueue ? '#00f5d4' : '#f43f5e'
    );

    // 3. FLOATING 3D HBM VIRTUAL MEMORY ALLOCATOR BAR (above front GPU row, y = 1.75)
    const allocGrp = new THREE.Group();
    allocGrp.position.set(0.45, 1.72, 2.34);
    const barBg = createBeveledBox(7.8, 0.56, 0.28, 0.04, 0.01, new THREE.MeshStandardMaterial({
      color: 0x0b1324,
      transparent: true,
      opacity: 0.82
    }));
    allocGrp.add(barBg);

    const segCount = 14;
    for (let s = 0; s < segCount; s++) {
      const sx = -3.45 + s * 0.53;
      const isFragGap = !isExpAlloc && (s === 2 || s === 5 || s === 8 || s === 11);
      const segColor = isFragGap ? 0xf43f5e : isExpAlloc ? (s < 11 ? 0xa855f7 : 0x10b981) : 0x6366f1;
      const seg = createBeveledBox(isFragGap ? 0.36 : 0.46, 0.36, 0.34, 0.02, 0.005, new THREE.MeshStandardMaterial({
        color: segColor,
        emissive: segColor,
        emissiveIntensity: isFragGap ? 1.15 : 0.55,
        transparent: isFragGap,
        opacity: isFragGap ? 0.75 : 0.95
      }));
      seg.position.set(sx, 0, 0.04);
      allocGrp.add(seg);
      if (isFragGap) registerPulseMesh(ctx, seg, 0.85, 0.55, 5.5);
    }
    ctx.rootGroup.add(allocGrp);
    ctx.registerPickable(allocGrp, 'hbm_alloc');
    registerExplodable(ctx, allocGrp, [0, 0.85, 0]);
    ctx.addLabel(
      [0.45, 2.26, 2.34],
      isExpAlloc
        ? `🟢 ${vendor === 'ascend' ? 'PYTORCH_NPU_ALLOC_CONF' : 'PYTORCH_CUDA_ALLOC_CONF'}=expandable_segments:True (零碎片)`
        : '🚨 默认固定块分配器 · 红色碎片空洞诱发假性 OOM!',
      isExpAlloc ? '#a855f7' : '#f43f5e'
    );

    ctx.setTelemetry(
      `${vSpec.short} · NUMA=${numaBind} · QUEUE=${maxConn} · ALLOC=${allocMode}`
    );
  },
  update(ctx, t) {
    updateCommonAnimations(ctx, t);
  },
  getInspector(params, selectedId) {
    const { vendor, numaBind, maxConn, allocMode } = params;
    const vSpec = VENDOR_SPEC[vendor];
    const isCross = numaBind === 'cross_numa';
    const isOptQueue = maxConn === '1';
    const isExpAlloc = allocMode === 'expandable';

    const exportLines =
      vendor === 'ascend'
        ? [
            `export CPU_AFFINITY_CONF=${isCross ? '0  # ⚠️ 未绑核，易跨 NUMA 漂移' : '1'}`,
            'export OMP_NUM_THREADS=8',
            `export TASK_QUEUE_ENABLE=${isOptQueue ? '2  # 注意：与 ACLGraph 静态图捕获互斥！' : '0'}`,
            isExpAlloc
              ? 'export PYTORCH_NPU_ALLOC_CONF=expandable_segments:True'
              : '# 默认缓存分配器（变长序列易碎片 OOM）'
          ]
        : [
            'export OMP_NUM_THREADS=8',
            `export CUDA_DEVICE_MAX_CONNECTIONS=${maxConn}`,
            isExpAlloc
              ? 'export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True'
              : '# 默认固定块缓存分配器（高碎片风险）',
            isCross
              ? '# ⚠️ 错绑示例：Socket 1 进程访问 Socket 0 的 GPU 0-3!'
              : '# 正确亲和：GPU 0-3 绑定 NUMA 0，GPU 4-7 绑定 NUMA 1:',
            isCross
              ? 'numactl --cpunodebind=1 --membind=1 python train.py'
              : 'numactl --cpunodebind=0 --membind=0 python train.py'
          ];

    const nodeMeta = {
      numa_bridge: {
        title: `双路 CPU NUMA 亲和性与 ${vSpec.bridgeName} 跨桥`,
        eli5: isCross
          ? `🚨 跨 Socket 错绑！CPU0 正在硬喂对面的卡 4–7、CPU1 喂卡 0–3，所有 H2D 数据与控制指令被迫横穿 ${vSpec.bridgeName} 桥，PCIe 吞吐暴跌且抖动严重！`
          : `🟢 本地 NUMA 亲和完美对齐：Socket 0 专喂左侧卡 0–3，Socket 1 专喂右侧卡 4–7，${vSpec.bridgeName} 跨桥零拥塞！`
      },
      stream_queue: {
        title: vendor === 'ascend' ? '昇腾 TASK_QUEUE_ENABLE 异步下发队列' : 'CUDA_DEVICE_MAX_CONNECTIONS 硬件队列与重叠',
        eli5:
          vendor === 'ascend'
            ? isOptQueue
              ? 'TASK_QUEUE_ENABLE=2 开启二级异步下发流水线，消除 Host Python 调度与 NPU 执行间的气泡；⚠️ 铁律：TASK_QUEUE_ENABLE=2 不能与 ACLGraph 静态图捕获共存！'
              : 'TASK_QUEUE_ENABLE=0 下发深度受限，小算子密集场景 NPU 频繁等待 Host 喂料出现气泡。'
            : isOptQueue
            ? 'CUDA_DEVICE_MAX_CONNECTIONS=1 强制单硬件连接保序，反直觉地消除了多队列哈希碰撞造成的 Compute-Comm 假依赖，让 Megatron-LM TP 通信与计算完美重叠！'
            : '默认 8 硬件队列在多 Stream 并发下易因哈希映射到同一硬件队列触发假依赖，破坏通信隐藏。'
      },
      hbm_alloc: {
        title: '3D HBM 虚拟内存分配器 (expandable_segments)',
        eli5: isExpAlloc
          ? '开启 expandable_segments:True 后，PyTorch 利用底层 VMM 虚拟地址连续拼接零散物理显存页，彻底消灭红色碎片空洞！'
          : '默认固定块分配器在变长上下文/动态 Batch 下会留下大量不可合并的红色空洞，哪怕还剩 25% 空闲显存照样炸出 CUDA/NPU OOM！'
      },
      ddr5_numa: {
        title: '本地 DDR5 NUMA 内存与 OMP_NUM_THREADS 控核',
        eli5: '每个训练/推理 Rank 必须限制 OMP_NUM_THREADS（通常 4~8），防止 8 个进程各自拉起上百个 OpenMP 线程互相抢占 CPU 核造成上下文切换风暴！'
      }
    };
    const pick = nodeMeta[selectedId] || nodeMeta.numa_bridge;

    return {
      badges: ['模式 ④ · Host/NUMA/显存', vSpec.short, isCross ? '⚠️ 跨 NUMA 拥塞' : '✅ 本地亲和'],
      title: pick.title,
      subtitle: `NUMA=${numaBind} · 队列=${maxConn} · 分配器=${allocMode}`,
      eli5: pick.eli5,
      kpis: [
        { k: 'NUMA 跨桥惩罚', v: isCross ? '+45~70% 延迟' : '0 跨桥开销', s: isCross ? `${vSpec.bridgeName} 饱和` : '本地 PCIe Root 直达', color: isCross ? '#f43f5e' : '#10b981' },
        { k: '队列并发重叠', v: isOptQueue ? '最佳重叠' : '存在气泡/串行', s: vendor === 'ascend' ? `TASK_QUEUE_ENABLE=${isOptQueue ? 2 : 0}` : `MAX_CONNECTIONS=${maxConn}`, color: isOptQueue ? '#00f5d4' : '#f59e0b' },
        { k: '显存碎片损耗', v: isExpAlloc ? '< 2% (VMM 连续)' : '15~28% 碎片空洞', s: isExpAlloc ? 'expandable_segments:True' : '易触发假性 OOM', color: isExpAlloc ? '#a855f7' : '#f43f5e' },
        { k: 'OpenMP 线程数', v: 'OMP_NUM_THREADS=8', s: '防止多进程核争抢', color: '#38bdf8' }
      ],
      formula: renderExportBlock('实时生成 · CPU NUMA / 队列 / 显存分配 Bash 片段', exportLines),
      deepPoints: [
        vendor === 'ascend'
          ? '⚠️ 昇腾重要避坑：`TASK_QUEUE_ENABLE=2`（二级异步任务下发）**不可与 ACLGraph 静态图捕获共存**！在 vLLM-Ascend / MindIE 开启 ACLGraph 时必须关闭 `TASK_QUEUE_ENABLE=2`（改回 `0` 或 `1`）。'
          : 'Megatron-LM 官方强制要求 `CUDA_DEVICE_MAX_CONNECTIONS=1` 才能稳定复现异步 TP/SP AllGather 与 ReduceScatter 通信重叠；但纯多流小算子场景可评估回退默认 `8`。',
        '`PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True`（昇腾对应 `PYTORCH_NPU_ALLOC_CONF=expandable_segments:True`）在长序列 Prefill/Decode 混合负载中可节省 10~20 GB 可用显存。'
      ]
    };
  }
};

// ============================================================================
// MODE 5: ⑤ 存储 NVMe · GDS · KV 卸载 (storage_gds_kv)
// ============================================================================

const MODE_STORAGE_GDS_KV = {
  id: 'storage_gds_kv',
  label: '⑤ 存储 NVMe · GDS · KV 卸载',
  camera: [-7.2, 8.6, 10.6],
  target: [-1.4, 0.8, 0.6],
  controls: [
    {
      key: 'storagePath',
      label: '存储/KV 数据搬运路径 (实时改道!)',
      type: 'select',
      options: [
        { value: 'gds', label: 'GPUDirect Storage 零拷贝' },
        { value: 'posix_double', label: '传统 POSIX 经 PageCache 两次拷贝' },
        { value: 'cpu_pinned', label: 'L2 Pinned DRAM 卸载' }
      ]
    },
    {
      key: 'kvStack',
      label: 'KV Cache / 权重加载栈',
      type: 'select',
      options: [
        { value: 'lmcache_gds', label: 'LMCache + cuFile GDS' },
        { value: 'nixl_dynamo', label: 'NVIDIA Dynamo NIXL' },
        { value: 'safetensors', label: 'Safetensors Fast GPU 加载' }
      ]
    }
  ],
  nodes: [
    { id: 'nvme_bay', name: '8× PCIe Gen5 NVMe SSD 阵列', short: '112 GB/s 顺序读 · L3 KV & 权重源', color: '#f59e0b', camera: [-8.6, 5.8, 4.8], target: [-4.4, 0.6, 1.4] },
    { id: 'gds_dma', name: 'cuFile / GDS 零拷贝 DMA 引擎', short: 'NVMe → PCIe Switch → GPU HBM 直通', color: '#10b981', camera: [-5.8, 7.6, 8.2], target: [-1.8, 0.8, 1.0] },
    { id: 'host_pagecache', name: 'Host OS PageCache / L2 Pinned DRAM', short: 'POSIX 两次拷贝瓶颈 vs L2 异步缓存', color: '#38bdf8', camera: [-2.4, 8.2, 5.4], target: [-1.2, 1.1, -2.2] },
    { id: 'gpu_kv_hbm', name: 'GPU HBM KV Cache & 权重目标', short: 'L1 HBM 显存接收端（零拷贝落地）', color: '#a855f7', camera: [-1.5, 6.2, 9.2], target: [0.0, 0.8, 1.8] }
  ],
  build(ctx) {
    const { storagePath, kvStack } = ctx.params;
    const isGds = storagePath === 'gds';
    const isPosix = storagePath === 'posix_double';
    const isPinned = storagePath === 'cpu_pinned';

    const { anchors } = buildServerCutaway(ctx, {
      vendor: 'nvidia',
      upiHot: isPosix,
      dimMask: {
        p2p: true,
        rdma: kvStack !== 'nixl_dynamo',
        host: isGds,
        pcie: false,
        storage: isPinned,
        chip: false,
        oob: true
      },
      nodeMap: {
        nvme: 'nvme_bay',
        pcieSw: 'gds_dma',
        cpu: 'host_pagecache',
        ddr: 'host_pagecache',
        gpu: 'gpu_kv_hbm'
      }
    });

    if (isGds) {
      // EMERALD DIRECT PCIe DMA: NVMe SSD -> PCIe Switch -> GPU HBM (0 Host CPU Copy!)
      [0, 2, 4, 6].forEach((ni, idx) => {
        const nvmeP = anchors.nvmes[ni];
        const swP = anchors.pcieSw[idx < 2 ? 0 : 1];
        const gpuA = anchors.gpus[idx * 2];
        const gpuB = anchors.gpus[idx * 2 + 1];
        [gpuA, gpuB].forEach((gp, k) => {
          addGlowRoute(
            ctx,
            [
              nvmeP,
              new THREE.Vector3(-3.95, 1.1, nvmeP.z),
              new THREE.Vector3(swP.x, 0.92, swP.z),
              new THREE.Vector3(gp.x, 0.72, gp.z)
            ],
            {
              radius: 0.044,
              color: 0x10b981,
              opacity: 0.94,
              emissiveIntensity: 0.88,
              packetCount: 3,
              packetColor: 0xd1fae5,
              packetRadius: 0.064,
              speed: 0.68,
              phaseOffset: (idx * 0.2 + k * 0.5) % 1,
              nodeId: 'gds_dma',
              explodeY: 0.55
            }
          );
        });
      });
      ctx.addLabel(
        [-2.4, 2.05, 0.85],
        '⚡ GPUDirect Storage (cuFile DMA) · NVMe → GPU HBM 零 CPU 拷贝!',
        '#10b981'
      );
    } else if (isPosix) {
      // SLOW AMBER/RED ZIG-ZAG DETOUR: NVMe -> Host PageCache (Copy 1) -> User/Pinned Buffer (Copy 2) -> GPU HBM
      const pcBox = createBeveledBox(4.4, 0.44, 1.05, 0.08, 0.015, new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.82
      }));
      pcBox.position.set(-1.2, 1.85, -2.55);
      ctx.rootGroup.add(pcBox);
      ctx.registerPickable(pcBox, 'host_pagecache');
      registerPulseMesh(ctx, pcBox, 0.8, 0.45, 5.2);

      [0, 2, 4, 6].forEach((ni, idx) => {
        const nvmeP = anchors.nvmes[ni];
        const gp = anchors.gpus[idx];
        addGlowRoute(
          ctx,
          [
            nvmeP,
            new THREE.Vector3(-4.2, 1.45, -1.2),
            new THREE.Vector3(-2.4, 1.88, -2.55), // Copy 1: PageCache
            new THREE.Vector3(0.0, 1.88, -2.55),  // Copy 2: User -> Pinned DRAM
            new THREE.Vector3(gp.x, 1.35, -0.4),
            new THREE.Vector3(gp.x, 0.65, gp.z)
          ],
          {
            radius: 0.04,
            color: 0xf59e0b,
            opacity: 0.9,
            emissiveIntensity: 0.82,
            packetCount: 3,
            packetColor: 0xfef3c7,
            packetRadius: 0.064,
            speed: 0.26,
            phaseOffset: idx * 0.22,
            nodeId: 'host_pagecache',
            explodeY: 0.55
          }
        );
      });
      ctx.addLabel(
        [-1.2, 2.58, -2.55],
        '⚠️ 传统 POSIX 路径: PageCache → User → Pinned DRAM (2× 拷贝浪费带宽!)',
        '#f59e0b'
      );
    } else if (isPinned) {
      // FAST CYAN BIDIRECTIONAL HIGHWAY: L2 Host Pinned DRAM <-> PCIe Gen5 <-> GPU HBM!
      const l2Slab = createBeveledBox(6.8, 0.36, 1.0, 0.08, 0.015, new THREE.MeshStandardMaterial({
        color: 0x00f5d4,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.82
      }));
      l2Slab.position.set(0, 1.72, -2.55);
      ctx.rootGroup.add(l2Slab);
      ctx.registerPickable(l2Slab, 'host_pagecache');
      registerPulseMesh(ctx, l2Slab, 0.7, 0.35, 3.8);

      anchors.gpus.forEach((gp, idx) => {
        const cpuP = anchors.cpus[idx < 4 ? 0 : 1];
        const swP = anchors.pcieSw[Math.floor(idx / 2)];
        addGlowRoute(
          ctx,
          [
            new THREE.Vector3(cpuP.x, 1.72, -2.55),
            new THREE.Vector3(swP.x, 1.15, swP.z),
            new THREE.Vector3(gp.x, 0.65, gp.z)
          ],
          {
            radius: 0.042,
            color: 0x00f5d4,
            opacity: 0.92,
            emissiveIntensity: 0.82,
            packetCount: 2,
            packetColor: 0xe0f2fe,
            packetRadius: 0.062,
            speed: 0.62,
            bidirectional: true,
            phaseOffset: idx * 0.13,
            nodeId: 'host_pagecache',
            explodeY: 0.5
          }
        );
      });
      ctx.addLabel(
        [0, 2.38, -2.55],
        '⚡ L2 Host Pinned DRAM ↔ GPU HBM 双向 PCIe Gen5 DMA (64 GB/s/卡)',
        '#00f5d4'
      );
    }

    ctx.setTelemetry(`存储/KV 路径=${storagePath.toUpperCase()} · 软件栈=${kvStack.toUpperCase()}`);
  },
  update(ctx, t) {
    updateCommonAnimations(ctx, t);
  },
  getInspector(params, selectedId) {
    const { storagePath, kvStack } = params;

    const stackExport = {
      lmcache_gds: [
        'export CUFILE_ENV_PATH_JSON=/etc/cufile.json',
        'export LMCACHE_CUFILE_BUFFER_SIZE=4096',
        `export LMCACHE_LOCAL_CPU=${storagePath === 'cpu_pinned' ? 'True' : 'True'}`,
        'export LMCACHE_MAX_LOCAL_CPU_SIZE=64'
      ],
      nixl_dynamo: [
        'export CUFILE_ENV_PATH_JSON=/etc/cufile.json',
        'export UCX_TLS=rc_x,cuda_copy,cuda_ipc,gdr_copy',
        'export NCCL_NET_GDR_LEVEL=PIX',
        'export LMCACHE_CUFILE_BUFFER_SIZE=4096'
      ],
      safetensors: [
        'export SAFETENSORS_FAST_GPU=1',
        'export CUFILE_ENV_PATH_JSON=/etc/cufile.json',
        'export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True'
      ]
    }[kvStack];

    const pathPerf = {
      gds: { bw: '最高 ~100 GB/s', copies: '0 次 CPU 拷贝', cpu: '< 5%', col: '#10b981' },
      posix_double: { bw: '~25–40 GB/s (受限于 DRAM/CPU)', copies: '2 次冗余内存拷贝', cpu: '60~90%', col: '#f59e0b' },
      cpu_pinned: { bw: '~55 GB/s / 卡 (PCIe Gen5)', copies: '1 次异步 Pinned DMA', cpu: '< 8%', col: '#00f5d4' }
    }[storagePath];

    const nodeMeta = {
      nvme_bay: {
        title: '8× PCIe Gen5 NVMe SSD 热插拔阵列 (L3 KV / 权重盘)',
        eli5: '8 块 Gen5 NVMe 盘聚合顺序读突破 100 GB/s，是超大规模模型权重冷启与 TB 级冷 KV Cache 持久化的底座。'
      },
      gds_dma: {
        title: 'GPUDirect Storage (cuFile) 零拷贝 DMA 引擎',
        eli5:
          storagePath === 'gds'
            ? '🟢 cuFile 直接下发 PCIe P2P DMA，NVMe 块数据不进操作系统 PageCache、不走 CPU 缓存，直灌 GPU HBM 显存！'
            : '切换至「GPUDirect Storage 零拷贝」即可看到 NVMe 直通 PCIe Switch 灌入 GPU HBM 的绿色直通高速通道！'
      },
      host_pagecache: {
        title: storagePath === 'cpu_pinned' ? 'L2 Host Pinned DRAM KV 卸载层' : 'Host OS PageCache（传统 POSIX 两次拷贝瓶颈）',
        eli5:
          storagePath === 'posix_double'
            ? '⚠️ 传统 read() 先把数据从 NVMe 拷到内核 PageCache，再拷到用户态缓冲区，再经 Pinned Memory 传给 GPU——白白浪费双倍 DRAM 与 PCIe 带宽！'
            : storagePath === 'cpu_pinned'
            ? '⚡ LMCache 把刚淘汰的温 KV Cache 异步卸载到锁页 Pinned DRAM（L2 层），下次多轮对话命中时直接以 55 GB/s PCIe Gen5 线速预取回显存！'
            : '当前已启用 GDS 零拷贝，Host OS PageCache 已被彻底旁路，CPU 得以专心处理 Tokenization 与调度。'
      },
      gpu_kv_hbm: {
        title: `GPU HBM 接收端（${kvStack === 'safetensors' ? '权重快载' : 'L1 KV Cache 显存池'}）`,
        eli5:
          kvStack === 'safetensors'
            ? '设置 SAFETENSORS_FAST_GPU=1 配合 GDS，让百 GB 级大模型权重文件直接落地 GPU HBM，缩短弹性扩缩容冷启时间！'
            : 'L1 HBM 存放活跃序列 KV Cache，L2 Pinned DRAM 与 L3 GDS NVMe 构成无缝三级 KV 内存金字塔。'
      }
    };
    const pick = nodeMeta[selectedId] || nodeMeta.gds_dma;

    return {
      badges: ['模式 ⑤ · 存储与 KV 卸载', storagePath.toUpperCase(), kvStack.toUpperCase()],
      title: pick.title,
      subtitle: `有效读吞吐：${pathPerf.bw} · 数据拷贝：${pathPerf.copies}`,
      eli5: pick.eli5,
      kpis: [
        { k: '有效数据搬运带宽', v: pathPerf.bw, s: '8× Gen5 NVMe / PCIe 5.0', color: pathPerf.col },
        { k: '主机侧内存拷贝次数', v: pathPerf.copies, s: storagePath === 'gds' ? '完全绕过 PageCache' : '含主机内存驻留', color: pathPerf.col },
        { k: 'Host CPU 负载', v: pathPerf.cpu, s: '避免拖慢推理调度循环', color: storagePath === 'posix_double' ? '#f43f5e' : '#38bdf8' },
        { k: 'cuFile 缓冲池大小', v: '4096 MB', s: 'LMCACHE_CUFILE_BUFFER_SIZE', color: '#a855f7' }
      ],
      formula: renderExportBlock('实时生成 · GDS / LMCache / Safetensors Bash 片段', stackExport),
      deepPoints: [
        '`CUFILE_ENV_PATH_JSON=/etc/cufile.json` 控制 GDS 行为，部署前务必用 `gdscheck -p` 校验 `nvidia-fs` 内核驱动与文件系统（XFS/ext4/WEKA/Lustre/3FS）均处于 Direct-IO 兼容状态。',
        '`LMCACHE_LOCAL_CPU=True` 与 `LMCACHE_MAX_LOCAL_CPU_SIZE=64`（单位 GB）决定单节点 L2 锁页内存容量，切勿超过物理 NUMA 内存余量以防触发 Linux OOM Killer！',
        'NVIDIA Dynamo 的 NIXL 传输库统一抽象了 UCX（跨节点 RDMA）与 GDS（本地/共享 NVMe），实现 PD 分离与跨级 KV 池化零拷贝。'
      ]
    };
  }
};

// ============================================================================
// MODE 6: ⑥ 4 套生产级一键配方 (env_presets)
// ============================================================================

const RECIPES = {
  train_b200: {
    id: 'train_b200',
    name: '配方 1 · NVIDIA 8×B200 万卡满血预训练',
    vendor: 'nvidia',
    color: '#10b981',
    hex: 0x10b981,
    secondaryHex: 0x00f5d4,
    summary: '全开 NVLink 5 NVLS SHARP + GPUDirect RDMA (PIX + PCI Relaxed Ordering + 4 QPs) + Megatron 单队列通信重叠 + 可扩展虚拟显存防碎片。',
    kpis: [
      { k: '机内互联', v: 'NVLS SHARP', s: '1,800 GB/s bi', color: '#10b981' },
      { k: '跨机网络', v: 'GDR PIX + 4 QPs', s: 'IB PCI RO=1', color: '#00f5d4' },
      { k: '算子通信重叠', v: 'MAX_CONN=1', s: 'Megatron 黄金值', color: '#38bdf8' },
      { k: '显存抗碎片', v: 'expandable_segments', s: '大 Context 零碎片', color: '#a855f7' }
    ],
    script: [
      '# === 配方 1: NVIDIA 8xB200 大规模预训练满血配置 ===',
      'export CUDA_VISIBLE_DEVICES=0,1,2,3,4,5,6,7',
      'export CUDA_DEVICE_ORDER=PCI_BUS_ID                  # 锁定 PCIe 物理槽位顺序',
      'export CUDA_DEVICE_MAX_CONNECTIONS=1                 # 强制单硬件队列，保障 Megatron TP 通信与计算完美重叠',
      'export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True  # 虚拟内存段动态扩缩，消除显存碎片 OOM',
      'export OMP_NUM_THREADS=8                             # 限制每 Rank OpenMP 线程数防止 CPU 争抢',
      '',
      '# --- 机内 NVLink 5 / NVSwitch SHARP ---',
      'export NCCL_P2P_DISABLE=0                            # 严禁退化至 Host SHM',
      'export NCCL_P2P_LEVEL=NVL                            # 优先使用 NVLink 5 通道',
      'export NCCL_NVLS_ENABLE=1                            # 启用 NVSwitch SHARP 在网硬件规约',
      'export NCCL_ALGO=NVLS                                # 机内 AllReduce 优先走 NVLS 多播',
      'export NCCL_PROTO=Simple                             # 大张量满带宽 100% 载荷协议',
      'export NCCL_CUMEM_ENABLE=1                           # 启用 CUDA VMM 支持多播缓冲',
      '',
      '# --- 跨机 InfiniBand / RoCE GPUDirect RDMA ---',
      'export NCCL_IB_DISABLE=0                             # 确保走 RDMA，绝不退化 TCP',
      'export NCCL_NET_GDR_LEVEL=PIX                        # 同 PCIe Switch 零拷贝直通网卡',
      'export NCCL_IB_PCI_RELAXED_ORDERING=1                # 放宽 PCIe 写保序释放满带宽',
      'export NCCL_IB_QPS_PER_CONNECTION=4                  # 多 QP 打散 Fat-Tree ECMP 路径',
      'export TORCH_NCCL_ASYNC_ERROR_HANDLING=1             # 异常节点快速失败避免整集群僵死'
    ]
  },
  serve_dynamo: {
    id: 'serve_dynamo',
    name: '配方 2 · NVIDIA Dynamo + vLLM + LMCache 推理工厂',
    vendor: 'nvidia',
    color: '#00f5d4',
    hex: 0x00f5d4,
    secondaryHex: 0xf59e0b,
    summary: '面向 PD 分离与超长上下文多轮对话推理：启用 IBGDA + UCX 零拷贝 KV 传输、L2 Pinned DRAM + L3 cuFile GDS KV 卸载与 Safetensors 快速权重加载。',
    kpis: [
      { k: 'PD 分离 KV 传输', v: 'IBGDA + UCX', s: '零 CPU 核内直发', color: '#00f5d4' },
      { k: 'L2/L3 KV 卸载', v: 'LMCache + GDS', s: '64GB DRAM + cuFile', color: '#f59e0b' },
      { k: '权重冷启加速', v: 'FAST_GPU=1', s: 'Safetensors 直通 HBM', color: '#10b981' },
      { k: '显存抗碎片', v: 'expandable_segments', s: '应对变长并发请求', color: '#a855f7' }
    ],
    script: [
      '# === 配方 2: NVIDIA Dynamo + vLLM + LMCache 生产推理配置 ===',
      'export CUDA_VISIBLE_DEVICES=0,1,2,3,4,5,6,7',
      'export CUDA_DEVICE_ORDER=PCI_BUS_ID                  # 拓扑对齐，保障每张卡就近绑定本地 NIC/NVMe',
      'export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True  # 动态 Batch 与长上下文防碎片',
      'export OMP_NUM_THREADS=4                             # 推理服务保留充足 CPU 核给异步 Tokenization',
      '',
      '# --- 机内低延迟 TP & 跨机 PD 分离 KV 直传 ---',
      'export NCCL_P2P_DISABLE=0',
      'export NCCL_NVLS_ENABLE=1',
      'export NCCL_CUMEM_ENABLE=1',
      'export NCCL_NET_GDR_LEVEL=PIX                        # 同 Switch GPUDirect RDMA',
      'export NCCL_IB_PCI_RELAXED_ORDERING=1',
      'export NVSHMEM_IB_ENABLE_IBGDA=1                     # MoE DeepEP / 极速 KV 核内直敲 NIC 门铃',
      'export UCX_TLS=rc_x,cuda_copy,cuda_ipc,gdr_copy      # NIXL / UCX 零拷贝 KV 搬运协议族',
      '',
      '# --- L2 Pinned DRAM + L3 GPUDirect Storage KV 卸载 & 快载 ---',
      'export CUFILE_ENV_PATH_JSON=/etc/cufile.json         # 开启 cuFile GDS 零拷贝直读 NVMe',
      'export LMCACHE_CUFILE_BUFFER_SIZE=4096               # 4 GB GDS 缓冲池',
      'export LMCACHE_LOCAL_CPU=True                        # 启用 L2 Host Pinned DRAM 温 KV 层',
      'export LMCACHE_MAX_LOCAL_CPU_SIZE=64                 # L2 锁页内存上限 64 GB',
      'export SAFETENSORS_FAST_GPU=1                        # 权重直通显存缩短弹性扩容冷启'
    ]
  },
  ascend_cann: {
    id: 'ascend_cann',
    name: '配方 3 · 华为昇腾 8×950DT CANN / HCCL 生产调优',
    vendor: 'ascend',
    color: '#ef4444',
    hex: 0xef4444,
    secondaryHex: 0xf59e0b,
    summary: '全链路对齐昇腾 UB 2.0 FullMesh 机内互联、RoCE v2 无损流控队列（TC=132 / SL）、CPU 亲和绑核、异步下发与 NPU 可扩展显存。',
    kpis: [
      { k: '机内背板', v: 'UB 2.0 FullMesh', s: 'HCCL_ALGO=level0:fullmesh', color: '#ef4444' },
      { k: '跨机 RoCE v2', v: 'TC=132 / SL=4', s: '对齐交换机 PFC 无损队列', color: '#f59e0b' },
      { k: 'Host 下发', v: 'CPU_AFFINITY=1', s: 'TASK_QUEUE_ENABLE=2', color: '#00f5d4' },
      { k: 'NPU 显存分配', v: 'expandable_segments', s: 'PYTORCH_NPU_ALLOC_CONF', color: '#a855f7' }
    ],
    script: [
      '# === 配方 3: 华为昇腾 8x950DT CANN / HCCL 生产调优配置 ===',
      'export ASCEND_RT_VISIBLE_DEVICES=0,1,2,3,4,5,6,7     # 显式可见 NPU 列表',
      'export CPU_AFFINITY_CONF=1                           # 自动将每个 NPU 进程绑定至本地 Kunpeng NUMA 核',
      'export OMP_NUM_THREADS=8                             # 限制 OpenMP 线程防止核争抢',
      'export TASK_QUEUE_ENABLE=2                           # 二级异步下发消除气泡 (⚠️ 若开启 ACLGraph 捕获请改为 0/1!)',
      'export PYTORCH_NPU_ALLOC_CONF=expandable_segments:True  # 虚拟内存段防 NPU 显存碎片',
      '',
      '# --- 机内 UB 2.0 / HCCS 与跨机 RoCE v2 无损网络 ---',
      'export HCCL_ALGO="level0:fullmesh;level1:ring"       # 机内全互连 + 机间环/树协同',
      'export HCCL_BUFFSIZE=256                             # 集合通信缓冲 256 MB (按显存余量权衡)',
      'export HCCL_INTRA_ROCE_ENABLE=1                      # 允许必要时启用机内 RoCE 辅助面',
      'export HCCL_RDMA_TC=132                              # RoCE v2 Traffic Class (DSCP 33 对齐交换机 PFC)',
      'export HCCL_RDMA_SL=4                                # RoCE Service Level',
      'export HCCL_SOCKET_IFNAME=eth0                       # 控制面建链网卡',
      'export HCCL_IF_IP=<HOST_NODE_IP>                     # 本机管理/建链 IP',
      'export HCCL_CONNECT_TIMEOUT=1800                     # 大规模集群建链超时保护 (秒)',
      'export HCCL_EXEC_TIMEOUT=1800                        # 算子执行超时保护 (秒)'
    ]
  },
  debug_triage: {
    id: 'debug_triage',
    name: '配方 4 · 挂死 / NaN / 通信退化 / OOM 急救排障',
    vendor: 'nvidia',
    color: '#f43f5e',
    hex: 0xf43f5e,
    secondaryHex: 0xfbbf24,
    summary: '⚠️ 仅用于故障复现与排障（切勿带入生产！）：开启同步发射精确捕捉出错算子行号、打开 NCCL 全量拓扑/网络诊断日志与超时现场自动转储。',
    kpis: [
      { k: '算子越界定位', v: 'LAUNCH_BLOCKING=1', s: '配合 TORCH_USE_CUDA_DSA=1', color: '#f43f5e' },
      { k: '集合通信诊断', v: 'NCCL_DEBUG=INFO', s: 'INIT,NET,P2P,ENV 四子系统', color: '#f59e0b' },
      { k: '挂死现场转储', v: 'DUMP_ON_TIMEOUT=1', s: '自动保存 Flight Recorder', color: '#00f5d4' },
      { k: '生产警告', v: '用完务必关闭!', s: '同步发射吞吐下降 3~10×', color: '#ef4444' }
    ],
    script: [
      '# === 配方 4: 挂死 / NaN / 通信退化 / OOM 急救排障 (⚠️ 仅排障临时使用!) ===',
      '# 1) 精确捕获 Device-Side Assert / 非法访存 / 算子报错真实 Python 栈帧:',
      'export CUDA_LAUNCH_BLOCKING=1                        # 强制同步发射 (生产禁用! 仅复现报错行号)',
      'export TORCH_USE_CUDA_DSA=1                          # 开启设备端断言，打印越界索引',
      '# (若为昇腾环境，改用: export ASCEND_LAUNCH_BLOCKING=1 && export ASCEND_GLOBAL_LOG_LEVEL=1 && export ASCEND_SLOG_PRINT_TO_STDOUT=1)',
      '',
      '# 2) 抓出 P2P 失效、GDR 回退或退化为 Socket TCP 的铁证:',
      'export NCCL_DEBUG=INFO                               # 打印完整拓扑、算法与协议选择日志',
      'export NCCL_DEBUG_SUBSYS=INIT,NET,P2P,ENV            # 精准聚焦初始化/网卡/P2P/环境变量生效值',
      '',
      '# 3) 集群 Hang 挂死自动抓包与 Flight Recorder 转储:',
      'export TORCH_NCCL_ASYNC_ERROR_HANDLING=1             # Watchdog 检测到超时立刻中止并报错',
      'export TORCH_NCCL_DUMP_ON_TIMEOUT=1                  # 超时瞬间导出各 Rank 未完成的集体通信队列',
      'export TORCH_NCCL_TRACE_BUFFER_SIZE=1048576          # 开启 1M 条 Flight Recorder 通信环形追踪缓冲',
      '',
      '# 4) 排查显存碎片 OOM:',
      'export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True'
    ]
  }
};

const MODE_ENV_PRESETS = {
  id: 'env_presets',
  label: '⑥ 4 套生产级一键配方',
  camera: [0.8, 10.2, 12.6],
  target: [0.2, 0.7, 0.3],
  controls: [
    {
      key: 'recipe',
      label: '选择生产场景一键配方',
      type: 'select',
      options: [
        { value: 'train_b200', label: '8×B200 满血训练' },
        { value: 'serve_dynamo', label: 'Dynamo+vLLM+LMCache 推理' },
        { value: 'ascend_cann', label: '昇腾 CANN/HCCL 调优' },
        { value: 'debug_triage', label: '挂死/NaN/OOM 急救排障' }
      ]
    }
  ],
  nodes: [
    { id: 'recipe_p2p', name: '生效面 ①：机内卡间互联', short: 'NVLS SHARP / UB 2.0 FullMesh', color: '#10b981', camera: [0.5, 6.8, 7.6], target: [0.4, 0.5, 1.5] },
    { id: 'recipe_rdma', name: '生效面 ②：跨机 RDMA / IBGDA', short: 'GDR PIX / RoCE TC=132 / UCX', color: '#00f5d4', camera: [0.6, 6.0, 9.6], target: [0.4, 0.5, 3.2] },
    { id: 'recipe_host', name: '生效面 ③：NUMA · 队列 · 显存', short: 'MAX_CONN=1 / TASK_QUEUE / VMM', color: '#38bdf8', camera: [0.2, 7.5, 5.2], target: [0.0, 0.6, -2.0] },
    { id: 'recipe_storage', name: '生效面 ④：KV GDS / 排障探针', short: 'cuFile / LMCache / Flight Recorder', color: '#f59e0b', camera: [-7.5, 6.8, 6.2], target: [-2.6, 0.6, 1.2] }
  ],
  build(ctx) {
    const r = RECIPES[ctx.params.recipe] || RECIPES.train_b200;
    const isTrain = r.id === 'train_b200';
    const isServe = r.id === 'serve_dynamo';
    const isAscend = r.id === 'ascend_cann';
    const isDebug = r.id === 'debug_triage';

    const { anchors } = buildServerCutaway(ctx, {
      vendor: r.vendor,
      sharpGlow: isTrain || isAscend || isServe,
      upiHot: isDebug,
      highlightChip: true,
      dimMask: {
        p2p: false,
        rdma: false,
        host: false,
        pcie: false,
        storage: isTrain || isAscend,
        chip: false,
        oob: !isDebug
      },
      nodeMap: {
        nvSwitch: 'recipe_p2p',
        gpu: 'recipe_p2p',
        nic: 'recipe_rdma',
        cpu: 'recipe_host',
        ddr: 'recipe_host',
        upi: 'recipe_host',
        pcieSw: 'recipe_rdma',
        nvme: 'recipe_storage',
        bmc: 'recipe_storage'
      }
    });

    // 1. P2P Backplane Highlight
    anchors.gpus.forEach((gp, i) => {
      addGlowRoute(
        ctx,
        [
          new THREE.Vector3(gp.x, 0.58, gp.z),
          new THREE.Vector3(gp.x, 0.88, (gp.z + 1.48) * 0.5),
          new THREE.Vector3(gp.x, 0.52, 1.48)
        ],
        {
          radius: 0.048,
          color: r.hex,
          opacity: 0.94,
          emissiveIntensity: 0.85,
          packetCount: 2,
          packetColor: 0xffffff,
          packetRadius: 0.068,
          speed: isDebug ? 0.25 : 0.72,
          bidirectional: true,
          phaseOffset: i * 0.125,
          nodeId: 'recipe_p2p',
          explodeY: 0.35
        }
      );
    });

    // 2. RDMA / IBGDA / RoCE Outbound Highlight
    anchors.nics.forEach((nicP, i) => {
      const gp = anchors.gpus[i];
      addGlowRoute(
        ctx,
        [
          new THREE.Vector3(gp.x, 0.58, gp.z),
          new THREE.Vector3((gp.x + nicP.x) * 0.5, 1.15, 3.05),
          nicP,
          new THREE.Vector3(nicP.x, 0.5, 4.85)
        ],
        {
          radius: 0.04,
          color: r.secondaryHex,
          opacity: 0.92,
          emissiveIntensity: 0.82,
          packetCount: 2,
          packetColor: 0xffffff,
          packetRadius: 0.062,
          speed: isDebug ? 0.24 : 0.65,
          bidirectional: true,
          phaseOffset: i * 0.11,
          nodeId: 'recipe_rdma',
          explodeY: 0.55
        }
      );
    });

    // 3. Host NUMA Local Streams
    anchors.pcieSw.forEach((swP, idx) => {
      const cpuP = anchors.cpus[idx < 2 ? 0 : 1];
      addGlowRoute(
        ctx,
        [cpuP, new THREE.Vector3((cpuP.x + swP.x) * 0.5, 1.0, -1.55), swP],
        {
          radius: 0.038,
          color: isDebug ? 0xfbbf24 : 0x38bdf8,
          opacity: 0.88,
          emissiveIntensity: 0.7,
          packetCount: 2,
          packetColor: 0xe0f2fe,
          packetRadius: 0.056,
          speed: isDebug ? 0.22 : 0.5,
          phaseOffset: idx * 0.25,
          nodeId: 'recipe_host',
          explodeY: 0.45
        }
      );
    });

    // 4. Storage GDS (for Serving) or BMC Diagnostic Probes (for Debug Triage)
    if (isServe) {
      [0, 2, 4, 6].forEach((ni, idx) => {
        const nvmeP = anchors.nvmes[ni];
        const gp = anchors.gpus[idx];
        addGlowRoute(
          ctx,
          [nvmeP, new THREE.Vector3(-3.8, 1.15, nvmeP.z), new THREE.Vector3(gp.x, 0.72, gp.z)],
          {
            radius: 0.04,
            color: 0xf59e0b,
            opacity: 0.92,
            emissiveIntensity: 0.85,
            packetCount: 2,
            packetColor: 0xfef3c7,
            packetRadius: 0.06,
            speed: 0.62,
            phaseOffset: idx * 0.22,
            nodeId: 'recipe_storage',
            explodeY: 0.65
          }
        );
      });
    } else if (isDebug) {
      // Diagnostic probe pulses radiating from BMC & Host to all subsystems!
      [anchors.cpus[0], anchors.cpus[1], anchors.nvSwitch, anchors.nics[0]].forEach((tgt, i) => {
        addGlowRoute(
          ctx,
          [anchors.bmc, new THREE.Vector3(-2.5, 1.65, -2.0), tgt],
          {
            radius: 0.036,
            color: 0xf43f5e,
            opacity: 0.92,
            emissiveIntensity: 0.95,
            packetCount: 2,
            packetColor: 0xfef08a,
            packetRadius: 0.064,
            speed: 0.35,
            phaseOffset: i * 0.25,
            nodeId: 'recipe_storage',
            explodeY: 0.6
          }
        );
      });
    }

    ctx.addLabel([0.45, 2.35, 0.5], `🚀 ${r.name}`, r.color);
    ctx.setTelemetry(`生产级配方激活 · ${r.name}`);
  },
  update(ctx, t) {
    updateCommonAnimations(ctx, t);
  },
  getInspector(params, selectedId) {
    const r = RECIPES[params.recipe] || RECIPES.train_b200;

    const focusNotes = {
      recipe_p2p: '当前高亮查看「生效面 ① 机内卡间互联」：右侧完整脚本中的 P2P / NVLS / HCCL_ALGO 变量直接锁死最高机内带宽。',
      recipe_rdma: '当前高亮查看「生效面 ② 跨机 RDMA / IBGDA」：完整脚本中的 GDR / QPS / IBGDA / RoCE TC 变量保障跨机不退化。',
      recipe_host: '当前高亮查看「生效面 ③ NUMA · 队列 · 显存」：完整脚本中的亲和绑核、队列深度与 expandable_segments 同步生效。',
      recipe_storage: '当前高亮查看「生效面 ④ 存储 GDS / 排障探针」：完整脚本中的 cuFile / LMCache / Flight Recorder 负责 I/O 加速或现场取证。'
    };

    return {
      badges: ['模式 ⑥ · 生产级一键配方', r.vendor.toUpperCase(), 'COPY-READY BASH'],
      title: r.name,
      subtitle: focusNotes[selectedId] || focusNotes.recipe_p2p,
      eli5: r.summary,
      kpis: r.kpis,
      formula: renderExportBlock(`完整生产脚本 · ${r.name}`, r.script),
      deepPoints: [
        '点击上方「📋 复制 export」即可一键粘贴到 Slurm `sbatch` 脚本、Kubernetes `env:` 字段或 Docker 启动入口脚本中。',
        '所有变量均为 NVIDIA CUDA/NCCL/NVSHMEM/UCX/cuFile/LMCache/Safetensors 与华为 CANN/HCCL/PyTorch 官方真实生效变量，可直接投入生产验证。',
        r.id === 'debug_triage'
          ? '⚠️ 再次提醒：`CUDA_LAUNCH_BLOCKING=1`、`ASCEND_LAUNCH_BLOCKING=1` 与 `NCCL_DEBUG=INFO` 仅限排障复现期使用，定位完根因后务必清除再恢复大集群压测！'
          : '上线前建议先跑一次 `NCCL_DEBUG=INFO`（或昇腾 `msprof` / `hccl_test`）核验全路径确实走到了 NVLS/UB + GDRDMA，再关闭 INFO 日志正式开跑！'
      ]
    };
  }
};

// ============================================================================
// EXPORT LAB CONFIG & LAUNCH IN BROWSER
// ============================================================================

export const SERVER_DATAPATHS_CONFIG = {
  labId: 'sw_datapaths',
  infraBase: '../infra/',
  accent: '#00f5d4',
  kicker: 'SOFTWARE & HARDWARE CO-DESIGN 3D CONSOLE · LIVE ENV-VAR ROUTING',
  title: '🔌 服务器内部全数据路径与环境变量 3D 操控台',
  initialParams: {
    vendor: 'nvidia',
    pathFilter: 'all',
    p2pMode: 'nvls',
    commProto: 'Simple',
    gdrMode: 'ibgda',
    qpsPerConn: '4',
    numaBind: 'local',
    maxConn: '1',
    allocMode: 'expandable',
    storagePath: 'gds',
    kvStack: 'lmcache_gds',
    recipe: 'train_b200'
  },
  modes: [
    MODE_ALL_PATHS_MAP,
    MODE_INTRA_NODE_P2P,
    MODE_RDMA_GDR_IBGDA,
    MODE_CPU_NUMA_MEM,
    MODE_STORAGE_GDS_KV,
    MODE_ENV_PRESETS
  ]
};

if (typeof document !== 'undefined') {
  createInfraLab(SERVER_DATAPATHS_CONFIG);
}
