import * as THREE from 'three';

// 100% Verified Technical Dataset for Huawei Atlas 950 SuperPoD (8,192× Ascend 950DT)
// Sole numerical source of truth: data/hardware-new5-verified.json (huawei-atlas-950-superpod)
// - Total Scale: 160 Cabinets = 128 Liquid-Cooled Compute Cabinets (× 64 NPUs) + 32 Comms Cabinets (~1,000 m²)
// - Accelerators: 8,192× Ascend 950DT (Da Vinci v3, SIMD/SIMT dual programming model; TDP 官方未披露, 估测 ~600–700 W)
// - Host CPU: Huawei Kunpeng 950 (exact full-SuperPoD CPU count 官方未披露; UBMMU unifies NPU HBM + Host CPU memory)
// - Compute (100% Dense, zero 2:4 sparsity inflation):
//     * FP4/MXFP4: 2.0 PF/NPU (top bin 2,007 TF) → 128 PF/cab → 16.384 EF dec (16 EF bin headline) SuperPoD
//     * FP8/HiF8/MXFP8: 1.0 PF/NPU (top bin 1,034 TF) → 64 PF/cab → 8.192 EF dec (8 EF bin headline) SuperPoD
//     * BF16/FP16: ~500 TF/NPU (range 486–547 TF) → ~32 PF/cab → ~4.096 EF SuperPoD
// - Memory (Self-Developed HiZQ 2.0 HBM / 朱雀 HBM — explicitly distinct from air-cooled Atlas 650E 96 GB SKU):
//     * Per NPU: 144 GB HiZQ 2.0 @ 4.0 TB/s
//     * Per 64-NPU Cabinet: 9,216 GB = 9 TiB, 256 TB/s HBM BW
//     * Full 8,192-NPU SuperPoD: 1,179,648 GB = 1,152 TiB (headline 1,152 TB / 1.180 PB dec), 32,768 TB/s = 32.768 PB/s dec (32.0 PiB/s bin)
// - Scale-Up (UnifiedBus 2.0 / 灵衢 2.0 / UB-Mesh All-Optical Memory-Semantic Fabric, UBMMU, 2.1 µs across 8,192 NPUs):
//     * Per NPU silicon ceiling: 1.0 TB/s uni / 2.0 TB/s bi
//     * Per NPU cabinet port: 840 GB/s uni / 1,680 GB/s bi (0.84 / 1.68 TB/s)
//     * Per 64-NPU Cabinet (port): 53.76 TB/s uni / 107.52 TB/s bi
//     * Full SuperPoD: 8.192 PB/s uni / 16.384 PB/s bi dec (headline 16 PB/s bi / 16.0 PiB/s bin); port bi 13.763 PB/s dec
// - Scale-Out (UBoE / RoCE): 400 Gb/s uni / 800 Gb/s bi per NPU → 3,276.8 Tb/s uni (409.6 TB/s uni) SuperPoD
// - Power & Cooling: Liquid-cooled compute cabinets (~100 kW/cab class); full 160-cab MW: 官方未披露（按单柜 100 kW 级估算约 12–16+ MW）

export const ATLAS950_HIERARCHY = {
  superpod_hall: [
    { id: 'hall_left_wing', specKey: 'hall_left_wing', targetMode: 'compute_cab', name: '左翼 64× 液冷计算柜 (4 列×16柜)', uRange: '4,096× 950DT', color: '#e11d48', short: '8.192 EF FP4 · 576 TiB HiZQ 2.0 · 双击钻取单计算柜' },
    { id: 'hall_comms_spine', specKey: 'hall_comms_spine', targetMode: 'ub_mesh_node', name: '中央 32× 灵衢 UB 2.0 光通信柜', uRange: '2.1 µs 全光域', color: '#f97316', short: '2 列×16柜 · UB-Mesh 2.0 聚合 16.384 PB/s (标称 16 PB/s)' },
    { id: 'hall_right_wing', specKey: 'hall_right_wing', targetMode: 'compute_cab', name: '右翼 64× 液冷计算柜 (4 列×16柜)', uRange: '4,096× 950DT', color: '#e11d48', short: '8.192 EF FP4 · 576 TiB HiZQ 2.0 · 双击钻取单计算柜' },
    { id: 'hall_optical_bridges', specKey: 'hall_optical_bridges', targetMode: 'ub_mesh_node', name: '顶部全光 UB-Mesh 跨列主干桥架', uRange: '16 PB/s 双向', color: '#00f5d4', short: '全光互连 128 计算柜 ↔ 32 通信柜 · 单域 8,192 卡' },
    { id: 'hall_cdu_headers', specKey: 'hall_cdu_headers', targetMode: 'compute_cab', name: '128 计算柜全液冷列间供回水干管', uRange: '~100kW/柜级', color: '#38bdf8', short: '整套 160 柜功耗官方未披露（估算约 12–16+ MW）' }
  ],
  compute_cab: [
    { id: 'cab_drawers', specKey: 'cab_drawers', targetMode: 'ub_mesh_node', name: '8× 8卡液冷计算抽屉 (64× 950DT)', uRange: '128 PF FP4', color: '#e11d48', short: '64 PF FP8 · ~32 PF BF16 · 9 TiB HiZQ 2.0 · 256 TB/s' },
    { id: 'cab_ub2_backplane', specKey: 'cab_ub2_backplane', targetMode: 'ub_mesh_node', name: '柜背 UB 2.0 全光交换背板 & 顶部光脊', uRange: '107.52 TB/s双', color: '#00f5d4', short: '53.76单 / 107.52双 TB/s 柜口带宽 · 接入中央 32 通信柜' },
    { id: 'cab_cdu_manifold', specKey: 'cab_cdu_manifold', name: '机柜级 CDU & 蓝冷/红热不锈钢集管', uRange: '全直触液冷', color: '#38bdf8', short: '高密冷板 + 盲插快接头 · 承载 ~100 kW 级散热负荷' },
    { id: 'cab_power_shelf', specKey: 'cab_power_shelf', name: '~100 kW 级直流供电框 & 冗余母排', uRange: '~100 kW 级', color: '#f59e0b', short: '高密冗余供电模块 · 驱动 64 颗 950DT 与光引擎' }
  ],
  ub_mesh_node: [
    { id: 'node_950dt_array', specKey: 'node_950dt_array', name: '8× 满血昇腾 950DT (144 GB HiZQ 2.0)', uRange: '32 TB/s HBM', color: '#e11d48', short: '达芬奇 v3 · 144 GB @ 4.0 TB/s/卡 (区别于风冷 650E 96 GB!)' },
    { id: 'node_coldplates', specKey: 'node_coldplates', name: '8× 微通道紫铜直触液冷板模组', uRange: '直触液冷', color: '#38bdf8', short: '覆盖 8× 950DT 裸晶与 144 GB 朱雀 HBM 堆栈' },
    { id: 'node_kunpeng_ubmmu', specKey: 'node_kunpeng_ubmmu', name: '鲲鹏 950 主机域 & UBMMU 统一编址', uRange: '内存语义池', color: '#a855f7', short: '整超节点 CPU 确切数量官方未披露 · 与 HBM 统一编址' },
    { id: 'node_ub2_optics', specKey: 'node_ub2_optics', name: '前置 UB 2.0 全光引擎 & 400G UBoE/RoCE', uRange: '2.0 TB/s 硅上限', color: '#00f5d4', short: 'UB 2.0 (0.84/1.68 柜口) + 8× 400G UBoE/RoCE Scale-Out' }
  ],
  gen_evolution: [
    { id: 'evo_cm384', specKey: 'evo_cm384', name: '上代基准：CloudMatrix 384 (16 柜)', uRange: '384× 910C', color: '#f97316', short: '12 计算 + 4 总线柜 · 49.2 TB HBM · ~300 PF BF16' },
    { id: 'evo_atlas950', specKey: 'evo_atlas950', targetMode: 'superpod_hall', name: '本代旗舰：Atlas 950 SuperPoD (160 柜)', uRange: '8,192× 950DT', color: '#e11d48', short: '128 计算 + 32 通信柜 · 1,152 TiB HiZQ 2.0 · 16 EF FP4' },
    { id: 'evo_leap_bridge', specKey: 'evo_leap_bridge', name: '3D 代际跨越指标桥 (21.3× NPU · 23.4× 显存)', uRange: '10× 机柜规模', color: '#00f5d4', short: '384 → 8,192 NPU (+21.3×) · 49.2 TB → 1,152 TiB (+23.4×)' }
  ]
};

