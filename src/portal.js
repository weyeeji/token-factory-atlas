import { TEN_SYSTEM_COMPARE } from './core/platformNav.js';

const PLATFORM_CARDS = [
  {
    id: 'rubin',
    href: './vera-rubin-nvl72.html',
    accent: '#76b900',
    vendor: 'NVIDIA',
    tags: ['new2026', 'nvidia', 'superpod'],
    badgeLeft: 'NEW 2026–2027 · NVIDIA RUBIN',
    badgeRight: 'HBM4 · NVLink 6 · 800V DC',
    title: 'NVIDIA Vera Rubin NVL72',
    subtitle: '72× Rubin 双芯 GPU (3nm) + 36× Vera CPU (3,168核) · NVLink 6 260 TB/s 双向',
    kpis: [
      { k: 'NVFP4 算力 (72卡)', v: '2.52 稠 / 3.60 稀 EF' },
      { k: '整柜 HBM4 显存', v: '20.736 TB (1.584 PB/s)' },
      { k: 'NVLink 6 Scale-Up', v: '129.6单 / 259.2双 TB/s' },
      { k: 'Scale-Out & 供电', v: '144×CX-9 · 800V DC 全液冷' }
    ],
    oneLiner: '2026H2–2027 全球绝对算力标杆：HBM4 带宽跃至 22 TB/s/卡（2.75× B300），NVLink 6 双向翻倍至 3.6 TB/s/卡，携手 54 TB LPDDR5X 与 800V DC 定义下一代吉瓦级 AI 工厂。',
    views: ['48U 液冷机柜', 'Vera Rubin 计算托盘', 'Rubin 双芯 + HBM4 封装', '800V DC 双柜工厂'],
    cta: '进入 Vera Rubin NVL72 3D 实验室 →',
    svg: `
      <svg viewBox="0 0 420 150" xmlns="http://www.w3.org/2000/svg">
        <rect x="26" y="14" width="122" height="122" rx="8" fill="#0c1e14" stroke="#76b900" stroke-width="2"/>
        <rect x="36" y="23" width="102" height="12" rx="2" fill="#38bdf8" opacity="0.85"/>
        <text x="87" y="32" text-anchor="middle" fill="#041018" font-size="8" font-family="monospace" font-weight="800">800V DC + 100% DLC</text>
        ${[0,1,2,3].map(i=>`<rect x="36" y="${41+i*10}" width="102" height="7" rx="1.5" fill="#182b20" stroke="#76b900" stroke-width="0.9"/>`).join('')}
        <rect x="36" y="83" width="102" height="14" rx="2" fill="#1d2f0c" stroke="#95e600" stroke-width="1.2"/>
        <text x="87" y="93" text-anchor="middle" fill="#bbf7d0" font-size="8" font-family="monospace" font-weight="800">9× NVLINK 6 (260 TB/s)</text>
        ${[0,1,2].map(i=>`<rect x="36" y="${102+i*10}" width="102" height="7" rx="1.5" fill="#182b20" stroke="#76b900" stroke-width="0.9"/>`).join('')}
        <text x="166" y="36" fill="#95e600" font-size="11" font-family="monospace" font-weight="800">72× Rubin 双芯 + 36× Vera</text>
        <text x="166" y="55" fill="#cbd5e1" font-size="9.5" font-family="monospace">NVFP4: 2.52 稠 / 3.60 稀 EF</text>
        <text x="166" y="73" fill="#38bdf8" font-size="9.5" font-family="monospace">20.736 TB HBM4 @ 1.584 PB/s</text>
        <text x="166" y="91" fill="#00f5d4" font-size="9.5" font-family="monospace">NVLink 6: 3.6 TB/s 双/卡 (259.2)</text>
        <text x="166" y="109" fill="#fbbf24" font-size="9.5" font-family="monospace">144× CX-9 (28.8 TB/s 双) + 18 BF-4</text>
      </svg>`
  },
  {
    id: 'helios',
    href: './amd-helios-mi455x.html',
    accent: '#ef4444',
    vendor: 'AMD',
    tags: ['new2026', 'non-nv', 'superpod'],
    badgeLeft: 'NEW 2026–2027 · AMD HELIOS',
    badgeRight: '31.1 TB HBM4 · 开放 UALink',
    title: 'AMD Helios (72× MI455X)',
    subtitle: '72× Instinct MI455X (CDNA 5, 2nm/3nm) + 18× EPYC Venice · 44 OU 宽机柜',
    kpis: [
      { k: 'MXFP4 稠密算力', v: '2.902 EF (40.3 PF/卡)' },
      { k: '整柜 HBM4 显存', v: '31.104 TB (+50% vs Rubin)' },
      { k: '开放 UALink 双向', v: '129.6单 / 259.2双 TB/s' },
      { k: 'Scale-Out 网络', v: '216× 800G (43.2 TB/s 双)' }
    ],
    oneLiner: '开放标准对决封闭生态的最强正面回应：每卡 12 堆 432 GB HBM4（整柜 31.1 TB、1.678 PB/s），叠加 2.902 EF 稠密 MXFP4 与 UALink + Ultra Ethernet 开放互联。',
    views: ['44 OU 宽机柜', '1P:4G 计算托盘', 'MI455X 12堆 HBM4', 'UALink vs NVLink 3D 对比'],
    cta: '进入 AMD Helios 3D 实验室 →',
    svg: `
      <svg viewBox="0 0 420 150" xmlns="http://www.w3.org/2000/svg">
        <rect x="22" y="16" width="134" height="118" rx="8" fill="#1e0d12" stroke="#ef4444" stroke-width="2"/>
        <rect x="32" y="25" width="114" height="12" rx="2" fill="#ef4444" opacity="0.9"/>
        <text x="89" y="34" text-anchor="middle" fill="#fff" font-size="8" font-family="monospace" font-weight="800">44 OU OCP ORW WIDE</text>
        ${[0,1,2,3].map(i=>`<rect x="32" y="${43+i*10}" width="114" height="7" rx="1.5" fill="#2b141a" stroke="#f87171" stroke-width="0.9"/>`).join('')}
        <rect x="32" y="85" width="114" height="14" rx="2" fill="#0d262f" stroke="#38bdf8" stroke-width="1.2"/>
        <text x="89" y="95" text-anchor="middle" fill="#7dd3fc" font-size="8" font-family="monospace" font-weight="800">UALINK / UALoE 260TB/s</text>
        ${[0,1].map(i=>`<rect x="32" y="${104+i*10}" width="114" height="7" rx="1.5" fill="#2b141a" stroke="#f87171" stroke-width="0.9"/>`).join('')}
        <text x="172" y="36" fill="#f87171" font-size="11" font-family="monospace" font-weight="800">72× MI455X + 18× Venice</text>
        <text x="172" y="55" fill="#cbd5e1" font-size="9.5" font-family="monospace">MXFP4: 2.902 EF 稠密 (20.1/卡 FP8)</text>
        <text x="172" y="73" fill="#fca5a5" font-size="9.5" font-family="monospace">432GB×72 = 31.104 TB @ 1.678 PB/s</text>
        <text x="172" y="91" fill="#38bdf8" font-size="9.5" font-family="monospace">开放 UALink: 3.6 TB/s 双/卡</text>
        <text x="172" y="109" fill="#fbbf24" font-size="9.5" font-family="monospace">3×800G Vulcano/卡 (43.2 TB/s 双)</text>
      </svg>`
  },
  {
    id: 'ironwood',
    href: './tpu-v7-ironwood.html',
    accent: '#4285f4',
    vendor: 'GOOGLE',
    tags: ['new2026', 'non-nv', 'superpod'],
    badgeLeft: 'NEW 2026–2027 · GOOGLE TPU v7',
    badgeRight: '3D Torus · 9,216卡 OCS Pod',
    title: 'Google TPU v7 Ironwood',
    subtitle: '双 Chiplet (2 TensorCore + 4 SparseCore) · 64卡 4×4×4 立方柜 → 9,216卡全光 Pod',
    kpis: [
      { k: 'FP8 稠密算力', v: '4.61 PF/芯 · 42.52 EF/Pod' },
      { k: 'HBM3e 显存池', v: '192 GiB/芯 · 1,728 TiB/Pod' },
      { k: 'ICI 3D Torus 双向', v: '1.2 TB/s/芯 · 11.06 PB/s' },
      { k: 'Pod 规模与功耗', v: '144 柜 9,216 芯 · 近 10 MW' }
    ],
    oneLiner: '专为「推理时代」重造的 ASIC 巨兽：内置 4 颗 SparseCore 专攻 MoE 与 Embedding，依靠 4×4×4 3D Torus 与 MEMS 光路交换机（OCS）将 9,216 颗芯片动态织成一张 42.5 EF 算力网。',
    views: ['4×4×4 3D Torus 立方柜', '9,216卡 OCS 全光 Pod', '4芯液冷板卡', '双 Chiplet + SparseCore'],
    cta: '进入 TPU v7 Ironwood 3D 实验室 →',
    svg: `
      <svg viewBox="0 0 420 150" xmlns="http://www.w3.org/2000/svg">
        <rect x="28" y="20" width="124" height="110" rx="8" fill="#091830" stroke="#4285f4" stroke-width="2"/>
        ${[0,1,2,3].map(r=>[0,1,2,3].map(c=>`<circle cx="${48+c*28}" cy="${38+r*24}" r="6" fill="#06b6d4" stroke="#93c5fd" stroke-width="1.2"/>`).join('')).join('')}
        <path d="M 48 38 L 132 38 M 48 62 L 132 62 M 48 86 L 132 86 M 48 110 L 132 110" stroke="#4285f4" stroke-width="1" opacity="0.65"/>
        <text x="170" y="36" fill="#60a5fa" font-size="11" font-family="monospace" font-weight="800">4×4×4 3D Torus + OCS 光开关</text>
        <text x="170" y="55" fill="#cbd5e1" font-size="9.5" font-family="monospace">FP8: 4,614 TF/芯 · 42.523 EF/Pod</text>
        <text x="170" y="73" fill="#06b6d4" font-size="9.5" font-family="monospace">192 GiB HBM3e @ 7.38 TB/s/芯</text>
        <text x="170" y="91" fill="#a5f3fc" font-size="9.5" font-family="monospace">ICI: 600单 / 1,200双 GB/s (6轴)</text>
        <text x="170" y="109" fill="#fbbf24" font-size="9.5" font-family="monospace">Pod: 1,728 TiB (标1.77PB) · 近10MW</text>
      </svg>`
  },
  {
    id: 'atlas950',
    href: './atlas-950-superpod.html',
    accent: '#e11d48',
    vendor: 'HUAWEI',
    tags: ['new2026', 'huawei', 'superpod'],
    badgeLeft: 'NEW 2026–2027 · HUAWEI ATLAS 950',
    badgeRight: '160柜 8,192卡 · UB 2.0 超节点',
    title: '华为 Atlas 950 SuperPoD',
    subtitle: '8,192× 昇腾 950DT · 128 液冷计算柜 + 32 通信柜 (~1,000 m²) · 2.1 µs 内存语义',
    kpis: [
      { k: 'FP4 / FP8 稠密', v: '16 EF / 8 EF (bin 标称)' },
      { k: '整套 HiZQ 2.0 池', v: '1,152 TiB (32.77 PB/s)' },
      { k: 'UB 2.0 Scale-Up', v: '16 PB/s 双向 (2.1 µs)' },
      { k: '相比 CM384 跃迁', v: '卡数 21.3× · 显存 23.4×' }
    ],
    oneLiner: '国产全光超节点的跨代巨跃：从 CloudMatrix 384 的 16 柜 384 卡一路拉升至 160 柜 8,192 卡统一 UB 2.0 域，全系原生 FP4/FP8 与 144 GB HiZQ 2.0 满血显存池。',
    views: ['160柜超节点大厅', '64卡单液冷计算柜', '8卡 950DT 液冷抽屉', 'CM384 → 950 3D 尺度跃迁'],
    cta: '进入 Atlas 950 SuperPoD 3D 实验室 →',
    svg: `
      <svg viewBox="0 0 420 150" xmlns="http://www.w3.org/2000/svg">
        <rect x="24" y="18" width="372" height="14" rx="4" fill="#0d2a30" stroke="#00f5d4" stroke-width="1.3"/>
        <text x="210" y="28" text-anchor="middle" fill="#00f5d4" font-size="8.5" font-family="monospace" font-weight="800">UB 2.0 / UB-Mesh · 16 PB/s 双向 · 2.1 µs 超低延迟</text>
        ${[0,1,2,3,4,5,6].map(i=>`<rect x="${26+i*18}" y="42" width="14" height="66" rx="2" fill="#3a1020" stroke="#e11d48" stroke-width="1"/>`).join('')}
        ${[0,1,2,3].map(i=>`<rect x="${158+i*26}" y="38" width="21" height="70" rx="2" fill="#3f1a08" stroke="#f97316" stroke-width="1.3"/>`).join('')}
        ${[0,1,2,3,4,5,6].map(i=>`<rect x="${268+i*18}" y="42" width="14" height="66" rx="2" fill="#3a1020" stroke="#e11d48" stroke-width="1"/>`).join('')}
        <text x="210" y="128" text-anchor="middle" fill="#fda4af" font-size="9.2" font-family="monospace" font-weight="700">128 液冷计算柜 (×64 NPU) + 32 通信柜 = 8,192× 950DT · 1,152 TiB</text>
      </svg>`
  },
  {
    id: 'cerebras',
    href: './cerebras-wse3.html',
    accent: '#f59e0b',
    vendor: 'CEREBRAS',
    tags: ['new2026', 'non-nv', 'server8'],
    badgeLeft: 'NEW · WAFER-SCALE ENGINE 3',
    badgeRight: '44 GB 片上 SRAM · 21 PB/s',
    title: 'Cerebras CS-3 / WSE-3',
    subtitle: '46,225 mm² 整片 5nm 硅晶圆 · 4 万亿晶体管 · 900,000 SLAC 核 · 15U 液冷',
    kpis: [
      { k: 'FP16 稀疏算力', v: '125 PF (稠密官方未披露)' },
      { k: '片上 SRAM 与带宽', v: '44 GB @ 21 PB/s (零 HBM)' },
      { k: '片上 2D 硅互联', v: '214 Pb/s = 26.75 PB/s' },
      { k: 'Weight-Streaming', v: 'MemoryX 1.2 PB · 23 kW' }
    ],
    oneLiner: '打破光刻机掩模面积极限的另一条物理道路：用比常规 GPU 大 56.8 倍的整片晶圆换取 21 PB/s 片上 SRAM 带宽，成为超低延迟 Decode 推理的极限标杆。',
    views: ['WSE-3 晶圆 5 层拆解', '1:1 尺寸震撼对比 (56.8×)', '15U CS-3 液冷机箱', 'MemoryX+SwarmX 集群'],
    cta: '进入 Cerebras WSE-3 3D 实验室 →',
    svg: `
      <svg viewBox="0 0 420 150" xmlns="http://www.w3.org/2000/svg">
        <circle cx="88" cy="75" r="56" fill="#181209" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 3"/>
        <rect x="49" y="36" width="78" height="78" rx="4" fill="#3b2608" stroke="#fbbf24" stroke-width="2"/>
        ${[0,1,2,3,4,5].map(r=>[0,1,2,3,4,5].map(c=>`<rect x="${54+c*11.5}" y="${41+r*11.5}" width="9" height="9" rx="1" fill="#f59e0b" opacity="0.72"/>`).join('')).join('')}
        <text x="166" y="36" fill="#fbbf24" font-size="11" font-family="monospace" font-weight="800">46,225 mm² 单片晶圆 (56.8× GPU)</text>
        <text x="166" y="55" fill="#cbd5e1" font-size="9.5" font-family="monospace">4T 晶体管 · 900,000 AI 核 (5nm)</text>
        <text x="166" y="73" fill="#fcd34d" font-size="9.5" font-family="monospace">44 GB 片上 SRAM @ 21 PB/s!</text>
        <text x="166" y="91" fill="#c084fc" font-size="9.5" font-family="monospace">片上 Fabric: 214 Pb/s = 26.75 PB/s</text>
        <text x="166" y="109" fill="#38bdf8" font-size="9.5" font-family="monospace">15U 液冷 23 kW · SwarmX 扩至 2,048 台</text>
      </svg>`
  },
  {
    id: 'gb300',
    href: './gb300.html',
    accent: '#76b900',
    vendor: 'NVIDIA',
    tags: ['nvidia', 'superpod'],
    badgeLeft: 'NVIDIA BLACKWELL ULTRA',
    badgeRight: '48U 72卡液冷超节点',
    title: 'NVIDIA GB300 NVL72',
    subtitle: '36× Grace CPU + 72× Blackwell Ultra B300 · 5,184 根无源铜缆 NVLink 5 背板',
    kpis: [
      { k: 'FP4 算力 (72卡)', v: '1.08 稠 / 1.44 稀 EF' },
      { k: '整柜 HBM3e 显存', v: '20.7 TB (576 TB/s)' },
      { k: 'NVLink 5 域带宽', v: '65单 / 130双 TB/s' },
      { k: '供电与散热', v: '132–142 kW · 90%液冷' }
    ],
    oneLiner: 'Blackwell 时代的单柜密度标杆：把 18 个计算托盘 + 9 个 NVLink 5 交换托盘用 2 英里无源铜缆死锁进 1 个 48U 液冷机柜，72 颗 GPU 组成统一内存域。',
    views: ['48U 整柜', '双柜 144-GPU 互联', 'Bianca 主板', 'NVLink 交换', 'CX-8 800G', '10大百科标签'],
    cta: '进入 GB300 NVL72 3D 实验室 →',
    svg: `
      <svg viewBox="0 0 420 150" xmlns="http://www.w3.org/2000/svg">
        <rect x="30" y="14" width="120" height="122" rx="8" fill="#0d1e12" stroke="#76b900" stroke-width="2"/>
        <rect x="40" y="24" width="100" height="12" rx="2" fill="#76b900" opacity="0.85"/>
        ${[0,1,2,3].map(i=>`<rect x="40" y="${42+i*10}" width="100" height="7" rx="1.5" fill="#1e293b" stroke="#76b900" stroke-width="0.8"/>`).join('')}
        <rect x="40" y="84" width="100" height="14" rx="2" fill="#2c1d0d" stroke="#f97316" stroke-width="1.2"/>
        <text x="90" y="94" text-anchor="middle" fill="#fb923c" font-size="8" font-family="monospace" font-weight="700">9× NVSWITCH 5</text>
        ${[0,1,2].map(i=>`<rect x="40" y="${102+i*10}" width="100" height="7" rx="1.5" fill="#1e293b" stroke="#76b900" stroke-width="0.8"/>`).join('')}
        <text x="170" y="42" fill="#95e600" font-size="11" font-family="monospace" font-weight="800">5,184 铜缆背板</text>
        <text x="170" y="60" fill="#cbd5e1" font-size="9.5" font-family="monospace">18× 计算托盘 (72× B300)</text>
        <text x="170" y="77" fill="#38bdf8" font-size="9.5" font-family="monospace">20.7 TB HBM3e + 17.3 TB LPDDR5X</text>
        <text x="170" y="94" fill="#00f5d4" font-size="9.5" font-family="monospace">72× CX-8 (800G/卡) · 57.6 Tb/s</text>
        <text x="170" y="114" fill="#fbbf24" font-size="9.5" font-family="monospace">48U 全液冷 · 132–142 kW</text>
      </svg>`
  },
  {
    id: 'b200',
    href: './dgx-b200.html',
    accent: '#95e600',
    vendor: 'NVIDIA',
    tags: ['nvidia', 'server8'],
    badgeLeft: 'NVIDIA BLACKWELL · 8-GPU',
    badgeRight: '10U 纯风冷标准机皇',
    title: 'NVIDIA DGX B200',
    subtitle: '8× Blackwell B200 SXM6 + 2× NVSwitch 5 + 2× Xeon 8570 + 8× 400G CX-7',
    kpis: [
      { k: 'FP4 算力 (8卡)', v: '72 稠 / 144 稀 PF' },
      { k: '整机 HBM3e 显存', v: '1,440 GB (64 TB/s)' },
      { k: 'NVLink 5 8卡域', v: '7.2单 / 14.4双 TB/s' },
      { k: '供电与散热', v: '~14.3 kW · 10U 纯风冷' }
    ],
    oneLiner: '标准风冷机房的 8 卡 Blackwell 黄金标杆：无需液冷改造，单机 1.44 TB HBM3e 即可直接承载万亿以下主流 FP4/FP8 大模型推理。',
    views: ['10U 整机', 'HGX 8卡底板', '双路 Xeon & 网卡', '风道 & 6×3.3kW 电源'],
    cta: '进入 DGX B200 3D 实验室 →',
    svg: `
      <svg viewBox="0 0 420 150" xmlns="http://www.w3.org/2000/svg">
        <rect x="24" y="28" width="154" height="96" rx="8" fill="#101824" stroke="#95e600" stroke-width="2"/>
        <rect x="34" y="38" width="134" height="26" rx="4" fill="#0c2d48" stroke="#38bdf8" stroke-width="1.2"/>
        <text x="101" y="54" text-anchor="middle" fill="#7dd3fc" font-size="8.5" font-family="monospace" font-weight="700">4U: 2× XEON 8570</text>
        <rect x="34" y="70" width="134" height="44" rx="4" fill="#142b16" stroke="#95e600" stroke-width="1.3"/>
        ${[0,1,2,3].map(i=>`<rect x="${41+i*31}" y="76" width="24" height="14" rx="2" fill="#d97706"/><rect x="${41+i*31}" y="94" width="24" height="14" rx="2" fill="#d97706"/>`).join('')}
        <text x="194" y="42" fill="#95e600" font-size="11" font-family="monospace" font-weight="800">HGX B200 8卡风冷底座</text>
        <text x="194" y="61" fill="#cbd5e1" font-size="9.5" font-family="monospace">8× B200 (180GB · 1000W/卡)</text>
        <text x="194" y="78" fill="#f97316" font-size="9.5" font-family="monospace">2× NVSwitch 5 · 14.4 TB/s 双向</text>
        <text x="194" y="95" fill="#00f5d4" font-size="9.5" font-family="monospace">8× CX-7 400G + 2× BF-3 400G</text>
        <text x="194" y="114" fill="#fbbf24" font-size="9.5" font-family="monospace">5× 双转子风扇 · 6× 3.3kW (5+1)</text>
      </svg>`
  },
  {
    id: 'rtx6000d',
    href: './rtx-pro-6000d.html',
    accent: '#00f5d4',
    vendor: 'NVIDIA',
    tags: ['nvidia', 'server8'],
    badgeLeft: 'BLACKWELL GB202 · GPU + LLM',
    badgeRight: '单卡解剖 · SM微架构 · GLM-5.4',
    title: 'NVIDIA RTX PRO 6000D',
    subtitle: '84GB GDDR7 ECC (448-bit) · 156 SM 微架构 · 无 NVLink 多机 8卡组网 · PD 分离沙盘',
    kpis: [
      { k: '核心 & Tensor Core', v: '156 SM · 624 TC (5th)' },
      { k: '显存与带宽 (非 HBM)', v: '84 GB GDDR7 · 1.57 TB/s' },
      { k: '多机 8卡互联', v: 'PCIe5 Switch + 400G GDR' },
      { k: 'GLM-5.4 / Super 部署', v: '单卡跑 Super NVFP4 / 16卡 GLM' }
    ],
    oneLiner: '从单卡 3D 拆解直达 SM 微架构与真实大模型推理落地的全栈实验室：直观呈现无 NVLink PCIe 集群的通信瓶颈、长尾治理与 PD 分离。',
    views: ['单卡 3D 拆解', 'GB202 & SM 实时仿真', '多台 8卡互联', 'GLM-5.4 & PD 分离沙盘'],
    cta: '进入 RTX PRO 6000D 3D 实验室 →',
    svg: `
      <svg viewBox="0 0 420 150" xmlns="http://www.w3.org/2000/svg">
        <rect x="20" y="24" width="160" height="102" rx="8" fill="#0d1c24" stroke="#00f5d4" stroke-width="2"/>
        <rect x="62" y="46" width="56" height="58" rx="5" fill="#133318" stroke="#95e600" stroke-width="1.8"/>
        <text x="90" y="72" text-anchor="middle" fill="#95e600" font-size="9.5" font-family="monospace" font-weight="800">GB202</text>
        <text x="90" y="86" text-anchor="middle" fill="#e2e8f0" font-size="8" font-family="monospace">156 SM</text>
        ${[0,1,2,3].map(i=>`<rect x="${54+i*20}" y="31" width="14" height="10" rx="1.5" fill="#00f5d4"/><rect x="${54+i*20}" y="109" width="14" height="10" rx="1.5" fill="#00f5d4"/>`).join('')}
        <text x="196" y="40" fill="#00f5d4" font-size="11" font-family="monospace" font-weight="800">GPU 内部 × 大模型部署全链路</text>
        <text x="196" y="58" fill="#cbd5e1" font-size="9.5" font-family="monospace">28× GDDR7 (84GB · 1.57 TB/s)</text>
        <text x="196" y="76" fill="#95e600" font-size="9.5" font-family="monospace">SM: TMA→SMEM→Warp→TC</text>
        <text x="196" y="94" fill="#a855f7" font-size="9.5" font-family="monospace">PCIe5 Switch + 400G RDMA</text>
        <text x="196" y="112" fill="#f97316" font-size="9.5" font-family="monospace">EP16 切分 · 长尾治理 · PD 分离</text>
      </svg>`
  },
  {
    id: 'cm384',
    href: './cloudmatrix-384.html',
    accent: '#fb7185',
    vendor: 'HUAWEI',
    tags: ['huawei', 'superpod'],
    badgeLeft: 'HUAWEI ATLAS 900 A3 SUPERPOD',
    badgeRight: '16柜 384卡全光超节点',
    title: '华为 CloudMatrix 384',
    subtitle: '12 液冷计算柜 + 4 风冷 UB 总线柜 · 384× 昇腾 910C + 192× 鲲鹏 920',
    kpis: [
      { k: 'BF16/FP16 稠密', v: '~300–307.2 PFLOPS' },
      { k: '整套 HBM 显存池', v: '49.2 TB (~1.2 PB/s)' },
      { k: '全光灵衢 UB 规模', v: '6,912× 400G LPO' },
      { k: '供电与混合散热', v: '~559 kW · 12液+4风' }
    ],
    oneLiner: '国产算力「以系统换单芯、以光代铜」的里程碑：用 6,912 颗 400G LPO 硅光模块打破铜缆 2 米上限，构建 384 卡统一内存池。',
    views: ['16柜超节点全景', '单计算柜 (32×910C)', '8卡 910C 爆炸图', 'UB 全光交换柜'],
    cta: '进入 CloudMatrix 384 3D 实验室 →',
    svg: `
      <svg viewBox="0 0 420 150" xmlns="http://www.w3.org/2000/svg">
        <rect x="26" y="20" width="368" height="14" rx="4" fill="#0d2a30" stroke="#00f5d4" stroke-width="1.4"/>
        <text x="210" y="30" text-anchor="middle" fill="#00f5d4" font-size="8.5" font-family="monospace" font-weight="800">6,912× 400G OSFP LPO 全光灵衢 UB 桥架</text>
        ${[0,1,2,3,4,5].map(i=>`<rect x="${28+i*20}" y="44" width="16" height="72" rx="2" fill="#3a1020" stroke="#fb7185" stroke-width="1"/>`).join('')}
        ${[0,1,2,3].map(i=>`<rect x="${156+i*27}" y="40" width="22" height="76" rx="2.5" fill="#431c08" stroke="#f97316" stroke-width="1.4"/>`).join('')}
        ${[0,1,2,3,4,5].map(i=>`<rect x="${272+i*20}" y="44" width="16" height="72" rx="2" fill="#3a1020" stroke="#fb7185" stroke-width="1"/>`).join('')}
        <text x="210" y="132" text-anchor="middle" fill="#fda4af" font-size="9" font-family="monospace" font-weight="700">12 液冷计算柜 + 4 风冷 UB 柜 = 384× 910C · 49.2 TB</text>
      </svg>`
  },
  {
    id: 'a950dt',
    href: './ascend-950dt.html',
    accent: '#f97316',
    vendor: 'HUAWEI',
    tags: ['huawei', 'server8'],
    badgeLeft: 'HUAWEI ATLAS 650E / 850E',
    badgeRight: '14U VCE 纯风冷 8卡旗舰',
    title: '华为 昇腾 950DT (8卡)',
    subtitle: '8× 昇腾 950DT (达芬奇 v3) + 2× 鲲鹏 950 (192核) · 灵衢 UB 2.0',
    kpis: [
      { k: 'MXFP4 / FP8 (8卡)', v: '12.4–14.3 / 6.4–7.4 PF' },
      { k: 'HBM 显存与带宽', v: '768GB实机 / 1.15TB · 4TB/s' },
      { k: '板载 UB 2.0 互联', v: '13.4 TB/s 双向全互联' },
      { k: '双机无交换 & 散热', v: '0 交换机连 16卡 · 14U风冷' }
    ],
    oneLiner: '政企与存量标准风冷机房的国产 8 卡主力：14U VCE 相变纯风冷免改水路，单卡 4.0 TB/s 带宽攻克 Decode，支持双机零交换直连 16 卡。',
    views: ['14U 风冷整机', '8卡 950DT 主板', '鲲鹏 950 & 供电', '双机 16卡无交换互联'],
    cta: '进入 昇腾 950DT 3D 实验室 →',
    svg: `
      <svg viewBox="0 0 420 150" xmlns="http://www.w3.org/2000/svg">
        <rect x="24" y="18" width="152" height="114" rx="8" fill="#181f2c" stroke="#f97316" stroke-width="2"/>
        <rect x="34" y="27" width="132" height="28" rx="4" fill="#1e1233" stroke="#a855f7" stroke-width="1.2"/>
        <text x="100" y="44" text-anchor="middle" fill="#d8b4fe" font-size="8.5" font-family="monospace" font-weight="700">4U: 2× 鲲鹏 950</text>
        <rect x="34" y="61" width="132" height="62" rx="4" fill="#2a1508" stroke="#f97316" stroke-width="1.3"/>
        ${[0,1,2,3].map(i=>`<rect x="${41+i*30}" y="68" width="23" height="22" rx="2" fill="#ea580c"/><rect x="${41+i*30}" y="94" width="23" height="22" rx="2" fill="#ea580c"/>`).join('')}
        <text x="192" y="40" fill="#fb923c" font-size="11" font-family="monospace" font-weight="800">14U VCE 相变纯风冷</text>
        <text x="192" y="58" fill="#cbd5e1" font-size="9.5" font-family="monospace">8× 950DT · 4.0 TB/s/卡</text>
        <text x="192" y="76" fill="#00f5d4" font-size="9.5" font-family="monospace">UB 2.0 · 13.4 TB/s 双向</text>
        <text x="192" y="94" fill="#38bdf8" font-size="9.5" font-family="monospace">双机无交换直连 16 卡</text>
        <text x="192" y="112" fill="#fbbf24" font-size="9.5" font-family="monospace">14.5–15.6 kW · AC/HVDC</text>
      </svg>`
  }
];

