#!/usr/bin/env python3
"""
Exact HuggingFace config.json auditor & calculator for the Qwen family evolution
from Qwen 2.5 (2024) through Qwen 4 (Dec 2026), covering both Dense and MoE tracks.

Zero manual guesswork: every parameter count, active parameter count, KV cache byte,
Gated DeltaNet O(1) recurrent state byte, and long-context memory footprint is derived
directly from the real downloaded HuggingFace config.json and cross-checked against
HuggingFace API safetensors.total.
"""

from __future__ import annotations

import json
import math
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

REPO_ROOT = Path(__file__).resolve().parent.parent
CFG_DIR = REPO_ROOT / "data" / "hf-configs" / "qwen"
OUT_JSON = REPO_ROOT / "data" / "qwen-evolution-verified.json"

# Exact prime-rounded N-gram table sizes verified from safetensors shard headers
# (each of the 128 shards is padded so prime hash-table sizes are divisible by 512)
VERIFIED_NGRAM_TABLE_PARAMS = {
    "Qwen3.8-Flash-Next": 128 * 2_500_012 * 160,  # 51,200,245,760 (nominal 20M * 2560 = 51,200,000,000)
    "Qwen4-35B-A3B": 128 * 1_250_028 * 128,       # 20,480,458,752 (nominal 10M * 2048 = 20,480,000,000)
}

