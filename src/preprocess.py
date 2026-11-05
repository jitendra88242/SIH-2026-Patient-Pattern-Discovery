"""Preprocessing for MTSamples.

Rules:
  * the raw CSV is never modified;
  * no record is silently dropped: every record gets a row in the audit table
    with an explicit exclusion_reason ("" means usable);
  * features and labels are written to SEPARATE files.
"""
from __future__ import annotations

from pathlib import Path

import pandas as pd

import dx_lexicon as L
import sections as S
from feature_inputs import build_feature_frame

MIN_HISTORY_WORDS = 15


def load_raw(path: Path) -> pd.DataFrame:
    return pd.read_csv(path)


def extract_all(df: pd.DataFrame) -> pd.DataFrame:
    has_src = "Unnamed: 0" in df.columns
    rows = []
    for pos, rec in enumerate(df.to_dict("records")):
        text = rec.get("transcription")
        has_text = isinstance(text, str) and bool(text.strip())
        e = S.extract(text if has_text else "")
        spec_raw = rec.get("medical_specialty")
        spec_raw = spec_raw if isinstance(spec_raw, str) else ""
        specialty = spec_raw.strip() or "UNKNOWN"

        has_cc = bool(e["chief_complaint"])
        has_hpi = "HPI" in e["history_sections"].split("|")
        hist_words = len(e["history_text"].split())
        if not has_text:
            reason = "missing_transcription"
        elif e["n_headers"] == 0:
            reason = "no_headers_parsed"
        elif not (has_cc or has_hpi):
            reason = "no_cc_or_hpi"
        elif hist_words < MIN_HISTORY_WORDS:
            reason = "history_too_short"
        else:
            reason = ""
        dx_text = e["dx_text"]
        has_dx = len(dx_text) >= 3
        rows.append({
            "row_id": pos,
            "source_index": rec["Unnamed: 0"] if has_src else pos,
            "specialty_raw": spec_raw,
            "specialty": specialty,
            "has_text": has_text,
            **e,
            "has_cc": has_cc,
            "has_hpi": has_hpi,
            "has_any_history_section": bool(e["history_sections"]),
            "history_words": hist_words,
            "has_dx": has_dx,
            "dx_group": L.map_dx(dx_text) if has_dx else "",
            "exclusion_reason": reason,
            "usable": reason == "",
        })
    return pd.DataFrame(rows)


def build_outputs(records: pd.DataFrame, out_root: Path) -> dict:
    proc = out_root / "Data" / "processed"
    rep = out_root / "reports"
    proc.mkdir(parents=True, exist_ok=True)
    rep.mkdir(parents=True, exist_ok=True)

    usable = records[records["usable"]]
    feats = build_feature_frame(usable)
    labels = usable.loc[:, ["row_id", "specialty", "dx_kind", "dx_source", "dx_text", "dx_group"]]
    excluded = records.loc[~records["usable"], ["row_id", "specialty", "exclusion_reason"]]

    paths = {
        "features": proc / "features_input.csv",
        "labels": proc / "labels_heldout.csv",
        "excluded": proc / "excluded_records.csv",
        "audit_records": rep / "audit_records.csv",
    }
    feats.to_csv(paths["features"], index=False)
    labels.to_csv(paths["labels"], index=False)
    excluded.to_csv(paths["excluded"], index=False)
    records.to_csv(paths["audit_records"], index=False)
    return {"paths": paths, "features": feats, "labels": labels, "excluded": excluded}