export const ATLAS950_SPECS = {
  hall_overview: {
    category: '160-CABINET ALL-OPTICAL SUPERPOD',
    title: '华为 Atlas 950 SuperPoD',
    subtitle: '128 液冷计算柜 + 32 灵衢 UB 2.0 通信柜 (~1,000 m²) · 8,192× 昇腾 950DT',
    specs: [
      { k: 'FP4 / MXFP4 稠密', v: '16 EF (16.384 EF十进制)' },
      { k: 'FP8 / HiF8 稠密', v: '8 EF (8.192 EF十进制)' },
      { k: 'BF16 / FP16 稠密', v: '~4.096 EF 稠密' },
      { k: '全局 HiZQ 2.0 显存', v: '1,152 TiB (32.768 PB/s)' },
      { k: '灵衢 UB 2.0 域带宽', v: '16 PB/s 双 (2.1 µs 时延)' },
      { k: '整套 160 柜功耗', v: '官方未披露 (估 12–16+ MW)' }
    ],
    desc: '华为 Atlas 950 SuperPoD 是面向万亿参数基础模型训推的 160 柜全光液冷超大规模超节点：占地约 1,000 m²，由 128 座 64 卡液冷计算柜与 32 座灵衢 2.0 光通信柜组成，将 8,192 颗满血 144 GB HiZQ 2.0 昇腾 950DT 融为单一 2.1 µs 内存语义域！支持 64 卡单柜 / 1,024 卡阶段阵列 / 8,192 卡完整超节点模块化部署。',
    actionLabel: '▣ 钻取单座 64卡液冷计算柜 (128 PF FP4)',
    actionMode: 'compute_cab',
    subparts: [
      { id: 'hall_left_wing', name: '128× 液冷计算柜 (左64 + 右64)', detail: '每柜 64× 950DT · 合计 8,192 NPU / 1,152 TiB', mode: 'compute_cab' },
      { id: 'hall_comms_spine', name: '32× 灵衢 UB 2.0 光通信柜', detail: 'UB-Mesh 2.0 全光交换脊 · 2.1 µs 跨 8,192 卡', mode: 'ub_mesh_node' },
      { id: 'hall_optical_bridges', name: '顶部全光 UB-Mesh 跨列主干桥架', detail: '8.19单 / 16.38双 PB/s 硅上限 (标称 16 PB/s)', mode: 'ub_mesh_node' },
      { id: 'hall_cdu_headers', name: '128 计算柜液冷分配干管 & CDU', detail: '单计算柜 ~100 kW 级 · 整套功耗官方未披露', mode: 'compute_cab' }
    ]
  },
  compute_cab_overview: {
    category: '64-NPU LIQUID-COOLED COMPUTE CABINET',
    title: '单座 64卡液冷计算柜 (8× 8卡抽屉)',
    subtitle: '64× 昇腾 950DT · 128 PF FP4 · 64 PF FP8 · 9 TiB HiZQ 2.0 · 256 TB/s HBM',
    specs: [
      { k: '单柜 NPU 数量', v: '64× 昇腾 950DT (8×8抽屉)' },
      { k: 'FP4 / FP8 稠密', v: '128 PF FP4 · 64 PF FP8' },
      { k: 'BF16 / FP16 稠密', v: '~32 PFLOPS 稠密' },
      { k: '单柜 HiZQ 2.0 显存', v: '9 TiB (9,216 GB) · 256 TB/s' },
      { k: '单柜 UB 2.0 柜口', v: '53.76单 / 107.52双 TB/s' },
      { k: '单柜液冷功耗等级', v: '~100 kW 级 (全直触液冷)' }
    ],
    desc: '单座 Atlas 950 液冷计算柜即是最小模块化算力单元（64× 昇腾 950DT）：8 层高密液冷抽屉垂直堆叠，背板与顶部通过高密 UB 2.0 光互连向上输出 53.76 TB/s 单向 / 107.52 TB/s 双向端口带宽，后部蓝冷/红热不锈钢集管与 CDU 承担约 100 kW 级散热负荷。',
    actionLabel: '❖ 拆解单层 8卡液冷抽屉 & UB 2.0 光引擎',
    actionMode: 'ub_mesh_node',
    subparts: [
      { id: 'cab_drawers', name: '8× 8卡昇腾 950DT 液冷抽屉', detail: '每层 8× 144 GB HiZQ 2.0 · 单柜合 64 卡 9 TiB' },
      { id: 'cab_ub2_backplane', name: '柜背 UB 2.0 全光交换背板', detail: '53.76单 / 107.52双 TB/s 柜口带宽' },
      { id: 'cab_cdu_manifold', name: '机柜 CDU & 蓝红不锈钢集管', detail: '高密直触冷板 + 盲插防滴漏快接头' },
      { id: 'cab_power_shelf', name: '~100 kW 级直流供电框', detail: '冗余母排驱动 64 颗 950DT 与全光模块' }
    ]
  },
  ub_mesh_node_overview: {
    category: '8× ASCEND 950DT LIQUID DRAWER & UB 2.0',
    title: '8卡昇腾 950DT 液冷抽屉 & UB 2.0 光引擎',
    subtitle: '满血 144 GB HiZQ 2.0 @ 4.0 TB/s/卡 (区别于风冷 Atlas 650E 96 GB) + 400G UBoE/RoCE',
    specs: [
      { k: '满血单卡显存', v: '144 GB HiZQ 2.0 (8卡 1,152 GB)' },
      { k: '单卡显存带宽', v: '4.0 TB/s (8卡聚合 32 TB/s)' },
      { k: '单卡稠密算力', v: '2.0 PF FP4 · 1.0 PF FP8' },
      { k: '单卡 UB 2.0 带宽', v: '1.0/2.0 硅上限 (0.84/1.68 柜口)' },
      { k: 'Scale-Out 网卡', v: '400单 / 800双 Gb/s per NPU' },
      { k: '芯片架构 & 精度', v: '达芬奇 v3 · MXFP4/HiF8/BF16' }
    ],
    desc: '本抽屉清晰呈现 Atlas 950 SuperPoD 的核心差异：搭载满血版 144 GB 自研朱雀 HiZQ 2.0 HBM（4.0 TB/s/卡，区别于风冷出货版 Atlas 650E 的 96 GB SKU！），配合达芬奇 v3 SIMD/SIMT 双模架构、UB 2.0 全光收发引擎及每卡 400G 单向 / 800G 双向 UBoE/RoCE Scale-Out 通道。',
    subparts: [
      { id: 'node_950dt_array', name: '8× 满血昇腾 950DT (144 GB HiZQ 2.0)', detail: '2.0 PF FP4 / 1.0 PF FP8 / ~500 TF BF16' },
      { id: 'node_coldplates', name: '8× 微通道紫铜直触液冷板', detail: '并联液冷 · 950DT TDP 官方未披露 (估 ~600–700W)' },
      { id: 'node_kunpeng_ubmmu', name: '鲲鹏 950 主机域 & UBMMU', detail: 'NPU HBM 与主机内存全局统一编址 (总数官方未披露)' },
      { id: 'node_ub2_optics', name: 'UB 2.0 全光引擎 & 400G UBoE/RoCE', detail: '0.84/1.68 TB/s 柜口 · 400G/800G Scale-Out' }
    ]
  },
  gen_evolution_overview: {
    category: '3D SCALE LEAP · CM384 → ATLAS 950 SUPERPOD',
    title: '代际跨越：CloudMatrix 384 → Atlas 950 SuperPoD',
    subtitle: '同比例 3D 震撼对比：16 柜 (384× 910C) → 160 柜 (8,192× 950DT) · 21.3× NPU · 23.4× 内存池',
    specs: [
      { k: '机柜规模跨越', v: '16 柜 → 160 柜 (10.0×)' },
      { k: '单域 NPU 跃升', v: '384 → 8,192 卡 (21.3×)' },
      { k: '统一显存池跃升', v: '49.2 TB → 1,152 TiB (23.4×)' },
      { k: '聚合 HBM 带宽', v: '~1.2 → 32.768 PB/s (26.7×)' },
      { k: '原生低精度代差', v: '新增 16 EF FP4 / 8 EF FP8' },
      { k: '灵衢总线进化', v: 'UB 1.0 → UB 2.0 (16 PB/s · 2.1µs)' }
    ],
    desc: '把两代华为全光超节点按完全相同的单机柜物理尺寸并排呈现：左侧 16 柜 CloudMatrix 384（384 颗 910C、49.2 TB HBM）已是行业巨兽，而右侧 160 柜 Atlas 950 SuperPoD 以 10 倍机柜阵列、21.3 倍 NPU 规模和 23.4 倍统一内存池将「单域全光内存语义超节点」推至 8,192 卡 2.1 µs 的前所未有高度！',
    subparts: [
      { id: 'evo_cm384', name: '左：CloudMatrix 384 (16 柜 · 910C)', detail: '384 NPU · 49.2 TB HBM · ~300 PF BF16' },
      { id: 'evo_atlas950', name: '右：Atlas 950 SuperPoD (160 柜 · 950DT)', detail: '8,192 NPU · 1,152 TiB HiZQ 2.0 · 16 EF FP4' },
      { id: 'evo_leap_bridge', name: '3D 代际跨越光桥 & 指标柱', detail: '21.3× NPU · 23.4× 显存 · 26.7× 显存带宽' }
    ]
  }
};

