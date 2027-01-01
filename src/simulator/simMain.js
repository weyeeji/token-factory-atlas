import {
  HARDWARE_CATALOG,
  SIMULATOR_MODELS,
  simulateDeployment,
  formatNum
} from '../data/unifiedCatalog.js';

// ============================================================================
// 1. Theme Sync
// ============================================================================
function initTheme() {
  const root = document.documentElement;
  const btn = document.getElementById('btn-theme');
  const meta = document.querySelector('meta[name="theme-color"]');

  const apply = (isLight) => {
    root.classList.toggle('light', isLight);
    if (btn) btn.textContent = isLight ? '☾ 深色蓝图' : '☀ 浅色蓝图';
    if (meta) meta.setAttribute('content', isLight ? '#f4f7fb' : '#060a12');
  };

  apply(localStorage.getItem('tf_atlas_theme') === 'light');
  btn?.addEventListener('click', () => {
    const next = !root.classList.contains('light');
    localStorage.setItem('tf_atlas_theme', next ? 'light' : 'dark');
    apply(next);
  });
}

// ============================================================================
// 2. Presets & State Management
// ============================================================================
const BATCH_STEPS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512];

const PRESETS = {
  'rubin-helios': {
    modelId: 'nemotron-3-ultra-550b',
    hwA: 'vera-rubin-nvl72',
    hwB: 'amd-helios',
    precision: 'NVFP4',
    contextTokens: 131072,
    concurrency: 16
  },
  'rubin-gb300': {
    modelId: 'qwen3.8-2.4t-a95b',
    hwA: 'vera-rubin-nvl72',
    hwB: 'gb300',
    precision: 'NVFP4',
    contextTokens: 262144,
    concurrency: 32
  },
  'tpu-atlas': {
    modelId: 'deepseek-v4.1-flash',
    hwA: 'tpu-v7-ironwood',
    hwB: 'atlas-950-superpod',
    precision: 'FP8',
    contextTokens: 1048576,
    concurrency: 64
  },
  'b200-6000d': {
    modelId: 'glm-5.4',
    hwA: 'dgx-b200',
    hwB: 'rtx-pro-6000d',
    precision: 'FP8',
    contextTokens: 131072,
    concurrency: 16
  },
  'cs3-rubin': {
    modelId: 'kimi-k3.1-pro',
    hwA: 'cerebras-cs3',
    hwB: 'vera-rubin-nvl72',
    precision: 'NVFP4',
    contextTokens: 1048576,
    concurrency: 8
  }
};

function fixSubHref(relHref) {
  if (!relHref) return '../index.html';
  return relHref.startsWith('./') ? `.${relHref}` : relHref;
}

