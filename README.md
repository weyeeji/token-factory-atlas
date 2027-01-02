# ⚡ AI Token Factory 3D Atlas

> **在线访问（GitHub Pages）**：[**https://weyeeji.github.io/token-factory-atlas/**](https://weyeeji.github.io/token-factory-atlas/)

一座贯通 **6 大核心支柱、32 页交互式 3D 实验室**的纯静态 WebGL AI Systems 全栈展厅与个人技术旗舰站：从 **800V 液冷智算机房与异构集群组网 → 10 大旗舰芯片/超节点硬件拆解 → CUDA/CANN 到 Dynamo/Mooncake/LMCache 与运营平台的生产级软件全栈 → 22 款 DIFF=0 核验万亿参数模型与 3D Token 奇幻漂流 → 24 项 AI Infra 原理实验室 → Model × Hardware Roofline 协同部署模拟器**。

所有硬件参数均经 **Python 105/105 算术断言核验**（严格区分稠密/稀疏、单向/双向、Bytes/Bits，未披露项明确标注）；所有模型参数均基于真实 HuggingFace `config.json` 与 `safetensors.total` 完成 **`DIFF = 0` 精确核验**；生产级软件栈指标严格对齐 `data/software-stack-verified.json` 与官方论文口径。

---

## 🧭 6 大支柱全景速览（32 页交互式 3D 实验室）

| # | 支柱 | 入口 | 规模与核心内容 |
|---|---|---|---|
| **0** | **🏢 虚拟机房与异构集群** | `datacenter/index.html` | **8 大交互 3D 场景**：冷热通道与三层桥架 · 四网物理隔离 · Rail-Opt/Clos 光模块 BOM · RoCEv2 vs IB · 2N 供配电 · BMC/PXE · **DCIM/ASHRAE/承重/消防红线** · **跨厂异构混部** |
| **1** | **🏛️ 10 大旗舰硬件 3D 博物馆** | `hardware/index.html` | **1 总入口 + 10 大平台 3D 拆解**：Vera Rubin NVL72 · AMD Helios MI455X · Google TPU v7 Ironwood · 华为 Atlas 950 SuperPoD · Cerebras WSE-3 · GB300 · DGX B200 · RTX PRO 6000D · CloudMatrix 384 · 昇腾 950DT |
| **2** | **⚙️ 生产级软件全栈 3D 殿堂** | `software/index.html` | **1 总图谱（4 层悬浮 3D 架构塔）+ 3 大馆 15 套 3D 场景**：CUDA/Blackwell TMEM & CANN/AscendC 底层算子与通信 · Dynamo/Mooncake/LMCache 与四大推理引擎 · AI Gateway/SLO/可观测/计费/K8s 潮汐混部 |
| **3** | **🧠 前沿大模型 3D 架构与演进** | `models/index.html` | **1 总图谱 + 5 馆（22 款 DIFF=0 模型）+ 🎬 3D Token 奇幻漂流 (`models/token-journey.html`)**：GLM-5.4 · Kimi-K3.1-Pro · DeepSeek-V4.1-Flash · NVIDIA Nemotron 3 Triad · Qwen 2.5→4 十六模型演进 |
| **4** | **📚 AI Infra 全栈原理 3D 学院** | `infra/index.html` | **1 总图谱（6 层 3D 塔）+ 6 馆 24 项核心技术**：5D 并行与集合通信 · 推理引擎内核 · GPU 算子与微块量化 · 投机解码与 MoE/稀疏 KV · 万卡网络与存储 I/O · 吉瓦级算电协同与容错 |
| **5** | **⚖ 软硬件协同 Roofline 模拟器** | `simulator/index.html` | 任意核验模型 × 10 大旗舰硬件双屏对比：权重/KV/SSM 显存预算、最小需卡数、单流 HBM Decode 天花板与 Log-Log Roofline 脊点判别 |

---

## 🏢 0. AI 智算中心 3D 虚拟机房建设与异构集群实验室 (`datacenter/`, 8 场景)

在线入口：`datacenter/index.html`（**8 大交互 3D 场景**，全面覆盖土建强电、液冷制冷、四网组网、BMC 带外、DCIM 物理红线与跨厂异构集群）：
- **① 虚拟机房全景与规划**：冷热通道封闭 + 42U/48U U 位规范 + 三层上走线桥架（黄槽光纤 / 中层弱电 / 底层强电，≥300mm 隔离）+ 列头配电柜 & CDU 液冷。
- **② 四网物理隔离全景（组网核心 ①）**：单台 8 卡 AI 服务器 13 根数据/管理线 + 6 根电源线实景拆解（`8×400G/800G` 算力 RDMA + `2×100G` 存储 + `2×25G/100G` 业务 MLAG + `1×1G` BMC 带外）。
- **③ Rail-Optimized 轨优化与 Clos Fat-Tree 组网（组网核心 ②）**：支持 `64–8,192` 卡与 `1:1 / 2:1 / 4:1` 收敛比实时推演 Leaf/Spine/Super-Spine 交换机台数、OSFP 光模块 BOM 精算与线缆选型（DAC / AEC / SR8 / DR8）。
- **④ RoCEv2 vs InfiniBand 实战调优与排障（组网核心 ③）**：3D 缓存水位槽动态演示裸跑丢包、PFC 配错引发反向死锁、ECN (`K_min/K_max`) + CNP 降速与 Packet Spraying 打破 ECMP 哈希极化，附精确 BDP Headroom 计算。
- **⑤ 供配电 2N 双路冗余、三相负载与故障演练**：市电 → ATS/柴发 → 2N UPS → 列头柜 → 机柜左右双竖装 PDU → 5+1 电源，可模拟 A 路断电 / PDU 跳闸验证 40–45% 单路负载安全红线与 380V 三相电流公式。
- **⑥ BMC / IPMI / Redfish 带外管理与 PXE 运维**：透视独立 `5V_STBY` 供电的 AST2600/OpenBMC 芯片，交互演示关机态 Redfish 唤醒、OS 蓝屏 HTML5 KVM/SOL 救砖、千台 PXE 批量装机与 HBM ECC/漏液自动降频告警。
- **⑦ AI 智算机房 DCIM、承重与消防物理红线**：覆盖 ASHRAE W17–W45 液冷供水温度包络、GB300 NVL72 单柜 `1,360 kg` 承重加固与楼板荷载红线、浸没/冷板漏液检测及 NFPA 2001 洁净气体灭火联动演练。
- **⑧ 异构算力集群跨厂协同调度与统一织网**：模拟 NVIDIA GPU + 华为昇腾 NPU 等跨厂商算力孤岛的统一路由、跨岛 Prefill-Decode (PD) 分离协同调度与异构算力池化编排。

---

## 🏛️ 1. 全球十大旗舰 AI 算力硬件 3D 博物馆 (`hardware/`)

总入口：`hardware/index.html`（十大旗舰 3D 入口、4 维尺度对比、0 误差全参数横向矩阵与 4 步学习路线）

| 阵营 | 平台 | 核心规格（0 误差审计） | 3D 实验室入口 |
|---|---|---|---|
| **NVIDIA** | **Vera Rubin NVL72** | 72× Rubin 双芯 + 36× Vera CPU · NVFP4 `2.52 稠 / 3.60 稀 EF` · `20.736 TB` HBM4 (`22 TB/s/卡`) · NVLink 6 `259.2 TB/s` 双向 · 800V DC | `hardware/vera-rubin-nvl72.html` |
| **AMD** | **Helios Rack (72× MI455X)** | 72× MI455X (CDNA 5) + 18× EPYC Venice · MXFP4 `2.902 EF` 稠密 · **`31.104 TB` HBM4** (`23.3 TB/s/卡`) · 开放 UALink `259.2 TB/s` 双向 | `hardware/amd-helios-mi455x.html` |
| **Google** | **TPU v7 Ironwood** | 双 Chiplet (2 TC + 4 SC) · FP8 `4,614 TF`/芯 · `192 GiB` HBM3e (`7.38 TB/s`) · 64 芯 4×4×4 3D Torus → **9,216 芯 OCS Pod (`42.52 EF`)** | `hardware/tpu-v7-ironwood.html` |
| **华为昇腾** | **Atlas 950 SuperPoD** | **8,192× 昇腾 950DT** (128 液冷计算柜 + 32 通信柜) · FP4 `16 EF` / FP8 `8 EF` (bin) · `1,152 TiB` HiZQ 2.0 · UB 2.0 `16 PB/s` 双向 | `hardware/atlas-950-superpod.html` |
| **Cerebras** | **CS-3 / WSE-3** | `46,225 mm²` 整片 5nm 晶圆 (4T 晶体管 / 90 万核) · `44 GB` 片上 SRAM @ **`21 PB/s`** · 2D Mesh `214 Pb/s = 26.75 PB/s` · `125 PF` 稀疏 FP16 | `hardware/cerebras-wse3.html` |
| **NVIDIA** | **GB300 NVL72** | 72× B300 + 36× Grace · FP4 `1.08 稠 / 1.44 稀 EF` · `20.7 TB` HBM3e · NVLink 5 `130 TB/s` 双向 · `132–142 kW` | `hardware/gb300.html` |
| **NVIDIA** | **DGX B200** | 8× B200 SXM6 + 2× Xeon 8570 · FP4 `72 稠 / 144 稀 PF` · `1.44 TB` HBM3e (`64 TB/s`) · 10U 纯风冷 `~14.3 kW` | `hardware/dgx-b200.html` |
| **NVIDIA** | **RTX PRO 6000D × GLM-5.4** | GB202 `156 SM` · `84 GB` GDDR7 ECC (`1.57 TB/s`) · 单卡解剖 + SM 仿真 + 无 NVLink 8 卡组网 + PD 分离沙盘 | `hardware/rtx-pro-6000d.html` |
| **华为昇腾** | **CloudMatrix 384** | 12 液冷计算柜 + 4 风冷 UB 柜 · 384× 910C · BF16 `~300–307 PF` · `49.2 TB` HBM · `6,912× 400G LPO` 全光 | `hardware/cloudmatrix-384.html` |
| **华为昇腾** | **昇腾 950DT (Atlas 650E)** | 14U VCE 纯风冷 8 卡 · MXFP4 `12.4–14.3 PF` · `4.0 TB/s/卡` · UB 2.0 `13.4 TB/s` 双向 + 双机 16 卡无交换直连 | `hardware/ascend-950dt.html` |

---

## ⚙️ 2. AI Token 工厂软件全栈 3D 殿堂 (`software/`, 1 总图谱 + 3 大馆 15 场景)

统一总图谱：`software/index.html`（L1–L4 四层悬浮 3D 软件全栈架构塔 + 15 套生产级系统速查矩阵 + 工程角色进阶路线）

| 实验室 | 入口 | 内置交互式 3D 仿真场景（共 21 场景） |
|---|---|---|
| **SW 00 · 服务器内部全数据路径与环境变量 3D** | `software/server-datapaths.html` | ① 整机 6 大物理通路全景（NVIDIA 8×B200 vs 华为 8×950DT）· ② 机内卡间 P2P（`NCCL_P2P_DISABLE`/`LEVEL`/`NVLS`/`HCCL_ALGO` 实时改道）· ③ 跨机 RDMA/GDR/IBGDA（`NCCL_NET_GDR_LEVEL`/`NVSHMEM_IB_ENABLE_IBGDA`/`HCCL_RDMA_TC`）· ④ CPU/NUMA/并发队列与显存（`CUDA_DEVICE_MAX_CONNECTIONS`/`TASK_QUEUE_ENABLE`/`expandable_segments`）· ⑤ 存储 NVMe/GDS/KV 卸载（`CUFILE_ENV_PATH_JSON`/`LMCACHE_CUFILE_BUFFER_SIZE`）· ⑥ 4 套生产级可复制 `export` 配方 |
| **SW 01 · 底层算子与通信内核** | `software/low-level-stack.html` | ① CUDA & Blackwell `tcgen05` / `256 KiB TMEM` · ② 华为 CANN & 达芬奇 `1 AIC : 2 AIV` (`MTE1/2/3/Fixpipe`) · ③ NCCL (`LL/LL128/NVLS`) vs HCCL vs IBGDA · ④ FlashMLA & MoE Grouped-GEMM 分块流水 · ⑤ CUDA vs CANN vs ROCm 6 层全栈对照 |
| **SW 02 · 分布式推理引擎与 KV OS** | `software/token-factory-os.html` | ① NVIDIA Dynamo 全架构（Smart Router / Planner / NIXL `<1ms` / KVBM）· ② Mooncake Conductor & Transfer Engine（FAST '25 `+525%` 吞吐）· ③ LMCache L1–L4 分层卸载与 CacheBlend（`~15%` 局部重算）· ④ 四大推理引擎横评（vLLM / SGLang / TensorRT-LLM / MindIE）· ⑤ 异构算力池 PD 分离混部 |
| **SW 03 · Token 工厂运营与潮汐调度** | `software/factory-ops.html` | ① AI Gateway（Envoy / GIE 前缀感知路由与令牌桶限流）· ② SLO 弹性扩缩与多租户分级队列 · ③ 全链路可观测（DCGM / `npu-exporter` / OTel）与慢请求 3 秒下钻 · ④ Token 计费、90% Prompt Cache 折价与单位毛利核算 · ⑤ K8s / Kueue / Volcano / HAMi 异构池化与昼夜潮汐混部 |

---

## 🧠 3. 前沿大模型 3D 架构与演进图谱 (`models/`, 5 馆 22 模型 + 3D 奇幻漂流)

总入口：`models/index.html` · 科普影院：**`models/token-journey.html`**（🎬 **30 秒 3D 看懂：1 个 Token 从分词、Embedding、Attention/SSM、MoE 路由到投机解码的完整奇幻漂流**）

| 展馆 | 入口 | 收录模型（全部 `DIFF = 0` 核验） | 核心架构范式 |
|---|---|---|---|
| **GLM-5.4** | `models/glm-5.4/index.html` | `zai-org/GLM-5.4` (`753.99B`) | Loop Transformer (`79L → 106+1` 步) · 稀疏 MLA + 共享 DSA + Two-Bank SWA |
| **Kimi-K3.1-Pro** | `models/kimi-k3.1-pro/index.html` | `moonshotai/Kimi-K3.1-Pro` (`2.780T`) | `93L` (`69 KDA + 24 Gated DSA`, NoPE) · Block AttnRes(`12`) · `896` MXFP4 LatentMoE |
| **DeepSeek-V4.1-Flash** | `models/deepseek-v4.1-flash/index.html` | `deepseek-ai/DeepSeek-V4.1-Flash` (`763.21B`) | CED `20+20L` · CSA2 (`890 B/tok`) · `196.6B` Engram · mHC(`×4`) |
| **NVIDIA Nemotron 3 Triad** | `models/nvidia-nemotron/index.html` | `Ultra 550B-A55B` (`560.52B`) · `Super 120B-A12B` (`123.61B`) · `Nano 30B-A3B` (`31.58B`) | Hybrid **Mamba-2 + LatentMoE (`relu²`) + NoPE GQA-2** + MTP (`1M` 状态缩减 `34.9×–43.1×`) |
| **Qwen 2.5 → Qwen 4 全代演进馆** | `models/qwen-evolution/index.html` | **16 款 Dense & MoE 开源模型**（Qwen 2.5 → Qwen 3 → Qwen 3-Next → Qwen 3.5 → Qwen 3.6 → `Qwen3.8-2.4T-A95B` & `Flash-Next` → `Qwen4-35B-A3B`） | **Full GQA → QK-Norm → 3:1 Gated DeltaNet + Swish Full + Early-Fusion ViT → QSA + HC4 + Layer-2 N-gram PLE** 与 5×–9× KV 坍缩 |

---

## 📚 4. AI Infra 全栈核心技术 3D 学院 (`infra/`, 6 馆 / 24 项核心技术)

统一总图谱：`infra/index.html`（6 层悬浮 3D 全栈架构塔 + 24 项技术速查矩阵 + 学习路径）

| 实验室 | 入口 | 覆盖的核心技术（全交互 Three.js 3D + 实时公式验算） |
|---|---|---|
| **01 · 分布式并行与集合通信** | `infra/parallelism.html` | DP/ZeRO-1/2/3 & FSDP (`16Ψ/N`) · TP+SP · PP 3D 时空流水线 (GPipe/1F1B/Interleaved/DualPipe) · EP (All-to-All) & CP (Ring Attention) · Ring vs Tree 集合通信原语 |
| **02 · 大模型推理引擎内核** | `infra/inference-engine.html` | Prefill GEMM vs Decode GEMV 物理本质 · Continuous Batching & Chunked Prefill · PagedAttention & RadixAttention 3D 前缀树 · PD 分离架构 (Mooncake/DistServe) |
| **03 · GPU 算子、显存与量化** | `infra/kernels-memory.html` | HBM→L2→SRAM→Reg+TMA 存储金字塔 · FlashAttention-1/2/3/4 Tiling & Online Softmax (`O(N²)→O(N)`) · BF16/FP8/MXFP4 (`4.25b`)/NVFP4 (`4.50b`) 微块量化 · 算子融合 & CUDA Graph |
| **04 · 投机解码、MoE 与稀疏 KV** | `infra/speculative-moe.html` | Draft-Verify / EAGLE 树 / MTP 无损验收 (`E[L]=(1-α^(γ+1))/(1-α)`) · DeepEP 双微批通信掩盖与 EPLB 热点均衡 · 1M 上下文 MHA→GQA→MLA→O(1) SSM→QSA 坍缩 |
| **05 · 万卡集群网络与存储 I/O** | `infra/networking-fabric.html` | 2m 无源铜缆 vs DSP/LPO/CPO 硅光 · Fat-Tree (`k³/4`) & Rail-Optimized 轨优化 · GPUDirect RDMA vs TCP/IP & Packet Spraying · 异步 Checkpoint & 3FS/多级 KV 卸载 |
| **06 · 吉瓦级算电协同与容错** | `infra/cluster-ops-energy.html` | 800V DC 供配电 (`P_loss=I²R`, `14.81×` 降流) · 液冷 DLC (`Q=ṁ·c_p·ΔT`) & PUE · 万卡故障注入自愈与 ETTR · Token 工厂经济学 (`$/M Tokens` · MFU · Goodput · SLO) |

---

## ⚖ 5. Token Factory 软硬件协同部署模拟器 (`simulator/`)

在线入口：`simulator/index.html`（支持将任意 22 款核验大模型与任意 10 大硬件平台配对，含 A vs B 双硬件同屏对比）：
- 权重显存（优先采用 HuggingFace 实测 NVFP4/BF16 字节数）+ KV Cache + O(1) SSM/Mamba/DeltaNet 状态占用
- 最小卡数/机柜数与并行切分建议
- 单流 HBM 带宽 Decode 理论天花板、算术强度（Arithmetic Intensity）与 **Log-Log Roofline 脊点判别**

---

## 📂 仓库目录树（Repository Directory Tree）

```text
token-factory-atlas/
├── index.html                        # 个人旗舰主页 & 6 大支柱 3D 展厅总览
├── datacenter/
│   └── index.html                    # Pillar 0 · 3D 虚拟机房与异构集群实验室（8 场景）
├── hardware/                         # Pillar 1 · 全球十大旗舰 AI 硬件 3D 博物馆（11 页）
│   ├── index.html                    #   总入口、尺度对比与 10 平台审计矩阵
│   ├── vera-rubin-nvl72.html         #   NVIDIA Vera Rubin NVL72 (800V / HBM4 / NVLink 6)
│   ├── amd-helios-mi455x.html        #   AMD Helios Rack 72× MI455X (UALink / HBM4)
│   ├── tpu-v7-ironwood.html          #   Google TPU v7 Ironwood (3D Torus + OCS Pod)
│   ├── atlas-950-superpod.html       #   华为 Atlas 950 SuperPoD (8,192 卡全光 UB 2.0)
│   ├── cerebras-wse3.html            #   Cerebras CS-3 / WSE-3 晶圆级引擎
│   ├── gb300.html                    #   NVIDIA GB300 NVL72
│   ├── dgx-b200.html                 #   NVIDIA DGX B200 (8 卡 SXM6)
│   ├── rtx-pro-6000d.html            #   NVIDIA RTX PRO 6000D × GLM-5.4 沙盘
│   ├── cloudmatrix-384.html          #   华为 CloudMatrix 384 (384× 910C)
│   └── ascend-950dt.html             #   华为昇腾 950DT (Atlas 650E)
├── software/                         # Pillar 2 · Token 工厂软件全栈 3D 殿堂（4 页 · 15 场景）
│   ├── index.html                    #   4 层悬浮 3D 架构塔 + 15 系统速查矩阵
│   ├── low-level-stack.html          #   SW 01 · CUDA/TMEM & CANN/AscendC & NCCL/HCCL
│   ├── token-factory-os.html         #   SW 02 · Dynamo · Mooncake · LMCache · 四大引擎
│   └── factory-ops.html              #   SW 03 · AI Gateway · SLO · 计费 · K8s 潮汐混部
├── models/                           # Pillar 3 · 前沿大模型 3D 架构与演进图谱（7 页 · 22 模型）
│   ├── index.html                    #   大模型展厅总图谱
│   ├── token-journey.html            #   🎬 3D Token 奇幻漂流（科普交互影院）
│   ├── glm-5.4/index.html            #   GLM-5.4 (753.99B Loop Transformer)
│   ├── kimi-k3.1-pro/index.html      #   Kimi-K3.1-Pro (2.780T Hybrid KDA + Gated DSA)
│   ├── deepseek-v4.1-flash/index.html#   DeepSeek-V4.1-Flash (763.21B CED + CSA2 + Engram)
│   ├── nvidia-nemotron/index.html    #   NVIDIA Nemotron 3 Triad (Ultra/Super/Nano)
│   └── qwen-evolution/index.html     #   Qwen 2.5 → Qwen 4 十六模型四代演进馆
├── infra/                            # Pillar 4 · AI Infra 原理 3D 学院（7 页 · 24 技术）
│   ├── index.html                    #   6 层悬浮 3D 全栈塔 + 24 技术矩阵
│   ├── parallelism.html              #   LAB 01 · 5D 并行与集合通信
│   ├── inference-engine.html         #   LAB 02 · 大模型推理引擎内核
│   ├── kernels-memory.html           #   LAB 03 · GPU 算子、显存与微块量化
│   ├── speculative-moe.html          #   LAB 04 · 投机解码、MoE 与稀疏 KV
│   ├── networking-fabric.html        #   LAB 05 · 万卡集群网络与存储 I/O
│   └── cluster-ops-energy.html       #   LAB 06 · 吉瓦级算电协同、液冷与容错
├── simulator/
│   └── index.html                    # Pillar 5 · Model × Hardware Roofline 协同模拟器
├── src/                              # 模块化 Three.js 场景引擎、UI 壳层与核验数据目录
│   ├── core/ · data/ · utils/        #   渲染核心、共享材质与静态参数目录
│   ├── home/ · datacenter/ · platforms/
│   ├── software/ · infra/ · models-lab/ · simulator/
├── data/                             # 源数据审计档案（仅本地复验，不打入 dist/ 静态包）
├── scripts/                          # Python 0 误差算术与全站一致性审计脚本
│   ├── qa_audit_all.py               #   全站数据锚点与交叉一致性 QA 审计
│   ├── verify_nvidia_nemotron.py     #   Nemotron 3 Triad DIFF=0 参数与 KV 复验
│   └── verify_qwen_evolution.py      #   Qwen 2.5→4 16 模型 DIFF=0 参数与 KV 复验
├── vite.config.js                    # 多入口静态构建配置（32 页打包，剔除 raw data/ 膨胀）
└── package.json
```

---

## 🛠️ 本地运行与零误差复验

```bash
npm install
npm run dev      # 启动本地开发服务器 http://localhost:5173/
npm run build    # 构建完整 32 页静态站点到 dist/（不含冗余 data/ 审计归档）

# 运行全站 QA 审计与 HuggingFace DIFF=0 参数复验
python scripts/qa_audit_all.py
python scripts/verify_nvidia_nemotron.py
python scripts/verify_qwen_evolution.py
```