export const ATLAS950_SUBPARTS = {
  hall_left_wing: {
    category: '64× LIQUID COMPUTE CABINETS (LEFT WING)',
    title: '左翼 64 座液冷计算柜 (4 列×16柜)',
    subtitle: '半套超节点算力：4,096× 昇腾 950DT · 8.192 EF FP4 · 576 TiB HiZQ 2.0',
    specs: [
      { k: '本翼计算柜数', v: '64 座 (全套 128 座之一半)' },
      { k: '本翼 NPU 总数', v: '4,096× 昇腾 950DT' },
      { k: '本翼 FP4 / FP8', v: '8.192 EF / 4.096 EF 稠密' },
      { k: '本翼 HiZQ 2.0', v: '576 TiB · 16.384 PB/s' }
    ],
    desc: '128 座液冷计算柜按左右各 64 座对称排布在中央 32 座光通信柜两侧，极大缩短所有计算柜到核心 UB-Mesh 2.0 光交换脊的物理光纤走线距离，助力实现全网跨 8,192 卡 2.1 µs 极低时延。'
  },
  hall_right_wing: {
    category: '64× LIQUID COMPUTE CABINETS (RIGHT WING)',
    title: '右翼 64 座液冷计算柜 (4 列×16柜)',
    subtitle: '对称部署 4,096× 昇腾 950DT · 与左翼合构 8,192 卡单域超节点',
    specs: [
      { k: '本翼计算柜数', v: '64 座 (每柜 64× 950DT)' },
      { k: '本翼 NPU 总数', v: '4,096× 昇腾 950DT' },
      { k: '单柜模块颗粒度', v: '64 卡 / 1,024 卡 / 8,192 卡' },
      { k: '全套占地面积', v: '~1,000 m² (160 柜合计)' }
    ],
    desc: '支持按 64 卡（单计算柜）、1,024 卡（阶段性超节点展示）到 8,192 卡（完整 160 柜 SuperPoD）平滑弹性扩展，单座计算柜功率为 ~100 kW 级全液冷设计。'
  },
  hall_comms_spine: {
    category: '32× UNIFIEDBUS 2.0 OPTICAL COMMS CABINETS',
    title: '中央 32 座 灵衢 UB 2.0 光通信柜',
    subtitle: 'UB-Mesh 2.0 全光交换脊 · 将 8,192 颗 950DT 融为 2.1 µs 单一内存域',
    specs: [
      { k: '通信柜数量', v: '32 座 (2 列×16柜居于中轴)' },
      { k: '全光互连协议', v: 'UnifiedBus 2.0 / UB-Mesh (UBMMU)' },
      { k: '全网聚合带宽', v: '8.19单 / 16.38双 PB/s (标称 16 PB/s)' },
      { k: '8,192 卡域时延', v: '2.1 µs (全对等内存语义)' }
    ],
    desc: '这 32 座立于 ~1,000 m² 大厅正中轴的通信柜，是 Atlas 950 SuperPoD 超越物理机柜边界的「全光神经中枢」：按硅片上限 2.0 TB/s 双向/卡计算，8,192 卡聚合达 16,384 TB/s = 16.0 PiB/s（华为标称 16 PB/s，十进制 16.384 PB/s；按单柜口 1.68 TB/s 双向聚合为 13.763 PB/s）。'
  },
  hall_optical_bridges: {
    category: 'OVERHEAD UB-MESH ALL-OPTICAL TRUNKS',
    title: '顶部全光 UB-Mesh 跨列主干光桥架',
    subtitle: '高密光通道连接 128 座计算柜与 32 座中央通信柜 · 零铜缆距离瓶颈',
    specs: [
      { k: '单卡硅片上限', v: '1.0 TB/s 单向 / 2.0 TB/s 双向' },
      { k: '单卡机柜端口', v: '840 GB/s 单向 / 1,680 GB/s 双向' },
      { k: '单域覆盖规模', v: '8,192× 950DT + 鲲鹏 950 内存池' },
      { k: 'Scale-Out 出域', v: '400G UBoE/RoCE (3,276.8 Tb/s 单向)' }
    ],
    desc: '相比只能捆绑单机柜 72 卡的铜缆背板，Atlas 950 通过顶部立体化全光主干桥架将 Scale-Up 内存语义域横跨 ~1,000 m² 机房扩张至 8,192 卡，使万亿参数 MoE 模型的专家并行（EP）与全局 KV-Cache 池化无需频繁跌落至慢速以太网。'
  },
  hall_cdu_headers: {
    category: '128-CABINET LIQUID COOLING & POWER',
    title: '128 计算柜全液冷列间干管 & CDU 系统',
    subtitle: '单计算柜 ~100 kW 级液冷 · 整套 160 柜总功耗官方未披露（估算约 12–16+ MW）',
    specs: [
      { k: '计算柜散热架构', v: '全直触液冷 (高密冷板 + CDU)' },
      { k: '单计算柜功耗', v: '~100 kW 级 (64 卡液冷柜)' },
      { k: '整套 160 柜 MW', v: '官方未披露 (估约 12–16+ MW)' },
      { k: '单芯 950DT TDP', v: '官方未披露 (业界估 ~600–700 W)' }
    ],
    desc: '128 座液冷计算柜全部采用高密微通道冷板 + CDU 二次侧液冷循环，单计算柜功率在 ~100 kW 级。需严格说明：华为官方未披露完整 160 柜 SuperPoD 的固定总兆瓦数，业界按 128 座 ~100 kW 计算柜加 32 座光通信柜推算约 12–16+ MW。'
  },
  cab_drawers: {
    category: '8× 8-NPU LIQUID COMPUTE DRAWERS',
    title: '8 层 8卡液冷计算抽屉 (单柜 64× 950DT)',
    subtitle: '单柜 128 PF FP4 · 64 PF FP8 · ~32 PF BF16 · 9 TiB HiZQ 2.0 (256 TB/s)',
    specs: [
      { k: '抽屉堆叠配置', v: '8 层 × 8 卡 = 64× 昇腾 950DT' },
      { k: '单柜 FP4 稠密', v: '128 PFLOPS (8× 16 PF)' },
      { k: '单柜 FP8 稠密', v: '64 PFLOPS (8× 8 PF)' },
      { k: '单柜 HiZQ 2.0', v: '9 TiB (9,216 GB) · 256 TB/s' }
    ],
    desc: '每座计算柜垂直叠放 8 层盲插式液冷计算抽屉，全部搭载满血 144 GB HiZQ 2.0 版昇腾 950DT（每层 8 卡提供 1,152 GB 显存与 32 TB/s 显存带宽，整柜汇聚 9 TiB 显存与 256 TB/s 显存带宽）。'
  },
  cab_ub2_backplane: {
    category: 'CABINET UB 2.0 BACKPLANE & OPTICAL SPINE',
    title: '柜背 UB 2.0 全光交换背板 & 顶部光脊',
    subtitle: '单柜端口带宽 53.76 TB/s 单向 / 107.52 TB/s 双向 · 直连中央 32 通信柜',
    specs: [
      { k: '单卡机柜端口', v: '840 GB/s 单向 / 1,680 GB/s 双向' },
      { k: '64卡整柜端口', v: '53.76 TB/s 单向 / 107.52 TB/s 双向' },
      { k: '跨柜互连时延', v: '2.1 µs (覆盖全部 8,192 卡)' },
      { k: 'Scale-Out 出柜', v: '64× 400G UBoE/RoCE (25.6 Tb/s 单向)' }
    ],
    desc: '单柜内 8 层抽屉先通过高密背板汇流，再经柜顶高密光口矩阵直连中央 32 座通信柜。按华为官方文档定义，UB Link 带宽为双向口径，单柜 64 卡端口总双向带宽达 107.52 TB/s。'
  },
  cab_cdu_manifold: {
    category: 'RACK CDU & DIRECT-TO-CHIP MANIFOLDS',
    title: '机柜级 CDU 与蓝冷/红热不锈钢集管',
    subtitle: '为 8 层 64 颗 950DT 抽屉提供零滴漏盲插液冷循环',
    specs: [
      { k: '液冷形态', v: '高密直触微通道冷板 + 机柜 CDU' },
      { k: '解热能力', v: '支撑 ~100 kW 级高密度计算柜' },
      { k: '接头工艺', v: '8 层抽屉后置盲插防漏快接头 (QD)' },
      { k: '温控优势', v: '大幅降低芯片结温，保障持续满血频率' }
    ],
    desc: '机柜底部集成高冗余 CDU 换热模块，后部配备一蓝（冷液供水）一红（热液回水）两根大通径不锈钢竖向集管，使每层 8 卡抽屉无需拔插软管即可实现热维护盲插。'
  },
  cab_power_shelf: {
    category: '~100 kW CLASS CABINET POWER SHELF',
    title: '~100 kW 级高密供电框与直流母排',
    subtitle: '模块化冗余配电，支撑 64× 昇腾 950DT 与全光收发阵列',
    specs: [
      { k: '单计算柜功率', v: '~100 kW 级 (模块化液冷柜披露)' },
      { k: '配电方式', v: '高密集中整流框 + 竖向低损直流母排' },
      { k: '整套 160 柜', v: '官方未披露 (估算约 12–16+ MW)' },
      { k: '可用性保障', v: 'N+1 电源模块热插拔冗余' }
    ],
    desc: '为 ~100 kW 级 64 卡液冷计算柜提供高效率直流母排供电，兼顾 8 层计算抽屉与顶部高速光引擎的动态峰值电流响应。'
  },
  node_950dt_array: {
    category: 'FULL-SPEC ASCEND 950DT (144 GB HiZQ 2.0)',
    title: '8× 满血昇腾 950DT (达芬奇 v3 · 144 GB HiZQ 2.0)',
    subtitle: '明确区分：本超节点为 144 GB HiZQ 2.0 满血版（非风冷 Atlas 650E 的 96 GB SKU！）',
    specs: [
      { k: '自研朱雀 HBM', v: '144 GB HiZQ 2.0 @ 4.0 TB/s/卡' },
      { k: 'SKU 关键区分', v: '满血 144 GB ≠ 风冷 Atlas 650E 96 GB' },
      { k: '单卡 FP4 稠密', v: '2.0 PF (高档 bin 2,007 TF)' },
      { k: '单卡 FP8 稠密', v: '1.0 PF (高档 bin 1,034 TF)' },
      { k: '单卡 BF16/FP16', v: '~500 TF (486–547 TF 区间)' },
      { k: '单卡 TDP', v: '官方未披露 (业界估 ~600–700 W)' }
    ],
    desc: '昇腾 950DT 基于达芬奇 v3 架构，引入 SIMD/SIMT 双编程模型并原生支持 MXFP4 / MXFP8 / HiF8 / FP8 / BF16 / FP16 / TF32 / INT8，且全部算力均为 100% 稠密值（不含 2:4 稀疏水分）。在 Atlas 950 SuperPoD 中全面配备满血 144 GB 自研朱雀 HiZQ 2.0 HBM（4.0 TB/s/卡），8,192 卡汇聚 1,179,648 GB = 1,152 TiB 统一显存池！'
  },
  node_coldplates: {
    category: 'MICRO-CHANNEL COPPER COLD PLATES',
    title: '8× 微通道紫铜直触液冷板模组',
    subtitle: '高效直触 8 颗满血 950DT 裸晶与 144 GB 朱雀 HBM 堆栈',
    specs: [
      { k: '散热工艺', v: '紫铜铲齿微通道直触冷板 (DLC)' },
      { k: '覆盖区域', v: '8× 950DT 核心裸晶 + HiZQ 2.0 HBM' },
      { k: '对比风冷 650E', v: '1U–2U 超薄液冷 vs 14U VCE 巨型风冷' },
      { k: '单卡 TDP 说明', v: '官方未披露 (业界估测 ~600–700 W)' }
    ],
    desc: '正因为液冷直触冷板把每层 8 卡节点的垂直高度大幅压缩，Atlas 950 SuperPoD 才能在单座计算柜内塞进整整 64 颗满血 950DT（对比风冷 14U Atlas 650E 单柜仅放 16 卡，计算密度提升 4 倍！）。'
  },
  node_kunpeng_ubmmu: {
    category: 'KUNPENG 950 HOST & UBMMU FABRIC',
    title: '鲲鹏 950 主机域 & UBMMU 全局统一编址',
    subtitle: '将 8,192 颗 NPU HBM 与主机 CPU 内存融为一池（整套 CPU 确切总数官方未披露）',
    specs: [
      { k: '主机处理器', v: '华为 鲲鹏 950 (Kunpeng 950)' },
      { k: '全超节点总数', v: '官方未披露 (严谨不做杜撰)' },
      { k: '核心内存技术', v: 'UnifiedBus 2.0 UBMMU 统一寻址' },
      { k: '架构价值', v: 'NPU HBM 与 CPU 内存共享全局地址空间' }
    ],
    desc: '借助灵衢 UnifiedBus 2.0 的 UBMMU（UnifiedBus Memory Management Unit），昇腾 950DT 的 1,152 TiB HiZQ 2.0 显存与鲲鹏 950 主机内存被纳入同一个全局可寻址的内存语义池，让大模型权重、激活与超长上下文 KV-Cache 可以按需池化调度。'
  },
  node_ub2_optics: {
    category: 'UB 2.0 ALL-OPTICAL & 400G UBoE/RoCE',
    title: '前置 UB 2.0 全光引擎 & 400G UBoE/RoCE',
    subtitle: 'Scale-Up 灵衢 2.0 (2.0 TB/s 硅上限 · 1.68 TB/s 柜口) + Scale-Out 400G/800G',
    specs: [
      { k: 'Scale-Up 硅上限', v: '1.0 TB/s 单向 / 2.0 TB/s 双向 / 卡' },
      { k: 'Scale-Up 柜口', v: '840 GB/s 单向 / 1,680 GB/s 双向 / 卡' },
      { k: 'Scale-Out 单卡', v: '400 Gb/s 单向 / 800 Gb/s 双向 (UBoE/RoCE)' },
      { k: '全套 Scale-Out', v: '3,276.8 Tb/s 单向 (409.6 TB/s 单向)' }
    ],
    desc: '每层抽屉前端集成高密 UB 2.0 全光互连引擎与 400G UBoE/RoCE 横向扩展端口：前者支撑 8,192 卡 2.1 µs 内存语义 Scale-Up，后者以单向 3,276.8 Tb/s（409.6 TB/s）的惊人集群总出口将多个 Atlas 950 SuperPoD 进一步拼成十万卡级 AI 超级工厂！'
  },
  evo_cm384: {
    category: 'PREVIOUS GEN · CLOUDMATRIX 384 (16 CABS)',
    title: '华为 CloudMatrix 384 (16 柜 · 384× 昇腾 910C)',
    subtitle: '12 液冷计算柜 + 4 风冷 UB 1.0 交换柜 · 49.2 TB HBM · ~300 PF BF16',
    specs: [
      { k: '机柜规模', v: '16 柜 (12 计算 + 4 UB 总线)' },
      { k: 'AI 加速器', v: '384× 昇腾 910C (双芯 · 128 GB)' },
      { k: '总 HBM 显存池', v: '49.2 TB (~1.2 PB/s 聚合带宽)' },
      { k: '算力与互联', v: '~300 PF BF16 · UB 1.0 (392/784 GB/s)' }
    ],
    desc: 'CloudMatrix 384 在 2025 年首次验证了「全光灵衢超节点」的颠覆性路线，以 16 柜 384 卡打破了单机柜 72 卡铜缆限制；而短短一代之后，Atlas 950 SuperPoD 将这一范式推高了一个整数量级！'
  },
  evo_atlas950: {
    category: 'NEXT GEN · ATLAS 950 SUPERPOD (160 CABS)',
    title: '华为 Atlas 950 SuperPoD (160 柜 · 8,192× 950DT)',
    subtitle: '128 液冷计算柜 + 32 通信柜 (~1,000 m²) · 1,152 TiB HiZQ 2.0 · 16 EF FP4',
    specs: [
      { k: '机柜规模', v: '160 柜 (128 计算 + 32 通信 · 10×)' },
      { k: 'AI 加速器', v: '8,192× 昇腾 950DT (144 GB · 21.3×)' },
      { k: '总 HiZQ 2.0 池', v: '1,152 TiB (32.768 PB/s · 23.4×)' },
      { k: '稠密算力跃升', v: '16 EF FP4 · 8 EF FP8 · ~4.1 EF BF16' }
    ],
    desc: '单柜计算密度从 32 卡（910C）翻倍至 64 卡（950DT），机柜总数从 16 柜扩大 10 倍至 160 柜，叠加单芯原生 FP8/FP4 与 144 GB HiZQ 2.0，实现了 21.3 倍单域卡数和 23.4 倍全局显存池的惊人跨越。'
  },
  evo_leap_bridge: {
    category: 'GENERATIONAL SCALE MULTIPLIERS',
    title: 'CloudMatrix 384 → Atlas 950 代际跨越核心指标',
    subtitle: '从 384 卡到 8,192 卡：一次跨数量级的全光超节点进化',
    specs: [
      { k: '单域 NPU 跨越', v: '384 → 8,192 卡 (21.3×)' },
      { k: '全局显存池跨越', v: '49.2 TB → 1,152 TiB (23.4×)' },
      { k: '聚合 HBM 带宽', v: '~1.2 PB/s → 32.768 PB/s (26.7×)' },
      { k: '单卡 UB 带宽', v: '784 GB/s → 2.0 TB/s 双 (2.55×)' }
    ],
    desc: '不仅仅是简单堆机柜（10×）：单柜 NPU 密度翻倍（32→64）、单卡显存带宽提升 25%（3.2→4.0 TB/s）、单卡显存容量提升 12.5%（128→144 GB）、单卡灵衢带宽跃升 2.1–2.55 倍，再加上全新原生 FP8/FP4 稠密矩阵单元，造就了全面跨代跃升！'
  }
};