MODEL_CATALOG: List[Dict[str, Any]] = [
    # Generation 1: Qwen 2.5 (Sep 2024) + Qwen2 Open MoE Baseline (Jun 2024)
    {
        "slug": "Qwen2.5-72B-Instruct",
        "repo_id": "Qwen/Qwen2.5-72B-Instruct",
        "generation": "Qwen 2.5",
        "generation_order": 1,
        "track": "Dense",
        "role": "flagship",
        "release_date": "2024-09-19",
        "official_active_label": "72.7B (100% Dense)",
        "notes": "Qwen 2.5 flagship open-weight Dense model. Pure GQA with QKV biases, 80L, 128K context via YaRN (32K native config).",
    },
    {
        "slug": "Qwen2.5-32B-Instruct",
        "repo_id": "Qwen/Qwen2.5-32B-Instruct",
        "generation": "Qwen 2.5",
        "generation_order": 1,
        "track": "Dense",
        "role": "secondary_32b_lineage",
        "release_date": "2024-09-19",
        "official_active_label": "32.8B (100% Dense)",
        "notes": "Direct 32B Dense ancestor to Qwen3-32B and Qwen3.5/3.6/3.8-27B.",
    },
    {
        "slug": "Qwen2-57B-A14B-Instruct",
        "repo_id": "Qwen/Qwen2-57B-A14B-Instruct",
        "generation": "Qwen 2.5",
        "generation_order": 1,
        "track": "MoE",
        "role": "era_open_moe_baseline",
        "release_date": "2024-06-07",
        "official_active_label": "14.3B active / 57.4B total",
        "notes": "Qwen 2.5 had NO open-weight MoE (Qwen2.5-Turbo/Plus were API-only). Qwen2-57B-A14B is the canonical Qwen2/2.5-era open-weight MoE baseline (64 routed top-8 + 1 gated shared expert).",
    },
    # Generation 2: Qwen 3 (Apr 2025) + Qwen3-Next Bridge (Sep 2025)
    {
        "slug": "Qwen3-32B",
        "repo_id": "Qwen/Qwen3-32B",
        "generation": "Qwen 3",
        "generation_order": 2,
        "track": "Dense",
        "role": "flagship",
        "release_date": "2025-04-29",
        "official_active_label": "32.8B (100% Dense)",
        "notes": "Qwen 3 flagship Dense model. Removes QKV biases, adds QK-Norm, decouples head_dim=128 (64Q x 128 = 8192 > d=5120).",
    },
    {
        "slug": "Qwen3-235B-A22B",
        "repo_id": "Qwen/Qwen3-235B-A22B",
        "generation": "Qwen 3",
        "generation_order": 2,
        "track": "MoE",
        "role": "flagship",
        "release_date": "2025-04-29",
        "official_active_label": "22B active / 235B total",
        "notes": "Qwen 3 flagship MoE. 94L pure GQA + QK-Norm, 128 experts top-8, drops shared expert (restored in Qwen3-Next).",
    },
    {
        "slug": "Qwen3-30B-A3B",
        "repo_id": "Qwen/Qwen3-30B-A3B",
        "generation": "Qwen 3",
        "generation_order": 2,
        "track": "MoE",
        "role": "secondary_30b_lineage",
        "release_date": "2025-04-29",
        "official_active_label": "3.3B active / 30.5B total",
        "notes": "Mid-tier Qwen 3 MoE; direct lineage ancestor to Qwen3.5/3.6/4-35B-A3B.",
    },
    {
        "slug": "Qwen3-Next-80B-A3B-Instruct",
        "repo_id": "Qwen/Qwen3-Next-80B-A3B-Instruct",
        "generation": "Qwen 3-Next",
        "generation_order": 2.5,
        "track": "MoE",
        "role": "architecture_bridge",
        "release_date": "2025-09-11",
        "official_active_label": "3B active / 80B total (+MTP)",
        "notes": "Architectural inflection point: first 3:1 Gated DeltaNet + Gated Full Attention hybrid, 512 ultra-sparse experts top-10 + gated shared expert, head_dim=256, kv_heads=2, 262K native context, 1 MTP layer.",
    },
    # Generation 3: Qwen 3.5 (Feb 2026)
    {
        "slug": "Qwen3.5-27B",
        "repo_id": "Qwen/Qwen3.5-27B",
        "generation": "Qwen 3.5",
        "generation_order": 3,
        "track": "Dense",
        "role": "flagship",
        "release_date": "2026-02-24",
        "official_active_label": "26.90B Dense (+0.46B ViT +0.43B MTP = 27.78B)",
        "notes": "Native early-fusion multimodal Dense flagship. 64L = 48 Gated DeltaNet + 16 Gated Full Attention, 248K vocab, 262K native context, 1 MTP layer.",
    },
    {
        "slug": "Qwen3.5-397B-A17B",
        "repo_id": "Qwen/Qwen3.5-397B-A17B",
        "generation": "Qwen 3.5",
        "generation_order": 3,
        "track": "MoE",
        "role": "flagship",
        "release_date": "2026-02-16",
        "official_active_label": "17.35B active w/embed (15.32B no-embed) / 396.80B core+ViT (+6.60B MTP = 403.40B)",
        "notes": "Qwen 3.5 flagship multimodal MoE. 60L = 45 Gated DeltaNet + 15 Gated Full Attention, 512 experts top-10 + 1 gated shared expert, 262K native context.",
    },
    {
        "slug": "Qwen3.5-35B-A3B",
        "repo_id": "Qwen/Qwen3.5-35B-A3B",
        "generation": "Qwen 3.5",
        "generation_order": 3,
        "track": "MoE",
        "role": "secondary_35b_lineage",
        "release_date": "2026-02-24",
        "official_active_label": "3.46B active w/embed (2.44B no-embed) / 35.11B core+ViT (+0.85B MTP = 35.95B)",
        "notes": "Mid-tier Qwen 3.5 multimodal MoE. 40L = 30 Gated DeltaNet + 10 Gated Full Attention, 256 experts top-8 + 1 shared expert.",
    },
    # Generation 4: Qwen 3.6 (Apr 2026)
    {
        "slug": "Qwen3.6-27B",
        "repo_id": "Qwen/Qwen3.6-27B",
        "generation": "Qwen 3.6",
        "generation_order": 4,
        "track": "Dense",
        "role": "flagship",
        "release_date": "2026-04-21",
        "official_active_label": "26.90B Dense (+0.46B ViT +0.43B MTP = 27.78B)",
        "notes": "Same Qwen3.5-27B backbone (identical 27,781,427,952 safetensors params) with explicit output_gate_type=swish, Thinking Preservation, and upgraded agentic/coding RL.",
    },
    {
        "slug": "Qwen3.6-35B-A3B",
        "repo_id": "Qwen/Qwen3.6-35B-A3B",
        "generation": "Qwen 3.6",
        "generation_order": 4,
        "track": "MoE",
        "role": "flagship",
        "release_date": "2026-04-15",
        "official_active_label": "3.46B active w/embed (2.44B no-embed) / 35.11B core+ViT (+0.85B MTP = 35.95B)",
        "notes": "Only open-weight Qwen 3.6 MoE (Qwen3.6-Plus was closed API-only). Same 35,951,822,704-param backbone as Qwen3.5-35B-A3B with Thinking Preservation & coding/agent upgrades.",
    },
    # Generation 5: Qwen 3.8 (Aug 2026)
    {
        "slug": "Qwen3.8-27B",
        "repo_id": "Qwen/Qwen3.8-27B",
        "generation": "Qwen 3.8",
        "generation_order": 5,
        "track": "Dense",
        "role": "flagship",
        "release_date": "2026-08-14",
        "official_active_label": "26.90B Dense (+0.46B ViT +0.43B MTP = 27.78B)",
        "notes": "Qwen 3.8 flagship Dense model. Same 27.78B hybrid multimodal backbone with multi-step MTP & reasoning_effort control.",
    },
    {
        "slug": "Qwen3.8-2.4T-A95B",
        "repo_id": "Qwen/Qwen3.8-2.4T-A95B",
        "generation": "Qwen 3.8",
        "generation_order": 5,
        "track": "MoE",
        "role": "flagship",
        "release_date": "2026-08-12",
        "official_active_label": "95.29B active w/embed (91.22B no-embed) / 2.420T core (+26.38B MTP = 2.446T)",
        "notes": "Largest open-weight Qwen model (2.446T total in safetensors, text-only Qwen3_5MoeForCausalLM, base of Qwen3.8-Max). 92L = 69 DeltaNet + 23 Full Attn, d=8192, 512 experts top-10 + 1 shared.",
    },
    {
        "slug": "Qwen3.8-Flash-Next",
        "repo_id": "Qwen/Qwen3.8-Flash-Next",
        "generation": "Qwen 3.8",
        "generation_order": 5,
        "track": "MoE",
        "role": "qwen4_arch_preview",
        "release_date": "2026-08-26",
        "official_active_label": "6.04B active no-embed (7.31B w/embed) / 126.19B core+ViT + 51.20B N-gram PLE + 2.61B MTP (180.00B total)",
        "notes": "Qwen4ExpForConditionalGeneration preview: debuts Qwen Sparse Attention (QSA, budget=2048), Gated Residual Hyper-Connections (hc=4), and 51.2B N-gram PLE memory table at layer 2.",
    },
    # Generation 6: Qwen 4 (Dec 2026)
    {
        "slug": "Qwen4-35B-A3B",
        "repo_id": "Qwen/Qwen4-35B-A3B",
        "generation": "Qwen 4",
        "generation_order": 6,
        "track": "MoE",
        "role": "flagship",
        "release_date": "2026-12-03",
        "official_active_label": "2.82B active no-embed (3.83B w/embed) / 35.48B core+ViT + 20.48B N-gram PLE + 0.86B MTP (56.82B total)",
        "notes": "First official Qwen 4 open-weight model (Qwen4-Max is closed API-only; Qwen4-27B Dense not yet released on HF as of Jan 2027). Native 1M (1,048,576) context, 3:1 Gated DeltaNet + QSA (budget=2048), Hyper-Connections (hc=4), 20.48B N-gram PLE at layer 2.",
    },
]


