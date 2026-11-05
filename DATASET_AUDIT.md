# DATASET_AUDIT.md: MTSamples Quality & Extraction Audit

Generated 2026-11-03 10:15 UTC by `python src/audit_dataset.py`. All metrics computed directly from raw and processed records without training any models.

## 0. Source File and Data Integrity

- Input file: `Data\mtsamples.csv` (17,007,236 bytes)
- SHA-256 before run: `a92cb78569f460606661ee7da50c92305b60d0fac2be4b06c8d2de0f234612d4`
- SHA-256 after run:  `a92cb78569f460606661ee7da50c92305b60d0fac2be4b06c8d2de0f234612d4` -> **MATCH (Raw file unchanged)**
- Provenance: Kaggle `tboyle10/medicaltranscriptions` (public transcription samples). Note: rows represent transcribed medical notes, not unique patients.

## 1. Schema, Columns & Missing Values

| column | dtype | null_count | null_pct |
|---|---|---|---|
| Unnamed: 0 | int64 | 0 | 0.00% |
| description | str | 0 | 0.00% |
| medical_specialty | str | 0 | 0.00% |
| sample_name | str | 0 | 0.00% |
| transcription | str | 33 | 0.66% |
| keywords | str | 1068 | 21.36% |

`Unnamed: 0` unique: True. Positional `row_id` is used throughout as primary key.

## 2. Headline Counts & Extraction Summary

| Metric | Value |
|---|---|
| Total raw records | 4999 |
| Missing transcriptions | 33 (0.7%) |
| Records with >=1 parsed section header | 4799 (96.0%) |
| Records with USABLE presentation (CC/HPI present, >=15 words presentation_text) | 1678 (33.6%) |
| Records with Chief Complaint (all records) | 792 (15.8%) |
| Records with Chief Complaint (usable records) | 753 (44.9%) |
| Records with HPI section (usable records) | 1587 (94.6%) |
| Records with ROS section (usable records) | 629 (37.5%) |
| Records with Tier A diagnosis (FINAL / DIAGNOSIS) (usable) | 517 (30.8%) |
| Records with Tier B diagnosis (PREOP) (usable) | 6 (0.4%) |
| Records with Tier C diagnosis (IMPRESSION / ASSESSMENT) (usable) | 885 (52.7%) |
| Records with Tier A or B diagnosis (usable) | 523 (31.2%) |
|   ...of which mapped to a lexicon group | 326 (19.4%) |
| All extractable diagnoses (Tier A+B+C) (usable) | 1406 (83.8%) |
|   ...of which mapped to a lexicon group | 862 (51.4%) |
| Unique medical specialties (raw strings) | 40 |
| Unique medical specialties (cleaned strings) | 40 |

### Reconciliation Table (No records silently discarded)

| Exclusion Reason | Count | Share |
|---|---|---|
| no_cc_or_hpi | 3005 | 60.11% |
| no_headers_parsed | 167 | 3.34% |
| presentation_too_short | 98 | 1.96% |
| missing_transcription | 33 | 0.66% |
| verbatim_diagnosis_in_presentation | 18 | 0.36% |
| (Usable presentation records) | 1678 | 33.57% |
| TOTAL | 4999 | 100.00% |

Every excluded record is persisted with row_id and exclusion reason in `Data/processed/excluded_records.csv`.

## 3. Specialty Distribution & Document-Type Flags

