import { createInfraLab } from '../infra/infraShell.js';
import { createMaterials } from '../utils/materials.js';
import { createRoomPowerBmcModes } from './dcRoomPowerBmc.js';
import { createNetworkingModes } from './dcNetworking.js';
import { createDcimHeteroModes } from './dcDcimHetero.js';

const mats = createMaterials();
const [roomOverview, powerLoad, bmcOob] = createRoomPowerBmcModes(mats);
const [netThreePlanes, netRailClos, netRoceIb] = createNetworkingModes(mats);
const [dcimFacility, heteroCluster] = createDcimHeteroModes(mats);

// Ordered seamlessly across all 8 production modes:
// 1. Virtual Data Center Room Overview
// 2-4. Deep Networking Focus (4-Plane Isolation -> Rail-Optimized Clos + BOM -> RoCEv2 vs IB PFC/ECN/Spray)
// 5. Power 2N Redundancy & 3-Phase Load Failure Drill
// 6. BMC / IPMI / Redfish OOB & Bare-Metal PXE Ops
// 7. DCIM Facility Monitoring, Structural Floor Load & NFPA 2001 Clean-Agent Fire Safety
// 8. Heterogeneous AI Cluster Co-Scheduling, Unified Fabric & Cross-Island PD
createInfraLab({
  labId: 'datacenter',
  infraBase: '../infra/',
  accent: '#00f5d4',
  kicker: 'VIRTUAL AI DATA CENTER · NETWORKING · POWER · BMC · DCIM · HETERO',
  title: '🏢 AI 智算虚拟机房建设与组网 3D 实验室',
  initialParams: {
    // Mode 1: Room Overview
    roomType: 'dlc_140kw',
    showAirflow: '1',
    // Mode 2: 4-Plane Networking
    planeFilter: 'all',
    portSpeed: 400,
    // Mode 3: Rail-Optimized Clos BOM
    clusterGpus: 1024,
    topoMode: 'rail',
    oversub: 1,
    // Mode 4: RoCEv2 vs IB Tuning
    netMode: 'roce_tuned',
    rttUs: 10,
    // Mode 5: Power & 2N Load Drill
    rackKw: 40,
    powerFault: 'normal',
    busLoadPct: 40,
    // Mode 6: BMC / OOB Ops
    bmcScenario: 'standby_wake',
    // Mode 7: DCIM, Floor Loading & NFPA 2001 Fire Safety
    dcimEvent: 'normal',
    facilityMw: 50,
    targetPue: 1.12,
    // Mode 8: Heterogeneous Cluster Co-Scheduling & Fabric
    heteroMode: 'unified_route'
  },
  modes: [
    roomOverview,
    netThreePlanes,
    netRailClos,
    netRoceIb,
    powerLoad,
    bmcOob,
    dcimFacility,
    heteroCluster
  ]
});