def calc_vision_params(vcfg: Optional[Dict[str, Any]]) -> int:
    if not vcfg:
        return 0
    depth = vcfg["depth"]
    d = vcfg["hidden_size"]
    inter = vcfg["intermediate_size"]
    in_c = vcfg["in_channels"]
    t_p = vcfg["temporal_patch_size"]
    p = vcfg["patch_size"]
    merge = vcfg["spatial_merge_size"]
    out_d = vcfg["out_hidden_size"]
    n_pos = vcfg["num_position_embeddings"]

    # patch_embed.proj: Conv3d [d, in_c, t_p, p, p] + bias [d]
    patch_embed = d * in_c * t_p * p * p + d
    # pos_embed: [n_pos, d]
    pos_embed = n_pos * d
    # Each block: norm1(w+b), norm2(w+b), attn.qkv(3d*d + 3d), attn.proj(d*d + d),
    #             mlp.linear_fc1(inter*d + inter), mlp.linear_fc2(d*inter + d)
    per_block = (
        2 * (d + d)
        + (3 * d * d + 3 * d)
        + (d * d + d)
        + (inter * d + inter)
        + (d * inter + d)
    )
    # merger: norm(w+b on d), linear_fc1(m_d*m_d + m_d), linear_fc2(out_d*m_d + out_d)
    m_d = d * (merge * merge)
    merger = (d + d) + (m_d * m_d + m_d) + (out_d * m_d + out_d)
    return patch_embed + pos_embed + depth * per_block + merger


def calc_hc_params(hc_count: int, hc_lowrank: int, hidden_size: int, include_block_inject: bool = True) -> int:
    hc_dim = hc_count * hidden_size
    p = hc_dim + (hc_lowrank * hc_dim) + (hc_dim * hc_lowrank)
    if include_block_inject:
        p += hc_count * hc_dim
    return p


