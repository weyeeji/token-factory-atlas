import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { RACK_HIERARCHY, COMPONENT_SPECS, SUBPART_SPECS } from './data/gb300Specs.js';
import { PART_GUIDE } from './data/learningGuide.js';
import { createMaterials } from './utils/materials.js';
import { BandwidthOverlay } from './utils/bandwidthOverlay.js';
import { initEncyclopediaModal } from './utils/encyclopediaModal.js';
import { buildRackModel } from './models/rackModel.js';
import { buildDualRackCluster } from './models/dualRackCluster.js';
import { buildComputeTrayDetail } from './models/computeTrayDetail.js';
import {
  buildSwitchTrayDetail,
  buildCartridgeDetail,
  buildPowerShelfDetail,
  buildCoolingBbuDetail
} from './models/subAssemblyDetails.js';

// =============================================================================
// 1. THREE.JS STUDIO SCENE SETUP
// =============================================================================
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

// Studio Environment Reflections (makes copper, gold, brushed metal & silicon look photorealistic)
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.78;

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.05, 60);
camera.position.set(2.35, 1.55, 2.55);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 0.7;
controls.maxDistance = 14.5;
controls.maxPolarAngle = Math.PI * 0.56;
controls.target.set(0, 1.22, 0);

// Studio 3-Point Hardware Lighting
const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.45);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
keyLight.position.set(4.5, 6.5, 5.0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 20;
keyLight.shadow.camera.left = -3.5;
keyLight.shadow.camera.right = 3.5;
keyLight.shadow.camera.top = 3.5;
keyLight.shadow.camera.bottom = -3.5;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimCopperLight = new THREE.DirectionalLight(0xffb478, 1.25);
rimCopperLight.position.set(-4.0, 3.2, -4.5);
scene.add(rimCopperLight);

const coolFillLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
coolFillLight.position.set(3.5, 2.0, -3.5);
scene.add(coolFillLight);

// Subtle Engineering Studio Floor Grid
const floorGroup = new THREE.Group();
const gridHelper = new THREE.GridHelper(12, 30, 0x26432b, 0x162233);
gridHelper.position.y = -0.002;
gridHelper.material.transparent = true;
gridHelper.material.opacity = 0.48;
floorGroup.add(gridHelper);

const shadowPlane = new THREE.Mesh(
  new THREE.CircleGeometry(5.5, 64),
  new THREE.MeshStandardMaterial({ color: 0x080d15, roughness: 0.85, metalness: 0.2 })
);
shadowPlane.rotation.x = -Math.PI / 2;
shadowPlane.position.y = -0.005;
shadowPlane.receiveShadow = true;
floorGroup.add(shadowPlane);
scene.add(floorGroup);

// =============================================================================
// 2. BUILD ALL 3D MODELS (RACK + 5 EXPLODED SUB-ASSEMBLIES)
// =============================================================================
const mats = createMaterials();

const views = {
  rack: buildRackModel(mats),
  dual: buildDualRackCluster(mats),
  compute: buildComputeTrayDetail(mats),
  switch: buildSwitchTrayDetail(mats),
  cartridge: buildCartridgeDetail(mats),
  power: buildPowerShelfDetail(mats),
  cooling: buildCoolingBbuDetail(mats)
};

for (const key of Object.keys(views)) {
  views[key].root.visible = false;
  scene.add(views[key].root);
}

// High-tech CAD Bounding Box Selection Highlight Helper
const selectionBox = new THREE.Box3();
const selectionHelper = new THREE.Box3Helper(selectionBox, 0x95e600);
selectionHelper.visible = false;
scene.add(selectionHelper);

// 3D Interconnect Bandwidth Overlay + Official Encyclopedia Modal (with live 3D tour jumps!)
const bandwidthOverlay = new BandwidthOverlay(scene, bandwidthLayer);
const encyclopediaModal = initEncyclopediaModal((action) => {
  if (action.mode) switchMode(action.mode);
  if (typeof action.explode === 'number') setExplodeTarget(action.explode);
  if (typeof action.bandwidth === 'boolean') {
    toggleBandwidth.checked = action.bandwidth;
    bandwidthOverlay.setEnabled(action.bandwidth);
    if (action.bandwidth) {
      calloutsEnabled = false;
      toggleCallouts.checked = false;
    } else {
      calloutsEnabled = true;
      toggleCallouts.checked = true;
    }
  }
});

// =============================================================================
// 3. APP STATE & CAMERA ANIMATION
// =============================================================================
let currentMode = 'rack';
let selectedPartId = null;
let selectedObject = null;

let explodeTarget = 0;
let explodeCurrent = 0;

let xrayEnabled = false;
let coolantFlowEnabled = true;
let nvlinkFlowEnabled = true;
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

// Cancel automatic camera glide if user grabs mouse/wheel
controls.addEventListener('start', () => {
  camAnim = null;
});

// =============================================================================
// 4. DOM REFERENCES & HUD RENDERING
// =============================================================================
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

const MODE_ROOT_SPEC = {
  rack: 'rack_overview',
  dual: 'dual_rack_overview',
  compute: 'compute_tray',
  switch: 'switch_tray',
  cartridge: 'nvlink_spine',
  power: 'power_shelf',
  cooling: 'cooling_manifold'
};

function renderLeftList() {
  hierarchyListEl.innerHTML = '';

  if (currentMode === 'rack') {
    leftListTitle.textContent = '48U 机柜架构层级 (点击定位)';
    for (const item of RACK_HIERARCHY) {
      const div = document.createElement('div');
      div.className = `hier-item${selectedPartId === item.id ? ' active' : ''}`;
      div.innerHTML = `
        <div class="hier-left">
          <span class="hier-color" style="background:${item.color}"></span>
          <div style="min-width:0">
            <div class="hier-name">${item.name}</div>
            <div class="hier-meta">${item.short}</div>
          </div>
        </div>
        <span class="hier-tag">${item.uRange}</span>
      `;
      div.addEventListener('click', () => {
        selectPartById(item.id, item.specKey);
        if (item.id === 'nvlink_spine' || item.id === 'dc_busbar' || item.id === 'cooling_manifold') {
          const preset = views.rack.cameraPresets.rear;
          animateCameraTo(preset.pos, preset.target);
        }
      });
      div.addEventListener('dblclick', () => {
        if (item.targetMode && item.targetMode !== 'rack') {
          switchMode(item.targetMode);
        }
      });
      hierarchyListEl.appendChild(div);
    }
  } else {
    const modeSpec = COMPONENT_SPECS[MODE_ROOT_SPEC[currentMode]];
    leftListTitle.textContent = '当前组件拆解清单 (点击高亮)';
    const subList = modeSpec?.subparts || [];
    for (const sp of subList) {
      const div = document.createElement('div');
      div.className = `hier-item${selectedPartId === sp.id ? ' active' : ''}`;
      div.innerHTML = `
        <div class="hier-left">
          <span class="hier-color" style="background:#76b900"></span>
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
  const resolvedKey = SUBPART_SPECS[specKey]
    ? specKey
    : COMPONENT_SPECS[specKey]
      ? specKey
      : MODE_ROOT_SPEC[currentMode];
  const data = SUBPART_SPECS[resolvedKey] || COMPONENT_SPECS[resolvedKey];
  if (!data) return;

  inspCategory.textContent = data.category;
  inspTitle.textContent = data.title;
  inspSubtitle.textContent = data.subtitle;

  inspSpecs.innerHTML = (data.specs || [])
    .map(
      (s) => `
      <div class="spec-card">
        <div class="spec-k">${s.k}</div>
        <div class="spec-v">${s.v}</div>
      </div>`
    )
    .join('');

  // Structured 3-tier explanation: 💡 Plain Beginner Analogy + Visual Micro-Flow + Collapsible 🔬 Master Deep-Dive
  const guide = PART_GUIDE[resolvedKey];
  if (guide) {
    const flowHtml = (guide.flow || [])
      .map(
        (node, i) => `
        <span class="mf-node" style="border-color:${node.c}88;color:${node.c};background:${node.c}16">${node.t}</span>
        ${i < guide.flow.length - 1 ? '<span class="mf-arrow">→</span>' : ''}`
      )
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
    inspDesc.textContent = data.desc;
  }

  // Subparts list in right panel
  const rootSpec = COMPONENT_SPECS[MODE_ROOT_SPEC[currentMode]];
  const subparts = data.subparts && data.subparts.length > 0 ? data.subparts : (currentMode !== 'rack' ? rootSpec.subparts : []);

  if (subparts && subparts.length > 0) {
    inspSubpartsWrap.style.display = 'block';
    inspSubparts.innerHTML = '';
    for (const sp of subparts) {
      const btn = document.createElement('button');
      btn.className = `subpart-btn${selectedPartId === sp.id ? ' active' : ''}`;
      btn.innerHTML = `
        <div>
          <div class="sp-name">${sp.name}</div>
          <div class="sp-detail">${sp.detail}</div>
        </div>
        <span class="sp-arrow">→</span>
      `;
      btn.addEventListener('click', () => {
        if (currentMode === 'rack' && sp.mode) {
          switchMode(sp.mode);
        } else {
          selectPartById(sp.id, sp.id);
        }
      });
      inspSubparts.appendChild(btn);
    }
  } else {
    inspSubpartsWrap.style.display = 'none';
  }

  // Action buttons in footer
  inspActions.innerHTML = '';
  if (currentMode === 'rack') {
    const targetMode = data.actionMode || 'compute';
    const label = data.actionLabel || '❖ 打开计算托盘 & 主板爆炸图';
    const cta = document.createElement('button');
    cta.className = 'cta-btn';
    cta.textContent = label;
    cta.addEventListener('click', () => switchMode(targetMode));
    const specsBtn = document.createElement('button');
    specsBtn.className = 'cta-btn secondary';
    specsBtn.style.flex = '0 0 auto';
    specsBtn.style.padding = '10px';
    specsBtn.textContent = '📊 详细参数';
    specsBtn.addEventListener('click', () => encyclopediaModal.open('compute'));

    inspActions.appendChild(specsBtn);
    inspActions.appendChild(cta);
  } else {
    const backBtn = document.createElement('button');
    backBtn.className = 'cta-btn secondary';
    backBtn.textContent = '← 返回 48U 整机柜';
    backBtn.addEventListener('click', () => switchMode('rack'));

    const explodeBtn = document.createElement('button');
    explodeBtn.className = 'cta-btn';
    explodeBtn.textContent = explodeTarget > 0.5 ? '合拢装配 0%' : '全爆炸展开 100%';
    explodeBtn.addEventListener('click', () => {
      setExplodeTarget(explodeTarget > 0.5 ? 0 : 1);
      renderInspector(specKey);
    });

    inspActions.appendChild(backBtn);
    inspActions.appendChild(explodeBtn);
  }
}

// =============================================================================
// 5. 3D PROJECTED CALLOUT PINS
// =============================================================================
let calloutElements = [];

function rebuildCalloutPins() {
  calloutsLayer.innerHTML = '';
  calloutElements = [];
  const activeView = views[currentMode];
  if (!activeView || !activeView.callouts) return;

  for (const c of activeView.callouts) {
    const pin = document.createElement('div');
    pin.className = 'callout-pin';
    pin.innerHTML = `
      <div class="callout-tag">
        <span class="pin-dot"></span>
        <span>${c.label}</span>
      </div>
      <div class="callout-stem"></div>
      <div class="callout-anchor"></div>
    `;
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      if (currentMode === 'rack' && c.mode) {
        if (selectedPartId === c.id) {
          switchMode(c.mode);
        } else {
          selectPartById(c.id, c.specKey);
        }
      } else {
        selectPartById(c.id, c.specKey);
      }
    });
    pin.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      if (currentMode === 'rack' && c.mode) {
        switchMode(c.mode);
      }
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

    // Keep pins softly hidden if behind the left/right HUD panels
    const inSafeZone = sx > 290 && sx < w - 348 && sy > 74 && sy < h - 76;
    item.el.style.left = `${sx}px`;
    item.el.style.top = `${sy}px`;
    item.el.style.opacity = inSafeZone ? '1' : '0.22';
    item.el.style.pointerEvents = inSafeZone ? 'auto' : 'none';
    item.el.classList.toggle('active', selectedPartId === item.def.id);
  }
}

// =============================================================================
// 6. SELECTION & MODE SWITCHING
// =============================================================================
function selectPartById(partId, specKey) {
  selectedPartId = partId;
  const activeView = views[currentMode];
  const group = activeView.interactiveGroups.get(partId) || null;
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
  renderInspector(MODE_ROOT_SPEC[currentMode]);
}

function setExplodeTarget(val01) {
  explodeTarget = THREE.MathUtils.clamp(val01, 0, 1);
  const pct = Math.round(explodeTarget * 100);
  explodeSlider.value = String(pct);
  explodePctEl.textContent = `${pct}%`;

  explodePresetBtns.forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.explode) === pct);
  });
}

function switchMode(mode) {
  if (!views[mode]) return;
  currentMode = mode;

  for (const key of Object.keys(views)) {
    views[key].root.visible = key === mode;
  }

  // Adjust floor height for rack/dual-rack row vs tabletop component studio workbench
  floorGroup.position.y = (mode === 'rack' || mode === 'dual') ? 0 : -0.95;

  // Update top tabs
  modeTabBtns.forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === mode));

  // Dynamically update top metric pills between single-rack (72 GPU) and dual-rack (144 GPU)
  const metricsEl = document.querySelector('.top-metrics');
  if (metricsEl) {
    if (mode === 'dual') {
      metricsEl.innerHTML = `
        <div class="metric-pill"><span class="m-val">144</span><span class="m-lbl">B300 GPU</span></div>
        <div class="metric-pill"><span class="m-val">72</span><span class="m-lbl">Grace CPU</span></div>
        <div class="metric-pill"><span class="m-val">41.4 TB</span><span class="m-lbl">HBM3e</span></div>
        <div class="metric-pill"><span class="m-val">115.2 Tb/s</span><span class="m-lbl">800G IB</span></div>
        <div class="metric-pill accent"><span class="m-val">284 kW</span><span class="m-lbl">CDU 并联</span></div>
      `;
    } else {
      metricsEl.innerHTML = `
        <div class="metric-pill"><span class="m-val">72</span><span class="m-lbl">B300 GPU</span></div>
        <div class="metric-pill"><span class="m-val">36</span><span class="m-lbl">Grace CPU</span></div>
        <div class="metric-pill"><span class="m-val">1.44 EF</span><span class="m-lbl">FP4 算力</span></div>
        <div class="metric-pill"><span class="m-val">20.7 TB</span><span class="m-lbl">HBM3e</span></div>
        <div class="metric-pill accent"><span class="m-val">142 kW</span><span class="m-lbl">90% 液冷</span></div>
      `;
    }
  }

  // Clear previous selection
  selectedPartId = null;
  selectedObject = null;
  selectionHelper.visible = false;

  // Reset explode cleanly: Rack & Dual-Rack start assembled (0%), Component studio smoothly explodes open!
  const targetExp = (mode === 'rack' || mode === 'dual') ? 0 : (views[mode].defaultExplode ?? 0.72);
  explodeCurrent = 0;
  views[mode].setExplode(0);
  views[mode].setXRay(xrayEnabled);
  setExplodeTarget(targetExp);

  // Move camera to default studio framing for that mode
  const defCam = views[mode].defaultCamera;
  animateCameraTo(defCam.pos, defCam.target, 760);

  camBtns.forEach((b) => b.classList.toggle('active', b.dataset.cam === 'iso'));

  rebuildCalloutPins();
  bandwidthOverlay.setMode(mode, 0);
  renderLeftList();
  renderInspector(MODE_ROOT_SPEC[mode]);
}

// =============================================================================
// 7. RAYCASTING (HOVER TOOLTIP, SINGLE CLICK SELECT, DOUBLE CLICK DRILL-DOWN)
// =============================================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

function getHitInteractive(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const activeRoot = views[currentMode].root;
  const hits = raycaster.intersectObject(activeRoot, true);

  for (const h of hits) {
    if (h.object.userData && h.object.userData.partId) {
      return h.object.userData;
    }
  }
  return null;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointermove', (e) => {
  const hit = getHitInteractive(e.clientX, e.clientY);
  if (hit) {
    renderer.domElement.style.cursor = 'pointer';
    hoverTooltip.classList.remove('hidden');
    hoverTooltip.style.left = `${e.clientX + 16}px`;
    hoverTooltip.style.top = `${e.clientY + 16}px`;
    hoverTooltip.innerHTML = `
      <div class="tt-title">${hit.label}</div>
      <div class="tt-sub">${hit.subLabel || '点击查看详细参数'}</div>
    `;
  } else {
    renderer.domElement.style.cursor = 'grab';
    hoverTooltip.classList.add('hidden');
  }
});

renderer.domElement.addEventListener('click', (e) => {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return; // Ignore orbit drag release

  const hit = getHitInteractive(e.clientX, e.clientY);
  if (hit) {
    selectPartById(hit.partId, hit.specKey);
  } else {
    clearSelection();
  }
});

renderer.domElement.addEventListener('dblclick', (e) => {
  const hit = getHitInteractive(e.clientX, e.clientY);
  if (hit && currentMode === 'rack' && hit.targetMode && hit.targetMode !== 'rack') {
    switchMode(hit.targetMode);
  }
});

// =============================================================================
// 8. UI EVENT LISTENERS
// =============================================================================
modeTabBtns.forEach((btn) => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});

explodeSlider.addEventListener('input', (e) => {
  const pct = Number(e.target.value);
  setExplodeTarget(pct / 100);
});

explodePresetBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    setExplodeTarget(Number(btn.dataset.explode) / 100);
  });
});

toggleBandwidth.addEventListener('change', (e) => {
  const on = e.target.checked;
  bandwidthOverlay.setEnabled(on);
  // Auto-hide normal structural callouts when Bandwidth Map turns ON to prevent overlapping text
  if (on && calloutsEnabled) {
    calloutsEnabled = false;
    toggleCallouts.checked = false;
  } else if (!on && !calloutsEnabled) {
    calloutsEnabled = true;
    toggleCallouts.checked = true;
  }
});

// 3D Bandwidth Layer Subsystem Filter Pills (All / NVLink / CX-8 & PCIe / Memory & C2C / Power & Cooling)
const bwFilterBtns = document.querySelectorAll('[data-bw-filter]');
bwFilterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const filter = btn.dataset.bwFilter;
    bwFilterBtns.forEach((b) => b.classList.toggle('active', b === btn));
    if (!toggleBandwidth.checked) {
      toggleBandwidth.checked = true;
      bandwidthOverlay.setEnabled(true);
      calloutsEnabled = false;
      toggleCallouts.checked = false;
    }
    bandwidthOverlay.setFilter(filter);
  });
});

toggleXray.addEventListener('change', (e) => {
  xrayEnabled = e.target.checked;
  views[currentMode].setXRay(xrayEnabled);
});

toggleCoolant.addEventListener('change', (e) => {
  coolantFlowEnabled = e.target.checked;
});

toggleNvlink.addEventListener('change', (e) => {
  nvlinkFlowEnabled = e.target.checked;
});

toggleCallouts.addEventListener('change', (e) => {
  calloutsEnabled = e.target.checked;
});

toggleAutorotate.addEventListener('change', (e) => {
  autoRotateEnabled = e.target.checked;
  controls.autoRotate = autoRotateEnabled;
  controls.autoRotateSpeed = 1.1;
});

camBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const presetKey = btn.dataset.cam;
    const preset = views[currentMode].cameraPresets?.[presetKey];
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

// =============================================================================
// 9. MAIN RENDER LOOP
// =============================================================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  // Smooth Explode Animation
  if (Math.abs(explodeTarget - explodeCurrent) > 0.0005) {
    explodeCurrent += (explodeTarget - explodeCurrent) * Math.min(1, dt * 8.5);
    views[currentMode].setExplode(explodeCurrent);
    bandwidthOverlay.setExplode(explodeCurrent);
    if (selectedObject) {
      selectionBox.setFromObject(selectedObject);
    }
  }

  // Smooth Camera Glide
  if (camAnim) {
    const elapsed = performance.now() - camAnim.startTime;
    const t = Math.min(1, elapsed / camAnim.duration);
    const ease = 1 - Math.pow(1 - t, 3); // Cubic ease-out
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    if (t >= 1) camAnim = null;
  }

  // Update Active Model Dynamic Effects (Coolant Drops / NVLink Data Pulses)
  views[currentMode].update(dt, coolantFlowEnabled, nvlinkFlowEnabled);

  controls.update();
  renderer.render(scene, camera);
  updateCalloutPositions();
  bandwidthOverlay.update(dt, camera);
}

// Start in Full 48U Rack Mode
switchMode('rack');
animate();
