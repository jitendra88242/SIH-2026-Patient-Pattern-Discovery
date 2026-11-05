# System Architecture: SIH26047 Patient Presentation Pattern Discovery

This document details the complete end-to-end architecture of the **Presentation Pattern Discovery in Structured Patient Histories** system (Ministry of Ayush / SIH26047).

---

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Data_Layer["1. Data & Preprocessing Layer"]
        A["Raw MTSamples Corpus<br/>(4,999 transcribed notes)"] --> B["Section Extractor & Audit<br/>(src/sections.py)"]
        B --> C["Usable Presentation Notes<br/>(1,678 notes meeting H2 criteria)"]
        C --> D1["Features Input<br/>(features_input.csv: CC + HPI + ROS)"]
        C --> D2["Held-out Evaluation Labels<br/>(labels_heldout.csv: specialty, dx_group)"]
        D1 --> E["Disjoint Group-Aware 80/20 Split<br/>(Data/processed/splits.csv)"]
    end

    subgraph Feature_Leakage_Firewall["2. Structural Leakage Firewall"]
        D2 -.->|Strictly Isolated: Never read during training| M_SEARCH["Label-Free Model Grid Search"]
    end

    subgraph ML_Pipeline["3. Unsupervised ML Pipeline"]
        E --> F["Text Preprocessor & Clinical Stopwords<br/>(src/preprocess.py)"]
        F --> G["TF-IDF Vectorizer<br/>(max_features=2500, n-grams=(1,2))"]
        G --> H["Truncated SVD Reduction<br/>(n_components=30)"]
        H --> I["L2 Normalization & Latent Geometry"]
        I --> J["K-Means Clustering Engine<br/>(k=10 Archetypes)"]
        J --> K["Winning Model Artifacts<br/>(models/manifest.json, centroids.npy)"]
    end

    subgraph Evaluation_Layer["4. Evaluation & Scientific Verification"]
        K --> L["src/evaluate.py"]
        D2 --> L
        L --> M1["Specialty ARI (0.1162 vs Baseline 0.0797)"]
        L --> M2["Permutation Null Validation (p95=0.0240, p < 0.01)"]
        L --> M3["Template Confound Guard (ARI=0.0007, Flag=False)"]
        L --> M4["Feature Ablation Matrix (A1-A4)"]
    end

    subgraph Service_Layer["5. FastAPI Backend Service (Port 8000)"]
        K --> N["PatternMatcher Engine<br/>(src/matcher.py)"]
        N --> O["FastAPI REST API<br/>(app/backend/main.py)"]
        O --> P1["GET /api/health"]
        O --> P2["GET /api/overview"]
        O --> P3["GET /api/patterns"]
        O --> P4["GET /api/evaluation"]
        O --> P5["POST /api/match"]
    end

    subgraph Client_Layer["6. Next.js App Router Frontend (Port 3000)"]
        O <--> Q["Next.js 14 + TypeScript UI<br/>(app/frontend)"]
        Q --> R1["Dashboard: /"]
        Q --> R2["Case Intake: /new-case"]
        Q --> R3["Match Results: /results"]
        Q --> R4["Pattern Explorer: /patterns"]
        Q --> R5["Scientific Benchmarks: /evaluation"]
        Q --> R6["Dataset Audit: /audit"]
    end
```

---

## 2. Component Descriptions

### 2.1 Section Extractor & Preprocessor (`src/sections.py`, `src/preprocess.py`)
- Robust regex header parser capable of extracting clinical sub-sections (`CHIEF COMPLAINT`, `HISTORY OF PRESENT ILLNESS`, `REVIEW OF SYSTEMS`, `PAST MEDICAL HISTORY`, `MEDICATIONS`, `ALLERGIES`).
- Strict H2 usability filter: requires transcription text, at least one parsed clinical header, CC or HPI present, and $\ge 15$ words of presentation text.
- Leakage exclusion: 18 notes containing verbatim clinical diagnoses ($\ge 25$ characters) in presentation text were excluded to eliminate lexical leakage.
- Preserves raw dataset integrity: SHA-256 of `Data/mtsamples.csv` verified before and after every pipeline execution.

### 2.2 Structural Leakage Firewall & Split (`src/split.py`)
- Complete physical separation of feature inputs (`features_input.csv`) and held-out evaluation labels (`labels_heldout.csv`).
- Group-aware disjoint 80/20 train/test split: notes sharing identical text or duplicate clusters are strictly confined to either train or test, ensuring 0% cross-contamination.

### 2.3 Latent Representation & Clustering (`src/models.py`, `src/run_experiments.py`)
- Winning architecture: `tfidf_svd_30_kmeans_k_10`.
- 30-dimensional Truncated SVD projects high-dimensional clinical presentation vocabulary onto orthogonal semantic axes, followed by L2 spherical normalization.
- 10 presentation archetypes discovered label-free using silhouette and stability criteria.

### 2.4 Out-of-Sample Pattern Matcher (`src/matcher.py`)
- Transforms new patient histories in real time into 30-dim SVD space.
- Computes cosine similarity to cluster centroids $\vec{c}_k$:
  $$\text{sim}(\vec{x}, \vec{c}_k) = \frac{\vec{x} \cdot \vec{c}_k}{\|\vec{x}\| \|\vec{c}_k\|}$$
- Enforces Project Heuristic H6 calibration cutoff ($0.4333$): queries below this threshold are flagged as `no_confident_match`.
- Extracts matched presentation terms and corpus-frequent unentered terms to guide non-prescriptive case-taking inquiry.
- **Privacy Assurance:** Input text is ephemeral and converted to geometry in memory. Zero text is logged or stored.

### 2.5 FastAPI Backend (`app/backend/main.py`)
- Lightweight RESTful API exposing health, metadata, pattern profiles, evaluation benchmarks, and matching inference.
- Direct endpoint architecture with Pydantic validation (clamping inputs to 5,000 chars, rejecting brief $< 3$ word submissions).
- Degraded mode protection: returns HTTP 503 if trained artifacts are missing.

### 2.6 Next.js Frontend (`app/frontend/`)
- Modern Next.js 14 App Router with TypeScript and Tailwind CSS.
- Persistent amber disclaimer banner on all views.
- Fully interactive case intake with preset clinical demo scenarios, responsive match visualization, and deep scientific evidence inspection.

