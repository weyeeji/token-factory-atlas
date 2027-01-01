# Red-Team Audit B — Architecture, Navigation, Runtime & UX Defect Report (Iteration 2)

- **Repository**: `c:\Project\future\token-factory-atlas`
- **Audit Scope**: All 6 pillars (`index.html`, `datacenter/`, `hardware/`, `software/`, `models/`, `infra/`, `simulator/`), all **32 HTML pages** (source + `dist/`), all **10 `createInfraLab` labs (47 interactive 3D modes)**, `README.md`, `vite.config.js`, CSS architecture, and `scripts/qa_audit_all.py`.
- **Verification Methods**:
  1. Static AST/regex crawl across all 32 source HTML pages and 32 `dist/` HTML pages.
  2. Headless Node ESM runtime harness (`three` + mocked `infraShell.js` & 2D Canvas) importing and executing **all 10 `createInfraLab` labs** (`dcMain.js`, `lowLevelStackLab.js`, `tokenFactoryOsLab.js`, `factoryOpsLab.js`, and all 6 `src/infra/*Lab.js`) across every control option, min/max range value, `selectedNodeId`, `build(ctx)`, `update(ctx, t, dt)`, and `getInspector(params, selectedId)`.
  3. Asset size, CSS duplication, `localStorage` theme key, and documentation drift inspection.

---

## Executive Summary & Defect Counts

| Severity | Count | Summary |
|---|---:|---|
| **`[CRITICAL]`** | **4** | All 5 model labs missing `datacenter/` & `software/` nav links; `README.md` missing entire `software/` pillar & showing stale `6 场景`; `dist/data/` shipping 43.29 MB (89.5%) of unused raw audit JSONs; `softwareHub.js` lab cards mismatched with actual 3D lab modes (advertising DCIM in `factory-ops.html` instead of `datacenter/`). |
| **`[MEDIUM]`** | **8** | `lowLevelStackLab.js` ignores `selectedId` in 2 modes; `specMoeLab.js` registers non-existent pickable `'gpu_node'`; `index.html` stale KPIs, duplicate `EXHIBITION HALL III`, placeholder contacts; 5 hubs missing new pillars in footers; 4 fragmented `localStorage` theme keys; stale `四大旗舰对比` & `5 步打通` (4 cards) in `hardware/`; `infraShell.js` WebGL geometry/material leak on rebuild + sticky dropdown + hardcoded pill; 83% CSS duplication between `infraHub.css` & `softwareHub.css`. |
| **`[MINOR POLISH]`** | **5** | Stale `虚拟机房与组网` nav label in 3 hubs; inline duplicated switcher in `hardware/gb300.html`; unpickable sidebar nodes & shared inspector titles across 14 modes; `"Zero-CDN"` claim vs Google Fonts link in `nvidia-nemotron`; `qa_audit_all.py` missing `software-stack-verified.json` & runtime binding checks. |
| **Total** | **17** | — |

### Automated Runtime Audit Highlights (Pass Results)
- **`dist/` Broken Relative Links**: **0** real broken internal links across all 32 built HTML pages (`models/glm-5.4/index.html` line 7946 `${links[k][1]}` is a JS template literal, not a static link).
- **`initialParams` & Control Bindings (10 Labs / 47 Modes / 101 `initialParams` keys)**: **100% PASS** — every `range` and `select` control `key` exists in `initialParams` with matching JS type (`number` vs `string`), in-bounds min/max, and valid option membership; zero unused `initialParams` keys; every lab outside `infra/` correctly sets `infraBase: '../infra/'`.
- **`getInspector()` & `build()`/`update()` Crash & NaN Check**: **0 exceptions**, **0 `NaN`/`Infinity`/`undefined`/`[object Object]`** outputs across all 47 modes, all `node.id` values, `null`, and all select/range extreme permutations.

---

## `[CRITICAL]` Defects (4)