| specialty | records | usable | usable_with_dx | usable_tier_ab | doc_type_label |
|---|---|---|---|---|---|
| Surgery | 1103 | 95 | 91 | 87 |  |
| Consult - History and Phy. | 516 | 416 | 338 | 85 | yes |
| Cardiovascular / Pulmonary | 372 | 95 | 78 | 35 |  |
| Orthopedic | 355 | 88 | 83 | 56 |  |
| Radiology | 273 | 17 | 16 | 0 |  |
| General Medicine | 259 | 192 | 156 | 39 |  |
| Gastroenterology | 230 | 55 | 44 | 22 |  |
| Neurology | 223 | 67 | 58 | 16 |  |
| SOAP / Chart / Progress Notes | 166 | 134 | 115 | 3 | yes |
| Obstetrics / Gynecology | 160 | 30 | 26 | 10 |  |
| Urology | 158 | 37 | 33 | 9 |  |
| Discharge Summary | 108 | 41 | 37 | 35 | yes |
| ENT - Otolaryngology | 98 | 23 | 22 | 8 |  |
| Neurosurgery | 94 | 7 | 7 | 7 |  |
| Hematology - Oncology | 90 | 46 | 26 | 11 |  |
| Ophthalmology | 83 | 4 | 3 | 0 |  |
| Nephrology | 81 | 28 | 25 | 8 |  |
| Emergency Room Reports | 75 | 70 | 53 | 24 | yes |
| Pediatrics - Neonatal | 70 | 48 | 43 | 8 |  |
| Pain Management | 62 | 1 | 1 | 1 |  |
| Psychiatry / Psychology | 53 | 46 | 31 | 13 |  |
| Office Notes | 51 | 10 | 4 | 2 | yes |
| Podiatry | 47 | 22 | 20 | 16 |  |
| Dermatology | 29 | 13 | 11 | 2 |  |
| Dentistry | 27 | 5 | 5 | 4 |  |
| Cosmetic / Plastic Surgery | 27 | 2 | 2 | 0 |  |
| Letters | 23 | 1 | 1 | 1 | yes |
| Physical Medicine - Rehab | 21 | 16 | 14 | 8 |  |
| Sleep Medicine | 20 | 4 | 4 | 0 |  |
| Endocrinology | 19 | 9 | 8 | 1 |  |
| Bariatrics | 18 | 8 | 6 | 1 |  |
| IME-QME-Work Comp etc. | 16 | 8 | 8 | 4 | yes |
| Chiropractic | 14 | 4 | 4 | 2 |  |
| Diets and Nutritions | 10 | 10 | 10 | 0 |  |
| Rheumatology | 10 | 9 | 9 | 0 |  |
| Speech - Language | 9 | 5 | 4 | 4 |  |
| Lab Medicine - Pathology | 8 | 0 | 0 | 0 | yes |
| Autopsy | 8 | 0 | 0 | 0 | yes |
| Allergy / Immunology | 7 | 6 | 5 | 0 |  |
| Hospice - Palliative Care | 6 | 6 | 5 | 1 |  |

`doc_type_label=yes` identifies administrative and document-format categories (e.g. Discharge Summary, SOAP Notes, Letters) that do not represent clinical disease entities. These are excluded from specialty-based clinical evaluations.

## 4. Template Variance & Header Distribution

- Notes with text but NO parsed header: 167 (3.4%)
- Median headers per note with text: 7.0

Top 30 raw headers identified:

| raw_header | count | mapped_to |
|---|---|---|
| ANESTHESIA | 1284 | PROCEDURE |
| PROCEDURE | 1260 | PROCEDURE |
| PREOPERATIVE DIAGNOSIS | 1134 | DX |
| POSTOPERATIVE DIAGNOSIS | 1051 | DX |
| HISTORY OF PRESENT ILLNESS | 967 | HPI |
| IMPRESSION | 887 | DX |
| ALLERGIES | 881 | ALLERGY |
| PHYSICAL EXAMINATION | 880 | EXAM |
| HEENT | 862 | EXAM |
| PAST MEDICAL HISTORY | 830 | PAST_HX |
| SOCIAL HISTORY | 774 | FAM_SOC |
| REVIEW OF SYSTEMS | 758 | ROS |
| COMPLICATIONS | 745 | PROCEDURE |
| MEDICATIONS | 726 | MEDS |
| PLAN | 689 | PLAN |
| FINDINGS | 649 | PROCEDURE |
| FAMILY HISTORY | 643 | FAM_SOC |
| ESTIMATED BLOOD LOSS | 605 | PROCEDURE |
| PROCEDURE PERFORMED | 597 | PROCEDURE |
| VITAL SIGNS | 595 | EXAM |
| ABDOMEN | 586 | EXAM |
| GENERAL | 552 | OTHER |
| NECK | 515 | EXAM |
| EXTREMITIES | 496 | EXAM |
| POSTOPERATIVE DIAGNOSES | 495 | DX |
| CHIEF COMPLAINT | 457 | CC |
| PREOPERATIVE DIAGNOSES | 452 | DX |
| HISTORY | 431 | HPI |
| ASSESSMENT | 406 | DX |
| DESCRIPTION OF PROCEDURE | 396 | PROCEDURE |

