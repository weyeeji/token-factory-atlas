import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  HARDWARE_CATALOG,
  MODEL_LABS,
  SIMULATOR_MODELS,
  simulateDeployment,
  formatNum
} from '../data/unifiedCatalog.js';

// ============================================================================
// 1. Theme Persistence (Obsidian Default + Clean Light Blueprint Toggle)
// ============================================================================
function initThemeToggle(onThemeChange) {
  const root = document.documentElement;
  const btn = document.getElementById('btn-theme');
  const meta = document.querySelector('meta[name="theme-color"]');

  const apply = (isLight) => {
    root.classList.toggle('light', isLight);
    if (btn) btn.textContent = isLight ? '☾ 深色蓝图' : '☀ 浅色蓝图';
    if (meta) meta.setAttribute('content', isLight ? '#f4f7fb' : '#060a12');
    if (onThemeChange) onThemeChange(isLight);
  };

  const saved = localStorage.getItem('tf_atlas_theme');
  apply(saved === 'light');

  btn?.addEventListener('click', () => {
    const nextLight = !root.classList.contains('light');
    localStorage.setItem('tf_atlas_theme', nextLight ? 'light' : 'dark');
    apply(nextLight);
  });
}

// ============================================================================
// 2. Interactive Three.js 3D Token Factory Core Hero (3 Instant Modes)
//    Mode 1: 800V Liquid-Cooled Dual-Rack Supernode (Vera Rubin / GB300)
//    Mode 2: 4x4x4 3D Torus Optical Lattice (Google TPU v7 Ironwood)
//    Mode 3: Trillion-Param Hybrid MoE Neural Column (Mamba-2 + LatentMoE)
// ============================================================================
const SCENE_META = {
  rack: {
    dot: '#76b900',
    title: 'Vera Rubin / GB300 NVL72 · 双机柜 800V 液冷超节点',
    specs: '72× GPU · 20.7 TB HBM4 · 260 TB/s NVLink 6 · 800V DC',
    camPos: [5.4, 3.3, 6.2],
    target: [0, 0.1, 0]
  },
  torus: {
    dot: '#38bdf8',
    title: 'Google TPU v7 Ironwood · 4×4×4 3D Torus 全光魔方',
    specs: '64 芯/柜 · 9,216 芯 OCS Pod · 42.52 EF FP8 100% 稠密',
    camPos: [5.2, 3.8, 5.8],
    target: [0, 0, 0]
  },
  moe: {
    dot: '#818cf8',
    title: '万亿 MoE 混合神经塔 · Mamba-2 / DeltaNet + LatentMoE',
    specs: 'O(1) 线性状态层 + 512E 潜空间路由 + Sparse MLA/DSA',
    camPos: [5.6, 2.8, 6.0],
    target: [0, 0.2, 0]
  }
};