export const ATLAS950_GUIDES = {
  hall_overview: {
    plain: '想象一个占地约 1,000 平方米（超过两个标准篮球场！）的未来算力大厅：128 座全液冷计算柜排成 8 条整齐长廊，夹着正中 32 座全光通信柜，把 8,192 颗昇腾 950DT 连成「一台 1,152 TiB 超大显存、跨全网仅 2.1 微秒延迟的超级计算机」！',
    flow: [{ t: '左 64 液冷计算柜 (4,096卡)', c: '#e11d48' }, { t: '中 32 UB 2.0 光通信柜', c: '#f97316' }, { t: '右 64 液冷计算柜 (4,096卡)', c: '#e11d48' }, { t: '16 PB/s · 2.1 µs 单域', c: '#00f5d4' }],
    deep: '华为 Atlas 950 SuperPoD 以 100% 稠密算力口径交付 16.384 EF 十进制（标称二进制 16 EF）FP4、8.192 EF 十进制（标称 8 EF）FP8 与 ~4.096 EF BF16；显存方面 8,192 × 144 GB = 1,179,648 GB = 1,152 TiB（标称 1,152 TB，十进制 1.180 PB），聚合显存带宽 32.768 PB/s（二进制 32.0 PiB/s）。'
  },
  compute_cab_overview: {
    plain: '走近这 128 座计算柜里的任意一座：它就像一栋 8 层高的全液冷「芯片大厦」，每层住着 8 颗满血昇腾 950DT，整座机柜塞进 64 颗芯片、9 TiB 显存和 128 PF FP4 算力，靠背后蓝红水管稳稳压住 ~100 kW 级热量！',
    flow: [{ t: '8 层 × 8 卡液冷抽屉', c: '#e11d48' }, { t: '9 TiB HiZQ 2.0 · 256 TB/s', c: '#00f5d4' }, { t: '107.52 TB/s 双 UB 柜口', c: '#f97316' }],
    deep: '单座 64 卡液冷计算柜同时也是 Atlas 950 家族的最小模块化拼装单元（支持 64 卡 / 1,024 卡 / 8,192 卡部署）。按 840 GB/s 单向 / 1,680 GB/s 双向单卡柜口计算，整柜对外提供 53.76 TB/s 单向 / 107.52 TB/s 双向 UB 2.0 端口带宽。'
  },
  ub_mesh_node_overview: {
    plain: '拉开一层 8 卡液冷抽屉、掀开紫铜微通道冷板：这里的 8 颗昇腾 950DT 全是「满血 144 GB 朱雀 HiZQ 2.0」版本（比风冷 Atlas 650E 的 96 GB 多出整整 50% 显存！），前端密布 UB 2.0 全光引擎和 400G UBoE/RoCE 网口。',
    flow: [{ t: '8× 950DT (144 GB HiZQ 2.0)', c: '#e11d48' }, { t: '4.0 TB/s/卡 (32 TB/s/层)', c: '#f97316' }, { t: 'UB 2.0 全光 + 400G UBoE', c: '#00f5d4' }],
    deep: '达芬奇 v3 引入 SIMD/SIMT 双编程模型，每颗 950DT 额定 2.0 PF FP4（高档 bin 2,007 TF）、1.0 PF FP8/HiF8（高档 bin 1,034 TF）、~500 TF BF16（486–547 TF）。借助 UBMMU，鲲鹏 950 主机内存与 NPU HBM 统一编址。'
  },
  gen_evolution_overview: {
    plain: '两代超节点按 1:1 真实尺寸站在一起有多震撼？左边 16 柜的 CloudMatrix 384 在右边 160 柜的 Atlas 950 面前瞬间变成「迷你小分队」：芯片数暴涨 21.3 倍（384→8,192），统一显存池暴涨 23.4 倍（49.2 TB→1,152 TiB）！',
    flow: [{ t: 'CM384: 16柜 · 384卡', c: '#f97316' }, { t: '21.3× NPU · 23.4× 显存', c: '#00f5d4' }, { t: 'Atlas 950: 160柜 · 8,192卡', c: '#e11d48' }],
    deep: '不仅机柜数量扩大 10 倍，单柜密度也从 32 卡（910C）翻倍至 64 卡（950DT），聚合 HBM 带宽从 ~1.2 PB/s 跃升至 32.768 PB/s（26.7×），同时将灵衢 2.0 全光互连延展至跨 8,192 卡 2.1 µs。'
  },
  hall_left_wing: {
    plain: '大厅左侧整整 4 列 64 座液冷计算柜，光是这一半就已经塞进了 4,096 颗昇腾 950DT 和 576 TiB 显存！',
    flow: [{ t: '4 列 × 16 液冷计算柜', c: '#e11d48' }, { t: '4,096× 950DT', c: '#f97316' }, { t: '8.192 EF FP4 稠密', c: '#00f5d4' }],
    deep: '对称双翼架构让 128 座计算柜紧贴中央 32 座光通信柜部署，减少全光桥架长度与路径延迟抖动。'
  },
  hall_right_wing: {
    plain: '大厅右侧同样是 4 列 64 座液冷计算柜，与左侧镜像对称，共同构成 8,192 卡单域超节点的算力主体！',
    flow: [{ t: '64 座液冷计算柜', c: '#e11d48' }, { t: '576 TiB HiZQ 2.0', c: '#00f5d4' }, { t: '16.384 PB/s HBM 带宽', c: '#38bdf8' }],
    deep: '128 计算柜合计贡献 16.384 EF FP4（标称 16 EF）、8.192 EF FP8（标称 8 EF）及 ~4.096 EF BF16 稠密算力。'
  },
  hall_comms_spine: {
    plain: '站在整个 1,000 m² 大厅最中心的两排 32 座通信柜，就是让 8,192 张卡「心有灵犀」的超高速全光交换脊——从最左边卡片读最右边卡片显存只需 2.1 微秒！',
    flow: [{ t: '32× UB 2.0 通信柜', c: '#f97316' }, { t: '16.384 PB/s 双向硅上限', c: '#00f5d4' }, { t: '2.1 µs 全域时延', c: '#e11d48' }],
    deep: 'UnifiedBus 2.0 / UB-Mesh 在硬件层实现 Load/Store 内存语义与 UBMMU 统一地址映射，按二进制 1,024 换算 8,192 × 2.0 TB/s = 16.0 PiB/s（华为官方标称 16 PB/s）。'
  },
  hall_optical_bridges: {
    plain: '架在 160 座机柜头顶的巨型全光主干桥架：彻底摆脱铜缆只能拉 2 米的物理枷锁，让 8,192 颗芯片跨越千平机房像插在同一块主板上一样互相访问！',
    flow: [{ t: '128 计算柜光口汇出', c: '#00f5d4' }, { t: '顶部 UB-Mesh 光主干', c: '#f97316' }, { t: '32 中央通信柜全互联', c: '#e11d48' }],
    deep: '单卡硅片上限 1.0 TB/s 单向 / 2.0 TB/s 双向，机柜端口实配 840 GB/s 单向 / 1,680 GB/s 双向（全超节点端口聚合 13.763 PB/s 双向）。'
  },
  hall_cdu_headers: {
    plain: '128 座高热计算柜全靠地埋/背部的蓝冷红热液冷干管带走热量，每座计算柜功耗在 100 千瓦级；完整 160 柜的总兆瓦数华为官方未披露，业界估算约 12–16+ MW！',
    flow: [{ t: '单计算柜 ~100 kW 级', c: '#38bdf8' }, { t: '128 计算柜全直触液冷', c: '#e11d48' }, { t: '160柜总功耗官方未披露', c: '#f59e0b' }],
    deep: '遵循严格数据透明原则：所有未由厂商官方披露的数值（完整 160 柜总 MW、950DT 单芯 TDP、整套鲲鹏 950 数量）均明确标注「官方未披露」，估算区间附出处说明。'
  },
  cab_drawers: {
    plain: '一个机柜里像抽屉一样整齐码放 8 层液冷节点，每层 8 张满血 950DT，一柜就有 64 张卡、9 TiB 显存，算力直接顶上一座小型超算中心！',
    flow: [{ t: '8 层盲插液冷抽屉', c: '#e11d48' }, { t: '64× 950DT · 128 PF FP4', c: '#f97316' }, { t: '9 TiB · 256 TB/s HBM', c: '#00f5d4' }],
    deep: '64 × 144 GB = 9,216 GB = 9.0 TiB，64 × 4.0 TB/s = 256.0 TB/s，算力 64 × 2 PF = 128 PF FP4 / 64 PF FP8 / ~32 PF BF16。'
  },
  cab_ub2_backplane: {
    plain: '机柜背后和顶部藏着超高密度 UB 2.0 光交换通路，把柜里 64 张卡的高速数据以每秒 107.52 TB 双向的狂暴吞吐直送中央通信柜！',
    flow: [{ t: '64 卡 × 1.68 TB/s 双向', c: '#00f5d4' }, { t: '整柜 107.52 TB/s 双向', c: '#f97316' }, { t: '直连 32 通信柜', c: '#e11d48' }],
    deep: '单向柜口 53.76 TB/s，双向柜口 107.52 TB/s，完美衔接单柜内局部通信与跨柜 8,192 卡全局通信。'
  },
  cab_cdu_manifold: {
    plain: '机柜专属「冷媒心脏」和蓝冷红热双钢管：每层 8 卡抽屉往里一推就自动对接水路，不滴一滴水就能稳压 ~100 kW 级发热！',
    flow: [{ t: '蓝管冷液分配至 8 层', c: '#38bdf8' }, { t: '紫铜冷板直触吸热', c: '#e11d48' }, { t: '红管热液经 CDU 排出', c: '#f43f5e' }],
    deep: '全液冷计算柜设计消除了高风噪风扇能耗，大幅提升 160 柜超大规模数据中心的整体 PUE 表现。'
  },
  cab_power_shelf: {
    plain: '专门给 64 张满血卡和海量光引擎喂电的 ~100 kW 级直流供电框，模块化热插拔，坏一块电源模块完全不影响训练任务！',
    flow: [{ t: '高密整流框供电', c: '#f59e0b' }, { t: '低损竖向直流母排', c: '#fbbf24' }, { t: '支撑 ~100 kW 级计算柜', c: '#e11d48' }],
    deep: '基于华为模块化液冷柜公开披露的 ~100 kW 级单柜功率，配合冗余母排实现高可靠持续满载。'
  },
  node_950dt_array: {
    plain: '注意一个极容易混淆的细节：风冷 14U 的 Atlas 650E 用的是 96 GB 显存版，而这座 160 柜液冷超节点里装的可是「144 GB 满血自研朱雀 HiZQ 2.0」版 950DT，显存足足大了 50%！',
    flow: [{ t: '144 GB HiZQ 2.0 (≠ 96 GB)', c: '#e11d48' }, { t: '4.0 TB/s 显存带宽', c: '#00f5d4' }, { t: '2 PF FP4 / 1 PF FP8 稠密', c: '#f97316' }],
    deep: '达芬奇 v3 SIMD/SIMT 双模架构原生覆盖 MXFP4、MXFP8、HiF8、FP8、BF16、FP16、TF32、INT8；单卡 TDP 官方未披露（同类 950DT 模组业界估测 ~600–700 W）。'
  },
  node_coldplates: {
    plain: '薄薄一层紫铜微通道水冷板紧紧贴住 8 颗满血 950DT，把原本 14U 才能吹凉的 8 卡服务器压缩到薄薄一层抽屉里，单柜直接塞进 64 张卡！',
    flow: [{ t: '8× 950DT 裸晶 + HBM', c: '#e11d48' }, { t: '微通道紫铜冷板', c: '#f97316' }, { t: '机柜液冷干管', c: '#38bdf8' }],
    deep: '直触液冷（DLC）同时带走计算裸晶与周边自研 HiZQ 2.0 HBM 堆栈的高密热量，确保 8,192 卡集群无热节流掉频。'
  },
  node_kunpeng_ubmmu: {
    plain: '鲲鹏 950 负责系统调度与主机内存协同，神奇的 UBMMU 让芯片可以直接把主机内存和 1,152 TiB 显存当成同一个超大内存池来用！（注：整套鲲鹏 950 确切总颗数官方未披露）',
    flow: [{ t: '鲲鹏 950 主机内存', c: '#a855f7' }, { t: 'UBMMU 全局统一编址', c: '#00f5d4' }, { t: '1,152 TiB NPU HBM 池', c: '#e11d48' }],
    deep: 'UnifiedBus 2.0 的内存语义不仅覆盖 NPU 间互连，更将鲲鹏 950 主机侧内存纳入统一寻址，支撑超大规模 KV-Cache 池化与异构资源解耦。'
  },
  node_ub2_optics: {
    plain: '抽屉前面密密麻麻排着两套超高速通道：青色发光的是 UB 2.0 全光引擎（负责 8,192 卡域内 2.1 微秒互连），旁边是每卡 400G 的 UBoE/RoCE 网卡（负责把多个超节点连成十万卡巨型集群）！',
    flow: [{ t: 'UB 2.0: 0.84/1.68 TB/s 柜口', c: '#00f5d4' }, { t: '硅上限 1.0/2.0 TB/s', c: '#f97316' }, { t: '400G/800G UBoE/RoCE', c: '#38bdf8' }],
    deep: 'Scale-Out 按每卡 400 Gb/s 单向（800 Gb/s 双向）计，整套 8,192 卡 SuperPoD 聚合 3,276.8 Tb/s 单向（等效 409.6 TB/s 单向）。'
  },
  evo_cm384: {
    plain: '上一代国产算力明星 CloudMatrix 384：16 座机柜装着 384 颗昇腾 910C 和 49.2 TB HBM，首次把全光超节点带入实用化时代。',
    flow: [{ t: '16 柜 (12计算+4总线)', c: '#f97316' }, { t: '384× 昇腾 910C', c: '#fb7185' }, { t: '49.2 TB HBM · ~300 PF', c: '#38bdf8' }],
    deep: 'CloudMatrix 384 以 6,912 路 400G LPO 硅光打通 384 卡 UB 1.0 域，奠定了华为全光内存语义超节点的工程底座。'
  },
  evo_atlas950: {
    plain: '新一代 Atlas 950 SuperPoD：机柜数暴增 10 倍到 160 柜，芯片数暴增 21.3 倍到 8,192 颗昇腾 950DT，显存池暴增 23.4 倍到 1,152 TiB！',
    flow: [{ t: '160 柜 (~1,000 m²)', c: '#e11d48' }, { t: '8,192× 昇腾 950DT', c: '#f97316' }, { t: '1,152 TiB · 16 EF FP4', c: '#00f5d4' }],
    deep: '通过单柜密度翻倍（32→64 卡）、144 GB HiZQ 2.0 满血显存与 UB-Mesh 2.0 全光交换，成为全球规模最大的单域内存语义全光超节点。'
  },
  evo_leap_bridge: {
    plain: '一条发光的「代际跨越桥」把两代超节点的核心倍增数字直接立在眼前：机柜 10×、NPU 21.3×、总显存 23.4×、总显存带宽 26.7×！',
    flow: [{ t: '10× 机柜阵列', c: '#f97316' }, { t: '21.3× NPU (384→8192)', c: '#e11d48' }, { t: '23.4× 显存 (49.2T→1152TiB)', c: '#00f5d4' }],
    deep: '与此同时还引入了原生 MXFP4 (16 EF) 与 FP8/HiF8 (8 EF) 稠密算力，以及 2.1 µs 跨 8,192 卡极低时延。'
  }
};