Headers mapped to OTHER (unclassified by rules):

| header_mapped_to_OTHER | count |
|---|---|
| GENERAL | 552 |
| CARDIOVASCULAR | 357 |
| CHEST | 251 |
| MUSCULOSKELETAL | 210 |
| HOSPITAL COURSE | 175 |
| DRAINS | 144 |
| COURSE | 140 |
| RESPIRATORY | 137 |
| GASTROINTESTINAL | 129 |
| MEDS | 127 |
| GENITOURINARY | 113 |
| CONSTITUTIONAL | 110 |
| PSYCHIATRIC | 108 |
| FHX | 105 |
| SHX | 105 |
| FLUIDS | 104 |
| BRIEF HISTORY | 97 |
| CARDIAC | 84 |
| ENDOCRINE | 73 |
| CONDITION | 70 |
| EYES | 69 |
| TOURNIQUET TIME | 68 |
| RECTAL | 65 |
| SUMMARY | 65 |
| MOTOR | 62 |

Chief Complaint source headers:

| cc_header | count |
|---|---|
| CHIEF COMPLAINT | 445 |
| REASON FOR CONSULTATION | 136 |
| REASON FOR VISIT | 91 |
| REASON FOR CONSULT | 35 |
| REASON FOR REFERRAL | 28 |
| REASON FOR ADMISSION | 21 |
| CHIEF COMPLAINT (1/1) | 8 |
| CHIEF COMPLAINTS | 5 |
| CHIEF REASON FOR CONSULTATION | 4 |
| REASON FOR EVALUATION | 3 |

## 5. Diagnosis Extraction & Source Tiers (Held-out Labels)

- Diagnosis lexicon `v1` (SHA-256 `55ddb41418882d3cbbba79c2deb8f0b0375744ea451173a5bb38c9051a63a5da`). Frozen for evaluation only; never read during clustering or model selection.
- Tiers: Tier A = definitive post-evaluation diagnoses (FINAL, DIAGNOSIS); Tier B = preoperative diagnoses (PREOP); Tier C = impressions / assessments (IMPRESSION, ASSESSMENT). Differential diagnoses are excluded.

Diagnosis source tier breakdown:

| dx_tier | count |
|---|---|
| Tier C | 883 |
| Tier A | 517 |
| Tier B | 6 |

Diagnosis kind breakdown:

| dx_kind | count |
|---|---|
| ASSESSMENT | 472 |
| IMPRESSION | 411 |
| DIAGNOSIS | 272 |
| FINAL | 245 |
| PREOP | 6 |

Lexicon broad group distribution (Tier A+B+C):

| dx_group | count |
|---|---|
| UNMAPPED | 281 |
| AMBIGUOUS | 263 |
| musculoskeletal | 121 |
| cardiovascular | 106 |
| gastrointestinal | 91 |
| neurological | 86 |
| genitourinary_renal | 84 |
| respiratory | 60 |
| ent | 53 |
| infectious | 51 |
| endocrine_metabolic | 44 |
| injury_trauma | 43 |
| heme_onc | 42 |
| obgyn | 36 |
| psychiatric | 28 |
| skin | 12 |
| eye | 5 |

Agreement between external labels on 862 mapped notes: ARI(specialty, dx_group) = 0.077, NMI = 0.279. (Reference label-vs-label concordance, not clustering performance).

## 6. Duplicates and Redundancy Analysis

- Exact duplicate transcriptions (after text normalization): 4760 records belong to duplicate clusters; 2611 are redundant duplicate copies.
- Usable notes with identical normalized presentation_text: 1633
- Near-duplicate analysis on usable `presentation_text`:

| TF-IDF Cosine | Pairs | Records in Groups | Redundant Records | Cross-Specialty Pairs |
|---|---|---|---|---|
| >= 0.95 | 1109 | 1633 | 907 | 1109 |
| >= 0.9 | 1109 | 1633 | 907 | 1109 |

Duplicate policy: Duplicate groups are assigned a shared `duplicate_group_id`. Splits are group-aware so duplicate notes never cross train/test splits. Primary evaluation de-duplicates to 1 representative note per cluster; full dataset is reported as sensitivity analysis.

