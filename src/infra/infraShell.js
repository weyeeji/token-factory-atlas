import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const INFRA_LABS = [
  { id: 'datacenter', name: '🏢 虚拟机房与异构集群 3D (8 场景)', sub: '全景机房 · 四网隔离 · Rail/Clos · RoCE/IB · 2N · BMC · DCIM · 异构混部', file: '../datacenter/index.html', color: '#00f5d4' },
  { id: 'sw_datapaths', name: '🔌 服务器全数据路径与环境变量 3D', sub: '6 大硬件通路实时改道 · NCCL/CUDA/UCX/GDS/HCCL/CANN 一键配方', file: '../software/server-datapaths.html', color: '#00f5d4' },
  { id: 'sw_hub', name: '⚙️ 软件全栈 3D 殿堂总图谱', sub: 'CUDA/CANN → Dynamo/Mooncake/LMCache → 运营平台', file: '../software/index.html', color: '#38bdf8' },
  { id: 'sw_lowlevel', name: 'SW 01 · CUDA vs CANN 底层算子与通信', sub: 'Blackwell TMEM/UMMA · 达芬奇 MTE/Cube · NCCL/HCCL · FlashMLA', file: '../software/low-level-stack.html', color: '#76b900' },
  { id: 'sw_os', name: 'SW 02 · Dynamo · Mooncake · LMCache', sub: 'NIXL/KVBM · Conductor/Transfer · CacheGen/Blend · vLLM/SGLang/MindIE', file: '../software/token-factory-os.html', color: '#38bdf8' },
  { id: 'sw_ops', name: 'SW 03 · Token 工厂运营级平台', sub: 'AI Gateway · SLO 弹性 · DCGM/OTel 可观测 · 计费毛利 · 昼夜潮汐混部', file: '../software/factory-ops.html', color: '#a855f7' },
  { id: 'hub', name: '📚 AI Infra 3D 原理学院地图', sub: '6 大核心原理实验室 · 24 项技术', file: 'index.html', color: '#60a5fa' },
  { id: 'parallelism', name: '01 · 分布式并行与集合通信', sub: 'DP/ZeRO · TP/SP · PP/DualPipe · EP/CP · Ring/Tree', file: 'parallelism.html', color: '#6366f1' },
  { id: 'inference', name: '02 · 大模型推理引擎内核', sub: 'Prefill/Decode · PagedAttention · Radix · PD分离', file: 'inference-engine.html', color: '#10b981' },
  { id: 'kernels', name: '03 · GPU 算子、显存与量化', sub: 'HBM→SRAM金字塔 · FlashAttention · FP8/NVFP4 · Fusion', file: 'kernels-memory.html', color: '#76b900' },
  { id: 'specmoe', name: '04 · 投机解码、MoE与稀疏KV', sub: 'MTP/EAGLE无损验收 · All-to-All重叠 · MLA/SSM/QSA', file: 'speculative-moe.html', color: '#f59e0b' },
  { id: 'networking', name: '05 · 万卡集群网络与存储', sub: '铜缆vs光互连 · Rail-Opt · GPUDirect RDMA · 3FS/KV卸载', file: 'networking-fabric.html', color: '#06b6d4' },
  { id: 'energy', name: '06 · 吉瓦级算电协同与容错', sub: '800V DC · 液冷DLC · 万卡故障自愈ETTR · Token经济学', file: 'cluster-ops-energy.html', color: '#f43f5e' }
];

/**
 * Reusable Three.js WebGL2 PBR Interactive Lab Engine for all 6 AI Infra 3D Labs.
 *
 * config:
 *   labId: string (matches INFRA_LABS id)
 *   accent: string (hex)
 *   kicker: string
 *   title: string
 *   modes: [{ id, label, camera: [x,y,z], target: [x,y,z], build(ctx), update(ctx, t, dt), getInspector(params, selectedId), controls?: [...], nodes?: [...] }]
 *   initialParams: object
 */