// ============================================================================
// 3. Log-Log SVG Roofline Renderer (Hardware A vs Hardware B)
// ============================================================================
function renderRooflineSVG(resA, resB) {
  const W = 940;
  const H = 370;
  const pad = { top: 28, right: 34, bottom: 52, left: 74 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  // Log-scale domains: X = AI [0.5 .. 20000] FLOPs/Byte, Y = Perf [10 .. 100000] TFLOPS/chip
  const minX = Math.log10(0.5);
  const maxX = Math.log10(20000);
  const minY = Math.log10(10);
  const maxY = Math.log10(100000);

  const sx = (ai) => {
    const v = Math.log10(Math.max(0.5, Math.min(20000, ai)));
    return pad.left + ((v - minX) / (maxX - minX)) * plotW;
  };
  const sy = (tflops) => {
    const v = Math.log10(Math.max(10, Math.min(100000, tflops)));
    return pad.top + plotH - ((v - minY) / (maxY - minY)) * plotH;
  };

  function rooflinePolyline(res) {
    const bw = res.hw.perChipHbmBwTBs; // TB/s -> perf(TFLOPS) = bw * AI
    const peak = res.perChipPeakDenseTflops; // TFLOPS
    const ridge = peak / bw;
    const pts = [];
    const xSamples = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, ridge];
    xSamples.sort((a, b) => a - b);
    xSamples.forEach((x) => {
      if (x < 0.5 || x > 20000) return;
      const perf = Math.min(peak, bw * x);
      pts.push(`${sx(x).toFixed(1)},${sy(perf).toFixed(1)}`);
    });
    return {
      points: pts.join(' '),
      ridgeX: sx(ridge),
      ridgeY: sy(peak),
      ridgeVal: ridge,
      decodePerf: Math.min(peak * res.computeEfficiency, bw * res.hbmEfficiency * res.decodeArithmeticIntensity),
      prefillPerf: Math.min(peak * res.computeEfficiency, bw * res.hbmEfficiency * res.prefillAI)
    };
  }

  const lineA = rooflinePolyline(resA);
  const lineB = rooflinePolyline(resB);

  const xTicks = [1, 10, 100, 1000, 10000];
  const yTicks = [10, 100, 1000, 10000, 50000];

  const colA = resA.hw.accent || '#76b900';
  const colB = resB.hw.accent || '#ef4444';

  const decAx = sx(resA.decodeArithmeticIntensity);
  const decAy = sy(lineA.decodePerf);
  const decBx = sx(resB.decodeArithmeticIntensity);
  const decBy = sy(lineB.decodePerf);

  const preAx = sx(resA.prefillAI);
  const preAy = sy(lineA.prefillPerf);
  const preBx = sx(resB.prefillAI);
  const preBy = sy(lineB.prefillPerf);

  return `
    <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="双硬件 Log-Log Roofline 屋脊图">
      <!-- Grid lines -->
      ${xTicks.map((t) => {
        const x = sx(t);
        return `
          <line x1="${x}" y1="${pad.top}" x2="${x}" y2="${H - pad.bottom}" stroke="currentColor" stroke-opacity="0.11" stroke-dasharray="3 4" />
          <text x="${x}" y="${H - pad.bottom + 20}" text-anchor="middle" fill="var(--muted)" font-size="11" font-family="var(--mono)">${t >= 1000 ? `${t / 1000}K` : t}</text>
        `;
      }).join('')}

      ${yTicks.map((t) => {
        const y = sy(t);
        return `
          <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="currentColor" stroke-opacity="0.11" stroke-dasharray="3 4" />
          <text x="${pad.left - 10}" y="${y + 4}" text-anchor="end" fill="var(--muted)" font-size="11" font-family="var(--mono)">${t >= 1000 ? `${t / 1000} PF` : `${t} TF`}</text>
        `;
      }).join('')}

      <!-- Axes -->
      <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${H - pad.bottom}" stroke="var(--line-strong)" stroke-width="1.5" />
      <line x1="${pad.left}" y1="${H - pad.bottom}" x2="${W - pad.right}" y2="${H - pad.bottom}" stroke="var(--line-strong)" stroke-width="1.5" />

      <text x="${pad.left + plotW / 2}" y="${H - 12}" text-anchor="middle" fill="var(--text-2)" font-size="12" font-family="var(--mono)">
        Arithmetic Intensity · 计算强度 (FLOPs / Byte, Log₁₀ Scale)
      </text>
      <text x="18" y="${pad.top + plotH / 2}" text-anchor="middle" fill="var(--text-2)" font-size="12" font-family="var(--mono)" transform="rotate(-90 18 ${pad.top + plotH / 2})">
        Per-Chip Attainable TFLOPS (Log₁₀)
      </text>

      <!-- Hardware B Roofline Envelope -->
      <polyline points="${lineB.points}" fill="none" stroke="${colB}" stroke-width="2.6" stroke-dasharray="7 4" stroke-opacity="0.9" />
      <line x1="${lineB.ridgeX}" y1="${lineB.ridgeY}" x2="${lineB.ridgeX}" y2="${H - pad.bottom}" stroke="${colB}" stroke-opacity="0.28" stroke-dasharray="2 3" />
      <circle cx="${lineB.ridgeX}" cy="${lineB.ridgeY}" r="4.5" fill="var(--bg)" stroke="${colB}" stroke-width="2.2" />

      <!-- Hardware A Roofline Envelope -->
      <polyline points="${lineA.points}" fill="none" stroke="${colA}" stroke-width="3" />
      <line x1="${lineA.ridgeX}" y1="${lineA.ridgeY}" x2="${lineA.ridgeX}" y2="${H - pad.bottom}" stroke="${colA}" stroke-opacity="0.32" stroke-dasharray="2 3" />
      <circle cx="${lineA.ridgeX}" cy="${lineA.ridgeY}" r="5" fill="var(--bg)" stroke="${colA}" stroke-width="2.4" />

      <!-- Ridge Labels -->
      <text x="${Math.min(W - pad.right - 8, lineA.ridgeX + 8)}" y="${Math.max(pad.top + 14, lineA.ridgeY - 10)}" fill="${colA}" font-size="11" font-weight="700" font-family="var(--mono)">
        A 拐点 ${lineA.ridgeVal.toFixed(0)} F/B
      </text>
      <text x="${Math.min(W - pad.right - 8, lineB.ridgeX + 8)}" y="${Math.min(H - pad.bottom - 12, lineB.ridgeY + 18)}" fill="${colB}" font-size="11" font-weight="700" font-family="var(--mono)">
        B 拐点 ${lineB.ridgeVal.toFixed(0)} F/B
      </text>

      <!-- Operating Points: Decode (Circle) & Prefill (Diamond) -->
      <line x1="${decAx}" y1="${pad.top}" x2="${decAx}" y2="${H - pad.bottom}" stroke="var(--cyan)" stroke-opacity="0.35" stroke-width="1.2" />
      <text x="${Math.min(W - 140, decAx + 6)}" y="${pad.top + 14}" fill="var(--cyan)" font-size="11" font-weight="700" font-family="var(--mono)">
        Decode B=${resA.concurrency} (AI=${resA.decodeArithmeticIntensity.toFixed(1)})
      </text>

      <circle cx="${decAx}" cy="${decAy}" r="6.5" fill="${colA}" stroke="#fff" stroke-width="1.8" />
      <circle cx="${decBx}" cy="${decBy}" r="6" fill="${colB}" stroke="#fff" stroke-width="1.8" />

      <!-- Prefill operating markers -->
      <rect x="${preAx - 5}" y="${preAy - 5}" width="10" height="10" transform="rotate(45 ${preAx} ${preAy})" fill="${colA}" stroke="#fff" stroke-width="1.6" />
      <rect x="${preBx - 5}" y="${preBy - 5}" width="10" height="10" transform="rotate(45 ${preBx} ${preBy})" fill="${colB}" stroke="#fff" stroke-width="1.6" />
      <text x="${Math.max(pad.left + 80, preAx - 8)}" y="${Math.max(pad.top + 28, preAy - 12)}" text-anchor="end" fill="var(--text-2)" font-size="10.5" font-family="var(--mono)">
        ◆ Prefill (AI≈${formatNum(resA.prefillAI, 0)})
      </text>
    </svg>
  `;
}

