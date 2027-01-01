import { createInfraLab } from './infraShell.js';

// ============================================================================
// Verified Engineering & Physics Calculators (Zero Approximations / Exact Math)
// ============================================================================

function calcPowerMetrics(busVoltage, rackKw) {
  const powerW = rackKw * 1000;
  const currentA = powerW / busVoltage;
  const currentAt54A = powerW / 54;
  const currentReduction = busVoltage / 54; // 800 / 54 = 14.8148x
  const lossReductionFixedR = currentReduction * currentReduction; // (800 / 54)^2 = 219.48x

  // Reference busbar resistance (fixed conductor comparison: 0.5 mOhm = 0.0005 Ohm)
  const rRefOhm = 0.0005;
  const lossRefW = currentA * currentA * rRefOhm;
  const lossAt54W = currentAt54A * currentAt54A * rRefOhm;

  // Copper busbar sizing at J = 2.0 A/mm^2 engineering ampacity (per pole; 2 poles = + & -)
  const ampacity = 2.0;
  const areaPerPoleMm2 = currentA / ampacity;
  const copperKgPerMeter = 2 * areaPerPoleMm2 * 0.00896; // rho_Cu = 8.96 g/cm^3

  // Grid-to-chip conversion stages & efficiency
  const stages = busVoltage === 800
    ? { count: 3, eff: 0.935, label: '13.8kV SST → 800V DC → 48V/12V IBC → 0.8V VRM', psuU: 2 }
    : busVoltage === 400
      ? { count: 4, eff: 0.905, label: '13.8kV → 400V HVDC → 50V Shelf → 12V → 0.8V VRM', psuU: 4 }
      : { count: 5, eff: 0.865, label: '13.8kV → 480V AC → UPS → 54V PSU → 12V → 0.8V VRM', psuU: rackKw >= 600 ? 18 : rackKw >= 240 ? 10 : 6 };

  const gridInputKw = rackKw / stages.eff;
  const conversionLossKw = gridInputKw - rackKw;

  return {
    powerW,
    currentA,
    currentAt54A,
    currentReduction,
    lossReductionFixedR,
    rRefOhm,
    lossRefW,
    lossAt54W,
    ampacity,
    areaPerPoleMm2,
    copperKgPerMeter,
    stages,
    gridInputKw,
    conversionLossKw
  };
}

function calcCoolingMetrics(coolingMode, coolRackKw, deltaT) {
  const powerW = coolRackKw * 1000;
  const cpWater = 4186; // J/(kg*K), density ~ 1 kg/L
  const flowLs = powerW / (cpWater * deltaT);
  const flowLpm = flowLs * 60;

  // Air comparison: rho * cp_air = 1.2 * 1005 = 1206 J/(m^3*K)
  const airFlowM3s = powerW / (1206 * deltaT);
  const airFlowCfm = airFlowM3s * 2118.88;

  // Exact additive PUE breakdown: PUE = 1.00 + cooling + power + misc
  let pCool = 0.05;
  let pPower = 0.04;
  let pMisc = 0.01;
  let supplyC = 35;
  let modeName = '温水液冷 DLC (Direct-to-Chip)';
  let chillerFree = true;
  let thermalWarning = false;

  if (coolingMode === 'air') {
    pCool = coolRackKw <= 40 ? 0.38 : coolRackKw <= 140 ? 0.45 : 0.50;
    pPower = 0.08;
    pMisc = 0.02;
    supplyC = 20;
    modeName = '传统风冷 CRAC + 冷水机组';
    chillerFree = false;
    thermalWarning = coolRackKw > 50;
  } else if (coolingMode === 'dlc_warm') {
    // Lower deltaT -> higher pump flow -> slightly higher pump overhead
    pCool = deltaT >= 10 ? 0.045 : deltaT >= 8 ? 0.055 : 0.068;
    pPower = 0.04;
    pMisc = 0.01;
    supplyC = 38; // 35-45C warm water enables zero-chiller dry cooler
    modeName = '温水液冷 DLC (45°C 无冷机免费冷却)';
    chillerFree = true;
  } else {
    pCool = deltaT >= 10 ? 0.025 : 0.035;
    pPower = 0.035;
    pMisc = 0.01;
    supplyC = 42;
    modeName = '单相/两相浸没式液冷 (Immersion)';
    chillerFree = true;
  }

  const returnC = supplyC + deltaT;
  const pue = 1 + pCool + pPower + pMisc;
  const facilityKw = coolRackKw * pue;
  const overheadKw = facilityKw - coolRackKw;
  const airBaselinePue = 1.55;
  // Annual energy saved per 10 MW IT facility vs Air PUE 1.55
  const savedMwhPer10MwYr = Math.max(0, (airBaselinePue - pue) * 10 * 8760);

  return {
    powerW,
    cpWater,
    flowLs,
    flowLpm,
    airFlowM3s,
    airFlowCfm,
    pCool,
    pPower,
    pMisc,
    pue,
    facilityKw,
    overheadKw,
    supplyC,
    returnC,
    modeName,
    chillerFree,
    thermalWarning,
    savedMwhPer10MwYr
  };
}

function calcFaultMetrics(numNodes, recoverMin, mtbfDays) {
  const mtbfNodeHours = mtbfDays * 24;
  const mttiHours = mtbfNodeHours / numNodes;
  const mttiMin = mttiHours * 60;
  const failuresPerDay = 24 / mttiHours;

  // Checkpoint interval matched to storage/recovery tier; wasted work = 0.5 * T_ckpt
  const ckptIntervalMin = recoverMin <= 2 ? 3 : recoverMin <= 15 ? 10 : 20;
  const wastedMin = ckptIntervalMin / 2;

  const ettr = mttiMin / (mttiMin + recoverMin + wastedMin);
  const ettrPct = ettr * 100;
  const totalGpus = numNodes * 8;
  const effectiveGpus = totalGpus * ettr;
  const lostGpuHoursPerDay = totalGpus * 24 * (1 - ettr);

  // Baseline comparison: 45 min cold recovery
  const ettrColdPct = (mttiMin / (mttiMin + 45 + 10)) * 100;
  const ettrHotPct = (mttiMin / (mttiMin + 2 + 1.5)) * 100;

  return {
    mtbfNodeHours,
    mttiHours,
    mttiMin,
    failuresPerDay,
    ckptIntervalMin,
    wastedMin,
    ettr,
    ettrPct,
    totalGpus,
    effectiveGpus,
    lostGpuHoursPerDay,
    ettrColdPct,
    ettrHotPct
  };
}

function calcEconMetrics(gpuHourlyUsd, batchSize, goodputPerGpu) {
  const tokensPerGpuHour = goodputPerGpu * 3600;
  const millionTokensPerGpuHour = tokensPerGpuHour / 1e6;
  const costPerMillionUsd = (gpuHourlyUsd * 1e6) / tokensPerGpuHour;

  // Exact continuous-batching Little's Law identity: Goodput = B / TPOT
  const tpotMs = (batchSize / goodputPerGpu) * 1000;
  const perUserTokS = goodputPerGpu / batchSize;
  const sloLimitMs = 50; // 20 tok/s/user interactive SLO wall
  const sloMet = tpotMs <= sloLimitMs;

  // Effective SLO-compliant goodput (penalized if breaching SLO wall)
  const sloGoodput = sloMet ? goodputPerGpu : goodputPerGpu * (sloLimitMs / tpotMs);

  // MFU strictly using Dense BF16 Peak (H100 SXM5 = 989 TFLOPS BF16 Dense / 1,979 TFLOPS FP8 Dense; NEVER 2:4 Sparse!)
  // Reference 70B active-parameter model: 2N = 140 GFLOPs/token = 0.14 TFLOPs/token
  const densePeakTflops = 989; // H100 SXM5 BF16 Dense (FP8 Dense = 1,979 TFLOPS)
  const sparseMarketingTflops = 1979; // H100 SXM5 BF16 2:4 Sparse (FP8 2:4 Sparse = 3,958 TFLOPS)
  const flopsPerTokenT = 0.14;
  const achievedTflops = goodputPerGpu * flopsPerTokenT;
  const mfuPct = (achievedTflops / densePeakTflops) * 100;

  // 10,000-GPU Factory Daily Output
  const factoryDailyBillionTok = (10000 * goodputPerGpu * 86400) / 1e9;
  const factoryHourlyUsd = 10000 * gpuHourlyUsd;

  // Hardware roofline curve optimal point on 3D surface (for 50ms SLO)
  // T_roof(B) = T_max * B / (B + B_knee), T_max = 3200, B_knee = 56
  // TPOT(B) = B / T_roof(B) * 1000 = (B + 56) / 3.2 <= 50 => B_opt = 104
  const optBatch = 104;
  const optGoodput = (3200 * optBatch) / (optBatch + 56); // 2080 tok/s
  const optCostPer1M = (gpuHourlyUsd * 1e6) / (optGoodput * 3600);

  return {
    tokensPerGpuHour,
    millionTokensPerGpuHour,
    costPerMillionUsd,
    tpotMs,
    perUserTokS,
    sloLimitMs,
    sloMet,
    sloGoodput,
    densePeakTflops,
    sparseMarketingTflops,
    flopsPerTokenT,
    achievedTflops,
    mfuPct,
    factoryDailyBillionTok,
    factoryHourlyUsd,
    optBatch,
    optGoodput,
    optCostPer1M
  };
}

// ============================================================================
// Helper: Cylinder / Glow Ring Builders
// ============================================================================

function makeCylinder(THREE, rTop, rBot, height, color, opts = {}) {
  const geo = new THREE.CylinderGeometry(rTop, rBot, height, opts.segs ?? 18);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.3,
    metalness: opts.metalness ?? 0.45,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0.2,
    transparent: opts.opacity !== undefined && opts.opacity < 1,
    opacity: opts.opacity ?? 1
  });
  return new THREE.Mesh(geo, mat);
}

// ============================================================================
// MODE 1: 800V DC 供配电与算电协同 (P_loss = I^2 R)
// ============================================================================

