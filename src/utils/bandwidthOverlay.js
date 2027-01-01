import * as THREE from 'three';
import { BANDWIDTH_LINKS } from '../data/gb300Encyclopedia.js';

// 3D Interconnect Bandwidth Overlay Engine:
// Renders luminous curved 3D interconnect arcs, glowing endpoint spheres, animated bidirectional data pulses,
// and floating neon 2D-projected Bandwidth Badges showing exact official speeds (TB/s, GB/s, Gb/s, kW).

export class BandwidthOverlay {
  constructor(scene, containerEl) {
    this.scene = scene;
    this.containerEl = containerEl;
    this.root = new THREE.Group();
    this.root.name = 'Bandwidth_Overlay_Root';
    this.root.visible = false;
    this.scene.add(this.root);

    this.enabled = false;
    this.activeMode = 'rack';
    this.activeFilter = 'all'; // 'all' | 'nvlink' | 'network' | 'memory' | 'power'
    this.explodeAmount = 0;
    this.entries = []; // { def, line, startDot, endDot, packets[], badgeEl, midPos, curve }
    this._projVec = new THREE.Vector3();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.root.visible = enabled;
    this.containerEl.style.display = enabled ? 'block' : 'none';
  }

  setFilter(filter) {
    this.activeFilter = filter || 'all';
    this._applyFilterVisibility();
  }

  _applyFilterVisibility() {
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

    const defs = BANDWIDTH_LINKS[mode] || [];
    const dotGeo = new THREE.SphereGeometry(0.022, 12, 12);
    const packetGeo = new THREE.SphereGeometry(0.018, 10, 10);

    for (const def of defs) {
      const color = new THREE.Color(def.color);
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.88,
        depthTest: false
      });

      const startDot = new THREE.Mesh(dotGeo, mat);
      const endDot = new THREE.Mesh(dotGeo, mat);
      startDot.renderOrder = 20;
      endDot.renderOrder = 20;
      this.root.add(startDot, endDot);

      // 2 bidirectional animated packets per link
      const packets = [];
      const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false });
      for (let k = 0; k < 2; k++) {
        const pm = new THREE.Mesh(packetGeo, pMat);
        pm.renderOrder = 22;
        this.root.add(pm);
        packets.push({ mesh: pm, t: k * 0.5, dir: k === 0 ? 1 : -1 });
      }

      // Floating neon bandwidth pill badge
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
        color,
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
    this._applyFilterVisibility();
  }

  setExplode(explodeAmount) {
    if (Math.abs(explodeAmount - this.explodeAmount) < 0.001 && this.entries.every((e) => e.curve)) {
      return;
    }
    this.explodeAmount = explodeAmount;
    this._rebuildCurves(explodeAmount);
    this._applyFilterVisibility();
  }

  _rebuildCurves(a) {
    const pStart = new THREE.Vector3();
    const pEnd = new THREE.Vector3();
    const pCtrl = new THREE.Vector3();

    for (const item of this.entries) {
      const { def } = item;
      pStart.copy(def.from).addScaledVector(def.fromOff, a);
      pEnd.copy(def.to).addScaledVector(def.toOff, a);
      pCtrl.copy(pStart).add(pEnd).multiplyScalar(0.5).add(def.arcVec);

      item.curve = new THREE.QuadraticBezierCurve3(pStart.clone(), pCtrl.clone(), pEnd.clone());
      item.curve.getPoint(0.5, item.midPos);

      item.startDot.position.copy(pStart);
      item.endDot.position.copy(pEnd);

      if (item.tubeMesh) {
        this.root.remove(item.tubeMesh);
        item.tubeMesh.geometry.dispose();
      }
      const radius = this.activeMode === 'dual' ? 0.015 : 0.011;
      const geo = new THREE.TubeGeometry(item.curve, 24, radius, 8, false);
      const mesh = new THREE.Mesh(geo, item.tubeMat);
      mesh.renderOrder = 19;
      mesh.visible = this.activeFilter === 'all' || !item.def.group || item.def.group === this.activeFilter;
      this.root.add(mesh);
      item.tubeMesh = mesh;
    }
  }

  update(dt, camera) {
    if (!this.enabled) return;

    const w = window.innerWidth;
    const h = window.innerHeight;

    for (const item of this.entries) {
      if (!item.curve) continue;
      for (const p of item.packets) {
        p.t = (p.t + dt * 0.55 * p.dir + 1) % 1;
        item.curve.getPoint(p.t, p.mesh.position);
      }

      // Project 3D midpoint to 2D screen badge
      this._projVec.copy(item.midPos).project(camera);
      if (this._projVec.z > 1) {
        item.badgeEl.style.opacity = '0';
        continue;
      }
      const sx = (this._projVec.x * 0.5 + 0.5) * w;
      const sy = (-this._projVec.y * 0.5 + 0.5) * h;

      const inSafe = sx > 286 && sx < w - 344 && sy > 74 && sy < h - 76;
      item.badgeEl.style.left = `${sx}px`;
      item.badgeEl.style.top = `${sy}px`;
      item.badgeEl.style.opacity = inSafe ? '1' : '0.18';
    }
  }

  _clear() {
    for (const item of this.entries) {
      if (item.tubeMesh) {
        this.root.remove(item.tubeMesh);
        item.tubeMesh.geometry.dispose();
      }
      this.root.remove(item.startDot, item.endDot);
      for (const p of item.packets) {
        this.root.remove(p.mesh);
      }
      item.tubeMat.dispose();
    }
    this.entries = [];
    this.containerEl.innerHTML = '';
  }
}
