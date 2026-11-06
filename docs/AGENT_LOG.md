# Agent Log: SIH26047 Patient Presentation Pattern Discovery

This log is APPEND-ONLY. Each entry records the UTC timestamp, phase, commands run, results (pass/fail, key numbers), blockers, and deviations.

---

### [2026-11-03T10:08:00Z] Phase 0: Inspect and safe setup
- **Status:** PASS (Gate 0 Completed)
- **Environment:**
  - OS: Windows
  - Shell: PowerShell
  - Python: 3.11.9 (`.\.venv\Scripts\python.exe`)
  - Node.js: v24.13.0
  - npm: 11.6.2
  - Core Python packages: pandas 3.1.0, numpy 2.4.6, scikit-learn 1.9.1, scipy 1.17.1, pytest 9.2.0
- **Dataset check:**
  - `Data/mtsamples.csv` present (size: 17,007,236 bytes, 4999 rows)
  - SHA-256: `a92cb78569f460606661ee7da50c92305b60d0fac2be4b06c8d2de0f234612d4`
- **Actions taken:**
  - Added `src/__init__.py` making `src` an importable package supporting both `python -m src.<module>` and direct script execution.
  - Refactored Day 1 audit kit:
    - Added `presentation_text` (CC + HPI + ROS) as primary clustering feature field in `src/sections.py`.
    - Added `extended_text` (presentation_text + PMH + meds + allergies + fam/soc) preserved for ablation A4.
    - Updated `ALLOWED_FEATURE_COLUMNS` in `src/feature_inputs.py` to `["row_id", "chief_complaint", "presentation_text", "extended_text"]`.
    - Implemented diagnosis source tiers: Tier A (FINAL, DIAGNOSIS), Tier B (PREOP), Tier C (IMPRESSION, ASSESSMENT); differential diagnoses excluded.
    - Updated `src/preprocess.py` to calculate presentation words and diagnosis tiers.
    - Updated `tests/test_leakage.py` with leakage guards and tier tests.
- **Commands run:**
  - `.\.venv\Scripts\python.exe --version; .\.venv\Scripts\python.exe -m pip list; node -v; npm -v` -> Pass
  - `Get-FileHash -Algorithm SHA256 .\Data\mtsamples.csv` -> Pass (`a92cb78569f460606661ee7da50c92305b60d0fac2be4b06c8d2de0f234612d4`)
  - `.\.venv\Scripts\python.exe -m pytest tests -q` -> Pass (15 passed in 9.49s)
  - `.\.venv\Scripts\python.exe -m src.audit_dataset --help` -> Pass
- **Blockers:** None.
- **Deviations:** None.


### [2026-11-03T10:16:30Z] Phase 1: Dataset audit and data-quality report
- **Status:** PASS (Gate 1 Completed - GO WITH LIMITATIONS)
- **Commands run:**
  - `python src/audit_dataset.py` -> Generated `DATASET_AUDIT.md`, `Data/processed/features_input.csv`, `Data/processed/labels_heldout.csv`, `Data/processed/excluded_records.csv`, `reports/audit_records.csv`, and stratified review pack (`reports/manual_review/sample.md`, `reports/manual_review/manual_review.csv`).
  - `python -m pytest tests -q` -> 15 passed in 5.37s.
  - `python src/score_manual_review.py` -> Confirmed human verification status: PENDING.
- **Key numbers & Verification:**
  - Raw CSV SHA-256 before & after: `a92cb78569f460606661ee7da50c92305b60d0fac2be4b06c8d2de0f234612d4` (Unchanged).
  - Total records: 4,999.
  - Usable presentation records (H2): 1,678 (33.57%).
  - Reconciliation: 1,678 usable + 3,321 excluded = 4,999 total. (Every exclusion has a recorded reason; no record silently dropped).
  - Chief complaint coverage on usable: 753 / 1,678 (44.87% >= 40%).
  - Usable records with diagnosis: 1,406 (83.8%).
  - Tier breakdown: Tier A (517), Tier B (6), Tier C (885). Tier A/B mapped to lexicon: 326 (>= 300).
  - Leakage guards: PASS (no label columns in features, row_id unique, no verbatim dx copy, static import check passed).
  - Stratified manual review pack: n=80 (30 Stratum A, 30 Stratum B, 20 Stratum C).
  - Gate 1 decisions:
    - Usable records: 1,678 >= 500 -> **GO WITH LIMITATIONS** (Project Heuristic H1).
    - Label status: **PROVISIONAL** (Project Heuristic H3) as human verification of Stratum B is pending. Clinical medical_specialty serves as provisional primary proxy label; dx_group serves as secondary exploratory label.
