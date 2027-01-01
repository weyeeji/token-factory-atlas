import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ============================================================================
   1. VERIFIED DIFF = 0 FLAGSHIP MODELS DATASET (6 PARADIGMS)
   Every parameter count, layer count, KV byte, SSM state, weight GiB, and
   concurrency number is strictly verified from:
   - data/qwen-evolution-verified.json
   - data/nvidia-nemotron-verified.json
   - models/index.html (GLM-5.4, Kimi-K3.1-Pro, DeepSeek-V4.1-Flash)
   ============================================================================ */

const STEPS = [
  { id: 0, num: '①', short: '进门分词', en: 'STEP 01 · TOKENIZE & EMBED', x: -15.0, cam: [-15.2, 4.1, 8.8], target: [-15.0, 1.5, 0] },
  { id: 1, num: '②', short: '记忆方式', en: 'STEP 02 · KV CACHE & SSM', x: -8.8, cam: [-8.5, 4.6, 10.2], target: [-8.8, 2.2, 0] },
  { id: 2, num: '③', short: '思考路由', en: 'STEP 03 · DENSE VS MOE', x: -2.2, cam: [-2.0, 4.8, 10.4], target: [-2.2, 1.8, 0] },
  { id: 3, num: '④', short: '独门绝技', en: 'STEP 04 · SIGNATURE INNOVATION', x: 4.5, cam: [4.8, 4.8, 10.4], target: [4.5, 2.0, 0] },
  { id: 4, num: '⑤', short: '多步快吐', en: 'STEP 05 · MTP OUTPUT', x: 10.5, cam: [10.8, 4.1, 8.8], target: [10.5, 1.7, 0] },
  { id: 5, num: '⑥', short: '装进硬件', en: 'STEP 06 · REAL GPU CLUSTER', x: 16.2, cam: [17.0, 5.0, 10.2], target: [16.2, 1.8, 0] }
];

