#!/usr/bin/env python3
"""Full link integrity + numerical cross-audit script for token-factory-atlas dist/."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"


def main():
    assert DIST.exists(), "dist/ does not exist — run `npm run build` first"

    # 1. Internal relative link check across every HTML file in dist/
    html_files = sorted(DIST.rglob("*.html"))
    broken = []
    checked = 0
    link_re = re.compile(r"""(?:href|src)=["']([^"']+)["']""")

    for hf in html_files:
        txt = hf.read_text(encoding="utf-8", errors="ignore")
        for url in link_re.findall(txt):
            if url.startswith(("http://", "https://", "mailto:", "#", "javascript:", "data:", "blob:")):
                continue
            if "${" in url or "{" in url or "}" in url:
                continue
            clean = url.split("#")[0].split("?")[0]
            if not clean:
                continue
            checked += 1
            target = (hf.parent / clean).resolve()
            if not target.exists():
                broken.append((str(hf.relative_to(DIST)), url))

    print(f"[Links] HTML scanned: {len(html_files)} | internal links checked: {checked} | broken: {len(broken)}")
    for b in broken:
        print(f"  BROKEN: {b[0]} -> {b[1]}")

    # 2. Verify all 3 core verification JSON files exist & load cleanly
    hw = json.loads((ROOT / "data/hardware-new5-verified.json").read_text(encoding="utf-8"))
    nv = json.loads((ROOT / "data/nvidia-nemotron-verified.json").read_text(encoding="utf-8"))
    qw = json.loads((ROOT / "data/qwen-evolution-verified.json").read_text(encoding="utf-8"))

    # Check key numerical anchors in built pages & source catalog
    catalog_txt = (ROOT / "src/data/unifiedCatalog.js").read_text(encoding="utf-8")
    portal_txt = (ROOT / "src/portal.js").read_text(encoding="utf-8")
    nav_txt = (ROOT / "src/core/platformNav.js").read_text(encoding="utf-8")

    # Critical zero-error anti-regression assertions
    must_contain = [
        ("portal.js", portal_txt, ["20.736 TB", "31.104 TB", "1,728 TiB", "1,152 TiB", "21 PB/s", "26.75 PB/s", "2.902 EF", "2.52"]),
        ("platformNav.js", nav_txt, ["259.2", "31.104 TB", "1,728 TiB", "1,152 TiB", "21 PB/s", "26.75 PB/s", "2.902 EF"]),
        ("unifiedCatalog.js", catalog_txt, ["560.52", "2446.18", "56.82", "403.40", "328.13", "31.104", "20.736"]),
    ]
    missing_anchors = []
    for fname, content, tokens in must_contain:
        for tok in tokens:
            if tok not in content:
                missing_anchors.append((fname, tok))

    print(f"[Anchors] Checked critical numerical anchors | missing: {len(missing_anchors)}")
    for m in missing_anchors:
        print(f"  MISSING ANCHOR: {m[0]} -> {m[1]}")

    # 3. Verify all 10 hardware pages & 5 model labs exist in dist/
    expected_pages = [
        "index.html",
        "datacenter/index.html",
        "software/index.html",
        "software/low-level-stack.html",
        "software/server-datapaths.html",
        "software/token-factory-os.html",
        "software/factory-ops.html",
        "simulator/index.html",
        "hardware/index.html",
        "hardware/vera-rubin-nvl72.html",
        "hardware/amd-helios-mi455x.html",
        "hardware/tpu-v7-ironwood.html",
        "hardware/atlas-950-superpod.html",
        "hardware/cerebras-wse3.html",
        "hardware/gb300.html",
        "hardware/dgx-b200.html",
        "hardware/rtx-pro-6000d.html",
        "hardware/cloudmatrix-384.html",
        "hardware/ascend-950dt.html",
        "models/index.html",
        "models/token-journey.html",
        "models/glm-5.4/index.html",
        "models/kimi-k3.1-pro/index.html",
        "models/deepseek-v4.1-flash/index.html",
        "models/nvidia-nemotron/index.html",
        "models/qwen-evolution/index.html",
        "infra/index.html",
        "infra/parallelism.html",
        "infra/inference-engine.html",
        "infra/kernels-memory.html",
        "infra/speculative-moe.html",
        "infra/networking-fabric.html",
        "infra/cluster-ops-energy.html",
    ]
    missing_pages = [p for p in expected_pages if not (DIST / p).exists()]
    print(f"[Pages] Expected {len(expected_pages)} core entry pages | missing: {len(missing_pages)}")
    for mp in missing_pages:
        print(f"  MISSING PAGE: {mp}")

    # 1b. Also check JS href / labHref string literals in src/data/unifiedCatalog.js & src/core/platformNav.js
    js_broken = []
    js_checked = 0
    js_href_re = re.compile(r"""(?:href|labHref)\s*:\s*["']([^"']+)["']""")
    for js_rel, base_dir in [
        ("src/data/unifiedCatalog.js", DIST),
        ("src/core/platformNav.js", DIST / "hardware"),
        ("src/portal.js", DIST / "hardware"),
        ("src/infra/infraShell.js", DIST / "infra"),
        ("src/infra/infraHub.js", DIST / "infra"),
        ("src/software/softwareHub.js", DIST / "software"),
    ]:
        jtxt = (ROOT / js_rel).read_text(encoding="utf-8")
        for url in js_href_re.findall(jtxt):
            if url.startswith(("http://", "https://", "#")):
                continue
            clean = url.split("#")[0].split("?")[0]
            js_checked += 1
            target = (base_dir / clean).resolve()
            if not target.exists():
                js_broken.append((js_rel, url))
    print(f"[JS Links] checked: {js_checked} | broken: {len(js_broken)}")
    for jb in js_broken:
        print(f"  JS BROKEN: {jb[0]} -> {jb[1]}")

    if broken or js_broken or missing_pages or missing_anchors:
        raise SystemExit(1)
    print("ALL_QA_CHECKS_PASSED")


if __name__ == "__main__":
    main()
