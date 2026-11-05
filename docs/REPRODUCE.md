# Reproduction Guide: SIH26047 Patient Presentation Pattern Discovery

This guide provides step-by-step instructions to reproduce all data audits, preprocessing, baseline models, unsupervised cluster discovery, scientific evaluation, API services, and the web frontend from scratch.

---

## 1. Prerequisites & Environment

- **Operating System:** Windows 10/11, macOS, or Linux
- **Python:** Version 3.11+ (tested on Python 3.11.9)
- **Node.js:** Version 18+ (tested on Node v24.13.0, npm 11.6.2)
- **Raw Dataset:** Ensure `Data/mtsamples.csv` is present.
  - Expected SHA-256: `a92cb78569f460606661ee7da50c92305b60d0fac2be4b06c8d2de0f234612d4`

---

## 2. Environment Setup

### 2.1 Python Virtual Environment
```powershell
# Create virtual environment (if not already present)
python -m venv .venv

# Activate virtual environment
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux / macOS:
source .venv/bin/activate

# Install exact pinned dependencies
pip install -r requirements.txt
```

### 2.2 Frontend Dependencies
```powershell
cd app/frontend
npm install
cd ../..
```

---

## 3. End-to-End Pipeline Execution

Execute the pipeline in sequential order. Each script writes deterministic artifacts and preserves data integrity.

### Step 1: Dataset Quality & Provenance Audit (Gate 1)
```powershell
python src/audit_dataset.py
```
- **Output:** Generates `DATASET_AUDIT.md` and manual review sample at `reports/manual_review/sample.md`.
- **Integrity Check:** Verifies SHA-256 of `Data/mtsamples.csv` before and after execution.

### Step 2: Preprocessing, Extraction & Leakage Isolation (Gate 3)
```powershell
python src/preprocess.py
python src/split.py
```
- **Output:**
  - `Data/processed/features_input.csv` (allowed columns: `row_id`, `chief_complaint`, `presentation_text`, `extended_text`)
  - `Data/processed/labels_heldout.csv` (isolated labels: `specialty_group`, `dx_group`)
  - `Data/processed/splits.csv` (disjoint group-aware 80/20 train/test split)
  - `Data/processed/template_metadata.csv` (for template confound analysis)

### Step 3: Rule-Based Chief Complaint Baseline (Gate 4)
```powershell
python src/baseline.py
```
- **Output:** Generates `reports/results/baseline_metrics.json`. Computes 18-category rule-based CC baseline, exact CC string matching, and CC-only K-Means ablation.

### Step 4: Unsupervised Model Exploration & Selection (Gate 5)
```powershell
python src/run_experiments.py --config configs/experiments.json
```
- **Output:**
  - Evaluates 62 configurations strictly label-free (using silhouette and stability).
  - Selects winning model: `tfidf_svd_30_kmeans_k_10`.
  - Persists models into `models/`: `model.joblib`, `vectorizer.joblib`, `reducer.joblib`, `centroids.npy`, `pattern_profiles.json`, `manifest.json`.

### Step 5: Full Evaluation & Confound Verification (Gate 6)
```powershell
python src/evaluate.py
```
- **Output:**
  - Generates `reports/results/metrics.json`, `reports/results/metrics_summary.csv`, and `reports/RESULTS.md`.
  - Computes Specialty ARI, Purity, NMI, 100-shuffle Permutation Nulls, Bootstrap 95% CIs, A1-A4 Ablations, and Template Confound ARI.

---

## 4. Running the Verification Test Suite

Run the full automated test suite (40 tests covering leakage guards, baseline heuristics, model persistence, out-of-sample matcher, and backend API routes):
```powershell
python -m pytest tests -v
```
Expected outcome: **40 passed** in ~7 seconds.

---

## 5. Starting the Applications

### 5.1 Launch Backend REST API (FastAPI)
```powershell
# From repository root:
uvicorn app.backend.main:app --port 8000 --reload
```
- Interactive API Documentation: [http://localhost:8000/docs](http://localhost:8000/docs)
- Health Check: [http://localhost:8000/api/health](http://localhost:8000/api/health)

### 5.2 Launch Web Frontend (Next.js)
```powershell
cd app/frontend
npm run dev
```
- Web Application: [http://localhost:3000](http://localhost:3000)

### 5.3 Frontend Production Build Check
```powershell
cd app/frontend
npm run lint
npx tsc -p tsconfig.json --noEmit
npm run build
```
Expected outcome: Production build finishes with 0 errors and all static routes compiled.

