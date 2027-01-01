import { createInfraLab } from '../infra/infraShell.js';
import { createMaterials } from '../utils/materials.js';
import { createRoomPowerBmcModes } from './dcRoomPowerBmc.js';
import { createNetworkingModes } from './dcNetworking.js';

const mats = createMaterials();
const [roomOverview, powerLoad, bmcOob] = createRoomPowerBmcModes(mats);
const [netThreePlanes, netRailClos, netRoceIb] = createNetworkingModes(mats);

// Ordered seamlessly:
// 1. Virtual Data Center Room Overview
// 2-4. Deep Networking Focus (4-Plane Isolation -> Rail-Optimized Clos + BOM -> RoCEv2 vs IB PFC/ECN/Spray)
// 5. Power 2N Redundancy & 3-Phase Load Failure Drill
// 6. BMC / IPMI / Redfish OOB & Bare-Metal PXE Ops
createInfraLab({
  labId: 'datacenter',
  infraBase: '../infra/',
  accent: '#00f5d4',
  kicker: 'VIRTUAL AI DATA CENTER · NETWORKING · POWER · BMC',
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
    bmcScenario: 'standby_wake'
  },
  modes: [
    roomOverview,
    netThreePlanes,
    netRailClos,
    netRoceIb,
    powerLoad,
    bmcOob
  ]
});