const MODELS = [
  {
    id: 'qwen25',
    name: 'Qwen 2.5-72B',
    shortName: 'Qwen 2.5-72B',
    org: 'Qwen / Qwen2.5-72B-Instruct',
    badge: '纯 Dense 基准',
    tabSub: '80L 全量 GQA · 1M = 320 GiB',
    tagline: '经典纯稠密 Transformer 基准：理解后面 5 代革命的「痛点参照系」',
    color: '#f59e0b',
    colorHex: 0xf59e0b,
    deepLink: './qwen-evolution/index.html',
    deepLinkLabel: '进入 Qwen 2.5 → Qwen 4 演进实验室',
    hfUrl: 'https://huggingface.co/Qwen/Qwen2.5-72B-Instruct',
    kpis: [
      { val: '72.71B', lbl: '总参数 (100% 稠密)', hi: true },
      { val: '72.71B', lbl: '每词激活 (100% 全算)' },
      { val: '320.0 GiB', lbl: '1M BF16 KV 显存' },
      { val: '80 层', lbl: '纯 Full GQA + QKV-Bias' }
    ],
    viz: {
      hiddenSize: 8192,
      vocabLabel: '152,064 词表',
      kv1mGib: 320.0,
      kvLabel: '320 GiB (BF16)',
      ssmMib: 0,
      memMode: 'full_kv',
      routingMode: 'dense',
      expertsTotal: 0,
      expertsActive: 0,
      specialMode: 'classic_stack',
      mtpDraftCount: 1,
      gpuNodes: 1,
      gpuFillRatio: 0.94,
      concurrent1mLabel: '1 路都塞爆单卡 B200!',
      concurrent1mNum: 2
    },
    compare: {
      hiddenDim: { val: 8192, text: '8,192 d' },
      kv1m: { val: 320.0, text: '320.0 GiB (BF16)' },
      activePct: { val: 100.0, text: '100% (72.7B/72.7B)' },
      depthEff: { val: 80, text: '80L 经典堆叠' },
      mtpSpeed: { val: 1.0, text: '1 tok/步 (无 MTP)' },
      cluster1m: { val: 4, text: '~4 路 1M (8×B200 FP8)' }
    },
    steps: [
      {
        caption: 'Token 被查表映射成 8,192 维超大向量——就像把一个词展开成 8,192 个刻度，准备闯关 80 层全量计算。',
        plain: {
          title: '① 进门分词：把文字变成 8,192 维数字密码',
          hook: '经典 Transformer 的起点：从 15.2 万词典里查表，给 Token 穿上 8,192 维的「厚重铠甲」。',
          analogy: '就像进考场领身份证——大模型不认识汉字，必须先查一本 152,064 页的词典，把「量子纠缠」翻译成一串 8,192 个浮点数的坐标，后面的 80 层神经网络全靠这串数字做加减乘除。',
          visual: '看左侧透明晶体大门：金黄色的 Token 光球穿过棱镜，下方竖起高耸的 8,192 维特征光柱。',
          delta: '基准线：8,192 维表达力很强，但维度越宽，后面每一层算起来就越吃显存和带宽。'
        },
        architect: {
          title: '① Embedding & Residual Stream Initialization',
          specs: [
            ['Architecture Class', 'Qwen2ForCausalLM (qwen2)'],
            ['Vocab Size / Tie Embed', '152,064 / false (独立 LM Head)'],
            ['Hidden Size (d_model)', '8,192 · BF16'],
            ['Embed + LM Head Params', '1.246B + 1.246B = 2.491B']
          ],
          formula: 'x₀ = Embed[token_id] ∈ ℝ^[B, S, 8192]  (152,064 × 8,192 × 2B = 2.32 GiB)',
          notes: [
            '100% 精确核验总参 72,706,203,648 (DIFF = 0)，含独立输入嵌入与输出 lm_head。',
            '无视觉编码器、无多流超连接，采用标准单路 Pre-RMSNorm 残差流。'
          ]
        }
      },
      {
        caption: '痛点爆发！80 层全是 Full Attention，每多写 1 个字就永久存 320 KiB 笔记——读 100 万字直接塞爆 320 GiB 显存！',
        plain: {
          title: '② 记忆方式：80 层全背全文，100 万字直接撑爆显卡！',
          hook: '每写一个新字，都要把前面 100 万字的完整课堂笔记从头翻一遍——单人 1M 上下文就要 320 GiB 显存！',
          analogy: '就像一个极其死板的学霸：哪怕只多写 1 个字，也要把过去 100 万字逐字抄在 80 本厚笔记本（KV Cache）里。一本都不能丢，结果笔记本堆得比整张 180 GB 旗舰 B200 显卡还要高出近一倍！',
          visual: '看左侧 3D 记忆舱：代表 320 GiB 的红金色巨柱冲破了旁边 180 GB B200 显卡的绿色屋顶并疯狂预警！',
          delta: '这就是为什么后面 5 大旗舰全部在死磕「线性记忆 SSM / 稀疏索引 / 极致压缩 KV」！'
        },
        architect: {
          title: '② 80-Layer Full GQA-8 KV Cache Wall',
          specs: [
            ['Attention Topology', '80L × Full GQA (64Q : 8KV, d=128) + QKV-Bias'],
            ['Per-Token KV (BF16 / FP8)', '320.0 KiB/tok (327,680 B) / 160.0 KiB/tok'],
            ['128K Context KV', '40.0 GiB (BF16) / 20.0 GiB (FP8)'],
            ['1M Context KV (1,048,576)', '320.0 GiB (BF16) / 160.0 GiB (FP8) · 0 SSM']
          ],
          formula: 'KV/tok = 80L × 2(K,V) × 8 KV_heads × 128 dim × 2B = 327,680 B = 320 KiB',
          notes: [
            'KV 随序列长度 O(L) 线性暴涨，且 Decode 每步必须全量读取历史 KV，造成严重 HBM 带宽瓶颈。',
            '原生位置编码 max_position_embeddings = 32,768（RoPE θ=1e6，需 YaRN 外推至 128K）。'
          ]
        }
      },
      {
        caption: '纯 Dense 架构没有「分工」：哪怕只回答一个「好」字，全部 727 亿参数也得 100% 全部通电算一遍！',
        plain: {
          title: '③ 思考路由：全员上岗（100% 稠密激活），极其费电费带宽',
          hook: '不管问题多简单，72.7B 参数一个不落全部拉出来做矩阵乘法——相当于问 1+1 也要请全校老师一起开会！',
          analogy: '就像一家没有分科室的医院：你只是来开一盒感冒药，医院却把内科、外科、骨科、神经科所有 727 位医生全部叫进诊室会诊一遍。准是准，但速度慢、电费爆炸。',
          visual: '看左侧 3D 思考舱：8 根巨型金色稠密权重柱 100% 同时通电烧红，没有任何休眠节能空间！',
          delta: '后面 5 大旗舰全部改用 MoE / LatentMoE，每次只唤醒 3%～11% 的专家，算力立省 10 倍以上！'
        },
        architect: {
          title: '③ 100% Dense SwiGLU FFN Execution',
          specs: [
            ['FFN Type / Width', 'Dense SwiGLU · intermediate_size = 29,568'],
            ['Active Params / Token', '72.706B (70.215B non-embed · 100% Active)'],
            ['All-Layer FFN Params', '58.133B (占总参 80.0%)'],
            ['Decode HBM Read / Token', '145.4 GB/tok (BF16 权重全量搬运)']
          ],
          formula: 'FFN_params = 80L × 3 × (8192 × 29568) = 58,133,053,440 (100% 激活)',
          notes: [
            '在单张 HBM3e 8 TB/s 的 B200 上，仅搬运 BF16 权重理论上限就卡死在 ~55 tok/s（算力利用率极低）。',
            'MoE 架构将总容量与单步 HBM 搬运量彻底解耦，这是 2025–2027 旗舰模型的绝对分水岭。'
          ]
        }
      },
      {
        caption: '标准 80 层「直筒」堆叠：信息沿单一残差高速公路直走，没有循环复算、没有外挂词典、也没有多流通道。',
        plain: {
          title: '④ 独门绝技：朴实无华的 80 层「直筒高楼」基准',
          hook: '没有花哨外挂——一层压一层老老实实堆满 80 层，也正因如此，最适合用来看懂后续 5 大绝技有多惊艳！',
          analogy: '如果把传统大模型比作一栋 80 层的普通写字楼，每层只有一部直达电梯（单残差流）。后面你会看到：GLM 让楼层「循环思考两遍」、Qwen 4 挂了 20.5B 词典、Kimi 架了跨层空中连廊、DeepSeek 甚至拆成了读题/答题双子塔！',
          visual: '看左侧 3D 绝技舱：整齐垂直的 80 层经典堆叠塔与单根直线残差光道——请记住它的样子，等会儿切模型对比！',
          delta: '现在点击顶部任意其他 5 个旗舰标签，立刻见证 AI 架构师如何把这座直筒塔玩出花来！'
        },
        architect: {
          title: '④ Standard Pre-Norm Residual Highway (Baseline)',
          specs: [
            ['Depth Structure', '80 物理层 = 80 逻辑步 (1:1 映射)'],
            ['Residual Streams', '1 条标准残差流 x_{l+1} = x_l + f_l(x_l)'],
            ['Position Encoding', 'Full 100% RoPE (θ = 1,000,000)'],
            ['Special Modules', '无 Loop / 无 PLE / 无 HC / 无 Engram']
          ],
          formula: 'h_{l+1} = h_l + Attn(RMSNorm(h_l)) ;  h\'_{l+1} = h_{l+1} + SwiGLU(RMSNorm(h_{l+1}))',
          notes: [
            '单路残差流在超深网络中容易出现表征拥挤，催生了 DeepSeek mHC(×4)、Qwen 4 HC4 与 Kimi Block AttnRes。',
            '无外部查表记忆，所有冷门短语和世界知识都必须硬塞进 58B 稠密 FFN 权重里。'
          ]
        }
      },
      {
        caption: '严格自回归吐字：跑完一整遍 80 层（搬完 145 GB 权重），一次只能吐出 1 个 Token！',
        plain: {
          title: '⑤ 多步快吐：一次只蹦 1 个字（无 MTP 加速）',
          hook: '老一代模型像一个字一个字慢吞吞写毛笔字——跑完 80 层巨量计算，只换来 1 个新字！',
          analogy: '就像每次去超市只买一颗鸡蛋就开车回家，跑完 80 个红绿灯只带回 1 个字。后面的 GLM-5.4、Nemotron 3、Qwen 4 和 DeepSeek-V4.1 都装上了「多词预测（MTP）」加速器，一趟顺手打包带回 2～5 个字！',
          visual: '看左侧 3D 输出舱：单管发射器每次只吐出孤零零的 1 颗金色 Token 光球。',
          delta: '升级到 MTP / 3L DSpark 后，同样的显存带宽可实现 1.6×～3× 的无损解码提速！'
        },
        architect: {
          title: '⑤ Vanilla Autoregressive Single-Token Decoding',
          specs: [
            ['MTP Layers', '0 层 (Strict 1 token / forward pass)'],
            ['LM Head Shape', '[8192, 152064] (1.246B params)'],
            ['Drafting Paradigm', '无原生 Speculative / EAGLE / DSpark 头'],
            ['Decode Bottleneck', '纯 Memory-Bandwidth Bound (1 tok/step)']
          ],
          formula: 'P(x_{t+1} | x_{≤t}) = softmax(W_lm · RMSNorm(h_80))  → 仅 1 token/step',
          notes: [
            '由于没有原生 MTP 训练头，部署投机解码需要额外挂载独立小模型，接受率通常低于原生 MTP。'
          ]
        }
      },
      {
        caption: '装进真实 B200 机柜：光是 1 个用户的 1M 上下文（320 GiB）就比单卡 180 GB B200 大近一倍，并发能力捉襟见肘！',
        plain: {
          title: '⑥ 装进真实硬件：1 个长文档用户就吃掉 2 张顶级 B200！',
          hook: 'BF16 权重 135 GiB + 单人 1M 笔记 320 GiB = 455 GiB——一台 8 卡 B200 豪华集群几乎服务不了几个 1M 用户！',
          analogy: '就像在寸土寸金的顶级写字楼（8× B200，总计 1,440 GB 显存）里，每个客人一来就要占掉整整两层楼摆他的笔记本。哪怕模型本身只有 72B，长上下文并发成本也贵到离谱！',
          visual: '看左侧 3D 机柜：8× B200 显存条被少数几个巨大的红橙色长上下文方块迅速塞满！',
          delta: '快去看看 DeepSeek-V4.1（8× B200 并发 918 路 1M）和 Nemotron 3 Ultra（167 路 1M）的震撼对比！'
        },
        architect: {
          title: '⑥ Hardware Reality on 8× NVIDIA B200 (1,440 GB)',
          specs: [
            ['BF16 / FP8 Weights', '135.42 GiB / ~67.71 GiB'],
            ['1× 1M Context KV', '320.0 GiB (BF16) / 160.0 GiB (FP8)'],
            ['8× B200 (1,440 GB) 1M 并发', 'BF16 仅 ~3 路 / FP8 仅 ~4–8 路'],
            ['核心瓶颈结论', 'KV Cache 显存容量彻底扼杀高并发长上下文']
          ],
          formula: '8×B200 Free VRAM (BF16) ≈ 1440 - 135.4 - 40 = 1264 GiB  →  ⌊1264 / 320⌋ = 3 concurrent 1M seqs',
          notes: [
            '对比 DeepSeek-V4.1-Flash (918 路 1M) 与 Nemotron 3 Ultra NVFP4 (167 路 1M)，相差超过 40×～200× 并发！'
          ]
        }
      }
    ]
  },

  {
    id: 'glm54',
    name: 'GLM-5.4',
    shortName: 'GLM-5.4',
    org: 'zai-org / GLM-5.4',
    badge: 'Loop 28L×2 循环思考',
    tabSub: '753.99B · 79物理层跑出106步',
    tagline: '循环深度思考 Loop Transformer：用草稿纸反复验算两遍，79 层跑出 106 步深度',
    color: '#6366f1',
    colorHex: 0x6366f1,
    deepLink: './glm-5.4/index.html',
    deepLinkLabel: '进入 GLM-5.4 3D 架构深度剖析',
    hfUrl: 'https://huggingface.co/zai-org/GLM-5.4',
    kpis: [
      { val: '753.99B', lbl: '总参 (78L+1L MTP+ViT)', hi: true },
      { val: '40.30B / 54.48B', lbl: '物理 / 106步等效激活' },
      { val: '24.97 GB', lbl: '1M NVFP4 KV (FP8 47.2G)' },
      { val: '79 → 106+1', lbl: '物理层 → 逻辑展开深度' }
    ],
    viz: {
      hiddenSize: 6144,
      vocabLabel: '154K 词表 + 24L ViT',
      kv1mGib: 24.97,
      kvLabel: '24.97 GB (NVFP4)',
      ssmMib: 0,
      memMode: 'sparse_mla',
      routingMode: 'moe',
      expertsTotal: 256,
      expertsActive: 8,
      specialMode: 'loop_core',
      mtpDraftCount: 2,
      gpuNodes: 1,
      gpuFillRatio: 0.52,
      concurrent1mLabel: '8× B200 畅跑 26+ 路 1M',
      concurrent1mNum: 26
    },
    compare: {
      hiddenDim: { val: 6144, text: '6,144 d' },
      kv1m: { val: 24.97, text: '24.97 GB (NVFP4)' },
      activePct: { val: 5.35, text: '5.3% 物理 (40.3B/754B)' },
      depthEff: { val: 106, text: '106+1 步 (Loop×2!)' },
      mtpSpeed: { val: 2.0, text: '1L EAGLE MTP' },
      cluster1m: { val: 26, text: '~26 路 1M (8×B200)' }
    },
    steps: [
      {
        caption: 'Token 进入 6,144 维残差流（154K 词表 + 24L 视觉编码器），先经过 26 层 Prelude 做好深度思考准备！',
        plain: {
          title: '① 进门分词：6,144 维多模态入口 + 26 层热身区',
          hook: '文字和图片一起进入 6,144 维空间，前 26 层（Prelude）像「审题热身」，先把题意摸透！',
          analogy: '就像进考场拿到试卷，先花前 26 步快速通读题干（Prelude），其中前 3 层全员精读（Dense），后 23 层请专家分科预判（MoE），为中间最核心的「循环深思」做好铺垫。',
          visual: '看左侧 3D 入口：靛蓝水晶棱镜展开 6,144 维向量，准备送入三段式结构 Prelude → Loop → Coda。',
          delta: '相比 Qwen 2.5，GLM-5.4 不仅词表扩大到 154K，还原生整合了 24 层 ViT 视觉通道！'
        },
        architect: {
          title: '① Multimodal Input & 26L Prelude Stage',
          specs: [
            ['Total Verified Params', '753.99B (78L + 1L MTP + 24L ViT · DIFF = 0)'],
            ['Hidden Size / Vocab', 'd = 6,144 · 154K Vocab · 3D M-RoPE'],
            ['Prelude Stage (L0..L25)', '26L = 3 Dense + 23 MoE'],
            ['Full Execution Topology', 'Prelude(26) → Loop(28×2) → Coda(24) + 1 MTP']
          ],
          formula: 'Effective Depth = 26 + (28 × 2) + 24 = 106 logical layers (+1 MTP) from 79 physical layers',
          notes: [
            '前 3 层采用稠密 FFN 稳定浅层表征，L3 起切换至 256+1 细粒度 MoE。',
            '3D M-RoPE 统一编码文本、图像与视频时空位置。'
          ]
        }
      },
      {
        caption: 'Sparse MLA + Shared DSA + Two-Bank SWA：仅 22 层算索引，57 层与第 2 轮直接抄答案！1M NVFP4 仅 24.97 GB！',
        plain: {
          title: '② 记忆方式：只做 22 份精华目录，其余 57 层直接复用！',
          hook: '不用每层都背全文！只有 22 个关键层做 Top-2048 精准目录，另外 57 层直接共享这份目录，1M 上下文压缩到 24.97 GB！',
          analogy: '就像小组写报告：以前 80 个人每人抄一份 100 万字笔记（320 GiB）；GLM-5.4 只派 22 个人整理出「最关键的 2,048 句话索引」，剩下 57 个人连同第二轮复算全部直接共享目录，外加一本 128 字随身便利贴（128-SWA）记眼前刚说的话！',
          visual: '看左侧 3D 记忆舱：原本撑爆 B200 的 320 GiB 巨柱瞬间缩成不到 B200 高度七分之一的 24.97 GB 靛蓝水晶柱！',
          delta: '比 Qwen 2.5-72B（320 GiB）狂省 13 倍以上显存，且循环第 2 遍时完全跳过索引计算！'
        },
        architect: {
          title: '② Sparse MLA + Shared DSA + Two-Bank 128-SWA',
          specs: [
            ['KV Compression', 'Sparse MLA + Three-Bank KV (NVFP4 / FP8)'],
            ['Shared DSA Indexer', '仅 22 Full 层算 Top-2048 · 57 Shared 层 + Pass 2 复用'],
            ['Pass 2 Local Window', 'Two-Bank (Pass-1 稀疏前缀 + 定长 128-SWA)'],
            ['1M Context Footprint', '24.97 GB (NVFP4) / 47.19 GB (FP8)']
          ],
          formula: 'Pass 2 Attention = SparsePrefix(Pass-1 Top-2048) ⊕ LocalWindow(128-SWA)  [Skip Indexer!]',
          notes: [
            'Pass 2 复算时复用 Pass 1 选出的 Top-2048 稀疏索引，省去整整 28 层的 Indexer 开销。',
            '1M 上下文在 NVFP4 下仅占 24.97 GB，仅为单卡 B200 (180 GB) 的 13.9%。'
          ]
        }
      },
      {
        caption: '256 个专家每次只挑 Top-8 + 1 个全勤专家！更绝的是第 2 轮复算时会重新换一批专家会诊！',
        plain: {
          title: '③ 思考路由：256 选 8 精准会诊，第 2 遍还能换专家复查！',
          hook: '总容量高达 753.99B，但物理激活只要 40.30B（仅 5.3%）——而且第二轮思考时路由器可以请不同专家来挑错！',
          analogy: '就像三甲医院 256 位专科名医：第一轮先请 8 位医生做初步诊断；等你循环进入第二轮验算时，导诊台（Router）根据最新线索重新挑选 8 位最对症的专家来复核！',
          visual: '看左侧 3D 思考舱：靛蓝激光只精准点亮环形剧场中的 8 颗专家水晶和 1 根共享专家柱，其余 248 颗安静休眠！',
          delta: '物理激活 40.30B，经过两轮循环跑出 54.48B 等效推理算力，权重不用多存一字节！'
        },
        architect: {
          title: '③ 256+1 Fine-Grained MoE with Pass-2 Dynamic Re-Routing',
          specs: [
            ['Expert Pool', '256 Routed (Top-8, d_ff = 2048) + 1 Shared'],
            ['Physical Active Params', '40.30B (占总参 5.35%)'],
            ['106-Step Equiv. Active', '54.48B (含 28L Loop Pass 2 复算)'],
            ['Pass-2 Behavior', '动态重路由 Top-8 专家，非固定专家复用']
          ],
          formula: 'y_MoE = Shared(x) + Σ_{i ∈ Top8(Router(x))} g_i · Expert_i(x)   (Pass 1 ≠ Pass 2 路由)',
          notes: [
            '由于 Loop Core 的 28 层物理权重完全复用，显存容量只需存 79 层，却获得了 106 层的表达深度与非线性组合。'
          ]
        }
      },
      {
        caption: '高能绝技！中间 28 层 Loop Core（L26..L53）像草稿纸一样反复验算两遍，并用阻尼门（β₁, β₂）稳住数值不爆炸！',
        plain: {
          title: '④ 独门绝技：28 层「循环草稿纸」复算 2 遍，79 层跑出 106 层智商！',
          hook: '为什么不硬堆 106 层权重？因为显存装不下！GLM-5.4 把中间 28 层绕成一个环，让 Token 走两圈反复推敲！',
          analogy: '就像做数学压轴题：与其雇两倍的老师（占双倍显存），不如让最核心的 28 位奥数教练把你的草稿纸看两遍！为了防止反复修改越改越偏，两圈出口还装了一个智能调压阀「阻尼门 (β₁, β₂)」稳住幅度。',
          visual: '看左侧 3D 绝技舱：发光的环形回流轨道正围绕 28L Loop Core 旋转，Token 光球兜完一圈穿过阻尼门再深度复算一遍！',
          delta: '用 79 物理层的显存体积，白赚 28 层额外深度推理能力（106+1 步），推理越难越吃香！'
        },
        architect: {
          title: '④ 28L Recurrent Loop Core (×2) + Per-Token Damping Gate',
          specs: [
            ['Loop Range', 'L26 .. L53 (28 Physical Layers × 2 Passes = 56 Steps)'],
            ['Stabilizer', '逐词 Damping Gate (β₁, β₂) 双轮出口控幅'],
            ['Prelude / Coda', 'Prelude 26L (L0..L25) · Coda 24L (L54..L77)'],
            ['Depth Gain', '79 物理层 → 106 逻辑步 (+34.2% 深度，0 额外权重)']
          ],
          formula: 'h_loop^(1) = F_{26..53}(h_pre) ;  h_out = β₁·h_loop^(1) + β₂·F_{26..53}(h_loop^(1))',
          notes: [
            '逐词可学习 Damping Gate (β₁, β₂) 防止双轮循环后的激活方差漂移，确保超深推理训练与推理稳定。'
          ]
        }
      },
      {
        caption: '走出 24 层 Coda 整理台后，末尾挂接 1 层 EAGLE 风格 MTP 投机头，一次前向顺手预测下一个候选字！',
        plain: {
          title: '⑤ 多步快吐：24 层收尾润色 + 1 层 MTP 双字快吐',
          hook: '思考完 106 步深度推理后，1L MTP 加速头顺手把下一个字也提前猜出来，无损提速！',
          analogy: '就像写完一长段严密论证后，你的大脑早已想好接下来的两个词，顺手一笔写出来，验算通过就直接采用，完全不牺牲一丁点准确率！',
          visual: '看左侧 3D 输出舱：主输出口与 1L MTP 副晶同步发射成对相连的靛蓝 Token 光球！',
          delta: '完美抵消 Loop 第 2 轮带来的额外计算时间，做到「既深思熟虑，又吐字飞快」。'
        },
        architect: {
          title: '⑤ 24L Coda + 1L EAGLE-Style MTP Speculative Head',
          specs: [
            ['Coda Stage', '24L MoE (L54..L77) 负责最终表征解码'],
            ['MTP Module', '1L 原生 EAGLE 风格 MTP (第 79 物理层)'],
            ['Logical Total Steps', '106 Backbone Steps + 1 MTP Step'],
            ['Vocab Projection', '154K Vocab LM Head']
          ],
          formula: 'Main Head → t+1  ||  1L MTP Head(h_106, emb(t+1)) → draft t+2 (无损并行验收)',
          notes: [
            '原生 MTP 与 SGLang 推理引擎深度适配，可在高 Batch 下显著摊薄 106 步深度推理的每 Token 延迟。'
          ]
        }
      },
      {
        caption: 'MXFP8 权重 726.6 GiB 优雅装进单台 8× B200（1,440 GB），剩余近 700 GB 显存可支撑 26+ 路 1M 超长上下文！',
        plain: {
          title: '⑥ 装进真实硬件：单机 8× B200 完美吃下 754B 旗舰！',
          hook: '753.99B 超大模型压缩到 MXFP8 仅 726.6 GiB，只占一台 8× B200 显存的一半，剩下一半全给长上下文并发！',
          analogy: '一台 8× B200 就像 1,440 平米的超级车间：GLM-5.4 的全部机器（MXFP8 权重）只占 726 平米，剩下近 670 平米全部拿来停放 24.97 GB 的超省空间记忆柜，轻松同时接待 26 位百万字长文档客户！',
          visual: '看左侧 3D B200 机柜：8 块 HBM3e 显存约半满，上方整齐悬浮着多排 1M 并发用户晶块！',
          delta: '配合 SGLang 的 DEP8 + MegaMoE 与交错式 PCP8，实现高吞吐与低首字延迟兼得。'
        },
        architect: {
          title: '⑥ SGLang 8× B200 Deployment (MXFP8 + NVFP4 KV)',
          specs: [
            ['MXFP8 Weights', '726.6 GiB (占 8×B200 1,440 GB 的 50.5%)'],
            ['1M Context KV', '24.97 GB (NVFP4) / 47.19 GB (FP8)'],
            ['Recommended Parallelism', 'DEP8 + MegaMoE · TP8 · Interleaved PCP8'],
            ['Est. 1M Concurrency', '~26 路 1M (NVFP4 KV on 8× B200)']
          ],
          formula: '8×B200 Free VRAM ≈ 1440 - 726.6 - 40 = 673.4 GiB  →  ⌊673.4 / 24.97⌋ ≈ 26 concurrent 1M seqs',
          notes: [
            '单节点 8× B200 即可完成全模型部署，无需跨机 InfiniBand 通信即可跑满原生 1M 上下文。'
          ]
        }
      }
    ]
  },

  {
    id: 'nemotron3',
    name: 'Nemotron 3 Ultra',
    shortName: 'Nemotron 3 Ultra',
    org: 'nvidia / NVIDIA-Nemotron-3-Ultra-550B-A55B',
    badge: 'Mamba-2 + 4×窄腰MoE',
    tabSub: '560.52B · 1M 仅 12.38 GiB',
    tagline: 'NVIDIA 混合状态空间巅峰：48 层 Mamba-2 滚动小抄 + 4× 潜空间窄腰 MoE + 全局 NoPE',
    color: '#76b900',
    colorHex: 0x76b900,
    deepLink: './nvidia-nemotron/index.html',
    deepLinkLabel: '进入 NVIDIA Nemotron 3 Triad 3D 实验室',
    hfUrl: 'https://huggingface.co/nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B-BF16',
    kpis: [
      { val: '560.52B', lbl: '总参 (549.31B+11.22B MTP)', hi: true },
      { val: '53.91B', lbl: '非嵌入激活 (54.99B含LM)' },
      { val: '12.382 GiB', lbl: '1M BF16 (缩减 34.89×!)' },
      { val: '108L + 1MTP', lbl: '48 Mamba + 48 MoE + 12 Attn' }
    ],
    viz: {
      hiddenSize: 8192,
      vocabLabel: '131,072 词表 · NoPE',
      kv1mGib: 12.382,
      kvLabel: '12.38 GiB (BF16)',
      ssmMib: 390.75,
      memMode: 'mamba_hybrid',
      routingMode: 'latent_moe',
      latentRatio: '8192 → 2048 (4×)',
      expertsTotal: 512,
      expertsActive: 22,
      specialMode: 'nemotron_nope',
      mtpDraftCount: 2,
      gpuNodes: 1,
      gpuFillRatio: 0.23,
      concurrent1mLabel: '8× B200 并发 167 路 1M!',
      concurrent1mNum: 167
    },
    compare: {
      hiddenDim: { val: 8192, text: '8,192 → 2,048 潜空间' },
      kv1m: { val: 12.382, text: '12.38 GiB (FP8 6.38G)' },
      activePct: { val: 10.01, text: '10.0% (53.9B 非嵌入)' },
      depthEff: { val: 108, text: '108L (48M+48E+12A)' },
      mtpSpeed: { val: 2.0, text: '1L *E MTP (+11.22B)' },
      cluster1m: { val: 167, text: '167 路 1M (8×B200 NVFP4)' }
    },
    steps: [
      {
        caption: 'Token 进入 8,192 维高速通道，而且完全不加 RoPE 位置编码（NoPE）——天生无上限直冲 100 万字！',
        plain: {
          title: '① 进门分词：8,192 维大宽道 + 天生不怕长文的「NoPE」',
          hook: '13.1 万词表映射到 8,192 维宽向量，最酷的是它直接删掉了传统位置编码（NoPE），读 100 万字不晕头！',
          analogy: '传统模型像在每页纸上强行盖页码戳（RoPE），超过训练页数就认不清位置；Nemotron 3 靠前面的 Mamba-2 自己天然记住顺序，干脆把页码戳扔掉（NoPE），直接从 256K 零失真拉到 100 万字！',
          visual: '看左侧 3D 入口：NVIDIA 标志性翠绿水晶大门展开 8,192 维特征，平滑接入 108 层混合轨道。',
          delta: '官方 HF 权重 560,524,578,816 参数与计算值完全 DIFF = 0，连 25,088 个 F32 路由缓存都精确对齐！'
        },
        architect: {
          title: '① NemotronH Input & Global NoPE Architecture',
          specs: [
            ['Architecture Class', 'NemotronHForCausalLM (nemotron_h)'],
            ['Hidden Size / Vocab', '8,192 · Vocab = 131,072 (untied)'],
            ['Position Encoding', 'Global NoPE (无 RoPE · 零缩放直达 1,048,576)'],
            ['Exact Total Params', '560,524,578,816 (549.31B 骨干 + 11.22B MTP)']
          ],
          formula: 'x₀ ∈ ℝ^[B, S, 8192]  |  108L Pattern: 48 Mamba-2 (44.4%) + 48 LatentMoE (44.4%) + 12 GQA-2 (11.1%)',
          notes: [
            'Mamba-2 的因果卷积与状态递推天然引入隐式位置顺序，使 12 层 Attention 无需任何 RoPE 即可外推至 1M。',
            'Embed = 1.074B，LM Head = 1.074B，DIFF = 0 对齐 HF BF16 & NVFP4 索引。'
          ]
        }
      },
      {
        caption: '核心奇迹！48 层 Mamba-2 永远只占固定 390.8 MiB，仅留 12 层 2-KV 全局回看——1M 仅 12.38 GiB，狂缩 34.89 倍！',
        plain: {
          title: '② 记忆方式：48 层「边读边压缩小抄」+ 12 层全局望远镜',
          hook: '不管文章是 1 千字还是 100 万字，48 层 Mamba-2 的记忆永远死死锁在 390.8 MiB，绝不膨胀！',
          analogy: '就像读一本百万字长篇小说：传统模型每读一页就复印整页存进书柜（320 GiB）；Nemotron 3 的 48 层 Mamba-2 像边读边把剧情实时更新在一张固定大小的「人物关系白板」（390.8 MiB）上，只留 12 个关键检查站查原文细节！',
          visual: '看左侧 3D 记忆舱：48 片旋转的青绿 Mamba-2 恒定飞轮压住体积，旁边 12.38 GiB 水晶柱在 180 GB B200 面前像个小茶杯！',
          delta: '1M BF16 仅 12.382 GiB（FP8 更低至 6.382 GiB，NVFP4 仅 3.757 GiB），比纯 Transformer 缩小 34.89×！'
        },
        architect: {
          title: '② 48L Mamba-2 O(1) SSM + 12L NoPE GQA-2 (34.89× Shrink)',
          specs: [
            ['48L Mamba-2 State (O(1))', '390.75 MiB (FP32 SSM 384 MiB + BF16 Conv 6.75 MiB)'],
            ['Mamba-2 Inner Spec', '256 heads × 64d (d_inner=16384), N=128, conv=4'],
            ['12L Attention KV', '64Q : 2KV (32× GQA, d=128) → 12 KiB/tok (BF16)'],
            ['1M Total (BF16 / FP8 / FP4)', '12.382 GiB / 6.382 GiB / 3.757 GiB']
          ],
          formula: '1M BF16 = 12L × 2 × 2KV × 128 × 2B × 1M (= 12.0 GiB) + 390.75 MiB SSM = 12.382 GiB (vs 432 GiB GQA-8)',
          notes: [
            'Mamba-2 状态形状 per layer: SSM [256, 64, 128] FP32 + Conv [18432, 4] BF16，完全独立于序列长度 L。',
            '相比同规模纯 Transformer GQA-8 (432 GiB)，1M BF16 缓存直接缩减 34.89×。'
          ]
        }
      },
      {
        caption: '4× 潜空间「窄腰」LatentMoE：先把 8,192 维挤成 2,048 维再分发给 512 选 22 专家，卡间通信暴降 4 倍！',
        plain: {
          title: '③ 思考路由：先「瘦身 4 倍」进窄腰，再派 512 选 22 专家！',
          hook: '多卡跑 MoE 最怕专家之间传数据堵车！NVIDIA 把 8,192 维先压扁成 2,048 维窄腰再路由，带宽立省 4 倍！',
          analogy: '就像寄国际快递：把一件蓬松羽绒服（8,192 维）直接分寄给 22 个专家，运费贵到爆；Nemotron 3 先用真空压缩袋把它抽扁成 1/4 体积（2,048 维窄腰），发给 512 位专家里最懂行的 22 位处理完，回来再充气恢复！',
          visual: '看左侧 3D 思考舱：发光的玻璃「沙漏窄腰漏斗」把光束压细 4 倍，射出 22 道翠绿激光点亮微晶专家舱！',
          delta: '而且每个专家用极简 2 矩阵 ReLU² 激活（非 3 矩阵 SwiGLU），算子更快、NVFP4 量化精度更稳！'
        },
        architect: {
          title: '③ 48L 4× Bottleneck LatentMoE (ReLU² 2-Matrix FFN)',
          specs: [
            ['Latent Bottleneck', '8,192 → 2,048d (4× EP All-to-All 通信压缩)'],
            ['Expert Routing', '512 Routed (Top-22, scale=5.0) + 1 Shared'],
            ['Expert FFN Width / Act', '2-Matrix ReLU² · moe_d=5120 · shared_d=10240'],
            ['Active Params (Backbone)', '53.911B non-embed (54.985B incl. LM Head · 10.01%)']
          ],
          formula: 'z = W_down(x) ∈ ℝ^2048 ;  y = W_up(Σ_{i∈Top22} 5.0·g_i·W_{2,i}·ReLU²(W_{1,i} z)) + Shared(x)',
          notes: [
            '每个路由专家仅 20.97M 参数 (2 × 2048 × 5120)，单层 MoE 总参 10.94B，但每词仅激活 0.667B。',
            '4× 潜空间投影大幅削减大规模 EP (Expert Parallel) 跨 GPU All-to-All 字节量。'
          ]
        }
      },
      {
        caption: '三色交错韵律 MEMEMEM*E：48 层 Mamba-2、48 层 LatentMoE 与 12 层 NoPE 全局锚点精密编排成 108 层！',
        plain: {
          title: '④ 独门绝技：Mamba-2 + 窄腰 MoE + NoPE 三位一体黄金比例',
          hook: '不是简单拼接，而是按照 44% Mamba-2 + 44% LatentMoE + 11% 全局注意力精密交织的「节奏大师」！',
          analogy: '就像跑马拉松：如果全程百米冲刺（纯 Attention）很快累垮，如果全程闭眼慢跑（纯 SSM）又会错过路标；Nemotron 3 每跑 3～4 步轻快匀速的 Mamba-2 步频，就抬头看一次 NoPE 全局路标，稳、快、准全占了！',
          visual: '看左侧 3D 绝技舱：青绿（Mamba）、翠绿（LatentMoE）与蔚蓝（NoPE 锚点）三色水晶按真实 pattern 交错排布！',
          delta: '而且整套架构专为 Blackwell 硬件协同设计，官方直接放出实测 328.13 GiB NVFP4 权重！'
        },
        architect: {
          title: '④ 108-Layer Tri-Hybrid Pattern & Native Blackwell NVFP4',
          specs: [
            ['Exact Layer Pattern', 'MEMEMEM*EMEMEM*E... (48 M + 48 E + 12 *)'],
            ['Layer Shares', '44.44% Mamba-2 · 44.44% LatentMoE · 11.11% Attn'],
            ['Real HF NVFP4 Checkpoint', '328.13 GiB (5.03 bits/param · Mixed FP4+FP8)'],
            ['Quantized Modules', '49,152 NVFP4 矩阵 + 192 FP8 敏感层 + 243 保留层']
          ],
          formula: 'NVFP4 Real Bytes = 352,328,657,031 B = 328.13 GiB (vs BF16 1,044.07 GiB → 3.18× 压缩)',
          notes: [
            '实测 NVFP4 模型自带 FP8 KV Cache 量化，Blackwell 原生 FP4 Tensor Core 硬件加速。',
            '同家族 Super 120B (74.82 GiB NVFP4) 甚至可塞入单卡 RTX PRO 6000D 84GB 工作站！'
          ]
        }
      },
      {
        caption: '自带 11.22B 专属 *E（Attention + LatentMoE）双模块 MTP 预测头，一趟顺手起草下一个 Token！',
        plain: {
          title: '⑤ 多步快吐：豪华 11.22B「*E」MTP 加速器',
          hook: 'NVIDIA 给 Ultra 配了一套完整「1 注意力 + 1 窄腰 MoE」的专属加速头，吐字速度直接起飞！',
          analogy: '就像赛车尾部的氮气涡轮增压器：主引擎算完第 108 层吐出当前字的同时，尾部这个 11.22B 的迷你涡轮已经顺带把下一个字预测好了，推理框架并行验算，吞吐暴涨！',
          visual: '看左侧 3D 输出舱：主输出口与 *E MTP 翠绿晶体并排联动，射出成对高速 Token 光球！',
          delta: '算上 MTP，单步激活仅微增至 55.92B，却换来近乎翻倍的实际解码速度。'
        },
        architect: {
          title: '⑤ 1-Step *E Multi-Token Prediction Module (+11.22B)',
          specs: [
            ['MTP Pattern', '*E (1× NoPE GQA-2 Attention + 1× LatentMoE)'],
            ['MTP Total Params', '11,215,609,856 (11.2156B)'],
            ['Active with MTP (incl. LM)', '55.9246B (56.9984B incl. Embed + LM)'],
            ['KV Overhead with MTP', '+1,024 B/tok BF16 (13,312 B/tok total)']
          ],
          formula: 'Total_Trainable = 549.309B (Backbone) + 11.216B (MTP *E) = 560.525B (DIFF = 0)',
          notes: [
            '由于 MTP 块自身包含 1 层 NoPE Attention 与 1 层 512 专家 LatentMoE，草稿接受率远高于轻量单层投影头。'
          ]
        }
      },
      {
        caption: 'NVFP4 实测仅 328.13 GiB！2 张 B200 就能起跑，一台 8× B200 可同时扛住 167 路 100 万字超级并发！',
        plain: {
          title: '⑥ 装进真实硬件：2 张 B200 起跑，8× B200 狂飙 167 路 1M！',
          hook: '560B 超大模型实测 NVFP4 仅 328.13 GiB，在 8× B200 上只占不到 1/4 显存，剩下全给 167 位百万字用户！',
          analogy: '对比刚刚 Qwen 2.5 一台 8× B200 只能挤下 3～4 位 1M 用户，Nemotron 3 Ultra 在完全同一台 8× B200 上竟然可以同时流畅服务 167 位 100 万字用户——并发效率直接暴涨 40 倍以上！',
          visual: '看左侧 3D B200 机柜：翠绿色权重条只占底部 23% 空间，上方浮起密密麻麻的 167 路 1M 用户矩阵！',
          delta: '若是 128K 常用上下文，单机 8× B200 更可并发高达 947 路请求！'
        },
        architect: {
          title: '⑥ Verified Hardware Matrix (8× B200 / 8× H200)',
          specs: [
            ['Min GPUs (NVFP4 + 128K)', '2× B200 (180 GB) / 3× H200 (141 GB)'],
            ['8× B200 (NVFP4 + FP8 KV)', '328.13 GiB 权重 · 空余 1,071.87 GiB'],
            ['8× B200 并发 (1M / 128K)', '167 路 1M / 947 路 128K (原生 FP4 TC)'],
            ['8× H200 (NVFP4 / FP8)', '120 路 1M (W4A8软件反量化) / 89 路 1M (FP8)']
          ],
          formula: 'Free VRAM (8×B200 NVFP4) = 1440 - 328.13 - 40 = 1071.87 GiB  →  ⌊1071.87 / 6.3816⌋ = 167 seqs',
          notes: [
            '所有部署数字均来自 data/nvidia-nemotron-verified.json 实测 HF NVFP4 权重文件大小 (352.33 GB)。'
          ]
        }
      }
    ]
  },

  {
    id: 'qwen4',
    name: 'Qwen 4-35B-A3B',
    shortName: 'Qwen 4-35B-A3B',
    org: 'Qwen / Qwen4-35B-A3B',
    badge: '3:1 DeltaNet + 20.5B词典',
    tabSub: '56.823B · 原生1M · 读限2048页',
    tagline: '阿里新一代原生 1M 全模态小钢炮：30L DeltaNet + 10L QSA 稀疏索引 + 第 2 层 20.48B 外挂短语词典 + 4 流超连接',
    color: '#a855f7',
    colorHex: 0xa855f7,
    deepLink: './qwen-evolution/index.html',
    deepLinkLabel: '进入 Qwen 2.5 → Qwen 4 演进实验室',
    hfUrl: 'https://huggingface.co/Qwen/Qwen4-35B-A3B',
    kpis: [
      { val: '56.823B', lbl: '35.5B核心+20.48B词典+0.86B MTP', hi: true },
      { val: '2.82B / 3.83B', lbl: '非嵌入 / 含嵌入极速激活' },
      { val: '10.37 GiB', lbl: '1M FP8 (解码最多翻 2,048 页)' },
      { val: '40L (30+10)', lbl: '3:1 DeltaNet + QSA + HC4' }
    ],
    viz: {
      hiddenSize: 2048,
      vocabLabel: '248,320 超大词表 + 27L ViT',
      kv1mGib: 10.373,
      kvLabel: '10.37 GiB (FP8)',
      ssmMib: 61.94,
      memMode: 'qsa_delta',
      routingMode: 'moe',
      expertsTotal: 256,
      expertsActive: 8,
      specialMode: 'ple_hc4',
      mtpDraftCount: 2,
      gpuNodes: 1,
      gpuFillRatio: 0.31,
      concurrent1mLabel: '单张 B200 就能装下并跑 11 路 1M!',
      concurrent1mNum: 120
    },
    compare: {
      hiddenDim: { val: 2048, text: '2,048 d (×4 流 HC4)' },
      kv1m: { val: 10.373, text: '10.37 GiB (FP8 · 读≤2048)' },
      activePct: { val: 10.94, text: '10.9% 核心 (仅 2.82B 非嵌入!)' },
      depthEff: { val: 40, text: '40L (30 Delta + 10 QSA)' },
      mtpSpeed: { val: 2.0, text: '1L MTP (0.86B)' },
      cluster1m: { val: 120, text: '单卡 B200 11路 · 8卡 120+路' }
    },
    steps: [
      {
        caption: '24.8 万超大词表 + 27 层多模态 ViT 入口！虽然主干仅 2,048 维超轻盈，却在内部裂变成 4 条并行超连接车道！',
        plain: {
          title: '① 进门分词：24.8 万超大词表 + 轻量 2,048 维机身',
          hook: '核心推理每词只激活 2.82B 参数——比手机游戏安装包还小，却原生支持 100 万字上下文和看图识视频！',
          analogy: '就像一辆碳纤维轻量化超跑：车体主通道只有 2,048 维极其轻巧省油，但配备了 248,320 个词条的超全词典和 27 层高清视觉眼睛（ViT），看多语言、代码和图片一气呵成！',
          visual: '看左侧 3D 入口：紫罗兰晶体棱镜生成紧凑灵敏的 2,048 维光柱，准备直奔 3:1 混合高速路。',
          delta: '比起 Qwen 2.5-72B（激活 72.7B），Qwen 4 每词算力狂减 25 倍，速度飞到肉眼跟不上！'
        },
        architect: {
          title: '① Qwen4MoeForConditionalGeneration (Native 1M)',
          specs: [
            ['Total Verified Params', '56,823,261,843 (56.823B · DIFF = 0)'],
            ['Param Decomposition', '35.04B 文本 + 0.45B ViT + 20.48B PLE + 0.86B MTP'],
            ['Hidden Size / Vocab', 'd = 2,048 · Vocab = 248,320 · Native 1,048,576'],
            ['Vision Encoder', '27L ViT (446.57M, patch=16, 2×2 merge)']
          ],
          formula: 'Active_Text = 2.815B (no-embed) / 3.832B (w/ embed+lm_head) = 10.94% of 35.04B core',
          notes: [
            '原生 max_position_embeddings = 1,048,576 (1M)，配合 25% Partial RoPE (θ=10M) + QK-Norm + Sigmoid Gate。'
          ]
        }
      },
      {
        caption: '双重省内存魔法！30 层 Gated DeltaNet 仅占 61.9 MiB，10 层 QSA 稀疏索引解码最多只翻 2,048 页——1M FP8 仅 10.37 GiB！',
        plain: {
          title: '② 记忆方式：30 层速记本 + 10 层「最多只翻 2,048 页」稀疏索引',
          hook: '就算你丢给它 100 万字，Qwen 4 生成每个字时，最多只翻最相关的 2,048 页笔记——速度彻底封顶不掉速！',
          analogy: '就像带目录检索的百科全书：30 层 DeltaNet 实时把前文压成 61.9 MiB 的精华速记；剩下 10 层 QSA 就像激光条形码扫描仪，在 100 万页里一秒精准锁定最相关的 2,048 页精读，其余 99.8 万页看都不看！',
          visual: '看左侧 3D 记忆舱：30 片紫色 DeltaNet 速记盘旋转，上方 QSA 激光束只从海量历史页中精准挑出 2,048 页，总显存 10.37 GiB！',
          delta: '比起 Qwen 2.5-72B（320 GiB），1M 记忆暴瘦 30 倍以上，且解码读取量 O(1) 封顶在 2,048 token！'
        },
        architect: {
          title: '② 3:1 Gated DeltaNet (30L) + QSA Sparse Attention (10L)',
          specs: [
            ['30L Gated DeltaNet', '16K×128 / 32V×128 · 恒定 61.94 MiB FP32 SSM'],
            ['10L QSA Sparse Attn', '16Q:2KV (d=256) · Indexer Budget = 2,048 (4× 压缩)'],
            ['Per-Token Footprint', '20.62 KiB (BF16) / 10.31 KiB (FP8 · 含索引器)'],
            ['1M Context Total', '20.69 GiB (BF16) / 10.37 GiB (FP8) · Read ≤ 2048']
          ],
          formula: '1M FP8 = 10L × (10,240B KV + 320B Idx) × 1M (= 10.31 GiB) + 61.94 MiB SSM = 10.373 GiB',
          notes: [
            'QSA 索引器仅 4H:1KV (d=128) 且压缩比 4×，每 Token 索引开销仅 320B (FP8)，换来解码带宽上限恒定 2,048 tokens！'
          ]
        }
      },
      {
        caption: '256 个超细粒度专家（moe_d=512）每次仅挑 Top-8 + 1 共享专家，32 倍极致稀疏，单步激活低至 2.82B！',
        plain: {
          title: '③ 思考路由：256 位微专科专家每次只请 8 位，轻快如闪电',
          hook: '每层 256 个小巧专家只唤醒 8 个，加上 1 个全能助手，每写一个字只动用 2.82B 核心参数！',
          analogy: '就像 256 位各自精通极细分领域的专业匠人（有的专攻 Python 语法，有的专攻古诗词对仗）。来一个词只拍醒最精准的 8 位，干活又快又省电！',
          visual: '看左侧 3D 思考舱：紫罗兰路由器每次只点亮 256 颗水晶里的 8 颗专家，97% 的专家全程安静待机！',
          delta: '32× 专家稀疏比让 Qwen 4 拥有 35B+ 大脑容量的同时，保持 3B 小模型的闪电推理速度！'
        },
        architect: {
          title: '③ 256-Expert Fine-Grained MoE (32× Sparsity)',
          specs: [
            ['MoE Pool', '256 Routed (Top-8) + 1 Shared Expert'],
            ['Expert FFN Width', 'moe_intermediate = 512 · shared = 512'],
            ['All-Layer MoE Params', '32.359B (核心 LLM 最大权重块)'],
            ['Active Non-Embed', '2.815B (3.832B incl. Embed & LM Head)']
          ],
          formula: 'Sparsity = 256 / 8 = 32.0×  |  Active Core Ratio = 10.94%',
          notes: [
            '超小 expert 维度 (512) 极度友好单卡及小集群部署，单个专家权重极易装入 L2/SRAM 缓存。'
          ]
        }
      },
      {
        caption: '王炸双绝技！第 2 层外挂 20.48B「N-gram 短语百科词典（PLE）」O(1) 秒查 + 4 条平行「超连接（HC4）」残差高速路！',
        plain: {
          title: '④ 独门绝技：第 2 层 20.48B 外挂词典 + 4 车道超连接高速路！',
          hook: '为什么 3B 激活能懂那么多冷门百科和成语？因为第 2 层直接外挂了一本 204.8 亿参数的「三字短语超级大词典」！',
          analogy: '就像开卷考试带了一本「瞬间检索大词典（20.48B PLE）」：碰到「量子纠缠」这种三词组合，根本不用浪费算力硬算，在第 2 层 O(1) 一秒查表把背景知识直接塞进大脑！同时把单车道残差拓宽成 4 车道「超连接立交桥（HC4）」，多路思维互不打架！',
          visual: '看左侧 3D 绝技舱：金色巨型「20.48B PLE 词典碑」用光桥直连第 2 层，4 条紫色平行 HC4 超连接光轨穿梭全塔！',
          delta: '把「死记硬背的知识」从算力密集的 MoE 剥离到零算力查表（PLE），连 CPU 内存都能帮着存！'
        },
        architect: {
          title: '④ Layer-2 20.48B N-gram PLE Table + 4-Stream Hyper-Connections (HC4)',
          specs: [
            ['N-gram PLE Table', '20,480,458,752 (20.48B) · 3-gram · 10M Base Vocab'],
            ['PLE Injection / Split', '注入 Layer 2 · 8 heads/ngram · 128 split parts'],
            ['Hyper-Connections (HC4)', 'hc_count = 4 平行残差流 · hc_lowrank = 256'],
            ['HC + Norm Params', '343.02M (Gated Residual Hyper-Connections)']
          ],
          formula: 'x_L2 += Proj_PLE(HashLookup_3gram(t_{i-2..i}))   ||   H_l ∈ ℝ^[4, 2048] (4-Stream Dynamic Mixing)',
          notes: [
            'PLE 表参数占总 56.823B 的 36.0%，但每 Token 仅 O(1) 索引查表，FLOPs 几乎为零！',
            '4 流 Hyper-Connections (HC4) 打破单残差流带宽瓶颈，让 2048d 窄机身发挥出近似 8192d 的信息路由能力。'
          ]
        }
      },
      {
        caption: '0.86B 轻巧 1L MTP 模块紧跟第 40 层出口，用极小成本再给原本就飞快的 3B 解码加上涡轮加速！',
        plain: {
          title: '⑤ 多步快吐：0.86B 轻量 MTP，快上加快！',
          hook: '原本每词只算 2.82B 就已经像闪电了，再配上 0.86B 的 1L MTP 加速器，实现「极速双发」！',
          analogy: '就像百米短跑冠军又穿上了碳板跑鞋：1 层小巧 MTP 模块几乎不占显存（仅 0.86B），却能顺带预判下一个词，把原本就很高的吐字速度再拔高一截！',
          visual: '看左侧 3D 输出舱：紫色主头与 0.86B MTP 副晶联动发射双子光球！',
          delta: '非常适合 Agent 多步推理、代码补全与本地高并发 API 服务。'
        },
        architect: {
          title: '⑤ 0.86B Native 1-Layer MTP Module',
          specs: [
            ['MTP Params', '858,624,768 (0.859B)'],
            ['LM Head / Vocab', '248,320 × 2,048 = 508.56M'],
            ['Decode Speedup', '单步产出主 Token + 1 草稿 Token 并行校验'],
            ['Total Precision Match', '56,823,261,843 (BF16 + 35 I64 · DIFF = 0)']
          ],
          formula: 'Total = 35.038B (Text) + 0.447B (ViT) + 20.480B (PLE) + 0.021B (PLE Proj) + 0.859B (MTP)',
          notes: [
            '仅 0.86B 的 MTP 模块权重在 FP8 下不到 1 GB，是性价比最高的解码加速投资。'
          ]
        }
      },
      {
        caption: '单卡 180 GB B200 就能轻松吃下全部 56.82B（FP8 仅 ~53 GiB）并跑 11 路 1M！如果把 20.48B PLE 卸载到 CPU，甚至单张 84 GB 工作站卡就能跑！',
        plain: {
          title: '⑥ 装进真实硬件：1 张 B200 轻松独享，甚至能塞进单卡工作站！',
          hook: '全员 6 大旗舰里最亲民的「单卡原生 1M 战神」：FP8 仅约 53 GiB，1 张 B200 还有 120 GB 空闲！',
          analogy: '别人动辄要租一整栋 8 卡甚至 16 卡超级机房，Qwen 4-35B-A3B 只需 1 张 B200 就能轻松开张！而且那 20.48B 的外挂词典本来就是查表用的，放进便宜的 CPU 内存里也能跑，连 84 GB 工作站显卡都玩得转！',
          visual: '看左侧 3D B200 机柜：单卡就能绿色轻松容纳，若放进 8× B200 更是海量空余，可轻松并发 120+ 路 1M！',
          delta: '把「原生 100 万字 + 多模态 + 超快 3B 激活」真正打到了个人工作站与边缘集群可及的成本！'
        },
        architect: {
          title: '⑥ Single-GPU & Cluster Deployment Economics',
          specs: [
            ['Total Weight Footprint', 'BF16 ~105.8 GiB · FP8 ~53.0 GiB'],
            ['CPU PLE Offload Option', '核心+ViT+MTP FP8 仅 ~34 GiB (20.48B PLE 放 DRAM!)'],
            ['1× B200 (180 GB) 1M 并发', 'FP8 全驻留可并发 ~11 路 1M (10.37 GiB/路)'],
            ['8× B200 (1,440 GB) 并发', 'DP8 副本可服务 ~90–120+ 路 1M 原生并发']
          ],
          formula: '1×B200 (FP8): 180 - 53.0 - 5.0 = 122 GiB free  →  ⌊122 / 10.373⌋ = 11 concurrent 1M seqs on 1 GPU!',
          notes: [
            '由于 PLE 是稀疏 O(1) 哈希查表，PCIe 带宽需求极小，卸载到主机 DDR5 几乎不掉速。'
          ]
        }
      }
    ]
  },

  {
    id: 'kimi31',
    name: 'Kimi-K3.1-Pro',
    shortName: 'Kimi-K3.1-Pro',
    org: 'moonshotai / Kimi-K3.1-Pro',
    badge: '2.78T + 块残差跳连',
    tabSub: '2.780T · 896专家 · 1M 仅 10.17 GB',
    tagline: '2.78 万亿开源巨无霸：69L KDA + 24L Gated DSA + 12 层 Block AttnRes 空中立交桥 + 896 MXFP4 窄腰专家',
    color: '#14b8a6',
    colorHex: 0x14b8a6,
    deepLink: './kimi-k3.1-pro/index.html',
    deepLinkLabel: '进入 Kimi-K3.1-Pro 3D 架构剖析',
    hfUrl: 'https://huggingface.co/moonshotai/Kimi-K3.1-Pro',
    kpis: [
      { val: '2.780T', lbl: '总逻辑参数 (2,780.11B)', hi: true },
      { val: '104.4B', lbl: '单步激活参数 (104.37B)' },
      { val: '10.17 GB', lbl: '1M 三池总缓存 (省 438.9×!)' },
      { val: '93L (69+24)', lbl: 'KDA + Gated DSA · NoPE' }
    ],
    viz: {
      hiddenSize: 7168,
      vocabLabel: '27L MoonViT-V2 → 7168d',
      kv1mGib: 10.17,
      kvLabel: '10.17 GB (3-Pool)',
      ssmMib: 428.6,
      memMode: 'kda_dsa',
      routingMode: 'latent_moe',
      latentRatio: '7168 → 3584 (2×)',
      expertsTotal: 896,
      expertsActive: 16,
      specialMode: 'block_attnres',
      mtpDraftCount: 2,
      gpuNodes: 2,
      gpuFillRatio: 0.52,
      concurrent1mLabel: '16× B200 支撑 130+ 路 1M!',
      concurrent1mNum: 130
    },
    compare: {
      hiddenDim: { val: 7168, text: '7,168 → 3,584 潜空间' },
      kv1m: { val: 10.17, text: '10.17 GB (省 438.9×!)' },
      activePct: { val: 3.75, text: '3.75% (104.4B / 2.78T!)' },
      depthEff: { val: 93, text: '93L + 12层块跨层跳连' },
      mtpSpeed: { val: 2.0, text: '2× 省通信 + 并行解码' },
      cluster1m: { val: 130, text: '~130 路 1M (16×B200)' }
    },
    steps: [
      {
        caption: '全球最大开源万亿级巨舰启航！27 层 MoonViT-V2 视觉与文本汇入 7,168 维主干，全局 NoPE 直奔 93 层深度！',
        plain: {
          title: '① 进门分词：2.78 万亿级航空母舰的 7,168 维入口',
          hook: '2,780.11B 参数的超级大脑！文字与 27 层 MoonViT-V2 视觉信号汇入 7,168 维主干，并且全局不绑位置编码（NoPE）！',
          analogy: '如果 72B 模型是一架客机，2.78 万亿的 Kimi-K3.1-Pro 就是一艘航空母舰！每次起飞只需要动用舰上 3.75% 的算力（104.4B），却拥有整个航母编队的庞大知识库！',
          visual: '看左侧 3D 入口：青碧色 7,168 维巨型水晶门开启，迎接这趟 93 层的超深旅程。',
          delta: '高达 2.780T 的总参数量，单步激活比例却压低到惊人的 3.75%！'
        },
        architect: {
          title: '① 2.780T Multimodal Entry & Global NoPE Backbone',
          specs: [
            ['Total Logical Params', '2.780T (2,780.11B · DIFF = 0 Verified)'],
            ['Active Params / Step', '104.37B (~104.4B · 3.75% Active Ratio)'],
            ['Hidden Size / Vision', 'd = 7,168 · 27L MoonViT-V2 → 7168d'],
            ['Backbone Depth', '93L = 69 KDA + 24 Gated DSA (3:1 · Global NoPE)']
          ],
          formula: 'Active Ratio = 104.37B / 2,780.11B = 3.754%  (最高稀疏规模之一)',
          notes: [
            '全局无 RoPE (NoPE)，依靠 69 层 KDA 线性状态递推维持隐式时序位置信息。'
          ]
        }
      },
      {
        caption: '超强 3:1 压缩！69 层 KDA 恒定只占 428.6 MiB + 24 层 Gated DSA，2.78T 巨兽的 1M 记忆竟然只有 10.17 GB（狂省 438.9 倍）！',
        plain: {
          title: '② 记忆方式：2.78 万亿巨兽，100 万字记忆居然只要 10.17 GB！',
          hook: '体量是 Qwen 2.5-72B 的 38 倍，100 万字记忆却只有它的 1/31——较朴素注意力整整压缩了 438.9 倍！',
          analogy: '就像一位博古通今的大师（2.78T），平时用 69 层 KDA 线性速记把百万字压进一本 428.6 MiB 的随身手账，再配 24 个 Gated DSA 精准索引镜头（只翻最关键的 2,048 处），三池相加总共只要 10.17 GB！',
          visual: '看左侧 3D 记忆舱：69 片青碧 KDA 飞轮高速运转，10.17 GB 记忆柱在 180 GB B200 旁袖珍得令人难以置信！',
          delta: '把「万亿级大模型」和「超低显存百万字长文」两个看似矛盾的极致做到了同一款模型里！'
        },
        architect: {
          title: '② 69L KDA (428.6 MiB) + 24L Gated DSA (576d · Top-2048)',
          specs: [
            ['69L KDA State (O(1))', '428.6 MiB 恒定 Delta-Rule 状态池'],
            ['24L Gated DSA', 'MLA 潜维 576d · NVFP4 MLA + FP8 Indexer (Top-2048)'],
            ['1M 3-Pool Total Cache', '10.17 GB (NVFP4 MLA + FP8 Idx + KDA)'],
            ['Compression Ratio', '较朴素 MHA 暴省 438.9×！']
          ],
          formula: '1M Total Cache = NVFP4_MLA(24L, 576d) + FP8_Indexer + 428.6 MiB (69L KDA) = 10.17 GB',
          notes: [
            'KDA (Kimi Delta Attention) 与 Gated DSA 以 3:1 混合，兼顾 O(1) 线性状态与超长程精确回忆。'
          ]
        }
      },
      {
        caption: 'Stable LatentMoE（7168→3584d）：896 个 MXFP4 专家压进 2× 潜空间，EP 跨卡通信直接腰斩，激活函数升级为有界 SiTU-GLU！',
        plain: {
          title: '③ 思考路由：896 位超级专家压进「2 倍窄腰」，跨卡通信直接腰斩！',
          hook: '全行业最庞大的 896 位 MXFP4 专家军团，每词只挑 16 位 + 2 位全能专家，且先压缩一半维度再跨卡传输！',
          analogy: '就像一个拥有 896 间实验室的超级科学院，跨楼传图纸太堵怎么办？Kimi 先把 7,168 维图纸对折压缩成 3,584 维（通信直接减半），送到 16 间最对口的 MXFP4 实验室算完，再用独创的「有界 SiTU-GLU」防数值过热，稳得一批！',
          visual: '看左侧 3D 思考舱：2× 潜空间漏斗把青碧光束收窄，向 896 专家阵列中精准射出 16 道高频激光！',
          delta: '在 2.78 万亿超大规模下，用 Stable LatentMoE + 有界 SiTU-GLU 彻底攻克了 MXFP4 量化稳定性难题！'
        },
        architect: {
          title: '③ Stable LatentMoE (896 MXFP4 + 2 BF16 Shared · SiTU-GLU)',
          specs: [
            ['Latent Projection', '7,168 → 3,584d (2× EP All-to-All 通信减半)'],
            ['Expert Pool', '896 MXFP4 Routed (Top-16) + 2 BF16 Shared'],
            ['Activation Function', 'Bounded SiTU-GLU (有界门控，抑制离群值)'],
            ['Active Params / Step', '104.37B (总参 2,780.11B 的 3.75%)']
          ],
          formula: 'z = W_latent(x) ∈ ℝ^3584 ;  Out = W_out(Σ_{i∈Top16} g_i · SiTU_GLU_i(z)) + 2×Shared_BF16(x)',
          notes: [
            '有界 SiTU-GLU 消除超深 MoE 训练中的巨大激活尖峰，使 896 个专家可原生以 MXFP4 无损存储与推理。'
          ]
        }
      },
      {
        caption: '封神绝技 Block AttnRes（block_size=12）！把 93 层封成 8 个大块，架起 187 组空中跨层 Softmax 注意力跳连！',
        plain: {
          title: '④ 独门绝技：Block AttnRes 跨层「空中立交桥」！',
          hook: '传统 93 层只能一层一层慢慢往上加，越到高层越容易忘掉底层细节；Kimi 直接给 8 个楼层区块架起跨层直通高架桥！',
          analogy: '就像 93 层摩天大楼，传统方式只能一层接一层爬楼梯（x + f(x)），爬到第 80 层早就忘了第 12 层的原始灵感。Block AttnRes 每 12 层封存成一个精华驿站（共 8 块），后面任何一层都能通过可学习的 Softmax 空中缆车，直接按需调取前面任意楼块的精华！',
          visual: '看左侧 3D 绝技舱：8 座青碧水晶楼块上方架起璀璨的抛物线光弧，光珠正沿着跨层高架桥直接飞跃！',
          delta: '用 187 组深度方向 Softmax Attention 彻底革新 Transformer 沿用 10 年的「简单加法残差」！'
        },
        architect: {
          title: '④ Block AttnRes (block_size = 12 · 8 Sealed Blocks · 187 Depth Attns)',
          specs: [
            ['Block Granularity', 'block_size = 12 (93 层封存为 8 个历史块)'],
            ['Depth Attention Heads', '187 组可学习深度 Softmax Attention 路由'],
            ['Replaces', '替代传统静态累加残差 h_{l+1} = h_l + f(h_l)'],
            ['Key Benefit', '动态按需聚合浅/中/深层特征，根治超深层表征稀释']
          ],
          formula: 'h_l = Σ_{b=0}^{B(l)} α_{l,b} · BlockState_b ,   α_l = Softmax(q_l^T K_blocks / √d)',
          notes: [
            'Block AttnRes 将深度维度也变成了一种稀疏 Attention，同时将内存开销控制在仅 8 个块状态！'
          ]
        }
      },
      {
        caption: '经过 93 层与 8 块深度汇总后，7,168 维高表达输出头与 2× 减半的 EP 通信协同，释放万亿级旗舰吞吐！',
        plain: {
          title: '⑤ 多步快吐：7,168 维旗舰输出 + 超低通信高吞吐流水线',
          hook: '靠着 2× 窄腰通信减半 + 10.17 GB 超迷你 1M 记忆，这艘 2.78 万亿航母在长文本高并发下依然游刃有余！',
          analogy: '就像装上了全自动高速分拣港口：前面已经把 93 层里的通信拥堵砍掉一半、把 1M 记忆压缩了 438.9 倍，到了最终出口只需顺畅把高质量答案连续送出！',
          visual: '看左侧 3D 输出舱：青碧色 7,168d 精密输出棱镜环绕 MoonViT 光环，流畅吐出高频 Token 流！',
          delta: '让万亿级超巨型模型不再只是实验室展品，而是真正可规模化商用的生产级主力。'
        },
        architect: {
          title: '⑤ High-Throughput 7168d Decoding Pipeline',
          specs: [
            ['Output Projection', '7,168d RMSNorm + Full Vocab LM Head'],
            ['Communication Cut', 'LatentMoE 3584d 使跨节点 EP 通信直降 50%'],
            ['Memory Bandwidth Win', '1M 上下文读取限 Top-2048 + 428.6 MiB KDA'],
            ['Quantization Format', 'MXFP4 Experts + BF16 Shared / Norms']
          ],
          formula: 'EP All-to-All Bytes ∝ 3584 (vs 7168 naive) → 2.0× Inter-Node Scaling Efficiency',
          notes: [
            '在 16× B200 或 8× B300 集群上，2× 潜空间压缩与 NVFP4/MXFP4 权重共同打破跨节点通信墙。'
          ]
        }
      },
      {
        caption: '2.78T MXFP4 权重仅 1,454.1 GiB！推荐 16× B200（2,880 GB）或 8× B300（2,304 GB），空出 1,300+ GB 狂跑 130+ 路 1M！',
        plain: {
          title: '⑥ 装进真实硬件：16× B200 或 8× B300 稳托 2.78 万亿航母！',
          hook: '2.78 万亿参数若是 BF16 需要 5,560 GB 显存（得 32 张 B200），MXFP4 直接压到 1,454.1 GiB，双机 16× B200 或单机 8× B300 即可起飞！',
          analogy: '就像把 5.5 吨重的超级计算机用纳米材料减重到 1.45 吨：两台 B200 服务器并排（2,880 GB）或一台最新 8× B300（2,304 GB）就能轻松装下整艘 2.78T 航母，还剩下一千多 GB 显存同时服务 130+ 位百万字用户！',
          visual: '看左侧 3D 双机柜阵列：青碧色 MXFP4 权重稳居下半舱，上方高悬 130+ 路 1M 用户方阵！',
          delta: '把曾经难以想象的「2.78 万亿参数 + 100 万字上下文」塞进了单机 8× B300 的物理边界内！'
        },
        architect: {
          title: '⑥ 16× B200 (2,880 GB) / 8× B300 (2,304 GB) Deployment',
          specs: [
            ['MXFP4 Weight Footprint', '1,454.1 GiB (2.780T 参数原生 MXFP4)'],
            ['Recommended Cluster', '16× B200 (2,880 GB) 或 8× B300 (2,304 GB)'],
            ['1M 3-Pool Cache / Seq', '10.17 GB (NVFP4 MLA + FP8 Idx + 428.6 MiB KDA)'],
            ['Est. 1M Concurrency', '16× B200 ~130 路 · 8× B300 ~75 路']
          ],
          formula: '16×B200 Free VRAM ≈ 2880 - 1454.1 - 80 = 1345.9 GiB  →  ⌊1345.9 / 10.17⌋ ≈ 132 concurrent 1M seqs',
          notes: [
            '单节点 8× B300 (每卡 288 GB HBM3e) 即可全 NVLink 域内承载 2.78T 完整权重，彻底消除跨机瓶颈！'
          ]
        }
      }
    ]
  },

  {
    id: 'ds41',
    name: 'DeepSeek-V4.1-Flash',
    shortName: 'DeepSeek-V4.1',
    org: 'deepseek-ai / DeepSeek-V4.1-Flash',
    badge: 'CED分离 + 0.872 GiB极限',
    tabSub: '763.21B · 890 B/tok · 918路1M',
    tagline: '极致算法与系统工程之王：读题/答题分离 CED + 890 B/tok 极限压缩 + 196.6B CPU可卸载记忆 + 3L DSpark 5词快吐',
    color: '#3b82f6',
    colorHex: 0x3b82f6,
    deepLink: './deepseek-v4.1-flash/index.html',
    deepLinkLabel: '进入 DeepSeek-V4.1-Flash 3D 剖析',
    hfUrl: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash',
    kpis: [
      { val: '763.21B', lbl: '552.4B+196.6B Engram+14.2B', hi: true },
      { val: '7.90B / 15.47B', lbl: 'Prefill 读题 / Decode 答题' },
      { val: '0.872 GiB', lbl: '1M 全球最低纪录 (890 B/tok!)' },
      { val: '20+20L + 3L', lbl: 'CED 双塔 + 3L DSpark MTP' }
    ],
    viz: {
      hiddenSize: 5120,
      vocabLabel: '32L DS-ViT (3×3) → 4×5120 mHC',
      kv1mGib: 0.872,
      kvLabel: '0.872 GiB (890 B/tok!)',
      ssmMib: 0,
      memMode: 'csa2_ultra',
      routingMode: 'moe',
      expertsTotal: 384,
      expertsActive: 6,
      specialMode: 'ced_engram_mhc',
      mtpDraftCount: 5,
      gpuNodes: 1,
      gpuFillRatio: 0.33,
      concurrent1mLabel: '8× B200 狂飙 918 路 1M!!',
      concurrent1mNum: 918
    },
    compare: {
      hiddenDim: { val: 5120, text: '4 × 5,120 d (mHC×4)' },
      kv1m: { val: 0.872, text: '0.872 GiB (全球纪录!)' },
      activePct: { val: 2.03, text: '1.0% 读题 / 2.0% 答题!' },
      depthEff: { val: 40, text: '20L 读题 + 20L 答题 CED' },
      mtpSpeed: { val: 5.0, text: '3L DSpark 5 词起草!!' },
      cluster1m: { val: 918, text: '918 路 1M (8×B200)!!' }
    },
    steps: [
      {
        caption: '32 层 DS-ViT 视觉压缩（3×3 Unshuffle）与文本一进门，就展开成 4 条 5,120 维 Sinkhorn 平行流（mHC×4）！',
        plain: {
          title: '① 进门分词：一进门就变身「4 车道」mHC 高速流',
          hook: '文字和图片（32L DS-ViT）一进门，立刻拓宽成 4 条 5,120 维的平行信息流，准备进入「读题/答题分离」双子塔！',
          analogy: '就像机场安检一进大厅就分成 4 条精密协同的 VIP 通道（4×5120 mHC），并且用数学上的 Sinkhorn 双随机矩阵锁住每条通道的能量守恒，信息既宽又稳！',
          visual: '看左侧 3D 入口：蔚蓝水晶门点亮 4 股平行的光束，浩浩荡荡驶向深海蓝架构舱。',
          delta: '总参高达 763.21B，但在「读题」阶段居然只动用 7.90B（仅 1%）的算力，快到飞起！'
        },
        architect: {
          title: '① DS-ViT (32L, 3×3 Unshuffle) → 4×5120 mHC Stream',
          specs: [
            ['Total Verified Params', '763.21B (552.4B + 196.6B Engram + 14.2B MTP)'],
            ['Hidden Size / mHC', 'd = 5,120 · mHC(×4) Sinkhorn 双随机 4 流'],
            ['Vision Front-End', '32L DS-ViT + 3×3 Pixel Unshuffle 压缩'],
            ['Asymmetric Active', 'Prefill 7.90B (20L) / Decode 15.47B (40L)']
          ],
          formula: 'H_0 ∈ ℝ^[B, S, 4, 5120]  (Sinkhorn Doubly-Stochastic Residual Mixing)',
          notes: [
            'mHC (Manifold Hyper-Connections) 用双随机矩阵严格约束跨流混合，彻底杜绝超深残差发散。'
          ]
        }
      },
      {
        caption: '封神纪录！CSA2 仅 4 个源层（L2/L8/L14/L20）存 FP4 KV+索引，每 Token 仅 890 字节——100 万字只需 0.872 GiB（省 437 倍）！',
        plain: {
          title: '② 记忆方式：890 字节/词！100 万字只占 0.872 GiB（不到 1 张内存条零头）！',
          hook: '全球最低 1M 记忆纪录！Qwen 2.5 要 320 GiB，DeepSeek-V4.1 只用 0.872 GiB——小了整整 367 倍！',
          analogy: '就像把一整座百万字图书馆压缩进了一张微型 MicroSD 卡：40 层里只有 4 个源头层（L2/8/14/20）负责记笔记，而且把 K 和 V 合二为一（K≡V 逆 RoPE），再用「两级目录（先筛 16K 再精挑 512 页）」+ 128 字便签！一个词只占 890 字节！',
          visual: '看左侧 3D 记忆舱：对比旁边巍峨的 180 GB B200 巨柱，0.872 GiB 的蓝色微晶几乎只剩底部一道细细的钻石薄片！',
          delta: '正因为 1M 记忆压缩到了 0.872 GiB，单机 8× B200 才能同时塞下 918 个百万字用户！'
        },
        architect: {
          title: '② CSA2 Ultra-Compressed KV (890 B/tok · 0.872 GiB @ 1M)',
          specs: [
            ['KV Source Layers', '全网仅 4 个源层 (L2 / L8 / L14 / L20) 产 FP4 KV+Idx'],
            ['Key-Value Unification', '统一 K ≡ V 逆 RoPE + 4× Reindex + 128-SWA'],
            ['Hierarchical Index', '两级层次稀疏检索 (16K 候选 → Top-512 精读)'],
            ['1M Context Footprint', '0.872 GiB (890 B/tok · 省 437×!)']
          ],
          formula: '1M CSA2 = 890 B/tok × 1,048,576 / 1024³ = 0.869 ~ 0.872 GiB (含索引与元数据)',
          notes: [
            'L20 是唯一的 1:1 桥接源层，将编码器表征一次性投射为整个 20L 解码器的共享 KV 池。'
          ]
        }
      },
      {
        caption: '384 个原生 FP4 路由专家每次只唤醒 Top-6 + 1 个 FP8 共享专家——读题仅 7.90B，答题仅 15.47B！',
        plain: {
          title: '③ 思考路由：384 选 6 极致精简，读题只要 7.9B、答题 15.5B！',
          hook: '全员 384 位 FP4 专家里每次只叫醒 6 位！读你的长问题时甚至只开一半楼层（7.90B），首字响应快如眨眼！',
          analogy: '就像高效急诊科：384 位专家里每次只请 6 位最顶尖的出手（加上 1 位 FP8 全科医生兜底）。更聪明的是：读你发的 10 万字病历时，只需要前一半医生快速看懂（7.9B），真正下笔开药方才全员 40 层深度推敲（15.5B）！',
          visual: '看左侧 3D 思考舱：蔚蓝路由器只点亮 384 颗专家水晶中最精锐的 6 颗，其余 378 颗全部低功耗休眠！',
          delta: '把 Prefill（读题）算力直接砍半，长文档上传几乎「秒回首字」！'
        },
        architect: {
          title: '③ 384 FP4 Routed (Top-6) + 1 FP8 Shared MoE',
          specs: [
            ['Expert Pool', '384 FP4 Routed (Top-6) + 1 FP8 Shared'],
            ['Prefill Active (20L)', '7.90B (仅运行 CED Encoder 前 20 层)'],
            ['Decode Active (40L)', '15.47B (全 40L CED Encoder + Decoder)'],
            ['Sparsity Ratio', '64× 专家稀疏比 (384 / 6)']
          ],
          formula: 'Prefill FLOPs ≈ 2 × 7.90B × S_in  |  Decode FLOPs ≈ 2 × 15.47B / tok (2× 非对称省算力)',
          notes: [
            'FP4 路由专家 + FP8 共享专家混合精度，在几乎无损的前提下将 763B 权重压至 475.2 GiB。'
          ]
        }
      },
      {
        caption: '三大绝技同框！CED 20+20L 读题/答题双子塔 + 196.6B CPU 可卸载 Engram 巨型记忆库 + 4 流 Sinkhorn mHC！',
        plain: {
          title: '④ 独门绝技：读题/答题双子塔 + 196.6B「外置大脑硬盘」Engram！',
          hook: 'DeepSeek 一次性甩出三张王炸：读题只跑前 20 层（CED）、知识塞进 196.6B 外挂记忆表（Engram）、主干走 4 车道（mHC）！',
          analogy: '想象两座并排的水晶双子塔：左塔 20 层专管「极速读题」（7.9B），右塔 20 层专管「深度答题」（15.5B），中间由第 20 层天桥传递压缩好的笔记。旁边还连着一座 196.6B 的「外置百科仓库（Engram）」在 L1/L14 零算力 O(1) 秒查，而且这仓库还能直接放进便宜的 CPU 内存里！',
          visual: '看左侧 3D 绝技舱：左塔 Encoder + 右塔 Decoder 经 L20 天桥相连，4 条 mHC 蓝光轨道旁矗立着 196.6B Engram 记忆巨库！',
          delta: '把「计算」、「长文记忆」与「百科存储」彻底三维解耦，堪称架构工程的艺术品！'
        },
        architect: {
          title: '④ CED (20+20L) + 196.6B CPU-Offloadable Engram + mHC(×4)',
          specs: [
            ['CED Dual-Tower', '20L Encoder (2:1 KV) → L20 Bridge → 20L Decoder'],
            ['Engram Memory Vault', '196.6B O(1) N-gram 查表 · 注入 L1 & L14 · 可卸载 CPU'],
            ['mHC Residual Fabric', '4 流 Sinkhorn 双随机超连接 (4 × 5120)'],
            ['Decoder Cross-Reuse', 'L20 产唯一 1:1 KV + 16K 候选 + 4× Reindex']
          ],
          formula: 'x_L1,L14 += EngramLookup_O(1)(Ngram)  ||  Decoder(20L) attends L20_Projected_KV (Prefill 0 cost!)',
          notes: [
            '196.6B Engram 占总参 25.8%，但运行时是 O(1) 稀疏查表，完全支持卸载至主机 CPU DDR5 内存以进一步释放 GPU 显存！'
          ]
        }
      },
      {
        caption: '核弹级加速！末尾挂接 3 层 14.2B「DSpark」半自回归起草引擎，一趟直接甩出 5 个 Token 并行验收！',
        plain: {
          title: '⑤ 多步快吐：3 层 DSpark 引擎，一口气吐出 5 个字！',
          hook: '别家 MTP 一次多猜 1 个字，DeepSeek-V4.1 直接挂了 3 层 14.2B 的 DSpark 起草器，一趟飙出 5 个字！',
          analogy: '就像打字高手开启了「整句联想模式」：跑完一次大模型，末尾 3 层 DSpark 引擎顺手一口气把后面整整 5 个词全起草好，一次性验收通过——吐字快到像瀑布一样刷屏！',
          visual: '看左侧 3D 输出舱：三阶 DSpark 蓝色加速器同时发射 5 颗连成一串的璀璨光球，气势拉满！',
          delta: '搭配仅 15.47B 的超低解码激活量，造就了业界恐怖的 Flash 级超高 Token 吞吐速度！'
        },
        architect: {
          title: '⑤ 3-Layer 14.2B DSpark Semi-Autoregressive Drafter (5 Tokens)',
          specs: [
            ['DSpark Module', '3L 专属投机起草模块 (14.2B params)'],
            ['Draft Horizon', '单次半自回归起草 5 Tokens 并行校验'],
            ['Decode Synergy', '15.47B 低激活 × 5-Token 草稿 = 极致 Flash 吞吐'],
            ['Lossless Guarantee', '严格拒绝采样校验，数学等价于逐词解码']
          ],
          formula: 'Backbone(40L) → t+1  ||  3L DSpark(14.2B) → draft {t+2, t+3, t+4, t+5} (5-tok burst)',
          notes: [
            '14.2B 的 3 层深度起草头大幅提升了第 3–5 步草稿接受率，突破传统 1L MTP 的加速天花板。'
          ]
        }
      },
      {
        caption: '震撼终局！FP4+FP8 总权重 475.2 GiB 装进 8× B200，凭 0.872 GiB 超迷你记忆，单机狂飙 918 路 1M 超级并发！',
        plain: {
          title: '⑥ 装进真实硬件：1 台 8× B200 同时服务 918 位百万字用户！',
          hook: '同样是一台 8× B200 机柜：经典 Qwen 2.5 只能扛 3～4 路 1M，DeepSeek-V4.1 直接扛住 918 路 1M——整整 230 倍并发差距！',
          analogy: '如果 1 位百万字用户相当于 1 个停车位，传统架构的超级停车场（8× B200）只能停 3 辆巨无霸卡车；DeepSeek-V4.1 把每辆车压缩成微型胶囊（0.872 GiB），同一座停车场居然一口气停进了 918 辆——单 Token 推理成本彻底击穿地板！',
          visual: '看左侧 3D B200 机柜：475.2 GiB 权重稳居底座，上方悬浮着如银河星海般璀璨的 918 路 1M 用户微晶群！',
          delta: '这就是 2027 年 Token Factory 工业革命的终极答案：算法创新直接把硬件利用率拉升两个数量级！'
        },
        architect: {
          title: '⑥ 8× B200 Extreme Concurrency (918 Concurrent 1M Seqs!)',
          specs: [
            ['FP4+FP8 Total Weights', '475.2 GiB (含 196.6B Engram · 可再卸载 CPU!)'],
            ['1M Context KV / Seq', '0.872 GiB (CSA2 FP4 · 890 B/tok)'],
            ['8× B200 (1,440 GB) 并发', '918 路 1M 同时在线 (DIFF = 0 实证核算)'],
            ['vs Qwen 2.5-72B', '同机柜 1M 并发提升 > 200× · 单位 Token 成本骤降']
          ],
          formula: '8×B200 Free VRAM ≈ 1440 - 475.2 - ~164 (runtime/act) ≈ 800.8 GiB  →  918 concurrent 1M seqs!',
          notes: [
            '若进一步将 196.6B Engram 表卸载至主机内存，8× B200 甚至可再释放近 190+ GiB 显存用于更大 Batch！'
          ]
        }
      }
    ]
  }
];