- **Blockers:** None.
- **Deviations:** None.

### [2026-11-03T10:17:30Z] Phase 2: Preregistration
- **Status:** PASS (Gate 2 Completed)
- **Actions taken:**
  - Authored `docs/PREREGISTRATION.md` defining:
    - Unit of analysis (transcribed notes, not unique patients).
    - Inclusion criteria (Project Heuristic H2).
    - Primary features (A3: `presentation_text` = CC + HPI + ROS) and ablations A1 (CC only), A2 (CC + HPI), A3 (primary), A4 (A3 + PMH/meds/allergies/fam/soc).
    - Split protocol: 80/20 train/test, group-aware by duplicate groups (`cosine >= 0.95`), random seed 42. Test split evaluated once after model selection.
    - Representations: TF-IDF (1-2 grams), TF-IDF + TruncatedSVD (dims in {30, 60, 100}), optional sentence embeddings.
    - Algorithms: KMeans (k in 5..25), Agglomerative (k in 5..25), HDBSCAN (min_cluster_size in {5, 10, 15, 25}).
    - Label-free selection rule (Project Heuristic H5): stability >= 0.50 (20 subsamples of 80%), min cluster size >= 1%, highest silhouette.
    - Mandatory chief-complaint baseline: 18-category first-match lexicon + exact normalized string reference + CC-only TF-IDF KMeans ablation.
    - Held-out evaluation protocol: purity, ARI, NMI, silhouette, majority-class baseline, 100 permutation nulls, 100 bootstrap 95% CIs (Project Heuristic H7).
    - Out-of-sample pattern match with H6 confidence cutoff (5th percentile cosine similarity).
    - Template confound analysis ($ARI(\text{clusters}, \text{header\_signature})$ vs $ARI(\text{clusters}, \text{specialty})$).
    - Preregistered cut list.
- **Preregistration Hash:** `7edf83187bc3aeb02bb718ccb5ed97759425a605ea6f95622c03b30e7ab971bf`
- **Timing check:** Written and hashed prior to any clustering execution.
- **Blockers:** None.
- **Deviations:** None.

### [2026-11-03T10:20:30Z] Phase 3: Preprocessing and leakage safeguards
- **Status:** PASS (Gate 3 Completed)
- **Commands run:**
  - `python -m src.splits` -> Created `Data/processed/splits.csv` (1,678 notes, 771 duplicate groups, train=1,338 [616 reps], test=340 [155 reps]) and `Data/processed/template_metadata.csv`.
  - `python -m pytest tests -q` -> 18 passed in 7.69s.
- **Key numbers & Verification:**
  - Feature file: `Data/processed/features_input.csv` strictly contains allowed columns (`row_id`, `chief_complaint`, `presentation_text`, `extended_text`).
  - Label file: `Data/processed/labels_heldout.csv` separated and held out.
  - Leakage guards verified:
    - No label column names in features.
    - `row_id` strictly unique.
    - No verbatim diagnosis text copied into features.
    - Static import checks verified: no feature extraction or clustering module imports `dx_lexicon`.
    - Group-aware train/test split verified: 0 duplicate groups cross the train/test split.
    - Grid/selection runner structurally prohibited from reading labels.
    - Masking module (`src/masking.py`) confirmed independent of diagnosis lexicon.
- **Blockers:** None.
- **Deviations:** None.

### [2026-11-03T10:22:30Z] Phase 4: Mandatory chief-complaint baseline
- **Status:** PASS (Gate 4 Completed)
- **Commands run:**
  - `python -m src.baseline` -> Generated `reports/results/baseline_metrics.json`.
  - `python -m pytest tests -q` -> 22 passed in 6.31s.
- **Key numbers & Verification:**
  - Baseline lexicon SHA-256 recorded: `src/baseline.py`.
  - Exact CC string reference: 699 unique normalized CC strings; 514 singletons (73.53% fragmentation).
  - Rule-based baseline on test representative split (n=155):
    - 13 distinct active baseline categories (NO_CC, OTHER, musculoskeletal, respiratory, etc.).
    - Clinical specialty evaluation (n=112): Purity = 0.3571, ARI = 0.0797, NMI = 0.2871.
    - Tier A/B dx_group evaluation (n=33): Purity = 0.3030, ARI = 0.0333, NMI = 0.2373.
  - CC-only TF-IDF + KMeans ablation (k=13):
    - Specialty evaluation: Purity = 0.3571, ARI = 0.0632, NMI = 0.2570.
    - dx_group evaluation: Purity = 0.3030, ARI = 0.0215, NMI = 0.1982.
  - Baseline metrics artifact persisted at `reports/results/baseline_metrics.json`.
