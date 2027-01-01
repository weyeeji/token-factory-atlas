import { createMaterials } from '../../utils/materials.js';
import { createHardwareStudio } from '../../core/studioApp.js';
import { mountPlatformSwitcher, FOUR_SYSTEM_COMPARE } from '../../core/platformNav.js';
import { buildCm384Views } from './cm384Models.js';
import { CM384_HIERARCHY, CM384_SPECS, CM384_SUBPARTS, CM384_GUIDES, CM384_BANDWIDTH_LINKS, CM384_ROADMAP } from './cm384Data.js';

mountPlatformSwitcher('cm384');

const mats = createMaterials();

const ENCYCLOPEDIA_TABS = [
  { id: 'guide', label: '🎓 从零到大师导览' },
  { id: 'compute', label: '⚡ 384卡算力与显存池' },
  { id: 'bandwidth', label: '⇄ 全光 UB 2D 拓扑图' },
  { id: 'power', label: '🔋 559kW 混合散热供电' },
  { id: 'compare', label: '⚖ 四大旗舰横向对比' }
];

function renderTab(tabId, el, onJump) {
  if (tabId === 'guide') {
    el.innerHTML = `
      <p class="enc-intro">华为 <strong>CloudMatrix 384 (Atlas 900 A3 SuperPoD)</strong> 代表了国产算力「以系统工程换单芯制程、以全光互联破铜缆魔咒」的巅峰范式：通过 12 座液冷计算柜 + 4 座风冷灵衢 UB 光交换柜，让 384 颗昇腾 910C 组成全球罕见的 49.2 TB 统一内存超节点！按以下 4 步透彻学习：</p>
      <div class="roadmap-grid">
        ${CM384_ROADMAP.map((s, i) => `
          <div class="roadmap-card">
            <div class="rm-top"><span class="rm-step">STEP ${s.step}</span><span class="rm-level" style="color:${s.levelColor};border-color:${s.levelColor}55;background:${s.levelColor}18">${s.level}</span></div>
            <h3>${s.title}</h3>
            <p class="rm-summary">${s.summary}</p>
            <div class="rm-facts">${s.keyFacts.map((f) => `<span class="rm-fact-pill">${f}</span>`).join('')}</div>
            <button class="rm-jump-btn" data-j="${i}">${s.jumpLabel}</button>
          </div>`).join('')}
      </div>`;
    el.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => onJump(CM384_ROADMAP[Number(b.dataset.j)].jumpAction)));
    return;
  }

  if (tabId === 'compute') {
    el.innerHTML = `
      <p class="enc-intro">虽然单颗国产昇腾 910C（双芯封装）在单芯算力上落后于 NVIDIA Blackwell，但 CloudMatrix 384 通过把 Scale-Up 域扩展至 <strong>384 颗 NPU（NVL72 的 5.33 倍）</strong>，在整套超节点级的 BF16 稠密算力、总 HBM 容量与总显存带宽上实现了系统级反超！</p>
      <div class="enc-kpi-grid">
        <div class="enc-kpi"><div class="enc-kpi-k">BF16/FP16 稠密算力</div><div class="enc-kpi-v">~300–307 PF</div><div class="enc-kpi-s">约 1.67× GB300 NVL72 (180 PF)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">整套 HBM 显存池</div><div class="enc-kpi-v">49.2 TB</div><div class="enc-kpi-s">384× 128 GB · 约 2.37× NVL72</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">聚合 HBM 带宽</div><div class="enc-kpi-v">~1.2 PB/s</div><div class="enc-kpi-s">384× 3.2 TB/s = 1,228.8 TB/s</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">异构处理器规模</div><div class="enc-kpi-v">384 NPU + 192 CPU</div><div class="enc-kpi-s">48 台 8卡节点 · 1:2 CPU配比</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>核心维度</th><th>单颗 昇腾 910C</th><th>单台 8卡节点 (Atlas 900 A3)</th><th>单座 47U 计算柜 (4节点)</th><th>整套 CloudMatrix 384 (12计算柜)</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">BF16 / FP16 稠密</td><td class="col-val">~750–800 TFLOPS</td><td class="col-val">~6.0–6.4 PFLOPS</td><td class="col-val">~24–25.6 PFLOPS</td><td class="col-val">~300–307.2 PFLOPS</td></tr>
            <tr><td class="col-key">HBM 显存容量</td><td class="col-val">128 GB</td><td class="col-val">1,024 GB (1 TB)</td><td class="col-val">4,096 GB (4 TB)</td><td class="col-val">49,152 GB (49.2 TB)</td></tr>
            <tr><td class="col-key">HBM 显存带宽</td><td class="col-val">3.2 TB/s</td><td class="col-val">25.6 TB/s</td><td class="col-val">102.4 TB/s</td><td class="col-val">1,228.8 TB/s (~1.2 PB/s)</td></tr>
            <tr><td class="col-key">鲲鹏 920 CPU</td><td class="col-val">0.5 颗 (1:2 配比)</td><td class="col-val">4 颗</td><td class="col-val">16 颗</td><td class="col-val">192 颗</td></tr>
            <tr><td class="col-key">灵衢 UB D2D 带宽</td><td class="col-val">392单 / 784双 GB/s</td><td class="col-val">3.14单 / 6.27双 TB/s</td><td class="col-val">12.5单 / 25.1双 TB/s</td><td class="col-val">6,912× 400G LPO 全光直连</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'bandwidth') {
    el.innerHTML = `
      <p class="enc-intro">CloudMatrix 384 的灵魂在于 <strong>6+4+6 全光灵衢 (UnifiedBus) 拓扑</strong>：用 6,912 颗去 DSP 的 400G OSFP LPO 硅光模块，取代铜缆背板，让 12 座计算柜跨越十几米距离融合成单一低时延内存语义超节点：</p>
      <div class="topo-canvas-box" style="margin-bottom:16px">
        <svg viewBox="0 0 980 390" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
          <text x="490" y="24" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">华为 CloudMatrix 384 (16 柜 6+4+6) 全光灵衢 UB 互连架构图</text>

          <!-- Top Overhead Optical Bridge -->
          <rect x="42" y="42" width="896" height="44" rx="8" fill="#0d2a30" stroke="#00f5d4" stroke-width="2"/>
          <text x="490" y="61" text-anchor="middle" fill="#00f5d4" font-size="12.5" font-weight="800">顶部全光灵衢 UB 光纤桥架 — 6,912× 400G OSFP SiPh LPO (去 DSP 线性直驱硅光)</text>
          <text x="490" y="79" text-anchor="middle" fill="#cbd5e1" font-size="10" font-family="monospace">单卡 392 GB/s 单向 / 784 GB/s 双向 D2D UB · 突破铜缆 2m 限制 · 功耗比传统 DSP 光模块降 ~40%+</text>

          <!-- Left 6 Liquid Compute Racks -->
          <rect x="34" y="114" width="310" height="196" rx="10" fill="#230d16" stroke="#e11d48" stroke-width="2"/>
          <text x="189" y="138" text-anchor="middle" fill="#fb7185" font-size="13" font-weight="800">左翼 6× 47U 液冷计算柜 (#1–#6)</text>
          ${[0, 1, 2, 3, 4, 5].map((i) => {
            const rx = 46 + i * 48;
            return `
              <rect x="${rx}" y="152" width="40" height="118" rx="4" fill="#3a1020" stroke="#e11d48" stroke-width="1.2"/>
              <text x="${rx + 20}" y="176" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="700">C${i + 1}</text>
              <text x="${rx + 20}" y="198" text-anchor="middle" fill="#fda4af" font-size="8.5" font-family="monospace">32卡</text>
              <text x="${rx + 20}" y="216" text-anchor="middle" fill="#38bdf8" font-size="8" font-family="monospace">液冷</text>
              <text x="${rx + 20}" y="242" text-anchor="middle" fill="#00f5d4" font-size="7.5" font-family="monospace">576光</text>
              <line x1="${rx + 20}" y1="152" x2="${rx + 20}" y2="86" stroke="#00f5d4" stroke-width="1.5" stroke-dasharray="3,2"/>
            `;
          }).join('')}
          <text x="189" y="294" text-anchor="middle" fill="#fda4af" font-size="10.5" font-family="monospace">24 节点 · 192× 910C + 96× 鲲鹏 920 · 24.6 TB HBM</text>

          <!-- Center 4 Air-Cooled UB Bus Racks -->
          <rect x="364" y="114" width="252" height="196" rx="10" fill="#2a1608" stroke="#f97316" stroke-width="2.2"/>
          <text x="490" y="138" text-anchor="middle" fill="#fb923c" font-size="13" font-weight="800">中央 4× 灵衢 UB 光交换柜</text>
          ${[0, 1, 2, 3].map((i) => {
            const rx = 378 + i * 58;
            return `
              <rect x="${rx}" y="152" width="48" height="118" rx="4" fill="#431c08" stroke="#f97316" stroke-width="1.4"/>
              <text x="${rx + 24}" y="176" text-anchor="middle" fill="#fff" font-size="10" font-weight="800">UB${i + 1}</text>
              <text x="${rx + 24}" y="198" text-anchor="middle" fill="#00f5d4" font-size="8.5" font-family="monospace">1728</text>
              <text x="${rx + 24}" y="214" text-anchor="middle" fill="#00f5d4" font-size="8" font-family="monospace">LPO</text>
              <text x="${rx + 24}" y="242" text-anchor="middle" fill="#fbbf24" font-size="8.5" font-family="monospace">风冷</text>
              <line x1="${rx + 24}" y1="152" x2="${rx + 24}" y2="86" stroke="#f97316" stroke-width="2.2"/>
            `;
          }).join('')}
          <text x="490" y="294" text-anchor="middle" fill="#fdba74" font-size="10.5" font-family="monospace">无阻塞全光矩阵 · Load/Store 内存语义</text>

          <!-- Right 6 Liquid Compute Racks -->
          <rect x="636" y="114" width="310" height="196" rx="10" fill="#230d16" stroke="#e11d48" stroke-width="2"/>
          <text x="791" y="138" text-anchor="middle" fill="#fb7185" font-size="13" font-weight="800">右翼 6× 47U 液冷计算柜 (#7–#12)</text>
          ${[0, 1, 2, 3, 4, 5].map((i) => {
            const rx = 648 + i * 48;
            return `
              <rect x="${rx}" y="152" width="40" height="118" rx="4" fill="#3a1020" stroke="#e11d48" stroke-width="1.2"/>
              <text x="${rx + 20}" y="176" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="700">C${i + 7}</text>
              <text x="${rx + 20}" y="198" text-anchor="middle" fill="#fda4af" font-size="8.5" font-family="monospace">32卡</text>
              <text x="${rx + 20}" y="216" text-anchor="middle" fill="#38bdf8" font-size="8" font-family="monospace">液冷</text>
              <text x="${rx + 20}" y="242" text-anchor="middle" fill="#00f5d4" font-size="7.5" font-family="monospace">576光</text>
              <line x1="${rx + 20}" y1="152" x2="${rx + 20}" y2="86" stroke="#00f5d4" stroke-width="1.5" stroke-dasharray="3,2"/>
            `;
          }).join('')}
          <text x="791" y="294" text-anchor="middle" fill="#fda4af" font-size="10.5" font-family="monospace">24 节点 · 192× 910C + 96× 鲲鹏 920 · 24.6 TB HBM</text>

          <!-- Bottom Summary Strip -->
          <rect x="34" y="330" width="912" height="44" rx="8" fill="#0f172a" stroke="#38bdf8" stroke-width="1.4"/>
          <text x="490" y="357" text-anchor="middle" fill="#e2e8f0" font-size="11.5" font-weight="700">软件生态赋能：xDeepServe + Prefill/Decode (PD) 分离 + 384 卡大规模 MoE 专家并行 (DeepSeek-R1/V3) + 全局统一 KV-Cache 池</text>
        </svg>
      </div>
      <div class="enc-bars">
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">384× 910C 聚合 HBM 显存带宽</span><span class="enc-bar-val" style="color:#e11d48">~1.2 PB/s (1,228.8 TB/s)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:100%;background:#e11d48"></div></div><div class="enc-bar-proto">384× 3.2 TB/s · 总容量 49.2 TB HBM</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">单颗 910C 灵衢 UB 互连带宽 (D2D)</span><span class="enc-bar-val" style="color:#f97316">392单 / 784双 GB/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:52%;background:#f97316"></div></div><div class="enc-bar-proto">经 400G OSFP LPO 硅光模块接入中央 4 座全光交换柜</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">整套 400G LPO 硅光总端口数</span><span class="enc-bar-val" style="color:#00f5d4">6,912× 400G OSFP LPO</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:85%;background:#00f5d4"></div></div><div class="enc-bar-proto">12 计算柜 (每柜 576 路) ↔ 4 总线柜 (每柜 1,728 路)</div></div>
      </div>`;
    return;
  }

  if (tabId === 'power') {
    el.innerHTML = `
      <p class="enc-intro">CloudMatrix 384 采用极为务实的<strong>「12 液冷计算柜 + 4 风冷总线柜」混合散热架构</strong>：整阵 16 柜峰值功耗约 ~559 kW（380V 三相交流配电），但单座计算柜功率密度控制在 ~42 kW，极大降低了数据中心机房的土建改造与承重门槛。</p>
      <div class="enc-section-label">~559 kW 整套 16 柜功耗组成估算</div>
      <div class="enc-stacked-bar">
        <div class="enc-seg" style="width:43%;background:#e11d48"><span>384× 910C (~230 kW)</span></div>
        <div class="enc-seg" style="width:16%;background:#a855f7"><span>192× 鲲鹏 920</span></div>
        <div class="enc-seg" style="width:23%;background:#00f5d4"><span style="color:#041219">4× UB 柜 + 6912 LPO</span></div>
        <div class="enc-seg" style="width:18%;background:#f59e0b"><span>电源转换/泵/风</span></div>
      </div>
      <div class="enc-kpi-grid three-col" style="margin-top:16px">
        <div class="enc-kpi"><div class="enc-kpi-k">16 柜整套功耗</div><div class="enc-kpi-v">~559 kW</div><div class="enc-kpi-s">380V 三相交流 · ~4× 单柜 NVL72</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">单计算柜密度</div><div class="enc-kpi-v">~42 kW / 柜</div><div class="enc-kpi-s">12 柜直触紫铜冷板液冷 · 易落地</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">4 座 UB 交换柜</div><div class="enc-kpi-v">全风冷设计</div><div class="enc-kpi-s">1,728 LPO/柜 · 免水阀热维护</div></div>
      </div>`;
    return;
  }

  if (tabId === 'compare') {
    el.innerHTML = `
      <p class="enc-intro">把华为 CloudMatrix 384 与 NVIDIA GB300 NVL72、DGX B200 以及新一代昇腾 950DT (Atlas 650E) 同框对比，直观感受「384 卡全光超节点」与「72 卡铜缆超节点」的路线分岔：</p>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr>${FOUR_SYSTEM_COMPARE.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${FOUR_SYSTEM_COMPARE.rows.map((r) => `<tr><td class="col-key">${r[0]}</td><td class="col-muted">${r[1]}</td><td class="col-muted">${r[2]}</td><td class="col-val" style="color:#fb7185">${r[3]}</td><td class="col-muted">${r[4]}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }
}

createHardwareStudio({
  accentColor: '#e11d48',
  defaultMode: 'pod',
  modeRootSpec: { pod: 'pod_overview', compute_rack: 'compute_rack_overview', node_910c: 'node_overview', ub_rack: 'ub_rack_overview' },
  hierarchyByMode: CM384_HIERARCHY,
  componentSpecs: CM384_SPECS,
  subpartSpecs: CM384_SUBPARTS,
  partGuides: CM384_GUIDES,
  bandwidthLinks: CM384_BANDWIDTH_LINKS,
  encyclopediaTabs: ENCYCLOPEDIA_TABS,
  renderEncyclopediaTab: renderTab,
  buildViews: () => buildCm384Views(mats),
  floorYByMode: { pod: 0, compute_rack: 0, node_910c: -0.58, ub_rack: 0 },
  maxCameraDist: 30
});
