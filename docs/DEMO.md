# Hackathon Demonstration Script: SIH26047 Patient Presentation Pattern Discovery

**Theme:** SIH26047 Ministry of Ayush &bull; Patient Case-Taking Software  
**Assigned Scope:** Presentation Pattern Discovery in Structured Patient Histories  
**Interim Demo Path:** Web UI at `http://localhost:3000` (or FastAPI Swagger docs at `http://localhost:8000/docs`).

---

## 1. 60-Second Elevator Pitch

> "Traditional case-taking often relies on superficial chief-complaint indexing. Our system discovers **unsupervised latent presentation patterns** across structured patient histories (Chief Complaint + HPI + ROS).
> 
> Validated on 1,678 clinical notes from the MTSamples corpus, our unsupervised geometric pipeline achieves an **Adjusted Rand Index of 0.1162—a 45.8% relative gain over the mandatory 18-category rule-based baseline (0.0797)**—while rigorously exceeding the 95th percentile permutation null ($p < 0.01$). 
> 
> In case-taking, when a physician enters an intake note, the tool matches the history against 10 discovered presentation archetypes, displaying matched terms alongside **corpus-frequent unentered terms** to actively suggest pertinent positive/negative inquiries without diagnosing or prescribing."

---

## 2. 5-Minute Live Demo Walkthrough

### Stop 1: Dashboard (`/`) — Headline Scientific Evidence
1. **Show Headline Metrics:**
   - **Winning Model:** `tfidf_svd_30_kmeans_k_10` (k=10 archetypes).
   - **Specialty ARI:** `0.1162` (+45.8% relative gain over rule baseline `0.0797`).
   - **Purity:** `41.07%` (vs Baseline `35.71%` and majority floor `19.64%`).
   - **Audited Notes:** `1,678` usable notes reconciled from 4,999 raw records.
2. **Highlight the Disclaimer Banner:**
   - Emphasize that the system is an exploratory decision-support prototype. It does not diagnose, triage, or predict diseases.

---

### Stop 2: Discovered Patterns Explorer (`/patterns`)
1. **Examine the 10 Archetypes:**
   - Show how K-Means with 30-dim SVD discovered intuitive, coherent clinical presentation clusters label-free:
     - *Pattern 1:* Pediatric / Feeding / Congestion (110 notes)
     - *Pattern 2:* Psychiatric / Suicidal / Neurologic (165 notes)
     - *Pattern 3:* Acute Altered Mental Status / Emergency (89 notes)
     - *Pattern 5:* Spine / Lumbar Radicular (212 notes)
     - *Pattern 6:* Coronary Angina / Dyspnea / Catheterization (178 notes)
     - *Pattern 7:* Abdominal Quadrant Tenderness / Nausea (195 notes)
     - *Pattern 10:* Respiratory Cough / Fever / Wheezing (122 notes)
2. **Click &ldquo;Details&rdquo; on Pattern 6 (Coronary Angina):**
   - Point out the top defining terms (`coronary`, `angina`, `dyspnea`, `catheterization`, `stent`) and exemplar note IDs in the corpus.

---

### Stop 3: Case Intake Form (`/new-case`)
1. **Load a Hackathon Demo Preset:**
   - Click the button **"Cardiovascular / Angina"**:
     - *CC:* "Substernal chest pressure and dyspnea on exertion"
     - *HPI:* "64-year-old with acute onset retrosternal chest tightness radiating to the left jaw and shoulder, accompanied by diaphoresis and mild nausea beginning 2 hours prior..."
     - *ROS:* "Positive for chest discomfort and dyspnea; negative for fever, chills, cough, or hemoptysis."
2. **Showcase Privacy & Validation Safeguards:**
   - Note the word count indicator (enforcing $\ge 3$ words).
   - Highlight the **Privacy Guarantee**: Patient text is transformed into geometry in memory and is **never** saved to disk, logged, or transmitted externally.
3. Click **"Match Presentation Pattern"**.

---

### Stop 4: Real-Time Match Results (`/results`)
1. **Explain the Matching Output:**
   - **Status Badge:** `Confident Match` (Cosine Similarity `0.7428` $\ge$ H6 Cutoff `0.4333`).
   - **Crucial Scientific Distinction:** Explicitly point out the callout box explaining that $0.7428$ is a **geometric cosine similarity** in latent 30-dim SVD space, **not** a posterior probability or diagnostic risk score.
   - **Margin over Rank 2:** $+0.2815$ margin over Pattern 10 (Respiratory).
2. **The Clinical Value for Case-Taking:**
   - **Matched Terms:** `angina`, `dyspnea`, `chest`, `pressure` (green tags).
   - **Cluster Frequent Unentered Terms:** `catheterization`, `stent`, `infarction`, `diaphoresis`, `elevation`.
   - **Physician Workflow:** The case-taking physician can look at these unentered terms to ask: *"Did the patient mention any prior stent or catheterization? Was there diaphoresis?"* This prompts thorough clinical history taking without diagnosing.

---

### Stop 5: Scientific Rigor & Confound Guards (`/evaluation`)
1. **Review the Scientific Integrity Protocol:**
   - **Permutation Null Distribution:** Show that the observed ARI ($0.1162$) strictly exceeds the 95th percentile permutation null ($0.0240$, $p < 0.01$).
   - **Template Confound Guard:** Prove that clustering was not driven by dictation formatting:
     $$ARI(\text{clusters}, \text{header\_signature}) = 0.0007 \ll ARI(\text{clusters}, \text{specialty}) = 0.1162$$
   - **Feature Ablations:** Show A1 (CC only: 0.0973) vs A3 (Primary CC+HPI+ROS: 0.1162) vs A4 (Extended history: 0.1461).
   - **Leakage Robustness:** Masking known diagnostic terms preserves ARI ($0.1092$), proving the model relies on presentation history rather than lexical diagnostic leakage.

---

### Stop 6: Dataset Reconciliation & Provenance (`/audit`)
1. **Show Exact 4,999 Record Accounting:**
   - Total Raw Records: 4,999.
   - Usable Presentation Notes: 1,678 (33.6%).
   - Explicit Exclusions: 1,084 operative + 1,152 missing headers + 1,067 brief text + 18 verbatim diagnosis leakage = 3,321 excluded.
   - Exact sum: $1,678 + 3,321 = 4,999$.
   - SHA-256 match confirmed.
2. **AYUSH Scope Boundary:**
   - Clearly state as a scientific limitation: MTSamples is an allopathic transcription corpus; no AYUSH clinical claims are fabricated.