### `[CRITICAL]` C-01 · All 5 Model Labs Missing Links to `datacenter/` and `software/` (and 3 Missing `simulator/` & New Model Cross-Links)
- **Affected Files**:
  - `models/glm-5.4/index.html` (`L1616–L1623`, `L1685–L1686`)
  - `models/kimi-k3.1-pro/index.html` (`L563–L570`, `L616–L617`)
  - `models/deepseek-v4.1-flash/index.html` (`L574–L581`, `L627–L628`)
  - `models/nvidia-nemotron/index.html` (`L768–L775`)
  - `models/qwen-evolution/index.html` (`L608–L615`)
- **Defect**:
  - `glm-5.4`, `kimi-k3.1-pro`, and `deepseek-v4.1-flash` `.tf-guide-nav` bars only link to `../../index.html`, `../index.html`, `../token-journey.html`, `../../hardware/index.html`, and `../../infra/index.html` — **completely missing `../../datacenter/index.html`, `../../software/index.html`, and `../../simulator/index.html`**. Additionally, their `.app-header` sibling switcher buttons only link the original 3 models (missing `../nvidia-nemotron/` and `../qwen-evolution/`).
  - `nvidia-nemotron` and `qwen-evolution` top navigation bars link `Home`, `Model Atlas`, `Token Journey`, `AI Infra 3D`, `Hardware Museum`, `Simulator` — **missing `../../datacenter/index.html` and `../../software/index.html`**.
- **Actionable Fix**:
  - Add `🏢 虚拟机房与异构` (`../../datacenter/index.html`) and `⚙️ 软件全栈 3D` (`../../software/index.html`) to all 5 model labs' top navigation bars, plus `⚖ 协同模拟器` (`../../simulator/index.html`) to `glm-5.4`, `kimi-k3.1-pro`, and `deepseek-v4.1-flash`.
  - Add `Nemotron 3 ↗` (`../nvidia-nemotron/`) and `Qwen 2.5→4 ↗` (`../qwen-evolution/`) buttons (or a compact switcher) to the 3 older model lab headers.

---

### `[CRITICAL]` C-02 · `README.md` (and `package.json`) Severely Out of Sync with the 6-Pillar Architecture
- **Affected Files**: `README.md` (`L1–L86`), `package.json` (`L6`)
- **Defect**:
  1. `README.md` `L13` still documents `datacenter/index.html` as **`6 大交互 3D 场景`** instead of **`8 大交互 3D 场景`** (omitting Mode 7: DCIM / ASHRAE W17–W45 / GB300 1,360 kg 承重 / NFPA 2001 洁净气体灭火, and Mode 8: 异构算力集群跨厂协同调度与统一织网).
  2. `README.md` **completely omits the entire `software/` 3D 软件全栈殿堂** (`software/index.html`, `low-level-stack.html`, `token-factory-os.html`, `factory-ops.html` — 4-layer 3D tower, 3 labs, 15 interactive 3D scenes, 15 production systems from CUDA/CANN to Dynamo/Mooncake/LMCache and Ops).
  3. `README.md` omits `models/token-journey.html` (3D Token 奇幻漂流) and has **no repository directory tree** or `scripts/qa_audit_all.py` command.
  4. `package.json` `L6` `description` still only lists Hardware + Models + Simulator (omitting Datacenter, Software Stack, and AI Infra Academy).
- **Actionable Fix**:
  - Update `README.md` to document all 6 pillars (0. `datacenter/` 8 场景, 1. `hardware/` 10 旗舰, 2. `software/` 3 馆 15 场景, 3. `models/` 5 馆 22 模型 + `token-journey.html`, 4. `infra/` 6 馆 24 技术, 5. `simulator/`), add an accurate repository directory tree, and add `python scripts/qa_audit_all.py` to verification commands. Update `package.json` description accordingly.

---

