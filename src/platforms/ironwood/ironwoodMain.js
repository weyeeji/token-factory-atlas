import { createMaterials } from '../../utils/materials.js';
import { createHardwareStudio } from '../../core/studioApp.js';
import { mountPlatformSwitcher, FOUR_SYSTEM_COMPARE } from '../../core/platformNav.js';
import { buildIronwoodViews } from './ironwoodModels.js';
import {
  IRONWOOD_HIERARCHY,
  IRONWOOD_SPECS,
  IRONWOOD_SUBPARTS,
  IRONWOOD_GUIDES,
  IRONWOOD_BANDWIDTH_LINKS,
  IRONWOOD_ROADMAP
} from './ironwoodData.js';

mountPlatformSwitcher('ironwood');

const mats = createMaterials();

const ENCYCLOPEDIA_TABS = [
  { id: 'guide', label: '🎓 从零到大师导览' },
  { id: 'compute', label: '⚡ 芯片 / 64芯柜 / 9,216芯 Pod 算力' },
  { id: 'bandwidth', label: '⇄ 3D Torus + OCS 2D 原理图' },
  { id: 'power', label: '🔋 近 10 MW 液冷与 <15ms 功耗封顶' },
  { id: 'compare', label: '⚖ 旗舰超算横向对比' }
];

