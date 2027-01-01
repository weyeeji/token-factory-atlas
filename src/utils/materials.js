import * as THREE from 'three';

// Procedural high-res CanvasTextures to accurately mimic real NVIDIA GB300 NVL72 hardware:
// - Bianca multi-layer dark emerald/obsidian HDI PCB with gold traces & silkscreen
// - Blackwell Ultra B300 dual-reticle silicon dies + 8x HBM3e stacks
// - Grace CPU laser-etched nickel heatspreader
// - NVIDIA DGX Gold / Obsidian brushed metal & honeycomb louver front bezel
// - Copper micro-channel cold plates & braided twinax copper cable spine

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

export function createPCBTexture() {
  const { canvas, ctx } = makeCanvas(1024, 1024);
  // Deep dark teal-green enterprise HDI PCB solder mask (authentic NVIDIA Bianca look)
  ctx.fillStyle = '#07221d';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle fiberglass weave grid
  ctx.strokeStyle = 'rgba(20, 95, 78, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 1024; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
  }

  // Dense copper/gold differential pairs (NVLink-C2C & PCIe Gen6 buses)
  ctx.strokeStyle = 'rgba(180, 148, 65, 0.42)';
  ctx.lineWidth = 1.6;
  for (let bus = 0; bus < 6; bus++) {
    const startX = 90 + bus * 165;
    for (let lane = 0; lane < 10; lane++) {
      const x = startX + lane * 5;
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 360);
      ctx.lineTo(x + 28, 390);
      ctx.lineTo(x + 28, 680);
      ctx.lineTo(x, 710);
      ctx.lineTo(x, 980);
      ctx.stroke();
    }
  }

  // Horizontal high-speed buses
  ctx.strokeStyle = 'rgba(16, 150, 115, 0.38)';
  ctx.lineWidth = 1.4;
  for (let y = 120; y < 920; y += 22) {
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(420, y);
    ctx.lineTo(445, y + 18);
    ctx.lineTo(980, y + 18);
    ctx.stroke();
  }

  // Gold via arrays & SMD pad clusters
  ctx.fillStyle = '#d4af37';
  for (let gx = 48; gx < 980; gx += 64) {
    for (let gy = 48; gy < 980; gy += 64) {
      ctx.beginPath();
      ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx + 10, gy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Silkscreen markings
  ctx.fillStyle = 'rgba(230, 240, 238, 0.72)';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('NVIDIA GB300 BIANCA REV 3.0  //  BLACKWELL ULTRA HDI-24L', 42, 42);
  ctx.font = '13px monospace';
  ctx.fillText('NVLINK-C2C 900GB/S  |  50V DC VRM BUS  |  PCIE GEN6', 42, 995);

  // White silkscreen component outlines
  ctx.strokeStyle = 'rgba(220, 235, 232, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 20, 976, 984);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createGraceChipTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  // Brushed nickel IHS
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#cfd6df');
  grad.addColorStop(0.5, '#9ea8b5');
  grad.addColorStop(1, '#c3ccd6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal brushed lines
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  for (let y = 0; y < 512; y += 3) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }

  // Border groove
  ctx.strokeStyle = '#5a6573';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 464, 464);

  // Laser etched text
  ctx.fillStyle = '#2d3748';
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('NVIDIA', 256, 195);
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('GRACE', 256, 265);
  ctx.font = '600 22px monospace';
  ctx.fillText('72-CORE ARM NEOVERSE V2', 256, 325);
  ctx.font = '18px monospace';
  ctx.fillText('NVLINK-C2C  900 GB/s', 256, 365);

  // Pin-1 golden triangle
  ctx.fillStyle = '#d4af37';
  ctx.beginPath();
  ctx.moveTo(42, 42);
  ctx.lineTo(86, 42);
  ctx.lineTo(42, 86);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createB300DieTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  // Iridescent dark silicon wafer sheen
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#101828');
  grad.addColorStop(0.3, '#1e2c44');
  grad.addColorStop(0.55, '#132a36');
  grad.addColorStop(0.8, '#201e3c');
  grad.addColorStop(1, '#0d1422');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Micro SM / Tensor Core die grid
  ctx.strokeStyle = 'rgba(120, 210, 255, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 20; x < 492; x += 24) {
    ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, 492); ctx.stroke();
  }
  for (let y = 20; y < 492; y += 24) {
    ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(492, y); ctx.stroke();
  }

  // Subtle die blocks
  ctx.fillStyle = 'rgba(118, 185, 0, 0.12)';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillRect(36 + col * 112, 36 + row * 112, 92, 92);
    }
  }

  ctx.fillStyle = 'rgba(225, 240, 255, 0.78)';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px monospace';
  ctx.fillText('BLACKWELL', 256, 232);
  ctx.font = 'bold 46px monospace';
  ctx.fillStyle = '#95e600';
  ctx.fillText('ULTRA B300', 256, 288);
  ctx.fillStyle = 'rgba(190, 215, 240, 0.72)';
  ctx.font = '18px monospace';
  ctx.fillText('TSMC 4NP · 10 TB/s NV-HBI', 256, 330);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createCopperBrushTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#c86f3e');
  grad.addColorStop(0.5, '#e28b58');
  grad.addColorStop(1, '#b65e30');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Machined micro-channel milling lines
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,220,190,0.08)' : 'rgba(60,20,5,0.08)';
    ctx.fillRect(0, y, 512, 2);
  }

  // CNC chamfer border
  ctx.strokeStyle = 'rgba(255,215,180,0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, 480, 480);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createBezelGridTexture() {
  const { canvas, ctx } = makeCanvas(512, 256);
  ctx.fillStyle = '#12171f';
  ctx.fillRect(0, 0, 512, 256);

  // Iconic NVIDIA faceted dark geometric vent mesh
  ctx.fillStyle = '#06080c';
  for (let y = 14; y < 242; y += 18) {
    for (let x = 14; x < 498; x += 22) {
      const offset = ((y / 18) % 2) * 11;
      ctx.beginPath();
      ctx.moveTo(x + offset, y);
      ctx.lineTo(x + offset + 12, y);
      ctx.lineTo(x + offset + 6, y + 11);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBadgeTexture(text, subText = 'GB300 NVL72', accent = '#76b900') {
  const { canvas, ctx } = makeCanvas(512, 128);
  ctx.fillStyle = '#0c1118';
  ctx.fillRect(0, 0, 512, 128);

  // Gold top/bottom pinstripes (DGX signature)
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(0, 0, 512, 6);
  ctx.fillRect(0, 122, 512, 6);

  // Left accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(18, 22, 10, 84);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(text, 46, 66);

  ctx.fillStyle = '#d4af37';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(subText, 48, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createCustomChipTexture(brand, title, line1, line2, accent = '#76b900', metallic = true) {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  if (metallic) {
    grad.addColorStop(0, '#cfd6df');
    grad.addColorStop(0.5, '#9ea8b5');
    grad.addColorStop(1, '#c3ccd6');
  } else {
    grad.addColorStop(0, '#101828');
    grad.addColorStop(0.5, '#1d2b40');
    grad.addColorStop(1, '#0d1422');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = metallic ? '#5a6573' : accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 464, 464);

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(42, 42); ctx.lineTo(90, 42); ctx.lineTo(42, 90);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = metallic ? '#1e293b' : '#e2e8f0';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(brand, 256, 178);

  ctx.fillStyle = metallic ? '#0f172a' : accent;
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(title, 256, 248);

  ctx.fillStyle = metallic ? '#334155' : '#cbd5e1';
  ctx.font = '600 22px monospace';
  ctx.fillText(line1, 256, 315);
  ctx.font = '18px monospace';
  ctx.fillText(line2, 256, 355);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createMaterials() {
  const pcbTex = createPCBTexture();
  const graceTex = createGraceChipTexture();
  const b300Tex = createB300DieTexture();
  const copperTex = createCopperBrushTexture();
  const bezelTex = createBezelGridTexture();
  const rackHeaderTex = createBadgeTexture('NVIDIA', 'DGX GB300 NVL72 · 48U MGX', '#76b900');

  return {
    rackFrame: new THREE.MeshStandardMaterial({
      color: 0x12161e,
      metalness: 0.78,
      roughness: 0.36
    }),
    rackFrameXray: new THREE.MeshPhysicalMaterial({
      color: 0x263549,
      metalness: 0.2,
      roughness: 0.2,
      transparent: true,
      opacity: 0.16,
      depthWrite: false
    }),
    brushedDarkMetal: new THREE.MeshStandardMaterial({
      color: 0x1e2530,
      metalness: 0.82,
      roughness: 0.32
    }),
    chassisSteel: new THREE.MeshStandardMaterial({
      color: 0x525d6b,
      metalness: 0.86,
      roughness: 0.28
    }),
    chassisCover: new THREE.MeshStandardMaterial({
      color: 0x2a3340,
      metalness: 0.78,
      roughness: 0.34
    }),
    nvGold: new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.92,
      roughness: 0.22
    }),
    nvGreenEmissive: new THREE.MeshStandardMaterial({
      color: 0x76b900,
      emissive: 0x76b900,
      emissiveIntensity: 1.4,
      roughness: 0.3
    }),
    ledBlue: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.6,
      roughness: 0.2
    }),
    ledAmber: new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2
    }),
    copper: new THREE.MeshStandardMaterial({
      map: copperTex,
      color: 0xe69262,
      metalness: 0.92,
      roughness: 0.24
    }),
    copperWire: new THREE.MeshStandardMaterial({
      color: 0xc97846,
      metalness: 0.88,
      roughness: 0.3
    }),
    busbarSilverCopper: new THREE.MeshStandardMaterial({
      color: 0xd9a85b,
      metalness: 0.94,
      roughness: 0.18
    }),
    pcbBianca: new THREE.MeshStandardMaterial({
      map: pcbTex,
      metalness: 0.25,
      roughness: 0.42
    }),
    pcbSwitch: new THREE.MeshStandardMaterial({
      map: pcbTex,
      color: 0x8ccfb5,
      metalness: 0.28,
      roughness: 0.4
    }),
    graceIHS: new THREE.MeshStandardMaterial({
      map: graceTex,
      metalness: 0.86,
      roughness: 0.24
    }),
    b300Die: new THREE.MeshStandardMaterial({
      map: b300Tex,
      metalness: 0.72,
      roughness: 0.16
    }),
    b300Substrate: new THREE.MeshStandardMaterial({
      color: 0x104740,
      metalness: 0.35,
      roughness: 0.38
    }),
    hbmStack: new THREE.MeshStandardMaterial({
      color: 0x1c2536,
      metalness: 0.76,
      roughness: 0.22
    }),
    coolantBlue: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.55,
      roughness: 0.26,
      emissive: 0x0369a1,
      emissiveIntensity: 0.18
    }),
    coolantRed: new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      metalness: 0.55,
      roughness: 0.26,
      emissive: 0x9f1239,
      emissiveIntensity: 0.18
    }),
    qdSteel: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.18
    }),
    bezelVent: new THREE.MeshStandardMaterial({
      map: bezelTex,
      metalness: 0.55,
      roughness: 0.45
    }),
    rackHeader: new THREE.MeshStandardMaterial({
      map: rackHeaderTex,
      metalness: 0.4,
      roughness: 0.35
    }),
    purpleAccent: new THREE.MeshStandardMaterial({
      color: 0x6d28d9,
      metalness: 0.6,
      roughness: 0.32
    }),
    darkPlastic: new THREE.MeshStandardMaterial({
      color: 0x0f141c,
      metalness: 0.15,
      roughness: 0.65
    }),
    tealLatch: new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      metalness: 0.65,
      roughness: 0.28
    })
  };
}
