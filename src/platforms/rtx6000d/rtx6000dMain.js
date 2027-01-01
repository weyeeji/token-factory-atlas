import { createMaterials } from '../../utils/materials.js';
import { createHardwareStudio } from '../../core/studioApp.js';
import { mountPlatformSwitcher } from '../../core/platformNav.js';
import { buildRTX6000DViews } from './rtx6000dModels.js';
import {
  RTX6000D_HIERARCHY,
  RTX6000D_SPECS,
  RTX6000D_SUBPARTS,
  RTX6000D_GUIDES,
  RTX6000D_BANDWIDTH_LINKS,
  RTX6000D_ROADMAP
} from './rtx6000dData.js';

mountPlatformSwitcher('rtx6000d');

const mats = createMaterials();

// Shared live simulation state controlling 3D particle speed, emissive glow & hotspot pulses
const simState = {
  smWorkload: 'prefill',   // 'prefill' | 'decode'
  glmScenario: 'pd_disagg' // 'prefill' | 'decode' | 'batch_tail' | 'pd_disagg'
};

// ============================================================================
// FLOATING INTERACTIVE 3D SIMULATION HUD BAR (for die_sm & glm54_flow views)
// ============================================================================
const simHud = document.getElementById('sim-hud-bar');

const SM_HUD_INFO = {
  prefill: {
    tag: 'COMPUTE-BOUND · 算力密集',
    color: '#95e600',
    metrics: 'Tensor Core 利用率 ~82% · GDDR7 带宽 ~42% · 算术强度 > 500 FLOPs/B',
    note: '大矩阵 GEMM (T=4K+)：每块权重经 TMA 异步双缓冲拉进 128KB SMEM 后被数千 Token 反复复用，156 颗 SM 全速满载！'
  },
  decode: {
    tag: 'MEMORY-BOUND · 带宽密集',
    color: '#00f5d4',
    metrics: 'GDDR7 带宽饱和 ~94% (1.57 TB/s) · Tensor Core 空转 ~8–15% · 单请求算术强度 ≈ 2',
    note: '矩阵向量乘 GEMV (T=1)：14 个 GDDR7 控制器全速狂扫权重与 KV，Tensor Core 绝大多数周期都在等显存送货！必须靠大 Batch + MTP 破局！'
  }
};

const GLM_HUD_INFO = {
  prefill: {
    tag: '单请求 PREFILL · 106 步计算密集',
    color: '#f97316',
    metrics: 'Prelude(26L) → Loop×2(56步)+Gate β₁/β₂ → Coda(24L) · 显式升维 kv_b_proj',
    note: 'Prompt [1, S, 6144] 经 P 池 (TP8×PP2) 吃满 Tensor Core，同步写出 Pool 1 (79L×576d)、Pool 2 (22L×128d) 与 Pool 3 (128-SWA)。'
  },
  decode: {
    tag: '单请求 DECODE · Matrix Absorption + MTP',
    color: '#95e600',
    metrics: '免解压直读 576d 潜向量 · L78 EAGLE MTP 起草 K=3 词并行校验 (T=4)',
    note: 'W_UK / W_UV 吸收至 Q/O 免除 KV 显式升维；EP16 下每卡仅 16 个完整专家，MTP 一次校验 4 词让算术强度直接翻 4 倍！'
  },
  batch_tail: {
    tag: '批处理 & 长尾治理 · 红闪=热点专家/慢请求',
    color: '#ef4444',
    metrics: 'Continuous Batching + Chunked Prefill (8K/块) + EPLB 冗余专家均衡',
    note: '观察右侧红色脉冲卡！一批请求中常见三大长尾：① 超长 Prompt 卡死短请求 → Chunked Prefill；② MoE 路由热点倾斜 → EPLB 冗余副本；③ 1M 极长输出不释放槽位 → Paged/Radix + HiCache 换出。'
  },
  pd_disagg: {
    tag: 'PD 分离全链路 · 16卡 P 池 + 400G RDMA + 16卡 D 池',
    color: '#00f5d4',
    metrics: 'P 池压 TTFT · 32K FP8 KV 仅 1.47 GB (~33 ms 逐层传完) · D 池大 Batch 压 TPOT',
    note: 'Prefill 算第 L+1 层时通过 400G GPUDirect RDMA 异步把第 L 层 576d KV 推送给 Decode 池，彻底斩断 P/D 互抢算力导致的 P99 延迟抖动！'
  }
};

function renderSimHud(mode) {
  if (!simHud) return;
  if (mode === 'die_sm') {
    simHud.classList.remove('hidden');
    const info = SM_HUD_INFO[simState.smWorkload];
    simHud.innerHTML = `
      <div class="sim-row">
        <span class="sim-label">🔬 GPU 内部实时仿真</span>
        <div class="sim-btns">
          <button class="sim-btn${simState.smWorkload === 'prefill' ? ' active' : ''}" data-sm="prefill">🔥 Prefill (算力密集 · GEMM)</button>
          <button class="sim-btn${simState.smWorkload === 'decode' ? ' active' : ''}" data-sm="decode">🌊 Decode (带宽密集 · GEMV)</button>
        </div>
        <span class="sim-pill" style="color:${info.color};border-color:${info.color}55;background:${info.color}18">${info.tag}</span>
      </div>
      <div class="sim-detail"><strong>${info.metrics}</strong> — ${info.note}</div>
    `;
    simHud.querySelectorAll('[data-sm]').forEach((b) => {
      b.addEventListener('click', () => {
        simState.smWorkload = b.dataset.sm;
        renderSimHud('die_sm');
      });
    });
  } else if (mode === 'glm54_flow') {
    simHud.classList.remove('hidden');
    const info = GLM_HUD_INFO[simState.glmScenario];
    simHud.innerHTML = `
      <div class="sim-row">
        <span class="sim-label">🚀 GLM-5.4 沙盘模式</span>
        <div class="sim-btns">
          <button class="sim-btn${simState.glmScenario === 'prefill' ? ' active' : ''}" data-sc="prefill">① 单请求 Prefill</button>
          <button class="sim-btn${simState.glmScenario === 'decode' ? ' active' : ''}" data-sc="decode">② 单请求 Decode</button>
          <button class="sim-btn${simState.glmScenario === 'batch_tail' ? ' active' : ''}" data-sc="batch_tail">③ 批处理 & 长尾治理</button>
          <button class="sim-btn${simState.glmScenario === 'pd_disagg' ? ' active' : ''}" data-sc="pd_disagg">④ PD 分离全链路</button>
        </div>
        <span class="sim-pill" style="color:${info.color};border-color:${info.color}55;background:${info.color}18">${info.tag}</span>
      </div>
      <div class="sim-detail"><strong>${info.metrics}</strong> — ${info.note}</div>
    `;
    simHud.querySelectorAll('[data-sc]').forEach((b) => {
      b.addEventListener('click', () => {
        simState.glmScenario = b.dataset.sc;
        renderSimHud('glm54_flow');
      });
    });
  } else {
    simHud.classList.add('hidden');
  }
}

