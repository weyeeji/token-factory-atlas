import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Reusable Museum-Grade 3D Hardware Studio Engine for DGX B200, CloudMatrix 384 & Ascend 950DT.
// Mirrors every single interaction & UX affordance of our GB300 NVL72 Studio:
// - WebGL2 PBR + ACES Filmic + RoomEnvironment studio reflections + 3-point hardware lighting
// - Smooth Multi-Axis Explode Slider (0-100%) + X-Ray + Flow Particles + 3D Callout Pins
// - 3D Interconnect Bandwidth Overlay (BW Toggle + Subsystem Filter Pills)
// - Progressive 3-Tier Right Inspector (💡 小白一句秒懂 + Visual Micro-Flow + Core Spec Grid + Collapsible 🔬 架构师深潜)
// - Multi-Tab Encyclopedia Modal (🎓 新手导览 + 算力 + 芯片 + 带宽/SVG原理图 + 供电散热 + 四大旗舰横评)

class GenericBandwidthOverlay {
  constructor(scene, containerEl, linkMap) {
    this.scene = scene;
    this.containerEl = containerEl;
    this.linkMap = linkMap || {};
    this.root = new THREE.Group();
    this.root.visible = false;
    this.scene.add(this.root);

    this.enabled = false;
    this.activeMode = null;
    this.activeFilter = 'all';
    this.explodeAmount = 0;
    this.entries = [];
    this._projVec = new THREE.Vector3();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.root.visible = enabled;
    this.containerEl.style.display = enabled ? 'block' : 'none';
  }

  setFilter(filter) {
    this.activeFilter = filter || 'all';
    for (const item of this.entries) {
      const match = this.activeFilter === 'all' || !item.def.group || item.def.group === this.activeFilter;
      if (item.tubeMesh) item.tubeMesh.visible = match;
      item.startDot.visible = match;
      item.endDot.visible = match;
      for (const p of item.packets) p.mesh.visible = match;
      item.badgeEl.style.display = match ? 'block' : 'none';
    }
  }

  setMode(mode, explodeAmount = 0) {
    this.activeMode = mode;
    this.explodeAmount = explodeAmount;
    this._clear();

    const defs = this.linkMap[mode] || [];
    const dotGeo = new THREE.SphereGeometry(0.024, 12, 12);
    const packetGeo = new THREE.SphereGeometry(0.02, 10, 10);

    for (const def of defs) {
      const color = new THREE.Color(def.color);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthTest: false });
      const startDot = new THREE.Mesh(dotGeo, mat);
      const endDot = new THREE.Mesh(dotGeo, mat);
      startDot.renderOrder = 20;
      endDot.renderOrder = 20;
      this.root.add(startDot, endDot);

