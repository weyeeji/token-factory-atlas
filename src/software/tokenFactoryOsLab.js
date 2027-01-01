import * as THREE from 'three';
import { createInfraLab } from '../infra/infraShell.js';
import {
  createBeveledBox,
  createSkivedFinArray,
  createOSFPCageRow,
  createSmoothPipe,
  createTorxScrewCluster,
  createAxialFan
} from '../utils/realisticParts.js';

// ============================================================================
// Software Full-Stack 3D Lab 02: Token Factory Distributed Inference OS
// NVIDIA Dynamo · Mooncake · LMCache · Serving Engines · Heterogeneous PD Pool
//
// Single Source of Truth:
//   - data/software-stack-verified.json (audit_date: 2027-01-01)
//   - data/hardware-new5-verified.json & src/data/unifiedCatalog.js
// ZERO invented specs. GTC 2025 30x composite vs GTC 2026 same-HW 7x kept 100% honest.
// ============================================================================

// Shared Industrial PBR Materials (cached once for 60 FPS WebGL2)
function createLabMaterials() {
  const mat = (opts) => new THREE.MeshStandardMaterial(opts);
  const phys = (opts) => new THREE.MeshPhysicalMaterial(opts);
  return {
    chassisDark: phys({ color: 0x0f172a, roughness: 0.34, metalness: 0.72, clearcoat: 0.25 }),
    chassisSteel: mat({ color: 0x64748b, roughness: 0.28, metalness: 0.86 }),
    brushedDarkMetal: mat({ color: 0x1e293b, roughness: 0.38, metalness: 0.82 }),
    darkPlastic: mat({ color: 0x0b1220, roughness: 0.55, metalness: 0.15 }),
    qdSteel: mat({ color: 0x94a3b8, roughness: 0.22, metalness: 0.90 }),
    finAlum: mat({ color: 0x475569, roughness: 0.30, metalness: 0.84 }),
    finCopper: mat({ color: 0xb45309, roughness: 0.26, metalness: 0.88 }),
    nvGreenEmissive: mat({ color: 0x76b900, emissive: 0x76b900, emissiveIntensity: 0.85, roughness: 0.2 }),
    glassPanel: phys({
      color: 0x38bdf8,
      roughness: 0.12,
      metalness: 0.1,
      transmission: 0.35,
      transparent: true,
      opacity: 0.28
    }),
    plinthMat: phys({ color: 0x0c1527, roughness: 0.42, metalness: 0.65, clearcoat: 0.15 }),
    accentMat(hex, emissiveIntensity = 0.32, opacity = 1.0) {
      return new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity,
        roughness: 0.26,
        metalness: 0.42,
        transparent: opacity < 1,
        opacity
      });
    },
    glowMat(hex, intensity = 0.95) {
      return new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: intensity,
        roughness: 0.15,
        metalness: 0.2
      });
    }
  };
}

const MATS = createLabMaterials();

// Helper: machined server/worker blade with skived heatsink fins, glowing status rail, and OSFP ports
function makeComputeBlade(w, h, d, accentHex, active = true, finMat = MATS.finAlum) {
  const grp = new THREE.Group();
  const bodyMat = active ? MATS.chassisDark : MATS.darkPlastic;
  const body = createBeveledBox(w, h, d, 0.04, 0.012, bodyMat);
  grp.add(body);

  // Top skived heatsink fins
  const fins = createSkivedFinArray(w * 0.78, h * 0.22, d * 0.68, 12, finMat, 'x');
  fins.position.set(0, h * 0.56, -d * 0.04);
  grp.add(fins);

  // Glowing front & side accent rail
  const railMat = active
    ? MATS.glowMat(accentHex, 0.9)
    : MATS.accentMat(0x334155, 0.05, 0.45);
  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, h * 0.16, 0.025), railMat);
  frontRail.position.set(0, 0, d * 0.51);
  grp.add(frontRail);

  // Top silicon/HBM glowing core badge
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.32, 0.03, d * 0.32),
    active ? MATS.accentMat(accentHex, 0.65) : MATS.accentMat(0x1e293b, 0.05)
  );
  core.position.set(0, h * 0.51, 0.06);
  grp.add(core);

  // Front OSFP cages
  const cages = createOSFPCageRow(3, Math.min(0.24, w * 0.24), MATS, active ? accentHex : 0x475569);
  cages.scale.setScalar(0.85);
  cages.position.set(0, -h * 0.18, d * 0.46);
  grp.add(cages);

  // Corner Torx fasteners
  const screws = createTorxScrewCluster(
    [
      [-w * 0.42, h * 0.51, -d * 0.42],
      [w * 0.42, h * 0.51, -d * 0.42],
      [-w * 0.42, h * 0.51, d * 0.42],
      [w * 0.42, h * 0.51, d * 0.42]
    ],
    0.02,
    MATS
  );
  grp.add(screws);

  return { group: grp, core, frontRail };
}

// Helper: machined pedestal slab with neon edge trim
function makeTierSlab(w, h, d, colorHex, opacity = 0.92) {
  const grp = new THREE.Group();
  const base = createBeveledBox(
    w,
    h,
    d,
    0.08,
    0.018,
    MATS.accentMat(colorHex, 0.18, opacity)
  );
  grp.add(base);

  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.02, h + 0.01, d + 0.02));
  const edge = new THREE.LineSegments(
    edgeGeo,
    new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.75 })
  );
  grp.add(edge);
  return grp;
}

// Helper: create animated flow packets along a curve
function spawnFlowPackets(root, curve, count, radius, colorHex, speed = 0.45, phaseOffset = 0) {
  const list = [];
  const geo = new THREE.SphereGeometry(radius, 10, 10);
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, mat);
    root.add(mesh);
    list.push({
      mesh,
      curve,
      phase: (i / count + phaseOffset) % 1,
      speed
    });
  }
  return list;
}

function updateFlowPackets(packets, t) {
  for (const p of packets) {
    const u = ((t * p.speed + p.phase) % 1 + 1) % 1;
    p.curve.getPointAt(u, p.mesh.position);
  }
}

// ============================================================================
// MODE 1: NVIDIA DYNAMO FULL ARCHITECTURE
// ============================================================================
const DYNAMO_PROFILES = {
  normal: {
    label: '常规稳态 P2:D4',
    pCount: 2,
    dCount: 4,
    ttftMs: '85 ms',
    itlMs: '18 ms',
    plannerAction: '稳态保持 2P : 4D（P/D 零干扰）',
    hitRate: '76%'
  },
  prefill_burst: {
    label: '长文洪峰 P4:D2',
    pCount: 4,
    dCount: 2,
    ttftMs: '112 ms',
    itlMs: '21 ms',
    plannerAction: 'SLA Planner 触发扩容：P 池 2→4 吸收长上下文洪峰',
    hitRate: '64%'
  },
  decode_heavy: {
    label: '高并发生成 P1:D5',
    pCount: 1,
    dCount: 5,
    ttftMs: '78 ms',
    itlMs: '15 ms',
    plannerAction: 'SLA Planner 触发扩容：D 池 4→5 应对高并发长 CoT 生成',
    hitRate: '84%'
  }
};

const NIXL_TRANSPORTS = {
  nvlink: {
    label: 'NVLink / CUDA IPC (UCX 域内)',
    latency: '< 0.2 ms (机内 NVLink P2P)',
    latencyShort: '< 0.2 ms',
    backend: 'UCX (NVLink / CUDA IPC)',
    color: 0x10b981,
    hex: '#10b981',
    speed: 1.05,
    pipeRadius: 0.085,
    highlightTier: 0
  },
  ib_ucx: {
    label: 'InfiniBand NDR 400G (UCX GPUDirect RDMA)',
    latency: '< 1 ms (IB NDR) · 1–3 ms (RoCE)',
    latencyShort: '< 1 ms',
    backend: 'UCX (IB GPUDirect RDMA / RoCE)',
    color: 0x38bdf8,
    hex: '#38bdf8',
    speed: 0.72,
    pipeRadius: 0.065,
    highlightTier: 1
  },
  nvme_gds: {
    label: 'Local NVMe SSD (NIXL GDS / GDS_MT)',
    latency: '2–10 ms (4K KV 卸载/回取)',
    latencyShort: '2–10 ms',
    backend: 'GDS / GDS_MT (绕过 CPU 零拷贝 DMA)',
    color: 0xf59e0b,
    hex: '#f59e0b',
    speed: 0.42,
    pipeRadius: 0.055,
    highlightTier: 2
  }
};