function renderTab(tabId, el, onJump) {
  if (tabId === 'guide') {
    el.innerHTML = `
      <p class="enc-intro"><strong>Google Cloud TPU v7 Ironwood (TPU7x)</strong> 是 Google 首代专为「推理时代 (Age of Inference)」深度优化的 7 代 TPU：以 <strong>双芯粒 (2× TensorCore + 4× SparseCore)</strong>、<strong>100% 稠密算力</strong>、<strong>4×4×4 3D 环面魔方液冷机柜</strong> 与 <strong>MEMS 全光电路交换机 (OCS)</strong>，将 9,216 颗芯片汇聚成 42.523 EF FP8 超级大脑！</p>
      <div class="roadmap-grid">
        ${IRONWOOD_ROADMAP.map((s, i) => `
          <div class="roadmap-card">
            <div class="rm-top"><span class="rm-step">STEP ${s.step}</span><span class="rm-level" style="color:${s.levelColor};border-color:${s.levelColor}55;background:${s.levelColor}18">${s.level}</span></div>
            <h3>${s.title}</h3>
            <p class="rm-summary">${s.summary}</p>
            <div class="rm-facts">${s.keyFacts.map((f) => `<span class="rm-fact-pill">${f}</span>`).join('')}</div>
            <button class="rm-jump-btn" data-j="${i}">${s.jumpLabel}</button>
          </div>`).join('')}
      </div>`;
    el.querySelectorAll('[data-j]').forEach((b) =>
      b.addEventListener('click', () => onJump(IRONWOOD_ROADMAP[Number(b.dataset.j)].jumpAction))
    );
    return;
  }

  if (tabId === 'compute') {
    el.innerHTML = `
      <p class="enc-intro">全部数据严格对齐 Google Cloud TPU7x 官方文档与 Hot Chips 披露：Google TPU 坚持 <strong>100% 纯稠密 (Dense)</strong> 算力口径（无 2:4 结构化权重稀疏翻倍水分），4× SparseCore 是专为超大嵌入表、排序与 MoE 不规则访存设计的独立硬件加速核；无原生 FP4，主打 FP8 推理与 BF16 训练。</p>
      <div class="enc-kpi-grid">
        <div class="enc-kpi"><div class="enc-kpi-k">单芯 FP8 稠密</div><div class="enc-kpi-v">4,614 TF</div><div class="enc-kpi-s">BF16 稠密 2,307 TF · 无原生 FP4</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">单芯 HBM3e 显存</div><div class="enc-kpi-v">192 GiB</div><div class="enc-kpi-s">8 堆栈 · 7,380 GB/s (7.38 TB/s)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">64芯魔方柜 FP8</div><div class="enc-kpi-v">295.3 PF</div><div class="enc-kpi-s">12 TiB HBM3e · 472.3 TB/s</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">9,216芯 Pod FP8</div><div class="enc-kpi-v">42.523 EF</div><div class="enc-kpi-s">1,728 TiB (标称 1.77 PB) · 68.01 PB/s</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>参数维度</th><th>单芯片 (1× TPU7x)</th><th>单机柜 (64× 4×4×4 魔方)</th><th>满配 SuperPod (144 柜 / 9,216 芯)</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">硅片 / 拓扑配置</td><td class="col-val">双芯粒 (2× TC + 4× SC)</td><td class="col-val">4×4×4 3D Torus (16 主机×4芯)</td><td class="col-val">144 柜 · 2,304 主机 · OCS 全光重构</td></tr>
            <tr><td class="col-key">FP8 稠密算力</td><td class="col-val">4,614 TFLOPS (4.614 PF)</td><td class="col-val">295.3 PF (295.296 PF)</td><td class="col-val">42.523 EFLOPS (42,522.6 PF)</td></tr>
            <tr><td class="col-key">BF16 稠密算力</td><td class="col-val">2,307 TFLOPS (2.307 PF)</td><td class="col-val">147.6 PF (147.648 PF)</td><td class="col-val">21.261 EFLOPS (21,261.3 PF)</td></tr>
            <tr><td class="col-key">FP4 支持说明</td><td class="col-muted">无原生 FP4 (主打 FP8+BF16)</td><td class="col-muted">无原生 FP4</td><td class="col-muted">无原生 FP4</td></tr>
            <tr><td class="col-key">HBM3e 显存容量</td><td class="col-val">192 GiB (~206.2 GB 十进制)</td><td class="col-val">12 TiB (13.19 TB 十进制)</td><td class="col-val">1,728 TiB = 1.6875 PiB (标称 1.77 PB / 十进制 1.90 PB)</td></tr>
            <tr><td class="col-key">HBM3e 显存带宽</td><td class="col-val">7,380 GB/s (7.38 TB/s)</td><td class="col-val">472.3 TB/s (472.32 TB/s)</td><td class="col-val">68.01 PB/s (68.014 PB/s)</td></tr>
            <tr><td class="col-key">ICI Scale-Up 带宽</td><td class="col-val">600单 / 1,200双 GB/s (6 轴)</td><td class="col-val">38.4单 / 76.8双 TB/s</td><td class="col-val">5.53单 / 11.06双 PB/s (11.059)</td></tr>
            <tr><td class="col-key">DCN Scale-Out</td><td class="col-val">100单 / 200双 Gb/s (12.5/25 GB/s)</td><td class="col-val">6.4 Tb/s 单向</td><td class="col-val">921.6 Tb/s 单向</td></tr>
            <tr><td class="col-key">制程与功耗口径</td><td class="col-muted">制程/单芯 TDP 官方未披露</td><td class="col-val">~69.4 kW 均 · 峰值 >100 kW</td><td class="col-val">官方披露近 10 MW (<15 ms 封顶)</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'bandwidth') {
    el.innerHTML = `
      <p class="enc-intro">Ironwood 的灵魂在于<strong>「单柜 4×4×4 3D 环面魔方 (6向 ICI 无电交换机) + 跨 144 柜 MEMS 全光电路交换机 (OCS) + DCN 外联」</strong>三层清晰协同：既省掉海量电交换芯片功耗，又能在物理光层毫秒级重构拓扑与绕障！</p>
      <div class="topo-canvas-box" style="margin-bottom:16px">
        <svg viewBox="0 0 980 410" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="iwOcsGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#06b6d4"/>
              <stop offset="50%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#4285f4"/>
            </linearGradient>
          </defs>
          <text x="490" y="24" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">Google TPU v7 Ironwood — 4×4×4 3D Torus 魔方柜 &amp; 9,216 芯 MEMS OCS 全光拓扑图</text>

          <!-- Elevated MEMS Optical Circuit Switch (OCS) Fabric -->
          <rect x="190" y="42" width="600" height="84" rx="10" fill="#231908" stroke="#f59e0b" stroke-width="2"/>
          <text x="490" y="65" text-anchor="middle" fill="#fbbf24" font-size="13" font-weight="800">高空 MEMS 微镜阵列全光电路交换机 (Optical Circuit Switches · OCS)</text>
          <text x="490" y="85" text-anchor="middle" fill="#fde68a" font-size="10.5" font-family="monospace">物理硅微镜偏转激光 · 零光-电-光转换 · 动态重构 3D Torus 切片 &amp; 单柜故障光路自愈</text>
          <!-- Stylized MEMS Mirror Icons -->
          ${[0, 1, 2, 3, 4, 5].map((m) => `
            <g transform="translate(${250 + m * 88}, 96)">
              <rect x="0" y="0" width="52" height="18" rx="4" fill="#451a03" stroke="#f59e0b" stroke-width="1.2"/>
              <line x1="10" y1="13" x2="42" y2="5" stroke="#fde68a" stroke-width="2"/>
            </g>`).join('')}

          <!-- Optical Fibers connecting OCS to 3D Torus Cube Racks -->
          <path d="M 276 126 C 276 155, 195 148, 195 178" fill="none" stroke="#06b6d4" stroke-width="2.6"/>
          <path d="M 364 126 C 364 155, 225 148, 225 178" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="5,3"/>
          <path d="M 490 126 L 490 178" fill="none" stroke="#06b6d4" stroke-width="2.8"/>
          <path d="M 616 126 C 616 155, 755 148, 755 178" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-dasharray="5,3"/>
          <path d="M 704 126 C 704 155, 785 148, 785 178" fill="none" stroke="#06b6d4" stroke-width="2.6"/>
          <rect x="372" y="138" width="236" height="24" rx="5" fill="#082433" stroke="#06b6d4" stroke-width="1.2"/>
          <text x="490" y="154" text-anchor="middle" fill="#67e8f9" font-size="10.5" font-family="monospace" font-weight="700">Pod 全光 ICI: 5.53单 / 11.06双 PB/s</text>

          <!-- Left Rack: Detailed 4x4x4 3D Torus Cube Visualization -->
          <rect x="44" y="178" width="320" height="176" rx="10" fill="#0a1931" stroke="#4285f4" stroke-width="2"/>
          <text x="204" y="200" text-anchor="middle" fill="#93c5fd" font-size="12.5" font-weight="800">魔方柜 #1 · 64× TPU7x (4×4×4 3D Torus)</text>
          <!-- 4x4 isometric-shifted torus nodes with X/Y/Z axes + wrap arcs -->
          ${[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => {
            const nx = 96 + c * 52 + (3 - r) * 14;
            const ny = 224 + r * 24;
            return `
              <rect x="${nx - 14}" y="${ny - 8}" width="28" height="16" rx="3" fill="#1d4ed8" stroke="#60a5fa" stroke-width="1.1"/>
              <text x="${nx}" y="${ny + 3}" text-anchor="middle" fill="#fff" font-size="7.5" font-family="monospace">×4</text>
            `;
          }).join('')).join('')}
          <!-- Wrap-around Torus Arc indicator -->
          <path d="M 86 232 C 58 265, 58 292, 86 304" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="4,2"/>
          <path d="M 308 224 C 344 252, 344 288, 308 304" fill="none" stroke="#06b6d4" stroke-width="2" stroke-dasharray="4,2"/>
          <text x="204" y="330" text-anchor="middle" fill="#67e8f9" font-size="10" font-family="monospace">单柜: 295.3 PF FP8 · 12 TiB HBM3e (472.3 TB/s)</text>
          <text x="204" y="346" text-anchor="middle" fill="#fbbf24" font-size="9.5" font-family="monospace">±X/±Y/±Z 6向 ICI: 38.4单 / 76.8双 TB/s</text>

          <!-- Center Rack: Chiplet + Tray Zoom Summary -->
          <rect x="382" y="178" width="216" height="176" rx="10" fill="#0d2236" stroke="#06b6d4" stroke-width="1.8"/>
          <text x="490" y="200" text-anchor="middle" fill="#67e8f9" font-size="12" font-weight="800">单芯 TPU7x 双芯粒解剖</text>
          <rect x="404" y="214" width="78" height="44" rx="5" fill="#1e3a8a" stroke="#60a5fa" stroke-width="1.2"/>
          <text x="443" y="233" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="700">TensorCore #0</text>
          <text x="443" y="248" text-anchor="middle" fill="#fbbf24" font-size="8.5" font-family="monospace">+ 2× SparseCore</text>
          <rect x="498" y="214" width="78" height="44" rx="5" fill="#1e3a8a" stroke="#60a5fa" stroke-width="1.2"/>
          <text x="537" y="233" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="700">TensorCore #1</text>
          <text x="537" y="248" text-anchor="middle" fill="#fbbf24" font-size="8.5" font-family="monospace">+ 2× SparseCore</text>
          <rect x="404" y="268" width="172" height="32" rx="5" fill="#083344" stroke="#06b6d4" stroke-width="1.2"/>
          <text x="490" y="288" text-anchor="middle" fill="#cffafe" font-size="9.5" font-family="monospace" font-weight="700">8× HBM3e: 192 GiB @ 7,380 GB/s</text>
          <text x="490" y="320" text-anchor="middle" fill="#93c5fd" font-size="9.5" font-family="monospace">4,614 TF FP8 / 2,307 TF BF16</text>
          <text x="490" y="338" text-anchor="middle" fill="#cbd5e1" font-size="9" font-family="monospace">ICI 1,200 GB/s 双 · DCN 200 Gb/s 双</text>

          <!-- Right Rack: 144-Rack SuperPod Scale -->
          <rect x="616" y="178" width="320" height="176" rx="10" fill="#0a1931" stroke="#4285f4" stroke-width="2"/>
          <text x="776" y="200" text-anchor="middle" fill="#93c5fd" font-size="12.5" font-weight="800">魔方柜 #2 … #144 (9,216 芯 SuperPod)</text>
          <rect x="638" y="214" width="276" height="54" rx="6" fill="#172554" stroke="#60a5fa" stroke-width="1.2"/>
          <text x="776" y="236" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">42.523 EF FP8 · 21.261 EF BF16 (100% 稠密)</text>
          <text x="776" y="256" text-anchor="middle" fill="#67e8f9" font-size="10" font-family="monospace">1,728 TiB = 1.6875 PiB (标称 1.77 PB) · 68.01 PB/s</text>
          <rect x="638" y="278" width="276" height="60" rx="6" fill="#1e1b4b" stroke="#f59e0b" stroke-width="1.2"/>
          <text x="776" y="300" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="800">整套 144 柜功耗压在近 10 MW</text>
          <text x="776" y="318" text-anchor="middle" fill="#e2e8f0" font-size="9.5" font-family="monospace">均值 ~69.4 kW/柜 · &lt;15 ms 动态功耗封顶</text>
          <text x="776" y="332" text-anchor="middle" fill="#94a3b8" font-size="9" font-family="monospace">2,304 台定制主机 · 100% 全液冷机柜</text>

          <!-- Bottom DCN Scale-Out Bar -->
          <rect x="44" y="366" width="892" height="32" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="1.3"/>
          <text x="490" y="387" text-anchor="middle" fill="#7dd3fc" font-size="11" font-weight="700">Google DCN 集群外联：单芯 100单/200双 Gb/s (12.5/25 GB/s) · 单柜 6.4 Tb/s 单 · 9,216 芯 Pod 921.6 Tb/s 单向</text>
        </svg>
      </div>
      <div class="enc-bars">
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">Pod 聚合 HBM3e 显存带宽 (9,216 芯)</span><span class="enc-bar-val" style="color:#4285f4">68.01 PB/s (单柜 472.3 TB/s)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:100%;background:#4285f4"></div></div><div class="enc-bar-proto">单芯 7,380 GB/s (7.38 TB/s) · 1,728 TiB = 1.6875 PiB (标称 1.77 PB)</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">Pod 3D Torus + OCS 全光 ICI 互联</span><span class="enc-bar-val" style="color:#06b6d4">5.53单 / 11.06双 PB/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:82%;background:#06b6d4"></div></div><div class="enc-bar-proto">单芯 600单 / 1,200双 GB/s (6 轴) · 单柜 38.4单 / 76.8双 TB/s</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">跨 Pod 数据中心网络 (Google DCN)</span><span class="enc-bar-val" style="color:#f59e0b">921.6 Tb/s 单向 (Pod)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:40%;background:#f59e0b"></div></div><div class="enc-bar-proto">单芯 100单 / 200双 Gb/s (12.5 / 25 GB/s) · 单柜 6.4 Tb/s 单向 (每主机 400 Gb/s)</div></div>
      </div>`;
    return;
  }

  if (tabId === 'power') {
    el.innerHTML = `
      <p class="enc-intro">9,216 颗顶级推理 ASIC 如何稳定跑进 <strong>近 10 MW</strong> 的超算机房功耗红线？Google 在 Hot Chips 披露了 Ironwood 的 <strong>100% 液冷机柜 + &lt;15 ms 芯片/机柜双级动态功耗封顶 (Automated Power Capping)</strong> 架构。</p>
      <div class="enc-kpi-grid three-col" style="margin-bottom:16px">
        <div class="enc-kpi"><div class="enc-kpi-k">9,216 芯 Pod 官方功耗</div><div class="enc-kpi-v">近 10 MW</div><div class="enc-kpi-s">144 座魔方柜整体运行预算</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">单柜均摊 / 峰值配电</div><div class="enc-kpi-v">~69.4 kW 均</div><div class="enc-kpi-s">High TDP 模式按 100+ kW/柜级配电</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">动态功耗封顶 SLO</div><div class="enc-kpi-v">&lt;15 ms 响应</div><div class="enc-kpi-s">单芯片 TDP 官方未披露</div></div>
      </div>
      <div class="enc-section-label">双功耗档位动态调度机制 (Baseline vs High TDP Mode)</div>
      <div class="enc-stacked-bar">
        <div class="enc-seg" style="width:62%;background:#4285f4"><span>Continuous Baseline TDP (&gt;1s 稳态均值 ~69.4 kW/柜)</span></div>
        <div class="enc-seg" style="width:24%;background:#f59e0b"><span>High TDP 突发冲刺 (~100ms · 100+ kW 级)</span></div>
        <div class="enc-seg" style="width:14%;background:#06b6d4"><span>&lt;15ms 封顶保护</span></div>
      </div>
      <p class="enc-intro" style="margin-top:14px"><strong>严谨披露说明：</strong>Google 官方未披露 TPU7x 单芯片额定 TDP（业界按整套系统近 10 MW 分摊推算约 ~900–1,000 W 含系统分摊）与代工制程节点；100% 全液冷机柜内置机柜级 CDU 与垂直分液歧管，实现 64 芯超高密度短距 3D Torus 堆叠。</p>`;
    return;
  }

  if (tabId === 'compare') {
    const ironwoodRackCol = [
      '推理优先 3D 环面魔方液冷柜 / 万卡 OCS Pod',
      '64芯 4×4×4 液冷柜 (144柜 = 9,216芯 Pod)',
      '64× TPU7x/柜 (9,216×/Pod · 双芯粒 2TC+4SC)',
      '16× 定制主机/柜 (每主机 4× TPU7x · 2 NUMA)',
      '无原生 FP4 (聚焦 FP8/BF16)',
      '295.3 PF/柜 · 42.52 EF/Pod (100% 稠密)',
      '147.6 PF/柜 · 21.26 EF/Pod (100% 稠密)',
      '192 GiB HBM3e (~206.2 GB 十进制)',
      '12 TiB/柜 · 1,728 TiB (标称 1.77 PB)/Pod',
      '7,380 GB/s (整柜 472.3 TB/s · Pod 68 PB/s)',
      'ICI 3D Torus + OCS 全光电路交换',
      '600单 / 1,200双 GB/s (6 轴直连)',
      '76.8 TB/s双/柜 · 11.06 PB/s双/Pod',
      'DCN 100 Gb/s单/芯 (Pod 921.6 Tb/s单)',
      'Pod 整套近 10 MW (均值 ~69.4 kW/柜; 峰值 >100 kW)',
      '全液冷机柜 + CDU (<15 ms 动态功耗封顶)',
      '超大规模 MoE 推理、Gemini 级训推与超大型推荐嵌入'
    ];
    el.innerHTML = `
      <p class="enc-intro">将 <strong>Google TPU v7 Ironwood (64芯魔方柜 / 9,216芯 Pod)</strong> 与 NVIDIA GB300 NVL72、DGX B200 以及华为 CloudMatrix 384、昇腾 950DT 同台对比，直观洞见「无电交换 3D Torus + 全光 OCS」架构路线的独特威力：</p>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>对比维度</th><th style="color:#60a5fa">Google TPU v7 Ironwood</th><th>NVIDIA GB300 NVL72</th><th>华为 CloudMatrix 384</th><th>华为 昇腾 950DT</th></tr></thead>
          <tbody>
            ${FOUR_SYSTEM_COMPARE.rows.map((r, idx) => `
              <tr>
                <td class="col-key">${r[0]}</td>
                <td class="col-val" style="color:#60a5fa">${ironwoodRackCol[idx] || '—'}</td>
                <td class="col-muted">${r[1]}</td>
                <td class="col-muted">${r[3]}</td>
                <td class="col-muted">${r[4]}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }
}

createHardwareStudio({
  accentColor: '#4285f4',
  defaultMode: 'torus_cube',
  modeRootSpec: {
    torus_cube: 'torus_cube_overview',
    ocs_pod: 'ocs_pod_overview',
    tpu_board: 'tpu_board_overview',
    chiplet_die: 'chiplet_die_overview'
  },
  hierarchyByMode: IRONWOOD_HIERARCHY,
  componentSpecs: IRONWOOD_SPECS,
  subpartSpecs: IRONWOOD_SUBPARTS,
  partGuides: IRONWOOD_GUIDES,
  bandwidthLinks: IRONWOOD_BANDWIDTH_LINKS,
  encyclopediaTabs: ENCYCLOPEDIA_TABS,
  renderEncyclopediaTab: renderTab,
  buildViews: () => buildIronwoodViews(mats),
  floorYByMode: { torus_cube: 0, ocs_pod: 0, tpu_board: -0.58, chiplet_die: -0.55 },
  maxCameraDist: 26
});