export const ATLAS950_BANDWIDTH_LINKS = {
  superpod_hall: [
    { group: 'ub2', color: '#00f5d4', value: '16.38 PB/s 双 (标称 16)', title: '全光灵衢 UB 2.0 / UB-Mesh 单域', sub: '8.19单 / 16.38双 PB/s 硅上限 · 2.1 µs 跨 8,192 卡', from: new THREE.Vector3(-3.8, 1.55, 0), to: new THREE.Vector3(0, 1.55, 0), fromOff: new THREE.Vector3(-0.65, 0.35, 0), toOff: new THREE.Vector3(0, 0.35, 0), arcVec: new THREE.Vector3(0, 1.45, 0.25), radius: 0.036 },
    { group: 'ub2', color: '#f97316', value: '13.76 PB/s 双 (柜口聚合)', title: '128 计算柜 ↔ 32 通信柜光脊', sub: '单卡 0.84/1.68 TB/s 柜口 · 单柜 53.76/107.52 TB/s', from: new THREE.Vector3(0, 1.55, 0), to: new THREE.Vector3(3.8, 1.55, 0), fromOff: new THREE.Vector3(0, 0.35, 0), toOff: new THREE.Vector3(0.65, 0.35, 0), arcVec: new THREE.Vector3(0, 1.45, 0.25), radius: 0.036 },
    { group: 'memory', color: '#e11d48', value: '32.768 PB/s HiZQ 2.0', title: '1,152 TiB (标称 1,152 TB) 全局显存池', sub: '8,192× 144 GB @ 4.0 TB/s · 二进制 32.0 PiB/s', from: new THREE.Vector3(-5.2, 0.72, 2.2), to: new THREE.Vector3(-2.1, 0.72, 2.2), fromOff: new THREE.Vector3(-0.65, 0, 0), toOff: new THREE.Vector3(-0.65, 0, 0), arcVec: new THREE.Vector3(0, 0.72, 0.85), radius: 0.028 },
    { group: 'scaleout', color: '#38bdf8', value: '3,276.8 Tb/s 单向', title: '400G UBoE / RoCE 跨超节点 Scale-Out', sub: '等效 409.6 TB/s 单向 (400单/800双 Gb/s per NPU)', from: new THREE.Vector3(2.1, 0.72, 2.2), to: new THREE.Vector3(5.2, 0.72, 2.2), fromOff: new THREE.Vector3(0.65, 0, 0), toOff: new THREE.Vector3(0.65, 0, 0), arcVec: new THREE.Vector3(0, 0.72, 0.85), radius: 0.026 },
    { group: 'power', color: '#f59e0b', value: '~100 kW/柜级 (整套未披露)', title: '128 计算柜全液冷 + CDU 干管', sub: '整套 160 柜官方未披露（估算约 12–16+ MW）', from: new THREE.Vector3(-4.2, 0.25, -3.5), to: new THREE.Vector3(4.2, 0.25, -3.5), fromOff: new THREE.Vector3(0, 0, -0.55), toOff: new THREE.Vector3(0, 0, -0.55), arcVec: new THREE.Vector3(0, 0.45, -0.85), radius: 0.024 }
  ],
  compute_cab: [
    { group: 'ub2', color: '#00f5d4', value: '53.76单 / 107.52双 TB/s', title: '单计算柜 UB 2.0 柜口聚合带宽', sub: '64× (840单 / 1,680双 GB/s) · 直连中央 32 通信柜', from: new THREE.Vector3(0, 1.35, 0.48), to: new THREE.Vector3(0, 2.38, -0.15), fromOff: new THREE.Vector3(0, 0, 0.35), toOff: new THREE.Vector3(0, 0.32, -0.25), arcVec: new THREE.Vector3(0.58, 0.25, 0.35), radius: 0.018 },
    { group: 'memory', color: '#e11d48', value: '256 TB/s · 9 TiB HiZQ 2.0', title: '8× 8卡抽屉 (64× 满血昇腾 950DT)', sub: '128 PF FP4 · 64 PF FP8 · ~32 PF BF16 稠密', from: new THREE.Vector3(-0.34, 0.65, 0.42), to: new THREE.Vector3(0.34, 1.88, 0.42), fromOff: new THREE.Vector3(0, 0, 0.28), toOff: new THREE.Vector3(0, 0, 0.38), arcVec: new THREE.Vector3(-0.62, 0, 0.42), radius: 0.017 },
    { group: 'scaleout', color: '#38bdf8', value: '64× 400G UBoE/RoCE', title: '单柜横向 Scale-Out 网络出口', sub: '25.6 Tb/s 单向 (3.2 TB/s 单向) · 51.2 Tb/s 双向', from: new THREE.Vector3(0.32, 0.85, 0.46), to: new THREE.Vector3(0.32, 2.25, 0.46), fromOff: new THREE.Vector3(0.08, 0, 0.32), toOff: new THREE.Vector3(0.08, 0.28, 0.2), arcVec: new THREE.Vector3(0.45, 0, 0.52), radius: 0.014 },
    { group: 'power', color: '#f59e0b', value: '~100 kW 级全液冷', title: '机柜 CDU + 蓝冷/红热不锈钢集管', sub: '直触 64 颗 950DT 紫铜冷板 · 冗余直流母排', from: new THREE.Vector3(-0.24, 0.28, -0.56), to: new THREE.Vector3(0.24, 2.08, -0.56), fromOff: new THREE.Vector3(-0.18, 0, -0.45), toOff: new THREE.Vector3(0.18, 0, -0.45), arcVec: new THREE.Vector3(0, 0, -0.55), radius: 0.016 }
  ],
  ub_mesh_node: [
    { group: 'memory', color: '#e11d48', value: '4.0 TB/s / 卡 (144 GB)', title: '满血自研朱雀 HiZQ 2.0 HBM', sub: '8卡抽屉 1,152 GB @ 32 TB/s (区别于 650E 96 GB!)', from: new THREE.Vector3(-0.54, 0.08, -0.14), to: new THREE.Vector3(-0.18, 0.08, -0.14), fromOff: new THREE.Vector3(0, 0.08, 0), toOff: new THREE.Vector3(0, 0.08, 0), arcVec: new THREE.Vector3(0, 0.32, 0), radius: 0.015 },
    { group: 'ub2', color: '#00f5d4', value: '1.0/2.0 硅 (0.84/1.68 柜口)', title: 'UB 2.0 全光互连引擎 (2.1 µs 域)', sub: '直连 8,192 卡全局内存语义池 (UBMMU)', from: new THREE.Vector3(0.18, 0.08, 0.26), to: new THREE.Vector3(0.18, 0.08, 0.78), fromOff: new THREE.Vector3(0, 0.08, 0), toOff: new THREE.Vector3(0, 0.08, 0.38), arcVec: new THREE.Vector3(0.24, 0.34, 0), radius: 0.016 },
    { group: 'scaleout', color: '#38bdf8', value: '400单 / 800双 Gb/s/卡', title: '8× 400G UBoE / RoCE Scale-Out', sub: '单层抽屉 3.2 Tb/s 单向 · 全超节点 3,276.8 Tb/s 单向', from: new THREE.Vector3(-0.54, 0.08, 0.26), to: new THREE.Vector3(-0.54, 0.08, 0.78), fromOff: new THREE.Vector3(0, 0.08, 0), toOff: new THREE.Vector3(0, 0.08, 0.38), arcVec: new THREE.Vector3(-0.24, 0.32, 0), radius: 0.014 },
    { group: 'power', color: '#a855f7', value: '鲲鹏 950 + UBMMU', title: '主机内存与 HBM 全局统一编址', sub: '全超节点 CPU 数量官方未披露 · 微通道液冷直触', from: new THREE.Vector3(-0.48, 0.08, -0.58), to: new THREE.Vector3(0.48, 0.08, -0.58), fromOff: new THREE.Vector3(0, 0.22, -0.22), toOff: new THREE.Vector3(0, 0.22, -0.22), arcVec: new THREE.Vector3(0, 0.34, -0.18), radius: 0.014 }
  ],
  gen_evolution: [
    { group: 'ub2', color: '#00f5d4', value: '21.3× NPU (384 → 8,192)', title: '单域全光超节点规模跨越', sub: 'CloudMatrix 384 (16 柜) → Atlas 950 (160 柜 · 10×)', from: new THREE.Vector3(-5.2, 1.05, 0), to: new THREE.Vector3(1.8, 1.25, 0), fromOff: new THREE.Vector3(-0.55, 0, 0), toOff: new THREE.Vector3(0.55, 0, 0), arcVec: new THREE.Vector3(0, 1.95, 0.45), radius: 0.04 },
    { group: 'memory', color: '#e11d48', value: '23.4× 显存 (49.2TB → 1,152TiB)', title: '全局统一显存池跃升', sub: '聚合 HBM 带宽 26.7× (~1.2 → 32.768 PB/s)', from: new THREE.Vector3(-5.2, 0.62, 1.3), to: new THREE.Vector3(1.8, 0.72, 1.3), fromOff: new THREE.Vector3(-0.55, 0, 0), toOff: new THREE.Vector3(0.55, 0, 0), arcVec: new THREE.Vector3(0, 1.15, 1.2), radius: 0.032 }
  ]
};