// Track mode tab clicks to sync Sim HUD
document.querySelectorAll('.mode-tab').forEach((btn) => {
  btn.addEventListener('click', () => setTimeout(() => renderSimHud(btn.dataset.mode), 20));
});

// ============================================================================
// 7-TAB ULTRA-DETAILED TECHNICAL ENCYCLOPEDIA MODAL
// ============================================================================
const ENCYCLOPEDIA_TABS = [
  { id: 'guide', label: '🎓 4步导览' },
  { id: 'hw_mem', label: '⚡ 6000D 规格 & GDDR7 vs HBM' },
  { id: 'sm_deep', label: '🔬 GPU 内部: SM/TMA/加载全链路' },
  { id: 'cluster', label: '⇄ 多台 8卡互联 (PCIe+RDMA)' },
  { id: 'glm_split', label: '🧩 GLM-5.4 切分 & 显存账本' },
  { id: 'prefill_decode', label: '🚀 单请求: Prefill vs Decode' },
  { id: 'batch_pd', label: '📦 批处理 · 长尾 · PD 分离' }
];

function renderTab(tabId, el, onJump) {
  if (tabId === 'guide') {
    el.innerHTML = `
      <p class="enc-intro">本实验室完整打通<strong>「单卡物理拆解 → GPU 硅片与 SM 微架构 → 多台 8 卡无 NVLink 组网 → GLM-5.4 (754B) 切分/Prefill/Decode/批处理/长尾/PD 分离」</strong>全栈链路。点击任一卡片可直达对应 3D 视图：</p>
      <div class="roadmap-grid">
        ${RTX6000D_ROADMAP.map((s, i) => `
          <div class="roadmap-card">
            <div class="rm-top"><span class="rm-step">STEP ${s.step}</span><span class="rm-level" style="color:${s.levelColor};border-color:${s.levelColor}55;background:${s.levelColor}18">${s.level}</span></div>
            <h3>${s.title}</h3>
            <p class="rm-summary">${s.summary}</p>
            <div class="rm-facts">${s.keyFacts.map((f) => `<span class="rm-fact-pill">${f}</span>`).join('')}</div>
            <button class="rm-jump-btn" data-j="${i}">${s.jumpLabel}</button>
          </div>`).join('')}
      </div>`;
    el.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => {
      const act = RTX6000D_ROADMAP[Number(b.dataset.j)].jumpAction;
      onJump(act);
      if (act.mode) setTimeout(() => renderSimHud(act.mode), 30);
    }));
    return;
  }

  if (tabId === 'hw_mem') {
    el.innerHTML = `
      <p class="enc-intro"><strong>关键硬件纠偏：</strong>很多工程师习惯把 GPU 显存统称为“HBM”，但 <strong>NVIDIA RTX PRO 6000D (B40) 实际上采用的是 84 GB GDDR7 ECC（非 HBM3e！）</strong>，并且<strong>物理取消了 NVLink</strong>。正是这两个硬件取舍，造就了它极高的性价比，也决定了大模型部署架构必须与 B200 截然不同！</p>
      <div class="enc-kpi-grid">
        <div class="enc-kpi"><div class="enc-kpi-k">计算核心 (GB202)</div><div class="enc-kpi-v">156 SM</div><div class="enc-kpi-s">19,968 CUDA · 624 第五代 Tensor Core</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">显存与带宽 (GDDR7)</div><div class="enc-kpi-v">84 GB · 1.57 TB/s</div><div class="enc-kpi-s">28×3GB · 448-bit (非 HBM!)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">FP4 / FP8 稠密算力</div><div class="enc-kpi-v">1.55 PF / 776 TF</div><div class="enc-kpi-s">原生支持 MXFP4 & MXFP8</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">互联 & 单卡功耗</div><div class="enc-kpi-v">PCIe 5 x16 · 400W</div><div class="enc-kpi-s">64单/128双 GB/s · ❌ 无 NVLink</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>核心维度</th><th>RTX PRO 6000D (84GB · B40)</th><th>满血 RTX PRO 6000 (96GB)</th><th>数据中心旗舰 B200 SXM6</th></tr></thead>
          <tbody>
            <tr><td class="col-key">GPU 芯片封装</td><td class="col-val" style="color:#95e600">GB202 单体大芯片 (非 CoWoS)</td><td class="col-muted">GB202 单体满血芯片</td><td class="col-muted">双硅片 CoWoS-L (10 TB/s NV-HBI)</td></tr>
            <tr><td class="col-key">启用 SM / CUDA 核</td><td class="col-val">156 SM / 19,968 CUDA</td><td class="col-muted">188 SM / 24,064 CUDA</td><td class="col-muted">~148+ SM (双 Die 高吞吐)</td></tr>
            <tr class="highlight-row"><td class="col-key">显存介质与容量</td><td class="col-val" style="color:#00f5d4">84 GB GDDR7 ECC (28×3GB)</td><td class="col-muted">96 GB GDDR7 ECC (32×3GB)</td><td class="col-muted">180 GB HBM3e (8 堆栈 2.5D)</td></tr>
            <tr class="highlight-row"><td class="col-key">显存位宽与带宽</td><td class="col-val" style="color:#00f5d4">448-bit · ~1.57 TB/s</td><td class="col-muted">512-bit · ~1.79 TB/s</td><td class="col-muted">8,192-bit · 8.0 TB/s (5.1×!)</td></tr>
            <tr><td class="col-key">共享 L2 Cache</td><td class="col-val">128 MB</td><td class="col-muted">128 MB</td><td class="col-muted">~126 MB</td></tr>
            <tr><td class="col-key">FP8 / FP4 稠密算力</td><td class="col-val">~776 TF / ~1,553 TF</td><td class="col-muted">~1,000 TF / ~2,000 TF</td><td class="col-muted">4,500 TF / 9,000 TF</td></tr>
            <tr><td class="col-key">FP8 算存比 (Roofline 拐点)</td><td class="col-val" style="color:#f59e0b">~494 FLOPs/Byte</td><td class="col-muted">~558 FLOPs/Byte</td><td class="col-muted">562 FLOPs/Byte</td></tr>
            <tr class="highlight-row"><td class="col-key">卡间互联 (Scale-Up)</td><td class="col-val" style="color:#ef4444">❌ 无 NVLink (仅 PCIe5 64GB/s单)</td><td class="col-muted">❌ 无 NVLink (PCIe5 64GB/s单)</td><td class="col-muted">NVLink 5 (900单 / 1,800双 GB/s)</td></tr>
            <tr><td class="col-key">单卡 TDP / 8卡机功耗</td><td class="col-val">~400W / ~4.5 kW (4U 普风冷)</td><td class="col-muted">600W / ~6.2 kW</td><td class="col-muted">1,000W / ~14.3 kW (10U 风冷)</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'sm_deep') {
    el.innerHTML = `
      <p class="enc-intro">无论外存是 RTX PRO 6000D 的 <strong>GDDR7 (1.57 TB/s)</strong> 还是 B200 的 <strong>HBM3e (8.0 TB/s)</strong>，大模型的一条算子在 GPU 内部都遵循严格的<strong>「5 级存储搬运 + Producer-Consumer 异步双缓冲 + 零开销 Warp 切换」</strong>硬件执行流水线：</p>
      <div class="topo-canvas-box" style="margin-bottom:16px">
        <svg viewBox="0 0 980 370" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
          <text x="490" y="24" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">深入 Blackwell GB202 内部：权重从显存 (GDDR7/HBM) → SM Tensor Core 的逐拍执行路径</text>

          <!-- Stage 1: External VRAM -->
          <rect x="20" y="55" width="155" height="255" rx="9" fill="#0b2930" stroke="#00f5d4" stroke-width="2"/>
          <text x="97" y="82" text-anchor="middle" fill="#00f5d4" font-size="12.5" font-weight="800">① 显存 (VRAM)</text>
          <text x="97" y="102" text-anchor="middle" fill="#fff" font-size="11" font-family="monospace">6000D: 84GB GDDR7</text>
          <text x="97" y="118" text-anchor="middle" fill="#fbbf24" font-size="10.5" font-family="monospace">448-bit · 1.57 TB/s</text>
          <text x="97" y="136" text-anchor="middle" fill="#94a3b8" font-size="9.5">(HBM3e 类比: 8 TB/s)</text>
          <rect x="34" y="156" width="127" height="44" rx="5" fill="#133d47" stroke="#00f5d4" stroke-width="1"/>
          <text x="97" y="175" text-anchor="middle" fill="#e2e8f0" font-size="10" font-weight="700">模型权重 (MXFP8/FP4)</text>
          <text x="97" y="191" text-anchor="middle" fill="#94a3b8" font-size="9">每层线性层 + MoE 专家</text>
          <rect x="34" y="212" width="127" height="44" rx="5" fill="#133d47" stroke="#a855f7" stroke-width="1"/>
          <text x="97" y="231" text-anchor="middle" fill="#e2e8f0" font-size="10" font-weight="700">Three-Bank KV Cache</text>
          <text x="97" y="247" text-anchor="middle" fill="#c084fc" font-size="9">576d MLA + 128d Indexer</text>
          <text x="97" y="286" text-anchor="middle" fill="#f87171" font-size="9.5" font-weight="700">延迟: ~350–500 周期!</text>

          <!-- Arrow 1->2 -->
          <path d="M 175 180 L 212 180" stroke="#00f5d4" stroke-width="3" marker-end="url(#arr)"/>
          <text x="193" y="170" text-anchor="middle" fill="#00f5d4" font-size="9.5" font-family="monospace">14×MC</text>

          <!-- Stage 2: L2 + GigaThread -->
          <rect x="215" y="55" width="160" height="150" rx="9" fill="#2b1e0a" stroke="#f59e0b" stroke-width="2"/>
          <text x="295" y="80" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="800">② 128 MB L2 Cache</text>
          <text x="295" y="100" text-anchor="middle" fill="#fff" font-size="10.5" font-family="monospace">Crossbar ~4–6 TB/s</text>
          <text x="295" y="124" text-anchor="middle" fill="#cbd5e1" font-size="9.5">• 128B 缓存行合并访存</text>
          <text x="295" y="142" text-anchor="middle" fill="#cbd5e1" font-size="9.5">• 复用 Shared Expert</text>
          <text x="295" y="160" text-anchor="middle" fill="#cbd5e1" font-size="9.5">• 缓存热点前缀 KV 块</text>
          <text x="295" y="186" text-anchor="middle" fill="#fbbf24" font-size="9.5">延迟: ~150–200 周期</text>

          <rect x="215" y="220" width="160" height="90" rx="9" fill="#0c263b" stroke="#38bdf8" stroke-width="1.8"/>
          <text x="295" y="244" text-anchor="middle" fill="#38bdf8" font-size="11.5" font-weight="800">GigaThread 总调度</text>
          <text x="295" y="264" text-anchor="middle" fill="#cbd5e1" font-size="9.5">将 GEMM 切分为 128×128</text>
          <text x="295" y="280" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Tile (CTA) 派发给 156 SM</text>
          <text x="295" y="298" text-anchor="middle" fill="#7dd3fc" font-size="9.5">Wave 量化防尾巴空闲</text>

          <!-- Arrow 2->3 -->
          <path d="M 375 130 L 415 130" stroke="#a855f7" stroke-width="3"/>
          <text x="395" y="120" text-anchor="middle" fill="#c084fc" font-size="9.5" font-family="monospace">TMA</text>

          <!-- Stage 3: Inside 1 SM (x156) -->
          <rect x="418" y="45" width="542" height="275" rx="11" fill="#101a28" stroke="#76b900" stroke-width="2.2"/>
          <text x="689" y="69" text-anchor="middle" fill="#95e600" font-size="13" font-weight="800">③ 单颗 Blackwell SM 内部解剖 (全芯片共 156 颗 SM 并行)</text>

          <!-- TMA + SMEM -->
          <rect x="434" y="84" width="155" height="218" rx="8" fill="#231238" stroke="#a855f7" stroke-width="1.6"/>
          <text x="511" y="106" text-anchor="middle" fill="#d8b4fe" font-size="11.5" font-weight="800">TMA + 128KB SMEM</text>
          <text x="511" y="124" text-anchor="middle" fill="#00f5d4" font-size="9.5" font-family="monospace">~25 周期 · 片上高带宽</text>
          <rect x="446" y="138" width="131" height="36" rx="5" fill="#3b1d61" stroke="#c084fc"/>
          <text x="511" y="154" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="700">Stage 0 (正在喂计算)</text>
          <text x="511" y="168" text-anchor="middle" fill="#e9d5ff" font-size="8.5">Weight Tile K + Act Tile K</text>
          <rect x="446" y="182" width="131" height="36" rx="5" fill="#2e164d" stroke="#a855f7" stroke-dasharray="4 2"/>
          <text x="511" y="198" text-anchor="middle" fill="#e2e8f0" font-size="9.5" font-weight="700">Stage 1 (TMA 异步预取)</text>
          <text x="511" y="212" text-anchor="middle" fill="#c084fc" font-size="8.5">Tile K+1 后台静默加载</text>
          <rect x="446" y="226" width="131" height="36" rx="5" fill="#2e164d" stroke="#a855f7" stroke-dasharray="4 2"/>
          <text x="511" y="242" text-anchor="middle" fill="#e2e8f0" font-size="9.5" font-weight="700">Stage 2/3 环形多级队列</text>
          <text x="511" y="256" text-anchor="middle" fill="#c084fc" font-size="8.5">Swizzle 防 Bank 冲突</text>
          <text x="511" y="286" text-anchor="middle" fill="#f0abfc" font-size="9">Producer Warp 仅占 1 拍</text>

          <!-- Arrow SMEM -> SubCore -->
          <path d="M 589 190 L 615 190" stroke="#95e600" stroke-width="2.8"/>

          <!-- 4x Sub-Core -->
          <rect x="618" y="84" width="326" height="218" rx="8" fill="#102418" stroke="#95e600" stroke-width="1.6"/>
          <text x="781" y="106" text-anchor="middle" fill="#95e600" font-size="11.5" font-weight="800">4× Sub-Core (每个 SM 内 4 组独立发射区)</text>

          <rect x="632" y="118" width="298" height="44" rx="6" fill="#0f2942" stroke="#38bdf8"/>
          <text x="781" y="136" text-anchor="middle" fill="#7dd3fc" font-size="10.5" font-weight="800">4× Warp 调度器 + 256 KB 寄存器堆 (65,536×32b)</text>
          <text x="781" y="153" text-anchor="middle" fill="#cbd5e1" font-size="9">每拍零开销切换 32-thread Warp · Warp0 等内存时立刻发射 Warp1!</text>

          <rect x="632" y="172" width="144" height="66" rx="6" fill="#1a3a14" stroke="#95e600" stroke-width="1.6"/>
          <text x="704" y="193" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">4× 5th Tensor Core</text>
          <text x="704" y="210" text-anchor="middle" fill="#bef264" font-size="9.5" font-family="monospace">FP4/MXFP4 · FP8/BF16</text>
          <text x="704" y="226" text-anchor="middle" fill="#cbd5e1" font-size="8.8">Linear & MoE 矩阵乘 (95% 算力)</text>

          <rect x="786" y="172" width="144" height="66" rx="6" fill="#2b210e" stroke="#f59e0b"/>
          <text x="858" y="193" text-anchor="middle" fill="#fbbf24" font-size="11" font-weight="800">128 CUDA + 16 SFU</text>
          <text x="858" y="210" text-anchor="middle" fill="#fde68a" font-size="9.2">SFU: Softmax exp / SiLU / rsqrt</text>
          <text x="858" y="226" text-anchor="middle" fill="#cbd5e1" font-size="8.8">CUDA: RoPE / 残差 / Gate β</text>

          <rect x="632" y="248" width="298" height="42" rx="6" fill="#1e293b" stroke="#64748b"/>
          <text x="781" y="266" text-anchor="middle" fill="#f8fafc" font-size="10" font-weight="700">Kernel Fusion (算子融合) → 写回寄存器/L2，绝不反复读写 GDDR7!</text>
          <text x="781" y="282" text-anchor="middle" fill="#94a3b8" font-size="9">如 RMSNorm + Quant(FP8) 融合、FlashMLA Online Softmax 在 SMEM/Reg 内一次做完</text>

          <!-- Bottom Legend -->
          <text x="490" y="348" text-anchor="middle" fill="#94a3b8" font-size="11">核心规律：算术强度 = 总 FLOPs ÷ 搬运 Bytes。当算术强度 &lt; 494 (FP8) 时卡在 ① 显存带宽 (Decode)；&gt; 494 时吃满 ③ Tensor Core (Prefill)！</text>
        </svg>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>流水线步骤</th><th>硬件单元</th><th>在 GLM-5.4 推理中具体干什么？</th></tr></thead>
          <tbody>
            <tr><td class="col-key">1. 算子发射与切块</td><td class="col-val">CPU CUDA Graph → GigaThread</td><td class="col-muted">为了避免单步 Decode 启动 1,000+ 小 Kernel 的 CPU 开销，SGLang 用 CUDA Graph 一次性提交整图；GigaThread 把矩阵输出分成 128×128 Tile 均匀撒向 156 SM。</td></tr>
            <tr><td class="col-key">2. 权重/KV 读入</td><td class="col-val">GDDR7 → 14× MC → 128MB L2</td><td class="col-muted">以 128B 缓存行合并突发读出权重 (如 MXFP8 的 q_b_proj 或选中的 Top-8 专家) 与 576d KV 潜向量；若多条请求共享 Shared Expert 或 Prefix KV，直接命中 128MB L2！</td></tr>
            <tr><td class="col-key">3. 异步双缓冲搬运</td><td class="col-val">TMA → 128KB SMEM</td><td class="col-muted">Producer Warp 发 1 条 TMA 异步指令，把第 k+1 块权重和 UE8M0 块缩放因子预取进 SMEM 环形队列，与 Consumer Warp 的矩阵计算 100% 重叠。</td></tr>
            <tr><td class="col-key">4. 隐藏访存延迟</td><td class="col-val">4× Warp 调度器 + 256KB Reg</td><td class="col-muted">每个 SM 同时驻留 24–48 个 Warp。一旦 Warp A 在等 SMEM/L2 数据，调度器下一拍零开销切到 Warp B 发射 Tensor Core 指令，绝不让流水线断流。</td></tr>
            <tr><td class="col-key">5. 混合计算与融合</td><td class="col-val">Tensor Core + CUDA + SFU</td><td class="col-muted">线性投影与 MoE SwiGLU 走 5th-Gen Tensor Core (FP8/FP4 输入，FP32 累加防溢出)；Softmax exp/RMSNorm rsqrt 走 SFU；Damping Gate β₁/β₂ 与残差加直接融合在寄存器中完成！</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'cluster') {
    el.innerHTML = `
      <p class="enc-intro">RTX PRO 6000D <strong>没有 NVLink</strong>！要让多台 8 卡 6000D 高效协同跑 754B 参数的 GLM-5.4，必须严格遵循<strong>「机内 Dual-Root 4+4 PCIe Gen5 Switch + 机间 1:1 Rail-Optimized 400G/800G GPUDirect RDMA」</strong>拓扑：</p>
      <div class="topo-canvas-box" style="margin-bottom:16px">
        <svg viewBox="0 0 980 390" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
          <text x="490" y="24" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">多台 8卡 RTX PRO 6000D 互联架构：Dual-Root PCIe Gen5 Switch + 1:1 Rail-Optimized 400G RDMA</text>

          <!-- Top: Spine + Leaf Switches -->
          <rect x="240" y="40" width="210" height="36" rx="7" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
          <text x="345" y="62" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">Spine Switch #1 (800G)</text>
          <rect x="530" y="40" width="210" height="36" rx="7" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
          <text x="635" y="62" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">Spine Switch #2 (800G)</text>

          ${[0, 1, 2, 3].map((r) => {
            const lx = 75 + r * 225;
            return `
              <line x1="${lx + 75}" y1="100" x2="345" y2="76" stroke="#38bdf8" stroke-width="1.4" opacity="0.65"/>
              <line x1="${lx + 75}" y1="100" x2="635" y2="76" stroke="#38bdf8" stroke-width="1.4" opacity="0.65"/>
              <rect x="${lx}" y="100" width="150" height="38" rx="7" fill="#0d2a30" stroke="#00f5d4" stroke-width="1.8"/>
              <text x="${lx + 75}" y="117" text-anchor="middle" fill="#00f5d4" font-size="11" font-weight="800">Leaf Switch Rail #${r}</text>
              <text x="${lx + 75}" y="131" text-anchor="middle" fill="#94a3b8" font-size="9">400G RoCEv2 (PFC+ECN) / IB</text>
            `;
          }).join('')}

          <!-- Node 0 (Left) & Node 1 (Right) -->
          ${[0, 1].map((n) => {
            const bx = n === 0 ? 25 : 510;
            return `
              <rect x="${bx}" y="170" width="445" height="200" rx="10" fill="#101824" stroke="#76b900" stroke-width="2"/>
              <text x="${bx + 222}" y="191" text-anchor="middle" fill="#95e600" font-size="12" font-weight="800">Node ${n}: 4U 8× RTX PRO 6000D (672 GB GDDR7 · ~4.5 kW)</text>

              <!-- 8x 400G NICs -->
              <rect x="${bx + 18}" y="200" width="409" height="28" rx="5" fill="#0f2b30" stroke="#00f5d4"/>
              <text x="${bx + 222}" y="218" text-anchor="middle" fill="#00f5d4" font-size="10.5" font-family="monospace" font-weight="700">8× 400G ConnectX-7 NIC (1:1 GPUDirect RDMA · 50 GB/s/卡)</text>

              <!-- Rail Links up to Leaf -->
              <line x1="${bx + 70}" y1="200" x2="150" y2="138" stroke="#00f5d4" stroke-width="1.8" opacity="0.7"/>
              <line x1="${bx + 170}" y1="200" x2="375" y2="138" stroke="#38bdf8" stroke-width="1.8" opacity="0.7"/>
              <line x1="${bx + 275}" y1="200" x2="600" y2="138" stroke="#a855f7" stroke-width="1.8" opacity="0.7"/>
              <line x1="${bx + 375}" y1="200" x2="825" y2="138" stroke="#f59e0b" stroke-width="1.8" opacity="0.7"/>

              <!-- 4x PCIe Gen5 Switches (Dual-Root 4+4) -->
              <rect x="${bx + 18}" y="240" width="196" height="34" rx="6" fill="#231238" stroke="#a855f7" stroke-width="1.6"/>
              <text x="${bx + 116}" y="255" text-anchor="middle" fill="#d8b4fe" font-size="10" font-weight="800">PCIe5 Switch Tree A (GPU 0–3)</text>
              <text x="${bx + 116}" y="268" text-anchor="middle" fill="#c084fc" font-size="9" font-family="monospace">P2P DMA 64单/128双 GB/s</text>

              <rect x="${bx + 231}" y="240" width="196" height="34" rx="6" fill="#231238" stroke="#a855f7" stroke-width="1.6"/>
              <text x="${bx + 329}" y="255" text-anchor="middle" fill="#d8b4fe" font-size="10" font-weight="800">PCIe5 Switch Tree B (GPU 4–7)</text>
              <text x="${bx + 329}" y="268" text-anchor="middle" fill="#c084fc" font-size="9" font-family="monospace">P2P DMA 64单/128双 GB/s</text>

              <!-- 8x RTX PRO 6000D -->
              ${[0, 1, 2, 3, 4, 5, 6, 7].map((g) => {
                const gx = bx + 18 + g * 52;
                return `
                  <rect x="${gx}" y="286" width="45" height="38" rx="4" fill="#152f18" stroke="#76b900" stroke-width="1.3"/>
                  <text x="${gx + 22}" y="303" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="800">G${g}</text>
                  <text x="${gx + 22}" y="317" text-anchor="middle" fill="#00f5d4" font-size="8">84G</text>
                `;
              }).join('')}

              <!-- Dual CPU + UPI -->
              <rect x="${bx + 18}" y="334" width="180" height="24" rx="4" fill="#1e293b" stroke="#64748b"/>
              <text x="${bx + 108}" y="350" text-anchor="middle" fill="#cbd5e1" font-size="9.5">CPU Socket 0 + DDR5 (HiCache)</text>
              <line x1="${bx + 198}" y1="346" x2="${bx + 247}" y2="346" stroke="#f59e0b" stroke-width="2" stroke-dasharray="3 2"/>
              <text x="${bx + 222}" y="342" text-anchor="middle" fill="#fbbf24" font-size="8">UPI</text>
              <rect x="${bx + 247}" y="334" width="180" height="24" rx="4" fill="#1e293b" stroke="#64748b"/>
              <text x="${bx + 337}" y="350" text-anchor="middle" fill="#cbd5e1" font-size="9.5">CPU Socket 1 + DDR5 (HiCache)</text>
            `;
          }).join('')}
        </svg>
      </div>
      <div class="enc-bars">
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">机内同 PCIe Gen5 Switch P2P (GPU 0–3 互连)</span><span class="enc-bar-val" style="color:#a855f7">64单 / 128双 GB/s (实测 ~55 GB/s)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:100%;background:#a855f7"></div></div><div class="enc-bar-proto">Broadcom PEX89000 硬件直通，完全绕过 CPU Root Complex！</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">单卡跨机 400G ConnectX-7 GPUDirect RDMA</span><span class="enc-bar-val" style="color:#00f5d4">50单 / 100双 GB/s (实测 ~45 GB/s)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:82%;background:#00f5d4"></div></div><div class="enc-bar-proto">奇迹：在 6000D 上跨机 400G 几乎追平机内 PCIe！非常适合跨机 EP16/32 和 PD 分离！</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">整机 8卡 聚合 Scale-Out 网络 (8× 400G)</span><span class="enc-bar-val" style="color:#38bdf8">400单 / 800双 GB/s (3.2单 / 6.4双 Tb/s)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:92%;background:#38bdf8"></div></div><div class="enc-bar-proto">如果预算有限配 4× 400G (1:2 NIC:GPU)，则每 2 卡共享 1 张 400G 网卡挂同一 PCIe Switch。</div></div>
      </div>`;
    return;
  }

  if (tabId === 'glm_split') {
    el.innerHTML = `
      <p class="enc-intro">基于本地核验的 <strong>GLM-5.4 (753.986B 参数 · 78+1L → 106+1 步 Loop Core · 256+1 MoE · 576d Sparse MLA)</strong> 真值，我们来算一笔精确到字节的显存与并行切分账：</p>
      <div class="enc-kpi-grid">
        <div class="enc-kpi"><div class="enc-kpi-k">GLM-5.4 MXFP8 权重</div><div class="enc-kpi-v">~726.64 GiB</div><div class="enc-kpi-s">单台 8卡 6000D (672GB) 装不下！</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">GLM-5.4 NVFP4 权重</div><div class="enc-kpi-v">~434.1 GiB</div><div class="enc-kpi-s">单台 8卡可装 (每卡 ~54GB 权重)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">双机 16卡 (MXFP8 起步)</div><div class="enc-kpi-v">1,344 GB</div><div class="enc-kpi-s">权重 58% · 留 ~500GB 给 KV 池</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">四机 32卡 (PD 分离)</div><div class="enc-kpi-v">2,688 GB</div><div class="enc-kpi-s">16卡 Prefill + 16卡 Decode</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>部署规模</th><th>推荐权重精度</th><th>并行切分方案 (针对无 NVLink 优化)</th><th>单卡显存分布 (84 GB/卡)</th><th>核心优缺点与适用场景</th></tr></thead>
          <tbody>
            <tr>
              <td class="col-key">1 台 8卡 (672 GB)</td>
              <td class="col-val">NVFP4 (434 GiB)</td>
              <td class="col-val">AttnDP2×TP4 + EP8</td>
              <td class="col-muted">权重 ~56GB · KV ~18GB · 激活 ~10GB</td>
              <td class="col-muted">极低成本起步；TP4 严格锁在同 PCIe Switch 内不跨 CPU，每卡存 32 个路由专家。</td>
            </tr>
            <tr class="highlight-row">
              <td class="col-key">2 台 16卡 (1,344 GB)</td>
              <td class="col-val" style="color:#95e600">官方 MXFP8 (727 GiB)</td>
              <td class="col-val" style="color:#00f5d4">方案A (Prefill): TP8 × PP2<br>方案B (Decode): AttnDP16 + EP16</td>
              <td class="col-muted">权重 ~49GB · KV ~25GB · 激活/图 ~10GB</td>
              <td class="col-muted"><strong>MXFP8 最小生产单元！</strong>绝不做跨机 TP16！PP2 跨机每层仅发 1 次激活；EP16 每卡仅存 16 个完整专家，彻底消灭 AllReduce！</td>
            </tr>
            <tr class="highlight-row">
              <td class="col-key">4 台 32卡 (2,688 GB)</td>
              <td class="col-val" style="color:#95e600">官方 MXFP8 (727 GiB)</td>
              <td class="col-val" style="color:#f97316">PD 分离：16卡 P 池 (TP8×PP2)<br>+ 16卡 D 池 (AttnDP16 + EP16)</td>
              <td class="col-muted">P 池高算力吃长文 · D 池每卡 ~26GB KV (支持大 Batch 并发!)</td>
              <td class="col-muted"><strong>高 SLA 线上旗舰方案！</strong>P/D 各自按最优并行度切分，通过 400G RDMA 逐层流式传 Sparse MLA KV。</td>
            </tr>
            <tr>
              <td class="col-key">切分张量细节 (16卡 EP16)</td>
              <td class="col-val">每层具体怎么切？</td>
              <td class="col-val">Attention 复制 · 256 专家按卡均分</td>
              <td class="col-muted">• 64H Sparse MLA + Indexer 本地完整复制<br>• 256 路由专家 → 每卡 16 个完整专家 (rank r 持 16r..16r+15)</td>
              <td class="col-muted">每个 Token 经 NoAux-TC Router 选 Top-8 专家 → 1 次 All-to-All Dispatch → 本地 Grouped GEMM → 1 次 All-to-All Combine！</td>
            </tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'prefill_decode') {
    el.innerHTML = `
      <p class="enc-intro">追踪<strong>一条请求</strong>进入 GLM-5.4 后如何走完 <strong>106+1 步串行深度</strong>，并深度对比 <strong>Prefill（首字计算）</strong> 与 <strong>Decode（逐字生成）</strong> 在算法、显存、SM 算子与通信上的本质差异：</p>
      <div class="topo-canvas-box" style="margin-bottom:16px">
        <svg viewBox="0 0 980 280" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
          <text x="490" y="22" text-anchor="middle" fill="#fff" font-size="13.5" font-weight="800">一条请求在 GLM-5.4 内的 106 + 1 步全链路：Prelude → Loop Core (×2 + Gate β₁/β₂) → Coda → MTP</text>

          <rect x="18" y="48" width="110" height="82" rx="8" fill="#0c2d48" stroke="#38bdf8" stroke-width="1.8"/>
          <text x="73" y="72" text-anchor="middle" fill="#7dd3fc" font-size="11" font-weight="800">Embed+M-RoPE</text>
          <text x="73" y="90" text-anchor="middle" fill="#fff" font-size="9.5" font-family="monospace">[B, T, 6144]</text>
          <text x="73" y="108" text-anchor="middle" fill="#94a3b8" font-size="8.8">词表 154,880</text>

          <path d="M 128 89 L 154 89" stroke="#38bdf8" stroke-width="2.4"/>

          <rect x="156" y="48" width="145" height="82" rx="8" fill="#182918" stroke="#76b900" stroke-width="1.8"/>
          <text x="228" y="70" text-anchor="middle" fill="#95e600" font-size="11" font-weight="800">Prelude (26L)</text>
          <text x="228" y="88" text-anchor="middle" fill="#cbd5e1" font-size="9.2">L0–2 Dense (12288)</text>
          <text x="228" y="104" text-anchor="middle" fill="#cbd5e1" font-size="9.2">L3–25 MoE (256+1)</text>
          <text x="228" y="120" text-anchor="middle" fill="#00f5d4" font-size="8.5">8 Full Indexer · 写 Pool1/2</text>

          <path d="M 301 89 L 328 89" stroke="#95e600" stroke-width="2.4"/>

          <!-- Loop Core Box -->
          <rect x="330" y="38" width="320" height="108" rx="9" fill="#2b1708" stroke="#f97316" stroke-width="2.2"/>
          <text x="490" y="56" text-anchor="middle" fill="#fb923c" font-size="11.5" font-weight="800">Loop Core (物理 28L · 复用两轮 = 56 步!)</text>
          <rect x="344" y="65" width="136" height="68" rx="6" fill="#3d210b" stroke="#f59e0b"/>
          <text x="412" y="83" text-anchor="middle" fill="#fde68a" font-size="10" font-weight="800">Pass 1 (Step 27–54)</text>
          <text x="412" y="99" text-anchor="middle" fill="#cbd5e1" font-size="8.8">7 Full Indexer · 写 Pool 1</text>
          <text x="412" y="114" text-anchor="middle" fill="#fbbf24" font-size="8.8">出口 Gate β₁ 防发散</text>
          <path d="M 480 99 L 500 99" stroke="#fbbf24" stroke-width="2.2"/>
          <rect x="502" y="65" width="136" height="68" rx="6" fill="#3d1d3b" stroke="#c084fc"/>
          <text x="570" y="83" text-anchor="middle" fill="#e9d5ff" font-size="10" font-weight="800">Pass 2 (Step 55–82)</text>
          <text x="570" y="99" text-anchor="middle" fill="#cbd5e1" font-size="8.8">跳 Indexer · Two-Bank Attn</text>
          <text x="570" y="114" text-anchor="middle" fill="#f0abfc" font-size="8.8">动态重选 Top-8 + Gate β₂</text>

          <path d="M 650 89 L 676 89" stroke="#f97316" stroke-width="2.4"/>

          <rect x="678" y="48" width="135" height="82" rx="8" fill="#182918" stroke="#76b900" stroke-width="1.8"/>
          <text x="745" y="70" text-anchor="middle" fill="#95e600" font-size="11" font-weight="800">Coda (24L)</text>
          <text x="745" y="88" text-anchor="middle" fill="#cbd5e1" font-size="9.2">L54–77 MoE (Step 83–106)</text>
          <text x="745" y="104" text-anchor="middle" fill="#00f5d4" font-size="8.8">6 Full Indexer · LM Head</text>
          <text x="745" y="120" text-anchor="middle" fill="#fff" font-size="9">→ logits [B, T, 154880]</text>

          <path d="M 813 89 L 838 89" stroke="#95e600" stroke-width="2.4"/>

          <rect x="840" y="48" width="122" height="82" rx="8" fill="#132e30" stroke="#00f5d4" stroke-width="1.8"/>
          <text x="901" y="70" text-anchor="middle" fill="#00f5d4" font-size="11" font-weight="800">L78 EAGLE MTP</text>
          <text x="901" y="88" text-anchor="middle" fill="#cbd5e1" font-size="9">Step 107 · 投机起草</text>
          <text x="901" y="104" text-anchor="middle" fill="#95e600" font-size="8.8">连续草拟 K 词 → 主干</text>
          <text x="901" y="120" text-anchor="middle" fill="#95e600" font-size="8.8">T=1+K 单步并行验证!</text>

          <!-- Three-Bank KV Cache Strip -->
          <rect x="156" y="178" width="657" height="78" rx="9" fill="#0d1e2b" stroke="#00f5d4" stroke-width="1.6"/>
          <text x="484" y="198" text-anchor="middle" fill="#00f5d4" font-size="11.5" font-weight="800">GLM-5.4 Three-Bank 物理 KV 池 (1M 上下文 FP8 仅 47.19 GB · NVFP4 仅 24.97 GB!)</text>
          <text x="270" y="220" text-anchor="middle" fill="#e2e8f0" font-size="10" font-weight="700">Pool 1: 全局 MLA [79L, S, 576]</text>
          <text x="270" y="238" text-anchor="middle" fill="#94a3b8" font-size="9">512d c_KV + 64d k_pe · 省 56.9×</text>
          <text x="505" y="220" text-anchor="middle" fill="#d8b4fe" font-size="10" font-weight="700">Pool 2: Indexer [22L, S, 128]</text>
          <text x="505" y="238" text-anchor="middle" fill="#94a3b8" font-size="9">57 个 Shared 层零占用 · 筛 Top-2048</text>
          <text x="718" y="220" text-anchor="middle" fill="#fbbf24" font-size="10" font-weight="700">Pool 3: Pass-2 SWA [28L, 128, 576]</text>
          <text x="718" y="238" text-anchor="middle" fill="#94a3b8" font-size="9">定长环形窗 · 单请求 &lt; 2 MB!</text>
        </svg>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>对比维度</th><th>Prefill 阶段 (首字计算 TTFT)</th><th>Decode 阶段 (逐字生成 TPOT / ITL)</th></tr></thead>
          <tbody>
            <tr><td class="col-key">输入形状 & 算子形态</td><td class="col-val" style="color:#f97316">[B, S, 6144] · 大矩阵乘 GEMM (一次算几千 Token)</td><td class="col-val" style="color:#00f5d4">[B, 1, 6144] (MTP 时 T=1+K) · 瘦矩阵乘 GEMV</td></tr>
            <tr><td class="col-key">硬件瓶颈 (6000D)</td><td class="col-val">Compute-Bound (算力密集 · 吃满 156 SM Tensor Core)</td><td class="col-val">Memory-Bound (带宽密集 · 死卡 1.57 TB/s GDDR7!)</td></tr>
            <tr class="highlight-row"><td class="col-key">Sparse MLA 算子路径</td><td class="col-muted"><strong>显式升维</strong>：用 kv_b_proj [28672, 512] 把压缩潜向量解压成 K_nope(192d) 与 V(256d)，在大 T 下换取极高 Tensor Core 利用率。</td><td class="col-muted"><strong>Matrix Absorption 矩阵吸收</strong>：将 W_UK 吸收进 Query (q_abs = q·W_UK)，直接与 GDDR7 里读出的 576d 潜向量做点积，免解压直降 90%+ 访存量！</td></tr>
            <tr><td class="col-key">SM 内部执行特征</td><td class="col-muted">TMA 双缓冲完美藏住 400 周期 GDDR7 延迟；每块权重被数千 Token 复用，SMEM/Tensor Core 火力全开 (MFU ~70–85%)。</td><td class="col-muted">每卡扫完数 GB 专家权重只为算 B 个 Token；若 B=1 单请求，6000D 扫一次 ~5 GB 权重需 ~3.2 ms/步 × 106 步 → 单请求极慢，必须靠大 Batch (B=64~256) + MTP 摊薄！</td></tr>
            <tr><td class="col-key">KV Cache 行为</td><td class="col-muted">批量追加写入 Pool 1/2/3；22 个 Full 层算 Indexer Top-2048，57 个 Shared 层与 Pass 2 直接复用下标。</td><td class="col-muted">每步追加 1 个 Token 的 576d 潜向量；通过 DSA Indexer 仅 Gather 最相关的 ≤2048 个历史块 (+ Pass 2 的 128 SWA)，百万上下文依然 O(1) 访存！</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'batch_pd') {
    el.innerHTML = `
      <p class="enc-intro">线上高并发绝不是一条条串行处理！下面把<strong>「批量请求调度 (Continuous Batching / Chunked Prefill) → 长尾请求三大根源与治理 → PD 分离 (Prefill-Decode Disaggregation) 与 400G RDMA 流水线」</strong>彻底讲透：</p>
      <div class="enc-table-wrap" style="margin-bottom:16px">
        <table class="enc-table">
          <thead><tr><th>工程难题</th><th>为什么会发生？（底层硬件原因）</th><th>工业级解法（SGLang / vLLM / Mooncake on 6000D）</th></tr></thead>
          <tbody>
            <tr>
              <td class="col-key">1. 一批请求长短不一怎么拼 Batch？</td>
              <td class="col-muted">Static Batching 必须等整批最长请求吐完 EOS 才能放新请求，大量显存与 SM 空等浪费。</td>
              <td class="col-val" style="color:#95e600">Continuous Batching (Iteration-Level 调度) + Paged/RadixAttention：每吐 1 个 Token 立刻踢出结束请求、动态插队新请求；KV 按 16/64-token Page 离散分配，显存碎片 &lt; 4%，共享 System Prompt 零冗余！</td>
            </tr>
            <tr class="highlight-row">
              <td class="col-key">2. 长尾根源①：超长 Prompt 堵死短请求 (HOL Blocking)</td>
              <td class="col-muted">如果混部 P/D，突然进来 1 条 128K 长文 Prefill，会霸占 156 SM 长达数秒，导致同批正在 Decode 的 60 个用户全部卡顿，ITL 飙升！</td>
              <td class="col-val" style="color:#f97316">① Chunked Prefill：把 128K Prompt 切成 8K/16K 小块分拍混跑；<br>② 终极方案 → <strong>PD 分离</strong>：长文全扔给独立 P 池，D 池永不抖动！</td>
            </tr>
            <tr class="highlight-row">
              <td class="col-key">3. 长尾根源②：MoE 路由热点倾斜 (EP Straggler)</td>
              <td class="col-muted">在 EP16 集群里，某个热门专家（如代码/中文通用专家）可能瞬间涌入 40% 的 Token！15 张卡早早算完干等，全集群被那 1 张“红色过载卡”卡死！</td>
              <td class="col-val" style="color:#ef4444">EPLB (Expert Parallel Load Balancer) 冗余专家副本：后台统计每层专家热度，把高频热点专家复制 2–3 份放到不同卡上动态分流；配合 GLM-5.4 原生无辅助损失 bias 平衡路由！</td>
            </tr>
            <tr>
              <td class="col-key">4. 长尾根源③：跨机无 NVLink 的通信尖刺</td>
              <td class="col-muted">6000D 跨机走 400G RDMA (50 GB/s)，All-to-All 派发与回收若串行等待，会暴露数十微秒网络延迟并放大 P99 长尾。</td>
              <td class="col-val" style="color:#00f5d4">Two-Batch Overlap (TBO / Micro-Batch Ping-Pong)：把当前 Batch 拆成 Micro-Batch A 和 B，GPU 用 Tensor Core 算 A 的 Attention/MoE 时，DMA/RDMA 后台同步传 B 的 All-to-All，通信 100% 隐藏！</td>
            </tr>
            <tr>
              <td class="col-key">5. 长尾根源④：超长输出占坑 / 1M 上下文爆显存</td>
              <td class="col-muted">个别 Agent 长思考任务生成 32K+ Token 或带 1M 历史，长期霸占 6000D 84GB 显存，拖垮整体吞吐。</td>
              <td class="col-val" style="color:#a855f7">HiCache 分层 KV 池 (GDDR7 → 主机 2TB DDR5 → NVMe SSD) + 弹性抢占重算/换出 + 专设“长尾慢车道”实例池隔离短请求 SLA！</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="enc-kpi-grid three-col">
        <div class="enc-kpi"><div class="enc-kpi-k">PD 分离 · P 池目标</div><div class="enc-kpi-v">极致 TTFT</div><div class="enc-kpi-s">2×8卡 (TP8×PP2) · 吃满算力 · 高吞吐消化长文</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">400G RDMA KV 传输</div><div class="enc-kpi-v">32K 仅 18–33 ms</div><div class="enc-kpi-s">Sparse MLA 576d 压缩 144–272× · 逐层异步流水线掩盖</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">PD 分离 · D 池目标</div><div class="enc-kpi-v">稳态 TPOT / P99</div><div class="enc-kpi-s">2×8卡 (AttnDP16+EP16) · 大 Batch + MTP 破 GDDR7 带宽墙</div></div>
      </div>`;
  }
}

