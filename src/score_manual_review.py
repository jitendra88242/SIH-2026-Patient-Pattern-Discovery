"""Score the manual extraction review and write it into DATASET_AUDIT.md.

Usage (from project root, after filling reports/manual_review/manual_review.csv):
    python src/score_manual_review.py
    or
    python -m src.score_manual_review
"""
from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

import pandas as pd

MANUAL_START = "<!-- MANUAL_START -->"
MANUAL_END = "<!-- MANUAL_END -->"
VALID_RATINGS = {"OK", "MISS", "WRONG", "VALID", "FALSE_EXCLUSION"}


def wilson(k: int, n: int, z: float = 1.96) -> tuple[float, float]:
    """Wilson score confidence interval for a binomial proportion."""
    if n == 0:
        return (float("nan"), float("nan"))
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (max(0.0, c - h), min(1.0, c + h))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    a = ap.parse_args()
    root = Path(a.root)
    csv = root / "reports" / "manual_review" / "manual_review.csv"
    md = root / "DATASET_AUDIT.md"

    if not csv.exists():
        sys.exit(f"Missing {csv}. Run python src/audit_dataset.py first.")

    df = pd.read_csv(csv, dtype=str).fillna("")
    n_total = len(df)

    if n_total == 0:
        sys.exit(f"{csv} is empty.")

    # Check if this is the stratified review pack
    if "stratum" in df.columns:
        strata = set(df["stratum"].unique())
        df_a = df[df["stratum"] == "A_usable_presentation"]
        df_b = df[df["stratum"] == "B_usable_with_dx"]
        df_c = df[df["stratum"] == "C_excluded"]

        # Check for unannotated rows
        blank_a = (df_a["cc_judgment"].str.strip() == "") | (df_a["hpi_judgment"].str.strip() == "")
        blank_b = (df_b["dx_extraction_judgment"].str.strip() == "") | (df_b["dx_group_judgment"].str.strip() == "")
        blank_c = df_c["exclusion_judgment"].str.strip() == ""

        if blank_a.any() or blank_b.any() or blank_c.any():
            print(f"Annotation incomplete in {csv}:")
            print(f" - Stratum A (usable presentation): {blank_a.sum()}/{len(df_a)} blank rows")
            print(f" - Stratum B (usable with dx): {blank_b.sum()}/{len(df_b)} blank rows")
            print(f" - Stratum C (excluded): {blank_c.sum()}/{len(df_c)} blank rows")
            print("\nHuman verification status remains: HUMAN-VERIFIED: PENDING")
            return

        # Score Stratum A
        a_metrics = []
        for col, label in [("cc_judgment", "Chief Complaint Extraction"),
                          ("hpi_judgment", "HPI Section Extraction"),
                          ("ros_judgment", "ROS Section Extraction")]:
            vals = df_a[col].str.strip().str.upper()
            n = len(vals)
            ok = int((vals == "OK").sum())
            miss = int((vals == "MISS").sum())
            wrong = int((vals == "WRONG").sum())
            lo, hi = wilson(ok, n)
            acc = ok / n if n else 0.0
            a_metrics.append((label, n, ok, miss, wrong, f"{100*acc:.1f}%", f"{100*lo:.1f}% - {100*hi:.1f}%"))

        # Score Stratum B
        b_metrics = []
        for col, label in [("dx_extraction_judgment", "Diagnosis Section Extraction"),
                          ("dx_group_judgment", "Diagnosis Group Lexicon Mapping")]:
            vals = df_b[col].str.strip().str.upper()
            n = len(vals)
            ok = int((vals == "OK").sum())
            miss = int((vals == "MISS").sum())
            wrong = int((vals == "WRONG").sum())
            lo, hi = wilson(ok, n)
            acc = ok / n if n else 0.0
            b_metrics.append((label, n, ok, miss, wrong, f"{100*acc:.1f}%", f"{100*lo:.1f}% - {100*hi:.1f}%"))

        # Score Stratum C
        vals_c = df_c["exclusion_judgment"].str.strip().str.upper()
        n_c = len(vals_c)
        valid_excl = int((vals_c == "VALID").sum())
        false_excl = int((vals_c == "FALSE_EXCLUSION").sum())
        lo_c, hi_c = wilson(valid_excl, n_c)
        acc_c = valid_excl / n_c if n_c else 0.0
        c_metrics = [("Exclusion Justification", n_c, valid_excl, 0, false_excl, f"{100*acc_c:.1f}%", f"{100*lo_c:.1f}% - {100*hi_c:.1f}%")]

        # H3 Check on Stratum B dx_group mapping
        dx_map_row = [m for m in b_metrics if m[0] == "Diagnosis Group Lexicon Mapping"][0]
        dx_map_n = dx_map_row[1]
        dx_map_ok = dx_map_row[2]
        dx_map_acc = dx_map_ok / dx_map_n if dx_map_n else 0.0
        dx_map_ci = dx_map_row[6]
        h3_met = (dx_map_n >= 30) and (dx_map_acc >= 0.70)

        lines = [
            MANUAL_START,
            f"**HUMAN-VERIFIED: COMPLETE.** Scored from `{csv}` across 3 strata (n={n_total}).",
            "",
            "### Stratum A: Presentation Extraction (n=30)",
            "| Evaluation Target | n | OK | MISS | WRONG | Accuracy | 95% Wilson CI |",
            "|---|---|---|---|---|---|---|",
        ]
        for r in a_metrics:
            lines.append(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]} | {r[5]} | {r[6]} |")

        lines += [
            "",
            "### Stratum B: Diagnosis Extraction & Lexicon Mapping (n=30)",
            "| Evaluation Target | n | OK | MISS | WRONG | Accuracy | 95% Wilson CI |",
            "|---|---|---|---|---|---|---|",
        ]
        for r in b_metrics:
            lines.append(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]} | {r[5]} | {r[6]} |")

        lines += [
            "",
            f"- **Project Heuristic H3 Status**: Verified n={dx_map_n}, accuracy={100*dx_map_acc:.1f}% (95% Wilson CI: {dx_map_ci}).",
            f"- Outcome: **{'H3 MET (dx_group qualifies as VERIFIED-PRIMARY)' if h3_met else 'H3 NOT MET (dx_group is secondary/exploratory; medical_specialty is PROXY-PRIMARY)'}**.",
            "",
            "### Stratum C: Exclusion Validity (n=20)",
            "| Evaluation Target | n | VALID | MISS | FALSE_EXCL | Validity Rate | 95% Wilson CI |",
            "|---|---|---|---|---|---|---|",
        ]
        for r in c_metrics:
            lines.append(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]} | {r[5]} | {r[6]} |")

        lines.append(MANUAL_END)
        block = "\n".join(lines)

    else:
        # Legacy fallback
        fields = {"cc_judgment": "Chief complaint", "history_judgment": "History text", "dx_judgment": "Diagnosis text"}
        vals = {col: df[col].str.strip().str.upper() for col in fields}
        if any((v == "").any() for v in vals.values()):
            print("Annotation incomplete; status remains PENDING.")
            return

        rows = []
        for col, name in fields.items():
            c = vals[col].value_counts()
            ok, miss, wrong = int(c.get("OK", 0)), int(c.get("MISS", 0)), int(c.get("WRONG", 0))
            lo, hi = wilson(ok, n_total)
            rows.append((name, n_total, ok, miss, wrong, f"{100 * ok / n_total:.1f}%", f"{100 * lo:.1f}-{100 * hi:.1f}%"))
        t = pd.DataFrame(rows, columns=["field", "n", "OK", "MISS", "WRONG", "accuracy", "95% Wilson CI"])
        lines = [MANUAL_START, f"Scored from `{csv}` (n={n_total}).", "",
                 "| " + " | ".join(t.columns) + " |", "|" + "|".join(["---"] * len(t.columns)) + "|"]
        for _, r in t.iterrows():
            lines.append("| " + " | ".join(str(v) for v in r) + " |")
        lines.append(MANUAL_END)
        block = "\n".join(lines)

    print(block)
    if md.exists():
        txt = md.read_text(encoding="utf-8")
        if MANUAL_START in txt and MANUAL_END in txt:
            s, e = txt.index(MANUAL_START), txt.index(MANUAL_END) + len(MANUAL_END)
            md.write_text(txt[:s] + block + txt[e:], encoding="utf-8")
            print(f"\nUpdated {md}")
        else:
            print("\nDATASET_AUDIT.md has no manual block; re-run audit_dataset.py first.")
    else:
        print("\nDATASET_AUDIT.md not found; run audit_dataset.py first.")


if __name__ == "__main__":
    main()