export function createInfraLab(config) {
  if (config.accent) {
    document.documentElement.style.setProperty('--accent', config.accent);
    document.documentElement.style.setProperty('--accent-soft', `${config.accent}24`);
  }

  // Restore theme
  const savedTheme = localStorage.getItem('tf_theme') || 'dark';
  document.body.dataset.theme = savedTheme;

  const root = document.getElementById('infra-app');
  const curLab = INFRA_LABS.find((l) => l.id === config.labId) || INFRA_LABS[0];
  const infraBase = config.infraBase ?? './';
  const resolveLabHref = (l) => (l.file.startsWith('../') ? l.file : `${infraBase}${l.file}`);
  const isInsideInfra = infraBase === './';
  const secondNavPill = isInsideInfra
    ? '<a class="il-nav-pill" href="../software/index.html">⚙️ 软件栈</a>'
    : `<a class="il-nav-pill" href="${infraBase}index.html">📚 Infra 地图</a>`;

  root.innerHTML = `
    <header class="il-topbar">
      <div class="il-top-left">
        <a class="il-nav-pill" href="../index.html">⚡ 首页</a>
        ${secondNavPill}
        <div class="il-lab-dropdown" id="il-lab-dropdown">
          <button class="il-lab-drop-btn" type="button">
            <span class="il-lab-dot" style="background:${curLab.color}"></span>
            <span>切换全栈 3D 实验室 ▾</span>
          </button>
          <div class="il-lab-menu" style="max-height:76vh;overflow-y:auto;">
            ${INFRA_LABS.map((l) => `
              <a href="${resolveLabHref(l)}" class="${l.id === config.labId ? 'active' : ''}">
                <span class="il-lab-dot" style="background:${l.color}"></span>
                <div>
                  <div class="il-lab-mname">${l.name}</div>
                  <div class="il-lab-msub">${l.sub}</div>
                </div>
              </a>`).join('')}
            <div style="border-top:1px solid var(--line);margin:6px 0;"></div>
            <a href="../hardware/index.html"><span class="il-lab-dot" style="background:#76b900"></span><div><div class="il-lab-mname">🏛️ 10 大 AI 硬件 3D 博物馆</div><div class="il-lab-msub">Vera Rubin · Helios · TPU · Atlas 950</div></div></a>
            <a href="../models/index.html"><span class="il-lab-dot" style="background:#a855f7"></span><div><div class="il-lab-mname">🧠 22 款模型 3D 架构图谱</div><div class="il-lab-msub">Nemotron 3 · Qwen 2.5→4 · GLM · Kimi · DS</div></div></a>
            <a href="../simulator/index.html"><span class="il-lab-dot" style="background:#f59e0b"></span><div><div class="il-lab-mname">⚖ 软硬件协同 Roofline 模拟器</div><div class="il-lab-msub">Model × Hardware 实时部署算力建模</div></div></a>
          </div>
        </div>
        <div class="il-brand">
          <div class="il-brand-kicker">${config.kicker}</div>
          <div class="il-brand-title">${config.title}</div>
        </div>
      </div>

      <nav class="il-mode-tabs" id="il-mode-tabs">
        ${config.modes.map((m, i) => `<button class="il-tab${i === 0 ? ' active' : ''}" data-mid="${m.id}">${m.label}</button>`).join('')}
      </nav>

      <div class="il-top-right">
        <button class="il-icon-btn" id="il-theme-btn" title="切换深浅蓝图主题">🌗 主题</button>
      </div>
    </header>

    <main class="il-stage">
      <aside class="il-left-panel" id="il-left-panel"></aside>
      <section class="il-canvas-wrap" id="il-canvas-wrap">
        <div class="il-canvas-banner">
          <div class="il-live-pill"><span class="il-pulse-dot"></span><span id="il-telemetry-text">LIVE 3D SIMULATION</span></div>
          <div class="il-live-pill" style="color:var(--muted);">左键旋转 · 滚轮缩放 · 点击 3D 模块查看剖析</div>
        </div>
        <div class="il-labels-layer" id="il-labels-layer"></div>
        <div class="il-hud-bar">
          <button class="il-hud-btn active" id="il-play-btn">⏸ 暂停动画</button>
          <button class="il-hud-btn" id="il-reset-cam">🎯 重置视角</button>
          <button class="il-hud-btn active" id="il-labels-toggle">🏷️ 3D 标注</button>
          <label class="il-hud-slider">展开 <input type="range" id="il-explode" min="0" max="1" step="0.01" value="0" /></label>
          <label class="il-hud-slider">速度 <input type="range" id="il-speed" min="0.2" max="2.5" step="0.1" value="1" /></label>
        </div>
      </section>
      <aside class="il-right-panel" id="il-right-panel"></aside>
    </main>
  `;

  // Dropdown click support on touch/mobile + click-outside & Escape dismiss
  const dd = document.getElementById('il-lab-dropdown');
  dd.querySelector('.il-lab-drop-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    dd.classList.toggle('open');
  });
  document.addEventListener('click', (e) => {
    if (dd.classList.contains('open') && !dd.contains(e.target)) {
      dd.classList.remove('open');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dd.classList.contains('open')) {
      dd.classList.remove('open');
    }
  });

  // Three.js Setup
  const canvasWrap = document.getElementById('il-canvas-wrap');
  const labelsLayer = document.getElementById('il-labels-layer');
  const telemetryEl = document.getElementById('il-telemetry-text');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  canvasWrap.insertBefore(renderer.domElement, canvasWrap.firstChild);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  camera.position.set(10, 7, 13);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxDistance = 60;
  controls.minDistance = 2.5;

  // Lighting + Blueprint Grid
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.75);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(12, 18, 14);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
  rimLight.position.set(-14, 8, -10);
  scene.add(rimLight);

  let gridHelper = new THREE.GridHelper(32, 32, 0x1e3a5f, 0x0f1e36);
  gridHelper.position.y = -0.02;
  scene.add(gridHelper);

  function syncThemeColors() {
    const isLight = document.body.dataset.theme === 'light';
    scene.remove(gridHelper);
    gridHelper.dispose();
    gridHelper = new THREE.GridHelper(32, 32, isLight ? 0x94a3b8 : 0x1e3a5f, isLight ? 0xcbd5e1 : 0x0f1e36);
    gridHelper.position.y = -0.02;
    scene.add(gridHelper);
  }
  syncThemeColors();

  document.getElementById('il-theme-btn').addEventListener('click', () => {
    const next = document.body.dataset.theme === 'light' ? 'dark' : 'light';
    document.body.dataset.theme = next;
    localStorage.setItem('tf_theme', next);
    syncThemeColors();
  });

  // State
  const state = {
    modeIdx: 0,
    params: { ...(config.initialParams || {}) },
    selectedNodeId: null,
    playing: true,
    showLabels: true,
    explode: 0,
    speed: 1.0,
    simTime: 0,
    rootGroup: new THREE.Group(),
    labels: [],
    pickables: [],
    modeState: {}
  };
  scene.add(state.rootGroup);

  // Utility helpers passed into mode builders
  function clearGroup(grp) {
    const disposedGeos = new Set();
    const disposedMats = new Set();
    grp.traverse((child) => {
      if (child.geometry && !disposedGeos.has(child.geometry)) {
        disposedGeos.add(child.geometry);
        child.geometry.dispose();
      }
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of mats) {
          if (!mat || disposedMats.has(mat) || mat.userData?.sharedMat) continue;
          disposedMats.add(mat);
          if (mat.userData?.disposeTextures) {
            if (mat.map) mat.map.dispose();
            if (mat.emissiveMap && mat.emissiveMap !== mat.map) mat.emissiveMap.dispose();
          }
          mat.dispose();
        }
      }
    });
    while (grp.children.length) {
      const c = grp.children[0];
      grp.remove(c);
    }
  }

  function addLabel(pos, text, color = '#38bdf8') {
    const el = document.createElement('div');
    el.className = 'il-3d-label';
    el.style.setProperty('--lbl-color', color);
    el.textContent = text;
    labelsLayer.appendChild(el);
    const entry = { pos: pos.clone ? pos.clone() : new THREE.Vector3(...pos), el, text };
    state.labels.push(entry);
    return entry;
  }

  function registerPickable(obj, nodeId) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.pickNodeId = nodeId;
        state.pickables.push(child);
      }
    });
  }

  function makeBox(w, h, d, color, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.32,
      metalness: opts.metalness ?? 0.35,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0.25,
      transparent: opts.opacity !== undefined && opts.opacity < 1,
      opacity: opts.opacity ?? 1
    });
    const mesh = new THREE.Mesh(geo, mat);
    if (opts.wireframeEdge) {
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: opts.edgeColor ?? color, transparent: true, opacity: 0.6 })
      );
      mesh.add(edges);
    }
    return mesh;
  }

  function makeTube(points, radius, color, opacity = 0.72) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))));
    const geo = new THREE.TubeGeometry(curve, 24, radius, 8, false);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.2,
      transparent: opacity < 1,
      opacity
    });
    const mesh = new THREE.Mesh(geo, mat);
    return { mesh, curve };
  }

  function makePulsePacket(radius, color) {
    const geo = new THREE.SphereGeometry(radius, 12, 12);
    const mat = new THREE.MeshBasicMaterial({ color });
    return new THREE.Mesh(geo, mat);
  }

  const ctx = {
    THREE,
    scene,
    rootGroup: state.rootGroup,
    params: state.params,
    get explode() { return state.explode; },
    get modeState() { return state.modeState; },
    setTelemetry(text) { telemetryEl.textContent = text; },
    addLabel,
    registerPickable,
    makeBox,
    makeTube,
    makePulsePacket
  };

  // Smooth camera glide
  let camGoal = null;
  let targetGoal = null;
  function moveCamera(pos, tgt) {
    camGoal = new THREE.Vector3(...pos);
    targetGoal = new THREE.Vector3(...tgt);
  }

  function renderLeftPanel() {
    const mode = config.modes[state.modeIdx];
    const left = document.getElementById('il-left-panel');
    const ctrls = mode.controls || [];
    const nodes = mode.nodes || [];

    left.innerHTML = `
      ${ctrls.length ? `
        <div class="il-sec">
          <div class="il-sec-title"><span>🎛️ 交互实验参数</span><span>REALTIME</span></div>
          ${ctrls.map((c) => {
            if (c.type === 'range') {
              const v = state.params[c.key];
              return `
                <div class="il-ctrl-group">
                  <div class="il-ctrl-head">
                    <span>${c.label}</span>
                    <span class="il-ctrl-val" id="val-${c.key}">${c.format ? c.format(v) : v}</span>
                  </div>
                  <input type="range" data-ckey="${c.key}" min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${v}" />
                </div>`;
            }
            if (c.type === 'select') {
              const v = state.params[c.key];
              return `
                <div class="il-ctrl-group">
                  <div class="il-ctrl-head"><span>${c.label}</span></div>
                  <div class="il-seg-row">
                    ${c.options.map((opt) => `
                      <button type="button" class="il-seg-btn${String(opt.value) === String(v) ? ' active' : ''}" data-skey="${c.key}" data-sval="${opt.value}">${opt.label}</button>
                    `).join('')}
                  </div>
                </div>`;
            }
            return '';
          }).join('')}
        </div>` : ''}

      <div class="il-sec">
        <div class="il-sec-title"><span>🧩 3D 核心模块导览</span><span>${nodes.length} ITEMS</span></div>
        ${nodes.map((n) => `
          <button type="button" class="il-node-btn${state.selectedNodeId === n.id ? ' active' : ''}" data-nid="${n.id}">
            <span class="il-node-dot" style="background:${n.color || config.accent}"></span>
            <div>
              <div class="il-node-name">${n.name}</div>
              <div class="il-node-sub">${n.short}</div>
            </div>
          </button>`).join('')}
      </div>
    `;

    left.querySelectorAll('input[data-ckey]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const key = inp.dataset.ckey;
        const val = Number(inp.value);
        state.params[key] = val;
        const def = ctrls.find((x) => x.key === key);
        const valEl = document.getElementById(`val-${key}`);
        if (valEl) valEl.textContent = def && def.format ? def.format(val) : val;
        rebuildScene(false);
      });
    });

    left.querySelectorAll('button[data-skey]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.skey;
        const raw = btn.dataset.sval;
        const def = ctrls.find((x) => x.key === key);
        const opt = def?.options.find((o) => String(o.value) === raw);
        state.params[key] = opt ? opt.value : raw;
        renderLeftPanel();
        rebuildScene(false);
      });
    });

    left.querySelectorAll('button[data-nid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedNodeId = btn.dataset.nid;
        const node = nodes.find((n) => n.id === state.selectedNodeId);
        if (node && node.camera) moveCamera(node.camera, node.target || [0, 1.5, 0]);
        renderLeftPanel();
        renderRightPanel();
      });
    });
  }

  function renderRightPanel() {
    const mode = config.modes[state.modeIdx];
    const info = mode.getInspector(state.params, state.selectedNodeId);
    const right = document.getElementById('il-right-panel');

    right.innerHTML = `
      <div class="il-sec">
        <div class="il-badge-row">
          ${(info.badges || []).map((b) => `<span class="il-pill">${b}</span>`).join('')}
        </div>
        <h2 class="il-h2">${info.title}</h2>
        <div class="il-subtitle">${info.subtitle || ''}</div>

        <div class="il-eli5-card">
          <div class="il-eli5-head">💡 一句秒懂 · 核心直觉</div>
          <div class="il-eli5-body">${info.eli5}</div>
        </div>

        ${info.kpis && info.kpis.length ? `
          <div class="il-kpi-grid">
            ${info.kpis.map((k) => `
              <div class="il-kpi">
                <div class="il-kpi-k">${k.k}</div>
                <div class="il-kpi-v" ${k.color ? `style="color:${k.color}"` : ''}>${k.v}</div>
                ${k.s ? `<div class="il-kpi-s">${k.s}</div>` : ''}
              </div>`).join('')}
          </div>` : ''}
      </div>

      ${info.formula ? `
        <div class="il-sec">
          <div class="il-sec-title"><span>📐 精确公式与实时推导</span><span>VERIFIED</span></div>
          <div class="il-formula-box">${info.formula}</div>
        </div>` : ''}

      ${info.deepPoints && info.deepPoints.length ? `
        <div class="il-sec">
          <div class="il-deep-card">
            <h4>🔬 架构师深潜 · 工程真相与避坑</h4>
            <ul>${info.deepPoints.map((p) => `<li>${p}</li>`).join('')}</ul>
          </div>
        </div>` : ''}
    `;
  }

  function rebuildScene(resetCamera = true) {
    const mode = config.modes[state.modeIdx];
    clearGroup(state.rootGroup);
    labelsLayer.innerHTML = '';
    state.labels = [];
    state.pickables = [];
    state.modeState = {};

    mode.build(ctx);
    if (resetCamera && mode.camera) {
      moveCamera(mode.camera, mode.target || [0, 1.5, 0]);
    }
    renderRightPanel();
  }

  function switchMode(idx) {
    state.modeIdx = idx;
    const mode = config.modes[idx];
    state.selectedNodeId = mode.nodes && mode.nodes.length ? mode.nodes[0].id : null;
    document.querySelectorAll('#il-mode-tabs .il-tab').forEach((t, i) => t.classList.toggle('active', i === idx));
    renderLeftPanel();
    rebuildScene(true);
  }

  document.querySelectorAll('#il-mode-tabs .il-tab').forEach((btn, idx) => {
    btn.addEventListener('click', () => switchMode(idx));
  });

  // HUD controls
  const playBtn = document.getElementById('il-play-btn');
  playBtn.addEventListener('click', () => {
    state.playing = !state.playing;
    playBtn.classList.toggle('active', state.playing);
    playBtn.textContent = state.playing ? '⏸ 暂停动画' : '▶ 继续动画';
  });

  document.getElementById('il-reset-cam').addEventListener('click', () => {
    const mode = config.modes[state.modeIdx];
    if (mode.camera) moveCamera(mode.camera, mode.target || [0, 1.5, 0]);
  });

  const lblBtn = document.getElementById('il-labels-toggle');
  lblBtn.addEventListener('click', () => {
    state.showLabels = !state.showLabels;
    lblBtn.classList.toggle('active', state.showLabels);
    labelsLayer.style.display = state.showLabels ? 'block' : 'none';
  });

  document.getElementById('il-explode').addEventListener('input', (e) => {
    state.explode = Number(e.target.value);
  });
  document.getElementById('il-speed').addEventListener('input', (e) => {
    state.speed = Number(e.target.value);
  });

  // Raycast click to pick 3D components
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };
  renderer.domElement.addEventListener('pointerdown', (e) => { downPos = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(state.pickables, false);
    if (hits.length) {
      const nid = hits[0].object.userData.pickNodeId;
      if (nid && nid !== state.selectedNodeId) {
        state.selectedNodeId = nid;
        renderLeftPanel();
        renderRightPanel();
      }
    }
  });

  // Resize
  function handleResize() {
    const w = canvasWrap.clientWidth || 640;
    const h = canvasWrap.clientHeight || 480;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const ro = new ResizeObserver(handleResize);
  ro.observe(canvasWrap);
  handleResize();

  // Start first mode
  switchMode(0);

  // Render Loop
  let lastNow = performance.now();
  const projVec = new THREE.Vector3();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;

    if (state.playing) {
      state.simTime += dt * state.speed;
    }

    if (camGoal && targetGoal) {
      camera.position.lerp(camGoal, 0.09);
      controls.target.lerp(targetGoal, 0.09);
      if (camera.position.distanceTo(camGoal) < 0.05) {
        camGoal = null;
        targetGoal = null;
      }
    }

    controls.update();
    const mode = config.modes[state.modeIdx];
    if (mode && mode.update) {
      mode.update(ctx, state.simTime, state.playing ? dt * state.speed : 0);
    }

    renderer.render(scene, camera);

    // Project 3D labels
    if (state.showLabels && state.labels.length) {
      const w = canvasWrap.clientWidth;
      const h = canvasWrap.clientHeight;
      for (const lbl of state.labels) {
        projVec.copy(lbl.pos).project(camera);
        if (projVec.z > 1 || projVec.z < -1) {
          lbl.el.style.display = 'none';
        } else {
          lbl.el.style.display = 'block';
          lbl.el.style.left = `${(projVec.x * 0.5 + 0.5) * w}px`;
          lbl.el.style.top = `${(-projVec.y * 0.5 + 0.5) * h}px`;
        }
      }
    }
  }
  requestAnimationFrame(animate);
}
