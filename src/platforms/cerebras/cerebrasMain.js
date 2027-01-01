import { createMaterials } from '../../utils/materials.js';
import { createHardwareStudio } from '../../core/studioApp.js';
import { mountPlatformSwitcher } from '../../core/platformNav.js';
import { buildCerebrasViews } from './cerebrasModels.js';
import {
  CEREBRAS_HIERARCHY,
  CEREBRAS_SPECS,
  CEREBRAS_SUBPARTS,
  CEREBRAS_GUIDES,
  CEREBRAS_BANDWIDTH_LINKS,
  CEREBRAS_ROADMAP
} from './cerebrasData.js';

mountPlatformSwitcher('cerebras');

const mats = createMaterials();

const ENCYCLOPEDIA_TABS = [
  { id: 'guide', label: '🎓 从零到大师导览' },
  { id: 'compute', label: '⚡ WSE-3 硅片与稀疏核验' },
  { id: 'bandwidth', label: '🗺️ 权重流 & SRAM vs HBM4' },
  { id: 'power', label: '💧 15U 闭环液冷与 23 kW' },
  { id: 'compare', label: '⚖ 5大前沿 AI 平台横评' }
];

// Verbatim verified comparison rows from data/hardware-new5-verified.json
const FIVE_FRONTIER_COMPARE = {
  headers: [
    '对比维度',
    'Cerebras CS-3 / WSE-3',
    'NVIDIA Vera Rubin NVL72',
    'AMD Helios (MI455X)',
    'Google TPU v7 Ironwood',
    'Huawei Atlas 950 SuperPoD'
  ],
  rows: [
    ['物理形态', '15U (15U–16U) 液冷单机箱', '1× MGX 液冷整机柜 (72卡)', '1× 44 OU 双宽 ORW 机柜 (72卡)', '64芯 4×4×4 柜 (144柜=9,216芯)', '160柜 (128计算+32通信 · 8,192卡)'],
    ['AI 硅片配置', '1× WSE-3 (46,225 mm² · 5nm · 4T · 90万核)', '72× Rubin 双芯 (3nm · 336B)', '72× MI455X (2nm/3nm · 320B)', '64/9,216× TPU7x (2TC+4SC)', '8,192× 昇腾 950DT (64卡/柜)'],
    ['峰值算力 (严分稠/稀)', '125 PF 稀疏 FP16 (稠密官方未披露，估 ~12.5–15.6 PF)', '2.52 EF 稠(训) / 3.60 EF 稀(推) NVFP4', '2.90 EF 稠密 MXFP4 · 1.45 EF MXFP8', '295.3 PF/柜 · 42.52 EF/Pod FP8 (100% 稠)', '16 EF (16.384 EF十进制) FP4 稠密'],
    ['单芯片内存介质', '44 GB 片上 SRAM (零片外 HBM!)', '288 GB HBM4 (8-Hi 堆栈)', '432 GB HBM4 (12-Hi 堆栈)', '192 GiB HBM3e (~206.2 GB)', '144 GB HiZQ 2.0 (朱雀 HBM)'],
    ['单芯片内存带宽', '21 PB/s (片上 SRAM!)', '22.0 TB/s (整柜 1.58 PB/s)', '23.3 TB/s (整柜 1.68 PB/s)', '7,380 GB/s (Pod 68 PB/s)', '4.0 TB/s (全套 32.8 PB/s)'],
    ['Scale-Up 互联带宽', '214 Pb/s (= 26.75 PB/s) 片上 2D Mesh', 'NVLink 6 · 3.6 TB/s双/卡 (~260 TB/s/柜)', 'UALink/UALoE · 3.6 TB/s双/卡 (~260 TB/s)', 'ICI 3D Torus · 1,200 GB/s双/芯 + OCS', 'UB 2.0 全光 · 16 PB/s双 (2.1 µs)'],
    ['Scale-Out / 扩展上限', '1.2单/2.4双 Tb/s · SwarmX 至 2,048台 (256 EF)', '144× CX-9 (1.6 Tb/卡) + 18× BF-4', 'Pensando 800G (3×800G/卡 · 43.2TB/s双)', 'DCN 100 Gb/s单/芯 (Pod 921.6 Tb/s)', '400G UBoE/RoCE 单向/卡'],
    ['外部/统一内存池', 'MemoryX 4 TB – 1.2 PB (最高 24T 参数)', '20.7 TB HBM4 + 54 TB Vera LPDDR5X', '31.1 TB HBM4 + DDR5 MRDIMMs', '12 TiB/柜 · 1,728 TiB (标称 1.77 PB)/Pod', '1,152 TiB (标称 1,152 TB) 统一池化'],
    ['额定功耗与散热', '23 kW (23–27 kW) · 机箱内置闭环液冷', '~180–230+ kW (800V DC · 100% DLC)', '245–246 kW (HPE披露 · ORW DLC)', 'Pod 近 10 MW (均值 ~69.4 kW/柜 · 液冷)', '单计算柜 ~100 kW 级 · 全套官方未披露']
  ]
};

