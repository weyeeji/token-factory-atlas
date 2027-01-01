import { createMaterials } from '../../utils/materials.js';
import { createHardwareStudio } from '../../core/studioApp.js';
import { mountPlatformSwitcher } from '../../core/platformNav.js';
import { buildRubinViews } from './rubinModels.js';
import {
  RUBIN_HIERARCHY,
  RUBIN_SPECS,
  RUBIN_SUBPARTS,
  RUBIN_GUIDES,
  RUBIN_BANDWIDTH_LINKS,
  RUBIN_ROADMAP,
  RUBIN_VS_GB300_COMPARE
} from './rubinData.js';

mountPlatformSwitcher('rubin');

const mats = createMaterials();

const ENCYCLOPEDIA_TABS = [
  { id: 'guide', label: '🎓 从零到大师导览' },
  { id: 'compute', label: '⚡ Rubin 算力 & HBM4' },
  { id: 'bandwidth', label: '⇄ 2D 拓扑架构图' },
  { id: 'power', label: '🔋 800V DC & 100% DLC' },
  { id: 'compare', label: '⚖ Vera Rubin vs GB300' }
];

function renderTab(tabId, el, onJump) {
  if (tabId === 'guide') {
    el.innerHTML = `
      <p class="enc-intro"><strong>NVIDIA Vera Rubin NVL72（VR200）</strong> 是面向万亿参数 Agentic 推理与吉瓦级 AI 工厂的下一代 48U 液冷超节点：在单座机柜内汇聚 <strong>72× 3nm 双芯 Rubin GPU</strong>、<strong>36× 88核自研 Olympus Vera CPU</strong>、<strong>20.736 TB HBM4（1.584 PB/s）</strong>、<strong>NVLink 6（259.2 ≈ 260 TB/s 双向）</strong> 以及原生 <strong>800V DC 100% 温水液冷</strong>生态。</p>
      <div class="roadmap-grid">
        ${RUBIN_ROADMAP.map((s, i) => `
          <div class="roadmap-card">
            <div class="rm-top"><span class="rm-step">STEP ${s.step}</span><span class="rm-level" style="color:${s.levelColor};border-color:${s.levelColor}55;background:${s.levelColor}18">${s.level}</span></div>
            <h3>${s.title}</h3>
            <p class="rm-summary">${s.summary}</p>
            <div class="rm-facts">${s.keyFacts.map((f) => `<span class="rm-fact-pill">${f}</span>`).join('')}</div>
            <button class="rm-jump-btn" data-j="${i}">${s.jumpLabel}</button>
          </div>`).join('')}
      </div>`;
    el.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => onJump(RUBIN_ROADMAP[Number(b.dataset.j)].jumpAction)));
    return;
  }

  if (tabId === 'compute') {
    el.innerHTML = `
      <p class="enc-intro">所有核心指标严格区分<strong>稠密（Dense）</strong>与<strong>稀疏（Sparse，第三代 Transformer Engine 硬件自适应压缩）</strong>，并清晰拆解单卡 Rubin GPU 与整柜 72 卡聚合口径：</p>
      <div class="enc-kpi-grid">
        <div class="enc-kpi"><div class="enc-kpi-k">NVFP4 算力 (整柜)</div><div class="enc-kpi-v">2.52 稠 / 3.60 稀 EF</div><div class="enc-kpi-s">单卡 35 PF 稠(训) / 50 PF 稀(推)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">FP8 &amp; BF16 (整柜稠密)</div><div class="enc-kpi-v">1.26 EF / 288 PF</div><div class="enc-kpi-s">单卡 17.5 PF FP8 · 4.0 PF BF16</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">HBM4 显存 &amp; 带宽</div><div class="enc-kpi-v">20.736 TB · 1.584 PB/s</div><div class="enc-kpi-s">单卡 288 GB @ 22.0 TB/s (8堆栈)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">统一高速内存池</div><div class="enc-kpi-v">74.74 TB</div><div class="enc-kpi-s">20.736 TB HBM4 + 54 TB LPDDR5X</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>计算精度 / 硅片维度</th><th>单颗 Rubin 双芯 GPU</th><th>整柜 Vera Rubin NVL72 (72× GPU)</th><th>架构与稀疏口径说明</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">NVFP4 推理 (稀疏)</td><td class="col-val">50.0 PFLOPS</td><td class="col-val">3,600 PF (3.60 EFLOPS)</td><td class="col-muted">第 3 代 TE 硬件自适应压缩/稀疏</td></tr>
            <tr class="highlight-row"><td class="col-key">NVFP4 训练 (稠密)</td><td class="col-val">35.0 PFLOPS</td><td class="col-val">2,520 PF (2.52 EFLOPS)</td><td class="col-muted">100% 纯稠密训练峰值</td></tr>
            <tr><td class="col-key">FP8 / FP6 (稠密)</td><td class="col-val">17.5 PFLOPS</td><td class="col-val">1,260 PF (1.26 EFLOPS)</td><td class="col-muted">100% 稠密 (GB300 稠密的 3.5×)</td></tr>
            <tr><td class="col-key">BF16 / FP16 (稠密)</td><td class="col-val">4.0 PFLOPS</td><td class="col-val">288.0 PFLOPS</td><td class="col-muted">100% 稠密矩阵算力</td></tr>
            <tr><td class="col-key">TF32 (稠密)</td><td class="col-val">2.0 PFLOPS</td><td class="col-val">144.0 PFLOPS</td><td class="col-muted">科学计算与混合精度训练</td></tr>
            <tr><td class="col-key">FP32 / FP64</td><td class="col-val">130 TF / 33.33 TF</td><td class="col-val">9,360 TF / 2,400 TF</td><td class="col-muted">高精度矢量与 HPC 双精度</td></tr>
            <tr><td class="col-key">硅片与封装规格</td><td class="col-val">TSMC 3nm · 336B · 224 SM</td><td class="col-val">896 Tensor Cores/卡 · CoWoS-L</td><td class="col-muted">双光罩级芯片 + 8× HBM4 · 单卡 TDP 官方未披露</td></tr>
            <tr><td class="col-key">主机 Vera CPU</td><td class="col-val">88核 Olympus / 176线程</td><td class="col-val">36颗 = 3,168 核 / 6,336 线程</td><td class="col-muted">54.0 TB LPDDR5X (SOCAMM) · 64.8≈65 TB/s C2C</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'bandwidth') {
    el.innerHTML = `
      <p class="enc-intro">Vera Rubin NVL72 构建了清晰的四层高速互联金字塔：<strong>芯片级 22.0 TB/s HBM4 → CPU-GPU 1.8 TB/s NVLink-C2C → 柜内 72 卡 259.2 TB/s (标称 260 TB/s) NVLink 6 → 跨柜 28.8 TB/s 双向 ConnectX-9 全光网</strong>：</p>
      <div class="topo-canvas-box" style="margin-bottom:16px">
        <svg viewBox="0 0 980 410" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
          <text x="490" y="24" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">NVIDIA Vera Rubin NVL72 — 48U 机柜与 800V DC AI 工厂 2D 互联拓扑图</text>

          <!-- Top Scale-Out Optical Spine -->
          <rect x="44" y="42" width="590" height="58" rx="8" fill="#092933" stroke="#00f5d4" stroke-width="1.8"/>
          <text x="339" y="66" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">东西向 Scale-Out：144× ConnectX-9 SuperNIC (Quantum-X800 IB / Spectrum-6)</text>
          <text x="339" y="86" text-anchor="middle" fill="#00f5d4" font-size="10.5" font-family="monospace">单 GPU 1.6单/3.2双 Tb/s (200/400 GB/s) → 整柜 115.2单/230.4双 Tb/s = 14.4单 / 28.8双 TB/s</text>

          <rect x="652" y="42" width="284" height="58" rx="8" fill="#131f38" stroke="#38bdf8" stroke-width="1.8"/>
          <text x="794" y="66" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">南北向：18× BlueField-4 DPU</text>
          <text x="794" y="86" text-anchor="middle" fill="#7dd3fc" font-size="10" font-family="monospace">800G单/1.6T双/盘 → 14.4单/28.8双 Tb/s</text>

          <!-- Left: Compute Tray Internal Block (Bianca Gen-2) -->
          <rect x="44" y="122" width="530" height="224" rx="10" fill="#101d11" stroke="#76b900" stroke-width="2"/>
          <text x="309" y="146" text-anchor="middle" fill="#95e600" font-size="12.5" font-weight="800">18× Vera Rubin 计算托盘 (Bianca / MGX Gen-2 · 100% DLC 零风扇)</text>

          <!-- 2x Vera CPUs -->
          <rect x="66" y="160" width="232" height="52" rx="6" fill="#23133b" stroke="#a855f7" stroke-width="1.4"/>
          <text x="182" y="182" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">Vera CPU #0 (88核 / 176线程)</text>
          <text x="182" y="200" text-anchor="middle" fill="#d8b4fe" font-size="9.5" font-family="monospace">1.5 TB LPDDR5X · 1.8 TB/s 双 C2C</text>

          <rect x="320" y="160" width="232" height="52" rx="6" fill="#23133b" stroke="#a855f7" stroke-width="1.4"/>
          <text x="436" y="182" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">Vera CPU #1 (88核 / 176线程)</text>
          <text x="436" y="200" text-anchor="middle" fill="#d8b4fe" font-size="9.5" font-family="monospace">1.5 TB LPDDR5X · 1.8 TB/s 双 C2C</text>

          <!-- C2C Connectors -->
          <line x1="126" y1="212" x2="126" y2="238" stroke="#a855f7" stroke-width="2.5"/>
          <line x1="240" y1="212" x2="240" y2="238" stroke="#a855f7" stroke-width="2.5"/>
          <line x1="378" y1="212" x2="378" y2="238" stroke="#a855f7" stroke-width="2.5"/>
          <line x1="492" y1="212" x2="492" y2="238" stroke="#a855f7" stroke-width="2.5"/>

          <!-- 4x Rubin GPUs -->
          ${[0, 1, 2, 3].map((i) => {
            const x = 66 + i * 124;
            return `
              <rect x="${x}" y="238" width="114" height="64" rx="6" fill="#1b3010" stroke="#95e600" stroke-width="1.5"/>
              <text x="${x + 57}" y="258" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="800">Rubin GPU #${i}</text>
              <text x="${x + 57}" y="274" text-anchor="middle" fill="#00f5d4" font-size="9" font-family="monospace">288GB HBM4</text>
              <text x="${x + 57}" y="290" text-anchor="middle" fill="#bef264" font-size="9" font-family="monospace">22.0 TB/s · 3nm</text>
            `;
          }).join('')}
          <text x="309" y="330" text-anchor="middle" fill="#cbd5e1" font-size="10" font-family="monospace">整柜 18 托盘汇总：72× Rubin (20.736 TB HBM4 @ 1.584 PB/s) + 36× Vera (54 TB) = 74.74 TB</text>

          <!-- Right: NVLink 6 Cableless Backplane + 9 Switch Trays -->
          <line x1="574" y1="270" x2="612" y2="270" stroke="#00f5d4" stroke-width="4"/>
          <rect x="612" y="122" width="324" height="122" rx="10" fill="#08242e" stroke="#00f5d4" stroke-width="2"/>
          <text x="774" y="148" text-anchor="middle" fill="#00f5d4" font-size="12.5" font-weight="800">9× NVLink 6 交换托盘 + 无缆盲插背板</text>
          <text x="774" y="172" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="700">72 GPU 非阻塞 All-to-All 统一域</text>
          <text x="774" y="196" text-anchor="middle" fill="#7dd3fc" font-size="10.5" font-family="monospace">单卡：1.8单 / 3.6双 TB/s (28.8 Tb/s 双)</text>
          <text x="774" y="218" text-anchor="middle" fill="#95e600" font-size="11" font-family="monospace" font-weight="700">整柜：129.6单 / 259.2双 TB/s (标称 260)</text>

          <!-- Right Bottom: 800V DC & 100% DLC -->
          <rect x="612" y="256" width="324" height="90" rx="10" fill="#261b08" stroke="#f59e0b" stroke-width="1.8"/>
          <text x="774" y="280" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="800">800V DC 高压直流 &amp; 100% 温水 DLC</text>
          <text x="774" y="302" text-anchor="middle" fill="#e2e8f0" font-size="10">动态功率转向 · 零托盘风扇 · 面向吉瓦级工厂</text>
          <text x="774" y="324" text-anchor="middle" fill="#fdba74" font-size="9.8" font-family="monospace">固定 kW 官方未披露 (OEM 实装 ~180–230+ kW)</text>

          <!-- Vertical Links to Top Scale-Out -->
          <line x1="250" y1="122" x2="250" y2="100" stroke="#00f5d4" stroke-width="2.5"/>
          <line x1="794" y1="122" x2="794" y2="100" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4,3"/>

          <!-- Bottom Banner -->
          <rect x="44" y="362" width="892" height="34" rx="6" fill="#0f172a" stroke="#76b900" stroke-width="1.2"/>
          <text x="490" y="384" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="700">算力 3.60 EF 稀 / 2.52 EF 稠 · 显存 1.584 PB/s · 柜内 NVLink 6 260 TB/s · 跨柜 CX-9 28.8 TB/s 双向全线平衡！</text>
        </svg>
      </div>
      <div class="enc-bars">
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">72卡 HBM4 聚合显存带宽</span><span class="enc-bar-val" style="color:#76b900">1.584 PB/s (1,584 TB/s)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:100%;background:#76b900"></div></div><div class="enc-bar-proto">72× 22.0 TB/s (20.736 TB HBM4) · GB300 (576 TB/s) 的 2.75 倍</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">72卡 NVLink 6 Scale-Up 柜内域</span><span class="enc-bar-val" style="color:#00f5d4">129.6单 / 259.2双 TB/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:82%;background:#00f5d4"></div></div><div class="enc-bar-proto">标称 260 TB/s · 单卡 1.8单 / 3.6双 TB/s (14.4单 / 28.8双 Tb/s)</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">36× Vera NVLink-C2C 一致性总线</span><span class="enc-bar-val" style="color:#a855f7">32.4单 / 64.8双 TB/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:52%;background:#a855f7"></div></div><div class="enc-bar-proto">标称 65 TB/s · 单 Vera CPU 0.9单 / 1.8双 TB/s 直连 54.0 TB LPDDR5X</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">144× ConnectX-9 东西向 Scale-Out</span><span class="enc-bar-val" style="color:#38bdf8">14.4单 / 28.8双 TB/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:36%;background:#38bdf8"></div></div><div class="enc-bar-proto">115.2单 / 230.4双 Tb/s (另含 18× BlueField-4 南北向 14.4单 / 28.8双 Tb/s)</div></div>
      </div>`;
    return;
  }

  if (tabId === 'power') {
    el.innerHTML = `
      <p class="enc-intro">Vera Rubin NVL72 面向百千瓦至兆瓦级 AI 工厂带来两大基础设施革命：<strong>100% 温水直触液冷（零托盘风扇）</strong> 与 <strong>800V DC 高压直流配电生态</strong>。在功耗披露上我们严格遵守官方口径：</p>
      <div class="enc-kpi-grid three-col" style="margin-bottom:16px">
        <div class="enc-kpi"><div class="enc-kpi-k">官方固定额定功耗</div><div class="enc-kpi-v" style="font-size:17px">官方未披露</div><div class="enc-kpi-s">按 OEM 电源框与功率档位配置</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">OEM 高密实装参考</div><div class="enc-kpi-v">~180–230+ kW</div><div class="enc-kpi-s">部分多柜分置配置亦见 110 kW 参考</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">散热与配电生态</div><div class="enc-kpi-v">100% DLC · 800V</div><div class="enc-kpi-s">温水进水 · 零托盘风扇 · 动态功率转向</div></div>
      </div>
      <div class="enc-section-label">800V DC 高压直流 vs 传统 54V DC 机柜母排工程对比</div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>供电工程维度</th><th>传统 54V DC MGX 母排</th><th>NVIDIA 800V DC AI 工厂生态</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">200 kW 级母排电流</td><td class="col-muted">~3,704 A (极高电流，铜排极其粗重)</td><td class="col-val">~250 A (电流暴降约 14.8 倍!)</td></tr>
            <tr><td class="col-key">配电转换链路</td><td class="col-muted">中压 AC → 480V AC → 54V 电源框 → 主板 VRM</td><td class="col-val">固态变压器 (SST) 直出 800V DC → 机柜直供</td></tr>
            <tr><td class="col-key">瞬态负载应对</td><td class="col-muted">易受万卡同步训练尖峰冲击</td><td class="col-val">原生支持动态功率转向 (Dynamic Power-Steering)</td></tr>
            <tr><td class="col-key">存量机房兼容性</td><td class="col-muted">适合 100–150 kW 级现有液冷机房</td><td class="col-val">OEM 实装亦可兼容传统 HV / 54V MGX 电源框</td></tr>
            <tr><td class="col-key">热管理协同</td><td class="col-muted">90% 液冷 + 10% 风冷 (仍需高噪风扇)</td><td class="col-val">100% 温水直触液冷 (Warm-Water DLC · 零托盘风扇)</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'compare') {
    el.innerHTML = `
      <p class="enc-intro">将 <strong>NVIDIA Vera Rubin NVL72（2026 H2）</strong> 与上一代标杆 <strong>NVIDIA GB300 NVL72（Blackwell Ultra）</strong> 逐项硬核对标，一眼看透 HBM4、3nm 双芯、Olympus Vera CPU、NVLink 6 与 800V DC 带来的代际飞跃：</p>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr>${RUBIN_VS_GB300_COMPARE.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${RUBIN_VS_GB300_COMPARE.rows.map((r) => `
              <tr>
                <td class="col-key">${r[0]}</td>
                <td class="col-muted">${r[1]}</td>
                <td class="col-val" style="color:#95e600">${r[2]}</td>
                <td class="col-val" style="color:#00f5d4">${r[3]}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }
}

createHardwareStudio({
  accentColor: '#76b900',
  defaultMode: 'rack',
  modeRootSpec: {
    rack: 'rack_overview',
    compute_tray: 'compute_tray_overview',
    rubin_die: 'rubin_die_overview',
    token_pod: 'token_pod_overview'
  },
  hierarchyByMode: RUBIN_HIERARCHY,
  componentSpecs: RUBIN_SPECS,
  subpartSpecs: RUBIN_SUBPARTS,
  partGuides: RUBIN_GUIDES,
  bandwidthLinks: RUBIN_BANDWIDTH_LINKS,
  encyclopediaTabs: ENCYCLOPEDIA_TABS,
  renderEncyclopediaTab: renderTab,
  buildViews: () => buildRubinViews(mats),
  floorYByMode: { rack: 0, compute_tray: -0.62, rubin_die: -0.62, token_pod: 0 },
  maxCameraDist: 22
});