const BENCHMARKS = [
  {
    id: 'per_chip_bw',
    label: '单芯显存带宽 (TB/s)',
    insight: '💡 架构洞察：Decode 推理的物理天花板就是显存带宽！2026–2027 代际 HBM4 将单卡带宽从 Blackwell 的 8.0 TB/s 暴拉近 3 倍至 <strong>22.0 TB/s (Rubin) / 23.3 TB/s (MI455X)</strong>；而 <strong>Cerebras WSE-3</strong> 直接放弃 HBM，用整片晶圆 44 GB 片上 SRAM 飙出 <strong>21,000 TB/s (21 PB/s)</strong>（图中另注），走出截然不同的极限路线。',
    items: [
      { name: 'AMD Instinct MI455X (HBM4 · 12堆 432GB)', val: 23.3, text: '23.3 TB/s / 卡 (Helios 整柜 1.678 PB/s)', color: '#ef4444', note: '单卡 HBM4 带宽与容量双冠 (+50% 容量 vs Rubin)' },
      { name: 'NVIDIA Rubin GPU (HBM4 · 288GB)', val: 22.0, text: '22.0 TB/s / 卡 (NVL72 整柜 1.584 PB/s)', color: '#76b900', note: '2.75× B200/B300 HBM3e 带宽跃升' },
      { name: 'NVIDIA B300 / B200 (HBM3e)', val: 8.0, text: '8.0 TB/s / 卡 (GB300 整柜 576 TB/s)', color: '#95e600', note: '2025–2026 现役主力集群黄金基准' },
      { name: 'Google TPU v7 Ironwood (HBM3e · 192GiB)', val: 7.38, text: '7.38 TB/s / 芯 (9,216芯 Pod 68.01 PB/s)', color: '#4285f4', note: '双 Chiplet + 4× SparseCore 推理专精' },
      { name: '华为 昇腾 950DT (HiZQ 2.0)', val: 4.0, text: '4.0 TB/s / 卡 (Atlas 950 整套 32.77 PB/s)', color: '#f97316', note: '相比 910C (3.2 TB/s) 提升 25% · 2.5× 950PR' },
      { name: 'NVIDIA RTX PRO 6000D (GDDR7 · 非HBM)', val: 1.57, text: '1.57 TB/s / 卡 (84 GB ECC · PCIe)', color: '#00f5d4', note: '对比参考：Cerebras WSE-3 片上 SRAM 为 21,000 TB/s (21 PB/s)!' }
    ]
  },
  {
    id: 'rack_hbm',
    label: '单机柜 / 单域显存池 (TB)',
    insight: '💡 架构洞察：单柜 72 卡赛道中，<strong>AMD Helios (31.104 TB HBM4)</strong> 凭借单卡 12 堆 HBM4 领先 <strong>Vera Rubin NVL72 (20.736 TB HBM4 + 54 TB LPDDR5X)</strong>；跨机柜超大规模域则由 <strong>Google Ironwood Pod (1,728 TiB)</strong> 与 <strong>华为 Atlas 950 SuperPoD (1,152 TiB)</strong> 主导。',
    items: [
      { name: 'Google TPU v7 Ironwood (9,216芯 Pod)', val: 1728, text: '1,728 TiB = 1.6875 PiB (标称 1.77 PB)', color: '#4285f4', note: '144 柜 3D Torus + OCS 全光统一域 (单柜 12 TiB)' },
      { name: '华为 Atlas 950 SuperPoD (8,192× 950DT)', val: 1152, text: '1,152 TiB (标称 1,152 TB · 32.77 PB/s)', color: '#e11d48', note: '160 柜统一 UB 2.0 内存语义域 (单计算柜 9 TiB)' },
      { name: '华为 CloudMatrix 384 (16柜 384× 910C)', val: 49.2, text: '49.2 TB HBM (~1.2 PB/s)', color: '#fb7185', note: '上一代国产全光超节点里程碑' },
      { name: 'AMD Helios Rack (单柜 72× MI455X)', val: 31.1, text: '31.104 TB HBM4 (1.678 PB/s)', color: '#ef4444', note: '单柜 HBM4 容量全球第一 (+50% vs Rubin)' },
      { name: 'NVIDIA Vera Rubin NVL72 (单柜 72× Rubin)', val: 20.74, text: '20.736 TB HBM4 (+ 54 TB Vera LPDDR5X)', color: '#76b900', note: '74.74 TB 一致性内存池 (NVLink-C2C 65 TB/s)' },
      { name: 'NVIDIA GB300 NVL72 (单柜 72× B300)', val: 20.7, text: '20.7 TB HBM3e (+ 17.3 TB Grace LPDDR5X)', color: '#95e600', note: '单柜 HBM3e 标杆' }
    ]
  },
  {
    id: 'rack_fp4',
    label: '单机柜 72卡算力对决 (EF FP4)',
    insight: '💡 架构洞察：同为 72 卡液冷单柜，<strong>AMD Helios (2.902 EF 稠密 MXFP4)</strong> 在稠密峰值上反超 <strong>Vera Rubin (2.52 EF 稠密训练)</strong>，而 Rubin 依托第 3 代 Transformer Engine 自适应稀疏压缩将推理峰值推至 <strong>3.60 EF 稀疏 NVFP4</strong>——两者相比 GB300 (1.08 稠 / 1.44 稀 EF) 均实现 2.3–2.7× 代际跃升！',
    items: [
      { name: 'NVIDIA Vera Rubin NVL72 (推理稀疏 NVFP4)', val: 3.60, text: '3.60 EF 稀疏 (50 PF/卡) · 训练稠密 2.52 EF', color: '#76b900', note: 'FP8 1.26 EF 稠密 · BF16 288 PF 稠密' },
      { name: 'AMD Helios Rack (72× MI455X 稠密 MXFP4)', val: 2.902, text: '2.902 EF 稠密 (40.3 PF/卡 · 标称 2.9 EF)', color: '#ef4444', note: 'MXFP8 1.447 EF 稠密 · BF16 360 稠 / 727.2 稀 PF' },
      { name: 'NVIDIA GB300 NVL72 (72× B300 FP4)', val: 1.44, text: '1.08 EF 稠密 / 1.44 EF 稀疏', color: '#95e600', note: 'BF16 180 PF 稠密 / 360 PF 稀疏' },
      { name: '华为 Atlas 950 单计算柜 (64× 950DT FP4)', val: 0.128, text: '128 PF 稠密/柜 → 128柜合 16.384 EF (标16 EF)', color: '#e11d48', note: '8,192 卡完整 SuperPoD 总算力达 16 EF FP4 / 8 EF FP8' },
      { name: 'NVIDIA DGX B200 (8卡风冷 FP4)', val: 0.144, text: '72 PF 稠密 / 144 PF 稀疏 (8卡单机)', color: '#38bdf8', note: '10U 纯风冷标准机房标杆' }
    ]
  },
  {
    id: 'scaleup',
    label: '单芯 Scale-Up 双向带宽 (TB/s)',
    insight: '💡 架构洞察：2026–2027 单芯 Scale-Up 迎来「3.6 TB/s 双雄会」——<strong>NVLink 6</strong> 与开放标准 <strong>UALink / UALoE</strong> 双向带宽打成平手（1.8 单 / 3.6 双 TB/s，72 卡整柜 259.2 TB/s ≈ 260 TB/s）；<strong>华为 UB 2.0</strong> 芯片上限达 2.0 TB/s 双向且支持 8,192 卡全光域；<strong>TPU v7 ICI</strong> 1.2 TB/s 双向织出 9,216 芯 3D Torus。',
    items: [
      { name: 'NVIDIA Vera Rubin (NVLink 6 · 72卡)', val: 3.6, text: '1.8单 / 3.6双 TB/s (整柜 259.2 TB/s)', color: '#76b900', note: '封闭高速无源背板 · 2× NVLink 5 带宽' },
      { name: 'AMD Helios MI455X (UALink / UALoE · 72卡)', val: 3.6, text: '1.8单 / 3.6双 TB/s (整柜 259.2 TB/s)', color: '#ef4444', note: '开放标准联盟 · 打破单一厂商锁定' },
      { name: '华为 昇腾 950DT (灵衢 UB 2.0 芯片上限)', val: 2.0, text: '1.0单 / 2.0双 TB/s (端口 0.84/1.68 · 整套 16 PB/s)', color: '#e11d48', note: '支持单机 8卡、双机 16卡无交换、直到 8,192卡超节点' },
      { name: 'NVIDIA GB300 / DGX B200 (NVLink 5)', val: 1.8, text: '0.9单 / 1.8双 TB/s (72卡 130 TB/s / 8卡 14.4 TB/s)', color: '#95e600', note: 'Blackwell 世代铜缆互联标杆' },
      { name: 'Google TPU v7 Ironwood (6轴 ICI + OCS)', val: 1.2, text: '0.6单 / 1.2双 TB/s (9,216芯 Pod 11.06 PB/s)', color: '#4285f4', note: '3D Torus + MEMS 光开关动态重构' },
      { name: '华为 CloudMatrix 384 (910C 全光 UB)', val: 0.784, text: '392单 / 784双 GB/s (384卡域)', color: '#fb7185', note: '6,912× 400G LPO 硅光互联' }
    ]
  }
];

