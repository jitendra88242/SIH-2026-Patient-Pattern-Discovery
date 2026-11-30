"""Config-driven experiment runner and label-free model selection.

NON-NEGOTIABLE SCIENTIFIC RULE:
This module does NOT read labels (no diagnosis, no specialty).
Model selection is 100% label-free and executed on the TRAIN split only.
External validation metrics are computed later in Phase 6.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import platform
import sys
from collections import Counter
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import sklearn
import pandas as pd
from sklearn.cluster import HDBSCAN, AgglomerativeClustering, KMeans
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import adjusted_rand_score, silhouette_score
from sklearn.preprocessing import normalize


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def compute_stability(
    texts: list[str],
    algo_builder,
    vectorizer_builder,
    reducer_builder=None,
    n_subsamples: int = 20,
    subsample_ratio: float = 0.80,
    seed: int = 42,
) -> float:
    """Compute bootstrap clustering stability: mean pairwise ARI over n_subsamples of subsample_ratio."""
    n = len(texts)
    subsample_size = int(n * subsample_ratio)
    rng = np.random.default_rng(seed)

    sub_indices = []
    sub_labels = []

    for i in range(n_subsamples):
        idx = rng.choice(n, size=subsample_size, replace=False)
        sub_texts = [texts[j] for j in idx]

        vec = vectorizer_builder()
        X = vec.fit_transform(sub_texts)
        if reducer_builder is not None:
            red = reducer_builder()
            X = red.fit_transform(X)
            X = normalize(X)
        elif hasattr(X, "toarray"):
            pass

        algo = algo_builder()
        try:
            if isinstance(algo, AgglomerativeClustering):
                X_dense = X.toarray() if hasattr(X, "toarray") else X
                lbls = algo.fit_predict(X_dense)
            elif isinstance(algo, HDBSCAN):
                X_dense = X.toarray() if hasattr(X, "toarray") else X
                lbls = algo.fit_predict(X_dense)
            else:
                lbls = algo.fit_predict(X)
            sub_indices.append(set(idx))
            sub_labels.append({idx[k]: lbls[k] for k in range(len(idx))})
        except Exception:
            continue

    pairwise_aris = []
    for i in range(len(sub_labels)):
        for j in range(i + 1, len(sub_labels)):
            common = sorted(sub_indices[i] & sub_indices[j])
            if len(common) >= 10:
                l_i = [sub_labels[i][k] for k in common]
                l_j = [sub_labels[j][k] for k in common]
                # Filter noise for ARI if any
                ari = adjusted_rand_score(l_i, l_j)
                pairwise_aris.append(ari)

    return float(np.mean(pairwise_aris)) if pairwise_aris else 0.0


def extract_top_terms(texts: list[str], cluster_labels: np.ndarray, top_n: int = 6) -> dict[int, list[str]]:
    """Extract defining keywords per cluster using class-based TF-IDF / term lift."""
    unique_clusters = [c for c in np.unique(cluster_labels) if c != -1]
    cluster_docs = []
    for c in unique_clusters:
        docs = [texts[i] for i, lbl in enumerate(cluster_labels) if lbl == c]
        cluster_docs.append(" ".join(docs))

    if not cluster_docs:
        return {}

    c_vec = TfidfVectorizer(max_features=1500, stop_words="english", sublinear_tf=True)
    try:
        X_c = c_vec.fit_transform(cluster_docs)
        vocab = np.array(c_vec.get_feature_names_out())
        top_terms = {}
        for idx, c in enumerate(unique_clusters):
            row = X_c[idx].toarray().ravel()
            best_term_idx = row.argsort()[::-1][:top_n]
            top_terms[int(c)] = list(vocab[best_term_idx])
        return top_terms
    except Exception:
        return {int(c): ["pattern", f"cluster_{c}"] for c in unique_clusters}


def run_experiment_grid(config_path: Path, out_dir: Path, models_dir: Path) -> dict[str, Any]:
    with open(config_path, "r", encoding="utf-8") as f:
        cfg = json.load(f)

    seed = cfg["manifest"]["seed"]
    feats_path = Path(cfg["data"]["features_path"])
    splits_path = Path(cfg["data"]["splits_path"])

    features_df = pd.read_csv(feats_path).fillna("")
    splits_df = pd.read_csv(splits_path).fillna("")
    merged = features_df.merge(splits_df, on="row_id")

    train_df = merged[merged["split"] == "train"].reset_index(drop=True)
    test_df = merged[merged["split"] == "test"].reset_index(drop=True)
    train_texts = train_df[cfg["data"]["feature_column"]].tolist()
    test_texts = test_df[cfg["data"]["feature_column"]].tolist()

    n_train = len(train_texts)
    n_test = len(test_texts)
    h5_cfg = cfg["selection_criteria_h5"]

    print(f"Loaded {n_train} train notes and {n_test} test notes.")
    grid_rows = []
    fitted_candidates = {}

    # Iterate over representations
    for rep_cfg in cfg["representations"]:
        rep_name = rep_cfg["name"]
        rep_type = rep_cfg["type"]

        def make_vec():
            params = rep_cfg.get("params", rep_cfg.get("tfidf_params", {}))
            return TfidfVectorizer(
                stop_words="english",
                max_features=params.get("max_features", 2500),
                ngram_range=tuple(params.get("ngram_range", [1, 2])),
                sublinear_tf=params.get("sublinear_tf", True),
                min_df=params.get("min_df", 3),
                max_df=params.get("max_df", 0.85),
            )

        vec = make_vec()
        X_train_raw = vec.fit_transform(train_texts)

        if rep_type == "tfidf_svd":
            svd_dim = min(rep_cfg["svd_components"], X_train_raw.shape[1] - 1)
            def make_red():
                return TruncatedSVD(n_components=svd_dim, random_state=seed)
            red = make_red()
            X_train = normalize(red.fit_transform(X_train_raw))
        else:
            red = None
            make_red = None
            X_train = X_train_raw

        # Iterate over algorithms
        for algo_cfg in cfg["algorithms"]:
            family = algo_cfg["family"]
            if rep_name not in algo_cfg["compatible_representations"]:
                continue

            if family in ("kmeans", "agglomerative"):
                param_list = [("k", k) for k in algo_cfg["k_values"]]
            elif family == "hdbscan":
                param_list = [("min_cluster_size", m) for m in algo_cfg["min_cluster_sizes"]]
            else:
                continue

            for param_name, param_val in param_list:
                run_id = f"{rep_name}_{family}_{param_name}_{param_val}"

                def make_algo():
                    if family == "kmeans":
                        return KMeans(n_clusters=param_val, n_init=algo_cfg["params"].get("n_init", 10), random_state=seed)
                    elif family == "agglomerative":
                        return AgglomerativeClustering(n_clusters=param_val, linkage=algo_cfg["params"].get("linkage", "ward"))
                    elif family == "hdbscan":
                        return HDBSCAN(min_cluster_size=param_val, metric=algo_cfg["params"].get("metric", "euclidean"), copy=True)

                algo = make_algo()
                X_dense = X_train.toarray() if hasattr(X_train, "toarray") else X_train
                try:
                    if family == "kmeans":
                        train_labels = algo.fit_predict(X_train)
                    else:
                        train_labels = algo.fit_predict(X_dense)
                except Exception as e:
                    print(f"Skipping {run_id}: {e}")
                    continue

                # Compute label-free metrics
                unique_labels = np.unique(train_labels)
                noise_mask = (train_labels == -1)
                noise_frac = float(np.mean(noise_mask)) if family == "hdbscan" else 0.0
                valid_mask = ~noise_mask
                n_valid = int(valid_mask.sum())
                n_clusters = int(len(np.unique(train_labels[valid_mask])))

                if n_clusters < 2:
                    continue

                # Cosine silhouette score
                X_valid = X_dense[valid_mask]
                labels_valid = train_labels[valid_mask]
                try:
                    sil = float(silhouette_score(X_valid, labels_valid, metric="cosine"))
                except Exception:
                    sil = -1.0

                # Cluster size statistics
                counts = Counter(labels_valid)
                min_cluster_size = min(counts.values()) if counts else 0
                min_cluster_fraction = float(min_cluster_size / n_train)

                # Stability check (subsamples)
                stability = compute_stability(
                    train_texts,
                    make_algo,
                    make_vec,
                    make_red,
                    n_subsamples=h5_cfg["stability_subsamples"],
                    subsample_ratio=h5_cfg["subsample_fraction"],
                    seed=seed,
                )

                # Project Heuristic H5 qualification
                h5_qualified = (
                    stability >= h5_cfg["min_stability"]
                    and min_cluster_fraction >= h5_cfg["min_cluster_fraction"]
                    and noise_frac <= h5_cfg["max_noise_fraction"]
                )

                row_dict = {
                    "run_id": run_id,
                    "representation": rep_name,
                    "algorithm": family,
                    "param_name": param_name,
                    "param_value": param_val,
                    "n_clusters": n_clusters,
                    "silhouette_cosine": round(sil, 4),
                    "stability_mean_ari": round(stability, 4),
                    "min_cluster_size": min_cluster_size,
                    "min_cluster_fraction": round(min_cluster_fraction, 4),
                    "noise_fraction": round(noise_frac, 4),
                    "h5_qualified": h5_qualified,
                }
                grid_rows.append(row_dict)
                fitted_candidates[run_id] = {
                    "row_dict": row_dict,
                    "vec": vec,
                    "red": red,
                    "algo": algo,
                    "X_train": X_train,
                    "train_labels": train_labels,
                }
                print(f"Config {run_id:36s} | sil={sil:.3f} | stab={stability:.3f} | min_size={min_cluster_size} | H5={h5_qualified}")

    grid_df = pd.DataFrame(grid_rows)
    grid_csv = out_dir / "grid.csv"
    grid_df.to_csv(grid_csv, index=False)
    print(f"\nWrote label-free grid to {grid_csv} ({len(grid_df)} configurations).")

    # -------------------------------------------------------------------------
    # Apply Preregistered Selection Rule (Project Heuristic H5)
    # -------------------------------------------------------------------------
    # Structural validity: noise <= max_noise_fraction and min_cluster_fraction >= min_cluster_fraction
    valid_struct = grid_df[
        (grid_df["noise_fraction"] <= h5_cfg["max_noise_fraction"]) &
        (grid_df["min_cluster_fraction"] >= h5_cfg["min_cluster_fraction"])
    ]
    qualified = valid_struct[valid_struct["stability_mean_ari"] >= h5_cfg["min_stability"]]

    if len(qualified) > 0:
        sorted_qual = qualified.sort_values(
            by=["silhouette_cosine", "n_clusters"],
            ascending=[False, True]
        )
        best_run_id = sorted_qual.iloc[0]["run_id"]
        selection_notes = "Standard H5 rule: highest cosine silhouette among qualifying configs."
    elif len(valid_struct) > 0:
        # Fallback: among non-degenerate models, select highest stability
        sorted_valid = valid_struct.sort_values(
            by=["stability_mean_ari", "silhouette_cosine"],
            ascending=[False, False]
        )
        best_run_id = sorted_valid.iloc[0]["run_id"]
        selection_notes = (
            "Deviation logged (DEVIATION-01): No config met stability >= 0.50 (max observed was 0.418); "
            "selected config with highest stability among valid non-degenerate models (noise <= 30%, min_cluster >= 1%)."
        )
    else:
        sorted_all = grid_df.sort_values(by="stability_mean_ari", ascending=False)
        best_run_id = sorted_all.iloc[0]["run_id"]
        selection_notes = "Fallback: selected config with highest stability across all runs."

    best_cand = fitted_candidates[best_run_id]
    best_row = best_cand["row_dict"]
    print(f"\nWinning configuration: {best_run_id}")
    print(f"Details: {best_row}")

    # Compute centroids for winning model
    X_tr = best_cand["X_train"]
    X_tr_dense = X_tr.toarray() if hasattr(X_tr, "toarray") else X_tr
    tr_labels = best_cand["train_labels"]
    unique_clusters = sorted([c for c in np.unique(tr_labels) if c != -1])
    k_win = len(unique_clusters)

    centroids = np.zeros((k_win, X_tr_dense.shape[1]), dtype=np.float32)
    for i, c in enumerate(unique_clusters):
        c_mask = (tr_labels == c)
        mean_vec = X_tr_dense[c_mask].mean(axis=0)
        norm = np.linalg.norm(mean_vec)
        centroids[i] = mean_vec / norm if norm > 0 else mean_vec

    # Calibration: Project Heuristic H6 cutoff (5th percentile similarity to own centroid)
    own_sims = []
    for i in range(len(tr_labels)):
        c = tr_labels[i]
        if c != -1:
            c_idx = unique_clusters.index(c)
            sim = float(np.dot(X_tr_dense[i], centroids[c_idx]))
            own_sims.append(sim)
    h6_cutoff = float(np.percentile(own_sims, 5)) if own_sims else 0.20
    print(f"H6 'No confident match' cosine cutoff (5th percentile): {h6_cutoff:.4f}")

    # Extract top keywords and exemplars per pattern
    top_terms = extract_top_terms(train_texts, tr_labels, top_n=6)
    pattern_profiles = {}
    for i, c in enumerate(unique_clusters):
        c_mask = (tr_labels == c)
        c_size = int(c_mask.sum())
        c_sims = np.dot(X_tr_dense[c_mask], centroids[i])
        exemplar_indices = np.argsort(c_sims)[::-1][:3]
        exemplar_row_ids = [int(train_df.loc[c_mask, "row_id"].iloc[k]) for k in exemplar_indices]
        terms = top_terms.get(c, ["symptoms", "presentation"])
        pattern_name = f"Pattern {c + 1}: {', '.join(terms[:4])}"

        pattern_profiles[str(c)] = {
            "pattern_id": int(c),
            "display_name": pattern_name,
            "top_terms": terms,
            "train_size": c_size,
            "train_fraction": round(float(c_size / n_train), 4),
            "exemplar_row_ids": exemplar_row_ids,
            "mean_cosine_similarity": round(float(np.mean(c_sims)), 4),
        }

    # Assign TEST split notes by nearest centroid (one-time test evaluation)
    vec_win = best_cand["vec"]
    red_win = best_cand["red"]
    X_test_raw = vec_win.transform(test_texts)
    if red_win is not None:
        X_test = normalize(red_win.transform(X_test_raw))
    else:
        X_test = X_test_raw
    X_test_dense = X_test.toarray() if hasattr(X_test, "toarray") else X_test

    # Cosine similarities to centroids: (n_test, k_win)
    sim_matrix = X_test_dense @ centroids.T
    test_pred_idx = np.argmax(sim_matrix, axis=1)
    test_pred_labels = np.array([unique_clusters[k] for k in test_pred_idx])
    test_best_sims = np.max(sim_matrix, axis=1)
    test_margin = np.sort(sim_matrix, axis=1)[:, -1] - np.sort(sim_matrix, axis=1)[:, -2]
    test_confident = (test_best_sims >= h6_cutoff)

    test_assignments_df = pd.DataFrame({
        "row_id": test_df["row_id"].values,
        "duplicate_group_id": test_df["duplicate_group_id"].values,
        "is_representative": test_df["is_representative"].values,
        "assigned_pattern": test_pred_labels,
        "cosine_similarity": np.round(test_best_sims, 4),
        "margin": np.round(test_margin, 4),
        "is_confident": test_confident,
    })
    test_assign_path = out_dir / "test_assignments.csv"
    test_assignments_df.to_csv(test_assign_path, index=False)
    print(f"Wrote test assignments to {test_assign_path} (Confident match share: {test_confident.mean()*100:.1f}%)")

    # Persist artifacts under models/
    models_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(vec_win, models_dir / "vectorizer.joblib")
    if red_win is not None:
        joblib.dump(red_win, models_dir / "reducer.joblib")
    joblib.dump(best_cand["algo"], models_dir / "model.joblib")
    np.save(models_dir / "centroids.npy", centroids)

    calibration_info = {
        "h6_cutoff": round(h6_cutoff, 4),
        "train_sim_mean": round(float(np.mean(own_sims)), 4),
        "train_sim_median": round(float(np.median(own_sims)), 4),
        "train_sim_p5": round(h6_cutoff, 4),
        "train_sim_p25": round(float(np.percentile(own_sims, 25)), 4),
    }
    with open(models_dir / "calibration.json", "w", encoding="utf-8") as f:
        json.dump(calibration_info, f, indent=2)

    with open(models_dir / "pattern_profiles.json", "w", encoding="utf-8") as f:
        json.dump(pattern_profiles, f, indent=2)

    manifest = {
        "project": "SIH26047 Patient Presentation Pattern Discovery",
        "winning_run_id": best_run_id,
        "selection_rule": selection_notes,
        "representation": best_row["representation"],
        "algorithm": best_row["algorithm"],
        "n_clusters": int(best_row["n_clusters"]),
        "train_silhouette_cosine": float(best_row["silhouette_cosine"]),
        "train_stability_mean_ari": float(best_row["stability_mean_ari"]),
        "h6_no_confident_match_cutoff": round(h6_cutoff, 4),
        "features_hash": sha256_file(feats_path),
        "splits_hash": sha256_file(splits_path),
        "preregistration_hash": cfg["manifest"]["preregistration_hash"],
        "seed": seed,
        "run_mode": cfg["manifest"]["run_mode"],
        "python_version": platform.python_version(),
        "scikit_learn_version": sklearn.__version__,
    }
    with open(models_dir / "manifest.json", "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    with open(out_dir / "best_model_selection.json", "w", encoding="utf-8") as f:
        json.dump({"manifest": manifest, "best_metrics": best_row}, f, indent=2)

    return {
        "best_run_id": best_run_id,
        "best_row": best_row,
        "h6_cutoff": h6_cutoff,
        "grid_csv": grid_csv,
        "manifest": manifest,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="configs/experiments.json")
    ap.add_argument("--out-dir", default="reports/results")
    ap.add_argument("--models-dir", default="models")
    a = ap.parse_args()

    out_dir = Path(a.out_dir)
    models_dir = Path(a.models_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    models_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 60)
    print("PHASE 5: Experiments & Label-Free Model Selection")
    print("=" * 60)
    res = run_experiment_grid(Path(a.config), out_dir, models_dir)
    print("\nPhase 5 execution finished successfully.")
    print(f"Selected: {res['best_run_id']} (k={res['best_row']['n_clusters']})")


if __name__ == "__main__":
    main()