      const packets = [];
      const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false });
      for (let k = 0; k < 2; k++) {
        const pm = new THREE.Mesh(packetGeo, pMat);
        pm.renderOrder = 22;
        this.root.add(pm);
        packets.push({ mesh: pm, t: k * 0.5, dir: k === 0 ? 1 : -1 });
      }

      const badgeEl = document.createElement('div');
      badgeEl.className = 'bw-badge';
      badgeEl.style.setProperty('--bw-color', def.color);
      badgeEl.innerHTML = `
        <div class="bw-head">
          <span class="bw-dot"></span>
          <span class="bw-val">${def.value}</span>
        </div>
        <div class="bw-title">${def.title}</div>
        <div class="bw-sub">${def.sub}</div>
      `;
      this.containerEl.appendChild(badgeEl);

      this.entries.push({
        def,
        tubeMat: mat,
        tubeMesh: null,
        startDot,
        endDot,
        packets,
        badgeEl,
        midPos: new THREE.Vector3(),
        curve: null
      });
    }

    this._rebuildCurves(explodeAmount);
    this.setFilter(this.activeFilter);
  }

  setExplode(a) {
    if (Math.abs(a - this.explodeAmount) < 0.001 && this.entries.every((e) => e.curve)) return;
    this.explodeAmount = a;
    this._rebuildCurves(a);
  }

  _rebuildCurves(a) {
    const pStart = new THREE.Vector3();
    const pEnd = new THREE.Vector3();
    const pCtrl = new THREE.Vector3();

    for (const item of this.entries) {
      const { def } = item;
      pStart.copy(def.from).addScaledVector(def.fromOff || new THREE.Vector3(), a);
      pEnd.copy(def.to).addScaledVector(def.toOff || new THREE.Vector3(), a);
      pCtrl.copy(pStart).add(pEnd).multiplyScalar(0.5).add(def.arcVec || new THREE.Vector3(0, 0.3, 0));

      item.curve = new THREE.QuadraticBezierCurve3(pStart.clone(), pCtrl.clone(), pEnd.clone());
      item.curve.getPoint(0.5, item.midPos);

      item.startDot.position.copy(pStart);
      item.endDot.position.copy(pEnd);

      if (item.tubeMesh) {
        this.root.remove(item.tubeMesh);
        item.tubeMesh.geometry.dispose();
      }
      const radius = def.radius || 0.013;
      const geo = new THREE.TubeGeometry(item.curve, 24, radius, 8, false);
      const mesh = new THREE.Mesh(geo, item.tubeMat);
      mesh.renderOrder = 19;
      mesh.visible = this.activeFilter === 'all' || !def.group || def.group === this.activeFilter;
      this.root.add(mesh);
      item.tubeMesh = mesh;
    }
  }

  update(dt, camera) {
    if (!this.enabled) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const minX = Math.min(w * 0.38, 376);
    const maxX = Math.max(w * 0.62, w - 428);
    const minY = 92;
    const maxY = h - 108;
    const placed = [];

    for (const item of this.entries) {
      if (!item.curve) continue;
      for (const p of item.packets) {
        p.t = (p.t + dt * 0.55 * p.dir + 1) % 1;
        item.curve.getPoint(p.t, p.mesh.position);
      }
      if (item.badgeEl.style.display === 'none') continue;

      this._projVec.copy(item.midPos).project(camera);
      if (this._projVec.z > 1) {
        item.badgeEl.style.opacity = '0';
        continue;
      }
      let sx = (this._projVec.x * 0.5 + 0.5) * w;
      let sy = (-this._projVec.y * 0.5 + 0.5) * h;

      // Clamp inside the open center viewport so badges never clip under side panels
      sx = THREE.MathUtils.clamp(sx, minX, maxX);
      sy = THREE.MathUtils.clamp(sy, minY, maxY);

      // Gentle vertical de-overlap pass so badges never stack directly on top of each other
      for (const prev of placed) {
        if (Math.abs(sx - prev.x) < 175 && Math.abs(sy - prev.y) < 64) {
          sy = sy >= prev.y ? Math.min(maxY, prev.y + 66) : Math.max(minY, prev.y - 66);
        }
      }
      placed.push({ x: sx, y: sy });

      item.badgeEl.style.left = `${sx}px`;
      item.badgeEl.style.top = `${sy}px`;
      item.badgeEl.style.opacity = '1';
    }
  }

  _clear() {
    for (const item of this.entries) {
      if (item.tubeMesh) {
        this.root.remove(item.tubeMesh);
        item.tubeMesh.geometry.dispose();
      }
      this.root.remove(item.startDot, item.endDot);
      for (const p of item.packets) this.root.remove(p.mesh);
      item.tubeMat.dispose();
    }
    this.entries = [];
    this.containerEl.innerHTML = '';
  }
}

