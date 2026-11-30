"""Tests for out-of-sample pattern matching (Phase 7 / Gate 7)."""
from pathlib import Path
import pytest
import pandas as pd

from src.matcher import PatternMatcher, DISCLAIMER

ROOT = Path(__file__).resolve().parents[1]


def test_matcher_deterministic():
    matcher = PatternMatcher(ROOT / "models")
    res1 = matcher.match(
        chief_complaint="Severe chest pain radiating to left shoulder",
        hpi="Symptoms started 2 hours ago with diaphoresis and shortness of breath.",
        ros="Positive for chest pressure and fatigue.",
    )
    res2 = matcher.match(
        chief_complaint="Severe chest pain radiating to left shoulder",
        hpi="Symptoms started 2 hours ago with diaphoresis and shortness of breath.",
        ros="Positive for chest pressure and fatigue.",
    )

    assert res1["is_confident_match"] == res2["is_confident_match"]
    assert res1["best_cosine_similarity"] == res2["best_cosine_similarity"]
    assert res1["top_patterns"][0]["pattern_id"] == res2["top_patterns"][0]["pattern_id"]
    assert res1["disclaimer"] == DISCLAIMER


def test_matcher_rejects_empty_and_short_inputs():
    matcher = PatternMatcher(ROOT / "models")

    with pytest.raises(ValueError, match="At least one presentation field"):
        matcher.match("", "", "")

    with pytest.raises(ValueError, match="Input is too brief"):
        matcher.match("pain", "", "")

    with pytest.raises(ValueError, match="Input is too brief"):
        matcher.match("back", "pain", "")


def test_matcher_handles_very_long_input():
    matcher = PatternMatcher(ROOT / "models")
    long_hpi = "patient complains of severe discomfort and pain " * 500  # > 5000 chars
    res = matcher.match(chief_complaint="Chest pain", hpi=long_hpi)
    assert res["status"] in ("confident_match", "no_confident_match")
    assert len(res["top_patterns"]) == 3


def test_matcher_on_held_out_test_notes():
    matcher = PatternMatcher(ROOT / "models")
    feats = pd.read_csv(ROOT / "Data/processed/features_input.csv").fillna("")
    splits = pd.read_csv(ROOT / "Data/processed/splits.csv").fillna("")
    merged = feats.merge(splits, on="row_id")

    test_notes = merged[merged["split"] == "test"].head(20)
    assert len(test_notes) == 20

    conf_count = 0
    sims = []
    for _, row in test_notes.iterrows():
        res = matcher.match(
            chief_complaint=row["chief_complaint"],
            hpi=row["presentation_text"],
        )
        assert len(res["top_patterns"]) == 3
        assert "cosine_similarity" in res["top_patterns"][0]
        if res["is_confident_match"]:
            conf_count += 1
        sims.append(res["best_cosine_similarity"])

    # High percentage of confident matches expected on clinical notes
    assert conf_count >= 15, f"Expected majority confident matches, got {conf_count}/20"
    assert min(sims) > 0.0, "Cosine similarities should be positive in SVD space"



# --- Regression tests: term matching must be token-level, never substring ---
from src.matcher import find_matched_terms  # noqa: E402


def test_stopwords_do_not_match_clinical_terms():
    tokens = set("please see me about it on the day".split())
    terms = ["circumcision", "otitis", "congestion", "constipation", "concerns"]
    assert find_matched_terms(terms, tokens) == []


def test_whole_token_matches_only():
    tokens = {"congestion", "cough", "pain"}
    assert find_matched_terms(["congestion", "otitis", "pain"], tokens) == ["congestion", "pain"]
    # substring of a term must not match
    assert find_matched_terms(["congestive"], {"congest"}) == []


def test_short_tokens_ignored():
    assert find_matched_terms(["ros", "l4"], {"ro", "l4"}) == []


def test_matcher_output_has_no_stopword_matches():
    matcher = PatternMatcher(ROOT / "models")
    res = matcher.match(chief_complaint="please see me about it on the day")
    for p in res["top_patterns"]:
        assert not set(p["matched_terms"]) & {"circumcision", "otitis", "congestion"}
