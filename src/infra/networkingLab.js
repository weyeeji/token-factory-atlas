import { createInfraLab } from './infraShell.js';

// ============================================================================
// AI Infra Lab 05: Cluster Networking, Optical Fabrics & Storage I/O
// 万卡集群网络、互联拓扑与存储 I/O 3D 实验室
// ============================================================================

const RAIL_COLORS = [
  0x06b6d4, // Rail 0 - Cyan
  0x38bdf8, // Rail 1 - Sky
  0x6366f1, // Rail 2 - Indigo
  0xa855f7, // Rail 3 - Violet
  0xf43f5e, // Rail 4 - Rose
  0xf59e0b, // Rail 5 - Amber
  0x10b981, // Rail 6 - Emerald
  0x84cc16  // Rail 7 - Lime
];

const RAIL_HEX = [
  '#06b6d4', '#38bdf8', '#6366f1', '#a855f7',
  '#f43f5e', '#f59e0b', '#10b981', '#84cc16'
];

// ----------------------------------------------------------------------------
// Helper: compute verified physical metrics for Mode 1 (Copper vs Optical)
// ----------------------------------------------------------------------------
function calcLinkPhysics(interconnect, distanceM) {
  const propNsPerM = 5.0; // ~0.67c in twinax/SMF fiber (~5 ns/m)
  const propNs = distanceM * propNsPerM;

  if (interconnect === 'copper') {
    // 224G PAM4 (56 GHz Nyquist): ~6 dB PCB/connector + ~11.5 dB/m twinax loss, 35 dB SerDes budget
    const lossDb = 6.0 + 11.5 * distanceM;
    const budgetDb = 35.0;
    const integrity = distanceM <= 2
      ? Math.max(0.80, 0.98 - (lossDb / budgetDb) * 0.14)
      : Math.max(0.04, Math.exp(-0.55 * (distanceM - 2.0)) * 0.78);
    const linkUp = distanceM <= 3;
    const latencyNs = 60 + propNs; // SerDes + light FEC (< 0.1 us within 2-3m)
    return {
      name: '无源铜缆 DAC / ACC (NVLink 5/6 背板级)',
      short: 'DAC / ACC Copper',
      powerW: 0.0,
      powerLabel: '~0 W (无源 DAC)',
      pjPerBit: 0.0,
      dspLabel: 'ZERO DSP (直驱电信号)',
      latencyNs,
      latencyLabel: latencyNs < 100 ? `${Math.round(latencyNs)} ns (<0.1 µs)` : `${(latencyNs / 1000).toFixed(2)} µs`,
      lossDb,
      integrity,
      linkUp,
      maxReachLabel: '2–3 m (224G/lane 物理墙)',
      color: linkUp ? '#06b6d4' : '#f43f5e',
      hexNum: linkUp ? 0x06b6d4 : 0xf43f5e
    };
  }

  if (interconnect === 'dsp_optical') {
    // 800G OSFP Pluggable with retimer DSP: ~16.5 W/module, ~200 ns DSP+FEC, 0.35 dB/km SMF
    const lossDb = 0.8 + 0.00035 * distanceM;
    const integrity = Math.max(0.94, 0.98 - distanceM * 0.0002);
    const latencyNs = 220 + propNs;
    return {
      name: 'DSP 可插拔光模块 (800G OSFP DR8/FR4)',
      short: 'DSP 800G OSFP',
      powerW: 16.5,
      powerLabel: '15–18 W / 800G 模块',
      pjPerBit: 20.6,
      dspLabel: '内置 DSP (ADC/DAC + FEC 重定时)',
      latencyNs,
      latencyLabel: `${Math.round(latencyNs)} ns (${(latencyNs / 1000).toFixed(2)} µs)`,
      lossDb,
      integrity,
      linkUp: true,
      maxReachLabel: '100 m – 2 km (Scale-Out 主力)',
      color: '#f59e0b',
      hexNum: 0xf59e0b
    };
  }

  if (interconnect === 'lpo') {
    // Linear-Drive Pluggable Optics (e.g. CloudMatrix 384: 6,912x 400G LPO): ~7.5 W per 800G equiv, no DSP
    const lossDb = 1.2 + 0.015 * distanceM; // slight linear SNR roll-off over 100m
    const integrity = Math.max(0.84, 0.96 - distanceM * 0.0011);
    const latencyNs = 25 + propNs;
    return {
      name: 'LPO 线性直驱光模块 (去 DSP 架构)',
      short: 'LPO Linear-Drive',
      powerW: 7.5,
      powerLabel: '~7.5 W / 800G (省电 ~55%)',
      pjPerBit: 9.4,
      dspLabel: 'ZERO DSP (主机 SerDes 线性直驱)',
      latencyNs,
      latencyLabel: `${Math.round(latencyNs)} ns (${(latencyNs / 1000).toFixed(2)} µs)`,
      lossDb,
      integrity,
      linkUp: true,
      maxReachLabel: '50–100 m (超节点跨柜优选)',
      color: '#10b981',
      hexNum: 0x10b981
    };
  }

  // CPO: Co-Packaged Optics mounted directly next to ASIC die on substrate
  const lossDb = 0.5 + 0.00035 * distanceM;
  const integrity = Math.max(0.97, 0.992 - distanceM * 0.0001);
  const latencyNs = 15 + propNs;
  return {
    name: 'CPO 共封装硅光 (Co-Packaged Optics)',
    short: 'CPO Silicon Photonics',
    powerW: 4.0,
    powerLabel: '~4.0 W / 800G (~5 pJ/bit)',
    pjPerBit: 5.0,
    dspLabel: '片上基板近距光引擎 (<1 cm 走线)',
    latencyNs,
    latencyLabel: `${Math.round(latencyNs)} ns (${(latencyNs / 1000).toFixed(2)} µs)`,
    lossDb,
    integrity,
    linkUp: true,
    maxReachLabel: '100 m – 2 km (极低能耗高密)',
    color: '#38bdf8',
    hexNum: 0x38bdf8
  };
}