function initHero3DStage() {
  const container = document.getElementById('hero-3d-canvas');
  if (!container) return { setTheme: () => {} };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, container.clientWidth / Math.max(container.clientHeight, 360), 0.1, 100);
  camera.position.set(...SCENE_META.rack.camPos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 430));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 4.0;
  controls.maxDistance = 12.5;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.85;

  // Lighting
  const ambient = new THREE.AmbientLight(0xdbeafe, 0.75);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
  keyLight.position.set(6, 9, 7);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
  rimLight.position.set(-7, 4, -5);
  scene.add(rimLight);

  const greenFill = new THREE.PointLight(0x76b900, 1.6, 16);
  greenFill.position.set(2.5, -1.2, 3.2);
  scene.add(greenFill);

  // Subtle architectural base grid
  const baseGrid = new THREE.GridHelper(12, 24, 0x38bdf8, 0x1e293b);
  baseGrid.position.y = -2.35;
  baseGrid.material.opacity = 0.32;
  baseGrid.material.transparent = true;
  scene.add(baseGrid);

  // ── Mode 1: 800V Liquid-Cooled Dual-Rack Supernode ────────────────────────
  const rackGroup = new THREE.Group();
  const rackParticles = [];
  {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.75, roughness: 0.32 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
    const computeMat = new THREE.MeshStandardMaterial({
      color: 0x16243a, metalness: 0.6, roughness: 0.35,
      emissive: 0x76b900, emissiveIntensity: 0.22
    });
    const switchMat = new THREE.MeshStandardMaterial({
      color: 0x2a2415, metalness: 0.7, roughness: 0.28,
      emissive: 0xf59e0b, emissiveIntensity: 0.38
    });
    const coldPipeMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9, metalness: 0.4, roughness: 0.2, emissive: 0x0284c7, emissiveIntensity: 0.45
    });
    const hotPipeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316, metalness: 0.4, roughness: 0.2, emissive: 0xea580c, emissiveIntensity: 0.45
    });
    const bus800vMat = new THREE.MeshStandardMaterial({
      color: 0x76b900, metalness: 0.5, roughness: 0.2, emissive: 0x76b900, emissiveIntensity: 0.7
    });

    [-1.42, 1.42].forEach((xOffset, rIdx) => {
      const rack = new THREE.Group();
      rack.position.x = xOffset;

      // Outer chassis wireframe-like structural pillars
      const pillarGeo = new THREE.BoxGeometry(0.11, 4.45, 0.11);
      [[-0.95, -0.85], [0.95, -0.85], [-0.95, 0.85], [0.95, 0.85]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(pillarGeo, trimMat);
        p.position.set(px, 0, pz);
        rack.add(p);
      });

      // Top & bottom cap plates
      const capGeo = new THREE.BoxGeometry(2.05, 0.12, 1.84);
      const topCap = new THREE.Mesh(capGeo, frameMat);
      topCap.position.y = 2.24;
      const botCap = new THREE.Mesh(capGeo, frameMat);
      botCap.position.y = -2.24;
      rack.add(topCap, botCap);

      // 18 Compute Trays + 9 Central NVLink 6 Switch Trays (stylized slots)
      const trayGeo = new THREE.BoxGeometry(1.76, 0.125, 1.56);
      const ledGeo = new THREE.BoxGeometry(1.58, 0.025, 0.04);
      for (let i = 0; i < 19; i++) {
        const y = -1.86 + i * 0.205;
        const isSwitch = i >= 7 && i <= 11;
        const tray = new THREE.Mesh(trayGeo, isSwitch ? switchMat : computeMat);
        tray.position.y = y;
        rack.add(tray);

        const led = new THREE.Mesh(
          ledGeo,
          new THREE.MeshBasicMaterial({ color: isSwitch ? 0xf59e0b : (rIdx === 0 ? 0x76b900 : 0x38bdf8) })
        );
        led.position.set(0, y, 0.79);
        rack.add(led);
      }

      // Red/Blue Liquid Cooling Manifolds along sides
      const pipeGeo = new THREE.CylinderGeometry(0.055, 0.055, 4.25, 12);
      const coldPipe = new THREE.Mesh(pipeGeo, coldPipeMat);
      coldPipe.position.set(-1.08, 0, 0.42);
      const hotPipe = new THREE.Mesh(pipeGeo, hotPipeMat);
      hotPipe.position.set(-1.08, 0, -0.42);
      rack.add(coldPipe, hotPipe);

      // 800V DC Vertical Busbar on rear
      const busbar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.2, 0.08), bus800vMat);
      busbar.position.set(0, 0, -0.92);
      rack.add(busbar);

      rackGroup.add(rack);
    });

    // Inter-Rack Optical & NVLink 6 High-Speed Bridges + Animated Token Pulses
    const bridgeGeo = new THREE.CylinderGeometry(0.028, 0.028, 1.15, 8);
    bridgeGeo.rotateZ(Math.PI / 2);
    const bridgeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.5, transparent: true, opacity: 0.55
    });
    const pulseGeo = new THREE.SphereGeometry(0.068, 10, 10);

    for (let b = 0; b < 7; b++) {
      const y = -1.35 + b * 0.45;
      const z = (b % 2 === 0 ? 0.35 : -0.35);
      const link = new THREE.Mesh(bridgeGeo, bridgeMat);
      link.position.set(0, y, z);
      rackGroup.add(link);

      const pulse = new THREE.Mesh(
        pulseGeo,
        new THREE.MeshBasicMaterial({ color: b % 2 === 0 ? 0x76b900 : 0x38bdf8 })
      );
      pulse.position.set(0, y, z);
      rackGroup.add(pulse);
      rackParticles.push({ mesh: pulse, y, z, phase: b * 0.9, dir: b % 2 === 0 ? 1 : -1 });
    }
  }
  scene.add(rackGroup);

  // ── Mode 2: 4x4x4 3D Torus Optical Lattice (TPU v7 Ironwood) ──────────────
  const torusGroup = new THREE.Group();
  const torusPulses = [];
  {
    const n = 4;
    const spacing = 1.08;
    const offset = ((n - 1) * spacing) / 2;
    const nodeGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.38 });
    const wrapMat = new THREE.LineBasicMaterial({ color: 0x76b900, transparent: true, opacity: 0.25 });

    const edgePts = [];
    for (let x = 0; x < n; x++) {
      for (let y = 0; y < n; y++) {
        for (let z = 0; z < n; z++) {
          const px = x * spacing - offset;
          const py = y * spacing - offset;
          const pz = z * spacing - offset;
          const isCorner = (x === 0 || x === n - 1) && (y === 0 || y === n - 1) && (z === 0 || z === n - 1);
          const mat = new THREE.MeshStandardMaterial({
            color: isCorner ? 0x38bdf8 : 0x1e3a5f,
            emissive: isCorner ? 0x38bdf8 : 0x0284c7,
            emissiveIntensity: isCorner ? 0.7 : 0.32,
            metalness: 0.65,
            roughness: 0.25
          });
          const chip = new THREE.Mesh(nodeGeo, mat);
          chip.position.set(px, py, pz);
          torusGroup.add(chip);

          if (x < n - 1) edgePts.push(px, py, pz, px + spacing, py, pz);
          if (y < n - 1) edgePts.push(px, py, pz, px, py + spacing, pz);
          if (z < n - 1) edgePts.push(px, py, pz, px, py, pz + spacing);
        }
      }
    }

    const linesGeo = new THREE.BufferGeometry();
    linesGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePts, 3));
    torusGroup.add(new THREE.LineSegments(linesGeo, edgeMat));

    // Optical Torus Wrap-Around Rings (OCS Circuit Paths)
    const ringGeo = new THREE.TorusGeometry(2.55, 0.018, 8, 64);
    const ring1 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 }));
    const ring2 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x76b900, transparent: true, opacity: 0.45 }));
    ring2.rotation.x = Math.PI / 2;
    const ring3 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.35 }));
    ring3.rotation.y = Math.PI / 2;
    torusGroup.add(ring1, ring2, ring3);

    // Animated optical packets travelling along the 3 orthogonal rings
    const pktGeo = new THREE.SphereGeometry(0.085, 10, 10);
    [
      { axis: 'xy', color: 0x38bdf8, speed: 1.4, phase: 0 },
      { axis: 'xy', color: 0x38bdf8, speed: 1.4, phase: Math.PI },
      { axis: 'xz', color: 0x76b900, speed: 1.15, phase: 0.8 },
      { axis: 'yz', color: 0xf59e0b, speed: 1.65, phase: 1.7 }
    ].forEach((cfg) => {
      const m = new THREE.Mesh(pktGeo, new THREE.MeshBasicMaterial({ color: cfg.color }));
      torusGroup.add(m);
      torusPulses.push({ mesh: m, ...cfg });
    });

    // Subtle outer torus wrap arcs
    const wrapGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(3.75, 3.75, 3.75));
    torusGroup.add(new THREE.LineSegments(wrapGeo, wrapMat));
  }
  torusGroup.visible = false;
  scene.add(torusGroup);

  // ── Mode 3: Trillion-Param Hybrid MoE Neural Column ───────────────────────
  const moeGroup = new THREE.Group();
  const moeBeams = [];
  {
    const layers = [
      { y: -1.75, label: 'Mamba-2 / DeltaNet O(1)', color: 0x14b8a6, r: 1.45, type: 'linear' },
      { y: -1.05, label: 'LatentMoE 512E', color: 0x76b900, r: 1.72, type: 'moe' },
      { y: -0.35, label: 'Mamba-2 / DeltaNet O(1)', color: 0x14b8a6, r: 1.45, type: 'linear' },
      { y: 0.35, label: 'LatentMoE 512E', color: 0x76b900, r: 1.72, type: 'moe' },
      { y: 1.05, label: 'Sparse MLA / NoPE GQA', color: 0x38bdf8, r: 1.38, type: 'attn' },
      { y: 1.75, label: 'MTP / DSpark Draft', color: 0xf59e0b, r: 1.15, type: 'mtp' }
    ];

    const expertGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    layers.forEach((layer, lIdx) => {
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(layer.r, layer.r, 0.16, 32),
        new THREE.MeshStandardMaterial({
          color: 0x111c33,
          emissive: layer.color,
          emissiveIntensity: 0.32,
          metalness: 0.6,
          roughness: 0.3,
          transparent: true,
          opacity: 0.88
        })
      );
      ring.position.y = layer.y;
      moeGroup.add(ring);

      if (layer.type === 'moe') {
        const count = 16;
        for (let e = 0; e < count; e++) {
          const ang = (e / count) * Math.PI * 2;
          const active = (e + lIdx * 3) % 5 === 0;
          const exp = new THREE.Mesh(
            expertGeo,
            new THREE.MeshStandardMaterial({
              color: active ? 0x76b900 : 0x1e293b,
              emissive: active ? 0x76b900 : 0x0f172a,
              emissiveIntensity: active ? 0.85 : 0.1,
              metalness: 0.5,
              roughness: 0.3
            })
          );
          exp.position.set(Math.cos(ang) * (layer.r + 0.32), layer.y, Math.sin(ang) * (layer.r + 0.32));
          exp.lookAt(0, layer.y, 0);
          moeGroup.add(exp);
        }
      }
    });

    // Central Residual Hyper-Connection Core (4 streams)
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.65 });
    [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([cx, cz], idx) => {
      const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 4.1, 8), coreMat);
      stream.position.set(cx, 0, cz);
      moeGroup.add(stream);

      const tok = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 10, 10),
        new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0x38bdf8 : 0x76b900 })
      );
      moeGroup.add(tok);
      moeBeams.push({ mesh: tok, cx, cz, phase: idx * 1.4 });
    });
  }
  moeGroup.visible = false;
  scene.add(moeGroup);

  // Mode Switching
  const groups = { rack: rackGroup, torus: torusGroup, moe: moeGroup };
  let activeMode = 'rack';

  const hudDot = document.getElementById('hud-dot');
  const hudTitle = document.getElementById('hud-title');
  const hudSpecs = document.getElementById('hud-specs');

  function switchMode(mode) {
    if (!groups[mode]) return;
    activeMode = mode;
    Object.entries(groups).forEach(([k, g]) => { g.visible = k === mode; });
    const meta = SCENE_META[mode];
    camera.position.set(...meta.camPos);
    controls.target.set(...meta.target);
    controls.update();

    if (hudDot) hudDot.style.background = meta.dot;
    if (hudTitle) hudTitle.textContent = meta.title;
    if (hudSpecs) hudSpecs.textContent = meta.specs;

    document.querySelectorAll('.tf-mode-btn').forEach((btn) => {
      const isAct = btn.dataset.scene === mode;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
  }

  document.querySelectorAll('.tf-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.scene));
  });

  // Resize observer
  const handleResize = () => {
    const w = container.clientWidth;
    const h = Math.max(container.clientHeight, 430);
    if (!w) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', handleResize);

  // Animation loop
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    controls.update();

    if (activeMode === 'rack') {
      rackParticles.forEach((p) => {
        const s = ((t * 0.9 + p.phase) % 1) * 2 - 1;
        p.mesh.position.x = s * 0.56 * p.dir;
      });
    } else if (activeMode === 'torus') {
      torusGroup.rotation.y = t * 0.16;
      torusPulses.forEach((p) => {
        const ang = t * p.speed + p.phase;
        const r = 2.55;
        if (p.axis === 'xy') p.mesh.position.set(Math.cos(ang) * r, Math.sin(ang) * r, 0);
        if (p.axis === 'xz') p.mesh.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
        if (p.axis === 'yz') p.mesh.position.set(0, Math.cos(ang) * r, Math.sin(ang) * r);
      });
    } else if (activeMode === 'moe') {
      moeBeams.forEach((b) => {
        const prog = ((t * 0.55 + b.phase) % 1);
        b.mesh.position.set(b.cx, -1.9 + prog * 3.8, b.cz);
      });
    }

    renderer.render(scene, camera);
  }
  animate();

  return {
    setTheme(isLight) {
      baseGrid.material.opacity = isLight ? 0.22 : 0.34;
      ambient.intensity = isLight ? 1.15 : 0.75;
    }
  };
}

