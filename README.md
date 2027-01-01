# ⚡ AI Token Factory 3D Atlas

> **在线访问（GitHub Pages）**：[**https://weyeeji.github.io/token-factory-atlas/**](https://weyeeji.github.io/token-factory-atlas/)

一座打通 **「800V 液冷超节点 & 芯片互联 → 0 字节核验万亿模型权重 → Model × Hardware Roofline 软硬件协同部署」** 的纯前端交互式 3D AI Systems 展厅与个人技术主页。

所有硬件参数均经 **Python 105/105 算术断言核验**（严格区分稠密/稀疏、单向/双向、Bytes/Bits，未披露项明确标注）；所有模型参数均基于真实 HuggingFace `config.json` 与 `safetensors.total` 完成 **`DIFF = 0` 精确核验**。

---

## 🏢 0. AI 智算中心 3D 虚拟机房建设与组网实验室 (`datacenter/`, 重点在组网)

在线入口：`datacenter/index.html`（6 大交互 3D 场景，涵盖强电、制冷、布线、**组网实战**与 BMC 运维）：
- **① 虚拟机房全景与规划**：冷热通道封闭 + 42U/48U U位规范 + 三层上走线桥架（黄槽光纤 / 中层弱电 / 底层强电，≥300mm 隔离）+ 列头配电柜 & CDU 液冷。
- **② 四网物理隔离全景（组网核心 ①）**：单台 8 卡 AI 服务器 13 根数据/管理线 + 6 根电源线实景拆解（`8×400G/800G` 算力 RDMA + `2×100G` 存储 + `2×25G/100G` 业务 MLAG + `1×1G` BMC 带外）。
- **③ Rail-Optimized 轨优化与 Clos Fat-Tree 组网（组网核心 ②）**：支持 `64–8,192` 卡与 `1:1 / 2:1 / 4:1` 收敛比实时推演 Leaf/Spine/Super-Spine 交换机台数、OSFP 光模块 BOM 精算与线缆选型（DAC / AEC / SR8 / DR8）。
- **④ RoCEv2 vs InfiniBand 实战调优与排障（组网核心 ③）**：3D 缓存水位槽动态演示裸跑丢包、PFC 配错引发反向死锁、ECN (`K_min/K_max`) + CNP 降速与 Packet Spraying 打破 ECMP 哈希极化，附精确 BDP Headroom 计算。
- **⑤ 供配电 2N 双路冗余、三相负载与故障演练**：市电 → ATS/柴发 → 2N UPS → 列头柜 → 机柜左右双竖装 PDU → 5+1 电源，可模拟 A 路断电 / PDU 跳闸验证 40–45% 单路负载安全红线与 380V 三相电流公式。
- **⑥ BMC / IPMI / Redfish 带外管理与 PXE 运维**：透视独立 `5V_STBY` 供电的 AST2600/OpenBMC 芯片，交互演示关机态 Redfish 唤醒、OS 蓝屏 HTML5 KVM/SOL 救砖、千台 PXE 批量装机与 HBM ECC/漏液自动降频告警。

---

## 🏛️ 1. 全球十大旗舰 AI 算力硬件 3D 博物馆 (`hardware/`)

| 阵营 | 平台 | 核心规格（0 误差审计） | 3D 实验室入口 |
|---|---|---|---|
| **NVIDIA** | **Vera Rubin NVL72** *(NEW)* | 72× Rubin 双芯 + 36× Vera CPU · NVFP4 `2.52 稠 / 3.60 稀 EF` · `20.736 TB` HBM4 (`22 TB/s/卡`) · NVLink 6 `259.2 TB/s` 双向 · 800V DC | `hardware/vera-rubin-nvl72.html` |
| **AMD** | **Helios Rack (72× MI455X)** *(NEW)* | 72× MI455X (CDNA 5) + 18× EPYC Venice · MXFP4 `2.902 EF` 稠密 · **`31.104 TB` HBM4** (`23.3 TB/s/卡`) · 开放 UALink `259.2 TB/s` 双向 | `hardware/amd-helios-mi455x.html` |
| **Google** | **TPU v7 Ironwood** *(NEW)* | 双 Chiplet (2 TC + 4 SC) · FP8 `4,614 TF`/芯 · `192 GiB` HBM3e (`7.38 TB/s`) · 64 芯 4×4×4 3D Torus → **9,216 芯 OCS Pod (`42.52 EF`)** | `hardware/tpu-v7-ironwood.html` |
| **华为昇腾** | **Atlas 950 SuperPoD** *(NEW)* | **8,192× 昇腾 950DT** (128 液冷计算柜 + 32 通信柜) · FP4 `16 EF` / FP8 `8 EF` (bin) · `1,152 TiB` HiZQ 2.0 · UB 2.0 `16 PB/s` 双向 | `hardware/atlas-950-superpod.html` |
| **Cerebras** | **CS-3 / WSE-3** *(NEW)* | `46,225 mm²` 整片 5nm 晶圆 (4T 晶体管 / 90 万核) · `44 GB` 片上 SRAM @ **`21 PB/s`** · 2D Mesh `214 Pb/s = 26.75 PB/s` · `125 PF` 稀疏 FP16 | `hardware/cerebras-wse3.html` |
| **NVIDIA** | **GB300 NVL72** | 72× B300 + 36× Grace · FP4 `1.08 稠 / 1.44 稀 EF` · `20.7 TB` HBM3e · NVLink 5 `130 TB/s` 双向 · `132–142 kW` | `hardware/gb300.html` |
| **NVIDIA** | **DGX B200** | 8× B200 SXM6 + 2× Xeon 8570 · FP4 `72 稠 / 144 稀 PF` · `1.44 TB` HBM3e (`64 TB/s`) · 10U 纯风冷 `~14.3 kW` | `hardware/dgx-b200.html` |
| **NVIDIA** | **RTX PRO 6000D × GLM-5.4** | GB202 `156 SM` · `84 GB` GDDR7 ECC (`1.57 TB/s`) · 单卡解剖 + SM 仿真 + 无 NVLink 8 卡组网 + PD 分离沙盘 | `hardware/rtx-pro-6000d.html` |
| **华为昇腾** | **CloudMatrix 384** | 12 液冷计算柜 + 4 风冷 UB 柜 · 384× 910C · BF16 `~300–307 PF` · `49.2 TB` HBM · `6,912× 400G LPO` 全光 | `hardware/cloudmatrix-384.html` |
| **华为昇腾** | **昇腾 950DT (Atlas 650E)** | 14U VCE 纯风冷 8 卡 · MXFP4 `12.4–14.3 PF` · `4.0 TB/s/卡` · UB 2.0 `13.4 TB/s` 双向 + 双机 16 卡无交换直连 | `hardware/ascend-950dt.html` |

---

## 🧠 2. 前沿大模型 3D 架构与代际演进图谱 (`models/`)

| 展馆 | 收录模型（全部 `DIFF = 0` 核验） | 核心架构范式 |
|---|---|---|
| **GLM-5.4** | `zai-org/GLM-5.4` (`753.99B`) | Loop Transformer (`79L → 106+1` 步) · 稀疏 MLA + 共享 DSA + Two-Bank SWA |
| **Kimi-K3.1-Pro** | `moonshotai/Kimi-K3.1-Pro` (`2.780T`) | `93L` (`69 KDA + 24 Gated DSA`, NoPE) · Block AttnRes(`12`) · `896` MXFP4 LatentMoE |
| **DeepSeek-V4.1-Flash** | `deepseek-ai/DeepSeek-V4.1-Flash` (`763.21B`) | CED `20+20L` · CSA2 (`890 B/tok`) · `196.6B` Engram · mHC(`×4`) |
| **NVIDIA Nemotron 3 Triad** *(NEW)* | `Ultra 550B-A55B` (`560.52B`) · `Super 120B-A12B` (`123.61B`) · `Nano 30B-A3B` (`31.58B`) | Hybrid **Mamba-2 + LatentMoE (`relu²`) + NoPE GQA-2** + MTP (`1M` 状态缩减 `34.9×–43.1×`) |
| **Qwen 2.5 → Qwen 4 全代演进对比馆** *(NEW)* | **16 款 Dense & MoE 开源模型**（Qwen 2.5 → Qwen 3 → Qwen 3-Next → Qwen 3.5 → Qwen 3.6 → `Qwen3.8-2.4T-A95B` & `Flash-Next` → `Qwen4-35B-A3B`） | 清晰呈现 **Full GQA → QK-Norm → 3:1 Gated DeltaNet + Swish Full + Early-Fusion ViT → QSA + HC4 + Layer-2 N-gram PLE** 的代际演化与 5×–9× KV 坍缩 |

---

## 📚 3. AI Infra 全栈核心技术 3D 学院 (`infra/`, 6 馆 / 24 项核心技术)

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

## ⚖ 4. Token Factory 软硬件协同部署模拟器 (`simulator/`)

支持将任意核验大模型与任意 10 大硬件平台配对（含 A vs B 双硬件同屏对比），实时计算：
- 权重显存（优先采用 HuggingFace 实测 NVFP4/BF16 字节数）+ KV Cache + O(1) SSM/Mamba/DeltaNet 状态占用
- 最小卡数/机柜数与并切方案
- 单流 HBM 带宽 Decode 理论天花板、算术强度（Arithmetic Intensity）与 **Log-Log Roofline 脊点判别**

---

## 🛠️ 本地运行与零误差复验

```bash
npm install
npm run dev      # 启动本地开发服务器 http://localhost:5173/
npm run build    # 构建完整静态站点到 dist/

# 复验 HuggingFace 模型真实参数与 KV 数学 (DIFF = 0)
python scripts/verify_nvidia_nemotron.py
python scripts/verify_qwen_evolution.py
```
