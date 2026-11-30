# SIH 2026 — Patient Presentation Pattern Discovery

**Problem ID:** SIH26047
**Team:** G46
**Ministry:** Ministry of AYUSH

> **Project status:** Exploratory research prototype. Validation results and limitations are documented below.

## 1. Overview

This project explores whether patterns can be identified in structured sections of medical transcription histories using text-processing and unsupervised machine-learning techniques.

The prototype processes medical note text, generates numerical representations, groups similar presentations, and displays exploratory pattern visualizations.

**Important:** This is not a diagnostic, treatment, triage, or clinical decision-support system. Its output must not be used to make decisions about patient care.

The dataset used is MTSamples, an English-language medical transcription corpus. It is not an AYUSH-specific dataset and does not provide verified longitudinal patient histories. No AYUSH clinical effectiveness claims are made.

## 2. Objectives

- Explore similarities between medical presentation histories.
- Extract text-based representations from medical notes.
- Discover exploratory clusters using unsupervised learning.
- Visualize patterns and cluster relationships.
- Compare clustering configurations using available evaluation metrics.
- Present limitations and evaluation results transparently.

## 3. Technology Stack

### Frontend
- Next.js 14
- React
- TypeScript
- Tailwind CSS

### Backend and Machine Learning
- Python
- FastAPI
- scikit-learn
- NumPy
- Pandas
- Joblib

## 4. Methodology

The current pattern-discovery pipeline uses:

1. **Text representation:** TF-IDF with a maximum of 2,500 features and unigram/bigram terms.
2. **Dimensionality reduction:** Truncated SVD to 30 dimensions.
3. **Normalization:** L2 normalization of the reduced representations.
4. **Clustering:** KMeans with 10 clusters.
5. **Similarity:** Cosine similarity for comparing presentations with cluster representations.
6. **Visualization:** PCA projection for three-dimensional exploratory visualization.

The three-dimensional projection retains approximately 26.6% of the variance in the 30-dimensional representation. Therefore, the visualization should not be interpreted as a faithful representation of all high-dimensional distances.

## 5. Evaluation Results

The current recorded evaluation includes the following aggregate metrics:

| Model / Baseline | k | Specialty ARI | Specialty Purity | Specialty NMI | DxGroup ARI | DxGroup Purity |
|---|---:|---:|---:|---:|---:|---:|
| Rule-Based CC Lexicon | 13 | 0.0797 | 0.3571 | 0.2871 | 0.0333 | 0.3030 |
| CC-only TF-IDF + KMeans | 13 | 0.0876 | 0.3661 | 0.3000 | 0.0329 | 0.3333 |
| Pattern Discovery | 10 | 0.1162 | 0.4107 | 0.4215 | 0.0941 | 0.4848 |

These are exploratory evaluation results against available dataset labels. Specialty and diagnosis-group labels are proxy evaluation targets, not verified clinical ground truth.

The results do not establish clinical validity, diagnostic accuracy, or patient outcome improvement.

## 6. Experimental Findings and Limitations

- The selected configuration achieved a Specialty ARI of 0.1162.
- The recorded training stability was approximately 0.4182. This is below the 0.50 stability threshold used during model selection.
- The observed silhouette score on the test evaluation was approximately 0.119, indicating weak cluster separation.
- The combined CC + HPI + ROS configuration achieved a Specialty ARI of 0.1162, compared with 0.0973 for CC-only and 0.0954 for CC + HPI. This does not establish that HPI alone improves clustering.
- Template and reporting-style effects may influence discovered clusters. The available header-signature ARI alone is insufficient to rule out template confounding.
- The H6 similarity cutoff is a heuristic threshold, not a calibrated probability, confidence score, or measure of clinical certainty.
- Similarity between two notes does not establish that they describe the same disease or clinical condition.
- The dataset contains transcription samples, not verified unique patients or longitudinal patient records.

## 7. Dataset and Data Handling

The project uses the MTSamples medical transcription corpus, sourced through the Kaggle dataset `tboyle10/medicaltranscriptions`.

The dataset contains English-language transcription samples. Rows represent transcribed notes and should not be interpreted as verified unique patients.

The raw dataset is not included in this repository.

Users should obtain the dataset from its original source and independently verify the applicable licence and redistribution terms before using or redistributing it.

A small synthetic fixture is included for testing. Synthetic examples are not real patient records.

## 8. Repository Structure

```text
SIH-2026-Patient-Pattern-Discovery/
├── app/
│   ├── backend/
│   └── frontend/
├── configs/
├── docs/
├── models/
├── reports/
│   ├── results/
│   └── RESULTS.md
├── src/
├── tests/
│   └── fixtures/
├── DATASET_AUDIT.md
├── README.md
└── requirements.txt
```

## 9. Local Setup

### Prerequisites

- Python 3.11+
- Node.js and npm

### Backend

From the repository root, create and activate a virtual environment if one does not already exist:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install Python dependencies:

```powershell
pip install -r requirements.txt
```

Start the backend:

```powershell
python -m uvicorn app.backend.main:app --reload --port 8000
```

If the project dependencies are already installed in `.venv`, you can also start it directly using:

```powershell
.\.venv\Scripts\python -m uvicorn app.backend.main:app --reload --port 8000
```

### Frontend

Open another terminal:

```powershell
cd app/frontend
npm install
npm run dev
```

Open the local development URL printed by Next.js in your terminal.

## 10. Testing and Verification

Run the Python tests from the repository root:

```powershell
python -m pytest
```

Run frontend checks from `app/frontend`:

```powershell
npm run lint
npm run build
```

Test counts and build results should be taken from the latest execution, not assumed from earlier runs.

## 11. Responsible Use

This project is an academic and exploratory machine-learning prototype.

It must not be used for:

- Diagnosing diseases.
- Recommending treatments or medication.
- Patient triage or emergency decisions.
- Replacing qualified healthcare professionals.
- Inferring clinical certainty from cluster membership or similarity scores.

The dataset is not AYUSH-specific. The discovered clusters are computational groupings and have not been clinically validated.

## 12. Future Work

- Evaluate on appropriately licensed and representative datasets.
- Improve validation of discovered patterns.
- Investigate possible template and reporting-style confounding.
- Evaluate robustness across different datasets and note formats.
- Conduct expert review before considering any clinical research application.
- Improve documentation, reproducibility, and test coverage.

## 13. Disclaimer

This software is provided for educational and research purposes only. It is an exploratory text-analysis prototype, not a medical device or clinically validated system. The developers make no claims regarding diagnostic accuracy, treatment effectiveness, or clinical suitability.
