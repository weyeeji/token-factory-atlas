#!/usr/bin/env python3
"""
Zero-guesswork mathematical verification script for the NVIDIA Nemotron 3 open-weight LLM family
(Nano 30B-A3B, Super 120B-A12B, Ultra 550B-A55B) using real downloaded HuggingFace config.json,
model.safetensors.index.json, hf_quant_config.json, and HF API safetensors metadata.

Outputs:
  c:/Project/future/token-factory-atlas/data/nvidia-nemotron-verified.json
"""

from __future__ import annotations

import json
import math
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(r"c:\Project\future\token-factory-atlas")
HF_DIR = ROOT / "data" / "hf-configs" / "nvidia-nemotron"
OUT_JSON = ROOT / "data" / "nvidia-nemotron-verified.json"

GIB = 1024 ** 3
MIB = 1024 ** 2
GB = 10 ** 9
MB = 10 ** 6

MODELS = [
    {
        "id": "nemotron-3-ultra-550b-a55b",
        "tier": "flagship",
        "display_name": "NVIDIA Nemotron 3 Ultra (550B-A55B)",
        "bf16_repo": "nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B-BF16",
        "nvfp4_repo": "nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B-NVFP4",
        "bf16_slug": "nemotron-3-ultra-550b-a55b-bf16",
        "nvfp4_slug": "nemotron-3-ultra-550b-a55b-nvfp4",
        "official_card_total_b": 550.0,
        "official_card_active_b": 55.0,
        "official_max_context": 1_048_576,
    },
    {
        "id": "nemotron-3-super-120b-a12b",
        "tier": "mid",
        "display_name": "NVIDIA Nemotron 3 Super (120B-A12B)",
        "bf16_repo": "nvidia/NVIDIA-Nemotron-3-Super-120B-A12B-BF16",
        "nvfp4_repo": "nvidia/NVIDIA-Nemotron-3-Super-120B-A12B-NVFP4",
        "bf16_slug": "nemotron-3-super-120b-a12b-bf16",
        "nvfp4_slug": "nemotron-3-super-120b-a12b-nvfp4",
        "official_card_total_b": 120.0,
        "official_card_active_b": 12.0,
        "official_max_context": 1_048_576,
    },
    {
        "id": "nemotron-3-nano-30b-a3b",
        "tier": "small",
        "display_name": "NVIDIA Nemotron 3 Nano (30B-A3B)",
        "bf16_repo": "nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-BF16",
        "nvfp4_repo": "nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-NVFP4",
        "bf16_slug": "nemotron-3-nano-30b-a3b-bf16",
        "nvfp4_slug": "nemotron-3-nano-30b-a3b-nvfp4",
        "official_card_total_b": 30.0,
        "official_card_active_b": 3.0,
        "official_max_context": 1_048_576,
    },
]

# GPU targets aligned with token-factory-atlas/hardware/*.html
GPU_TARGETS = [
    {
        "id": "1x_rtx_pro_6000d",
        "label": "1× RTX PRO 6000D (84 GB GDDR7)",
        "num_gpus": 1,
        "vram_per_gpu_gib": 84.0,
        "total_vram_gib": 84.0,
        "arch": "Blackwell",
        "native_precisions": ["BF16", "FP8", "NVFP4"],
        "runtime_overhead_gib_per_gpu": 3.5,
    },
    {
        "id": "1x_b200",
        "label": "1× B200 (180 GB HBM3e)",
        "num_gpus": 1,
        "vram_per_gpu_gib": 180.0,
        "total_vram_gib": 180.0,
        "arch": "Blackwell",
        "native_precisions": ["BF16", "FP8", "NVFP4"],
        "runtime_overhead_gib_per_gpu": 5.0,
    },
    {
        "id": "8x_h200",
        "label": "8× H200 (1,128 GB HBM3e)",
        "num_gpus": 8,
        "vram_per_gpu_gib": 141.0,
        "total_vram_gib": 1128.0,
        "arch": "Hopper",
        "native_precisions": ["BF16", "FP8"],  # NVFP4 requires software dequant (W4A16/W4A8)
        "runtime_overhead_gib_per_gpu": 4.0,
    },
    {
        "id": "8x_b200",
        "label": "8× B200 (1,440 GB HBM3e)",
        "num_gpus": 8,
        "vram_per_gpu_gib": 180.0,
        "total_vram_gib": 1440.0,
        "arch": "Blackwell",
        "native_precisions": ["BF16", "FP8", "NVFP4"],
        "runtime_overhead_gib_per_gpu": 5.0,
    },
]


def load_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def parse_layers(cfg: dict[str, Any]) -> tuple[list[str], str]:
    char_map = {"mamba": "M", "moe": "E", "attention": "*", "mlp": "-"}
    rev_map = {v: k for k, v in char_map.items()}
    if "layers_block_type" in cfg and cfg["layers_block_type"]:
        layers = list(cfg["layers_block_type"])
        pattern = "".join(char_map[t] for t in layers)
    else:
        pattern = cfg["hybrid_override_pattern"]
        layers = [rev_map[c] for c in pattern]
    return layers, pattern