const modeNvidiaDynamo = {
  id: 'nvidia_dynamo',
  label: '① NVIDIA Dynamo 全架构',
  camera: [12.8, 7.8, 14.5],
  target: [0, 1.5, 0],
  controls: [
    {
      key: 'trafficSpike',
      label: '实时流量形态 (SLA Planner 自动扩缩)',
      type: 'select',
      options: [
        { value: 'normal', label: '常规稳态 P2:D4' },
        { value: 'prefill_burst', label: '长文洪峰 P4:D2' },
        { value: 'decode_heavy', label: '高并发生成 P1:D5' }
      ]
    },
    {
      key: 'nixlTransport',
      label: 'NIXL 底层传输插件',
      type: 'select',
      options: [
        { value: 'nvlink', label: 'NVLink IPC' },
        { value: 'ib_ucx', label: 'IB NDR UCX' },
        { value: 'nvme_gds', label: 'NVMe GDS' }
      ]
    }
  ],
  nodes: [
    { id: 'router', name: 'Frontend & Smart Router', short: 'Rust 核心 · 全局前缀/Radix 路由', color: '#38bdf8', camera: [0, 8.2, 9.2], target: [0, 4.4, 0] },
    { id: 'planner', name: 'SLA Planner + etcd / NATS', short: 'TTFT/ITL 驱动 P/D 弹性扩缩与控制面', color: '#a855f7', camera: [8.8, 7.4, 8.8], target: [2.2, 4.4, 0] },
    { id: 'workers', name: 'Disaggregated P / D Pools', short: 'Prefill 与 Decode 池物理隔离防阻塞', color: '#76b900', camera: [0.5, 5.2, 13.5], target: [0, 1.8, 0] },
    { id: 'nixl', name: 'NIXL 统一零拷贝传输层', short: 'UCX (NVLink/IB/RoCE) + GDS + S3', color: '#10b981', camera: [0, 3.8, 9.8], target: [0, 1.7, 0] },
    { id: 'kvbm', name: 'KVBM 四层存储金字塔', short: 'G1 HBM → G2 DRAM → G3 NVMe → G4 S3', color: '#f59e0b', camera: [10.5, 2.2, 10.5], target: [0, -1.0, 0] }
  ],

  build(ctx) {
    const prof = DYNAMO_PROFILES[ctx.params.trafficSpike] || DYNAMO_PROFILES.normal;
    const xfer = NIXL_TRANSPORTS[ctx.params.nixlTransport] || NIXL_TRANSPORTS.ib_ucx;
    const ms = ctx.modeState;
    ms.packets = [];
    ms.explodeLayers = [];
    ms.dynLabels = [];

    ctx.setTelemetry(`NVIDIA DYNAMO · ${prof.label} · NIXL: ${xfer.backend} · 4K KV ${xfer.latency}`);

    // --- LAYER A (TOP): Control Plane (y = 4.6) ---
    const topGrp = new THREE.Group();
    topGrp.position.y = 4.6;
    ctx.rootGroup.add(topGrp);
    ms.explodeLayers.push({ obj: topGrp, baseY: 4.6, explodeOffset: 1.8 });

    // 1. Frontend & KV-Aware Smart Router (Center-Left)
    const routerGrp = new THREE.Group();
    routerGrp.position.set(-1.6, 0, 0);
    const routerChassis = createBeveledBox(3.4, 0.85, 2.2, 0.12, 0.025, MATS.chassisDark);
    routerGrp.add(routerChassis);
    const routerGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, 0.18, 32),
      MATS.accentMat(0x38bdf8, 0.45, 0.85)
    );
    routerGlass.position.y = 0.52;
    routerGrp.add(routerGlass);

    // Live Radix/Prefix Match Radar Ring & Sweep Arm
    const radarRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.035, 12, 48),
      MATS.glowMat(0x38bdf8, 1.0)
    );
    radarRing.rotation.x = Math.PI / 2;
    radarRing.position.y = 0.65;
    routerGrp.add(radarRing);

    const radarArm = new THREE.Group();
    radarArm.position.y = 0.66;
    const armBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.03, 0.06), MATS.glowMat(0x7dd3fc, 1.2));
    armBar.position.x = 0.46;
    radarArm.add(armBar);
    // Prefix tree nodes on radar
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), MATS.glowMat(0x10b981, 1.1));
      dot.position.set(Math.cos(ang) * 0.62, 0.03, Math.sin(ang) * 0.62);
      radarArm.add(dot);
    }
    routerGrp.add(radarArm);
    ms.radarArm = radarArm;

    ctx.registerPickable(routerGrp, 'router');
    topGrp.add(routerGrp);

    // 2. etcd + NATS Control Bus & SLA Planner (Center-Right)
    const plannerGrp = new THREE.Group();
    plannerGrp.position.set(2.8, 0, 0);

    // SLA Planner Box
    const plannerBox = createBeveledBox(2.5, 0.9, 2.0, 0.1, 0.02, MATS.chassisDark);
    plannerBox.position.set(0.6, 0, 0);
    plannerGrp.add(plannerBox);

    // Live P:D ratio telemetry pillars on top of SLA Planner
    const pBarH = 0.25 + prof.pCount * 0.18;
    const dBarH = 0.25 + prof.dCount * 0.18;
    const pMeter = new THREE.Mesh(new THREE.BoxGeometry(0.42, pBarH, 0.42), MATS.glowMat(0xf59e0b, 0.9));
    pMeter.position.set(0.15, 0.45 + pBarH / 2, 0);
    const dMeter = new THREE.Mesh(new THREE.BoxGeometry(0.42, dBarH, 0.42), MATS.glowMat(0x10b981, 0.9));
    dMeter.position.set(1.05, 0.45 + dBarH / 2, 0);
    plannerGrp.add(pMeter, dMeter);

    // etcd + NATS twin control bus cylinders bridging Router & Planner
    const etcdNode = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.72, 20), MATS.accentMat(0xa855f7, 0.55));
    etcdNode.position.set(-1.35, 0.05, -0.52);
    const natsNode = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.72, 20), MATS.accentMat(0x06b6d4, 0.55));
    natsNode.position.set(-1.35, 0.05, 0.52);
    plannerGrp.add(etcdNode, natsNode);

    // Control bus bridge pipe
    const busPipe = createSmoothPipe([[-2.7, 0.05, 0], [0.2, 0.05, 0]], 0.055, MATS.glowMat(0xa855f7, 0.7));
    plannerGrp.add(busPipe.mesh);

    ctx.registerPickable(plannerGrp, 'planner');
    topGrp.add(plannerGrp);

    // --- LAYER B (MIDDLE): Prefill Pool + NIXL Highway + Decode Pool (y = 1.8) ---
    const midGrp = new THREE.Group();
    midGrp.position.y = 1.8;
    ctx.rootGroup.add(midGrp);
    ms.explodeLayers.push({ obj: midGrp, baseY: 1.8, explodeOffset: 0.25 });

    // Prefill Worker Pool (Left, 4 physical slots, prof.pCount active!)
    const prefillGrp = new THREE.Group();
    prefillGrp.position.set(-5.0, 0, 0);
    const pDeck = makeTierSlab(4.0, 0.24, 5.2, 0xf59e0b, 0.32);
    pDeck.position.y = -0.55;
    prefillGrp.add(pDeck);

    ms.pBlades = [];
    for (let i = 0; i < 4; i++) {
      const isActive = i < prof.pCount;
      const blade = makeComputeBlade(3.2, 0.44, 0.92, 0xf59e0b, isActive, MATS.finCopper);
      const zPos = -1.7 + i * 1.14;
      blade.group.position.set(0, isActive ? 0.05 : -0.14, zPos);
      if (!isActive) blade.group.scale.set(0.92, 0.72, 0.9);
      prefillGrp.add(blade.group);
      ms.pBlades.push({ ...blade, active: isActive });
    }
    ctx.registerPickable(prefillGrp, 'workers');
    midGrp.add(prefillGrp);

    // Decode Worker Pool (Right, 5 physical slots, prof.dCount active!)
    const decodeGrp = new THREE.Group();
    decodeGrp.position.set(5.0, 0, 0);
    const dDeck = makeTierSlab(4.0, 0.24, 5.6, 0x10b981, 0.32);
    dDeck.position.y = -0.55;
    decodeGrp.add(dDeck);

    ms.dBlades = [];
    for (let i = 0; i < 5; i++) {
      const isActive = i < prof.dCount;
      const blade = makeComputeBlade(3.2, 0.38, 0.82, 0x10b981, isActive, MATS.finAlum);
      const zPos = -2.0 + i * 1.0;
      blade.group.position.set(0, isActive ? 0.05 : -0.14, zPos);
      if (!isActive) blade.group.scale.set(0.92, 0.72, 0.9);
      decodeGrp.add(blade.group);
      ms.dBlades.push({ ...blade, active: isActive });
    }
    ctx.registerPickable(decodeGrp, 'workers');
    midGrp.add(decodeGrp);

    // Center Bridge: NIXL Unified Zero-Copy Highway
    const nixlGrp = new THREE.Group();
    const nixlHub = createBeveledBox(2.6, 0.72, 3.6, 0.12, 0.02, MATS.chassisDark);
    nixlGrp.add(nixlHub);

    // Northbound API Bar + Southbound Transport Plugin Modules
    const nbBar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 3.2), MATS.glowMat(xfer.color, 0.85));
    nbBar.position.y = 0.42;
    nixlGrp.add(nbBar);

    const plugins = [
      { z: -1.1, col: 0x10b981, active: ctx.params.nixlTransport === 'nvlink' },
      { z: 0.0, col: 0x38bdf8, active: ctx.params.nixlTransport === 'ib_ucx' },
      { z: 1.1, col: 0xf59e0b, active: ctx.params.nixlTransport === 'nvme_gds' }
    ];
    for (const pl of plugins) {
      const pMod = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.24, 0.74),
        pl.active ? MATS.glowMat(pl.col, 0.95) : MATS.accentMat(pl.col, 0.18, 0.65)
      );
      pMod.position.set(0, -0.35, pl.z);
      nixlGrp.add(pMod);
    }
    ctx.registerPickable(nixlGrp, 'nixl');
    midGrp.add(nixlGrp);

    // Animated NIXL KV Handoff Conduits (Prefill -> NIXL -> Decode)
    const pipeMat = MATS.accentMat(xfer.color, 0.55, 0.82);
    const laneCount = Math.min(4, Math.max(prof.pCount, 2));
    for (let i = 0; i < laneCount; i++) {
      const z = -1.35 + (i / Math.max(1, laneCount - 1)) * 2.7;
      const pipe = createSmoothPipe(
        [[-3.3, 0.08, z], [-1.3, 0.22, z * 0.65], [1.3, 0.22, z * 0.65], [3.3, 0.08, z]],
        xfer.pipeRadius,
        pipeMat
      );
      midGrp.add(pipe.mesh);
      ms.packets.push(...spawnFlowPackets(midGrp, pipe.curve, 4, 0.11, xfer.color, xfer.speed, i * 0.23));
    }

    // Control Plane -> Worker Pool Dispatch & Scaling Beams (in rootGroup)
    const routeCurves = [
      new THREE.CatmullRomCurve3([new THREE.Vector3(-1.6, 4.15, 0), new THREE.Vector3(-3.6, 3.2, 0), new THREE.Vector3(-5.0, 2.35, 0)]),
      new THREE.CatmullRomCurve3([new THREE.Vector3(-1.6, 4.15, 0), new THREE.Vector3(1.8, 3.3, 0), new THREE.Vector3(5.0, 2.35, 0)]),
      new THREE.CatmullRomCurve3([new THREE.Vector3(3.4, 4.15, 0), new THREE.Vector3(4.5, 3.2, -1.2), new THREE.Vector3(5.0, 2.35, -1.5)])
    ];
    for (let i = 0; i < routeCurves.length; i++) {
      const col = i === 2 ? 0xa855f7 : 0x38bdf8;
      const geo = new THREE.TubeGeometry(routeCurves[i], 20, 0.032, 8, false);
      const mesh = new THREE.Mesh(geo, MATS.accentMat(col, 0.45, 0.55));
      ctx.rootGroup.add(mesh);
      ms.packets.push(...spawnFlowPackets(ctx.rootGroup, routeCurves[i], 3, 0.085, col, 0.65, i * 0.3));
    }

    // --- LAYER C (BOTTOM): KVBM 4-Tier Storage Pyramid (y = -0.3 to -2.2) ---
    const kvbmGrp = new THREE.Group();
    kvbmGrp.position.y = -0.4;
    ctx.rootGroup.add(kvbmGrp);
    ms.explodeLayers.push({ obj: kvbmGrp, baseY: -0.4, explodeOffset: -1.6 });

    const tiers = [
      { name: 'G1 GPU HBM', y: 0.0, w: 4.8, d: 3.0, col: 0x10b981 },
      { name: 'G2 CPU Pinned DRAM', y: -0.62, w: 6.8, d: 4.0, col: 0x38bdf8 },
      { name: 'G3 Local NVMe GDS', y: -1.24, w: 9.0, d: 5.0, col: 0xf59e0b },
      { name: 'G4 S3 / Mooncake Store', y: -1.86, w: 11.4, d: 6.0, col: 0xa855f7 }
    ];
    tiers.forEach((tr, idx) => {
      const hi = idx === xfer.highlightTier;
      const slab = makeTierSlab(tr.w, 0.42, tr.d, tr.col, hi ? 0.96 : 0.72);
      slab.position.y = tr.y;
      kvbmGrp.add(slab);

      // Decorative KV blocks embedded along front edge
      const blocks = 6 + idx * 2;
      for (let b = 0; b < blocks; b++) {
        const bx = -tr.w * 0.42 + (b / (blocks - 1)) * tr.w * 0.84;
        const blk = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.16, 0.12),
          MATS.glowMat(tr.col, hi ? 1.05 : 0.45)
        );
        blk.position.set(bx, tr.y, tr.d / 2 + 0.04);
        kvbmGrp.add(blk);
      }
    });

    // Vertical NIXL <-> KVBM Offload/Prefetch Conduits
    const offloadDown = createSmoothPipe([[-0.6, 1.8, 0.4], [-0.6, 0.2, 0.4], [-0.6, -1.6, 0.4]], 0.05, MATS.accentMat(xfer.color, 0.5, 0.75));
    const offloadUp = createSmoothPipe([[0.6, -1.6, -0.4], [0.6, 0.2, -0.4], [0.6, 1.8, -0.4]], 0.05, MATS.accentMat(0x10b981, 0.5, 0.75));
    kvbmGrp.add(offloadDown.mesh, offloadUp.mesh);
    ms.packets.push(...spawnFlowPackets(kvbmGrp, offloadDown.curve, 4, 0.095, xfer.color, xfer.speed * 0.8, 0));
    ms.packets.push(...spawnFlowPackets(kvbmGrp, offloadUp.curve, 4, 0.095, 0x10b981, xfer.speed * 0.8, 0.5));

    ctx.registerPickable(kvbmGrp, 'kvbm');

    // 3D Labels (tracked with explode offsets)
    const addTrackedLabel = (x, y, z, text, col, layerIdx) => {
      const lbl = ctx.addLabel([x, y, z], text, col);
      ms.dynLabels.push({ lbl, baseY: y, layerIdx });
    };
    addTrackedLabel(-1.6, 5.85, 0, 'Frontend & KV-Aware Smart Router (Rust)', '#38bdf8', 0);
    addTrackedLabel(3.2, 5.95, 0, `SLA Planner (${prof.pCount}P:${prof.dCount}D) · etcd/NATS`, '#a855f7', 0);
    addTrackedLabel(-5.0, 3.05, 0, `Prefill Pool (${prof.pCount} Active)`, '#f59e0b', 1);
    addTrackedLabel(5.0, 3.05, 0, `Decode Pool (${prof.dCount} Active)`, '#10b981', 1);
    addTrackedLabel(0, 2.75, 0, `NIXL · ${xfer.backend}`, xfer.hex, 1);
    addTrackedLabel(0, -0.05, 2.0, 'KVBM G1 GPU HBM', '#10b981', 2);
    addTrackedLabel(0, -0.72, 2.6, 'G2 CPU Pinned DRAM', '#38bdf8', 2);
    addTrackedLabel(0, -1.35, 3.1, 'G3 Local NVMe (GDS)', '#f59e0b', 2);
    addTrackedLabel(0, -2.02, 3.6, 'G4 S3 / Mooncake Remote', '#a855f7', 2);
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    if (!ms.packets) return;
    updateFlowPackets(ms.packets, t);
    if (ms.radarArm) ms.radarArm.rotation.y = -t * 1.4;

    // Gentle pulse on active worker cores
    if (ms.pBlades) {
      ms.pBlades.forEach((b, i) => {
        if (b.active) b.core.material.emissiveIntensity = 0.55 + 0.35 * Math.sin(t * 4.2 + i);
      });
    }
    if (ms.dBlades) {
      ms.dBlades.forEach((b, i) => {
        if (b.active) b.core.material.emissiveIntensity = 0.55 + 0.35 * Math.cos(t * 5.0 + i);
      });
    }

    // Explode layers smoothly
    const ex = ctx.explode;
    if (ms.explodeLayers) {
      ms.explodeLayers.forEach((l) => {
        l.obj.position.y = l.baseY + l.explodeOffset * ex;
      });
      ms.dynLabels.forEach((d) => {
        const l = ms.explodeLayers[d.layerIdx];
        if (l) d.lbl.pos.y = d.baseY + l.explodeOffset * ex;
      });
    }
  },

  getInspector(params, selectedId) {
    const prof = DYNAMO_PROFILES[params.trafficSpike] || DYNAMO_PROFILES.normal;
    const xfer = NIXL_TRANSPORTS[params.nixlTransport] || NIXL_TRANSPORTS.ib_ucx;

    const baseKpis = [
      { k: '当前 P : D 池配比', v: `${prof.pCount}P : ${prof.dCount}D`, s: prof.label, color: '#38bdf8' },
      { k: 'NIXL 4K KV 时延', v: xfer.latencyShort || xfer.latency.split('(')[0].trim(), s: xfer.backend, color: xfer.hex },
      { k: 'GTC 2026 同硬件增益', v: '最高 7×', s: 'GB200 NVL72 DS-R1 P/D+EP', color: '#10b981' },
      { k: 'GTC 2025 跨代复合', v: '最高 30×', s: '含 Blackwell+FP4+EP (非纯软)', color: '#f59e0b' }
    ];

    if (selectedId === 'router') {
      return {
        badges: ['NVIDIA DYNAMO', 'RUST CORE', 'PREFIX-AWARE'],
        title: 'Frontend & KV-Aware Smart Router',
        subtitle: 'Rust 高并发控制面 + 全集群前缀/Radix 缓存拓扑路由',
        eli5: '传统负载均衡只看哪台 GPU 空闲就往哪塞，结果每台机器反复重算相同的长系统提示词；Dynamo Smart Router 维护一张全集群 KV 前缀地图，精准把请求送到「已经算好最长前缀」且队列健康的那张卡，直接砍掉大段 Prefill！',
        kpis: baseKpis,
        formula: `Routing Score(w) = α · PrefixOverlap(prompt, RadixIndex[w]) - β · QueueLoad(w)\n后端引擎原生支持：vLLM · SGLang · NVIDIA TensorRT-LLM\nLlama 3.1 70B 高并发 (1,000+ reqs)：~2× 吞吐 · P95 TTFT 下降 40%–60% (如 H100 ~320 ms → ~85 ms)`,
        deepPoints: [
          '<strong>Rust + Python 双语言架构</strong>：Smart Router 与高并发请求编排层采用 <strong>Rust</strong> 实现极低延迟与内存安全，同时提供 Python SDK 用于快速集成 vLLM / SGLang / TensorRT-LLM 与自定义路由插件。',
          '<strong>部署双模式</strong>：既支持原生嵌入式 Worker 集成，也支持 <strong>Dynamo Sidecar</strong> 无侵入挂载在现有推理引擎 Pod 之上。',
          '<strong>严防基准口径混淆</strong>：GTC 2025 公布的 DeepSeek-R1 <strong>30×</strong> 是 <em>GB200 NVL72 + FP4 + 宽 EP + Dynamo</em> 对比上代 Hopper 单体基线的<strong>跨代复合平台倍率</strong>；同硬件 GB200 NVL72 机柜内开启 Dynamo PD 分离 + 宽 EP 的实测吞吐提升为最高 <strong>7×</strong>（GTC 2026 / InferenceX）。'
        ]
      };
    }

    if (selectedId === 'planner') {
      return {
        badges: ['SLA PLANNER', 'ETCD + NATS', 'AUTOSCALING'],
        title: 'SLA Planner 与 etcd / NATS 控制总线',
        subtitle: '以 TTFT / ITL 业务延迟为目标函数，动态伸缩 Prefill 与 Decode 算力池',
        eli5: 'GPU 利用率 90% 不代表用户体验好——长文洪峰来临时 TTFT 会瞬间雪崩。SLA Planner 直接盯住首字时延 (TTFT) 与字间时延 (ITL/TPOT)，通过 etcd 元数据状态与 NATS 低延迟事件总线，实时把空闲 Decode 卡切给 Prefill（或反之）！',
        kpis: baseKpis,
        formula: `当前流量状态：${prof.label}\nPlanner 决策：${prof.plannerAction}\n控制面原语：etcd (集群拓扑/配置状态) + NATS (毫秒级事件流与 Worker 协同)`,
        deepPoints: [
          '<strong>为什么不能按 GPU 利用率扩缩？</strong>：Prefill 是算力密集型（Compute-Bound），Decode 是显存带宽密集型（Memory-Bandwidth-Bound）；二者瓶颈完全正交，必须由 Planner 独立调控 P 池与 D 池规模。',
          '<strong>etcd + NATS 分工</strong>：<code>etcd</code> 维护强一致的集群元数据、服务发现与拓扑配置；<code>NATS</code> 负责高速异步事件广播与 KV 索引增量同步，避免控制面成为千卡集群瓶颈。',
          '<strong>TCO 最优解</strong>：在满足严格 TTFT / TPOT SLO 的前提下，将昂贵 GPU 集群的闲置率压至最低。'
        ]
      };
    }

    if (selectedId === 'nixl') {
      return {
        badges: ['NIXL', 'ZERO-COPY', 'UCX · GDS · S3'],
        title: 'NIXL (NVIDIA Inference Xfer Library)',
        subtitle: '硬件无关的异步点对点非连续 KV 缓冲区传输库 (github.com/ai-dynamo/nixl)',
        eli5: 'KV Cache 在显存里像拼图碎片一样不连续，跨卡/跨机搬运极容易卡死 CPU。NIXL 向上给 vLLM/SGLang/TRT-LLM 提供统一的非连续缓冲区列表 API，向下自动挑选最快物理高速公路（NVLink / IB RDMA / RoCE / NVMe GDS / S3）零拷贝直传！',
        kpis: baseKpis,
        formula: `已验证 4K KV 块实测传输时延画像：\n• IB NDR 400G (UCX GPUDirect RDMA)：< 1 ms\n• RoCE (UCX / Spectrum-X)：1–3 ms（依赖网络调优）\n• Local NVMe SSD (GDS / GDS_MT)：2–10 ms`,
        deepPoints: [
          '<strong>北向接口 (North-bound)</strong>：面向推理引擎（vLLM、SGLang、TensorRT-LLM）与 KV 管理器（KVBM、LMCache）暴露异步非连续 Buffer-List 传输原语。',
          '<strong>南向插件 (South-bound)</strong>：C++ 可插拔后端包括 <strong>UCX</strong>（默认：机内 NVLink/CUDA IPC、机间 IB GPUDirect RDMA / RoCE / TCP）、<strong>GDS / GDS_MT</strong>（NVMe 直达 VRAM 绕过 CPU 中转缓冲）、<strong>POSIX</strong>、<strong>S3</strong>，以及可选的 <strong>Mooncake Transfer Engine</strong> 插件。',
          '<strong>全介质覆盖</strong>：一套 API 打通 GPU HBM、Host Pinned DRAM、NVLink/NVSwitch、IB NDR/XDR、RoCE、Local NVMe/NVMe-oF 与对象存储。'
        ]
      };
    }

    if (selectedId === 'kvbm') {
      return {
        badges: ['KVBM', '4-TIER HIERARCHY', 'OFFLOAD'],
        title: 'KVBM (KV Block Manager) 四层存储金字塔',
        subtitle: 'G1 GPU HBM → G2 CPU Pinned DRAM → G3 Local NVMe → G4 S3 / Mooncake',
        eli5: '昂贵的 HBM 一旦塞满就把旧对话的 KV 踢掉？太浪费算力了！KVBM 把被淘汰的 KV 块逐级沉降到主机内存、本地 NVMe 甚至远端共享存储池，用户下一轮追问时通过 NIXL 毫秒级拉回，彻底免除昂贵重算。',
        kpis: baseKpis,
        formula: `G1 (GPU HBM Device Pool)     → 在线注意力工作集\nG2 (CPU Pinned DRAM Host Pool) → DYN_KVBM_CPU_CACHE_GB 温热缓存\nG3 (Local NVMe Disk Pool)      → NIXL GDS/GDS_MT 绕过 CPU 直读\nG4 (Remote S3 / MinIO / Mooncake) → 跨节点全局持久 KV 共享池`,
        deepPoints: [
          '<strong>G1 → G2 零阻塞卸载</strong>：通过锁页主机内存（Pinned DRAM）执行异步 CUDA D2H/H2D 搬运，避免阻塞正在运行的 Decode Step。',
          '<strong>G3 NVMe GDS 加速</strong>：利用 NVIDIA GPUDirect Storage（GDS / GDS_MT）直接在本地 NVMe 与 GPU VRAM 之间建立 DMA 通路，将 4K KV 块取回控制在 <strong>2–10 ms</strong> 级别。',
          '<strong>G4 生态打通</strong>：支持对接 S3 / MinIO 对象存储以及开源 <strong>Mooncake Store</strong>，使整个数据中心共享热前缀。'
        ]
      };
    }

    return {
      badges: ['DISAGGREGATED P/D', 'WIDE EP', 'DYNAMO 1.0 GA'],
      title: 'NVIDIA Dynamo 分布式推理操作系统',
      subtitle: 'GTC 2025 开源发布 · GTC 2026 Dynamo 1.0 GA 生产级 PD 分离 + 宽专家并行',
      eli5: '把原本混在一张卡上互相打架的「读长题（Prefill）」和「吐答案（Decode）」彻底分家，再配上 Rust 智能路由、SLA 弹性编排、NIXL 零拷贝高速公路和 KVBM 四层存储金字塔——这就是 AI 工厂的分布式推理操作系统。',
      kpis: baseKpis,
      formula: `核心实测对比（严格区分基准口径）：\n• GTC 2025 DeepSeek-R1：最高 30×（GB200 NVL72+FP4+宽EP+Dynamo vs 上代 Hopper 单体复合倍率）\n• GTC 2026 DeepSeek-R1：最高 7×（同机柜 GB200 NVL72 上 PD分离+宽EP vs 单体服务）\n• Llama 3.1 70B 高并发：~2× 吞吐 · P95 TTFT 降 40%–60%`,
      deepPoints: [
        '<strong>彻底消除队头阻塞 (Head-of-Line Blocking)</strong>：隔离 Prefill 与 Decode 池，避免突发超长 Prompt 打断所有正在进行的流畅吐字，并允许 P 池采用 TP/PP 而 D 池采用宽 EP + DP 注意力。',
        '<strong>全链路开源协同</strong>：原生支持 vLLM、SGLang 与 TensorRT-LLM 三大引擎，控制面采用 Rust + Python + etcd + NATS。',
        '<strong>点击左侧或 3D 场景中的模块</strong>，分别深潜 Smart Router、SLA Planner、NIXL 与 KVBM 四层存储金字塔。'
      ]
    };
  }
};

