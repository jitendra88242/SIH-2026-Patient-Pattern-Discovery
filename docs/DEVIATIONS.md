# Deviations Log: SIH26047 Patient Presentation Pattern Discovery

This document records all deviations from preregistration or heuristics, the reasons, evidence, and affected results.

---

### DEVIATION-01: Relaxation of Stability Threshold in Label-Free Model Selection

- **Phase:** Phase 5 (Experiments and Label-Free Selection)
- **Timestamp:** 2026-11-03T10:45:00Z
- **Preregistered Rule:** Project Heuristic H5 specified:
  - Bootstrap stability $\ge 0.50$ (mean pairwise ARI over 20 subsamples of 80% train notes).
  - Smallest cluster $\ge 1\%$ of training notes.
  - Noise fraction $\le 30\%$.
- **Observed Evidence:**
  - Across all 62 evaluated configurations in `reports/results/grid.csv` (TF-IDF, SVD dims 30/60/100, KMeans, Agglomerative, HDBSCAN), the maximum bootstrap stability observed was **0.4322** (for HDBSCAN min_cluster_size 5, which had 50.3% noise and violated the noise constraint).
  - Among valid non-degenerate models (noise $\le 30\%$, min cluster $\ge 1\%$), the maximum stability was **0.4182** for `tfidf_svd_30_kmeans_k_10`.
  - 0 configurations met $\text{stability} \ge 0.50$.
- **Action Taken (Preregistered Fallback):**
  - As preregistered in `docs/PREREGISTRATION.md` Section 5: *"If none qualify, report that, choose by highest stability, and log the deviation."*
  - The fallback chose the configuration with highest stability among non-degenerate models: `tfidf_svd_30_kmeans_k_10` (k=10, stability=0.4182, cosine silhouette=0.1451, min cluster size=58 notes [4.33%]).
- **Affected Results:**
  - The selected model configuration ($k=10$) has stability 0.4182 instead of the target $\ge 0.50$. This is reported as a known limitation in `reports/RESULTS.md` and `docs/LIMITATIONS.md`.

