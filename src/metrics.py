"""Standard evaluation metrics for SIH26047.

Computes:
- Cluster purity
- Adjusted Rand Index (ARI)
- Normalized Mutual Information (NMI)
- Majority-class purity reference
- Permutation null distribution (mean and 95th percentile)
- Bootstrap 95% confidence intervals
- Cosine silhouette score

Used by Phase 4 (baseline), Phase 5 (experiments), and Phase 6 (evaluation).
"""
from __future__ import annotations

import math
from collections import Counter
from typing import Any

import numpy as np
import pandas as pd
from sklearn.metrics import adjusted_rand_score, normalized_mutual_info_score, silhouette_score


def compute_purity(y_true: list[Any] | np.ndarray, y_pred: list[Any] | np.ndarray) -> float:
    """Compute cluster purity: sum_k max_j |c_k intersect y_j| / N."""
    y_true = np.asarray(y_true)
    y_pred = np.asarray(y_pred)
    if len(y_true) == 0 or len(y_pred) == 0:
        return 0.0

    total_correct = 0
    for cluster_id in np.unique(y_pred):
        mask = (y_pred == cluster_id)
        true_labels_in_cluster = y_true[mask]
        if len(true_labels_in_cluster) > 0:
            counts = Counter(true_labels_in_cluster)
            total_correct += counts.most_common(1)[0][1]
    return float(total_correct / len(y_true))


def majority_class_purity(y_true: list[Any] | np.ndarray) -> float:
    """Theoretical lower bound for purity: predicting single largest class."""
    if len(y_true) == 0:
        return 0.0
    counts = Counter(y_true)
    return float(counts.most_common(1)[0][1] / len(y_true))


def compute_metrics_bundle(
    y_true: list[Any] | np.ndarray,
    y_pred: list[Any] | np.ndarray,
    X: np.ndarray | None = None,
    n_permutations: int = 100,
    n_bootstraps: int = 100,
    seed: int = 42,
) -> dict[str, Any]:
    """Compute complete metric bundle with permutation null and bootstrap CIs."""
    y_true = np.asarray(y_true)
    y_pred = np.asarray(y_pred)
    n = len(y_true)

    if n == 0 or len(np.unique(y_pred)) < 2:
        return {
            "n": n,
            "n_clusters": int(len(np.unique(y_pred))),
            "purity": 0.0,
            "majority_purity": 0.0,
            "ari": 0.0,
            "nmi": 0.0,
            "silhouette": None,
            "permutation_null": {},
            "bootstrap_ci": {},
        }

    # Point metrics
    purity = compute_purity(y_true, y_pred)
    maj_purity = majority_class_purity(y_true)
    ari = float(adjusted_rand_score(y_true, y_pred))
    nmi = float(normalized_mutual_info_score(y_true, y_pred))

    sil = None
    if X is not None and 1 < len(np.unique(y_pred)) < n:
        try:
            sil = float(silhouette_score(X, y_pred, metric="cosine"))
        except Exception:
            sil = None

    # Permutation null: shuffle true labels
    rng = np.random.default_rng(seed)
    perm_purity = []
    perm_ari = []
    perm_nmi = []
    for _ in range(n_permutations):
        shuffled_y = rng.permutation(y_true)
        perm_purity.append(compute_purity(shuffled_y, y_pred))
        perm_ari.append(float(adjusted_rand_score(shuffled_y, y_pred)))
        perm_nmi.append(float(normalized_mutual_info_score(shuffled_y, y_pred)))

    # Bootstrap CIs: resample data indices
    boot_purity = []
    boot_ari = []
    boot_nmi = []
    for _ in range(n_bootstraps):
        boot_idx = rng.choice(n, size=n, replace=True)
        yt_boot = y_true[boot_idx]
        yp_boot = y_pred[boot_idx]
        if len(np.unique(yp_boot)) >= 2 and len(np.unique(yt_boot)) >= 2:
            boot_purity.append(compute_purity(yt_boot, yp_boot))
            boot_ari.append(float(adjusted_rand_score(yt_boot, yp_boot)))
            boot_nmi.append(float(normalized_mutual_info_score(yt_boot, yp_boot)))

    def ci(arr):
        if not arr:
            return (0.0, 0.0)
        return (float(np.percentile(arr, 2.5)), float(np.percentile(arr, 97.5)))

    return {
        "n": n,
        "n_clusters": int(len(np.unique(y_pred))),
        "purity": round(purity, 4),
        "majority_purity": round(maj_purity, 4),
        "ari": round(ari, 4),
        "nmi": round(nmi, 4),
        "silhouette": round(sil, 4) if sil is not None else None,
        "permutation_null": {
            "n_permutations": n_permutations,
            "purity_mean": round(float(np.mean(perm_purity)), 4) if perm_purity else 0.0,
            "purity_p95": round(float(np.percentile(perm_purity, 95)), 4) if perm_purity else 0.0,
            "empirical_p_purity": round(float((sum(s >= purity for s in perm_purity) + 1) / (len(perm_purity) + 1)), 4) if perm_purity else 1.0,
            "ari_mean": round(float(np.mean(perm_ari)), 4) if perm_ari else 0.0,
            "ari_p95": round(float(np.percentile(perm_ari, 95)), 4) if perm_ari else 0.0,
            "empirical_p_ari": round(float((sum(s >= ari for s in perm_ari) + 1) / (len(perm_ari) + 1)), 4) if perm_ari else 1.0,
            "nmi_mean": round(float(np.mean(perm_nmi)), 4) if perm_nmi else 0.0,
            "nmi_p95": round(float(np.percentile(perm_nmi, 95)), 4) if perm_nmi else 0.0,
        },
        "bootstrap_ci": {
            "n_bootstraps": n_bootstraps,
            "purity_ci95": [round(x, 4) for x in ci(boot_purity)],
            "ari_ci95": [round(x, 4) for x in ci(boot_ari)],
            "nmi_ci95": [round(x, 4) for x in ci(boot_nmi)],
        },
    }