/* ============================================================================
   2. APPLICATION STATE
   ============================================================================ */

const state = {
  modelId: 'nemotron3',
  stepIdx: 0,
  expMode: 'plain', // 'plain' | 'architect'
  sampleToken: '量子纠缠',
  sampleTokenId: '94108',
  theme: 'dark',
  autoPlay: false,
  autoOrbit: false,
  showLabels: true,
  stepTimer: 0,
  stepDuration: 5.5 // seconds per step during auto-tour
};

/* ============================================================================
   3. THREE.JS CRYSTALLINE 3D ARCHITECTURE ENGINE
   ============================================================================ */

const canvas = document.getElementById('tj-canvas');
const canvasWrap = document.getElementById('tj-canvas-wrap');
const labelsLayer = document.getElementById('tj-labels-layer');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
scene.environmentIntensity = 0.72;
roomEnv.dispose();
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 180);
camera.position.set(-15.2, 4.1, 8.8);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 4.5;
controls.maxDistance = 36;
controls.target.set(-15.0, 1.5, 0);

// Smooth Camera Flight Targets
const camGoalPos = new THREE.Vector3(-15.2, 4.1, 8.8);
const camGoalTarget = new THREE.Vector3(-15.0, 1.5, 0);
let camLerpActive = false;

controls.addEventListener('start', () => {
  camLerpActive = false;
  state.autoOrbit = false;
  updateOrbitBtn();
});