// ============================================================================
// MODE 1: Copper vs Optical (Scale-Up vs Scale-Out 物理边界)
// ============================================================================
const modeCopperOptical = {
  id: 'copper_optical',
  label: '1 · 铜缆 vs LPO/CPO 硅光',
  camera: [0.5, 5.8, 13.8],
  target: [0, 1.8, 0.2],
  controls: [
    {
      key: 'interconnect',
      type: 'select',
      label: '互连物理介质与封装架构',
      options: [
        { value: 'copper', label: '铜缆 DAC' },
        { value: 'dsp_optical', label: 'DSP 光模块' },
        { value: 'lpo', label: 'LPO 线性光' },
        { value: 'cpo', label: 'CPO 硅光' }
      ]
    },
    {
      key: 'distanceM',
      type: 'range',
      label: '物理传输距离 (Scale-Up → Scale-Out)',
      min: 1,
      max: 100,
      step: 1,
      format: (v) => `${v} m`
    }
  ],
  nodes: [
    { id: 'serdes', name: 'GPU / Switch 224G PAM4 SerDes', short: '112 GBaud 四电平调制 PHY', color: '#06b6d4', camera: [-5.5, 4.2, 7.5], target: [-4.8, 1.4, 0] },
    { id: 'transceiver', name: '光电转换与封装区 (DAC/DSP/LPO/CPO)', short: '决定 16W 功耗墙与百纳秒时延', color: '#f59e0b', camera: [-2.4, 3.8, 7.2], target: [-2.6, 1.4, 0] },
    { id: 'medium', name: '传输链路 (Twinax 铜缆 / SMF 光纤)', short: '2m 衰减边界 vs 百米低损耗传输', color: '#10b981', camera: [0, 4.8, 10.5], target: [0, 1.5, 0] },
    { id: 'waveform', name: '实时 224G PAM4 眼图与完整度条', short: '观察距离拉长后的信号衰减塌陷', color: '#38bdf8', camera: [0, 4.6, 9.6], target: [0, 3.1, 0] },
    { id: 'meters', name: '功耗 / 时延 / 完整度 3D 仪表台', short: '对比不同互连的能效与时延代价', color: '#a855f7', camera: [0.5, 4.0, 9.2], target: [0, 1.2, 2.5] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
    const { interconnect, distanceM } = params;
    const phy = calcLinkPhysics(interconnect, distanceM);
    const ms = ctx.modeState;

    ms.explodeParts = [];
    ms.packets = [];
    ms.waveBars = [];

    const registerExplode = (obj, dx, dy, dz) => {
      ms.explodeParts.push({ obj, base: obj.position.clone(), delta: new THREE.Vector3(dx, dy, dz) });
    };

    // --- Left & Right Host Boards (PCB) ---
    const isCpo = interconnect === 'cpo';
    const boardSpan = isCpo ? 2.4 : 3.6;

    [-1, 1].forEach((side) => {
      const sign = side; // -1 left (TX), +1 right (RX)
      const boardCenterX = sign * (isCpo ? 4.8 : 4.2);

      const pcb = makeBox(boardSpan, 0.16, 3.2, 0x0f3b2e, { roughness: 0.45, metalness: 0.25, wireframeEdge: true, edgeColor: 0x10b981 });
      pcb.position.set(boardCenterX, 0.4, 0);
      rootGroup.add(pcb);

      // Substrate + ASIC Die
      const asicX = sign * 5.0;
      const substrate = makeBox(1.8, 0.18, 2.0, 0x1e293b, { roughness: 0.35, metalness: 0.4, wireframeEdge: true, edgeColor: 0x38bdf8 });
      substrate.position.set(asicX, 0.58, 0);
      rootGroup.add(substrate);

      const die = makeBox(1.15, 0.26, 1.35, 0x0e7490, { roughness: 0.18, metalness: 0.72, emissive: 0x06b6d4, emissiveIntensity: 0.28, wireframeEdge: true, edgeColor: 0x67e8f9 });
      die.position.set(asicX, 0.80, 0);
      rootGroup.add(die);
      registerPickable(die, 'serdes');
      registerExplode(die, 0, 0.75, 0);

      // 224G PAM4 SerDes PHY Strip on inner edge of ASIC
      const serdesX = asicX - sign * 0.62;
      const serdes = makeBox(0.24, 0.22, 1.25, 0x06b6d4, { emissive: 0x06b6d4, emissiveIntensity: 0.55 });
      serdes.position.set(serdesX, 0.78, 0);
      rootGroup.add(serdes);
      registerPickable(serdes, 'serdes');
      registerExplode(serdes, 0, 0.45, 0);

      // PCB Copper Differential Traces (short <1cm for CPO, long ~18cm for pluggable/copper)
      const transX = isCpo ? asicX - sign * 0.96 : sign * 2.55;
      const traceLen = Math.abs(serdesX - transX);
      for (let lane = -1; lane <= 1; lane++) {
        const trace = makeBox(traceLen, 0.04, 0.08, 0xfbbf24, { emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.2 });
        trace.position.set((serdesX + transX) * 0.5, 0.51, lane * 0.34);
        rootGroup.add(trace);
      }

      // --- Transceiver / Connector Module depending on interconnect type ---
      if (interconnect === 'copper') {
        // Passive DAC Twinax Connector Cage (cool cyan-slate, zero DSP)
        const cage = makeBox(0.7, 0.42, 1.4, 0x334155, { metalness: 0.7, roughness: 0.28, wireframeEdge: true, edgeColor: 0x94a3b8 });
        cage.position.set(transX, 0.70, 0);
        rootGroup.add(cage);
        registerPickable(cage, 'transceiver');
        registerExplode(cage, 0, 0.5, 0);
      } else if (interconnect === 'dsp_optical') {
        // OSFP Pluggable Cage with glowing hot DSP chip + laser TOSA/ROSA
        const cage = makeBox(1.15, 0.46, 1.45, 0x475569, { metalness: 0.72, roughness: 0.25, opacity: 0.45, wireframeEdge: true, edgeColor: 0xf59e0b });
        cage.position.set(transX, 0.74, 0);
        rootGroup.add(cage);
        registerPickable(cage, 'transceiver');
        registerExplode(cage, 0, 0.85, 0);

        // Hot DSP Chip inside OSFP
        const dsp = makeBox(0.46, 0.24, 0.85, 0xf97316, { emissive: 0xea580c, emissiveIntensity: 0.75, wireframeEdge: true, edgeColor: 0xfef08a });
        dsp.position.set(transX + sign * 0.16, 0.68, 0);
        rootGroup.add(dsp);
        registerPickable(dsp, 'transceiver');
        ms.dspMeshes = ms.dspMeshes || [];
        ms.dspMeshes.push(dsp);

        // Laser Engine
        const laser = makeBox(0.32, 0.20, 0.95, 0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.5 });
        laser.position.set(transX - sign * 0.28, 0.66, 0);
        rootGroup.add(laser);
        registerPickable(laser, 'transceiver');
      } else if (interconnect === 'lpo') {
        // LPO Pluggable: Transparent housing showing BYPASSED DSP & sleek Linear TIA/Driver
        const cage = makeBox(1.05, 0.40, 1.4, 0x064e3b, { metalness: 0.5, roughness: 0.25, opacity: 0.42, wireframeEdge: true, edgeColor: 0x10b981 });
        cage.position.set(transX, 0.70, 0);
        rootGroup.add(cage);
        registerPickable(cage, 'transceiver');
        registerExplode(cage, 0, 0.8, 0);

        // Linear Driver (tiny, cool emerald)
        const linDrv = makeBox(0.30, 0.16, 0.95, 0x10b981, { emissive: 0x10b981, emissiveIntensity: 0.65 });
        linDrv.position.set(transX - sign * 0.15, 0.64, 0);
        rootGroup.add(linDrv);
        registerPickable(linDrv, 'transceiver');
      } else {
        // CPO: Silicon Photonics Optical Engine mounted directly on ASIC substrate!
        const oe = makeBox(0.36, 0.22, 1.35, 0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.75, wireframeEdge: true, edgeColor: 0xe0f2fe });
        oe.position.set(transX, 0.78, 0);
        rootGroup.add(oe);
        registerPickable(oe, 'transceiver');
        registerExplode(oe, 0, 0.55, 0);

        // External Laser Source (ELSFP) at panel edge
        const els = makeBox(0.45, 0.26, 0.55, 0xa855f7, { emissive: 0x9333ea, emissiveIntensity: 0.5 });
        els.position.set(sign * 3.7, 0.62, 1.15);
        rootGroup.add(els);
        registerPickable(els, 'transceiver');
        // CW light feed into OE
        const cwTube = makeTube([[sign * 3.7, 0.68, 0.9], [transX, 0.78, 0.65]], 0.035, 0xc084fc, 0.75);
        rootGroup.add(cwTube.mesh);
      }
    });

    // --- Cable / Optical Fiber Bundle between TX and RX ---
    const startX = isCpo ? -3.86 : -2.0;
    const endX = isCpo ? 3.86 : 2.0;
    const sagDepth = interconnect === 'copper' ? -0.35 : -0.12;
    const radius = interconnect === 'copper' ? 0.11 : 0.055;
    const laneZs = [-0.42, -0.14, 0.14, 0.42]; // 4× 200G lanes = 800G link

    laneZs.forEach((z, idx) => {
      const pts = [
        [startX, isCpo ? 0.78 : 0.70, z],
        [startX * 0.45, 0.72 + sagDepth, z * 1.15],
        [0, 0.68 + sagDepth * 1.25, z * 1.2],
        [endX * 0.45, 0.72 + sagDepth, z * 1.15],
        [endX, isCpo ? 0.78 : 0.70, z]
      ];
      const tubeColor = interconnect === 'copper'
        ? (phy.linkUp ? 0xd97706 : 0xef4444)
        : phy.hexNum;
      const { mesh, curve } = makeTube(pts, radius, tubeColor, interconnect === 'copper' ? 0.88 : 0.68);
      rootGroup.add(mesh);
      registerPickable(mesh, 'medium');

      // Signal pulse packets traveling across link
      for (let p = 0; p < 3; p++) {
        const pkt = makePulsePacket(interconnect === 'copper' ? 0.11 : 0.095, phy.hexNum);
        rootGroup.add(pkt);
        ms.packets.push({ mesh: pkt, curve, offset: (p / 3) + idx * 0.08, speed: interconnect === 'dsp_optical' ? 0.34 : 0.56 });
      }
    });

    // --- Floating 3D PAM4 Signal Integrity Waveform Rack (above the cable) ---
    const waveGroup = new THREE.Group();
    waveGroup.position.set(0, 2.75, 0);
    rootGroup.add(waveGroup);
    registerExplode(waveGroup, 0, 0.9, 0);

    const waveRail = makeBox(8.6, 0.06, 0.12, 0x334155, { metalness: 0.6 });
    waveGroup.add(waveRail);
    registerPickable(waveRail, 'waveform');

    const barCount = 36;
    for (let i = 0; i < barCount; i++) {
      const u = i / (barCount - 1); // 0 (TX) -> 1 (RX)
      const x = -4.1 + u * 8.2;
      const bar = makeBox(0.14, 1.0, 0.14, phy.hexNum, { emissive: phy.hexNum, emissiveIntensity: 0.55 });
      bar.position.set(x, 0.5, 0);
      waveGroup.add(bar);
      registerPickable(bar, 'waveform');
      ms.waveBars.push({ mesh: bar, u });
    }

    // --- 3D Power / Latency / Integrity Telemetry Plinth (front) ---
    const plinthGroup = new THREE.Group();
    plinthGroup.position.set(0, 0.15, 2.95);
    rootGroup.add(plinthGroup);
    registerExplode(plinthGroup, 0, 0, 1.1);

    const plinthBase = makeBox(6.8, 0.14, 1.35, 0x0f172a, { roughness: 0.4, metalness: 0.5, wireframeEdge: true, edgeColor: 0x334155 });
    plinthGroup.add(plinthBase);
    registerPickable(plinthBase, 'meters');

    const gaugeSpecs = [
      { x: -2.1, norm: phy.integrity, color: phy.integrity > 0.7 ? 0x10b981 : (phy.integrity > 0.35 ? 0xf59e0b : 0xf43f5e), lbl: `眼图完整度 ${(phy.integrity * 100).toFixed(0)}%` },
      { x: 0.0, norm: Math.min(1, Math.max(0.06, phy.powerW / 18.0)), color: phy.powerW > 12 ? 0xf43f5e : (phy.powerW > 5 ? 0xf59e0b : 0x06b6d4), lbl: `功耗 ${phy.powerW.toFixed(1)}W` },
      { x: 2.1, norm: Math.min(1, Math.max(0.08, phy.latencyNs / 750)), color: phy.latencyNs > 350 ? 0xf59e0b : 0x38bdf8, lbl: `时延 ${Math.round(phy.latencyNs)}ns` }
    ];

    gaugeSpecs.forEach((g) => {
      const h = Math.max(0.18, g.norm * 1.85);
      // Ghost max frame
      const frame = makeBox(0.75, 1.85, 0.55, 0x1e293b, { opacity: 0.22, wireframeEdge: true, edgeColor: 0x475569 });
      frame.position.set(g.x, 1.0, 0);
      plinthGroup.add(frame);
      // Active bar
      const fill = makeBox(0.62, h, 0.44, g.color, { emissive: g.color, emissiveIntensity: 0.55 });
      fill.position.set(g.x, 0.08 + h * 0.5, 0);
      plinthGroup.add(fill);
      registerPickable(fill, 'meters');
      addLabel([g.x, 2.25, 2.95], g.lbl, `#${g.color.toString(16).padStart(6, '0')}`);
    });

    // --- 3D Projected Labels ---
    addLabel([-5.0, 1.55, 0], 'GPU / Switch · 224G PAM4 SerDes', '#06b6d4');
    addLabel([5.0, 1.55, 0], 'Remote Switch / Peer GPU', '#06b6d4');
    if (interconnect === 'copper') {
      addLabel([-2.55, 1.38, 0], 'DAC 无源铜缆接口 (~0W)', phy.color);
      addLabel([0, 0.08, 0], phy.linkUp ? `Twinax 铜缆 · ${distanceM}m (正常导通)` : `⚠️ ${distanceM}m 超出铜缆 2–3m 极限!`, phy.color);
    } else if (interconnect === 'dsp_optical') {
      addLabel([-2.55, 1.52, 0], 'OSFP 光模块 + 16.5W DSP', '#f59e0b');
      addLabel([0, 0.12, 0], `单模光纤 SMF · ${distanceM}m (DSP 重定时)`, '#f59e0b');
    } else if (interconnect === 'lpo') {
      addLabel([-2.55, 1.48, 0], 'LPO 去 DSP 模块 (~7.5W)', '#10b981');
      addLabel([0, 0.12, 0], `LPO 线性直驱光纤 · ${distanceM}m (如 CM384)`, '#10b981');
    } else {
      addLabel([-4.04, 1.52, 0], 'CPO 基板共封装硅光引擎 (~4W)', '#38bdf8');
      addLabel([0, 0.12, 0], `CPO 超短距直出光纤 · ${distanceM}m`, '#38bdf8');
    }
    addLabel([0, 4.15, 0], `224G PAM4 实时波形 · 衰减 ${phy.lossDb.toFixed(1)} dB`, phy.color);

    ctx.setTelemetry(`${phy.short.toUpperCase()} · ${distanceM}m · EYE ${(phy.integrity * 100).toFixed(0)}% · ${phy.powerW.toFixed(1)}W · ${Math.round(phy.latencyNs)}ns`);
    ms.phy = phy;
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    const { interconnect, distanceM } = ctx.params;
    const phy = ms.phy;
    if (!phy) return;

    // Explode animation
    for (const p of ms.explodeParts || []) {
      p.obj.position.copy(p.base).addScaledVector(p.delta, ctx.explode);
    }

    // Pulse packets along lanes (attenuating scale/brightness if copper > 3m!)
    for (const pk of ms.packets || []) {
      const u = (t * pk.speed + pk.offset) % 1;
      pk.curve.getPoint(u, pk.mesh.position);
      if (interconnect === 'copper' && distanceM > 2) {
        const decay = Math.max(0.18, 1 - u * (1 - phy.integrity));
        pk.mesh.scale.setScalar(decay);
      } else {
        pk.mesh.scale.setScalar(1.0 + 0.18 * Math.sin(t * 8 + pk.offset * 10));
      }
    }

    // Animated PAM4 4-level signal waveform showing real attenuation vs distance
    for (const wb of ms.waveBars || []) {
      const phase = wb.u * 14 - t * 6.5;
      // Quantized PAM4 feel blended with carrier wave
      const rawLevel = 0.35 + 0.65 * Math.abs(Math.sin(phase) * 0.65 + Math.cos(phase * 2.1) * 0.35);
      // Attenuation profile from left (TX, u=0) to right (RX, u=1)
      let atten;
      if (interconnect === 'copper') {
        atten = Math.max(0.06, 1 - wb.u * (1 - phy.integrity));
      } else if (interconnect === 'dsp_optical') {
        // Slight PCB drop before DSP (u < 0.22), regenerated to 1.0 by DSP, flat along fiber!
        atten = wb.u < 0.22 ? (1 - wb.u * 0.6) : (0.96 - wb.u * 0.04);
      } else if (interconnect === 'lpo') {
        atten = 0.96 - wb.u * (1 - phy.integrity);
      } else {
        atten = 0.99 - wb.u * 0.02;
      }
      const h = Math.max(0.08, rawLevel * atten * 1.15);
      wb.mesh.scale.y = h;
      wb.mesh.position.y = h * 0.5;
      if (interconnect === 'copper' && !phy.linkUp && wb.u > 0.35) {
        wb.mesh.material.color.setHex(0xf43f5e);
        wb.mesh.material.emissive.setHex(0xf43f5e);
      }
    }

    // DSP thermal throb
    if (ms.dspMeshes) {
      const glow = 0.55 + 0.35 * Math.sin(t * 5);
      ms.dspMeshes.forEach((m) => { m.material.emissiveIntensity = glow; });
    }
  },

  getInspector(params, selectedId) {
    const { interconnect, distanceM } = params;
    const phy = calcLinkPhysics(interconnect, distanceM);

    const statusBadge = phy.linkUp ? 'LINK UP · 224G PAM4' : '⚠️ SIGNAL COLLAPSE · 超出物理极限';
    const domainBadge = distanceM <= 3 ? 'SCALE-UP 域 (机柜内)' : 'SCALE-OUT 域 (跨机柜)';

    const nodeHintMap = {
      serdes: '聚焦【224G PAM4 SerDes】：每通道 112 GBaud × 2 bit/symbol = 224 Gbps，通道插损预算约 32–36 dB。',
      transceiver: '聚焦【光电接口封装】：DSP 芯片是传统 800G 光模块约一半功耗 (8–10W) 与 150–250ns 时延的根源。',
      medium: '聚焦【铜缆 vs 单模光纤】：56 GHz 趋肤效应让铜缆每米衰减 ~11.5 dB，而单模光纤仅 ~0.35 dB/km！',
      waveform: '聚焦【实时眼图衰减】：把距离滑块从 2m 拉到 10m，观察无源铜缆波形如何在半途塌陷为噪声。',
      meters: '聚焦【3D 能效仪表台】：CPO 将单 800G 互连功耗从 16.5W 压至 ~4W，万卡集群可省下数兆瓦电力。'
    };

    return {
      badges: [statusBadge, domainBadge, phy.short],
      title: phy.name,
      subtitle: selectedId && nodeHintMap[selectedId] ? nodeHintMap[selectedId] : 'Scale-Up 机柜内铜缆高密直连 vs Scale-Out 跨机柜硅光互联的物理分界线。',
      eli5: interconnect === 'copper'
        ? (phy.linkUp
          ? `在 ${distanceM} 米以内，无源铜缆像“超短距高速公路”：不需要任何光电转换和 DSP 芯片，几乎 0 功耗、时延 <0.1 µs！这就是为什么 GB200/Rubin NVL72 用 5,000+ 根铜缆把 72 颗 GPU 死死绑在一个机柜内。`
          : `警告！在 224G PAM4 高频下，铜缆的趋肤效应极强，超过 2–3 米后信号能量几乎耗尽（当前衰减 ${phy.lossDb.toFixed(1)} dB > 35 dB 预算），眼图彻底闭合，必须切换为光纤互连！`)
        : interconnect === 'dsp_optical'
          ? `传统 800G OSFP 光模块内置一颗“信号翻译兼纠错芯片 (DSP)”，让信号轻松跑 100m–2km 不失真；但代价是每个模块发热 15–18 W，且多出 ~200 ns 额外时延。`
          : interconnect === 'lpo'
            ? `LPO 干脆把光模块里的 DSP 砍掉，让 GPU/交换机自身的 SerDes 直接线性驱动激光器！代价是传输上限收窄到 ~50–100m，但功耗直接腰斩 (~55%↓)、时延大幅下降——华为 CloudMatrix 384 正是部署了 6,912 个 400G LPO 打破单柜铜缆边界！`
            : `CPO（共封装光学）把硅光引擎直接贴在交换机/GPU 芯片基板旁，将 20 cm 损耗巨大的 PCB 走线缩短到 <1 cm，彻底干掉 Retimer 与可插拔 DSP，功耗降至 ~4 W/800G (~5 pJ/bit)，是下一代百万卡集群的终极光互连形态。`,
      kpis: [
        { k: '眼图完整度 (Eye)', v: `${(phy.integrity * 100).toFixed(0)}%`, s: phy.linkUp ? `链路插损 ${phy.lossDb.toFixed(1)} dB` : '超出 35 dB SerDes 极限!', color: phy.color },
        { k: '800G 模块功耗', v: phy.powerLabel, s: `${phy.pjPerBit.toFixed(1)} pJ/bit 互连能效` },
        { k: '端到端物理时延', v: phy.latencyLabel, s: `含传播 ${Math.round(distanceM * 5)} ns (5 ns/m)` },
        { k: '有效物理覆盖', v: phy.maxReachLabel, s: phy.dspLabel }
      ],
      formula:
        `224G PAM4 符号率 = 112 GBaud × 2 bits/sym = <code>224 Gbps/lane</code> (4× = 800G)\n` +
        `铜缆插损模型 (56 GHz): <code>Loss(d) ≈ 6.0 + 11.5 × d (dB)</code>\n` +
        `当前 (${distanceM} m): Loss = <code>${phy.lossDb.toFixed(2)} dB</code> | 传播时延 = <code>${distanceM} m × 5 ns/m = ${distanceM * 5} ns</code>\n` +
        `单端口 800G 能效 = <code>${phy.powerW.toFixed(1)} W / 800 Gbps = ${phy.pjPerBit.toFixed(1)} pJ/bit</code>`,
      deepPoints: [
        '<strong>Scale-Up 2m 铜缆铁律：</strong>NVIDIA NVLink 5/6 之所以坚持 NVL72 单机柜液冷高密封装，就是为了把所有 72 颗 GPU 的背板铜缆控制在 ~2 m 以内，换取 0 W 光模块开销与亚微秒级 NVSwitch 内存语义访问。',
        '<strong>LPO 破局跨柜超节点：</strong>当超节点规模突破单机柜物理体积（如华为 CloudMatrix 384 跨 16 柜部署 384 颗 NPU），采用 6,912× 400G LPO 省去 DSP 后，功耗减半且维持极低时延，使光互连首次具备 Scale-Up 级性价比。',
        '<strong>CPO 运维挑战与 ELSFP：</strong>激光器是光模块最易老化的部件，因此 CPO 架构（如 NVIDIA Quantum-X800 / Spectrum-X Photonics）普遍采用外置可热插拔连续波激光源（ELSFP）+ 基板共封装硅光调制器（OE）的解耦设计。'
      ]
    };
  }
};