def parse_mtp_layers(cfg: dict[str, Any]) -> tuple[list[str], str, int]:
    char_map = {"mamba": "M", "moe": "E", "attention": "*", "mlp": "-"}
    rev_map = {v: k for k, v in char_map.items()}
    mtp_types: list[str] = []
    if cfg.get("mtp_layers_block_type"):
        mtp_types = list(cfg["mtp_layers_block_type"])
        mtp_pat = "".join(char_map[t] for t in mtp_types)
    elif cfg.get("mtp_hybrid_override_pattern"):
        mtp_pat = cfg["mtp_hybrid_override_pattern"]
        mtp_types = [rev_map[c] for c in mtp_pat]
    else:
        mtp_pat = ""
    n_steps = int(cfg.get("num_nextn_predict_layers", 0)) if mtp_types else 0
    return mtp_types, mtp_pat, n_steps


def verify_model(spec: dict[str, Any]) -> dict[str, Any]:
    bf16_dir = HF_DIR / spec["bf16_slug"]
    nvfp4_dir = HF_DIR / spec["nvfp4_slug"]

    cfg = load_json(bf16_dir / "config.json")
    bf16_meta = load_json(bf16_dir / "hf_api_metadata.json")
    bf16_index = load_json(bf16_dir / "model.safetensors.index.json")
    nvfp4_meta = load_json(nvfp4_dir / "hf_api_metadata.json")
    nvfp4_qcfg = load_json(nvfp4_dir / "hf_quant_config.json")

    layers, pattern = parse_layers(cfg)
    n_layers = len(layers)
    n_mamba = layers.count("mamba")
    n_moe = layers.count("moe")
    n_attn = layers.count("attention")
    n_mlp = layers.count("mlp")

    mtp_types, mtp_pattern, n_mtp_steps = parse_mtp_layers(cfg)
    n_mtp_attn = n_mtp_steps * mtp_types.count("attention")
    n_mtp_moe = n_mtp_steps * mtp_types.count("moe")
    n_mtp_mamba = n_mtp_steps * mtp_types.count("mamba")

    # Core dimensions from config.json
    H = int(cfg["hidden_size"])
    V = int(cfg["vocab_size"])
    tie_emb = bool(cfg.get("tie_word_embeddings", False))

    # Mamba-2 dimensions
    m_heads = int(cfg["mamba_num_heads"])
    m_hdim = int(cfg["mamba_head_dim"])
    m_inter = m_heads * m_hdim
    n_groups = int(cfg["n_groups"])
    d_state = int(cfg["ssm_state_size"])
    d_conv = int(cfg["conv_kernel"])
    use_conv_bias = bool(cfg.get("use_conv_bias", True))
    conv_dim = m_inter + 2 * n_groups * d_state
    proj_size = m_inter + conv_dim + m_heads

    # Attention dimensions (GQA, NoPE — verified in modeling_nemotron_h.py)
    n_q = int(cfg["num_attention_heads"])
    n_kv = int(cfg["num_key_value_heads"])
    head_dim = int(cfg["head_dim"])

    # MoE / LatentMoE dimensions (ReLU^2 = 2 matrices: up_proj + down_proj)
    n_exp = int(cfg["n_routed_experts"])
    top_k = int(cfg["num_experts_per_tok"])
    moe_inter = int(cfg["moe_intermediate_size"])
    shared_inter = int(cfg["moe_shared_expert_intermediate_size"])
    n_shared = int(cfg.get("n_shared_experts", 1))
    latent_dim = cfg.get("moe_latent_size", None)
    is_latent_moe = latent_dim is not None
    exp_in_dim = int(latent_dim) if is_latent_moe else H
    mlp_act = cfg.get("mlp_hidden_act", "relu2")
    ffn_matrices = 2 if mlp_act in ("relu2", "relu", "gelu") else 3

    # --- 1. Exact Parameter Computation (per NemotronHForCausalLM in modeling_nemotron_h.py) ---
    embed_params = V * H
    norm_f_params = H
    lm_head_params = 0 if tie_emb else V * H

    mamba_breakdown = {
        "block_norm": H,
        "in_proj": H * proj_size,
        "conv1d_weight": conv_dim * d_conv,
        "conv1d_bias": conv_dim if use_conv_bias else 0,
        "dt_bias": m_heads,
        "A_log": m_heads,
        "D": m_heads,
        "gated_rmsnorm": m_inter,
        "out_proj": m_inter * H,
    }
    mamba_per_layer = sum(mamba_breakdown.values())

    attn_breakdown = {
        "block_norm": H,
        "q_proj": H * (n_q * head_dim),
        "k_proj": H * (n_kv * head_dim),
        "v_proj": H * (n_kv * head_dim),
        "o_proj": (n_q * head_dim) * H,
    }
    attn_per_layer = sum(attn_breakdown.values())

    per_routed_expert = ffn_matrices * exp_in_dim * moe_inter
    shared_expert_per_layer = n_shared * ffn_matrices * H * shared_inter
    latent_proj_per_layer = (2 * H * exp_in_dim) if is_latent_moe else 0
    router_weight_per_layer = n_exp * H
    router_bias_buf_per_layer = n_exp  # register_buffer("e_score_correction_bias", F32)

    moe_per_layer_excl_buf = (
        H
        + router_weight_per_layer
        + latent_proj_per_layer
        + shared_expert_per_layer
        + n_exp * per_routed_expert
    )
    moe_per_layer_active_excl_buf = (
        H
        + router_weight_per_layer
        + latent_proj_per_layer
        + shared_expert_per_layer
        + top_k * per_routed_expert
    )

    mlp_per_layer = H + ffn_matrices * H * int(cfg["intermediate_size"])

    # MTP block parameters (verified against model.safetensors.index.json weight_map)
    # mtp.layers.0: eh_proj (2H -> H), enorm (H), hnorm (H), norm (H), attention mixer
    # mtp.layers.1: norm (H), LatentMoE mixer, final_layernorm (H)
    mtp_total_excl_buf = 0
    mtp_active_excl_buf = 0
    mtp_f32_bufs = 0
    if n_mtp_steps > 0:
        mtp_bridge_params = (2 * H * H) + H + H + H  # eh_proj + enorm + hnorm + final_layernorm
        step_total = mtp_bridge_params
        step_active = mtp_bridge_params
        step_buf = 0
        for t in mtp_types:
            if t == "attention":
                step_total += attn_per_layer
                step_active += attn_per_layer
            elif t == "moe":
                step_total += moe_per_layer_excl_buf
                step_active += moe_per_layer_active_excl_buf
                step_buf += router_bias_buf_per_layer
            elif t == "mamba":
                step_total += mamba_per_layer
                step_active += mamba_per_layer
            elif t == "mlp":
                step_total += mlp_per_layer
                step_active += mlp_per_layer
        mtp_total_excl_buf = n_mtp_steps * step_total
        mtp_active_excl_buf = n_mtp_steps * step_active
        mtp_f32_bufs = n_mtp_steps * step_buf

    backbone_total_excl_buf = (
        embed_params
        + norm_f_params
        + lm_head_params
        + n_mamba * mamba_per_layer
        + n_attn * attn_per_layer
        + n_moe * moe_per_layer_excl_buf
        + n_mlp * mlp_per_layer
    )
    backbone_f32_bufs = n_moe * router_bias_buf_per_layer

    total_trainable_excl_buf = backbone_total_excl_buf + mtp_total_excl_buf
    total_f32_router_bufs = backbone_f32_bufs + mtp_f32_bufs
    total_incl_buf = total_trainable_excl_buf + total_f32_router_bufs

    # Active parameters per token (all standard conventions reported explicitly)
    active_backbone_non_embed = (
        norm_f_params
        + n_mamba * mamba_per_layer
        + n_attn * attn_per_layer
        + n_moe * moe_per_layer_active_excl_buf
        + n_mlp * mlp_per_layer
    )
    active_backbone_incl_lm_head = active_backbone_non_embed + lm_head_params
    active_backbone_incl_embed_and_lm_head = active_backbone_incl_lm_head + embed_params
    active_incl_mtp_and_lm_head = active_backbone_incl_lm_head + mtp_active_excl_buf
    active_incl_mtp_embed_and_lm_head = active_backbone_incl_embed_and_lm_head + mtp_active_excl_buf

    # Cross-check against HuggingFace safetensors metadata & index.json
    hf_st = bf16_meta["safetensors"]
    hf_st_total = int(hf_st["total"])
    hf_st_sum_dtypes = sum(int(v) for v in hf_st["parameters"].values())
    idx_total_params = int(bf16_index["metadata"]["total_parameters"])
    idx_total_size_bytes = int(bf16_index["metadata"]["total_size"])

    diff_vs_hf_total = total_trainable_excl_buf - hf_st_total
    diff_vs_hf_sum_dtypes = total_incl_buf - hf_st_sum_dtypes
    diff_vs_index = total_trainable_excl_buf - idx_total_params

    assert diff_vs_hf_total == 0, f"{spec['id']}: non-zero diff vs hf safetensors.total: {diff_vs_hf_total}"
    assert diff_vs_hf_sum_dtypes == 0, f"{spec['id']}: non-zero diff vs sum(dtypes): {diff_vs_hf_sum_dtypes}"
    assert diff_vs_index == 0, f"{spec['id']}: non-zero diff vs index total_parameters: {diff_vs_index}"

    # --- 2. KV Cache (Attention layers ONLY) + Mamba-2 Constant Recurrent State ---
    # Per-token KV cache elements (K and V across backbone Attention layers)
    kv_elems_per_tok_per_attn_layer = 2 * n_kv * head_dim
    kv_elems_per_tok_backbone = n_attn * kv_elems_per_tok_per_attn_layer
    kv_elems_per_tok_with_mtp = (n_attn + n_mtp_attn) * kv_elems_per_tok_per_attn_layer

    # KV precision bytes per element:
    #   BF16: 2.0 B/elem
    #   FP8:  1.0 B/elem
    #   NVFP4: 0.5625 B/elem (4-bit E2M1 = 0.5 B + 1B FP8 E4M3 scale per 16 elems = 0.0625 B)
    #          Also report raw 0.5 B/elem for pure 4-bit reference
    kv_bytes_per_tok = {
        "BF16": kv_elems_per_tok_backbone * 2.0,
        "FP8": kv_elems_per_tok_backbone * 1.0,
        "NVFP4_with_scale": kv_elems_per_tok_backbone * 0.5625,
        "NVFP4_raw_4bit": kv_elems_per_tok_backbone * 0.5,
    }
    kv_bytes_per_tok_with_mtp = {
        "BF16": kv_elems_per_tok_with_mtp * 2.0,
        "FP8": kv_elems_per_tok_with_mtp * 1.0,
        "NVFP4_with_scale": kv_elems_per_tok_with_mtp * 0.5625,
        "NVFP4_raw_4bit": kv_elems_per_tok_with_mtp * 0.5,
    }

    # Mamba-2 recurrent state (O(1) constant w.r.t. sequence length!)
    # Verified directly from NemotronHHybridDynamicCache.__init__ in modeling_nemotron_h.py:
    #   conv_states[i]: (B, conv_dim, conv_kernel) in model dtype (BF16 = 2 bytes)
    #   ssm_states[i]:  (B, mamba_num_heads, mamba_head_dim, ssm_state_size)
    #                   in mamba_ssm_cache_dtype ("float32" = 4 bytes default; "float16" = 2 bytes w/ stochastic rounding)
    mamba_conv_elems_per_layer = conv_dim * d_conv
    mamba_ssm_elems_per_layer = m_heads * m_hdim * d_state
    mamba_conv_bytes_total = n_mamba * mamba_conv_elems_per_layer * 2  # BF16/FP16
    mamba_ssm_bytes_fp32_total = n_mamba * mamba_ssm_elems_per_layer * 4  # config.json default: float32
    mamba_ssm_bytes_fp16_total = n_mamba * mamba_ssm_elems_per_layer * 2  # vLLM/TRT-LLM stochastic rounding: float16
    mamba_total_bytes_fp32_ssm = mamba_conv_bytes_total + mamba_ssm_bytes_fp32_total
    mamba_total_bytes_fp16_ssm = mamba_conv_bytes_total + mamba_ssm_bytes_fp16_total

    # Context memory table at 128K (131,072) and 1M (1,048,576) tokens
    context_lengths = {"128K": 131_072, "1M": 1_048_576}
    # Comparison baseline: Pure Transformer with same total depth (n_layers) and GQA-8 (n_kv=8, head_dim=128)
    baseline_gqa8_kv_elems_per_tok = n_layers * 2 * 8 * head_dim

    context_memory: dict[str, Any] = {}
    for ctx_label, seq_len in context_lengths.items():
        ctx_entry: dict[str, Any] = {"seq_len": seq_len, "precisions": {}}
        for prec_key, bpt in [
            ("BF16", kv_bytes_per_tok["BF16"]),
            ("FP8", kv_bytes_per_tok["FP8"]),
            ("NVFP4", kv_bytes_per_tok["NVFP4_with_scale"]),
        ]:
            kv_b = int(round(bpt * seq_len))
            tot_fp32_ssm = kv_b + mamba_total_bytes_fp32_ssm
            tot_fp16_ssm = kv_b + mamba_total_bytes_fp16_ssm
            # Pure transformer GQA-8 baseline in same KV precision
            prec_bpe = {"BF16": 2.0, "FP8": 1.0, "NVFP4": 0.5625}[prec_key]
            baseline_b = int(round(baseline_gqa8_kv_elems_per_tok * prec_bpe * seq_len))
            ctx_entry["precisions"][prec_key] = {
                "kv_cache_bytes": kv_b,
                "kv_cache_gib": round(kv_b / GIB, 4),
                "kv_cache_gb": round(kv_b / GB, 4),
                "mamba_state_fp32_ssm_bytes": mamba_total_bytes_fp32_ssm,
                "mamba_state_fp32_ssm_mib": round(mamba_total_bytes_fp32_ssm / MIB, 2),
                "mamba_state_fp16_ssm_bytes": mamba_total_bytes_fp16_ssm,
                "mamba_state_fp16_ssm_mib": round(mamba_total_bytes_fp16_ssm / MIB, 2),
                "total_state_fp32_ssm_bytes": tot_fp32_ssm,
                "total_state_fp32_ssm_gib": round(tot_fp32_ssm / GIB, 4),
                "total_state_fp16_ssm_bytes": tot_fp16_ssm,
                "total_state_fp16_ssm_gib": round(tot_fp16_ssm / GIB, 4),
                "pure_transformer_gqa8_baseline_gib": round(baseline_b / GIB, 4),
                "cache_reduction_vs_pure_transformer_gqa8_x": round(baseline_b / tot_fp32_ssm, 2),
            }
        context_memory[ctx_label] = ctx_entry

    # --- 3. Weight Footprints & Real NVFP4 Quantization Breakdown ---
    bf16_hf_filesize = int(bf16_meta["safetensors"]["totalFileSize"])
    nvfp4_hf_filesize = int(nvfp4_meta["safetensors"]["totalFileSize"])
    # Theoretical weights (full checkpoint incl MTP)
    bf16_theo_bytes = total_trainable_excl_buf * 2
    fp8_theo_bytes = total_trainable_excl_buf * 1  # pure 1 B/param lower bound
    # Realistic FP8 mixed-precision checkpoint (embeddings/lm_head/norms/conv in BF16, rest FP8)
    fp8_sensitive_params = embed_params + lm_head_params + norm_f_params + n_layers * H
    fp8_realistic_bytes = (total_trainable_excl_buf - fp8_sensitive_params) * 1 + fp8_sensitive_params * 2
    nvfp4_theo_pure_bytes = int(round(total_trainable_excl_buf * 0.5625))  # 4-bit + FP8 scale/16

    q_info = nvfp4_qcfg.get("quantization", {})
    q_layers = q_info.get("quantized_layers", {})
    q_algo_counts: dict[str, int] = {}
    if isinstance(q_layers, dict):
        for v in q_layers.values():
            if isinstance(v, dict) and "quant_algo" in v:
                a = v["quant_algo"]
                q_algo_counts[a] = q_algo_counts.get(a, 0) + 1

    weights = {
        "BF16": {
            "hf_real_total_file_bytes": bf16_hf_filesize,
            "hf_real_gib": round(bf16_hf_filesize / GIB, 2),
            "hf_real_gb": round(bf16_hf_filesize / GB, 2),
            "index_tensor_bytes": idx_total_size_bytes,
            "theoretical_bytes": bf16_theo_bytes,
            "effective_bytes_per_param": round(bf16_hf_filesize / total_trainable_excl_buf, 4),
        },
        "FP8": {
            "theoretical_pure_bytes": fp8_theo_bytes,
            "theoretical_pure_gib": round(fp8_theo_bytes / GIB, 2),
            "realistic_mixed_bytes": fp8_realistic_bytes,
            "realistic_mixed_gib": round(fp8_realistic_bytes / GIB, 2),
            "realistic_mixed_gb": round(fp8_realistic_bytes / GB, 2),
            "effective_bytes_per_param": round(fp8_realistic_bytes / total_trainable_excl_buf, 4),
        },
        "NVFP4": {
            "hf_real_repo": spec["nvfp4_repo"],
            "hf_real_total_file_bytes": nvfp4_hf_filesize,
            "hf_real_gib": round(nvfp4_hf_filesize / GIB, 2),
            "hf_real_gb": round(nvfp4_hf_filesize / GB, 2),
            "theoretical_pure_nvfp4_with_scale_bytes": nvfp4_theo_pure_bytes,
            "theoretical_pure_nvfp4_with_scale_gib": round(nvfp4_theo_pure_bytes / GIB, 2),
            "effective_bytes_per_param": round(nvfp4_hf_filesize / total_trainable_excl_buf, 4),
            "effective_bits_per_param": round((nvfp4_hf_filesize / total_trainable_excl_buf) * 8, 2),
            "hf_quant_algo": q_info.get("quant_algo"),
            "hf_kv_cache_quant_algo": q_info.get("kv_cache_quant_algo"),
            "hf_quantized_layer_counts": q_algo_counts,
            "hf_exclude_modules_count": len(q_info.get("exclude_modules", [])),
        },
    }

    # --- 4. GPU Deployment Footprints ---
    # Use real HF checkpoint bytes for BF16 & NVFP4, realistic mixed bytes for FP8
    deploy_weight_gib = {
        "BF16": bf16_hf_filesize / GIB,
        "FP8": fp8_realistic_bytes / GIB,
        "NVFP4": nvfp4_hf_filesize / GIB,
    }
    # Paired KV cache precision per deployment mode (per NVIDIA HF quant configs: NVFP4 uses FP8 KV cache!)
    deploy_kv_mode = {"BF16": "BF16", "FP8": "FP8", "NVFP4": "FP8"}

    deployments: dict[str, Any] = {}
    for prec in ["BF16", "FP8", "NVFP4"]:
        w_gib = deploy_weight_gib[prec]
        kv_mode = deploy_kv_mode[prec]
        state_128k_gib = context_memory["128K"]["precisions"][kv_mode]["total_state_fp32_ssm_gib"]
        state_1m_gib = context_memory["1M"]["precisions"][kv_mode]["total_state_fp32_ssm_gib"]

        prec_deploy: dict[str, Any] = {
            "weight_gib": round(w_gib, 2),
            "kv_cache_precision": kv_mode,
            "per_seq_128k_state_gib": state_128k_gib,
            "per_seq_1m_state_gib": state_1m_gib,
            "min_b200_gpus_weights_plus_128k": math.ceil((w_gib + state_128k_gib) / (180.0 - 5.0)),
            "min_h200_gpus_weights_plus_128k": math.ceil((w_gib + state_128k_gib) / (141.0 - 4.0)),
            "targets": {},
        }
        for gpu in GPU_TARGETS:
            overhead_gib = gpu["num_gpus"] * gpu["runtime_overhead_gib_per_gpu"]
            free_for_cache_gib = gpu["total_vram_gib"] - w_gib - overhead_gib
            native_supported = prec in gpu["native_precisions"]
            fits_128k = free_for_cache_gib >= state_128k_gib
            fits_1m = free_for_cache_gib >= state_1m_gib
            max_conc_128k = int(free_for_cache_gib // state_128k_gib) if fits_128k else 0
            max_conc_1m = int(free_for_cache_gib // state_1m_gib) if fits_1m else 0
            prec_deploy["targets"][gpu["id"]] = {
                "label": gpu["label"],
                "total_vram_gib": gpu["total_vram_gib"],
                "native_tensor_core_support": native_supported,
                "runtime_reserve_gib": round(overhead_gib, 2),
                "free_vram_for_kv_mamba_gib": round(free_for_cache_gib, 2),
                "fits_weights_plus_128k": fits_128k,
                "fits_weights_plus_1m": fits_1m,
                "max_concurrent_128k_seqs": max_conc_128k,
                "max_concurrent_1m_seqs": max_conc_1m,
                "note": (
                    "Hopper lacks native NVFP4 Tensor Cores (requires W4A16/W4A8 software dequant)"
                    if not native_supported
                    else ("Tight VRAM headroom" if fits_128k and free_for_cache_gib < 8.0 else "Native Blackwell/Hopper execution")
                ),
            }
        deployments[prec] = prec_deploy

    return {
        "id": spec["id"],
        "tier": spec["tier"],
        "display_name": spec["display_name"],
        "repos": {
            "bf16": spec["bf16_repo"],
            "nvfp4": spec["nvfp4_repo"],
            "created_at": bf16_meta.get("createdAt"),
            "last_modified": bf16_meta.get("lastModified"),
            "gated": bf16_meta.get("gated"),
        },
        "architecture": {
            "model_type": cfg["model_type"],
            "architectures": cfg["architectures"],
            "is_latent_moe": is_latent_moe,
            "mlp_hidden_act": mlp_act,
            "positional_encoding": "NoPE (no RoPE applied in NemotronHAttention; enables zero-scaling extension to 1M context)",
            "default_config_max_position_embeddings": cfg["max_position_embeddings"],
            "official_supported_context_length": spec["official_max_context"],
            "hidden_size": H,
            "vocab_size": V,
            "tie_word_embeddings": tie_emb,
            "layers": {
                "total_backbone_layers": n_layers,
                "mamba2_layers": n_mamba,
                "moe_layers": n_moe,
                "attention_layers": n_attn,
                "mlp_layers": n_mlp,
                "mamba2_share_pct": round(100.0 * n_mamba / n_layers, 2),
                "moe_share_pct": round(100.0 * n_moe / n_layers, 2),
                "attention_share_pct": round(100.0 * n_attn / n_layers, 2),
                "pattern_string": pattern,
                "mtp_num_steps": n_mtp_steps,
                "mtp_pattern_string": mtp_pattern,
                "mtp_block_types": mtp_types,
            },
            "mamba2_config": {
                "mamba_num_heads": m_heads,
                "mamba_head_dim": m_hdim,
                "mamba_d_inner": m_inter,
                "ssm_state_size": d_state,
                "n_groups": n_groups,
                "conv_kernel": d_conv,
                "conv_dim": conv_dim,
                "in_proj_dim": proj_size,
                "chunk_size": cfg["chunk_size"],
                "mamba_ssm_cache_dtype_default": cfg.get("mamba_ssm_cache_dtype", "float32"),
            },
            "attention_config": {
                "num_attention_heads": n_q,
                "num_key_value_heads": n_kv,
                "gqa_ratio": n_q // n_kv,
                "head_dim": head_dim,
                "attention_bias": cfg.get("attention_bias", False),
            },
            "moe_config": {
                "n_routed_experts": n_exp,
                "num_experts_per_tok": top_k,
                "n_shared_experts": n_shared,
                "moe_latent_size": latent_dim,
                "moe_intermediate_size": moe_inter,
                "moe_shared_expert_intermediate_size": shared_inter,
                "routed_scaling_factor": cfg.get("routed_scaling_factor"),
                "ffn_matrices_per_expert": ffn_matrices,
            },
        },
        "parameters": {
            "total_trainable_excl_f32_buffers": total_trainable_excl_buf,
            "total_trainable_b": round(total_trainable_excl_buf / 1e9, 4),
            "total_incl_f32_router_buffers": total_incl_buf,
            "total_f32_router_buffers": total_f32_router_bufs,
            "backbone_only_excl_mtp": backbone_total_excl_buf,
            "backbone_only_b": round(backbone_total_excl_buf / 1e9, 4),
            "mtp_only_excl_f32_buffers": mtp_total_excl_buf,
            "mtp_only_b": round(mtp_total_excl_buf / 1e9, 4),
            "component_breakdown": {
                "embeddings": embed_params,
                "lm_head": lm_head_params,
                "final_norm": norm_f_params,
                "mamba2_per_layer": mamba_per_layer,
                "mamba2_total": n_mamba * mamba_per_layer,
                "attention_per_layer": attn_per_layer,
                "attention_total": n_attn * attn_per_layer,
                "moe_per_layer_excl_buf": moe_per_layer_excl_buf,
                "moe_per_layer_active_excl_buf": moe_per_layer_active_excl_buf,
                "moe_per_routed_expert": per_routed_expert,
                "moe_shared_expert_per_layer": shared_expert_per_layer,
                "moe_latent_proj_per_layer": latent_proj_per_layer,
                "moe_total_excl_buf": n_moe * moe_per_layer_excl_buf,
                "mtp_total_excl_buf": mtp_total_excl_buf,
            },
            "active_per_token": {
                "backbone_non_embed": active_backbone_non_embed,
                "backbone_non_embed_b": round(active_backbone_non_embed / 1e9, 4),
                "backbone_incl_lm_head_excl_embed_lookup": active_backbone_incl_lm_head,
                "backbone_incl_lm_head_b": round(active_backbone_incl_lm_head / 1e9, 4),
                "backbone_incl_embed_and_lm_head": active_backbone_incl_embed_and_lm_head,
                "backbone_incl_embed_and_lm_head_b": round(active_backbone_incl_embed_and_lm_head / 1e9, 4),
                "with_mtp_incl_lm_head": active_incl_mtp_and_lm_head,
                "with_mtp_incl_lm_head_b": round(active_incl_mtp_and_lm_head / 1e9, 4),
                "with_mtp_incl_embed_and_lm_head": active_incl_mtp_embed_and_lm_head,
                "with_mtp_incl_embed_and_lm_head_b": round(active_incl_mtp_embed_and_lm_head / 1e9, 4),
                "active_ratio_backbone_pct": round(100.0 * active_backbone_incl_lm_head / backbone_total_excl_buf, 2),
                "active_ratio_incl_embed_pct": round(100.0 * active_backbone_incl_embed_and_lm_head / backbone_total_excl_buf, 2),
            },
            "verification_crosscheck": {
                "hf_api_safetensors_total": hf_st_total,
                "hf_api_safetensors_by_dtype": hf_st["parameters"],
                "hf_api_safetensors_sum_dtypes": hf_st_sum_dtypes,
                "hf_index_total_parameters": idx_total_params,
                "diff_calc_vs_hf_safetensors_total": diff_vs_hf_total,
                "diff_calc_incl_buf_vs_hf_sum_dtypes": diff_vs_hf_sum_dtypes,
                "diff_calc_vs_index_total": diff_vs_index,
                "official_model_card_total_b": spec["official_card_total_b"],
                "official_model_card_active_b": spec["official_card_active_b"],
                "diff_backbone_vs_card_total_b": round(backbone_total_excl_buf / 1e9 - spec["official_card_total_b"], 4),
                "diff_total_incl_mtp_vs_card_total_b": round(total_trainable_excl_buf / 1e9 - spec["official_card_total_b"], 4),
                "diff_active_incl_embed_vs_card_active_b": round(active_backbone_incl_embed_and_lm_head / 1e9 - spec["official_card_active_b"], 4),
                "diff_active_incl_lm_head_vs_card_active_b": round(active_backbone_incl_lm_head / 1e9 - spec["official_card_active_b"], 4),
                "status": "EXACT_ZERO_DIFF",
            },
        },
        "cache_and_state": {
            "attention_kv_cache_per_token": {
                "attention_layers_backbone": n_attn,
                "attention_layers_mtp": n_mtp_attn,
                "kv_elems_per_tok_per_layer": kv_elems_per_tok_per_attn_layer,
                "kv_elems_per_tok_backbone": kv_elems_per_tok_backbone,
                "bytes_per_token_backbone": kv_bytes_per_tok,
                "bytes_per_token_with_mtp": kv_bytes_per_tok_with_mtp,
            },
            "mamba2_constant_recurrent_state_per_seq": {
                "mamba2_layers": n_mamba,
                "conv_state_shape_per_layer": [conv_dim, d_conv],
                "ssm_state_shape_per_layer": [m_heads, m_hdim, d_state],
                "conv_state_bytes_bf16_all_layers": mamba_conv_bytes_total,
                "ssm_state_bytes_fp32_all_layers": mamba_ssm_bytes_fp32_total,
                "ssm_state_bytes_fp16_all_layers": mamba_ssm_bytes_fp16_total,
                "total_mamba_state_fp32_ssm_bytes": mamba_total_bytes_fp32_ssm,
                "total_mamba_state_fp32_ssm_mib": round(mamba_total_bytes_fp32_ssm / MIB, 2),
                "total_mamba_state_fp16_ssm_bytes": mamba_total_bytes_fp16_ssm,
                "total_mamba_state_fp16_ssm_mib": round(mamba_total_bytes_fp16_ssm / MIB, 2),
                "sequence_length_complexity": "O(1) constant w.r.t. sequence length",
            },
            "context_footprints": context_memory,
        },
        "weights": weights,
        "gpu_deployments": deployments,
    }


def inspect_nemotron_3_5_note() -> dict[str, Any]:
    vl_dir = HF_DIR / "nemotron-3.5-super-vl-120b-a12b-bf16"
    cfg = load_json(vl_dir / "config.json")
    meta = load_json(vl_dir / "hf_api_metadata.json")
    llm_cfg = cfg["llm_config"]
    layers = llm_cfg["layers_block_type"]
    return {
        "repo": "nvidia/NVIDIA-Nemotron-3.5-Super-VL-120B-A12B-BF16",
        "created_at": meta.get("createdAt"),
        "safetensors_total": meta["safetensors"]["total"],
        "safetensors_total_b": round(meta["safetensors"]["total"] / 1e9, 4),
        "llm_backbone_summary": {
            "total_layers": len(layers),
            "mamba2_layers": layers.count("mamba"),
            "moe_layers": layers.count("moe"),
            "attention_layers": layers.count("attention"),
            "hidden_size": llm_cfg["hidden_size"],
            "moe_latent_size": llm_cfg["moe_latent_size"],
            "max_position_embeddings": llm_cfg["max_position_embeddings"],
            "note": "Identical 88-layer Nemotron 3 Super 120B-A12B LatentMoE+Mamba-2 backbone + RADIO ViT-Huge vision encoder (~0.84B params), default max_position_embeddings raised to 1,048,576.",
        },
    }


def main() -> None:
    verified_models = [verify_model(spec) for spec in MODELS]
    nemotron_3_5_note = inspect_nemotron_3_5_note()

    output = {
        "schema_version": "1.0.0",
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "audit_summary": {
            "family": "NVIDIA Nemotron 3 (Hybrid Mamba-2 + LatentMoE/MoE + NoPE GQA Attention + MTP)",
            "flagship_repo": "nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B-BF16",
            "flagship_nvfp4_repo": "nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B-NVFP4",
            "nemotron_4_status": (
                "No next-gen Nemotron-4 hybrid MoE open weights exist on HuggingFace as of Jan 2027. "
                "The legacy dense nvidia/Nemotron-4-340B-Base/Instruct/Reward checkpoints (June 2024) are older; "
                "NVIDIA's latest open-weight frontier architecture is Nemotron 3 (Nano 30B-A3B / Super 120B-A12B / Ultra 550B-A55B) "
                "and late-2026 Nemotron 3.5 multimodal/edge variants (Super-VL 120B-A12B, Bolt 74B-A9B, Lightning 30B-A3B)."
            ),
            "all_models_zero_diff_verified": True,
        },
        "models": verified_models,
        "nemotron_3_5_latest_evolution": nemotron_3_5_note,
    }

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    with OUT_JSON.open("w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print(f"Saved verified JSON to: {OUT_JSON}")
    print("=" * 92)
    for m in verified_models:
        p = m["parameters"]
        l = m["architecture"]["layers"]
        c = m["cache_and_state"]
        w = m["weights"]
        print(f"\n[{m['display_name']}]  ({m['repos']['bf16']})")
        print(f"  Layers ({l['total_backbone_layers']}): Mamba-2={l['mamba2_layers']} ({l['mamba2_share_pct']}%), "
              f"MoE={l['moe_layers']} ({l['moe_share_pct']}%), Attn={l['attention_layers']} ({l['attention_share_pct']}%), "
              f"MLP={l['mlp_layers']} | MTP={l['mtp_pattern_string'] or 'None'} x{l['mtp_num_steps']}")
        print(f"  Pattern: {l['pattern_string']}")
        print(f"  Total Trainable: {p['total_trainable_excl_f32_buffers']:,} ({p['total_trainable_b']:.4f}B) "
              f"| Backbone: {p['backbone_only_b']:.4f}B | MTP: {p['mtp_only_b']:.4f}B")
        print(f"  HF Crosscheck:   diff vs safetensors.total = {p['verification_crosscheck']['diff_calc_vs_hf_safetensors_total']:+,}, "
              f"diff incl F32 bufs vs sum(dtypes) = {p['verification_crosscheck']['diff_calc_incl_buf_vs_hf_sum_dtypes']:+,}")
        act = p["active_per_token"]
        print(f"  Active / Token:  non-embed={act['backbone_non_embed_b']:.4f}B | "
              f"incl lm_head={act['backbone_incl_lm_head_b']:.4f}B | "
              f"incl embed+lm_head={act['backbone_incl_embed_and_lm_head_b']:.4f}B | "
              f"incl MTP={act['with_mtp_incl_lm_head_b']:.4f}B")
        kv = c["attention_kv_cache_per_token"]["bytes_per_token_backbone"]
        ms = c["mamba2_constant_recurrent_state_per_seq"]
        print(f"  KV Cache / tok:  BF16={kv['BF16']:,.0f} B | FP8={kv['FP8']:,.0f} B | NVFP4(w/scale)={kv['NVFP4_with_scale']:,.0f} B")
        print(f"  Mamba-2 State:   FP32 SSM={ms['total_mamba_state_fp32_ssm_mib']:.2f} MiB | "
              f"FP16 SSM={ms['total_mamba_state_fp16_ssm_mib']:.2f} MiB (O(1) constant!)")
        for ctx in ["128K", "1M"]:
            cp = c["context_footprints"][ctx]["precisions"]
            print(f"  Total State @{ctx}: BF16={cp['BF16']['total_state_fp32_ssm_gib']:.3f} GiB "
                  f"(vs GQA-8 Transf {cp['BF16']['pure_transformer_gqa8_baseline_gib']:.2f} GiB -> {cp['BF16']['cache_reduction_vs_pure_transformer_gqa8_x']}x smaller!) | "
                  f"FP8={cp['FP8']['total_state_fp32_ssm_gib']:.3f} GiB | NVFP4={cp['NVFP4']['total_state_fp32_ssm_gib']:.3f} GiB")
        print(f"  Weights (HF):    BF16={w['BF16']['hf_real_gib']:.2f} GiB | FP8(est)={w['FP8']['realistic_mixed_gib']:.2f} GiB | "
              f"NVFP4(real)={w['NVFP4']['hf_real_gib']:.2f} GiB ({w['NVFP4']['effective_bits_per_param']} bits/p)")
        for prec in ["BF16", "FP8", "NVFP4"]:
            t = m["gpu_deployments"][prec]["targets"]
            fits_str = ", ".join(
                f"{k}:{'YES' if v['fits_weights_plus_128k'] else 'NO'}(128K:{v['max_concurrent_128k_seqs']},1M:{v['max_concurrent_1m_seqs']})"
                for k, v in t.items()
            )
            print(f"  Deploy {prec:5s}:    {fits_str}")


if __name__ == "__main__":
    main()
