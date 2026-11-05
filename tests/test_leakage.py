"""Run with:  python -m pytest tests -q   (from the project root)"""
import re
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import dx_lexicon as L  # noqa: E402
import preprocess as P  # noqa: E402
import sections as S  # noqa: E402
from audit_dataset import static_import_check  # noqa: E402
from feature_inputs import ALLOWED_FEATURE_COLUMNS, build_feature_frame, verify_leakage_guards  # noqa: E402

FIXTURE = ROOT / "tests" / "fixtures" / "tiny_mtsamples.csv"
HIST = ("The patient reports symptoms that began several weeks ago and have progressively "
        "worsened with exertion and at night.")


def _records():
    return P.extract_all(P.load_raw(FIXTURE))


def test_no_record_is_dropped():
    raw = P.load_raw(FIXTURE)
    rec = P.extract_all(raw)
    assert len(rec) == len(raw)
    assert (rec.loc[~rec["usable"], "exclusion_reason"] != "").all()


def test_diagnosis_section_never_in_history():
    e = S.extract(f"CHIEF COMPLAINT:, Cough.,HISTORY OF PRESENT ILLNESS:, {HIST},"
                  "FINAL DIAGNOSIS:, Pneumonia of the right lower lobe.")
    assert "Pneumonia" not in e["presentation_text"]
    assert "Pneumonia" not in e["extended_text"]
    assert "Pneumonia" not in e["history_text"]
    assert e["dx_text"].startswith("Pneumonia")
    assert e["dx_tier"] == "Tier A"


def test_exam_plan_procedure_excluded_from_history():
    e = S.extract(f"HISTORY OF PRESENT ILLNESS:, {HIST},PHYSICAL EXAMINATION:, Crackles heard.,"
                  "PLAN:, Start antibiotics.,PROCEDURE:, Bronchoscopy.")
    for word in ("Crackles", "antibiotics", "Bronchoscopy"):
        assert word not in e["presentation_text"]
        assert word not in e["extended_text"]
        assert word not in e["history_text"]


def test_mixed_case_headers_parsed():
    e = S.extract(f"Chief Complaint: Back pain.\nHistory of Present Illness: {HIST}\nAssessment: Strain.")
    assert e["chief_complaint"] == "Back pain."
    assert e["dx_text"] == "Strain."


def test_combined_header_maps_to_history():
    assert S.canonical("PAST MEDICAL/SURGICAL HISTORY") == "PAST_HX"
    assert S.canonical("FAMILY/SOCIAL HISTORY") == "FAM_SOC"


def test_dx_priority_final_over_preop():
    e = S.extract("PREOPERATIVE DIAGNOSIS:, Tumor.,POSTOPERATIVE DIAGNOSIS:, Benign polyp.")
    assert e["dx_kind"] == "FINAL" and e["dx_text"] == "Benign polyp."


def test_no_header_note_is_flagged_not_parsed():
    rec = _records()
    assert (rec.loc[rec["n_headers"] == 0, "usable"] == False).all()  # noqa: E712


def test_feature_columns_exact_and_guards_pass_on_fixture():
    rec = _records()
    feats = build_feature_frame(rec[rec["usable"]])
    assert list(feats.columns) == ALLOWED_FEATURE_COLUMNS
    labels = rec.loc[rec["usable"], ["row_id", "dx_text"]]
    assert verify_leakage_guards(feats, labels) == []


def test_guard_detects_verbatim_diagnosis_copy():
    dx = "Congestive heart failure with reduced ejection fraction"
    feats = pd.DataFrame({"row_id": [1], "chief_complaint": ["x"],
                          "presentation_text": [f"Known {dx} since last year."],
                          "extended_text": [""]})
    labels = pd.DataFrame({"row_id": [1], "dx_text": [dx]})
    assert any("verbatim" in f for f in verify_leakage_guards(feats, labels))


def test_guard_detects_label_column_in_features():
    feats = pd.DataFrame({"row_id": [1], "chief_complaint": ["x"],
                          "presentation_text": ["y"], "extended_text": ["z"],
                          "specialty": ["Surgery"]})
    assert verify_leakage_guards(feats)


def test_dx_tiers():
    assert S.dx_tier("FINAL") == "Tier A"
    assert S.dx_tier("DIAGNOSIS") == "Tier A"
    assert S.dx_tier("PREOP") == "Tier B"
    assert S.dx_tier("IMPRESSION") == "Tier C"
    assert S.dx_tier("ASSESSMENT") == "Tier C"


def test_only_whitelisted_modules_import_lexicon():
    assert static_import_check(ROOT / "src") == []


def test_feature_module_has_no_label_imports():
    src = (ROOT / "src" / "feature_inputs.py").read_text(encoding="utf-8")
    assert "dx_lexicon" not in src and "import sections" not in src


def test_lexicon_maps_obvious_cases_and_ties():
    assert L.map_dx("Acute asthma exacerbation") == "respiratory"
    assert L.map_dx("Transient ischemic attack") == "neurological"
    assert L.map_dx("zzz unknown") == "UNMAPPED"
    assert L.map_dx("pneumonia and sepsis") == "AMBIGUOUS"


def test_real_processed_files_if_present():
    f, lab = ROOT / "Data/processed/features_input.csv", ROOT / "Data/processed/labels_heldout.csv"
    if not (f.exists() and lab.exists()):
        return
    feats, labels = pd.read_csv(f).fillna(""), pd.read_csv(lab).fillna("")
    assert verify_leakage_guards(feats, labels) == []


def test_splits_group_aware_and_disjoint():
    splits_file = ROOT / "Data/processed/splits.csv"
    if not splits_file.exists():
        return
    df = pd.read_csv(splits_file)
    train_groups = set(df.loc[df["split"] == "train", "duplicate_group_id"])
    test_groups = set(df.loc[df["split"] == "test", "duplicate_group_id"])
    overlap = train_groups & test_groups
    assert len(overlap) == 0, f"Duplicate groups cross train/test boundary: {overlap}"


def test_selection_runner_cannot_read_labels():
    """Prove structurally that experiment/clustering runners do not reference labels_heldout or dx_lexicon."""
    runner_files = list((ROOT / "src").glob("run_*.py")) + list((ROOT / "src").glob("cluster*.py"))
    for rf in runner_files:
        content = rf.read_text(encoding="utf-8")
        assert "labels_heldout" not in content, f"{rf.name} references labels_heldout.csv"
        assert "dx_lexicon" not in content, f"{rf.name} references dx_lexicon"


def test_masking_independent_of_dx_lexicon():
    masking_path = ROOT / "src" / "masking.py"
    if not masking_path.exists():
        return
    content = masking_path.read_text(encoding="utf-8")
    assert not re.search(r"(import|from)\s+.*dx_lexicon", content), "masking.py imports dx_lexicon"