const modePower800v = {
  id: 'power_800v',
  label: '⚡ 800V DC 供配电',
  camera: [0.5, 6.4, 15.2],
  target: [0, 1.9, 0],
  controls: [
    {
      key: 'busVoltage',
      type: 'select',
      label: '母线电压架构 (DC Bus)',
      options: [
        { value: 54, label: '54V DC' },
        { value: 400, label: '400V HVDC' },
        { value: 800, label: '800V DC' }
      ]
    },
    {
      key: 'rackKw',
      type: 'select',
      label: '单机柜功率密度 (Rack kW)',
      options: [
        { value: 140, label: '140 kW' },
        { value: 240, label: '240 kW' },
        { value: 600, label: '600 kW' }
      ]
    }
  ],
  nodes: [
    { id: 'substation', name: '13.8kV 园区变电站', short: '中压电网接入 · 算电协同源头', color: '#f59e0b', camera: [-8.5, 5.2, 8.8], target: [-6.4, 1.8, 0] },
    { id: 'sst', name: '固态变压器 SST / 整流柜', short: '800V DC 直转，砍掉多级 AC/DC 损耗', color: '#38bdf8', camera: [-3.5, 4.8, 8.5], target: [-3.2, 1.8, 0] },
    { id: 'busbar', name: '铜母排 (I = P/V & I²R)', short: '截面积与发热量随电流剧烈变化', color: '#f43f5e', camera: [0.5, 4.6, 8.8], target: [0.4, 2.2, 0] },
    { id: 'powershelf', name: '机柜 Power Shelf / IBC', short: '800V→48V 降压与机柜 U 位解放', color: '#a855f7', camera: [4.2, 4.8, 8.2], target: [3.2, 2.2, 0] },
    { id: 'gpu_vrm', name: '垂直 VRM → GPU 硅片', short: '12V→0.8V 千安级核心供电与负载阶跃', color: '#10b981', camera: [7.8, 4.2, 7.2], target: [6.4, 1.4, 0] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
    const m = calcPowerMetrics(params.busVoltage, params.rackKw);
    const ms = ctx.modeState;

    // Platform base
    const base = makeBox(17.5, 0.22, 6.2, 0x0f172a, { roughness: 0.7, metalness: 0.2, wireframeEdge: true, edgeColor: 0x334155 });
    base.position.set(0, 0.11, 0);
    rootGroup.add(base);

    // 1. Utility Substation (x = -6.6)
    const subGrp = new THREE.Group();
    subGrp.position.set(-6.6, 0.22, 0);
    const txBody = makeBox(2.0, 2.4, 2.4, 0x1e293b, { roughness: 0.4, metalness: 0.65, wireframeEdge: true, edgeColor: 0xf59e0b });
    txBody.position.y = 1.2;
    subGrp.add(txBody);
    // Cooling radiator fins
    for (let i = -3; i <= 3; i++) {
      const fin = makeBox(0.08, 1.9, 2.6, 0x334155, { metalness: 0.7 });
      fin.position.set(i * 0.26, 1.15, 0);
      subGrp.add(fin);
    }
    // 3-phase HV ceramic bushings on top
    for (let i = -1; i <= 1; i++) {
      const bush = makeCylinder(THREE, 0.11, 0.16, 1.0, 0xd97706, { emissive: 0xf59e0b, emissiveIntensity: 0.35 });
      bush.position.set(i * 0.55, 2.9, 0);
      subGrp.add(bush);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.035, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.5 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(i * 0.55, 3.05, 0);
      subGrp.add(ring);
    }
    registerPickable(subGrp, 'substation');
    rootGroup.add(subGrp);

    // 2. SST / Rectifier Cabinet (x = -3.2)
    const sstGrp = new THREE.Group();
    sstGrp.position.set(-3.2, 0.22, 0);
    const is800 = params.busVoltage === 800;
    const is54 = params.busVoltage === 54;
    if (is800) {
      // Compact SiC Solid-State Transformer
      const sstCab = makeBox(1.5, 2.8, 1.8, 0x0f2942, { wireframeEdge: true, edgeColor: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.22 });
      sstCab.position.y = 1.4;
      sstGrp.add(sstCab);
      for (let r = 0; r < 4; r++) {
        const mod = makeBox(1.25, 0.42, 1.85, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.45 });
        mod.position.y = 0.55 + r * 0.56;
        sstGrp.add(mod);
      }
    } else if (is54) {
      // Bulky legacy multi-stage AC Transformer + UPS + PDU chain
      const colors = [0x475569, 0x7f1d1d, 0x64748b];
      for (let k = 0; k < 3; k++) {
        const cab = makeBox(0.75, 2.6, 2.2, colors[k], { wireframeEdge: true, edgeColor: 0xf43f5e, emissive: 0x991b1b, emissiveIntensity: 0.25 });
        cab.position.set((k - 1) * 0.86, 1.3, 0);
        sstGrp.add(cab);
      }
    } else {
      // 400V HVDC Rectifier
      const cab1 = makeBox(1.0, 2.7, 2.0, 0x1e3a5f, { wireframeEdge: true, edgeColor: 0x60a5fa });
      cab1.position.set(-0.55, 1.35, 0);
      const cab2 = makeBox(1.0, 2.7, 2.0, 0x172554, { wireframeEdge: true, edgeColor: 0x60a5fa });
      cab2.position.set(0.55, 1.35, 0);
      sstGrp.add(cab1, cab2);
    }
    registerPickable(sstGrp, 'sst');
    rootGroup.add(sstGrp);

    // 3. Dynamic Copper Busbar (x from -2.1 to 2.4, plus vertical rack busbar at x = 2.45)
    // Thickness dynamically scales with I = P / V !
    const busGrp = new THREE.Group();
    const normCurrent = Math.min(1.0, m.currentA / 4500); // 4444A -> ~1.0, 300A -> 0.067
    const barThick = 0.075 + Math.pow(Math.min(m.currentA, 11111) / 4500, 0.72) * 0.52; // Dramatic visual proof!
    const heatFactor = Math.min(1.0, Math.pow(m.currentA / 3200, 1.4));
    const copperColor = new THREE.Color().setRGB(
      0.85 + heatFactor * 0.15,
      0.48 - heatFactor * 0.34,
      0.22 - heatFactor * 0.16
    );
    const heatEmissive = new THREE.Color().setRGB(
      0.95 * heatFactor,
      0.16 * heatFactor,
      0.06 * heatFactor
    );

    const busMat = new THREE.MeshStandardMaterial({
      color: copperColor,
      metalness: 0.78 - heatFactor * 0.25,
      roughness: 0.22,
      emissive: heatEmissive,
      emissiveIntensity: 0.15 + heatFactor * 1.35
    });

    // Twin horizontal poles (+DC and -DC)
    const poleSep = Math.max(0.32, barThick * 1.25);
    const horizLen = 4.6;
    const hBarPos = new THREE.Mesh(new THREE.BoxGeometry(horizLen, barThick, barThick), busMat);
    hBarPos.position.set(0.25, 2.55, -poleSep * 0.5);
    const hBarNeg = new THREE.Mesh(new THREE.BoxGeometry(horizLen, barThick, barThick), busMat);
    hBarNeg.position.set(0.25, 2.55, poleSep * 0.5);
    busGrp.add(hBarPos, hBarNeg);

    // Twin vertical busbars climbing the rack backplane
    const vBarPos = new THREE.Mesh(new THREE.BoxGeometry(barThick, 4.1, barThick), busMat);
    vBarPos.position.set(2.55, 2.35, -poleSep * 0.5);
    const vBarNeg = new THREE.Mesh(new THREE.BoxGeometry(barThick, 4.1, barThick), busMat);
    vBarNeg.position.set(2.55, 2.35, poleSep * 0.5);
    busGrp.add(vBarPos, vBarNeg);

    // Insulator clamps along horizontal busbar
    for (let cx = -1.2; cx <= 1.6; cx += 1.4) {
      const clamp = makeBox(0.18, barThick + 0.18, poleSep + barThick + 0.22, 0x334155, { roughness: 0.5 });
      clamp.position.set(cx, 2.55, 0);
      busGrp.add(clamp);
    }

    // Resistive heat loss rising embers (count & glow scale with I^2 R!)
    const heatParticles = [];
    const heatCount = Math.max(4, Math.min(44, Math.round(4 + heatFactor * 40)));
    for (let i = 0; i < heatCount; i++) {
      const p = makePulsePacket(0.05 + heatFactor * 0.05, heatFactor > 0.35 ? 0xf43f5e : 0xfbbf24);
      const baseX = -1.7 + (i / heatCount) * 4.2;
      const baseZ = (i % 2 === 0 ? -1 : 1) * (poleSep * 0.5) + (Math.sin(i * 7.3) * 0.16);
      p.userData = { baseX, baseZ, phase: (i * 0.37) % 1, speed: 0.45 + heatFactor * 0.9 };
      busGrp.add(p);
      heatParticles.push(p);
    }

    registerPickable(busGrp, 'busbar');
    rootGroup.add(busGrp);

    // 4. Rack Power Shelf & IBC (x = 3.55)
    const rackGrp = new THREE.Group();
    rackGrp.position.set(3.55, 0.22, 0);
    // Transparent rack frame
    const frame = makeBox(1.85, 4.4, 2.1, 0x0f172a, { opacity: 0.22, wireframeEdge: true, edgeColor: 0x64748b });
    frame.position.y = 2.2;
    rackGrp.add(frame);

    // Power shelves (fewer shelves at 800V -> more U-space for GPU trays!)
    const shelfCount = is800 ? 1 : params.busVoltage === 400 ? 2 : (params.rackKw >= 600 ? 5 : 3);
    const totalSlots = 8;
    for (let s = 0; s < totalSlots; s++) {
      const isPowerShelf = s < shelfCount;
      const trayColor = isPowerShelf ? 0xa855f7 : 0x10b981;
      const tray = makeBox(1.62, 0.38, 1.85, isPowerShelf ? 0x3b0764 : 0x064e3b, {
        wireframeEdge: true,
        edgeColor: trayColor,
        emissive: trayColor,
        emissiveIntensity: isPowerShelf ? 0.38 : 0.22
      });
      tray.position.y = 0.4 + s * 0.51;
      rackGrp.add(tray);
    }
    registerPickable(rackGrp, 'powershelf');
    rootGroup.add(rackGrp);

    // 5. Zoomed-in VRM -> GPU Silicon Package (x = 6.6)
    const gpuGrp = new THREE.Group();
    gpuGrp.position.set(6.6, 0.22, 0);
    const pcb = makeBox(2.5, 0.16, 2.6, 0x064e3b, { wireframeEdge: true, edgeColor: 0x10b981 });
    pcb.position.y = 0.8;
    gpuGrp.add(pcb);
    // Vertical VRM Inductor/Power-stage array feeding GPU from underneath & side
    for (let v = 0; v < 5; v++) {
      const vrm = makeBox(0.32, 0.38, 0.36, 0x475569, { metalness: 0.8, emissive: 0x38bdf8, emissiveIntensity: 0.25 });
      vrm.position.set(-0.88, 1.07, -0.8 + v * 0.4);
      gpuGrp.add(vrm);
    }
    // Substrate + Dual GPU Dies + HBM4 stacks
    const substrate = makeBox(1.35, 0.14, 1.55, 0x1e293b, { metalness: 0.6 });
    substrate.position.set(0.25, 0.95, 0);
    gpuGrp.add(substrate);

    const dieMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.75
    });
    const die1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.56), dieMat);
    die1.position.set(0.25, 1.1, -0.34);
    const die2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.56), dieMat);
    die2.position.set(0.25, 1.1, 0.34);
    gpuGrp.add(die1, die2);

    for (let h = 0; h < 4; h++) {
      const zOff = -0.52 + h * 0.35;
      const hbmL = makeBox(0.18, 0.15, 0.24, 0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.45 });
      hbmL.position.set(-0.22, 1.1, zOff);
      const hbmR = makeBox(0.18, 0.15, 0.24, 0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.45 });
      hbmR.position.set(0.72, 1.1, zOff);
      gpuGrp.add(hbmL, hbmR);
    }
    registerPickable(gpuGrp, 'gpu_vrm');
    rootGroup.add(gpuGrp);

    // Connecting power cables (Substation -> SST, Rack -> GPU VRM)
    const link1 = makeTube([[-5.6, 2.2, 0], [-4.5, 2.5, 0], [-3.8, 2.2, 0]], 0.08, 0xf59e0b, 0.85);
    const link2 = makeTube([[4.45, 1.5, 0], [5.2, 1.5, 0], [5.72, 1.28, 0]], 0.075, 0xa855f7, 0.85);
    rootGroup.add(link1.mesh, link2.mesh);

    // Animated current flow pulses along the full chain
    const flowPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.4, 2.2, 0),
      new THREE.Vector3(-3.2, 2.4, 0),
      new THREE.Vector3(0.2, 2.55, 0),
      new THREE.Vector3(2.55, 2.55, 0),
      new THREE.Vector3(3.55, 1.5, 0),
      new THREE.Vector3(5.6, 1.25, 0),
      new THREE.Vector3(6.85, 1.15, 0)
    ]);
    const packets = [];
    const pktColor = is800 ? 0x38bdf8 : is54 ? 0xf43f5e : 0xfbbf24;
    for (let i = 0; i < 16; i++) {
      const pkt = makePulsePacket(is800 ? 0.09 : 0.11, pktColor);
      rootGroup.add(pkt);
      packets.push({ mesh: pkt, offset: i / 16 });
    }

    // 3D Labels
    const lblSub = addLabel([-6.6, 3.8, 0], '13.8kV 变电站', '#f59e0b');
    const lblSst = addLabel([-3.2, 3.6, 0], is800 ? 'SiC 800V SST' : is54 ? 'UPS+54V 整流链' : '400V HVDC', '#38bdf8');
    const lblBus = addLabel([0.2, 3.55, 0], `${params.busVoltage}V 母排 · ${m.currentA.toFixed(0)} A`, heatFactor > 0.35 ? '#f43f5e' : '#fbbf24');
    const lblRack = addLabel([3.55, 5.05, 0], `${params.rackKw}kW 机柜 (${shelfCount}U 供电)`, '#a855f7');
    const lblGpu = addLabel([6.6, 2.25, 0], 'VRM → 0.8V GPU 硅片', '#10b981');

    ms.parts = { subGrp, sstGrp, busGrp, rackGrp, gpuGrp, busMat, dieMat };
    ms.labels = { lblSub, lblSst, lblBus, lblRack, lblGpu };
    ms.heatParticles = heatParticles;
    ms.heatFactor = heatFactor;
    ms.flowPath = flowPath;
    ms.packets = packets;
    ms.normCurrent = normCurrent;

    ctx.setTelemetry(
      `800V 算电协同 · ${params.rackKw}kW @ ${params.busVoltage}V DC → I = ${m.currentA.toFixed(1)} A · 相比 54V 电流降 ${m.currentReduction.toFixed(2)}× · 铜损降 ${m.lossReductionFixedR.toFixed(1)}×`
    );
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    if (!ms.parts) return;
    const ex = ctx.explode;

    // Explode view spreads stages horizontally & lifts GPU VRM
    ms.parts.subGrp.position.x = -6.6 - ex * 1.4;
    ms.parts.sstGrp.position.x = -3.2 - ex * 0.65;
    ms.parts.busGrp.position.y = ex * 0.75;
    ms.parts.rackGrp.position.x = 3.55 + ex * 0.65;
    ms.parts.gpuGrp.position.x = 6.6 + ex * 1.5;
    ms.parts.gpuGrp.position.y = 0.22 + ex * 0.6;

    ms.labels.lblSub.pos.set(-6.6 - ex * 1.4, 3.8, 0);
    ms.labels.lblSst.pos.set(-3.2 - ex * 0.65, 3.6, 0);
    ms.labels.lblBus.pos.set(0.2, 3.55 + ex * 0.75, 0);
    ms.labels.lblRack.pos.set(3.55 + ex * 0.65, 5.05, 0);
    ms.labels.lblGpu.pos.set(6.6 + ex * 1.5, 2.25 + ex * 0.6, 0);

    // Pulse busbar heat glow
    const hf = ms.heatFactor;
    ms.parts.busMat.emissiveIntensity = 0.15 + hf * (1.1 + 0.35 * Math.sin(t * 5.0));
    ms.parts.dieMat.emissiveIntensity = 0.55 + 0.25 * Math.sin(t * 3.5);

    // Rising I^2R thermal embers from copper busbar
    for (const p of ms.heatParticles) {
      const u = (t * p.userData.speed + p.userData.phase) % 1;
      p.position.set(
        p.userData.baseX + Math.sin(t * 3 + p.userData.phase * 12) * 0.08,
        2.55 + u * (0.85 + hf * 1.4),
        p.userData.baseZ
      );
      const s = (1 - u) * (0.8 + hf * 0.9);
      p.scale.setScalar(Math.max(0.01, s));
    }

    // Power packets along delivery chain
    for (const pkt of ms.packets) {
      const u = (t * 0.24 + pkt.offset) % 1;
      ms.flowPath.getPointAt(u, pkt.mesh.position);
      pkt.mesh.position.y += Math.sin(u * Math.PI) * ex * 0.35;
    }
  },

  getInspector(params, selectedId) {
    const m = calcPowerMetrics(params.busVoltage, params.rackKw);
    const nodeNotes = {
      substation: '园区 13.8kV/34.5kV 变电站是吉瓦级 AI 工厂的“心脏”。AI 推理/训练同步阶跃负载（毫秒级从 20% 跳变至 100% 功率）需要电网侧储能/超级电容与算力调度协同削峰填谷。',
      sst: '固态变压器（SST, SiC 碳化硅功率半导体）直接将 13.8kV 中压交流一步整流至 800V 高压直流，省去工频变压器 + AC UPS + 机柜低压整流多级转换，端到端效率提升 5–7%。',
      busbar: '铜母排是 54V 时代的绝对物理死穴：240kW 机柜在 54V 下电流高达 4,444.4A，600kW 更是突破 11,111A——单根铜排就变成一面发烫的“铜墙”；升至 800V DC 后电流骤降 14.81×！',
      powershelf: '54V 方案下 240kW–600kW 机柜需要 10U–18U 空间塞满 AC/DC 电源框；800V DC 引入 Sidecar 或紧凑型 IBC（800V→48V/12V）后，释放整柜空间给更多 GPU 计算托盘。',
      gpu_vrm: '无论外部母线是 54V 还是 800V，最终到达 GPU 硅片的电压都是 ~0.8V（单颗 1,400W–2,000W GPU 需要 ~2,000A 电流！），必须靠紧贴芯片背面的垂直 VRM 完成最后一厘米降压。'
    };

    return {
      badges: [`${params.busVoltage}V DC BUS`, `${params.rackKw} kW/RACK`, `I = ${m.currentA.toFixed(1)} A`],
      title: `800V DC 供配电革命：从“铜墙铁壁”到吉瓦直驱`,
      subtitle: nodeNotes[selectedId] || nodeNotes.busbar,
      eli5: `高压输电为什么能省铜线？因为功率 P = V × I，把电压从 54V 拉高到 800V（提升 14.81 倍），输送同样 ${params.rackKw} kW 的电力，电流只需原来的 1/14.81（${m.currentA.toFixed(1)} A vs ${m.currentAt54A.toFixed(1)} A），固定导体上的电阻发热 I²R 更是狂降 219.5 倍！`,
      kpis: [
        { k: '母线总电流 I = P / V', v: `${m.currentA.toFixed(1)} A`, s: `54V 对比: ${m.currentAt54A.toFixed(1)} A`, color: params.busVoltage === 800 ? '#10b981' : params.busVoltage === 400 ? '#fbbf24' : '#f43f5e' },
        { k: '固定铜排热损降幅', v: `${m.lossReductionFixedR.toFixed(1)}×`, s: `电流降幅 ${m.currentReduction.toFixed(2)}× (vs 54V)`, color: '#38bdf8' },
        { k: '铜排用铜量 (双极/米)', v: `${m.copperKgPerMeter.toFixed(2)} kg/m`, s: `单极截面积 ${m.areaPerPoleMm2.toFixed(0)} mm² (@2 A/mm²)`, color: '#f59e0b' },
        { k: '电网→芯片综合效率', v: `${(m.stages.eff * 100).toFixed(1)}%`, s: `变电损耗 ${m.conversionLossKw.toFixed(1)} kW/柜`, color: '#a855f7' }
      ],
      formula:
        `<div><code>I = P / V</code> = ${(m.powerW).toLocaleString()} W / ${params.busVoltage} V = <code>${m.currentA.toFixed(1)} A</code></div>` +
        `<div>相比 54V 电流倍率: <code>${params.busVoltage} / 54 = ${m.currentReduction.toFixed(2)}×</code></div>` +
        `<div>固定电阻 R = 0.5 mΩ 焦耳热 <code>P_loss = I²·R</code>:</div>` +
        `<div>· 当前 ${params.busVoltage}V: <code>${(m.lossRefW / 1000).toFixed(3)} kW</code> (${m.lossRefW.toFixed(1)} W)</div>` +
        `<div>· 对比 54V: <code>${(m.lossAt54W / 1000).toFixed(2)} kW</code> → 降幅 <code>(${params.busVoltage}/54)² = ${m.lossReductionFixedR.toFixed(1)}×</code></div>` +
        `<div>供配电链路 (${m.stages.count} 级): <code>${m.stages.label}</code></div>`,
      deepPoints: [
        `<strong>Rubin / Kyber 600kW 机柜为何非 800V DC 不可</strong>：600kW 机柜若沿用 54V DC，电流达到 11,111 A，仅正负铜排就需 11,111 mm² 截面积（约 99.6 kg/米纯铜），物理上已无法塞进 48U 机柜背部。`,
        `<strong>NVIDIA 800V HVDC 生态（2026–2027）</strong>：通过 13.8kV→800V DC 固态变压器 + 独立 Power Sidecar 电源柜，将单柜内腾出的空间全部用于计算与 NVLink 交换，同时将端到端铜材消耗降低 45% 以上。`,
        `<strong>算电协同（Grid-Compute Co-Design）</strong>：万卡集群 AllReduce 同步瞬间可在 <10 ms 内引发数十兆瓦功率跳变（dP/dt），现代 Token 工厂在 Power Shelf 集成超级电容/BBU，并联动调度器错峰平滑电力爬坡。`
      ]
    };
  }
};