function renderTab(tabId, el, onJump) {
  if (tabId === 'guide') {
    el.innerHTML = `
      <p class="enc-intro"><strong>Cerebras CS-3 / WSE-3（Wafer-Scale Engine 3）</strong> 代表了 AI 硬件世界里最激进、也最具物理美感的另类路线：拒绝将 300mm 晶圆切成小芯片，直接以 <strong>46,225 mm² 单体硅片</strong> 容纳 900,000 颗 SLAC 核心与 <strong>44 GB 片上 SRAM @ 21 PB/s</strong>，配合 <strong>MemoryX + SwarmX 权重流</strong> 彻底打破 HBM 内存墙！</p>
      <div class="roadmap-grid">
        ${CEREBRAS_ROADMAP.map((s, i) => `
          <div class="roadmap-card">
            <div class="rm-top"><span class="rm-step">STEP ${s.step}</span><span class="rm-level" style="color:${s.levelColor};border-color:${s.levelColor}55;background:${s.levelColor}18">${s.level}</span></div>
            <h3>${s.title}</h3>
            <p class="rm-summary">${s.summary}</p>
            <div class="rm-facts">${s.keyFacts.map((f) => `<span class="rm-fact-pill">${f}</span>`).join('')}</div>
            <button class="rm-jump-btn" data-j="${i}">${s.jumpLabel}</button>
          </div>`).join('')}
      </div>`;
    el.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => onJump(CEREBRAS_ROADMAP[Number(b.dataset.j)].jumpAction)));
    return;
  }

  if (tabId === 'compute') {
    el.innerHTML = `
      <p class="enc-intro">本页全部指标严格源自 <code>hardware-new5-verified.json</code> 核验基准，严守两项行业红线：<strong>① 明确区分稀疏与稠密算力</strong>（125 PFLOPS 为原生非结构化稀疏 FP16，纯稠密值官方未披露）；<strong>② 严格区分 Petabytes/s (PB/s) 与 Petabits/s (Pb/s)</strong>！</p>
      <div class="enc-kpi-grid">
        <div class="enc-kpi"><div class="enc-kpi-k">单体晶圆面积</div><div class="enc-kpi-v">46,225 mm²</div><div class="enc-kpi-s">215×215 mm · TSMC 5nm · 56.8× GPU</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">晶体管 &amp; 核心</div><div class="enc-kpi-v">4T / 90万核</div><div class="enc-kpi-s">900,000 SLAC (8宽 FP16 零跳过)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">FP16 稀疏算力</div><div class="enc-kpi-v">125 PFLOPS</div><div class="enc-kpi-s">2,048 台满配 = 256 EFLOPS 稀疏</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">片上 SRAM 带宽</div><div class="enc-kpi-v">21 PB/s</div><div class="enc-kpi-s">44 GB 片上 SRAM (零片外 HBM!)</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>核验维度</th><th>单台 CS-3 / WSE-3 官方指标</th><th>满配 2,048 台 SwarmX 集群</th><th>严谨核验说明</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">硅片物理形态</td><td class="col-val">46,225 mm² (21.5×21.5 cm)</td><td class="col-val">2,048× WSE-3 晶圆</td><td class="col-muted">整片 300mm 台积电 5nm 晶圆裁切，为标准光罩 GPU (~814 mm²) 的 56.8 倍</td></tr>
            <tr><td class="col-key">晶体管与核心</td><td class="col-val">4.0 万亿晶体管 · 900,000 SLAC 核</td><td class="col-val">8,192 万亿晶体管 · 18.43 亿核</td><td class="col-muted">每个 SLAC 核心含 8 宽 FP16 向量 FMA，硬件原生跳过 0 权重</td></tr>
            <tr class="highlight-row"><td class="col-key">稀疏 FP16 算力</td><td class="col-val">125 PFLOPS 稀疏 FP16</td><td class="col-val">256 EFLOPS (0.256 ZFLOPS)</td><td class="col-muted">依赖 Cerebras 原生非结构化权重稀疏硬件加速</td></tr>
            <tr><td class="col-key">纯稠密 FP16 算力</td><td class="col-val">官方未披露</td><td class="col-muted">按 1:8–1:10 推算</td><td class="col-val" style="color:#fbbf24">官方未披露，行业按 1:8–1:10 稀疏比估算约 12.5–15.6 PF</td></tr>
            <tr><td class="col-key">片上统一 SRAM</td><td class="col-val">44 GB @ 21 PB/s (Petabytes/s)</td><td class="col-val">90.112 TB @ 43.008 EB/s</td><td class="col-muted">片上零 HBM 封装；单流 LLM 推理吞吐可达数千 tokens/s</td></tr>
            <tr class="highlight-row"><td class="col-key">片上 2D Mesh 网格</td><td class="col-val">214 Pb/s = 26.75 PB/s</td><td class="col-val">单晶圆内零跳出全互连</td><td class="col-val" style="color:#c084fc">红线提示：214 Pb/s 为 Petabits/s (÷8 = 26.75 PB/s)，绝非 214 PB/s！</td></tr>
            <tr><td class="col-key">外部权重存储 MemoryX</td><td class="col-val">4 TB – 1,200 TB (1.2 PB)</td><td class="col-val">支持高达 24 万亿参数模型</td><td class="col-muted">存算解耦：模型无需 TP/PP 切分即可原生存放与流式计算</td></tr>
            <tr><td class="col-key">单台外部 Scale-Out I/O</td><td class="col-val">1.2 Tb/s 单向 / 2.4 Tb/s 双向</td><td class="col-val">12× 100GbE / 台</td><td class="col-muted">等效字节吞吐 150 GB/s 单向 / 300 GB/s 双向</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'bandwidth') {
    el.innerHTML = `
      <p class="enc-intro">一张图彻底读懂 Cerebras CS-3 的两大物理魔法：<strong>① 左侧 Weight-Streaming（MemoryX 4 TB–1.2 PB → SwarmX → 最多 2,048 台 CS-3）</strong>如何用 44 GB 片上 SRAM 驾驭 24 万亿参数模型；<strong>② 右侧 片上 44 GB SRAM @ 21 PB/s + 214 Pb/s (= 26.75 PB/s) 网格 vs 传统光罩 GPU 片外 HBM4 (~22–23.3 TB/s)</strong> 的千倍级带宽鸿沟！</p>
      <div class="topo-canvas-box" style="margin-bottom:16px">
        <svg viewBox="0 0 980 430" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="cbGold" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#fbbf24"/>
            </linearGradient>
            <linearGradient id="cbViolet" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#9333ea"/>
              <stop offset="100%" stop-color="#c084fc"/>
            </linearGradient>
          </defs>
          <text x="490" y="24" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">Cerebras Weight-Streaming 集群拓扑 &amp; 片上 SRAM (21 PB/s) vs 片外 HBM4 (22–23.3 TB/s) 对比图</text>

          <!-- PART A (TOP): WEIGHT-STREAMING CLUSTER ARCHITECTURE -->
          <rect x="24" y="38" width="932" height="176" rx="10" fill="#0d111d" stroke="#f59e0b" stroke-width="1.5"/>
          <text x="42" y="60" fill="#fbbf24" font-size="12" font-weight="800">A. Weight-Streaming 存算解耦集群架构 (免 TP/PP 切分 · 线性扩至 2,048 台 CS-3 = 256 EFLOPS 稀疏)</text>

          <!-- MemoryX Box -->
          <rect x="44" y="76" width="218" height="118" rx="8" fill="#1e1033" stroke="#a855f7" stroke-width="2"/>
          <text x="153" y="100" text-anchor="middle" fill="#e9d5ff" font-size="13" font-weight="800">MemoryX 外部权重库</text>
          <text x="153" y="122" text-anchor="middle" fill="#fbbf24" font-size="12" font-family="monospace" font-weight="700">4 TB – 1,200 TB (1.2 PB)</text>
          <text x="153" y="144" text-anchor="middle" fill="#cbd5e1" font-size="10.5">支持最高 24 万亿参数 (24T)</text>
          <text x="153" y="164" text-anchor="middle" fill="#94a3b8" font-size="9.5">存放全量权重与优化器状态</text>
          <text x="153" y="182" text-anchor="middle" fill="#c084fc" font-size="9.5" font-family="monospace">按层流式推送 · 零模型切分</text>

          <!-- Arrows MemoryX <-> SwarmX -->
          <line x1="262" y1="115" x2="342" y2="115" stroke="#fbbf24" stroke-width="3"/>
          <polygon points="342,115 332,109 332,121" fill="#fbbf24"/>
          <text x="302" y="105" text-anchor="middle" fill="#fbbf24" font-size="9.5" font-weight="700">权重流 →</text>

          <line x1="342" y1="156" x2="262" y2="156" stroke="#c084fc" stroke-width="3" stroke-dasharray="5,3"/>
          <polygon points="262,156 272,150 272,162" fill="#c084fc"/>
          <text x="302" y="174" text-anchor="middle" fill="#c084fc" font-size="9.5" font-weight="700">← 归约梯度</text>

          <!-- SwarmX Box -->
          <rect x="346" y="76" width="212" height="118" rx="8" fill="#261907" stroke="#f59e0b" stroke-width="2"/>
          <text x="452" y="100" text-anchor="middle" fill="#fbbf24" font-size="13" font-weight="800">SwarmX 广播/归约网络</text>
          <text x="452" y="122" text-anchor="middle" fill="#fff" font-size="11" font-family="monospace" font-weight="700">1→N 广播 / N→1 归约</text>
          <text x="452" y="144" text-anchor="middle" fill="#fde68a" font-size="10.5">每台 12× 100GbE 接入</text>
          <text x="452" y="164" text-anchor="middle" fill="#7dd3fc" font-size="10" font-family="monospace">1.2单 / 2.4双 Tb/s (150/300 GB/s)</text>
          <text x="452" y="182" text-anchor="middle" fill="#94a3b8" font-size="9.5">硬件级树形无阻塞扩展</text>

          <!-- Fanout arrows SwarmX -> CS-3 Array -->
          <line x1="558" y1="110" x2="634" y2="96" stroke="#fbbf24" stroke-width="2.5"/>
          <line x1="558" y1="135" x2="634" y2="135" stroke="#fbbf24" stroke-width="2.5"/>
          <line x1="558" y1="160" x2="634" y2="174" stroke="#c084fc" stroke-width="2.5" stroke-dasharray="5,3"/>
          <text x="596" y="88" text-anchor="middle" fill="#fbbf24" font-size="9" font-family="monospace">×2,048</text>

          <!-- CS-3 Array Box -->
          <rect x="638" y="76" width="298" height="118" rx="8" fill="#171226" stroke="#fbbf24" stroke-width="2"/>
          <text x="787" y="98" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">CS-3 晶圆计算集群 (1 – 2,048 台)</text>
          <rect x="652" y="108" width="84" height="46" rx="5" fill="#3a2307" stroke="#f59e0b"/>
          <text x="694" y="128" text-anchor="middle" fill="#fbbf24" font-size="10" font-weight="800">CS-3 #1</text>
          <text x="694" y="144" text-anchor="middle" fill="#e2e8f0" font-size="8.5" font-family="monospace">125 PF 稀疏</text>

          <rect x="745" y="108" width="84" height="46" rx="5" fill="#3a2307" stroke="#f59e0b"/>
          <text x="787" y="128" text-anchor="middle" fill="#fbbf24" font-size="10" font-weight="800">CS-3 #2</text>
          <text x="787" y="144" text-anchor="middle" fill="#e2e8f0" font-size="8.5" font-family="monospace">44GB SRAM</text>

          <rect x="838" y="108" width="84" height="46" rx="5" fill="#2c1747" stroke="#a855f7"/>
          <text x="880" y="128" text-anchor="middle" fill="#e9d5ff" font-size="10" font-weight="800">… #2048</text>
          <text x="880" y="144" text-anchor="middle" fill="#7dd3fc" font-size="8.5" font-family="monospace">256 EF 稀疏</text>

          <text x="787" y="172" text-anchor="middle" fill="#fbbf24" font-size="10" font-family="monospace" font-weight="700">激活值常驻片上 44 GB SRAM @ 21 PB/s 原地计算</text>
          <text x="787" y="187" text-anchor="middle" fill="#94a3b8" font-size="9" font-family="monospace">满配 2,048 台: 90.1 TB SRAM @ 43.0 EB/s · 47.1 MW</text>

          <!-- PART B (BOTTOM): ON-CHIP SRAM (21 PB/s) VS OFF-CHIP HBM4 (22-23.3 TB/s) -->
          <rect x="24" y="226" width="932" height="190" rx="10" fill="#0d111d" stroke="#a855f7" stroke-width="1.5"/>
          <text x="42" y="248" fill="#e9d5ff" font-size="12" font-weight="800">B. 物理内存墙对比：WSE-3 单体晶圆片上 SRAM (零 HBM) vs 传统光罩极限 GPU 片外 HBM4</text>

          <!-- Left Half: WSE-3 On-Chip SRAM -->
          <rect x="44" y="262" width="436" height="138" rx="8" fill="#241706" stroke="#f59e0b" stroke-width="1.8"/>
          <text x="262" y="284" text-anchor="middle" fill="#fbbf24" font-size="12.5" font-weight="800">Cerebras WSE-3 (46,225 mm² = 56.8× 面积)</text>
          <rect x="64" y="296" width="396" height="32" rx="5" fill="url(#cbGold)"/>
          <text x="262" y="317" text-anchor="middle" fill="#090d16" font-size="11.5" font-weight="800">44 GB 片上统一 SRAM · 21 PB/s (21,000 TB/s!)</text>
          <rect x="64" y="336" width="396" height="28" rx="5" fill="url(#cbViolet)"/>
          <text x="262" y="355" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">片上 2D Mesh 网格 · 214 Pb/s = 26.75 PB/s</text>
          <text x="262" y="384" text-anchor="middle" fill="#fde68a" font-size="10" font-family="monospace">0 颗片外 HBM · 数据无需跨越封装中介层，彻底消灭内存墙</text>

          <!-- Right Half: Traditional Reticle GPU HBM4 -->
          <rect x="500" y="262" width="436" height="138" rx="8" fill="#0b1a29" stroke="#38bdf8" stroke-width="1.8"/>
          <text x="718" y="284" text-anchor="middle" fill="#7dd3fc" font-size="12.5" font-weight="800">传统光罩极限 GPU (~814 mm² + 片外 HBM4)</text>
          <rect x="520" y="298" width="128" height="30" rx="5" fill="#1e293b" stroke="#38bdf8"/>
          <text x="584" y="318" text-anchor="middle" fill="#e0f2fe" font-size="10" font-weight="700">核心 Die (~814mm²)</text>

          <line x1="648" y1="313" x2="722" y2="313" stroke="#f43f5e" stroke-width="3" stroke-dasharray="4,3"/>
          <text x="685" y="304" text-anchor="middle" fill="#fb7185" font-size="9" font-weight="700">片外封装墙</text>

          <rect x="724" y="298" width="192" height="30" rx="5" fill="#1e293b" stroke="#94a3b8"/>
          <text x="820" y="318" text-anchor="middle" fill="#cbd5e1" font-size="10" font-weight="700">HBM4 (288–432 GB)</text>

          <!-- Scale Bar comparison (22-23.3 TB/s vs 21,000 TB/s!) -->
          <rect x="520" y="340" width="396" height="22" rx="4" fill="#111827" stroke="#334155"/>
          <rect x="520" y="340" width="14" height="22" rx="4" fill="#38bdf8"/>
          <text x="726" y="355" text-anchor="middle" fill="#7dd3fc" font-size="10.5" font-family="monospace" font-weight="700">22.0 – 23.3 TB/s (仅为 21 PB/s 的 ~1/900!)</text>
          <text x="718" y="384" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="monospace">优势：单卡 HBM 容量大 (288–432 GB) · 劣势：单流受片外带宽制约</text>
        </svg>
      </div>
      <div class="enc-bars">
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">WSE-3 片上 2D Mesh 网格互连 (90 万核)</span><span class="enc-bar-val" style="color:#c084fc">214 Pb/s = 26.75 PB/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:100%;background:#a855f7"></div></div><div class="enc-bar-proto">严格区分：214 Petabits/s ÷ 8 = 26.75 Petabytes/s (跨光罩硅面直连)</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">WSE-3 44 GB 片上统一 SRAM 带宽</span><span class="enc-bar-val" style="color:#fbbf24">21 PB/s (21,000 TB/s)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:79%;background:#f59e0b"></div></div><div class="enc-bar-proto">Petabytes/s · 零片外 HBM · 约为单卡 HBM4 (22–23.3 TB/s) 的 ~900–950 倍</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">单台 CS-3 外部 Scale-Out I/O (12× 100GbE)</span><span class="enc-bar-val" style="color:#38bdf8">1.2单 / 2.4双 Tb/s</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:18%;background:#38bdf8"></div></div><div class="enc-bar-proto">等效 150 GB/s 单向 / 300 GB/s 双向 · 衔接 MemoryX (4TB–1.2PB) 与 SwarmX (至 2,048 台)</div></div>
      </div>`;
    return;
  }

  if (tabId === 'power') {
    el.innerHTML = `
      <p class="enc-intro">给一块 21.5×21.5 cm、4 万亿晶体管的整片硅晶圆供电与散热，必须打破常规芯片从四周送电的旧做法。CS-3 用 <strong>15U（含部署余量常称 15U–16U）内置闭环液冷机箱</strong> + <strong>垂直供电堆栈</strong> + <strong>柔性弹性体 CTE 缓冲层</strong> 完美闭环了三大物理难题：</p>
      <div class="enc-kpi-grid three-col" style="margin-bottom:16px">
        <div class="enc-kpi"><div class="enc-kpi-k">机箱物理形态</div><div class="enc-kpi-v">15U (15U–16U)</div><div class="enc-kpi-s">标准 19 英寸数据中心机柜上架</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">单台额定功耗</div><div class="enc-kpi-v">23 kW</div><div class="enc-kpi-s">运行功耗区间 23–27 kW</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">2,048 台满配总功耗</div><div class="enc-kpi-v">47.104 MW</div><div class="enc-kpi-s">按 23 kW × 2,048 台严谨测算</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>核心工程难题</th><th>传统芯片为何无能为力</th><th>Cerebras CS-3 / WSE-3 工程解法</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">大跨度热膨胀 (CTE)</td><td class="col-muted">215 mm 跨度下硅与 PCB 膨胀差约 5×，刚性焊球开机即碎</td><td class="col-val">夹层柔性弹性体连接器 (Elastomeric Interposer) 吸收微米级横向位移</td></tr>
            <tr><td class="col-key">23 kW 电流分布墙</td><td class="col-muted">若从芯片四周边缘引流，中心核心压降严重且铜线熔毁</td><td class="col-val">Z 轴垂直供电 PCB + 高流 VRM 背板直贴晶圆背面均匀送电</td></tr>
            <tr><td class="col-key">微米级水道洁净度</td><td class="col-muted">直通机房冷却水杂质易堵塞 215×215 mm 精密微通道冷板</td><td class="col-val">15U 机箱内置高纯去离子水闭环 + 内部热交换器隔离对接机房水路</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'compare') {
    el.innerHTML = `
      <p class="enc-intro">将 <strong>Cerebras CS-3 / WSE-3</strong> 与同期 4 大前沿 AI 硬件平台置于同一套核验标准（<code>hardware-new5-verified.json</code>）下横向对照，一眼看清「晶圆级片上 SRAM」与「多卡 HBM 液冷超节点」两条技术路线的终极取舍：</p>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr>${FIVE_FRONTIER_COMPARE.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${FIVE_FRONTIER_COMPARE.rows.map((r) => `
              <tr>
                <td class="col-key">${r[0]}</td>
                <td class="col-val" style="color:#fbbf24">${r[1]}</td>
                <td class="col-muted">${r[2]}</td>
                <td class="col-muted">${r[3]}</td>
                <td class="col-muted">${r[4]}</td>
                <td class="col-muted">${r[5]}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }
}

createHardwareStudio({
  accentColor: '#f59e0b',
  defaultMode: 'wafer_hero',
  modeRootSpec: {
    wafer_hero: 'wafer_hero_overview',
    scale_compare: 'scale_compare_overview',
    cs3_chassis: 'cs3_chassis_overview',
    weight_streaming: 'weight_streaming_overview'
  },
  hierarchyByMode: CEREBRAS_HIERARCHY,
  componentSpecs: CEREBRAS_SPECS,
  subpartSpecs: CEREBRAS_SUBPARTS,
  partGuides: CEREBRAS_GUIDES,
  bandwidthLinks: CEREBRAS_BANDWIDTH_LINKS,
  encyclopediaTabs: ENCYCLOPEDIA_TABS,
  renderEncyclopediaTab: renderTab,
  buildViews: () => buildCerebrasViews(mats),
  floorYByMode: {
    wafer_hero: -1.15,
    scale_compare: -0.14,
    cs3_chassis: 0,
    weight_streaming: 0
  },
  maxCameraDist: 20
});
