import * as THREE from 'three';
import { createBeveledBox, createOSFPCageRow, createSmoothPipe } from '../utils/realisticParts.js';
import { createMaterials } from '../utils/materials.js';

// ============================================================================
// Virtual AI Data Center — 3 Core Networking Modes (Modes 2, 3, and 4)
//   Mode A (net_three_planes): ② 四网物理隔离全景
//   Mode B (net_rail_clos):    ③ Rail-Opt 轨优化与 Clos 组网
//   Mode C (net_roce_ib):      ④ RoCEv2 vs IB 调优与排障
// ============================================================================

const RAIL_COLORS = [
  0x00f5d4, // Rail 0 - Cyan
  0x38bdf8, // Rail 1 - Sky
  0x6366f1, // Rail 2 - Indigo
  0xa855f7, // Rail 3 - Violet
  0xf43f5e, // Rail 4 - Rose
  0xf59e0b, // Rail 5 - Amber
  0x10b981, // Rail 6 - Emerald
  0x84cc16  // Rail 7 - Lime
];

const RAIL_HEX = [
  '#00f5d4', '#38bdf8', '#6366f1', '#a855f7',
  '#f43f5e', '#f59e0b', '#10b981', '#84cc16'
];

const PLANE_META = {
  compute: {
    id: 'compute',
    name: '① 算力参数网 (Compute / RDMA Fabric)',
    short: '8× 400G/800G OSFP · IB / RoCEv2',
    colorHex: 0x00f5d4,
    colorCss: '#00f5d4'
  },
  storage: {
    id: 'storage',
    name: '② 存储专网 (Storage Fabric)',
    short: '2× 100G/200G · Lustre / 3FS / GPFS',
    colorHex: 0xa855f7,
    colorCss: '#a855f7'
  },
  frontend: {
    id: 'frontend',
    name: '③ 前端业务接入网 (Frontend / VPC / K8s)',
    short: '2× 25G/100G Bond · 双活 MLAG ToR',
    colorHex: 0x38bdf8,
    colorCss: '#38bdf8'
  },
  oob: {
    id: 'oob',
    name: '④ BMC 带外管理网 (OOB Management)',
    short: '1× 1G RJ45 · 独立管理交换机 + 堡垒机',
    colorHex: 0xf59e0b,
    colorCss: '#f59e0b'
  }
};

function fmtKB(kb) {
  if (kb >= 1000) return `${(kb / 1000).toFixed(2)} MB`;
  return `${Math.round(kb)} KB`;
}

function fmtGbps(gbps) {
  if (gbps >= 1000) return `${(gbps / 1000).toFixed(2)} Tb/s`;
  return `${gbps} Gb/s`;
}

// ----------------------------------------------------------------------------
// Helper: Verified Mode A (4-Plane Isolation) Bandwidth & Cable Math
// ----------------------------------------------------------------------------
function calcFourPlanesMath(portSpeed) {
  const speed = Number(portSpeed) === 800 ? 800 : 400;
  const computePorts = 8;
  const computePerPort = speed;
  const computeGbps = computePorts * computePerPort; // 3200 or 6400 Gb/s uni
  const computeGBsUni = computeGbps / 8;             // 400 or 800 GB/s uni

  const storagePorts = 2;
  const storagePerPort = speed === 800 ? 200 : 100;
  const storageGbps = storagePorts * storagePerPort; // 200 or 400 Gb/s
  const storageGBs = storageGbps / 8;                // 25 or 50 GB/s

  const frontendPorts = 2;
  const frontendPerPort = speed === 800 ? 100 : 25;
  const frontendGbps = frontendPorts * frontendPerPort; // 50 or 200 Gb/s
  const frontendGBs = frontendGbps / 8;                 // 6.25 or 25 GB/s

  const oobPorts = 1;
  const oobGbps = 1;

  const dataCablesPerServer = computePorts + storagePorts + frontendPorts + oobPorts; // 13
  const powerCordsPerServer = 6; // 3+3 redundant titanium PSUs
  const totalCablesPerServer = dataCablesPerServer + powerCordsPerServer; // 19
  const totalGbpsPerServer = computeGbps + storageGbps + frontendGbps + oobGbps;

  return {
    speed,
    computePorts,
    computePerPort,
    computeGbps,
    computeGBsUni,
    storagePorts,
    storagePerPort,
    storageGbps,
    storageGBs,
    frontendPorts,
    frontendPerPort,
    frontendGbps,
    frontendGBs,
    oobPorts,
    oobGbps,
    dataCablesPerServer,
    powerCordsPerServer,
    totalCablesPerServer,
    totalGbpsPerServer
  };
}

// ----------------------------------------------------------------------------
// Helper: Verified Mode B (Rail-Optimized Clos Fat-Tree) Switch & Optics BOM
// ----------------------------------------------------------------------------
function calcClosBom(clusterGpus, topoMode, oversub, portSpeed) {
  const gpus = Number(clusterGpus) || 256;
  const ov = Number(oversub) || 1;
  const speed = Number(portSpeed) === 800 ? 800 : 400;
  const radix = 64;
  const nServers = gpus / 8;
  const is3Tier = gpus > 2048;

  const downPortsPerLeaf = Math.floor((radix * ov) / (ov + 1)); // 1:1->32, 2:1->42, 4:1->51
  const upPortsPerLeaf = radix - downPortsPerLeaf;              // 1:1->32, 2:1->22, 4:1->13
  const leavesPerRail = Math.ceil(nServers / downPortsPerLeaf);
  const totalLeaves = 8 * leavesPerRail;
  const activeUplinks = Math.ceil(gpus / ov);

  // Port-conserving 64-port Clos counts:
  //   2-Tier (<= 2048 GPUs): Spine uses all 64 ports down -> ceil(activeUplinks / 64), min 4 for cross-rail HA
  //   3-Tier (> 2048 GPUs):  Spine uses 32 down + 32 up -> ceil(activeUplinks / 32); Super-Spine uses 64 down -> ceil(activeUplinks / 64)
  //   (If Spine/Super-Spine deploy 128-port director chassis, chassis count halves to 128 Spines + 64 Super-Spines @ 8192 1:1!)
  let totalSpines;
  let totalSuperSpines;
  if (is3Tier) {
    totalSpines = Math.ceil(activeUplinks / 32);
    totalSuperSpines = Math.ceil(activeUplinks / 64);
  } else {
    totalSpines = (leavesPerRail === 1 && topoMode === 'rail')
      ? Math.max(4, Math.ceil(activeUplinks / 64))
      : Math.max(4, Math.ceil(activeUplinks / 64));
    totalSuperSpines = 0;
  }

  const totalSwitches = totalLeaves + totalSpines + totalSuperSpines;
  const directorSpines128 = is3Tier ? Math.ceil(totalSpines / 2) : totalSpines;
  const directorSuperSpines128 = is3Tier ? Math.ceil(totalSuperSpines / 2) : 0;

  const serverToLeafOptics = gpus * 2;
  const leafToSpineOptics = activeUplinks * 2;
  const spineToSuperOptics = is3Tier ? activeUplinks * 2 : 0;
  const totalTransceivers = serverToLeafOptics + leafToSpineOptics + spineToSuperOptics;

  const totalBisectionTbps = ((gpus * speed) / ov) / 1000;
  const suCount = Math.max(1, Math.ceil(gpus / 256));
  const hopCount = topoMode === 'rail'
    ? (gpus <= 256 ? 1 : (is3Tier ? 5 : 3))
    : (is3Tier ? 5 : 3);
  const suAllReduceHops = topoMode === 'rail' ? 1 : 3;

  return {
    gpus,
    nServers,
    ov,
    speed,
    radix,
    is3Tier,
    suCount,
    downPortsPerLeaf,
    upPortsPerLeaf,
    leavesPerRail,
    totalLeaves,
    activeUplinks,
    totalSpines,
    totalSuperSpines,
    totalSwitches,
    directorSpines128,
    directorSuperSpines128,
    serverToLeafOptics,
    leafToSpineOptics,
    spineToSuperOptics,
    totalTransceivers,
    totalBisectionTbps,
    hopCount,
    suAllReduceHops
  };
}

// ----------------------------------------------------------------------------
// Helper: Verified Mode C (RoCEv2 vs InfiniBand BDP & Headroom Math)
// ----------------------------------------------------------------------------
function calcRoceIbMath(netMode, rttUs, portSpeed) {
  const speed = Number(portSpeed) === 800 ? 800 : 400;
  const rtt = Number(rttUs) || 10;
  const bwGBs = speed / 8;                   // 50 GB/s @ 400G, 100 GB/s @ 800G
  const bdpKB = bwGBs * rtt;                 // 1 GB/s * 1 us = 1 KB!
  const pfcHeadroomKB = Math.round(bdpKB * 1.4);
  const kMinKB = Math.max(80, Math.round(bdpKB * 0.4));
  const kMaxKB = Math.max(kMinKB + 120, Math.round(bdpKB * 1.1));

  const profiles = {
    roce_raw: {
      name: 'RoCEv2 裸跑模式 (无 PFC/ECN + ECMP 哈希碰撞)',
      short: 'ROCE RAW · DROP COLLAPSE',
      goodputPct: 28,
      effectiveGBs: +(bwGBs * 0.28).toFixed(1),
      dropRate: '3.8% (Go-Back-N 雪崩)',
      pfcStatus: 'OFF (队列溢出硬丢包)',
      routing: '静态 ECMP (大象流碰撞 Spine #0)',
      badge: '⚠️ PACKET DROP · GO-BACK-N',
      color: '#f43f5e',
      bufferTarget: 0.99
    },
    roce_pfc_deadlock: {
      name: 'RoCEv2 仅开 PFC 且阈值配错 (队头阻塞 / 死锁风暴)',
      short: 'PFC STORM · HOL BLOCKING',
      goodputPct: 16,
      effectiveGBs: +(bwGBs * 0.16).toFixed(1),
      dropRate: '0% (但全网被 PAUSE 冻僵)',
      pfcStatus: '⚠️ XOFF 风暴反压上游 (误杀无辜流)',
      routing: '静态 ECMP + 缺 ECN 提前降速',
      badge: '🚨 PFC PAUSE STORM · DEADLOCK',
      color: '#ef4444',
      bufferTarget: 0.91
    },
    roce_tuned: {
      name: 'RoCEv2 满血调优 (DCQCN/ECN + Packet Spraying)',
      short: 'ROCE TUNED · ECN + SPRAY',
      goodputPct: 95,
      effectiveGBs: +(bwGBs * 0.95).toFixed(1),
      dropRate: '0.00% (队列稳控在 K_min~K_max)',
      pfcStatus: '兜底待命 (0 触发，ECN 提前控速)',
      routing: '逐包喷洒 Packet Spraying (4 路满载)',
      badge: '✓ ROCE TUNED · 95% LINE RATE',
      color: '#00f5d4',
      bufferTarget: 0.50
    },
    ib_ar: {
      name: 'InfiniBand 原生无损 (Credit 流控 + 硬件自适应路由 AR)',
      short: 'INFINIBAND · CREDIT + AR',
      goodputPct: 98,
      effectiveGBs: +(bwGBs * 0.98).toFixed(1),
      dropRate: '0.00% (物理级永不丢包)',
      pfcStatus: '原生逐跳 Credit 授权 (无需 PFC)',
      routing: '硬件自适应路由 AR (亚微秒绕开拥塞)',
      badge: '⚡ INFINIBAND · ZERO DROP + AR',
      color: '#10b981',
      bufferTarget: 0.33
    }
  };

  const p = profiles[netMode] || profiles.roce_raw;
  return {
    speed,
    rtt,
    bwGBs,
    bdpKB,
    pfcHeadroomKB,
    kMinKB,
    kMaxKB,
    ...p
  };
}

