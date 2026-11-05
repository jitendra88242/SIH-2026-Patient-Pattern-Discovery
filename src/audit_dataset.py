"""Day 1 dataset audit for MTSamples.

Usage (from the project root):
    python src/audit_dataset.py
    or
    python -m src.audit_dataset

Every number written to DATASET_AUDIT.md is computed here from the CSV.
Nothing is trained. The raw CSV is opened read-only and its SHA-256 is checked
before and after the run.
"""
from __future__ import annotations

import argparse
import hashlib
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS, TfidfVectorizer
from sklearn.metrics import adjusted_rand_score, normalized_mutual_info_score

try:
    from . import dx_lexicon as L
    from . import preprocess as P
    from . import sections as S
    from .feature_inputs import verify_leakage_guards
except (ImportError, ValueError):
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import dx_lexicon as L
    import preprocess as P
    import sections as S
    from feature_inputs import verify_leakage_guards

MANUAL_START = "<!-- MANUAL_START -->"
MANUAL_END = "<!-- MANUAL_END -->"

# Labels that describe the document type rather than a clinical area.
DOC_TYPE_LABELS = {
    "Consult - History and Phy.", "SOAP / Chart / Progress Notes",
    "Discharge Summary", "Office Notes", "Letters",
    "Emergency Room Reports", "IME-QME-Work Comp etc.",
    "Lab Medicine - Pathology", "Autopsy"
}
GENERIC_DX_WORDS = {
    "status", "post", "postoperative", "preoperative", "diagnosis",
    "diagnoses", "history", "right", "left", "bilateral", "with",
    "without", "unspecified", "other", "type", "likely", "probable"
}
SPEC_STOP = {
    "general", "history", "notes", "chart", "progress", "reports", "report",
    "room", "medicine", "office", "summary", "consult", "letters", "surgery",
    "other", "emergency"
}
ALLOWED_LABEL_IMPORTERS = {"preprocess.py", "audit_dataset.py"}  # plus evaluate*.py


# ----------------------------------------------------------------- helpers
def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def pct(n: int, d: int) -> str:
    return f"{n} ({100 * n / d:.1f}%)" if d else f"{n} (n/a)"


def _fmt(v) -> str:
    if isinstance(v, (float, np.floating)):
        return f"{v:.3f}"
    return str(v).replace("|", "\\|").replace("\n", " ")[:90]


def md_table(df: pd.DataFrame, index: bool = False) -> str:
    cols = ([df.index.name or ""] if index else []) + [str(c) for c in df.columns]
    lines = ["| " + " | ".join(cols) + " |", "|" + "|".join(["---"] * len(cols)) + "|"]
    for idx, row in df.iterrows():
        cells = ([_fmt(idx)] if index else []) + [_fmt(v) for v in row]
        lines.append("| " + " | ".join(cells) + " |")
    return "\n".join(lines)


def static_import_check(src_dir: Path) -> list[str]:
    """Only whitelisted modules may import dx_lexicon (the label side)."""
    bad = []
    for f in sorted(src_dir.glob("*.py")):
        if f.name in ALLOWED_LABEL_IMPORTERS or f.name.startswith("evaluate") or f.name == "dx_lexicon.py":
            continue
        if re.search(r"^\s*(import|from)\s+dx_lexicon", f.read_text(encoding="utf-8"), re.M):
            bad.append(f"{f.name} imports dx_lexicon")
    return bad


# -------------------------------------------------------------- duplicates
def _norm_text(t: str) -> str:
    return re.sub(r"\W+", " ", t.lower()).strip()


def near_duplicate_pairs(texts: list[str], thresholds=(0.95, 0.90), block=500):
    vec = TfidfVectorizer(stop_words="english", sublinear_tf=True)
    X = vec.fit_transform(texts)
    n = X.shape[0]
    lo = min(thresholds)
    pairs = {t: [] for t in thresholds}
    for s in range(0, n, block):
        sims = (X[s:s + block] @ X.T).toarray()
        for k in range(sims.shape[0]):
            sims[k, : s + k + 1] = 0.0  # keep j > i only
        rr, cc = np.nonzero(sims >= lo)
        for r, c in zip(rr, cc):
            for t in thresholds:
                if sims[r, c] >= t:
                    pairs[t].append((s + int(r), int(c)))
    return pairs


