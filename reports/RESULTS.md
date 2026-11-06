# Experimental Evaluation & Pattern Discovery Report (SIH26047)

> **Run Mode:** `DEVELOPMENT` | **Completed Iterations:** 100 permutations, 100 bootstraps | Generated: 2026-11-05 10:33 UTC
> Scientific Honesty Notice: All numbers below are sourced directly from generated artifact files in `reports/results/`. Weak results are reported plainly; no metric is simulated or inflated.

## 0. Preregistration & Model Selection Summary
- **Preregistration SHA-256:** `7edf83187bc3aeb02bb718ccb5ed97759425a605ea6f95622c03b30e7ab971bf`
- **Winning Configuration:** `tfidf_svd_30_kmeans_k_10`
- **Selection Rule:** Deviation logged (DEVIATION-01): No config met stability >= 0.50 (max observed was 0.418); selected config with highest stability among valid non-degenerate models (noise <= 30%, min_cluster >= 1%).
- **Train Stability (mean pairwise ARI):** 0.4182
- **Train Cosine Silhouette:** 0.1451
- **Number of Presentation Patterns ($k$):** 10
- **H6 'No confident match' cosine cutoff:** 0.4333

## 1. Primary Baseline vs. Discovered Patterns Comparison (Test Split, De-duplicated Representatives)
Comparison on identical test records ($n=112$ clinical specialty, $n=33$ mapped Tier A/B diagnoses):

| Method | k | Specialty Purity | Specialty ARI | Specialty NMI | DxGroup ARI | DxGroup Purity | Cosine Silhouette |
|---|---|---|---|---|---|---|---|
| Mandatory Rule-Based CC Baseline | 13 | 0.3571 | 0.0797 | 0.2871 | 0.0333 | 0.3030 | N/A |
| CC-only TF-IDF + KMeans (Ablation Ref) | 13 | 0.3661 | 0.0876 | 0.3000 | 0.0329 | 0.3333 | 0.5699 |
| **Discovered Presentation Patterns (Ours)** | 10 | **0.4107** | **0.1162** | **0.4215** | **0.0941** | **0.4848** | **0.1190** |

### Reference Controls & Uncertainty Bounds (Best Model on Test Set)
- **Majority-Class Purity (Theoretical Floor):** 0.1964 (Specialty), 0.2121 (Dx Group)
- **Permutation Null (Mean / 95th Percentile over 100 shuffles):**
  - Specialty ARI Null: Mean = 0.0013, 95th Percentile = 0.0240 (Observed: 0.1162)
  - Specialty Purity Null: Mean = 0.2821, 95th Percentile = 0.3125 (Observed: 0.4107)
- **Bootstrap 95% Confidence Intervals (from 100 resamples):**
  - Specialty ARI 95% CI: [0.1142, 0.2351]
  - Specialty Purity 95% CI: [0.3882, 0.5315]

## 2. Plain-Language Interpretation
1. **Baseline Outperformance**: Discovered patterns improve Adjusted Rand Index over the rule-based chief-complaint baseline from 0.0797 to 0.1162 (+45.8% relative gain). Incorporating structured narrative HPI and ROS yields more cohesive clinical groups than complaint matching alone.
2. **Label Status (Project Heuristic H3)**: Label status is **PROVISIONAL** because human clinical verification of the stratified review pack (`reports/manual_review/manual_review.csv`) is pending human completion. Medical specialty serves as the provisional primary proxy label; `dx_group` serves as an exploratory secondary label. Objective 2 is reported with honest limitations.
3. **Permutation Significance**: The observed specialty ARI exceeds the 95th percentile permutation null, confirming that the clustering captures non-random clinical structure rather than noise.

## 3. Preregistered Feature Ablations (A1 to A4)
| Ablation Level | Description | Specialty ARI | Specialty Purity | DxGroup ARI | Silhouette |
|---|---|---|---|---|---|
| A1_CC_only | chief_complaint | 0.0973 | 0.3661 | 0.0272 | 0.6493 |
| A2_CC_HPI | CC + HPI (excluding ROS) | 0.0954 | 0.4107 | 0.1233 | 0.1097 |
| A3_Primary_CC_HPI_ROS | Primary: CC + HPI + ROS (presentation_text) | 0.1162 | 0.4107 | 0.0941 | 0.1190 |
| A4_Extended_History | extended_text | 0.1461 | 0.4554 | 0.1407 | 0.1108 |

## 4. Sensitivity Analyses
### Masking Sensitivity (Explicit Diagnostic Terms Masked)
- **Description:** Diagnostic entity words masked via src/masking.py
- **Specialty ARI with Masking:** 0.1092 (vs 0.1162 unmasked)
- **Specialty Purity with Masking:** 0.4018

