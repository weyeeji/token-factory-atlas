# GLM-5.4 HuggingFace 官方配置文件与逐层核验说明

本目录保存直接同步自 HuggingFace 官方仓库 [`zai-org/GLM-5.4`](https://huggingface.co/zai-org/GLM-5.4) 的核心模型配置文件，并提供与 [`zai-org/GLM-5.4-BF16`](https://huggingface.co/zai-org/GLM-5.4-BF16) 的配置差异说明、79 层语言模型物理层逐层排布表，以及单层与全模型 0-Byte 参数/字节校验公式。

---

## 1. 目录内官方配置文件说明

所有 JSON 文件均直接取自 `https://huggingface.co/zai-org/GLM-5.4/raw/main/`，已通过 JSON 语法解析与逐字节一致性校验：

| 文件名 | 大小 | 来源 URL | 用途说明 |
| :--- | ---: | :--- | :--- |
| [`config.json`](./config.json) | `56,725 B` | `https://huggingface.co/zai-org/GLM-5.4/raw/main/config.json` | 顶层多模态模型配置（`GlmLoopForConditionalGeneration`），包含语言主干 `text_config`（`glm_loop_text`）、视觉编码器 `vision_config`（`glm_loop_vision`）、特殊 Token ID、以及默认的 MXFP8 `quantization_config`（含 893 项不量化模块列表）。 |
| [`processor_config.json`](./processor_config.json) | `909 B` | `https://huggingface.co/zai-org/GLM-5.4/raw/main/processor_config.json` | 多模态预处理器配置（`Glm5NextProcessor`），定义图像（`Glm5NextImageProcessor`，`min=16, max=8000` tokens）与视频（`Glm5NextVideoProcessor`，`fps=2`，`min=16, max=240000` tokens）的归一化均值/方差、`patch_size=14`、`temporal_patch_size=2`、`merge_size=2`。 |
| [`generation_config.json`](./generation_config.json) | `194 B` | `https://huggingface.co/zai-org/GLM-5.4/raw/main/generation_config.json` | 默认推理采样与停止符配置：`temperature=1.0`、`top_p=0.95`、`pad_token_id=154820`、`eos_token_id=[154820, 154827, 154829]`、`transformers_version="5.28.0"`。 |

> 说明：官方仓库中的 `model.safetensors.index.json`（MXFP8 版约 13.17 MB / BF16 版约 6.33 MB）与 `tokenizer.json`（约 20.22 MB）体积较大，未放入本仓库；本文档中的张量数与字节数均已对照线上官方索引文件完成 0-Byte 核验。

---

## 2. `zai-org/GLM-5.4` 与 `zai-org/GLM-5.4-BF16` 配置差异

经逐键比对，[`zai-org/GLM-5.4/config.json`](https://huggingface.co/zai-org/GLM-5.4/raw/main/config.json)（56,725 B）与 [`zai-org/GLM-5.4-BF16/config.json`](https://huggingface.co/zai-org/GLM-5.4-BF16/raw/main/config.json)（7,143 B）在所有模型结构字段（`architectures`、`model_type`、`text_config`、`vision_config`、`tie_word_embeddings`、`transformers_version` 及全部特殊 Token ID）上**完全一致**，两者的 `processor_config.json` 与 `generation_config.json` 亦完全一致。

**唯一差异**是 `zai-org/GLM-5.4/config.json` 顶层多出一个 `quantization_config` 字段（`zai-org/GLM-5.4-BF16/config.json` 中无此字段）：

| 配置项 | `zai-org/GLM-5.4`（默认 MXFP8） | `zai-org/GLM-5.4-BF16` |
| :--- | :--- | :--- |
| `quantization_config` | 存在（MXFP8 量化配置） | 不存在（全量 BF16 + 路由偏置 FP32） |
| `quant_method` | `"mxfp8"` | — |
| `fmt` | `"e4m3"`（权重 FP8 E4M3，1 Byte/元素） | — |
| `scale_fmt` | `"ue8m0"`（无符号 8-bit 纯指数缩放因子，1 Byte/块） | — |
| `weight_block_size` | `[1, 32]`（沿输入维度每 32 个元素共享 1 个缩放因子） | — |
| `activation_scheme` | `"dynamic"`（激活值在线动态量化） | — |
| `modules_to_not_convert` | 共 **893** 项（保持 BF16 / FP32，不转为 MXFP8） | — |
| Safetensors 张量总数 | `118,980`（`59,936` 权重 + `59,044` 个 `weight_scale_inv`） | `59,936` |
| 官方 `metadata.total_size` | `780,221,386,756` Bytes（约 `726.64 GiB`） | `1,507,971,760,132` Bytes（约 `1,404.41 GiB`） |

### `modules_to_not_convert`（893 项）精确分类

| 类别 | 配置项数 | 对应张量说明 |
| :--- | ---: | :--- |
| 视觉编码器与投影对齐层 | `348` | `model.visual.*` 全部 `347` 个权重/偏置张量 + 顶层模块名 `"visual"`（共 `348` 项） |
| 语言层 RMSNorm（79 层 × 4） | `316` | `layers.0..78` 每层的 `input_layernorm`、`post_attention_layernorm`、`self_attn.q_a_layernorm`、`self_attn.kv_a_layernorm` |
| MoE 路由器（76 层 × 2） | `152` | `layers.3..78` 每层的 `mlp.gate`（BF16）与 `mlp.gate.e_score_correction_bias`（FP32） |
| DSA 索引器敏感子层（22 层 × 3） | `66` | 22 个 Full Indexer 层的 `indexer.k_norm`、`indexer.k_norm.bias`、`indexer.weights_proj`（索引器中的 `wq_b` 与 `wk` 仍执行 MXFP8 量化） |
| 循环阻尼门控（2 门 × 2） | `4` | 配置中写作 `model.language_model.loop_damp_gates.{0,1}` 及其 `.bias`（实际 Safetensors 权重键名为 `loop_region_gate_1_{0,1}.{weight,bias}`） |
| MTP 专用投影与归一化 | `4` | `layers.78` 的 `eh_proj`、`enorm`、`hnorm`、`shared_head.norm` |
| 词表、末层 Norm 与输出头 | `3` | `model.language_model.embed_tokens`、`model.language_model.norm`、`lm_head` |
| **合计** | **`893`** | **对应 `892` 个不量化物理张量 + `1` 个 `"visual"` 容器名** |

---

## 3. 79 层语言模型物理层排布清单（`layers.0..78`）

根据 `text_config` 中的 `num_hidden_layers=78`、`num_nextn_predict_layers=1`、`loop_prelude_layers=26`、`loop_layers=28`（`loop_cycles=2`）、`loop_coda_layers=24`、`first_k_dense_replace=3`、`mlp_layer_types` 与 `indexer_types`，79 个物理层的逐层排布如下：

- **阶段划分**：
  - **Prelude Dense**：`layers.0..2`（3 层，官方图 `L1–L3`），执行 1 次（Step 1–3）
  - **Prelude MoE**：`layers.3..25`（23 层，官方图 `L4–L26`），执行 1 次（Step 4–26）
  - **Loop Core**：`layers.26..53`（28 层，官方图 `L27–L54`），共享同一套物理权重执行 2 次（Pass 1: Step 27–54；Pass 2: Step 55–82；Pass 1 出口过 `loop_region_gate_1_0`，Pass 2 出口过 `loop_region_gate_1_1`）
  - **Coda MoE**：`layers.54..77`（24 层，官方图 `L55–L78`），执行 1 次（Step 83–106）
  - **MTP**：`layers.78`（1 层，辅助投机预测层，独立于主干 `L1–L78`），按起草步执行（Step 107）
- **Indexer 共享规则**：
  - `layers.0` 与 `layers.1` 为独立 `full` Indexer；`layers.2` 为 `full` Indexer 并向 `layers.3..5` 广播 Top-2048 下标；
  - `layers.6..77` 严格按 4 层一组 `[full, shared, shared, shared]` 周期排布（共 18 组）；
  - Loop Core 的 7 个 `full` Indexer（`layers.26, 30, 34, 38, 42, 46, 50`）仅在 **Pass 1** 执行，**Pass 2** 全部跳过 Indexer 计算并直接复用 Pass 1 生成的 Top-2048 下标；
  - `layers.78`（MTP）拥有第 22 个物理 `full` Indexer（配置 `index_share_for_mtp_iteration=true`，连续多步 MTP 起草时可跨步复用索引）。

| 物理层索引 (0-indexed) | 所属阶段 | 官方图对应层号 (1-indexed) | FFN 类型 | Indexer 类型及复用源层 | 执行次数与推理步号 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `layers.0` | Prelude Dense | `L1` | Dense 12288 | `full`（独立） | 1 次（Step 1） |
| `layers.1` | Prelude Dense | `L2` | Dense 12288 | `full`（独立） | 1 次（Step 2） |
| `layers.2` | Prelude Dense | `L3` | Dense 12288 | `full`（供 `layers.3..5` 复用） | 1 次（Step 3） |
| `layers.3` | Prelude MoE | `L4` | MoE 256+1×2048 | `shared`（复用 `layers.2`） | 1 次（Step 4） |
| `layers.4` | Prelude MoE | `L5` | MoE 256+1×2048 | `shared`（复用 `layers.2`） | 1 次（Step 5） |
| `layers.5` | Prelude MoE | `L6` | MoE 256+1×2048 | `shared`（复用 `layers.2`） | 1 次（Step 6） |
| `layers.6` | Prelude MoE | `L7` | MoE 256+1×2048 | `full`（供 `layers.7..9` 复用） | 1 次（Step 7） |
| `layers.7` | Prelude MoE | `L8` | MoE 256+1×2048 | `shared`（复用 `layers.6`） | 1 次（Step 8） |
| `layers.8` | Prelude MoE | `L9` | MoE 256+1×2048 | `shared`（复用 `layers.6`） | 1 次（Step 9） |
| `layers.9` | Prelude MoE | `L10` | MoE 256+1×2048 | `shared`（复用 `layers.6`） | 1 次（Step 10） |
| `layers.10` | Prelude MoE | `L11` | MoE 256+1×2048 | `full`（供 `layers.11..13` 复用） | 1 次（Step 11） |
| `layers.11` | Prelude MoE | `L12` | MoE 256+1×2048 | `shared`（复用 `layers.10`） | 1 次（Step 12） |
| `layers.12` | Prelude MoE | `L13` | MoE 256+1×2048 | `shared`（复用 `layers.10`） | 1 次（Step 13） |
| `layers.13` | Prelude MoE | `L14` | MoE 256+1×2048 | `shared`（复用 `layers.10`） | 1 次（Step 14） |
| `layers.14` | Prelude MoE | `L15` | MoE 256+1×2048 | `full`（供 `layers.15..17` 复用） | 1 次（Step 15） |
| `layers.15` | Prelude MoE | `L16` | MoE 256+1×2048 | `shared`（复用 `layers.14`） | 1 次（Step 16） |
| `layers.16` | Prelude MoE | `L17` | MoE 256+1×2048 | `shared`（复用 `layers.14`） | 1 次（Step 17） |
| `layers.17` | Prelude MoE | `L18` | MoE 256+1×2048 | `shared`（复用 `layers.14`） | 1 次（Step 18） |
| `layers.18` | Prelude MoE | `L19` | MoE 256+1×2048 | `full`（供 `layers.19..21` 复用） | 1 次（Step 19） |
| `layers.19` | Prelude MoE | `L20` | MoE 256+1×2048 | `shared`（复用 `layers.18`） | 1 次（Step 20） |
| `layers.20` | Prelude MoE | `L21` | MoE 256+1×2048 | `shared`（复用 `layers.18`） | 1 次（Step 21） |
| `layers.21` | Prelude MoE | `L22` | MoE 256+1×2048 | `shared`（复用 `layers.18`） | 1 次（Step 22） |
| `layers.22` | Prelude MoE | `L23` | MoE 256+1×2048 | `full`（供 `layers.23..25` 复用） | 1 次（Step 23） |
| `layers.23` | Prelude MoE | `L24` | MoE 256+1×2048 | `shared`（复用 `layers.22`） | 1 次（Step 24） |
| `layers.24` | Prelude MoE | `L25` | MoE 256+1×2048 | `shared`（复用 `layers.22`） | 1 次（Step 25） |
| `layers.25` | Prelude MoE | `L26` | MoE 256+1×2048 | `shared`（复用 `layers.22`） | 1 次（Step 26） |
| `layers.26` | Loop Core | `L27` | MoE 256+1×2048 | `full`（Pass 1 供 `layers.27..29` 及 Pass 2 复用） | 2 次（Step 27 / 55） |
| `layers.27` | Loop Core | `L28` | MoE 256+1×2048 | `shared`（复用 `layers.26`） | 2 次（Step 28 / 56） |
| `layers.28` | Loop Core | `L29` | MoE 256+1×2048 | `shared`（复用 `layers.26`） | 2 次（Step 29 / 57） |
| `layers.29` | Loop Core | `L30` | MoE 256+1×2048 | `shared`（复用 `layers.26`） | 2 次（Step 30 / 58） |
| `layers.30` | Loop Core | `L31` | MoE 256+1×2048 | `full`（Pass 1 供 `layers.31..33` 及 Pass 2 复用） | 2 次（Step 31 / 59） |
| `layers.31` | Loop Core | `L32` | MoE 256+1×2048 | `shared`（复用 `layers.30`） | 2 次（Step 32 / 60） |
| `layers.32` | Loop Core | `L33` | MoE 256+1×2048 | `shared`（复用 `layers.30`） | 2 次（Step 33 / 61） |
| `layers.33` | Loop Core | `L34` | MoE 256+1×2048 | `shared`（复用 `layers.30`） | 2 次（Step 34 / 62） |
| `layers.34` | Loop Core | `L35` | MoE 256+1×2048 | `full`（Pass 1 供 `layers.35..37` 及 Pass 2 复用） | 2 次（Step 35 / 63） |
| `layers.35` | Loop Core | `L36` | MoE 256+1×2048 | `shared`（复用 `layers.34`） | 2 次（Step 36 / 64） |
| `layers.36` | Loop Core | `L37` | MoE 256+1×2048 | `shared`（复用 `layers.34`） | 2 次（Step 37 / 65） |
| `layers.37` | Loop Core | `L38` | MoE 256+1×2048 | `shared`（复用 `layers.34`） | 2 次（Step 38 / 66） |
| `layers.38` | Loop Core | `L39` | MoE 256+1×2048 | `full`（Pass 1 供 `layers.39..41` 及 Pass 2 复用） | 2 次（Step 39 / 67） |
| `layers.39` | Loop Core | `L40` | MoE 256+1×2048 | `shared`（复用 `layers.38`） | 2 次（Step 40 / 68） |
| `layers.40` | Loop Core | `L41` | MoE 256+1×2048 | `shared`（复用 `layers.38`） | 2 次（Step 41 / 69） |
| `layers.41` | Loop Core | `L42` | MoE 256+1×2048 | `shared`（复用 `layers.38`） | 2 次（Step 42 / 70） |
| `layers.42` | Loop Core | `L43` | MoE 256+1×2048 | `full`（Pass 1 供 `layers.43..45` 及 Pass 2 复用） | 2 次（Step 43 / 71） |
| `layers.43` | Loop Core | `L44` | MoE 256+1×2048 | `shared`（复用 `layers.42`） | 2 次（Step 44 / 72） |
| `layers.44` | Loop Core | `L45` | MoE 256+1×2048 | `shared`（复用 `layers.42`） | 2 次（Step 45 / 73） |
| `layers.45` | Loop Core | `L46` | MoE 256+1×2048 | `shared`（复用 `layers.42`） | 2 次（Step 46 / 74） |
| `layers.46` | Loop Core | `L47` | MoE 256+1×2048 | `full`（Pass 1 供 `layers.47..49` 及 Pass 2 复用） | 2 次（Step 47 / 75） |
| `layers.47` | Loop Core | `L48` | MoE 256+1×2048 | `shared`（复用 `layers.46`） | 2 次（Step 48 / 76） |
| `layers.48` | Loop Core | `L49` | MoE 256+1×2048 | `shared`（复用 `layers.46`） | 2 次（Step 49 / 77） |
| `layers.49` | Loop Core | `L50` | MoE 256+1×2048 | `shared`（复用 `layers.46`） | 2 次（Step 50 / 78） |
| `layers.50` | Loop Core | `L51` | MoE 256+1×2048 | `full`（Pass 1 供 `layers.51..53` 及 Pass 2 复用） | 2 次（Step 51 / 79） |
| `layers.51` | Loop Core | `L52` | MoE 256+1×2048 | `shared`（复用 `layers.50`） | 2 次（Step 52 / 80） |
| `layers.52` | Loop Core | `L53` | MoE 256+1×2048 | `shared`（复用 `layers.50`） | 2 次（Step 53 / 81） |
| `layers.53` | Loop Core | `L54` | MoE 256+1×2048 | `shared`（复用 `layers.50`） | 2 次（Step 54 / 82） |
| `layers.54` | Coda MoE | `L55` | MoE 256+1×2048 | `full`（供 `layers.55..57` 复用） | 1 次（Step 83） |
| `layers.55` | Coda MoE | `L56` | MoE 256+1×2048 | `shared`（复用 `layers.54`） | 1 次（Step 84） |
| `layers.56` | Coda MoE | `L57` | MoE 256+1×2048 | `shared`（复用 `layers.54`） | 1 次（Step 85） |
| `layers.57` | Coda MoE | `L58` | MoE 256+1×2048 | `shared`（复用 `layers.54`） | 1 次（Step 86） |
| `layers.58` | Coda MoE | `L59` | MoE 256+1×2048 | `full`（供 `layers.59..61` 复用） | 1 次（Step 87） |
| `layers.59` | Coda MoE | `L60` | MoE 256+1×2048 | `shared`（复用 `layers.58`） | 1 次（Step 88） |
| `layers.60` | Coda MoE | `L61` | MoE 256+1×2048 | `shared`（复用 `layers.58`） | 1 次（Step 89） |
| `layers.61` | Coda MoE | `L62` | MoE 256+1×2048 | `shared`（复用 `layers.58`） | 1 次（Step 90） |
| `layers.62` | Coda MoE | `L63` | MoE 256+1×2048 | `full`（供 `layers.63..65` 复用） | 1 次（Step 91） |
| `layers.63` | Coda MoE | `L64` | MoE 256+1×2048 | `shared`（复用 `layers.62`） | 1 次（Step 92） |
| `layers.64` | Coda MoE | `L65` | MoE 256+1×2048 | `shared`（复用 `layers.62`） | 1 次（Step 93） |
| `layers.65` | Coda MoE | `L66` | MoE 256+1×2048 | `shared`（复用 `layers.62`） | 1 次（Step 94） |
| `layers.66` | Coda MoE | `L67` | MoE 256+1×2048 | `full`（供 `layers.67..69` 复用） | 1 次（Step 95） |
| `layers.67` | Coda MoE | `L68` | MoE 256+1×2048 | `shared`（复用 `layers.66`） | 1 次（Step 96） |
| `layers.68` | Coda MoE | `L69` | MoE 256+1×2048 | `shared`（复用 `layers.66`） | 1 次（Step 97） |
| `layers.69` | Coda MoE | `L70` | MoE 256+1×2048 | `shared`（复用 `layers.66`） | 1 次（Step 98） |
| `layers.70` | Coda MoE | `L71` | MoE 256+1×2048 | `full`（供 `layers.71..73` 复用） | 1 次（Step 99） |
| `layers.71` | Coda MoE | `L72` | MoE 256+1×2048 | `shared`（复用 `layers.70`） | 1 次（Step 100） |
| `layers.72` | Coda MoE | `L73` | MoE 256+1×2048 | `shared`（复用 `layers.70`） | 1 次（Step 101） |
| `layers.73` | Coda MoE | `L74` | MoE 256+1×2048 | `shared`（复用 `layers.70`） | 1 次（Step 102） |
| `layers.74` | Coda MoE | `L75` | MoE 256+1×2048 | `full`（供 `layers.75..77` 复用） | 1 次（Step 103） |
| `layers.75` | Coda MoE | `L76` | MoE 256+1×2048 | `shared`（复用 `layers.74`） | 1 次（Step 104） |
| `layers.76` | Coda MoE | `L77` | MoE 256+1×2048 | `shared`（复用 `layers.74`） | 1 次（Step 105） |
| `layers.77` | Coda MoE | `L78` | MoE 256+1×2048 | `shared`（复用 `layers.74`） | 1 次（Step 106） |
| `layers.78` | MTP | —（辅助投机层） | MoE 256+1×2048 | `full`（独立；多步起草可共享） | 1 次（Step 107） |

---

## 4. 单层与全模型 0-Byte 校验公式

以下参数量公式全部由 [`config.json`](./config.json) 中的超参数解析推导得出，并与官方 Safetensors 索引文件逐张量核验，误差均为 **0 参数 / 0 Byte**。

### 4.1 语言模型单层参数量推导

记 $H = 6144$，$V = 154880$，$d_{q,\text{lora}} = 2048$，$d_{kv,\text{lora}} = 512$，$n_h = 64$，$d_{\text{nope}} = 192$，$d_{\text{rope}} = 64$，$d_{qk} = 256$，$d_v = 256$，$n_{\text{idx}} = 32$，$d_{\text{idx}} = 128$。

1. **MLA 注意力基础组件**（不含 Indexer，含 `input_layernorm`，共 8 个张量）：
   $$\begin{aligned}
   P_{\text{MLA}} &= H + (d_{q,\text{lora}} H + d_{q,\text{lora}}) + (n_h d_{qk} \cdot d_{q,\text{lora}}) \\
   &\quad + ((d_{kv,\text{lora}} + d_{\text{rope}}) H + d_{kv,\text{lora}}) + (n_h (d_{\text{nope}} + d_v) d_{kv,\text{lora}}) + (H \cdot n_h d_v) \\
   &= 6144 + 12{,}584{,}960 + 33{,}554{,}432 + 3{,}539{,}456 + 14{,}680{,}064 + 100{,}663{,}296 \\
   &= 165{,}028{,}352
   \end{aligned}$$

2. **Full Indexer 组件**（共 5 个张量：`wq_b`、`wk`、`k_norm.{weight,bias}`、`weights_proj`）：
   $$\begin{aligned}
   P_{\text{Idx}} &= (n_{\text{idx}} d_{\text{idx}}) d_{q,\text{lora}} + d_{\text{idx}} H + 2 d_{\text{idx}} + n_{\text{idx}} H \\
   &= 8{,}388{,}608 + 786{,}432 + 256 + 196{,}608 = 9{,}371{,}904
   \end{aligned}$$

3. **Dense FFN**（`intermediate_size = 12288`，含 `post_attention_layernorm`，共 4 个张量）：
   $$P_{\text{Dense}} = H + 3 \times 12288 \times H = 6144 + 226{,}492{,}416 = 226{,}498{,}560$$

4. **256+1 MoE FFN**（`moe_intermediate_size = 2048`，含 `post_attention_layernorm`、路由权重及 FP32 修正偏置，共 774 个张量）：
   $$\begin{aligned}
   P_{\text{MoE}} &= H + 256 H + 256 + (256 + 1) \times (3 \times 2048 \times H) \\
   &= 6144 + 1{,}572{,}864 + 256 + 9{,}701{,}425{,}152 = 9{,}703{,}004{,}416
   \end{aligned}$$

5. **MTP 附加投影与归一化**（`hnorm`、`enorm`、`eh_proj [6144, 12288]`、`shared_head.norm`，共 4 个张量）：
   $$P_{\text{MTP-extra}} = 3 H + H \cdot (2 H) = 18{,}432 + 75{,}497{,}472 = 75{,}515{,}904$$

由此得到四类物理层的单层参数量与张量数：

| 物理层类型 | 层数 | 单层张量数 | 单层参数量 |
| :--- | ---: | ---: | ---: |
| Dense + Full Indexer（`layers.0..2`） | `3` | `17` | `400,898,816`（$= P_{\text{MLA}} + P_{\text{Idx}} + P_{\text{Dense}}$） |
| MoE + Full Indexer（主干 18 层） | `18` | `787` | `9,877,404,672`（$= P_{\text{MLA}} + P_{\text{Idx}} + P_{\text{MoE}}$） |
| MoE + Shared Indexer（主干 57 层） | `57` | `782` | `9,868,032,768`（$= P_{\text{MLA}} + P_{\text{MoE}}$） |
| MTP 层（`layers.78`：MoE + Full Indexer + MTP 附加） | `1` | `791` | `9,952,920,576`（$= P_{\text{MLA}} + P_{\text{Idx}} + P_{\text{MoE}} + P_{\text{MTP-extra}}$） |

### 4.2 视觉编码器与其他模块参数量

- **视觉编码器 + Merger**（`347` 个张量）：
  - `patch_embed.proj`（`Conv3d [1024, 3, 2, 14, 14]` + bias）：`1,205,248`
  - 24 层 QK-Norm ViT（每层 14 个张量，`16,792,704` 参数）：`24 × 16,792,704 = 403,024,896`
  - `post_layernorm [1024]`：`1,024`
  - `downsample`（`Conv2d [6144, 1024, 2, 2]` + bias）：`25,171,968`
  - `merger`（`proj [6144, 6144]` + `post_projection_norm` 权重/偏置 + SwiGLU `10240↔6144`）：`226,504,704`
  - **视觉小计**：`655,907,840`
- **词表嵌入 `embed_tokens [154880, 6144]`**（1 张量）：`951,582,720`
- **循环阻尼门控 `loop_region_gate_1_{0,1}`**（4 张量：`2 × (6144 + 1)`）：`12,290`
- **末层 `norm [6144]` + `lm_head [154880, 6144]`**（2 张量）：`951,588,864`

### 4.3 全模型参数量与 0-Byte 字节数汇总校验

| 组成部分 | 张量数 | 参数量 |
| :--- | ---: | ---: |
| 视觉编码器 + Merger | `347` | `655,907,840` |
| 词表嵌入（`embed_tokens`） | `1` | `951,582,720` |
| Prelude Dense（3 层：`layers.0..2`） | `51` | `1,202,696,448` |
| Prelude MoE（23 层：`layers.3..25`，5 Full + 18 Shared） | `18,011` | `227,011,613,184` |
| Loop Core（28 层：`layers.26..53`，7 Full + 21 Shared） | `21,931` | `276,370,520,832` |
| 循环阻尼门控（2 组 `weight + bias`） | `4` | `12,290` |
| Coda MoE（24 层：`layers.54..77`，6 Full + 18 Shared） | `18,798` | `236,889,017,856` |
| 末层 `norm` + `lm_head` | `2` | `951,588,864` |
| 原生 MTP 层（1 层：`layers.78`） | `791` | `9,952,920,576` |
| **全模型总计** | **`59,936`** | **`753,985,860,610`** |

#### BF16 版（`zai-org/GLM-5.4-BF16`）0-Byte 校验公式

全模型 `753,985,860,610` 个参数中，仅 76 个 MoE 层的 `mlp.gate.e_score_correction_bias [256]` 以 FP32（4 Bytes/元素）存储，共 $76 \times 256 = 19{,}456$ 个参数；其余 $753{,}985{,}841{,}154$ 个参数均为 BF16（2 Bytes/元素）：

$$\text{TotalBytes}_{\text{BF16}} = 753{,}985{,}860{,}610 \times 2 + 19{,}456 \times 2 = 1{,}507{,}971{,}760{,}132\text{ Bytes}$$

与 `zai-org/GLM-5.4-BF16/model.safetensors.index.json` 的 `metadata.total_size` 完全一致（误差 **0 Byte**）。

#### MXFP8 版（`zai-org/GLM-5.4`）0-Byte 校验公式

在默认 MXFP8 权重中，`892` 个不量化张量保留原始精度（BF16 参数 `2,759,649,282` 个，FP32 参数 `19,456` 个），其余 `59,044` 个线性层权重张量（共 `751,226,191,872` 个参数，占全模型 `99.634%`）以 `e4m3`（1 Byte/元素）+ 每 `[1, 32]` 块 1 Byte `ue8m0` 缩放因子存储（合 `33 / 32` Bytes/元素）：

$$\text{TotalBytes}_{\text{MXFP8}} = 2{,}759{,}649{,}282 \times 2 + 19{,}456 \times 4 + 751{,}226{,}191{,}872 \times \frac{33}{32} = 780{,}221{,}386{,}756\text{ Bytes}$$

与 `zai-org/GLM-5.4/model.safetensors.index.json` 的 `metadata.total_size` 完全一致（误差 **0 Byte**）。