// ============================================================================
// MODE 2: MOONCAKE KVCACHE-CENTRIC ARCHITECTURE (FAST '25 BEST PAPER)
// ============================================================================
const MOONCAKE_SCENARIOS = {
  normal: {
    label: '正常长文调度',
    status: 'Conductor 命中集群前缀哈希 · Mooncake Store 零拷贝直供',
    rejectRate: '0%',
    cppActive: false,
    overload: false,
    color: '#38bdf8'
  },
  overload: {
    label: '突发过载 Early Rejection',
    status: '预测式早拒激活：拦截必超时请求，保护在途请求 TTFT/TBT SLO！',
    rejectRate: '28% 提前拒收',
    cppActive: false,
    overload: true,
    color: '#f43f5e'
  },
  cpp_long: {
    label: '超长上下文 CPP 流水',
    status: 'Chunked Pipeline Parallelism：超长 Prompt 分块跨机流水 + 逐层 KV 流式外发',
    rejectRate: '0%',
    cppActive: true,
    overload: false,
    color: '#a855f7'
  }
};

const modeMooncake = {
  id: 'mooncake_os',
  label: '② Mooncake KVCache-Centric',
  camera: [12.5, 7.6, 14.2],
  target: [0, 1.2, 0],
  controls: [
    {
      key: 'mcScenario',
      label: 'Mooncake 生产调度场景',
      type: 'select',
      options: [
        { value: 'normal', label: '正常长文调度' },
        { value: 'overload', label: '过载 Early Reject' },
        { value: 'cpp_long', label: '超长文 CPP 流水' }
      ]
    }
  ],
  nodes: [
    { id: 'conductor', name: 'Conductor 全局调度器', short: '链式前缀哈希索引 · 热点迁移 · SLO 均衡', color: '#38bdf8', camera: [0, 8.2, 9.5], target: [0, 4.2, 0] },
    { id: 'transfer_engine', name: 'Mooncake Transfer Engine', short: '多网卡拓扑感知 RDMA 零拷贝聚合传输', color: '#10b981', camera: [0, 4.0, 10.5], target: [0, 1.3, 0] },
    { id: 'mooncake_store', name: 'Mooncake Store 共享池', short: '收割全集群闲置 CPU DRAM + SSD 组成巨型 KV 池', color: '#f59e0b', camera: [10.5, 2.6, 10.5], target: [0, -1.2, 0] },
    { id: 'cpp_prefill', name: 'Prefill 池 & CPP 流水', short: 'Chunked Pipeline Parallelism 加速超长上下文', color: '#a855f7', camera: [-9.2, 4.6, 8.8], target: [-4.6, 1.6, 0] },
    { id: 'early_reject', name: 'Prediction Early Rejection', short: '过载预测早拒门：拒绝必超时请求保卫 SLO', color: '#f43f5e', camera: [-4.5, 4.5, 11.2], target: [-4.6, 1.8, 3.2] }
  ],

  build(ctx) {
    const sc = MOONCAKE_SCENARIOS[ctx.params.mcScenario] || MOONCAKE_SCENARIOS.normal;
    const ms = ctx.modeState;
    ms.packets = [];
    ms.explodeLayers = [];
    ms.dynLabels = [];

    ctx.setTelemetry(`MOONCAKE (FAST '25 BEST PAPER) · ${sc.label} · Kimi 生产 +75% 请求 / 仿真最高 +525%`);

    // --- TOP LAYER: Conductor Global Scheduler (y = 4.4) ---
    const topGrp = new THREE.Group();
    topGrp.position.y = 4.4;
    ctx.rootGroup.add(topGrp);
    ms.explodeLayers.push({ obj: topGrp, baseY: 4.4, explodeOffset: 1.7 });

    const condGrp = new THREE.Group();
    const condBody = createBeveledBox(4.8, 0.9, 2.2, 0.14, 0.025, MATS.chassisDark);
    condGrp.add(condBody);

    // Chained Prefix-Hash Table 3D glowing matrix on top of Conductor
    ms.hashCells = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.16, 0.42),
          MATS.accentMat(c < 4 ? 0x38bdf8 : 0xf59e0b, 0.55)
        );
        cell.position.set(-1.75 + c * 0.5, 0.55, -0.5 + r * 0.5);
        condGrp.add(cell);
        ms.hashCells.push(cell);
      }
    }
    ctx.registerPickable(condGrp, 'conductor');
    topGrp.add(condGrp);

    // --- MIDDLE LAYER: Prefill (CPP) + Early Rejection Gate + Transfer Engine + Decode (y = 1.6) ---
    const midGrp = new THREE.Group();
    midGrp.position.y = 1.6;
    ctx.rootGroup.add(midGrp);
    ms.explodeLayers.push({ obj: midGrp, baseY: 1.6, explodeOffset: 0.25 });

    // 1. Disaggregated Prefill Pool with Chunked Pipeline Parallelism (Left)
    const prefillGrp = new THREE.Group();
    prefillGrp.position.set(-4.8, 0, -0.2);
    const pSlab = makeTierSlab(3.8, 0.22, 4.6, sc.cppActive ? 0xa855f7 : 0x38bdf8, 0.35);
    pSlab.position.y = -0.55;
    prefillGrp.add(pSlab);

    for (let i = 0; i < 3; i++) {
      const z = -1.35 + i * 1.35;
      const col = sc.cppActive ? 0xa855f7 : 0xf59e0b;
      const blade = makeComputeBlade(3.0, 0.46, 0.92, col, true, MATS.finCopper);
      blade.group.position.set(0, 0.06, z);
      prefillGrp.add(blade.group);
    }

    // CPP inter-node pipeline links (highlighted strongly in cpp_long mode!)
    const cppCol = sc.cppActive ? 0xd946ef : 0x64748b;
    const cppPipe1 = createSmoothPipe([[-1.2, 0.22, -1.35], [-1.75, 0.42, -0.65], [-1.2, 0.22, 0.0]], sc.cppActive ? 0.075 : 0.032, MATS.accentMat(cppCol, sc.cppActive ? 0.8 : 0.2));
    const cppPipe2 = createSmoothPipe([[-1.2, 0.22, 0.0], [-1.75, 0.42, 0.65], [-1.2, 0.22, 1.35]], sc.cppActive ? 0.075 : 0.032, MATS.accentMat(cppCol, sc.cppActive ? 0.8 : 0.2));
    prefillGrp.add(cppPipe1.mesh, cppPipe2.mesh);
    if (sc.cppActive) {
      ms.packets.push(...spawnFlowPackets(prefillGrp, cppPipe1.curve, 5, 0.12, 0xf0abfc, 0.95, 0));
      ms.packets.push(...spawnFlowPackets(prefillGrp, cppPipe2.curve, 5, 0.12, 0xf0abfc, 0.95, 0.4));
    }

    ctx.registerPickable(prefillGrp, 'cpp_prefill');
    midGrp.add(prefillGrp);

    // 2. Prediction-Based Early Rejection Gate (Front of Prefill Pool)
    const gateGrp = new THREE.Group();
    gateGrp.position.set(-4.8, 0.15, 3.05);
    const gateCol = sc.overload ? 0xf43f5e : 0x10b981;
    const gateFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.22), MATS.chassisSteel);
    gateFrameL.position.x = -1.35;
    const gateFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.22), MATS.chassisSteel);
    gateFrameR.position.x = 1.35;
    const gateTop = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.2, 0.26), MATS.glowMat(gateCol, sc.overload ? 1.1 : 0.6));
    gateTop.position.y = 0.78;
    const gateShield = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 1.35, 0.06),
      MATS.accentMat(gateCol, sc.overload ? 0.65 : 0.25, sc.overload ? 0.48 : 0.22)
    );
    gateGrp.add(gateFrameL, gateFrameR, gateTop, gateShield);
    ms.gateShield = gateShield;

    // Incoming traffic & early-rejection deflection arc
    const admitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.1, 2.2),
      new THREE.Vector3(0, 0.1, 0.0),
      new THREE.Vector3(0, 0.1, -1.6)
    ]);
    const admitPipe = new THREE.Mesh(new THREE.TubeGeometry(admitCurve, 20, 0.045, 8, false), MATS.accentMat(0x10b981, 0.5, 0.6));
    gateGrp.add(admitPipe);
    ms.packets.push(...spawnFlowPackets(gateGrp, admitCurve, 4, 0.095, 0x10b981, 0.7, 0));

    if (sc.overload) {
      const rejectCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.3, 0.25, 2.2),
        new THREE.Vector3(0.25, 0.3, 0.25),
        new THREE.Vector3(-1.8, 0.9, 1.5),
        new THREE.Vector3(-3.2, -0.4, 2.6)
      ]);
      const rejPipe = new THREE.Mesh(new THREE.TubeGeometry(rejectCurve, 24, 0.055, 8, false), MATS.accentMat(0xf43f5e, 0.85, 0.85));
      gateGrp.add(rejPipe);
      ms.packets.push(...spawnFlowPackets(gateGrp, rejectCurve, 6, 0.11, 0xfb7185, 0.95, 0.15));
    }

    ctx.registerPickable(gateGrp, 'early_reject');
    midGrp.add(gateGrp);

    // 3. Center: Mooncake Transfer Engine (Multi-NIC Topology-Aware RDMA Aggregator)
    const teGrp = new THREE.Group();
    const teBody = createBeveledBox(2.6, 0.95, 3.8, 0.12, 0.025, MATS.chassisDark);
    teGrp.add(teBody);

    // Multi-NIC OSFP arrays on BOTH left and right faces showing multi-NIC aggregation
    const nicFront = createOSFPCageRow(6, 0.36, MATS, 0x10b981);
    nicFront.position.set(0, 0.06, 1.88);
    const nicBack = createOSFPCageRow(6, 0.36, MATS, 0x38bdf8);
    nicBack.rotation.y = Math.PI;
    nicBack.position.set(0, 0.06, -1.88);
    teGrp.add(nicFront, nicBack);

    // Glowing Topology-Affinity Crossbar rails on top
    for (let i = 0; i < 4; i++) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.16), MATS.glowMat(0x10b981, 0.85));
      rail.position.set(0, 0.51, -1.05 + i * 0.7);
      teGrp.add(rail);
    }
    ctx.registerPickable(teGrp, 'transfer_engine');
    midGrp.add(teGrp);

    // 4. Disaggregated Decode Pool (Right)
    const decodeGrp = new THREE.Group();
    decodeGrp.position.set(4.8, 0, -0.2);
    const dSlab = makeTierSlab(3.8, 0.22, 4.6, 0x10b981, 0.35);
    dSlab.position.y = -0.55;
    decodeGrp.add(dSlab);

    for (let i = 0; i < 4; i++) {
      const z = -1.5 + i * 1.0;
      const blade = makeComputeBlade(3.0, 0.38, 0.76, 0x10b981, true, MATS.finAlum);
      blade.group.position.set(0, 0.04, z);
      decodeGrp.add(blade.group);
    }
    ctx.registerPickable(decodeGrp, 'transfer_engine');
    midGrp.add(decodeGrp);

    // Multi-NIC RDMA Conduits (Prefill -> Transfer Engine -> Decode)
    for (let i = 0; i < 3; i++) {
      const z = -1.1 + i * 1.1;
      const p1 = createSmoothPipe([[-3.3, 0.08, z], [-1.3, 0.2, z], [1.3, 0.2, z], [3.3, 0.08, z]], 0.055, MATS.accentMat(0x10b981, 0.55, 0.8));
      midGrp.add(p1.mesh);
      ms.packets.push(...spawnFlowPackets(midGrp, p1.curve, 4, 0.10, 0x34d399, sc.cppActive ? 0.95 : 0.65, i * 0.31));
    }

    // --- BOTTOM LAYER: Mooncake Store (Harvested Cluster CPU DRAM + NVMe SSD Pool) ---
    const storeGrp = new THREE.Group();
    storeGrp.position.y = -1.1;
    ctx.rootGroup.add(storeGrp);
    ms.explodeLayers.push({ obj: storeGrp, baseY: -1.1, explodeOffset: -1.5 });

    const storeBase = makeTierSlab(11.6, 0.52, 5.2, 0xf59e0b, 0.78);
    storeGrp.add(storeBase);

    // Harvested CPU DRAM DIMM Banks (Left half of Mooncake Store)
    for (let i = 0; i < 10; i++) {
      const dimm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 1.85), MATS.accentMat(0x38bdf8, 0.45));
      dimm.position.set(-4.8 + i * 0.46, 0.48, -0.7);
      storeGrp.add(dimm);
    }
    // Harvested NVMe SSD Flash Modules (Right half of Mooncake Store)
    for (let i = 0; i < 8; i++) {
      const ssd = createBeveledBox(0.95, 0.24, 1.65, 0.04, 0.01, MATS.accentMat(0xf59e0b, 0.38));
      ssd.position.set(0.75 + (i % 4) * 1.25, 0.38 + Math.floor(i / 4) * 0.32, -0.5 + Math.floor(i / 4) * 0.2);
      storeGrp.add(ssd);
    }

    // High-bandwidth Harvest & Prefetch pipes between Transfer Engine and Mooncake Store
    const storeUp = createSmoothPipe([[-2.4, 0.55, 0.9], [-0.9, 1.5, 0.7], [0, 2.35, 0.6]], 0.065, MATS.accentMat(0xf59e0b, 0.6, 0.85));
    const storeDown = createSmoothPipe([[0, 2.35, -0.6], [1.2, 1.5, -0.7], [2.6, 0.55, -0.7]], 0.065, MATS.accentMat(0x38bdf8, 0.6, 0.85));
    storeGrp.add(storeUp.mesh, storeDown.mesh);
    ms.packets.push(...spawnFlowPackets(storeGrp, storeUp.curve, 5, 0.11, 0xfbbf24, 0.75, 0));
    ms.packets.push(...spawnFlowPackets(storeGrp, storeDown.curve, 5, 0.11, 0x38bdf8, 0.75, 0.5));

    ctx.registerPickable(storeGrp, 'mooncake_store');

    // Conductor -> Pools control lines
    const c1 = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.4, 3.95, 0), new THREE.Vector3(-3.4, 3.1, 0), new THREE.Vector3(-4.8, 2.15, 0)]);
    const c2 = new THREE.CatmullRomCurve3([new THREE.Vector3(1.4, 3.95, 0), new THREE.Vector3(3.4, 3.1, 0), new THREE.Vector3(4.8, 2.15, 0)]);
    [c1, c2].forEach((cv, i) => {
      ctx.rootGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 16, 0.03, 8, false), MATS.accentMat(0x38bdf8, 0.45, 0.55)));
      ms.packets.push(...spawnFlowPackets(ctx.rootGroup, cv, 3, 0.08, 0x7dd3fc, 0.6, i * 0.4));
    });

    // 3D Labels
    const addTrackedLabel = (x, y, z, text, col, layerIdx) => {
      const lbl = ctx.addLabel([x, y, z], text, col);
      ms.dynLabels.push({ lbl, baseY: y, layerIdx });
    };
    addTrackedLabel(0, 5.55, 0, 'Conductor 全局调度器 (Prefix-Hash Index)', '#38bdf8', 0);
    addTrackedLabel(-4.8, 2.85, -0.2, sc.cppActive ? 'Prefill Pool (CPP 跨机分块流水)' : 'Disaggregated Prefill Pool', sc.cppActive ? '#d946ef' : '#f59e0b', 1);
    addTrackedLabel(-4.8, 2.75, 3.05, sc.overload ? 'Early Rejection Gate (拦截过载!)' : 'Early Rejection Gate (SLO 正常)', sc.overload ? '#f43f5e' : '#10b981', 1);
    addTrackedLabel(0, 2.65, 0, 'Transfer Engine (多网卡 RDMA 零拷贝)', '#10b981', 1);
    addTrackedLabel(4.8, 2.85, -0.2, 'Disaggregated Decode Pool', '#10b981', 1);
    addTrackedLabel(0, -0.15, 2.75, 'Mooncake Store (收割全集群闲置 CPU DRAM + NVMe SSD)', '#f59e0b', 2);
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    if (!ms.packets) return;
    updateFlowPackets(ms.packets, t);
    if (ms.hashCells) {
      ms.hashCells.forEach((cell, i) => {
        cell.material.emissiveIntensity = 0.35 + 0.45 * Math.abs(Math.sin(t * 2.4 + i * 0.45));
      });
    }
    if (ms.gateShield && ctx.params.mcScenario === 'overload') {
      ms.gateShield.material.emissiveIntensity = 0.55 + 0.45 * Math.sin(t * 8.0);
    }
    const ex = ctx.explode;
    if (ms.explodeLayers) {
      ms.explodeLayers.forEach((l) => { l.obj.position.y = l.baseY + l.explodeOffset * ex; });
      ms.dynLabels.forEach((d) => {
        const l = ms.explodeLayers[d.layerIdx];
        if (l) d.lbl.pos.y = d.baseY + l.explodeOffset * ex;
      });
    }
  },

  getInspector(params, selectedId) {
    const sc = MOONCAKE_SCENARIOS[params.mcScenario] || MOONCAKE_SCENARIOS.normal;
    const kpis = [
      { k: 'FAST \'25 仿真吞吐', v: '最高 +525%', s: '长上下文严格 SLO 仿真', color: '#38bdf8' },
      { k: 'Kimi 真实生产增益', v: '+75% 请求', s: '真实多轮对话生产流量', color: '#10b981' },
      { k: '学术荣誉', v: 'FAST \'25 最佳论文', s: 'Erik Riedel Best Paper', color: '#f59e0b' },
      { k: '早拒门状态', v: sc.rejectRate, s: sc.label, color: sc.color }
    ];

    if (selectedId === 'early_reject') {
      return {
        badges: ['OVERLOAD PROTECTION', 'TTFT / TBT SLO', 'KIMI PRODUCTION'],
        title: 'Prediction-Based Early Rejection（预测式过载早拒）',
        subtitle: '突发流量高峰下保卫在线集群 SLO 的核心防线',
        eli5: '餐厅门口排了 500 人，如果全部放进厨房做菜，结果每道菜都拖到 2 小时凉透，所有客人全差评。Mooncake 在开始 Prefill 前先预测能否在 TTFT/TBT 红线内交付——注定超时的请求当场果断拒收，把宝贵算力 100% 留给能按时交付的请求！',
        kpis,
        formula: `早拒判定：IF Predict(TTFT_req) > SLO_TTFT OR Predict(TBT_pool) > SLO_TBT\n          THEN EarlyReject(req) BEFORE Prefill Compute\n收益：避免「算完 Prefill 却在 Decode 队列超时丢弃」的雪崩式算力空转`,
        deepPoints: [
          '<strong>真实生产痛点</strong>：Kimi 等长文对话应用存在极端突发性流量潮汐；传统先接收后超时机制会导致大量 GPU 周期浪费在最终失败的请求上。',
          '<strong>严格区分仿真与生产数字</strong>：FAST \'25 论文明确区分——长上下文严格 SLO 仿真下最高 <strong>525%</strong> 吞吐提升，真实 Kimi 线上多轮生产流量中多承载 <strong>75%</strong> 请求。'
        ]
      };
    }

    if (selectedId === 'mooncake_store') {
      return {
        badges: ['MOONCAKE STORE', 'STORAGE FOR COMPUTE', 'OPEN SOURCE'],
        title: 'Mooncake Store 全局共享 KVCache 池',
        subtitle: '“以存换算 (Trading More Storage for Less Computation)”的工程典范',
        eli5: '每台昂贵的 GPU 服务器里都有 TB 级主机内存和几十 TB 本地 NVMe SSD 长期闲置睡觉！Mooncake Store 把整个集群所有节点的闲置 CPU DRAM 和 SSD 织成一张巨型共享 KV 大网，跨机秒级复用历史上下文。',
        kpis,
        formula: `全局共享池 = Σ(全集群节点闲置 CPU DRAM + Local NVMe SSD)\n开源生态采纳：vLLM · SGLang · LMCache · NVIDIA NIXL (L3/L4 后端插件)`,
        deepPoints: [
          '<strong>第一公民架构哲学</strong>：不再把计算作为唯一中心、KV 作为附属品，而是把分布式 KVCache 提升为集群级第一公民资源。',
          '<strong>跨生态事实标准</strong>：Mooncake Store（<code>github.com/kvcache-ai/Mooncake</code>）已被 vLLM、SGLang、LMCache 以及 NVIDIA Dynamo NIXL 采纳为标准开源分布式 KV 后端。'
        ]
      };
    }

    if (selectedId === 'transfer_engine') {
      return {
        badges: ['TRANSFER ENGINE', 'MULTI-NIC RDMA', 'ZERO-COPY'],
        title: 'Mooncake Transfer Engine',
        subtitle: '多网卡拓扑感知、零拷贝跨介质 KVCache 传输引擎',
        eli5: '单张网卡根本扛不住长文 KV 洪流，且跨 NUMA 走错网卡会绕弯掉速。Transfer Engine 自动识别每张 GPU 最近的亲和 RDMA 网卡，把多张 IB/RoCE 网卡聚合成一条零拷贝宽管道，直连 HBM、CPU DRAM 与远端存储。',
        kpis,
        formula: `支持传输协议栈：\n• Multi-NIC GPUDirect RDMA (InfiniBand / RoCE，自动 GPU-NIC 拓扑亲和)\n• NVLink / CUDA IPC (机内极速直连)\n• TCP (异构节点兜底) · NVMe-oF & CXL (存储/内存池化扩展)`,
        deepPoints: [
          '<strong>零拷贝架构</strong>：直接从源端 GPU HBM 或注册好的 Pinned DRAM 缓冲区经 RDMA 写入目标端显存，不经过 CPU 拷贝。',
          '<strong>与 NVIDIA NIXL 互补共生</strong>：NIXL 官方提供了 Mooncake Transfer Engine 南向插件，便于混合生态集群统一调度。'
        ]
      };
    }

    if (selectedId === 'cpp_prefill') {
      return {
        badges: ['CPP', 'LONG CONTEXT', 'LAYER-WISE STREAMING'],
        title: 'Chunked Pipeline Parallelism (CPP) 超长上下文预填充',
        subtitle: '分块流水线并行 + 逐层 KVCache 异步流式传输',
        eli5: '遇到 100K+ 超长文档，单机 Prefill 会算到天荒地老，而传统序列并行 (SP) 的机间通信又太重。CPP 把超长文档切成若干段（Chunks）在多台 Prefill 节点间像工厂流水线一样接力计算，并边算边把每层 KV 流式发出去！',
        kpis,
        formula: `超长 Prompt → 切分为 M 个 Chunks → 跨多台 Prefill 节点流水接力\n优势：比传统序列并行 (SP) 更低的跨机通信开销，大幅压低超长上下文 TTFT`,
        deepPoints: [
          '<strong>计算与传输重叠</strong>：每完成一层的 Prefill 注意力计算，Transfer Engine 立刻异步把该层 KV 流式推送至 Mooncake Store 或目标 Decode 节点。',
          '<strong>解耦设计红利</strong>：Prefill 池与 Decode 池彻底分离，CPP 仅部署在 Prefill 池，完全不增加 Decode 阶段的跨机同步延迟。'
        ]
      };
    }

    return {
      badges: ['MOONSHOT AI KIMI', 'USENIX FAST \'25', 'BEST PAPER'],
      title: 'Mooncake · KVCache-Centric 分布式推理架构',
      subtitle: '月之暗面 Kimi × 清华大学 · USENIX FAST \'25 Erik Riedel 最佳论文',
      eli5: 'Mooncake 用一句话颠覆了传统推理：既然算力最贵而内存/SSD/网卡常年闲置，那就把全集群的闲置内存和 SSD 合成超级 KVCache 池，用 Conductor 全局找缓存、Transfer Engine 多网卡零拷贝搬运、早拒门死守 SLO！',
      kpis,
      formula: `核心三件套：Conductor (全局前缀哈希调度) + Transfer Engine (多网卡 RDMA) + Mooncake Store (闲置 DRAM/SSD 池)\n核心实测：长上下文仿真最高 +525% 吞吐 · Kimi 真实生产承载请求数 +75%`,
      deepPoints: [
        '<strong>Conductor 全局大脑</strong>：维护全集群链式前缀哈希索引，在「KVCache 命中率」与「Prefill 队列计算负载」之间做全局最优权衡，并自动执行热点缓存迁移/复制。',
        '<strong>诚实口径区分</strong>：<strong>525%</strong> 来自基于真实轨迹的长上下文严格 SLO 仿真对比（对比传统耦合式 vLLM 架构）；<strong>75%</strong> 来自 Kimi 真实线上生产流量实测。',
        '<strong>切换左侧场景按钮</strong>，实时观察「突发过载 Early Rejection」与「超长文 CPP 分块流水」的 3D 动态流向。'
      ]
    };
  }
};