def components(n: int, pairs) -> list[int]:
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b in pairs:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra
    return [find(i) for i in range(n)]


# ----------------------------------------------------------------- leakage
def _tokens(s: str) -> set:
    stop = set(ENGLISH_STOP_WORDS) | GENERIC_DX_WORDS
    return {w for w in re.findall(r"[a-z]{4,}", (s or "").lower()) if w not in stop}


def leakage_analysis(u: pd.DataFrame) -> dict:
    """u = usable records that have a diagnosis. Measures whether diagnosis
    information is already present inside presentation_text (CC + HPI + ROS)."""
    out = {"n": len(u)}
    fr = []
    for h, d in zip(u["presentation_text"], u["dx_text"]):
        dt = _tokens(d)
        if dt:
            fr.append(len(dt & _tokens(h)) / len(dt))
    fr = np.array(fr)
    out["overlap_n"] = len(fr)
    if len(fr):
        out["overlap_mean"] = float(fr.mean())
        out["overlap_any"] = int((fr > 0).sum())
        out["overlap_half"] = int((fr >= 0.5).sum())
        out["overlap_all"] = int((fr >= 1.0).sum())

    m = u[~u["dx_group"].isin(["UNMAPPED", "AMBIGUOUS", ""])]
    out["mapped_n"] = len(m)
    if len(m):
        H = np.array([[L.group_hit(t, g) for g in L.GROUPS] for t in m["presentation_text"]], dtype=float)
        idx = np.array([L.GROUPS.index(g) for g in m["dx_group"]])
        ar = np.arange(len(m))
        out["same_group_hit"] = float(H[ar, idx].mean())
        out["other_group_hit"] = float(((H.sum(1) - H[ar, idx]) / (len(L.GROUPS) - 1)).mean())

    def spec_tokens(s):
        return {w for w in re.findall(r"[a-z]{6,}", s.lower()) if w not in SPEC_STOP}

    hit = tot = 0
    for h, s in zip(u["presentation_text"], u["specialty"]):
        st = spec_tokens(s)
        if st:
            tot += 1
            hit += bool(st & set(re.findall(r"[a-z]+", h.lower())))
    out["spec_eval_n"], out["spec_token_in_presentation"] = tot, hit

    # Check referral diagnosis leakage in CC headers
    cc_records = u[u["has_cc"]]
    referral_cc = 0
    for cch in cc_records["cc_header"]:
        if re.search(r"REASON FOR (?:CONSULT|ADMISSION|REFERRAL)", str(cch), re.IGNORECASE):
            referral_cc += 1
    out["cc_records_n"] = len(cc_records)
    out["referral_cc_n"] = referral_cc
    out["referral_cc_share"] = referral_cc / len(cc_records) if len(cc_records) else 0.0

    return out