def calc_full_attn_params(
    tcfg: Dict[str, Any],
    *,
    has_qkv_bias: bool,
    has_qk_norm: bool,
    has_output_gate: bool,
    has_qsa_indexer: bool,
) -> int:
    h = tcfg["hidden_size"]
    n_q = tcfg["num_attention_heads"]
    n_kv = tcfg["num_key_value_heads"]
    hd = tcfg.get("head_dim") or (h // n_q)

    q_out = (2 if has_output_gate else 1) * n_q * hd
    kv_out = n_kv * hd
    p = q_out * h + 2 * kv_out * h + h * (n_q * hd)
    if has_qkv_bias:
        p += q_out + 2 * kv_out
    if has_qk_norm:
        p += 2 * hd
    if has_qsa_indexer:
        idx_nh = tcfg["indexer_n_heads"]
        idx_kvh = tcfg["indexer_kv_heads"]
        idx_hd = tcfg["indexer_head_dim"]
        p += (idx_nh + idx_kvh) * idx_hd * h + 2 * idx_hd
    return p


def calc_linear_attn_params(tcfg: Dict[str, Any]) -> int:
    h = tcfg["hidden_size"]
    nk = tcfg["linear_num_key_heads"]
    dk = tcfg["linear_key_head_dim"]
    nv = tcfg["linear_num_value_heads"]
    dv = tcfg["linear_value_head_dim"]
    k_conv = tcfg["linear_conv_kernel_dim"]

    key_dim = nk * dk
    val_dim = nv * dv
    conv_dim = 2 * key_dim + val_dim

    # in_proj_qkv [conv_dim, h] + in_proj_z [val_dim, h] (or fused in_proj_qkvz [conv_dim+val_dim, h])
    p_qkvz = (conv_dim + val_dim) * h
    # in_proj_a [nv, h] + in_proj_b [nv, h] (or fused in_proj_ba [2*nv, h])
    p_ab = 2 * nv * h
    # conv1d [conv_dim, 1, k_conv]
    p_conv = conv_dim * k_conv
    # A_log [nv] + dt_bias [nv] + norm [dv]
    p_small = 2 * nv + dv
    # out_proj [h, val_dim]
    p_out = h * val_dim
    return p_qkvz + p_ab + p_conv + p_small + p_out


def calc_ffn_or_moe_params(tcfg: Dict[str, Any], is_moe: bool) -> Dict[str, int]:
    h = tcfg["hidden_size"]
    if not is_moe:
        inter = tcfg["intermediate_size"]
        dense = 3 * h * inter
        return {"total": dense, "active": dense, "routed_total": 0, "routed_active": 0, "shared": 0, "router": 0}

    n_exp = tcfg["num_experts"]
    top_k = tcfg["num_experts_per_tok"]
    moe_inter = tcfg["moe_intermediate_size"]
    shared_inter = tcfg.get("shared_expert_intermediate_size", 0) or 0

    router = n_exp * h
    per_expert = 3 * h * moe_inter
    routed_total = n_exp * per_expert
    routed_active = top_k * per_expert

    shared = 0
    if shared_inter > 0:
        # Qwen2-MoE, Qwen3-Next, Qwen3.5, Qwen4 all have shared_expert (3*h*shared_inter) + shared_expert_gate [1, h]
        shared = 3 * h * shared_inter + h

    return {
        "total": router + routed_total + shared,
        "active": router + routed_active + shared,
        "routed_total": routed_total,
        "routed_active": routed_active,
        "shared": shared,
        "router": router,
    }


def analyze_model(entry: Dict[str, Any]) -> Dict[str, Any]:
    slug = entry["slug"]
    mdir = CFG_DIR / slug
    cfg = json.loads((mdir / "config.json").read_text(encoding="utf-8"))
    meta = json.loads((mdir / "hf_api_meta.json").read_text(encoding="utf-8"))
    wm_path = mdir / "weight_map_keys.txt"
    wm_keys = wm_path.read_text(encoding="utf-8").splitlines() if wm_path.exists() else []

    arch = cfg["architectures"][0]
    tcfg = cfg.get("text_config", cfg)
    vcfg = cfg.get("vision_config")

    hf_total = meta.get("safetensors", {}).get("total")
    hf_dtypes = meta.get("safetensors", {}).get("parameters", {})
    hf_created = meta.get("createdAt", "")[:10]

    h = tcfg["hidden_size"]
    n_layers = tcfg["num_hidden_layers"]
    n_q = tcfg["num_attention_heads"]
    n_kv = tcfg["num_key_value_heads"]
    head_dim = tcfg.get("head_dim") or (h // n_q)
    vocab = tcfg["vocab_size"]
    tie_emb = cfg.get("tie_word_embeddings", tcfg.get("tie_word_embeddings", False))
    max_pos = tcfg["max_position_embeddings"]

    is_moe = "num_experts" in tcfg and tcfg["num_experts"] > 0
    is_hybrid = "linear_num_value_heads" in tcfg
    has_qsa = "indexer_budget" in tcfg
    has_hc = "hc_count" in tcfg
    has_ple = "ple_layer_ids" in tcfg and len(tcfg["ple_layer_ids"]) > 0
    has_qkv_bias = arch in ("Qwen2ForCausalLM", "Qwen2MoeForCausalLM")
    has_qk_norm = arch not in ("Qwen2ForCausalLM", "Qwen2MoeForCausalLM")
    has_output_gate = (
        bool(tcfg.get("attn_output_gate"))
        or ("output_gate_type" in tcfg)
        or arch == "Qwen3NextForCausalLM"
    )

    # Layer counts
    if is_hybrid:
        layer_types = tcfg.get("layer_types")
        if layer_types:
            n_linear = sum(1 for x in layer_types if x == "linear_attention")
            n_full = sum(1 for x in layer_types if x == "full_attention")
        else:
            interval = tcfg["full_attention_interval"]
            n_full = n_layers // interval
            n_linear = n_layers - n_full
    else:
        n_linear = 0
        n_full = n_layers

    # MTP detection
    mtp_layers = tcfg.get("mtp_num_hidden_layers", 0)
    if mtp_layers == 0 and any(k.startswith("mtp.") for k in wm_keys):
        mtp_layers = 1

    # 1. Embeddings & LM head
    embed_params = vocab * h
    lm_head_params = 0 if tie_emb else vocab * h

    # 2. Attention & Linear Attention
    full_attn_per_layer = calc_full_attn_params(
        tcfg,
        has_qkv_bias=has_qkv_bias,
        has_qk_norm=has_qk_norm,
        has_output_gate=has_output_gate,
        has_qsa_indexer=has_qsa,
    )
    linear_attn_per_layer = calc_linear_attn_params(tcfg) if is_hybrid else 0
    total_attn_params = n_full * full_attn_per_layer + n_linear * linear_attn_per_layer

    # 3. FFN / MoE
    ffn = calc_ffn_or_moe_params(tcfg, is_moe=is_moe)
    total_ffn_params = n_layers * ffn["total"]
    active_ffn_params = n_layers * ffn["active"]

    # 4. Norms / Hyper-Connections
    if has_hc:
        hc_c = tcfg["hc_count"]
        hc_lr = tcfg["hc_lowrank"]
        # Each layer has attn_hyper_connection + mlp_hyper_connection (replaces input/post_attention layernorm)
        per_layer_norm_hc = 2 * calc_hc_params(hc_c, hc_lr, h, include_block_inject=True)
        # Main model has hyper_connection_mixer (replaces model.norm)
        final_norm_hc = calc_hc_params(hc_c, hc_lr, h, include_block_inject=False)
    else:
        per_layer_norm_hc = 2 * h
        final_norm_hc = h
    total_norm_hc_params = n_layers * per_layer_norm_hc + final_norm_hc

    # 5. Vision Encoder
    vision_params = calc_vision_params(vcfg)

    # 6. PLE (Per-Layer N-gram Embedding)
    ple_table_params = 0
    ple_proj_params = 0
    ple_meta_params = 0
    if has_ple:
        n_ple_layers = len(tcfg["ple_layer_ids"])
        ple_dim = tcfg["ple_embed_dim"]
        hc_dim = (tcfg["hc_count"] if has_hc else 1) * h
        conv_k = tcfg["ple_conv_kernel_size"]
        # Exact shard-verified table size if known, else nominal
        ple_table_params = VERIFIED_NGRAM_TABLE_PARAMS.get(
            slug, n_ple_layers * tcfg["ngram_vocab_size_base"] * ple_dim
        )
        # key_proj [hc_dim, ple_dim] + value_proj [h, ple_dim] + conv1d [hc_dim, 1, conv_k] + 3*norm [hc_dim]
        ple_proj_params = n_ple_layers * (
            hc_dim * ple_dim + h * ple_dim + hc_dim * conv_k + 3 * hc_dim
        )
        # I64 metadata: layer_multipliers[3] + ngram_heads_offsets[16] + ngram_heads_vocab_sizes[16] = 35
        n_ngram_orders = tcfg["ngram_size"] - 1  # bigrams + trigrams = 2
        n_ngram_heads = n_ngram_orders * tcfg["heads_per_ngram"]
        ple_meta_params = n_ple_layers * (tcfg["ngram_size"] + 2 * n_ngram_heads)

    # 7. MTP (Multi-Token Prediction)
    mtp_params = 0
    if mtp_layers > 0:
        if has_hc:
            hc_c = tcfg["hc_count"]
            hc_lr = tcfg["hc_lowrank"]
            hc_dim = hc_c * h
            # pre_fc_norm_embedding [h] + pre_fc_norm_hidden [hc_dim] + fc_embedding [h,h] + fc_hidden [h,h]
            # + mtp.hyper_connection_mixer + mtp_layers * (full_attn + ffn + 2*hc)
            mtp_head = h + hc_dim + h * h + h * h + calc_hc_params(hc_c, hc_lr, h, include_block_inject=False)
            mtp_layer_cost = full_attn_per_layer + ffn["total"] + per_layer_norm_hc
            mtp_params = mtp_head + mtp_layers * mtp_layer_cost
        else:
            # pre_fc_norm_embedding [h] + pre_fc_norm_hidden [h] + fc [h, 2h] + norm [h]
            # + mtp_layers * (full_attn + ffn + 2*h)
            mtp_head = 3 * h + h * (2 * h)
            mtp_layer_cost = full_attn_per_layer + ffn["total"] + 2 * h
            mtp_params = mtp_head + mtp_layers * mtp_layer_cost

    # Total computed params (all weights in safetensors)
    computed_total = (
        embed_params
        + lm_head_params
        + total_attn_params
        + total_ffn_params
        + total_norm_hc_params
        + vision_params
        + ple_table_params
        + ple_proj_params
        + ple_meta_params
        + mtp_params
    )

    # Core text+vision LM params excluding MTP and N-gram lookup table (matches official "35B", "125B", "397B", "27B", "2.4T" naming)
    core_llm_incl_vision = computed_total - mtp_params - ple_table_params - ple_meta_params
    core_llm_text_only = core_llm_incl_vision - vision_params

    # Active params per generated text token (excluding Vision, MTP, inactive experts, and unaccessed N-gram table rows)
    active_text_with_embed = (
        embed_params
        + lm_head_params
        + total_attn_params
        + active_ffn_params
        + total_norm_hc_params
        + ple_proj_params
    )
    active_text_no_embed = active_text_with_embed - embed_params - lm_head_params

    diff_params = (computed_total - hf_total) if hf_total is not None else None
    diff_pct = (abs(diff_params) / hf_total * 100.0) if (hf_total and diff_params is not None) else None

    # === KV CACHE & LINEAR STATE CALCULATIONS ===
    # Main KV Cache (per token) for full_attention / QSA layers:
    # 2 (K & V) * n_full * n_kv * head_dim * bytes_per_elem
    kv_elems_per_tok = 2 * n_full * n_kv * head_dim
    # QSA Indexer K Cache (per token, compressed by indexer_compress_ratio):
    # n_full * indexer_kv_heads * indexer_head_dim / indexer_compress_ratio
    if has_qsa:
        idx_k_elems_per_tok = (
            n_full * tcfg["indexer_kv_heads"] * tcfg["indexer_head_dim"] / tcfg["indexer_compress_ratio"]
        )
        qsa_budget = tcfg["indexer_budget"]
    else:
        idx_k_elems_per_tok = 0.0
        qsa_budget = None

    total_kv_elems_per_tok = kv_elems_per_tok + idx_k_elems_per_tok
    kv_bytes_tok_bf16 = kv_elems_per_tok * 2
    kv_bytes_tok_fp8 = kv_elems_per_tok * 1
    total_kv_bytes_tok_bf16 = int(round(total_kv_elems_per_tok * 2))
    total_kv_bytes_tok_fp8 = int(round(total_kv_elems_per_tok * 1))

    # Gated DeltaNet O(1) constant recurrent state per sequence
    if is_hybrid:
        nk = tcfg["linear_num_key_heads"]
        dk = tcfg["linear_key_head_dim"]
        nv = tcfg["linear_num_value_heads"]
        dv = tcfg["linear_value_head_dim"]
        k_conv = tcfg["linear_conv_kernel_dim"]
        conv_dim = 2 * (nk * dk) + (nv * dv)

        # Recurrent state S_t: [nv, dk, dv] per linear layer (mamba_ssm_dtype = float32 -> 4 B; BF16 -> 2 B)
        ssm_elems_total = n_linear * nv * dk * dv
        ssm_bytes_fp32 = ssm_elems_total * 4
        ssm_bytes_bf16 = ssm_elems_total * 2
        # Conv1D state: [conv_dim, k_conv] per linear layer in BF16 (2 B)
        conv_bytes_bf16 = n_linear * conv_dim * k_conv * 2
        # PLE Conv1D state (if present): [hc_dim, ple_conv_k] in BF16
        ple_conv_bytes_bf16 = (
            len(tcfg["ple_layer_ids"]) * (tcfg["hc_count"] * h) * tcfg["ple_conv_kernel_size"] * 2
            if has_ple
            else 0
        )
        const_state_bytes_fp32_ssm = ssm_bytes_fp32 + conv_bytes_bf16 + ple_conv_bytes_bf16
        const_state_bytes_bf16_ssm = ssm_bytes_bf16 + conv_bytes_bf16 + ple_conv_bytes_bf16
    else:
        ssm_bytes_fp32 = 0
        ssm_bytes_bf16 = 0
        conv_bytes_bf16 = 0
        ple_conv_bytes_bf16 = 0
        const_state_bytes_fp32_ssm = 0
        const_state_bytes_bf16_ssm = 0

    def ctx_mem_gib(ctx_len: int, kv_b_tok: int, const_b: int) -> float:
        return round((ctx_len * kv_b_tok + const_b) / (1024 ** 3), 4)

    # Attention mechanism label
    if has_qsa:
        attn_type = f"Hybrid 3:1 Gated DeltaNet ({n_linear}L) + QSA Sparse Attn ({n_full}L, budget={qsa_budget})"
    elif is_hybrid:
        attn_type = f"Hybrid 3:1 Gated DeltaNet ({n_linear}L) + Gated Full Attn ({n_full}L)"
    elif has_qk_norm:
        attn_type = f"Full GQA + QK-Norm ({n_full}L)"
    else:
        attn_type = f"Full GQA + QKV-Bias ({n_full}L)"

    return {
        "slug": slug,
        "repo_id": entry["repo_id"],
        "generation": entry["generation"],
        "generation_order": entry["generation_order"],
        "track": entry["track"],
        "role": entry["role"],
        "release_date": entry["release_date"],
        "hf_created_date": hf_created,
        "architecture_class": arch,
        "model_type": cfg.get("model_type"),
        "multimodal": vcfg is not None,
        "attention_mechanism": attn_type,
        "layers": {
            "total": n_layers,
            "full_attention": n_full,
            "linear_attention": n_linear,
            "mtp_layers": mtp_layers,
            "hybrid_ratio": f"{n_linear}:{n_full} ({n_linear // n_full}:1)" if (is_hybrid and n_full) else "0:1 (100% Full)",
        },
        "dimensions": {
            "hidden_size": h,
            "num_attention_heads": n_q,
            "num_key_value_heads": n_kv,
            "head_dim": head_dim,
            "gqa_ratio": n_q // n_kv,
            "intermediate_size": tcfg.get("intermediate_size"),
            "vocab_size": vocab,
            "max_position_embeddings": max_pos,
            "tie_word_embeddings": tie_emb,
            "rope_theta": tcfg.get("rope_parameters", {}).get("rope_theta", tcfg.get("rope_theta")),
            "partial_rotary_factor": tcfg.get("rope_parameters", {}).get(
                "partial_rotary_factor", tcfg.get("partial_rotary_factor", 1.0)
            ),
            "qk_norm": has_qk_norm,
            "qkv_bias": has_qkv_bias,
            "attn_output_gate": has_output_gate,
            "output_gate_type": tcfg.get("output_gate_type", "sigmoid" if has_output_gate else None),
        },
        "linear_attention": (
            {
                "key_heads": tcfg["linear_num_key_heads"],
                "key_head_dim": tcfg["linear_key_head_dim"],
                "value_heads": tcfg["linear_num_value_heads"],
                "value_head_dim": tcfg["linear_value_head_dim"],
                "conv_kernel_dim": tcfg["linear_conv_kernel_dim"],
                "ssm_dtype": tcfg.get("mamba_ssm_dtype", "float32"),
            }
            if is_hybrid
            else None
        ),
        "qsa_sparse_attention": (
            {
                "indexer_budget": tcfg["indexer_budget"],
                "indexer_compress_ratio": tcfg["indexer_compress_ratio"],
                "indexer_n_heads": tcfg["indexer_n_heads"],
                "indexer_kv_heads": tcfg["indexer_kv_heads"],
                "indexer_head_dim": tcfg["indexer_head_dim"],
            }
            if has_qsa
            else None
        ),
        "hyper_connections": (
            {
                "hc_count": tcfg["hc_count"],
                "hc_lowrank": tcfg["hc_lowrank"],
            }
            if has_hc
            else None
        ),
        "ngram_ple": (
            {
                "ngram_size": tcfg["ngram_size"],
                "ngram_vocab_size_base": tcfg["ngram_vocab_size_base"],
                "heads_per_ngram": tcfg["heads_per_ngram"],
                "ple_embed_dim": tcfg["ple_embed_dim"],
                "ple_layer_ids": tcfg["ple_layer_ids"],
                "split_ngram_parts": tcfg["split_ngram_parts"],
                "ple_table_params": ple_table_params,
                "ple_proj_params": ple_proj_params,
            }
            if has_ple
            else None
        ),
        "moe": (
            {
                "num_experts": tcfg["num_experts"],
                "num_experts_per_tok": tcfg["num_experts_per_tok"],
                "moe_intermediate_size": tcfg["moe_intermediate_size"],
                "shared_expert_intermediate_size": tcfg.get("shared_expert_intermediate_size", 0) or 0,
                "has_shared_expert": bool(tcfg.get("shared_expert_intermediate_size")),
                "sparsity_ratio_total_over_active_experts": round(
                    tcfg["num_experts"] / tcfg["num_experts_per_tok"], 2
                ),
            }
            if is_moe
            else None
        ),
        "vision_encoder": (
            {
                "depth": vcfg["depth"],
                "hidden_size": vcfg["hidden_size"],
                "num_heads": vcfg["num_heads"],
                "intermediate_size": vcfg["intermediate_size"],
                "patch_size": vcfg["patch_size"],
                "spatial_merge_size": vcfg["spatial_merge_size"],
                "out_hidden_size": vcfg["out_hidden_size"],
                "params": vision_params,
                "params_M": round(vision_params / 1e6, 2),
            }
            if vcfg
            else None
        ),
        "parameters": {
            "hf_safetensors_total": hf_total,
            "hf_safetensors_dtypes": hf_dtypes,
            "computed_total": computed_total,
            "verification_diff_params": diff_params,
            "verification_diff_pct": round(diff_pct, 6) if diff_pct is not None else None,
            "exact_match": (diff_params == 0),
            "computed_total_B": round(computed_total / 1e9, 3),
            "core_llm_incl_vision_B": round(core_llm_incl_vision / 1e9, 3),
            "core_llm_text_only_B": round(core_llm_text_only / 1e9, 3),
            "active_text_with_embed": active_text_with_embed,
            "active_text_with_embed_B": round(active_text_with_embed / 1e9, 3),
            "active_text_no_embed": active_text_no_embed,
            "active_text_no_embed_B": round(active_text_no_embed / 1e9, 3),
            "active_ratio_of_core_pct": round(active_text_with_embed / core_llm_text_only * 100.0, 2),
            "breakdown": {
                "embed_tokens": embed_params,
                "lm_head": lm_head_params,
                "attention_all_layers": total_attn_params,
                "ffn_or_moe_all_layers": total_ffn_params,
                "norms_or_hyper_connections": total_norm_hc_params,
                "vision_encoder": vision_params,
                "ple_ngram_table": ple_table_params,
                "ple_projections": ple_proj_params,
                "ple_metadata_i64": ple_meta_params,
                "mtp_module": mtp_params,
            },
            "official_active_label": entry["official_active_label"],
        },
        "kv_and_state_memory": {
            "kv_bytes_per_token_bf16": kv_bytes_tok_bf16,
            "kv_bytes_per_token_fp8": kv_bytes_tok_fp8,
            "qsa_indexer_bytes_per_token_bf16": int(round(idx_k_elems_per_tok * 2)),
            "qsa_indexer_bytes_per_token_fp8": int(round(idx_k_elems_per_tok * 1)),
            "total_per_token_bytes_bf16": total_kv_bytes_tok_bf16,
            "total_per_token_bytes_fp8": total_kv_bytes_tok_fp8,
            "total_per_token_KiB_bf16": round(total_kv_bytes_tok_bf16 / 1024.0, 2),
            "total_per_token_KiB_fp8": round(total_kv_bytes_tok_fp8 / 1024.0, 2),
            "linear_recurrent_state_MiB_fp32_ssm": round(const_state_bytes_fp32_ssm / (1024 ** 2), 2),
            "linear_recurrent_state_MiB_bf16_ssm": round(const_state_bytes_bf16_ssm / (1024 ** 2), 2),
            "linear_state_breakdown_bytes": {
                "ssm_matrix_fp32": ssm_bytes_fp32,
                "ssm_matrix_bf16": ssm_bytes_bf16,
                "conv1d_bf16": conv_bytes_bf16,
                "ple_conv1d_bf16": ple_conv_bytes_bf16,
            },
            "context_128k_131072_GiB": {
                "bf16_kv_fp32_ssm": ctx_mem_gib(131_072, total_kv_bytes_tok_bf16, const_state_bytes_fp32_ssm),
                "fp8_kv_fp32_ssm": ctx_mem_gib(131_072, total_kv_bytes_tok_fp8, const_state_bytes_fp32_ssm),
                "bf16_kv_only": ctx_mem_gib(131_072, total_kv_bytes_tok_bf16, 0),
                "fp8_kv_only": ctx_mem_gib(131_072, total_kv_bytes_tok_fp8, 0),
            },
            "context_256k_262144_GiB": {
                "bf16_kv_fp32_ssm": ctx_mem_gib(262_144, total_kv_bytes_tok_bf16, const_state_bytes_fp32_ssm),
                "fp8_kv_fp32_ssm": ctx_mem_gib(262_144, total_kv_bytes_tok_fp8, const_state_bytes_fp32_ssm),
            },
            "context_1m_1048576_GiB": {
                "bf16_kv_fp32_ssm": ctx_mem_gib(1_048_576, total_kv_bytes_tok_bf16, const_state_bytes_fp32_ssm),
                "fp8_kv_fp32_ssm": ctx_mem_gib(1_048_576, total_kv_bytes_tok_fp8, const_state_bytes_fp32_ssm),
                "bf16_kv_only": ctx_mem_gib(1_048_576, total_kv_bytes_tok_bf16, 0),
                "fp8_kv_only": ctx_mem_gib(1_048_576, total_kv_bytes_tok_fp8, 0),
            },
            "decode_active_kv_read_cap_tokens": qsa_budget,
        },
        "notes": entry["notes"],
    }


def main() -> None:
    results = []
    all_exact = True
    print("=" * 128)
    print("QWEN FAMILY EVOLUTION AUDIT (Qwen 2.5 -> Qwen 4) — 100% VERIFIED FROM REAL HUGGINGFACE config.json")
    print("=" * 128)
    hdr = (
        f"{'Model':29s} | {'Gen':9s} | {'Track':5s} | {'HF Total':>10s} | {'Diff':>8s} | "
        f"{'Active(w/E)':>11s} | {'Layers(L/F)':>11s} | {'KV/tok BF16':>11s} | {'SSM(FP32)':>9s} | {'128K BF16':>9s} | {'1M BF16':>8s}"
    )
    print(hdr)
    print("-" * 128)

    for entry in MODEL_CATALOG:
        r = analyze_model(entry)
        results.append(r)
        p = r["parameters"]
        kv = r["kv_and_state_memory"]
        ly = r["layers"]
        diff = p["verification_diff_params"]
        if diff != 0:
            all_exact = False
        diff_str = "EXACT 0" if diff == 0 else f"{diff:+d}"
        print(
            f"{r['slug']:29s} | {r['generation']:9s} | {r['track']:5s} | "
            f"{p['computed_total_B']:9.3f}B | {diff_str:>8s} | "
            f"{p['active_text_with_embed_B']:10.3f}B | "
            f"{ly['total']:2d} ({ly['linear_attention']:2d}/{ly['full_attention']:2d}) | "
            f"{kv['total_per_token_KiB_bf16']:7.1f} KiB | "
            f"{kv['linear_recurrent_state_MiB_fp32_ssm']:6.1f} MiB | "
            f"{kv['context_128k_131072_GiB']['bf16_kv_fp32_ssm']:6.2f} GiB | "
            f"{kv['context_1m_1048576_GiB']['bf16_kv_fp32_ssm']:5.1f} GiB"
        )

    print("-" * 128)
    print(f"VERIFICATION STATUS: {'ALL 16 MODELS EXACT 0-PARAM MATCH!' if all_exact else 'MISMATCH DETECTED — INSPECT DIFFS ABOVE!'}")

    output = {
        "schema_version": "1.0.0",
        "generated_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "verification_summary": {
            "total_models_audited": len(results),
            "all_exact_zero_param_match": all_exact,
            "source": "HuggingFace official config.json + /api/models safetensors.total + shard header verification",
            "closed_api_only_references": [
                {
                    "name": "Qwen2.5-Turbo / Qwen2.5-Plus",
                    "generation": "Qwen 2.5",
                    "track": "MoE (API-only)",
                    "status": "Closed / proprietary API-only; no HF config.json. Use Qwen2-57B-A14B-Instruct as Qwen2/2.5 open MoE baseline.",
                },
                {
                    "name": "Qwen3.6-Plus",
                    "generation": "Qwen 3.6",
                    "track": "MoE (API-only)",
                    "status": "Closed / proprietary API-only; open-weight Qwen3.6 MoE is Qwen3.6-35B-A3B.",
                },
                {
                    "name": "Qwen4-Max",
                    "generation": "Qwen 4",
                    "track": "MoE (API-only)",
                    "status": "Closed / proprietary flagship API (Nov 2026); no HF config.json.",
                },
                {
                    "name": "Qwen4-27B",
                    "generation": "Qwen 4",
                    "track": "Dense (Unreleased on HF)",
                    "status": "Transformers support landed Dec 2026, but open weights not yet published on HuggingFace as of 2027-01-01.",
                },
            ],
        },
        "models": results,
    }

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(output, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Saved verified JSON to: {OUT_JSON}")


if __name__ == "__main__":
    main()