const LEARNING_PATH = [
  {
    step: 'STEP 01 · 单卡与风冷底座',
    color: '#00f5d4',
    title: 'RTX PRO 6000D → DGX B200 / 昇腾 950DT',
    desc: '先拆单卡 GPU 内部 SM 与 GDDR7，再看 10U/14U 8卡风冷服务器，彻底搞懂 HBM、NVSwitch、UB 2.0 和 400G RDMA 如何协作。',
    href: './rtx-pro-6000d.html',
    btn: '从 RTX PRO 6000D 起步 →'
  },
  {
    step: 'STEP 02 · HBM4 液冷双雄',
    color: '#76b900',
    title: 'Vera Rubin NVL72 vs AMD Helios (MI455X)',
    desc: '2026–2027 巅峰对决：对比 800V DC + NVLink 6 封闭生态与 31 TB HBM4 + UALink 开放标准，看懂下一代 AI 工厂分水岭。',
    href: './vera-rubin-nvl72.html',
    btn: '拆解 Vera Rubin NVL72 →'
  },
  {
    step: 'STEP 03 · 3D Torus 与全光破局',
    color: '#4285f4',
    title: 'Google TPU v7 Ironwood & 华为 Atlas 950',
    desc: '跳出单机柜视角：体验 9,216 芯 3D Torus + OCS 光开关与 8,192 卡 UB 2.0 全光超节点如何把上百座机柜融成一台超级计算机。',
    href: './tpu-v7-ironwood.html',
    btn: '俯瞰 TPU Ironwood 3D Torus →'
  },
  {
    step: 'STEP 04 · 晶圆级 SRAM 极限',
    color: '#f59e0b',
    title: 'Cerebras CS-3 / WSE-3 + 软硬件协同模拟',
    desc: '感受 46,225 mm² 单片晶圆与 21 PB/s 片上 SRAM 的极致物理设计，随后进入协同模拟器把 22 款大模型直接装上这 10 套硬件！',
    href: './cerebras-wse3.html',
    btn: '震撼体验 WSE-3 晶圆 →'
  }
];