createHardwareStudio({
  accentColor: '#76b900',
  defaultMode: 'card',
  modeRootSpec: {
    card: 'card_overview',
    die_sm: 'die_sm_overview',
    cluster: 'cluster_overview',
    glm54_flow: 'glm54_overview'
  },
  hierarchyByMode: RTX6000D_HIERARCHY,
  componentSpecs: RTX6000D_SPECS,
  subpartSpecs: RTX6000D_SUBPARTS,
  partGuides: RTX6000D_GUIDES,
  bandwidthLinks: RTX6000D_BANDWIDTH_LINKS,
  encyclopediaTabs: ENCYCLOPEDIA_TABS,
  renderEncyclopediaTab: renderTab,
  buildViews: () => buildRTX6000DViews(mats, simState),
  floorYByMode: { card: -0.35, die_sm: -0.15, cluster: 0, glm54_flow: 0 },
  maxCameraDist: 16
});

// Sync HUD whenever user jumps via double-click or right-inspector CTA buttons
const observer = new MutationObserver(() => {
  const activeTab = document.querySelector('.mode-tab.active');
  if (activeTab) renderSimHud(activeTab.dataset.mode);
});
const tabsContainer = document.getElementById('mode-tabs');
if (tabsContainer) observer.observe(tabsContainer, { subtree: true, attributes: true, attributeFilter: ['class'] });
renderSimHud('card');
