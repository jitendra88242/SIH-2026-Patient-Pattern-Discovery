# SIH 2026: Patient Presentation Pattern Discovery

**Unsupervised Discovery of Recurring Presentation Patterns in Structured Patient Histories**  
Assigned scope under **SIH26047** (Ministry of Ayush, portal title: *Patient Case-Taking Software*).

> **System Status: Full End-to-End System Delivered & Verified (Gates 0 through 10 PASSED).**  
> *Non-Diagnostic Exploratory Research Prototype.* This tool groups patient presentation histories into geometric archetypes for case-taking decision support. It does not diagnose, triage, predict diseases, or prescribe treatments. Allopathic transcription corpus (MTSamples) with no AYUSH clinical fields; no AYUSH clinical claims are made.

---

## 1. Headline Benchmark Results (Artifact-Sourced)

All metrics are extracted directly from generated artifacts (`reports/results/metrics.json` and `models/manifest.json`), evaluated on the representative held-out test split (n=112 specialty notes, n=33 mapped diagnosis notes):

| Metric | Rule-Based CC Baseline (k=13) | CC-KMeans Ablation (k=13) | Winning Model (`tfidf_svd_30_kmeans_k_10`) | Relative Gain vs Baseline |
|---|---|---|---|---|
| **Specialty ARI** | `0.0797` | `0.0876` | **`0.1162`** | **+45.8%** |
| **Specialty Purity** | `0.3571` | `0.3661` | **`0.4107`** | **+15.0%** (Floor: 0.1964) |
| **Specialty NMI** | `0.2871` | `0.3000` | **`0.4215`** | **+46.8%** |
| **Dx Group ARI** | `0.0333` | `0.0636` | **`0.0941`** | **+182.6%** |
| **Dx Group Purity** | `0.4545` | `0.4242` | **`0.4848`** | **+6.7%** |

### Statistical Controls & Bounds
- **Permutation Null (100 shuffles):** Specialty ARI 95th percentile null = `0.0240`. The observed ARI (`0.1162`) **strictly exceeds the 95th percentile null** ($p < 0.01$).
- **Bootstrap 95% Confidence Intervals:** Specialty ARI: `[0.1142, 0.2351]`; Purity: `[0.3882, 0.5315]`.
- **Template Confound Guard:** $ARI(\text{clusters}, \text{header\_signature}) = 0.0007 \ll 0.1162 \implies$ Format-driven flag is **`False`**. Clusters reflect presentation semantics, not documentation styles.
- **Leakage Sensitivity:** Masking known diagnostic terms preserves ARI (`0.1092` vs `0.1162`).

---

## 2. Key Architecture Components

1. **Unsupervised Pipeline (`src/`):**
   - Section extraction with regex header normalization (`src/sections.py`).
   - Group-aware disjoint 80/20 train/test split preventing near-duplicate leakage (`src/split.py`).
   - TF-IDF + Truncated SVD (30 components) + L2 spherical normalization.
   - 10 presentation archetypes discovered label-free using silhouette and stability criteria.
2. **Out-of-Sample Pattern Matcher (`src/matcher.py`):**
   - Projects new histories into 30-dim SVD space; computes cosine similarity to cluster centroids.
   - Project Heuristic H6 calibration cutoff (`0.4333`) guards against forced low-confidence matches.
   - Extracts matched presentation terms and corpus-frequent unentered terms to guide case-taking inquiry.
   - **Zero user-entered text is logged or saved to disk.**
3. **FastAPI REST Backend (`app/backend/`):**
   - Endpoints: `/api/health`, `/api/overview`, `/api/patterns`, `/api/evaluation`, `/api/audit-summary`, `/api/match`.
   - Complete input validation (422 on $< 3$ words or empty inputs; length clamped to 5000 chars).
   - Degraded state handling: returns explicit 503 if models are unbuilt.
4. **Next.js 14 Web Frontend (`app/frontend/`):**
   - App Router, TypeScript, Tailwind CSS, Lucide icons.
   - Interactive pages: Dashboard (`/`), Case Intake (`/new-case`), Match Results (`/results`), Discovered Patterns (`/patterns`), Scientific Benchmarks (`/evaluation`), and Dataset Audit (`/audit`).
   - Persistent non-diagnostic disclaimer banner rendered across all views.

---

## 3. Quick Start

### 3.1 Python Environment & Full Test Suite
```powershell
# Activate environment
.\.venv\Scripts\Activate.ps1

# Run the 40 automated verification tests
python -m pytest tests -v
```

### 3.2 Start FastAPI Backend
```powershell
uvicorn app.backend.main:app --port 8000
```
- API Docs: [http://localhost:8000/docs](http://localhost:8000/docs)
- Health Status: [http://localhost:8000/api/health](http://localhost:8000/api/health)

### 3.3 Start Next.js Frontend
```powershell
cd app/frontend
npm run dev
```
- Web Application: [http://localhost:3000](http://localhost:3000)

---

## 4. Documentation Index

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): System architecture diagram (Mermaid) and data flow specifications.
- [docs/LIMITATIONS.md](docs/LIMITATIONS.md): Scope boundaries, MTSamples data limitations, and AYUSH boundary disclosures.
- [docs/REPRODUCE.md](docs/REPRODUCE.md): Step-by-step reproduction guide from raw CSV to full web application.
- [docs/DEMO.md](docs/DEMO.md): 5-minute hackathon judge walkthrough script.
- [docs/STATE.md](docs/STATE.md): Current operational project state and gate statuses.
- [docs/AGENT_LOG.md](docs/AGENT_LOG.md): Append-only chronological engineering audit log.
- [docs/PREREGISTRATION.md](docs/PREREGISTRATION.md): Preregistered protocol frozen before clustering runs (SHA-256: `7edf83187bc...`).
- [DATASET_AUDIT.md](DATASET_AUDIT.md): Exact 4,999 record reconciliation and data quality audit.
- [reports/RESULTS.md](reports/RESULTS.md): Detailed scientific evaluation and benchmark results.
