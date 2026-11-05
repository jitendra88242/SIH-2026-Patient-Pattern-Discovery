"""Mandatory Chief-Complaint Baseline for SIH26047.

Objectives:
1. Deterministic complaint-category lexicon (18 categories) with first-match priority rule.
2. Exact normalized-CC-string grouping (degenerate reference baseline).
3. CC-only TF-IDF + KMeans clustering (ablation baseline).
4. Evaluates on the identical record set and metrics as clustering models.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.feature_extraction.text import TfidfVectorizer

try:
    from .metrics import compute_metrics_bundle
except (ImportError, ValueError):
    from metrics import compute_metrics_bundle

# -----------------------------------------------------------------------------
# Preregistered Complaint-Category Lexicon (18 categories with first-match order)
# -----------------------------------------------------------------------------
BASELINE_LEXICON = [
    ("chest_pain", [
        r"\bchest pain\b", r"\bangina\b", r"\bcoronary\b", r"\bcp\b", r"\bpressure in chest\b",
        r"\bchest tightness\b", r"\bsubsternal\b"
    ]),
    ("respiratory_dyspnea", [
        r"\bshortness of breath\b", r"\bsob\b", r"\bdyspnea\b", r"\bcough\w*\b", r"\bwheez\w*\b",
        r"\basthma\b", r"\bstridor\b", r"\bhemoptysis\b", r"\bchoking\b"
    ]),
    ("abdominal_pain", [
        r"\babdominal pain\b", r"\babdomen pain\b", r"\bstomach pain\b", r"\bbelly pain\b",
        r"\bepigastric\b", r"\bquadrant pain\b", r"\bflank pain\b", r"\bcramping\b"
    ]),
    ("musculoskeletal_back_joint", [
        r"\bback pain\b", r"\blow back pain\b", r"\bneck pain\b", r"\bknee pain\b", r"\bshoulder pain\b",
        r"\bhip pain\b", r"\bjoint pain\b", r"\barthralgia\b", r"\bmyalgia\b", r"\bstiffness\b",
        r"\bspine pain\b", r"\bleg pain\b", r"\barm pain\b", r"\bfoot pain\b", r"\bankle pain\b",
        r"\bwrist pain\b"
    ]),
    ("headache_neurologic", [
        r"\bheadache\b", r"\bmigraine\b", r"\bcephalea\b", r"\bdizziness\b", r"\bvertigo\b",
        r"\blightheaded\w*\b", r"\bsyncope\b", r"\bseizure\w*\b", r"\bconvulsion\b", r"\bnumbness\b",
        r"\btingling\b", r"\bweakness\b", r"\btremor\b", r"\bconfusion\b"
    ]),
    ("injury_trauma", [
        r"\bfall\b", r"\btrauma\b", r"\binjur\w*\b", r"\bmva\b", r"\bmvc\b", r"\baccident\b",
        r"\blaceration\b", r"\bburn\b", r"\bwound\b", r"\bfracture\b", r"\bsprain\b", r"\bstrain\b",
        r"\bcontusion\b", r"\bbite\b"
    ]),
    ("urinary_renal", [
        r"\bdysuria\b", r"\bhematuria\b", r"\bfrequency\b", r"\burgency\b", r"\bincontinence\b",
        r"\burine\b", r"\burinary\b", r"\bkidney stone\b", r"\bcalculus\b", r"\bprostate\b",
        r"\bflank\b"
    ]),
    ("gynecologic_obstetric", [
        r"\bvaginal\b", r"\bmenstrual\b", r"\bbleeding\b", r"\bamenorrhea\b", r"\bdysmenorrhea\b",
        r"\bpregnan\w*\b", r"\blabor\b", r"\bcramps\b", r"\bpelvic pain\b", r"\bdischarge\b"
    ]),
    ("skin_lesion_rash", [
        r"\brash\b", r"\blesion\b", r"\bitching\b", r"\bpruritus\b", r"\beruption\b", r"\bmoles?\b",
        r"\bswelling\b", r"\berthema\b", r"\bhives\b", r"\babscess\b", r"\bulcer\b"
    ]),
    ("ent_symptoms", [
        r"\bsore throat\b", r"\bear pain\b", r"\botalgia\b", r"\bhearing loss\b", r"\btinnitus\b",
        r"\bepistaxis\b", r"\bnosebleed\b", r"\bcongestion\b", r"\brhinorrhea\b", r"\bhoarseness\b",
        r"\bdysphagia\b", r"\bsinus\b"
    ]),
    ("fever_infection", [
        r"\bfever\b", r"\bchills\b", r"\bsweats\b", r"\binfection\b", r"\bsepsis\b"
    ]),
    ("gastrointestinal_general", [
        r"\bnausea\b", r"\bvomiting\b", r"\bdiarrhea\b", r"\bconstipation\b", r"\bheartburn\b",
        r"\bgerd\b", r"\breflux\b", r"\bmelena\b", r"\bhematochezia\b", r"\bjaundice\b"
    ]),
    ("cardiovascular_general", [
        r"\bpalpitation\w*\b", r"\bedema\b", r"\bswollen legs\b", r"\bclaudication\b", r"\bhypertension\b"
    ]),
    ("general_fatigue_weakness", [
        r"\bfatigue\b", r"\bmalaise\b", r"\bletharg\w*\b", r"\bweight loss\b", r"\bweight gain\b",
        r"\bloss of appetite\b", r"\banorexia\b"
    ]),
    ("psychiatric_behavioral", [
        r"\bdepress\w*\b", r"\banxiety\b", r"\bpanic\b", r"\binsomnia\b", r"\bsuicid\w*\b",
        r"\bhallucinat\w*\b", r"\bagitation\b"
    ]),
    ("eye_vision", [
        r"\bvision\b", r"\bblurred\b", r"\beye pain\b", r"\bdiplopia\b", r"\bcataract\b"
    ]),
]

_COMPILED_BASELINE = [
    (cat, [re.compile(p, re.IGNORECASE) for p in pats])
    for cat, pats in BASELINE_LEXICON
]


def baseline_lexicon_sha256() -> str:
    """Hash of this baseline module for provenance tracking."""
    return hashlib.sha256(Path(__file__).read_bytes()).hexdigest()


def assign_complaint_category(cc: str) -> str:
    """Assign chief complaint to one of the 18 baseline categories via first-match priority rule."""
    if not isinstance(cc, str) or not cc.strip():
        return "no_cc"

    text = cc.strip()
    for cat, regexes in _COMPILED_BASELINE:
        for rx in regexes:
            if rx.search(text):
                return cat
    return "other"


def normalize_cc_string(cc: str) -> str:
    """Normalize chief complaint string for exact reference baseline."""
    if not isinstance(cc, str) or not cc.strip():
        return "NO_CC"
    s = re.sub(r"\W+", " ", cc.lower()).strip()
    return s if s else "NO_CC"


def run_baseline_evaluation(
    features_path: Path,
    labels_path: Path,
    splits_path: Path,
    n_permutations: int = 100,
    n_bootstraps: int = 100,
    seed: int = 42,
) -> dict[str, Any]:
    """Run full baseline evaluation on train and test splits, matched against labels."""
    feats = pd.read_csv(features_path).fillna("")
    labels = pd.read_csv(labels_path).fillna("")
    splits = pd.read_csv(splits_path).fillna("")

    merged = feats.merge(labels, on="row_id").merge(splits, on="row_id")

    # Document-type labels excluded from specialty evaluation (H4)
    doc_type_labels = {
        "Consult - History and Phy.", "SOAP / Chart / Progress Notes",
        "Discharge Summary", "Office Notes", "Letters",
        "Emergency Room Reports", "IME-QME-Work Comp etc.",
        "Lab Medicine - Pathology", "Autopsy"
    }

    # Assign baseline categories
    merged["baseline_rule_group"] = merged["chief_complaint"].apply(assign_complaint_category)
    merged["baseline_exact_cc"] = merged["chief_complaint"].apply(normalize_cc_string)

    results = {
        "manifest": {
            "module_sha256": baseline_lexicon_sha256(),
            "n_records_total": len(merged),
            "seed": seed,
            "n_permutations": n_permutations,
            "n_bootstraps": n_bootstraps,
        },
        "exact_cc_reference": {},
        "rule_baseline": {},
        "cc_kmeans_ablation": {},
    }

    # 1. Exact CC string reference (measure vocabulary fragmentation)
    unique_exact = merged["baseline_exact_cc"].value_counts()
    singletons = (unique_exact == 1).sum()
    results["exact_cc_reference"] = {
        "total_unique_strings": len(unique_exact),
        "singletons": int(singletons),
        "singleton_fraction": round(float(singletons / len(unique_exact)), 4) if len(unique_exact) else 0.0,
    }

    # 2. Rule-based baseline evaluation on TEST split (both representative and full)
    test_mask = merged["split"] == "test"
    test_rep_mask = test_mask & (merged["is_representative"] == True)

    for split_name, mask in [("test_representative", test_rep_mask), ("test_full", test_mask)]:
        sub = merged[mask].copy()

        # Specialty evaluation (clinical specialties only)
        sub_spec = sub[~sub["specialty"].isin(doc_type_labels)]
        spec_metrics = compute_metrics_bundle(
            y_true=sub_spec["specialty"].values,
            y_pred=sub_spec["baseline_rule_group"].values,
            n_permutations=n_permutations,
            n_bootstraps=n_bootstraps,
            seed=seed,
        )

        # dx_group evaluation (Tier A/B mapped diagnoses)
        sub_dx = sub[sub["dx_tier"].isin(["Tier A", "Tier B"]) & ~sub["dx_group"].isin(["UNMAPPED", "AMBIGUOUS", ""])]
        dx_metrics = compute_metrics_bundle(
            y_true=sub_dx["dx_group"].values,
            y_pred=sub_dx["baseline_rule_group"].values,
            n_permutations=n_permutations,
            n_bootstraps=n_bootstraps,
            seed=seed,
        )

        results["rule_baseline"][split_name] = {
            "n_notes": len(sub),
            "n_clusters": int(sub["baseline_rule_group"].nunique()),
            "cluster_distribution": sub["baseline_rule_group"].value_counts().to_dict(),
            "specialty_evaluation": spec_metrics,
            "dx_group_evaluation": dx_metrics,
        }

    # 3. CC-only TF-IDF + KMeans ablation baseline (at k = rule_baseline n_clusters)
    train_mask = merged["split"] == "train"
    train_df = merged[train_mask]
    test_rep_df = merged[test_rep_mask]

    k_target = results["rule_baseline"]["test_representative"]["n_clusters"]
    vec = TfidfVectorizer(max_features=500, stop_words="english")
    X_train_cc = vec.fit_transform(train_df["chief_complaint"].replace("", "no_cc"))
    X_test_cc = vec.transform(test_rep_df["chief_complaint"].replace("", "no_cc"))

    km = KMeans(n_clusters=k_target, random_state=seed, n_init=10)
    km.fit(X_train_cc)
    test_km_preds = km.predict(X_test_cc)

    # Score CC-KMeans on test representative split
    sub_spec = test_rep_df[~test_rep_df["specialty"].isin(doc_type_labels)].copy()
    spec_idx = [i for i, idx in enumerate(test_rep_df.index) if idx in sub_spec.index]
    km_spec_metrics = compute_metrics_bundle(
        y_true=sub_spec["specialty"].values,
        y_pred=test_km_preds[spec_idx],
        X=X_test_cc[spec_idx].toarray(),
        n_permutations=n_permutations,
        n_bootstraps=n_bootstraps,
        seed=seed,
    )

    sub_dx = test_rep_df[test_rep_df["dx_tier"].isin(["Tier A", "Tier B"]) & ~test_rep_df["dx_group"].isin(["UNMAPPED", "AMBIGUOUS", ""])].copy()
    dx_idx = [i for i, idx in enumerate(test_rep_df.index) if idx in sub_dx.index]
    km_dx_metrics = compute_metrics_bundle(
        y_true=sub_dx["dx_group"].values,
        y_pred=test_km_preds[dx_idx],
        X=X_test_cc[dx_idx].toarray(),
        n_permutations=n_permutations,
        n_bootstraps=n_bootstraps,
        seed=seed,
    )

    results["cc_kmeans_ablation"] = {
        "k": k_target,
        "specialty_evaluation": km_spec_metrics,
        "dx_group_evaluation": km_dx_metrics,
    }

    return results


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--features", default="Data/processed/features_input.csv")
    ap.add_argument("--labels", default="Data/processed/labels_heldout.csv")
    ap.add_argument("--splits", default="Data/processed/splits.csv")
    ap.add_argument("--out-dir", default="reports/results")
    ap.add_argument("--n-perm", type=int, default=100)
    ap.add_argument("--n-boot", type=int, default=100)
    ap.add_argument("--seed", type=int, default=42)
    a = ap.parse_args()

    out_dir = Path(a.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    print("Running mandatory chief-complaint baseline evaluation...")
    res = run_baseline_evaluation(
        features_path=Path(a.features),
        labels_path=Path(a.labels),
        splits_path=Path(a.splits),
        n_permutations=a.n_perm,
        n_bootstraps=a.n_boot,
        seed=a.seed,
    )

    out_file = out_dir / "baseline_metrics.json"
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(res, f, indent=2)

    rule_test = res["rule_baseline"]["test_representative"]
    print(f"\nWrote baseline metrics to {out_file}")
    print(f"Rule baseline categories in test rep: {rule_test['n_clusters']}")
    print(f"Specialty evaluation (n={rule_test['specialty_evaluation']['n']}): "
          f"Purity={rule_test['specialty_evaluation']['purity']}, "
          f"ARI={rule_test['specialty_evaluation']['ari']}, "
          f"NMI={rule_test['specialty_evaluation']['nmi']}")
    print(f"dx_group evaluation (n={rule_test['dx_group_evaluation']['n']}): "
          f"Purity={rule_test['dx_group_evaluation']['purity']}, "
          f"ARI={rule_test['dx_group_evaluation']['ari']}, "
          f"NMI={rule_test['dx_group_evaluation']['nmi']}")


if __name__ == "__main__":
    main()