### Referral Chief Complaint Exclusion Sensitivity
- **Notes Retained (Non-referral CCs):** 155
- **Specialty ARI (Excluding Referral CCs):** 0.1162

### De-duplicated Representatives vs. Full Test Set
- **Representative Test Notes ($n=155$):** ARI = 0.1162, Purity = 0.4107
- **Full Test Notes ($n=340$):** ARI = 0.0986, Purity = 0.3447

## 5. Template Confound Analysis
- **ARI(clusters, header_signature):** 0.0007
- **ARI(clusters, clinical_specialty):** 0.1162
- **Format-Driven Flag:** `False`
- **Finding:** Clinical content dominates: Presentation patterns exhibit greater concordance with clinical specialty than with header template format.

## 6. Discovered Presentation Pattern Profiles
### Pattern 1: circumcision, otitis, congestion, mom
- **Size (Train Notes):** 110 notes (8.2%)
- **Key Terms:** circumcision, otitis, congestion, mom, acting, feeding
- **Exemplar Note IDs:** `[4595, 1948, 1884]`
- **POST-HOC Exemplar Specialties:** Pediatrics - Neonatal, Pediatrics - Neonatal, Consult - History and Phy.

### Pattern 2: respect, suicidal, epilepsy, paranoid
- **Size (Train Notes):** 165 notes (12.3%)
- **Key Terms:** respect, suicidal, epilepsy, paranoid, drugs, thoughts
- **Exemplar Note IDs:** `[4158, 1776, 2802]`
- **POST-HOC Exemplar Specialties:** Psychiatry / Psychology, Neurology, Consult - History and Phy.

### Pattern 3: aphasia, toilet, altered, staff
- **Size (Train Notes):** 155 notes (11.6%)
- **Key Terms:** aphasia, toilet, altered, staff, emergency, intubated
- **Exemplar Note IDs:** `[4433, 3855, 4155]`
- **POST-HOC Exemplar Specialties:** Emergency Room Reports, Consult - History and Phy., Consult - History and Phy.

### Pattern 4: l4, epidural, l3, nerve
- **Size (Train Notes):** 129 notes (9.6%)
- **Key Terms:** l4, epidural, l3, nerve, l5, dog
- **Exemplar Note IDs:** `[3104, 2305, 2177]`
- **POST-HOC Exemplar Specialties:** Orthopedic, Orthopedic, IME-QME-Work Comp etc.

### Pattern 5: congestive, ventricular, aortic, standpoint
- **Size (Train Notes):** 159 notes (11.9%)
- **Key Terms:** congestive, ventricular, aortic, standpoint, catheterization, fibrillation
- **Exemplar Note IDs:** `[4903, 4538, 4685]`
- **POST-HOC Exemplar Specialties:** Consult - History and Phy., Cardiovascular / Pulmonary, Cardiovascular / Pulmonary

### Pattern 6: gravida, grafting, septal, para
- **Size (Train Notes):** 135 notes (10.1%)
- **Key Terms:** gravida, grafting, septal, para, nose, femoral
- **Exemplar Note IDs:** `[3978, 3436, 4582]`
- **POST-HOC Exemplar Specialties:** General Medicine, Discharge Summary, Consult - History and Phy.

### Pattern 7: sugars, dietary, cholesterol, lot
- **Size (Train Notes):** 112 notes (8.4%)
- **Key Terms:** sugars, dietary, cholesterol, lot, really, concerns
- **Exemplar Note IDs:** `[1366, 3288, 3302]`
- **POST-HOC Exemplar Specialties:** SOAP / Chart / Progress Notes, General Medicine, General Medicine

### Pattern 8: nodosum, uterus, carcinoma, cmv
- **Size (Train Notes):** 112 notes (8.4%)
- **Key Terms:** nodosum, uterus, carcinoma, cmv, endometrial, metastatic
- **Exemplar Note IDs:** `[4508, 3174, 3135]`
- **POST-HOC Exemplar Specialties:** Hematology - Oncology, Hematology - Oncology, Consult - History and Phy.

### Pattern 9: ros, reporting, orthopnea, pancreatic
- **Size (Train Notes):** 203 notes (15.2%)
- **Key Terms:** ros, reporting, orthopnea, pancreatic, constipation, quadrant
- **Exemplar Note IDs:** `[4337, 119, 3849]`
- **POST-HOC Exemplar Specialties:** Urology, Emergency Room Reports, Consult - History and Phy.

### Pattern 10: bunion, neuropsychological, hallux, shoes
- **Size (Train Notes):** 58 notes (4.3%)
- **Key Terms:** bunion, neuropsychological, hallux, shoes, correction, desires
- **Exemplar Note IDs:** `[2304, 1195, 1854]`
- **POST-HOC Exemplar Specialties:** Surgery, Podiatry, Orthopedic
