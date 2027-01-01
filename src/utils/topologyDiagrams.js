// Interactive High-DPI Blueprint SVG Topology Schematics:
// 1. GB300 NVL72 1U Compute Tray (Dual Bianca: 2x Grace CPU + 4x B300 GPU + NVSwitch 5 + ConnectX-8)
// 2. Dual-Rack 144-GPU Interconnect (Rack #1 <-> 4x Quantum-X800 Q3400 Rail 0-3 <-> Rack #2 + CDU)
// 3. NVL4 Direct Mesh (300/450/600 GB/s) vs NVL72 Switched Domain (900/1800 GB/s) Comparison

export function renderTopologyWidget(containerEl, initialTab = 'tray') {
  let active = initialTab;

  const tabs = [
    { id: 'tray', label: '① NVL72 单托盘芯片拓扑' },
    { id: 'cluster', label: '② 双机柜 144-GPU 跨机拓扑' },
    { id: 'nvl4_vs_nvl72', label: '③ NVL4 vs NVL72 对比' },
    { id: 'pcie_cx8', label: '④ CX-8 内置 PCIe6 交换 & GDS' },
    { id: 'simulator', label: '⑤ 🎬 AI 业务数据流动画' },
    { id: 'superpod_su', label: '⑥ SuperPOD 1 SU (8柜/576GPU) 五网拓扑' }
  ];

  let activeFlow = 'moe'; // 'gds' | 'moe' | 'allreduce' | 'ckpt'

  function getSvg(id) {
    if (id === 'tray') {
      return `
      <svg viewBox="0 0 980 465" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arr-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#95e600"/>
          </marker>
          <marker id="arr-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/>
          </marker>
          <marker id="arr-orange" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f97316"/>
          </marker>
          <marker id="arr-purple" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#a855f7"/>
          </marker>
        </defs>

        <!-- Dual Bianca Board Enclosures -->
        <rect x="20" y="52" width="445" height="252" rx="12" fill="rgba(16,71,64,0.18)" stroke="#1e594f" stroke-dasharray="6 4" stroke-width="1.5"/>
        <text x="36" y="73" fill="#6ee7b7" font-size="11" font-family="monospace" font-weight="700">BIANCA BOARD #1 (左主板)</text>

        <rect x="515" y="52" width="445" height="252" rx="12" fill="rgba(16,71,64,0.18)" stroke="#1e594f" stroke-dasharray="6 4" stroke-width="1.5"/>
        <text x="531" y="73" fill="#6ee7b7" font-size="11" font-family="monospace" font-weight="700">BIANCA BOARD #2 (右主板)</text>

        <!-- Top Grace 1 <-> Grace 2 Coherent Path (via NVLink / C2C fabric) -->
        <path d="M 110 120 L 110 26 L 870 26 L 870 120" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="6 4"/>
        <rect x="330" y="10" width="320" height="30" rx="6" fill="#08121f" stroke="#38bdf8" stroke-width="1.2"/>
        <text x="490" y="29" text-anchor="middle" fill="#7dd3fc" font-size="12" font-family="monospace" font-weight="800">双 Grace 一致性域 (经 NVLink-C2C + NVSwitch 统一寻址)</text>

        <!-- GRACE CPU 1 (Left) -->
        <rect x="38" y="120" width="144" height="126" rx="10" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
        <text x="110" y="156" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">NVIDIA Grace</text>
        <text x="110" y="176" text-anchor="middle" fill="#38bdf8" font-size="13" font-weight="800">CPU 1 (72核)</text>
        <text x="110" y="200" text-anchor="middle" fill="#cbd5e1" font-size="10.5" font-family="monospace">480 GB LPDDR5X</text>
        <text x="110" y="218" text-anchor="middle" fill="#a855f7" font-size="11" font-family="monospace" font-weight="700">384 GB/s 聚合ECC</text>
        <text x="110" y="236" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="monospace">TDP ~300 W</text>

        <!-- GRACE CPU 2 (Right) -->
        <rect x="798" y="120" width="144" height="126" rx="10" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
        <text x="870" y="156" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">NVIDIA Grace</text>
        <text x="870" y="176" text-anchor="middle" fill="#38bdf8" font-size="13" font-weight="800">CPU 2 (72核)</text>
        <text x="870" y="200" text-anchor="middle" fill="#cbd5e1" font-size="10.5" font-family="monospace">480 GB LPDDR5X</text>
        <text x="870" y="218" text-anchor="middle" fill="#a855f7" font-size="11" font-family="monospace" font-weight="700">384 GB/s 聚合ECC</text>
        <text x="870" y="236" text-anchor="middle" fill="#94a3b8" font-size="10" font-family="monospace">TDP ~300 W</text>

        <!-- Grace 1 -> GPU 0 & GPU 1 (450 GB/s each = 900 GB/s total NVLink-C2C!) -->
        <line x1="182" y1="150" x2="296" y2="128" stroke="#95e600" stroke-width="3" marker-start="url(#arr-green)" marker-end="url(#arr-green)"/>
        <rect x="195" y="114" width="88" height="22" rx="4" fill="#071307" stroke="#76b900"/>
        <text x="239" y="129" text-anchor="middle" fill="#95e600" font-size="11.5" font-family="monospace" font-weight="800">450 GB/s*</text>

        <line x1="182" y1="215" x2="296" y2="235" stroke="#95e600" stroke-width="3" marker-start="url(#arr-green)" marker-end="url(#arr-green)"/>
        <rect x="195" y="226" width="88" height="22" rx="4" fill="#071307" stroke="#76b900"/>
        <text x="239" y="241" text-anchor="middle" fill="#95e600" font-size="11.5" font-family="monospace" font-weight="800">450 GB/s*</text>

        <text x="239" y="182" text-anchor="middle" fill="#86efac" font-size="10" font-family="monospace">NVLink-C2C</text>
        <text x="239" y="196" text-anchor="middle" fill="#86efac" font-size="9.5" font-family="monospace">单CPU 450单/900双</text>

        <!-- Grace 2 -> GPU 2 & GPU 3 (450 GB/s each = 900 GB/s total NVLink-C2C!) -->
        <line x1="684" y1="128" x2="798" y2="150" stroke="#95e600" stroke-width="3" marker-start="url(#arr-green)" marker-end="url(#arr-green)"/>
        <rect x="697" y="114" width="88" height="22" rx="4" fill="#071307" stroke="#76b900"/>
        <text x="741" y="129" text-anchor="middle" fill="#95e600" font-size="11.5" font-family="monospace" font-weight="800">450 GB/s*</text>

        <line x1="684" y1="235" x2="798" y2="215" stroke="#95e600" stroke-width="3" marker-start="url(#arr-green)" marker-end="url(#arr-green)"/>
        <rect x="697" y="226" width="88" height="22" rx="4" fill="#071307" stroke="#76b900"/>
        <text x="741" y="241" text-anchor="middle" fill="#95e600" font-size="11.5" font-family="monospace" font-weight="800">450 GB/s*</text>

        <text x="741" y="182" text-anchor="middle" fill="#86efac" font-size="10" font-family="monospace">NVLink-C2C</text>
        <text x="741" y="196" text-anchor="middle" fill="#86efac" font-size="9.5" font-family="monospace">单CPU 450单/900双</text>

        <!-- 4x B300 GPUs -->
        ${[
          { x: 298, y: 84, label: 'B300 GPU 0' },
          { x: 298, y: 196, label: 'B300 GPU 1' },
          { x: 534, y: 84, label: 'B300 GPU 2' },
          { x: 534, y: 196, label: 'B300 GPU 3' }
        ].map((g) => `
          <rect x="${g.x}" y="${g.y}" width="148" height="90" rx="9" fill="#0f2918" stroke="#76b900" stroke-width="2"/>
          <text x="${g.x + 74}" y="${g.y + 22}" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800">${g.label}</text>
          <text x="${g.x + 74}" y="${g.y + 40}" text-anchor="middle" fill="#facc15" font-size="10" font-family="monospace" font-weight="700">双芯 NV-HBI: 10 TB/s</text>
          <text x="${g.x + 74}" y="${g.y + 56}" text-anchor="middle" fill="#00f5d4" font-size="10.5" font-family="monospace" font-weight="700">288GB HBM3e · 8 TB/s</text>
          <text x="${g.x + 74}" y="${g.y + 72}" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="monospace">20 PF FP4 · 1,400 W</text>
        `).join('')}

        <!-- Downward 1,800 GB/s (1.8 TB/s) NVLink 5 Lines from all 4 GPUs to NVSwitch 5 Fabric (routed cleanly through center corridor) -->
        <path d="M 446 128 L 474 128 L 474 338" fill="none" stroke="#f97316" stroke-width="2.6" marker-end="url(#arr-orange)"/>
        <line x1="372" y1="286" x2="372" y2="338" stroke="#f97316" stroke-width="2.8" marker-start="url(#arr-orange)" marker-end="url(#arr-orange)"/>
        <line x1="608" y1="286" x2="608" y2="338" stroke="#f97316" stroke-width="2.8" marker-start="url(#arr-orange)" marker-end="url(#arr-orange)"/>
        <path d="M 534 128 L 506 128 L 506 338" fill="none" stroke="#f97316" stroke-width="2.6" marker-end="url(#arr-orange)"/>

        <rect x="424" y="302" width="132" height="26" rx="5" fill="#1f1106" stroke="#f97316" stroke-width="1.3"/>
        <text x="490" y="319" text-anchor="middle" fill="#fb923c" font-size="11.5" font-family="monospace" font-weight="800">1,800 GB/s* × 4</text>

        <!-- Bottom Center: 9x NVSwitch 5 Backplane Domain -->
        <rect x="260" y="340" width="460" height="72" rx="10" fill="#23160a" stroke="#f97316" stroke-width="2"/>
        <text x="490" y="366" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">NVLink 5 铜缆背板 &amp; 9× NVSwitch 交换托盘 (18 芯片)</text>
        <text x="490" y="386" text-anchor="middle" fill="#fb923c" font-size="12" font-family="monospace" font-weight="800">任意两颗 GPU 之间 1,800 GB/s* 全速无阻塞 · 整柜 72 GPU 共 130 TB/s*</text>
        <text x="490" y="403" text-anchor="middle" fill="#cbd5e1" font-size="10">单托盘 4 卡合计 7.2 TB/s* 接入背部 5,184 根无源铜缆脊柱</text>

        <!-- Bottom Left: ConnectX-8 800Gb/s Scale-Out -->
        <line x1="110" y1="246" x2="110" y2="340" stroke="#38bdf8" stroke-width="2.5" marker-start="url(#arr-cyan)" marker-end="url(#arr-cyan)"/>
        <rect x="28" y="340" width="196" height="72" rx="10" fill="#091d2e" stroke="#38bdf8" stroke-width="1.8"/>
        <text x="126" y="365" text-anchor="middle" fill="#ffffff" font-size="12.5" font-weight="800">4× ConnectX-8 SuperNIC</text>
        <text x="126" y="384" text-anchor="middle" fill="#38bdf8" font-size="10.5" font-family="monospace" font-weight="800">单向 800Gb/s (100GB/s)/卡</text>
        <text x="126" y="402" text-anchor="middle" fill="#94a3b8" font-size="9.5">双向 200GB/s/卡 · 托盘 3.2单/6.4双 Tb/s</text>

        <!-- Bottom Right: BlueField-3 DPU & E1.S NVMe -->
        <line x1="870" y1="246" x2="870" y2="340" stroke="#a855f7" stroke-width="2.5" marker-start="url(#arr-purple)" marker-end="url(#arr-purple)"/>
        <rect x="756" y="340" width="196" height="72" rx="10" fill="#1d102b" stroke="#a855f7" stroke-width="1.8"/>
        <text x="854" y="365" text-anchor="middle" fill="#ffffff" font-size="12.5" font-weight="800">BlueField-3 DPU + E1.S</text>
        <text x="854" y="384" text-anchor="middle" fill="#c084fc" font-size="10.5" font-family="monospace" font-weight="800">双口 400Gb/s 单向 (50GB/s/口)</text>
        <text x="854" y="402" text-anchor="middle" fill="#94a3b8" font-size="9.5">双向 100GB/s/口 · 8× E1.S NVMe</text>

        <text x="24" y="446" fill="#94a3b8" font-size="10.5" font-family="monospace">* 带星号为双向带宽 (Bidirectional): 450GB/s* = 225单向; 1,800GB/s* = 900单向; 130TB/s* = 65单向; 10TB/s* = 5单向。</text>
      </svg>`;
    }

    if (id === 'cluster') {
      return `
      <svg viewBox="0 0 980 465" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="c-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#00f5d4"/>
          </marker>
          <marker id="c-purple" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#a855f7"/>
          </marker>
        </defs>

        <!-- Overhead 415V A+B Power Busway -->
        <rect x="30" y="16" width="920" height="34" rx="7" fill="#231a08" stroke="#f59e0b" stroke-width="1.8"/>
        <text x="490" y="37" text-anchor="middle" fill="#fbbf24" font-size="12" font-family="monospace" font-weight="800">顶部 A+B 双路 415V 三相封闭母线槽 · 双柜 284 kW 额定 / 310 kW 峰值 (独立插接箱下电)</text>

        <!-- Rack #1 -->
        <rect x="30" y="76" width="248" height="260" rx="12" fill="#0c1b14" stroke="#76b900" stroke-width="2"/>
        <text x="154" y="102" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">GB300 NVL72 机柜 #1</text>
        <text x="154" y="120" text-anchor="middle" fill="#95e600" font-size="11" font-family="monospace">72× B300 + 36× Grace · 1.44 EF FP4</text>

        <rect x="48" y="136" width="212" height="58" rx="8" fill="#13291b" stroke="#4d7c0f"/>
        <text x="154" y="158" text-anchor="middle" fill="#e2e8f0" font-size="12" font-weight="700">18× 计算托盘 (上10 + 下8)</text>
        <text x="154" y="177" text-anchor="middle" fill="#00f5d4" font-size="10.5" font-family="monospace">20.7TB HBM3e (576 TB/s) + 17.3TB</text>

        <rect x="48" y="212" width="212" height="54" rx="8" fill="#261709" stroke="#f97316"/>
        <text x="154" y="234" text-anchor="middle" fill="#fb923c" font-size="12" font-weight="800">9× 中央 NVSwitch 5 托盘</text>
        <text x="154" y="253" text-anchor="middle" fill="#fed7aa" font-size="11" font-family="monospace">柜内 Scale-Up: 130 TB/s* 铜缆</text>

        <rect x="48" y="280" width="212" height="40" rx="7" fill="#171e2b" stroke="#64748b"/>
        <text x="154" y="304" text-anchor="middle" fill="#cbd5e1" font-size="10.5" font-family="monospace">8× 33kW 电源框 · 50V DC · 142 kW</text>

        <!-- Center MoR Quantum-X800 Network Rack -->
        <rect x="358" y="76" width="264" height="260" rx="12" fill="#081826" stroke="#38bdf8" stroke-width="2"/>
        <text x="490" y="102" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">中央 Quantum-X800 网络柜</text>
        <text x="490" y="120" text-anchor="middle" fill="#38bdf8" font-size="11" font-family="monospace">Middle-of-Row · 1-Hop Rail-Optimized</text>

        <rect x="376" y="136" width="228" height="82" rx="8" fill="#0a2738" stroke="#00f5d4"/>
        <text x="490" y="156" text-anchor="middle" fill="#00f5d4" font-size="11.5" font-weight="800">1× Q3400 (144口) 或 2× Q3200</text>
        <text x="490" y="174" text-anchor="middle" fill="#e2e8f0" font-size="10" font-family="monospace">72根Y型分支线 或 144根MPO光纤</text>
        <text x="490" y="192" text-anchor="middle" fill="#7dd3fc" font-size="10" font-family="monospace">跨柜对传: 57.6单 / 115.2双 Tb/s</text>
        <text x="490" y="209" text-anchor="middle" fill="#94a3b8" font-size="9.5">单向 7.2 TB/s · 双向 14.4 TB/s (免Spine)</text>

        <rect x="376" y="232" width="228" height="44" rx="8" fill="#1e1230" stroke="#a855f7"/>
        <text x="490" y="251" text-anchor="middle" fill="#d8b4fe" font-size="11.5" font-weight="700">2× Spectrum-X SN5600 存储交换</text>
        <text x="490" y="268" text-anchor="middle" fill="#c084fc" font-size="9.5" font-family="monospace">72×400G = 28.8单/57.6双 Tb/s 存储网</text>

        <rect x="376" y="286" width="228" height="34" rx="7" fill="#142033" stroke="#38bdf8"/>
        <text x="490" y="307" text-anchor="middle" fill="#93c5fd" font-size="10.5" font-family="monospace">2× SN2201 OOB 带外管理汇聚</text>

        <!-- Rack #2 -->
        <rect x="702" y="76" width="248" height="260" rx="12" fill="#0c1b14" stroke="#76b900" stroke-width="2"/>
        <text x="826" y="102" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800">GB300 NVL72 机柜 #2</text>
        <text x="826" y="120" text-anchor="middle" fill="#95e600" font-size="11" font-family="monospace">72× B300 + 36× Grace · 1.44 EF FP4</text>

        <rect x="720" y="136" width="212" height="58" rx="8" fill="#13291b" stroke="#4d7c0f"/>
        <text x="826" y="158" text-anchor="middle" fill="#e2e8f0" font-size="12" font-weight="700">18× 计算托盘 (上10 + 下8)</text>
        <text x="826" y="177" text-anchor="middle" fill="#00f5d4" font-size="10.5" font-family="monospace">20.7TB HBM3e (576 TB/s) + 17.3TB</text>

        <rect x="720" y="212" width="212" height="54" rx="8" fill="#261709" stroke="#f97316"/>
        <text x="826" y="234" text-anchor="middle" fill="#fb923c" font-size="12" font-weight="800">9× 中央 NVSwitch 5 托盘</text>
        <text x="826" y="253" text-anchor="middle" fill="#fed7aa" font-size="11" font-family="monospace">柜内 Scale-Up: 130 TB/s* 铜缆</text>

        <rect x="720" y="280" width="212" height="40" rx="7" fill="#171e2b" stroke="#64748b"/>
        <text x="826" y="304" text-anchor="middle" fill="#cbd5e1" font-size="10.5" font-family="monospace">8× 33kW 电源框 · 50V DC · 142 kW</text>

        <!-- Scale-Out 800G Optical Connections between Racks & Center Switch -->
        <line x1="278" y1="168" x2="358" y2="168" stroke="#00f5d4" stroke-width="3.5" marker-start="url(#c-cyan)" marker-end="url(#c-cyan)"/>
        <text x="318" y="155" text-anchor="middle" fill="#00f5d4" font-size="10" font-family="monospace" font-weight="800">57.6单/115.2双</text>
        <text x="318" y="185" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="monospace">72×800G (Tb/s)</text>

        <line x1="622" y1="168" x2="702" y2="168" stroke="#00f5d4" stroke-width="3.5" marker-start="url(#c-cyan)" marker-end="url(#c-cyan)"/>
        <text x="662" y="155" text-anchor="middle" fill="#00f5d4" font-size="10" font-family="monospace" font-weight="800">57.6单/115.2双</text>
        <text x="662" y="185" text-anchor="middle" fill="#94a3b8" font-size="9.5" font-family="monospace">72×800G (Tb/s)</text>

        <!-- Storage Links -->
        <line x1="278" y1="254" x2="358" y2="254" stroke="#a855f7" stroke-width="2.5" marker-start="url(#c-purple)" marker-end="url(#c-purple)"/>
        <text x="318" y="246" text-anchor="middle" fill="#c084fc" font-size="9.5" font-family="monospace" font-weight="700">14.4单 Tb/s</text>
        <line x1="622" y1="254" x2="702" y2="254" stroke="#a855f7" stroke-width="2.5" marker-start="url(#c-purple)" marker-end="url(#c-purple)"/>
        <text x="662" y="246" text-anchor="middle" fill="#c084fc" font-size="9.5" font-family="monospace" font-weight="700">14.4单 Tb/s</text>

        <!-- Bottom Parallel In-Row CDU Liquid Cooling Pipes -->
        <rect x="30" y="366" width="920" height="66" rx="10" fill="#091522" stroke="#0284c7" stroke-width="1.8"/>
        <line x1="154" y1="336" x2="154" y2="386" stroke="#38bdf8" stroke-width="4"/>
        <line x1="176" y1="336" x2="176" y2="412" stroke="#f43f5e" stroke-width="4"/>
        <line x1="826" y1="336" x2="826" y2="386" stroke="#38bdf8" stroke-width="4"/>
        <line x1="848" y1="336" x2="848" y2="412" stroke="#f43f5e" stroke-width="4"/>

        <line x1="152" y1="386" x2="828" y2="386" stroke="#38bdf8" stroke-width="4.5"/>
        <line x1="174" y1="412" x2="850" y2="412" stroke="#f43f5e" stroke-width="4.5"/>

        <rect x="312" y="373" width="356" height="50" rx="8" fill="#08101c" stroke="#38bdf8"/>
        <text x="490" y="394" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="800">In-Row CDU (600 kW+) 红蓝并联液冷干管</text>
        <text x="490" y="413" text-anchor="middle" fill="#7dd3fc" font-size="10.5" font-family="monospace">蓝管 25–45°C 并联进液 · 红管 40–48°C 并联回液 (~255 kW DLC)</text>

        <text x="30" y="454" fill="#94a3b8" font-size="11" font-family="monospace">* 双机柜合计：144× B300 GPU · 72× Grace CPU · 2.88 ExaFLOPS FP4 · 41.4 TB HBM3e · 115.2 Tb/s 跨柜带宽。</text>
      </svg>`;
    }

    if (id === 'superpod_su') {
      return `
      <svg viewBox="0 0 980 465" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
        <text x="490" y="24" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="800">NVIDIA DGX SuperPOD 官方 1 SU (8 柜 / 576 GPU / 1.2 MW) 完整五网架构 (RA Fig. 8, 12, 16)</text>
        <text x="490" y="42" text-anchor="middle" fill="#94a3b8" font-size="10.5">可沿两层 Fat-Tree 平滑扩至 16 SU = 128 机柜 = 9,216 GPUs (128× IB Leaf + 72× IB Spine)</text>

        <!-- TOP: IB Spine Layer (for 2–16 SUs) -->
        <rect x="26" y="56" width="510" height="50" rx="8" fill="#091f2b" stroke="#00f5d4" stroke-width="1.6"/>
        <text x="281" y="76" text-anchor="middle" fill="#00f5d4" font-size="12" font-weight="800">Quantum-X800 IB Spine 层 (多 SU 跨单元扩展: 8 / 18 / 36 / 72 台)</text>
        <text x="281" y="94" text-anchor="middle" fill="#cbd5e1" font-size="10" font-family="monospace">Q3400-RD (144口 800G XDR) · 自适应路由 AR · SHARP · SHIELD 动态自愈</text>

        <!-- TOP RIGHT: Customer Edge + BMS + OOB Spine -->
        <rect x="556" y="56" width="398" height="50" rx="8" fill="#1e132e" stroke="#a855f7" stroke-width="1.6"/>
        <text x="755" y="76" text-anchor="middle" fill="#d8b4fe" font-size="11.5" font-weight="800">客户边缘上联 (≥2×100GbE DR1 · eBGP + VTEP)</text>
        <text x="755" y="94" text-anchor="middle" fill="#cbd5e1" font-size="10" font-family="monospace">宣告 In-Band / OOB / 机房 BMS 电力液冷遥测路由</text>

        <!-- MIDDLE LEFT: 1 SU Compute IB Leaf Layer (8x Q3400-RD across 4 Rails) -->
        <rect x="26" y="130" width="510" height="88" rx="9" fill="#0a241b" stroke="#76b900" stroke-width="1.8"/>
        <text x="281" y="150" text-anchor="middle" fill="#95e600" font-size="12" font-weight="800">1 SU 计算叶交换层：8× Q3400-RD (4 条 Rail × 每 Rail 2 台 Leaf) + 2× C-UFM</text>
        ${[0, 1, 2, 3].map((r) => {
          const rx = 40 + r * 122;
          return `
            <rect x="${rx}" y="160" width="112" height="46" rx="6" fill="#102e1a" stroke="#76b900"/>
            <text x="${rx + 56}" y="179" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">Rail ${r + 1}</text>
            <text x="${rx + 56}" y="196" text-anchor="middle" fill="#86efac" font-size="9.5" font-family="monospace">2× Q3400-RD</text>
          `;
        }).join('')}

        <!-- MIDDLE RIGHT: Spectrum-4 Ethernet Fabric (Storage + In-Band + OOB) -->
        <rect x="556" y="130" width="398" height="88" rx="9" fill="#12182b" stroke="#38bdf8" stroke-width="1.8"/>
        <text x="755" y="150" text-anchor="middle" fill="#7dd3fc" font-size="12" font-weight="800">Spectrum-4 SN5600D (64×800G) + SN2201 OOB</text>
        <rect x="570" y="160" width="118" height="46" rx="6" fill="#1d1130" stroke="#a855f7"/>
        <text x="629" y="179" text-anchor="middle" fill="#e9d5ff" font-size="10.5" font-weight="800">4× Compute Leaf</text>
        <text x="629" y="196" text-anchor="middle" fill="#c084fc" font-size="9" font-family="monospace">24×400G (1:3收敛)</text>

        <rect x="696" y="160" width="120" height="46" rx="6" fill="#122838" stroke="#38bdf8"/>
        <text x="756" y="179" text-anchor="middle" fill="#e0f2fe" font-size="10.5" font-weight="800">2+ Storage Leaf</text>
        <text x="756" y="196" text-anchor="middle" fill="#7dd3fc" font-size="9" font-family="monospace">72×400G 无阻塞</text>

        <rect x="824" y="160" width="118" height="46" rx="6" fill="#182230" stroke="#94a3b8"/>
        <text x="883" y="179" text-anchor="middle" fill="#f1f5f9" font-size="10.5" font-weight="800">2 Mgmt + 2 OOB</text>
        <text x="883" y="196" text-anchor="middle" fill="#cbd5e1" font-size="9" font-family="monospace">SN2201 VXLAN汇聚</text>

        <!-- Vertical interconnect lines -->
        <line x1="281" y1="106" x2="281" y2="130" stroke="#00f5d4" stroke-width="2.5"/>
        <line x1="755" y1="106" x2="755" y2="130" stroke="#a855f7" stroke-width="2.5"/>
        <line x1="281" y1="218" x2="281" y2="256" stroke="#95e600" stroke-width="3"/>
        <line x1="629" y1="218" x2="629" y2="256" stroke="#a855f7" stroke-width="2.5"/>
        <line x1="756" y1="218" x2="756" y2="334" stroke="#38bdf8" stroke-width="2.5"/>
        <line x1="883" y1="218" x2="883" y2="334" stroke="#94a3b8" stroke-width="2"/>

        <!-- BOTTOM LEFT: 8x DGX GB300 NVL72 Racks (1 SU = 576 GPUs) -->
        <rect x="26" y="256" width="630" height="168" rx="10" fill="#0d1b14" stroke="#76b900" stroke-width="2"/>
        <text x="341" y="278" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800">1 Scalable Unit (1 SU) = 8× DGX GB300 NVL72 机柜 (576 GPU · 144 托盘 · 1.2 MW)</text>
        ${[1, 2, 3, 4, 5, 6, 7, 8].map((rk) => {
          const x = 40 + (rk - 1) * 76;
          return `
            <rect x="${x}" y="290" width="66" height="68" rx="6" fill="#132b1c" stroke="#4d7c0f"/>
            <text x="${x + 33}" y="313" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="800">Rack #${rk}</text>
            <text x="${x + 33}" y="330" text-anchor="middle" fill="#95e600" font-size="9" font-family="monospace">72 B300</text>
            <text x="${x + 33}" y="346" text-anchor="middle" fill="#fb923c" font-size="8.5" font-family="monospace">130TB/s</text>
          `;
        }).join('')}

        <!-- BF3240 Dedicated Port Split Callout inside SU box (RA Figure 16) -->
        <rect x="40" y="368" width="602" height="44" rx="7" fill="#08121f" stroke="#38bdf8"/>
        <text x="341" y="387" text-anchor="middle" fill="#7dd3fc" font-size="10.8" font-weight="800">官方 Figure 16 · 每托盘 BlueField-3 (BF3240) 严格分口隔离（不做 Bond 绑定）：</text>
        <text x="341" y="404" text-anchor="middle" fill="#e2e8f0" font-size="10" font-family="monospace">口1: 专供 400Gbps (/31) RoCEv2 高性能存储 → TOR1 │ 口2: 专供 ≥200Gbps (Access) 带内管理/NFS → TOR2</text>

        <!-- BOTTOM RIGHT: Storage Tiers (HPS + NFS + Management/UFM/NMX-M) -->
        <rect x="676" y="334" width="278" height="90" rx="9" fill="#161226" stroke="#a855f7" stroke-width="1.8"/>
        <text x="815" y="356" text-anchor="middle" fill="#e9d5ff" font-size="12" font-weight="800">双层认证存储 &amp; 管控节点</text>
        <text x="815" y="375" text-anchor="middle" fill="#00f5d4" font-size="10" font-family="monospace">HPS (RoCEv2): 1 SU 90–280 GB/s 读</text>
        <text x="815" y="392" text-anchor="middle" fill="#c084fc" font-size="10" font-family="monospace">User NFS (≥100G DR1): Home / 日志 / HA</text>
        <text x="815" y="410" text-anchor="middle" fill="#95e600" font-size="9.5" font-family="monospace">BCM · Run:ai · UFM (IB) · NMX-M (NVL)</text>

        <text x="26" y="450" fill="#94a3b8" font-size="10.5" font-family="monospace">来源：NVIDIA 官方参考架构《dgx-spod-gb300-ra.pdf》(36页) · 1 SU 单柜内 MN-NVL 由 NMX-M 管理，IB 由 UFM Enterprise 管理。</text>
      </svg>`;
    }

    if (id === 'pcie_cx8') {
      return `
      <svg viewBox="0 0 980 465" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="p-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8"/>
          </marker>
          <marker id="p-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#95e600"/>
          </marker>
          <marker id="p-gold" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#facc15"/>
          </marker>
        </defs>

        <text x="490" y="28" text-anchor="middle" fill="#f8fafc" font-size="14.5" font-weight="800">单块 Bianca 主板内部：ConnectX-8 内置 48-Lane PCIe Gen6 交换机 + GPUDirect 全通路</text>
        <text x="490" y="47" text-anchor="middle" fill="#94a3b8" font-size="11">1U 托盘含 2 组对称结构 · CX-8 直接取代传统外置 Broadcom PCIe Switch 芯片</text>

        <!-- Grace CPU -->
        <rect x="30" y="84" width="176" height="148" rx="10" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
        <text x="118" y="118" text-anchor="middle" fill="#fff" font-size="13.5" font-weight="800">NVIDIA Grace CPU</text>
        <text x="118" y="138" text-anchor="middle" fill="#38bdf8" font-size="11" font-family="monospace">72核 Arm Neoverse V2</text>
        <text x="118" y="162" text-anchor="middle" fill="#c084fc" font-size="11" font-family="monospace" font-weight="700">480GB LPDDR5X ECC</text>
        <text x="118" y="180" text-anchor="middle" fill="#a855f7" font-size="10.5" font-family="monospace">384 GB/s 聚合总线</text>
        <text x="118" y="206" text-anchor="middle" fill="#94a3b8" font-size="10">负责调度/控制面，不卡数据面</text>

        <!-- B300 GPU 0 & 1 -->
        <rect x="296" y="72" width="212" height="86" rx="10" fill="#0f2918" stroke="#76b900" stroke-width="2"/>
        <text x="402" y="96" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">Blackwell Ultra B300 GPU 0</text>
        <text x="402" y="115" text-anchor="middle" fill="#00f5d4" font-size="9.5" font-family="monospace" font-weight="700">288GB HBM3e(8TB/s) · 800GB/s 解压</text>
        <text x="402" y="135" text-anchor="middle" fill="#facc15" font-size="9.2" font-family="monospace">PCIe6 x16 · NVLink5 (1800GB/s双)</text>

        <rect x="296" y="176" width="212" height="86" rx="10" fill="#0f2918" stroke="#76b900" stroke-width="2"/>
        <text x="402" y="200" text-anchor="middle" fill="#fff" font-size="13" font-weight="800">Blackwell Ultra B300 GPU 1</text>
        <text x="402" y="219" text-anchor="middle" fill="#00f5d4" font-size="9.5" font-family="monospace" font-weight="700">288GB HBM3e(8TB/s) · 800GB/s 解压</text>
        <text x="402" y="239" text-anchor="middle" fill="#facc15" font-size="9.2" font-family="monospace">PCIe6 x16 · NVLink5 (1800GB/s双)</text>

        <!-- NVLink-C2C Grace <-> GPU 0 & 1 -->
        <line x1="206" y1="130" x2="296" y2="115" stroke="#95e600" stroke-width="2.6" marker-start="url(#p-green)" marker-end="url(#p-green)"/>
        <text x="250" y="108" text-anchor="middle" fill="#95e600" font-size="10" font-family="monospace" font-weight="800">450GB/s* C2C</text>
        <line x1="206" y1="188" x2="296" y2="215" stroke="#95e600" stroke-width="2.6" marker-start="url(#p-green)" marker-end="url(#p-green)"/>
        <text x="250" y="220" text-anchor="middle" fill="#95e600" font-size="10" font-family="monospace" font-weight="800">450GB/s* C2C</text>

        <!-- 2x ConnectX-8 SuperNIC with Integrated 48-lane PCIe Gen6 Switch -->
        <rect x="614" y="72" width="206" height="86" rx="10" fill="#0b2238" stroke="#38bdf8" stroke-width="2.2"/>
        <text x="717" y="95" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">ConnectX-8 SuperNIC #0</text>
        <text x="717" y="114" text-anchor="middle" fill="#38bdf8" font-size="10.5" font-family="monospace" font-weight="800">内置 48-Lane PCIe Gen6 交换</text>
        <text x="717" y="132" text-anchor="middle" fill="#7dd3fc" font-size="10" font-family="monospace">800G OSFP (100单 / 200双 GB/s)</text>
        <text x="717" y="148" text-anchor="middle" fill="#94a3b8" font-size="9.5">SHARP v4 · 自适应路由 · 线速加密</text>

        <rect x="614" y="176" width="206" height="86" rx="10" fill="#0b2238" stroke="#38bdf8" stroke-width="2.2"/>
        <text x="717" y="199" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">ConnectX-8 SuperNIC #1</text>
        <text x="717" y="218" text-anchor="middle" fill="#38bdf8" font-size="10.5" font-family="monospace" font-weight="800">内置 48-Lane PCIe Gen6 交换</text>
        <text x="717" y="236" text-anchor="middle" fill="#7dd3fc" font-size="10" font-family="monospace">800G OSFP (100单 / 200双 GB/s)</text>
        <text x="717" y="252" text-anchor="middle" fill="#94a3b8" font-size="9.5">SHARP v4 · 自适应路由 · 线速加密</text>

        <!-- PCIe Gen6 x16 Direct GPU <-> CX-8 (128单 / 256双 GB/s) -->
        <line x1="508" y1="115" x2="614" y2="115" stroke="#38bdf8" stroke-width="3" marker-start="url(#p-cyan)" marker-end="url(#p-cyan)"/>
        <text x="561" y="102" text-anchor="middle" fill="#38bdf8" font-size="10" font-family="monospace" font-weight="800">PCIe Gen6 x16</text>
        <text x="561" y="132" text-anchor="middle" fill="#7dd3fc" font-size="9.5" font-family="monospace">128单 / 256双 GB/s</text>

        <line x1="508" y1="219" x2="614" y2="219" stroke="#38bdf8" stroke-width="3" marker-start="url(#p-cyan)" marker-end="url(#p-cyan)"/>
        <text x="561" y="206" text-anchor="middle" fill="#38bdf8" font-size="10" font-family="monospace" font-weight="800">PCIe Gen6 x16</text>
        <text x="561" y="236" text-anchor="middle" fill="#7dd3fc" font-size="9.5" font-family="monospace">128单 / 256双 GB/s</text>

        <!-- External 800G Fabric on Far Right -->
        <line x1="820" y1="115" x2="868" y2="115" stroke="#00f5d4" stroke-width="3" marker-end="url(#p-cyan)"/>
        <line x1="820" y1="219" x2="868" y2="219" stroke="#00f5d4" stroke-width="3" marker-end="url(#p-cyan)"/>
        <rect x="868" y="84" width="90" height="168" rx="9" fill="#071e24" stroke="#00f5d4" stroke-width="1.8"/>
        <text x="913" y="140" text-anchor="middle" fill="#00f5d4" font-size="11.5" font-weight="800">Quantum</text>
        <text x="913" y="158" text-anchor="middle" fill="#00f5d4" font-size="11.5" font-weight="800">X800 IB</text>
        <text x="913" y="178" text-anchor="middle" fill="#94a3b8" font-size="9.5">或 Spectrum-X</text>
        <text x="913" y="198" text-anchor="middle" fill="#e2e8f0" font-size="10" font-family="monospace">800G/口</text>

        <!-- Bottom: 4x E1.S NVMe SSDs + BlueField-3 DPU attached to CX-8 PCIe Switch -->
        <rect x="556" y="314" width="264" height="74" rx="10" fill="#1e190b" stroke="#facc15" stroke-width="1.8"/>
        <text x="688" y="338" text-anchor="middle" fill="#fde047" font-size="12" font-weight="800">4× 前端 E1.S NVMe SSD (PCIe Gen5 x4)</text>
        <text x="688" y="357" text-anchor="middle" fill="#e2e8f0" font-size="10.5" font-family="monospace">单盘 16单/32双 GB/s · 直连 CX-8 下行口</text>
        <text x="688" y="376" text-anchor="middle" fill="#fef08a" font-size="10">★ GPUDirect Storage (GDS): SSD → CX-8 → B300 零CPU拷贝</text>

        <line x1="717" y1="262" x2="717" y2="314" stroke="#facc15" stroke-width="2.5" marker-start="url(#p-gold)" marker-end="url(#p-gold)"/>

        <!-- Highlighted GPUDirect RDMA & GDS Shortcut Banner -->
        <rect x="30" y="314" width="490" height="74" rx="10" fill="#0c1522" stroke="#38bdf8" stroke-dasharray="5 3" stroke-width="1.5"/>
        <text x="48" y="338" fill="#38bdf8" font-size="12" font-weight="800">⚡ GPUDirect RDMA (跨机直通) 与 GPUDirect Storage (GDS)</text>
        <text x="48" y="359" fill="#cbd5e1" font-size="11">• <tspan fill="#00f5d4" font-weight="700">GPUDirect RDMA</tspan>：远端 800G 梯度包 → CX-8 → PCIe Gen6 x16 → 直写 B300 HBM3e</text>
        <text x="48" y="378" fill="#cbd5e1" font-size="11">• <tspan fill="#fde047" font-weight="700">GPUDirect Storage</tspan>：E1.S 压缩语料 → CX-8 内置交换 → B300 800GB/s 硬件解压引擎</text>

        <!-- BlueField-3 note -->
        <rect x="30" y="404" width="928" height="44" rx="8" fill="rgba(168,85,247,0.12)" stroke="#a855f7" stroke-width="1.3"/>
        <text x="494" y="431" text-anchor="middle" fill="#e9d5ff" font-size="11.5">另配 <tspan fill="#c084fc" font-weight="800">BlueField-3 DPU (双口 400G)</tspan> 专职南北向存储/安全/VPC 隔离，以及 <tspan fill="#95e600" font-weight="800">1× 内部 M.2 OS 系统盘</tspan>，实现计算、存储、管理三网彻底解耦。</text>
      </svg>`;
    }

    if (id === 'simulator') {
      const flows = {
        gds: {
          title: '场景 ①：大模型权重加载 & GPUDirect Storage (GDS) 极速推理',
          summary: 'E1.S NVMe (PCIe5 x4) → CX-8 内置 PCIe6 交换机 → B300 800GB/s 硬件解压引擎 → 288GB HBM3e (8 TB/s) ↔ 双硅片 NV-HBI (10 TB/s) + 2× Attention SFU',
          latency: '数据直通 HBM3e 绕过 Grace CPU 内存拷贝，权重冷启动提速 3–5×',
          activeNodes: ['ssd', 'cx8', 'b300_a', 'hbm'],
          activeEdges: ['ssd_cx8', 'cx8_b300a', 'b300a_hbm']
        },
        moe: {
          title: '场景 ②：整柜 72-GPU MoE Expert All-to-All (柜内 NVLink 5)',
          summary: 'B300 GPU 0 ↔ 背部 5,184 根无源铜缆 (1,800 GB/s 双向) ↔ 18× 第五代 NVSwitch (SHARP v4 硬件归约 · 130 TB/s 双向) ↔ 柜内其余 71 颗 B300 GPU',
          latency: '亚微秒级零光电转换延迟，72 颗 GPU 共享 20.7 TB HBM3e 统一显存池',
          activeNodes: ['b300_a', 'nvswitch', 'b300_b', 'hbm'],
          activeEdges: ['b300a_hbm', 'b300a_nvsw', 'nvsw_b300b']
        },
        allreduce: {
          title: '场景 ③：双机柜 144-GPU 跨柜 AllReduce 分布式训练 (GPUDirect RDMA)',
          summary: '机柜#1 B300 → PCIe Gen6 x16 (256 GB/s 双) → ConnectX-8 (800G OSFP) → 顶部 4-Rail 光纤 → Quantum-X800 Q3400 (SHARP v4 跨柜归约) → 机柜#2 B300',
          latency: '1-Hop 轨道对齐无阻塞跨柜，双柜对传 57.6 单 / 115.2 双 Tb/s',
          activeNodes: ['b300_a', 'cx8', 'q3400', 'rack2'],
          activeEdges: ['cx8_b300a', 'cx8_q3400', 'q3400_rack2']
        },
        ckpt: {
          title: '场景 ④：万亿参数 Checkpoint 异步落盘 (Grace + BlueField-3 卸载)',
          summary: 'B300 HBM3e → NVLink-C2C (450 GB/s 双/卡) → Grace 480GB LPDDR5X (异步秒级快照，GPU 立刻恢复训练！) → BlueField-3 DPU (双口 400G 硬件加密/压缩) → Spectrum-X 并行全闪存储',
          latency: 'GPU 暂停时间缩短至秒级，后台由 Grace + DPU 异步写入并行文件系统',
          activeNodes: ['hbm', 'b300_a', 'grace', 'bf3', 'storage'],
          activeEdges: ['b300a_hbm', 'b300a_grace', 'grace_bf3', 'bf3_storage']
        }
      };
      const cur = flows[activeFlow] || flows.moe;
      const isN = (k) => cur.activeNodes.includes(k);
      const isE = (k) => cur.activeEdges.includes(k);

      return `
      <div class="sim-controls">
        <button class="sim-btn${activeFlow === 'gds' ? ' active' : ''}" data-flow="gds">① GDS 权重加载与推理</button>
        <button class="sim-btn${activeFlow === 'moe' ? ' active' : ''}" data-flow="moe">② 72-GPU 柜内 MoE (NVLink 5)</button>
        <button class="sim-btn${activeFlow === 'allreduce' ? ' active' : ''}" data-flow="allreduce">③ 144-GPU 跨柜 AllReduce (CX-8)</button>
        <button class="sim-btn${activeFlow === 'ckpt' ? ' active' : ''}" data-flow="ckpt">④ Checkpoint 异步落盘 (BF-3)</button>
      </div>
      <svg viewBox="0 0 980 370" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
        <!-- Edges (Inactive dim vs Active glowing animated dash!) -->
        <line x1="150" y1="92" x2="275" y2="92" class="${isE('b300a_hbm') ? 'flow-edge cyan' : 'idle-edge'}"/>
        <line x1="390" y1="138" x2="390" y2="225" class="${isE('b300a_nvsw') ? 'flow-edge orange' : 'idle-edge'}"/>
        <line x1="505" y1="265" x2="620" y2="265" class="${isE('nvsw_b300b') ? 'flow-edge orange' : 'idle-edge'}"/>
        <line x1="330" y1="138" x2="180" y2="225" class="${isE('b300a_grace') ? 'flow-edge green' : 'idle-edge'}"/>
        <line x1="150" y1="305" x2="150" y2="335" class="${isE('grace_bf3') ? 'flow-edge purple' : 'idle-edge'}"/>
        <line x1="255" y1="312" x2="620" y2="338" class="${isE('bf3_storage') ? 'flow-edge purple' : 'idle-edge'}"/>

        <line x1="505" y1="92" x2="615" y2="92" class="${isE('cx8_b300a') ? 'flow-edge cyan' : 'idle-edge'}"/>
        <line x1="705" y1="138" x2="705" y2="182" class="${isE('ssd_cx8') ? 'flow-edge gold' : 'idle-edge'}"/>
        <line x1="795" y1="92" x2="848" y2="92" class="${isE('cx8_q3400') ? 'flow-edge cyan' : 'idle-edge'}"/>
        <line x1="905" y1="138" x2="905" y2="225" class="${isE('q3400_rack2') ? 'flow-edge cyan' : 'idle-edge'}"/>

        <!-- Nodes -->
        <g class="${isN('hbm') ? 'sim-node active' : 'sim-node'}">
          <rect x="24" y="54" width="128" height="76" rx="9" fill="#072227" stroke="#00f5d4" stroke-width="2"/>
          <text x="88" y="84" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">288GB HBM3e</text>
          <text x="88" y="105" text-anchor="middle" fill="#00f5d4" font-size="10.5" font-family="monospace">8 TB/s 显存总线</text>
        </g>

        <g class="${isN('b300_a') ? 'sim-node active' : 'sim-node'}">
          <rect x="275" y="46" width="230" height="92" rx="10" fill="#102b19" stroke="#76b900" stroke-width="2.2"/>
          <text x="390" y="75" text-anchor="middle" fill="#fff" font-size="13.5" font-weight="800">B300 Ultra GPU (机柜#1)</text>
          <text x="390" y="96" text-anchor="middle" fill="#95e600" font-size="10.5" font-family="monospace">15稠/20稀 PF FP4 · 10 TB/s 双芯</text>
          <text x="390" y="116" text-anchor="middle" fill="#facc15" font-size="10" font-family="monospace">800GB/s 解压 · 2× Attention SFU</text>
        </g>

        <g class="${isN('cx8') ? 'sim-node active' : 'sim-node'}">
          <rect x="615" y="48" width="180" height="88" rx="10" fill="#0a2036" stroke="#38bdf8" stroke-width="2.2"/>
          <text x="705" y="76" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">ConnectX-8 SuperNIC</text>
          <text x="705" y="96" text-anchor="middle" fill="#38bdf8" font-size="10.5" font-family="monospace">内置 48-Lane PCIe6 交换</text>
          <text x="705" y="116" text-anchor="middle" fill="#7dd3fc" font-size="10" font-family="monospace">800G OSFP · RDMA/GDS</text>
        </g>

        <g class="${isN('q3400') ? 'sim-node active' : 'sim-node'}">
          <rect x="848" y="54" width="112" height="84" rx="9" fill="#071e26" stroke="#00f5d4" stroke-width="2"/>
          <text x="904" y="84" text-anchor="middle" fill="#00f5d4" font-size="12" font-weight="800">Q3400 800G</text>
          <text x="904" y="103" text-anchor="middle" fill="#e2e8f0" font-size="10" font-family="monospace">144口 · SHARP v4</text>
          <text x="904" y="122" text-anchor="middle" fill="#94a3b8" font-size="9.5">4-Rail 1-Hop</text>
        </g>

        <g class="${isN('ssd') ? 'sim-node active' : 'sim-node'}">
          <rect x="630" y="180" width="150" height="50" rx="8" fill="#211b09" stroke="#facc15" stroke-width="1.8"/>
          <text x="705" y="201" text-anchor="middle" fill="#fde047" font-size="11" font-weight="800">E1.S NVMe SSD (×8)</text>
          <text x="705" y="219" text-anchor="middle" fill="#cbd5e1" font-size="9.5" font-family="monospace">PCIe Gen5 x4 · GDS 直通</text>
        </g>

        <g class="${isN('grace') ? 'sim-node active' : 'sim-node'}">
          <rect x="44" y="225" width="212" height="80" rx="9" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
          <text x="150" y="253" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">Grace CPU + 480GB LPDDR5X</text>
          <text x="150" y="273" text-anchor="middle" fill="#95e600" font-size="10.5" font-family="monospace">NVLink-C2C 450 GB/s* / 卡</text>
          <text x="150" y="292" text-anchor="middle" fill="#c084fc" font-size="10" font-family="monospace">384 GB/s ECC 异步快照缓冲</text>
        </g>

        <g class="${isN('nvswitch') ? 'sim-node active' : 'sim-node'}">
          <rect x="295" y="225" width="210" height="80" rx="9" fill="#261709" stroke="#f97316" stroke-width="2"/>
          <text x="400" y="253" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">18× NVSwitch 5 (5,184铜缆)</text>
          <text x="400" y="273" text-anchor="middle" fill="#fb923c" font-size="10.5" font-family="monospace">单卡 1,800 GB/s* · 整柜 130 TB/s*</text>
          <text x="400" y="292" text-anchor="middle" fill="#fed7aa" font-size="9.5">SHARP v4 柜内硬件归约</text>
        </g>

        <g class="${isN('b300_b') ? 'sim-node active' : 'sim-node'}">
          <rect x="620" y="238" width="166" height="58" rx="9" fill="#102b19" stroke="#76b900" stroke-width="2"/>
          <text x="703" y="263" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">柜内其余 71× B300</text>
          <text x="703" y="282" text-anchor="middle" fill="#95e600" font-size="10" font-family="monospace">共享 20.7 TB HBM3e</text>
        </g>

        <g class="${isN('rack2') ? 'sim-node active' : 'sim-node'}">
          <rect x="844" y="225" width="118" height="80" rx="9" fill="#102b19" stroke="#76b900" stroke-width="2"/>
          <text x="903" y="255" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">机柜 #2</text>
          <text x="903" y="274" text-anchor="middle" fill="#95e600" font-size="10.5" font-family="monospace">72× B300 GPU</text>
          <text x="903" y="293" text-anchor="middle" fill="#7dd3fc" font-size="9.5">合计 144 GPU</text>
        </g>

        <g class="${isN('bf3') ? 'sim-node active' : 'sim-node'}">
          <rect x="44" y="322" width="212" height="40" rx="8" fill="#1d102b" stroke="#a855f7" stroke-width="1.8"/>
          <text x="150" y="346" text-anchor="middle" fill="#e9d5ff" font-size="11" font-weight="800">BlueField-3 DPU (双口 400G 卸载)</text>
        </g>

        <g class="${isN('storage') ? 'sim-node active' : 'sim-node'}">
          <rect x="620" y="318" width="342" height="44" rx="8" fill="#1d102b" stroke="#a855f7" stroke-width="1.8"/>
          <text x="791" y="344" text-anchor="middle" fill="#e9d5ff" font-size="11.5" font-weight="800">Spectrum-X SN5600 → 并行全闪存储 (WEKA/Lustre)</text>
        </g>
      </svg>
      <div class="sim-summary-box">
        <div class="sim-sum-title">${cur.title}</div>
        <div class="sim-sum-path">${cur.summary}</div>
        <div class="sim-sum-lat">✓ ${cur.latency}</div>
      </div>`;
    }

    // Tab 3: Direct comparison of the NVL4 diagram the user uploaded vs GB300 NVL72!
    return `
      <svg viewBox="0 0 980 465" class="topo-svg" xmlns="http://www.w3.org/2000/svg">
        <!-- LEFT SIDE: NVL4 (User's Reference Diagram) -->
        <rect x="16" y="16" width="460" height="404" rx="12" fill="rgba(15,23,36,0.75)" stroke="#64748b" stroke-width="1.5"/>
        <text x="246" y="44" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="800">GB200 / GB300 NVL4 (4卡全互连直连型)</text>
        <text x="246" y="64" text-anchor="middle" fill="#94a3b8" font-size="11">独立 4-GPU 封闭域 · 无 NVSwitch · PCB 硬桥全互连</text>

        <!-- CPU 1 <-> CPU 2 300GB/s -->
        <path d="M 76 168 L 76 92 L 416 92 L 416 168" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
        <rect x="196" y="79" width="100" height="24" rx="5" fill="#08121f" stroke="#38bdf8"/>
        <text x="246" y="95" text-anchor="middle" fill="#7dd3fc" font-size="12" font-family="monospace" font-weight="800">300 GB/s*</text>

        <!-- Grace 1 & Grace 2 -->
        <rect x="34" y="168" width="84" height="128" rx="8" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
        <text x="76" y="226" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">Grace</text>
        <text x="76" y="244" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="800">CPU 1</text>

        <rect x="374" y="168" width="84" height="128" rx="8" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
        <text x="416" y="226" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">Grace</text>
        <text x="416" y="244" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="800">CPU 2</text>

        <!-- 450GB/s CPU-GPU links -->
        <line x1="118" y1="196" x2="176" y2="176" stroke="#38bdf8" stroke-width="2.5"/>
        <line x1="118" y1="268" x2="176" y2="288" stroke="#38bdf8" stroke-width="2.5"/>
        <text x="146" y="176" text-anchor="middle" fill="#93c5fd" font-size="10.5" font-family="monospace" font-weight="700">450GB/s*</text>
        <text x="146" y="294" text-anchor="middle" fill="#93c5fd" font-size="10.5" font-family="monospace" font-weight="700">450GB/s*</text>

        <line x1="316" y1="176" x2="374" y2="196" stroke="#38bdf8" stroke-width="2.5"/>
        <line x1="316" y1="288" x2="374" y2="268" stroke="#38bdf8" stroke-width="2.5"/>
        <text x="346" y="176" text-anchor="middle" fill="#93c5fd" font-size="10.5" font-family="monospace" font-weight="700">450GB/s*</text>
        <text x="346" y="294" text-anchor="middle" fill="#93c5fd" font-size="10.5" font-family="monospace" font-weight="700">450GB/s*</text>

        <!-- Direct 600GB/s 4-GPU Full Mesh (incl. diagonals!) -->
        <line x1="204" y1="196" x2="204" y2="268" stroke="#95e600" stroke-width="2.5"/>
        <line x1="288" y1="196" x2="288" y2="268" stroke="#95e600" stroke-width="2.5"/>
        <line x1="232" y1="172" x2="260" y2="172" stroke="#95e600" stroke-width="2.5"/>
        <line x1="232" y1="292" x2="260" y2="292" stroke="#95e600" stroke-width="2.5"/>
        <line x1="226" y1="194" x2="266" y2="270" stroke="#95e600" stroke-width="2"/>
        <line x1="266" y1="194" x2="226" y2="270" stroke="#95e600" stroke-width="2"/>

        ${[
          { x: 176, y: 148, t: 'GPU 0' },
          { x: 260, y: 148, t: 'GPU 2' },
          { x: 176, y: 268, t: 'GPU 1' },
          { x: 260, y: 268, t: 'GPU 3' }
        ].map((g) => `
          <rect x="${g.x}" y="${g.y}" width="56" height="48" rx="6" fill="#13331c" stroke="#76b900" stroke-width="1.8"/>
          <text x="${g.x + 28}" y="${g.y + 28}" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">${g.t}</text>
        `).join('')}

        <rect x="200" y="218" width="92" height="24" rx="5" fill="#071307" stroke="#95e600"/>
        <text x="246" y="234" text-anchor="middle" fill="#95e600" font-size="11" font-family="monospace" font-weight="800">600 GB/s*</text>

        <text x="34" y="352" fill="#cbd5e1" font-size="11">• 单 GPU 1.8 TB/s 拆成 3 份 × <tspan fill="#95e600" font-weight="700">600 GB/s</tspan> 直连其余 3 卡</text>
        <text x="34" y="374" fill="#cbd5e1" font-size="11">• 两颗 Grace CPU 之间拉专用 <tspan fill="#38bdf8" font-weight="700">300 GB/s</tspan> 一致性通道</text>
        <text x="34" y="396" fill="#94a3b8" font-size="11">• 仅限单节点 4 卡域，适合中型风/液冷节点，无法扩至 72 卡</text>

        <!-- RIGHT SIDE: GB300 NVL72 -->
        <rect x="504" y="16" width="460" height="404" rx="12" fill="rgba(16,35,24,0.65)" stroke="#76b900" stroke-width="2"/>
        <text x="734" y="44" text-anchor="middle" fill="#95e600" font-size="14" font-weight="800">GB300 NVL72 (72卡机柜型 · 本3D模型架构)</text>
        <text x="734" y="64" text-anchor="middle" fill="#cbd5e1" font-size="11">整柜 72-GPU 统一交换域 · 9× NVSwitch 5 铜缆背板</text>

        <!-- Grace 1 & Grace 2 -->
        <rect x="522" y="102" width="84" height="114" rx="8" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
        <text x="564" y="154" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">Grace</text>
        <text x="564" y="172" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="800">CPU 1</text>

        <rect x="862" y="102" width="84" height="114" rx="8" fill="#0c2d48" stroke="#38bdf8" stroke-width="2"/>
        <text x="904" y="154" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="800">Grace</text>
        <text x="904" y="172" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="800">CPU 2</text>

        <line x1="606" y1="136" x2="664" y2="120" stroke="#95e600" stroke-width="2.5"/>
        <line x1="606" y1="184" x2="664" y2="198" stroke="#95e600" stroke-width="2.5"/>
        <text x="635" y="114" text-anchor="middle" fill="#95e600" font-size="10" font-family="monospace" font-weight="700">450GB/s*</text>
        <text x="635" y="212" text-anchor="middle" fill="#95e600" font-size="10" font-family="monospace" font-weight="700">450GB/s*</text>

        <line x1="804" y1="120" x2="862" y2="136" stroke="#95e600" stroke-width="2.5"/>
        <line x1="804" y1="198" x2="862" y2="184" stroke="#95e600" stroke-width="2.5"/>
        <text x="833" y="114" text-anchor="middle" fill="#95e600" font-size="10" font-family="monospace" font-weight="700">450GB/s*</text>
        <text x="833" y="212" text-anchor="middle" fill="#95e600" font-size="10" font-family="monospace" font-weight="700">450GB/s*</text>

        ${[
          { x: 664, y: 98, t: 'B300 0' },
          { x: 748, y: 98, t: 'B300 2' },
          { x: 664, y: 176, t: 'B300 1' },
          { x: 748, y: 176, t: 'B300 3' }
        ].map((g) => `
          <rect x="${g.x}" y="${g.y}" width="56" height="44" rx="6" fill="#13331c" stroke="#76b900" stroke-width="1.8"/>
          <text x="${g.x + 28}" y="${g.y + 26}" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="800">${g.t}</text>
        `).join('')}

        <!-- All 4 GPUs full 1,800 GB/s into NVSwitch 5 -->
        <line x1="692" y1="220" x2="692" y2="264" stroke="#f97316" stroke-width="3"/>
        <line x1="776" y1="220" x2="776" y2="264" stroke="#f97316" stroke-width="3"/>
        <rect x="652" y="230" width="164" height="22" rx="4" fill="#211206" stroke="#f97316"/>
        <text x="734" y="245" text-anchor="middle" fill="#fb923c" font-size="11" font-family="monospace" font-weight="800">每卡 1,800 GB/s* 全速直连</text>

        <rect x="546" y="264" width="376" height="58" rx="9" fill="#261709" stroke="#f97316" stroke-width="2"/>
        <text x="734" y="288" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">18× 第五代 NVSwitch (整柜 72 GPU 全互连)</text>
        <text x="734" y="308" text-anchor="middle" fill="#fb923c" font-size="11.5" font-family="monospace" font-weight="800">130 TB/s* 无阻塞交换 · 跨托盘亦享 1,800 GB/s*</text>

        <text x="522" y="352" fill="#e2e8f0" font-size="11">• 单 GPU 全部 <tspan fill="#fb923c" font-weight="700">1,800 GB/s</tspan> 汇入 NVSwitch（单对点带宽是 NVL4 的 3×）</text>
        <text x="522" y="374" fill="#e2e8f0" font-size="11">• 18 个托盘共 <tspan fill="#95e600" font-weight="700">72 颗 B300</tspan> 共享 20.7 TB HBM3e 统一高速内存池</text>
        <text x="522" y="396" fill="#7dd3fc" font-size="11">• 再经 72× ConnectX-8 (800G) 跨机柜扩展至 144+ GPU SuperPOD</text>

        <text x="20" y="448" fill="#94a3b8" font-size="11" font-family="monospace">* All bandwidth values are bidirectional (双向带宽). 每颗 Grace CPU 拥有 900 GB/s* NVLink-C2C，均分给所连的 2 颗 GPU (各 450 GB/s*)。</text>
      </svg>`;
  }

  function render() {
    containerEl.innerHTML = `
      <div class="topo-switch-bar">
        ${tabs.map((t) => `<button class="topo-tab-btn${t.id === active ? ' active' : ''}" data-topo="${t.id}">${t.label}</button>`).join('')}
      </div>
      <div class="topo-canvas-box">
        ${getSvg(active)}
      </div>
    `;
    containerEl.querySelectorAll('[data-topo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        active = btn.dataset.topo;
        render();
      });
    });
    containerEl.querySelectorAll('[data-flow]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFlow = btn.dataset.flow;
        render();
      });
    });
  }

  render();
}
