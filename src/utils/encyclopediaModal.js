import { ENCYCLOPEDIA_TABS, ENCYCLOPEDIA_DATA } from '../data/gb300Encyclopedia.js';
import { MASTER_ROADMAP, JARGON_DECODER } from '../data/learningGuide.js';
import { renderTopologyWidget } from './topologyDiagrams.js';

export function initEncyclopediaModal(onJump3D) {
  const modal = document.getElementById('specs-modal');
  const openBtns = document.querySelectorAll('[data-open-specs]');
  const closeBtn = document.getElementById('close-specs-modal');
  const tabsBar = document.getElementById('specs-modal-tabs');
  const contentEl = document.getElementById('specs-modal-content');

  let activeTab = 'guide';

  function renderTabs() {
    tabsBar.innerHTML = '';
    for (const t of ENCYCLOPEDIA_TABS) {
      const btn = document.createElement('button');
      btn.className = `spec-tab-btn${t.id === activeTab ? ' active' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        activeTab = t.id;
        renderTabs();
        renderContent();
      });
      tabsBar.appendChild(btn);
    }
  }

  function renderContent() {
    if (activeTab === 'guide') {
      contentEl.innerHTML = `
        <p class="enc-intro">不管你是第一次听说 AI 算力机柜的小白，还是准备做选型和机房规划的架构师，按下面 <strong>6 个循序渐进的关卡</strong> 边看 3D 拆解边读通俗原理解析，10 分钟即可从零贯通整台 NVIDIA GB300 NVL72。</p>
        <div class="enc-section-label">一、6 步通关路线图（点击每步按钮直接联动跳转 3D 现场视角）</div>
        <div class="roadmap-grid">
          ${MASTER_ROADMAP.map((stage, idx) => `
            <div class="roadmap-card">
              <div class="rm-top">
                <span class="rm-step">STEP ${stage.step}</span>
                <span class="rm-level" style="color:${stage.levelColor};border-color:${stage.levelColor}55;background:${stage.levelColor}18">${stage.level}</span>
              </div>
              <h3>${stage.title}</h3>
              <p class="rm-summary">${stage.summary}</p>
              <div class="rm-facts">
                ${stage.keyFacts.map((f) => `<span class="rm-fact-pill">${f}</span>`).join('')}
              </div>
              <button class="rm-jump-btn" data-roadmap-idx="${idx}">${stage.jumpLabel}</button>
            </div>`).join('')}
        </div>

        <div class="enc-section-label" style="margin-top:20px">二、AI 硬件高频黑话一秒翻译（小白防劝退辞典）</div>
        <div class="jargon-grid">
          ${JARGON_DECODER.map((j) => `
            <div class="jargon-card">
              <div class="jargon-term">${j.term}</div>
              <div class="jargon-plain">${j.plain}</div>
            </div>`).join('')}
        </div>
      `;
      contentEl.querySelectorAll('[data-roadmap-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const stage = MASTER_ROADMAP[Number(btn.dataset.roadmapIdx)];
          if (!stage) return;
          if (stage.jumpAction.modalTab) {
            activeTab = stage.jumpAction.modalTab;
            renderTabs();
            renderContent();
          } else {
            close();
            if (onJump3D) onJump3D(stage.jumpAction);
          }
        });
      });
      return;
    }

    const d = ENCYCLOPEDIA_DATA[activeTab];
    if (!d) return;

    if (activeTab === 'superpod') {
      contentEl.innerHTML = `
        <p class="enc-intro">${d.intro}</p>
        <div class="enc-kpi-grid">
          ${d.suKpis.map((h) => `
            <div class="enc-kpi">
              <div class="enc-kpi-k">${h.k}</div>
              <div class="enc-kpi-v" style="font-size:16px">${h.v}</div>
              <div class="enc-kpi-s">${h.sub}</div>
            </div>`).join('')}
        </div>

        <div class="enc-section-label">一、官方 5 大逻辑网络分段 / 4 张物理网络架构 (RA Pages 18–27)</div>
        <div class="enc-silicon-grid" style="grid-template-columns:repeat(2,1fr);margin-bottom:18px">
          ${d.fiveSegments.map((s) => `
            <div class="enc-card">
              <div class="enc-card-badge">${s.fabric} · ${s.hw}</div>
              <h3 style="margin-bottom:6px">${s.name}</h3>
              <div style="font-size:12px;color:#cbd5e1;line-height:1.58">${s.detail}</div>
            </div>`).join('')}
        </div>

        <div class="enc-section-label">二、官方 Table 3：Quantum-X800 InfiniBand (Q3400-RD) 两层 Fat-Tree 扩展表</div>
        <div class="enc-table-wrap">
          <table class="enc-table">
            <thead><tr>${d.ibScaleHeaders.map((th) => `<th>${th}</th>`).join('')}</tr></thead>
            <tbody>
              ${d.ibScaleRows.map((row, i) => `
                <tr class="${i === 4 ? 'highlight-row' : ''}">
                  <td class="col-key">${row[0]}</td>
                  <td class="col-val" style="color:#95e600">${row[1]}</td>
                  <td class="col-muted">${row[2]}</td>
                  <td class="col-val">${row[3]}</td>
                  <td class="col-val" style="color:#38bdf8">${row[4]}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="enc-section-label">三、官方 Table 4：Spectrum-4 (SN5600D) 存储与带内以太网扩展表</div>
        <div class="enc-table-wrap">
          <table class="enc-table">
            <thead><tr>${d.ethScaleHeaders.map((th) => `<th>${th}</th>`).join('')}</tr></thead>
            <tbody>
              ${d.ethScaleRows.map((row) => `
                <tr>
                  <td class="col-key">${row[0]}</td>
                  <td class="col-val" style="color:#a855f7">${row[1]}</td>
                  <td class="col-val">${row[2]}</td>
                  <td class="col-val">${row[3]}</td>
                  <td class="col-val">${row[4]}</td>
                  <td class="col-val" style="color:#00f5d4">${row[5]}</td>
                  <td class="col-muted">${row[6]}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
        <div class="enc-notes" style="margin-bottom:16px"><div>• ${d.ethNotes}</div></div>

        <div class="enc-section-label">四、官方双层存储架构 &amp; Table 5 吞吐指标 (HPS RoCEv2 vs User NFS)</div>
        <div class="enc-silicon-grid" style="grid-template-columns:repeat(2,1fr);margin-bottom:12px">
          ${d.storageTiers.map((st) => `
            <div class="enc-card">
              <div class="enc-card-badge">DGX SUPERPOD CERTIFIED STORAGE</div>
              <h3>${st.title}</h3>
              <div class="enc-notes" style="padding-top:0">${st.points.map((p) => `<div>• ${p}</div>`).join('')}</div>
            </div>`).join('')}
        </div>
        <div class="enc-table-wrap">
          <table class="enc-table">
            <thead><tr>${d.storageHeaders.map((th) => `<th>${th}</th>`).join('')}</tr></thead>
            <tbody>
              ${d.storageRows.map((row) => `
                <tr>
                  <td class="col-key">${row[0]}</td>
                  <td class="col-val">${row[1]}</td>
                  <td class="col-val" style="color:#95e600">${row[2]}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="enc-section-label" style="margin-top:16px">五、官方 Figure 17：5 层 NVIDIA Mission Control 软件栈 &amp; Run:ai 双平面架构</div>
        <div class="topo-canvas-box" style="margin-bottom:14px">
          <svg viewBox="0 0 980 330" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
            <!-- Layer 5: NVIDIA AI Enterprise -->
            <rect x="16" y="10" width="948" height="48" rx="8" fill="#111a28" stroke="#64748b" stroke-width="1.4"/>
            <text x="490" y="27" text-anchor="middle" fill="#f8fafc" font-size="11.5" font-weight="800">Layer 5 · NVIDIA AI Enterprise (NGC / Magnum IO)</text>
            <rect x="34" y="33" width="280" height="19" rx="4" fill="#1e293b"/><text x="174" y="46" text-anchor="middle" fill="#cbd5e1" font-size="10">NIM 推理微服务</text>
            <rect x="350" y="33" width="280" height="19" rx="4" fill="#1e293b"/><text x="490" y="46" text-anchor="middle" fill="#cbd5e1" font-size="10">AI Application SDK &amp; Frameworks (Dynamo / TRT-LLM)</text>
            <rect x="666" y="33" width="280" height="19" rx="4" fill="#1e293b"/><text x="806" y="46" text-anchor="middle" fill="#cbd5e1" font-size="10">AI Microservices</text>

            <!-- Layer 4 + 3 + 2: NVIDIA Mission Control SW Stack (Green core box) -->
            <rect x="16" y="68" width="948" height="140" rx="10" fill="rgba(118,185,0,0.14)" stroke="#76b900" stroke-width="2"/>
            <text x="490" y="86" text-anchor="middle" fill="#95e600" font-size="12.5" font-weight="800">NVIDIA Mission Control Full-Stack Software (Layers 2–4)</text>

            <!-- Layer 4: Run:ai + Autonomous Job Recovery -->
            <rect x="34" y="94" width="446" height="28" rx="5" fill="#0d2614" stroke="#76b900"/>
            <text x="257" y="112" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="700">NVIDIA Run:ai (用户态 K8s Control Plane + 管理态 K8s Cluster)</text>
            <rect x="496" y="94" width="450" height="28" rx="5" fill="#0d2614" stroke="#76b900"/>
            <text x="721" y="112" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="700">Autonomous Job Recovery w/ Slurm (内存级 Checkpoint 无感续训)</text>

            <!-- Layer 3: BCM -->
            <rect x="34" y="130" width="912" height="32" rx="5" fill="#143311" stroke="#95e600"/>
            <text x="72" y="150" text-anchor="middle" fill="#95e600" font-size="11.5" font-weight="800">BCM</text>
            <text x="526" y="150" text-anchor="middle" fill="#f1f5f9" font-size="10.2" font-family="monospace">Slurm │ 自动装机 │ 资产管理 │ 机柜管控 │ 漏液监控与控制 │ BMS 对接 │ 固件自动化 │ 能效功耗曲线</text>

            <!-- Layer 2: Telemetry + Validation -->
            <rect x="34" y="170" width="446" height="28" rx="5" fill="#0b1f29" stroke="#38bdf8"/>
            <text x="257" y="188" text-anchor="middle" fill="#7dd3fc" font-size="10.5" font-weight="700">Telemetry &amp; Observability (Grafana / Prometheus / Loki)</text>
            <rect x="496" y="170" width="450" height="28" rx="5" fill="#0b1f29" stroke="#38bdf8"/>
            <text x="721" y="188" text-anchor="middle" fill="#7dd3fc" font-size="10.5" font-weight="700">Validation &amp; Diagnostics (基线压测 / 健康巡检 / 自主硬件恢复)</text>

            <!-- Layer 1: BareMetal + Infrastructure Services -->
            <rect x="16" y="218" width="464" height="46" rx="8" fill="#111927" stroke="#475569"/>
            <text x="248" y="237" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">Layer 1A · BareMetal System SW Stack</text>
            <text x="248" y="254" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-family="monospace">Drivers · Base OS · Configuration</text>

            <rect x="496" y="218" width="468" height="46" rx="8" fill="#111927" stroke="#475569"/>
            <text x="730" y="237" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">Layer 1B · Infrastructure Service SW Stack</text>
            <text x="730" y="254" text-anchor="middle" fill="#95e600" font-size="10.5" font-family="monospace">UFM (InfiniBand) · NMX-M (NVLink) · Storage · ETH</text>

            <!-- Foundation: Hardware + Data Center BMS -->
            <rect x="16" y="274" width="948" height="42" rx="8" fill="#091522" stroke="#0ea5e9" stroke-width="1.6"/>
            <text x="490" y="293" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="800">Foundation · DGX GB300 Hardware + Data Center BMS (Building Management System)</text>
            <text x="490" y="309" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="monospace">eBGP + VTEP 客户边缘上联 (≥2×100GbE DR1) · 供电与液冷 OT 遥测闭环</text>
          </svg>
        </div>

        <div class="enc-section-label">六、客户边缘上联与机房 BMS 集成规范 (RA Pages 26–28)</div>
        <div class="enc-notes">${d.edgeDetails.map((e) => `<div>${e}</div>`).join('')}</div>
      `;
      return;
    }

    if (activeTab === 'compute') {
      contentEl.innerHTML = `
        <p class="enc-intro">${d.intro}</p>
        <div class="enc-kpi-grid">
          ${d.highlights.map((h) => `
            <div class="enc-kpi">
              <div class="enc-kpi-k">${h.k}</div>
              <div class="enc-kpi-v">${h.v}</div>
              <div class="enc-kpi-s">${h.sub}</div>
            </div>`).join('')}
        </div>
        <div class="enc-table-wrap">
          <table class="enc-table">
            <thead>
              <tr>${d.tableHeaders.map((th) => `<th>${th}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${d.tableRows.map((row, idx) => `
                <tr class="${idx === 0 ? 'highlight-row' : ''}">
                  ${row.map((cell, ci) => `<td class="${ci === 0 ? 'col-key' : 'col-val'}">${cell}</td>`).join('')}
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
        <div class="enc-notes">${d.notes.map((n) => `<div>${n}</div>`).join('')}</div>
      `;
      return;
    }

    if (activeTab === 'silicon') {
      contentEl.innerHTML = `
        <p class="enc-intro">${d.intro}</p>
        <div class="enc-silicon-grid">
          ${d.cards.map((card) => `
            <div class="enc-card">
              <div class="enc-card-badge">${card.badge}</div>
              <h3>${card.title}</h3>
              <div class="enc-kv-list">
                ${card.items.map(([k, v]) => `
                  <div class="enc-kv-row">
                    <span class="enc-kv-k">${k}</span>
                    <span class="enc-kv-v">${v}</span>
                  </div>`).join('')}
              </div>
            </div>`).join('')}
        </div>
      `;
      return;
    }

    if (activeTab === 'bandwidth') {
      contentEl.innerHTML = `
        <p class="enc-intro">${d.intro}</p>
        <div class="enc-section-label">互联带宽拓扑原理图 (点击切换 单托盘 / 双机柜 / NVL4 vs NVL72 对比)</div>
        <div id="enc-topo-mount" style="margin-bottom:18px"></div>
        <div class="enc-section-label">7 级全域带宽金字塔对比</div>
        <div class="enc-bars">
          ${d.bars.map((b) => `
            <div class="enc-bar-item">
              <div class="enc-bar-top">
                <span class="enc-bar-lbl">${b.label}</span>
                <span class="enc-bar-val" style="color:${b.color}">${b.val}</span>
              </div>
              <div class="enc-bar-track">
                <div class="enc-bar-fill" style="width:${b.pct}%;background:linear-gradient(90deg, ${b.color}cc, ${b.color})"></div>
              </div>
              <div class="enc-bar-proto">${b.proto}</div>
            </div>`).join('')}
        </div>
      `;
      const mount = document.getElementById('enc-topo-mount');
      if (mount) renderTopologyWidget(mount, 'tray');
      return;
    }

    if (activeTab === 'protocols') {
      contentEl.innerHTML = `
        <p class="enc-intro">${d.intro}</p>
        <div class="enc-kpi-grid">
          ${d.cx8Highlights.map((h) => `
            <div class="enc-kpi">
              <div class="enc-kpi-k">${h.k}</div>
              <div class="enc-kpi-v" style="font-size:15.5px">${h.v}</div>
              <div class="enc-kpi-s">${h.sub}</div>
            </div>`).join('')}
        </div>

        <div class="enc-section-label">一、6 大高速互联总线与协议物理层硬核对比</div>
        <div class="enc-table-wrap">
          <table class="enc-table">
            <thead>
              <tr>${d.protocolHeaders.map((th) => `<th>${th}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${d.protocolRows.map((row, idx) => `
                <tr class="${idx === 1 || idx === 3 ? 'highlight-row' : ''}">
                  <td class="col-key">${row[0]}</td>
                  <td class="col-muted">${row[1]}</td>
                  <td class="col-val">${row[2]}</td>
                  <td class="col-val" style="color:#38bdf8">${row[3]}</td>
                  <td style="color:#95e600;font-weight:700">${row[4]}</td>
                  <td style="color:#cbd5e1">${row[5]}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="enc-section-label" style="margin-top:16px">二、ConnectX-8 内置 PCIe Gen6 交换 &amp; NVLink 5 铜缆物理层揭秘</div>
        <div class="enc-silicon-grid" style="grid-template-columns:repeat(2,1fr);margin-bottom:18px">
          ${d.cx8Details.map((card) => `
            <div class="enc-card">
              <div class="enc-card-badge">${card.badge}</div>
              <h3>${card.title}</h3>
              <div class="enc-kv-list">
                ${card.items.map(([k, v]) => `
                  <div class="enc-kv-row">
                    <span class="enc-kv-k">${k}</span>
                    <span class="enc-kv-v">${v}</span>
                  </div>`).join('')}
              </div>
            </div>`).join('')}
        </div>

        <div class="enc-section-label">三、Blackwell Ultra B300 芯片内部 4 大专用硬件引擎</div>
        <div class="enc-kpi-grid" style="grid-template-columns:repeat(2,1fr)">
          ${d.b300Engines.map((eng) => `
            <div class="enc-card">
              <div class="enc-card-badge">${eng.badge}</div>
              <h3>${eng.name}</h3>
              <div style="font-size:12px;color:#cbd5e1;line-height:1.58">${eng.desc}</div>
            </div>`).join('')}
        </div>
      `;
      return;
    }

    if (activeTab === 'power') {
      contentEl.innerHTML = `
        <p class="enc-intro">${d.intro}</p>
        <div class="enc-section-label">单台 GB300 NVL72 整机柜功耗构成 (~142 kW 标称)</div>
        <div class="enc-stacked-bar">
          ${d.breakdown.map((seg) => `
            <div class="enc-seg" style="width:${seg.pct}%;background:${seg.color}" title="${seg.name}: ${seg.kw} kW (${seg.pct}%)">
              ${seg.pct > 10 ? `<span>${seg.kw} kW</span>` : ''}
            </div>`).join('')}
        </div>
        <div class="enc-legend">
          ${d.breakdown.map((seg) => `
            <div class="enc-leg-item">
              <span class="enc-leg-dot" style="background:${seg.color}"></span>
              <span>${seg.name}</span>
              <strong>${seg.kw} kW (${seg.pct}%)</strong>
            </div>`).join('')}
        </div>
        <div class="enc-kpi-grid three-col" style="margin-top:16px">
          ${d.specs.map((s) => `
            <div class="enc-kpi">
              <div class="enc-kpi-k">${s.k}</div>
              <div class="enc-kpi-v">${s.v}</div>
              <div class="enc-kpi-s">${s.sub}</div>
            </div>`).join('')}
        </div>
        <div class="enc-notes">${d.notes.map((n) => `<div>${n}</div>`).join('')}</div>
      `;
      return;
    }

    if (activeTab === 'thermal') {
      contentEl.innerHTML = `
        <p class="enc-intro">${d.intro}</p>
        <div class="enc-section-label">整机柜散热分担比例 (90% 直接液冷 vs 10% 辅助风冷)</div>
        <div class="enc-stacked-bar">
          <div class="enc-seg" style="width:${d.split.liquidPct}%;background:linear-gradient(90deg,#0284c7,#38bdf8)">
            <span>直接液冷 DLC · ${d.split.liquidPct}% (${d.split.liquidKw})</span>
          </div>
          <div class="enc-seg" style="width:${d.split.airPct}%;background:#64748b">
            <span>风冷 ${d.split.airPct}%</span>
          </div>
        </div>
        <div class="enc-kpi-grid three-col" style="margin-top:16px">
          ${d.specs.map((s) => `
            <div class="enc-kpi">
              <div class="enc-kpi-k">${s.k}</div>
              <div class="enc-kpi-v">${s.v}</div>
              <div class="enc-kpi-s">${s.sub}</div>
            </div>`).join('')}
        </div>
        <div class="enc-notes">${d.notes.map((n) => `<div>${n}</div>`).join('')}</div>
      `;
      return;
    }

    if (activeTab === 'compare') {
      contentEl.innerHTML = `
        <p class="enc-intro">${d.intro}</p>
        <div class="enc-table-wrap">
          <table class="enc-table">
            <thead>
              <tr>${d.tableHeaders.map((th) => `<th>${th}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${d.tableRows.map((row) => `
                <tr>
                  <td class="col-key">${row[0]}</td>
                  <td class="col-muted">${row[1]}</td>
                  <td class="col-val">${row[2]}</td>
                  <td class="col-delta">${row[3]}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    if (activeTab === 'anatomy') {
      contentEl.innerHTML = `
        <p class="enc-intro">${d.intro}</p>
        <div class="enc-section-label">一、48U MGX 机柜逐层 U 位排布逻辑 (从顶到底)</div>
        <div class="enc-table-wrap">
          <table class="enc-table">
            <thead>
              <tr>${d.elevationHeaders.map((th) => `<th>${th}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${d.elevationRows.map((row) => `
                <tr>
                  <td class="col-val" style="color:#95e600;white-space:nowrap">${row[0]}</td>
                  <td class="col-key">${row[1]}</td>
                  <td class="col-muted">${row[2]}</td>
                  <td style="color:#cbd5e1">${row[3]}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="enc-section-label" style="margin-top:18px">二、核心工程数字的精确数学推导 (拒绝黑盒记忆)</div>
        <div class="enc-silicon-grid" style="margin-bottom:18px">
          ${d.mathProof.map((m) => `
            <div class="enc-card">
              <div class="enc-card-badge">FIRST-PRINCIPLES MATH</div>
              <h3>${m.title}</h3>
              <div style="font-family:var(--font-mono);font-size:11.5px;color:#38bdf8;background:rgba(14,165,233,0.1);border:1px solid rgba(56,189,248,0.3);border-radius:7px;padding:8px 10px;margin-bottom:9px;line-height:1.45">${m.formula}</div>
              <div style="font-size:12px;color:#cbd5e1;line-height:1.55">${m.detail}</div>
            </div>`).join('')}
        </div>

        <div class="enc-section-label">三、NVIDIA AI 工厂官方全栈软件生态</div>
        <div class="enc-kpi-grid" style="grid-template-columns:repeat(2,1fr)">
          ${d.softwareStack.map((sw) => `
            <div class="enc-card">
              <div class="enc-card-badge">${sw.role}</div>
              <h3>${sw.name}</h3>
              <div style="font-size:12px;color:#cbd5e1;line-height:1.55">${sw.desc}</div>
            </div>`).join('')}
        </div>
      `;
    }
  }

  function open(tabId) {
    if (tabId) activeTab = tabId;
    renderTabs();
    renderContent();
    modal.classList.remove('hidden');
  }

  function close() {
    modal.classList.add('hidden');
  }

  openBtns.forEach((btn) => btn.addEventListener('click', () => open(btn.dataset.openSpecs || 'compute')));
  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) close();
  });

  return { open, close };
}
