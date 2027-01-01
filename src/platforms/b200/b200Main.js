import { createMaterials } from '../../utils/materials.js';
import { createHardwareStudio } from '../../core/studioApp.js';
import { mountPlatformSwitcher, FOUR_SYSTEM_COMPARE } from '../../core/platformNav.js';
import { buildB200Views } from './b200Models.js';
import { B200_HIERARCHY, B200_SPECS, B200_SUBPARTS, B200_GUIDES, B200_BANDWIDTH_LINKS, B200_ROADMAP } from './b200Data.js';

mountPlatformSwitcher('b200');

const mats = createMaterials();

const ENCYCLOPEDIA_TABS = [
  { id: 'guide', label: '🎓 从零到大师导览' },
  { id: 'compute', label: '⚡ 算力与 AI 性能' },
  { id: 'bandwidth', label: '⇄ 2D 拓扑图 & 带宽' },
  { id: 'power', label: '🔋 14.3kW 供电与风冷' },
  { id: 'compare', label: '⚖ 四大旗舰横向对比' }
];

function renderTab(tabId, el, onJump) {
  if (tabId === 'guide') {
    el.innerHTML = `
      <p class="enc-intro">NVIDIA DGX B200 是全球出货量最大、资料最完善的 <strong>10U 8卡 Blackwell 风冷旗舰服务器</strong>，无需改造液冷机房即可直接上架标准数据中心。按以下 4 步即可彻底吃透整机结构：</p>
      <div class="roadmap-grid">
        ${B200_ROADMAP.map((s, i) => `
          <div class="roadmap-card">
            <div class="rm-top"><span class="rm-step">STEP ${s.step}</span><span class="rm-level" style="color:${s.levelColor};border-color:${s.levelColor}55;background:${s.levelColor}18">${s.level}</span></div>
            <h3>${s.title}</h3>
            <p class="rm-summary">${s.summary}</p>
            <div class="rm-facts">${s.keyFacts.map((f) => `<span class="rm-fact-pill">${f}</span>`).join('')}</div>
            <button class="rm-jump-btn" data-j="${i}">${s.jumpLabel}</button>
          </div>`).join('')}
      </div>`;
    el.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => onJump(B200_ROADMAP[Number(b.dataset.j)].jumpAction)));
    return;
  }

  if (tabId === 'compute') {
    el.innerHTML = `
      <p class="enc-intro">依据 NVIDIA DGX B200 官方 Datasheet，8 颗 1,000W 风冷 B200 SXM6 GPU 在 10U 空间内输出最高 144 PFLOPS FP4 稀疏算力与 1,440 GB HBM3e（64 TB/s 总显存带宽），单机即可完整承载 671B 参数大模型推理。</p>
      <div class="enc-kpi-grid">
        <div class="enc-kpi"><div class="enc-kpi-k">FP4 推理算力</div><div class="enc-kpi-v">72 / 144 PF</div><div class="enc-kpi-s">72 PF 稠密 / 144 PF 稀疏</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">FP8 训练算力</div><div class="enc-kpi-v">36 / 72 PF</div><div class="enc-kpi-s">36 PF 稠密 / 72 PF 稀疏</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">HBM3e 显存池</div><div class="enc-kpi-v">1,440 GB</div><div class="enc-kpi-s">8× 180 GB · 64 TB/s 聚合带宽</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">NVLink 5 全互连</div><div class="enc-kpi-v">14.4 TB/s 双</div><div class="enc-kpi-s">单向 7.2 TB/s (2× NVSwitch 5)</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>精度格式</th><th>单卡 B200 SXM6 (稠密 / 稀疏)</th><th>整机 8× B200 (稠密 / 稀疏)</th><th>典型用途</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">FP4 Tensor Core</td><td class="col-val">9 / 18 PFLOPS</td><td class="col-val">72 / 144 PFLOPS</td><td>万亿/千亿 MoE 大模型高并发推理</td></tr>
            <tr><td class="col-key">FP8 / FP6 Tensor Core</td><td class="col-val">4.5 / 9 PFLOPS</td><td class="col-val">36 / 72 PFLOPS</td><td>前沿大模型预训练与微调</td></tr>
            <tr><td class="col-key">BF16 / FP16 Tensor Core</td><td class="col-val">2.25 / 4.5 PFLOPS</td><td class="col-val">18 / 36 PFLOPS</td><td>高精度训练 / 科学计算 AI</td></tr>
            <tr><td class="col-key">TF32 Tensor Core</td><td class="col-val">1.12 / 2.25 PFLOPS</td><td class="col-val">9 / 18 PFLOPS</td><td>经典深度学习与仿真</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'bandwidth') {
    el.innerHTML = `
      <p class="enc-intro">DGX B200 内部采用「下层 8 卡 NVSwitch 5 全互连 (14.4 TB/s 双向) + 上层 PCIe Gen5 1:1 匹配 8× 400G ConnectX-7」经典拓扑，全部单/双向带宽核验如下：</p>
      <div class="topo-canvas-box" style="margin-bottom:16px">
        <svg viewBox="0 0 980 390" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
          <text x="490" y="24" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">NVIDIA DGX B200 内部全链路拓扑框图 (严格区分单向/双向)</text>
          <!-- Top: 2x Xeon 8570 -->
          <rect x="130" y="42" width="270" height="68" rx="9" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
          <text x="265" y="70" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">Intel Xeon Platinum 8570 #1 (56核)</text>
          <text x="265" y="92" text-anchor="middle" fill="#a855f7" font-size="11" font-family="monospace">16× DDR5 槽 (1–2 TB) · UPI 互联</text>
          <rect x="580" y="42" width="270" height="68" rx="9" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
          <text x="715" y="70" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">Intel Xeon Platinum 8570 #2 (56核)</text>
          <text x="715" y="92" text-anchor="middle" fill="#a855f7" font-size="11" font-family="monospace">16× DDR5 槽 (1–2 TB) · 2× M.2 OS</text>
          <line x1="400" y1="76" x2="580" y2="76" stroke="#38bdf8" stroke-width="2.5"/>
          <text x="490" y="68" text-anchor="middle" fill="#7dd3fc" font-size="10.5" font-family="monospace">Intel UPI 互联</text>

          <!-- Middle: PCIe Gen5 Switch Complex + 8x CX-7 + 2x BF-3 -->
          <rect x="30" y="138" width="440" height="58" rx="8" fill="#121e2b" stroke="#00f5d4" stroke-width="1.6"/>
          <text x="250" y="162" text-anchor="middle" fill="#00f5d4" font-size="12" font-weight="800">PCIe Gen5 Switch #1–2 + 4× CX-7 (400G) + 1× BF-3</text>
          <text x="250" y="182" text-anchor="middle" fill="#cbd5e1" font-size="10" font-family="monospace">GPUDirect RDMA · 4× 3.84TB U.2 NVMe</text>

          <rect x="510" y="138" width="440" height="58" rx="8" fill="#121e2b" stroke="#00f5d4" stroke-width="1.6"/>
          <text x="730" y="162" text-anchor="middle" fill="#00f5d4" font-size="12" font-weight="800">PCIe Gen5 Switch #3–4 + 4× CX-7 (400G) + 1× BF-3</text>
          <text x="730" y="182" text-anchor="middle" fill="#cbd5e1" font-size="10" font-family="monospace">GPUDirect RDMA · 4× 3.84TB U.2 NVMe</text>

          <line x1="250" y1="110" x2="250" y2="138" stroke="#a855f7" stroke-width="2.5"/>
          <line x1="730" y1="110" x2="730" y2="138" stroke="#a855f7" stroke-width="2.5"/>

          <!-- 8x B200 GPUs -->
          ${[0, 1, 2, 3, 4, 5, 6, 7].map((g) => {
            const x = 32 + g * 116;
            return `
              <line x1="${x + 52}" y1="196" x2="${x + 52}" y2="230" stroke="#a855f7" stroke-width="2"/>
              <rect x="${x}" y="230" width="104" height="58" rx="7" fill="#102b19" stroke="#76b900" stroke-width="1.8"/>
              <text x="${x + 52}" y="252" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">B200 #${g}</text>
              <text x="${x + 52}" y="268" text-anchor="middle" fill="#00f5d4" font-size="9.5" font-family="monospace">180GB · 8TB/s</text>
              <text x="${x + 52}" y="281" text-anchor="middle" fill="#facc15" font-size="8.5" font-family="monospace">1000W · 18PF</text>
              <line x1="${x + 52}" y1="288" x2="${x + 52}" y2="322" stroke="#f97316" stroke-width="2.4"/>
            `;
          }).join('')}
          <text x="490" y="218" text-anchor="middle" fill="#c084fc" font-size="10.5" font-family="monospace" font-weight="700">8× PCIe Gen5 x16 (单卡 64单 / 128双 GB/s)</text>

          <!-- Bottom: 2x NVSwitch 5 -->
          <rect x="80" y="322" width="820" height="48" rx="9" fill="#261709" stroke="#f97316" stroke-width="2"/>
          <text x="490" y="344" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">2× 第五代 NVSwitch ASIC (HGX B200 底板集成)</text>
          <text x="490" y="362" text-anchor="middle" fill="#fb923c" font-size="11" font-family="monospace" font-weight="700">每卡 900单 / 1,800双 GB/s · 整机 8 卡全互连 7.2单 / 14.4双 TB/s (SHARP v4)</text>
        </svg>
      </div>
      <div class="enc-bars">
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">8卡 HBM3e 聚合显存带宽</span><span class="enc-bar-val" style="color:#00f5d4">64 TB/s 聚合</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:100%;background:#00f5d4"></div></div><div class="enc-bar-proto">8× 8 TB/s (总容量 1,440 GB HBM3e)</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">HGX B200 8卡 NVLink 5 聚合域</span><span class="enc-bar-val" style="color:#95e600">7.2单 / 14.4双 TB/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:72%;background:#95e600"></div></div><div class="enc-bar-proto">单卡 900单 / 1,800双 GB/s · 2× 第五代 NVSwitch</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">跨机计算网络 (8× ConnectX-7 400G)</span><span class="enc-bar-val" style="color:#38bdf8">3.2单 / 6.4双 Tb/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:40%;background:#38bdf8"></div></div><div class="enc-bar-proto">等效字节 400单 / 800双 GB/s · 4× 双口 OSFP</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">存储/带内网络 (2× 双口 400G BlueField-3)</span><span class="enc-bar-val" style="color:#a855f7">1.6单 / 3.2双 Tb/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:26%;background:#a855f7"></div></div><div class="enc-bar-proto">等效字节 200单 / 400双 GB/s · RoCEv2 存储 & 管理</div></div>
      </div>`;
    return;
  }

  if (tabId === 'power') {
    el.innerHTML = `
      <p class="enc-intro">DGX B200 是纯风冷 8 卡旗舰的工程极限代表：整机最大功耗约 14.3 kW，靠 10U 超高机箱、8 座巨型均热板铜塔与 5 组高静压双转子风扇，在标准数据中心风冷机柜内即可满血稳定运行。</p>
      <div class="enc-section-label">14.3 kW 整机功耗拆解构成</div>
      <div class="enc-stacked-bar">
        <div class="enc-seg" style="width:56%;background:#76b900"><span>8× B200 (~8.0 kW)</span></div>
        <div class="enc-seg" style="width:12%;background:#38bdf8"><span>CPU+RAM</span></div>
        <div class="enc-seg" style="width:14%;background:#f97316"><span>风扇+交换</span></div>
        <div class="enc-seg" style="width:18%;background:#f59e0b"><span>网卡/盘/损耗</span></div>
      </div>
      <div class="enc-kpi-grid three-col" style="margin-top:16px">
        <div class="enc-kpi"><div class="enc-kpi-k">最大系统功耗</div><div class="enc-kpi-v">~14.3 kW</div><div class="enc-kpi-s">标准风冷机柜可部署 1–2 台</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">冗余电源架构</div><div class="enc-kpi-v">6× 3.3 kW (5+1)</div><div class="enc-kpi-s">200–240V AC · 16A/路</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">散热与尺寸</div><div class="enc-kpi-v">10U · 142.4 kg</div><div class="enc-kpi-s">5× 双转子风扇 · 444×482×897mm</div></div>
      </div>`;
    return;
  }

  if (tabId === 'compare') {
    el.innerHTML = `
      <p class="enc-intro">将 NVIDIA DGX B200 与 GB300 NVL72、华为 CloudMatrix 384、华为昇腾 950DT (Atlas 650E) 放在同一张表里横向对比，一眼看清风冷 8 卡机 vs 液冷超节点的本质差异：</p>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr>${FOUR_SYSTEM_COMPARE.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${FOUR_SYSTEM_COMPARE.rows.map((r) => `<tr><td class="col-key">${r[0]}</td><td class="col-muted">${r[1]}</td><td class="col-val" style="color:#95e600">${r[2]}</td><td class="col-muted">${r[3]}</td><td class="col-muted">${r[4]}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }
}

createHardwareStudio({
  accentColor: '#76b900',
  defaultMode: 'chassis',
  modeRootSpec: { chassis: 'chassis_overview', hgx: 'hgx_overview', host: 'host_overview', cooling: 'cooling_overview' },
  hierarchyByMode: B200_HIERARCHY,
  componentSpecs: B200_SPECS,
  subpartSpecs: B200_SUBPARTS,
  partGuides: B200_GUIDES,
  bandwidthLinks: B200_BANDWIDTH_LINKS,
  encyclopediaTabs: ENCYCLOPEDIA_TABS,
  renderEncyclopediaTab: renderTab,
  buildViews: () => buildB200Views(mats),
  floorYByMode: { chassis: 0, hgx: -0.65, host: -0.55, cooling: -0.35 }
});