// Lighting Rig (Studio Key + Cool Rim + Dynamic Model Accent Glow)
const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.85);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
keyLight.position.set(12, 24, 16);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -26;
keyLight.shadow.camera.right = 26;
keyLight.shadow.camera.top = 14;
keyLight.shadow.camera.bottom = -14;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.9);
rimLight.position.set(-18, 12, -14);
scene.add(rimLight);

const accentSpot = new THREE.PointLight(0x76b900, 18, 26, 1.6);
accentSpot.position.set(-15, 5.2, 2.5);
scene.add(accentSpot);

// Subtle Crystalline Floor & Architectural Runway
const floorGroup = new THREE.Group();
scene.add(floorGroup);

const floorMat = new THREE.MeshStandardMaterial({
  color: 0x0a1020,
  roughness: 0.32,
  metalness: 0.25
});
const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(86, 46), floorMat);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.position.y = -0.02;
floorMesh.receiveShadow = true;
floorGroup.add(floorMesh);

let gridHelper = new THREE.GridHelper(64, 48, 0x334155, 0x1e293b);
gridHelper.position.y = 0.002;
gridHelper.material.opacity = 0.38;
gridHelper.material.transparent = true;
floorGroup.add(gridHelper);

// Main Optical Runway Spine connecting all 6 chambers
const runwayMat = new THREE.MeshPhysicalMaterial({
  color: 0x1e293b,
  roughness: 0.18,
  metalness: 0.72,
  clearcoat: 1.0,
  clearcoatRoughness: 0.12
});
const runwayMesh = new THREE.Mesh(new THREE.BoxGeometry(36.4, 0.12, 1.25), runwayMat);
runwayMesh.position.set(0.6, 0.06, 0);
runwayMesh.receiveShadow = true;
floorGroup.add(runwayMesh);