export const ATLAS950_ROADMAP = [
  { step: '01', level: '小白入门', levelColor: '#22c55e', title: '俯瞰 ~1,000 m² 的 160 柜全光超节点大厅', summary: '128 座液冷计算柜夹着中央 32 座灵衢 UB 2.0 通信柜，用顶部全光主干桥架把 8,192 颗昇腾 950DT 融成单一 2.1 µs 内存语义超级计算机！', keyFacts: ['160 柜 (~1,000 m²)', '8,192× 昇腾 950DT', '16 PB/s · 2.1 µs'], jumpLabel: '▶ 巡航 160 柜超节点大厅 + 带宽流', jumpAction: { mode: 'superpod_hall', explode: 0.35, bandwidth: true } },
  { step: '02', level: '单柜拆解', levelColor: '#38bdf8', title: '拆解单座 64卡液冷计算柜 (~100 kW 级)', summary: '8 层 8 卡液冷抽屉垂直叠放，单柜坐拥 128 PF FP4、64 PF FP8、9 TiB HiZQ 2.0 与 256 TB/s 显存带宽，后部 CDU 与蓝红集管直触降温。', keyFacts: ['8× 8卡液冷抽屉', '128 PF FP4 / 9 TiB', '107.52 TB/s 双柜口'], jumpLabel: '▶ 展开单座 64 卡液冷计算柜', jumpAction: { mode: 'compute_cab', explode: 0.65, bandwidth: true } },
  { step: '03', level: '芯片真相', levelColor: '#e11d48', title: '直视满血 144 GB HiZQ 2.0 抽屉 & UB 2.0 光引擎', summary: '掀开紫铜微通道冷板，明确区分超节点满血 144 GB 朱雀 HiZQ 2.0（4.0 TB/s/卡）与风冷 Atlas 650E 的 96 GB SKU，看清 UB 2.0 与 400G UBoE/RoCE 分工！', keyFacts: ['144 GB HiZQ 2.0 (≠96GB)', '4.0 TB/s/卡 · 达芬奇 v3', '400G UBoE/RoCE'], jumpLabel: '▶ 拆解 8卡液冷抽屉 & UB 2.0', jumpAction: { mode: 'ub_mesh_node', explode: 0.8, bandwidth: true } },
  { step: '04', level: '震撼跨越', levelColor: '#f97316', title: '1:1 同框对比：CloudMatrix 384 → Atlas 950', summary: '在同一个 3D 舞台上直观看清 16 柜 (384× 910C) 到 160 柜 (8,192× 950DT) 的 10× 机柜、21.3× NPU 与 23.4× 统一显存池代际跨越！', keyFacts: ['21.3× NPU 规模', '23.4× 全局显存池', '26.7× 聚合显存带宽'], jumpLabel: '▶ 进入 CM384→950 3D 跨越对比', jumpAction: { mode: 'gen_evolution', explode: 0.25, bandwidth: true } }
];