// ============================================================================
// MODE 3: LMCACHE 4-TIER SHARING, CACHEGEN & CACHEBLEND
// ============================================================================
const LMCACHE_MODES = {
  prefix_hit: {
    label: '多引擎 L1–L4 前缀命中',
    telemetry: 'LMCACHE · vLLM + SGLang 共享 L1→L4 金字塔 · NIXL/Mooncake 零拷贝直通',
    highlight: 'prefix'
  },
  cachegen: {
    label: 'CacheGen 比特流压缩 (SIGCOMM \'24)',
    telemetry: 'LMCACHE CACHEGEN (ACM SIGCOMM \'24) · 分层量化 + 熵编码极窄比特流跨机传输',
    highlight: 'cachegen'
  },
  cacheblend: {
    label: 'CacheBlend 非前缀 RAG (EuroSys \'25 Best Paper)',
    telemetry: 'LMCACHE CACHEBLEND (EUROSYS \'25 BEST PAPER) · 3篇 RAG 乱序融合仅重算 ~15% Token！',
    highlight: 'cacheblend'
  }
};

const modeLMCache = {
  id: 'lmcache_tiers',
  label: '③ LMCache 分层共享 & CacheBlend',
  camera: [12.4, 7.6, 13.8],
  target: [0, 1.4, 0],
  controls: [
    {
      key: 'lmMode',
      label: 'LMCache 核心工作模式',
      type: 'select',
      options: [
        { value: 'prefix_hit', label: '多引擎 L1–L4 共享' },
        { value: 'cachegen', label: 'CacheGen 比特流' },
        { value: 'cacheblend', label: 'CacheBlend RAG' }
      ]
    }
  ],
  nodes: [
    { id: 'engines_shared', name: 'vLLM + SGLang 多引擎共享', short: '原生 KVConnector / HiCache 同步复用同一 KV 池', color: '#38bdf8', camera: [0, 7.8, 10.2], target: [0, 4.2, 0] },
    { id: 'tier_l1_l2', name: 'L1 GPU HBM & L2 CPU DRAM', short: '在线 Paged/Radix + 亚毫秒锁页主机内存', color: '#10b981', camera: [9.5, 4.2, 9.5], target: [0, 1.2, 0] },
    { id: 'tier_l3_l4', name: 'L3 NVMe GDS & L4 远端共享池', short: 'Redis · Valkey · 3FS · S3 · Mooncake · WEKA', color: '#a855f7', camera: [10.8, 2.0, 11.0], target: [0, -1.2, 0] },
    { id: 'cachegen', name: 'CacheGen 比特流压缩', short: 'ACM SIGCOMM \'24 · 分层量化 + 算术熵编码', color: '#06b6d4', camera: [0, 5.2, 10.8], target: [0, 2.5, 0] },
    { id: 'cacheblend', name: 'CacheBlend 非前缀融合', short: 'ACM EuroSys \'25 最佳论文 · 仅重算 ~15% Token', color: '#f59e0b', camera: [0, 6.0, 10.4], target: [0, 2.9, 0] }
  ],

  build(ctx) {
    const modeInfo = LMCACHE_MODES[ctx.params.lmMode] || LMCACHE_MODES.prefix_hit;
    const ms = ctx.modeState;
    ms.packets = [];
    ms.explodeLayers = [];
    ms.dynLabels = [];

    ctx.setTelemetry(modeInfo.telemetry);

    // --- TOP LAYER: Shared Serving Engines (vLLM + SGLang) at y = 4.4 ---
    const topGrp = new THREE.Group();
    topGrp.position.y = 4.4;
    ctx.rootGroup.add(topGrp);
    ms.explodeLayers.push({ obj: topGrp, baseY: 4.4, explodeOffset: 1.6 });

    const vllmWorker = makeComputeBlade(3.2, 0.72, 1.8, 0x38bdf8, true, MATS.finAlum);
    vllmWorker.group.position.set(-3.8, 0, 0);
    const sglangWorker = makeComputeBlade(3.2, 0.72, 1.8, 0xa855f7, true, MATS.finAlum);
    sglangWorker.group.position.set(3.8, 0, 0);
    topGrp.add(vllmWorker.group, sglangWorker.group);
    ctx.registerPickable(topGrp, 'engines_shared');

    // --- MIDDLE INTERACTIVE ZONE (y = 2.4): Mode-specific hero visualization ---
    const heroGrp = new THREE.Group();
    heroGrp.position.y = 2.4;
    ctx.rootGroup.add(heroGrp);
    ms.explodeLayers.push({ obj: heroGrp, baseY: 2.4, explodeOffset: 0.65 });

    if (ctx.params.lmMode === 'cachegen') {
      // CacheGen (SIGCOMM '24): Layer-wise quantized KV tensor -> Compression Funnel -> Sleek Narrow Bitstream -> Decompress
      const encCone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.92, 1.5, 24, 1, true),
        MATS.accentMat(0x06b6d4, 0.55, 0.72)
      );
      encCone.rotation.z = Math.PI / 2;
      encCone.position.set(-1.6, 0.15, 0);

      const decCone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.18, 1.5, 24, 1, true),
        MATS.accentMat(0x38bdf8, 0.55, 0.72)
      );
      decCone.rotation.z = Math.PI / 2;
      decCone.position.set(1.6, 0.15, 0);

      // Sleek narrow high-speed bitstream pipe between cones
      const bitStream = createSmoothPipe([[-0.85, 0.15, 0], [0, 0.15, 0], [0.85, 0.15, 0]], 0.07, MATS.glowMat(0x22d3ee, 1.2));
      heroGrp.add(encCone, decCone, bitStream.mesh);

      // Wide multi-layer input KV slabs (early layers thicker/higher precision, deep layers thinner)
      ms.cgSlabs = [];
      for (let i = 0; i < 4; i++) {
        const thickness = 0.24 - i * 0.04;
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, thickness * 2.2, 1.15 - i * 0.12),
          MATS.accentMat(i < 2 ? 0xf59e0b : 0x38bdf8, 0.55)
        );
        slab.position.set(-3.1 + i * 0.22, 0.15, 0);
        heroGrp.add(slab);
        ms.cgSlabs.push(slab);
      }

      // Narrow compressed bitstream pulse packets
      const fullCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.4, 0.15, 0),
        new THREE.Vector3(-0.85, 0.15, 0),
        new THREE.Vector3(0.85, 0.15, 0),
        new THREE.Vector3(3.4, 0.15, 0)
      ]);
      ms.packets.push(...spawnFlowPackets(heroGrp, fullCurve, 10, 0.085, 0x22d3ee, 0.95, 0));
      ctx.registerPickable(heroGrp, 'cachegen');
    } else if (ctx.params.lmMode === 'cacheblend') {
      // CacheBlend (EuroSys '25 Best Paper): 3 Independent RAG Chunks merge out-of-order; ONLY ~15% glowing amber tokens recompute!
      const docColors = [0x38bdf8, 0x10b981, 0xa855f7];
      const docX = [-3.6, 0, 3.6];
      for (let d = 0; d < 3; d++) {
        const docBox = createBeveledBox(2.1, 0.36, 0.95, 0.06, 0.015, MATS.accentMat(docColors[d], 0.4, 0.88));
        docBox.position.set(docX[d], 0.95, -0.95);
        heroGrp.add(docBox);

        // Merge curve into out-of-order fused sequence bar (Doc B -> Doc A -> Doc C!)
        const targetX = d === 0 ? 0.0 : d === 1 ? -2.2 : 2.2;
        const mPipe = createSmoothPipe([[docX[d], 0.78, -0.95], [targetX, 0.35, -0.3], [targetX, 0.0, 0.25]], 0.04, MATS.accentMat(docColors[d], 0.5, 0.7));
        heroGrp.add(mPipe.mesh);
        ms.packets.push(...spawnFlowPackets(heroGrp, mPipe.curve, 3, 0.08, docColors[d], 0.65, d * 0.33));
      }

      // Fused Token Grid: 20 tokens total -> 3 tokens (15% exact!) glow bright amber for selective cross-attention recomputation; 17 tokens (85%) stay cool cached!
      const recomputeIndices = new Set([6, 13, 14]); // 3 / 20 = 15% exact!
      ms.blendTokens = [];
      for (let i = 0; i < 20; i++) {
        const isRecomp = recomputeIndices.has(i);
        const tok = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, isRecomp ? 0.58 : 0.30, 0.48),
          isRecomp ? MATS.glowMat(0xf59e0b, 1.25) : MATS.accentMat(0x38bdf8, 0.22, 0.72)
        );
        tok.position.set(-3.42 + i * 0.36, isRecomp ? 0.14 : 0.0, 0.35);
        heroGrp.add(tok);
        ms.blendTokens.push({ mesh: tok, isRecomp });
      }

      // Moving selective-deviation scanner frame
      const scanner = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.85, 0.78),
        MATS.accentMat(0xf59e0b, 0.8, 0.26)
      );
      scanner.position.set(0, 0.12, 0.35);
      heroGrp.add(scanner);
      ms.blendScanner = scanner;

      ctx.registerPickable(heroGrp, 'cacheblend');
    } else {
      // Standard Prefix-Hit Multi-Engine Shared Bridge (NIXL / Mooncake P2P + L1-L4)
      const bridgePipe = createSmoothPipe(
        [[-3.8, 1.55, 0], [-2.2, 0.45, 0], [0, -0.35, 0], [2.2, 0.45, 0], [3.8, 1.55, 0]],
        0.075,
        MATS.accentMat(0x38bdf8, 0.6, 0.85)
      );
      heroGrp.add(bridgePipe.mesh);
      ms.packets.push(...spawnFlowPackets(heroGrp, bridgePipe.curve, 8, 0.11, 0x7dd3fc, 0.65, 0));

      const hub = createBeveledBox(2.4, 0.5, 1.4, 0.08, 0.015, MATS.chassisDark);
      hub.position.set(0, -0.3, 0);
      heroGrp.add(hub);
      ctx.registerPickable(heroGrp, 'engines_shared');
    }

    // --- BOTTOM LAYER: 4-Tier LMCache KV Storage Pyramid (y = 0.6 to -1.6) ---
    const pyrGrp = new THREE.Group();
    pyrGrp.position.y = 0.6;
    ctx.rootGroup.add(pyrGrp);
    ms.explodeLayers.push({ obj: pyrGrp, baseY: 0.6, explodeOffset: -1.4 });

    const l1 = makeTierSlab(4.6, 0.42, 2.8, 0x10b981, 0.88);
    l1.position.y = 0;
    const l2 = makeTierSlab(6.8, 0.42, 3.8, 0x38bdf8, 0.84);
    l2.position.y = -0.68;
    const l12Grp = new THREE.Group();
    l12Grp.add(l1, l2);
    ctx.registerPickable(l12Grp, 'tier_l1_l2');
    pyrGrp.add(l12Grp);

    const l3 = makeTierSlab(9.0, 0.42, 4.8, 0xf59e0b, 0.82);
    l3.position.y = -1.36;
    const l4 = makeTierSlab(11.6, 0.48, 5.8, 0xa855f7, 0.82);
    l4.position.y = -2.06;

    // L4 Multi-Backend Docks (Redis / Valkey / 3FS / S3 / InfiniStore / Mooncake / WEKA)
    const l4Backends = [0xf43f5e, 0x38bdf8, 0x10b981, 0xf59e0b, 0xa855f7, 0x06b6d4, 0xec4899];
    const l34Grp = new THREE.Group();
    l34Grp.add(l3, l4);
    l4Backends.forEach((col, i) => {
      const dock = createBeveledBox(1.15, 0.34, 0.62, 0.05, 0.012, MATS.accentMat(col, 0.55));
      dock.position.set(-4.5 + i * 1.5, -2.02, 3.15);
      l34Grp.add(dock);
    });

    // Vertical tier sync streams
    const vDown = createSmoothPipe([[-3.8, 3.3, 0.3], [-2.2, 0.2, 0.3], [-2.2, -2.0, 0.3]], 0.045, MATS.accentMat(0x38bdf8, 0.45, 0.72));
    const vUp = createSmoothPipe([[2.2, -2.0, 0.3], [2.2, 0.2, 0.3], [3.8, 3.3, 0.3]], 0.045, MATS.accentMat(0xa855f7, 0.45, 0.72));
    l34Grp.add(vDown.mesh, vUp.mesh);
    ms.packets.push(...spawnFlowPackets(l34Grp, vDown.curve, 5, 0.095, 0x38bdf8, 0.55, 0));
    ms.packets.push(...spawnFlowPackets(l34Grp, vUp.curve, 5, 0.095, 0xc084fc, 0.55, 0.45));

    ctx.registerPickable(l34Grp, 'tier_l3_l4');
    pyrGrp.add(l34Grp);

    // 3D Labels
    const addTrackedLabel = (x, y, z, text, col, layerIdx) => {
      const lbl = ctx.addLabel([x, y, z], text, col);
      ms.dynLabels.push({ lbl, baseY: y, layerIdx });
    };
    addTrackedLabel(-3.8, 5.25, 0, 'vLLM Worker (KVConnector)', '#38bdf8', 0);
    addTrackedLabel(3.8, 5.25, 0, 'SGLang Worker (HiCache)', '#a855f7', 0);
    if (ctx.params.lmMode === 'cachegen') {
      addTrackedLabel(0, 3.25, 0, 'CacheGen: 分层量化 + 熵编码极窄比特流 (SIGCOMM \'24)', '#22d3ee', 1);
    } else if (ctx.params.lmMode === 'cacheblend') {
      addTrackedLabel(0, 3.85, -0.95, '3 篇独立 RAG 文档 KV 乱序融合 (Non-Prefix)', '#c084fc', 1);
      addTrackedLabel(0, 2.95, 0.95, '仅 ~15% 高偏差交叉注意力 Token 重算 (省 85% Prefill!)', '#f59e0b', 1);
    } else {
      addTrackedLabel(0, 2.6, 0, 'LMCache 跨引擎共享中间件 (NIXL / Mooncake)', '#38bdf8', 1);
    }
    addTrackedLabel(0, 0.95, 1.55, 'L1 GPU HBM (Paged / Radix)', '#10b981', 2);
    addTrackedLabel(0, 0.25, 2.05, 'L2 Host CPU Pinned DRAM', '#38bdf8', 2);
    addTrackedLabel(0, -0.45, 2.55, 'L3 Local NVMe SSD (GDS)', '#f59e0b', 2);
    addTrackedLabel(0, -1.25, 3.65, 'L4 Remote: Redis · Valkey · 3FS · S3 · Mooncake · WEKA', '#c084fc', 2);
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    if (!ms.packets) return;
    updateFlowPackets(ms.packets, t);

    if (ms.blendScanner) {
      ms.blendScanner.position.x = Math.sin(t * 1.6) * 3.1;
    }
    if (ms.blendTokens) {
      ms.blendTokens.forEach((tk, i) => {
        if (tk.isRecomp) {
          tk.mesh.material.emissiveIntensity = 0.85 + 0.5 * Math.sin(t * 6.5 + i);
          tk.mesh.position.y = 0.16 + 0.08 * Math.sin(t * 6.5 + i);
        }
      });
    }
    if (ms.cgSlabs) {
      ms.cgSlabs.forEach((sl, i) => {
        sl.position.y = 0.15 + 0.06 * Math.sin(t * 4.0 + i * 0.8);
      });
    }

    const ex = ctx.explode;
    if (ms.explodeLayers) {
      ms.explodeLayers.forEach((l) => { l.obj.position.y = l.baseY + l.explodeOffset * ex; });
      ms.dynLabels.forEach((d) => {
        const l = ms.explodeLayers[d.layerIdx];
        if (l) d.lbl.pos.y = d.baseY + l.explodeOffset * ex;
      });
    }
  },

  getInspector(params, selectedId) {
    const kpis = [
      { k: '分级存储层级', v: 'L1 → L4', s: 'HBM/DRAM/NVMe GDS/Remote', color: '#38bdf8' },
      { k: 'CacheBlend 重算率', v: '~15%', s: 'EuroSys \'25 Best Paper', color: '#f59e0b' },
      { k: 'CacheGen 论文', v: 'SIGCOMM \'24', s: '分层量化 + 熵编码比特流', color: '#06b6d4' },
      { k: '兼容引擎生态', v: 'vLLM / SGLang', s: '+ Dynamo NIXL / Mooncake', color: '#a855f7' }
    ];

    if (selectedId === 'cacheblend' || params.lmMode === 'cacheblend') {
      return {
        badges: ['CACHEBLEND', 'ACM EUROSYS 2025', 'BEST PAPER AWARD'],
        title: 'CacheBlend：打破“纯前缀限制”的 RAG 非前缀 KV 融合',
        subtitle: '芝加哥大学 LMCache Lab · 解决多文档检索任意顺序拼接的 KV 复用难题',
        eli5: '传统 RadixAttention 要求前缀必须一字不差才能命中；但在 RAG 中，每次检索出的 3 篇文档顺序随机拼接，传统缓存全部失效！CacheBlend 直接拼装 3 篇文档的离线 KV，只挑选交叉注意力偏差最大的 ~15% 关键 Token 选择性重算，省掉 ~85% Prefill 算力且无损生成质量！',
        kpis,
        formula: `标准 Prefix Caching：Doc A + Doc B ≠ Doc B + Doc A → 0% 复用\nCacheBlend 机制：复用 3 篇独立文档 KV → 仅对偏差 Top ~15% Token 重算 Attention → 跳过 ~85% Prefill FLOPs`,
        deepPoints: [
          '<strong>为什么直接拼接离线 KV 不行？</strong>：第二篇文档在独立预计算时“看不见”第一篇文档的注意力上下文，直接拼接会导致 Cross-Attention 失真。',
          '<strong>稀疏偏差洞察</strong>：EuroSys \'25 最佳论文发现，跨文档拼接时绝大多数 Token 的注意力变化极小，只有约 <strong>15%</strong> 的高偏差 Token 需要重算即可恢复完整推理精度。',
          '<strong>企业知识库杀手锏</strong>：让千万级文档 RAG 系统实现真正的离线 KV 预计算与毫秒级 TTFT。'
        ]
      };
    }

    if (selectedId === 'cachegen' || params.lmMode === 'cachegen') {
      return {
        badges: ['CACHEGEN', 'ACM SIGCOMM 2024', 'BITSTREAM'],
        title: 'CacheGen：面向跨节点网络传输的 KV 比特流压缩',
        subtitle: '分层量化 (Layer-Wise Quantization) + 算术/熵编码 (Arithmetic Coding)',
        eli5: '长上下文的 KV Cache 动辄数 GB，在跨机房或普通以太网上搬运太慢。CacheGen 发现模型浅层对精度敏感、深层对量化极度宽容，于是按层差异化压缩再套上算术熵编码，把肥硕的张量压成极细的比特流飞速传过网络！',
        kpis,
        formula: `KV 张量 → 分层敏感度量化 (浅层高精度 / 深层低比特) → 算术/熵编码 → 极窄网络比特流\n核心目标：大幅缩减跨节点 KV 传输体积与上下文加载延迟`,
        deepPoints: [
          '<strong>利用 Transformer 层级特性</strong>：早期 Attention 层保留更高量化精度，深层采用更激进量化步长，结合分布特征做无损熵编码。',
          '<strong>带宽受限场景救星</strong>：在非顶级 IB 网络或跨机架/远端对象存储 (L4) 拉取长上下文 KV 时，传输加速尤为显著。'
        ]
      };
    }

    if (selectedId === 'tier_l3_l4') {
      return {
        badges: ['L3 NVME GDS', 'L4 REMOTE STORE', '7+ BACKENDS'],
        title: 'L3 本地 NVMe (GDS) & L4 远端共享 KV 存储池',
        subtitle: '打破单机显存与内存上限，实现跨副本、跨引擎的集群级持久 KV 共享',
        eli5: '单台机器显存和内存总有用完的时候。LMCache 把 L3 本地 NVMe 通过 GPUDirect Storage 绕过 CPU 直喂显卡，再把 L4 对接到 Redis、Valkey、DeepSeek 3FS、S3 或 Mooncake Store，让全机房所有推理副本共享记忆！',
        kpis,
        formula: `L3: Local NVMe SSD + NVIDIA GPUDirect Storage (绕过 CPU Page Cache)\nL4 支持后端：Redis · Valkey (valkey-glide) · DeepSeek 3FS · S3 · InfiniStore · Mooncake Store · WEKA`,
        deepPoints: [
          '<strong>L3 GDS 零拷贝路径</strong>：避免 NVMe → OS Page Cache → Host RAM → GPU VRAM 的多重内存拷贝与 CPU 抖动。',
          '<strong>L4 开放连接器生态</strong>：企业可直接复用现有的 Valkey/Redis、3FS 并行文件系统、WEKA、S3 对象存储或 Mooncake Store，零锁定部署。'
        ]
      };
    }

    return {
      badges: ['LMCACHE', 'ENTERPRISE MIDDLEWARE', 'MULTI-ENGINE'],
      title: 'LMCache：开放式企业级分层 KV 共享中间件',
      subtitle: '芝加哥大学 LMCache Lab 发起 · 原生接入 vLLM · SGLang · NVIDIA Dynamo',
      eli5: '如果说推理引擎是跑车，LMCache 就是全赛道的超级共享油库：不管上面跑的是 vLLM 还是 SGLang，都能通过统一的 KVConnector 读写同一套 L1–L4 分层缓存，还附带 CacheGen 压缩与 CacheBlend 非前缀融合两大绝技！',
      kpis,
      formula: `L1 GPU HBM (Paged/Radix) ↔ L2 CPU Pinned DRAM ↔ L3 Local NVMe (GDS) ↔ L4 Remote Store\nPD 分离传输层集成：NVIDIA NIXL & Mooncake Transfer Engine`,
      deepPoints: [
        '<strong>多引擎统一解耦</strong>：通过 vLLM 原生 <code>KVConnector</code> 与 SGLang KV Connector / HiCache 生态，实现异构推理引擎共享集群级热 KV。',
        '<strong>四级金字塔全覆盖</strong>：L1 GPU HBM 保证在线注意力极致速度，L2 锁页主机内存提供亚毫秒热溢出，L3 本地 NVMe (GDS) 提供海量高吞吐，L4 远端池打通全集群副本。',
        '<strong>点击顶部模式按钮</strong>，体验 <strong>CacheGen 压缩漏斗</strong> 与 <strong>CacheBlend ~15% 选择性重算扫描</strong>！'
      ]
    };
  }
};

