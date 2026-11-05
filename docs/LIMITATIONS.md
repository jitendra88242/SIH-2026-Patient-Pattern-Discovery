# Scientific Scope, Assumptions, and Known Limitations

**Project:** SIH26047 Patient Presentation Pattern Discovery  
**Domain:** Ministry of Ayush / Patient Case-Taking Software  
**Status:** Exploratory Decision-Support Research Prototype

---

## 1. Scope Boundaries & What This System Is NOT

| Out of Scope Capability | Clarification & Scientific Stance |
|---|---|
| **Disease Prediction & Diagnosis** | This system **does not diagnose** or predict clinical diseases. It groups patient histories into geometric presentation archetypes. |
| **Treatment & Remedies** | No treatment, pharmaceutical, or AYUSH remedy recommendations are made. |
| **Clinical Triage** | Not an emergency triage system. Does not assess clinical acuity or risk of deterioration. |
| **ASR / Voice Recognition** | Voice dictation and acoustic speech processing are out of scope. |
| **OCR / Document Scanning** | Scanned document OCR is out of scope; system operates on structured textual inputs. |
| **ABHA / ABDM / FHIR** | Healthcare exchange protocol integration is deferred to future production phases. |
| **Clinical Validation Claims** | This is an exploratory research prototype. No clinical efficacy claims are asserted. |

---

## 2. Dataset Limitations (MTSamples Corpus)

1. **Unit of Analysis (Notes, Not Patients):**  
   MTSamples rows represent transcribed dictated encounters, not verified unique longitudinal patients. A single individual may be represented across multiple notes, or notes may represent disjoint episodes. Notes are consistently referred to as "notes", never "patients" as a factual claim about data provenance.

2. **Proxy Nature of Labels:**  
   `medical_specialty` is an administrative dictation specialty label (e.g. *Cardiovascular / Pulmonary*, *Gastroenterology*), not a definitive ICD diagnostic code. While 37 raw categories were cleansed to 14 clinical categories, document-type administrative artifacts (e.g. *Discharge Summaries*, *Consult - History and Phy.*) reflect report format rather than pathophysiology.

3. **Extracted Free-Text Diagnoses:**  
   Because MTSamples provides no structured diagnosis column, diagnoses were extracted from free-text sections (*DIAGNOSIS*, *IMPRESSION*, *ASSESSMENT*) via regular expressions. This mapping produces unmapped records (21.1%) and ambiguous presentations.

4. **Allopathic Transcription Corpus (Zero AYUSH Concepts):**  
   MTSamples contains English allopathic transcription dictations from North American clinical settings. **No AYUSH-specific concepts** (such as *Prakriti*, *Dashavidha Pariksha*, *Dhatu*, or *Nadi Pariksha*) exist in this dataset. This software demonstrates the unsupervised algorithmic architecture for grouping patient presentations, but cannot claim AYUSH-specific clinical validation on this corpus.

---

## 3. Mathematical & Algorithmic Bounds

1. **Cosine Similarity Interpretation:**  
   Cosine similarity scores returned by the pattern matcher represent geometric vector angles between the input presentation vector and cluster centroids in 30-dimensional SVD latent space:
   $$\text{sim}(\vec{x}, \vec{c}_k) = \frac{\vec{x} \cdot \vec{c}_k}{\|\vec{x}\| \|\vec{c}_k\|}$$
   **Crucial Scientific Distinction:** Cosine similarity is strictly a geometric proximity score. It is **NOT** a posterior probability, likelihood of illness, diagnostic confidence, or prevalence frequency.

2. **H6 Calibration Cutoff Heuristic:**  
   The cutoff value of $0.4333$ represents a project-specific empirical threshold chosen to reject queries that fall outside known cluster distributions. It is an engineering safeguard, not an internationally standardized clinical cut-point.

3. **Development-Mode Resampling Bounds:**  
   Permutation null distributions ($n=100$) and bootstrap confidence intervals ($n=100$) were computed under `development` mode for hackathon efficiency. While the observed ARI ($0.1162$) strictly exceeds the 95th percentile permutation null ($0.0240$), full production validation would require $n=10,000$ iterations.

4. **Label Status: PROVISIONAL:**  
   Per Project Heuristic H3, diagnosis group mapping remains labeled as `PROVISIONAL` until dual-expert human adjudication of the 80-note Stratum B audit pack is finalized. All clustering algorithms and hyperparameters were selected 100% label-free to guarantee that future audit outcomes cannot invalidate cluster assignments.