export const CM384_VS_ATLAS950_COMPARE = {
  headers: ['对比维度', 'CloudMatrix 384 (上代 16 柜)', 'Atlas 650E 风冷 8 卡 (参考 SKU)', 'Atlas 950 SuperPoD (本代 160 柜)', 'CM384 → Atlas 950 跨越倍率'],
  rows: [
    ['系统定位与形态', '16 柜全光超节点 (12液冷+4风冷)', '14U VCE 纯风冷 8 卡服务器', '160 柜全光液冷超节点 (128计算+32通信)', '10.0× 机柜规模 (~1,000 m²)'],
    ['AI 加速器芯片', '384× 昇腾 910C (双芯 · 达芬奇 v2)', '8× 昇腾 950DT (风冷 96 GB SKU)', '8,192× 昇腾 950DT (满血 144 GB · 达芬奇 v3)', '21.3× 单域 NPU 规模 (384→8,192)'],
    ['单柜 NPU 密度', '32× 昇腾 910C / 计算柜', '16× 昇腾 950DT / 42U 风冷柜 (2台)', '64× 昇腾 950DT / 液冷计算柜', '2.0× 单计算柜芯片密度'],
    ['FP4 / MXFP4 稠密', '不原生主打 FP4', '12.4–14.3 PF (整机实测)', '16.384 EF 十进制 (标称 16 EF 二进制)', '全新原生 MXFP4 (单卡 2.0 PF)'],
    ['FP8 / HiF8 稠密', '— (以 BF16/FP16 为主)', '6.43–7.35 PF (整机实测)', '8.192 EF 十进制 (标称 8 EF 二进制)', '全新原生 FP8/HiF8 (单卡 1.0 PF)'],
    ['BF16 / FP16 稠密', '~300–307.2 PFLOPS 稠密', '3.40–3.88 PFLOPS (整机实测)', '~4.096 EFLOPS 稠密 (~32 PF/柜)', '~13.3× BF16 稠密算力'],
    ['单卡 HBM 容量与带宽', '128 GB HBM @ 3.2 TB/s', '96 GB HBM @ 4.0 TB/s (风冷 SKU)', '144 GB 自研 HiZQ 2.0 @ 4.0 TB/s', '1.125× 容量 · 1.25× 单卡带宽'],
    ['整系统统一显存池', '49.2 TB (49,152 GB)', '768 GB (单机 8 卡)', '1,152 TiB (标称 1,152 TB · 1.180 PB 十进制)', '23.4× 标称显存池 (24.0× 精确 GB)'],
    ['聚合 HBM 显存带宽', '~1.2 PB/s (1,228.8 TB/s)', '32 TB/s (单机 8 卡)', '32.768 PB/s 十进制 (32.0 PiB/s 二进制)', '26.7× 聚合显存带宽'],
    ['Scale-Up 互联协议', '灵衢 UB 1.0 全光 (6,912× 400G LPO)', '灵衢 UB 2.0 (8卡 Full-Mesh / 16卡直连)', '灵衢 UB 2.0 / UB-Mesh 全光 (UBMMU · 2.1 µs)', '单域由 384 卡扩至 8,192 卡'],
    ['单卡 Scale-Up 带宽', '392单 / 784双 GB/s (D2D)', '840单 / 1,680双 GB/s (硅上限 2 TB/s)', '1.0单 / 2.0双 TB/s 硅 (0.84/1.68 柜口)', '2.14× 柜口 / 2.55× 硅片上限'],
    ['单域总互联带宽', '384 卡全光无阻塞域', '13.4 TB/s 双向 (单机 8 卡)', '8.19单 / 16.38双 PB/s (标称 16 PB/s · 柜口 13.76)', '16 PB/s 级 2.1 µs 内存语义域'],
    ['Scale-Out 跨集群网络', '400G RoCE / 全光出集群', '8× 400G UBoE/RoCE (3.2 Tb/s 单向)', '400单/800双 Gb/s/卡 → 3,276.8 Tb/s (409.6 TB/s) 单向', '面向十万卡 AI 工厂横向互联'],
    ['主机 CPU 协同', '192× 鲲鹏 920 (1:2 配比)', '2× 鲲鹏 950 (最高 192 核)', '鲲鹏 950 (确切总数官方未披露 · UBMMU 池化)', '升级鲲鹏 950 + UBMMU 统一编址'],
    ['功耗与散热架构', '~559 kW (12液冷计算+4风冷总线)', '14.5–15.6 kW (14U VCE 纯风冷)', '计算柜全液冷 ~100 kW 级；160柜 MW 官方未披露 (估 12–16+ MW)', '单计算柜功率由 ~42 kW 升至 ~100 kW 级']
  ]
};