// ============================================================================
// MODE 4: 4 MAJOR SERVING ENGINES ARCHITECTURE COMPARISON
// ============================================================================
const ENGINE_SPECS = {
  vllm: {
    name: 'vLLM V1',
    color: 0x38bdf8,
    hex: '#38bdf8',
    tagline: '多进程零开销架构 + PagedAttention + Chunked Prefill',
    x: -5.4
  },
  sglang: {
    name: 'SGLang',
    color: 0xa855f7,
    hex: '#a855f7',
    tagline: 'RadixAttention 前缀树 + 零开销 CPU 调度器 + 压缩 FSM',
    x: -1.8
  },
  trtllm: {
    name: 'TensorRT-LLM',
    color: 0x76b900,
    hex: '#76b900',
    tagline: 'C++ In-Flight Batching + FP4/FP8 编译融合图 + Dynamo 原生',
    x: 1.8
  },
  mindie: {
    name: 'MindIE / vllm-ascend',
    color: 0xf97316,
    hex: '#f97316',
    tagline: 'Ascend Graph + ATB/aclnn + UB/RoCE PD 分离',
    x: 5.4
  }
};

const modeEnginesCompare = {
  id: 'engines_compare',
  label: '④ 四大推理引擎内核横评',
  camera: [0.5, 6.2, 15.8],
  target: [0, 2.2, 0],
  controls: [
    {
      key: 'focusEngine',
      label: '聚焦解剖引擎塔',
      type: 'select',
      options: [
        { value: 'all', label: '四塔全景' },
        { value: 'vllm', label: 'vLLM V1' },
        { value: 'sglang', label: 'SGLang' },
        { value: 'trtllm', label: 'TRT-LLM' },
        { value: 'mindie', label: 'MindIE/Ascend' }
      ]
    }
  ],
  nodes: [
    { id: 'vllm', name: 'vLLM V1 引擎塔', short: '多进程零开销 · PagedAttention · KVConnector', color: '#38bdf8', camera: [-5.4, 4.6, 8.2], target: [-5.4, 2.2, 0] },
    { id: 'sglang', name: 'SGLang 引擎塔', short: 'RadixAttention 前缀树 · 零开销调度 · 压缩 FSM', color: '#a855f7', camera: [-1.8, 4.6, 8.2], target: [-1.8, 2.2, 0] },
    { id: 'trtllm', name: 'TensorRT-LLM 引擎塔', short: 'C++ In-Flight Batching · NVFP4/FP8 融合图', color: '#76b900', camera: [1.8, 4.6, 8.2], target: [1.8, 2.2, 0] },
    { id: 'mindie', name: 'MindIE / vllm-ascend 塔', short: 'Ascend GE + ATB/aclnn · UB/RoCE PD 分离', color: '#f97316', camera: [5.4, 4.6, 8.2], target: [5.4, 2.2, 0] }
  ],

  build(ctx) {
    const focus = ctx.params.focusEngine || 'all';
    const ms = ctx.modeState;
    ms.packets = [];
    ms.towerParts = [];
    ms.rotators = [];
    ms.dynLabels = [];

    ctx.setTelemetry(
      focus === 'all'
        ? 'SERVING ENGINES · vLLM V1 vs SGLang vs TensorRT-LLM vs Huawei MindIE / vllm-ascend'
        : `FOCUSED ENGINE · ${ENGINE_SPECS[focus].name} — ${ENGINE_SPECS[focus].tagline}`
    );

    // Helper to build a single cutaway tower frame
    function buildTowerShell(engKey) {
      const spec = ENGINE_SPECS[engKey];
      const isDim = focus !== 'all' && focus !== engKey;
      const tGrp = new THREE.Group();
      tGrp.position.set(spec.x, 0, isDim ? -1.4 : 0);
      if (isDim) tGrp.scale.setScalar(0.88);

      // Machined Plinth
      const plinth = makeTierSlab(2.8, 0.34, 2.8, spec.color, isDim ? 0.35 : 0.85);
      plinth.position.y = 0.17;
      tGrp.add(plinth);

      // 4 Vertical Corner Structural Pillars (Cutaway Frame)
      const pillarMat = isDim ? MATS.darkPlastic : MATS.chassisSteel;
      [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]].forEach(([px, pz]) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.09, 4.8, 0.09), pillarMat);
        pil.position.set(px, 2.75, pz);
        tGrp.add(pil);
      });

      // Top Cap Crown
      const crown = createBeveledBox(2.55, 0.28, 2.55, 0.08, 0.015, MATS.chassisDark);
      crown.position.y = 5.2;
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.07, 2.6),
        MATS.glowMat(spec.color, isDim ? 0.15 : 0.95)
      );
      trim.position.y = 5.36;
      tGrp.add(crown, trim);

      // Three vertical cutaway deck groups for Explode slider!
      const deckBot = new THREE.Group(); deckBot.position.y = 1.05;
      const deckMid = new THREE.Group(); deckMid.position.y = 2.65;
      const deckTop = new THREE.Group(); deckTop.position.y = 4.2;
      tGrp.add(deckBot, deckMid, deckTop);
      ms.towerParts.push(
        { obj: deckBot, baseY: 1.05, explodeOffset: -0.2 },
        { obj: deckMid, baseY: 2.65, explodeOffset: 0.45 },
        { obj: deckTop, baseY: 4.2, explodeOffset: 1.1 }
      );

      // Unique internal 3D architecture per engine
      const em = isDim ? 0.12 : 0.72;
      if (engKey === 'vllm') {
        // Base: PagedAttention Non-Contiguous 4x4 Physical KV Block Grid
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            const blkCol = (r + c) % 3 === 0 ? 0x38bdf8 : (r + c) % 3 === 1 ? 0x10b981 : 0x1e293b;
            const blk = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.38), MATS.accentMat(blkCol, blkCol === 0x1e293b ? 0.05 : em));
            blk.position.set(-0.68 + c * 0.45, 0, -0.68 + r * 0.45);
            deckBot.add(blk);
          }
        }
        // Mid: Chunked Prefill Slicing Bars
        for (let i = 0; i < 5; i++) {
          const slice = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.24), MATS.accentMat(i % 2 === 0 ? 0x38bdf8 : 0xf59e0b, em));
          slice.position.set(0, -0.2 + i * 0.12, -0.6 + i * 0.3);
          deckMid.add(slice);
        }
        // Top: Multiprocess Zero-Overhead Dual-Core Loop (Frontend Proc + EngineCore Proc)
        const procA = createBeveledBox(0.85, 0.42, 1.4, 0.05, 0.012, MATS.accentMat(0x38bdf8, em));
        procA.position.x = -0.58;
        const procB = createBeveledBox(0.85, 0.42, 1.4, 0.05, 0.012, MATS.accentMat(0x0ea5e9, em));
        procB.position.x = 0.58;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 10, 28), MATS.glowMat(0x7dd3fc, em));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.34;
        deckTop.add(procA, procB, ring);
        ms.rotators.push(ring);
      } else if (engKey === 'sglang') {
        // Base: 3D RadixAttention Branching Prefix Tree!
        const rootNode = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), MATS.glowMat(0xa855f7, em * 1.1));
        rootNode.position.set(0, -0.35, 0);
        deckBot.add(rootNode);
        const midNodes = [[-0.62, 0.12, -0.35], [0.62, 0.12, -0.35], [0, 0.12, 0.55]];
        midNodes.forEach(([mx, my, mz]) => {
          const n = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), MATS.accentMat(0xc084fc, em));
          n.position.set(mx, my, mz);
          deckBot.add(n);
          const br = createSmoothPipe([[0, -0.35, 0], [mx, my, mz]], 0.035, MATS.accentMat(0xa855f7, em));
          deckBot.add(br.mesh);
          // Leaf twigs
          for (let lf = -1; lf <= 1; lf += 2) {
            const lx = mx + lf * 0.28;
            const ly = my + 0.42;
            const lz = mz + lf * 0.15;
            const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), MATS.accentMat(0x10b981, em));
            leaf.position.set(lx, ly, lz);
            deckBot.add(leaf);
            deckBot.add(createSmoothPipe([[mx, my, mz], [lx, ly, lz]], 0.022, MATS.accentMat(0x38bdf8, em)).mesh);
          }
        });
        // Mid: Compressed FSM Structured Output Ring
        const fsmRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.075, 12, 32), MATS.glowMat(0xd946ef, em));
        fsmRing.rotation.x = Math.PI / 2;
        deckMid.add(fsmRing);
        ms.rotators.push(fsmRing);
        for (let s = 0; s < 6; s++) {
          const a = (s / 6) * Math.PI * 2;
          const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), MATS.accentMat(0xf59e0b, em));
          st.position.set(Math.cos(a) * 0.76, 0, Math.sin(a) * 0.76);
          deckMid.add(st);
        }
        // Top: Zero-Overhead CPU Scheduler (Overlapped Batch N & N+1)
        const bN = createBeveledBox(1.5, 0.26, 0.65, 0.04, 0.01, MATS.accentMat(0xa855f7, em));
        bN.position.set(-0.15, -0.15, -0.35);
        const bN1 = createBeveledBox(1.5, 0.26, 0.65, 0.04, 0.01, MATS.accentMat(0x38bdf8, em));
        bN1.position.set(0.15, 0.20, 0.35);
        deckTop.add(bN, bN1);
      } else if (engKey === 'trtllm') {
        // Base: Native NVLink / NIXL Copper-Green KV Highway
        const baseBlock = createBeveledBox(1.85, 0.44, 1.85, 0.08, 0.015, MATS.chassisDark);
        deckBot.add(baseBlock);
        const nvCages = createOSFPCageRow(4, 0.4, MATS, 0x76b900);
        nvCages.position.set(0, 0, 0.92);
        deckBot.add(nvCages);
        // Mid: Compiled Monolithic FP4/FP8 TensorRT Fused Graph Cylinder
        const graphCore = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.92, 6), MATS.accentMat(0x76b900, em));
        deckMid.add(graphCore);
        const fp4Band = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.055, 10, 24), MATS.glowMat(0xa3e635, em));
        fp4Band.rotation.x = Math.PI / 2;
        deckMid.add(fp4Band);
        ms.rotators.push(fp4Band);
        // Top: C++ In-Flight Batching Executor
        for (let l = 0; l < 4; l++) {
          const lane = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.28), MATS.accentMat(0x76b900, em));
          lane.position.set(0, -0.22 + l * 0.18, -0.45 + l * 0.3);
          deckTop.add(lane);
        }
      } else {
        // Huawei MindIE / vllm-ascend
        // Base: UnifiedBus (UB) / RoCE / HCCL Optical Interconnect Plinth
        const ubBase = createBeveledBox(1.9, 0.42, 1.9, 0.08, 0.015, MATS.chassisDark);
        deckBot.add(ubBase);
        const ubRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.055, 10, 32), MATS.glowMat(0xf97316, em));
        ubRing.rotation.x = Math.PI / 2;
        ubRing.position.y = 0.28;
        deckBot.add(ubRing);
        ms.rotators.push(ubRing);
        // Mid: Ascend Graph (GE) + ATB / aclnn with 1 AIC : 2 AIV Decoupled CV Visual!
        const aic = createBeveledBox(0.88, 0.72, 0.88, 0.05, 0.012, MATS.accentMat(0xf97316, em));
        aic.position.set(-0.45, 0, 0);
        const aiv1 = createBeveledBox(0.68, 0.32, 0.78, 0.04, 0.01, MATS.accentMat(0xfbbf24, em));
        aiv1.position.set(0.55, 0.22, 0);
        const aiv2 = createBeveledBox(0.68, 0.32, 0.78, 0.04, 0.01, MATS.accentMat(0xfbbf24, em));
        aiv2.position.set(0.55, -0.22, 0);
        deckMid.add(aic, aiv1, aiv2);
        // Top: Dual Track MindIE Service + vllm-ascend Plugin
        const mindBox = createBeveledBox(0.88, 0.44, 1.45, 0.05, 0.012, MATS.accentMat(0xe11d48, em));
        mindBox.position.x = -0.52;
        const vAscBox = createBeveledBox(0.88, 0.44, 1.45, 0.05, 0.012, MATS.accentMat(0x38bdf8, em));
        vAscBox.position.x = 0.52;
        deckTop.add(mindBox, vAscBox);
      }

      // Vertical data-flow spine inside each tower
      const spine = createSmoothPipe([[0, 0.6, 0], [0, 2.65, 0], [0, 4.75, 0]], 0.036, MATS.accentMat(spec.color, isDim ? 0.1 : 0.6, 0.7));
      tGrp.add(spine.mesh);
      if (!isDim) {
        ms.packets.push(...spawnFlowPackets(tGrp, spine.curve, 4, 0.085, spec.color, 0.65, Math.random()));
      }

      ctx.registerPickable(tGrp, engKey);
      ctx.rootGroup.add(tGrp);

      const lbl = ctx.addLabel([spec.x, 5.75, isDim ? -1.4 : 0], spec.name, spec.hex);
      ms.dynLabels.push({ lbl, baseY: 5.75, offset: 1.1 });
    }

    ['vllm', 'sglang', 'trtllm', 'mindie'].forEach(buildTowerShell);
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    if (!ms.packets) return;
    updateFlowPackets(ms.packets, t);
    if (ms.rotators) {
      ms.rotators.forEach((r, i) => { r.rotation.z = t * (i % 2 === 0 ? 1.1 : -1.1); });
    }
    const ex = ctx.explode;
    if (ms.towerParts) {
      ms.towerParts.forEach((p) => { p.obj.position.y = p.baseY + p.explodeOffset * ex; });
      ms.dynLabels.forEach((d) => { d.lbl.pos.y = d.baseY + d.offset * ex; });
    }
  },

  getInspector(params, selectedId) {
    const key = params.focusEngine !== 'all' ? params.focusEngine : (selectedId || 'vllm');

    if (key === 'sglang') {
      return {
        badges: ['SGLANG', 'RADIXATTENTION', 'STRUCTURED OUTPUT'],
        title: 'SGLang：RadixAttention 前缀树与零开销调度引擎',
        subtitle: '原生前缀树自动复用 · 压缩 FSM 结构化输出 · HiCache / Dynamo / LMCache 集成',
        eli5: 'SGLang 用一棵 Radix（基数）前缀树管理显存里的所有历史 KV：只要多轮对话、Agent 轨迹或 Few-shot 提示词有公共开头，直接自动复用树干零重算！再加上零开销 CPU 调度器提前算好下一批任务，让 GPU 几乎零空转。',
        kpis: [
          { k: '核心 KV 结构', v: 'Radix Tree', s: '自动多轮/树状前缀复用', color: '#a855f7' },
          { k: 'CPU 调度开销', v: 'Zero-Overhead', s: '与 GPU 计算完全异步重叠', color: '#38bdf8' },
          { k: '结构化生成', v: 'Compressed FSM', s: 'JSON/Regex 确定性跳步解码', color: '#f59e0b' },
          { k: '生态互联', v: 'Dynamo · LMCache', s: 'HiCache / Mooncake / FlashInfer', color: '#10b981' }
        ],
        formula: `RadixAttention：公共前缀自动挂载于同一 Radix 树节点（LRU 淘汰叶节点）\n零开销调度：CPU 在 GPU 执行 Batch N 期间提前准备 Batch N+1 元数据\n底层算子生态：深度集成 FlashInfer (Paged/Ragged Attention, FP8/FP4 Decode) 与 DeepEP`,
        deepPoints: [
          '<strong>Agent 与复杂工作流首选</strong>：面对多分支 CoT、树搜索与高频 JSON 工具调用，RadixAttention + Compressed FSM 带来极高的吞吐与首字加速。',
          '<strong>全面兼容分布式 OS</strong>：既作为 NVIDIA Dynamo 官方三大后端之一，也原生集成 LMCache 与 Mooncake Store 扩展跨机 KV 缓存。'
        ]
      };
    }

    if (key === 'trtllm') {
      return {
        badges: ['NVIDIA TENSORRT-LLM', 'C++ RUNTIME', 'BLACKWELL NVFP4'],
        title: 'NVIDIA TensorRT-LLM：C++ 极致编译图与原生 Dynamo 后端',
        subtitle: 'C++ In-Flight Batching · FP4/FP8 TensorRT 融合图 · cuBLASLt / FlashInfer',
        eli5: '如果说 Python 引擎主打灵巧百搭，TensorRT-LLM 就是把整个大模型焊死成 C++ 原生编译融合图——榨干每一滴 Blackwell 5 代 Tensor Core (NVFP4/FP8) 和 NVLink 硬件极限，并和 NVIDIA Dynamo / NIXL 无缝咬合！',
        kpis: [
          { k: '运行时内核', v: 'C++ Executor', s: 'In-Flight Batching 极低抖动', color: '#76b900' },
          { k: '低精度支持', v: 'NVFP4 / FP8', s: 'Blackwell SM100 原生加速', color: '#10b981' },
          { k: '融合算子栈', v: 'TRT + cuBLASLt', s: 'cuDNN · CUTLASS 4 · FlashInfer', color: '#38bdf8' },
          { k: 'OS 协同', v: 'Dynamo Native', s: '原生 NIXL PD 分离与宽 EP', color: '#f59e0b' }
        ],
        formula: `In-Flight Batching：请求级动态进出批次 + Chunked Context\nBlackwell 优势：原生 NVFP4 (block-16 微缩放) + 256 KiB TMEM 累加器 + 2-SM cta_group::2 协作\n集群通信：NCCL 2.25+ (NVLS SHARP) + NIXL 零拷贝 PD 交接`,
        deepPoints: [
          '<strong>极致尾延迟与峰值吞吐</strong>：C++ 执行器避免 Python GIL 抖动，在超大规模 GB200/GB300 NVL72 生产集群上常用于冲刺极限吞吐/时延帕累托前沿。',
          '<strong>与 Dynamo 深度共生</strong>：在 GTC 2026 同硬件 GB200 NVL72 DeepSeek-R1 基准中，配合 Dynamo PD 分离与宽 EP 达成最高 <strong>7×</strong> 吞吐跃升。'
        ]
      };
    }

    if (key === 'mindie') {
      return {
        badges: ['HUAWEI MINDIE', 'VLLM-ASCEND', 'CANN OPEN-SOURCE'],
        title: 'Huawei MindIE & vllm-ascend：昇腾全栈推理双轨引擎',
        subtitle: 'Ascend Graph (GE) + ATB / aclnn 算子库 + UnifiedBus / RoCE PD 分离',
        eli5: '昇腾生态同时提供“原厂赛车”和“社区通用车”：MindIE 是华为原生生产级推理引擎，深度绑定 GE 静态图与 ATB/aclnn；而 vllm-ascend 则让开发者用熟悉的 vLLM 接口通过 torch_npu 无缝跑在昇腾 910C / 950DT 上！',
        kpis: [
          { k: '双引擎路线', v: 'MindIE + vllm-ascend', s: '原生极致 + 社区零迁移成本', color: '#f97316' },
          { k: '底层算子栈', v: 'ATB / aclnn', s: '基于 AscendC 与 BiSheng 编译器', color: '#f59e0b' },
          { k: '达芬奇微架构', v: '1 AIC : 2 AIV', s: '910B/910C CV 分离 · 950 v3 SIMD+SIMT', color: '#ef4444' },
          { k: '集群互联栈', v: 'HCCL · UB / RoCE', s: 'UB-Mesh 多环 / 全路径路由', color: '#38bdf8' }
        ],
        formula: `软件栈：MindIE / vllm-ascend → torch_npu / MindSpore → CANN GE + ATB/aclnn → AscendCL → 达芬奇 AI Core\nHC 2025 里程碑：CANN 宣布全面开源，直接对齐 PyTorch、Triton、vLLM 与 verl 社区生态`,
        deepPoints: [
          '<strong>MindIE (Mind Inference Engine)</strong>：华为原生生产服务引擎，支持 PD 分离、Continuous Batching、投机解码与 ATB (Ascend Transformer Boost) 融合算子。',
          '<strong>vllm-ascend 官方硬件插件</strong>：社区维护的 vLLM 昇腾后端，将 PagedAttention 与 OpenAI 兼容接口无缝映射至 <code>torch_npu</code> 与 <code>aclnn</code>/ATB。',
          '<strong>面向昇腾 950DT 演进</strong>：达芬奇 v3 引入 <strong>SIMD + SIMT 双编程模型</strong>，并原生支持 MXFP4 (2 PF) / HiF8·FP8 (1 PF)，大幅降低 CUDA/Triton 算子迁移门槛。'
        ]
      };
    }

    return {
      badges: ['VLLM V1', 'PAGEDATTENTION', 'ECOSYSTEM KING'],
      title: 'vLLM V1：多进程零开销架构与 PagedAttention 事实标准',
      subtitle: 'API/EngineCore 进程解耦 · PagedAttention · Chunked Prefill · 原生 KVConnector',
      eli5: 'vLLM 首创 PagedAttention，像操作系统管理虚拟内存分页一样管理 KV Cache，把显存碎片率从 60%+ 压到 4% 以下；V1 架构更把前后端拆成独立多进程，彻底摆脱 Python 调度拖累，成为全球生态最广的开源推理底座。',
      kpis: [
        { k: '核心内存管理', v: 'PagedAttention', s: '非连续物理 KV 块分页表', color: '#38bdf8' },
        { k: 'V1 架构革新', v: 'Multiprocess', s: '零开销 EngineCore 循环解耦', color: '#10b981' },
        { k: '调度防卡顿', v: 'Chunked Prefill', s: '长 Prompt 切片与 Decode 混排', color: '#f59e0b' },
        { k: '外挂 KV 生态', v: 'KVConnector', s: '原生接入 LMCache / NIXL / Mooncake', color: '#a855f7' }
      ],
      formula: `PagedAttention：逻辑连续 Token → 物理离散 Block 映射（块内浪费 < 4%）\nV1 架构：Frontend API Process ⇄ (ZMQ/Shared Ring) ⇄ EngineCore Process\n统一接入：NVIDIA Dynamo · LMCache · Mooncake Store · FlashInfer · vllm-ascend`,
      deepPoints: [
        '<strong>生态兼容性最强</strong>：新模型发布几乎零日支持（Zero-Day Support），同时通过标准化 <code>KVConnector</code> 接口原生支持 LMCache、NVIDIA NIXL 与 Mooncake Store。',
        '<strong>四塔架构定位总览</strong>：<strong>vLLM V1</strong> 赢在全生态通用性；<strong>SGLang</strong> 擅长复杂前缀复用与结构化 Agent；<strong>TensorRT-LLM</strong> 冲刺 NVIDIA 硬件极限；<strong>MindIE / vllm-ascend</strong> 构筑全栈国产昇腾算力底座。'
      ]
    };
  }
};

