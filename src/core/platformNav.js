// Unified 10-Platform Hardware Museum Switcher & Cross-Comparison Datasets
// Covers:
//   - Token Factory Home (../index.html), Model Atlas (../models/index.html), Co-Design Simulator (../simulator/index.html)
//   - Hardware Museum Portal (./index.html)
//   - 5 New 2026–2027 Flagships: Vera Rubin NVL72, AMD Helios MI455X, Google TPU v7 Ironwood, Huawei Atlas 950 SuperPoD, Cerebras CS-3 / WSE-3
//   - 5 Core Platforms: GB300 NVL72, DGX B200, RTX PRO 6000D, CloudMatrix 384, Ascend 950DT (Atlas 650E)

export const PLATFORMS = [
  { id: 'factory', label: '⚡ Token 工厂首页', short: '个人主页 & 全栈展厅', href: '../index.html', accent: '#38bdf8' },
  { id: 'datacenter', label: '🏢 虚拟机房与异构集群', short: '8 场景 · 四网 · Rail/Clos · 2N · BMC · DCIM', href: '../datacenter/index.html', accent: '#00f5d4' },
  { id: 'datapaths', label: '🔌 服务器数据路径与环境变量', short: 'NCCL/CUDA/UCX/GDS/HCCL/CANN 实时改道', href: '../software/server-datapaths.html', accent: '#00f5d4' },
  { id: 'software', label: '⚙️ 软件全栈 3D 殿堂', short: 'CUDA/CANN → Dynamo/Mooncake/LMCache → 运营', href: '../software/index.html', accent: '#38bdf8' },
  { id: 'home', label: '🏛️ 硬件博物馆总览', short: '10 大平台全景对比', href: './index.html', accent: '#76b900' },
  { id: 'models', label: '🧠 模型 3D 图谱', short: 'GLM / Kimi / DS / Nemotron / Qwen', href: '../models/index.html', accent: '#818cf8' },
  { id: 'infra', label: '📚 AI Infra 3D 全栈', short: '6 大交互实验室 · 24 项核心技术', href: '../infra/index.html', accent: '#10b981' },
  { id: 'simulator', label: '⚖ 协同部署模拟器', short: 'Model × Hardware Roofline', href: '../simulator/index.html', accent: '#f59e0b' },
  // 2026–2027 Flagships
  { id: 'rubin', label: 'NVIDIA Vera Rubin NVL72', short: 'NEW · HBM4 · NVLink 6 · 800V', href: './vera-rubin-nvl72.html', accent: '#76b900' },
  { id: 'helios', label: 'AMD Helios (MI455X)', short: 'NEW · 31TB HBM4 · UALink', href: './amd-helios-mi455x.html', accent: '#ef4444' },
  { id: 'ironwood', label: 'Google TPU v7 Ironwood', short: 'NEW · 3D Torus · 9,216卡 OCS', href: './tpu-v7-ironwood.html', accent: '#4285f4' },
  { id: 'atlas950', label: '华为 Atlas 950 SuperPoD', short: 'NEW · 8,192卡 · 16PB/s UB2', href: './atlas-950-superpod.html', accent: '#e11d48' },
  { id: 'cerebras', label: 'Cerebras CS-3 / WSE-3', short: 'NEW · 44GB SRAM · 21 PB/s', href: './cerebras-wse3.html', accent: '#f59e0b' },
  // Core 5 Platforms
  { id: 'gb300', label: 'NVIDIA GB300 NVL72', short: '48U 72卡液冷超节点', href: './gb300.html', accent: '#76b900' },
  { id: 'b200', label: 'NVIDIA DGX B200', short: '10U 8卡风冷旗舰', href: './dgx-b200.html', accent: '#95e600' },
  { id: 'rtx6000d', label: 'NVIDIA RTX PRO 6000D', short: '单卡 SM + GLM-5.4 部署', href: './rtx-pro-6000d.html', accent: '#00f5d4' },
  { id: 'cm384', label: '华为 CloudMatrix 384', short: '16柜 384卡全光超节点', href: './cloudmatrix-384.html', accent: '#fb7185' },
  { id: 'a950dt', label: '华为 昇腾 950DT (8卡)', short: '14U VCE 纯风冷 Atlas 650E', href: './ascend-950dt.html', accent: '#f97316' }
];