// ============================================================================
// 3. Render 10 Hardware Cards (with Filter Pills) & 5 Model Labs
// ============================================================================
function initExhibitionGalleries() {
  const hwGrid = document.getElementById('hw-grid');
  const modelGrid = document.getElementById('model-grid');

  function renderHardware(filter = 'all') {
    if (!hwGrid) return;
    const list = HARDWARE_CATALOG.filter((item) => {
      if (filter === 'new5') return item.isNew2026;
      if (filter === 'superpod') return item.category === 'superpod';
      if (filter === 'server') return item.category === 'server';
      return true;
    });

    hwGrid.innerHTML = list.map((h) => `
      <a class="tf-hw-card" href="${h.href}" style="--card-accent:${h.accent};">
        <div class="tf-hw-head">
          <span class="tf-vendor-tag">${h.vendor}</span>
          ${h.isNew2026
            ? `<span class="tf-new-badge">NEW · ${h.era}</span>`
            : `<span class="tf-era-badge">${h.era}</span>`}
        </div>
        <h3 class="tf-hw-name">${h.shortName}</h3>
        <div class="tf-hw-cat">${h.categoryLabel}</div>
        <div class="tf-hw-specs">
          <div class="tf-spec-row">
            <span class="tf-spec-k">峰值算力</span>
            <span class="tf-spec-v">${h.computeHeadline}</span>
          </div>
          <div class="tf-spec-row">
            <span class="tf-spec-k">显存与带宽</span>
            <span class="tf-spec-v">${h.perChipMemGB}GB · ${h.perChipHbmBwTBs >= 1000 ? `${(h.perChipHbmBwTBs / 1000).toFixed(0)} PB/s` : `${h.perChipHbmBwTBs} TB/s`}</span>
          </div>
          <div class="tf-spec-row">
            <span class="tf-spec-k">Scale-Up</span>
            <span class="tf-spec-v">${h.scaleUpBiPerChipTBs >= 1000 ? '26.75 PB/s 片上' : `${h.scaleUpBiPerChipTBs} TB/s 双/卡`}</span>
          </div>
        </div>
        <div class="tf-hw-cta">
          <span>进入 3D 拆解实验室</span>
          <span>→</span>
        </div>
      </a>
    `).join('');
  }

  document.querySelectorAll('#hw-filters .tf-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#hw-filters .tf-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderHardware(btn.dataset.filter);
    });
  });

  renderHardware('all');

  if (modelGrid) {
    modelGrid.innerHTML = MODEL_LABS.map((m) => `
      <a class="tf-model-card" href="${m.href}" style="--card-accent:${m.accent};">
        <div class="tf-model-top">
          <span class="tf-vendor-tag" style="color:${m.accent};">${m.org}</span>
          <span class="tf-diff-pill">${m.badge}</span>
        </div>
        <h3 class="tf-model-title">${m.title}</h3>
        <p class="tf-model-sub">${m.subtitle}</p>
        <div class="tf-model-arch">${m.architecture}</div>
        <div class="tf-model-stats">
          ${m.stats.map((s) => `
            <div class="tf-mstat">
              <div class="tf-mstat-v">${s.v}</div>
              <div class="tf-mstat-k">${s.k}</div>
            </div>
          `).join('')}
        </div>
        <p class="tf-model-desc">${m.desc}</p>
        <div class="tf-hw-cta" style="color:${m.accent};">
          <span>进入交互式 3D 架构馆</span>
          <span>→</span>
        </div>
      </a>
    `).join('');
  }
}