// ============================================================================
// MODE 5: HETEROGENEOUS PD DISAGGREGATION POOL
// ============================================================================
const HETERO_COMBOS = {
  b200_6000d: {
    label: 'B200 Prefill + RTX 6000D Decode',
    pChip: 'NVIDIA B200 (SXM6)',
    pSpec: '2,250 TF BF16 · 4,500 TF FP8 · 9,000 TF FP4 稠密 · 180 GB HBM3e @ 8.0 TB/s',
    pColor: 0x76b900,
    pHex: '#76b900',
    dChip: 'NVIDIA RTX PRO 6000D',
    dSpec: '84 GB GDDR7 ECC @ 1.57 TB/s · 400W 风冷 · PCIe Gen5 ×16 (无 CoWoS/HBM 瓶颈)',
    dColor: 0x00f5d4,
    dHex: '#00f5d4',
    fabric: 'NIXL (UCX IB NDR <1ms / RoCE 1–3ms)',
    fabricCol: 0x38bdf8,
    fabricHex: '#38bdf8',
    computeRatio: '5.8× BF16 算力优势 (B200 2,250 vs 6000D 388 TF)',
    bwNote: 'RTX 6000D 用 400W GDDR7 风冷卡大批量承接内存带宽型 Decode，彻底绕开 CoWoS 产能与高价 HBM 成本墙',
    crossVendor: false,
    homoBarH: 2.3,
    heteroBarH: 1.25
  },
  a950pr_dt: {
    label: '昇腾 950PR Prefill + 950DT Decode',
    pChip: 'Huawei 昇腾 950PR',
    pSpec: 'Prefill & Recommendation 专用 SKU · HiBL 高容量内存 · 达芬奇 v3 SIMD+SIMT',
    pColor: 0xf97316,
    pHex: '#f97316',
    dChip: 'Huawei 昇腾 950DT',
    dSpec: '144 GB HiZQ 2.0 @ 4.0 TB/s (另有 96GB 风冷版) · 2 PF MXFP4 / 1 PF FP8 稠密',
    dColor: 0xe11d48,
    dHex: '#e11d48',
    fabric: 'UnifiedBus 2.0 (2.1 µs) / 400G UBoE · RoCE',
    fabricCol: 0xf59e0b,
    fabricHex: '#f59e0b',
    computeRatio: '芯片级原生分工：950PR 主攻计算/长文 Prefill · 950DT 4.0 TB/s HiZQ 2.0 主攻 Decode',
    bwNote: '华为 HC 2025 直接从芯片 SKU 层面践行 PD 分离哲学，用灵衢 UB 2.0 / UBoE 统一内存语义无缝交接 KV',
    crossVendor: false,
    homoBarH: 2.2,
    heteroBarH: 1.32
  },
  nv_ascend: {
    label: 'B200/H100 + 昇腾 950DT 跨厂异构池',
    pChip: 'NVIDIA B200 / H100 Prefill 池',
    pSpec: 'B200: 4.5 PF FP8 / 9 PF FP4 稠密 (8 TB/s) · 极速吞吐超长上下文预填充',
    pColor: 0x76b900,
    pHex: '#76b900',
    dChip: 'Huawei 昇腾 950DT Decode 池',
    dSpec: '144 GB HiZQ 2.0 @ 4.0 TB/s (或 Atlas 650E 96GB 风冷) · 原生 FP8/MXFP4',
    dColor: 0xf97316,
    dHex: '#f97316',
    fabric: 'Mooncake Transfer Engine (RoCE / TCP 跨厂标准以太网)',
    fabricCol: 0xa855f7,
    fabricHex: '#a855f7',
    computeRatio: '跨生态算力盘活：存量高端 NVIDIA 卡专打 Prefill · 高带宽昇腾 950DT 池承接大规模 Decode',
    bwNote: '通过开放标准 Mooncake Store / LMCache + RoCE 网络消除单一厂商锁定，统一 AI Gateway 路由调度',
    crossVendor: true,
    homoBarH: 2.35,
    heteroBarH: 1.38
  }
};