export function mountPlatformSwitcher(activeId) {
  const brandEl = document.querySelector('.brand-block');
  if (!brandEl) return;

  const wrap = document.createElement('div');
  wrap.className = 'plat-switcher';

  const cur = PLATFORMS.find((p) => p.id === activeId) || PLATFORMS[1];
  wrap.innerHTML = `
    <a class="plat-home-pill" href="../index.html" title="返回 Token 工厂个人旗舰首页">⚡ 首页</a>
    <a class="plat-home-pill" href="./index.html" title="返回 10 大 AI 硬件 3D 博物馆总览">🏛️ 10硬件</a>
    <div class="plat-dropdown">
      <button class="plat-drop-btn" type="button" title="切换 10 大 AI 硬件平台与模型图谱">
        <span class="plat-dot" style="background:${cur.accent}"></span>
        <span>切换平台</span>
        <span class="plat-caret">▾</span>
      </button>
      <div class="plat-menu" style="max-height:76vh;overflow-y:auto;">
        ${PLATFORMS.map((p) => `
          <a class="plat-menu-item${p.id === activeId ? ' active' : ''}" href="${p.href}">
            <span class="plat-dot" style="background:${p.accent}"></span>
            <div>
              <div class="pm-name">${p.label}</div>
              <div class="pm-sub">${p.short}</div>
            </div>
          </a>`).join('')}
      </div>
    </div>
  `;
  brandEl.parentElement.insertBefore(wrap, brandEl);
}

// Backward-compatible 4-System Cross Comparison Table (used inside legacy studio modals)
export const FOUR_SYSTEM_COMPARE = {
  headers: ['对比维度', 'NVIDIA GB300 NVL72', 'NVIDIA DGX B200', '华为 CloudMatrix 384', '华为 昇腾 950DT (Atlas 650E)'],
  rows: [
    ['产品定位', '48U 机柜级液冷超节点', '10U 标准 8 卡风冷机皇', '16 柜全光 384 卡超节点', '14U 通用机房 8 卡风冷主力'],
    ['物理形态', '1× 48U 机柜 (2495×600×1068mm)', '10U 机架 (444×482×897mm · 142kg)', '12 计算柜 + 4 总线柜 (47U)', '14U 抽屉式风冷机箱'],
    ['AI 加速器配置', '72× Blackwell Ultra B300', '8× Blackwell B200 (SXM6)', '384× 昇腾 910C (双芯)', '8× 昇腾 950DT (达芬奇 v3)'],
    ['主机 CPU 配置', '36× Grace (2,592 Arm 核)', '2× Intel Xeon 8570 (112 核)', '192× 鲲鹏 920', '2× 鲲鹏 950 (最高 192 核)'],
    ['FP4 / MXFP4 算力', '1.08 稠 / 1.44 稀 EF', '72 稠 / 144 稀 PF', '不原生主打 FP4 (主攻 BF16/INT8)', '12.4–14.3 PF (芯片标称 16 PF)'],
    ['FP8 / HiF8 算力', '360 稠 / 720 稀 PF', '36 稠 / 72 稀 PF', '— (以 BF16/FP16 为主)', '6.43–7.35 PF (芯片标称 8 PF)'],
    ['BF16 / FP16 稠密', '180 PFLOPS (稀疏 360)', '18 PFLOPS (稀疏 36)', '~300–307.2 PFLOPS 稠密', '3.40–3.88 PFLOPS 稠密'],
    ['单卡显存容量', '288 GB HBM3e', '180 GB HBM3e', '128 GB HBM', '96GB (实机) / 144GB HiZQ 2.0'],
    ['整系统总显存', '20.7 TB HBM3e (+17.3TB CPU)', '1,440 GB (1.44 TB) HBM3e', '49.2 TB HBM (全局池化)', '768 GB (96GB版) / 1.15 TB'],
    ['单卡显存带宽', '8.0 TB/s (整柜 576 TB/s)', '8.0 TB/s (整机 64 TB/s)', '3.2 TB/s (整套 ~1.2 PB/s)', '4.0 TB/s (整机 32 TB/s)'],
    ['Scale-Up 互联协议', 'NVLink 5 无源铜缆背板', 'NVLink 5 底板 (2× NVSwitch)', '全光 UnifiedBus (灵衢 UB)', 'UnifiedBus 2.0 (灵衢 2.0)'],
    ['单卡 Scale-Up 带宽', '900单 / 1,800双 GB/s', '900单 / 1,800双 GB/s', '392单 / 784双 GB/s (D2D)', '840单 / 1,680双 GB/s (芯片上限2TB/s)'],
    ['单域总互联带宽', '65单 / 130双 TB/s (72卡)', '7.2单 / 14.4双 TB/s (8卡)', '全光 384 卡统一内存语义域', '13.4 TB/s (支持双机 16 卡无交换)'],
    ['跨机网络 Scale-Out', '72× CX-8 (800G/卡) + 18× BF3', '8× CX-7 (400G/卡) + 2× BF3', '6,912× 400G LPO 硅光模块', '8× 400G UBoE / RoCE'],
    ['整系统最大功耗', '132–142 kW (峰值 155 kW)', '~14.3 kW (6× 3.3kW 5+1)', '~559 kW (380V 三相供电)', '14.5–15.6 kW (6× 3.0kW 5+1)'],
    ['散热架构', '90% 直触液冷 + 10% 风冷', '全风冷 (5× 双转子热插拔风扇)', '12 计算柜液冷 + 4 总线柜风冷', '14U VCE 相变纯风冷 (免液冷改造)'],
    ['典型适用场景', '万亿大模型推理/训练 AI 工厂', '企业级标准机房旗舰训推节点', '超大规模国产全栈千亿/万亿集群', '政企/金融标准风冷机房大模型训推']
  ]
};