// ============================================================================
// 4. Compare Card Builder
// ============================================================================
function renderHardwareCard(tag, r) {
  const base = Math.max(r.deployedTotalMemGiB, r.totalMemoryGiB, 1);
  const wPct = r.hw.isWaferScale ? 0 : Math.min(100, (r.weightGiB / base) * 100);
  const kvPct = Math.min(100 - wPct, (r.totalKvGiB / base) * 100);
  const ssmPct = Math.min(100 - wPct - kvPct, (r.totalSsmGiB / base) * 100);
  const actReservePct = Math.min(100 - wPct - kvPct - ssmPct, 10);

  return `
    <article class="sim-compare-card" style="--card-accent:${r.hw.accent};">
      <div class="sim-compare-head">
        <div>
          <span class="tf-vendor-tag" style="color:${r.hw.accent};">${tag} · ${r.hw.vendor} · ${r.hw.categoryLabel}</span>
          <h2 style="margin:4px 0 2px;font-size:20px;font-weight:850;">${r.hw.name}</h2>
          <div class="mono" style="font-size:11.8px;color:var(--muted);">${r.hw.chipName} · ${r.hw.perChipMemGB}GB ${r.hw.memType} @ ${r.hw.perChipHbmBwTBs >= 1000 ? `${(r.hw.perChipHbmBwTBs / 1000).toFixed(0)} PB/s` : `${r.hw.perChipHbmBwTBs} TB/s`}</div>
        </div>
        <a class="tf-icon-btn" href="${fixSubHref(r.hw.href)}">3D 拆解 ↗</a>
      </div>

      <div class="tf-regime-badge ${r.regime}" style="margin-bottom:14px;">${r.regimeLabel}</div>

      <div class="tf-sim-metrics" style="grid-template-columns:repeat(3,minmax(0,1fr));">
        <div class="tf-sim-kpi">
          <span class="tf-sim-kpi-k">最小需卡 / 部署切片</span>
          <span class="tf-sim-kpi-v" style="color:${r.hw.accent};">${r.minChips} → ${r.deployedChips} 芯</span>
          <span class="tf-sim-kpi-sub">${r.rackFractionLabel}</span>
        </div>
        <div class="tf-sim-kpi">
          <span class="tf-sim-kpi-k">单流 Decode 理论上限</span>
          <span class="tf-sim-kpi-v" style="color:var(--nv);">${formatNum(r.decodeSingleStreamTokS, 0)} tok/s</span>
          <span class="tf-sim-kpi-sub">@ ${(r.hbmEfficiency * 100).toFixed(0)}% HBM 利用率</span>
        </div>
        <div class="tf-sim-kpi">
          <span class="tf-sim-kpi-k">系统总吞吐 (B=${r.concurrency})</span>
          <span class="tf-sim-kpi-v" style="color:var(--cyan);">${formatNum(r.systemDecodeThroughputTokS, 0)} tok/s</span>
          <span class="tf-sim-kpi-sub">单路 ${formatNum(r.perUserDecodeTokS, 1)} tok/s</span>
        </div>
        <div class="tf-sim-kpi">
          <span class="tf-sim-kpi-k">聚合显存带宽</span>
          <span class="tf-sim-kpi-v">${r.aggHbmBwTBs >= 1000 ? `${(r.aggHbmBwTBs / 1000).toFixed(1)} PB/s` : `${r.aggHbmBwTBs.toFixed(1)} TB/s`}</span>
          <span class="tf-sim-kpi-sub">有效 ${r.effHbmBwTBs >= 1000 ? `${(r.effHbmBwTBs / 1000).toFixed(1)} PB/s` : `${r.effHbmBwTBs.toFixed(1)} TB/s`}</span>
        </div>
        <div class="tf-sim-kpi">
          <span class="tf-sim-kpi-k">硬件屋脊拐点 Ridge</span>
          <span class="tf-sim-kpi-v">${r.hwRidgePoint.toFixed(0)} F/B</span>
          <span class="tf-sim-kpi-sub">稠密 ${(r.perChipPeakDenseTflops / 1000).toFixed(2)} PF/芯</span>
        </div>
        <div class="tf-sim-kpi">
          <span class="tf-sim-kpi-k">当前切片最大并发</span>
          <span class="tf-sim-kpi-v">${formatNum(r.maxConcurrentAtContext, 0)} 路</span>
          <span class="tf-sim-kpi-sub">余量 ${r.headroomGiB.toFixed(1)} GiB</span>
        </div>
      </div>

      <div class="tf-mem-bar-box">
        <div class="tf-mem-bar-head">
          <strong>显存构成 (${r.hw.isWaferScale ? `${r.deployedChips}× 44 GB 片上 SRAM` : `${r.deployedChips} 芯总计 ${r.deployedTotalMemGiB.toFixed(0)} GiB`})</strong>
          <span class="mono" style="font-size:11.5px;color:var(--muted);">权重 + KV + SSM + 10% 激活预留</span>
        </div>
        <div class="tf-stacked-bar">
          <div class="tf-bar-seg" style="width:${wPct}%;background:var(--indigo);" title="模型权重"></div>
          <div class="tf-bar-seg" style="width:${kvPct}%;background:var(--cyan);" title="KV Cache"></div>
          <div class="tf-bar-seg" style="width:${ssmPct}%;background:var(--teal);" title="O(1) SSM/DeltaNet/KDA"></div>
          <div class="tf-bar-seg" style="width:${actReservePct}%;background:var(--gold);opacity:0.65;" title="激活与图缓存预留"></div>
        </div>
        <div class="tf-bar-legend">
          <span class="tf-leg-item"><span class="tf-leg-dot" style="background:var(--indigo);"></span>权重 ${r.weightGiB.toFixed(1)} GiB</span>
          <span class="tf-leg-item"><span class="tf-leg-dot" style="background:var(--cyan);"></span>KV ${r.totalKvGiB.toFixed(2)} GiB</span>
          <span class="tf-leg-item"><span class="tf-leg-dot" style="background:var(--teal);"></span>O(1) 状态 ${r.totalSsmGiB.toFixed(2)} GiB</span>
          <span class="tf-leg-item"><span class="tf-leg-dot" style="background:var(--gold);"></span>10% 激活预留</span>
        </div>
      </div>

      ${r.fallbackPrecisionNote ? `<div class="tf-warn-banner" style="margin-top:12px;">⚠ ${r.fallbackPrecisionNote}</div>` : ''}
      ${r.cerebrasStreamingNote ? `<div class="tf-warn-banner" style="margin-top:12px;">⚡ ${r.cerebrasStreamingNote}</div>` : ''}
      <div style="margin-top:12px;font-size:12px;color:var(--muted);line-height:1.55;">
        <strong>互联与供电备注：</strong>${r.hw.scaleUpLabel} · ${r.hw.powerLabel}
      </div>
    </article>
  `;
}