const modeHeteroPd = {
  id: 'hetero_pd',
  label: '⑤ 异构算力池 PD 分离混部',
  camera: [0.6, 6.8, 15.2],
  target: [0, 1.4, 0],
  controls: [
    {
      key: 'heteroCombo',
      label: '异构芯片 PD 混部组合',
      type: 'select',
      options: [
        { value: 'b200_6000d', label: 'B200 + RTX 6000D' },
        { value: 'a950pr_dt', label: '昇腾 950PR + 950DT' },
        { value: 'nv_ascend', label: 'NV + 昇腾跨厂异构' }
      ]
    }
  ],
  nodes: [
    { id: 'prefill_island', name: '算力密集型 Prefill 池', short: '高 FLOPS 芯片极速吞咽长上下文 Prompt', color: '#76b900', camera: [-8.5, 4.8, 9.2], target: [-4.8, 1.6, 0] },
    { id: 'kv_bridge', name: '跨池 KV 零拷贝桥接', short: 'NIXL / Mooncake Transfer · RDMA / UBoE', color: '#38bdf8', camera: [0, 4.5, 9.6], target: [0, 1.6, 0] },
    { id: 'decode_island', name: '带宽性价比型 Decode 池', short: '高带宽/低成本风冷卡承接海量并发生成', color: '#00f5d4', camera: [8.5, 4.8, 9.2], target: [4.8, 1.6, 0] },
    { id: 'tco_roofline', name: '异构 PD 黄金经济学', short: '算力/带宽解耦匹配 · 显著压低 $/Million Tokens', color: '#f59e0b', camera: [0, 4.0, 11.4], target: [0, 0.8, 3.2] }
  ],

  build(ctx) {
    const cb = HETERO_COMBOS[ctx.params.heteroCombo] || HETERO_COMBOS.b200_6000d;
    const ms = ctx.modeState;
    ms.packets = [];
    ms.fans = [];
    ms.explodeLayers = [];
    ms.dynLabels = [];

    ctx.setTelemetry(`HETEROGENEOUS PD POOL · ${cb.label} · ${cb.fabric}`);

    // --- LEFT ISLAND: Compute-Dense Prefill Pool ---
    const prefillGrp = new THREE.Group();
    prefillGrp.position.set(-5.0, 1.2, 0);
    const pPlinth = makeTierSlab(4.2, 0.34, 4.8, cb.pColor, 0.45);
    pPlinth.position.y = -0.7;
    prefillGrp.add(pPlinth);

    for (let i = 0; i < 2; i++) {
      const blade = makeComputeBlade(3.4, 0.72, 1.55, cb.pColor, true, MATS.finCopper);
      blade.group.position.set(0, 0.15, -1.05 + i * 2.1);
      prefillGrp.add(blade.group);
    }

    // Thick incoming prompt slab streams into Prefill Pool
    for (let i = 0; i < 2; i++) {
      const z = -1.05 + i * 2.1;
      const inCurve = createSmoothPipe([[-3.8, 0.3, z], [-2.5, 0.3, z], [-1.75, 0.2, z]], 0.09, MATS.accentMat(0xf59e0b, 0.65, 0.78));
      prefillGrp.add(inCurve.mesh);
      ms.packets.push(...spawnFlowPackets(prefillGrp, inCurve.curve, 4, 0.14, 0xfbbf24, 0.75, i * 0.4));
    }

    ctx.registerPickable(prefillGrp, 'prefill_island');
    ctx.rootGroup.add(prefillGrp);
    ms.explodeLayers.push({ obj: prefillGrp, baseX: -5.0, explodeX: -1.4 });

    // --- CENTER BRIDGE: NIXL / Mooncake RDMA / UBoE KV Transport ---
    const bridgeGrp = new THREE.Group();
    bridgeGrp.position.set(0, 1.35, 0);

    const switchBox = createBeveledBox(2.6, 0.92, 3.6, 0.12, 0.025, MATS.chassisDark);
    bridgeGrp.add(switchBox);
    const cages = createOSFPCageRow(6, 0.36, MATS, cb.fabricCol);
    cages.position.set(0, 0.08, 1.82);
    bridgeGrp.add(cages);

    // Optional Cross-Vendor Layout/Dtype Adapter Ring when NV + Ascend!
    if (cb.crossVendor) {
      const adapterRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.075, 12, 36), MATS.glowMat(0xa855f7, 1.0));
      adapterRing.rotation.y = Math.PI / 2;
      adapterRing.position.set(0, 0.85, 0);
      bridgeGrp.add(adapterRing);
      ms.adapterRing = adapterRing;
    }

    // High-speed KV transport fiber conduits across the bridge
    for (let i = 0; i < 3; i++) {
      const z = -1.1 + i * 1.1;
      const kvPipe = createSmoothPipe(
        [[-3.25, 0.0, z], [-1.2, 0.15, z * 0.8], [1.2, 0.15, z * 0.8], [3.25, 0.0, z]],
        0.062,
        MATS.accentMat(cb.fabricCol, 0.65, 0.85)
      );
      bridgeGrp.add(kvPipe.mesh);
      ms.packets.push(...spawnFlowPackets(bridgeGrp, kvPipe.curve, 5, 0.105, cb.fabricCol, 0.8, i * 0.3));
    }

    ctx.registerPickable(bridgeGrp, 'kv_bridge');
    ctx.rootGroup.add(bridgeGrp);
    ms.explodeLayers.push({ obj: bridgeGrp, baseX: 0, explodeX: 0 });

    // --- RIGHT ISLAND: Bandwidth-Cost-Optimized Decode Pool ---
    const decodeGrp = new THREE.Group();
    decodeGrp.position.set(5.0, 1.2, 0);
    const dPlinth = makeTierSlab(4.2, 0.34, 5.4, cb.dColor, 0.45);
    dPlinth.position.y = -0.7;
    decodeGrp.add(dPlinth);

    // 4 dense Decode cards (showing higher card concurrency & air-cooled axial fans for 6000D/950DT)
    for (let i = 0; i < 4; i++) {
      const z = -1.8 + i * 1.2;
      const blade = makeComputeBlade(3.2, 0.42, 0.86, cb.dColor, true, MATS.finAlum);
      blade.group.position.set(0, 0.06, z);
      decodeGrp.add(blade.group);

      // Spinning axial fan on rear of air-cooled decode nodes
      const fan = createAxialFan(0.22, 0.14, MATS);
      fan.group.rotation.y = Math.PI / 2;
      fan.group.position.set(1.68, 0.08, z);
      decodeGrp.add(fan.group);
      ms.fans.push(fan.rotor);

      // Parallel smooth emerald output token streams
      const outCurve = createSmoothPipe([[1.8, 0.08, z], [2.8, 0.08, z], [3.8, 0.08, z]], 0.036, MATS.accentMat(0x10b981, 0.6, 0.78));
      decodeGrp.add(outCurve.mesh);
      ms.packets.push(...spawnFlowPackets(decodeGrp, outCurve.curve, 3, 0.075, 0x34d399, 1.15, i * 0.25));
    }

    ctx.registerPickable(decodeGrp, 'decode_island');
    ctx.rootGroup.add(decodeGrp);
    ms.explodeLayers.push({ obj: decodeGrp, baseX: 5.0, explodeX: 1.4 });

    // --- FOREGROUND: 3D Economic $/Million Tokens Comparison Pedestal ---
    const ecoGrp = new THREE.Group();
    ecoGrp.position.set(0, 0.1, 3.6);
    const ecoSlab = makeTierSlab(5.4, 0.22, 1.7, 0xf59e0b, 0.55);
    ecoGrp.add(ecoSlab);

    // Bar 1: Homogeneous Flagship (higher $/M-Tok, wasted Prefill FLOPs during Decode)
    const barHomo = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, cb.homoBarH, 0.68),
      MATS.accentMat(0xf43f5e, 0.45, 0.88)
    );
    barHomo.position.set(-1.35, 0.12 + cb.homoBarH / 2, 0);
    // Bar 2: Heterogeneous PD Pool (dramatically lower $/M-Tok)
    const barHetero = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, cb.heteroBarH, 0.68),
      MATS.glowMat(0x10b981, 0.82)
    );
    barHetero.position.set(1.35, 0.12 + cb.heteroBarH / 2, 0);
    ecoGrp.add(barHomo, barHetero);

    ctx.registerPickable(ecoGrp, 'tco_roofline');
    ctx.rootGroup.add(ecoGrp);

    // 3D Labels
    const addTrackedLabel = (x, y, z, text, col, layerIdx) => {
      const lbl = ctx.addLabel([x, y, z], text, col);
      ms.dynLabels.push({ lbl, baseX: x, layerIdx });
    };
    addTrackedLabel(-5.0, 2.75, 0, `Prefill 池 · ${cb.pChip}`, cb.pHex, 0);
    addTrackedLabel(0, 2.85, 0, cb.fabric, cb.fabricHex, 1);
    addTrackedLabel(5.0, 2.75, 0, `Decode 池 · ${cb.dChip}`, cb.dHex, 2);
    ctx.addLabel([-1.35, 0.45 + cb.homoBarH, 3.6], '同构旗舰混跑 (高 $/M-Tok)', '#fb7185');
    ctx.addLabel([1.35, 0.45 + cb.heteroBarH, 3.6], '异构 PD 混部 (低 $/M-Tok ✓)', '#34d399');
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    if (!ms.packets) return;
    updateFlowPackets(ms.packets, t);
    if (ms.fans) {
      ms.fans.forEach((r) => { r.rotation.z -= 0.24; });
    }
    if (ms.adapterRing) {
      ms.adapterRing.rotation.x = t * 1.4;
    }
    const ex = ctx.explode;
    if (ms.explodeLayers) {
      ms.explodeLayers.forEach((l) => { l.obj.position.x = l.baseX + l.explodeX * ex; });
      ms.dynLabels.forEach((d) => {
        const l = ms.explodeLayers[d.layerIdx];
        if (l) d.lbl.pos.x = d.baseX + l.explodeX * ex;
      });
    }
  },

  getInspector(params, selectedId) {
    const cb = HETERO_COMBOS[params.heteroCombo] || HETERO_COMBOS.b200_6000d;
    const kpis = [
      { k: 'Prefill 算力池', v: cb.pChip.split(' ')[1] || cb.pChip, s: 'Compute-Bound 吞长文', color: cb.pHex },
      { k: 'Decode 带宽池', v: cb.dChip.replace('NVIDIA ', '').replace('Huawei ', ''), s: 'Memory-BW-Bound 并发吐字', color: cb.dHex },
      { k: 'KV 传输总线', v: cb.crossVendor ? 'Mooncake RDMA' : (params.heteroCombo === 'a950pr_dt' ? 'UB 2.0 / UBoE' : 'NIXL UCX'), s: '零拷贝跨池交接', color: cb.fabricHex },
      { k: '经济学目标', v: '↓ $/M Tokens', s: '精准匹配 Roofline 瓶颈', color: '#10b981' }
    ];

    if (selectedId === 'prefill_island') {
      return {
        badges: ['PREFILL ISLAND', 'COMPUTE-BOUND', 'HIGH FLOPS'],
        title: `算力密集型 Prefill 池：${cb.pChip}`,
        subtitle: cb.pSpec,
        eli5: 'Prefill 阶段是一次性把几千上万个输入 Token 做超大矩阵乘法，瓶颈 100% 在芯片峰值算力 (TFLOPS)。让高算力旗舰卡专职做 Prefill，可以把 Tensor Core / Cube 利用率拉满到极值，把首字延迟 (TTFT) 压到最低！',
        kpis,
        formula: `Prefill 算术强度 AI ≈ Prompt 长度 S >> 芯片 Roofline 拐点\n组合优势：${cb.computeRatio}`,
        deepPoints: [
          '<strong>避免算力浪费</strong>：如果用 B200 这种 9,000 TF FP4 / 2,250 TF BF16 的顶级算力卡去跑小 Batch Decode，超过 90% 的 Tensor Core 都在干等显存搬运权重。',
          '<strong>精准配比</strong>：由 Dynamo Planner 或 Mooncake Conductor 按实时 Prompt 长度与并发量动态决定 Prefill 池卡片数量。'
        ]
      };
    }

    if (selectedId === 'decode_island') {
      return {
        badges: ['DECODE ISLAND', 'BANDWIDTH-BOUND', 'COST-OPTIMIZED'],
        title: `带宽性价比型 Decode 池：${cb.dChip}`,
        subtitle: cb.dSpec,
        eli5: 'Decode 每吐一个字都要把整套模型权重 + 全部 KV Cache 从显存读一遍，瓶颈在「显存带宽/美元」和「显存容量/美元」而不是峰值算力！用高性价比 GDDR7 风冷卡或高带宽 Decode 专用卡承接生成，每百万 Token 成本直线跳水！',
        kpis,
        formula: `Decode 单步耗时 ≈ (模型权重大小 + Batch × KV_Cache) / 显存带宽\n核心价值：${cb.bwNote}`,
        deepPoints: [
          '<strong>RTX PRO 6000D 实测规格核验</strong>：单卡 84 GB GDDR7 ECC @ <strong>1.57 TB/s</strong>、400 W 风冷双槽 PCIe Gen5 ×16，无 CoWoS/HBM 供应瓶颈，8 卡节点即提供 672 GB 与 12.56 TB/s 聚合带宽。',
          '<strong>昇腾 950DT 实测规格核验</strong>：满血版搭载 <strong>144 GB HiZQ 2.0 @ 4.0 TB/s</strong>（另有 96 GB 风冷版），原生支持 MXFP4 (2 PF) / FP8·HiF8 (1 PF)，专为 Decode 与训练高带宽而生。'
        ]
      };
    }

    if (selectedId === 'kv_bridge') {
      return {
        badges: ['ZERO-COPY BRIDGE', 'RDMA / UBOE', 'CROSS-POOL'],
        title: `跨池 KV 传输桥接：${cb.fabric}`,
        subtitle: '让异构 PD 分离从纸面构想变成生产现实的神经干线',
        eli5: 'Prefill 池算完长文后，生成的 KV Cache 必须在几毫秒内跨越机架送进 Decode 池显存，否则省下的钱全被网络卡顿吃光。NIXL、Mooncake Transfer Engine 与华为 UB/UBoE 用零拷贝 RDMA 让跨池交接快到几乎无感！',
        kpis,
        formula: `已验证传输时延参照：\n• NVIDIA NIXL (IB NDR 400G)：< 1 ms (4K KV) · RoCE UCX：1–3 ms\n• Huawei UnifiedBus 2.0 域内：2.1 µs · 跨机 Scale-Out：400G UBoE / RoCE`,
        deepPoints: [
          '<strong>跨厂商异构的关键挑战</strong>：在 NVIDIA + 昇腾跨厂混部中，需通过标准以太网 RoCE / TCP（如 Mooncake Transfer Engine）并统一 KV 张量布局与量化格式（如 FP16/BF16 或标准化 FP8 块格式）完成无损交接。',
          '<strong>逐层异步流水掩盖时延</strong>：Prefill 每算完一层就立刻流式发送该层 KV，把传输时延隐藏在后续层的计算时间之内。'
        ]
      };
    }

    return {
      badges: ['HETEROGENEOUS PD', 'TOKEN ECONOMICS', 'ROOFLINE MATCH'],
      title: `异构算力池 PD 分离混部：${cb.label}`,
      subtitle: '用“算力卡吞 Prefill + 带宽性价比卡吐 Decode”打破同构集群的成本天花板',
      eli5: '用同一种最贵旗舰卡同时跑 Prefill 和 Decode，就像开着 F1 赛车去市区送外卖——既堵车又烧钱。把 F1 留在高速赛道专跑 Prefill，把大批高载重、低油耗的货车（RTX 6000D / 昇腾 950DT）用来跑 Decode，整体每百万 Token 成本断崖式下降！',
      kpis,
      formula: `Roofline 经济学法则：\n• Prefill 池优化目标：最大化 FLOPS / $ （算力密度优先）\n• Decode 池优化目标：最大化 (HBM/GDDR 带宽 & 容量) / $ （带宽与容量成本优先）\n注：具体 $/Million Tokens 降幅取决于实际采购单价、电价与并发负载特征（不虚构单一厂商报价）`,
      deepPoints: [
        `<strong>当前组合剖析</strong>：${cb.computeRatio}。`,
        `<strong>核心降本机理</strong>：${cb.bwNote}。`,
        '<strong>全栈闭环</strong>：异构 PD 混部必须配合 <strong>AI Gateway + Dynamo/Mooncake 路由 + NIXL/Transfer Engine 零拷贝传输</strong> 才能稳定达成严格 TTFT / TPOT SLO。'
      ]
    };
  }
};

// ============================================================================
// BOOTSTRAP LAB
// ============================================================================
createInfraLab({
  labId: 'sw_os',
  infraBase: '../infra/',
  accent: '#38bdf8',
  kicker: 'SOFTWARE FULL-STACK 3D LAB 02 · DISTRIBUTED INFERENCE OS',
  title: 'Token 工厂分布式推理操作系统 3D 实验室',
  initialParams: {
    trafficSpike: 'normal',
    nixlTransport: 'ib_ucx',
    mcScenario: 'normal',
    lmMode: 'prefix_hit',
    focusEngine: 'all',
    heteroCombo: 'b200_6000d'
  },
  modes: [
    modeNvidiaDynamo,
    modeMooncake,
    modeLMCache,
    modeEnginesCompare,
    modeHeteroPd
  ]
});