// ============================================================================
// MODE 2: 液冷 DLC 散热全链路 & PUE 拆解 (Q = m_dot * c_p * dT)
// ============================================================================

const modeLiquidDlc = {
  id: 'liquid_dlc',
  label: '❄️ 液冷 DLC 与 PUE',
  camera: [1.5, 6.2, 14.8],
  target: [0.5, 2.0, 0],
  controls: [
    {
      key: 'coolingMode',
      type: 'select',
      label: '散热技术路线',
      options: [
        { value: 'air', label: '传统风冷' },
        { value: 'dlc_warm', label: '温水 DLC' },
        { value: 'immersion', label: '浸没液冷' }
      ]
    },
    {
      key: 'coolRackKw',
      type: 'select',
      label: '单机柜热功耗 (TDP)',
      options: [
        { value: 40, label: '40 kW' },
        { value: 140, label: '140 kW' },
        { value: 240, label: '240 kW' }
      ]
    },
    {
      key: 'deltaT',
      type: 'range',
      label: '进回水温差 ΔT',
      min: 6,
      max: 14,
      step: 1,
      format: (v) => `${v} °C`
    }
  ],
  nodes: [
    { id: 'rack_coldplates', name: '透明液冷机柜 & 微通道冷板', short: '38°C 温水直触铜冷板带走 GPU 热量', color: '#f97316', camera: [-4.2, 4.6, 8.8], target: [-4.6, 2.2, 0] },
    { id: 'cdu', name: 'CDU 液冷分配单元', short: '板式换热器 + 冗余离心泵 + 一二次侧隔离', color: '#06b6d4', camera: [0.2, 4.4, 8.4], target: [-0.2, 1.8, 0] },
    { id: 'dry_cooler', name: '室外干冷器 / 冷却塔', short: '45°C 温水直排大气 · 全年零压缩机免费冷却', color: '#38bdf8', camera: [4.8, 5.2, 8.8], target: [4.4, 2.4, 0] },
    { id: 'pue_tower', name: '3D PUE 能耗拆解柱', short: 'IT 有效算力 vs 制冷/供电损耗实时对比', color: '#10b981', camera: [8.4, 4.5, 8.0], target: [7.6, 2.0, 0] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
    const m = calcCoolingMetrics(params.coolingMode, params.coolRackKw, params.deltaT);
    const ms = ctx.modeState;

    // Floor slab
    const floor = makeBox(18.0, 0.2, 6.5, 0x0f172a, { roughness: 0.75, wireframeEdge: true, edgeColor: 0x1e3a5f });
    floor.position.set(0.8, 0.1, 0);
    rootGroup.add(floor);

    // 1. Transparent Compute Rack + Cold Plates / Air / Immersion (x = -4.6)
    const rackGrp = new THREE.Group();
    rackGrp.position.set(-4.6, 0.2, 0);

    const glassOuter = makeBox(2.3, 4.5, 2.2, 0x38bdf8, {
      opacity: params.coolingMode === 'immersion' ? 0.24 : 0.14,
      wireframeEdge: true,
      edgeColor: params.coolingMode === 'air' ? 0xf43f5e : 0x38bdf8
    });
    glassOuter.position.y = 2.25;
    rackGrp.add(glassOuter);

    const gpuDies = [];
    const coldPlates = [];
    const trayCount = 6;
    const isOverheated = params.coolingMode === 'air' && params.coolRackKw > 50;

    for (let i = 0; i < trayCount; i++) {
      const y = 0.55 + i * 0.65;
      const tray = makeBox(1.85, 0.1, 1.7, 0x1e293b, { metalness: 0.6 });
      tray.position.y = y;
      rackGrp.add(tray);

      // Two glowing orange/crimson GPUs per tray
      for (const gx of [-0.45, 0.45]) {
        const gMat = new THREE.MeshStandardMaterial({
          color: isOverheated ? 0xef4444 : 0xf97316,
          emissive: isOverheated ? 0xdc2626 : 0xea580c,
          emissiveIntensity: isOverheated ? 1.3 : 0.75,
          roughness: 0.25
        });
        const gpu = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.62), gMat);
        gpu.position.set(gx, y + 0.11, 0);
        rackGrp.add(gpu);
        gpuDies.push(gpu);

        if (params.coolingMode === 'dlc_warm') {
          // Micro-channel copper cold plate sitting directly on GPU
          const cp = makeBox(0.58, 0.08, 0.68, 0xd97706, { metalness: 0.85, roughness: 0.2, emissive: 0x0ea5e9, emissiveIntensity: 0.18 });
          cp.position.set(gx, y + 0.22, 0);
          cp.userData.baseY = y + 0.22;
          rackGrp.add(cp);
          coldPlates.push(cp);
        }
      }

      if (params.coolingMode === 'dlc_warm') {
        // Horizontal micro-loop across tray (cyan in -> crimson out)
        const inPipe = makeTube([[-0.98, y + 0.22, 0], [-0.45, y + 0.24, 0], [0, y + 0.24, 0]], 0.032, 0x06b6d4, 0.9);
        const outPipe = makeTube([[0, y + 0.24, 0], [0.45, y + 0.24, 0], [0.98, y + 0.22, 0]], 0.032, 0xf43f5e, 0.9);
        rackGrp.add(inPipe.mesh, outPipe.mesh);
      }
    }

    // Vertical Supply (cyan) & Return (crimson) Manifolds for DLC
    const airFans = [];
    const immersionBubbles = [];
    if (params.coolingMode === 'dlc_warm') {
      const supplyMan = makeCylinder(THREE, 0.085, 0.085, 4.1, 0x06b6d4, { emissive: 0x06b6d4, emissiveIntensity: 0.45 });
      supplyMan.position.set(-0.98, 2.2, 0);
      const returnMan = makeCylinder(THREE, 0.085, 0.085, 4.1, 0xf43f5e, { emissive: 0xe11d48, emissiveIntensity: 0.45 });
      returnMan.position.set(0.98, 2.2, 0);
      rackGrp.add(supplyMan, returnMan);
    } else if (params.coolingMode === 'air') {
      // Giant high-RPM fans on front/back of rack
      for (let f = 0; f < 4; f++) {
        const fanRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.42, 0.05, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 })
        );
        fanRing.position.set(0, 0.8 + f * 0.98, 1.15);
        rackGrp.add(fanRing);
        const hub = new THREE.Group();
        hub.position.set(0, 0.8 + f * 0.98, 1.15);
        for (let b = 0; b < 4; b++) {
          const blade = makeBox(0.74, 0.11, 0.03, isOverheated ? 0xf43f5e : 0x38bdf8);
          blade.rotation.z = (b * Math.PI) / 4;
          hub.add(blade);
        }
        rackGrp.add(hub);
        airFans.push(hub);
      }
    } else {
      // Dielectric liquid volume + rising convection bubbles
      const tankFluid = makeBox(2.15, 3.9, 2.05, 0x0ea5e9, { opacity: 0.2, roughness: 0.1, metalness: 0.1 });
      tankFluid.position.y = 2.0;
      rackGrp.add(tankFluid);
      for (let b = 0; b < 24; b++) {
        const bub = makePulsePacket(0.055, 0x7dd3fc);
        bub.userData = { x: (Math.sin(b * 3.7) * 0.8), z: (Math.cos(b * 5.1) * 0.7), phase: (b * 0.17) % 1 };
        rackGrp.add(bub);
        immersionBubbles.push(bub);
      }
    }

    registerPickable(rackGrp, 'rack_coldplates');
    rootGroup.add(rackGrp);

    // 2. CDU — Coolant Distribution Unit (x = -0.2)
    const cduGrp = new THREE.Group();
    cduGrp.position.set(-0.2, 0.2, 0);
    const cduShell = makeBox(2.1, 3.3, 2.0, 0x1e293b, { opacity: 0.35, wireframeEdge: true, edgeColor: 0x06b6d4 });
    cduShell.position.y = 1.65;
    cduGrp.add(cduShell);

    // Layered Brazed Plate Heat Exchanger (PHE) inside CDU
    const phePlates = [];
    for (let p = 0; p < 8; p++) {
      const isCold = p % 2 === 0;
      const plate = makeBox(0.07, 1.55, 1.25, isCold ? 0x06b6d4 : 0xf43f5e, {
        emissive: isCold ? 0x0284c7 : 0xe11d48,
        emissiveIntensity: 0.35,
        metalness: 0.75
      });
      const baseX = -0.42 + p * 0.12;
      plate.position.set(baseX, 2.1, 0);
      plate.userData.baseX = baseX;
      cduGrp.add(plate);
      phePlates.push(plate);
    }

    // Twin Redundant Centrifugal Pumps at bottom of CDU
    const pumps = [];
    for (const px of [-0.45, 0.45]) {
      const pumpBody = makeCylinder(THREE, 0.34, 0.34, 0.45, 0x334155, { metalness: 0.8 });
      pumpBody.rotation.x = Math.PI / 2;
      pumpBody.position.set(px, 0.65, 0.45);
      cduGrp.add(pumpBody);
      const rotor = new THREE.Group();
      rotor.position.set(px, 0.65, 0.7);
      const b1 = makeBox(0.48, 0.08, 0.05, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.6 });
      const b2 = makeBox(0.08, 0.48, 0.05, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.6 });
      rotor.add(b1, b2);
      cduGrp.add(rotor);
      pumps.push(rotor);
    }
    registerPickable(cduGrp, 'cdu');
    rootGroup.add(cduGrp);

    // 3. Outdoor Dry Cooler / Cooling Tower (x = 4.3)
    const dryGrp = new THREE.Group();
    dryGrp.position.set(4.3, 0.2, 0);
    // Support legs
    for (const lx of [-1.05, 1.05]) {
      for (const lz of [-0.95, 0.95]) {
        const leg = makeBox(0.14, 1.6, 0.14, 0x475569, { metalness: 0.7 });
        leg.position.set(lx, 0.8, lz);
        dryGrp.add(leg);
      }
    }
    // Finned V-coil heat exchanger bed
    const coilColor = params.coolingMode === 'air' ? 0x64748b : 0x0284c7;
    const coilBed = makeBox(2.4, 1.15, 2.2, 0x1e293b, { wireframeEdge: true, edgeColor: coilColor });
    coilBed.position.y = 2.15;
    dryGrp.add(coilBed);
    // Fin slats
    for (let s = -4; s <= 4; s++) {
      const slat = makeBox(0.06, 0.95, 2.05, 0x94a3b8, { metalness: 0.75, opacity: 0.85 });
      slat.position.set(s * 0.25, 2.15, 0);
      dryGrp.add(slat);
    }
    // Top dual axial fans rejecting heat to outside air
    const dryFans = [];
    for (const fx of [-0.58, 0.58]) {
      const shroud = makeCylinder(THREE, 0.48, 0.52, 0.25, 0x334155, { metalness: 0.7 });
      shroud.position.set(fx, 2.85, 0);
      dryGrp.add(shroud);
      const fanGrp = new THREE.Group();
      fanGrp.position.set(fx, 2.92, 0);
      for (let b = 0; b < 3; b++) {
        const blade = makeBox(0.82, 0.04, 0.14, 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.4 });
        blade.rotation.y = (b * Math.PI) / 3;
        fanGrp.add(blade);
      }
      dryGrp.add(fanGrp);
      dryFans.push(fanGrp);
    }
    registerPickable(dryGrp, 'dry_cooler');
    rootGroup.add(dryGrp);

    // 4. 3D PUE Breakdown Stacked Telemetry Columns (x = 7.7)
    const pueGrp = new THREE.Group();
    pueGrp.position.set(7.7, 0.2, 0);
    const scaleH = 2.3; // 1.0 PUE unit = 2.3m

    // Current mode PUE stack (front)
    const hIt = 1.0 * scaleH;
    const hCool = m.pCool * scaleH;
    const hPwr = (m.pPower + m.pMisc) * scaleH;

    const barIt = makeBox(0.85, hIt, 0.85, 0x10b981, { emissive: 0x059669, emissiveIntensity: 0.38, wireframeEdge: true, edgeColor: 0x34d399 });
    barIt.position.set(-0.55, hIt * 0.5, 0);
    const barCool = makeBox(0.85, Math.max(0.06, hCool), 0.85, params.coolingMode === 'air' ? 0xf43f5e : 0x06b6d4, {
      emissive: params.coolingMode === 'air' ? 0xe11d48 : 0x0891b2,
      emissiveIntensity: 0.5
    });
    barCool.position.set(-0.55, hIt + hCool * 0.5, 0);
    const barPwr = makeBox(0.85, Math.max(0.05, hPwr), 0.85, 0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.4 });
    barPwr.position.set(-0.55, hIt + hCool + hPwr * 0.5, 0);
    pueGrp.add(barIt, barCool, barPwr);

    // Reference Air IDC PUE = 1.55 ghost column (back/right)
    const refH = 1.55 * scaleH;
    const refBar = makeBox(0.75, refH, 0.75, 0xf43f5e, { opacity: 0.22, wireframeEdge: true, edgeColor: 0xf43f5e });
    refBar.position.set(0.55, refH * 0.5, 0);
    pueGrp.add(refBar);

    registerPickable(pueGrp, 'pue_tower');
    rootGroup.add(pueGrp);

    // Piping Loops (Secondary Loop: CDU <-> Rack; Primary Loop: CDU <-> Dry Cooler)
    const secCold = makeTube([[-1.25, 0.75, 0.45], [-2.8, 0.75, 0.45], [-3.6, 0.75, 0.0], [-5.58, 0.75, 0.0]], 0.085, 0x06b6d4, 0.88);
    const secHot = makeTube([[-3.62, 3.85, 0.0], [-2.4, 3.85, 0.0], [-1.25, 2.75, -0.35]], 0.085, 0xf43f5e, 0.88);
    const priHot = makeTube([[0.85, 2.65, -0.4], [2.2, 2.65, -0.4], [3.1, 2.35, -0.4]], 0.095, 0xf43f5e, 0.85);
    const priCold = makeTube([[3.1, 1.85, 0.4], [2.2, 1.65, 0.4], [0.85, 1.15, 0.4]], 0.095, 0x38bdf8, 0.85);
    rootGroup.add(secCold.mesh, secHot.mesh, priHot.mesh, priCold.mesh);

    // Animated coolant droplets along all 4 pipes
    const droplets = [];
    const loopSpecs = [
      { curve: secCold.curve, color: 0x22d3ee, n: 8 },
      { curve: secHot.curve, color: 0xfb7185, n: 8 },
      { curve: priHot.curve, color: 0xf43f5e, n: 7 },
      { curve: priCold.curve, color: 0x38bdf8, n: 7 }
    ];
    for (const sp of loopSpecs) {
      for (let i = 0; i < sp.n; i++) {
        const drop = makePulsePacket(0.11, sp.color);
        rootGroup.add(drop);
        droplets.push({ mesh: drop, curve: sp.curve, offset: i / sp.n });
      }
    }

    // 3D Labels
    const lblRack = addLabel([-4.6, 5.1, 0], `${params.coolRackKw}kW 机柜 · 供${m.supplyC}°C / 回${m.returnC}°C`, isOverheated ? '#f43f5e' : '#f97316');
    const lblCdu = addLabel([-0.2, 4.0, 0], `CDU 换热 · ${m.flowLpm.toFixed(1)} L/min`, '#06b6d4');
    const lblDry = addLabel([4.3, 3.85, 0], m.chillerFree ? '室外干冷器 (零冷机)' : 'CRAC 冷水机组 (高耗电)', '#38bdf8');
    const lblPue = addLabel([7.4, m.pue * scaleH + 0.75, 0], `PUE ${m.pue.toFixed(2)} (vs 风冷 1.55)`, m.pue < 1.2 ? '#10b981' : '#f43f5e');

    ms.groups = { rackGrp, cduGrp, dryGrp, pueGrp };
    ms.labels = { lblRack, lblCdu, lblDry, lblPue };
    ms.pumps = pumps;
    ms.dryFans = dryFans;
    ms.airFans = airFans;
    ms.coldPlates = coldPlates;
    ms.phePlates = phePlates;
    ms.droplets = droplets;
    ms.gpuDies = gpuDies;
    ms.immersionBubbles = immersionBubbles;
    ms.flowSpeed = 0.22 + Math.min(1.0, m.flowLs / 6.0) * 0.65;
    ms.isOverheated = isOverheated;
    ms.pueHeight = m.pue * scaleH + 0.75;

    ctx.setTelemetry(
      `液冷 DLC 热力学 · ${params.coolRackKw}kW @ ΔT=${params.deltaT}°C → 流量 V̇ = ${m.flowLs.toFixed(3)} L/s (${m.flowLpm.toFixed(1)} L/min) · PUE = ${m.pue.toFixed(2)}`
    );
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    if (!ms.groups) return;
    const ex = ctx.explode;

    // Explode lifts cold plates slightly off GPUs and spreads PHE plates
    for (const cp of ms.coldPlates) {
      cp.position.y = cp.userData.baseY + ex * 0.18;
    }
    for (const pl of ms.phePlates) {
      pl.position.x = pl.userData.baseX * (1 + ex * 0.85);
    }
    ms.groups.rackGrp.position.x = -4.6 - ex * 0.8;
    ms.groups.dryGrp.position.x = 4.3 + ex * 0.8;
    ms.groups.pueGrp.position.x = 7.7 + ex * 1.2;

    ms.labels.lblRack.pos.set(-4.6 - ex * 0.8, 5.1, 0);
    ms.labels.lblDry.pos.set(4.3 + ex * 0.8, 3.85, 0);
    ms.labels.lblPue.pos.set(7.4 + ex * 1.2, ms.pueHeight, 0);

    // Spin pumps & fans
    for (const p of ms.pumps) p.rotation.z = -t * (4 + ms.flowSpeed * 10);
    for (const f of ms.dryFans) f.rotation.y = t * 6.5;
    for (const af of ms.airFans) af.rotation.z = t * (ms.isOverheated ? 16 : 9);

    // Flow droplets proportional to V_dot
    for (const d of ms.droplets) {
      const u = (t * ms.flowSpeed + d.offset) % 1;
      d.curve.getPointAt(u, d.mesh.position);
    }

    // Immersion bubbles
    for (const b of ms.immersionBubbles) {
      const u = (t * 0.45 + b.userData.phase) % 1;
      b.position.set(b.userData.x + Math.sin(t * 2 + b.userData.phase * 10) * 0.06, 0.35 + u * 3.4, b.userData.z);
    }

    // Thermal pulse on GPUs
    for (const g of ms.gpuDies) {
      g.material.emissiveIntensity = ms.isOverheated
        ? 0.9 + 0.65 * Math.abs(Math.sin(t * 7))
        : 0.6 + 0.2 * Math.sin(t * 2.5);
    }
  },

  getInspector(params, selectedId) {
    const m = calcCoolingMetrics(params.coolingMode, params.coolRackKw, params.deltaT);
    const nodeText = {
      rack_coldplates: '微通道铜冷板（Micro-Channel Cold Plate）直接贴合 GPU 顶盖，内部数十微米翅片极大提升对流换热系数；相比空气，水的单位体积载热能力高出 3,471 倍！',
      cdu: 'CDU（液冷分配单元）通过板式换热器将高洁净度二次侧（机柜内部去离子水/PG25）与室外一次侧水路物理隔离，并精准控制露点、压差与流速。',
      dry_cooler: '45°C 温水液冷的魔力在于：由于回水高达 48°C–55°C，远高于夏季室外 35°C 气温，仅靠干冷器风扇即可全年直排大气，彻底告别高耗电的压缩机冷水机组（Chiller）！',
      pue_tower: `PUE = 总园区功耗 / IT 算力功耗。将 PUE 从传统风冷 1.55 压低至 ${m.pue.toFixed(2)}，对一座 10MW 算力中心意味着每年直省 ${(m.savedMwhPer10MwYr / 1000).toFixed(1)} GWh 电量！`
    };

    return {
      badges: [m.chillerFree ? 'ZERO-CHILLER FREE COOLING' : 'CHILLER REQUIRED', `PUE ${m.pue.toFixed(2)}`, `${m.flowLpm.toFixed(1)} L/min`],
      title: `液冷 DLC 热力学与 PUE 拆解（${m.modeName}）`,
      subtitle: nodeText[selectedId] || nodeText.rack_coldplates,
      eli5: m.thermalWarning
        ? `⚠️ 警报：${params.coolRackKw} kW 机柜已远超传统风冷物理极限（~45 kW/柜）！若强行用风冷需 ${Math.round(m.airFlowCfm).toLocaleString()} CFM 狂风，GPU 必然撞温降频；而温水 DLC 仅需 ${m.flowLpm.toFixed(1)} L/min 水流就能轻松稳压！`
        : `水的比热容 c_p = 4,186 J/(kg·K)，每升水升温 ${params.deltaT}°C 就能带走 ${(4.186 * params.deltaT).toFixed(1)} kJ 热量。带走整柜 ${params.coolRackKw} kW 热量只需 ${m.flowLs.toFixed(3)} L/s（${m.flowLpm.toFixed(1)} L/min）水流，PUE 压低至 ${m.pue.toFixed(2)}！`,
      kpis: [
        { k: '所需冷却液流量 V̇', v: `${m.flowLs.toFixed(3)} L/s`, s: `= ${m.flowLpm.toFixed(1)} L/min (@ΔT=${params.deltaT}°C)`, color: '#06b6d4' },
        { k: '综合能源效率 PUE', v: `${m.pue.toFixed(2)}`, s: `总能耗 ${m.facilityKw.toFixed(1)} kW (非IT +${m.overheadKw.toFixed(1)} kW)`, color: m.pue <= 1.15 ? '#10b981' : '#f43f5e' },
        { k: '供液 / 回液温度', v: `${m.supplyC}°C → ${m.returnC}°C`, s: m.chillerFree ? '温水直排 · 无需压缩机冷机' : '需 15–20°C 低温冷机', color: '#f97316' },
        { k: '10MW 算力年节电量', v: `${(m.savedMwhPer10MwYr / 1000).toFixed(1)} GWh`, s: `对比 PUE 1.55 传统风冷机房`, color: '#a855f7' }
      ],
      formula:
        `<div><code>Q = ṁ · c_p · ΔT</code>  (纯水 c_p = 4,186 J/(kg·K), ρ ≈ 1 kg/L)</div>` +
        `<div><code>V̇ = P / (4186 × ΔT)</code> = ${m.powerW.toLocaleString()} / (4186 × ${params.deltaT}) = <code>${m.flowLs.toFixed(3)} L/s</code> = <code>${m.flowLpm.toFixed(1)} L/min</code></div>` +
        `<div>同功率空气风量对比: <code>${m.airFlowM3s.toFixed(2)} m³/s (${Math.round(m.airFlowCfm).toLocaleString()} CFM)</code></div>` +
        `<div><code>PUE = 1.00(IT) + ${m.pCool.toFixed(3)}(制冷) + ${m.pPower.toFixed(3)}(配电) + ${m.pMisc.toFixed(3)}(杂项) = ${m.pue.toFixed(2)}</code></div>`,
      deepPoints: [
        `<strong>为什么提高 ΔT 能降泵功</strong>：流量与 ΔT 成反比，而管路水泵功耗与流量的立方成正比（P_pump ∝ V̇³）。在芯片结温允许下适当拉大 ΔT（如 10–12°C）能大幅降低 CDU 泵耗。`,
        `<strong>100% 液冷 vs 混合液冷</strong>：GB200 NVL72 约 80–85% 液冷（仍需风冷带走光模块/电源热量）；Rubin NVL72 迈向 100% 全温水 DLC（45°C 进液），彻底取消机房高架风道和压缩机冷机。`,
        `<strong>WUE（水资源利用效率）</strong>：开式冷却塔靠蒸发散热会消耗巨量淡水；干冷器（Dry Cooler）闭式循环结合 45°C 高回水温差，实现近零耗水（Zero-Water Cooling）。`
      ]
    };
  }
};