const runwayGlowMat = new THREE.MeshStandardMaterial({
  color: 0x76b900,
  emissive: 0x76b900,
  emissiveIntensity: 1.2,
  roughness: 0.2,
  metalness: 0.1
});
const runwayRailL = new THREE.Mesh(new THREE.BoxGeometry(36.0, 0.05, 0.06), runwayGlowMat);
runwayRailL.position.set(0.6, 0.135, 0.52);
floorGroup.add(runwayRailL);
const runwayRailR = runwayRailL.clone();
runwayRailR.position.z = -0.52;
floorGroup.add(runwayRailR);

// Subtle ambient floating data dust particles
const starCount = 260;
const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPos[i * 3] = (Math.random() - 0.5) * 46;
  starPos[i * 3 + 1] = 0.6 + Math.random() * 11;
  starPos[i * 3 + 2] = (Math.random() - 0.5) * 20;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({
  color: 0x94a3b8,
  size: 0.08,
  transparent: true,
  opacity: 0.48
});
const starField = new THREE.Points(starGeo, starMat);
scene.add(starField);

// ============================================================================
// Glowing Token Orb (The Protagonist!)
// ============================================================================
const tokenOrbGroup = new THREE.Group();
scene.add(tokenOrbGroup);

const orbCoreMat = new THREE.MeshStandardMaterial({
  color: 0xfef08a,
  emissive: 0xf59e0b,
  emissiveIntensity: 2.4,
  roughness: 0.12,
  metalness: 0.1
});
const orbCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32), orbCoreMat);
tokenOrbGroup.add(orbCore);

const orbShellMat = new THREE.MeshPhysicalMaterial({
  color: 0xfde047,
  transmission: 0.72,
  opacity: 1,
  transparent: true,
  roughness: 0.08,
  ior: 1.45,
  thickness: 0.5,
  clearcoat: 1.0
});
const orbShell = new THREE.Mesh(new THREE.SphereGeometry(0.47, 32, 32), orbShellMat);
tokenOrbGroup.add(orbShell);

const ringGeo = new THREE.TorusGeometry(0.62, 0.025, 16, 64);
const ringMatA = new THREE.MeshStandardMaterial({
  color: 0xfde047,
  emissive: 0xf59e0b,
  emissiveIntensity: 1.6,
  roughness: 0.2
});
const orbRingA = new THREE.Mesh(ringGeo, ringMatA);
tokenOrbGroup.add(orbRingA);

const orbRingB = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.018, 16, 64), runwayGlowMat);
orbRingB.rotation.x = Math.PI / 2;
tokenOrbGroup.add(orbRingB);