// 1. Render 10 Platform Cards
const cardsEl = document.getElementById('platforms');
cardsEl.innerHTML = PLATFORM_CARDS.map((p) => `
  <article class="plat-card" data-tags="${p.tags.join(',')}" style="--card-accent:${p.accent}">
    <div class="card-visual">
      <div class="card-badges">
        <span class="c-badge">${p.badgeLeft}</span>
        <span class="c-badge sub">${p.badgeRight}</span>
      </div>
      ${p.svg}
    </div>
    <div class="card-body">
      <div class="card-title-row">
        <div>
          <h2>${p.title}</h2>
          <div class="card-sub">${p.subtitle}</div>
        </div>
      </div>
      <div class="card-kpi-grid">
        ${p.kpis.map((k) => `<div class="ckpi"><div class="ckpi-k">${k.k}</div><div class="ckpi-v">${k.v}</div></div>`).join('')}
      </div>
      <div class="card-one-liner">${p.oneLiner}</div>
      <div class="card-views-row">
        ${p.views.map((v) => `<span class="view-chip">✦ ${v}</span>`).join('')}
      </div>
      <a class="card-cta" href="${p.href}">${p.cta}</a>
    </div>
  </article>
`).join('');

// Filter Buttons
document.querySelectorAll('#platform-filters .filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#platform-filters .filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const f = btn.dataset.filter;
    document.querySelectorAll('.plat-card').forEach((card) => {
      const tags = (card.dataset.tags || '').split(',');
      card.classList.toggle('hidden-card', f !== 'all' && !tags.includes(f));
    });
  });
});