// ============================================================================
// MODE 2: 3D Fat-Tree & Rail-Optimized Topology (万卡集群轨优化拓扑)
// ============================================================================
const modeRailFatTree = {
  id: 'rail_fattree',
  label: '2 · Fat-Tree & 轨优化拓扑',
  camera: [0, 7.6, 16.5],
  target: [0, 3.4, 0],
  controls: [
    {
      key: 'topoStyle',
      type: 'select',
      label: '集群接入拓扑模式',
      options: [
        { value: 'rail_optimized', label: 'Rail-Optimized 轨优化' },
        { value: 'naive_tor', label: 'Naive ToR 传统机架' }
      ]
    },
    {
      key: 'switchRadix',
      type: 'select',
      label: '交换机单芯片端口数 (Radix k)',
      options: [
        { value: 64, label: '64 端口 (400G/800G)' },
        { value: 128, label: '128 端口 (102.4T)' }
      ]
    }
  ],
  nodes: [
    { id: 'gpu_nodes', name: '底层：4× 8-GPU 计算节点', short: '机内 NVLink 互联，机外 8× 独立 NIC', color: '#06b6d4', camera: [0, 3.2, 12.2], target: [0, 0.8, 0] },
    { id: 'rail_leaf', name: '中层：8× Rail Leaf 交换机', short: '轨优化：同号 GPU 仅 1 跳直通', color: '#10b981', camera: [0, 5.4, 13.0], target: [0, 3.8, 0] },
    { id: 'spine_tier', name: '顶层：Spine 骨干交换层', short: '跨轨/跨 SU 流量承载，决定无阻塞规模', color: '#f59e0b', camera: [0, 9.2, 13.8], target: [0, 6.8, 0] },
    { id: 'allreduce_flow', name: '跨节点 All-Reduce 集合通信流', short: '对比 1 跳零 Spine 压力 vs 2× 跳拥塞', color: '#f43f5e', camera: [8.5, 6.2, 13.0], target: [0, 3.6, 0] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
    const { topoStyle, switchRadix } = params;
    const isRail = topoStyle === 'rail_optimized';
    const ms = ctx.modeState;

    ms.explodeParts = [];
    ms.flows = [];
    ms.spineBoxes = [];

    const registerExplode = (obj, dy) => {
      ms.explodeParts.push({ obj, base: obj.position.clone(), delta: new THREE.Vector3(0, dy, 0) });
    };

    // --- Tier 0: 4 × 8-GPU Server Nodes (y = 0.5) ---
    const nodeXs = [-6.3, -2.1, 2.1, 6.3];
    const gpuWorldPos = []; // [nodeIdx][gpuIdx]

    const tier0Grp = new THREE.Group();
    rootGroup.add(tier0Grp);
    registerExplode(tier0Grp, -0.6);

    nodeXs.forEach((nx, nIdx) => {
      const chassis = makeBox(3.45, 0.55, 2.2, 0x0f172a, { roughness: 0.4, metalness: 0.45, wireframeEdge: true, edgeColor: 0x334155 });
      chassis.position.set(nx, 0.35, 0);
      tier0Grp.add(chassis);
      registerPickable(chassis, 'gpu_nodes');

      // Internal NVSwitch backplane bar
      const nvBar = makeBox(3.0, 0.08, 0.16, 0x76b900, { emissive: 0x76b900, emissiveIntensity: 0.45 });
      nvBar.position.set(nx, 0.66, 0);
      tier0Grp.add(nvBar);

      gpuWorldPos[nIdx] = [];
      for (let g = 0; g < 8; g++) {
        const col = g % 4;
        const row = Math.floor(g / 4);
        const gx = nx - 1.14 + col * 0.76;
        const gz = row === 0 ? -0.52 : 0.52;
        const gMesh = makeBox(0.56, 0.30, 0.68, RAIL_COLORS[g], {
          emissive: RAIL_COLORS[g],
          emissiveIntensity: (g === 0 || g === 5) ? 0.55 : 0.22,
          roughness: 0.25,
          metalness: 0.35
        });
        gMesh.position.set(gx, 0.78, gz);
        tier0Grp.add(gMesh);
        registerPickable(gMesh, 'gpu_nodes');
        gpuWorldPos[nIdx][g] = new THREE.Vector3(gx, 0.94, gz);
      }
      addLabel([nx, 0.05, 1.35], `Node ${nIdx} (8× GPU)`, '#94a3b8');
    });

    // --- Tier 1: 8 Leaf Switches (y = 3.8) ---
    const tier1Grp = new THREE.Group();
    rootGroup.add(tier1Grp);
    registerExplode(tier1Grp, 0.6);

    const leafPos = [];
    for (let l = 0; l < 8; l++) {
      const lx = -6.65 + l * 1.9;
      const leafColor = isRail ? RAIL_COLORS[l] : 0x64748b;
      const leaf = makeBox(1.38, 0.42, 1.15, leafColor, {
        emissive: leafColor,
        emissiveIntensity: isRail ? ((l === 0 || l === 5) ? 0.55 : 0.28) : 0.2,
        roughness: 0.28,
        metalness: 0.5,
        wireframeEdge: true,
        edgeColor: isRail ? RAIL_COLORS[l] : 0x94a3b8
      });
      leaf.position.set(lx, 3.8, 0);
      tier1Grp.add(leaf);
      registerPickable(leaf, 'rail_leaf');
      leafPos.push(new THREE.Vector3(lx, 3.8, 0));

      if (isRail) {
        if (l === 0 || l === 3 || l === 5 || l === 7) {
          addLabel([lx, 4.35, 0], `Rail Leaf #${l}`, RAIL_HEX[l]);
        }
      } else if (l % 2 === 0) {
        addLabel([lx + 0.95, 4.35, 0], `ToR Leaf (Node ${l / 2})`, '#94a3b8');
      }
    }

    // --- Tier 2: 4 Spine Switches (y = 6.9) ---
    const tier2Grp = new THREE.Group();
    rootGroup.add(tier2Grp);
    registerExplode(tier2Grp, 1.8);

    const spineXs = [-4.8, -1.6, 1.6, 4.8];
    const spinePos = [];
    spineXs.forEach((sx, sIdx) => {
      const spColor = isRail ? 0x1e3a5f : 0xf43f5e;
      const spine = makeBox(2.2, 0.54, 1.25, spColor, {
        emissive: isRail ? 0x0ea5e9 : 0xf43f5e,
        emissiveIntensity: isRail ? 0.18 : 0.55,
        roughness: 0.28,
        metalness: 0.55,
        wireframeEdge: true,
        edgeColor: isRail ? 0x38bdf8 : 0xfda4af
      });
      spine.position.set(sx, 6.9, 0);
      tier2Grp.add(spine);
      registerPickable(spine, 'spine_tier');
      spinePos.push(new THREE.Vector3(sx, 6.9, 0));
      ms.spineBoxes.push(spine);
    });
    addLabel([0, 7.65, 0], isRail ? `Spine 层 (${switchRadix}p) · 零跨轨拥塞 (空闲待命)` : `⚠️ Spine 层 (${switchRadix}p) · 全部跨节点 All-Reduce 被迫上行!`, isRail ? '#38bdf8' : '#f43f5e');

    // --- Cabling & Animated All-Reduce Flows ---
    const linkGrp = new THREE.Group();
    rootGroup.add(linkGrp);

    // Leaf <-> Spine Fat-Tree Uplinks (dim in Rail-Optimized, hot red/amber in Naive ToR)
    for (let l = 0; l < 8; l++) {
      for (let s = 0; s < 4; s++) {
        // Draw clean representative Fat-Tree mesh uplinks
        if ((l + s) % 2 === 0 || !isRail) {
          const lp = leafPos[l];
          const sp = spinePos[s];
          const mid = new THREE.Vector3((lp.x + sp.x) * 0.5, 5.35, (s - 1.5) * 0.22);
          const col = isRail ? 0x1e3a5f : 0xf97316;
          const op = isRail ? 0.22 : 0.42;
          const { mesh } = makeTube([new THREE.Vector3(lp.x, 4.02, 0), mid, new THREE.Vector3(sp.x, 6.62, 0)], isRail ? 0.024 : 0.032, col, op);
          linkGrp.add(mesh);
        }
      }
    }

    // Highlighted Active All-Reduce Ranks: GPU #0 (Cyan) & GPU #5 (Amber) across all 4 Nodes!
    const activeRanks = [0, 5];

    if (isRail) {
      // Background subtle rail links for other ranks
      for (let n = 0; n < 4; n++) {
        for (let g = 0; g < 8; g++) {
          if (activeRanks.includes(g)) continue;
          const gp = gpuWorldPos[n][g];
          const lp = leafPos[g];
          const mid = new THREE.Vector3((gp.x + lp.x) * 0.5, 2.35, gp.z * 0.5);
          const { mesh } = makeTube([gp, mid, new THREE.Vector3(lp.x, 3.58, 0)], 0.016, RAIL_COLORS[g], 0.14);
          linkGrp.add(mesh);
        }
      }

      // Active highlighted Rail-Optimized 1-Hop All-Reduce paths
      activeRanks.forEach((r, rIdx) => {
        const lp = leafPos[r];
        const col = RAIL_COLORS[r];
        for (let n = 0; n < 4; n++) {
          const gp = gpuWorldPos[n][r];
          const mid = new THREE.Vector3((gp.x + lp.x) * 0.5, 2.45, gp.z * 0.6);
          const { mesh } = makeTube([gp, mid, new THREE.Vector3(lp.x, 3.58, 0)], 0.044, col, 0.88);
          linkGrp.add(mesh);
          registerPickable(mesh, 'allreduce_flow');
        }
        // Animate Ring All-Reduce: Node n GPU #r -> Rail Leaf #r -> Node (n+1)%4 GPU #r (1 LEAF HOP!)
        for (let n = 0; n < 4; n++) {
          const src = gpuWorldPos[n][r];
          const dst = gpuWorldPos[(n + 1) % 4][r];
          const hopCurve = new THREE.CatmullRomCurve3([
            src.clone(),
            new THREE.Vector3((src.x + lp.x) * 0.5, 2.55, src.z * 0.5),
            new THREE.Vector3(lp.x, 3.72, 0),
            new THREE.Vector3((dst.x + lp.x) * 0.5, 2.55, dst.z * 0.5),
            dst.clone()
          ]);
          for (let k = 0; k < 2; k++) {
            const pkt = makePulsePacket(0.11, col);
            rootGroup.add(pkt);
            ms.flows.push({ mesh: pkt, curve: hopCurve, offset: (n * 0.25) + k * 0.5 + rIdx * 0.15, speed: 0.48 });
          }
        }
      });
      addLabel([0, 2.45, 1.8], '✓ 同轨 All-Reduce：1 跳 Leaf 直达 · 0 Spine 带宽占用', '#10b981');
    } else {
      // Naive ToR: Node n's 8 GPUs plug into ToR Leaf pair (2*n, 2*n+1).
      // Cross-node All-Reduce for GPU #0 & #5 MUST climb up to Spine!
      for (let n = 0; n < 4; n++) {
        for (let g = 0; g < 8; g++) {
          const gp = gpuWorldPos[n][g];
          const targetLeaf = leafPos[n * 2 + (g >= 4 ? 1 : 0)];
          const isAct = activeRanks.includes(g);
          const { mesh } = makeTube(
            [gp, new THREE.Vector3((gp.x + targetLeaf.x) * 0.5, 2.35, gp.z * 0.5), new THREE.Vector3(targetLeaf.x, 3.58, 0)],
            isAct ? 0.038 : 0.016,
            isAct ? RAIL_COLORS[g] : 0x475569,
            isAct ? 0.8 : 0.18
          );
          linkGrp.add(mesh);
        }
      }

      // 3-Hop Spine Detour flows for GPU #0 and GPU #5
      activeRanks.forEach((r, rIdx) => {
        const col = RAIL_COLORS[r];
        for (let n = 0; n < 4; n++) {
          const nextN = (n + 1) % 4;
          const src = gpuWorldPos[n][r];
          const dst = gpuWorldPos[nextN][r];
          const srcLeaf = leafPos[n * 2 + (r >= 4 ? 1 : 0)];
          const dstLeaf = leafPos[nextN * 2 + (r >= 4 ? 1 : 0)];
          const sp = spinePos[(n + rIdx * 2) % 4];

          const detourCurve = new THREE.CatmullRomCurve3([
            src.clone(),
            new THREE.Vector3(srcLeaf.x, 3.8, 0),
            new THREE.Vector3(sp.x, 6.85, 0),
            new THREE.Vector3(dstLeaf.x, 3.8, 0),
            dst.clone()
          ]);
          const { mesh } = makeTube(detourCurve.getPoints(16), 0.035, 0xf43f5e, 0.52);
          linkGrp.add(mesh);
          registerPickable(mesh, 'allreduce_flow');

          const pkt = makePulsePacket(0.115, col);
          rootGroup.add(pkt);
          ms.flows.push({ mesh: pkt, curve: detourCurve, offset: (n * 0.25) + rIdx * 0.35, speed: 0.28 });
        }
      });
      addLabel([0, 5.45, 1.5], '⚠️ Naive ToR：跨节点同号 GPU 被迫绕行 Spine (跳数×2 + 收敛比瓶颈)', '#f43f5e');
    }

    const cap2Tier = (switchRadix * switchRadix) / 2;
    const cap3Tier = (switchRadix * switchRadix * switchRadix) / 4;
    ctx.setTelemetry(`${isRail ? 'RAIL-OPTIMIZED (1-HOP)' : 'NAIVE TOR (SPINE DETOUR)'} · k=${switchRadix} · 2-TIER=${cap2Tier.toLocaleString()}p · 3-TIER=${cap3Tier.toLocaleString()}p`);
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    for (const p of ms.explodeParts || []) {
      p.obj.position.copy(p.base).addScaledVector(p.delta, ctx.explode);
    }
    for (const fl of ms.flows || []) {
      const u = (t * fl.speed + fl.offset) % 1;
      fl.curve.getPoint(u, fl.mesh.position);
      fl.mesh.scale.setScalar(1.0 + 0.16 * Math.sin(t * 7 + fl.offset * 12));
    }
    if (ctx.params.topoStyle === 'naive_tor' && ms.spineBoxes) {
      const pulse = 0.45 + 0.35 * Math.sin(t * 6);
      ms.spineBoxes.forEach((b) => { b.material.emissiveIntensity = pulse; });
    }
  },

  getInspector(params, selectedId) {
    const { topoStyle, switchRadix } = params;
    const k = Number(switchRadix);
    const isRail = topoStyle === 'rail_optimized';

    // Exact Clos / Fat-Tree non-blocking endpoint capacity
    const cap2Tier = (k * k) / 2;
    const cap3Tier = (k * k * k) / 4;
    const suNodes = k / 2;       // nodes per Rail-Optimized SU (half ports down)
    const suGpus = suNodes * 8;  // 8 GPUs per node

    const focusMap = {
      gpu_nodes: '聚焦【8-GPU 计算节点】：机内 8 颗 GPU 通过 NVLink/NVSwitch 全互联，机外配 8 张独立 400G/800G 网卡对应 8 条 Rail。',
      rail_leaf: '聚焦【Rail Leaf 轨交换机】：每台 Rail Leaf #r 专门汇总所有服务器的第 #r 号 GPU，使 DP All-Reduce 严格收敛在 1 跳之内。',
      spine_tier: '聚焦【Spine 骨干层】：在 3-Tier Fat-Tree 中连接全部 Pod，规模遵循精确的 k³/4 非阻塞上限。',
      allreduce_flow: '聚焦【All-Reduce 流量路径】：对比同号 GPU 跨节点同步是否必须穿越 Spine 骨干层。'
    };

    return {
      badges: [isRail ? 'RAIL-OPTIMIZED · 1 HOP' : 'NAIVE TOR · 3 HOPS', `RADIX k=${k}`, 'CLOS FAT-TREE'],
      title: isRail ? 'Rail-Optimized 轨优化 Fat-Tree 拓扑' : 'Naive ToR 传统机架接入拓扑 (反面教材)',
      subtitle: selectedId && focusMap[selectedId] ? focusMap[selectedId] : '万卡 AI 集群如何用 3 层 Clos 无阻塞网络与轨优化（Rail-Optimized）消除 Spine 拥塞。',
      eli5: isRail
        ? `大模型数据并行 (DP/FSDP) 时，几乎总是“1 号 GPU 找所有服务器的 1 号 GPU，2 号找 2 号”同步梯度。轨优化直接把所有服务器的 GPU #r 插到同一台彩色 Rail Leaf #r 上，跨节点 All-Reduce 只需 1 跳 Leaf 就能搞定，Spine 骨干链路几乎零压力！`
        : `如果按传统数据中心把一台服务器的 8 张卡全插进同一个机架 ToR 交换机，那么 Node 0 的 GPU #0 想跟 Node 1 的 GPU #0 同步梯度，就必须先爬上 Spine 再下到另一个 ToR，跳数翻倍且瞬间打满 Spine 带宽（若存在 2:1 收敛比则直接拥塞腰斩）！`,
      kpis: [
        { k: '2-Tier 非阻塞上限', v: `${cap2Tier.toLocaleString()} 端口`, s: `公式 k²/2 (${k}²/2)`, color: '#06b6d4' },
        { k: '3-Tier 非阻塞上限', v: `${cap3Tier.toLocaleString()} 端口`, s: `公式 k³/4 (${k}³/4)`, color: '#10b981' },
        { k: '单 SU 轨直连规模', v: `${suGpus} GPUs`, s: `${suNodes} 节点 × 8 GPU (1-Hop)` },
        { k: '跨节点 All-Reduce 跳数', v: isRail ? '1 跳 (仅 Leaf)' : '3 跳 (Leaf→Spine→Leaf)', s: isRail ? 'Spine 流量 0% (SU 内)' : '100% 流量压向 Spine!', color: isRail ? '#10b981' : '#f43f5e' }
      ],
      formula:
        `非阻塞 Clos / Fat-Tree 端口容量 (Radix k = <code>${k}</code>):\n` +
        `2-Tier (Leaf + Spine) = <code>k² / 2 = ${k}² / 2 = ${cap2Tier.toLocaleString()}</code> GPUs\n` +
        `3-Tier (Leaf + Agg + Core) = <code>k³ / 4 = ${k}³ / 4 = ${cap3Tier.toLocaleString()}</code> GPUs\n` +
        `单 Rail SU 1-Hop 容量 = <code>(k/2) 节点 × 8 GPU = ${suNodes} × 8 = ${suGpus} GPUs</code>`,
      deepPoints: [
        `<strong>为什么 128 端口交换机是万卡分水岭：</strong>在 k=64 时，2 层网络只能托起 2,048 卡，上万卡必须建 3 层网络（额外增加交换机成本与 2 跳光模块功耗）；而 128 端口 102.4T 交换芯片（如 Quantum-X800 / Tomahawk 6）让 2 层直接做到 <strong>8,192 卡</strong>，3 层更是高达 <strong>524,288 卡</strong>！`,
        '<strong>轨优化 + 机内 NVLink 绝配：</strong>如果 Node 0 的 GPU #0 确实需要访问 Node 1 的 GPU #3（跨轨通信，如 MoE All-to-All），数据只需先走机内超快 NVLink/NVSwitch 跳到 Node 0 的 GPU #3，再走 Rail #3 一跳直达 Node 1 的 GPU #3——依然绕开 Spine！',
        '<strong>Spine 收敛比红利：</strong>由于绝大多数同轨训练流量被吸收在 Leaf 层，Rail-Optimized 架构甚至允许在 Spine 上行适度引入收敛比以降低万卡建网成本，而几乎不损失 DP 训练吞吐。'
      ]
    };
  }
};

// ============================================================================
// MODE 3: GPUDirect RDMA vs TCP/IP & ECMP vs Packet Spraying
// ============================================================================
const modeRdmaRouting = {
  id: 'rdma_routing',
  label: '3 · RDMA 与路由喷洒',
  camera: [0, 6.2, 15.6],
  target: [0, 2.2, 0],
  controls: [
    {
      key: 'netStack',
      type: 'select',
      label: '主机网络协议栈',
      options: [
        { value: 'gpudirect_rdma', label: 'GPUDirect RDMA' },
        { value: 'tcp_ip', label: '传统 TCP/IP 内核' }
      ]
    },
    {
      key: 'routing',
      type: 'select',
      label: 'Spine 多路径负载均衡策略',
      options: [
        { value: 'adaptive_spray', label: 'Packet Spraying / AR' },
        { value: 'ecmp', label: '静态 ECMP (哈希碰撞)' }
      ]
    }
  ],
  nodes: [
    { id: 'node_a_gpu', name: 'Node A · GPU HBM 显存', short: '大象流源端 (张量梯度/激活值)', color: '#76b900', camera: [-7.5, 3.6, 8.8], target: [-6.4, 1.2, 0] },
    { id: 'host_kernel', name: 'Host DRAM & OS TCP/IP 内核', short: 'RDMA 模式下完全旁路 (0 CPU 拷贝)', color: '#f59e0b', camera: [-6.0, 5.4, 9.0], target: [-6.2, 3.8, 0] },
    { id: 'nic_rdma', name: 'ConnectX-8 800G RDMA 网卡', short: 'PCIe BAR1 直接 DMA 访问 GPU 显存', color: '#06b6d4', camera: [-4.0, 3.2, 8.4], target: [-4.4, 1.4, 0] },
    { id: 'spine_fabric', name: '4× 并行 Spine 骨干交换矩阵', short: '对比 ECMP 红灯碰撞 vs 4 路均匀喷洒', color: '#f43f5e', camera: [0, 4.8, 10.2], target: [0, 2.4, 0] },
    { id: 'node_b_gpu', name: 'Node B · 远端 GPU HBM', short: '硬件乱序重组 (OOO) 直落远端显存', color: '#10b981', camera: [7.5, 3.6, 8.8], target: [6.4, 1.2, 0] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
    const { netStack, routing } = params;
    const isRdma = netStack === 'gpudirect_rdma';
    const isEcmp = routing === 'ecmp';
    const ms = ctx.modeState;

    ms.explodeParts = [];
    ms.packets = [];
    ms.congestionBoxes = [];

    const registerExplode = (obj, dx, dy, dz) => {
      ms.explodeParts.push({ obj, base: obj.position.clone(), delta: new THREE.Vector3(dx, dy, dz) });
    };

    // --- Left (Node A) & Right (Node B) Compute Hosts ---
    [-1, 1].forEach((side) => {
      const hostGrp = new THREE.Group();
      rootGroup.add(hostGrp);
      registerExplode(hostGrp, side * 1.1, 0, 0);

      const baseX = side * 6.5;
      const nicX = side * 4.55;
      const nodeTag = side < 0 ? 'Node A' : 'Node B';
      const gpuNodeId = side < 0 ? 'node_a_gpu' : 'node_b_gpu';

      // Node Chassis Floor
      const floor = makeBox(3.5, 0.16, 3.2, 0x0f172a, { roughness: 0.4, metalness: 0.45, wireframeEdge: true, edgeColor: 0x334155 });
      floor.position.set(side * 5.75, 0.12, 0);
      hostGrp.add(floor);

      // GPU + HBM Block
      const gpu = makeBox(1.5, 0.72, 1.65, 0x76b900, { emissive: 0x4d7c0f, emissiveIntensity: 0.42, roughness: 0.25, metalness: 0.45, wireframeEdge: true, edgeColor: 0xa3e635 });
      gpu.position.set(baseX, 0.65, 0);
      hostGrp.add(gpu);
      registerPickable(gpu, gpuNodeId);

      // PCIe Gen5 Switch Bridge
      const pcie = makeBox(0.55, 0.24, 0.9, 0x334155, { metalness: 0.65, wireframeEdge: true, edgeColor: 0x64748b });
      pcie.position.set(side * 5.45, 0.55, 0);
      hostGrp.add(pcie);
      registerPickable(pcie, 'nic_rdma');

      // ConnectX NIC
      const nic = makeBox(0.72, 0.55, 1.35, 0x06b6d4, { emissive: 0x0891b2, emissiveIntensity: 0.52, wireframeEdge: true, edgeColor: 0x67e8f9 });
      nic.position.set(nicX, 0.65, 0);
      hostGrp.add(nic);
      registerPickable(nic, 'nic_rdma');

      // Host DRAM + OS Kernel TCP/IP Stack (Elevated above GPU)
      const osGrp = new THREE.Group();
      osGrp.position.set(side * 5.9, 2.85, 0);
      hostGrp.add(osGrp);
      registerExplode(osGrp, 0, 0.9, 0);

      const dram = makeBox(2.2, 0.48, 1.5, isRdma ? 0x1e293b : 0xf59e0b, {
        emissive: isRdma ? 0x000000 : 0xd97706,
        emissiveIntensity: isRdma ? 0 : 0.45,
        opacity: isRdma ? 0.30 : 0.92,
        wireframeEdge: true,
        edgeColor: isRdma ? 0x475569 : 0xfde047
      });
      dram.position.set(0, 0, 0);
      osGrp.add(dram);
      registerPickable(dram, 'host_kernel');

      const kernel = makeBox(2.0, 0.55, 1.35, isRdma ? 0x1e293b : 0xf43f5e, {
        emissive: isRdma ? 0x000000 : 0xe11d48,
        emissiveIntensity: isRdma ? 0 : 0.55,
        opacity: isRdma ? 0.24 : 0.92,
        wireframeEdge: true,
        edgeColor: isRdma ? 0x475569 : 0xfda4af
      });
      kernel.position.set(0, 0.72, 0);
      osGrp.add(kernel);
      registerPickable(kernel, 'host_kernel');

      addLabel([baseX, 1.25, 1.15], `${nodeTag} GPU HBM`, '#a3e635');
      addLabel([nicX, 1.22, -1.0], `ConnectX NIC`, '#06b6d4');
      addLabel([side * 5.9, 4.15, 0], isRdma ? 'Host RAM / OS 内核 (已旁路 · 0 拷贝)' : '⚠️ Host RAM + OS TCP 内核拷贝瓶颈!', isRdma ? '#64748b' : '#f43f5e');
    });

    // --- Center Fabric: Leaf A -> 4 Parallel Spines -> Leaf B ---
    const leafA = makeBox(0.7, 1.1, 2.6, 0x0e7490, { emissive: 0x0891b2, emissiveIntensity: 0.35, wireframeEdge: true, edgeColor: 0x38bdf8 });
    leafA.position.set(-2.5, 1.55, 0);
    rootGroup.add(leafA);
    registerPickable(leafA, 'spine_fabric');

    const leafB = makeBox(0.7, 1.1, 2.6, 0x0e7490, { emissive: 0x0891b2, emissiveIntensity: 0.35, wireframeEdge: true, edgeColor: 0x38bdf8 });
    leafB.position.set(2.5, 1.55, 0);
    rootGroup.add(leafB);
    registerPickable(leafB, 'spine_fabric');

    // 4 Parallel Spine Switches (stacked cleanly in Y & Z for zero overlap)
    const spineCoords = [
      new THREE.Vector3(0, 3.65, -0.9),
      new THREE.Vector3(0, 2.60, -0.3),
      new THREE.Vector3(0, 1.55, 0.3),
      new THREE.Vector3(0, 0.50, 0.9)
    ];

    spineCoords.forEach((sc, idx) => {
      const congested = isEcmp && idx === 0;
      const idle = isEcmp && idx > 0;
      const col = congested ? 0xf43f5e : (idle ? 0x1e293b : 0x10b981);
      const sp = makeBox(1.15, 0.44, 0.72, col, {
        emissive: congested ? 0xe11d48 : (idle ? 0x000000 : 0x059669),
        emissiveIntensity: congested ? 0.75 : (idle ? 0 : 0.42),
        wireframeEdge: true,
        edgeColor: congested ? 0xfda4af : (idle ? 0x475569 : 0x34d399)
      });
      sp.position.copy(sc);
      rootGroup.add(sp);
      registerPickable(sp, 'spine_fabric');
      registerExplode(sp, 0, (1.5 - idx) * 0.45, (idx - 1.5) * 0.3);

      // Red Queue Buildup stack on Spine 0 during ECMP collision!
      if (congested) {
        for (let q = 0; q < 4; q++) {
          const qb = makeBox(0.24, 0.16, 0.38, 0xef4444, { emissive: 0xf43f5e, emissiveIntensity: 0.85 });
          qb.position.set(-0.85 - q * 0.28, sc.y + 0.32, sc.z);
          rootGroup.add(qb);
          ms.congestionBoxes.push(qb);
        }
      }
    });

    addLabel([0, 4.35, -0.9], isEcmp ? '🔥 Spine #0 哈希碰撞拥塞 (2×大象流排队 / PFC)' : '✓ Spine #0–#3 四路均匀喷洒 (~96% 利用率)', isEcmp ? '#f43f5e' : '#10b981');
    if (isEcmp) {
      addLabel([0, 0.12, 1.35], 'Spine #1–#3 闲置 (0% 利用率浪费)', '#64748b');
    }

    // --- Build End-to-End Curves & Spawn Dual Elephant Flows (Cyan Flow #1 + Amber Flow #2) ---
    const makeHostSegmentA = () => (isRdma
      ? [new THREE.Vector3(-6.5, 0.65, 0), new THREE.Vector3(-5.45, 0.60, 0), new THREE.Vector3(-4.55, 0.65, 0), new THREE.Vector3(-2.5, 1.55, 0)]
      : [new THREE.Vector3(-6.5, 0.65, 0), new THREE.Vector3(-6.1, 2.85, 0), new THREE.Vector3(-5.8, 3.60, 0), new THREE.Vector3(-5.2, 2.85, 0), new THREE.Vector3(-4.55, 0.65, 0), new THREE.Vector3(-2.5, 1.55, 0)]);

    const makeHostSegmentB = () => (isRdma
      ? [new THREE.Vector3(2.5, 1.55, 0), new THREE.Vector3(4.55, 0.65, 0), new THREE.Vector3(5.45, 0.60, 0), new THREE.Vector3(6.5, 0.65, 0)]
      : [new THREE.Vector3(2.5, 1.55, 0), new THREE.Vector3(4.55, 0.65, 0), new THREE.Vector3(5.2, 2.85, 0), new THREE.Vector3(5.8, 3.60, 0), new THREE.Vector3(6.1, 2.85, 0), new THREE.Vector3(6.5, 0.65, 0)]);

    // Draw Host Path Tubes
    const hostPipeColor = isRdma ? 0x06b6d4 : 0xf59e0b;
    rootGroup.add(makeTube(makeHostSegmentA(), 0.055, hostPipeColor, 0.78).mesh);
    rootGroup.add(makeTube(makeHostSegmentB(), 0.055, hostPipeColor, 0.78).mesh);

    // Draw Fabric Spine Tubes
    const spineCurves = spineCoords.map((sc, idx) => {
      const congested = isEcmp && idx === 0;
      const idle = isEcmp && idx > 0;
      const col = congested ? 0xf43f5e : (idle ? 0x334155 : 0x10b981);
      const pts = [new THREE.Vector3(-2.15, 1.55, 0), sc.clone(), new THREE.Vector3(2.15, 1.55, 0)];
      const { mesh } = makeTube(pts, congested ? 0.075 : (idle ? 0.025 : 0.048), col, idle ? 0.25 : 0.82);
      rootGroup.add(mesh);
      registerPickable(mesh, 'spine_fabric');

      // Complete end-to-end curve via this spine
      const fullPts = [
        ...makeHostSegmentA(),
        sc.clone(),
        ...makeHostSegmentB()
      ];
      return new THREE.CatmullRomCurve3(fullPts);
    });

    // Spawn Packets for Flow 1 (Cyan) and Flow 2 (Amber)
    const baseSpeed = isRdma ? 0.44 : 0.16; // Visually convey ~2us vs ~38us latency!
    if (isEcmp) {
      // BOTH Elephant Flows collide on Spine #0!
      for (let i = 0; i < 6; i++) {
        const pkt1 = makePulsePacket(0.115, 0x06b6d4);
        const pkt2 = makePulsePacket(0.115, 0xf59e0b);
        rootGroup.add(pkt1, pkt2);
        ms.packets.push({ mesh: pkt1, curve: spineCurves[0], offset: i / 6, speed: baseSpeed * 0.72 });
        ms.packets.push({ mesh: pkt2, curve: spineCurves[0], offset: (i + 0.35) / 6, speed: baseSpeed * 0.72 });
      }
    } else {
      // Adaptive Packet Spraying across ALL 4 Spines!
      for (let s = 0; s < 4; s++) {
        for (let k = 0; k < 2; k++) {
          const col = (s + k) % 2 === 0 ? 0x06b6d4 : 0xf59e0b;
          const pkt = makePulsePacket(0.105, col);
          rootGroup.add(pkt);
          ms.packets.push({ mesh: pkt, curve: spineCurves[s], offset: (k * 0.5) + s * 0.13, speed: baseSpeed });
        }
      }
    }

    const latLabel = isRdma ? '~1.9 µs (0 CPU 拷贝)' : '~38 µs (4× 内存拷贝)';
    const utilLabel = isEcmp ? 'ECMP 碰撞 (~50% 带宽)' : 'SPRAYING (~96% 带宽)';
    ctx.setTelemetry(`${isRdma ? 'GPUDIRECT RDMA' : 'TCP/IP KERNEL'} · ${latLabel} · ${utilLabel}`);
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    for (const p of ms.explodeParts || []) {
      p.obj.position.copy(p.base).addScaledVector(p.delta, ctx.explode);
    }
    for (const pk of ms.packets || []) {
      const u = (t * pk.speed + pk.offset) % 1;
      pk.curve.getPoint(u, pk.mesh.position);
      pk.mesh.scale.setScalar(1.0 + 0.15 * Math.sin(t * 9 + pk.offset * 15));
    }
    if (ms.congestionBoxes && ms.congestionBoxes.length) {
      ms.congestionBoxes.forEach((b, idx) => {
        const s = 0.85 + 0.35 * Math.abs(Math.sin(t * 5 + idx * 0.7));
        b.scale.y = s;
      });
    }
  },

  getInspector(params, selectedId) {
    const { netStack, routing } = params;
    const isRdma = netStack === 'gpudirect_rdma';
    const isEcmp = routing === 'ecmp';

    const latUs = isRdma ? (isEcmp ? '1.9–8.5 µs (尾延迟抖动)' : '1.8–2.2 µs') : (isEcmp ? '38–90 µs' : '25–45 µs');
    const fabricUtil = isEcmp ? '~50% (1/4 链路过载)' : '~96% (4 路均衡)';

    const focusMap = {
      node_a_gpu: '聚焦【源端 GPU HBM】：待发送的梯度张量位于显存中，是否绕开 CPU 决定了单跳微秒级延迟。',
      host_kernel: '聚焦【Host RAM & OS 内核】：TCP/IP 需经 cudaMemcpy + 内核协议栈拷贝与中断，CPU 占用飙升；RDMA 彻底旁路。',
      nic_rdma: '聚焦【ConnectX RDMA 网卡】：通过 PCIe BAR1 地址映射直接 DMA 读写 GPU 显存，并支持硬件乱序包重组 (OOO)。',
      spine_fabric: '聚焦【4 路 Spine 交换矩阵】：AI 集合通信由少量大象流主导，ECMP 五元组静态哈希极易引发碰撞。',
      node_b_gpu: '聚焦【远端 GPU HBM】：GPUDirect RDMA 实现 Zero-Copy 显存直写，无需远端 CPU 唤醒参与。'
    };

    return {
      badges: [isRdma ? 'GPUDIRECT RDMA · ZERO-COPY' : 'TCP/IP · KERNEL OVERHEAD', isEcmp ? 'ECMP 碰撞警告' : 'PACKET SPRAYING'],
      title: `${isRdma ? 'GPUDirect RDMA' : '传统 TCP/IP 协议栈'} + ${isEcmp ? 'ECMP 静态哈希' : 'Adaptive Packet Spraying'}`,
      subtitle: selectedId && focusMap[selectedId] ? focusMap[selectedId] : '解析 AI 集群如何同时解决“端侧 CPU 拷贝瓶颈”与“网侧大象流哈希碰撞”。',
      eli5: isRdma
        ? (isEcmp
          ? `端侧已经飞快：GPUDirect RDMA 让网卡像“地下直通隧道”直接搬运 GPU 显存（~2 µs，不麻烦 CPU）。但网侧开启静态 ECMP 后，两条 400G 大象流不幸撞上同一个哈希值，死堵在 Spine #0 一条车道上，旁边 3 条 Spine 车道空空如也！`
          : `完全体 AI 集群网络！端侧 GPUDirect RDMA 彻底绕过操作系统内核和 Host 内存（延迟直降 20×），网侧 Packet Spraying 将大象流拆成单个数据包均匀喷洒到全部 4 条 Spine 路径，带宽利用率飙至 ~96%！`)
        : `在传统 TCP/IP 路径下，GPU 里的张量必须先绕远路拷到主机内存，再由 CPU 运行 OS 内核协议栈打包、校验、中断，对端再反向折腾一遍，单跳延迟暴涨到 25–50 µs 且彻底打爆主机 CPU；叠加 ECMP 碰撞后集群训练效率会灾难性崩盘。`,
      kpis: [
        { k: '端到端通信时延', v: latUs, s: isRdma ? '绕过 OS 内核与 Host RAM' : '4× 内存拷贝 + 内核中断', color: isRdma ? '#10b981' : '#f43f5e' },
        { k: 'Spine 带宽利用率', v: fabricUtil, s: isEcmp ? '2 条大象流撞车 Spine #0' : '4 路全均衡 · 零队头阻塞', color: isEcmp ? '#f43f5e' : '#06b6d4' },
        { k: 'CPU 拷贝与中断', v: isRdma ? '0 次 (Zero-Copy)' : '4 次 (高 CPU 占用)', s: isRdma ? 'NIC BAR1 直通 GPU HBM' : 'GPU→RAM→Kernel→NIC×2' },
        { k: '4 流 4 路径碰撞概率', v: isEcmp ? '90.6% 必撞车!' : '0% (逐包喷洒)', s: 'ECMP 无碰撞概率仅 4!/4⁴=9.4%' }
      ],
      formula:
        `ECMP 碰撞概率 (N=4 路径, M=4 并发大象流):\n` +
        `P(无碰撞) = <code>N! / N^M = 24 / 256 = 9.375%</code> → P(至少一次碰撞) = <code>90.625%</code>\n` +
        `碰撞后单流带宽 = <code>400 Gbps / 2 = 200 Gbps</code> (整体有效对分带宽腰斩至 50%)\n` +
        `RDMA 延迟收益 = <code>~38 µs (TCP/IP) ÷ ~1.9 µs (GPUDirect) ≈ 20× 加速</code>`,
      deepPoints: [
        '<strong>为什么 Web 集群用 ECMP 没事，AI 集群却崩了？</strong>Web 业务是数百万条极短“老鼠流”，统计学上五元组哈希自然均匀；而 AI 训练是少量持续数百毫秒的 400G/800G <strong>大象流 (Elephant Flows)</strong>，生日悖论决定了 ECMP 几乎必然碰撞并触发 RoCEv2 的 PFC 暂停风暴。',
        '<strong>Packet Spraying 的硬件前提——乱序重组 (OOO)：</strong>把同一条流的数据包打散到 4 条 Spine 路径必然导致乱序到达。传统 RoCEv2 遇到乱序会触发 Go-Back-N 重传雪崩，因此现代 InfiniBand AR、Spectrum-X 及 Ultra Ethernet (UEC) 必须在网卡硬件内实现大窗口乱序直写（RDMA Write OOO）。',
        '<strong>PCIe Switch 拓扑陷阱：</strong>GPUDirect RDMA 性能极度依赖网卡与 GPU 是否挂在同一个 PCIe Switch 下（PIX 亲和性）；若跨 CPU QPI/UPI 总线访问（SYS 路径），带宽会大幅衰减且引入额外 NUMA 延迟。'
      ]
    };
  }
};

// ============================================================================
// MODE 4: Async Checkpoint & Multi-Tier KV Cache Offloading (HBM→DRAM→NVMe/3FS)
// ============================================================================
const modeStorageKvIo = {
  id: 'storage_kv_io',
  label: '4 · 异步 Ckpt 与 3FS/KV 卸载',
  camera: [1.5, 5.4, 14.5],
  target: [0.6, 3.3, 0],
  controls: [
    {
      key: 'ioScenario',
      type: 'select',
      label: '集群存储与内存卸载场景',
      options: [
        { value: 'sync_ckpt', label: '同步 Checkpoint' },
        { value: 'async_ckpt', label: '异步 3FS Ckpt' },
        { value: 'kv_tiering', label: 'KV Cache 卸载' }
      ]
    },
    {
      key: 'clusterGpus',
      type: 'select',
      label: '集群 GPU 规模',
      options: [
        { value: 1024, label: '1,024 GPUs (128 节点)' },
        { value: 8192, label: '8,192 GPUs (1,024 节点)' }
      ]
    }
  ],
  nodes: [
    { id: 'tier_hbm', name: 'Tier 0 · GPU HBM 显存层', short: '3.35–8 TB/s 极速但稀缺 (80–288 GB/卡)', color: '#06b6d4', camera: [0.5, 7.2, 9.2], target: [-0.8, 6.1, 0] },
    { id: 'tier_dram', name: 'Tier 1 · Host DDR5 / LPDDR5X 内存池', short: '异步 Ckpt 2秒快照区 / 温 KV 前缀缓存', color: '#38bdf8', camera: [0.5, 5.0, 9.2], target: [-0.8, 4.1, 0] },
    { id: 'tier_nvme_3fs', name: 'Tier 2 · 本地 NVMe / 3FS 分布式闪存', short: 'RDMA 直连高达 6.6 TB/s 聚合吞吐', color: '#a855f7', camera: [0.5, 2.8, 9.2], target: [-0.8, 2.1, 0] },
    { id: 'tier_object', name: 'Tier 3 · 对象存储数据湖 (S3/OSS)', short: 'PB–EB 级冷归档与原始语料库 (~40 GB/s)', color: '#f59e0b', camera: [0.5, 1.4, 9.5], target: [-0.8, 0.5, 0] },
    { id: 'io_timeline', name: 'GPU 算力利用率 vs I/O 停顿对比塔', short: '直观量化万卡空转损耗与 TTFT 加速', color: '#10b981', camera: [6.5, 4.5, 11.2], target: [4.2, 3.2, 0] }
  ],

  build(ctx) {
    const { THREE, rootGroup, params, makeBox, makeTube, makePulsePacket, addLabel, registerPickable } = ctx;
    const { ioScenario, clusterGpus } = params;
    const gpus = Number(clusterGpus);
    const ms = ctx.modeState;

    ms.explodeParts = [];
    ms.streams = [];
    ms.hbmTiles = [];

    const registerExplode = (obj, dy) => {
      ms.explodeParts.push({ obj, base: obj.position.clone(), delta: new THREE.Vector3(0, dy, 0) });
    };

    const towerX = -1.2;

    // --- 4-Tier Vertical Storage & Memory Tower ---
    // Tier 0: GPU HBM (y = 6.1)
    const t0Grp = new THREE.Group();
    t0Grp.position.set(towerX, 6.1, 0);
    rootGroup.add(t0Grp);
    registerExplode(t0Grp, 1.4);

    const isStalled = ioScenario === 'sync_ckpt';
    const hbmColor = isStalled ? 0xf43f5e : 0x10b981;
    const t0Base = makeBox(4.8, 0.24, 3.0, 0x0f172a, { roughness: 0.35, metalness: 0.5, wireframeEdge: true, edgeColor: hbmColor });
    t0Grp.add(t0Base);
    registerPickable(t0Base, 'tier_hbm');

    for (let i = 0; i < 8; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const tile = makeBox(0.88, 0.42, 0.96, hbmColor, {
        emissive: hbmColor,
        emissiveIntensity: isStalled ? 0.65 : 0.48,
        roughness: 0.22,
        metalness: 0.45,
        wireframeEdge: true,
        edgeColor: isStalled ? 0xfda4af : 0x6ee7b7
      });
      tile.position.set(-1.55 + col * 1.03, 0.34, row === 0 ? -0.64 : 0.64);
      t0Grp.add(tile);
      registerPickable(tile, 'tier_hbm');
      ms.hbmTiles.push(tile);
    }
    addLabel([towerX, 7.05, 0], isStalled
      ? `Tier 0 · ${gpus.toLocaleString()} GPU HBM [⚠️ 冻结等待 I/O 200s]`
      : (ioScenario === 'async_ckpt'
        ? `Tier 0 · ${gpus.toLocaleString()} GPU HBM [✓ 99.9% 训练继续]`
        : `Tier 0 · GPU HBM [✓ KV Prefix 命中直灌 · 零重算]`),
      isStalled ? '#f43f5e' : '#10b981');

    // Tier 1: Host DDR5 / LPDDR5X DRAM Pool (y = 4.1)
    const t1Grp = new THREE.Group();
    t1Grp.position.set(towerX, 4.1, 0);
    rootGroup.add(t1Grp);
    registerExplode(t1Grp, 0.5);

    const t1Base = makeBox(5.2, 0.26, 3.3, 0x0f172a, { roughness: 0.4, metalness: 0.45, wireframeEdge: true, edgeColor: 0x38bdf8 });
    t1Grp.add(t1Base);
    registerPickable(t1Base, 'tier_dram');

    for (let d = 0; d < 6; d++) {
      const dimm = makeBox(0.52, 0.36, 2.3, 0x0284c7, { emissive: 0x38bdf8, emissiveIntensity: ioScenario === 'sync_ckpt' ? 0.15 : 0.45, roughness: 0.3, metalness: 0.5 });
      dimm.position.set(-1.95 + d * 0.78, 0.31, 0);
      t1Grp.add(dimm);
      registerPickable(dimm, 'tier_dram');
    }
    addLabel([towerX - 3.0, 4.55, 0], ioScenario === 'async_ckpt' ? 'Tier 1 · Host DRAM (2s 极速快照缓冲)' : (ioScenario === 'kv_tiering' ? 'Tier 1 · Host DRAM (温 KV Pool · 50 GB/s)' : 'Tier 1 · Host DRAM (同步透传)'), '#38bdf8');

    // Tier 2: Local NVMe / DeepSeek 3FS Distributed Flash (y = 2.1)
    const t2Grp = new THREE.Group();
    t2Grp.position.set(towerX, 2.1, 0);
    rootGroup.add(t2Grp);
    registerExplode(t2Grp, -0.4);

    const t2Base = makeBox(5.6, 0.28, 3.6, 0x1e1b4b, { roughness: 0.4, metalness: 0.45, wireframeEdge: true, edgeColor: 0xa855f7 });
    t2Grp.add(t2Base);
    registerPickable(t2Base, 'tier_nvme_3fs');

    for (let n = 0; n < 8; n++) {
      const ssd = makeBox(0.48, 0.34, 2.5, 0x7c3aed, { emissive: 0xa855f7, emissiveIntensity: ioScenario === 'sync_ckpt' ? 0.15 : 0.52, roughness: 0.28, metalness: 0.55 });
      ssd.position.set(-2.28 + n * 0.65, 0.31, 0);
      t2Grp.add(ssd);
      registerPickable(ssd, 'tier_nvme_3fs');
    }
    const bw3fs = gpus >= 8192 ? '6.6 TB/s' : '2.0 TB/s';
    addLabel([towerX - 3.1, 2.55, 0], `Tier 2 · 3FS / 分布式 NVMe (${bw3fs} RDMA)`, '#c084fc');

    // Tier 3: Object Storage Data Lake (y = 0.25)
    const t3Grp = new THREE.Group();
    t3Grp.position.set(towerX, 0.25, 0);
    rootGroup.add(t3Grp);
    registerExplode(t3Grp, -1.2);

    const t3Base = makeBox(6.0, 0.45, 3.9, 0x292524, { roughness: 0.55, metalness: 0.35, wireframeEdge: true, edgeColor: 0xf59e0b });
    t3Grp.add(t3Base);
    registerPickable(t3Base, 'tier_object');
    addLabel([towerX - 3.1, 0.65, 0], 'Tier 3 · 对象存储数据湖 (S3 · ~40 GB/s 慢速归档)', '#f59e0b');

    // --- Vertical Inter-Tier Data Pipes & Animated Streams ---
    const addStreamPipe = (xOff, zOff, yFrom, yTo, radius, color, speed, pktCount) => {
      const { mesh, curve } = makeTube(
        [[towerX + xOff, yFrom, zOff], [towerX + xOff, (yFrom + yTo) * 0.5, zOff], [towerX + xOff, yTo, zOff]],
        radius, color, 0.72
      );
      rootGroup.add(mesh);
      for (let k = 0; k < pktCount; k++) {
        const pkt = makePulsePacket(Math.max(0.09, radius * 1.45), color);
        rootGroup.add(pkt);
        ms.streams.push({ mesh: pkt, curve, offset: k / pktCount, speed });
      }
    };

    if (ioScenario === 'sync_ckpt') {
      // Narrow bottleneck pipe straight down from HBM -> Object Storage (slow crawl!)
      addStreamPipe(0, 0.85, 6.0, 0.45, 0.08, 0xf43f5e, 0.14, 5);
      addStreamPipe(-0.6, 0.85, 6.0, 0.45, 0.05, 0xf59e0b, 0.12, 4);
      addStreamPipe(0.6, 0.85, 6.0, 0.45, 0.05, 0xf59e0b, 0.12, 4);
    } else if (ioScenario === 'async_ckpt') {
      // Stage 1: Wide blazing-fast PCIe/C2C burst HBM -> Host DRAM (4 parallel thick cyan conduits!)
      [-1.5, -0.5, 0.5, 1.5].forEach((xo) => {
        addStreamPipe(xo, 0.9, 6.0, 4.35, 0.085, 0x06b6d4, 0.95, 3);
      });
      // Stage 2: Parallel async RDMA flush Host DRAM -> 3FS NVMe (violet)
      [-1.6, -0.55, 0.55, 1.6].forEach((xo) => {
        addStreamPipe(xo, -0.85, 4.0, 2.35, 0.075, 0xa855f7, 0.62, 3);
      });
      // Stage 3: Calm background archive 3FS -> Object Storage (amber)
      [-0.8, 0.8].forEach((xo) => {
        addStreamPipe(xo, -0.85, 2.0, 0.48, 0.05, 0xf59e0b, 0.25, 2);
      });
    } else {
      // KV Cache Tiering (Mooncake / LMCache):
      // UPWARD fast Prefill Prefix Hit Load (3FS -> DRAM -> HBM) in glowing Emerald/Cyan!
      [-1.4, -0.45].forEach((xo) => {
        addStreamPipe(xo, 0.95, 2.35, 4.05, 0.075, 0x10b981, 0.72, 3);
        addStreamPipe(xo, 0.95, 4.35, 6.0, 0.09, 0x06b6d4, 0.92, 3);
      });
      // DOWNWARD cold KV Prefix eviction (HBM -> DRAM -> 3FS) in cool Indigo/Violet
      [0.8, 1.6].forEach((xo) => {
        addStreamPipe(xo, -0.85, 6.0, 4.35, 0.06, 0x6366f1, 0.42, 2);
        addStreamPipe(xo, -0.85, 4.0, 2.35, 0.06, 0xa855f7, 0.36, 2);
      });
    }

    // --- Right Side: 3D GPU Active vs I/O Stall Comparison Monument ---
    const monX = 4.65;
    const monGrp = new THREE.Group();
    monGrp.position.set(monX, 0.25, 0);
    rootGroup.add(monGrp);

    const monPad = makeBox(3.1, 0.2, 2.2, 0x0f172a, { roughness: 0.4, metalness: 0.5, wireframeEdge: true, edgeColor: 0x334155 });
    monGrp.add(monPad);
    registerPickable(monPad, 'io_timeline');

    if (ioScenario === 'kv_tiering') {
      // Compare TTFT: Recompute 64K Prefill (18.4s) vs KV Cache Hit Load (0.43s DRAM / 0.86s 3FS)
      const hRecomp = 5.4;
      const hDram = 0.28;
      const h3fs = 0.52;

      const b1 = makeBox(0.68, hRecomp, 0.68, 0xf43f5e, { emissive: 0xe11d48, emissiveIntensity: 0.45 });
      b1.position.set(-0.9, 0.1 + hRecomp * 0.5, 0);
      monGrp.add(b1);
      registerPickable(b1, 'io_timeline');

      const b2 = makeBox(0.68, hDram, 0.68, 0x06b6d4, { emissive: 0x06b6d4, emissiveIntensity: 0.65 });
      b2.position.set(0.05, 0.1 + hDram * 0.5, 0);
      monGrp.add(b2);
      registerPickable(b2, 'io_timeline');

      const b3 = makeBox(0.68, h3fs, 0.68, 0xa855f7, { emissive: 0xa855f7, emissiveIntensity: 0.65 });
      b3.position.set(1.0, 0.1 + h3fs * 0.5, 0);
      monGrp.add(b3);
      registerPickable(b3, 'io_timeline');

      addLabel([monX - 0.9, 5.95, 0], '重算 64K Prefill: 18.4s', '#f43f5e');
      addLabel([monX + 0.05, 1.05, 0.45], 'DRAM 命中: 0.43s', '#06b6d4');
      addLabel([monX + 1.0, 1.45, -0.4], '3FS 命中: 0.86s', '#c084fc');
    } else {
      // Compare Effective Goodput vs Checkpoint Stall Time
      const stallFrac = ioScenario === 'sync_ckpt' ? 0.38 : 0.03; // visually amplified slightly for immediate reading, exact values in label
      const totalH = 5.4;
      const stallH = totalH * stallFrac;
      const activeH = totalH - stallH;

      const activeBar = makeBox(1.25, activeH, 1.15, 0x10b981, { emissive: 0x059669, emissiveIntensity: 0.42, wireframeEdge: true, edgeColor: 0x6ee7b7 });
      activeBar.position.set(0, 0.1 + activeH * 0.5, 0);
      monGrp.add(activeBar);
      registerPickable(activeBar, 'io_timeline');

      const stallBar = makeBox(1.25, stallH, 1.15, 0xf43f5e, { emissive: 0xe11d48, emissiveIntensity: 0.65, wireframeEdge: true, edgeColor: 0xfda4af });
      stallBar.position.set(0, 0.1 + activeH + stallH * 0.5, 0);
      monGrp.add(stallBar);
      registerPickable(stallBar, 'io_timeline');

      addLabel([monX, 6.05, 0], ioScenario === 'sync_ckpt'
        ? `同步停顿 200s · Goodput 掉至 90.0%`
        : `异步快照 1.8s · Goodput 99.9%`,
        ioScenario === 'sync_ckpt' ? '#f43f5e' : '#10b981');
    }

    const tele = ioScenario === 'sync_ckpt'
      ? `SYNC CKPT · ${gpus.toLocaleString()} GPUs STALLED 200s · WASTED ${(gpus * 200 / 3600).toFixed(1)} GPU·HRS`
      : (ioScenario === 'async_ckpt'
        ? `ASYNC 2-STAGE CKPT · ${gpus.toLocaleString()} GPUs · STALL 1.8s · 3FS ${bw3fs}`
        : `KV TIERING (MOONCAKE/3FS) · 64K PREFIX 20 GiB · TTFT 18.4s → 0.43s (42×)`);
    ctx.setTelemetry(tele);
  },

  update(ctx, t) {
    const ms = ctx.modeState;
    for (const p of ms.explodeParts || []) {
      p.obj.position.copy(p.base).addScaledVector(p.delta, ctx.explode);
    }
    for (const st of ms.streams || []) {
      const u = (t * st.speed + st.offset) % 1;
      st.curve.getPoint(u, st.mesh.position);
      st.mesh.scale.setScalar(1.0 + 0.15 * Math.sin(t * 8 + st.offset * 10));
    }
    if (ms.hbmTiles && ms.hbmTiles.length) {
      const isStalled = ctx.params.ioScenario === 'sync_ckpt';
      ms.hbmTiles.forEach((tile, idx) => {
        tile.material.emissiveIntensity = isStalled
          ? 0.35 + 0.45 * Math.abs(Math.sin(t * 4.5))
          : 0.35 + 0.25 * Math.sin(t * 3 + idx * 0.6);
      });
    }
  },

  getInspector(params, selectedId) {
    const { ioScenario, clusterGpus } = params;
    const gpus = Number(clusterGpus);
    const nodes = gpus / 8;

    // Exact verified math for 8.0 TB (8,000 GB) frontier model checkpoint
    const ckptGB = 8000;
    const objBwGBs = 40; // traditional shared object/NAS aggregate write
    const syncStallS = ckptGB / objBwGBs; // 200.0 s
    const syncWastedGpuHrs = (gpus * syncStallS) / 3600;
    const syncGoodputPct = (1800 / (1800 + syncStallS)) * 100; // 90.0% (ckpt every 30 min)

    // Async 2-stage checkpoint: HBM -> Host DRAM snapshot (~1.8s) -> 3FS flush
    const shardPerNodeGB = ckptGB / nodes;
    const asyncStallS = gpus >= 8192 ? 1.8 : 1.5;
    const bw3fsGBs = gpus >= 8192 ? 6600 : 2000; // DeepSeek 3FS peak 6.6 TB/s
    const flush3fsS = ckptGB / bw3fsGBs;
    const asyncWastedGpuHrs = (gpus * asyncStallS) / 3600;
    const asyncGoodputPct = (1800 / (1800 + asyncStallS)) * 100; // 99.90%

    // KV Cache Tiering math: 70B GQA (80L, 8 KV heads, 128 dim, BF16 = 320 KiB/tok -> 64K = 20.0 GiB)
    const kvBytesPerTok = 80 * 2 * 8 * 128 * 2; // 327,680 B = 320 KiB
    const kv64kGiB = (65536 * kvBytesPerTok) / (1024 ** 3); // 20.0 GiB exact!
    const prefillRecompS = 18.4; // 2 * 70e9 * 65536 / 500e12 = 18.35 s
    const dramLoadS = (kv64kGiB * 1.07374) / 50; // ~0.43 s at 50 GB/s PCIe Gen5
    const fs3LoadS = (kv64kGiB * 1.07374) / 25;  // ~0.86 s at 25 GB/s RDMA NIC

    const focusMap = {
      tier_hbm: '聚焦【Tier 0 GPU HBM】：最高带宽 (3.35–8 TB/s) 但最昂贵，绝不能用来死等慢速磁盘或囤积冷 KV 前缀。',
      tier_dram: '聚焦【Tier 1 Host DRAM】：异步 Checkpoint 的“减震海绵”（~2秒接住全量显存快照）与推理温 KV 缓存池。',
      tier_nvme_3fs: '聚焦【Tier 2 3FS 分布式闪存】：基于 RDMA + 本地 NVMe 聚合成 TB/s 级高速并行文件系统，彻底消灭 I/O 瓶颈。',
      tier_object: '聚焦【Tier 3 对象存储】：容量近乎无限但写入带宽受限 (~40 GB/s)，只适合后台异步冷归档。',
      io_timeline: '聚焦【右侧 3D 性能对比塔】：直观对比同步停顿损耗、异步 99.9% Goodput 以及 KV 卸载 42× TTFT 加速。'
    };

    if (ioScenario === 'sync_ckpt') {
      return {
        badges: ['SYNC CHECKPOINT · 算力空转', `${gpus.toLocaleString()} GPUs`, '8.0 TB STATE'],
        title: '同步 Checkpoint：万卡集群集体冻结灾难',
        subtitle: selectedId && focusMap[selectedId] ? focusMap[selectedId] : '训练线程直接阻塞等待 8 TB 权重+优化器状态落盘，每 30 分钟白烧数百 GPU·小时。',
        eli5: `同步保存就像“让 ${gpus.toLocaleString()} 名顶级科学家全部放下手里的实验，集体站着干等一台 40 GB/s 的老式打印机把 8 TB 笔记打完”。每次存盘白白冻结 200 秒（3.3 分钟），单次就烧掉 ${syncWastedGpuHrs.toFixed(1)} GPU·小时！`,
        kpis: [
          { k: '单次训练冻结时长', v: `${syncStallS.toFixed(0)} 秒 (3.3 min)`, s: '8,000 GB ÷ 40 GB/s 慢盘', color: '#f43f5e' },
          { k: '单次白烧 GPU·小时', v: `${syncWastedGpuHrs.toFixed(1)} GPU·h`, s: `${gpus.toLocaleString()} 卡 × 200s 空转`, color: '#f59e0b' },
          { k: '集群有效 Goodput', v: `${syncGoodputPct.toFixed(1)}%`, s: '每 30 分钟存盘损耗 10.0%' },
          { k: 'Checkpoint 体积', v: '8.0 TB', s: '500B–671B 模型+AdamW 状态' }
        ],
        formula:
          `同步落盘停顿: <code>T_stall = 8,000 GB ÷ 40 GB/s = ${syncStallS.toFixed(0)} s</code>\n` +
          `单次空转算力浪费 = <code>${gpus.toLocaleString()} GPUs × 200 s ÷ 3600 = ${syncWastedGpuHrs.toFixed(1)} GPU·hrs</code>\n` +
          `每 30 min (1,800s) 存盘 Goodput = <code>1800 / (1800 + 200) = ${syncGoodputPct.toFixed(1)}%</code>`,
        deepPoints: [
          '<strong>为什么万卡集群必须高频存盘？</strong>8,192 卡集群的平均故障间隔 (MTBF) 往往以小时计。如果 4 小时才存一次盘，一次硬件宕机就会损失几小时万卡训练进度；但高频同步存盘又会让 I/O 停顿吞噬 10%+ 算力，陷入两难。',
          '<strong>热点风暴 (Incast)：</strong>千台计算节点在同一毫秒向共享对象存储发起并发写入，极易打爆存储网关与以太网交换机微突发缓存。'
        ]
      };
    }

    if (ioScenario === 'async_ckpt') {
      return {
        badges: ['ASYNC 2-STAGE CKPT', `3FS ${(bw3fsGBs / 1000).toFixed(1)} TB/s`, 'GOODPUT 99.9%'],
        title: '两阶段异步 Checkpoint + 3FS 分布式闪存',
        subtitle: selectedId && focusMap[selectedId] ? focusMap[selectedId] : 'Stage 1 两秒内拷贝至 Host DRAM 即刻恢复训练；Stage 2 后台 RDMA 异步刷入 3FS。',
        eli5: `把存盘拆成两步：第一步让每台服务器把显存里的参数分片以 ~320 GB/s 的 PCIe 速度“咔嚓拍一张快照”甩到本机内存（仅停顿 ${asyncStallS.toFixed(1)} 秒），GPU 立刻恢复满血训练！第二步由后台 CPU + RDMA 线程默默刷进 ${(bw3fsGBs / 1000).toFixed(1)} TB/s 的 3FS 分布式闪存，全程零干扰！`,
        kpis: [
          { k: 'GPU 冻结时长', v: `~${asyncStallS.toFixed(1)} 秒`, s: `相比同步 200s 缩短 ${(syncStallS / asyncStallS).toFixed(0)}×`, color: '#10b981' },
          { k: '3FS 后台落盘耗时', v: `${flush3fsS.toFixed(1)} 秒 (非阻塞)`, s: `聚合写入 ${(bw3fsGBs / 1000).toFixed(1)} TB/s RDMA`, color: '#a855f7' },
          { k: '集群有效 Goodput', v: `${asyncGoodputPct.toFixed(2)}%`, s: `停顿损耗仅 ${(100 - asyncGoodputPct).toFixed(2)}%`, color: '#06b6d4' },
          { k: '单次停顿开销', v: `${asyncWastedGpuHrs.toFixed(1)} GPU·h`, s: `节省 ${(syncWastedGpuHrs - asyncWastedGpuHrs).toFixed(1)} GPU·h/次` }
        ],
        formula:
          `Stage 1 (阻塞快照): 单节点分片 ${shardPerNodeGB.toFixed(1)} GB (${ckptGB.toLocaleString()} GB ÷ ${nodes} 节点) ÷ 320 GB/s (8×PCIe5) + 同步开销 ≈ <code>${asyncStallS.toFixed(1)} s</code>\n` +
          `Stage 2 (后台异步): <code>8,000 GB ÷ ${bw3fsGBs.toLocaleString()} GB/s (3FS) = ${flush3fsS.toFixed(2)} s</code> (与训练 100% 重叠)\n` +
          `Goodput 跃升 = <code>1800 / (1800 + ${asyncStallS.toFixed(1)}) = ${asyncGoodputPct.toFixed(2)}%</code> (节点数=${nodes})`,
        deepPoints: [
          '<strong>DeepSeek 3FS (Fire-Flyer File System) 架构精髓：</strong>放弃传统 POSIX 复杂锁与目录树缓存，全面拥抱 <strong>Direct I/O + RDMA (io_uring + USRBIO)</strong>，把数百台存储服务器的数千块本地 NVMe SSD 聚合为 <strong>6.6 TiB/s</strong> 级并行高速吞吐池。',
          '<strong>写时复制与固定内存 (Pinned Memory)：</strong>Stage 1 必须使用锁页主机内存（Pinned Host DRAM）才能跑满 PCIe Gen5 DMA 带宽，并在后台 flush 完成前保护缓冲区不被下一次快照覆写。',
          '<strong>高频轻量级容错：</strong>当单次停顿压到 <2 秒后，万卡集群可以放心每 10–15 分钟做一次内存/闪存 Checkpoint，将单次故障回滚损失压到极致。'
        ]
      };
    }

    // kv_tiering (Mooncake / LMCache)
    return {
      badges: ['MOONCAKE / LMCACHE', 'KV PREFIX OFFLOAD', 'TTFT 42× FASTER'],
      title: '多级 KV Cache 卸载与前缀复用 (HBM → DRAM → 3FS)',
      subtitle: selectedId && focusMap[selectedId] ? focusMap[selectedId] : '用“以存代算”打破 Agent / 多轮长上下文 Prefill 算力墙，直接从 DRAM/3FS 拉取现成 KV 块。',
      eli5: `当 Agent 或多轮对话反复提交同一份 64K 字的 System Prompt / 代码库时，每次让 GPU 重新算一遍 Prefill 要花 18.4 秒！通过 Mooncake / LMCache 把算过的 20 GiB KV Cache 卸载到主机内存和 3FS 闪存池，下次请求直接用 0.43–0.86 秒拉回 HBM，跳过全部 Prefill 计算，TTFT 暴降 21–42 倍！`,
      kpis: [
        { k: '64K 前缀 KV 体积', v: `${kv64kGiB.toFixed(1)} GiB`, s: '70B GQA · 320 KiB/token', color: '#06b6d4' },
        { k: 'GPU 重算 Prefill', v: `${prefillRecompS.toFixed(1)} s`, s: '消耗 9.18 PFLOPs 算力', color: '#f43f5e' },
        { k: 'Host DRAM 命中加载', v: `${dramLoadS.toFixed(2)} s`, s: '50 GB/s PCIe5 (42× 加速)', color: '#10b981' },
        { k: '3FS RDMA 命中加载', v: `${fs3LoadS.toFixed(2)} s`, s: '25 GB/s NIC (21× 加速)', color: '#a855f7' }
      ],
      formula:
        `70B GQA 单 Token KV = <code>80层 × 2(K,V) × 8头 × 128维 × 2B(BF16) = 327,680 B = 320 KiB</code>\n` +
        `64K (65,536) 前缀 KV = <code>65,536 × 320 KiB = ${kv64kGiB.toFixed(1)} GiB (21.47 GB)</code>\n` +
        `重算 Prefill ≈ <code>2×70B×65,536 ÷ 500 TFLOPS = ${prefillRecompS.toFixed(1)} s</code> vs DRAM 加载 <code>${dramLoadS.toFixed(2)} s</code> (42×)`,
      deepPoints: [
        '<strong>KVCache-Centric 推理架构（Mooncake）：</strong>将整个集群所有闲置的 CPU DRAM、本地 SSD 与 3FS 闪存通过 RDMA 虚拟化为全局分布式 KV 池，调度器优先把请求路由到“已经缓存了该前缀”的节点（Prefix-Aware Routing）。',
        '<strong>为什么存储带宽也能跑赢 GPU 算力？</strong>长上下文 Prefill 的计算量随序列长度呈 O(N)（线性层）与 O(N²)（Attention）增长，而 KV Cache 体积只呈 O(N) 增长！序列越长、模型越大，“以存代算”从 DRAM/3FS 读 KV 比 GPU 重算的性价比优势越惊人。',
        '<strong>分层淘汰策略：</strong>系统按前缀访问热度自动分层——高频系统提示词驻留 Tier 0 HBM；活跃多轮对话放 Tier 1 Host DRAM；长尾 RAG 文档与跨日会话沉淀到 Tier 2 3FS NVMe 池，实现近乎无限的上下文记忆。'
      ]
    };
  }
};

// ============================================================================
// Mount AI Infra Lab 05
// ============================================================================
createInfraLab({
  labId: 'networking',
  accent: '#06b6d4',
  kicker: 'AI INFRA 3D LAB 05 · NETWORKING & STORAGE I/O',
  title: '万卡集群网络、互联拓扑与存储 I/O',
  initialParams: {
    interconnect: 'copper',
    distanceM: 2,
    topoStyle: 'rail_optimized',
    switchRadix: 64,
    netStack: 'gpudirect_rdma',
    routing: 'adaptive_spray',
    ioScenario: 'async_ckpt',
    clusterGpus: 8192
  },
  modes: [
    modeCopperOptical,
    modeRailFatTree,
    modeRdmaRouting,
    modeStorageKvIo
  ]
});