const orbLight = new THREE.PointLight(0xfbbf24, 9, 9, 1.8);
tokenOrbGroup.add(orbLight);

// Token Orb Trail Ghosts
const trailCount = 14;
const trailMeshes = [];
const trailHistory = [];
const trailGeo = new THREE.SphereGeometry(0.14, 12, 12);
for (let i = 0; i < trailCount; i++) {
  const tm = new THREE.Mesh(
    trailGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: (1 - i / trailCount) * 0.45
    })
  );
  scene.add(tm);
  trailMeshes.push(tm);
  trailHistory.push(new THREE.Vector3(-15, 1.5, 0));
}

// Dynamic Architecture Container + Interactive Click Hitboxes + Animation Registry
let archGroup = new THREE.Group();
scene.add(archGroup);
let hitboxes = [];
let labelAnchors = [];
let animHooks = [];

function clearArchGroup() {
  archGroup.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
  scene.remove(archGroup);
  archGroup = new THREE.Group();
  scene.add(archGroup);
  hitboxes = [];
  labelAnchors = [];
  animHooks = [];
}

// Helper Material Factories (Crystalline Glass + Brushed Metal + Emissive)
function makeGlassMat(hex, opacity = 0.32, transmission = 0.52) {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    transparent: true,
    opacity,
    transmission,
    roughness: 0.14,
    metalness: 0.06,
    ior: 1.46,
    thickness: 0.6,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1
  });
}

function makeMetalMat(hex = 0x1e293b, roughness = 0.28, metalness = 0.82) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness,
    metalness
  });
}

function makeGlowMat(hex, intensity = 1.4, opacity = 1.0) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.15,
    transparent: opacity < 1,
    opacity
  });
}

function addChamberPedestal(parent, x, stepIdx, accentHex, width = 4.4, depth = 4.2) {
  const isDark = state.theme === 'dark';
  const baseMat = makeMetalMat(isDark ? 0x141d31 : 0xdbe4f3, 0.32, 0.72);
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.24, depth), baseMat);
  base.position.set(x, 0.12, 0);
  base.receiveShadow = true;
  base.castShadow = true;
  parent.add(base);

  // Glowing bezel rim around pedestal
  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.06, 0.045, depth + 0.06),
    makeGlowMat(accentHex, 0.9, 0.85)
  );
  rim.position.set(x, 0.25, 0);
  parent.add(rim);

  // Invisible raycast hitbox covering this chamber
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.5, 5.5, depth + 0.6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(x, 2.75, 0);
  hit.userData = { stepIdx };
  parent.add(hit);
  hitboxes.push(hit);
}

function addLabelAnchor(stepIdx, title, sub, pos3, isPrimary = true) {
  labelAnchors.push({ stepIdx, title, sub, pos: pos3.clone(), isPrimary });
}

/* ============================================================================
   4. BUILD ALL 6 BESPOKE 3D CHAMBERS FOR THE ACTIVE MODEL
   ============================================================================ */

function buildArchitectureScene(model) {
  clearArchGroup();

  const accentHex = model.colorHex;
  const isDark = state.theme === 'dark';
  const frameHex = isDark ? 0x1e293b : 0xcbd5e1;

  // Update Runway & Lighting Accent
  runwayGlowMat.color.setHex(accentHex);
  runwayGlowMat.emissive.setHex(accentHex);
  accentSpot.color.setHex(accentHex);

  // --------------------------------------------------------------------------
  // CHAMBER 0: Token Entry Gate & Embedding Vector Prism (x = -15.0)
  // --------------------------------------------------------------------------
  {
    const x = STEPS[0].x;
    addChamberPedestal(archGroup, x, 0, accentHex, 3.8, 3.8);

    // Translucent Frosted Glass Portal Arch
    const archMat = makeGlassMat(accentHex, 0.36, 0.58);
    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 0.34), archMat);
    pillarL.position.set(x, 1.85, -1.25);
    archGroup.add(pillarL);
    const pillarR = pillarL.clone();
    pillarR.position.z = 1.25;
    archGroup.add(pillarR);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 2.84), archMat);
    lintel.position.set(x, 3.55, 0);
    archGroup.add(lintel);

    // Rotating Vocabulary Halo Ring
    const vocabRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.045, 16, 64),
      makeGlowMat(accentHex, 1.25)
    );
    vocabRing.position.set(x, 1.85, 0);
    vocabRing.rotation.y = Math.PI / 2;
    archGroup.add(vocabRing);

    // Embedding Dimension Bars proportional to hidden_size (2048..8192)
    const dimNorm = Math.max(0.35, model.viz.hiddenSize / 8192);
    const barCount = 12;
    const bars = [];
    for (let i = 0; i < barCount; i++) {
      const h = (0.55 + Math.sin(i * 0.9 + 0.6) * 0.35 + 0.35) * (1.85 * dimNorm);
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, h, 0.14),
        makeGlowMat(i % 2 === 0 ? accentHex : 0x38bdf8, 1.1, 0.92)
      );
      const angle = (i / barCount) * Math.PI * 2;
      bar.position.set(x + Math.cos(angle) * 0.9, 0.28 + h / 2, Math.sin(angle) * 1.15);
      bar.userData.baseH = h;
      bar.userData.phase = i * 0.55;
      archGroup.add(bar);
      bars.push(bar);
    }

    animHooks.push((t) => {
      vocabRing.rotation.x = t * 0.45;
      bars.forEach((b) => {
        const s = 0.85 + 0.22 * Math.sin(t * 2.4 + b.userData.phase);
        b.scale.y = s;
        b.position.y = 0.28 + (b.userData.baseH * s) / 2;
      });
    });

    addLabelAnchor(0, `① 分词与向量化 · d=${model.viz.hiddenSize}`, model.viz.vocabLabel, new THREE.Vector3(x, 4.1, 0));
  }

  // --------------------------------------------------------------------------
  // CHAMBER 1: Memory Vault Sidecar + 180 GB B200 Reference Pillar (x = -8.8)
  // --------------------------------------------------------------------------
  {
    const x = STEPS[1].x;
    addChamberPedestal(archGroup, x, 1, accentHex, 4.8, 4.4);

    // 180 GB NVIDIA B200 Reference Monolith (Height = 3.6 units = 180 GB!)
    const b200Height = 3.6;
    const b200X = x + 1.25;
    const b200Z = -0.85;
    const b200Glass = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, b200Height, 1.15),
      makeGlassMat(0x22c55e, 0.2, 0.5)
    );
    b200Glass.position.set(b200X, 0.25 + b200Height / 2, b200Z);
    archGroup.add(b200Glass);

    // Wireframe green B200 roof limit line
    const b200Edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.18, b200Height, 1.18)),
      new THREE.LineBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.85 })
    );
    b200Edges.position.copy(b200Glass.position);
    archGroup.add(b200Edges);

    // 180 GB Roof Cap
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 1.24), makeGlowMat(0x22c55e, 1.3));
    cap.position.set(b200X, 0.25 + b200Height, b200Z);
    archGroup.add(cap);

    addLabelAnchor(1, '参考标尺：单卡 B200', '180 GB HBM3e 上限', new THREE.Vector3(b200X, 0.55 + b200Height, b200Z), false);

    // Model's True-Scale 1M Context KV Tank (1 unit = 50 GB -> 180 GB = 3.6u, 320 GiB = 6.4u!)
    const rawH = (model.viz.kv1mGib / 180) * b200Height;
    const kvH = Math.max(0.16, Math.min(6.4, rawH));
    const kvX = x - 0.85;
    const kvZ = -0.6;
    const overflow = model.viz.kv1mGib > 180;
    const kvColor = overflow ? 0xf43f5e : accentHex;

    const kvTank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, kvH, 32),
      makeGlowMat(kvColor, overflow ? 1.5 : 1.1, 0.86)
    );
    kvTank.position.set(kvX, 0.25 + kvH / 2, kvZ);
    kvTank.castShadow = true;
    archGroup.add(kvTank);

    // Outer frosted containment jacket
    const jacketH = Math.max(kvH + 0.25, 1.2);
    const jacket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, jacketH, 32, 1, true),
      makeGlassMat(kvColor, 0.24, 0.55)
    );
    jacket.position.set(kvX, 0.25 + jacketH / 2, kvZ);
    archGroup.add(jacket);

    // Overflow pulsing warning rings for Qwen 2.5-72B (320 GiB > 180 GB!)
    if (overflow) {
      const warnRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.045, 16, 48),
        makeGlowMat(0xf43f5e, 2.2)
      );
      warnRing.rotation.x = Math.PI / 2;
      warnRing.position.set(kvX, 0.25 + b200Height + 0.4, kvZ);
      archGroup.add(warnRing);
      animHooks.push((t) => {
        const s = 1 + 0.14 * Math.sin(t * 5);
        warnRing.scale.set(s, s, 1);
        warnRing.position.y = 0.25 + b200Height + 0.4 + Math.sin(t * 3) * 0.25;
      });
    }

    // Hybrid O(1) SSM Flywheel Discs (Mamba-2 / DeltaNet / KDA) OR Sparse Index Scanner
    if (model.viz.ssmMib > 0) {
      const discGroup = new THREE.Group();
      discGroup.position.set(x - 0.1, 1.05, 1.15);
      const discCount = 7;
      for (let i = 0; i < discCount; i++) {
        const d = new THREE.Mesh(
          new THREE.CylinderGeometry(0.56, 0.56, 0.08, 24),
          makeGlassMat(0x14b8a6, 0.55, 0.4)
        );
        d.position.y = i * 0.2;
        const edge = new THREE.Mesh(
          new THREE.TorusGeometry(0.57, 0.02, 12, 36),
          makeGlowMat(0x2dd4bf, 1.5)
        );
        edge.rotation.x = Math.PI / 2;
        edge.position.y = i * 0.2;
        discGroup.add(d, edge);
      }
      archGroup.add(discGroup);
      animHooks.push((t) => {
        discGroup.rotation.y = t * 1.1;
      });
    } else if (model.viz.memMode === 'csa2_ultra' || model.viz.memMode === 'sparse_mla') {
      // Sparse Indexer Laser Lens
      const lens = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        makeGlowMat(accentHex, 1.7, 0.9)
      );
      lens.position.set(x + 0.1, 1.55, 1.2);
      archGroup.add(lens);
      animHooks.push((t) => {
        lens.rotation.y = t * 1.5;
        lens.position.y = 1.55 + Math.sin(t * 2.5) * 0.12;
      });
    }

    addLabelAnchor(
      1,
      `② 1M 记忆体积：${model.viz.kvLabel}`,
      model.viz.ssmMib > 0 ? `含 O(1) 恒定状态 ${model.viz.ssmMib} MiB` : (overflow ? '⚠️ 塞爆单卡 180 GB B200!' : '极致压缩 Sparse KV'),
      new THREE.Vector3(kvX, Math.min(6.7, 0.75 + kvH), kvZ)
    );
  }

  // --------------------------------------------------------------------------
  // CHAMBER 2: Thinking & Expert Routing Chamber (x = -2.2)
  // --------------------------------------------------------------------------
  {
    const x = STEPS[2].x;
    addChamberPedestal(archGroup, x, 2, accentHex, 5.2, 4.6);

    if (model.viz.routingMode === 'dense') {
      // DENSE MODE: 8 massive pillars ALL blazing 100% hot!
      const densePillars = [];
      for (let i = 0; i < 8; i++) {
        const row = Math.floor(i / 4);
        const col = i % 4;
        const px = x - 1.35 + col * 0.9;
        const pz = row === 0 ? -1.05 : 1.05;
        const p = new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 3.1, 0.56),
          makeGlowMat(0xf59e0b, 1.55, 0.92)
        );
        p.position.set(px, 1.8, pz);
        p.castShadow = true;
        archGroup.add(p);
        densePillars.push(p);
      }
      animHooks.push((t) => {
        densePillars.forEach((p, idx) => {
          p.material.emissiveIntensity = 1.25 + 0.55 * Math.sin(t * 4 + idx * 0.6);
        });
      });
      addLabelAnchor(2, '③ 100% 稠密全算 (Dense)', '72.7B 参数每词全部通电!', new THREE.Vector3(x, 3.9, 0));
    } else {
      // MoE OR LATENT-MoE MODE
      const isLatent = model.viz.routingMode === 'latent_moe';

      // Central Router Prism OR Sculptural Latent Hourglass Funnel
      if (isLatent) {
        const funnelMat = makeGlassMat(accentHex, 0.42, 0.55);
        const coneIn = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.85, 1.0, 28), funnelMat);
        coneIn.rotation.z = Math.PI / 2;
        coneIn.position.set(x - 1.45, 1.65, 0);
        archGroup.add(coneIn);

        const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.72, 24), makeGlowMat(accentHex, 2.0));
        waist.rotation.z = Math.PI / 2;
        waist.position.set(x - 0.62, 1.65, 0);
        archGroup.add(waist);

        const coneOut = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.32, 0.9, 28), funnelMat);
        coneOut.rotation.z = Math.PI / 2;
        coneOut.position.set(x + 1.85, 1.65, 0);
        archGroup.add(coneOut);
      } else {
        const routerCore = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.55, 1),
          makeGlowMat(accentHex, 1.75)
        );
        routerCore.position.set(x - 1.1, 1.65, 0);
        archGroup.add(routerCore);
        animHooks.push((t) => {
          routerCore.rotation.y = t * 1.4;
        });
      }

      // Curved Amphitheater of 36 Crystalline Expert Pods (only top-K active light up!)
      const podCount = 36;
      const activeVisualCount = Math.min(10, Math.max(4, Math.round(model.viz.expertsActive / 2.2)));
      const pods = [];
      const beams = [];
      const routerOrigin = new THREE.Vector3(isLatent ? x - 0.45 : x - 1.0, 1.65, 0);

      for (let i = 0; i < podCount; i++) {
        const ring = Math.floor(i / 12); // 3 tiers
        const idxInRing = i % 12;
        const angle = -Math.PI * 0.44 + (idxInRing / 11) * Math.PI * 0.88;
        const radius = 1.75 + ring * 0.38;
        const py = 0.72 + ring * 0.92;
        const px = x - 0.35 + Math.cos(angle) * radius;
        const pz = Math.sin(angle) * radius * 0.95;

        const pod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.56, 6),
          makeGlassMat(frameHex, 0.35, 0.45)
        );
        pod.position.set(px, py, pz);
        pod.userData = { isActive: false, origPos: new THREE.Vector3(px, py, pz) };
        archGroup.add(pod);
        pods.push(pod);
      }

      // Always-on Shared Expert Golden Pillar
      const sharedPillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 2.3, 8),
        makeGlowMat(0xfbbf24, 1.35, 0.92)
      );
      sharedPillar.position.set(x - 1.55, 1.4, -1.55);
      archGroup.add(sharedPillar);

      // Laser beams from Router/Waist to active pods
      for (let b = 0; b < activeVisualCount; b++) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints([routerOrigin, routerOrigin.clone()]);
        const lineMat = new THREE.LineBasicMaterial({ color: accentHex, transparent: true, opacity: 0.95 });
        const line = new THREE.Line(lineGeo, lineMat);
        archGroup.add(line);
        beams.push(line);
      }

      // Dynamic Re-Routing Animation every 1.8s
      let lastBucket = -1;
      animHooks.push((t) => {
        const bucket = Math.floor(t / 1.8);
        if (bucket !== lastBucket) {
          lastBucket = bucket;
          // Pick deterministic rotating active set
          const activeSet = new Set();
          for (let k = 0; k < activeVisualCount; k++) {
            activeSet.add((bucket * 7 + k * 5) % podCount);
          }
          let bIdx = 0;
          pods.forEach((pod, idx) => {
            const on = activeSet.has(idx);
            if (on) {
              pod.material.color.setHex(accentHex);
              pod.material.emissive = new THREE.Color(accentHex);
              pod.material.emissiveIntensity = 2.0;
              pod.material.opacity = 0.96;
              if (bIdx < beams.length) {
                const posArr = beams[bIdx].geometry.attributes.position.array;
                posArr[0] = routerOrigin.x;
                posArr[1] = routerOrigin.y;
                posArr[2] = routerOrigin.z;
                posArr[3] = pod.position.x;
                posArr[4] = pod.position.y;
                posArr[5] = pod.position.z;
                beams[bIdx].geometry.attributes.position.needsUpdate = true;
                bIdx++;
              }
            } else {
              pod.material.color.setHex(frameHex);
              pod.material.emissive = new THREE.Color(0x000000);
              pod.material.emissiveIntensity = 0;
              pod.material.opacity = 0.3;
            }
          });
        }
      });

      addLabelAnchor(
        2,
        isLatent ? `③ 窄腰 LatentMoE (${model.viz.latentRatio})` : `③ 稀疏 MoE (${model.viz.expertsTotal} 选 ${model.viz.expertsActive})`,
        `${model.viz.expertsTotal} 专家仅唤醒 Top-${model.viz.expertsActive} + 共享专家`,
        new THREE.Vector3(x, 3.65, 0)
      );
    }
  }

  // --------------------------------------------------------------------------
  // CHAMBER 3: Signature Innovation Pavilion (x = +4.5) — Bespoke per Model!
  // --------------------------------------------------------------------------
  {
    const x = STEPS[3].x;
    addChamberPedestal(archGroup, x, 3, accentHex, 5.2, 4.6);
    const mode = model.viz.specialMode;

    if (mode === 'classic_stack') {
      // Qwen 2.5-72B: Straight 80-layer classic vertical slab tower
      for (let i = 0; i < 12; i++) {
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(1.9, 0.16, 1.9),
          makeGlassMat(accentHex, 0.45, 0.45)
        );
        slab.position.set(x, 0.52 + i * 0.27, 0);
        archGroup.add(slab);
      }
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.4, 16), makeGlowMat(0xf59e0b, 1.5));
      pipe.position.set(x + 1.25, 2.0, 0);
      archGroup.add(pipe);
      addLabelAnchor(3, '④ 经典 80L 直筒残差堆叠', '单通道直行 · 参照基准', new THREE.Vector3(x, 4.2, 0));
    } else if (mode === 'loop_core') {
      // GLM-5.4: 28L Loop Core + Glowing Vertical Orbital Return Ring + Damping Gate!
      const coreBlock = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 2.1, 1.6),
        makeGlassMat(accentHex, 0.42, 0.55)
      );
      coreBlock.position.set(x, 1.75, 0);
      archGroup.add(coreBlock);

      const coreEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.84, 2.14, 1.64)),
        new THREE.LineBasicMaterial({ color: 0xa5b4fc })
      );
      coreEdges.position.copy(coreBlock.position);
      archGroup.add(coreEdges);

      // Glowing Loop Return Track (Elliptical Torus)
      const loopTrack = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.065, 16, 72),
        makeGlowMat(0x818cf8, 1.7)
      );
      loopTrack.position.set(x, 1.95, 0);
      loopTrack.scale.set(1.18, 0.88, 1);
      archGroup.add(loopTrack);

      // Damping Gate Valve (β₁, β₂)
      const gate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.9, 16),
        makeGlowMat(0x38bdf8, 1.8)
      );
      gate.rotation.z = Math.PI / 2;
      gate.position.set(x + 1.95, 1.95, 0);
      archGroup.add(gate);

      // Two Orbiting Pass-1 / Pass-2 Energy Pulses
      const pulse1 = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 16), makeGlowMat(0xfde047, 2.4));
      const pulse2 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 16), makeGlowMat(0x38bdf8, 2.4));
      archGroup.add(pulse1, pulse2);

      animHooks.push((t) => {
        const a1 = t * 1.9;
        const a2 = a1 + Math.PI;
        pulse1.position.set(x + Math.cos(a1) * 1.75 * 1.18, 1.95 + Math.sin(a1) * 1.75 * 0.88, 0);
        pulse2.position.set(x + Math.cos(a2) * 1.75 * 1.18, 1.95 + Math.sin(a2) * 1.75 * 0.88, 0);
      });

      addLabelAnchor(3, '④ 28L Loop Core × 2 循环复算', '阻尼门 (β₁, β₂) · 79L → 106 步', new THREE.Vector3(x, 4.05, 0));
    } else if (mode === 'nemotron_nope') {
      // Nemotron 3 Ultra: Tri-Ribbon MEMEMEM*E Crystal Wave + Clean NoPE Horizon Beam
      const pattern = ['M', 'E', 'M', 'E', 'M', 'E', '*', 'E', 'M', 'E', 'M', 'E', '*'];
      const colorMap = { M: 0x14b8a6, E: 0x76b900, '*': 0x3b82f6 };
      const slabs = [];
      pattern.forEach((ch, idx) => {
        const sx = x - 2.0 + idx * 0.33;
        const h = ch === '*' ? 2.85 : ch === 'E' ? 2.15 : 1.75;
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, h, ch === '*' ? 1.8 : 1.3),
          makeGlowMat(colorMap[ch], ch === '*' ? 1.65 : 1.0, 0.88)
        );
        slab.position.set(sx, 0.3 + h / 2, 0);
        slab.userData.baseY = 0.3 + h / 2;
        archGroup.add(slab);
        slabs.push(slab);
      });

      // Clean Straight NoPE Horizon Beam
      const nopeBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 4.6, 16),
        makeGlowMat(0xa3e635, 2.0)
      );
      nopeBeam.rotation.z = Math.PI / 2;
      nopeBeam.position.set(x, 3.25, 0);
      archGroup.add(nopeBeam);

      animHooks.push((t) => {
        slabs.forEach((s, i) => {
          s.position.y = s.userData.baseY + Math.sin(t * 2.5 - i * 0.45) * 0.12;
        });
      });

      addLabelAnchor(3, '④ 三色混合 + 全局 NoPE', '48 Mamba + 48 MoE + 12 NoPE 直达 1M', new THREE.Vector3(x, 3.95, 0));
    } else if (mode === 'ple_hc4') {
      // Qwen 4: Golden External 20.48B Layer-2 N-gram PLE Library Slab + 4 Parallel HC4 Rails!
      const pleMonolith = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 3.05, 1.05),
        makeGlowMat(0xf59e0b, 1.25, 0.9)
      );
      pleMonolith.position.set(x - 1.2, 1.8, -1.2);
      archGroup.add(pleMonolith);

      const pleJacket = new THREE.Mesh(
        new THREE.BoxGeometry(1.56, 3.2, 1.22),
        makeGlassMat(0xfbbf24, 0.25, 0.5)
      );
      pleJacket.position.copy(pleMonolith.position);
      archGroup.add(pleJacket);

      // O(1) Golden Lookup Light Bridge into Layer 2
      const bridge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.75, 16),
        makeGlowMat(0xfde047, 2.2)
      );
      bridge.rotation.x = Math.PI / 2;
      bridge.position.set(x - 1.2, 1.65, -0.15);
      archGroup.add(bridge);

      // 4 Parallel Glowing Hyper-Connections (HC4) Rails!
      const hcBeads = [];
      for (let r = 0; r < 4; r++) {
        const zOff = 0.25 + r * 0.44;
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 4.3, 12),
          makeGlowMat(0xc084fc, 1.5)
        );
        rail.rotation.z = Math.PI / 2;
        rail.position.set(x, 1.25 + r * 0.42, zOff);
        archGroup.add(rail);

        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), makeGlowMat(0xf0abfc, 2.3));
        bead.position.set(x, 1.25 + r * 0.42, zOff);
        bead.userData = { y: 1.25 + r * 0.42, z: zOff, phase: r * 1.1 };
        archGroup.add(bead);
        hcBeads.push(bead);
      }

      animHooks.push((t) => {
        hcBeads.forEach((b) => {
          const u = ((t * 0.55 + b.userData.phase) % 1) * 4.2 - 2.1;
          b.position.x = x + u;
        });
      });

      addLabelAnchor(3, '④ L2 20.48B 短语词典 + 4流 HC4', 'O(1) 零算力查表 + 4 车道超连接', new THREE.Vector3(x, 3.85, 0));
    } else if (mode === 'block_attnres') {
      // Kimi-K3.1-Pro: 8 Sealed Layer Blocks (block_size=12) + Overhead Softmax Jump Arcs!
      const blockCount = 8;
      const blockPositions = [];
      for (let b = 0; b < blockCount; b++) {
        const bx = x - 2.1 + b * 0.6;
        const blk = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 1.45, 1.5),
          makeGlassMat(0x14b8a6, 0.46, 0.45)
        );
        blk.position.set(bx, 1.0, 0);
        archGroup.add(blk);
        blockPositions.push(new THREE.Vector3(bx, 1.75, 0));
      }

      // Luminous Overhead Parabolic Jump Arcs + Traveling Beads
      const arcPairs = [[0, 3], [0, 6], [1, 5], [2, 7], [3, 7], [4, 7]];
      const jumpers = [];
      arcPairs.forEach(([fromIdx, toIdx], idx) => {
        const p0 = blockPositions[fromIdx];
        const p2 = blockPositions[toIdx];
        const mid = new THREE.Vector3(
          (p0.x + p2.x) / 2,
          2.55 + (toIdx - fromIdx) * 0.28,
          (idx % 2 === 0 ? 1 : -1) * 0.35
        );
        const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 28, 0.032, 8, false),
          makeGlowMat(idx % 2 === 0 ? 0x2dd4bf : 0x38bdf8, 1.65)
        );
        archGroup.add(tube);

        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), makeGlowMat(0xfef08a, 2.4));
        archGroup.add(dot);
        jumpers.push({ curve, dot, offset: idx * 0.19 });
      });

      animHooks.push((t) => {
        jumpers.forEach(({ curve, dot, offset }) => {
          const u = (t * 0.42 + offset) % 1;
          curve.getPoint(u, dot.position);
        });
      });

      addLabelAnchor(3, '④ Block AttnRes (12 层/块)', '187 组跨层 Softmax 空中跳连', new THREE.Vector3(x, 4.15, 0));
    } else if (mode === 'ced_engram_mhc') {
      // DeepSeek-V4.1-Flash: Twin CED Towers (20L Encoder -> L20 Bridge -> 20L Decoder) + 196.6B Engram + 4 mHC Rails!
      const encTower = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 2.6, 1.45),
        makeGlassMat(0x38bdf8, 0.46, 0.5)
      );
      encTower.position.set(x - 1.25, 1.58, 0.45);
      archGroup.add(encTower);

      const decTower = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 2.6, 1.45),
        makeGlassMat(0x3b82f6, 0.5, 0.48)
      );
      decTower.position.set(x + 1.25, 1.58, 0.45);
      archGroup.add(decTower);

      // L20 Shared KV Bridge connecting Encoder -> Decoder
      const l20Bridge = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.24, 0.65),
        makeGlowMat(0x60a5fa, 1.8)
      );
      l20Bridge.position.set(x, 2.25, 0.45);
      archGroup.add(l20Bridge);

      // Colossal Translucent 196.6B Engram CPU-Offloadable Vault behind the towers
      const engram = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 2.4, 0.85),
        makeGlowMat(0x6366f1, 0.95, 0.72)
      );
      engram.position.set(x, 1.48, -1.35);
      archGroup.add(engram);

      // 4 Sinkhorn mHC Rails running across the front
      const mhcPulses = [];
      for (let r = 0; r < 4; r++) {
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, 4.4, 10),
          makeGlowMat(0x93c5fd, 1.6)
        );
        rail.rotation.z = Math.PI / 2;
        rail.position.set(x, 0.75 + r * 0.34, 1.52);
        archGroup.add(rail);
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), makeGlowMat(0xfef08a, 2.3));
        bead.userData = { y: 0.75 + r * 0.34, phase: r * 0.25 };
        archGroup.add(bead);
        mhcPulses.push(bead);
      }

      animHooks.push((t) => {
        mhcPulses.forEach((b) => {
          const u = ((t * 0.6 + b.userData.phase) % 1) * 4.2 - 2.1;
          b.position.set(x + u, b.userData.y, 1.52);
        });
      });

      addLabelAnchor(3, '④ CED 双子塔 + 196.6B Engram + mHC×4', '20L读题(7.9B) → L20天桥 → 20L答题(15.5B)', new THREE.Vector3(x, 3.85, 0));
    }
  }

  // --------------------------------------------------------------------------
  // CHAMBER 4: Multi-Token Prediction (MTP) Output Accelerator (x = +10.5)
  // --------------------------------------------------------------------------
  {
    const x = STEPS[4].x;
    addChamberPedestal(archGroup, x, 4, accentHex, 4.0, 3.8);

    const draftN = model.viz.mtpDraftCount;

    // Main LM Head Crystal Barrel
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.68, 1.55, 24),
      makeGlassMat(accentHex, 0.45, 0.55)
    );
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(x - 0.65, 1.65, 0);
    archGroup.add(barrel);

    // Sidecar MTP Accelerator Ring (if draftN > 1)
    if (draftN > 1) {
      const mtpRings = draftN >= 5 ? 3 : 1;
      for (let r = 0; r < mtpRings; r++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.72 + r * 0.14, 0.045, 14, 48),
          makeGlowMat(r === 0 ? accentHex : 0x38bdf8, 1.7)
        );
        ring.rotation.y = Math.PI / 2;
        ring.position.set(x + 0.1 + r * 0.35, 1.65, 0);
        archGroup.add(ring);
      }
    }

    // Animated Burst of Emitted Token Orbs (1, 2, or 5!)
    const draftOrbs = [];
    for (let i = 0; i < draftN; i++) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(i === 0 ? 0.22 : 0.16, 18, 18),
        makeGlowMat(i === 0 ? 0xfde047 : accentHex, 2.0)
      );
      archGroup.add(orb);
      draftOrbs.push(orb);
    }

    animHooks.push((t) => {
      const cycle = (t * 0.72) % 1;
      draftOrbs.forEach((orb, idx) => {
        const offset = idx * 0.36;
        const px = x + 0.15 + cycle * 1.55 + offset * 0.55;
        const py = 1.65 + Math.sin(t * 4 + idx * 0.9) * 0.12 + (idx - (draftN - 1) / 2) * 0.22;
        const pz = Math.cos(idx * 1.2) * (draftN > 2 ? 0.28 : 0);
        orb.position.set(px, py, pz);
      });
    });

    const mtpLabel = draftN >= 5 ? '⑤ 3L DSpark · 一次吐 5 词!' : draftN >= 2 ? '⑤ 原生 1L MTP · 双词快吐' : '⑤ 单词自回归 (1 tok/步)';
    addLabelAnchor(4, mtpLabel, model.compare.mtpSpeed.text, new THREE.Vector3(x, 3.35, 0));
  }

  // --------------------------------------------------------------------------
  // CHAMBER 5: Real Hardware Cluster Bay (8× B200 / 16× B200) (x = +16.2)
  // --------------------------------------------------------------------------
  {
    const x = STEPS[5].x;
    const nodes = model.viz.gpuNodes;
    addChamberPedestal(archGroup, x, 5, accentHex, nodes > 1 ? 5.2 : 4.6, 4.4);

    // Build 1 or 2 Sleek Anodized NVIDIA DGX B200 Chassis (8 GPUs each)
    const chassisCount = nodes;
    for (let n = 0; n < chassisCount; n++) {
      const cz = chassisCount === 1 ? 0 : (n === 0 ? -0.95 : 0.95);
      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.72, 1.48),
        makeMetalMat(isDark ? 0x111827 : 0x334155, 0.25, 0.85)
      );
      chassis.position.set(x, 0.62, cz);
      chassis.castShadow = true;
      archGroup.add(chassis);

      // NVIDIA Green Front Trim Strip
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(3.62, 0.06, 0.06),
        makeGlowMat(0x76b900, 1.6)
      );
      trim.position.set(x, 0.88, cz + 0.74);
      archGroup.add(trim);

      // 8 HBM3e GPU Bars showing Weight Fill Ratio!
      for (let g = 0; g < 8; g++) {
        const gx = x - 1.4 + g * 0.4;
        const maxH = 1.15;
        const fillH = Math.max(0.16, maxH * model.viz.gpuFillRatio);
        const hbmGlass = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, maxH, 0.85),
          makeGlassMat(0x64748b, 0.2, 0.45)
        );
        hbmGlass.position.set(gx, 0.98 + maxH / 2, cz);
        archGroup.add(hbmGlass);

        const hbmFill = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, fillH, 0.76),
          makeGlowMat(model.viz.gpuFillRatio > 0.85 ? 0xf43f5e : accentHex, 1.35, 0.92)
        );
        hbmFill.position.set(gx, 0.98 + fillH / 2, cz);
        archGroup.add(hbmFill);
      }
    }

    // Hovering Constellation of Concurrent 1M-Context User Cubes above the Cluster!
    const visualUsers = Math.min(48, Math.max(2, Math.round(Math.log2(model.viz.concurrent1mNum + 1) * 5)));
    const userGroup = new THREE.Group();
    userGroup.position.set(x, 2.75, 0);
    const cubeSize = visualUsers > 30 ? 0.14 : visualUsers > 12 ? 0.19 : 0.34;
    const cols = visualUsers > 30 ? 8 : visualUsers > 12 ? 6 : 2;
    for (let u = 0; u < visualUsers; u++) {
      const c = u % cols;
      const r = Math.floor(u / cols) % 3;
      const layer = Math.floor(u / (cols * 3));
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(cubeSize, cubeSize, cubeSize),
        makeGlowMat(model.id === 'qwen25' ? 0xf43f5e : 0x38bdf8, 1.5, 0.9)
      );
      cube.position.set(
        (c - (cols - 1) / 2) * (cubeSize * 1.65),
        layer * (cubeSize * 1.7),
        (r - 1) * (cubeSize * 1.75)
      );
      userGroup.add(cube);
    }
    archGroup.add(userGroup);

    animHooks.push((t) => {
      userGroup.position.y = 2.75 + Math.sin(t * 1.8) * 0.12;
      userGroup.rotation.y = Math.sin(t * 0.5) * 0.15;
    });

    addLabelAnchor(
      5,
      `⑥ ${nodes > 1 ? '16× B200 / 8× B300 集群' : '8× NVIDIA B200 (1,440 GB)'}`,
      model.viz.concurrent1mLabel,
      new THREE.Vector3(x, 4.15, 0)
    );
  }

  rebuildLabelDOM();
}