// 2. Render Visual Benchmark Bars
const benchTabsEl = document.getElementById('bench-tabs');
const benchStageEl = document.getElementById('bench-stage');
let activeBench = BENCHMARKS[0].id;

function renderBench() {
  benchTabsEl.innerHTML = BENCHMARKS.map((b) => `
    <button class="btab-btn${b.id === activeBench ? ' active' : ''}" data-bid="${b.id}">${b.label}</button>
  `).join('');
  benchTabsEl.querySelectorAll('.btab-btn').forEach((b) => {
    b.addEventListener('click', () => { activeBench = b.dataset.bid; renderBench(); });
  });

  const cur = BENCHMARKS.find((b) => b.id === activeBench) || BENCHMARKS[0];
  const maxVal = Math.max(...cur.items.map((i) => i.val));
  benchStageEl.innerHTML = `
    <div class="bench-bars">
      ${cur.items.map((it) => {
        const pct = Math.max(4, Math.round((it.val / maxVal) * 100));
        return `
          <div class="bbar-row">
            <div class="bbar-head">
              <span class="bbar-name">${it.name}</span>
              <span class="bbar-val" style="color:${it.color}">${it.text}</span>
            </div>
            <div class="bbar-track"><div class="bbar-fill" style="width:${pct}%;background:${it.color}"></div></div>
            <div class="bbar-note">${it.note}</div>
          </div>`;
      }).join('')}
    </div>
    <div class="bench-insight">${cur.insight}</div>
  `;
}
renderBench();