# ----------------------------------------------------------- manual sample
def write_stratified_manual_sample(records: pd.DataFrame, raw: pd.DataFrame,
                                  seed: int, out_root: Path) -> tuple[int, str]:
    """Create a stratified manual review pack:
    Stratum A: 30 usable records (check CC/HPI/ROS extraction)
    Stratum B: 30 usable records with a diagnosis (check diagnosis extraction and dx_group mapping)
    Stratum C: 20 excluded records (estimate false exclusions)
    """
    d = out_root / "reports" / "manual_review"
    d.mkdir(parents=True, exist_ok=True)

    usable = records[records["usable"]]
    usable_with_dx = usable[usable["has_dx"]]
    excluded = records[~records["usable"]]

    # Stratum A: 30 usable
    sample_a = usable.sample(n=min(30, len(usable)), random_state=seed)

    # Stratum B: 30 usable with dx (preferring records not in A if possible)
    pool_b = usable_with_dx[~usable_with_dx["row_id"].isin(sample_a["row_id"])]
    if len(pool_b) < 30:
        pool_b = usable_with_dx
    sample_b = pool_b.sample(n=min(30, len(pool_b)), random_state=seed + 1)

    # Stratum C: 20 excluded
    sample_c = excluded.sample(n=min(20, len(excluded)), random_state=seed + 2)

    sample_a = sample_a.assign(stratum="A_usable_presentation")
    sample_b = sample_b.assign(stratum="B_usable_with_dx")
    sample_c = sample_c.assign(stratum="C_excluded")

    combined = pd.concat([sample_a, sample_b, sample_c], ignore_index=True)

    lines = [
        f"# Stratified Manual Review Sample (n={len(combined)}, seed={seed})",
        "",
        "## Review Protocol and Strata Overview",
        "1. **Stratum A (n=30 usable records)**: Verify presentation extraction.",
        "   - `cc_judgment`: OK / MISS / WRONG (Chief complaint extraction accuracy).",
        "   - `hpi_judgment`: OK / MISS / WRONG (HPI section extraction accuracy).",
        "   - `ros_judgment`: OK / MISS / WRONG (Review of Systems extraction accuracy).",
        "2. **Stratum B (n=30 usable records with diagnosis)**: Verify diagnosis extraction & lexicon mapping.",
        "   - `dx_extraction_judgment`: OK / MISS / WRONG (Extraction of diagnosis section).",
        "   - `dx_group_judgment`: OK / MISS / WRONG (Correctness of dx_lexicon broad group mapping).",
        "   - *Note on Project Heuristic H3*: requires >=70% accuracy on Stratum B for dx_group to qualify as primary label.",
        "3. **Stratum C (n=20 excluded records)**: Estimate false exclusions.",
        "   - `exclusion_judgment`: VALID / FALSE_EXCLUSION (Was exclusion justified per H2 criteria?).",
        "",
        "Values to fill in `manual_review.csv`:",
        "- `OK` / `VALID`: Extraction or exclusion is accurate.",
        "- `MISS`: Section exists in raw transcription but was skipped or truncated.",
        "- `WRONG` / `FALSE_EXCLUSION`: Erroneous extraction, mixed content, or note was wrongly excluded.",
        "- Column `agent_preannotation` contains an AI-generated guidance label. **Agent judgments are NEVER reported as verified accuracy**.",
        "- Leave human judgment columns blank until a human reviewer completes them.",
        "",
    ]

    csv_rows = []
    for _, r in combined.iterrows():
        rid = int(r["row_id"])
        strat = r["stratum"]
        txt = str(raw.iloc[rid]["transcription"]) if raw.iloc[rid]["transcription"] is not None else ""
        cut = " [TRUNCATED]" if len(txt) > 4000 else ""

        # AI-generated preannotation (explicitly labelled)
        if strat == "A_usable_presentation":
            preann = f"AI-preannotation: CC={bool(r['chief_complaint'])}, PresWords={r['presentation_words']}"
        elif strat == "B_usable_with_dx":
            preann = f"AI-preannotation: DxKind={r['dx_kind']}({r['dx_tier']}), DxGroup={r['dx_group']}"
        else:
            preann = f"AI-preannotation: ExclusionReason={r['exclusion_reason']}"

        csv_rows.append({
            "row_id": rid,
            "stratum": strat,
            "agent_preannotation": preann,
            "cc_judgment": "",
            "hpi_judgment": "",
            "ros_judgment": "",
            "dx_extraction_judgment": "",
            "dx_group_judgment": "",
            "exclusion_judgment": "",
            "notes": ""
        })

        lines += [
            f"---",
            f"### Row ID: {rid} | Stratum: {strat} | Specialty: {r['specialty']}",
            f"**RAW TRANSCRIPTION (first 4,000 chars):**",
            "```text",
            txt[:4000] + cut,
            "```",
            f"**EXTRACTED METADATA & TEXT:**",
            f"- Headers parsed ({r['n_headers']}): `{r['headers']}`",
            f"- Usable: `{r['usable']}` (Exclusion reason: `{r['exclusion_reason']}`)",
            f"- Chief complaint (Header: `{r['cc_header']}`): {r['chief_complaint']!r}",
            f"- Presentation sections: `{r['presentation_sections']}` (Words: {r['presentation_words']})",
            f"- Presentation text (first 300 chars): {r['presentation_text'][:300]!r}",
            f"- Diagnosis text ({r['dx_tier']}, {r['dx_kind']}, source `{r['dx_source']}`): {r['dx_text']!r}",
            f"- Lexicon group mapping: `{r['dx_group']}`",
            "",
        ]

    (d / "sample.md").write_text("\n".join(lines), encoding="utf-8")
    tpl = d / "manual_review.csv"
    note = "kept existing annotations"
    if not tpl.exists():
        pd.DataFrame(csv_rows).to_csv(tpl, index=False)
        note = f"created new template with {len(csv_rows)} rows (strata: 30 A, 30 B, 20 C)"
    return len(combined), note