// ============================================================================
// 5. Transparent Formula Audit Drawer
// ============================================================================
function renderFormulaAudit(a, b) {
  return `
    <div class="sim-formula-item">
      <h4>1. 模型权重体积 (Weights Footprint)</h4>
      <div class="sim-formula-code">Weight_GiB = Audited_HF_Size || (Total_Params × eff_bytes / 1024³)</div>
      <div class="sim-formula-note">
        当前模型 <strong>${a.model.shortName}</strong> (${a.model.totalParamsB.toFixed(2)}B 参数) 在 <strong>${a.precision}</strong> 精度下占用
        <strong class="mono">${a.weightGiB.toFixed(2)} GiB</strong>（等效 ${a.effBytesPerParam.toFixed(4)} B/param · 来源：${a.weightSource}）。
      </div>
    </div>

    <div class="sim-formula-item">
      <h4>2. KV Cache + O(1) 线性状态总显存</h4>
      <div class="sim-formula-code">State_Total = B × (Context × KV_B_per_tok / 1024³ + SSM_MiB / 1024)</div>
      <div class="sim-formula-note">
        当前 B=${a.concurrency}、Context=${formatNum(a.contextTokens, 0)} tokens：KV 单词 ${a.kvBytesPerTok.toLocaleString()} B/tok → 单路 KV ${a.perSeqKvGiB.toFixed(3)} GiB + 恒定状态 ${a.model.ssmStateMiB} MiB = <strong class="mono">${(a.totalKvGiB + a.totalSsmGiB).toFixed(2)} GiB</strong>。
      </div>
    </div>

    <div class="sim-formula-item">
      <h4>3. 最小需卡数 (Min Accelerators)</h4>
      <div class="sim-formula-code">Min_Chips = ceil((Weights + KV_Total + SSM_Total) / (0.90 × Mem_per_Chip))</div>
      <div class="sim-formula-note">
        预留 10% 显存供激活、CUDA/CANN 图与 PagedAttention 碎片：
        <strong>A (${a.hw.shortName})</strong> 需 <strong class="mono">${a.minChips}</strong> 芯（部署切片 ${a.deployedChips} 芯）；
        <strong>B (${b.hw.shortName})</strong> 需 <strong class="mono">${b.minChips}</strong> 芯（部署切片 ${b.deployedChips} 芯）。
      </div>
    </div>

    <div class="sim-formula-item">
      <h4>4. 单流 HBM Decode 理论上限 (~${(a.hbmEfficiency * 100).toFixed(0)}% 有效带宽)</h4>
      <div class="sim-formula-code">Tok/s_ceil = (Deployed_Chips × HBM_BW × η_hbm) / (Active_Weight_B + Active_KV_Read_B)</div>
      <div class="sim-formula-note">
        每步读取激活权重 ${a.activeWeightGB.toFixed(2)} GB + 活跃 KV ${a.singleSeqKvReadMB.toFixed(1)} MiB${a.model.sparseReadCapTokens ? `（稀疏注意上限 Top-${a.model.sparseReadCapTokens} tokens）` : ''}：
        <strong>A</strong> 上限 <strong class="mono">${formatNum(a.decodeSingleStreamTokS, 0)} tok/s</strong> vs <strong>B</strong> 上限 <strong class="mono">${formatNum(b.decodeSingleStreamTokS, 0)} tok/s</strong>（未计跨卡 AllReduce 通信与框架调度延迟）。
      </div>
    </div>

    <div class="sim-formula-item">
      <h4>5. Decode 计算强度 (Arithmetic Intensity)</h4>
      <div class="sim-formula-code">AI_decode = (2 × Active_Compute_Params × B) / (Active_Weight_B + B × Active_KV_Read_B)</div>
      <div class="sim-formula-note">
        在 Batch=${a.concurrency} 时，单步浮点运算量 ${(2 * a.model.activeComputeParamsB * a.concurrency / 1000).toFixed(2)} TFLOPs →
        <strong>AI = ${a.decodeArithmeticIntensity.toFixed(2)} FLOPs/Byte</strong>（Prefill 阶段 AI ≈ ${formatNum(a.prefillAI, 0)} FLOPs/Byte）。
      </div>
    </div>

    <div class="sim-formula-item">
      <h4>6. 硬件屋脊拐点 (Roofline Ridge Point)</h4>
      <div class="sim-formula-code">Ridge_Point = Peak_Dense_TFLOPS(Precision) / Per_Chip_HBM_BW(TB/s)</div>
      <div class="sim-formula-note">
        <strong>A (${a.hw.shortName})</strong>: ${a.perChipPeakDenseTflops.toLocaleString()} TF ÷ ${a.hw.perChipHbmBwTBs} TB/s = <strong class="mono">${a.hwRidgePoint.toFixed(1)} F/B</strong>；
        <strong>B (${b.hw.shortName})</strong>: ${b.perChipPeakDenseTflops.toLocaleString()} TF ÷ ${b.hw.perChipHbmBwTBs} TB/s = <strong class="mono">${b.hwRidgePoint.toFixed(1)} F/B</strong>。
      </div>
    </div>
  `;
}

