"""What the clustering pipeline is allowed to see.

This module deliberately does not import any label or diagnosis module.
Everything the model may read is in ALLOWED_FEATURE_COLUMNS; everything else
(specialty, diagnosis text/group, description, sample_name, keywords) lives in
a separate held-out labels file.
"""
from __future__ import annotations

import re

import pandas as pd

ALLOWED_FEATURE_COLUMNS = ["row_id", "chief_complaint", "presentation_text", "extended_text"]
FORBIDDEN_NAME_PARTS = ("specialty", "dx", "diagnos", "label", "impression",
                        "assessment", "description", "keyword", "sample_name")


def build_feature_frame(records: pd.DataFrame) -> pd.DataFrame:
    feats = records.loc[:, ALLOWED_FEATURE_COLUMNS].copy()
    feats["chief_complaint"] = feats["chief_complaint"].fillna("")
    feats["presentation_text"] = feats["presentation_text"].fillna("")
    feats["extended_text"] = feats["extended_text"].fillna("")
    return feats.reset_index(drop=True)


def _norm(s: str) -> str:
    return re.sub(r"\W+", " ", str(s).lower()).strip()


def verify_leakage_guards(features: pd.DataFrame, labels: pd.DataFrame | None = None) -> list[str]:
    """Return a list of failure messages (empty list = all guards pass)."""
    failures = []
    if list(features.columns) != ALLOWED_FEATURE_COLUMNS:
        failures.append(f"feature columns {list(features.columns)} != {ALLOWED_FEATURE_COLUMNS}")
    for c in features.columns:
        if c == "row_id":
            continue
        if any(p in c.lower() for p in FORBIDDEN_NAME_PARTS):
            failures.append(f"forbidden column name in features: {c}")
    if features["row_id"].duplicated().any():
        failures.append("row_id is not unique in features")
    if labels is not None and "dx_text" in labels.columns:
        merged = features.merge(labels[["row_id", "dx_text"]], on="row_id", how="inner")
        for rid, pres, ext, dx in zip(merged.row_id,
                                     merged["presentation_text"] if "presentation_text" in merged else merged.get("history_text", [""] * len(merged)),
                                     merged["extended_text"] if "extended_text" in merged else merged.get("history_text", [""] * len(merged)),
                                     merged.dx_text):
            dxn = _norm(dx) if isinstance(dx, str) else ""
            if len(dxn) >= 25:
                if dxn in _norm(pres):
                    failures.append(f"row {rid}: diagnosis text copied verbatim into presentation_text")
                if dxn in _norm(ext):
                    failures.append(f"row {rid}: diagnosis text copied verbatim into extended_text")
    return failures
