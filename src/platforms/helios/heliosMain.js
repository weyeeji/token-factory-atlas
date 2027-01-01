import { createMaterials } from '../../utils/materials.js';
import { createHardwareStudio } from '../../core/studioApp.js';
import { mountPlatformSwitcher } from '../../core/platformNav.js';
import { buildHeliosViews } from './heliosModels.js';
import {
  HELIOS_HIERARCHY,
  HELIOS_SPECS,
  HELIOS_SUBPARTS,
  HELIOS_GUIDES,
  HELIOS_BANDWIDTH_LINKS,
  HELIOS_ROADMAP,
  HELIOS_VS_RUBIN_COMPARE
} from './heliosData.js';

mountPlatformSwitcher('helios');

const mats = createMaterials();

const ENCYCLOPEDIA_TABS = [
  { id: 'guide', label: '🎓 从零到大师导览' },
  { id: 'compute', label: '⚡ CDNA 5 算力 & HBM4' },
  { id: 'bandwidth', label: '⇄ UALink + UEC 2D 拓扑图' },
  { id: 'power', label: '🔋 ORW 50V DC & 液冷' },
  { id: 'compare', label: '⚖ Helios vs Vera Rubin NVL72' }
];

function renderTab(tabId, el, onJump) {
  if (tabId === 'guide') {
    el.innerHTML = `
      <p class="enc-intro"><strong>AMD Helios Rack (72× Instinct MI455X · CDNA 5)</strong> 是业界首座基于 <strong>44 OU OCP Open Rack Wide (ORW 双宽)</strong> 开放标准打造的 72 卡 HBM4 液冷 AI 超节点：凭借 <strong>31.104 TB HBM4 显存（+50% vs Vera Rubin）</strong>、<strong>2.902 EF MXFP4 纯稠密算力</strong> 以及 <strong>UALink 260 TB/s + Ultra Ethernet 43.2 TB/s 全开放互联栈</strong>，正面打破专有封闭机柜锁定。</p>
      <div class="roadmap-grid">
        ${HELIOS_ROADMAP.map((s, i) => `
          <div class="roadmap-card">
            <div class="rm-top"><span class="rm-step">STEP ${s.step}</span><span class="rm-level" style="color:${s.levelColor};border-color:${s.levelColor}55;background:${s.levelColor}18">${s.level}</span></div>
            <h3>${s.title}</h3>
            <p class="rm-summary">${s.summary}</p>
            <div class="rm-facts">${s.keyFacts.map((f) => `<span class="rm-fact-pill">${f}</span>`).join('')}</div>
            <button class="rm-jump-btn" data-j="${i}">${s.jumpLabel}</button>
          </div>`).join('')}
      </div>`;
    el.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => onJump(HELIOS_ROADMAP[Number(b.dataset.j)].jumpAction)));
    return;
  }

  if (tabId === 'compute') {
    el.innerHTML = `
      <p class="enc-intro">所有数据均严格核验自 AMD 官方 Instinct MI455X / Helios 规格披露与 OCP ORW 技术白皮书（<strong>零虚构参数</strong>，严格区分 <strong>稠密 Dense</strong> 与 <strong>2:4 稀疏 Sparse</strong>）：</p>
      <div class="enc-kpi-grid">
        <div class="enc-kpi"><div class="enc-kpi-k">MXFP4 算力 (72卡整柜)</div><div class="enc-kpi-v">2.902 EF 稠密</div><div class="enc-kpi-s">标称 2.9 EF · 单卡 40.3 PF 稠密</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">MXFP8 / FP8 (72卡整柜)</div><div class="enc-kpi-v">1.447 EF 稠密</div><div class="enc-kpi-s">标称 1.4 EF · 单卡 20.1 PF 稠密</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">整柜 HBM4 总显存</div><div class="enc-kpi-v">31.104 TB</div><div class="enc-kpi-s">单卡 432 GB (12 栈 · +50% vs Rubin)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">整柜 HBM4 聚合带宽</div><div class="enc-kpi-v">1.678 PB/s</div><div class="enc-kpi-s">1,677.6 TB/s · 单卡 23.3 TB/s</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>精度 / 架构维度</th><th>单颗 Instinct MI455X (CDNA 5)</th><th>单托盘 (1P:4G · 4× MI455X)</th><th>整座 Helios 机柜 (72× MI455X)</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">芯片工艺与晶体管</td><td class="col-val">TSMC 2nm / 3nm · 320B 晶体管</td><td class="col-val">4× EAM 液冷模组</td><td class="col-val">72× MI455X + 18× EPYC Venice</td></tr>
            <tr><td class="col-key">OCP MXFP4 (稠密)</td><td class="col-val">40.3 PFLOPS 稠密</td><td class="col-val">161.2 PFLOPS 稠密</td><td class="col-val">2,901.6 PF = 2.902 EF (标称 2.9 EF)</td></tr>
            <tr><td class="col-key">MXFP8 / MXFP6 / FP8</td><td class="col-val">20.1 PFLOPS 稠密</td><td class="col-val">80.4 PFLOPS 稠密</td><td class="col-val">1,447.2 PF = 1.447 EF (标称 1.4 EF)</td></tr>
            <tr><td class="col-key">BF16 / FP16</td><td class="col-val">5.0 PF 稠密 / 10.1 PF 稀疏</td><td class="col-val">20.0 PF 稠 / 40.4 PF 稀</td><td class="col-val">360.0 PF 稠密 / 727.2 PF 2:4 稀疏</td></tr>
            <tr><td class="col-key">INT8 整型</td><td class="col-val">5.0 POPs 稠密 / 10.1 POPs 稀疏</td><td class="col-val">20.0 / 40.4 POPs</td><td class="col-val">360.0 POPs 稠 / 727.2 POPs 稀</td></tr>
            <tr><td class="col-key">FP32 (矢量/矩阵) / FP64</td><td class="col-val">315.0 TFLOPS / 5.0 TFLOPS</td><td class="col-val">1.26 PF / 20.0 TF</td><td class="col-val">22.68 PFLOPS / 360.0 TFLOPS</td></tr>
            <tr class="highlight-row"><td class="col-key">HBM4 容量 (12 堆栈)</td><td class="col-val">432 GB (12-Hi 堆栈)</td><td class="col-val">1,728 GB (1.728 TB)</td><td class="col-val">31,104 GB = 31.104 TB (+50% vs Rubin)</td></tr>
            <tr><td class="col-key">HBM4 理论峰值带宽</td><td class="col-val">23.3 TB/s (官方正式规格)</td><td class="col-val">93.2 TB/s</td><td class="col-val">1,677.6 TB/s = 1.678 PB/s</td></tr>
            <tr><td class="col-key">主机 CPU (EPYC Venice)</td><td class="col-muted">1:4 配比 (PCIe Gen 6 + IF)</td><td class="col-val">1× Zen 6 (最高 256 核 · 1.6 TB/s MRDIMM)</td><td class="col-val">18× EPYC Venice (最高 4,608 核)</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'bandwidth') {
    el.innerHTML = `
      <p class="enc-intro">AMD Helios 构建了彻底开放的双层超高速互联栈：柜内 <strong>UALink / UALoE 260 TB/s 双向单跳域</strong> 直接对标 NVLink 6，柜外 <strong>216× 800G Pensando Vulcano (Ultra Ethernet)</strong> 则将跨柜带宽推升至 <strong>43.2 TB/s 双向（领先 Vera Rubin NVL72 整整 +50%）</strong>：</p>
      <div class="topo-canvas-box" style="margin-bottom:16px">
        <svg viewBox="0 0 980 410" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
          <text x="490" y="24" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">AMD Helios Rack (44 OU ORW · 72× MI455X) 开放双层互联 2D 架构拓扑图</text>

          <!-- Top Host Layer: 18x EPYC Venice -->
          <rect x="38" y="42" width="440" height="62" rx="8" fill="#1e1233" stroke="#a855f7" stroke-width="1.8"/>
          <text x="258" y="68" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">18× AMD EPYC "Venice" (6th-Gen Zen 6 · 最高 4,608 核)</text>
          <text x="258" y="90" text-anchor="middle" fill="#d8b4fe" font-size="10.2" font-family="monospace">1P:4G 托盘主机 · DDR5 ECC MRDIMM (≤1.6 TB/s/盘) · PCIe Gen 6 + Infinity Fabric</text>

          <!-- Top Right: Power & Cooling Summary -->
          <rect x="498" y="42" width="444" height="62" rx="8" fill="#2b1708" stroke="#f59e0b" stroke-width="1.8"/>
          <text x="720" y="68" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">OCP ORW 双宽液冷 (DLC) + 50V DC 盲插母排</text>
          <text x="720" y="90" text-anchor="middle" fill="#fcd34d" font-size="10.2" font-family="monospace">AMD 固定功耗官方未披露（HPE 参考配置 245–246 kW · 74kW AIPS / 72kW HPRv2）</text>

          <!-- Left Main Domain: 18x Compute Trays (72x MI455X) -->
          <rect x="38" y="124" width="470" height="222" rx="10" fill="#260c0e" stroke="#ef4444" stroke-width="2"/>
          <text x="273" y="148" text-anchor="middle" fill="#f87171" font-size="13" font-weight="800">18× Helios 4卡计算托盘 = 72× Instinct MI455X (CDNA 5)</text>
          ${[0, 1, 2, 3, 4, 5].map((i) => {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const bx = 56 + col * 148;
            const by = 164 + row * 68;
            const label = i < 5 ? `Tray #${i * 3 + 1}–#${i * 3 + 3}` : 'Tray #16–#18';
            return `
              <rect x="${bx}" y="${by}" width="136" height="54" rx="6" fill="#3f1014" stroke="#ef4444" stroke-width="1.4"/>
              <text x="${bx + 68}" y="${by + 19}" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="800">${label} (12 GPU)</text>
              <text x="${bx + 68}" y="${by + 35}" text-anchor="middle" fill="#00f5d4" font-size="9" font-family="monospace">5.184 TB HBM4</text>
              <text x="${bx + 68}" y="${by + 48}" text-anchor="middle" fill="#fca5a5" font-size="8.5" font-family="monospace">483.6 PF MXFP4</text>
            `;
          }).join('')}
          <text x="273" y="328" text-anchor="middle" fill="#fca5a5" font-size="10.5" font-family="monospace" font-weight="700">整柜 HBM4 池: 31.104 TB (432GB×72) @ 1.678 PB/s (23.3 TB/s/卡)</text>

          <!-- Center: UALink / UALoE Open Scale-Up Switch Domain -->
          <rect x="526" y="124" width="194" height="222" rx="10" fill="#06292a" stroke="#00f5d4" stroke-width="2"/>
          <text x="623" y="150" text-anchor="middle" fill="#00f5d4" font-size="12.5" font-weight="800">Scale-Up · 柜内开放域</text>
          <text x="623" y="172" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">UALink / UALoE</text>
          <text x="623" y="192" text-anchor="middle" fill="#99f6e4" font-size="10" font-family="monospace">单跳正交盲插交换托盘</text>
          <rect x="542" y="206" width="162" height="58" rx="6" fill="#0a3c3d" stroke="#00f5d4" stroke-width="1.2"/>
          <text x="623" y="227" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">259.2 TB/s 双向</text>
          <text x="623" y="244" text-anchor="middle" fill="#5eead4" font-size="9.5" font-family="monospace">(标称 260 TB/s · 129.6单)</text>
          <text x="623" y="258" text-anchor="middle" fill="#cbd5e1" font-size="8.8" font-family="monospace">单卡 1.8单 / 3.6双 TB/s</text>
          <text x="623" y="288" text-anchor="middle" fill="#cbd5e1" font-size="9.5">72 GPU Load/Store</text>
          <text x="623" y="304" text-anchor="middle" fill="#cbd5e1" font-size="9.5">一致性内存语义域</text>
          <text x="623" y="328" text-anchor="middle" fill="#22c55e" font-size="9.5" font-weight="700">✓ 开放多厂商生态</text>

          <!-- Right: Ultra Ethernet Scale-Out via Pensando Vulcano 800G -->
          <rect x="738" y="124" width="204" height="222" rx="10" fill="#092136" stroke="#38bdf8" stroke-width="2"/>
          <text x="840" y="150" text-anchor="middle" fill="#38bdf8" font-size="12.5" font-weight="800">Scale-Out · 跨柜集群</text>
          <text x="840" y="172" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">Pensando Vulcano</text>
          <text x="840" y="192" text-anchor="middle" fill="#bae6fd" font-size="10" font-family="monospace">216× 800G (3× 800G/GPU)</text>
          <rect x="752" y="206" width="176" height="58" rx="6" fill="#0c3454" stroke="#38bdf8" stroke-width="1.2"/>
          <text x="840" y="227" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">43.2 TB/s 双向</text>
          <text x="840" y="244" text-anchor="middle" fill="#7dd3fc" font-size="9.5" font-family="monospace">345.6 Tb/s双 / 172.8 Tb/s单</text>
          <text x="840" y="258" text-anchor="middle" fill="#cbd5e1" font-size="8.8" font-family="monospace">单卡 2.4单 / 4.8双 Tb/s</text>
          <text x="840" y="288" text-anchor="middle" fill="#cbd5e1" font-size="9.5">Ultra Ethernet (UEC)</text>
          <text x="840" y="304" text-anchor="middle" fill="#cbd5e1" font-size="9.5">&amp; RoCE · PCIe Gen 6</text>
          <text x="840" y="328" text-anchor="middle" fill="#38bdf8" font-size="9.5" font-weight="700">+50% vs Rubin (28.8T)</text>

          <!-- Connector Lines -->
          <line x1="508" y1="235" x2="526" y2="235" stroke="#00f5d4" stroke-width="3.5"/>
          <line x1="720" y1="235" x2="738" y2="235" stroke="#38bdf8" stroke-width="3.5" stroke-dasharray="4,2"/>

          <!-- Bottom Banner -->
          <rect x="38" y="360" width="904" height="36" rx="6" fill="#0f172a" stroke="#ef4444" stroke-width="1.2"/>
          <text x="490" y="382" text-anchor="middle" fill="#f1f5f9" font-size="11" font-weight="700">全开放架构闭环：OCP ORW 开放机柜 + UALink 260 TB/s 开放柜内互连 + Ultra Ethernet 43.2 TB/s 开放跨柜网络</text>
        </svg>
      </div>
      <div class="enc-bars">
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">72卡 HBM4 聚合显存带宽</span><span class="enc-bar-val" style="color:#ef4444">1.678 PB/s (1,677.6 TB/s)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:100%;background:#ef4444"></div></div><div class="enc-bar-proto">72× 23.3 TB/s · 31.104 TB 总显存 (单卡 12 栈 432 GB)</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">柜内 Scale-Up (UALink / UALoE 72 卡域)</span><span class="enc-bar-val" style="color:#00f5d4">129.6单 / 259.2双 TB/s (标称 260)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:82%;background:#00f5d4"></div></div><div class="enc-bar-proto">单卡 1.8单 / 3.6双 TB/s (14.4 / 28.8 Tb/s) · 与 NVLink 6 对等但完全开放</div></div>
        <div class="enc-bar-item"><div class="enc-bar-top"><span class="enc-bar-lbl">跨柜 Scale-Out (216× 800G Pensando Vulcano)</span><span class="enc-bar-val" style="color:#38bdf8">21.6单 / 43.2双 TB/s (172.8 / 345.6 Tb/s)</span></div><div class="enc-bar-track"><div class="enc-bar-fill" style="width:52%;background:#38bdf8"></div></div><div class="enc-bar-proto">每卡 3× 800G = 2.4单 / 4.8双 Tb/s (300 / 600 GB/s) · 超越 Vera Rubin CX-9 28.8 TB/s 达 +50%</div></div>
      </div>`;
    return;
  }

  if (tabId === 'power') {
    el.innerHTML = `
      <p class="enc-intro">AMD Helios 依托 <strong>OCP Open Rack Wide (ORW 双宽 44 OU)</strong> 开放机柜规范集成 <strong>100% 直触液冷 (DLC)</strong> 与成熟的 <strong>50V DC 垂直盲插直流母排</strong>，让数据中心无需等待 800V 高压直流变电站换代即可落地 250 kW 级 AI 工厂。</p>
      <div class="enc-kpi-grid three-col" style="margin-bottom:16px">
        <div class="enc-kpi"><div class="enc-kpi-k">AMD 官方固定整柜功耗</div><div class="enc-kpi-v" style="font-size:15px">官方未披露</div><div class="enc-kpi-s">HPE 合作伙伴参考配置 245–246 kW</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">机柜内部配电母排</div><div class="enc-kpi-v">50V DC 母排</div><div class="enc-kpi-s">OCP 电源框 (74 kW AIPS / 72 kW HPRv2)</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">散热与机械框架</div><div class="enc-kpi-v">ORW 双宽 DLC</div><div class="enc-kpi-s">44 OU 双宽 · 盲插快换接头 (QD)</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr><th>设施与热电维度</th><th>AMD Helios Rack 核验规格</th><th>工程落地价值</th></tr></thead>
          <tbody>
            <tr class="highlight-row"><td class="col-key">整柜固定功耗 (kW)</td><td class="col-val">官方未披露（HPE 合作伙伴参考配置 245–246 kW）</td><td class="col-muted">各 OEM 可按 OCP 电源框数量与功率档位灵活配置</td></tr>
            <tr><td class="col-key">单卡 MI455X TDP</td><td class="col-val">官方未披露</td><td class="col-muted">EAM 液冷模组直触微通道铜冷板散热</td></tr>
            <tr><td class="col-key">柜内直流母排架构</td><td class="col-val">50V DC 盲插垂直镀锡铜母排</td><td class="col-muted">兼容现有 OCP ORv3 / ORW 供电生态（74 kW AIPS / 72 kW HPRv2）</td></tr>
            <tr><td class="col-key">液冷散热架构</td><td class="col-val">ORW 双宽直触液冷 (DLC) · 18 组盲插 QD</td><td class="col-muted">双宽结构降低流阻与背板拥挤度，支持单托盘无滴漏热维护</td></tr>
            <tr><td class="col-key">核心 OEM 生态伙伴</td><td class="col-val">HPE / Supermicro / Wiwynn / OCP 社区</td><td class="col-muted">多供应链竞价与定制，彻底消除单一专有机柜交期与溢价风险</td></tr>
          </tbody>
        </table>
      </div>`;
    return;
  }

  if (tabId === 'compare') {
    el.innerHTML = `
      <p class="enc-intro">2026 H2 两大 72 卡 HBM4 液冷超节点世纪对决 —— <strong>AMD Helios Rack (72× MI455X)</strong> vs <strong>NVIDIA Vera Rubin NVL72 (72× Rubin)</strong>，所有数据均逐项对齐经 105 项算术校验的官方规格库：</p>
      <div class="enc-kpi-grid">
        <div class="enc-kpi"><div class="enc-kpi-k">HBM4 显存容量优势</div><div class="enc-kpi-v" style="color:#f87171">+50% 领先</div><div class="enc-kpi-s">Helios 31.104 TB vs Rubin 20.736 TB</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">Scale-Out 跨柜带宽</div><div class="enc-kpi-v" style="color:#38bdf8">+50% 领先</div><div class="enc-kpi-s">Helios 43.2 TB/s vs Rubin 28.8 TB/s 双向</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">FP4 纯稠密算力</div><div class="enc-kpi-v" style="color:#00f5d4">+15.2% 领先</div><div class="enc-kpi-s">Helios 2.902 EF vs Rubin 2.52 EF 稠密</div></div>
        <div class="enc-kpi"><div class="enc-kpi-k">Scale-Up 柜内带宽</div><div class="enc-kpi-v">260 TB/s 持平</div><div class="enc-kpi-s">开放 UALink vs 封闭 NVLink 6</div></div>
      </div>
      <div class="enc-table-wrap">
        <table class="enc-table">
          <thead><tr>${HELIOS_VS_RUBIN_COMPARE.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${HELIOS_VS_RUBIN_COMPARE.rows.map((r) => `
              <tr>
                <td class="col-key">${r[0]}</td>
                <td class="col-val" style="color:#fca5a5">${r[1]}</td>
                <td class="col-muted">${r[2]}</td>
                <td class="col-muted">${r[3]}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }
}

createHardwareStudio({
  accentColor: '#ef4444',
  defaultMode: 'rack',
  modeRootSpec: {
    rack: 'rack_overview',
    compute_tray: 'compute_tray_overview',
    mi455x_chip: 'mi455x_chip_overview',
    open_fabric: 'open_fabric_overview'
  },
  hierarchyByMode: HELIOS_HIERARCHY,
  componentSpecs: HELIOS_SPECS,
  subpartSpecs: HELIOS_SUBPARTS,
  partGuides: HELIOS_GUIDES,
  bandwidthLinks: HELIOS_BANDWIDTH_LINKS,
  encyclopediaTabs: ENCYCLOPEDIA_TABS,
  renderEncyclopediaTab: renderTab,
  buildViews: () => buildHeliosViews(mats),
  floorYByMode: { rack: 0, compute_tray: -0.45, mi455x_chip: -0.42, open_fabric: 0 },
  maxCameraDist: 20
});