// ============================================================================
// MODE 3: 万卡集群高可用、故障注入与 ETTR (Effective Training Time Ratio)
// ============================================================================

const FAULT_CATALOG = [
  { code: 'HBM ECC DBE', desc: 'HBM 不可纠正双比特错误 (Uncorrectable ECC)' },
  { code: 'GPU XID 79', desc: 'GPU 掉卡失联 (Fallen off the Bus)' },
  { code: 'OPTICAL FLAP', desc: '800G 光模块瞬断闪断 (Link Flap)' },
  { code: 'SILENT SDC', desc: '静默数据损坏 (Silent Data Corruption)' }
];

const modeFaultEttr = {
  id: 'fault_ettr',
  label: '🛡️ 万卡容错与 ETTR',
  camera: [0.2, 8.6, 13.8],
  target: [0, 1.4, 0.2],
  controls: [
    {
      key: 'numNodes',
      type: 'select',
      label: '集群计算节点数 (8 GPU/节点)',
      options: [
        { value: 128, label: '128' },
        { value: 512, label: '512' },
        { value: 1024, label: '1,024' },
        { value: 2048, label: '2,048' }
      ]
    },
    {
      key: 'recoverMin',
      type: 'select',
      label: '单次故障恢复耗时 T_recover',
      options: [
        { value: 2, label: '2 min (热备)' },
        { value: 15, label: '15 min (NVMe)' },
        { value: 45, label: '45 min (冷启)' }
      ]
    },
    {
      key: 'mtbfDays',
      type: 'select',
      label: '单节点平均无故障 MTBF',
      options: [
        { value: 30, label: '30 天' },
        { value: 60, label: '60 天' },
        { value: 120, label: '120 天' }
      ]
    }
  ],
  nodes: [
    { id: 'cluster_grid', name: '同步训练计算节点阵列', short: 'AllReduce 同步波纹 · 单点故障即拖停全局', color: '#10b981', camera: [0, 8.2, 11.8], target: [0, 0.8, 0.5] },
    { id: 'spare_pool', name: '热备节点池 (Warm Spare)', short: '预热待命 · 故障发生秒级顶替隔离节点', color: '#06b6d4', camera: [-7.2, 5.2, 8.2], target: [-6.0, 1.0, 0] },
    { id: 'ckpt_vault', name: '异步内存 Checkpoint 保险库', short: '秒级异步快照与回滚 · 压榨 T_wasted', color: '#a855f7', camera: [7.2, 5.2, 8.2], target: [6.2, 1.8, 0] },
    { id: 'health_ctrl', name: '遥测自愈控制面 (Telemetry)', short: 'XID / ECC / 光模块探针自动隔离排障', color: '#f43f5e', camera: [0.5, 7.6, 10.2], target: [0, 4.4, 0] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, makeBox, makePulsePacket, addLabel, registerPickable } = ctx;
    const m = calcFaultMetrics(params.numNodes, params.recoverMin, params.mtbfDays);
    const ms = ctx.modeState;

    // Cluster floor
    const floor = makeBox(16.8, 0.18, 10.2, 0x0f172a, { roughness: 0.7, wireframeEdge: true, edgeColor: 0x1e3a5f });
    floor.position.set(0, 0.09, 0);
    rootGroup.add(floor);

    // 1. Cluster Compute Node Grid (8 x 8 visual pods representing numNodes)
    const gridGrp = new THREE.Group();
    const cols = 8;
    const rows = 8;
    const spacing = 1.02;
    const nodes = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - (cols - 1) / 2) * spacing;
        const z = (r - (rows - 1) / 2) * spacing;
        const mat = new THREE.MeshStandardMaterial({
          color: 0x065f46,
          emissive: 0x10b981,
          emissiveIntensity: 0.45,
          roughness: 0.28,
          metalness: 0.55
        });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.55, 0.72), mat);
        mesh.position.set(x, 0.46, z);
        gridGrp.add(mesh);
        nodes.push({ mesh, mat, basePos: new THREE.Vector3(x, 0.46, z), r, c, idx: r * cols + c });
      }
    }
    registerPickable(gridGrp, 'cluster_grid');
    rootGroup.add(gridGrp);

    // Fault shockwave ring (hidden until fault phase)
    const shockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.58, 32),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    shockRing.rotation.x = -Math.PI / 2;
    shockRing.visible = false;
    rootGroup.add(shockRing);

    // 2. Warm Spare Pool on Left (x = -6.0)
    const spareGrp = new THREE.Group();
    spareGrp.position.set(-6.0, 0.18, 0);
    const sparePad = makeBox(1.8, 0.12, 5.4, 0x083344, { wireframeEdge: true, edgeColor: 0x06b6d4 });
    sparePad.position.y = 0.06;
    spareGrp.add(sparePad);
    const sparePods = [];
    for (let s = 0; s < 4; s++) {
      const sp = makeBox(0.74, 0.56, 0.74, 0x0891b2, { emissive: 0x06b6d4, emissiveIntensity: 0.65 });
      sp.position.set(0, 0.42, -1.65 + s * 1.1);
      spareGrp.add(sp);
      sparePods.push(sp);
    }
    registerPickable(spareGrp, 'spare_pool');
    rootGroup.add(spareGrp);

    // Flying spare actor (glides from spare pool into faulty slot!)
    const flyingSpare = makeBox(0.74, 0.56, 0.74, 0x22d3ee, { emissive: 0x06b6d4, emissiveIntensity: 1.0 });
    flyingSpare.visible = false;
    rootGroup.add(flyingSpare);

    // 3. In-Memory / NVMe Checkpoint Vault on Right (x = 6.1)
    const ckptGrp = new THREE.Group();
    ckptGrp.position.set(6.1, 0.18, 0);
    const vaultCore = makeBox(1.9, 3.2, 2.8, 0x2e1065, { opacity: 0.6, wireframeEdge: true, edgeColor: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.3 });
    vaultCore.position.y = 1.6;
    ckptGrp.add(vaultCore);
    for (let l = 0; l < 5; l++) {
      const slab = makeBox(1.6, 0.28, 2.4, 0xa855f7, { emissive: 0xa855f7, emissiveIntensity: 0.5 });
      slab.position.y = 0.5 + l * 0.55;
      ckptGrp.add(slab);
    }
    registerPickable(ckptGrp, 'ckpt_vault');
    rootGroup.add(ckptGrp);

    // Rollback pulse packets (vault -> grid)
    const ckptPackets = [];
    for (let i = 0; i < 12; i++) {
      const pkt = makePulsePacket(0.11, 0xc084fc);
      pkt.visible = false;
      rootGroup.add(pkt);
      ckptPackets.push(pkt);
    }

    // 4. Overhead Telemetry & Self-Healing Controller (y = 4.4)
    const ctrlGrp = new THREE.Group();
    ctrlGrp.position.set(0, 4.4, 0);
    const ctrlHalo = new THREE.Mesh(
      new THREE.TorusGeometry(1.6, 0.08, 12, 40),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.6, metalness: 0.7 })
    );
    ctrlHalo.rotation.x = Math.PI / 2;
    ctrlGrp.add(ctrlHalo);
    const ctrlHub = makeBox(1.4, 0.45, 1.4, 0x1e293b, { wireframeEdge: true, edgeColor: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35 });
    ctrlGrp.add(ctrlHub);
    registerPickable(ctrlGrp, 'health_ctrl');
    rootGroup.add(ctrlGrp);

    // Diagnostic Laser Line (Controller -> Faulty Node)
    const laserGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 4.4, 0), new THREE.Vector3(0, 0.5, 0)]);
    const laserMat = new THREE.LineBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.9 });
    const laserLine = new THREE.Line(laserGeo, laserMat);
    laserLine.visible = false;
    rootGroup.add(laserLine);

    // 3D Labels
    const lblGrid = addLabel([0, 1.65, 4.6], `${params.numNodes} 节点 (${m.totalGpus.toLocaleString()} GPUs) · ETTR ${m.ettrPct.toFixed(1)}%`, m.ettrPct >= 90 ? '#10b981' : m.ettrPct >= 75 ? '#fbbf24' : '#f43f5e');
    const lblSpare = addLabel([-6.0, 2.0, 0], '热备节点池 (Warm Spare)', '#06b6d4');
    const lblCkpt = addLabel([6.1, 3.85, 0], params.recoverMin <= 2 ? '异步内存 CKPT (3m)' : params.recoverMin <= 15 ? 'NVMe CKPT (10m)' : '对象存储 CKPT (20m)', '#a855f7');
    const lblCtrl = addLabel([0, 5.25, 0], `自愈控制面 · MTTI ${m.mttiMin.toFixed(1)} min`, '#f43f5e');

    ms.nodes = nodes;
    ms.groups = { gridGrp, spareGrp, ckptGrp, ctrlGrp };
    ms.labels = { lblGrid, lblSpare, lblCkpt, lblCtrl };
    ms.shockRing = shockRing;
    ms.flyingSpare = flyingSpare;
    ms.ckptPackets = ckptPackets;
    ms.laserLine = laserLine;
    ms.ctrlHalo = ctrlHalo;
    ms.metrics = m;
    ms.lastCycleIdx = -1;
    ms.faultNodeIdx = 27;
    ms.faultTypeIdx = 0;

    ctx.setTelemetry(
      `万卡容错 ETTR · ${params.numNodes} 节点 · MTTI = ${m.mttiMin.toFixed(1)} min · 恢复 ${params.recoverMin}m → ETTR = ${m.ettrPct.toFixed(1)}%`
    );
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    if (!ms.nodes) return;
    const ex = ctx.explode;
    const m = ms.metrics;

    // Explode view elevates control plane and widens spare/checkpoint wings
    ms.groups.ctrlGrp.position.y = 4.4 + ex * 1.4;
    ms.groups.spareGrp.position.x = -6.0 - ex * 1.3;
    ms.groups.ckptGrp.position.x = 6.1 + ex * 1.3;
    ms.labels.lblCtrl.pos.set(0, 5.25 + ex * 1.4, 0);
    ms.labels.lblSpare.pos.set(-6.0 - ex * 1.3, 2.0, 0);
    ms.labels.lblCkpt.pos.set(6.1 + ex * 1.3, 3.85, 0);
    ms.ctrlHalo.rotation.z = t * 0.8;

    // State machine cycle (11s loop: TRAIN -> FAULT -> CORDON/SWAP -> ROLLBACK)
    const cycleLen = 11.0;
    const cycleIdx = Math.floor(t / cycleLen);
    const localT = t % cycleLen;

    if (cycleIdx !== ms.lastCycleIdx) {
      ms.lastCycleIdx = cycleIdx;
      ms.faultNodeIdx = (cycleIdx * 19 + 11) % ms.nodes.length;
      ms.faultTypeIdx = cycleIdx % FAULT_CATALOG.length;
    }

    const faultNode = ms.nodes[ms.faultNodeIdx];
    const faultInfo = FAULT_CATALOG[ms.faultTypeIdx];

    // Phase boundaries (scale downtime feel slightly with recoverMin)
    const trainEnd = ctx.params.recoverMin <= 2 ? 5.6 : ctx.params.recoverMin <= 15 ? 4.4 : 3.2;
    const faultEnd = trainEnd + 1.8;
    const swapEnd = faultEnd + 2.1;

    // Reset dynamic actors
    ms.shockRing.visible = false;
    ms.flyingSpare.visible = false;
    ms.laserLine.visible = false;
    for (const p of ms.ckptPackets) p.visible = false;

    for (const n of ms.nodes) {
      n.mesh.position.copy(n.basePos);
      if (localT < trainEnd) {
        // Phase 1: Synchronized Emerald Training Wave
        const wave = Math.sin(t * 4.2 - (n.r + n.c) * 0.55);
        n.mat.color.setHex(0x065f46);
        n.mat.emissive.setHex(0x10b981);
        n.mat.emissiveIntensity = 0.35 + Math.max(0, wave) * 0.75;
        n.mesh.position.y = n.basePos.y + Math.max(0, wave) * 0.12;
      } else if (localT < faultEnd) {
        // Phase 2: Fault Injection (Cluster stalls to amber, victim node flashes crimson)
        if (n.idx === ms.faultNodeIdx) {
          const flash = Math.abs(Math.sin(t * 14));
          n.mat.color.setHex(0x991b1b);
          n.mat.emissive.setHex(0xf43f5e);
          n.mat.emissiveIntensity = 0.8 + flash * 1.4;
          n.mesh.position.y = n.basePos.y + 0.25;
        } else {
          n.mat.color.setHex(0x451a03);
          n.mat.emissive.setHex(0xf59e0b);
          n.mat.emissiveIntensity = 0.28;
        }
      } else if (localT < swapEnd) {
        // Phase 3: Cordon faulty node + Hot-Swap Warm Spare
        const u = (localT - faultEnd) / (swapEnd - faultEnd);
        if (n.idx === ms.faultNodeIdx) {
          n.mat.color.setHex(0x7f1d1d);
          n.mat.emissive.setHex(0xf43f5e);
          n.mat.emissiveIntensity = 0.9 * (1 - u);
          n.mesh.position.y = n.basePos.y + 0.25 + u * 2.4;
        } else {
          n.mat.color.setHex(0x1e293b);
          n.mat.emissive.setHex(0x38bdf8);
          n.mat.emissiveIntensity = 0.16;
        }
      } else {
        // Phase 4: Async In-Memory Checkpoint Rollback -> Resume
        const u = (localT - swapEnd) / (cycleLen - swapEnd);
        n.mat.color.setHex(u > 0.65 ? 0x065f46 : 0x3b0764);
        n.mat.emissive.setHex(u > 0.65 ? 0x10b981 : 0xa855f7);
        n.mat.emissiveIntensity = 0.45 + 0.55 * Math.sin(u * Math.PI);
      }
    }

    if (localT >= trainEnd && localT < faultEnd) {
      const u = (localT - trainEnd) / (faultEnd - trainEnd);
      ms.shockRing.visible = true;
      ms.shockRing.position.set(faultNode.basePos.x, 0.26, faultNode.basePos.z);
      const s = 1 + u * 3.8;
      ms.shockRing.scale.set(s, s, 1);
      ms.shockRing.material.opacity = (1 - u) * 0.85;

      // Laser from controller to faulty node
      ms.laserLine.visible = true;
      const posAttr = ms.laserLine.geometry.attributes.position;
      posAttr.setXYZ(0, 0, ms.groups.ctrlGrp.position.y - 0.2, 0);
      posAttr.setXYZ(1, faultNode.basePos.x, faultNode.basePos.y + 0.3, faultNode.basePos.z);
      posAttr.needsUpdate = true;

      ctx.setTelemetry(`[FAULT INJECTED: ${faultInfo.code}] 节点 #${ms.faultNodeIdx + 1} 异常 · 全局 AllReduce 暂停 · MTTI ${m.mttiMin.toFixed(1)} min`);
    } else if (localT >= faultEnd && localT < swapEnd) {
      const u = (localT - faultEnd) / (swapEnd - faultEnd);
      const smooth = u * u * (3 - 2 * u);
      const startX = -6.0 - ex * 1.3;
      ms.flyingSpare.visible = true;
      ms.flyingSpare.position.set(
        startX + (faultNode.basePos.x - startX) * smooth,
        0.6 + Math.sin(smooth * Math.PI) * 2.2,
        faultNode.basePos.z * smooth
      );
      ctx.setTelemetry(`[CORDON & HOT-SWAP] 隔离故障节点 · 热备节点秒级顶替入列 · T_recover = ${ctx.params.recoverMin} min`);
    } else if (localT >= swapEnd) {
      const u = (localT - swapEnd) / (cycleLen - swapEnd);
      const vaultX = 6.1 + ex * 1.3;
      for (let i = 0; i < ms.ckptPackets.length; i++) {
        const pkt = ms.ckptPackets[i];
        pkt.visible = true;
        const pu = Math.min(1, Math.max(0, u * 1.35 - (i % 4) * 0.1));
        const targetNode = ms.nodes[(i * 5) % ms.nodes.length];
        pkt.position.set(
          vaultX + (targetNode.basePos.x - vaultX) * pu,
          1.8 + Math.sin(pu * Math.PI) * 1.4 - pu * 1.1,
          targetNode.basePos.z * pu
        );
      }
      ctx.setTelemetry(`[CKPT ROLLBACK → RESUME] 恢复最近快照 (T_wasted=${m.wastedMin}m) · 集群 ETTR = ${m.ettrPct.toFixed(1)}%`);
    } else {
      ctx.setTelemetry(`[SYNC TRAINING] ${ctx.params.numNodes} 节点同步训练 · MTTI = ${m.mttiMin.toFixed(1)} min · ETTR = ${m.ettrPct.toFixed(1)}%`);
    }
  },

  getInspector(params, selectedId) {
    const m = calcFaultMetrics(params.numNodes, params.recoverMin, params.mtbfDays);
    const nodeDesc = {
      cluster_grid: `大规模同步训练是“木桶效应”的极致：${params.numNodes} 个节点（${m.totalGpus.toLocaleString()} 卡）中只要有 1 颗 GPU 发生 XID 79 或 HBM ECC 错误，整群 AllReduce 通信就会被集体卡死。`,
      spare_pool: '热备节点（Warm Spare）预先完成驱动加载、IB 网络健康检验与容器镜像挂载；一旦遥测判定某节点故障，调度器无需人工工单，直接热替换并重建通信组。',
      ckpt_vault: `异步内存 Checkpoint（如 MegaScale / ByteCheckpoint / Gemini）先在亚秒级将权重拷贝至主机内存/同伴节点内存，再后台异步落盘，把浪费的进度 T_wasted 压到 ${m.wastedMin} min 以内。`,
      health_ctrl: '主动健康探针持续监控 NVLink CRC 误码、800G 光模块光功率退化、HBM 页退休与静默数据损坏（SDC），在故障扩大前自动 Cordon 隔离。'
    };

    return {
      badges: [`${params.numNodes} NODES`, `MTTI ${m.mttiMin.toFixed(1)} MIN`, `ETTR ${m.ettrPct.toFixed(1)}%`],
      title: `万卡集群故障注入与有效训练时间比 (ETTR)`,
      subtitle: nodeDesc[selectedId] || nodeDesc.cluster_grid,
      eli5: `单节点 ${params.mtbfDays} 天才坏一次听起来很稳？但当 ${params.numNodes} 个节点并联训练时，集群平均每 ${m.mttiMin.toFixed(1)} 分钟（${m.mttiHours.toFixed(3)} 小时）就会撞上一次故障（每天 ${m.failuresPerDay.toFixed(1)} 次）！若每次冷重启花 45 分钟，ETTR 跌至 ${m.ettrColdPct.toFixed(1)}%；而热备 + 内存快照将恢复压到 2 分钟，ETTR 飙升至 ${m.ettrHotPct.toFixed(1)}%！`,
      kpis: [
        { k: '集群中断间隔 MTTI', v: `${m.mttiMin.toFixed(1)} min`, s: `= ${m.mttiHours.toFixed(3)} h (每日 ${m.failuresPerDay.toFixed(1)} 次)`, color: m.mttiMin < 60 ? '#f43f5e' : '#fbbf24' },
        { k: '有效训练时间比 ETTR', v: `${m.ettrPct.toFixed(1)}%`, s: `等效算力 ${Math.round(m.effectiveGpus).toLocaleString()} / ${m.totalGpus.toLocaleString()} 卡`, color: m.ettrPct >= 90 ? '#10b981' : m.ettrPct >= 75 ? '#fbbf24' : '#f43f5e' },
        { k: '恢复 + 回滚损失', v: `${(params.recoverMin + m.wastedMin).toFixed(1)} min`, s: `T_rec ${params.recoverMin}m + T_waste ${m.wastedMin}m`, color: '#a855f7' },
        { k: '每日因故障损耗卡时', v: `${Math.round(m.lostGpuHoursPerDay).toLocaleString()} 卡·时`, s: `2m 热备 ETTR: ${m.ettrHotPct.toFixed(1)}% vs 45m: ${m.ettrColdPct.toFixed(1)}%`, color: '#06b6d4' }
      ],
      formula:
        `<div><code>MTBF_node</code> = ${params.mtbfDays} d × 24 = <code>${m.mtbfNodeHours.toLocaleString()} h</code></div>` +
        `<div><code>MTTI = MTBF_node / N</code> = ${m.mtbfNodeHours} / ${params.numNodes} = <code>${m.mttiHours.toFixed(3)} h (${m.mttiMin.toFixed(1)} min)</code></div>` +
        `<div>Checkpoint 周期 = ${m.ckptIntervalMin} min → <code>T_wasted = ${m.wastedMin.toFixed(1)} min</code></div>` +
        `<div><code>ETTR = MTTI / (MTTI + T_recover + T_wasted)</code></div>` +
        `<div>= ${m.mttiMin.toFixed(1)} / (${m.mttiMin.toFixed(1)} + ${params.recoverMin} + ${m.wastedMin.toFixed(1)}) = <code>${m.ettrPct.toFixed(2)}%</code></div>`,
      deepPoints: [
        `<strong>为什么万卡时代容错比单卡算力更值钱</strong>：在 ${params.numNodes.toLocaleString()} 节点（${m.totalGpus.toLocaleString()} 卡）集群上，将恢复时间从 45 分钟压缩至 2 分钟，ETTR 从 ${m.ettrColdPct.toFixed(1)}% 跃升至 ${m.ettrHotPct.toFixed(1)}%——相当于零硬件采购成本白赚 +${(m.ettrHotPct - m.ettrColdPct).toFixed(1)}% 的有效算力！`,
        `<strong>四大高频头号杀手</strong>：Meta Llama 3（16,384 H100）实测报告显示，78% 的意外中断来自硬件故障，其中 GPU HBM3 不可纠正 ECC、GPU XID 79、NVLink/InfiniBand 光模块闪断位列前三。`,
        `<strong>最隐蔽的敌人：静默数据损坏（SDC）</strong>：芯片不报错也不宕机，但张量核心偶发比特翻转导致 Loss 突然尖峰（Loss Spike）。前沿集群采用影子校验与数值奇偶校验实时揪出病态卡。`
      ]
    };
  }
};