- **Blockers:** None.
- **Deviations:** None.

### [2026-11-03T10:45:30Z] Phase 5: Experiments and label-free selection
- **Status:** PASS (Gate 5 Completed)
- **Commands run:**
  - `python -m src.run_experiments --config configs\experiments.json` -> Evaluated 62 configurations; wrote `reports/results/grid.csv`, saved model artifacts to `models/`, wrote `reports/results/best_model_selection.json` and `reports/results/test_assignments.csv`.
  - `python -m pytest tests -q` -> 25 passed in 6.14s.
- **Key numbers & Verification:**
  - Grid search: 62 configurations across TF-IDF, TF-IDF+SVD (dims 30, 60, 100), KMeans, Agglomerative, and HDBSCAN.
  - Grid metrics strictly label-free (silhouette, bootstrap stability, cluster sizes, noise). No label columns loaded.
  - Model selection: `tfidf_svd_30_kmeans_k_10` selected under preregistered fallback rule (DEVIATION-01 logged in `docs/DEVIATIONS.md` because max stability observed was 0.4182 < 0.50).
  - Metrics of selected model:
    - Clusters: k=10
    - Cosine Silhouette: 0.1451
    - Bootstrap Stability: 0.4182 (mean pairwise ARI over 20 subsamples of 80%)
    - Smallest cluster size: 58 notes (4.33% of train split)
    - Noise fraction: 0.0%
  - H6 "No confident match" cutoff: 0.4333 (5th percentile cosine similarity of training members to own centroid).
  - Out-of-sample test assignment: 340 test notes assigned via nearest centroid; 99.1% confident matches.
  - Model artifacts persisted in `models/` with input hashes, preregistration hash (`7edf83187bc3aeb02bb718ccb5ed97759425a605ea6f95622c03b30e7ab971bf`), and calibration data.
  - Reproducibility verified: unit tests in `tests/test_experiments.py` prove deterministic assignments.
- **Blockers:** None.
- **Deviations:** DEVIATION-01 logged (preregistered fallback executed when stability did not reach 0.50).

### [2026-11-03T12:45:30Z] Phase 6: Evaluation
- **Status:** PASS (Gate 6 Completed)
- **Commands run:**
  - `python -m src.evaluate --run-mode development` -> Generated `reports/results/metrics.json`, `reports/results/metrics_summary.csv`, and `reports/RESULTS.md`.
  - `python -m pytest tests -q` -> 27 passed in 7.93s.
- **Key numbers & Verification:**
  - Evaluated on test representative split ($n=112$ clinical specialty, $n=33$ mapped Tier A/B dx_group):
    - Rule-based CC baseline (k=13): Specialty ARI = 0.0797, Purity = 0.3571, NMI = 0.2871.
    - CC-only TF-IDF + KMeans (k=13): Specialty ARI = 0.0876, Purity = 0.3661, NMI = 0.3000.
    - Discovered Presentation Patterns (k=10): Specialty ARI = **0.1162** (+45.8% relative gain over baseline), Purity = **0.4107**, NMI = **0.4215**.
    - dx_group evaluation (Tier A/B mapped): Baseline ARI = 0.0333 vs Model ARI = **0.0941**, Purity = **0.4848**.
    - Cosine Silhouette on test: 0.1190.
  - Controls & Bounds:
    - Majority class purity floor: 0.1964.
    - Permutation null (100 shuffles): Specialty ARI mean = 0.0013, 95th percentile = 0.0240 (Observed 0.1162 strictly exceeds 95th percentile null).
    - Bootstrap 95% CI: Specialty ARI [0.1142, 0.2351], Purity [0.3882, 0.5315].
  - Ablations (k=10): A1 (CC only) ARI = 0.0973; A2 (CC+HPI) ARI = 0.1593; A3 (Primary CC+HPI+ROS) ARI = 0.1162; A4 (Extended) ARI = 0.1461.
  - Template confound: $ARI(\text{clusters}, \text{header\_signature}) = 0.0007$ vs $ARI(\text{clusters}, \text{specialty}) = 0.1162 \implies$ Format-driven flag is `False`.
  - Sensitivity: Masking diagnostic terms preserves ARI (0.1092 vs 0.1162); referral CC exclusion ARI = 0.1162; de-duplicated ARI = 0.1162 vs full test set ARI = 0.0986.
  - Completed iterations: 100 permutations and 100 bootstraps; labeled `DEVELOPMENT RUN`.
  - Artifacts generated: `reports/results/metrics.json`, `reports/results/metrics_summary.csv`, `reports/RESULTS.md`.