// ============================================================================
// Factory Export: createNetworkingModes(mats)
// ============================================================================
export function createNetworkingModes(mats) {
  const M = mats || createMaterials();

  // --------------------------------------------------------------------------
  // Helper: Build a crisp 1U/2U Switch Chassis with CNC bevel + OSFP cage row
  // --------------------------------------------------------------------------
  function buildSwitchUnit(w, h, d, accentHex, osfpCount, osfpFace = '+z', dim = false) {
    const grp = new THREE.Group();
    const bodyMat = dim
      ? new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.25, transparent: true, opacity: 0.22 })
      : M.anodizedObsidian;
    const body = createBeveledBox(w, h, d, 0.04, 0.012, bodyMat);
    grp.add(body);

    const stripMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: dim ? 0.05 : 0.72,
      roughness: 0.25,
      transparent: dim,
      opacity: dim ? 0.2 : 1.0
    });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.14, 0.025), stripMat);
    if (osfpFace === '+z') {
      strip.position.set(0, h * 0.32, d * 0.505);
    } else if (osfpFace === '-x') {
      strip.rotation.y = -Math.PI / 2;
      strip.position.set(-w * 0.505, h * 0.32, 0);
    } else {
      strip.rotation.y = Math.PI / 2;
      strip.position.set(w * 0.505, h * 0.32, 0);
    }
    grp.add(strip);

    if (osfpCount > 0 && !dim) {
      const span = osfpFace === '+z' ? w * 0.84 : d * 0.84;
      const pitch = span / osfpCount;
      const cages = createOSFPCageRow(osfpCount, pitch, M, accentHex);
      cages.scale.set(1, Math.min(2.2, (h * 0.52) / 0.052), 1);
      if (osfpFace === '+z') {
        cages.position.set(0, -h * 0.08, d * 0.45);
      } else if (osfpFace === '-x') {
        cages.rotation.y = -Math.PI / 2;
        cages.position.set(-w * 0.45, -h * 0.08, 0);
      } else {
        cages.rotation.y = Math.PI / 2;
        cages.position.set(w * 0.45, -h * 0.08, 0);
      }
      grp.add(cages);
    }

    return { group: grp, stripMat };
  }

  // ==========================================================================
  // MODE A: ② 四网物理隔离全景 (id: 'net_three_planes')
  // ==========================================================================
  const modeFourPlanes = {
    id: 'net_three_planes',
    label: '② 四网物理隔离全景',
    camera: [1.6, 5.8, 14.8],
    target: [0.2, 2.7, 0.0],
    controls: [
      {
        key: 'planeFilter',
        type: 'select',
        label: '物理网络平面过滤 (单网透视)',
        options: [
          { value: 'all', label: '四网全显' },
          { value: 'compute', label: '仅算力网' },
          { value: 'storage', label: '仅存储网' },
          { value: 'frontend', label: '仅业务网' },
          { value: 'oob', label: '仅 BMC 带外' }
        ]
      },
      {
        key: 'portSpeed',
        type: 'select',
        label: '算力网单口速率代际',
        options: [
          { value: 400, label: '400G NDR/RoCE' },
          { value: 800, label: '800G XDR/UEC' }
        ]
      }
    ],
    nodes: [
      { id: 'ai_racks', name: '2× 42U AI 机柜后视 (19 根线/台)', short: '4× 8-GPU 节点后部 OSFP + 冗余电源', color: '#94a3b8', camera: [-4.5, 4.6, 9.8], target: [-3.8, 2.7, 0] },
      { id: 'plane_compute', name: '① 算力参数网 (RDMA Fabric)', short: '8× 400G/800G OSFP · 专跑集合通信', color: '#00f5d4', camera: [3.2, 2.8, 9.5], target: [2.8, 1.5, 0] },
      { id: 'plane_storage', name: '② 存储专网 (Lustre / 3FS)', short: '2× 100G/200G · 模型加载与异步 CKPT', color: '#a855f7', camera: [3.2, 4.2, 9.5], target: [2.8, 2.9, 0] },
      { id: 'plane_frontend', name: '③ 前端业务网 (VPC / K8s MLAG)', short: '2× 25G/100G Bond · 双活 ToR 接入', color: '#38bdf8', camera: [3.2, 5.4, 9.5], target: [2.8, 4.2, 0] },
      { id: 'plane_oob', name: '④ BMC 带外管理网 (OOB 物理隔离)', short: '1× 1G RJ45 · OS 宕机仍可硬重启', color: '#f59e0b', camera: [3.4, 6.4, 9.6], target: [2.8, 5.4, 0] }
    ],

    build(ctx) {
      const { rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
      const planeFilter = params.planeFilter || 'all';
      const portSpeed = Number(params.portSpeed) === 800 ? 800 : 400;
      const m = calcFourPlanesMath(portSpeed);
      const ms = ctx.modeState;

      ms.explodeParts = [];
      ms.packets = [];
      ms.oobHeartbeat = [];

      const isPlaneActive = (pid) => planeFilter === 'all' || planeFilter === pid;
      const regExplode = (obj, dx, dy, dz) => {
        ms.explodeParts.push({ obj, base: obj.position.clone(), delta: new THREE.Vector3(dx, dy, dz) });
      };

      // --- Floor Raised-Tile Data Center Plinth ---
      const floor = makeBox(14.8, 0.14, 6.6, 0x0b1324, { roughness: 0.65, metalness: 0.25, wireframeEdge: true, edgeColor: 0x1e3a5f });
      floor.position.set(0.2, -0.07, 0);
      rootGroup.add(floor);

      // Overhead Fiber Cable Ladder / Tray between Racks and Switch Tower
      const ladderGrp = new THREE.Group();
      const railF = makeBox(8.6, 0.08, 0.08, 0xfbbf24, { roughness: 0.35, metalness: 0.55 });
      railF.position.set(0.0, 5.95, 0.9);
      const railB = makeBox(8.6, 0.08, 0.08, 0xfbbf24, { roughness: 0.35, metalness: 0.55 });
      railB.position.set(0.0, 5.95, -0.9);
      ladderGrp.add(railF, railB);
      for (let i = 0; i < 11; i++) {
        const rung = makeBox(0.07, 0.05, 1.85, 0xd97706, { roughness: 0.4, metalness: 0.5 });
        rung.position.set(-4.0 + i * 0.8, 5.93, 0);
        ladderGrp.add(rung);
      }
      rootGroup.add(ladderGrp);
      regExplode(ladderGrp, 0, 1.0, 0);

      // --- LEFT: 2× Realistic Open-Rear 42U AI Server Racks ---
      // Positioned at z = -1.35 and z = +1.35 on the left (x = -4.2), open rear facing +X toward switch banks!
      const rackZs = [-1.45, 1.45];
      const serverPorts = []; // store world exit positions for each of the 4 servers

      const racksGrp = new THREE.Group();
      rootGroup.add(racksGrp);
      regExplode(racksGrp, -1.2, 0, 0);

      rackZs.forEach((rz, rIdx) => {
        const rackGrp = new THREE.Group();
        rackGrp.position.set(-4.2, 0, rz);
        racksGrp.add(rackGrp);

        // 42U Rack Structural Frame (4 steel posts + top/bottom caps)
        const rW = 2.0;
        const rH = 5.4;
        const rD = 2.25;
        const postGeo = new THREE.BoxGeometry(0.11, rH, 0.11);
        [[-rW / 2, -rD / 2], [rW / 2, -rD / 2], [-rW / 2, rD / 2], [rW / 2, rD / 2]].forEach(([px, pz]) => {
          const post = new THREE.Mesh(postGeo, M.rackFrame);
          post.position.set(px, rH / 2, pz);
          rackGrp.add(post);
        });
        const topCap = createBeveledBox(rW + 0.16, 0.16, rD + 0.16, 0.04, 0.012, M.rackFrame);
        topCap.position.set(0, rH + 0.08, 0);
        const botCap = createBeveledBox(rW + 0.16, 0.18, rD + 0.16, 0.04, 0.012, M.rackFrame);
        botCap.position.set(0, 0.09, 0);
        // Subtle front perforated bezel panel on -X face
        const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, rH - 0.2, rD - 0.12), M.bezelVent);
        frontPanel.position.set(-rW / 2 - 0.02, rH / 2, 0);
        // Vertical 3-Phase Rack PDU Busbar along rear edge (+X, -Z corner)
        const pduBar = createBeveledBox(0.14, rH - 0.4, 0.16, 0.02, 0.008, M.copper);
        pduBar.position.set(rW / 2 - 0.06, rH / 2, -rD / 2 + 0.12);
        rackGrp.add(topCap, botCap, frontPanel, pduBar);
        registerPickable(rackGrp, 'ai_racks');

        // 2× 8-GPU 8U AI Servers per rack (4 servers total across 2 racks!)
        const serverYs = [1.45, 3.65];
        serverYs.forEach((sy, sIdx) => {
          const srv = new THREE.Group();
          srv.position.set(0, sy, 0);
          rackGrp.add(srv);

          // Main 8U Server Chassis
          const chassis = createBeveledBox(rW - 0.18, 1.55, rD - 0.24, 0.04, 0.014, M.anodizedObsidian);
          srv.add(chassis);

          // Rear brushed steel I/O faceplate facing +X
          const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.44, rD - 0.34), M.chassisSteel);
          rearPlate.position.set((rW - 0.18) / 2 + 0.015, 0, 0);
          srv.add(rearPlate);

          const rx = (rW - 0.18) / 2 + 0.05;

          // (1) Compute RDMA Bank: 8× 400G/800G OSFP cages along upper rear
          const computeCages = createOSFPCageRow(8, 0.18, M, PLANE_META.compute.colorHex);
          computeCages.rotation.y = Math.PI / 2;
          computeCages.scale.set(1, 1.85, 1);
          computeCages.position.set(rx - 0.04, 0.42, 0.05);
          srv.add(computeCages);

          // (2) Storage Bank: 2× 100G/200G OSFP/QSFP cages
          const storageCages = createOSFPCageRow(2, 0.22, M, PLANE_META.storage.colorHex);
          storageCages.rotation.y = Math.PI / 2;
          storageCages.scale.set(1, 1.75, 1);
          storageCages.position.set(rx - 0.04, 0.02, -0.42);
          srv.add(storageCages);

          // (3) Frontend VPC/K8s Bank: 2× 25G/100G Bond cages
          const feCages = createOSFPCageRow(2, 0.20, M, PLANE_META.frontend.colorHex);
          feCages.rotation.y = Math.PI / 2;
          feCages.scale.set(1, 1.65, 1);
          feCages.position.set(rx - 0.04, 0.02, 0.22);
          srv.add(feCages);

          // (4) BMC OOB Dedicated 1G RJ45 Port + pulsing amber LED
          const bmcJack = makeBox(0.09, 0.13, 0.13, 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.75 });
          bmcJack.position.set(rx, 0.02, 0.68);
          srv.add(bmcJack);
          ms.oobHeartbeat.push(bmcJack);

          // (5) Bottom 6× Redundant 3kW Titanium PSUs + 6 Power Cord stubs to Rack PDU!
          for (let p = 0; p < 6; p++) {
            const pz = -0.72 + p * 0.285;
            const psu = createBeveledBox(0.18, 0.26, 0.22, 0.02, 0.008, M.brushedDarkMetal);
            psu.position.set(rx - 0.06, -0.46, pz);
            srv.add(psu);
            const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.14), M.copper);
            handle.position.set(rx + 0.04, -0.46, pz);
            srv.add(handle);

            // Power cord from PSU stub into vertical rack PDU
            const cord = createSmoothPipe(
              [
                [rx + 0.05, -0.46, pz],
                [rx + 0.24, -0.52, pz * 0.55 - 0.35],
                [rW / 2 - 0.02, -0.48, -rD / 2 + 0.14]
              ],
              0.017,
              M.darkPlastic
            );
            srv.add(cord.mesh);
          }

          registerPickable(srv, 'ai_racks');

          // Save world exit points for each of the 4 planes on this server
          const wx = -4.2 + rx + 0.06;
          const wy = sy;
          serverPorts.push({
            rackIdx: rIdx,
            srvIdx: sIdx,
            compute: new THREE.Vector3(wx, wy + 0.42, rz + 0.05),
            storage: new THREE.Vector3(wx, wy + 0.02, rz - 0.42),
            frontend: new THREE.Vector3(wx, wy + 0.02, rz + 0.22),
            oob: new THREE.Vector3(wx, wy + 0.02, rz + 0.68)
          });
        });

        addLabel([-4.2, 5.85, rz], `42U AI 机柜 #${rIdx + 1} (后视开盖)`, '#cbd5e1');
      });

      // --- RIGHT: 4 Physically Isolated Switch Zones ---
      const switchTowerGrp = new THREE.Group();
      rootGroup.add(switchTowerGrp);
      regExplode(switchTowerGrp, 1.35, 0, 0);

      // Zone 1: Compute RDMA Rail Leaf Switches (Bottom, Cyan #00f5d4)
      const compActive = isPlaneActive('compute');
      const compGrp = new THREE.Group();
      compGrp.position.set(4.1, 1.15, 0);
      switchTowerGrp.add(compGrp);
      regExplode(compGrp, 0, -0.55, 0);

      const compLeafA = buildSwitchUnit(2.6, 0.42, 3.8, PLANE_META.compute.colorHex, 16, '-x', !compActive);
      compLeafA.group.position.set(0, -0.32, 0);
      const compLeafB = buildSwitchUnit(2.6, 0.42, 3.8, PLANE_META.compute.colorHex, 16, '-x', !compActive);
      compLeafB.group.position.set(0, 0.32, 0);
      compGrp.add(compLeafA.group, compLeafB.group);
      registerPickable(compGrp, 'plane_compute');

      // Zone 2: Storage Fabric Leaf + NVMe All-Flash Shelf (Mid-Lower, Violet #a855f7)
      const storActive = isPlaneActive('storage');
      const storGrp = new THREE.Group();
      storGrp.position.set(4.2, 2.75, -0.35);
      switchTowerGrp.add(storGrp);
      regExplode(storGrp, 0, 0.05, -0.35);

      const storLeaf = buildSwitchUnit(2.4, 0.42, 2.8, PLANE_META.storage.colorHex, 8, '-x', !storActive);
      storGrp.add(storLeaf.group);
      // NVMe All-Flash Lustre/3FS array backing the Storage Leaf
      const nvmeBox = createBeveledBox(0.95, 0.85, 2.5, 0.04, 0.012, storActive ? M.purpleAccent : M.rackFrameXray);
      nvmeBox.position.set(1.75, 0, 0);
      storGrp.add(nvmeBox);
      registerPickable(storGrp, 'plane_storage');

      // Zone 3: Frontend VPC/K8s Dual-Homed MLAG ToR Pair (Mid-Upper, Blue #38bdf8)
      const feActive = isPlaneActive('frontend');
      const feGrp = new THREE.Group();
      feGrp.position.set(4.1, 4.15, 0.15);
      switchTowerGrp.add(feGrp);
      regExplode(feGrp, 0, 0.55, 0.25);

      const torA = buildSwitchUnit(2.3, 0.34, 1.45, PLANE_META.frontend.colorHex, 8, '-x', !feActive);
      torA.group.position.set(0, 0, -0.92);
      const torB = buildSwitchUnit(2.3, 0.34, 1.45, PLANE_META.frontend.colorHex, 8, '-x', !feActive);
      torB.group.position.set(0, 0, 0.92);
      feGrp.add(torA.group, torB.group);
      // MLAG Peer-Link between ToR-A and ToR-B
      const peerLink = makeTube(
        [[4.1, 4.15, -0.18], [4.55, 4.28, 0.15], [4.1, 4.15, 0.48]],
        0.04,
        PLANE_META.frontend.colorHex,
        feActive ? 0.9 : 0.12
      );
      rootGroup.add(peerLink.mesh);
      registerPickable(feGrp, 'plane_frontend');

      // Zone 4: BMC OOB Management Switch + Air-Gapped Bastion Host (Top, Amber #f59e0b)
      const oobActive = isPlaneActive('oob');
      const oobGrp = new THREE.Group();
      oobGrp.position.set(4.2, 5.42, 0.65);
      switchTowerGrp.add(oobGrp);
      regExplode(oobGrp, 0, 1.1, 0.55);

      const oobSw = buildSwitchUnit(2.1, 0.32, 2.2, PLANE_META.oob.colorHex, 6, '-x', !oobActive);
      oobGrp.add(oobSw.group);
      // Bastion Jump Host with amber isolation cage
      const bastion = makeBox(1.0, 0.56, 1.3, 0xf59e0b, {
        emissive: 0xd97706,
        emissiveIntensity: oobActive ? 0.42 : 0.05,
        opacity: oobActive ? 0.88 : 0.15,
        wireframeEdge: true,
        edgeColor: 0xfef08a
      });
      bastion.position.set(1.65, 0.12, 0);
      oobGrp.add(bastion);
      if (oobActive) ms.oobHeartbeat.push(bastion);
      registerPickable(oobGrp, 'plane_oob');

      // --- Sweeping Color-Coded Cable Bundles & Animated Packets ---
      const addCable = (planeId, pts, radius, pktSpeed, pktCount, pickId) => {
        const active = isPlaneActive(planeId);
        const col = PLANE_META[planeId].colorHex;
        const { mesh, curve } = makeTube(pts, active ? radius : radius * 0.55, col, active ? 0.86 : 0.08);
        rootGroup.add(mesh);
        registerPickable(mesh, pickId);

        if (active) {
          for (let i = 0; i < pktCount; i++) {
            const pkt = makePulsePacket(radius * 1.85, col);
            rootGroup.add(pkt);
            ms.packets.push({
              mesh: pkt,
              curve,
              offset: (i / pktCount) + Math.random() * 0.25,
              speed: pktSpeed,
              reverse: i % 2 === 1 && planeId !== 'oob'
            });
          }
        }
      };

      serverPorts.forEach((sp, idx) => {
        // 1. Compute Plane: 2 thick trunk bundles per server (representing 8× OSFP rails) -> Compute Leaves
        [-0.32, 0.32].forEach((dzOff, bIdx) => {
          const src = sp.compute.clone().add(new THREE.Vector3(0, 0, dzOff));
          const dstY = bIdx === 0 ? 0.85 : 1.47;
          const dstZ = -1.45 + idx * 0.92 + (bIdx === 0 ? -0.14 : 0.14);
          const pts = [
            src,
            new THREE.Vector3(-1.85, src.y - 0.15, src.z * 0.92),
            new THREE.Vector3(0.15, 0.85 + bIdx * 0.48, (src.z + dstZ) * 0.5),
            new THREE.Vector3(2.8, dstY, dstZ)
          ];
          addCable('compute', pts, 0.056, 0.56, 3, 'plane_compute');
        });

        // 2. Storage Plane: 2× 100G/200G violet trunk -> Storage Leaf
        const storDstZ = -1.25 + idx * 0.62;
        const storPts = [
          sp.storage,
          new THREE.Vector3(-1.6, sp.storage.y + 0.35, sp.storage.z - 0.15),
          new THREE.Vector3(0.6, 2.55, (sp.storage.z + storDstZ) * 0.5),
          new THREE.Vector3(2.95, 2.75, storDstZ)
        ];
        addCable('storage', storPts, 0.042, 0.38, 2, 'plane_storage');

        // 3. Frontend Plane: Dual-homed Bond (1 cable to ToR-A, 1 cable to ToR-B!)
        const feDstA = new THREE.Vector3(2.95, 4.15, -0.77 + (idx - 1.5) * 0.18);
        const feDstB = new THREE.Vector3(2.95, 4.15, 1.07 + (idx - 1.5) * 0.18);
        addCable(
          'frontend',
          [
            sp.frontend,
            new THREE.Vector3(-1.5, sp.frontend.y + 0.65, sp.frontend.z),
            new THREE.Vector3(0.8, 4.05, (sp.frontend.z + feDstA.z) * 0.5),
            feDstA
          ],
          0.032,
          0.32,
          1,
          'plane_frontend'
        );
        addCable(
          'frontend',
          [
            sp.frontend.clone().add(new THREE.Vector3(0, -0.06, 0.14)),
            new THREE.Vector3(-1.4, sp.frontend.y + 0.55, sp.frontend.z + 0.2),
            new THREE.Vector3(0.9, 4.25, (sp.frontend.z + feDstB.z) * 0.5),
            feDstB
          ],
          0.032,
          0.32,
          1,
          'plane_frontend'
        );

        // 4. BMC OOB Plane: 1× 1G RJ45 amber cable routed via overhead tray to isolated OOB Switch
        const oobDstZ = 0.05 + idx * 0.42;
        addCable(
          'oob',
          [
            sp.oob,
            new THREE.Vector3(-2.1, 5.45, sp.oob.z),
            new THREE.Vector3(0.4, 5.75, (sp.oob.z + oobDstZ) * 0.5),
            new THREE.Vector3(3.12, 5.42, oobDstZ)
          ],
          0.024,
          0.22,
          1,
          'plane_oob'
        );
      });

      // --- 3D Projected Labels ---
      addLabel([-4.1, 0.45, 2.75], `每台 8-GPU 服务器后部: 13 数据/管理线 + 6 电源线 = 19 根`, '#e2e8f0');
      if (compActive) addLabel([4.2, 2.02, 0.0], `① 算力参数网 · 8×${portSpeed}G (${fmtGbps(m.computeGbps)}/台)`, '#00f5d4');
      if (storActive) addLabel([4.6, 3.38, -0.35], `② 存储专网 · 2×${m.storagePerPort}G (Lustre/3FS)`, '#a855f7');
      if (feActive) addLabel([4.2, 4.72, 0.15], `③ 前端业务网 · 2×${m.frontendPerPort}G 双活 MLAG`, '#38bdf8');
      if (oobActive) addLabel([4.6, 6.08, 0.65], `④ BMC 带外管理网 · 1×1G 物理隔离 + 堡垒机`, '#f59e0b');

      ctx.setTelemetry(
        `4-PLANE ISOLATION · ${portSpeed}G GEN · ${fmtGbps(m.computeGbps)} COMPUTE + ${m.storageGbps}G STOR + ${m.frontendGbps}G FE + 1G OOB · 19 CABLES/NODE`
      );
    },

    update(ctx, t) {
      const ms = ctx.modeState;
      for (const p of ms.explodeParts || []) {
        p.obj.position.copy(p.base).addScaledVector(p.delta, ctx.explode);
      }
      for (const pk of ms.packets || []) {
        let u = (t * pk.speed + pk.offset) % 1;
        if (pk.reverse) u = 1 - u;
        pk.curve.getPoint(u, pk.mesh.position);
        pk.mesh.scale.setScalar(0.95 + 0.22 * Math.sin(t * 7 + pk.offset * 12));
      }
      // Subtle BMC out-of-band heartbeat pulse (proves management plane stays alive 24/7!)
      const pulse = 0.42 + 0.36 * Math.sin(t * 3.8);
      for (const b of ms.oobHeartbeat || []) {
        if (b.material) b.material.emissiveIntensity = pulse;
      }
    },

    getInspector(params, selectedId) {
      const planeFilter = params.planeFilter || 'all';
      const portSpeed = Number(params.portSpeed) === 800 ? 800 : 400;
      const m = calcFourPlanesMath(portSpeed);

      const focusMap = {
        ai_racks: '聚焦【8-GPU 服务器后部面板】：1 台 AI 服务器背后至少拖着 13 根网线/光纤 + 6 根高功率电源线 = 19 根物理线缆！',
        plane_compute: `聚焦【算力参数网 RDMA】：8× ${portSpeed}G OSFP 直连 GPU PCIe Switch，提供 ${fmtGbps(m.computeGbps)} (${m.computeGBsUni} GB/s 单向) 专属集合通信带宽。`,
        plane_storage: `聚焦【存储专网 Storage】：2× ${m.storagePerPort}G 独立接入 Lustre / 3FS / GPFS 全闪存集群，避免 Checkpoint 写盘抢占训练 All-Reduce 带宽。`,
        plane_frontend: `聚焦【前端业务接入网】：2× ${m.frontendPerPort}G Bond 双归属 MLAG/MC-LAG ToR，承载 API 推理流量、SSH、K8s 控制面与监控日志。`,
        plane_oob: '聚焦【BMC 带外管理网】：1× 1G RJ45 物理隔离直通 BMC/IPMI 芯片与独立堡垒机——哪怕操作系统内核崩溃死机，也能远程硬重启与重装系统！'
      };

      const filterText = planeFilter === 'all' ? '四网物理隔离全景' : PLANE_META[planeFilter].name;

      return {
        badges: ['4-PLANE PHYSICAL ISOLATION', `${portSpeed}G GEN`, '19 CABLES / NODE'],
        title: `${filterText} · 为什么一台 AI 服务器要插 19 根线？`,
        subtitle: (selectedId && focusMap[selectedId]) || '走进真实万卡 AI 机房后端：彻底看懂算力网、存储网、业务网与 BMC 带外管理网为何必须物理隔离。',
        eli5:
          `如果把一台 8-GPU 服务器比作“超级工厂”，它绝不能只修一条混行马路：<strong>算力网（青色）</strong>是 GPU 之间毫秒级飙车的“磁悬浮高铁”，一旦混入存储写盘或用户 API 流量就会抖动卡死；<strong>存储网（紫色）</strong>是专运百 GB 模型权重的“重载货运专列”；<strong>前端网（蓝色）</strong>是双活冗余的“对外高速”；而<strong>BMC 带外网（琥珀色）</strong>则是物理隔绝的“应急救援专线”，哪怕服务器操作系统彻底死机，运维依然能远程一键救活！`,
        kpis: [
          { k: '算力参数网 (Compute)', v: `${fmtGbps(m.computeGbps)}`, s: `8×${portSpeed}G OSFP (${m.computeGBsUni} GB/s 单向)`, color: '#00f5d4' },
          { k: '存储专网 (Storage)', v: `${m.storageGbps} Gb/s`, s: `2×${m.storagePerPort}G (${m.storageGBs} GB/s) Lustre/3FS`, color: '#a855f7' },
          { k: '前端业务网 (Frontend)', v: `${m.frontendGbps} Gb/s`, s: `2×${m.frontendPerPort}G Bond 双活 MLAG ToR`, color: '#38bdf8' },
          { k: '单机后部总连线', v: `${m.totalCablesPerServer} 根/台`, s: `13 根数据/管理线 + 6 根冗余电源线`, color: '#f59e0b' }
        ],
        formula:
          `单台 8-GPU 服务器四网物理带宽汇总 (${portSpeed}G 代际):\n` +
          `① Compute RDMA : <code>8 × ${portSpeed}G = ${m.computeGbps.toLocaleString()} Gb/s</code> (${m.computeGBsUni} GB/s uni / ${m.computeGBsUni * 2} GB/s bi)\n` +
          `② Storage      : <code>2 × ${m.storagePerPort}G = ${m.storageGbps} Gb/s</code> (${m.storageGBs} GB/s 读权重/写 CKPT)\n` +
          `③ Frontend VPC : <code>2 × ${m.frontendPerPort}G = ${m.frontendGbps} Gb/s</code> (${m.frontendGBs} GB/s MLAG 双活接入)\n` +
          `④ BMC OOB Mgmt : <code>1 × 1G RJ45 = 1 Gb/s</code> (物理隔离独立交换机 + 堡垒机)\n` +
          `后部物理线缆   : <code>8 + 2 + 2 + 1 = 13 根网线/光纤</code> + <code>6 根电源线</code> = <code>19 根/台</code> (单机总带宽 <code>${fmtGbps(m.totalGbpsPerServer)}</code>)`,
        deepPoints: [
          '<strong>为什么算力网与存储网必须隔离？</strong>大模型每 30 分钟刷一次 TB 级 Checkpoint，若与训练 All-Reduce 共用同一张 RoCE/IB 交换网，突发的存储写盘流量会瞬间顶满交换机 Buffer 触发 PFC 反压，拖垮整集群的 MFU。',
          '<strong>双活 MLAG/MC-LAG 接入保障高可用：</strong>前端业务网的 2 根 25G/100G 网线分别接入两台独立 ToR 交换机并做 LACP Bond，任何一台业务交换机固件升级或宕机都不会导致 K8s 节点失联。',
          '<strong>BMC 带外网是机房最后一道防线：</strong>BMC（Baseboard Management Controller）自带独立小 CPU 与独立供电，只要插着电源线就能通过专用 1G 管理交换机采集温度、查看串口日志、挂载 ISO 与强制断电重启，严禁与公网或租户 VPC 互通！'
        ]
      };
    }
  };

  // ==========================================================================
  // MODE B: ③ Rail-Opt 轨优化与 Clos 组网 (id: 'net_rail_clos')
  // ==========================================================================
  const modeRailClos = {
    id: 'net_rail_clos',
    label: '③ Rail-Opt 轨优化与 Clos 组网',
    camera: [0, 8.2, 17.5],
    target: [0, 4.1, 0],
    controls: [
      {
        key: 'clusterGpus',
        type: 'select',
        label: '集群 GPU 总规模 (64 → 8,192 卡)',
        options: [
          { value: 64, label: '64 卡' },
          { value: 256, label: '256 卡 (1 SU)' },
          { value: 1024, label: '1,024 卡' },
          { value: 2048, label: '2,048 卡' },
          { value: 8192, label: '8,192 卡 (3-Tier)' }
        ]
      },
      {
        key: 'topoMode',
        type: 'select',
        label: '接入拓扑架构对比',
        options: [
          { value: 'rail', label: 'Rail-Optimized 轨优化' },
          { value: 'tor', label: '传统每柜 ToR' }
        ]
      },
      {
        key: 'oversub',
        type: 'select',
        label: '上行收敛比 (Oversubscription)',
        options: [
          { value: 1, label: '1:1 无阻塞' },
          { value: 2, label: '2:1 轻收敛' },
          { value: 4, label: '4:1 省钱收敛' }
        ]
      },
      {
        key: 'portSpeed',
        type: 'select',
        label: '交换机单口速率 (64 口)',
        options: [
          { value: 400, label: '400G 64口' },
          { value: 800, label: '800G 64口' }
        ]
      }
    ],
    nodes: [
      { id: 'clos_nodes', name: '底层：4× 代表性 8-GPU 服务器节点', short: '每台含 8× 彩色 Rail NIC (GPU0..7)', color: '#00f5d4', camera: [0, 3.6, 12.8], target: [0, 1.0, 0] },
      { id: 'clos_leaf', name: '中层：8× Rail Leaf / ToR 接入交换机', short: '64 口 OSFP · 轨优化 1 跳闭环', color: '#10b981', camera: [0, 5.6, 13.8], target: [0, 3.9, 0] },
      { id: 'clos_spine', name: '顶层：Spine 骨干层 (+ 3-Tier Super-Spine)', short: '跨轨/跨 SU 全互联 · 收敛比决定上行压力', color: '#f59e0b', camera: [0, 9.6, 15.2], target: [0, 7.6, 0] },
      { id: 'clos_bom', name: '光模块与线缆 BOM 选型矩阵', short: 'DAC → AEC → SR8/DR8 → 单模长距', color: '#a855f7', camera: [9.5, 6.8, 13.8], target: [0, 4.2, 0] }
    ],

    build(ctx) {
      const { rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
      const clusterGpus = Number(params.clusterGpus) || 256;
      const topoMode = params.topoMode || 'rail';
      const oversub = Number(params.oversub) || 1;
      const portSpeed = Number(params.portSpeed) === 800 ? 800 : 400;
      const isRail = topoMode === 'rail';
      const bom = calcClosBom(clusterGpus, topoMode, oversub, portSpeed);
      const ms = ctx.modeState;

      ms.explodeParts = [];
      ms.flows = [];
      ms.hotSpines = [];

      const regExplode = (obj, dy) => {
        ms.explodeParts.push({ obj, base: obj.position.clone(), delta: new THREE.Vector3(0, dy, 0) });
      };

      // --- Tier 0: 4 Representative 8-GPU AI Nodes ---
      const tier0 = new THREE.Group();
      rootGroup.add(tier0);
      regExplode(tier0, -0.75);

      const nodeXs = [-6.3, -2.1, 2.1, 6.3];
      const gpuPos = [];

      nodeXs.forEach((nx, nIdx) => {
        const chassis = createBeveledBox(3.55, 0.56, 2.2, 0.06, 0.015, M.anodizedObsidian);
        chassis.position.set(nx, 0.36, 0);
        tier0.add(chassis);
        registerPickable(chassis, 'clos_nodes');

        // Internal NVLink/NVSwitch bridge strip
        const nvBar = makeBox(3.1, 0.07, 0.14, 0x76b900, { emissive: 0x76b900, emissiveIntensity: 0.55 });
        nvBar.position.set(nx, 0.67, 0);
        tier0.add(nvBar);

        // Front/rear OSFP NIC port row representing 8× 400G/800G ConnectX/BlueField NICs
        const nicRow = createOSFPCageRow(8, 0.38, M, 0x00f5d4);
        nicRow.position.set(nx, 0.38, 1.04);
        nicRow.scale.set(1, 1.4, 1);
        tier0.add(nicRow);

        gpuPos[nIdx] = [];
        for (let g = 0; g < 8; g++) {
          const col = g % 4;
          const row = Math.floor(g / 4);
          const gx = nx - 1.17 + col * 0.78;
          const gz = row === 0 ? -0.52 : 0.52;
          const highlight = g === 0 || g === 5;
          const gpuBlock = makeBox(0.56, 0.28, 0.64, RAIL_COLORS[g], {
            emissive: RAIL_COLORS[g],
            emissiveIntensity: highlight ? 0.62 : 0.24,
            roughness: 0.24,
            metalness: 0.38
          });
          gpuBlock.position.set(gx, 0.78, gz);
          tier0.add(gpuBlock);
          registerPickable(gpuBlock, 'clos_nodes');
          gpuPos[nIdx][g] = new THREE.Vector3(gx, 0.94, gz);
        }
        addLabel([nx, 0.04, 1.48], `AI Node ${nIdx} (GPU 0–7)`, '#94a3b8');
      });

      // --- Tier 1: 8 Color-Coded Rail Leaf Switches (or 4× Dual ToR Pairs) ---
      const tier1 = new THREE.Group();
      rootGroup.add(tier1);
      regExplode(tier1, 0.55);

      const leafPos = [];
      for (let l = 0; l < 8; l++) {
        const lx = -6.65 + l * 1.9;
        const accent = isRail ? RAIL_COLORS[l] : 0x64748b;
        const sw = buildSwitchUnit(1.52, 0.42, 1.2, accent, 8, '+z', false);
        sw.group.position.set(lx, 3.85, 0);
        if (isRail && (l === 0 || l === 5)) {
          sw.stripMat.emissiveIntensity = 1.15;
        }
        tier1.add(sw.group);
        registerPickable(sw.group, 'clos_leaf');
        leafPos.push(new THREE.Vector3(lx, 3.85, 0));

        if (isRail) {
          if (l === 0 || l === 2 || l === 5 || l === 7) {
            addLabel([lx, 4.42, 0], `Rail Leaf #${l}`, RAIL_HEX[l]);
          }
        } else if (l % 2 === 0) {
          addLabel([lx + 0.95, 4.42, 0], `ToR 机柜交换机 #${l / 2}`, '#94a3b8');
        }
      }

      // --- Tier 2: 4 Spine Switches (y = 7.05) ---
      const tier2 = new THREE.Group();
      rootGroup.add(tier2);
      regExplode(tier2, 1.65);

      const spineXs = [-4.8, -1.6, 1.6, 4.8];
      const spinePos = [];
      spineXs.forEach((sx) => {
        const spAccent = isRail ? 0x38bdf8 : 0xf43f5e;
        const sw = buildSwitchUnit(2.3, 0.54, 1.32, spAccent, 12, '+z', false);
        sw.group.position.set(sx, 7.05, 0);
        tier2.add(sw.group);
        registerPickable(sw.group, 'clos_spine');
        spinePos.push(new THREE.Vector3(sx, 7.05, 0));
        if (!isRail) ms.hotSpines.push(sw.stripMat);
      });

      const spineLbl = isRail
        ? `Spine 骨干层 (${bom.totalSpines} 台 · SU 内 All-Reduce 0 占用)`
        : `⚠️ Spine 骨干层 (${bom.totalSpines} 台 · 全部跨节点流量被迫爬升 + ${oversub}:1 拥塞!)`;
      addLabel([0, 7.82, 0], spineLbl, isRail ? '#38bdf8' : '#f43f5e');

      // --- Optional Tier 3: Glowing Super-Spine Layer when clusterGpus > 2048 (8,192 GPUs = 3-Tier Clos!) ---
      if (bom.is3Tier) {
        const tier3 = new THREE.Group();
        rootGroup.add(tier3);
        regExplode(tier3, 2.75);

        const ssXs = [-3.6, 0, 3.6];
        ssXs.forEach((ssx, ssi) => {
          const ss = buildSwitchUnit(2.5, 0.58, 1.35, 0xa855f7, 12, '+z', false);
          ss.group.position.set(ssx, 9.85, 0);
          ss.stripMat.emissiveIntensity = 1.1;
          tier3.add(ss.group);
          registerPickable(ss.group, 'clos_spine');

          // Optical inter-SU trunks from Spine -> Super-Spine
          spinePos.forEach((sp, spIdx) => {
            if ((spIdx + ssi) % 2 === 0 || oversub === 1) {
              const pts = [
                new THREE.Vector3(sp.x, 7.34, 0),
                new THREE.Vector3((sp.x + ssx) * 0.5, 8.6, (ssi - 1) * 0.28),
                new THREE.Vector3(ssx, 9.54, 0)
              ];
              const { mesh, curve } = makeTube(pts, oversub === 1 ? 0.032 : 0.022, 0xa855f7, 0.62);
              rootGroup.add(mesh);
              registerPickable(mesh, 'clos_bom');
              const pkt = makePulsePacket(0.085, 0xd8b4fe);
              rootGroup.add(pkt);
              ms.flows.push({ mesh: pkt, curve, offset: (spIdx * 0.23 + ssi * 0.31) % 1, speed: 0.34 });
            }
          });
        });
        addLabel([0, 10.65, 0], `✨ 3-Tier Super-Spine 核层 (${bom.totalSuperSpines} 台 64口 · 互联 ${bom.suCount} 个 256卡 SU)`, '#c084fc');
      }

      // --- Leaf <-> Spine Fat-Tree Uplinks (density visually reflects oversubscription 1:1 / 2:1 / 4:1) ---
      const linkGrp = new THREE.Group();
      rootGroup.add(linkGrp);

      for (let l = 0; l < 8; l++) {
        for (let s = 0; s < 4; s++) {
          const drawLink = oversub === 1 ? true : (oversub === 2 ? (l + s) % 2 === 0 : s === (l % 4));
          if (!drawLink) continue;
          const lp = leafPos[l];
          const sp = spinePos[s];
          const mid = new THREE.Vector3((lp.x + sp.x) * 0.5, 5.45, (s - 1.5) * 0.22);
          const col = isRail ? 0x1d4ed8 : (oversub > 1 ? 0xf43f5e : 0xf97316);
          const rad = oversub === 1 ? 0.030 : (oversub === 2 ? 0.024 : 0.018);
          const op = isRail ? 0.28 : 0.55;
          const { mesh } = makeTube([new THREE.Vector3(lp.x, 4.08, 0), mid, new THREE.Vector3(sp.x, 6.76, 0)], rad, col, op);
          linkGrp.add(mesh);
          registerPickable(mesh, 'clos_bom');
        }
      }

      // --- Server <-> Leaf Links & Animated All-Reduce Flows (Active GPU #0 Cyan & GPU #5 Amber) ---
      const activeRanks = [0, 5];

      if (isRail) {
        // Subtle background Rail wiring for non-highlighted GPUs
        for (let n = 0; n < 4; n++) {
          for (let g = 0; g < 8; g++) {
            if (activeRanks.includes(g)) continue;
            const gp = gpuPos[n][g];
            const lp = leafPos[g];
            const { mesh } = makeTube(
              [gp, new THREE.Vector3((gp.x + lp.x) * 0.5, 2.35, gp.z * 0.5), new THREE.Vector3(lp.x, 3.62, 0)],
              0.015,
              RAIL_COLORS[g],
              0.14
            );
            linkGrp.add(mesh);
          }
        }

        // Highlighted 1-Hop Rail-Optimized All-Reduce!
        activeRanks.forEach((r, rIdx) => {
          const lp = leafPos[r];
          const col = RAIL_COLORS[r];
          for (let n = 0; n < 4; n++) {
            const gp = gpuPos[n][r];
            const { mesh } = makeTube(
              [gp, new THREE.Vector3((gp.x + lp.x) * 0.5, 2.48, gp.z * 0.55), new THREE.Vector3(lp.x, 3.62, 0)],
              0.044,
              col,
              0.9
            );
            linkGrp.add(mesh);
            registerPickable(mesh, 'clos_leaf');
          }
          for (let n = 0; n < 4; n++) {
            const src = gpuPos[n][r];
            const dst = gpuPos[(n + 1) % 4][r];
            const hopCurve = new THREE.CatmullRomCurve3([
              src.clone(),
              new THREE.Vector3((src.x + lp.x) * 0.5, 2.55, src.z * 0.45),
              new THREE.Vector3(lp.x, 3.78, 0),
              new THREE.Vector3((dst.x + lp.x) * 0.5, 2.55, dst.z * 0.45),
              dst.clone()
            ]);
            for (let k = 0; k < 2; k++) {
              const pkt = makePulsePacket(0.11, col);
              rootGroup.add(pkt);
              ms.flows.push({ mesh: pkt, curve: hopCurve, offset: (n * 0.25 + k * 0.5 + rIdx * 0.14) % 1, speed: 0.5 });
            }
          }
        });
        addLabel([0, 2.42, 1.85], `✓ Rail-Optimized: 同号 GPU 1 跳 Leaf 直达 (0 Spine 压力)`, '#10b981');
      } else {
        // Traditional per-rack ToR: Node n's GPUs plug into ToR pair (2*n, 2*n+1)
        for (let n = 0; n < 4; n++) {
          for (let g = 0; g < 8; g++) {
            const gp = gpuPos[n][g];
            const targetLeaf = leafPos[n * 2 + (g >= 4 ? 1 : 0)];
            const isAct = activeRanks.includes(g);
            const { mesh } = makeTube(
              [gp, new THREE.Vector3((gp.x + targetLeaf.x) * 0.5, 2.38, gp.z * 0.45), new THREE.Vector3(targetLeaf.x, 3.62, 0)],
              isAct ? 0.038 : 0.015,
              isAct ? RAIL_COLORS[g] : 0x475569,
              isAct ? 0.82 : 0.16
            );
            linkGrp.add(mesh);
          }
        }

        // 3-Hop Spine Detour flows for GPU #0 and GPU #5 (throttled when oversub > 1!)
        const speedFactor = oversub === 1 ? 0.30 : (oversub === 2 ? 0.21 : 0.14);
        activeRanks.forEach((r, rIdx) => {
          const col = RAIL_COLORS[r];
          for (let n = 0; n < 4; n++) {
            const nextN = (n + 1) % 4;
            const src = gpuPos[n][r];
            const dst = gpuPos[nextN][r];
            const srcLeaf = leafPos[n * 2 + (r >= 4 ? 1 : 0)];
            const dstLeaf = leafPos[nextN * 2 + (r >= 4 ? 1 : 0)];
            const sp = spinePos[(n + rIdx * 2) % 4];

            const detourCurve = new THREE.CatmullRomCurve3([
              src.clone(),
              new THREE.Vector3(srcLeaf.x, 3.85, 0),
              new THREE.Vector3(sp.x, 6.98, 0),
              new THREE.Vector3(dstLeaf.x, 3.85, 0),
              dst.clone()
            ]);
            const { mesh } = makeTube(detourCurve.getPoints(16), 0.034, 0xf43f5e, 0.54);
            linkGrp.add(mesh);
            registerPickable(mesh, 'clos_spine');

            const pkt = makePulsePacket(0.115, col);
            rootGroup.add(pkt);
            ms.flows.push({ mesh: pkt, curve: detourCurve, offset: (n * 0.25 + rIdx * 0.35) % 1, speed: speedFactor });
          }
        });
        addLabel([0, 5.45, 1.75], `⚠️ 传统 ToR: 跨节点 All-Reduce 必须 3 跳绕行 Spine (${oversub}:1 收敛瓶颈)`, '#f43f5e');
      }

      ctx.setTelemetry(
        `${bom.gpus.toLocaleString()} GPUS · ${bom.is3Tier ? '3-TIER' : '2-TIER'} ${isRail ? 'RAIL-OPT' : 'TOR'} · ${oversub}:1 · ${bom.totalSwitches} SWITCHES · ${bom.totalTransceivers.toLocaleString()} OPTICS`
      );
    },

    update(ctx, t) {
      const ms = ctx.modeState;
      for (const p of ms.explodeParts || []) {
        p.obj.position.copy(p.base).addScaledVector(p.delta, ctx.explode);
      }
      for (const fl of ms.flows || []) {
        const u = (t * fl.speed + fl.offset) % 1;
        fl.curve.getPoint(u, fl.mesh.position);
        fl.mesh.scale.setScalar(0.96 + 0.18 * Math.sin(t * 7 + fl.offset * 12));
      }
      if (ms.hotSpines && ms.hotSpines.length) {
        const pulse = 0.65 + 0.55 * Math.sin(t * 6.5);
        for (const sm of ms.hotSpines) sm.emissiveIntensity = pulse;
      }
    },

    getInspector(params, selectedId) {
      const clusterGpus = Number(params.clusterGpus) || 256;
      const topoMode = params.topoMode || 'rail';
      const oversub = Number(params.oversub) || 1;
      const portSpeed = Number(params.portSpeed) === 800 ? 800 : 400;
      const isRail = topoMode === 'rail';
      const b = calcClosBom(clusterGpus, topoMode, oversub, portSpeed);

      const focusMap = {
        clos_nodes: `聚焦【计算节点层】：共 ${b.nServers.toLocaleString()} 台 8-GPU 服务器，每台配置 8× ${portSpeed}G RDMA 网卡对应 8 条独立 Rail。`,
        clos_leaf: `聚焦【Leaf 接入层】：每台 64 口交换机按 ${b.downPortsPerLeaf} 下行 + ${b.upPortsPerLeaf} 上行配比 (${oversub}:1)，共需 ${b.totalLeaves} 台 Leaf。`,
        clos_spine: b.is3Tier
          ? `聚焦【3-Tier Spine + Super-Spine】：超 2,048 卡必须升至 3 层 Clos！共需 ${b.totalSpines} 台 64 口 Spine + ${b.totalSuperSpines} 台 64 口 Super-Spine（若骨干用 128 口框式交换机则减半为 ${b.directorSpines128} + ${b.directorSuperSpines128} 台）。`
          : `聚焦【2-Tier Spine 骨干层】：共 ${b.totalSpines} 台 Spine 承载跨轨 All-to-All / EP 流量与跨 SU 通信。`,
        clos_bom: `聚焦【光模块与线缆 BOM】：总计需 ${b.totalTransceivers.toLocaleString()} 个 ${portSpeed}G 光模块/接口（含服务器↔Leaf ${b.serverToLeafOptics.toLocaleString()} 个）。`
      };

      const switchTierSummary = b.is3Tier
        ? `${b.totalLeaves} Leaf + ${b.totalSpines} Spine + ${b.totalSuperSpines} Super-Spine`
        : `${b.totalLeaves} Leaf + ${b.totalSpines} Spine`;

      return {
        badges: [
          `${b.gpus.toLocaleString()} GPUs`,
          b.is3Tier ? '3-TIER CLOS' : '2-TIER CLOS',
          isRail ? 'RAIL-OPT · 1 HOP (SU)' : 'TRADITIONAL TOR · 3 HOPS',
          `${oversub}:1`
        ],
        title: `${b.gpus.toLocaleString()} 卡 ${b.is3Tier ? '3-Tier' : '2-Tier'} Clos ${isRail ? '轨优化' : '传统 ToR'} 组网 BOM`,
        subtitle: (selectedId && focusMap[selectedId]) || '实时推演 64 → 8,192 卡集群的精确交换机数量、光模块 BOM 与铜/光介质选型。',
        eli5: isRail
          ? `为什么所有顶级万卡集群都用 <strong>Rail-Optimized 轨优化</strong>？因为大模型数据并行同步时，永远是“所有机器的 0 号卡找 0 号卡、5 号卡找 5 号卡”。把全机房同编号 GPU 聚到同一台 <strong>Rail Leaf</strong> 下，256 卡 SU 内的梯度同步 <strong>1 跳 Leaf 直接闭环</strong>，Spine 骨干链路几乎空闲；只有跨轨 MoE All-to-All 或跨 SU 通信才需要走 Spine！`
          : `传统每柜 ToR 把一台服务器的 8 张卡全插进本机柜交换机，导致相邻机柜的同号 GPU 同步梯度必须<strong>先爬上 Spine 再下到对面 ToR（3 跳）</strong>！一旦你为了省钱选了 <code>${oversub}:1</code> 上行收敛比，Spine 上行带宽瞬间打爆，训练步时间直接飙升！`,
        kpis: [
          { k: '交换机总计 (64 口)', v: `${b.totalSwitches} 台`, s: switchTierSummary, color: '#00f5d4' },
          { k: `${portSpeed}G 光模块/接口 BOM`, v: `${b.totalTransceivers.toLocaleString()} 个`, s: `机↔叶 ${b.serverToLeafOptics.toLocaleString()} + 叶↔脊 ${b.leafToSpineOptics.toLocaleString()}${b.is3Tier ? ` + 脊↔核 ${b.spineToSuperOptics.toLocaleString()}` : ''}`, color: '#a855f7' },
          { k: 'SU 内 All-Reduce 跳数', v: `${b.suAllReduceHops} 跳`, s: isRail ? '仅过 1 台 Rail Leaf (0 Spine)' : 'Leaf → Spine → Leaf (Spine 拥塞)', color: isRail ? '#10b981' : '#f43f5e' },
          { k: '对分有效带宽 (Bisection)', v: `${b.totalBisectionTbps.toFixed(1)} Tb/s`, s: `单口 ${portSpeed}G · ${oversub}:1 收敛比`, color: '#38bdf8' }
        ],
        formula:
          `集群参数: <code>N = ${b.gpus.toLocaleString()} GPUs</code> (${b.nServers.toLocaleString()} 台 8-GPU 机) | 64 口 ${portSpeed}G | 收敛比 <code>${oversub}:1</code>\n` +
          `单 Leaf 端口配比: 下行 <code>⌊64×${oversub}/(${oversub}+1)⌋ = ${b.downPortsPerLeaf}</code> | 上行 <code>${b.upPortsPerLeaf}</code>\n` +
          `Leaf 总数      : <code>8 × ⌈${b.nServers}/${b.downPortsPerLeaf}⌉ = ${b.totalLeaves} 台</code> | 有效上行链路 = <code>⌈${b.gpus}/${oversub}⌉ = ${b.activeUplinks.toLocaleString()}</code>\n` +
          (b.is3Tier
            ? `3-Tier 骨干    : Spine <code>⌈${b.activeUplinks}/32⌉ = ${b.totalSpines} 台</code> + Super-Spine <code>⌈${b.activeUplinks}/64⌉ = ${b.totalSuperSpines} 台</code> (128口框式可减半为 ${b.directorSpines128}+${b.directorSuperSpines128})\n` +
              `光模块 BOM     : <code>2×${b.gpus} + 4×${b.activeUplinks} = ${b.totalTransceivers.toLocaleString()} 个</code>`
            : `2-Tier Spine   : <code>max(4, ⌈${b.activeUplinks}/64⌉) = ${b.totalSpines} 台</code> (注: 即使 256 卡单 SU 仍配 Spine 承载跨轨 All-to-All / EP)\n` +
              `光模块 BOM     : <code>2×${b.gpus} + 2×${b.activeUplinks} = ${b.totalTransceivers.toLocaleString()} 个</code>`),
        deepPoints: [
          '<strong>线缆与光模块按距离阶梯选型（降本核心）：</strong><code>≤2 m</code> 同柜优先用无源铜缆 <strong>DAC</strong>（0W 最省钱）；<code>3–7 m</code> 邻柜用有源铜缆 <strong>AEC</strong>（内置 Retimer 线径细一半）；<code>10–100 m</code> 同排/跨排用多模 <strong>SR8</strong> 或短距单模 <strong>DR8</strong>；<code>>500 m</code> 跨机房/跨楼必须上单模 <strong>DR8 / FR4 / LR4</strong>！',
          '<strong>何时升 3-Tier Clos？</strong>64 口交换机在 1:1 无阻塞下的 2-Tier 物理上限是 <code>k²/2 = 2,048 端口</code>（8 个 256 卡 SU）。当集群扩展至 8,192 卡（32 个 SU）时，必须引入 Super-Spine 形成 3-Tier Clos；若预算受限，许多推理或中小训练集群会在 Spine 层采用 2:1 轻收敛，直接省去近一半骨干交换机与光模块成本！',
          '<strong>为什么 256 卡单 SU 也不能省掉 Spine？</strong>虽然同号 GPU 的 DP All-Reduce 在 Rail Leaf 内 1 跳完成，但 MoE 专家并行（All-to-All）或跨轨节点故障迁移仍需跨 Rail 通信，因此单 SU 通常仍配置 4 台 Spine（或利用机内 NVLink 转发做 Rail-Only 优化）。'
        ]
      };
    }
  };

  // ==========================================================================
  // MODE C: ④ RoCEv2 vs IB 调优与排障 (id: 'net_roce_ib')
  // ==========================================================================
  const modeRoceIb = {
    id: 'net_roce_ib',
    label: '④ RoCEv2 vs IB 调优与排障',
    camera: [0.4, 5.4, 14.5],
    target: [0.0, 2.0, 0.0],
    controls: [
      {
        key: 'netMode',
        type: 'select',
        label: '传输协议与拥塞调优场景',
        options: [
          { value: 'roce_raw', label: 'RoCEv2 裸跑丢包' },
          { value: 'roce_pfc_deadlock', label: 'PFC 配错死锁' },
          { value: 'roce_tuned', label: 'RoCEv2 满血(ECN+Spray)' },
          { value: 'ib_ar', label: 'InfiniBand(Credit+AR)' }
        ]
      },
      {
        key: 'rttUs',
        type: 'range',
        label: '集群端到端基线往返时延 (RTT)',
        min: 4,
        max: 30,
        step: 2,
        format: (v) => `${v} µs`
      },
      {
        key: 'portSpeed',
        type: 'select',
        label: '单口线速带宽',
        options: [
          { value: 400, label: '400G' },
          { value: 800, label: '800G' }
        ]
      }
    ],
    nodes: [
      { id: 'tx_nics', name: '发送端 GPU NIC (2×大象流 + 1×无辜流)', short: '观察 ECMP 碰撞与 PFC 误杀反压', color: '#00f5d4', camera: [-7.5, 4.0, 8.8], target: [-6.0, 1.5, 0] },
      { id: 'buffer_tank', name: 'Ingress Leaf 3D 队列水位缸 (ECN/PFC)', short: 'K_min 绿线 → K_max 黄线 → PFC XOFF 红线', color: '#f59e0b', camera: [-2.8, 4.8, 8.5], target: [-2.6, 2.6, 0] },
      { id: 'spine_paths', name: '4× 并行 Spine 链路 (ECMP vs Spray/AR)', short: '单路碰撞堵死 vs 4 路负载均衡打满', color: '#38bdf8', camera: [0.6, 5.2, 10.6], target: [0.4, 1.5, 0] },
      { id: 'rx_feedback', name: '接收端与反向反馈闭环 (CNP / PFC / Credit)', short: '决定能否 0 丢包跑满 95%+ 线速', color: '#10b981', camera: [6.8, 4.2, 9.2], target: [4.5, 1.8, 0] }
    ],

    build(ctx) {
      const { rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
      const netMode = params.netMode || 'roce_raw';
      const rttUs = Number(params.rttUs ?? 10);
      const portSpeed = Number(params.portSpeed) === 800 ? 800 : 400;
      const m = calcRoceIbMath(netMode, rttUs, portSpeed);
      const ms = ctx.modeState;

      ms.explodeParts = [];
      ms.fwdPackets = [];
      ms.feedbackPackets = [];
      ms.dropShards = [];
      ms.bufferFill = null;
      ms.bufferBaseY = 1.48;
      ms.tankHeight = 2.75;
      ms.netMode = netMode;
      ms.bufferTarget = m.bufferTarget;

      const regExplode = (obj, dx, dy, dz) => {
        ms.explodeParts.push({ obj, base: obj.position.clone(), delta: new THREE.Vector3(dx, dy, dz) });
      };

      const isRaw = netMode === 'roce_raw';
      const isPfc = netMode === 'roce_pfc_deadlock';
      const isTuned = netMode === 'roce_tuned';
      const isIb = netMode === 'ib_ar';

      // --- Left: Sending GPU NICs (2 Elephant Flows + 1 Innocent Victim Flow) ---
      const txGrp = new THREE.Group();
      rootGroup.add(txGrp);
      regExplode(txGrp, -1.1, 0, 0);

      const txSpecs = [
        { z: -1.65, color: 0x00f5d4, label: `TX GPU-A (${portSpeed}G 大象流 #1)` },
        { z: 0.0, color: 0x38bdf8, label: `TX GPU-B (${portSpeed}G 大象流 #2)` },
        { z: 1.65, color: 0x10b981, label: isPfc ? '⚠️ TX GPU-C (被 PFC 误杀的无辜流!)' : 'TX GPU-C (控制/低延迟无辜流)' }
      ];
      txSpecs.forEach((ts) => {
        const nic = createBeveledBox(1.45, 0.56, 1.05, 0.05, 0.014, M.anodizedObsidian);
        nic.position.set(-6.2, 0.9, ts.z);
        txGrp.add(nic);
        const strip = makeBox(1.25, 0.08, 0.85, ts.color, { emissive: ts.color, emissiveIntensity: isPfc ? 0.15 : 0.72 });
        strip.position.set(-6.2, 1.22, ts.z);
        txGrp.add(strip);
        const cages = createOSFPCageRow(2, 0.24, M, ts.color);
        cages.rotation.y = Math.PI / 2;
        cages.scale.set(1, 1.7, 1);
        cages.position.set(-5.46, 0.9, ts.z);
        txGrp.add(cages);
        registerPickable(nic, 'tx_nics');
        registerPickable(strip, 'tx_nics');
        addLabel([-6.2, 1.62, ts.z], ts.label, `#${ts.color.toString(16).padStart(6, '0')}`);
      });

      // --- Ingress Leaf Switch + 3D Translucent Buffer Water-Level Tank ---
      const inGrp = new THREE.Group();
      inGrp.position.set(-2.6, 0, 0);
      rootGroup.add(inGrp);
      regExplode(inGrp, -0.35, 0.2, 0);

      const inSw = buildSwitchUnit(1.9, 0.72, 4.3, isRaw || isPfc ? 0xf43f5e : (isTuned ? 0x00f5d4 : 0x10b981), 10, '+x', false);
      inSw.group.position.set(0, 0.9, 0);
      inGrp.add(inSw.group);
      registerPickable(inSw.group, 'buffer_tank');

      // 3D Translucent Buffer Water-Level Glass Tank perched on Ingress Leaf
      const tankH = ms.tankHeight;
      const tankBaseY = ms.bufferBaseY;
      const tankGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.68, tankH, 28, 1, true),
        new THREE.MeshPhysicalMaterial({
          color: 0x94a3b8,
          roughness: 0.12,
          metalness: 0.1,
          transparent: true,
          opacity: 0.20,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      tankGlass.position.set(0, tankBaseY + tankH / 2, 0);
      inGrp.add(tankGlass);
      registerPickable(tankGlass, 'buffer_tank');

      // Tank top/bottom metallic end-caps
      const capGeo = new THREE.CylinderGeometry(0.73, 0.73, 0.08, 28);
      const botCap = new THREE.Mesh(capGeo, M.chassisSteel);
      botCap.position.set(0, tankBaseY, 0);
      const topCap = new THREE.Mesh(capGeo, M.chassisSteel);
      topCap.position.set(0, tankBaseY + tankH, 0);
      inGrp.add(botCap, topCap);

      // Animated Glowing Liquid / Queue Fill inside Tank
      const fillCol = isRaw || isPfc ? 0xef4444 : (isTuned ? 0xf59e0b : 0x10b981);
      const fillMat = new THREE.MeshStandardMaterial({
        color: fillCol,
        emissive: fillCol,
        emissiveIntensity: 0.65,
        roughness: 0.22,
        transparent: true,
        opacity: 0.78
      });
      const fillMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.60, 1.0, 24), fillMat);
      fillMesh.position.set(0, tankBaseY + 0.5, 0);
      inGrp.add(fillMesh);
      registerPickable(fillMesh, 'buffer_tank');
      ms.bufferFill = fillMesh;

      // 3 Threshold Rings around Glass Tank: K_min (Green 38%), K_max (Amber 62%), PFC XOFF (Red 82%)
      const thresholds = [
        { frac: 0.38, color: 0x10b981, lbl: `K_min (${fmtKB(m.kMinKB)})` },
        { frac: 0.62, color: 0xf59e0b, lbl: `K_max (${fmtKB(m.kMaxKB)})` },
        { frac: 0.82, color: 0xef4444, lbl: `PFC XOFF (Headroom ${fmtKB(m.pfcHeadroomKB)})` }
      ];
      thresholds.forEach((th) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.71, 0.028, 10, 36),
          new THREE.MeshBasicMaterial({ color: th.color })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, tankBaseY + tankH * th.frac, 0);
        inGrp.add(ring);
        if (!isIb || th.frac === 0.38) {
          addLabel([-2.6, tankBaseY + tankH * th.frac, 0.92], isIb ? 'Credit 安全水位 (~33% · 0 丢包)' : th.lbl, `#${th.color.toString(16).padStart(6, '0')}`);
        }
      });
      addLabel(
        [-2.6, tankBaseY + tankH + 0.42, 0],
        isRaw ? '💥 Buffer 溢出丢包!' : (isPfc ? '🚨 越过 PFC XOFF · 反向 PAUSE!' : (isTuned ? '✓ ECN 稳控在 K_min~K_max' : '⚡ IB Credit 流控桶')),
        m.color
      );

      // --- Middle: 4 Parallel Spine Paths ---
      const spineGrp = new THREE.Group();
      rootGroup.add(spineGrp);
      regExplode(spineGrp, 0.15, 0.45, 0);

      const spineZs = [-2.25, -0.75, 0.75, 2.25];
      spineZs.forEach((sz, sIdx) => {
        const congested = (isRaw || isPfc) && sIdx === 0;
        const idle = (isRaw || isPfc) && sIdx > 0;
        const accent = congested ? 0xf43f5e : (idle ? 0x475569 : (isIb ? 0x10b981 : 0x00f5d4));
        const sp = buildSwitchUnit(1.55, 0.48, 0.98, accent, 6, '+z', idle);
        sp.group.position.set(0.55, 0.9, sz);
        spineGrp.add(sp.group);
        registerPickable(sp.group, 'spine_paths');

        if (sIdx === 0) {
          addLabel(
            [0.55, 1.52, sz],
            congested ? '🔥 Spine #0 (ECMP 哈希碰撞拥堵!)' : 'Spine #0 (均衡分流)',
            congested ? '#f43f5e' : '#00f5d4'
          );
        } else if (sIdx === 3) {
          addLabel(
            [0.55, 1.52, sz],
            idle ? 'Spine #1–#3 (闲置浪费!)' : (isIb ? 'Spine #1–#3 (AR 动态选路满载)' : 'Spine #1–#3 (逐包喷洒满载)'),
            idle ? '#64748b' : '#10b981'
          );
        }
      });

      // --- Egress Leaf & Receiving GPU NICs ---
      const egGrp = new THREE.Group();
      rootGroup.add(egGrp);
      regExplode(egGrp, 0.65, 0, 0);

      const egSw = buildSwitchUnit(1.8, 0.72, 4.3, isTuned || isIb ? 0x10b981 : 0x64748b, 10, '-x', false);
      egSw.group.position.set(3.6, 0.9, 0);
      egGrp.add(egSw.group);
      registerPickable(egSw.group, 'rx_feedback');

      txSpecs.forEach((ts, idx) => {
        const rxNic = createBeveledBox(1.45, 0.56, 1.05, 0.05, 0.014, M.anodizedObsidian);
        rxNic.position.set(6.4, 0.9, ts.z);
        egGrp.add(rxNic);
        const strip = makeBox(1.25, 0.08, 0.85, ts.color, { emissive: ts.color, emissiveIntensity: 0.45 });
        strip.position.set(6.4, 1.22, ts.z);
        egGrp.add(strip);
        registerPickable(rxNic, 'rx_feedback');
        if (idx === 0) addLabel([6.4, 1.65, ts.z], 'RX GPU 集群接收端', '#38bdf8');
      });

      // --- Cabling & Animated Flows ---
      // 1) TX NICs -> Ingress Leaf
      txSpecs.forEach((ts, idx) => {
        const pts = [
          new THREE.Vector3(-5.42, 0.9, ts.z),
          new THREE.Vector3(-4.2, 0.9, ts.z * 0.88),
          new THREE.Vector3(-3.56, 0.9, ts.z * 0.72)
        ];
        const linkCol = isPfc ? 0xef4444 : ts.color;
        const { mesh, curve } = makeTube(pts, 0.048, linkCol, 0.85);
        rootGroup.add(mesh);
        registerPickable(mesh, 'tx_nics');

        // Forward data packets (frozen/stuttering in PFC deadlock!)
        for (let k = 0; k < 2; k++) {
          const pkt = makePulsePacket(0.095, ts.color);
          rootGroup.add(pkt);
          ms.fwdPackets.push({
            mesh: pkt,
            curve,
            offset: k * 0.5 + idx * 0.17,
            speed: isPfc ? 0.05 : 0.65,
            frozen: isPfc
          });
        }

        // In PFC Deadlock: pulsing RED PFC PAUSE frames fly BACKWARDS upstream on ALL 3 links (including victim GPU-C)!
        if (isPfc) {
          const pausePkt = makeBox(0.24, 0.14, 0.14, 0xef4444, { emissive: 0xef4444, emissiveIntensity: 1.2 });
          rootGroup.add(pausePkt);
          ms.feedbackPackets.push({ mesh: pausePkt, curve, offset: idx * 0.3, speed: 0.62, reverse: true });
        }
      });

      // 2) Ingress Leaf -> 4 Spine Paths -> Egress Leaf -> RX NICs
      spineZs.forEach((sz, sIdx) => {
        const activePath = isTuned || isIb || sIdx === 0;
        const congested = (isRaw || isPfc) && sIdx === 0;
        const pathCol = congested ? 0xf43f5e : (activePath ? (isIb ? 0x10b981 : 0x00f5d4) : 0x334155);
        const rad = activePath ? (congested ? 0.056 : 0.044) : 0.022;
        const op = activePath ? 0.88 : 0.18;

        const ptsIn = [
          new THREE.Vector3(-1.65, 0.9, sz * 0.62),
          new THREE.Vector3(-0.55, 0.95, sz * 0.95),
          new THREE.Vector3(-0.22, 0.9, sz)
        ];
        const ptsOut = [
          new THREE.Vector3(1.32, 0.9, sz),
          new THREE.Vector3(2.0, 0.95, sz * 0.92),
          new THREE.Vector3(2.7, 0.9, sz * 0.62)
        ];
        const t1 = makeTube(ptsIn, rad, pathCol, op);
        const t2 = makeTube(ptsOut, rad, pathCol, op);
        rootGroup.add(t1.mesh, t2.mesh);
        registerPickable(t1.mesh, 'spine_paths');
        registerPickable(t2.mesh, 'spine_paths');

        if (activePath) {
          const fullCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-1.65, 0.9, sz * 0.62),
            new THREE.Vector3(0.55, 0.95, sz),
            new THREE.Vector3(2.7, 0.9, sz * 0.62)
          ]);
          const cnt = isTuned || isIb ? 3 : 2;
          const pktCol = isTuned ? 0xfbbf24 : (congested ? 0xf43f5e : 0x10b981); // Amber ECN-marked packets in tuned RoCE!
          for (let k = 0; k < cnt; k++) {
            const pkt = makePulsePacket(0.095, pktCol);
            rootGroup.add(pkt);
            ms.fwdPackets.push({
              mesh: pkt,
              curve: fullCurve,
              offset: (k / cnt + sIdx * 0.19) % 1,
              speed: isPfc ? 0.14 : (isRaw ? 0.28 : 0.56),
              frozen: false
            });
          }
        }
      });

      // Egress Leaf -> RX NICs links
      txSpecs.forEach((ts, idx) => {
        const pts = [
          new THREE.Vector3(4.52, 0.9, ts.z * 0.72),
          new THREE.Vector3(5.65, 0.9, ts.z)
        ];
        const { mesh, curve } = makeTube(pts, 0.044, isRaw || isPfc ? 0x64748b : ts.color, 0.78);
        rootGroup.add(mesh);
        const pkt = makePulsePacket(0.088, isTuned ? 0x00f5d4 : ts.color);
        rootGroup.add(pkt);
        ms.fwdPackets.push({
          mesh: pkt,
          curve,
          offset: idx * 0.33,
          speed: isRaw || isPfc ? 0.18 : 0.62,
          frozen: false
        });
      });

      // 3) Mode-Specific Special Visual FX:
      // (a) roce_raw: Crimson dropped packets shattering & falling off the overflowing Ingress Leaf!
      if (isRaw) {
        for (let i = 0; i < 14; i++) {
          const shard = makeBox(0.16, 0.16, 0.16, 0xf43f5e, { emissive: 0xef4444, emissiveIntensity: 1.1 });
          rootGroup.add(shard);
          ms.dropShards.push({
            mesh: shard,
            phase: i / 14,
            vx: -0.6 + (i % 5) * 0.32,
            vz: -0.9 + ((i * 7) % 10) * 0.2
          });
        }
      }

      // (b) roce_tuned: High-arcing Cyan CNP (Congestion Notification Packet) feedback from RX -> TX!
      if (isTuned) {
        const cnpPts = [
          new THREE.Vector3(6.2, 1.35, -1.5),
          new THREE.Vector3(2.2, 4.35, -1.8),
          new THREE.Vector3(-2.4, 4.65, -1.6),
          new THREE.Vector3(-6.1, 1.35, -1.5)
        ];
        const cnpTube = makeTube(cnpPts, 0.032, 0x00f5d4, 0.65);
        rootGroup.add(cnpTube.mesh);
        registerPickable(cnpTube.mesh, 'rx_feedback');
        for (let k = 0; k < 3; k++) {
          const cnp = makeBox(0.26, 0.13, 0.13, 0x00f5d4, { emissive: 0x00f5d4, emissiveIntensity: 1.3 });
          rootGroup.add(cnp);
          ms.feedbackPackets.push({ mesh: cnp, curve: cnpTube.curve, offset: k / 3, speed: 0.44, reverse: false });
        }
        addLabel([0.2, 4.75, -1.7], '← Cyan CNP 拥塞降速反馈包 (收到 ECN 标记后平滑降速)', '#00f5d4');
      }

      // (c) ib_ar: Continuous hop-by-hop emerald Credit Grants returning smoothly from Spine -> Leaf -> TX!
      if (isIb) {
        const credPts = [
          new THREE.Vector3(0.55, 1.45, -0.75),
          new THREE.Vector3(-2.6, 2.35, -0.75),
          new THREE.Vector3(-6.1, 1.45, -0.75)
        ];
        const credTube = makeTube(credPts, 0.028, 0x10b981, 0.62);
        rootGroup.add(credTube.mesh);
        registerPickable(credTube.mesh, 'rx_feedback');
        for (let k = 0; k < 4; k++) {
          const tok = makePulsePacket(0.095, 0x34d399);
          rootGroup.add(tok);
          ms.feedbackPackets.push({ mesh: tok, curve: credTube.curve, offset: k / 4, speed: 0.52, reverse: false });
        }
        addLabel([-2.6, 4.85, -1.0], '← 原生逐跳 Credit 信用授权 (有余额才发包 · 0 丢包)', '#10b981');
      }

      if (isPfc) {
        addLabel([-4.4, 2.35, 0], '← 红色 PFC PAUSE 帧反向倒灌 (连同绿色无辜流一起冻僵!)', '#ef4444');
      }

      ctx.setTelemetry(
        `${m.short} · ${portSpeed}G (${m.bwGBs} GB/s) · RTT ${rttUs}µs · BDP=${fmtKB(m.bdpKB)} · PFC HEADROOM≈${fmtKB(m.pfcHeadroomKB)} · GOODPUT ${m.goodputPct}%`
      );
    },

    update(ctx, t) {
      const ms = ctx.modeState;
      for (const p of ms.explodeParts || []) {
        p.obj.position.copy(p.base).addScaledVector(p.delta, ctx.explode);
      }

      // Buffer water-level oscillation
      if (ms.bufferFill) {
        const amp = ms.netMode === 'roce_raw' ? 0.03 : (ms.netMode === 'roce_pfc_deadlock' ? 0.06 : 0.05);
        const level = Math.min(1.0, Math.max(0.12, ms.bufferTarget + amp * Math.sin(t * 4.5)));
        const h = ms.tankHeight * level;
        ms.bufferFill.scale.y = h;
        ms.bufferFill.position.y = ms.bufferBaseY + h / 2;
      }

      // Forward data packets
      for (const pk of ms.fwdPackets || []) {
        if (pk.frozen) {
          // Stutter/freeze in place when PFC PAUSE hits!
          const u = (0.35 + pk.offset * 0.45 + 0.025 * Math.sin(t * 14 + pk.offset * 10)) % 1;
          pk.curve.getPoint(u, pk.mesh.position);
        } else {
          const u = (t * pk.speed + pk.offset) % 1;
          pk.curve.getPoint(u, pk.mesh.position);
        }
      }

      // Feedback frames (PFC PAUSE / CNP / IB Credits)
      for (const fb of ms.feedbackPackets || []) {
        let u = (t * fb.speed + fb.offset) % 1;
        if (fb.reverse) u = 1 - u;
        fb.curve.getPoint(u, fb.mesh.position);
        fb.mesh.scale.setScalar(1.0 + 0.22 * Math.sin(t * 9 + fb.offset * 10));
      }

      // Shattered crimson dropped packets falling under gravity in roce_raw!
      for (const ds of ms.dropShards || []) {
        const u = (t * 0.72 + ds.phase) % 1;
        const x = -2.6 + ds.vx * u * 2.4;
        const y = (ms.bufferBaseY + ms.tankHeight) + 0.45 * u - 4.8 * u * u;
        const z = ds.vz * u * 1.8;
        ds.mesh.position.set(x, Math.max(0.08, y), z);
        ds.mesh.rotation.set(t * 5 + ds.phase * 8, t * 4, t * 3);
        ds.mesh.scale.setScalar(Math.max(0.25, 1.0 - u * 0.75));
      }
    },

    getInspector(params, selectedId) {
      const netMode = params.netMode || 'roce_raw';
      const rttUs = Number(params.rttUs ?? 10);
      const portSpeed = Number(params.portSpeed) === 800 ? 800 : 400;
      const m = calcRoceIbMath(netMode, rttUs, portSpeed);

      const focusMap = {
        tx_nics: '聚焦【发送端 GPU NIC】：2 条大象流同时并发抢占出口，在 PFC 死锁场景下甚至会连累第 3 条无辜绿流一起暂停。',
        buffer_tank: `聚焦【交换机队列水位缸】：当前 ${portSpeed}G × ${rttUs} µs 的 BDP = ${fmtKB(m.bdpKB)}，建议 PFC Headroom ≈ ${fmtKB(m.pfcHeadroomKB)}（1.4× BDP）。`,
        spine_paths: '聚焦【4 路 Spine 并行链路】：对比静态 ECMP 哈希碰撞把 Spine #0 堵死，vs Packet Spraying / IB 自适应路由把 4 路带宽全部吃满！',
        rx_feedback: '聚焦【闭环拥塞反馈】：对比 RoCEv2 的 ECN→CNP 端到端软控速、PFC 逐跳硬刹车，以及 InfiniBand 原生逐跳 Credit 信用授权。'
      };

      const eli5Map = {
        roce_raw:
          `<strong>RDMA 极度怕丢包！</strong>在裸跑以太网里，两条 ${portSpeed}G 大象流哈希撞进同一条 Spine #0，交换机 Buffer 瞬间溢出丢包。RDMA 默认触发 <strong>Go-Back-N 整段重传</strong>，哪怕只有 1% 丢包，有效吞吐也会雪崩式腰斩到 <strong>~${m.goodputPct}%</strong>！`,
        roce_pfc_deadlock:
          `为了不丢包，很多人直接打开 <strong>PFC（优先级流控）</strong>却没调好 ECN：一旦队列越过红线，交换机就往上游狂发红色 <code>PAUSE</code> 帧强行踩急刹！可怕的是 PFC 是按端口/队列整锅端，连旁边绿色无辜控制流也被一起冻僵（队头阻塞），多台交换机互相 PAUSE 甚至引发<strong>全集群死锁</strong>！`,
        roce_tuned:
          `满血 RoCEv2 的秘诀是<strong>“ECN 温和点刹 + 逐包喷洒”</strong>：队列刚摸到绿线 <code>K_min</code> 就给包打上 ECN 标记，接收端立刻回发青色 <code>CNP</code> 通知发送端平滑降速，让水位稳稳停在 <code>K_min~K_max</code> 之间（永远不碰红色 PFC！）；再配合 <strong>Packet Spraying</strong> 把大象流拆散喷洒到 4 条 Spine，实测跑到 <strong>~95% 线速</strong>！`,
        ib_ar:
          `<strong>InfiniBand（IB）生来就是为超算打造的“物理无损网”</strong>：它底层自带<strong>逐跳 Credit 信用机制</strong>——下游必须先把空位信用发回来，上游才允许发包，物理上<strong>绝对不可能丢包</strong>！再配合硬件级<strong>自适应路由（AR）</strong>在亚微秒内绕开拥塞 Spine，开箱即跑满 <strong>~98% 线速</strong>，几乎无需人工调参！`
      };

      return {
        badges: [m.badge, `${portSpeed}G (${m.bwGBs} GB/s)`, `RTT ${rttUs} µs`],
        title: m.name,
        subtitle: (selectedId && focusMap[selectedId]) || '一图看懂 InfiniBand 与 RoCEv2 的真实工程差距：丢包雪崩、PFC 死锁、ECN/DCQCN 水线与 BDP 精确计算。',
        eli5: eli5Map[netMode] || eli5Map.roce_raw,
        kpis: [
          { k: '有效吞吐 (Goodput)', v: `${m.goodputPct}% (${m.effectiveGBs} GB/s)`, s: `线速上限 ${m.bwGBs} GB/s (${portSpeed}G)`, color: m.color },
          { k: '带宽时延积 (BDP)', v: fmtKB(m.bdpKB), s: `${m.bwGBs} GB/s × ${rttUs} µs 空中在途数据`, color: '#38bdf8' },
          { k: '推荐 PFC Headroom', v: fmtKB(m.pfcHeadroomKB), s: `≈ 1.4 × BDP (含 MAC 反应+序列化)`, color: '#f59e0b' },
          { k: '丢包与流控状态', v: m.dropRate, s: m.pfcStatus, color: netMode === 'roce_raw' || netMode === 'roce_pfc_deadlock' ? '#f43f5e' : '#10b981' }
        ],
        formula:
          `精确 BDP 与 RoCEv2 Buffer 水线推导 (${portSpeed}G, RTT = ${rttUs} µs):\n` +
          `单向线速 BW     = <code>${portSpeed} Gb/s ÷ 8 = ${m.bwGBs} GB/s</code>\n` +
          `在途数据 BDP    = <code>BW × RTT = ${m.bwGBs} GB/s × ${rttUs} µs = ${m.bdpKB.toLocaleString()} KB</code>${m.bdpKB >= 1000 ? ` (${(m.bdpKB / 1000).toFixed(2)} MB)` : ''}\n` +
          `PFC Headroom   ≈ <code>1.4 × BDP = ${m.pfcHeadroomKB.toLocaleString()} KB</code> (防止 PAUSE 发出后在途包溢出!)\n` +
          `ECN 建议水线    : <code>K_min ≈ ${m.kMinKB} KB</code> (开始标记) → <code>K_max ≈ ${m.kMaxKB} KB</code> (100% 标记, 远低于 PFC XOFF)`,
        deepPoints: [
          `<strong>为什么 800G 时代 Headroom 必须翻倍？</strong><code>1 GB/s × 1 µs = 1 KB</code>。在 10 µs 集群 RTT 下，400G 的在途数据 BDP 是 500 KB，而 800G 直接翻倍到 <strong>1,000 KB (1.0 MB)</strong>！如果交换机 PFC Headroom 仍沿用旧的 300 KB 默认值，PAUSE 信号还没飞回上游网卡，在途数据就已经把端口缓存撑爆丢包了！`,
          '<strong>ECMP 哈希碰撞 vs Packet Spraying / AR：</strong>大模型集合通信是典型的“流数极少、单流极大”的大象流（Elephant Flow），传统 5 元组 ECMP 极易把 2 条 400G 流撞进同一条 Spine 端口导致 50% 带宽白白浪费。NVIDIA Spectrum-X、UEC 及 InfiniBand 均通过逐包喷洒/自适应路由 + 接收端硬件乱序重排（OOO）彻底消灭哈希碰撞。',
          '<strong>生产排障黄金法则（RoCEv2）：</strong>一定要保证 <code>K_min &lt; K_max &lt; PFC_XOFF</code> 且开启 <strong>PFC Watchdog</strong>（检测到持续 PAUSE 超过 100–200 ms 自动降级丢包破除死锁），把 PFC 当作“安全气囊”而非“日常刹车”！'
        ]
      };
    }
  };

  return [modeFourPlanes, modeRailClos, modeRoceIb];
}
