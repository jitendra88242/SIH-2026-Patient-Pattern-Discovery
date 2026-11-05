"""Tests for mandatory chief-complaint baseline (Phase 4 / Gate 4)."""
from pathlib import Path
import json

from src.baseline import (
    assign_complaint_category,
    normalize_cc_string,
    baseline_lexicon_sha256,
)

ROOT = Path(__file__).resolve().parents[1]


def test_baseline_deterministic_categories():
    assert assign_complaint_category("Severe chest pain and pressure") == "chest_pain"
    assert assign_complaint_category("Shortness of breath and wheezing") == "respiratory_dyspnea"
    assert assign_complaint_category("Right lower quadrant abdominal pain") == "abdominal_pain"
    assert assign_complaint_category("Chronic low back pain") == "musculoskeletal_back_joint"
    assert assign_complaint_category("Throbbing migraine headache") == "headache_neurologic"
    assert assign_complaint_category("") == "no_cc"
    assert assign_complaint_category(None) == "no_cc"
    assert assign_complaint_category("Unusual metabolic query xyz") == "other"


def test_normalize_cc_string():
    assert normalize_cc_string("Chest Pain!! ") == "chest pain"
    assert normalize_cc_string("") == "NO_CC"
    assert normalize_cc_string(None) == "NO_CC"


def test_baseline_hash_deterministic():
    h1 = baseline_lexicon_sha256()
    h2 = baseline_lexicon_sha256()
    assert len(h1) == 64
    assert h1 == h2


def test_baseline_metrics_file_valid():
    metrics_path = ROOT / "reports" / "results" / "baseline_metrics.json"
    assert metrics_path.exists(), "baseline_metrics.json should exist"
    with open(metrics_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    assert "manifest" in data
    assert "rule_baseline" in data
    assert "exact_cc_reference" in data
    assert "cc_kmeans_ablation" in data
    assert "test_representative" in data["rule_baseline"]