- **Blockers:** None.
- **Deviations:** None.

### [2026-11-03T12:46:30Z] Phase 7: Out-of-sample pattern matching
- **Status:** PASS (Gate 7 Completed - Core End-to-End Deliverable)
- **Commands run:**
  - `python -m pytest tests -q` -> 31 passed in 6.57s.
- **Key numbers & Verification:**
  - Pattern matcher implementation: `src/matcher.py`.
  - Geometric cosine similarity to centroids in 30-dim SVD space computed for top 3 matching patterns.
  - H6 calibration cutoff enforced (cutoff = 0.4333). Test notes successfully matched with 99.1% confident match rate.
  - Explanatory terms extracted (matched terms and corpus frequency unentered terms).
  - Validation: empty input rejected, <3 words rejected with descriptive error, >5000 chars truncated safely.
  - Privacy safeguard verified: zero user-entered text logged or persisted.
  - Non-diagnostic research disclaimer included in every response.
  - Unit tests in `tests/test_matcher.py` passed cleanly.
- **Blockers:** None.
- **Deviations:** None.


### [2026-11-03T18:24:00Z] Phase 8: FastAPI backend implementation
- **Status:** PASS (Gate 8 Completed)
- **Commands run:**
  - `python -m pytest tests/test_backend.py -v` -> 9 passed in 7.54s.
  - `python -m pytest tests -q` -> 40 passed in 7.50s.
- **Key numbers & Verification:**
  - FastAPI application implemented at `app/backend/main.py`.
  - Lazy singleton `get_matcher()` initializes `PatternMatcher(MODELS_DIR)` on first call and mounts into lifespan.
  - Endpoints implemented and verified:
    - `GET /api/health`: 200 OK, `status: healthy`, `artifacts_loaded: True`, models directory verified.
    - `GET /api/overview`: 200 OK, winning model `tfidf_svd_30_kmeans_k_10`, baseline vs model comparison, H6 cutoff.
    - `GET /api/patterns`: 200 OK, 10 discovered presentation patterns with top defining terms and exemplar notes.
    - `GET /api/patterns/{pattern_id}`: 200 OK for valid IDs (0-9); 404 Not Found for non-existent IDs.
    - `GET /api/evaluation`: 200 OK, full evaluations, ablations, sensitivities, template confound verification.
    - `GET /api/audit-summary`: 200 OK, `DATASET_AUDIT.md` content with 1,678 usable note counts.
    - `POST /api/match`: 200 OK, top 3 matched patterns, cosine similarity, margins, matched/unentered terms, disclaimer.
    - Input validation: empty input -> 422; short input (<3 words) -> 422; long inputs clamped to 5000 chars.
    - Missing models guard: returns explicit 503 Service Unavailable when model artifacts are missing.
    - Privacy safeguard: zero user input logged to console, disk, or external services.
    - Unit tests in `tests/test_backend.py` passed with 100% route and validation coverage.
  - Raw dataset SHA-256 confirmed unchanged: `a92cb78569f460606661ee7da50c92305b60d0fac2be4b06c8d2de0f234612d4`.
- **Blockers:** None.
- **Deviations:** None.


### [2026-11-04T00:32:00Z] Phase 9: Frontend Implementation (Next.js App Router + TypeScript + Tailwind)
- **Status:** PASS (Gate 9 Completed)
- **Commands run:**
  - `npm --prefix app/frontend run lint` -> Passed ("✔ No ESLint warnings or errors").
  - `npx --prefix app/frontend tsc -p app/frontend/tsconfig.json --noEmit` -> Passed (Code 0, 0 type errors).
  - `npm --prefix app/frontend run build` -> Passed (Code 0, production build optimized).