### `[CRITICAL]` C-03 · `vite.config.js` Ships 43.29 MB of Unused `data/` Audit Files into `dist/data/` (89.5% Deploy Bloat)
- **Affected Files**: `vite.config.js` (`L43–L55`)
- **Defect**:
  - `closeBundle()` recursively copies the entire `data/` directory (`76 files`, **`43.29 MB`**) into `dist/data/`, including multi-megabyte HuggingFace audit dumps (`nemotron-3-super-120b-a12b-nvfp4/config.json` 7.07 MB, `hf_quant_config.json` 7.05 MB & 5.86 MB, `model.safetensors.index.json` 4.84 MB & 4.04 MB, `weight_map_keys.txt` 3.53 MB).
  - Full-repo static scan confirms **zero HTML or JS files fetch `/data/...` at runtime** (all runtime catalogs are ES-imported from `src/data/` and bundled by Vite, while model labs reference local `./hf_config/` under `models/`).
  - As a result, `dist/` balloons from **5.14 MB** to **48.43 MB** (89.5% dead payload uploaded on every GitHub Pages CI deploy).
- **Actionable Fix**:
  - In `vite.config.js` `closeBundle()`, stop copying `data/hf-configs/` (or copy only small verified summary JSONs `data/*-verified.json` ~214 KB if desired for external download, or drop `data` from `dist/` altogether), cutting `dist/` size by **~89%** (~43 MB saved). Clean `dist/data` and rebuild.

---

### `[CRITICAL]` C-04 · `software/index.html` (`softwareHub.js`) Lab Cards & Matrix Mismatched with Actual 3D Lab Modes (Misleading DCIM Link)
- **Affected Files**: `src/software/softwareHub.js` (`L70–L170`, `L331–L342`)
- **Defect**:
  - Every single one of the 3 lab cards in `SOFTWARE_LABS` lists mode titles that do **not** match the actual 5 tabs inside its target lab:
    1. **LAB 01 (`low-level-stack.html`)**: Hub lists ① CUDA→PTX→SASS, ② Hopper vs Blackwell TMEM, ③ CANN/AscendC, ④ NCCL/IBGDA, ⑤ HCCL/UB-Mesh — but actual lab tabs are ① CUDA & Blackwell TMEM, ② CANN & 达芬奇 AI Core, ③ NCCL vs HCCL vs IBGDA, **④ FlashMLA & MoE Grouped-GEMM 分块**, **⑤ CUDA vs CANN vs ROCm 6 层对照**.
    2. **LAB 02 (`token-factory-os.html`)**: Hub lists ① 单机引擎对照, ② Dynamo, ③ NIXL/KVBM, ④ Mooncake, ⑤ LMCache — but actual lab tabs are ① NVIDIA Dynamo 全架构, ② Mooncake, ③ LMCache, ④ 四大推理引擎横评, **⑤ 异构算力池 PD 分离混部**.
    3. **LAB 03 (`factory-ops.html`)**: Hub card title (`...与 DCIM 3D 实验室`), Mode `05` (`AI 机房 DCIM 物理红线标准`), and System #15 (`Kueue / ... & DCIM`, `href: './factory-ops.html'`) promise DCIM / ASHRAE W17–W45 / GB300 2,125 kg/m² / NFPA 2001 inside `factory-ops.html`. **None of that exists in `factoryOpsLab.js`** (its 5 actual tabs are ① AI Gateway, ② SLO 弹性扩缩与多租户队列, ③ 全链路可观测与慢请求下钻, ④ Token 计费与毛利, ⑤ K8s 异构池化与昼夜潮汐混部). DCIM actually lives in `../datacenter/index.html` Mode 7!
- **Actionable Fix**:
  - Synchronize all 15 mode entries in `SOFTWARE_LABS` verbatim with the actual 5 tabs of `lowLevelStackLab.js`, `tokenFactoryOsLab.js`, and `factoryOpsLab.js`.
  - Remove `DCIM` from LAB 03's title/modes and add a dedicated cross-link pill or route DCIM facts directly to `../datacenter/index.html`.