// ============================================================================
// 4. Embedded Live Model x Hardware Co-Design Simulator Preview
// ============================================================================
const BATCH_STEPS = [1, 2, 4, 8, 16, 32, 64, 128, 256];

function initMiniSimulator() {
  const selModel = document.getElementById('mini-model');
  const selHw = document.getElementById('mini-hw');
  const batchRange = document.getElementById('mini-batch');
  const batchVal = document.getElementById('mini-batch-val');
  const outEl = document.getElementById('mini-sim-output');

  if (!selModel || !selHw || !outEl) return;

  selModel.innerHTML = SIMULATOR_MODELS.map((m) =>
    `<option value="${m.id}">${m.shortName} · ${m.totalParamsB >= 1000 ? `${(m.totalParamsB / 1000).toFixed(2)}T` : `${m.totalParamsB.toFixed(0)}B`}</option>`
  ).join('');

  selHw.innerHTML = HARDWARE_CATALOG.map((h) =>
    `<option value="${h.id}">${h.shortName} (${h.perChipMemGB}GB · ${h.perChipHbmBwTBs >= 1000 ? '21 PB/s SRAM' : `${h.perChipHbmBwTBs} TB/s`})</option>`
  ).join('');

  const state = {
    modelId: 'nemotron-3-ultra-550b',
    hwId: 'vera-rubin-nvl72',
    precision: 'NVFP4',
    contextTokens: 131072,
    concurrency: 16
  };
  selModel.value = state.modelId;
  selHw.value = state.hwId;

  function render() {
    const r = simulateDeployment(state);
    const totalBarBase = Math.max(r.deployedTotalMemGiB, r.totalMemoryGiB, 1);
    const wPct = r.hw.isWaferScale ? 0 : Math.min(100, (r.weightGiB / totalBarBase) * 100);
    const kvPct = Math.min(100 - wPct, (r.totalKvGiB / totalBarBase) * 100);
    const ssmPct = Math.min(100 - wPct - kvPct, (r.totalSsmGiB / totalBarBase) * 100);

    const ridgeRatioPct = Math.min(100, (Math.log10(Math.max(1, r.decodeArithmeticIntensity)) / Math.log10(Math.max(10, r.hwRidgePoint * 2))) * 100);
    const ridgeMarkerPct = Math.min(94, (Math.log10(Math.max(1, r.hwRidgePoint)) / Math.log10(Math.max(10, r.hwRidgePoint * 2))) * 100);

    outEl.innerHTML = `
      <div>
        <div class="tf-sim-metrics">
          <div class="tf-sim-kpi">
            <span class="tf-sim-kpi-k">权重占用 (${r.precision})</span>
            <span class="tf-sim-kpi-v">${r.weightGiB.toFixed(1)} GiB</span>
            <span class="tf-sim-kpi-sub">${r.weightSource}</span>
          </div>
          <div class="tf-sim-kpi">
            <span class="tf-sim-kpi-k">KV + O(1) 状态 (${r.concurrency} 路)</span>
            <span class="tf-sim-kpi-v">${(r.totalKvGiB + r.totalSsmGiB).toFixed(2)} GiB</span>
            <span class="tf-sim-kpi-sub">单路 ${r.perSeqStateGiB.toFixed(2)} GiB (SSM ${r.model.ssmStateMiB} MiB)</span>
          </div>
          <div class="tf-sim-kpi">
            <span class="tf-sim-kpi-k">最小需卡 / 推荐部署域</span>
            <span class="tf-sim-kpi-v" style="color:${r.hw.accent};">${r.minChips} → ${r.deployedChips} 芯</span>
            <span class="tf-sim-kpi-sub">${r.rackFractionLabel}</span>
          </div>
          <div class="tf-sim-kpi">
            <span class="tf-sim-kpi-k">单流 Decode 理论上限</span>
            <span class="tf-sim-kpi-v" style="color:var(--nv);">${formatNum(r.decodeSingleStreamTokS, 0)} tok/s</span>
            <span class="tf-sim-kpi-sub">~70% HBM 有效利用率理论上限</span>
          </div>
          <div class="tf-sim-kpi">
            <span class="tf-sim-kpi-k">系统总 Decode 吞吐</span>
            <span class="tf-sim-kpi-v" style="color:var(--cyan);">${formatNum(r.systemDecodeThroughputTokS, 0)} tok/s</span>
            <span class="tf-sim-kpi-sub">单路均速 ${formatNum(r.perUserDecodeTokS, 1)} tok/s</span>
          </div>
          <div class="tf-sim-kpi">
            <span class="tf-sim-kpi-k">当前部署最大并发路数</span>
            <span class="tf-sim-kpi-v">${formatNum(r.maxConcurrentAtContext, 0)} 路</span>
            <span class="tf-sim-kpi-sub">聚合带宽 ${r.aggHbmBwTBs >= 1000 ? `${(r.aggHbmBwTBs / 1000).toFixed(1)} PB/s` : `${r.aggHbmBwTBs.toFixed(1)} TB/s`}</span>
          </div>
        </div>

        <div class="tf-mem-bar-box">
          <div class="tf-mem-bar-head">
            <strong>显存结构剖析 (${r.hw.isWaferScale ? '片上 SRAM 状态池' : `${r.deployedChips}× ${r.hw.memType} = ${r.deployedTotalMemGiB.toFixed(0)} GiB`})</strong>
            <span class="mono" style="color:var(--muted);">预留 10% 运行时激活/图缓存 · 剩余余量 ${r.headroomGiB.toFixed(1)} GiB</span>
          </div>
          <div class="tf-stacked-bar">
            <div class="tf-bar-seg" style="width:${wPct}%;background:var(--indigo);" title="模型权重"></div>
            <div class="tf-bar-seg" style="width:${kvPct}%;background:var(--cyan);" title="Attention KV Cache"></div>
            <div class="tf-bar-seg" style="width:${ssmPct}%;background:var(--teal);" title="O(1) Mamba/DeltaNet/KDA 状态"></div>
          </div>
          <div class="tf-bar-legend">
            <span class="tf-leg-item"><span class="tf-leg-dot" style="background:var(--indigo);"></span>权重 ${r.weightGiB.toFixed(1)} GiB${r.hw.isWaferScale ? ' (MemoryX 外存)' : ''}</span>
            <span class="tf-leg-item"><span class="tf-leg-dot" style="background:var(--cyan);"></span>KV Cache ${r.totalKvGiB.toFixed(2)} GiB</span>
            <span class="tf-leg-item"><span class="tf-leg-dot" style="background:var(--teal);"></span>O(1) SSM/DeltaNet ${r.totalSsmGiB.toFixed(2)} GiB</span>
          </div>
        </div>
      </div>

      <div class="tf-verdict-box">
        <div class="tf-regime-badge ${r.regime}">${r.regimeLabel}</div>

        <div style="font-size:13.2px;color:var(--text-2);line-height:1.6;">
          ${r.regimeDesc}
        </div>

        <div style="padding:12px;border-radius:9px;background:var(--surface);border:1px solid var(--line);">
          <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:11.5px;margin-bottom:8px;">
            <span>Decode AI: <strong style="color:var(--cyan);">${r.decodeArithmeticIntensity.toFixed(1)} FLOPs/B</strong></span>
            <span>硬件拐点 Ridge: <strong style="color:var(--gold);">${r.hwRidgePoint.toFixed(0)} FLOPs/B</strong></span>
          </div>
          <div style="position:relative;height:12px;border-radius:99px;background:var(--surface-3);overflow:visible;">
            <div style="height:100%;width:${ridgeRatioPct}%;border-radius:99px;background:linear-gradient(90deg,var(--cyan),var(--nv));"></div>
            <div style="position:absolute;top:-4px;bottom:-4px;left:${ridgeMarkerPct}%;width:2px;background:var(--gold);" title="Hardware Ridge Point"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:10.5px;color:var(--muted);margin-top:7px;">
            <span>1 FLOPs/B (带宽受限)</span>
            <span>Prefill AI ≈ ${formatNum(r.prefillAI, 0)} (算力受限)</span>
          </div>
        </div>

        ${r.fallbackPrecisionNote ? `<div class="tf-warn-banner">⚠ ${r.fallbackPrecisionNote}</div>` : ''}
        ${r.cerebrasStreamingNote ? `<div class="tf-warn-banner">⚡ ${r.cerebrasStreamingNote}</div>` : ''}

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;padding-top:6px;">
          <a class="tf-btn tf-btn-cyan" style="flex:1;padding:9px 12px;font-size:12.5px;" href="./simulator/index.html?m=${r.model.id}&a=${r.hw.id}&p=${r.precision}&c=${r.contextTokens}&n=${r.concurrency}">进入全屏 Roofline 双机对比 →</a>
          <a class="tf-btn" style="padding:9px 12px;font-size:12.5px;" href="${r.hw.href}">拆解 ${r.hw.shortName}</a>
        </div>
      </div>
    `;
  }

  selModel.addEventListener('change', () => { state.modelId = selModel.value; render(); });
  selHw.addEventListener('change', () => { state.hwId = selHw.value; render(); });

  document.querySelectorAll('#mini-prec-bar .tf-seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#mini-prec-bar .tf-seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.precision = btn.dataset.prec;
      render();
    });
  });

  document.querySelectorAll('#mini-ctx-bar .tf-seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#mini-ctx-bar .tf-seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.contextTokens = Number(btn.dataset.ctx);
      render();
    });
  });

  batchRange?.addEventListener('input', () => {
    const val = BATCH_STEPS[Number(batchRange.value)] || 16;
    state.concurrency = val;
    if (batchVal) batchVal.textContent = `${val} 路`;
    render();
  });

  render();
}

// ============================================================================
// Bootstrap
// ============================================================================
const hero3D = initHero3DStage();
initThemeToggle((isLight) => hero3D.setTheme(isLight));
initExhibitionGalleries();
initMiniSimulator();