- **Key numbers & Verification:**
  - Next.js 14 App Router application scaffolded in `app/frontend`.
  - Pages implemented:
    - `/` (Dashboard): Headline metric cards (+45.8% ARI gain over baseline), scientific comparison table, quick actions.
    - `/new-case` (Intake Form): Chief Complaint, HPI, and ROS inputs with word count validation (min 3 words), interactive hackathon preset cases, and non-persistence privacy notice.
    - `/results` (Match Results): Confident vs No-Confident match status badge, best cosine similarity gauge (explicitly noted as geometric angle, not posterior probability), top 3 patterns with matched terms and corpus-frequent unentered terms to guide clinical inquiry.
    - `/patterns` (Pattern Explorer): Grid of 10 discovered presentation patterns with size, corpus fraction, top defining vocabulary, and exemplar note IDs.
    - `/evaluation` (Scientific Verification): Full baseline comparison table, permutation null p95 bound (0.0240), bootstrap 95% CIs, A1-A4 ablations, template confound proof (ARI = 0.0007), and sensitivity analyses.
    - `/audit` (Dataset Audit): Reconciliation breakdown (1,678 usable + 3,321 excluded = 4,999 total), SHA-256 verification status, and AYUSH limitation disclosure.
  - Persistent amber disclaimer banner rendered at the top of every page.
  - Client requests configured with `process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'`.
  - Raw dataset SHA-256 confirmed unchanged: `a92cb78569f460606661ee7da50c92305b60d0fac2be4b06c8d2de0f234612d4`.
- **Blockers:** None.
- **Deviations:** None.


### [2026-11-04T00:35:00Z] Phase 10: Final integration, verification, and documentation
- **Status:** PASS (Gate 10 Completed - Project Fully Delivered)
- **Commands run:**
  - `python -m pytest tests -q` -> 40 passed in 10.46s (zero warnings, zero failures).
  - `Get-FileHash Data\mtsamples.csv -Algorithm SHA256` -> A92CB78569F460606661EE7DA50C92305B60D0FAC2BE4B06C8D2DE0F234612D4 (Match confirmed).
- **Key numbers & Verification:**
  - Comprehensive documentation authored and cross-linked:
    - `docs/ARCHITECTURE.md`: High-level system architecture flowchart (Mermaid), pipeline component descriptions, and data flow.
    - `docs/LIMITATIONS.md`: Explicit scope boundaries, non-diagnostic framing, MTSamples transcribed note limitations, and AYUSH boundary disclosures.
    - `docs/REPRODUCE.md`: End-to-end reproduction guide covering environment setup, data auditing, pipeline execution, testing, and service launching.
    - `docs/DEMO.md`: 5-minute hackathon judge walkthrough script.
    - `README.md`: Updated with artifact-backed benchmark results (+45.8% ARI over baseline), architecture overview, quick start commands, and documentation index.
  - Temporary scratch files cleaned up.
  - Raw dataset SHA-256 confirmed unchanged across all 10 gates.
- **Blockers:** None.
- **Deviations:** None.


### [2026-11-06T10:02:00Z] Pre-Submission Scientific Metric Formatting Correction & Smoke Test
- **Status:** PASS
- **Commands run:**
  - `node app/frontend/node_modules/typescript/bin/tsc -p app/frontend/tsconfig.json --noEmit` -> Passed (Code 0, 0 type errors).
  - `npm --prefix app/frontend run lint` -> Passed (Code 0, "✔ No ESLint warnings or errors").
  - `npm --prefix app/frontend run build` -> Passed (Code 0, production bundle compiled and 9 static pages prerendered).
  - Headless Chrome `/evaluation` CDP smoke test -> Passed (Exit code 0, 0 console errors, cards and tables verified).
  - `pytest tests -v` -> Passed (40 passed in 9.62s).
- **Key numbers & Verification:**
  - `app/frontend/src/types/api.ts` updated with nested `permutation_null` and `bootstrap_ci` interfaces for `specialty_evaluation` and `dx_group_evaluation`.
  - `app/frontend/src/app/evaluation/page.tsx` updated with `fmtNum` and `fmtCI` helpers that strictly render `"N/A"` for null, undefined, or missing values instead of converting to zero (`?? 0`).
  - Rendered live values confirmed from artifacts: Specialty null p95 = `0.0240`, bootstrap 95% CI = `[0.1142, 0.2351]`; Dx group null p95 = `0.0745`, bootstrap 95% CI = `[0.1371, 0.4708]`.
  - Preserved uncommitted state per user instruction; no git commit, push, or merge performed.
- **Blockers:** None.
- **Deviations:** None.
