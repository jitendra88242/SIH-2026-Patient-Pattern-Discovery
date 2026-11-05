"""Tests for evaluation results and reporting (Phase 6 / Gate 6)."""
from pathlib import Path
import json
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]


def test_metrics_json_exists_and_complete():
    metrics_path = ROOT / "reports" / "results" / "metrics.json"
    assert metrics_path.exists(), "metrics.json must exist"

    with open(metrics_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    manifest = data["manifest"]
    assert "run_mode" in manifest
    assert "n_perm_completed" in manifest
    assert manifest["n_perm_completed"] >= 20
    assert "n_boot_completed" in manifest

    assert "baseline_comparison" in data
    assert "evaluations" in data
    assert "ablations" in data
    assert "sensitivity" in data
    assert "template_confound" in data


def test_results_md_traceability():
    results_md = ROOT / "reports" / "RESULTS.md"
    assert results_md.exists(), "RESULTS.md must exist"
    text = results_md.read_text(encoding="utf-8")

    metrics_path = ROOT / "reports" / "results" / "metrics.json"
    with open(metrics_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    best_ari = data["baseline_comparison"]["best_clustering_model_k10"]["specialty_ari"]
    best_purity = data["baseline_comparison"]["best_clustering_model_k10"]["specialty_purity"]

    # Verify key numbers appear in markdown
    assert f"{best_ari:.4f}" in text, f"ARI {best_ari:.4f} not found in RESULTS.md"
    assert f"{best_purity:.4f}" in text, f"Purity {best_purity:.4f} not found in RESULTS.md"
    assert "Template Confound Analysis" in text
    assert "POST-HOC" in text

