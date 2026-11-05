# Day 1 audit plan

Implemented by `src/audit_dataset.py`; the audit **trains nothing**. Every number in `DATASET_AUDIT.md` is computed from the CSV; none is typed by hand.

## Protocol
1. Inspect the raw CSV and columns (dtypes, nulls, uniqueness of `Unnamed: 0`).
2. Hash the raw file before and after the run (must be identical).
3. Parse every transcription into sections (`src/sections.py`); do not assume one template.
4. Classify sections as history (CC, HPI, past history, medications, allergies, family/social, ROS) or non-history (diagnosis, plan, exam, procedure, other).
5. Flag every record with an explicit `exclusion_reason`; reconcile `usable + excluded = total`.
6. Report: total records; missing transcriptions; records with usable history; with chief complaint; with extractable diagnosis; unique specialties; exact and near duplicates.
7. Report header vocabulary and headers the parser could not classify (template variance).
8. Measure whether diagnosis information already appears in history sections (word overlap, lexicon-group hit rate vs chance, specialty-name words).
9. Verify labels are excluded from features (structure, naming, verbatim copy, static import check).
10. Manual review of 30 random records; score OK / MISS / WRONG per field with 95% Wilson intervals.

## Definitions
- **Usable history**: transcription present, at least one header parsed, a chief complaint or HPI section present, and at least 15 words of history text.
- **Exclusion reasons**: `missing_transcription`, `no_headers_parsed`, `no_cc_or_hpi`, `history_too_short`.
- **Diagnosis text**: body of a diagnosis-type section; priority FINAL > DIAGNOSIS > PREOP > IMPRESSION > ASSESSMENT. Differential diagnoses are never used as labels.
- **Diagnosis group**: broad group from `src/dx_lexicon.py` (v1, SHA-256 recorded). `UNMAPPED` = no term hit, `AMBIGUOUS` = tie. Used for evaluation and audit only.

## Separation of features and labels
| File | Contents | Who may read it |
|---|---|---|
| `Data/processed/features_input.csv` | `row_id, chief_complaint, history_text` | clustering code |
| `Data/processed/labels_heldout.csv` | specialty, diagnosis text/kind/group | evaluation code only |
| `reports/audit_records.csv` | everything, with flags | audit only |

## Proposed Day 1 gate (my proposal, adjust if you disagree)
Usable history >= 500; usable with diagnosis >= 300; at least 6 specialties with >= 40 usable records; chief-complaint coverage >= 40% of usable; leakage guards PASS; manual accuracy scored and no systematic failure pattern.

## Limits of the audit
Regex section extraction; lexicon-based diagnosis groups are noisy; n=30 gives a wide interval; duplicate detection is lexical; guards do not prove absence of semantic leakage.

## Decisions deferred until the numbers exist
Whether to mask diagnosis-bearing words in history text; which held-out label is primary; how to split with duplicate groups kept together; whether MTSamples is sufficient or a fallback dataset is needed.
