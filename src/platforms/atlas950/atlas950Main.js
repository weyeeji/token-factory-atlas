import { createMaterials } from '../../utils/materials.js';
import { createHardwareStudio } from '../../core/studioApp.js';
import { mountPlatformSwitcher } from '../../core/platformNav.js';
import { buildAtlas950Views } from './atlas950Models.js';
import {
  ATLAS950_HIERARCHY,
  ATLAS950_SPECS,
  ATLAS950_SUBPARTS,
  ATLAS950_GUIDES,
  ATLAS950_BANDWIDTH_LINKS,
  ATLAS950_ROADMAP,
  CM384_VS_ATLAS950_COMPARE
} from './atlas950Data.js';

mountPlatformSwitcher('atlas950');

const mats = createMaterials();

const ENCYCLOPEDIA_TABS = [
  { id: 'guide', label: '🎓 从零到大师导览' },
  { id: 'compute', label: '⚡ 8,192卡算力与 HiZQ 2.0' },
  { id: 'bandwidth', label: '⇄ UB-Mesh 2.0 2D 拓扑图' },
  { id: 'power', label: '🔋 液冷架构与功耗说明' },
  { id: 'compare', label: '⚖ CloudMatrix 384 vs Atlas 950' }
];

function renderTab(tabId, el, onJump) {
  if (tabId === 'guide') {
    el.innerHTML = `
      <p class="enc-intro">华为 <strong>Atlas 950 SuperPoD</strong> 将全光超节点范式推向全球巅峰：在约 <strong>1,000 m²</strong> 机房中集结 <strong>160 座机柜（128 液冷计算柜 + 32 灵衢 2.0 通信柜）</strong>、<strong>8,192 颗满血昇腾 950DT</strong>，通过 <strong>UnifiedBus 2.0 / UB-Mesh</strong> 实现 <strong>16 PB/s（十进制 16.384 PB/s）</strong> 聚合双向带宽与 <strong>2.1 µs</strong> 跨全网内存语义互连！按以下 4 步逐层透视：</p>
      <div class="roadmap-grid">
        ${ATLAS950_ROADMAP.map((s, i) => `
          <div class="roadmap-card">
            <div class="rm-top"><span class="rm-step">STEP ${s.step}</span><span class="rm-level" style="color:${s.levelColor};border-color:${s.levelColor}55;background:${s.levelColor}18">${s.level}</span></div>
            <h3>${s.title}</h3>
            <p class="rm-summary">${s.summary}</p>
            <div class="rm-facts">${s.keyFacts.map((f) => `<span class="rm-fact-pill">${f}</span>`).join('')}</div>
            <button class="rm-jump-btn" data-j="${i}">${s.jumpLabel}</button>
          </div>`).join('')}
      </div>`;
    el.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => onJump(ATLAS950_ROADMAP[Number(b.dataset.j)].jumpAction)));
    return;
  }

  if (tabId === 'compute') {
    el.innerHTML = `
      <p class="enc-intro">Atlas 950 SuperPoD 全部采用 <strong>100% 稠密算力（无 2:4 稀疏注水）</strong>，并明确区分<strong>二进制标称（1,024 换算：16 EF FP4 / 8 EF FP8 / 1,152 TB = 1,152 TiB）</strong>与<strong>十进制精确值（16.384 EF FP4 / 8.192 EF FP8 / 1.180 PB）</strong>。同时须重点注意：本超节点全面配备<strong>满血 144 GB 朱雀 HiZQ 2.0 HBM（4.0 TB/s）</strong>，显著区别于风冷 14U 出货版 Atlas 650E 的 96 GB SKU！</p>
      <div class="enc-kpi-grid">
        <div class="enc-kpi"><div class="enc-kpi-k">FP4 / MXFP4 稠密</div><div class="enc-kpi-v">16.384 EF</div><div class="enc-kpi-s">标称 16 EF (二进制) · 单卡 2.0 PF</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">FP8 / HiF8 稠密</div><div class="enc-kpi-v">8.192 EF</div><div class="enc-kpi-s">标称 8 EF (二进制) · 单卡 1.0 PF</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">全局 HiZQ 2.0 显存</div><div class="enc-kpi-v">1,152 TiB</div><div class="enc-kpi-s">标称 1,152 TB · 1.180 PB 十进制</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">聚合 HBM 带宽</div><div class="enc-kpi-v">32.768 PB/s</div><div class="enc-kpi-s">二进制 32.0 PiB/s · 单卡 4.0 TB/s</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>核心维度 (全稠密无稀疏注水)</th><th>单颗 昇腾 950DT (满血版)</th><th>单座 64卡液冷计算柜 (8×8抽屉)</th><th>整套 Atlas 950 SuperPoD (128 计算柜 / 8,192 卡)</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">FP4 / MXFP4 稠密</td><td class="col-val">2.0 PF (高档 bin 2,007 TF)</td><td class="col-val">128 PFLOPS</td><td class="col-val">16.384 EF 十进制 (标称 16 EF 二进制)</td></tr>
            <tr><td class="col-key">FP8 / HiF8 / MXFP8 稠密</td><td class="col-val">1.0 PF (高档 bin 1,034 TF)</td><td class="col-val">64 PFLOPS</td><td class="col-val">8.192 EF 十进制 (标称 8 EF 二进制)</td></tr>
            <tr><td class="col-key">BF16 / FP16 稠密</td><td class="col-val">~500 TF (486–547 TF 区间)</td><td class="col-val">~32 PFLOPS</td><td class="col-val">~4.096 EFLOPS</td></tr>
            <tr class="highlight-row"><td class="col-key">自研 HiZQ 2.0 显存容量</td><td class="col-val">144 GB (区别于 650E 96 GB!)</td><td class="col-val">9 TiB (9,216 GB)</td><td class="col-val">1,152 TiB (标称 1,152 TB / 1.180 PB 十进制)</td></tr>
            <tr><td class="col-key">自研 HiZQ 2.0 显存带宽</td><td class="col-val">4.0 TB/s</td><td class="col-val">256 TB/s</td><td class="col-val">32.768 PB/s 十进制 (32.0 PiB/s 二进制)</td></tr>
            <tr><td class="col-key">Scale-Up 灵衢 UB 2.0</td><td class="col-val">1.0单 / 2.0双 TB/s 硅 (0.84/1.68 柜口)</td><td class="col-val">53.76单 / 107.52双 TB/s 柜口</td><td class="col-val">8.19单 / 16.38双 PB/s 硅 (标称 16 PB/s · 2.1 µs)</td></tr>
            <tr><td class="col-key">Scale-Out (UBoE / RoCE)</td><td class="col-val">400单 / 800双 Gb/s</td><td class="col-val">25.6 Tb/s 单向 (3.2 TB/s)</td><td class="col-val">3,276.8 Tb/s 单向 (409.6 TB/s 单向)</td></tr>
            <tr><td class="col-key">主机 CPU &amp; 统一寻址</td><td class="col-muted">鲲鹏 950 · UBMMU 内存语义</td><td class="col-muted">模块化单元 (64 / 1,024 / 8,192)</td><td class="col-muted">鲲鹏 950 确切总颗数：官方未披露</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'bandwidth') {
    el.innerHTML = `
      <p class="enc-intro">Atlas 950 SuperPoD 的架构核心在于 <strong>UnifiedBus 2.0 (灵衢 2.0) / UB-Mesh 全光内存语义互连</strong>：中央 32 座通信柜通过立体全光主干桥架将 128 座液冷计算柜中的 <strong>8,192 颗昇腾 950DT</strong> 与鲲鹏 950 主机内存纳入同一个 <strong>2.1 µs</strong> 低时延 UBMMU 寻址域：</p>
      <div class="topo-canvas-box" style="margin-bottom:16px">
        <svg viewBox="0 0 980 410" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
          <text x="490" y="24" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">华为 Atlas 950 SuperPoD (160 柜 · ~1,000 m²) UB-Mesh 2.0 全光拓扑架构图</text>

          <!-- Top Overhead UB-Mesh All-Optical Trunk -->
          <rect x="36" y="42" width="908" height="48" rx="8" fill="#092930" stroke="#00f5d4" stroke-width="2"/>
          <text x="490" y="62" text-anchor="middle" fill="#00f5d4" font-size="12.5" font-weight="800">顶部全光 UB-Mesh 2.0 跨列主干桥架 — 单域 8,192 卡 · 2.1 µs 内存语义时延 (UBMMU)</text>
          <text x="490" y="81" text-anchor="middle" fill="#cbd5e1" font-size="10" font-family="monospace">硅片上限 1.0单/2.0双 TB/s/卡 → 全网 8.19单/16.38双 PB/s (标称 16 PB/s) · 柜口实配 0.84/1.68 TB/s/卡 → 13.763 PB/s 双</text>

          <!-- Left 64 Liquid Compute Cabinets (4 rows x 16) -->
          <rect x="34" y="114" width="308" height="206" rx="10" fill="#230c15" stroke="#e11d48" stroke-width="2"/>
          <text x="188" y="137" text-anchor="middle" fill="#fb7185" font-size="12.5" font-weight="800">左翼 64× 液冷计算柜 (4 列 × 16 柜)</text>
          ${[0, 1, 2, 3].map((i) => {
            const rx = 48 + i * 72;
            return `
              <rect x="${rx}" y="150" width="60" height="122" rx="5" fill="#3a1020" stroke="#e11d48" stroke-width="1.3"/>
              <text x="${rx + 30}" y="172" text-anchor="middle" fill="#fff" font-size="10" font-weight="800">列 L${i + 1}</text>
              <text x="${rx + 30}" y="191" text-anchor="middle" fill="#fda4af" font-size="8.5" font-family="monospace">16 柜</text>
              <text x="${rx + 30}" y="209" text-anchor="middle" fill="#f97316" font-size="8.5" font-family="monospace">1,024卡</text>
              <text x="${rx + 30}" y="228" text-anchor="middle" fill="#00f5d4" font-size="8" font-family="monospace">144 TiB</text>
              <text x="${rx + 30}" y="248" text-anchor="middle" fill="#38bdf8" font-size="8" font-family="monospace">全液冷</text>
              <line x1="${rx + 30}" y1="150" x2="${rx + 30}" y2="90" stroke="#00f5d4" stroke-width="1.6" stroke-dasharray="3,2"/>
            `;
          }).join('')}
          <text x="188" y="294" text-anchor="middle" fill="#fda4af" font-size="10" font-family="monospace">4,096× 950DT · 576 TiB HiZQ 2.0 · 16.38 PB/s HBM</text>
          <text x="188" y="310" text-anchor="middle" fill="#94a3b8" font-size="9" font-family="monospace">单柜: 64卡 · 128 PF FP4 · 9 TiB · 107.52 TB/s 双柜口</text>

          <!-- Center 32 Optical Comms Cabinets (2 rows x 16) -->
          <rect x="360" y="114" width="260" height="206" rx="10" fill="#2a1508" stroke="#f97316" stroke-width="2.2"/>
          <text x="490" y="137" text-anchor="middle" fill="#fb923c" font-size="12.5" font-weight="800">中央 32× UB 2.0 光通信柜</text>
          ${[0, 1].map((i) => {
            const rx = 382 + i * 116;
            return `
              <rect x="${rx}" y="150" width="100" height="122" rx="6" fill="#431c08" stroke="#f97316" stroke-width="1.5"/>
              <text x="${rx + 50}" y="175" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">光脊柱 S${i + 1}</text>
              <text x="${rx + 50}" y="197" text-anchor="middle" fill="#00f5d4" font-size="9.5" font-family="monospace">16× 通信柜</text>
              <text x="${rx + 50}" y="217" text-anchor="middle" fill="#fdba74" font-size="8.5" font-family="monospace">UB-Mesh 2.0</text>
              <text x="${rx + 50}" y="238" text-anchor="middle" fill="#facc15" font-size="8.5" font-family="monospace">Load / Store</text>
              <text x="${rx + 50}" y="256" text-anchor="middle" fill="#cbd5e1" font-size="8" font-family="monospace">2.1 µs 域</text>
              <line x1="${rx + 50}" y1="150" x2="${rx + 50}" y2="90" stroke="#f97316" stroke-width="2.4"/>
            `;
          }).join('')}
          <text x="490" y="294" text-anchor="middle" fill="#fdba74" font-size="10" font-family="monospace">16 PB/s 标称全光域 · UBMMU 池化寻址</text>
          <text x="490" y="310" text-anchor="middle" fill="#94a3b8" font-size="9" font-family="monospace">64卡 / 1,024卡 / 8,192卡 模块化扩展</text>

          <!-- Right 64 Liquid Compute Cabinets (4 rows x 16) -->
          <rect x="638" y="114" width="308" height="206" rx="10" fill="#230c15" stroke="#e11d48" stroke-width="2"/>
          <text x="792" y="137" text-anchor="middle" fill="#fb7185" font-size="12.5" font-weight="800">右翼 64× 液冷计算柜 (4 列 × 16 柜)</text>
          ${[0, 1, 2, 3].map((i) => {
            const rx = 652 + i * 72;
            return `
              <rect x="${rx}" y="150" width="60" height="122" rx="5" fill="#3a1020" stroke="#e11d48" stroke-width="1.3"/>
              <text x="${rx + 30}" y="172" text-anchor="middle" fill="#fff" font-size="10" font-weight="800">列 R${i + 1}</text>
              <text x="${rx + 30}" y="191" text-anchor="middle" fill="#fda4af" font-size="8.5" font-family="monospace">16 柜</text>
              <text x="${rx + 30}" y="209" text-anchor="middle" fill="#f97316" font-size="8.5" font-family="monospace">1,024卡</text>
              <text x="${rx + 30}" y="228" text-anchor="middle" fill="#00f5d4" font-size="8" font-family="monospace">144 TiB</text>
              <text x="${rx + 30}" y="248" text-anchor="middle" fill="#38bdf8" font-size="8" font-family="monospace">全液冷</text>
              <line x1="${rx + 30}" y1="150" x2="${rx + 30}" y2="90" stroke="#00f5d4" stroke-width="1.6" stroke-dasharray="3,2"/>
            `;
          }).join('')}
          <text x="792" y="294" text-anchor="middle" fill="#fda4af" font-size="10" font-family="monospace">4,096× 950DT · 576 TiB HiZQ 2.0 · 16.38 PB/s HBM</text>
          <text x="792" y="310" text-anchor="middle" fill="#94a3b8" font-size="9" font-family="monospace">满血 144 GB HiZQ 2.0 @ 4.0 TB/s (≠ 650E 96 GB)</text>

          <!-- Bottom Scale-Out UBoE/RoCE Bar -->
          <rect x="34" y="338" width="912" height="54" rx="8" fill="#0c1c2c" stroke="#38bdf8" stroke-width="1.6"/>
          <text x="490" y="360" text-anchor="middle" fill="#7dd3fc" font-size="12" font-weight="800">横向集群 Scale-Out 网络：400G UBoE / RoCE (每卡 400 Gb/s 单向 / 800 Gb/s 双向)</text>
          <text x="490" y="380" text-anchor="middle" fill="#e2e8f0" font-size="10.5" font-family="monospace">8,192 卡聚合出域 3,276.8 Tb/s 单向 (等效 409.6 TB/s 单向) · 多套 SuperPoD 无缝互联构成十万卡级 AI 超级工厂</text>
        </svg>
      </div>
      <div class="enc-bars">
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">8,192× 950DT 聚合 HiZQ 2.0 显存带宽</span><span class="enc-bar-val" style="color:#e11d48">32.768 PB/s (32.0 PiB/s 二进制)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:100%;background:#e11d48"></div></div><div class="enc-bar-proto">8,192 × 4.0 TB/s · 总容量 1,152 TiB (标称 1,152 TB)</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">灵衢 UB 2.0 全域 Scale-Up (硅片上限 / 标称)</span><span class="enc-bar-val" style="color:#00f5d4">8.19单 / 16.38双 PB/s (标称 16 PB/s)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:82%;background:#00f5d4"></div></div><div class="enc-bar-proto">2.1 µs 跨域时延 · 按柜口 1.68 TB/s 双向聚合为 13.763 PB/s</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">跨超节点 Scale-Out (400G UBoE / RoCE)</span><span class="enc-bar-val" style="color:#38bdf8">3,276.8 Tb/s 单向 (409.6 TB/s)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:52%;background:#38bdf8"></div></div><div class="enc-bar-proto">8,192 × 400 Gb/s 单向 (800 Gb/s 双向)</div></div>
      </div>`;
    return;
  }

  if (tabId === 'power') {
    el.innerHTML = `
      <p class="enc-intro">秉持零杜撰的透明披露原则：Atlas 950 SuperPoD 的 128 座计算柜采用<strong>全直触液冷架构（高密微通道冷板 + 机柜 CDU）</strong>，单计算柜功耗在 <strong>~100 kW 级</strong>；而完整 160 柜的总兆瓦数与单颗 950DT 芯片 TDP 均属<strong>官方未披露</strong>项，以下清晰区分官方披露与业界推算：</p>
      <div class="enc-kpi-grid three-col" style="margin-bottom:16px">
        <div class="enc-kpi"><div class="enc-kpi-k">单 64卡液冷计算柜</div><div class="enc-kpi-v">~100 kW 级</div><div class="enc-kpi-s">hiascend 模块化液冷柜公开披露</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">完整 160 柜总功耗</div><div class="enc-kpi-v" style="font-size:16px;color:#fbbf24">官方未披露</div><div class="enc-kpi-s">按单柜 100 kW 级估算约 12–16+ MW</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">占地与模块化颗粒</div><div class="enc-kpi-v">~1,000 m²</div><div class="enc-kpi-s">64卡 / 1,024卡 / 8,192卡 弹性拼装</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>供电与散热维度</th><th>官方披露状态</th><th>说明与透明备注</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">完整 160 柜总功耗</td><td class="col-val" style="color:#fbbf24">官方未披露（按单柜 100 kW 级估算约 12–16+ MW）</td><td class="col-muted">按 128 座 ~100 kW 计算柜 + 32 座高密光通信柜估算</td></tr>
            <tr><td class="col-key">单座 64卡液冷计算柜</td><td class="col-val">~100 kW 级</td><td class="col-muted">全直触冷板 + 机柜 CDU 二次侧液冷循环</td></tr>
            <tr><td class="col-key">单颗昇腾 950DT TDP</td><td class="col-val" style="color:#fbbf24">官方未披露</td><td class="col-muted">同类 950DT 模组业界估测 ~600–700 W</td></tr>
            <tr><td class="col-key">鲲鹏 950 整套颗数</td><td class="col-val" style="color:#fbbf24">官方未披露</td><td class="col-muted">经 UBMMU 与 1,152 TiB NPU HBM 构成统一内存语义池</td></tr>
            <tr><td class="col-key">对比风冷 Atlas 650E</td><td class="col-val">14.5–15.6 kW (14U 纯风冷)</td><td class="col-muted">风冷 8 卡使用 96 GB SKU；液冷 Atlas 950 使用满血 144 GB HiZQ 2.0</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'compare') {
    el.innerHTML = `
      <p class="enc-intro">将华为上代 <strong>CloudMatrix 384（16 柜 · 384× 昇腾 910C）</strong>、同代风冷 <strong>Atlas 650E（14U 8 卡 · 96 GB SKU）</strong> 与本代旗舰 <strong>Atlas 950 SuperPoD（160 柜 · 8,192× 满血 144 GB 950DT）</strong> 放在同一张审计表下横向对比：</p>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr>${CM384_VS_ATLAS950_COMPARE.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${CM384_VS_ATLAS950_COMPARE.rows.map((r) => `<tr><td class="col-key">${r[0]}</td><td class="col-muted">${r[1]}</td><td class="col-muted">${r[2]}</td><td class="col-val" style="color:#fb7185">${r[3]}</td><td class="col-val" style="color:#00f5d4">${r[4]}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }
}

createHardwareStudio({
  accentColor: '#e11d48',
  defaultMode: 'superpod_hall',
  modeRootSpec: {
    superpod_hall: 'hall_overview',
    compute_cab: 'compute_cab_overview',
    ub_mesh_node: 'ub_mesh_node_overview',
    gen_evolution: 'gen_evolution_overview'
  },
  hierarchyByMode: ATLAS950_HIERARCHY,
  componentSpecs: ATLAS950_SPECS,
  subpartSpecs: ATLAS950_SUBPARTS,
  partGuides: ATLAS950_GUIDES,
  bandwidthLinks: ATLAS950_BANDWIDTH_LINKS,
  encyclopediaTabs: ENCYCLOPEDIA_TABS,
  renderEncyclopediaTab: renderTab,
  buildViews: () => buildAtlas950Views(mats),
  floorYByMode: { superpod_hall: 0, compute_cab: 0, ub_mesh_node: -0.58, gen_evolution: 0 },
  maxCameraDist: 42
});
