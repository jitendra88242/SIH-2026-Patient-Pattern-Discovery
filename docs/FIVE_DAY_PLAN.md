# Five-day execution plan

Sprint start: 2026-11-02 (Day 1). Goal: a working, reproducible prototype with honestly evaluated ML results, not a clinically validated system.

| Day | Deliverables | Done when |
|---|---|---|
| **1. Dataset + foundation** | Dataset discovery and audit; licence/access verification; data quality, labels, missing values, duplicates; project structure and environment | `DATASET_AUDIT.md` generated from the real CSV; manual extraction accuracy scored; leakage guards PASS; Day 1 gate decided; repo structure reviewed and pushed |
| **2. ML pipeline** | Text preprocessing and feature extraction; chief-complaint baseline; multiple clustering experiments | One config-driven experiment runner reproduces all runs; baseline defined and frozen before looking at scores |
| **3. Evaluation** | Purity, ARI, silhouette; stability and cluster interpretation; best-model selection without label leakage | Single results table (baseline vs best model, matched k); stability reported; model chosen on label-free criteria only |
| **4. Backend + frontend** | FastAPI endpoints; patient case-taking form; pattern matching; results dashboard | `/match` returns pattern + similarity for a new history; tests pass; form calls it end to end |
| **5. Integration** | Testing and bug fixing; UI animations and polish; README, architecture, demo preparation | Clean-clone reproduction works; demo script rehearsed; limitations documented |

## Proposed refinements (not yet approved by you)
- Day 2: planned grid = {TF-IDF, sentence embeddings} x {CC only, history, full history} x {none, SVD, UMAP} x {KMeans, Agglomerative, HDBSCAN}, k in 6..30. Baseline = fixed complaint-category lexicon, frozen before scoring, plus a "CC-only TF-IDF + KMeans" ablation.
- Day 3: 80/20 split with duplicate groups kept together; metrics reported on both; new histories assigned by nearest centroid so the tool is validated out of sample.
- Day 4 fallback: if `/match` is not stable by end of Day 4, ship a minimal Streamlit front end and skip animation work.
- Frontend stack (Next.js, TypeScript, Tailwind, shadcn/ui, Recharts) starts only after the ML approach is validated.

## Top risks
1. Too few usable records after filtering (gate: >= 500).
2. Chief-complaint extraction too sparse, making the baseline weak or meaningless.
3. Clusters reflect note template/format rather than clinical presentation.
4. Silhouette very low in high-dimensional embeddings and not explained.
5. Time lost on frontend before ML results are solid.
6. Overclaiming ("diagnosis", "clinical validation").
