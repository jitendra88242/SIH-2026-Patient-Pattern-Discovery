"""Everyday-English normalization + end-to-end matcher behaviour."""
from pathlib import Path

import pytest

from src.matcher import PatternMatcher
from src.normalize import normalize

ROOT = Path(__file__).resolve().parents[1]


def concepts(text, negated=False):
    return {c.concept for c in normalize(text).concepts if c.negated == negated}


@pytest.fixture(scope="module")
def matcher():
    return PatternMatcher(ROOT / "models")


@pytest.mark.parametrize("text,expected,term", [
    ("My chest hurts when I walk.", "chest pain", "chest pain"),
    ("I feel out of breath when climbing stairs.", "shortness of breath", "dyspnea"),
    ("I have a bad stomach ache on the right side.", "abdominal pain", "abdominal pain"),
    ("My stomach starts hurting after meals.", "abdominal pain", "abdominal pain"),
    ("I keep throwing up.", "vomiting", "vomiting"),
    ("I have a high temperature.", "fever", "fever"),
    ("My heart is beating fast.", "palpitations", "palpitations"),
    ("My throat hurts and I have a fever.", "sore throat", "sore throat"),
])
def test_everyday_phrases_map_to_clinical_terms(text, expected, term):
    n = normalize(text)
    assert expected in concepts(text)
    assert term in n.model_text.split() or term in n.model_text


def test_medical_terminology_still_recognised():
    assert "dyspnea" in concepts("Dyspnea on exertion with orthopnea")
    assert normalize("Substernal chest pressure").original == "Substernal chest pressure"


def test_negated_symptom_is_not_present():
    n = normalize("I have a cough but no fever.")
    assert "cough" in concepts("I have a cough but no fever.")
    assert "fever" in concepts("I have a cough but no fever.", negated=True)
    assert "fever" not in concepts("I have a cough but no fever.")
    assert "fever" not in n.model_text.lower()  # negated phrase removed, not added
    for t in ("She denies fever.", "No fever or chills.", "without any cough"):
        assert not concepts(t), t


def test_negation_does_not_leak_across_clauses():
    assert "chest pain" in concepts("No fever, but my chest hurts.")
    assert "fever" in concepts("No fever, but my chest hurts.", negated=True)


def test_feeling_sick_needs_context():
    assert "nausea" not in concepts("I feel sick of waiting")
    assert "nausea" in concepts("I feel sick after eating and my stomach hurts")


def test_pleuritic_needs_chest_reference():
    assert not any("pleuritic" in c for c in concepts("It hurts when I breathe deeply"))
    assert any("pleuritic" in c for c in concepts("Chest pain when I breathe deeply"))


def test_no_unsafe_substring_matching():
    assert not concepts("The coughdrop factory fevernova")  # not whole words
    assert not concepts("please see me about it on the day")


def test_empty_and_irrelevant_input():
    n = normalize("")
    assert n.model_text == "" and not n.concepts
    n = normalize("The weather is nice and I like football a lot")
    assert not n.concepts and n.model_text == n.original


def test_original_narrative_preserved():
    text = "My chest hurts when I walk. No fever."
    n = normalize(text)
    assert n.original == text
    assert normalize(text).original == text  # idempotent / non-mutating


def test_matcher_everyday_end_to_end(matcher):
    # Actual matcher output, not just normalization.
    for text in ("My chest hurts when I walk.",
                 "I have been coughing for four days.",
                 "My heart is beating fast and I feel dizzy."):
        res = matcher.match(chief_complaint=text)
        assert res["normalization"]["applied"] is True
        assert len(res["top_patterns"]) == 3
        assert res["best_cosine_similarity"] > 0
        assert res["top_patterns"][0]["cosine_similarity"] >= res["top_patterns"][1]["cosine_similarity"]


def test_normalization_changes_model_input_in_expected_direction(matcher):
    plain = matcher.match(chief_complaint="My heart is beating fast and I feel dizzy.")
    assert plain["top_patterns"][0]["display_name"].startswith("Pattern 5")  # cardiology-like cluster


def test_irrelevant_and_all_negated_input_is_not_confident(matcher):
    for text in ("The weather is nice and I like football a lot", "no fever no cough no pain at all today"):
        res = matcher.match(chief_complaint=text)
        assert res["is_confident_match"] is False
        assert res["status"] == "no_confident_match"


def test_empty_input_still_rejected(matcher):
    with pytest.raises(ValueError):
        matcher.match("", "", "")


def test_existing_medical_input_still_confident(matcher):
    res = matcher.match(
        chief_complaint="Substernal chest pressure and dyspnea on exertion",
        hpi="acute onset retrosternal chest tightness radiating to the left jaw with diaphoresis",
        ros="negative for fever, cough",
    )
    assert res["is_confident_match"] is True
    assert "fever" not in {t for p in res["top_patterns"] for t in p["matched_terms"]}
    assert res["disclaimer"]
