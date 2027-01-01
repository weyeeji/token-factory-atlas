import { createMaterials } from '../../utils/materials.js';
import { createHardwareStudio } from '../../core/studioApp.js';
import { mountPlatformSwitcher, FOUR_SYSTEM_COMPARE } from '../../core/platformNav.js';
import { buildA950dtViews } from './a950dtModels.js';
import { A950DT_HIERARCHY, A950DT_SPECS, A950DT_SUBPARTS, A950DT_GUIDES, A950DT_BANDWIDTH_LINKS, A950DT_ROADMAP } from './a950dtData.js';

mountPlatformSwitcher('a950dt');

const mats = createMaterials();

const ENCYCLOPEDIA_TABS = [
  { id: 'guide', label: '🎓 从零到大师导览' },
  { id: 'compute', label: '⚡ 950DT vs 950PR & 算力' },
  { id: 'bandwidth', label: '⇄ UB 2.0 2D 拓扑图' },
  { id: 'power', label: '🔋 14U VCE 风冷与供电' },
  { id: 'compare', label: '⚖ 四大旗舰横向对比' }
];

function renderTab(tabId, el, onJump) {
  if (tabId === 'guide') {
    el.innerHTML = `
      <p class="enc-intro">华为 <strong>Atlas 650E / 850E（8卡昇腾 950DT）</strong> 是面向政企、金融与传统标准风冷 IDC 的新一代国产旗舰服务器：依托 <strong>14U VCE 相变纯风冷</strong>、<strong>4.0 TB/s 朱雀 HBM 带宽</strong> 与 <strong>灵衢 UB 2.0 双机 16 卡无交换直连</strong>，让存量风冷机房也能直接释放前沿大模型算力！</p>
      <div class="roadmap-grid">
        ${A950DT_ROADMAP.map((s, i) => `
          <div class="roadmap-card">
            <div class="rm-top"><span class="rm-step">STEP ${s.step}</span><span class="rm-level" style="color:${s.levelColor};border-color:${s.levelColor}55;background:${s.levelColor}18">${s.level}</span></div>
            <h3>${s.title}</h3>
            <p class="rm-summary">${s.summary}</p>
            <div class="rm-facts">${s.keyFacts.map((f) => `<span class="rm-fact-pill">${f}</span>`).join('')}</div>
            <button class="rm-jump-btn" data-j="${i}">${s.jumpLabel}</button>
          </div>`).join('')}
      </div>`;
    el.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => onJump(A950DT_ROADMAP[Number(b.dataset.j)].jumpAction)));
    return;
  }

  if (tabId === 'compute') {
    el.innerHTML = `
      <p class="enc-intro">为保证 100% 严谨透明，下表同时列出<strong>华为官网 (hiascend.com) 实机出货版 Atlas 650E (8× 950DT)</strong> 与 <strong>华为全联接大会 昇腾 950DT / 950PR 架构路线图满血规格</strong>，一眼看透硬件演进与 SKU 差异：</p>
      <div class="enc-kpi-grid">
        <div class="enc-kpi"><div class="enc-kpi-k">MXFP4 算力 (8卡)</div><div class="enc-kpi-v">12.4–14.3 PF</div><div class="enc-kpi-s">芯片标称 2 PF/卡 (16 PF/8卡)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">FP8 / HiF8 (8卡)</div><div class="enc-kpi-v">6.43–7.35 PF</div><div class="enc-kpi-s">芯片标称 1 PF/卡 (8 PF/8卡)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">单卡显存带宽</div><div class="enc-kpi-v">4.0 TB/s</div><div class="enc-kpi-s">整机 32 TB/s (2.5× 950PR!)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">机内 UB 2.0 互联</div><div class="enc-kpi-v">13.4 TB/s 双</div><div class="enc-kpi-s">单卡 840单/1,680双 GB/s</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>参数维度</th><th>Atlas 650E 8卡实机 (hiascend 官网)</th><th>昇腾 950DT 架构白皮书满血版</th><th>同代兄弟芯片：昇腾 950PR</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">核心定位</td><td class="col-val">14U 风冷大模型训推一体</td><td class="col-val">高带宽 Decode 推理 &amp; 训练</td><td class="col-muted">Prefill 首字计算 &amp; 推荐系统</td></tr>
            <tr><td class="col-key">自研 HBM 规格</td><td class="col-val">96 GB / 卡 (8卡 768 GB)</td><td class="col-val">144 GB HiZQ 2.0 (8卡 1.15 TB)</td><td class="col-muted">128 GB HiBL 1.0 (高容低成本)</td></tr>
            <tr><td class="col-key">单卡显存带宽</td><td class="col-val">4.0 TB/s (8卡合 32 TB/s)</td><td class="col-val">4.0 TB/s (8卡合 32 TB/s)</td><td class="col-muted">1.6 TB/s</td></tr>
            <tr><td class="col-key">MXFP4 算力</td><td class="col-val">12.4–14.27 PFLOPS (整机)</td><td class="col-val">~2 PFLOPS / 卡 (8卡 16 PF)</td><td class="col-muted">~2 PFLOPS / 卡</td></tr>
            <tr><td class="col-key">FP8 / HiF8 算力</td><td class="col-val">6.43–7.35 PFLOPS (整机)</td><td class="col-val">~1 PFLOPS / 卡 (8卡 8 PF)</td><td class="col-muted">~1 PFLOPS / 卡</td></tr>
            <tr><td class="col-key">FP16 / BF16 稠密</td><td class="col-val">3.40–3.88 PFLOPS (整机)</td><td class="col-val">~486 TFLOPS / 卡</td><td class="col-muted">—</td></tr>
            <tr><td class="col-key">达芬奇 v3 架构</td><td class="col-val">SIMD / SIMT 双编程模型</td><td class="col-val">SIMD / SIMT 双编程模型</td><td class="col-muted">SIMD / SIMT 双编程模型</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'bandwidth') {
    el.innerHTML = `
      <p class="enc-intro">Atlas 650E 的互联精髓在于<strong>「机内 8 卡灵衢 UB 2.0 Full-Mesh (13.4 TB/s 双向) + 机间双机 16 卡无交换直连 + 8× 400G UBoE/RoCE」</strong>三层清晰分工：</p>
      <div class="topo-canvas-box" style="margin-bottom:16px">
        <svg viewBox="0 0 980 390" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
          <text x="490" y="24" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">华为 Atlas 650E (8× 昇腾 950DT) 机内全互联与双机 16卡无交换架构图</text>

          <!-- Upper 4U Host Layer -->
          <rect x="44" y="44" width="380" height="62" rx="8" fill="#1e1233" stroke="#a855f7" stroke-width="1.8"/>
          <text x="234" y="70" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">上层 4U 主机抽屉：2× 鲲鹏 950 (最高 192 核 @ 2.3GHz)</text>
          <text x="234" y="92" text-anchor="middle" fill="#c084fc" font-size="10.5" font-family="monospace">24× DDR5-6400 槽 (最高 ~2.3 TB) · KV-Cache 温层卸载</text>

          <rect x="460" y="44" width="476" height="62" rx="8" fill="#0d262f" stroke="#38bdf8" stroke-width="1.8"/>
          <text x="698" y="70" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">横向集群 Scale-Out：8× 400G UBoE / RoCE 计算网卡</text>
          <text x="698" y="92" text-anchor="middle" fill="#7dd3fc" font-size="10.5" font-family="monospace">聚合 3.2 Tb/s 单向 / 6.4 Tb/s 双向 (等效 400单 / 800双 GB/s)</text>

          <!-- Server #1 8x 950DT Full Mesh -->
          <rect x="44" y="132" width="430" height="200" rx="10" fill="#291408" stroke="#f97316" stroke-width="2"/>
          <text x="259" y="156" text-anchor="middle" fill="#fb923c" font-size="13" font-weight="800">Atlas 650E #1 — 下层 10U · 8× 昇腾 950DT (VCE 风冷)</text>
          ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const col = i % 4;
            const row = Math.floor(i / 4);
            const bx = 62 + col * 100;
            const by = 172 + row * 68;
            return `
              <rect x="${bx}" y="${by}" width="88" height="52" rx="6" fill="#431c08" stroke="#f97316" stroke-width="1.4"/>
              <text x="${bx + 44}" y="${by + 20}" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="800">950DT #${i}</text>
              <text x="${bx + 44}" y="${by + 36}" text-anchor="middle" fill="#00f5d4" font-size="9" font-family="monospace">4.0 TB/s</text>
              <text x="${bx + 44}" y="${by + 48}" text-anchor="middle" fill="#fdba74" font-size="8" font-family="monospace">96/144GB</text>
            `;
          }).join('')}
          <text x="259" y="320" text-anchor="middle" fill="#00f5d4" font-size="10.5" font-family="monospace" font-weight="700">板内 UB 2.0 Full-Mesh: 13.4 TB/s 双向 (单卡 840单/1,680双 GB/s)</text>

          <!-- Direct Switchless UB 2.0 Link Bridge -->
          <rect x="484" y="188" width="128" height="86" rx="8" fill="#092c2a" stroke="#00f5d4" stroke-width="2" stroke-dasharray="5,3"/>
          <text x="548" y="214" text-anchor="middle" fill="#00f5d4" font-size="11.5" font-weight="800">UB 2.0 直连</text>
          <text x="548" y="234" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">0 外部交换机!</text>
          <text x="548" y="254" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="monospace">双机 16 卡直成域</text>
          <line x1="474" y1="231" x2="484" y2="231" stroke="#00f5d4" stroke-width="3"/>
          <line x1="612" y1="231" x2="622" y2="231" stroke="#00f5d4" stroke-width="3"/>

          <!-- Server #2 8x 950DT Full Mesh -->
          <rect x="622" y="132" width="314" height="200" rx="10" fill="#291408" stroke="#fb923c" stroke-width="2"/>
          <text x="779" y="156" text-anchor="middle" fill="#fdba74" font-size="12.5" font-weight="800">Atlas 650E #2 (选配双机 16卡)</text>
          <rect x="646" y="176" width="266" height="64" rx="7" fill="#3a1909" stroke="#f97316" stroke-width="1.3"/>
          <text x="779" y="202" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">8× 昇腾 950DT (14U 纯风冷)</text>
          <text x="779" y="224" text-anchor="middle" fill="#00f5d4" font-size="10" font-family="monospace">合体后 16 卡: 1.54TB / 2.3TB HBM</text>

          <rect x="646" y="254" width="266" height="58" rx="7" fill="#0f172a" stroke="#38bdf8" stroke-width="1.3"/>
          <text x="779" y="278" text-anchor="middle" fill="#7dd3fc" font-size="11" font-weight="800">更大规模风冷超节点演进 (Atlas 850E)</text>
          <text x="779" y="298" text-anchor="middle" fill="#cbd5e1" font-size="9.5" font-family="monospace">+ LingQu 550 Box 交换盒 → 32 / 64 / 96+ 卡</text>

          <!-- Bottom Bar -->
          <rect x="44" y="346" width="892" height="32" rx="6" fill="#0f172a" stroke="#f97316" stroke-width="1.2"/>
          <text x="490" y="367" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="700">标准 42U 风冷机柜可稳放 2 台 14U Atlas 650E (28U)，无需液冷改造与外部交换机即可满血运行 671B 参数大模型！</text>
        </svg>
      </div>
      <div class="enc-bars">
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">8卡 HBM 聚合显存带宽</span><span class="enc-bar-val" style="color:#f97316">32 TB/s 聚合</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:100%;background:#f97316"></div></div><div class="enc-bar-proto">8× 4.0 TB/s (实机 768 GB / 满血 HiZQ 2.0 1.15 TB)</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">机内 8卡 灵衢 UB 2.0 Full-Mesh</span><span class="enc-bar-val" style="color:#00f5d4">6.7单 / 13.4双 TB/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:84%;background:#00f5d4"></div></div><div class="enc-bar-proto">单卡 840单 / 1,680双 GB/s (硅片上限 2 TB/s · 逼近 NVLink 5 14.4 TB/s)</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">跨机计算网络 (8× 400G UBoE / RoCE)</span><span class="enc-bar-val" style="color:#38bdf8">3.2单 / 6.4双 Tb/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:45%;background:#38bdf8"></div></div><div class="enc-bar-proto">等效字节 400单 / 800双 GB/s · 与 DGX B200 (8× 400G CX-7) 对等</div></div>
      </div>`;
    return;
  }

  if (tabId === 'power') {
    el.innerHTML = `
      <p class="enc-intro">Atlas 650E 用 <strong>14U 高度空间 + VCE 相变均热板</strong> 攻克了传统风冷机房部署新一代 8 卡旗舰的散热难题，并在供电上同时兼容 220V 交流电与国内运营商/政企普遍采用的 240V/336V 高压直流（HVDC）。</p>
      <div class="enc-section-label">14.5–15.6 kW 整机满载功耗拆解</div>
      <div class="enc-stacked-bar">
        <div class="enc-seg" style="width:52%;background:#f97316"><span>8× 950DT (~5.6 kW+ 峰值)</span></div>
        <div class="enc-seg" style="width:16%;background:#a855f7"><span>2× 鲲鹏 950 + 24 DDR5</span></div>
        <div class="enc-seg" style="width:16%;background:#38bdf8"><span>14U 高静压风扇墙</span></div>
        <div class="enc-seg" style="width:16%;background:#f59e0b"><span>8×400G/盘/电源损耗</span></div>
      </div>
      <div class="enc-kpi-grid three-col" style="margin-top:16px">
        <div class="enc-kpi"><div class="enc-kpi-k">最大整机功耗</div><div class="enc-kpi-v">14.5–15.6 kW</div><div class="enc-kpi-s">与 DGX B200 (14.3 kW) 持平</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">冗余电源架构</div><div class="enc-kpi-v">6× 3.0 kW (5+1)</div><div class="enc-kpi-s">支持 220V AC 与 240/336V HVDC</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">散热架构与高度</div><div class="enc-kpi-v">14U VCE 纯风冷</div><div class="enc-kpi-s">免液冷改造 · 42U 柜可放 2 台</div></div>
      </div>`;
    return;
  }

  if (tabId === 'compare') {
    el.innerHTML = `
      <p class="enc-intro">把华为新一代 昇腾 950DT (Atlas 650E) 与 NVIDIA DGX B200、GB300 NVL72 以及华为 CloudMatrix 384 放在一张表里全面对比，清楚看懂风冷 8 卡与液冷超节点各自的黄金生态位：</p>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr>${FOUR_SYSTEM_COMPARE.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${FOUR_SYSTEM_COMPARE.rows.map((r) => `<tr><td class="col-key">${r[0]}</td><td class="col-muted">${r[1]}</td><td class="col-muted">${r[2]}</td><td class="col-muted">${r[3]}</td><td class="col-val" style="color:#fb923c">${r[4]}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }
}

createHardwareStudio({
  accentColor: '#f97316',
  defaultMode: 'chassis',
  modeRootSpec: { chassis: 'chassis_overview', npu_board: 'npu_overview', cpu_power: 'cpu_power_overview', dual_16: 'dual_16_overview' },
  hierarchyByMode: A950DT_HIERARCHY,
  componentSpecs: A950DT_SPECS,
  subpartSpecs: A950DT_SUBPARTS,
  partGuides: A950DT_GUIDES,
  bandwidthLinks: A950DT_BANDWIDTH_LINKS,
  encyclopediaTabs: ENCYCLOPEDIA_TABS,
  renderEncyclopediaTab: renderTab,
  buildViews: () => buildA950dtViews(mats),
  floorYByMode: { chassis: 0, npu_board: -0.62, cpu_power: -0.58, dual_16: 0 }
});