// 100% Python-Audited 10-System Master Cross-Comparison Table (2025–2027)
export const TEN_SYSTEM_COMPARE = {
  cols: [
    { id: 'rubin', name: 'Vera Rubin NVL72', href: './vera-rubin-nvl72.html', color: '#76b900', tag: 'NEW' },
    { id: 'helios', name: 'AMD Helios (MI455X)', href: './amd-helios-mi455x.html', color: '#ef4444', tag: 'NEW' },
    { id: 'ironwood', name: 'TPU v7 Ironwood', href: './tpu-v7-ironwood.html', color: '#4285f4', tag: 'NEW' },
    { id: 'atlas950', name: 'Atlas 950 SuperPoD', href: './atlas-950-superpod.html', color: '#e11d48', tag: 'NEW' },
    { id: 'cerebras', name: 'Cerebras CS-3', href: './cerebras-wse3.html', color: '#f59e0b', tag: 'NEW' },
    { id: 'gb300', name: 'GB300 NVL72', href: './gb300.html', color: '#76b900', tag: '' },
    { id: 'b200', name: 'DGX B200', href: './dgx-b200.html', color: '#95e600', tag: '' },
    { id: 'cm384', name: 'CloudMatrix 384', href: './cloudmatrix-384.html', color: '#fb7185', tag: '' },
    { id: 'a950dt', name: '昇腾 950DT (8卡)', href: './ascend-950dt.html', color: '#f97316', tag: '' },
    { id: 'rtx6000d', name: 'RTX PRO 6000D', href: './rtx-pro-6000d.html', color: '#00f5d4', tag: '' }
  ],
  rows: [
    { cat: 'infra', k: '产品定位', v: ['2026H2–27 72卡液冷机柜', '开放标准 72卡宽机柜', '推理时代 3D Torus Pod', '8,192卡全光液冷超节点', '晶圆级片上 SRAM 引擎', '48U 72卡液冷超节点', '10U 8卡风冷机皇', '16柜 384卡全光超节点', '14U 8卡风冷主力', 'PCIe 单卡 / 无NVLink 8卡'] },
    { cat: 'compute', k: 'AI 加速器', v: ['72× Rubin (双芯 3nm)', '72× MI455X (CDNA5)', '64/柜 · 9,216/Pod', '8,192× 昇腾 950DT', '1× WSE-3 (46,225 mm²)', '72× B300', '8× B200 SXM6', '384× 昇腾 910C', '8× 昇腾 950DT', '1× GB202 (156 SM)'] },
    { cat: 'compute', k: 'FP4 / MXFP4', v: ['2.52稠 / 3.60稀 EF', '2.902 EF 稠密', '无原生 FP4', '16 EF(bin) / 16.384稠', '不主打 FP4', '1.08稠 / 1.44稀 EF', '72稠 / 144稀 PF', '不主打 FP4', '12.4–14.3 PF (标16)', '单卡 ~1.55 PF 稠密'] },
    { cat: 'compute', k: 'FP8 / HiF8', v: ['1.26 EF 稠密 (17.5/卡)', '1.447 EF 稠密 (20.1/卡)', '295.3 PF/柜 · 42.52 EF/Pod', '8 EF(bin) / 8.192稠', 'FP16/BF16 主导', '360稠 / 720稀 PF', '36稠 / 72稀 PF', 'BF16/INT8 主导', '6.43–7.35 PF (标8)', '单卡 ~0.78 PF 稠密'] },
    { cat: 'compute', k: 'BF16 / FP16', v: ['288 PF 稠密 (4.0/卡)', '360稠 / 727.2稀 PF', '147.6 PF/柜 · 21.26 EF/Pod', '~4.096 EF 稠密', '125 PF 稀疏 (稠未披露)', '180稠 / 360稀 PF', '18稠 / 36稀 PF', '~300–307.2 PF 稠密', '3.40–3.88 PF 稠密', '单卡 ~0.39 PF 稠密'] },
    { cat: 'interconnect', k: '单芯显存', v: ['288 GB HBM4', '432 GB HBM4 (12堆)', '192 GiB HBM3e', '144 GB HiZQ 2.0', '44 GB 片上 SRAM', '288 GB HBM3e', '180 GB HBM3e', '128 GB HBM', '96GB实机 / 144GB满血', '84 GB GDDR7 ECC'] },
    { cat: 'interconnect', k: '整系统显存', v: ['20.736 TB (+54TB CPU)', '31.104 TB HBM4', '12 TiB/柜 · 1,728 TiB/Pod', '1,152 TiB (标1,152 TB)', '44 GB SRAM (+1.2PB MemX)', '20.7 TB (+17.3TB CPU)', '1.44 TB HBM3e', '49.2 TB HBM', '768 GB / 1.15 TB', '84 GB (8卡 672 GB)'] },
    { cat: 'interconnect', k: '单芯带宽', v: ['22.0 TB/s (整柜1.584PB/s)', '23.3 TB/s (整柜1.678PB/s)', '7.38 TB/s (Pod 68.0PB/s)', '4.0 TB/s (整套32.77PB/s)', '21 PB/s 片上 SRAM!', '8.0 TB/s (整柜576TB/s)', '8.0 TB/s (整机64TB/s)', '3.2 TB/s (~1.2PB/s)', '4.0 TB/s (整机32TB/s)', '1.57 TB/s (448-bit)'] },
    { cat: 'interconnect', k: 'Scale-Up 协议', v: ['NVLink 6 铜背板', 'UALink / UALoE (开放)', 'ICI 3D Torus + OCS', 'UB 2.0 / UB-Mesh (2.1µs)', '片上 2D Mesh 硅互联', 'NVLink 5 铜背板', 'NVLink 5 (2×Switch)', '全光 UnifiedBus', 'UB 2.0 Full-Mesh', '无 NVLink (PCIe5 Sw)'] },
    { cat: 'interconnect', k: 'Scale-Up 双向', v: ['3.6 TB/s/卡 · 259.2 TB/s', '3.6 TB/s/卡 · 259.2 TB/s', '1.2 TB/s/卡 · 11.06 PB/s', '2.0 TB/s硅 · 16 PB/s', '214 Pb/s = 26.75 PB/s', '1.8 TB/s/卡 · 130 TB/s', '1.8 TB/s/卡 · 14.4 TB/s', '784 GB/s/卡 (384卡域)', '1.68 TB/s/卡 · 13.4 TB/s', 'PCIe5 128 GB/s 双向'] },
    { cat: 'interconnect', k: 'Scale-Out 网络', v: ['144×CX-9 · 28.8 TB/s双', '216×800G · 43.2 TB/s双', 'DCN 100Gb/s单/卡', '400G UBoE · 409.6 TB/s单', '1.2 Tb/s单 · 最多2,048台', '72×CX-8 (800G/卡)', '8×CX-7 (400G/卡)', '6,912× 400G LPO', '8× 400G UBoE/RoCE', '400G RDMA (GDR)'] },
    { cat: 'infra', k: '功耗与散热', v: ['100%液冷 · 800V DC (kW未披露)', 'ORW液冷 · 50V DC (HPE 246kW)', '100%液冷 · Pod 近10 MW', '液冷~100kW/柜 (总MW未披露)', '15U 闭环液冷 · 23 kW', '90%液冷 · 132–142 kW', '10U 纯风冷 · ~14.3 kW', '12液+4风 · ~559 kW', '14U VCE风冷 · 15.6 kW', 'PCIe 风冷 · 400W/卡'] }
  ]
};