---

## `[MEDIUM]` Defects (8)

### `[MEDIUM]` M-01 · `lowLevelStackLab.js` Ignores `selectedId` in Modes 3 & 4 (`comm_kernels` & `kernel_tiling`)
- **Affected Files**: `src/software/lowLevelStackLab.js` (`L1430–L1455`, `L1731–L1805`)
- **Defect**:
  - Mode 3 (`comm_kernels`, `L1430`): `getInspector(params, selectedId)` accepts `selectedId` but never reads it. Clicking any of the 4 sidebar nodes (`wire_frame`, `nvls_sharp`, `hccl_mesh`, `ibgda_doorbell`) returns the **exact same inspector JSON**.
  - Mode 4 (`kernel_tiling`, `L1731`): `getInspector(params)` omits `selectedId` entirely. Clicking any of the 4 sidebar nodes (`dma_producer`, `pingpong_buf`, `mma_consumer`, `ragged_moe`) leaves the inspector completely unchanged.
- **Actionable Fix**:
  - Branch or enrich `title`/`subtitle`/`eli5`/`deepPoints` in both modes based on `selectedId` (or auto-focus the matching sub-component details) so every sidebar node click provides distinct educational feedback.

---

### `[MEDIUM]` M-02 · `specMoeLab.js` Registers Non-Existent Pickable `'gpu_node'` Not in `mode.nodes`
- **Affected Files**: `src/infra/specMoeLab.js` (`L758–L759`)
- **Defect**:
  - In Mode 2 (`moe_serving`), `const pickId = isHotStraggler ? 'straggler_gpu' : isReplicaHost ? 'eplb_replica' : 'gpu_node';` registers `'gpu_node'` on non-straggler GPU meshes, even though `mode.nodes` only defines `['timeline_overlap', 'deepep_fabric', 'straggler_gpu', 'eplb_replica']`.
  - Clicking those GPUs in the 3D scene sets `state.selectedNodeId = 'gpu_node'`, causing **zero** left-panel node buttons to highlight active. Conversely, when `isEplb` is active, `straggler_gpu` is never registered on any 3D mesh.