// 3. Render 10-Platform Audited Matrix
const matrixWrap = document.getElementById('matrix-table-wrap');
let activeMcat = 'all';

function renderMatrix() {
  const rows = TEN_SYSTEM_COMPARE.rows.filter((r) => activeMcat === 'all' || r.cat === activeMcat);
  matrixWrap.innerHTML = `
    <table class="matrix-table">
      <thead>
        <tr>
          <th>对比维度</th>
          ${TEN_SYSTEM_COMPARE.cols.map((c) => `
            <th>
              <a href="${c.href}" title="点击进入 ${c.name} 3D 实验室">
                <span class="th-dot" style="background:${c.color}"></span>${c.name}${c.tag ? ' ✦' : ''} ↗
              </a>
            </th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${rows.map((r) => `
          <tr>
            <td class="m-key">${r.k}</td>
            ${r.v.map((cell) => `<td class="m-val">${cell}</td>`).join('')}
          </tr>`).join('')}
      </tbody>
    </table>`;
}
renderMatrix();

document.querySelectorAll('#matrix-filters .mf-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#matrix-filters .mf-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeMcat = btn.dataset.mcat;
    renderMatrix();
  });
});

// 4. Render Study Path
document.getElementById('path-grid').innerHTML = LEARNING_PATH.map((s) => `
  <div class="path-card">
    <div class="path-step" style="color:${s.color}">${s.step}</div>
    <h3>${s.title}</h3>
    <p>${s.desc}</p>
    <a class="path-go" style="color:${s.color}" href="${s.href}">${s.btn}</a>
  </div>
`).join('');