// ============================================================================
// 6. Main Workbench Controller
// ============================================================================
function initSimulatorWorkbench() {
  const selModel = document.getElementById('sim-model');
  const selHwA = document.getElementById('sim-hw-a');
  const selHwB = document.getElementById('sim-hw-b');
  const batchRange = document.getElementById('sim-batch');
  const batchVal = document.getElementById('sim-batch-val');
  const hbmEffRange = document.getElementById('sim-hbm-eff');
  const hbmEffVal = document.getElementById('sim-hbm-eff-val');
  const mfuRange = document.getElementById('sim-mfu');
  const mfuVal = document.getElementById('sim-mfu-val');

  selModel.innerHTML = SIMULATOR_MODELS.map((m) =>
    `<option value="${m.id}">${m.name}</option>`
  ).join('');

  const hwOpts = HARDWARE_CATALOG.map((h) =>
    `<option value="${h.id}">${h.shortName} (${h.perChipMemGB}GB · ${h.perChipHbmBwTBs >= 1000 ? '21 PB/s' : `${h.perChipHbmBwTBs} TB/s`})</option>`
  ).join('');
  selHwA.innerHTML = hwOpts;
  selHwB.innerHTML = hwOpts;

  // Read optional query params passed from homepage preview
  const qs = new URLSearchParams(window.location.search);
  const state = {
    modelId: SIMULATOR_MODELS.some((m) => m.id === qs.get('m')) ? qs.get('m') : 'nemotron-3-ultra-550b',
    hwA: HARDWARE_CATALOG.some((h) => h.id === qs.get('a')) ? qs.get('a') : 'vera-rubin-nvl72',
    hwB: HARDWARE_CATALOG.some((h) => h.id === qs.get('b')) ? qs.get('b') : 'amd-helios',
    precision: ['NVFP4', 'FP8', 'BF16'].includes(qs.get('p')) ? qs.get('p') : 'NVFP4',
    contextTokens: [32768, 131072, 262144, 1048576].includes(Number(qs.get('c'))) ? Number(qs.get('c')) : 131072,
    concurrency: BATCH_STEPS.includes(Number(qs.get('n'))) ? Number(qs.get('n')) : 16,
    hbmEfficiency: 0.70,
    computeEfficiency: 0.60
  };
  if (state.hwA === state.hwB) {
    state.hwB = state.hwA === 'amd-helios' ? 'vera-rubin-nvl72' : 'amd-helios';
  }

  function syncControlsFromState() {
    selModel.value = state.modelId;
    selHwA.value = state.hwA;
    selHwB.value = state.hwB;
    const bIdx = Math.max(0, BATCH_STEPS.indexOf(state.concurrency));
    batchRange.value = String(bIdx);
    batchVal.textContent = `${state.concurrency} 路`;

    document.querySelectorAll('#sim-prec-bar .tf-seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.prec === state.precision);
    });
    document.querySelectorAll('#sim-ctx-bar .tf-seg-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.ctx) === state.contextTokens);
    });
  }

  function renderAll() {
    const resA = simulateDeployment({
      modelId: state.modelId,
      hwId: state.hwA,
      precision: state.precision,
      contextTokens: state.contextTokens,
      concurrency: state.concurrency,
      hbmEfficiency: state.hbmEfficiency,
      computeEfficiency: state.computeEfficiency
    });
    const resB = simulateDeployment({
      modelId: state.modelId,
      hwId: state.hwB,
      precision: state.precision,
      contextTokens: state.contextTokens,
      concurrency: state.concurrency,
      hbmEfficiency: state.hbmEfficiency,
      computeEfficiency: state.computeEfficiency
    });

    // Model summary strip
    const metaEl = document.getElementById('sim-model-meta');
    if (metaEl) {
      metaEl.innerHTML = `
        <strong style="color:${resA.model.accent};">${resA.model.shortName}</strong> ·
        总参 ${resA.model.totalParamsB.toFixed(1)}B / 激活 ${resA.model.activeComputeParamsB.toFixed(1)}B ·
        ${resA.model.archTag} ·
        <a href="${fixSubHref(resA.model.labHref)}" style="color:var(--cyan);text-decoration:underline;">查看模型 3D 架构馆 ↗</a>
      `;
    }

    // Delta Strip
    const chipRatio = resB.minChips / Math.max(1, resA.minChips);
    const singleRatio = resA.decodeSingleStreamTokS / Math.max(1e-6, resB.decodeSingleStreamTokS);
    const sysRatio = resA.systemDecodeThroughputTokS / Math.max(1e-6, resB.systemDecodeThroughputTokS);
    const bwRatio = resA.aggHbmBwTBs / Math.max(1e-6, resB.aggHbmBwTBs);

    document.getElementById('sim-delta-strip').innerHTML = `
      <div class="tf-sim-kpi">
        <span class="tf-sim-kpi-k">A vs B 最小卡数效率</span>
        <span class="tf-sim-kpi-v" style="color:${chipRatio >= 1 ? 'var(--nv)' : 'var(--gold)'};">${resA.minChips} vs ${resB.minChips} 芯</span>
        <span class="tf-sim-kpi-sub">${chipRatio >= 1 ? `A 节省 ${(chipRatio).toFixed(2)}× 芯片数` : `B 节省 ${(1 / chipRatio).toFixed(2)}× 芯片数`}</span>
      </div>
      <div class="tf-sim-kpi">
        <span class="tf-sim-kpi-k">单流 Decode 理论倍差</span>
        <span class="tf-sim-kpi-v" style="color:${singleRatio >= 1 ? 'var(--nv)' : 'var(--cyan)'};">${singleRatio >= 1 ? `${singleRatio.toFixed(2)}× A 更快` : `${(1 / singleRatio).toFixed(2)}× B 更快`}</span>
        <span class="tf-sim-kpi-sub">${formatNum(resA.decodeSingleStreamTokS, 0)} vs ${formatNum(resB.decodeSingleStreamTokS, 0)} tok/s</span>
      </div>
      <div class="tf-sim-kpi">
        <span class="tf-sim-kpi-k">系统总吞吐倍差 (B=${state.concurrency})</span>
        <span class="tf-sim-kpi-v" style="color:${sysRatio >= 1 ? 'var(--nv)' : 'var(--cyan)'};">${sysRatio >= 1 ? `${sysRatio.toFixed(2)}× A 更高` : `${(1 / sysRatio).toFixed(2)}× B 更高`}</span>
        <span class="tf-sim-kpi-sub">${formatNum(resA.systemDecodeThroughputTokS, 0)} vs ${formatNum(resB.systemDecodeThroughputTokS, 0)} tok/s</span>
      </div>
      <div class="tf-sim-kpi">
        <span class="tf-sim-kpi-k">聚合显存带宽对比</span>
        <span class="tf-sim-kpi-v">${bwRatio >= 1 ? `${bwRatio.toFixed(2)}× A` : `${(1 / bwRatio).toFixed(2)}× B`}</span>
        <span class="tf-sim-kpi-sub">${resA.aggHbmBwTBs >= 1000 ? `${(resA.aggHbmBwTBs / 1000).toFixed(1)}P` : `${resA.aggHbmBwTBs.toFixed(0)}T`} vs ${resB.aggHbmBwTBs >= 1000 ? `${(resB.aggHbmBwTBs / 1000).toFixed(1)}P` : `${resB.aggHbmBwTBs.toFixed(0)}T`} B/s</span>
      </div>
    `;

    // Side-by-side cards
    document.getElementById('sim-compare-grid').innerHTML =
      renderHardwareCard('PLATFORM A', resA) + renderHardwareCard('PLATFORM B', resB);

    // Roofline Chart & Legend
    document.getElementById('roofline-legend').innerHTML = `
      <span class="tf-leg-item"><span class="tf-leg-dot" style="background:${resA.hw.accent};"></span>A: ${resA.hw.shortName} (实线)</span>
      <span class="tf-leg-item"><span class="tf-leg-dot" style="background:${resB.hw.accent};"></span>B: ${resB.hw.shortName} (虚线)</span>
      <span class="tf-leg-item">● Decode 实操点</span>
      <span class="tf-leg-item">◆ Prefill 实操点</span>
    `;
    document.getElementById('sim-roofline-svg').innerHTML = renderRooflineSVG(resA, resB);

    // Formula Audit Drawer
    document.getElementById('sim-formula-audit').innerHTML = renderFormulaAudit(resA, resB);
  }

  // Event bindings
  selModel.addEventListener('change', () => { state.modelId = selModel.value; renderAll(); });
  selHwA.addEventListener('change', () => { state.hwA = selHwA.value; renderAll(); });
  selHwB.addEventListener('change', () => { state.hwB = selHwB.value; renderAll(); });

  document.querySelectorAll('#sim-prec-bar .tf-seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.precision = btn.dataset.prec;
      syncControlsFromState();
      renderAll();
    });
  });

  document.querySelectorAll('#sim-ctx-bar .tf-seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.contextTokens = Number(btn.dataset.ctx);
      syncControlsFromState();
      renderAll();
    });
  });

  batchRange.addEventListener('input', () => {
    state.concurrency = BATCH_STEPS[Number(batchRange.value)] || 16;
    batchVal.textContent = `${state.concurrency} 路`;
    renderAll();
  });

  hbmEffRange.addEventListener('input', () => {
    state.hbmEfficiency = Number(hbmEffRange.value) / 100;
    hbmEffVal.textContent = `${hbmEffRange.value}%`;
    renderAll();
  });

  mfuRange.addEventListener('input', () => {
    state.computeEfficiency = Number(mfuRange.value) / 100;
    mfuVal.textContent = `${mfuRange.value}%`;
    renderAll();
  });

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      Object.assign(state, p);
      document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      syncControlsFromState();
      renderAll();
    });
  });

  syncControlsFromState();
  renderAll();
}

initTheme();
initSimulatorWorkbench();