export function createHardwareStudio(config) {
  const {
    accentColor = '#76b900',
    defaultMode,
    modeRootSpec,
    hierarchyByMode,
    componentSpecs,
    subpartSpecs,
    partGuides,
    bandwidthLinks,
    encyclopediaTabs,
    renderEncyclopediaTab,
    buildViews,
    floorYByMode = {},
    maxCameraDist = 18
  } = config;

  const container = document.getElementById('canvas-container');
  const calloutsLayer = document.getElementById('callouts-layer');
  const bandwidthLayer = document.getElementById('bandwidth-layer');
  const hoverTooltip = document.getElementById('hover-tooltip');

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 1.05;

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.05, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 0.5;
  controls.maxDistance = maxCameraDist;
  controls.maxPolarAngle = Math.PI * 0.56;

  // Photorealistic 4-Point Industrial CAD Studio Lighting Rig
  scene.add(new THREE.HemisphereLight(0xeef6ff, 0x0b1322, 0.62));
  const keyLight = new THREE.DirectionalLight(0xfffaf2, 2.55);
  keyLight.position.set(5.8, 8.2, 5.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.015;
  scene.add(keyLight);

  const rimWarm = new THREE.DirectionalLight(0xffc288, 1.45);
  rimWarm.position.set(-5.5, 4.2, -5.2);
  scene.add(rimWarm);

  const fillCool = new THREE.DirectionalLight(0x56ccf2, 1.15);
  fillCool.position.set(4.8, 2.8, -4.8);
  scene.add(fillCool);

  // Subtle low-angle specular kicker to make metallic bevels & silicon iridescence pop
  const kickerLight = new THREE.DirectionalLight(0xd8e8ff, 0.75);
  kickerLight.position.set(-3.5, 1.2, 6.0);
  scene.add(kickerLight);

  // Studio Turntable Floor with Subtle Anodized Sheen & Blueprint Grid
  const floorGroup = new THREE.Group();
  const gridHelper = new THREE.GridHelper(20, 40, new THREE.Color(accentColor), 0x162233);
  gridHelper.position.y = -0.002;
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.34;
  floorGroup.add(gridHelper);

  const shadowPlane = new THREE.Mesh(
    new THREE.CircleGeometry(10.5, 64),
    new THREE.MeshPhysicalMaterial({ color: 0x070c14, roughness: 0.42, metalness: 0.45, clearcoat: 0.28, clearcoatRoughness: 0.35 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.006;
  shadowPlane.receiveShadow = true;
  floorGroup.add(shadowPlane);
  scene.add(floorGroup);

  // Build All Platform Views
  const views = buildViews();
  for (const key of Object.keys(views)) {
    views[key].root.visible = false;
    scene.add(views[key].root);
  }

  // CAD Bounding Box Selection Helper
  const selectionBox = new THREE.Box3();
  const selectionHelper = new THREE.Box3Helper(selectionBox, new THREE.Color(accentColor));
  selectionHelper.visible = false;
  scene.add(selectionHelper);

  // Bandwidth Overlay
  const bandwidthOverlay = new GenericBandwidthOverlay(scene, bandwidthLayer, bandwidthLinks);

  // State
  let currentMode = defaultMode;
  let selectedPartId = null;
  let selectedObject = null;
  let explodeTarget = 0;
  let explodeCurrent = 0;
  let xrayEnabled = false;
  let flow1Enabled = true;
  let flow2Enabled = true;
  let calloutsEnabled = true;
  let autoRotateEnabled = false;
  let camAnim = null;

  function animateCameraTo(pos, target, duration = 680) {
    camAnim = {
      startPos: camera.position.clone(),
      endPos: pos.clone(),
      startTarget: controls.target.clone(),
      endTarget: target.clone(),
      startTime: performance.now(),
      duration
    };
  }
  controls.addEventListener('start', () => { camAnim = null; });

  // DOM References
  const modeTabBtns = document.querySelectorAll('.mode-tab');
  const explodeSlider = document.getElementById('explode-slider');
  const explodePctEl = document.getElementById('explode-pct');
  const explodePresetBtns = document.querySelectorAll('[data-explode]');

  const toggleBandwidth = document.getElementById('toggle-bandwidth');
  const toggleXray = document.getElementById('toggle-xray');
  const toggleCoolant = document.getElementById('toggle-coolant');
  const toggleNvlink = document.getElementById('toggle-nvlink');
  const toggleCallouts = document.getElementById('toggle-callouts');
  const toggleAutorotate = document.getElementById('toggle-autorotate');

  const leftListTitle = document.getElementById('left-list-title');
  const hierarchyListEl = document.getElementById('hierarchy-list');
  const inspCategory = document.getElementById('insp-category');
  const inspTitle = document.getElementById('insp-title');
  const inspSubtitle = document.getElementById('insp-subtitle');
  const inspSpecs = document.getElementById('insp-specs');
  const inspDesc = document.getElementById('insp-desc');
  const inspSubpartsWrap = document.getElementById('insp-subparts-wrap');
  const inspSubparts = document.getElementById('insp-subparts');
  const inspActions = document.getElementById('insp-actions');
  const camBtns = document.querySelectorAll('[data-cam]');
  const resetViewBtn = document.getElementById('btn-reset-view');

  // Encyclopedia Modal
  const modal = document.getElementById('specs-modal');
  const modalTabsEl = document.getElementById('specs-modal-tabs');
  const modalContentEl = document.getElementById('specs-modal-content');
  const closeModalBtn = document.getElementById('close-specs-modal');
  let activeModalTab = encyclopediaTabs[0]?.id || 'guide';

  function openModal(tabId) {
    if (tabId) activeModalTab = tabId;
    renderModalTabs();
    renderModalBody();
    modal.classList.remove('hidden');
  }

  function closeModal() {
    modal.classList.add('hidden');
  }

  function renderModalTabs() {
    modalTabsEl.innerHTML = '';
    for (const t of encyclopediaTabs) {
      const b = document.createElement('button');
      b.className = `spec-tab-btn${t.id === activeModalTab ? ' active' : ''}`;
      b.textContent = t.label;
      b.addEventListener('click', () => {
        activeModalTab = t.id;
        renderModalTabs();
        renderModalBody();
      });
      modalTabsEl.appendChild(b);
    }
  }

  function handleJump3D(action) {
    if (action.modalTab) {
      activeModalTab = action.modalTab;
      renderModalTabs();
      renderModalBody();
      return;
    }
    closeModal();
    if (action.mode) switchMode(action.mode);
    if (typeof action.explode === 'number') setExplodeTarget(action.explode);
    if (typeof action.bandwidth === 'boolean') {
      toggleBandwidth.checked = action.bandwidth;
      bandwidthOverlay.setEnabled(action.bandwidth);
      calloutsEnabled = !action.bandwidth;
      toggleCallouts.checked = calloutsEnabled;
    }
  }

  function renderModalBody() {
    renderEncyclopediaTab(activeModalTab, modalContentEl, handleJump3D);
  }

  document.querySelectorAll('[data-open-specs]').forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn.dataset.openSpecs));
  });
  closeModalBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal(); });

  // Left List & Right Inspector
  function renderLeftList() {
    hierarchyListEl.innerHTML = '';
    const customList = hierarchyByMode?.[currentMode];
    if (customList && customList.length > 0) {
      leftListTitle.textContent = '系统架构层级 (点击高亮 / 双击拆解)';
      for (const item of customList) {
        const div = document.createElement('div');
        div.className = `hier-item${selectedPartId === item.id ? ' active' : ''}`;
        div.innerHTML = `
          <div class="hier-left">
            <span class="hier-color" style="background:${item.color || accentColor}"></span>
            <div style="min-width:0">
              <div class="hier-name">${item.name}</div>
              <div class="hier-meta">${item.short || ''}</div>
            </div>
          </div>
          ${item.uRange ? `<span class="hier-tag">${item.uRange}</span>` : ''}
        `;
        div.addEventListener('click', () => {
          selectPartById(item.id, item.specKey || item.id);
          if (item.camPreset && views[currentMode].cameraPresets?.[item.camPreset]) {
            const pr = views[currentMode].cameraPresets[item.camPreset];
            animateCameraTo(pr.pos, pr.target);
          }
        });
        div.addEventListener('dblclick', () => {
          if (item.targetMode && item.targetMode !== currentMode) switchMode(item.targetMode);
        });
        hierarchyListEl.appendChild(div);
      }
    } else {
      const modeSpec = componentSpecs[modeRootSpec[currentMode]];
      leftListTitle.textContent = '当前部件拆解清单 (点击高亮)';
      for (const sp of (modeSpec?.subparts || [])) {
        const div = document.createElement('div');
        div.className = `hier-item${selectedPartId === sp.id ? ' active' : ''}`;
        div.innerHTML = `
          <div class="hier-left">
            <span class="hier-color" style="background:${accentColor}"></span>
            <div style="min-width:0">
              <div class="hier-name">${sp.name}</div>
              <div class="hier-meta">${sp.detail}</div>
            </div>
          </div>
        `;
        div.addEventListener('click', () => selectPartById(sp.id, sp.id));
        hierarchyListEl.appendChild(div);
      }
    }
  }

  function renderInspector(specKey) {
    const resolvedKey = subpartSpecs[specKey]
      ? specKey
      : componentSpecs[specKey]
        ? specKey
        : modeRootSpec[currentMode];
    const data = subpartSpecs[resolvedKey] || componentSpecs[resolvedKey];
    if (!data) return;

    inspCategory.textContent = data.category;
    inspTitle.textContent = data.title;
    inspSubtitle.textContent = data.subtitle;

    inspSpecs.innerHTML = (data.specs || [])
      .map((s) => `<div class="spec-card"><div class="spec-k">${s.k}</div><div class="spec-v">${s.v}</div></div>`)
      .join('');

    const guide = partGuides?.[resolvedKey];
    if (guide) {
      const flowHtml = (guide.flow || [])
        .map((n, i) => `<span class="mf-node" style="border-color:${n.c}88;color:${n.c};background:${n.c}16">${n.t}</span>${i < guide.flow.length - 1 ? '<span class="mf-arrow">→</span>' : ''}`)
        .join('');
      inspDesc.innerHTML = `
        <div class="tier-plain">
          <div class="tier-label">💡 一句秒懂 · 小白视角</div>
          <div class="tier-text">${guide.plain}</div>
        </div>
        ${flowHtml ? `<div class="micro-flow">${flowHtml}</div>` : ''}
        <details class="tier-deep">
          <summary>🔬 展开硬核工程原理 · 架构师视角</summary>
          <div class="tier-deep-body">
            <p>${guide.deep}</p>
            ${data.desc && data.desc !== guide.deep ? `<p style="margin-top:6px;color:#94a3b8">${data.desc}</p>` : ''}
          </div>
        </details>
      `;
    } else {
      inspDesc.textContent = data.desc || '';
    }

    const rootSpec = componentSpecs[modeRootSpec[currentMode]];
    const subparts = data.subparts && data.subparts.length > 0 ? data.subparts : (currentMode !== defaultMode ? rootSpec?.subparts : []);
    if (subparts && subparts.length > 0) {
      inspSubpartsWrap.style.display = 'block';
      inspSubparts.innerHTML = '';
      for (const sp of subparts) {
        const btn = document.createElement('button');
        btn.className = `subpart-btn${selectedPartId === sp.id ? ' active' : ''}`;
        btn.innerHTML = `<div><div class="sp-name">${sp.name}</div><div class="sp-detail">${sp.detail}</div></div><span class="sp-arrow">→</span>`;
        btn.addEventListener('click', () => {
          if (currentMode === defaultMode && sp.mode) switchMode(sp.mode);
          else selectPartById(sp.id, sp.id);
        });
        inspSubparts.appendChild(btn);
      }
    } else {
      inspSubpartsWrap.style.display = 'none';
    }

    inspActions.innerHTML = '';
    if (currentMode === defaultMode) {
      const specsBtn = document.createElement('button');
      specsBtn.className = 'cta-btn secondary';
      specsBtn.style.flex = '0 0 auto';
      specsBtn.style.padding = '10px';
      specsBtn.textContent = '📊 详细参数';
      specsBtn.addEventListener('click', () => openModal(encyclopediaTabs[1]?.id || 'compute'));

      const cta = document.createElement('button');
      cta.className = 'cta-btn';
      cta.textContent = data.actionLabel || '❖ 拆解核心主板爆炸图';
      cta.addEventListener('click', () => switchMode(data.actionMode || Object.keys(views)[1]));
      inspActions.appendChild(specsBtn);
      inspActions.appendChild(cta);
    } else {
      const backBtn = document.createElement('button');
      backBtn.className = 'cta-btn secondary';
      backBtn.textContent = '← 返回整机视图';
      backBtn.addEventListener('click', () => switchMode(defaultMode));

      const expBtn = document.createElement('button');
      expBtn.className = 'cta-btn';
      expBtn.textContent = explodeTarget > 0.5 ? '合拢装配 0%' : '全爆炸展开 100%';
      expBtn.addEventListener('click', () => {
        setExplodeTarget(explodeTarget > 0.5 ? 0 : 1);
        renderInspector(specKey);
      });
      inspActions.appendChild(backBtn);
      inspActions.appendChild(expBtn);
    }
  }

  // Callout Pins
  let calloutElements = [];
  function rebuildCalloutPins() {
    calloutsLayer.innerHTML = '';
    calloutElements = [];
    const activeView = views[currentMode];
    if (!activeView?.callouts) return;
    for (const c of activeView.callouts) {
      const pin = document.createElement('div');
      pin.className = 'callout-pin';
      pin.innerHTML = `<div class="callout-tag"><span class="pin-dot"></span><span>${c.label}</span></div><div class="callout-stem"></div><div class="callout-anchor"></div>`;
      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        if (currentMode === defaultMode && c.mode) {
          if (selectedPartId === c.id) switchMode(c.mode);
          else selectPartById(c.id, c.specKey || c.id);
        } else {
          selectPartById(c.id, c.specKey || c.id);
        }
      });
      pin.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        if (c.mode) switchMode(c.mode);
      });
      calloutsLayer.appendChild(pin);
      calloutElements.push({ el: pin, def: c });
    }
  }

  const _projVec = new THREE.Vector3();
  function updateCalloutPositions() {
    calloutsLayer.style.display = calloutsEnabled ? 'block' : 'none';
    if (!calloutsEnabled) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (const item of calloutElements) {
      _projVec.copy(item.def.pos).project(camera);
      if (_projVec.z > 1) {
        item.el.style.opacity = '0';
        item.el.style.pointerEvents = 'none';
        continue;
      }
      const sx = (_projVec.x * 0.5 + 0.5) * w;
      const sy = (-_projVec.y * 0.5 + 0.5) * h;
      const inSafe = sx > 290 && sx < w - 348 && sy > 74 && sy < h - 76;
      item.el.style.left = `${sx}px`;
      item.el.style.top = `${sy}px`;
      item.el.style.opacity = inSafe ? '1' : '0.22';
      item.el.style.pointerEvents = inSafe ? 'auto' : 'none';
      item.el.classList.toggle('active', selectedPartId === item.def.id);
    }
  }

  // Selection & Modes
  function selectPartById(partId, specKey) {
    selectedPartId = partId;
    const group = views[currentMode].interactiveGroups?.get(partId) || null;
    selectedObject = group;
    if (group) {
      selectionBox.setFromObject(group);
      selectionHelper.visible = true;
    } else {
      selectionHelper.visible = false;
    }
    renderLeftList();
    renderInspector(specKey || partId);
  }

  function clearSelection() {
    selectedPartId = null;
    selectedObject = null;
    selectionHelper.visible = false;
    renderLeftList();
    renderInspector(modeRootSpec[currentMode]);
  }

  function setExplodeTarget(val01) {
    explodeTarget = THREE.MathUtils.clamp(val01, 0, 1);
    const pct = Math.round(explodeTarget * 100);
    explodeSlider.value = String(pct);
    explodePctEl.textContent = `${pct}%`;
    explodePresetBtns.forEach((b) => b.classList.toggle('active', Number(b.dataset.explode) === pct));
  }

  function switchMode(mode) {
    if (!views[mode]) return;
    currentMode = mode;
    for (const key of Object.keys(views)) {
      views[key].root.visible = key === mode;
    }
    floorGroup.position.y = floorYByMode[mode] ?? (mode === defaultMode ? 0 : -0.85);
    modeTabBtns.forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === mode));

    selectedPartId = null;
    selectedObject = null;
    selectionHelper.visible = false;

    const targetExp = views[mode].defaultExplode ?? (mode === defaultMode ? 0 : 0.72);
    explodeCurrent = 0;
    views[mode].setExplode(0);
    if (views[mode].setXRay) views[mode].setXRay(xrayEnabled);
    setExplodeTarget(targetExp);

    const defCam = views[mode].defaultCamera;
    animateCameraTo(defCam.pos, defCam.target, 740);
    camBtns.forEach((b) => b.classList.toggle('active', b.dataset.cam === 'iso'));

    rebuildCalloutPins();
    bandwidthOverlay.setMode(mode, 0);
    renderLeftList();
    renderInspector(modeRootSpec[mode]);
  }

  // Raycasting
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };

  function getHitInteractive(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(views[currentMode].root, true);
    for (const h of hits) {
      if (h.object.userData?.partId) return h.object.userData;
    }
    return null;
  }

  renderer.domElement.addEventListener('pointerdown', (e) => { pointerDownPos = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointermove', (e) => {
    const hit = getHitInteractive(e.clientX, e.clientY);
    if (hit) {
      renderer.domElement.style.cursor = 'pointer';
      hoverTooltip.classList.remove('hidden');
      hoverTooltip.style.left = `${e.clientX + 16}px`;
      hoverTooltip.style.top = `${e.clientY + 16}px`;
      hoverTooltip.innerHTML = `<div class="tt-title">${hit.label}</div><div class="tt-sub">${hit.subLabel || '点击查看详细参数'}</div>`;
    } else {
      renderer.domElement.style.cursor = 'grab';
      hoverTooltip.classList.add('hidden');
    }
  });
  renderer.domElement.addEventListener('click', (e) => {
    if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
    const hit = getHitInteractive(e.clientX, e.clientY);
    if (hit) selectPartById(hit.partId, hit.specKey || hit.partId);
    else clearSelection();
  });
  renderer.domElement.addEventListener('dblclick', (e) => {
    const hit = getHitInteractive(e.clientX, e.clientY);
    if (hit?.targetMode && hit.targetMode !== currentMode) switchMode(hit.targetMode);
  });

  // UI Listeners
  modeTabBtns.forEach((btn) => btn.addEventListener('click', () => switchMode(btn.dataset.mode)));
  explodeSlider.addEventListener('input', (e) => setExplodeTarget(Number(e.target.value) / 100));
  explodePresetBtns.forEach((btn) => btn.addEventListener('click', () => setExplodeTarget(Number(btn.dataset.explode) / 100)));

  toggleBandwidth.addEventListener('change', (e) => {
    const on = e.target.checked;
    bandwidthOverlay.setEnabled(on);
    if (on && calloutsEnabled) {
      calloutsEnabled = false;
      toggleCallouts.checked = false;
    } else if (!on && !calloutsEnabled) {
      calloutsEnabled = true;
      toggleCallouts.checked = true;
    }
  });

  const bwFilterBtns = document.querySelectorAll('[data-bw-filter]');
  bwFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      bwFilterBtns.forEach((b) => b.classList.toggle('active', b === btn));
      if (!toggleBandwidth.checked) {
        toggleBandwidth.checked = true;
        bandwidthOverlay.setEnabled(true);
        calloutsEnabled = false;
        toggleCallouts.checked = false;
      }
      bandwidthOverlay.setFilter(btn.dataset.bwFilter);
    });
  });

  toggleXray.addEventListener('change', (e) => {
    xrayEnabled = e.target.checked;
    if (views[currentMode].setXRay) views[currentMode].setXRay(xrayEnabled);
  });
  if (toggleCoolant) toggleCoolant.addEventListener('change', (e) => { flow1Enabled = e.target.checked; });
  if (toggleNvlink) toggleNvlink.addEventListener('change', (e) => { flow2Enabled = e.target.checked; });
  toggleCallouts.addEventListener('change', (e) => { calloutsEnabled = e.target.checked; });
  toggleAutorotate.addEventListener('change', (e) => {
    autoRotateEnabled = e.target.checked;
    controls.autoRotate = autoRotateEnabled;
    controls.autoRotateSpeed = 1.05;
  });

  camBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = views[currentMode].cameraPresets?.[btn.dataset.cam];
      if (preset) {
        animateCameraTo(preset.pos, preset.target);
        camBtns.forEach((b) => b.classList.toggle('active', b === btn));
      }
    });
  });
  resetViewBtn.addEventListener('click', () => {
    const def = views[currentMode].defaultCamera;
    animateCameraTo(def.pos, def.target);
    camBtns.forEach((b) => b.classList.toggle('active', b.dataset.cam === 'iso'));
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Render Loop
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    if (Math.abs(explodeTarget - explodeCurrent) > 0.0005) {
      explodeCurrent += (explodeTarget - explodeCurrent) * Math.min(1, dt * 8.5);
      views[currentMode].setExplode(explodeCurrent);
      bandwidthOverlay.setExplode(explodeCurrent);
      if (selectedObject) selectionBox.setFromObject(selectedObject);
    }

    if (camAnim) {
      const elapsed = performance.now() - camAnim.startTime;
      const t = Math.min(1, elapsed / camAnim.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
      controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
      if (t >= 1) camAnim = null;
    }

    if (views[currentMode].update) views[currentMode].update(dt, flow1Enabled, flow2Enabled);
    controls.update();
    renderer.render(scene, camera);
    updateCalloutPositions();
    bandwidthOverlay.update(dt, camera);
  }

  switchMode(defaultMode);
  animate();
}