/* ============================================================================
   5. FLOATING 3D CALLOUT LABELS PROJECTION
   ============================================================================ */

let labelElements = [];
let tokenLabelEl = null;

function rebuildLabelDOM() {
  labelsLayer.innerHTML = '';
  labelElements = [];

  labelAnchors.forEach((anchor) => {
    const el = document.createElement('div');
    el.className = 'tj-3d-label';
    el.innerHTML = `${anchor.title}<span class="lbl-sub">${anchor.sub}</span>`;
    labelsLayer.appendChild(el);
    labelElements.push({ el, anchor });
  });

  tokenLabelEl = document.createElement('div');
  tokenLabelEl.className = 'tj-3d-label is-token';
  tokenLabelEl.textContent = `"${state.sampleToken}" #${state.sampleTokenId}`;
  labelsLayer.appendChild(tokenLabelEl);
}

const tmpVec = new THREE.Vector3();

function updateProjectedLabels() {
  if (!state.showLabels) {
    labelsLayer.style.display = 'none';
    return;
  }
  labelsLayer.style.display = 'block';

  const w = canvasWrap.clientWidth;
  const h = canvasWrap.clientHeight;

  labelElements.forEach(({ el, anchor }) => {
    tmpVec.copy(anchor.pos).project(camera);
    const visible = tmpVec.z < 1 && tmpVec.x > -1.08 && tmpVec.x < 1.08 && tmpVec.y > -1.08 && tmpVec.y < 1.08;
    if (!visible) {
      el.style.opacity = '0';
      return;
    }
    const sx = (tmpVec.x * 0.5 + 0.5) * w;
    const sy = (-tmpVec.y * 0.5 + 0.5) * h;
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
    const isActive = anchor.stepIdx === state.stepIdx;
    el.classList.toggle('is-active', isActive);
    el.style.opacity = isActive ? '1' : '0.68';
  });

  if (tokenLabelEl) {
    tmpVec.copy(tokenOrbGroup.position).add(new THREE.Vector3(0, 0.85, 0)).project(camera);
    const visible = tmpVec.z < 1;
    if (visible) {
      tokenLabelEl.style.opacity = '1';
      tokenLabelEl.style.left = `${(tmpVec.x * 0.5 + 0.5) * w}px`;
      tokenLabelEl.style.top = `${(-tmpVec.y * 0.5 + 0.5) * h}px`;
    } else {
      tokenLabelEl.style.opacity = '0';
    }
  }
}

/* ============================================================================
   6. INTERACTION & RAYCASTING (CLICK ANY 3D CHAMBER TO JUMP TO THAT STEP)
   ============================================================================ */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownXY = { x: 0, y: 0 };

canvas.addEventListener('pointerdown', (e) => {
  pointerDownXY = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointerup', (e) => {
  const dx = e.clientX - pointerDownXY.x;
  const dy = e.clientY - pointerDownXY.y;
  if (Math.hypot(dx, dy) > 6) return; // Ignore orbit drags

  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(hitboxes, false);
  if (hits.length > 0) {
    const clickedStep = hits[0].object.userData.stepIdx;
    if (typeof clickedStep === 'number') {
      setStep(clickedStep, true);
    }
  }
});