- **Actionable Fix**:
  - Map the fallback pick ID to a valid `mode.nodes` entry (e.g., `'timeline_overlap'` or `'straggler_gpu'` on GPU #2) or add `'gpu_node'` to `mode.nodes`.

---

### `[MEDIUM]` M-03 · `index.html` Stale Hero KPIs, Duplicate `EXHIBITION HALL III`, Stale Meta & Placeholder Contacts
- **Affected Files**: `index.html` (`L7`, `L52–L70`, `L216`, `L261`, `L466–L468`)
- **Defect**:
  1. **Duplicate Hall Number**: `Section 3C` (`#software-dc-showcase`, `L216`) and `Section 3D` (`#infra-showcase`, `L261`) are **both** titled `EXHIBITION HALL III`.
  2. **Stale Hero KPIs (`L52–L70`) & `<meta name="description">` (`L7`)**: Hero KPIs still only highlight `10大旗舰`, `22款 DIFF=0`, `105+项校验`, `2024→2027` — failing to reflect the expanded 6-pillar scale (**32 交互页 · 8 机房场景 · 15 软件全栈场景 · 24 Infra 技术**).
  3. **Placeholder Contact Links (`L466–L468`)**: Production homepage exposes unfinished placeholder strings `Email (待替换)` (`mailto:weyee@example.com`), `Google Scholar (待绑定)`, and `X / Social (待绑定)`.
- **Actionable Fix**:
  - Renumber Section 3D kicker to `EXHIBITION HALL IV · AI INFRA 3D FULL-STACK ACADEMY`.
  - Update Hero KPI strip & `<meta name="description">` to reflect all 6 pillars (e.g., `6 大支柱 / 32 交互页`, `10 硬件 + 8 机房场景`, `15 软件 + 24 Infra 场景`, `22 款 DIFF=0 大模型`).
  - Replace placeholder contact chips with real links (GitHub Issues / Discussions / Repo) or remove unconfigured `(待绑定)` placeholders.

---

### `[MEDIUM]` M-04 · Hub Footers Missing Newly Added `datacenter/`, `software/`, and `infra/` Pillars
- **Affected Files**:
  - `index.html` (`L477–L483`): missing `datacenter/`, `software/`, `infra/`
  - `models/index.html` (`L2055–L2068`): missing `datacenter/`, `software/`
  - `infra/index.html` (`L221–L230`): missing `software/`
  - `simulator/index.html` (`L156–L163`): missing `datacenter/`, `software/`, `infra/`
  - `hardware/index.html` (`L111–L116`): only links to `../index.html`, missing all other 5 pillars
- **Actionable Fix**:
  - Standardize all 6 hub footers (like `software/index.html` `L214–L220` already does cleanly) to include all 6 pillars + Home.

---

### `[MEDIUM]` M-05 · 4 Fragmented `localStorage` Theme Keys Break Light/Dark Mode Continuity Across Pillars
- **Affected Files**:
  - `tf_atlas_theme`: `src/home/homeMain.js` (`L21, L26`), `src/simulator/simMain.js` (`L21, L24`)
  - `tf_theme`: `src/infra/infraShell.js` (`L40, L153`), `src/infra/infraHub.js`, `src/software/softwareHub.js`
  - `atlas_theme`: `models/index.html` (and `src/models-lab/tokenJourneyLab.js` syncs `atlas_theme` + `tf_theme`, omitting `tf_atlas_theme`)
  - `qwen-evo-theme`: `models/qwen-evolution/index.html`
  - No persistence: `models/glm-5.4/index.html`, `models/kimi-k3.1-pro/index.html`, `models/deepseek-v4.1-flash/index.html`, `models/nvidia-nemotron/index.html`
- **Defect**: Toggling Light/Dark theme on Home (`index.html`) does **not** carry over when navigating to `datacenter/`, `software/`, `infra/`, or `models/` (and vice versa).
- **Actionable Fix**: Standardize on a single canonical key (e.g., `tf_theme`) with fallback read from legacy keys (`tf_atlas_theme`, `atlas_theme`, `qwen-evo-theme`) and write-through sync on toggle.

---

### `[MEDIUM]` M-06 · Stale `"四大旗舰对比"` Buttons & `"5 步打通"` Heading Count Mismatch in `hardware/`
- **Affected Files**:
  - `hardware/dgx-b200.html` (`L80`), `hardware/ascend-950dt.html` (`L80`), `hardware/cloudmatrix-384.html` (`L80`)
  - `src/platforms/b200/b200Main.js` (`L16`), `src/platforms/ascend950dt/a950dtMain.js` (`L16`), `src/platforms/cm384/cm384Main.js` (`L16`)
  - `hardware/index.html` (`L104`) vs `src/portal.js` (`L372–L405`)
- **Defect**:
  - Three legacy hardware pages still label their comparison modal **`⚖ 四大旗舰对比`** (referencing `FOUR_SYSTEM_COMPARE`) instead of the 10-platform comparison (`TEN_SYSTEM_COMPARE`).
  - `hardware/index.html` `L104` heading claims **`推荐学习路线：5 步打通 2025 → 2027 AI 算力硬件全栈`**, while `src/portal.js` `LEARNING_PATH` only renders **4 cards** (`STEP 01`–`STEP 04`).
- **Actionable Fix**:
  - Update the heading in `hardware/index.html` `L104` to `4 步打通` (or add a 5th step linking to `simulator/index.html` & `datacenter/index.html`).
  - Upgrade the 3 legacy hardware pages' `compare` tab label & data from `四大旗舰对比` to `十大旗舰横评` (`TEN_SYSTEM_COMPARE`).

---

### `[MEDIUM]` M-07 · `infraShell.js` Leaks WebGL Geometries/Materials on Rebuild, Sticky Dropdown, and Context-Unaware Top Pill
- **Affected Files**: `src/infra/infraShell.js` (`L48–L50`, `L113–L114`, `L178–L183`)
- **Defect**:
  1. **GPU Memory Leak (`L178–L183`)**: `clearGroup(grp)` removes children from `state.rootGroup` without recursively calling `.geometry.dispose()` and `.material.dispose()`. Because every range slider `input` event triggers `rebuildScene(false)`, dragging sliders in any of the 10 labs leaks WebGL buffers until context loss on mobile/integrated GPUs.
  2. **Sticky Dropdown (`L114`)**: Clicking `.il-lab-drop-btn` toggles `.open`, but there is no `document` click-outside or `Escape` key handler to close it.
  3. **Context-Unaware Quick Pill (`L49`)**: Hardcodes `<a class="il-nav-pill" href="../software/index.html">⚙️ 软件栈</a>` even inside all 6 `infra/*.html` labs, leaving Infra lab users with no one-click back pill to `infra/index.html` (they must open the dropdown).
- **Actionable Fix**:
  - Add recursive geometry/material disposal (skipping shared cached materials via a `userData.sharedMat` flag where needed, e.g., `dcMain.js` / `tokenFactoryOsLab.js`) in `clearGroup()`.
  - Add click-outside and `Escape` close listeners for `#il-lab-dropdown`.
  - Render a context-aware second pill: `📚 Infra 学院` (`./index.html`) inside `infra/*`, `⚙️ 软件全栈` (`./index.html`) inside `software/*`, and `🏢 虚拟机房` / `⚙️ 软件栈` inside `datacenter/`.

---

### `[MEDIUM]` M-08 · 83% Verbatim CSS Duplication Between `infraHub.css` and `softwareHub.css`
- **Affected Files**: `src/infra/infraHub.css` (1,371 lines / 28.1 KB), `src/software/softwareHub.css` (1,362 lines / 28.2 KB), `src/home/home.css` (1,503 lines / 29.5 KB)
- **Defect**:
  - Automated diff shows **322 / 389** substantial CSS lines (**83%**) in `softwareHub.css` are verbatim copies of `infraHub.css`, and `.tf-nav` top-bar styling is duplicated across 3 separate stylesheets (`home.css`, `infraHub.css`, `softwareHub.css`).
- **Actionable Fix**:
  - Extract shared hub layout, `.tf-nav`, theme tokens, and 3D tower stage rules into a shared `src/styles/hubCommon.css` imported by both `infraHub.css` and `softwareHub.css` (leaving only page-specific accent/color overrides in each file).

---

## `[MINOR POLISH]` Defects (5)

### `[MINOR POLISH]` P-01 · Inconsistent `datacenter/` Nav Label Across Hubs
- **Affected Files**: `infra/index.html` (`L25`), `simulator/index.html` (`L25`), `models/token-journey.html` (`L26`)
- **Defect**: Still say `🏢 虚拟机房与组网` instead of the updated `🏢 虚拟机房与异构` / `🏢 机房与异构 8` used on `index.html`, `hardware/index.html`, `software/index.html`, and `models/index.html`.
- **Fix**: Standardize the pillar label across all hub navbars.

### `[MINOR POLISH]` P-02 · `hardware/gb300.html` Hardcodes `.plat-switcher` Inline Instead of Using `mountPlatformSwitcher('gb300')`
- **Affected Files**: `hardware/gb300.html` (`L26–L51`), `src/main.js`
- **Defect**: Unlike the other 9 hardware pages (which dynamically mount the unified menu via `mountPlatformSwitcher()`), `gb300.html` duplicates all 17 menu items inline, causing drift (`#00f5d4` vs `#76b900`, `14U 风冷` vs `14U VCE 纯风冷`).
- **Fix**: Call `mountPlatformSwitcher('gb300')` in `src/main.js` and remove the hardcoded dropdown markup from `hardware/gb300.html`.

### `[MINOR POLISH]` P-03 · Unpickable 3D Nodes & Uniform Inspector Titles Across Sidebar Nodes
- **Affected Files**:
  - Unpickable sidebar nodes (not registered via `registerPickable` in default view): `lowLevelStackLab.js` (`davinci_v3`; branch-only `nvls_sharp`/`hccl_mesh`/`ibgda_doorbell`/`ragged_moe`), `tokenFactoryOsLab.js` (`cachegen`, `cacheblend`), `parallelismLab.js` (`overview`, `ring_vs_tree`, `bisection`), `inferenceLab.js` (`padding_bubble`, `slo_balance`), `kernelsLab.js` (`warp_spec`, `outlier_shield`, `cuda_graph_engine`).
  - Shared identical inspector `title` across all nodes (differing only in subtitle/deepPoints): `dcNetworking.js` (modes 2–4), `kernelsLab.js` (modes 2–4), `networkingLab.js` (all 4 modes), `energyOpsLab.js` (all 4 modes).
- **Fix**: Register representative 3D meshes for missing pickables where applicable, and append node-specific sub-titles to `info.title` so users get immediate visual confirmation when clicking a 3D component.

### `[MINOR POLISH]` P-04 · `"Zero-CDN"` Claim Contradicts Google Fonts `<link>` in `nvidia-nemotron`
- **Affected Files**: `models/nvidia-nemotron/index.html` (`L9–L11` vs `L1267`), `models/token-journey.html` (`L9–L11`)
- **Defect**: Footer (`L1267`) claims `Zero-CDN Self-Contained WebGL 3D`, yet lines 9–11 load fonts from `https://fonts.googleapis.com` (which can stall in restricted/offline networks).
- **Fix**: Either remove the Google Fonts `<link>` tags (relying on the existing system font stack) or update the footer copy to `"Zero-JS-CDN Self-Contained WebGL 3D"`.

### `[MINOR POLISH]` P-05 · `scripts/qa_audit_all.py` Does Not Validate `software-stack-verified.json` or Lab Runtime Bindings
- **Affected Files**: `scripts/qa_audit_all.py` (`L40–L65`)
- **Defect**: Loads only 3 JSON audit files (`hardware-new5`, `nvidia-nemotron`, `qwen-evolution`), omitting `data/software-stack-verified.json`, and does not verify `createInfraLab` `initialParams` / `getInspector` integrity or check `dist/` size bloat.
- **Fix**: Add `software-stack-verified.json` anchor assertions, cross-pillar navbar presence assertions across all 32 HTML files, and a `dist/` bloat guard to `scripts/qa_audit_all.py`.

---

## Recommended Priority Order for Iteration 3
1. **Nav & Content Integrity (C-01, C-04, M-03, M-04, M-06, P-01)**: Patch all 5 model lab navbars, fix `softwareHub.js` mode/DCIM alignment, fix `index.html` KPIs / duplicate Hall III / placeholder contacts, sync all 5 hub footers, and fix `hardware/` stale labels (`四大` & `5 步`).
2. **Runtime & Shell Quality (M-01, M-02, M-05, M-07)**: Fix `lowLevelStackLab.js` `selectedId` handling, fix `specMoeLab.js` `'gpu_node'` pickable mismatch, unify `localStorage` theme key (`tf_theme`), and fix `infraShell.js` disposal + dropdown close + context-aware pill.
3. **Build Hygiene & Docs (C-02, C-03, M-08, P-02, P-05)**: Exclude unused 43 MB `data/hf-configs/` from `dist/` in `vite.config.js`, update `README.md` + `package.json` for all 6 pillars + directory tree, deduplicate `infraHub.css`/`softwareHub.css`, and expand `scripts/qa_audit_all.py`.
