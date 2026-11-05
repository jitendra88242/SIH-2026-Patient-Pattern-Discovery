# Scope (confirmed from the SIH 2026 assignment spreadsheet)

- Problem Statement ID: **SIH26047**
- Organisation: Ministry of Ayush
- Portal title: Patient Case-Taking Software (broader platform: "MediKiosk")
- **Assigned project title: "Presentation Pattern Discovery in Structured Patient Histories"**
- Problem statement: history taking is the most important diagnostic step, and the recurring presentation patterns within it are never characterised across patients.

## Objectives (source of truth)
1. Group patient histories into recurring presentation patterns.
2. Evaluate presentation-clustering purity against held-out recorded diagnosis groups.
3. Report purity, ARI and Silhouette.
4. Implement chief-complaint grouping as the baseline.
5. Deliver a case-taking tool showing the matched pattern.

## Non-goals (explicit)
Voice/ASR interview, document OCR, ABHA/ABDM/FHIR integration, red-flag triage, multilingual UI, autonomous diagnosis or treatment advice, disease-prediction classifier.

## How to describe this project
Use: "Unsupervised presentation-pattern discovery module, assigned scope under SIH26047 (Ministry of Ayush, Patient Case-Taking Software)."
Do not use: "solved SIH26047", "clinically validated", "diagnoses patients".

## Honest framing of evaluation
- The assignment asks for purity against *recorded diagnosis groups*. The primary candidate dataset (MTSamples) has no diagnosis column; it has `medical_specialty` (coarse proxy) and free-text diagnosis sections in some notes.
- Therefore two held-out label sets are planned and reported separately: **diagnosis group** (from diagnosis sections via a frozen lexicon; noisy) and **specialty** (coarse; available for every record).
- Purity is inflated by many clusters and class imbalance, so reports also give ARI, NMI, the majority-class purity reference, cluster-size distribution and noise fraction, compared at matched k.
- The dataset is allopathic transcription samples; it contains no AYUSH-specific fields (Prakriti, Dashavidha Pariksha). This is a stated limitation.