// ============================================================================
// MODE 4: Token 工厂经济学 ($/Million Tokens · Goodput · SLO · MFU)
// ============================================================================

const modeTokenEcon = {
  id: 'token_econ',
  label: '💰 Token 经济学与 SLO',
  camera: [8.8, 7.6, 12.6],
  target: [0.2, 2.0, 0],
  controls: [
    {
      key: 'gpuHourlyUsd',
      type: 'range',
      label: 'GPU 综合小时成本 ($/hr)',
      min: 2.5,
      max: 6.0,
      step: 0.25,
      format: (v) => `$${v.toFixed(2)}/hr`
    },
    {
      key: 'batchSize',
      type: 'range',
      label: '并发批大小 Batch Size (B)',
      min: 8,
      max: 128,
      step: 8,
      format: (v) => `B = ${v}`
    },
    {
      key: 'goodputPerGpu',
      type: 'range',
      label: '单卡吞吐 Goodput (tok/s)',
      min: 200,
      max: 3000,
      step: 100,
      format: (v) => `${v} tok/s`
    }
  ],
  nodes: [
    { id: 'econ_surface', name: '3D 成本-延迟-吞吐曲面', short: 'Batch 越大单价越低，直至触碰计算瓶颈', color: '#10b981', camera: [8.4, 7.4, 11.4], target: [-1.2, 1.8, 0] },
    { id: 'slo_wall', name: 'TPOT 50ms 红色 SLO 防线', short: '超过 50ms/tok 交互体验崩溃 · 无效吞吐', color: '#f43f5e', camera: [2.8, 5.2, 10.2], target: [0.8, 2.2, 0] },
    { id: 'sweet_spot', name: 'SLO 最优 Goodput 甜蜜点', short: '紧贴 SLO 墙左侧的最低 $/1M Token 黄金点', color: '#fbbf24', camera: [5.5, 6.0, 8.8], target: [0.6, 2.6, 0] },
    { id: 'telemetry_pillars', name: '实时工厂经济学遥测柱', short: '$/1M Tokens · Goodput · TPOT · Dense MFU', color: '#38bdf8', camera: [10.2, 5.4, 8.2], target: [5.2, 2.0, 0] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, makeBox, makePulsePacket, addLabel, registerPickable } = ctx;
    const m = calcEconMetrics(params.gpuHourlyUsd, params.batchSize, params.goodputPerGpu);
    const ms = ctx.modeState;

    // Factory floor
    const floor = makeBox(17.5, 0.18, 10.5, 0x0f172a, { roughness: 0.72, wireframeEdge: true, edgeColor: 0x1e3a5f });
    floor.position.set(0.8, 0.09, 0);
    rootGroup.add(floor);

    // 1. 3D Cost-Latency-Throughput Parametric Surface (centered at x = -1.6, z = 0)
    const surfGrp = new THREE.Group();
    surfGrp.position.set(-1.6, 0.22, 0);

    const segX = 32; // Batch Size axis: 8 .. 128 -> x in [-3.8, 3.8]
    const segZ = 20; // Context / Load axis -> z in [-3.2, 3.2]
    const wSurf = 7.6;
    const dSurf = 6.4;

    const geom = new THREE.PlaneGeometry(wSurf, dSurf, segX, segZ);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const tmpColor = new THREE.Color();

    // Helper: roofline throughput & TPOT at any (uBatch, uCtx)
    function sampleSurface(uB, uCtx) {
      const b = 8 + uB * 120; // 8..128
      const ctxPenalty = 1 + uCtx * 0.45; // longer KV cache slows throughput slightly
      const throughput = ((3200 * b) / (b + 56)) / ctxPenalty;
      const tpot = (b / throughput) * 1000; // ms
      // Height represents Throughput efficiency (scaled cleanly to 0.4 .. 4.2m)
      const y = 0.35 + (throughput / 2600) * 3.6;
      return { b, throughput, tpot, y };
    }

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const uB = (vx + wSurf / 2) / wSurf;
      const uCtx = (vz + dSurf / 2) / dSurf;
      const s = sampleSurface(uB, uCtx);
      pos.setY(i, s.y);

      if (s.tpot > 50) {
        // Breached SLO wall -> rose/crimson
        const over = Math.min(1, (s.tpot - 50) / 35);
        tmpColor.setRGB(0.95, 0.25 - over * 0.16, 0.37 - over * 0.12);
      } else if (s.tpot >= 36) {
        // Near SLO optimal sweet spot -> glowing emerald/gold
        tmpColor.setRGB(0.08, 0.85, 0.56);
      } else {
        // Under-utilized low-batch zone -> deep indigo/cyan
        const k = s.tpot / 36;
        tmpColor.setRGB(0.18 + k * 0.04, 0.32 + k * 0.42, 0.88 - k * 0.15);
      }
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.computeVertexNormals();

    const surfMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.32,
      metalness: 0.22,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    });
    const surfMesh = new THREE.Mesh(geom, surfMat);
    surfGrp.add(surfMesh);

    const wireOverlay = new THREE.Mesh(
      geom,
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.18 })
    );
    wireOverlay.position.y = 0.015;
    surfGrp.add(wireOverlay);

    registerPickable(surfGrp, 'econ_surface');
    rootGroup.add(surfGrp);

    // 2. Red Glowing SLO Wall at TPOT = 50ms (for mid-context uCtx ~ 0, B_opt = 104 -> uB = 0.8)
    // Exact SLO boundary shifts slightly with context length, visualized as a sleek angled laser curtain
    const sloGrp = new THREE.Group();
    const sloX = -1.6 + (-wSurf / 2 + ((m.optBatch - 8) / 120) * wSurf);
    const sloWall = makeBox(0.08, 4.7, dSurf + 0.4, 0xf43f5e, {
      opacity: 0.36,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.85,
      wireframeEdge: true,
      edgeColor: 0xfda4af
    });
    sloWall.position.set(sloX, 2.55, 0);
    sloGrp.add(sloWall);
    registerPickable(sloGrp, 'slo_wall');
    rootGroup.add(sloGrp);

    // 3. SLO-Optimal Sweet Spot Hologram + Live User Operating Beacon
    const sweetGrp = new THREE.Group();
    const optSample = sampleSurface((m.optBatch - 8) / 120, 0.25);
    const optWorldX = -1.6 + (-wSurf / 2 + ((m.optBatch - 8) / 120) * wSurf);
    const optWorldZ = -dSurf / 2 + 0.25 * dSurf;
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.34, 0),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.85, metalness: 0.7, roughness: 0.2 })
    );
    diamond.position.set(optWorldX - 0.15, optSample.y + 0.85, optWorldZ);
    sweetGrp.add(diamond);

    // User's live operating point marker (reflects live batchSize & goodputPerGpu!)
    const userUB = (params.batchSize - 8) / 120;
    const userX = -1.6 + (-wSurf / 2 + userUB * wSurf);
    const userY = 0.55 + Math.min(4.0, (params.goodputPerGpu / 2600) * 3.6);
    const userColor = m.sloMet ? 0x10b981 : 0xf43f5e;
    const userBeacon = makeCylinder(THREE, 0.16, 0.22, userY, userColor, {
      emissive: userColor,
      emissiveIntensity: 0.7,
      opacity: 0.88
    });
    userBeacon.position.set(userX, 0.22 + userY * 0.5, 0.8);
    const userOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 16, 16),
      new THREE.MeshStandardMaterial({ color: userColor, emissive: userColor, emissiveIntensity: 1.0 })
    );
    userOrb.position.set(userX, 0.22 + userY + 0.28, 0.8);
    sweetGrp.add(userBeacon, userOrb);

    registerPickable(sweetGrp, 'sweet_spot');
    rootGroup.add(sweetGrp);

    // 4. Live Factory Telemetry Pillars (x = 5.4)
    const pillarsGrp = new THREE.Group();
    pillarsGrp.position.set(5.4, 0.2, 0);

    const pillarDefs = [
      { label: '$/1M', h: Math.min(4.4, Math.max(0.45, m.costPerMillionUsd * 0.85)), color: m.costPerMillionUsd <= 1.2 ? 0x10b981 : 0xf43f5e, pos: [-0.95, -1.25] },
      { label: 'Goodput', h: Math.min(4.4, Math.max(0.45, (params.goodputPerGpu / 3000) * 4.2)), color: 0x06b6d4, pos: [0.95, -1.25] },
      { label: 'TPOT', h: Math.min(4.4, Math.max(0.45, (m.tpotMs / 100) * 3.8)), color: m.sloMet ? 0x10b981 : 0xf43f5e, pos: [-0.95, 1.25] },
      { label: 'MFU', h: Math.min(4.4, Math.max(0.45, (m.mfuPct / 50) * 4.0)), color: 0xa855f7, pos: [0.95, 1.25] }
    ];

    const pillarMeshes = [];
    for (const pd of pillarDefs) {
      const ped = makeBox(1.15, 0.16, 1.15, 0x1e293b, { wireframeEdge: true, edgeColor: pd.color });
      ped.position.set(pd.pos[0], 0.08, pd.pos[1]);
      pillarsGrp.add(ped);

      const col = makeBox(0.76, pd.h, 0.76, pd.color, {
        emissive: pd.color,
        emissiveIntensity: 0.45,
        opacity: 0.88,
        wireframeEdge: true,
        edgeColor: 0xffffff
      });
      col.position.set(pd.pos[0], 0.16 + pd.h * 0.5, pd.pos[1]);
      pillarsGrp.add(col);
      pillarMeshes.push(col);
    }

    // 50ms SLO horizontal reference ring around TPOT pillar
    const sloRefY = 0.16 + (50 / 100) * 3.8;
    const sloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.04, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    sloRing.rotation.x = Math.PI / 2;
    sloRing.position.set(-0.95, sloRefY, 1.25);
    pillarsGrp.add(sloRing);

    registerPickable(pillarsGrp, 'telemetry_pillars');
    rootGroup.add(pillarsGrp);

    // Animated Token Output Stream shooting from Operating Beacon to Telemetry Pillars
    const tokenPackets = [];
    const pktCount = Math.max(6, Math.min(26, Math.round(params.goodputPerGpu / 115)));
    for (let i = 0; i < pktCount; i++) {
      const pkt = makePulsePacket(0.085, m.sloMet ? 0x34d399 : 0xfb7185);
      rootGroup.add(pkt);
      tokenPackets.push({ mesh: pkt, offset: i / pktCount, lane: (i % 3) - 1 });
    }

    // 3D Labels
    const lblSurf = addLabel([-3.8, 0.85, 3.6], 'Batch Size → (低单价方向)', '#38bdf8');
    const lblSlo = addLabel([sloX, 5.15, 0], '50ms TPOT 红色 SLO 墙', '#f43f5e');
    const lblSweet = addLabel([optWorldX - 0.2, optSample.y + 1.45, optWorldZ], `最优甜蜜点 B=${m.optBatch} ($${m.optCostPer1M.toFixed(2)}/1M)`, '#fbbf24');
    const lblUser = addLabel([userX, 0.22 + userY + 0.82, 0.8], `当前: $${m.costPerMillionUsd.toFixed(2)}/1M · ${m.tpotMs.toFixed(1)}ms`, m.sloMet ? '#10b981' : '#f43f5e');
    const lblCost = addLabel([5.4 - 0.95, pillarDefs[0].h + 0.75, -1.25], `$${m.costPerMillionUsd.toFixed(2)}/1M`, m.costPerMillionUsd <= 1.2 ? '#10b981' : '#f43f5e');
    const lblTpot = addLabel([5.4 - 0.95, pillarDefs[2].h + 0.75, 1.25], `TPOT ${m.tpotMs.toFixed(0)}ms`, m.sloMet ? '#10b981' : '#f43f5e');
    const lblMfu = addLabel([5.4 + 0.95, pillarDefs[3].h + 0.75, 1.25], `Dense MFU ${m.mfuPct.toFixed(1)}%`, '#a855f7');

    ms.groups = { surfGrp, sloGrp, sweetGrp, pillarsGrp };
    ms.diamond = diamond;
    ms.userOrb = userOrb;
    ms.sloWall = sloWall;
    ms.tokenPackets = tokenPackets;
    ms.userPos = new THREE.Vector3(userX, 0.22 + userY + 0.28, 0.8);
    ms.labels = { lblSurf, lblSlo, lblSweet, lblUser, lblCost, lblTpot, lblMfu };
    ms.baseHeights = {
      cost: pillarDefs[0].h + 0.75,
      tpot: pillarDefs[2].h + 0.75,
      mfu: pillarDefs[3].h + 0.75,
      sweetY: optSample.y + 1.45,
      userY: 0.22 + userY + 0.82
    };
    ms.flowRate = 0.28 + (params.goodputPerGpu / 3000) * 0.75;
    ms.sloX = sloX;
    ms.optPos = { x: optWorldX - 0.2, z: optWorldZ };

    ctx.setTelemetry(
      `Token 经济学 · $${params.gpuHourlyUsd.toFixed(2)}/hr @ ${params.goodputPerGpu} tok/s → $${m.costPerMillionUsd.toFixed(2)}/1M Tokens · TPOT ${m.tpotMs.toFixed(1)}ms (${m.sloMet ? 'SLO 达标' : 'SLO 违约!'}) · Dense MFU ${m.mfuPct.toFixed(1)}%`
    );
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    if (!ms.groups) return;
    const ex = ctx.explode;

    // Explode view separates SLO wall upwards and pushes telemetry pillars right
    ms.groups.sloGrp.position.y = ex * 1.1;
    ms.groups.pillarsGrp.position.x = 5.4 + ex * 1.4;
    ms.labels.lblSlo.pos.set(ms.sloX, 5.15 + ex * 1.1, 0);
    ms.labels.lblCost.pos.set(5.4 - 0.95 + ex * 1.4, ms.baseHeights.cost, -1.25);
    ms.labels.lblTpot.pos.set(5.4 - 0.95 + ex * 1.4, ms.baseHeights.tpot, 1.25);
    ms.labels.lblMfu.pos.set(5.4 + 0.95 + ex * 1.4, ms.baseHeights.mfu, 1.25);

    // Rotate sweet-spot diamond & pulse user beacon
    ms.diamond.rotation.y = t * 1.8;
    ms.diamond.position.y = ms.baseHeights.sweetY - 0.6 + Math.sin(t * 2.5) * 0.12;
    ms.userOrb.scale.setScalar(1 + 0.12 * Math.sin(t * 4.5));
    ms.sloWall.material.emissiveIntensity = 0.65 + 0.35 * Math.sin(t * 3.5);

    // Animated token stream from operating point to factory telemetry pillars
    const destX = 5.4 + ex * 1.4;
    for (const tp of ms.tokenPackets) {
      const u = (t * ms.flowRate + tp.offset) % 1;
      tp.mesh.position.set(
        ms.userPos.x + (destX - ms.userPos.x) * u,
        ms.userPos.y * (1 - u) + 1.6 * u + Math.sin(u * Math.PI) * 1.1,
        ms.userPos.z * (1 - u) + tp.lane * 0.8 * u
      );
    }
  },

  getInspector(params, selectedId) {
    const m = calcEconMetrics(params.gpuHourlyUsd, params.batchSize, params.goodputPerGpu);
    const nodeDesc = {
      econ_surface: 'Token 工厂本质是一座把电力与折旧转化为 Token 的制造车间。3D 曲面清晰揭示了 Batch Size 提升带来的规模效应：前期吞吐线性增长、单价暴跌，后期受限于计算屋顶线趋平。',
      slo_wall: '红色 50ms TPOT 墙（相当于 20 tok/s/用户，略高于人类阅读速度）是商业服务的生死线。越过此墙的高吞吐不是有效收益，而是会导致用户流失的“伪吞吐”！',
      sweet_spot: `紧贴 50ms SLO 墙左侧的黄金点（B = ${m.optBatch}）实现了 SLO-Optimal Goodput（~${Math.round(m.optGoodput)} tok/s/GPU），将单价压低至 $${m.optCostPer1M.toFixed(2)}/1M Tokens。`,
      telemetry_pillars: `四大核心经营指标同步联动：$/1M Tokens 决定毛利率，Goodput 决定工厂产能，TPOT 决定用户体验，严格稠密口径的 Dense MFU 决定硬件是否物尽其用。`
    };

    return {
      badges: [`$${m.costPerMillionUsd.toFixed(2)} / 1M TOKENS`, m.sloMet ? 'SLO PASS (≤50ms)' : 'SLO BREACH (>50ms)', `DENSE MFU ${m.mfuPct.toFixed(1)}%`],
      title: `Token 工厂经济学：$/1M Tokens、Goodput 与 Dense MFU`,
      subtitle: nodeDesc[selectedId] || nodeDesc.econ_surface,
      eli5: `如果一张 GPU 每小时租金+电费 $${params.gpuHourlyUsd.toFixed(2)}，每秒吐出 ${params.goodputPerGpu} 个 Token（每小时 ${m.millionTokensPerGpuHour.toFixed(2)}M Tokens），那么每百万 Token 的真实推理成本就是 $${m.costPerMillionUsd.toFixed(2)}！同时在并发 B=${params.batchSize} 下，每个用户每秒看到 ${m.perUserTokS.toFixed(1)} 个字（TPOT = ${m.tpotMs.toFixed(1)} ms）—${m.sloMet ? '稳稳低于 50ms SLO 红线！' : '已击穿 50ms SLO 红线，必须降 Batch 或上投机解码/FP4！'}`,
      kpis: [
        { k: '百万 Token 成本', v: `$${m.costPerMillionUsd.toFixed(2)} / 1M`, s: `每卡产能 ${m.millionTokensPerGpuHour.toFixed(2)}M tok/hr`, color: m.costPerMillionUsd <= 1.2 ? '#10b981' : '#f43f5e' },
        { k: '单用户延迟 TPOT', v: `${m.tpotMs.toFixed(1)} ms`, s: `单用户 ${m.perUserTokS.toFixed(1)} tok/s (${m.sloMet ? '≤50ms 达标' : '>50ms 违约'})`, color: m.sloMet ? '#10b981' : '#f43f5e' },
        { k: '稠密 MFU (BF16 Dense)', v: `${m.mfuPct.toFixed(1)}%`, s: `${m.achievedTflops.toFixed(1)} / ${m.densePeakTflops} TFLOPS (非 2:4 稀疏)`, color: '#a855f7' },
        { k: '万卡工厂日产能', v: `${m.factoryDailyBillionTok.toFixed(0)}B tok/天`, s: `算力成本 $${(m.factoryHourlyUsd / 1000).toFixed(1)}k/hr`, color: '#38bdf8' }
      ],
      formula:
        `<div><code>Tokens / GPU-hr</code> = ${params.goodputPerGpu} × 3,600 = <code>${m.tokensPerGpuHour.toLocaleString()} (${m.millionTokensPerGpuHour.toFixed(2)}M)</code></div>` +
        `<div><code>$/1M Tokens</code> = ($${params.gpuHourlyUsd.toFixed(2)} × 10⁶) / (${params.goodputPerGpu} × 3,600) = <code>$${m.costPerMillionUsd.toFixed(2)}</code></div>` +
        `<div><code>TPOT</code> = B / Goodput = ${params.batchSize} / ${params.goodputPerGpu} = <code>${m.tpotMs.toFixed(1)} ms/tok</code> (SLO ≤ 50 ms)</div>` +
        `<div><code>MFU = Achieved_TFLOPS / Peak_Dense_TFLOPS</code> (70B 激活 2N=0.14 TFLOPs/tok)</div>` +
        `<div>= ${m.achievedTflops.toFixed(1)} / ${m.densePeakTflops} (H100 BF16 稠密峰值，严禁用 ${m.sparseMarketingTflops} 2:4 稀疏值；FP8 稠密峰值为 1,979 TFLOPS) = <code>${m.mfuPct.toFixed(1)}%</code></div>`,
      deepPoints: [
        `<strong>Goodput ≠ Raw Throughput</strong>：只有在 TTFT 与 TPOT 双重满足 SLO 约束下产出的 Token 才计入 Goodput。靠堆超大 Batch 刷出来的跑分若让用户等 150ms/tok，在真实业务中毫无商业价值。`,
        `<strong>MFU 口径避坑铁律</strong>：计算 MFU 必须严格除以同精度的 <strong>Dense 稠密算力峰值</strong>（H100：BF16 稠密 = 989 TFLOPS、FP8 稠密 = 1,979 TFLOPS；B200：BF16 稠密 = 2,250 TFLOPS、FP8 稠密 = 4,500 TFLOPS），绝不可混用精度或除以宣传页的 2:4 稀疏算力（2× 虚标）。`,
        `<strong>把成本打穿 $0.10/1M 的三大杠杆</strong>：① MoE 稀疏激活 + FP8/NVFP4 量化把单 Token 算力砍半再砍半；② PD 分离 + 投机解码（MTP/EAGLE）把 SLO 墙向右大幅外推；③ 800V DC + 温水 DLC + 高 ETTR 把每 GPU-hr 的 TCO 压到极致。`
      ]
    };
  }
};

// ============================================================================
// Bootstrap AI Infra Lab 06
// ============================================================================

createInfraLab({
  labId: 'energy',
  accent: '#f43f5e',
  kicker: 'AI INFRA LAB 06 · GIGAWATT TOKEN FACTORY',
  title: '吉瓦级 Token 工厂：算电协同、液冷 DLC、容错 ETTR 与经济学',
  initialParams: {
    busVoltage: 800,
    rackKw: 240,
    coolingMode: 'dlc_warm',
    coolRackKw: 140,
    deltaT: 10,
    numNodes: 1024,
    recoverMin: 2,
    mtbfDays: 60,
    gpuHourlyUsd: 4.0,
    batchSize: 64,
    goodputPerGpu: 1000
  },
  modes: [
    modePower800v,
    modeLiquidDlc,
    modeFaultEttr,
    modeTokenEcon
  ]
});
