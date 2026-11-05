"""Split protocol and duplicate grouping for MTSamples.

Rule: Train/test splits must be group-aware over duplicate groups (exact + TF-IDF cosine >= 0.95).
Primary evaluation uses one representative per duplicate group; full set is reported as sensitivity.
This module reads features_input.csv and audit records; it NEVER reads labels.
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import GroupShuffleSplit


def compute_duplicate_groups(texts: list[str], threshold: float = 0.95, block: int = 500) -> list[int]:
    """Assign connected component group IDs to exact and near-duplicates at cosine >= threshold."""
    n = len(texts)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    # 1. Exact match pass
    norm_texts = [re.sub(r"\W+", " ", t.lower()).strip() for t in texts]
    seen = {}
    for i, nt in enumerate(norm_texts):
        if nt in seen:
            union(i, seen[nt])
        else:
            seen[nt] = i

    # 2. TF-IDF cosine pass
    vec = TfidfVectorizer(stop_words="english", sublinear_tf=True)
    X = vec.fit_transform(texts)
    for s in range(0, n, block):
        sims = (X[s:s + block] @ X.T).toarray()
        for k in range(sims.shape[0]):
            sims[k, : s + k + 1] = 0.0
        rr, cc = np.nonzero(sims >= threshold)
        for r, c in zip(rr, cc):
            union(s + int(r), int(c))

    root_to_id = {}
    out = []
    for i in range(n):
        r = find(i)
        if r not in root_to_id:
            root_to_id[r] = len(root_to_id)
        out.append(root_to_id[r])
    return out


def build_splits_and_metadata(proc_dir: Path, rep_dir: Path, seed: int = 42, test_size: float = 0.20) -> dict:
    feats_path = proc_dir / "features_input.csv"
    audit_path = rep_dir / "audit_records.csv"

    if not feats_path.exists():
        raise FileNotFoundError(f"{feats_path} not found. Run audit/preprocessing first.")

    feats = pd.read_csv(feats_path).fillna("")
    n = len(feats)

    # Compute duplicate groups on presentation_text
    dup_ids = compute_duplicate_groups(feats["presentation_text"].tolist(), threshold=0.95)
    feats["duplicate_group_id"] = dup_ids

    # Group-aware train/test split
    gss = GroupShuffleSplit(n_splits=1, test_size=test_size, random_state=seed)
    train_idx, test_idx = next(gss.split(feats, groups=dup_ids))

    split_col = np.empty(n, dtype=object)
    split_col[train_idx] = "train"
    split_col[test_idx] = "test"
    feats["split"] = split_col

    # Mark primary representative per duplicate group
    # (First note encountered in group is representative)
    first_seen_group = set()
    is_rep = []
    for gid in dup_ids:
        if gid not in first_seen_group:
            first_seen_group.add(gid)
            is_rep.append(True)
        else:
            is_rep.append(False)
    feats["is_representative"] = is_rep

    # Save splits.csv
    splits_df = feats[["row_id", "duplicate_group_id", "split", "is_representative"]].copy()
    splits_path = proc_dir / "splits.csv"
    splits_df.to_csv(splits_path, index=False)

    # Build template metadata if audit records exist
    meta_path = proc_dir / "template_metadata.csv"
    if audit_path.exists():
        audit = pd.read_csv(audit_path).fillna("")
        merged_meta = feats[["row_id"]].merge(audit[["row_id", "headers", "other_headers", "presentation_sections"]], on="row_id", how="left")
        merged_meta["header_signature"] = merged_meta["headers"].astype(str)
        merged_meta["word_count"] = feats["presentation_text"].apply(lambda t: len(str(t).split()))
        merged_meta[["row_id", "header_signature", "presentation_sections", "word_count"]].to_csv(meta_path, index=False)

    return {
        "n_total": n,
        "n_groups": len(set(dup_ids)),
        "n_train": len(train_idx),
        "n_test": len(test_idx),
        "n_train_rep": int((splits_df.loc[train_idx, "is_representative"]).sum()),
        "n_test_rep": int((splits_df.loc[test_idx, "is_representative"]).sum()),
        "splits_path": splits_path,
        "meta_path": meta_path if audit_path.exists() else None,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--proc-dir", default="Data/processed")
    ap.add_argument("--rep-dir", default="reports")
    ap.add_argument("--seed", type=int, default=42)
    a = ap.parse_args()

    res = build_splits_and_metadata(Path(a.proc_dir), Path(a.rep_dir), seed=a.seed)
    print("Built splits and metadata:")
    print(f"Total notes: {res['n_total']} across {res['n_groups']} duplicate groups")
    print(f"Train: {res['n_train']} (representatives: {res['n_train_rep']})")
    print(f"Test:  {res['n_test']} (representatives: {res['n_test_rep']})")
    print(f"Wrote {res['splits_path']}")


if __name__ == "__main__":
    main()

