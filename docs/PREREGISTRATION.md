# PREREGISTRATION: SIH26047 Patient Presentation Pattern Discovery

- **Protocol Version:** 1.0 (Preregistered before any clustering run)
- **Problem Statement ID:** SIH26047 (Ministry of Ayush)
- **Assigned Scope:** "Presentation Pattern Discovery in Structured Patient Histories"
- **Date:** 2026-11-03
- **Git Status:** Clean pre-run workspace; no clustering models trained yet.

> [!IMPORTANT]
> Scientific integrity statement: This document preregisters all representations, algorithms, hyperparameter grids, splitting strategies, baseline definitions, evaluation metrics, and selection rules BEFORE executing any clustering experiments. Every heuristic used is a project-specific engineering heuristic (H1 to H7), not an arbitrary post-hoc adjustment or universal clinical standard.

---

## 1. Unit of Analysis and Inclusion Criteria

1. **Unit of Analysis**: Individual transcribed medical notes from the MTSamples corpus. Rows represent dictated clinical notes, NOT unique verified patients.
2. **Inclusion Criteria (Project Heuristic H2)**:
   - Transcription text present and non-empty.
   - At least one recognized section header parsed.
   - Chief Complaint (CC) or History of Present Illness (HPI) present.
   - At least 15 words of `presentation_text`.
   - Notes with verbatim diagnosis text (>= 25 characters) matching presentation text are excluded to strictly prevent label leakage.
3. **Data Sufficiency Gates (Project Heuristic H1)**:
   - `< 300` usable records: CRITICAL NO-GO (Stop clustering).
   - `300 - 499` usable records: WEAK GO (Proceed with wide uncertainty bounds).
   - `>= 500` usable records: GO WITH LIMITATIONS (Gate 1 observed: 1,678 usable records -> GO WITH LIMITATIONS).

---

## 2. Feature Definitions & Preregistered Ablations

Primary clustering features must represent presenting history ONLY. No diagnosis, exam findings, procedures, or treatment plans are ever permitted into feature inputs.

- **Primary Feature (A3)**: `presentation_text` = Chief Complaint (`CC`) + History of Present Illness (`HPI`) + Review of Systems (`ROS`).
- **Ablation Suite**:
  - **A1 (CC only)**: Chief Complaint section only.
  - **A2 (CC + HPI)**: Chief Complaint + History of Present Illness.
  - **A3 (Primary: CC + HPI + ROS)**: Standard `presentation_text`.
  - **A4 (Extended History)**: A3 + Past Medical/Surgical History (`PAST_HX`) + Medications (`MEDS`) + Allergies (`ALLERGY`) + Family/Social History (`FAM_SOC`) (`extended_text`).

---

## 3. Data Splitting & Duplicate Group Protocol

1. **Train / Test Split**: 80% train, 20% test, fixed random seed `42`.
2. **Group-Aware Splitting**:
   - Duplicate groups defined by TF-IDF cosine similarity `>= 0.95` on `presentation_text` plus exact normalized transcription duplicates.
   - Each group is assigned a `duplicate_group_id`.
   - Splitting uses `GroupShuffleSplit` on `duplicate_group_id` so that duplicate and near-duplicate notes NEVER cross the train/test boundary.
3. **Primary Evaluation Sample**:
   - One representative note per duplicate group in the test set.
   - The full (un-deduplicated) test split is reported as a sensitivity analysis.
4. **Held-out Split Protocol**:
   - The test split is held out completely during model training, hyperparameter exploration, and model selection.
   - The test split is evaluated exactly ONCE on the single chosen configuration.

---

## 4. Representations & Hyperparameter Grids

1. **Representations**:
   - **TF-IDF**: Word n-grams `(1, 2)`, sublinear TF scaling (`sublinear_tf=True`), lowercase normalization, English stop-words removed, `min_df=3`, `max_df=0.85`. Fitted strictly on train split.
   - **TF-IDF + TruncatedSVD**: Dimensionality reduction via `TruncatedSVD(n_components=d, random_state=42)` with L2 normalization of output vectors.
     - Dimension grid: `d in {30, 60, 100}` (clipped to `min(n_features - 1, d)`).
   - **Dense Sentence Embeddings (Optional / Removable)**: Attempted only if dependencies install cleanly and runtime allows. Model: `all-MiniLM-L6-v2`. Adopting sentence embeddings requires superior label-free validation metrics under identical rules.
2. **Algorithms**:
   - **K-Means**: `sklearn.cluster.KMeans(n_clusters=k, init='k-means++', n_init=10, random_state=42)`.
     - $k$ grid: `k in {5, 8, 10, 12, 15, 18, 20, 25}`.
   - **Agglomerative Clustering**: `sklearn.cluster.AgglomerativeClustering(n_clusters=k, linkage='ward')` on dense L2-normalized reduced SVD vectors.
     - $k$ grid: `k in {5, 8, 10, 12, 15, 18, 20, 25}`.
   - **HDBSCAN**: `sklearn.cluster.HDBSCAN(min_cluster_size=m, metric='euclidean')` on reduced representations.
     - Parameter grid: `min_cluster_size in {5, 10, 15, 25}`.

---

## 5. Label-Free Selection Rule (Project Heuristic H5)

Model selection is strictly label-free and executed on the **TRAIN split only**. External diagnosis or specialty labels are never seen by the selection engine.