/* ============================================================================
   7. UI RENDERING (TABS, TIMELINE, DUAL-MODE EXPLAINER, CONTEXTUAL BARS)
   ============================================================================ */

function getCurrentModel() {
  return MODELS.find((m) => m.id === state.modelId) || MODELS[0];
}

function applyAccentCSS(model) {
  const r = document.documentElement.style;
  r.setProperty('--accent', model.color);
  r.setProperty('--accent-soft', `${model.color}24`);
  r.setProperty('--accent-border', `${model.color}66`);
  r.setProperty('--accent-glow', `${model.color}55`);
}

function renderModelTabs() {
  const container = document.getElementById('tj-model-tabs');
  container.innerHTML = MODELS.map((m) => `
    <button type="button"
      class="tj-model-tab${m.id === state.modelId ? ' active' : ''}"
      data-model-id="${m.id}"
      style="--tab-color:${m.color}"
      role="tab"
      aria-selected="${m.id === state.modelId}">
      <div class="tj-tab-head">
        <span class="tj-tab-name">${m.shortName}</span>
        <span class="tj-tab-pill">${m.badge}</span>
      </div>
      <div class="tj-tab-sub">${m.tabSub}</div>
    </button>
  `).join('');

  container.querySelectorAll('.tj-model-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      setModel(btn.dataset.modelId);
    });
  });
}

function renderTimeline() {
  const nodesWrap = document.getElementById('tj-step-nodes');
  nodesWrap.innerHTML = STEPS.map((s) => {
    const cls = s.id === state.stepIdx ? 'active' : s.id < state.stepIdx ? 'passed' : '';
    return `
      <button type="button" class="tj-step-btn ${cls}" data-step="${s.id}" role="tab" aria-selected="${s.id === state.stepIdx}">
        <span class="tj-step-dot">${s.id + 1}</span>
        <span class="tj-step-lbl">${s.num} ${s.short}</span>
      </button>
    `;
  }).join('');

  const fill = document.getElementById('tj-timeline-fill');
  fill.style.width = `${(state.stepIdx / (STEPS.length - 1)) * 100}%`;

  nodesWrap.querySelectorAll('.tj-step-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setStep(Number(btn.dataset.step), true);
    });
  });
}

function renderInspector() {
  const m = getCurrentModel();
  const s = STEPS[state.stepIdx];
  const stepData = m.steps[state.stepIdx];

  // Update Cinema Caption & Live Badge
  document.getElementById('tj-live-step-badge').textContent = `步骤 ${state.stepIdx + 1}/6 · ${s.short}`;
  document.getElementById('tj-caption-tag').textContent = `${m.name} · ${s.en}`;
  document.getElementById('tj-caption-text').textContent = stepData.caption;

  // 1. Model Summary Card
  document.getElementById('tj-model-summary').innerHTML = `
    <div class="tj-summary-top">
      <div>
        <span class="tj-org-tag">${m.org}</span>
        <h2 class="tj-model-title">${m.name}</h2>
        <p class="tj-model-tagline">${m.tagline}</p>
      </div>
      <span class="tj-diff-badge">✓ DIFF = 0</span>
    </div>
    <div class="tj-kpi-grid">
      ${m.kpis.map((k) => `
        <div class="tj-kpi-box">
          <div class="tj-kpi-val${k.hi ? ' hi' : ''}">${k.val}</div>
          <div class="tj-kpi-lbl">${k.lbl}</div>
        </div>
      `).join('')}
    </div>
  `;

  // 2. Step Explanation Card (Dual-Mode: 🌱 小白大白话 vs 🔬 架构师硬核)
  const stepCard = document.getElementById('tj-step-card');
  if (state.expMode === 'plain') {
    const p = stepData.plain;
    stepCard.innerHTML = `
      <div class="tj-step-header">
        <span class="tj-step-kicker">${s.en}</span>
        <span class="tj-mode-chip plain">🌱 小白大白话</span>
      </div>
      <h3 class="tj-step-title">${p.title}</h3>
      <div class="tj-hook-box">⚡ <strong>一句话秒懂：</strong>${p.hook}</div>
      <div class="tj-analogy-box">
        <div class="tj-subhead">💡 生活中的类比</div>
        <p class="tj-analogy-text">${p.analogy}</p>
      </div>
      <div class="tj-visual-cue">👀 <strong>看左侧 3D 画面：</strong>${p.visual}</div>
      <div class="tj-delta-box">🚀 <strong>为什么厉害：</strong>${p.delta}</div>
    `;
  } else {
    const a = stepData.architect;
    stepCard.innerHTML = `
      <div class="tj-step-header">
        <span class="tj-step-kicker">${s.en}</span>
        <span class="tj-mode-chip architect">🔬 架构师硬核</span>
      </div>
      <h3 class="tj-step-title">${a.title}</h3>
      <div class="tj-spec-list">
        ${a.specs.map(([k, v]) => `
          <div class="tj-spec-row">
            <span class="tj-spec-k">${k}</span>
            <span class="tj-spec-v">${v}</span>
          </div>
        `).join('')}
      </div>
      <div class="tj-formula-box">${a.formula}</div>
      <ul class="tj-arch-notes">
        ${a.notes.map((n) => `<li>${n}</li>`).join('')}
      </ul>
    `;
  }

  // 3. Contextual 6-Model Live Visual Comparison Bars (changes metric with current step!)
  const cmpConfigs = [
    { key: 'hiddenDim', title: '📊 6 大架构主干隐藏维度对比', sub: '点击任意模型秒切 3D', log: false },
    { key: 'kv1m', title: '📊 100 万字 (1M) 记忆显存对比 (越小越神!)', sub: '对数比例 · 点击秒切', log: true },
    { key: 'activePct', title: '📊 单步激活参数占比 (越低越省算力!)', sub: 'Active % · 点击秒切', log: false },
    { key: 'depthEff', title: '📊 有效逻辑深度 / 架构创新对比', sub: 'Steps / Layers', log: false },
    { key: 'mtpSpeed', title: '📊 单步并发吐字 / MTP 加速能力', sub: 'Tokens / Step', log: false },
    { key: 'cluster1m', title: '📊 旗舰集群 1M 上下文同时在线人数', sub: '并发路数 · 对数比例', log: true }
  ];
  const cfg = cmpConfigs[state.stepIdx];
  const vals = MODELS.map((mod) => mod.compare[cfg.key].val);
  const maxVal = Math.max(...vals);

  document.getElementById('tj-compare-card').innerHTML = `
    <div class="tj-cmp-head">
      <h4 class="tj-cmp-title">${cfg.title}</h4>
      <span class="tj-cmp-sub">${cfg.sub}</span>
    </div>
    <div class="tj-bar-list">
      ${MODELS.map((mod) => {
        const entry = mod.compare[cfg.key];
        const pct = cfg.log
          ? Math.max(6, (Math.log10(entry.val + 1) / Math.log10(maxVal + 1)) * 100)
          : Math.max(5, (entry.val / maxVal) * 100);
        return `
          <button type="button" class="tj-bar-item${mod.id === state.modelId ? ' active' : ''}" data-cmp-id="${mod.id}" style="--bar-color:${mod.color}">
            <div class="tj-bar-top">
              <span class="tj-bar-name"><span class="tj-bar-dot"></span>${mod.shortName}</span>
              <span class="tj-bar-val">${entry.text}</span>
            </div>
            <div class="tj-bar-track">
              <div class="tj-bar-fill" style="width:${pct.toFixed(1)}%"></div>
            </div>
          </button>
        `;
      }).join('')}
    </div>
  `;

  document.querySelectorAll('.tj-bar-item').forEach((btn) => {
    btn.addEventListener('click', () => setModel(btn.dataset.cmpId));
  });

  // 4. Deep-Dive Lab CTA Card
  document.getElementById('tj-cta-card').innerHTML = `
    <a class="tj-cta-btn" href="${m.deepLink}">
      <span>🔬 ${m.deepLinkLabel}</span>
      <span>→</span>
    </a>
    <div class="tj-cta-meta">
      <span>HF 官方权重 0 误差核验</span>
      <a href="${m.hfUrl}" target="_blank" rel="noopener">查看 HuggingFace 权重页 ↗</a>
    </div>
  `;
}

/* ============================================================================
   8. STATE CONTROLLERS & CAMERA FLIGHT
   ============================================================================ */

function flyCameraToStep(stepIdx) {
  const s = STEPS[stepIdx];
  camGoalPos.set(s.cam[0], s.cam[1], s.cam[2]);
  camGoalTarget.set(s.target[0], s.target[1], s.target[2]);
  camLerpActive = true;
}

function setModel(modelId) {
  if (!MODELS.some((m) => m.id === modelId)) return;
  state.modelId = modelId;
  const m = getCurrentModel();
  applyAccentCSS(m);
  buildArchitectureScene(m);
  renderModelTabs();
  renderInspector();
  flyCameraToStep(state.stepIdx);
}

function setStep(stepIdx, stopAutoIfManual = false) {
  const clamped = ((stepIdx % STEPS.length) + STEPS.length) % STEPS.length;
  state.stepIdx = clamped;
  state.stepTimer = 0;
  if (stopAutoIfManual && state.autoPlay) {
    toggleAutoPlay(false);
  }
  renderTimeline();
  renderInspector();
  flyCameraToStep(clamped);
}

function toggleAutoPlay(forceVal) {
  state.autoPlay = typeof forceVal === 'boolean' ? forceVal : !state.autoPlay;
  state.stepTimer = 0;
  const icon = document.getElementById('tj-play-icon');
  const text = document.getElementById('tj-play-text');
  icon.textContent = state.autoPlay ? '⏸' : '▶';
  text.textContent = state.autoPlay ? '暂停自动演示' : '自动演示 Token 旅程';
  if (state.autoPlay) {
    flyCameraToStep(state.stepIdx);
  }
}

function updateOrbitBtn() {
  const btn = document.getElementById('tj-orbit-toggle');
  if (btn) btn.classList.toggle('active', state.autoOrbit);
}

function applyTheme(theme) {
  state.theme = theme;
  document.body.dataset.theme = theme;
  const isDark = theme === 'dark';
  localStorage.setItem('atlas_theme', theme);
  localStorage.setItem('tf_theme', theme);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#070b14' : '#eef3fb');

  document.getElementById('tj-theme-icon').textContent = isDark ? '☀️' : '🌙';
  document.getElementById('tj-theme-label').textContent = isDark ? '浅色' : '深色';

  // Update Three.js Scene Backdrop & Lighting for Light / Dark Cinema
  scene.background = new THREE.Color(isDark ? 0x070b14 : 0xeef3fb);
  scene.fog = new THREE.FogExp2(isDark ? 0x070b14 : 0xeef3fb, 0.014);
  floorMat.color.setHex(isDark ? 0x0a1020 : 0xe2eaf6);
  runwayMat.color.setHex(isDark ? 0x1e293b : 0xcbd5e1);
  hemiLight.intensity = isDark ? 0.85 : 1.35;
  keyLight.intensity = isDark ? 1.85 : 1.45;
  starMat.color.setHex(isDark ? 0x94a3b8 : 0x64748b);
  starMat.opacity = isDark ? 0.45 : 0.25;

  // Rebuild grid colors cleanly
  floorGroup.remove(gridHelper);
  gridHelper.geometry.dispose();
  gridHelper.material.dispose();
  gridHelper = new THREE.GridHelper(64, 48, isDark ? 0x334155 : 0x94a3b8, isDark ? 0x1e293b : 0xcbd5e1);
  gridHelper.position.y = 0.002;
  gridHelper.material.opacity = isDark ? 0.36 : 0.42;
  gridHelper.material.transparent = true;
  floorGroup.add(gridHelper);

  buildArchitectureScene(getCurrentModel());
}

/* ============================================================================
   9. WIRE UP UI CONTROLS & KEYBOARD SHORTCUTS
   ============================================================================ */

document.querySelectorAll('#tj-mode-switch .tj-mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.expMode = btn.dataset.expMode;
    document.querySelectorAll('#tj-mode-switch .tj-mode-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    renderInspector();
  });
});

document.getElementById('tj-theme-btn').addEventListener('click', () => {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
});

document.querySelectorAll('#tj-token-pills .tj-tok-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.sampleToken = btn.dataset.token;
    state.sampleTokenId = btn.dataset.id;
    document.querySelectorAll('#tj-token-pills .tj-tok-pill').forEach((b) => b.classList.toggle('active', b === btn));
    if (tokenLabelEl) {
      tokenLabelEl.textContent = `"${state.sampleToken}" #${state.sampleTokenId}`;
    }
  });
});

document.getElementById('tj-play-btn').addEventListener('click', () => toggleAutoPlay());
document.getElementById('tj-prev-btn').addEventListener('click', () => setStep(state.stepIdx - 1, true));
document.getElementById('tj-next-btn').addEventListener('click', () => setStep(state.stepIdx + 1, true));

document.getElementById('tj-reset-cam').addEventListener('click', () => {
  state.autoOrbit = false;
  updateOrbitBtn();
  flyCameraToStep(state.stepIdx);
});

document.getElementById('tj-orbit-toggle').addEventListener('click', () => {
  state.autoOrbit = !state.autoOrbit;
  camLerpActive = false;
  updateOrbitBtn();
});

document.getElementById('tj-labels-btn').addEventListener('click', (e) => {
  state.showLabels = !state.showLabels;
  e.currentTarget.classList.toggle('active', state.showLabels);
});

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.key === 'ArrowRight') setStep(state.stepIdx + 1, true);
  else if (e.key === 'ArrowLeft') setStep(state.stepIdx - 1, true);
  else if (e.key === ' ') {
    e.preventDefault();
    toggleAutoPlay();
  }
});

/* ============================================================================
   10. RESPONSIVE RESIZE & 60 FPS ANIMATION LOOP
   ============================================================================ */

function handleResize() {
  const w = Math.max(320, canvasWrap.clientWidth);
  const h = Math.max(320, canvasWrap.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}

const resizeObserver = new ResizeObserver(handleResize);
resizeObserver.observe(canvasWrap);

const clock = new THREE.Clock();
const orbDesiredPos = new THREE.Vector3(-15, 1.8, 0);

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Auto-Tour Storyboard Progression
  if (state.autoPlay) {
    state.stepTimer += dt;
    if (state.stepTimer >= state.stepDuration) {
      state.stepTimer = 0;
      const nextStep = (state.stepIdx + 1) % STEPS.length;
      state.stepIdx = nextStep;
      renderTimeline();
      renderInspector();
      flyCameraToStep(nextStep);
    }
  }

  // Glowing Token Orb Flight Path
  const curStep = STEPS[state.stepIdx];
  const curModel = getCurrentModel();
  if (curModel.id === 'glm54' && state.stepIdx === 3) {
    // Physically orbit GLM-5.4's 28L Loop Core twice!
    const a = t * 1.65;
    orbDesiredPos.set(curStep.x + Math.cos(a) * 1.85, 1.95 + Math.sin(a) * 1.35, Math.sin(a * 0.5) * 0.35);
  } else {
    orbDesiredPos.set(
      curStep.x + Math.sin(t * 1.1) * 0.48,
      1.95 + Math.sin(t * 2.2) * 0.22,
      Math.cos(t * 0.9) * 0.38
    );
  }
  tokenOrbGroup.position.lerp(orbDesiredPos, 1 - Math.exp(-dt * 4.5));
  orbRingA.rotation.x = t * 1.6;
  orbRingA.rotation.y = t * 1.1;
  orbRingB.rotation.z = -t * 1.4;
  orbRingB.rotation.y = t * 0.8;

  // Update luminous trail behind the Token Orb
  trailHistory.unshift(tokenOrbGroup.position.clone());
  if (trailHistory.length > trailCount) trailHistory.pop();
  for (let i = 0; i < trailCount; i++) {
    trailMeshes[i].position.copy(trailHistory[i] || tokenOrbGroup.position);
    const sc = 1 - (i / trailCount) * 0.72;
    trailMeshes[i].scale.setScalar(sc);
  }

  // Track Accent Spotlight softly over current chamber
  accentSpot.position.x = THREE.MathUtils.lerp(accentSpot.position.x, curStep.x, dt * 3.5);

  // Smooth Camera Glide or Cinema Auto-Orbit
  if (camLerpActive) {
    const alpha = 1 - Math.exp(-dt * 4.2);
    camera.position.lerp(camGoalPos, alpha);
    controls.target.lerp(camGoalTarget, alpha);
    if (camera.position.distanceTo(camGoalPos) < 0.05 && controls.target.distanceTo(camGoalTarget) < 0.05) {
      camLerpActive = false;
    }
  } else if (state.autoOrbit) {
    const rad = 10.6;
    const angle = t * 0.28;
    camera.position.x = curStep.x + Math.sin(angle) * rad;
    camera.position.z = Math.cos(angle) * rad;
    camera.position.y = 4.6 + Math.sin(t * 0.45) * 0.5;
    controls.target.lerp(new THREE.Vector3(curStep.x, 1.85, 0), dt * 3);
  }

  // Run Model-Specific 3D Animations
  for (let i = 0; i < animHooks.length; i++) {
    animHooks[i](t, dt);
  }

  controls.update();
  renderer.render(scene, camera);
  updateProjectedLabels();
}

/* ============================================================================
   11. BOOTSTRAP
   ============================================================================ */

function init() {
  // Support URL query ?model=qwen4&step=3 for direct deep linking
  const params = new URLSearchParams(window.location.search);
  const qModel = params.get('model');
  const qStep = params.get('step');
  if (qModel && MODELS.some((m) => m.id === qModel)) {
    state.modelId = qModel;
  }
  if (qStep !== null && !Number.isNaN(Number(qStep))) {
    state.stepIdx = Math.max(0, Math.min(STEPS.length - 1, Number(qStep)));
  }

  const savedTheme = localStorage.getItem('atlas_theme') || localStorage.getItem('tf_theme') || 'dark';
  applyAccentCSS(getCurrentModel());
  applyTheme(savedTheme === 'light' ? 'light' : 'dark');

  renderModelTabs();
  renderTimeline();
  renderInspector();
  handleResize();

  // Start camera cleanly framed on initial step
  const s = STEPS[state.stepIdx];
  camera.position.set(s.cam[0], s.cam[1], s.cam[2]);
  controls.target.set(s.target[0], s.target[1], s.target[2]);
  tokenOrbGroup.position.set(s.x, 1.95, 0);
  for (let i = 0; i < trailCount; i++) {
    trailHistory[i].copy(tokenOrbGroup.position);
  }

  animate();
}

init();