def existing_manual_block(md_path: Path) -> str:
    if md_path.exists():
        t = md_path.read_text(encoding="utf-8")
        if MANUAL_START in t and MANUAL_END in t:
            return t[t.index(MANUAL_START): t.index(MANUAL_END) + len(MANUAL_END)]
    return (MANUAL_START + "\n**HUMAN-VERIFIED: PENDING.** Stratified manual review pack generated at "
            "`reports/manual_review/manual_review.csv` (n=80: 30 usable presentation, "
            "30 usable with diagnosis, 20 excluded). Human judgments have not been scored yet. "
            "Label status remains PROVISIONAL per Project Heuristic H3.\n" + MANUAL_END)


# -------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", default="Data/mtsamples.csv")
    ap.add_argument("--out-root", default=".")
    ap.add_argument("--sample-seed", type=int, default=42)
    a = ap.parse_args()
    raw_path, out_root = Path(a.input), Path(a.out_root)
    if not raw_path.exists():
        sys.exit(f"Input CSV not found: {raw_path}")

    sha_before = sha256_file(raw_path)
    raw = P.load_raw(raw_path)
    rec = P.extract_all(raw)
    out = P.build_outputs(rec, out_root)

    total = len(rec)
    usable = rec[rec["usable"]]
    u_dx = usable[usable["has_dx"]]

    # Tier breakdown among usable with dx
    u_tier_a = usable[usable["dx_tier"] == "Tier A"]
    u_tier_b = usable[usable["dx_tier"] == "Tier B"]
    u_tier_c = usable[usable["dx_tier"] == "Tier C"]
    u_tier_ab = usable[usable["dx_tier"].isin(["Tier A", "Tier B"])]
    u_tier_ab_mapped = u_tier_ab[~u_tier_ab["dx_group"].isin(["UNMAPPED", "AMBIGUOUS", ""])]

    # reconciliation: nothing silently lost
    reasons = rec.loc[~rec["usable"], "exclusion_reason"].value_counts()
    assert len(usable) + int(reasons.sum()) == total, "reconciliation failed"

    # specialty table
    spec = rec.groupby("specialty").agg(
        records=("row_id", "size"),
        usable=("usable", "sum"),
        usable_with_dx=("has_dx", lambda s: int((s & rec.loc[s.index, "usable"]).sum())),
        usable_tier_ab=("dx_tier", lambda t: int((t.isin(["Tier A", "Tier B"]) & rec.loc[t.index, "usable"]).sum()))
    )
    spec["doc_type_label"] = [("yes" if s in DOC_TYPE_LABELS else "") for s in spec.index]
    spec = spec.sort_values("records", ascending=False)

    # header vocabulary / template variance
    hc = Counter(h for hs in rec["headers"] for h in hs.split("|") if h)
    hdr = pd.DataFrame([(h, c, S.canonical(h)) for h, c in hc.most_common(40)],
                       columns=["raw_header", "count", "mapped_to"])
    oc = Counter(h for hs in rec["other_headers"] for h in hs.split("|") if h)
    oth = pd.DataFrame(oc.most_common(25), columns=["header_mapped_to_OTHER", "count"])
    no_hdr = int(((rec["n_headers"] == 0) & rec["has_text"]).sum())
    cc_src = rec.loc[rec["has_cc"], "cc_header"].value_counts().head(10).rename_axis("cc_header").reset_index(name="count")

    # dx breakdown
    dxt = u_dx["dx_tier"].value_counts().rename_axis("dx_tier").reset_index(name="count")
    dxk = u_dx["dx_kind"].value_counts().rename_axis("dx_kind").reset_index(name="count")
    dxg = u_dx["dx_group"].value_counts().rename_axis("dx_group").reset_index(name="count")
    mapped = u_dx[~u_dx["dx_group"].isin(["UNMAPPED", "AMBIGUOUS", ""])]
    ll_ari = ll_nmi = None
    if len(mapped) > 1:
        ll_ari = adjusted_rand_score(mapped["specialty"], mapped["dx_group"])
        ll_nmi = normalized_mutual_info_score(mapped["specialty"], mapped["dx_group"])

    # duplicates
    ht = rec.loc[rec["has_text"], ["row_id", "specialty", "usable"]].copy()
    ht["norm"] = [_norm_text(str(t)) for t in raw.loc[rec["has_text"].values, "transcription"]]
    exact_groups = ht.groupby("norm")["row_id"].transform("size")
    exact_dup_records = int((exact_groups > 1).sum())
    exact_redundant = int(ht.shape[0] - ht["norm"].nunique())
    uh = usable.reset_index(drop=True)
    near = {}
    if len(uh) > 1:
        try:
            pairs = near_duplicate_pairs(uh["presentation_text"].tolist())
            for t, pr in pairs.items():
                comp = components(len(uh), pr)
                cs = Counter(comp)
                in_grp = sum(v for v in cs.values() if v > 1)
                redundant = sum(v - 1 for v in cs.values() if v > 1)
                cross = sum(1 for i, j in pr if uh.loc[i, "specialty"] != uh.loc[j, "specialty"])
                near[t] = (len(pr), in_grp, redundant, cross)
        except ValueError as e:
            near = {"error": str(e)}
    pres_dup = int(uh["presentation_text"].map(_norm_text).duplicated(keep=False).sum()) if len(uh) else 0

    # leakage into presentation_text
    leak = leakage_analysis(u_dx) if len(u_dx) else {"n": 0}

    # leakage guards
    fails = verify_leakage_guards(out["features"], out["labels"])
    fails += static_import_check(Path(__file__).resolve().parent)

    n_manual, tpl_note = write_stratified_manual_sample(rec, raw, a.sample_seed, out_root)
    sha_after = sha256_file(raw_path)

    # ------------------------------------------------------------ markdown
    md_path = out_root / "DATASET_AUDIT.md"
    manual_block = existing_manual_block(md_path)
    n_spec40 = int((spec["usable"] >= 40).sum())
    cc_cov = usable["has_cc"].mean() if len(usable) else 0.0

    # Project Heuristics evaluation
    h1_status = "GO WITH LIMITATIONS" if len(usable) >= 500 else ("WEAK GO" if len(usable) >= 300 else "STOP")
    h3_count_met = len(u_tier_ab_mapped) >= 300

    L_ = []
    A = L_.append
    A("# DATASET_AUDIT.md: MTSamples Quality & Extraction Audit\n")
    A(f"Generated {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')} by `python src/audit_dataset.py`. "
      "All metrics computed directly from raw and processed records without training any models.\n")
    A("## 0. Source File and Data Integrity\n")
    A(f"- Input file: `{raw_path}` ({raw_path.stat().st_size:,} bytes)")
    A(f"- SHA-256 before run: `{sha_before}`")
    A(f"- SHA-256 after run:  `{sha_after}` -> **{'MATCH (Raw file unchanged)' if sha_before == sha_after else 'CORRUPTED (Investigation required!)'}**")
    A("- Provenance: Kaggle `tboyle10/medicaltranscriptions` (public transcription samples). Note: rows represent transcribed medical notes, not unique patients.\n")

    A("## 1. Schema, Columns & Missing Values\n")
    cols = pd.DataFrame({
        "column": raw.columns,
        "dtype": [str(t) for t in raw.dtypes],
        "null_count": raw.isna().sum().values,
        "null_pct": [f"{100 * n / total:.2f}%" for n in raw.isna().sum().values]
    })
    A(md_table(cols) + "\n")
    A(f"`Unnamed: 0` unique: {raw['Unnamed: 0'].is_unique if 'Unnamed: 0' in raw.columns else 'N/A'}. Positional `row_id` is used throughout as primary key.\n")

    A("## 2. Headline Counts & Extraction Summary\n")
    hl = [
        ("Total raw records", total),
        ("Missing transcriptions", pct(int((~rec['has_text']).sum()), total)),
        ("Records with >=1 parsed section header", pct(int((rec['n_headers'] > 0).sum()), total)),
        ("Records with USABLE presentation (CC/HPI present, >=15 words presentation_text)", pct(len(usable), total)),
        ("Records with Chief Complaint (all records)", pct(int(rec['has_cc'].sum()), total)),
        ("Records with Chief Complaint (usable records)", pct(int(usable['has_cc'].sum()), len(usable))),
        ("Records with HPI section (usable records)", pct(int(usable['has_hpi'].sum()), len(usable))),
        ("Records with ROS section (usable records)", pct(int(usable['has_ros'].sum()), len(usable))),
        ("Records with Tier A diagnosis (FINAL / DIAGNOSIS) (usable)", pct(len(u_tier_a), len(usable))),
        ("Records with Tier B diagnosis (PREOP) (usable)", pct(len(u_tier_b), len(usable))),
        ("Records with Tier C diagnosis (IMPRESSION / ASSESSMENT) (usable)", pct(len(u_tier_c), len(usable))),
        ("Records with Tier A or B diagnosis (usable)", pct(len(u_tier_ab), len(usable))),
        ("  ...of which mapped to a lexicon group", pct(len(u_tier_ab_mapped), len(usable))),
        ("All extractable diagnoses (Tier A+B+C) (usable)", pct(len(u_dx), len(usable))),
        ("  ...of which mapped to a lexicon group", pct(len(mapped), len(usable))),
        ("Unique medical specialties (raw strings)", rec['specialty_raw'].nunique()),
        ("Unique medical specialties (cleaned strings)", rec['specialty'].nunique()),
    ]
    A(md_table(pd.DataFrame(hl, columns=["Metric", "Value"])) + "\n")

    A("### Reconciliation Table (No records silently discarded)\n")
    rtab = reasons.rename_axis("Exclusion Reason").reset_index(name="Count")
    rtab["Share"] = [f"{100 * c / total:.2f}%" for c in rtab["Count"]]
    rtab.loc[len(rtab)] = ["(Usable presentation records)", len(usable), f"{100 * len(usable) / total:.2f}%"]
    rtab.loc[len(rtab)] = ["TOTAL", total, "100.00%"]
    A(md_table(rtab) + "\n")
    A("Every excluded record is persisted with row_id and exclusion reason in `Data/processed/excluded_records.csv`.\n")

    A("## 3. Specialty Distribution & Document-Type Flags\n")
    A(md_table(spec, index=True) + "\n")
    A("`doc_type_label=yes` identifies administrative and document-format categories (e.g. Discharge Summary, SOAP Notes, Letters) that do not represent clinical disease entities. These are excluded from specialty-based clinical evaluations.\n")

    A("## 4. Template Variance & Header Distribution\n")
    A(f"- Notes with text but NO parsed header: {pct(no_hdr, int(rec['has_text'].sum()))}")
    A(f"- Median headers per note with text: {float(rec.loc[rec['has_text'], 'n_headers'].median()) if rec['has_text'].any() else 0}\n")
    A("Top 30 raw headers identified:\n")
    A(md_table(hdr.head(30)) + "\n")
    A("Headers mapped to OTHER (unclassified by rules):\n")
    A(md_table(oth) + "\n")
    A("Chief Complaint source headers:\n")
    A(md_table(cc_src) + "\n")

    A("## 5. Diagnosis Extraction & Source Tiers (Held-out Labels)\n")
    A(f"- Diagnosis lexicon `{L.LEXICON_VERSION}` (SHA-256 `{L.lexicon_sha256()}`). Frozen for evaluation only; never read during clustering or model selection.")
    A("- Tiers: Tier A = definitive post-evaluation diagnoses (FINAL, DIAGNOSIS); Tier B = preoperative diagnoses (PREOP); Tier C = impressions / assessments (IMPRESSION, ASSESSMENT). Differential diagnoses are excluded.\n")
    A("Diagnosis source tier breakdown:\n")
    A(md_table(dxt) + "\n")
    A("Diagnosis kind breakdown:\n")
    A(md_table(dxk) + "\n")
    A("Lexicon broad group distribution (Tier A+B+C):\n")
    A(md_table(dxg) + "\n")
    if ll_ari is not None:
        A(f"Agreement between external labels on {len(mapped)} mapped notes: ARI(specialty, dx_group) = {ll_ari:.3f}, NMI = {ll_nmi:.3f}. (Reference label-vs-label concordance, not clustering performance).\n")

    A("## 6. Duplicates and Redundancy Analysis\n")
    A(f"- Exact duplicate transcriptions (after text normalization): {exact_dup_records} records belong to duplicate clusters; {exact_redundant} are redundant duplicate copies.")
    A(f"- Usable notes with identical normalized presentation_text: {pres_dup}")
    if near and "error" not in near:
        nd = pd.DataFrame([(f">= {t}", *v) for t, v in near.items()],
                          columns=["TF-IDF Cosine", "Pairs", "Records in Groups", "Redundant Records", "Cross-Specialty Pairs"])
        A("- Near-duplicate analysis on usable `presentation_text`:\n")
        A(md_table(nd) + "\n")
    elif near:
        A(f"- Near-duplicate step error: {near['error']}\n")
    A("Duplicate policy: Duplicate groups are assigned a shared `duplicate_group_id`. Splits are group-aware so duplicate notes never cross train/test splits. Primary evaluation de-duplicates to 1 representative note per cluster; full dataset is reported as sensitivity analysis.\n")

    A("## 7. Leakage Analysis: Does Diagnosis Information Appear in Presentation Text?\n")
    if leak.get("n"):
        A(f"Evaluated on {leak['n']} usable records that have a diagnosis section:\n")
        if "overlap_mean" in leak:
            A(f"- Content-word overlap (diagnosis words found in presentation_text): mean {leak['overlap_mean']:.3f}; "
              f"any overlap in {pct(leak['overlap_any'], leak['overlap_n'])}; "
              f">=50% overlap in {pct(leak['overlap_half'], leak['overlap_n'])}; "
              f"100% overlap in {pct(leak['overlap_all'], leak['overlap_n'])}.")
        if "same_group_hit" in leak:
            ratio = leak['same_group_hit'] / leak['other_group_hit'] if leak['other_group_hit'] else float('nan')
            A(f"- Lexicon terms of note's OWN diagnosis group occur in presentation_text in {100 * leak['same_group_hit']:.1f}% "
              f"of {leak['mapped_n']} mapped notes, vs {100 * leak['other_group_hit']:.1f}% across OTHER groups "
              f"(ratio: {ratio:.2f}x).")
        A(f"- Specialty-name words appear in presentation_text in {pct(leak['spec_token_in_presentation'], leak['spec_eval_n'])} of notes.")
        A(f"- Referral diagnosis risk: {pct(leak['referral_cc_n'], leak['cc_records_n'])} of chief complaints originate from "
          "`REASON FOR CONSULTATION / ADMISSION`, which frequently state referral diagnoses.")
        A("\nSafeguard: Description, sample_name, and keywords are held out and never used as features. Masking sensitivity is evaluated in Phase 6.\n")

    A("## 8. Leakage Guards Verification\n")
    if fails:
        A("**STATUS: FAIL**\n")
        for f in fails:
            A(f"- {f}")
        A("")
    else:
        A("**STATUS: PASS**\n")
        A("- Feature columns strictly match `ALLOWED_FEATURE_COLUMNS` (`row_id`, `chief_complaint`, `presentation_text`, `extended_text`).")
        A("- No label-like column names in feature frames.")
        A("- `row_id` is strictly unique.")
        A("- No verbatim diagnosis text copied into presentation_text or extended_text.")
        A("- Static import check passed: `dx_lexicon` is not imported by any feature extraction or clustering module.\n")

    A("## 9. Stratified Manual Review Pack\n")
    A(f"Generated stratified review pack with {n_manual} notes at `reports/manual_review/sample.md` ({tpl_note}).\n")
    A("- Stratum A: 30 usable notes (checks CC, HPI, ROS parsing).")
    A("- Stratum B: 30 usable notes with diagnosis (checks diagnosis extraction and dx_group mapping).")
    A("- Stratum C: 20 excluded notes (checks false exclusion rate).")
    A("\n" + manual_block + "\n")

    A("## 10. Gate 1 Evaluation & Decision (Project Heuristics H1, H3)\n")
    A("> [!NOTE]\n> Thresholds H1 to H7 are project-specific engineering heuristics, not universal scientific standards.\n")
    gate_data = [
        ("H1 Usable presentation records (>=500 GO WITH LIMITATIONS, 300-499 WEAK GO, <300 STOP)",
         len(usable), h1_status),
        ("H3(a) Usable notes with mapped Tier A/B dx_group >= 300",
         len(u_tier_ab_mapped), "MET" if h3_count_met else "NOT MET"),
        ("H3(b) Human-verified Stratum B mapping accuracy >= 70% (n>=30)",
         "Pending human annotation", "PENDING (Label status: PROVISIONAL)"),
        ("H4 Specialties with >= 40 usable records (clinical)",
         n_spec40, "PASS" if n_spec40 >= 6 else "FAIL"),
        ("Chief complaint coverage among usable notes >= 40%",
         f"{100 * cc_cov:.1f}%", "PASS" if cc_cov >= 0.4 else "FAIL"),
        ("Leakage guards", "5/5 guards checked", "PASS" if not fails else "FAIL"),
        ("Raw CSV hash unchanged", f"SHA-256 match", "PASS" if sha_before == sha_after else "FAIL"),
    ]
    A(md_table(pd.DataFrame(gate_data, columns=["Heuristic / Gate Criterion", "Observed Value", "Decision / Status"])) + "\n")

    A(f"### Gate 1 Outcome: **{h1_status}**\n")
    A(f"- **Data sufficiency**: Usable presentation records = {len(usable)} -> **{h1_status}**.")
    A(f"- **Label status**: Human verification of Stratum B is pending. In accordance with Project Heuristic H3, label status is set to **PROVISIONAL**. Medical specialty (clinical categories) will serve as provisional primary proxy label; `dx_group` will serve as secondary exploratory label until human verification is completed.")
    A("- Models and cluster selection remain 100% label-free, ensuring that future verification results do not invalidate or require re-selection of clusters.\n")

    A("## 11. Known Limitations of MTSamples Dataset & Extraction\n")
    A("1. **Unit of analysis**: Transcribed clinical dictations, not unique patients.")
    A("2. **Proxy labels**: `medical_specialty` reflects dictation context, not true patient diagnosis. Document-type labels are administrative artifacts.")
    A("3. **Lexicon noisiness**: Regex/keyword mapping of free-text diagnoses produces unmapped and ambiguous cases.")
    A("4. **AYUSH Scope**: MTSamples is an allopathic dataset. No AYUSH clinical concepts (e.g. Prakriti, Dashavidha Pariksha) exist in this corpus.\n")

    md_path.write_text("\n".join(L_), encoding="utf-8")

    print(f"Generated {md_path}")
    print(f"Total notes: {total} | Usable presentation: {len(usable)} | Usable with dx: {len(u_dx)}")
    print(f"Tier A: {len(u_tier_a)} | Tier B: {len(u_tier_b)} | Tier C: {len(u_tier_c)}")
    print(f"Tier A/B mapped: {len(u_tier_ab_mapped)}")
    print(f"H1 Decision: {h1_status}")
    print(f"Raw CSV SHA-256 unchanged: {sha_before == sha_after}")
    print(f"Leakage guards: {'PASS' if not fails else 'FAIL'}")


if __name__ == "__main__":
    main()