## 7. Leakage Analysis: Does Diagnosis Information Appear in Presentation Text?

Evaluated on 1406 usable records that have a diagnosis section:

- Content-word overlap (diagnosis words found in presentation_text): mean 0.352; any overlap in 1233 (88.1%); >=50% overlap in 425 (30.4%); 100% overlap in 101 (7.2%).
- Lexicon terms of note's OWN diagnosis group occur in presentation_text in 77.1% of 862 mapped notes, vs 10.6% across OTHER groups (ratio: 7.28x).
- Specialty-name words appear in presentation_text in 73 (11.5%) of notes.
- Referral diagnosis risk: 152 (26.3%) of chief complaints originate from `REASON FOR CONSULTATION / ADMISSION`, which frequently state referral diagnoses.

Safeguard: Description, sample_name, and keywords are held out and never used as features. Masking sensitivity is evaluated in Phase 6.

## 8. Leakage Guards Verification

**STATUS: PASS**

- Feature columns strictly match `ALLOWED_FEATURE_COLUMNS` (`row_id`, `chief_complaint`, `presentation_text`, `extended_text`).
- No label-like column names in feature frames.
- `row_id` is strictly unique.
- No verbatim diagnosis text copied into presentation_text or extended_text.
- Static import check passed: `dx_lexicon` is not imported by any feature extraction or clustering module.

## 9. Stratified Manual Review Pack

Generated stratified review pack with 80 notes at `reports/manual_review/sample.md` (kept existing annotations).

- Stratum A: 30 usable notes (checks CC, HPI, ROS parsing).
- Stratum B: 30 usable notes with diagnosis (checks diagnosis extraction and dx_group mapping).
- Stratum C: 20 excluded notes (checks false exclusion rate).

<!-- MANUAL_START -->
**HUMAN-VERIFIED: PENDING.** Stratified manual review pack generated at `reports/manual_review/manual_review.csv` (n=80: 30 usable presentation, 30 usable with diagnosis, 20 excluded). Human judgments have not been scored yet. Label status remains PROVISIONAL per Project Heuristic H3.
<!-- MANUAL_END -->

## 10. Gate 1 Evaluation & Decision (Project Heuristics H1, H3)

> [!NOTE]
> Thresholds H1 to H7 are project-specific engineering heuristics, not universal scientific standards.

| Heuristic / Gate Criterion | Observed Value | Decision / Status |
|---|---|---|
| H1 Usable presentation records (>=500 GO WITH LIMITATIONS, 300-499 WEAK GO, <300 STOP) | 1678 | GO WITH LIMITATIONS |
| H3(a) Usable notes with mapped Tier A/B dx_group >= 300 | 326 | MET |
| H3(b) Human-verified Stratum B mapping accuracy >= 70% (n>=30) | Pending human annotation | PENDING (Label status: PROVISIONAL) |
| H4 Specialties with >= 40 usable records (clinical) | 13 | PASS |
| Chief complaint coverage among usable notes >= 40% | 44.9% | PASS |
| Leakage guards | 5/5 guards checked | PASS |
| Raw CSV hash unchanged | SHA-256 match | PASS |

### Gate 1 Outcome: **GO WITH LIMITATIONS**

- **Data sufficiency**: Usable presentation records = 1678 -> **GO WITH LIMITATIONS**.
- **Label status**: Human verification of Stratum B is pending. In accordance with Project Heuristic H3, label status is set to **PROVISIONAL**. Medical specialty (clinical categories) will serve as provisional primary proxy label; `dx_group` will serve as secondary exploratory label until human verification is completed.
- Models and cluster selection remain 100% label-free, ensuring that future verification results do not invalidate or require re-selection of clusters.

## 11. Known Limitations of MTSamples Dataset & Extraction

1. **Unit of analysis**: Transcribed clinical dictations, not unique patients.
2. **Proxy labels**: `medical_specialty` reflects dictation context, not true patient diagnosis. Document-type labels are administrative artifacts.
3. **Lexicon noisiness**: Regex/keyword mapping of free-text diagnoses produces unmapped and ambiguous cases.
4. **AYUSH Scope**: MTSamples is an allopathic dataset. No AYUSH clinical concepts (e.g. Prakriti, Dashavidha Pariksha) exist in this corpus.
