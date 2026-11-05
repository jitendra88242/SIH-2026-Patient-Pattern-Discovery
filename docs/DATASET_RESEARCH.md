# Dataset research

Status labels used below: **VERIFIED** = observed by running code on the downloaded file (output pasted by the project owner); **SECONDARY** = stated by a third-party document, not checked on the original page; **UNVERIFIED** = assumption, not inspected.

## Selection criteria (every candidate is audited against these)
Original source and download method; licence and permitted use; number of records and unique patients; patient history available; symptoms; chief complaint; recorded diagnosis; missing values; duplicates; class distribution; patient vs encounter granularity; label-leakage risk; suitability for unsupervised clustering. Row count alone is not a reason to choose a dataset.

## Candidates

| Candidate | Source | Status | Assessment |
|---|---|---|---|
| **MTSamples** (primary, tentative) | Kaggle `tboyle10/medicaltranscriptions` (scraped from mtsamples.com) | Structure: VERIFIED. Licence: SECONDARY (CC0 per R package docs) | One row = one transcribed note (not one verified patient). Free-text history sections available in many notes; `medical_specialty` available for every record; diagnosis only inside free text of some notes. Heavy class imbalance and mixed document types. Audit pending. |
| MTS-Dialog | github.com/abachaa/MTS-Dialog | VERIFIED (train set) | **Rejected.** 1201 rows with 1201 unique IDs; each row is one snippet with one section header, so a per-patient history cannot be rebuilt. DIAGNOSIS present in only 19 rows. |
| Disease-Symptom Prediction (Kaggle `itachi9604`) | Kaggle | UNVERIFIED | Not inspected. Expected to be symptom checklists + disease, no free text. Possible secondary robustness check only. |
| MIMIC-IV-Note | PhysioNet | UNVERIFIED | Credentialed access; not realistic inside five days. Future scope. |
| Synthea (synthetic EHR) | synthetichealth/synthea | UNVERIFIED | Synthetic; clean labels but unrealistic. Optional later. |

## MTSamples: facts observed so far (VERIFIED, from the project owner's run)
- Shape (4999, 6); columns `Unnamed: 0, description, medical_specialty, sample_name, transcription, keywords`.
- Missing: `transcription` 33, `keywords` 1068, none in the other columns.
- 40 specialty labels; largest: Surgery 1103, Consult - History and Phy. 516, Cardiovascular / Pulmonary 372, Orthopedic 355, Radiology 273, General Medicine 259; smallest 6 to 10 records.
- Several labels describe **document type**, not a clinical area (Discharge Summary, SOAP / Chart / Progress Notes, Office Notes, Letters, Consult - History and Phy.).
- In the first ten rows `description` is mostly a procedure/report title, so it is **not** a patient chief complaint and must not be used as the baseline's chief complaint.

## Consequences for the design
- Chief complaint must be extracted from the transcription's own section, not from `description`.
- Only notes containing a real history section are usable; operative and imaging reports are expected to be excluded.
- `description`, `sample_name`, `keywords` can name the diagnosis or procedure and are excluded from features.
- Specialty is a proxy label. A second held-out label (diagnosis group from diagnosis sections) is planned and reported separately.

## Decision log
| Date | Decision | Reason |
|---|---|---|
| 2026-11-02 | MTS-Dialog rejected | No per-patient reconstruction; sparse diagnosis (verified) |
| 2026-11-02 | MTSamples adopted as tentative primary | Row = note with free-text history; specialty on every row; audit decides final |

## Open items
- Confirm licence on the Kaggle page (not just secondary documentation).
- Decide after the audit whether MTSamples gives >= 500 usable records with enough diagnosis-labelled records.
- If it does not, evaluate one structured symptom dataset as fallback and say plainly that it has no free text.