1. **Qualification Filter (Project Heuristic H5)**:
   - **Bootstrap Stability**: Mean pairwise Adjusted Rand Index (ARI) over 20 subsamples of 80% train data must be `>= 0.50`.
   - **Minimum Cluster Size**: Smallest cluster must contain at least `1%` of training notes (prevents singleton degenerate clusters).
   - Noise fraction (for HDBSCAN) must be `<= 0.30`.
2. **Selection Objective**:
   - Among qualifying models, select the model with the highest cosine **Silhouette Score** on train representation.
   - Tie-breaking: smaller $k$ wins (parsimony preference).
   - If no model passes H5, log deviation, choose model with highest stability, and report explicitly as a limitation.

---

## 6. Mandatory Chief-Complaint Baseline

A transparent, rule-based baseline is mandatory:
1. **Rule-Based CC Category Lexicon**:
   - Frozen keyword dictionary mapping chief complaint strings to 18 categories:
     `chest_pain`, `respiratory_dyspnea`, `abdominal_pain`, `musculoskeletal_back_joint`, `headache_neurologic`, `injury_trauma`, `urinary_renal`, `gynecologic_obstetric`, `skin_lesion_rash`, `ent_symptoms`, `fever_infection`, `gastrointestinal_general`, `cardiovascular_general`, `general_fatigue_weakness`, `psychiatric_behavioral`, `eye_vision`, `other`, `no_cc`.
   - First-match deterministic priority order. Unmatched records map to `other`; notes without CC map to `no_cc`.
2. **Reference Baselines**:
   - **Exact Normalized CC**: Raw string match (measures vocabulary fragmentation and singleton proportion).
   - **CC-only TF-IDF + KMeans**: Model clustering restricted to chief complaint text at matched $k$.
3. **Comparison Protocol**:
   - Models are compared with the rule-based baseline at the baseline's natural $k$ and at the model's chosen $k$.

---

## 7. Held-Out Evaluation & Label Policies (Project Heuristics H3, H4)

External metrics are evaluated only after model selection is final:
1. **Label Hierarchy (Project Heuristic H3)**:
   - `dx_group` is **PRIMARY** if:
     a) Usable records with mapped Tier A/B diagnosis `>= 300` (Observed: 326 -> MET).
     b) Stratum B human verification accuracy `>= 70%` with $n \ge 30$.
   - Current Status: **PROVISIONAL**. Human review is pending. Medical specialty (clinical categories) is provisional primary proxy label; `dx_group` is secondary exploratory label.
   - If H3 is not met after verification: Medical specialty is `PROXY-PRIMARY` label, and Objective 2 is reported as "not fully met: evaluated against specialty proxy, not recorded diagnoses". Specialty is never called a diagnosis.
2. **Clinical Specialty Filtering (Project Heuristic H4)**:
   - Document-type categories (`Consult - History and Phy.`, `SOAP Notes`, `Discharge Summary`, `Office Notes`, `Letters`, `Emergency Room Reports`, `IME-QME-Work Comp`, `Pathology`, `Autopsy`) are administrative, not clinical. They are excluded from specialty evaluation.
   - Minimum usable notes per clinical specialty for evaluation = 40.
3. **Metrics Reported**:
   - Purity, Adjusted Rand Index (ARI), Normalized Mutual Information (NMI), and Cosine Silhouette.
   - Reference Controls:
     - Majority-Class Purity (theoretical floor).
     - Permutation Null: 100 label-shuffled permutations (mean and 95th percentile).
     - Bootstrap Confidence Intervals: 95% intervals from 100 resamples.
4. **Evaluation Iteration Policy (Project Heuristic H7)**:
   - Development runs: 100 permutations and 100 bootstrap resamples (labeled `DEVELOPMENT RUN`).
   - Final evaluation: 1,000 iterations only if projected runtime is $\le 20$ minutes; otherwise maximum feasible ($\ge 100$) with actual number disclosed.

---

## 8. Out-of-Sample Matching Protocol (Project Heuristic H6)

1. **Inference Function**: `match(chief_complaint, hpi, ros)`:
   - Transform input through train vectorizer and SVD reducer.
   - Compute cosine similarity to each pattern centroid in reduced space.
   - Return top 3 matched patterns with similarity scores, margins, top defining terms, and nearest exemplar notes.
2. **Confidence Cutoff (Project Heuristic H6)**:
   - "No Confident Match" threshold = 5th percentile of training member cosine similarities to their assigned centroid.
   - If $\max(\text{similarity}) < \text{cutoff}$, return `no confident match`.

---

## 9. Template Confound Analysis

To detect whether clustering is driven by documentation formatting rather than clinical presentation:
- Compute note length, section presence mask, and header sequence signatures.
- Evaluate $ARI(\text{clusters}, \text{header\_signature})$ vs $ARI(\text{clusters}, \text{specialty})$.
- If format ARI is comparable to or exceeds specialty ARI, flag patterns as potentially format-confounded.

---

## 10. Preregistered Cut List

In case of timeline pressure, priority order is strictly preserved:
- Core Deliverables (NEVER CUT): Rule-based baseline, label separation, preregistration integrity, permutation null, honesty disclaimers, leakage tests, end-to-end `/match` endpoint.
- Cuts allowed if needed (in order):
  1. Animations and UI polish.
  2. Dense sentence embedding experiment.
  3. Agglomerative clustering grid.
  4. "Corpus frequency of unentered terms".
  5. Composition heatmap.
  6. Extra frontend subpages beyond Dashboard, New Case, Results, and Evaluation.

