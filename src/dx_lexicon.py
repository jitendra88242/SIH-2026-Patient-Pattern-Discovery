"""Diagnosis-group lexicon, v1.  EVALUATION / AUDIT USE ONLY.

This module maps free-text diagnosis strings to broad groups so clusters can be
scored post hoc. It must NEVER be imported by feature construction, model
training, hyperparameter search or cluster selection. tests/test_leakage.py
enforces this with a static import check.

The lexicon was written from general clinical knowledge BEFORE inspecting any
records in the dataset. Its SHA-256 is recorded in DATASET_AUDIT.md. If you edit
this file after seeing results, bump LEXICON_VERSION and say so in the report.
"""
from __future__ import annotations

import hashlib
import re
from pathlib import Path

LEXICON_VERSION = "v1"

LEXICON = {
    "cardiovascular": [
        "coronary", "cad", "myocardial", "angina", "heart failure", "chf",
        "cardiomyopathy", "atrial fibrillation", "arrhythmia", r"hypertens\w*",
        "aortic", "mitral", r"valv\w*", "cardiac", r"infarct\w*",
        r"atherosclero\w*", "carotid", "dvt", "deep vein", "peripheral arterial",
        "peripheral vascular", "aneurysm", "tachycardia", "bradycardia",
        r"pericard\w*", "endocarditis"],
    "respiratory": [
        "asthma", "copd", "chronic obstructive", "pneumonia", r"bronchi\w*",
        "pulmonary", "respiratory", "emphysema", "pleural", "pleurisy", "lung",
        "sleep apnea", "dyspnea", "pneumothorax", "airway"],
    "gastrointestinal": [
        "gerd", "reflux", r"gastr\w*", "colitis", r"crohn\w*", "bowel",
        r"colon\w*", r"diverticul\w*", r"cholecyst\w*", "gallbladder",
        r"gallstone\w*", "hernia", r"appendic\w*", r"pancreat\w*", "hepatic",
        r"cirrho\w*", r"esophag\w*", "peptic", r"cholelith\w*", r"hemorrhoid\w*",
        "constipation", "dysphagia", "rectal"],
    "musculoskeletal": [
        r"fracture\w*", "arthritis", r"osteo\w*", "disc herniation",
        "herniated disc", "degenerative disc", "spinal stenosis", "radiculopathy",
        r"tendin\w*", "rotator cuff", "meniscus", "meniscal", r"ligament\w*",
        "scoliosis", "carpal tunnel", "bursitis", r"spondyl\w*",
        "degenerative joint", "plantar fasciitis", "bunion", "hammertoe"],
    "neurological": [
        "stroke", "cva", "cerebrovascular", r"seizure\w*", r"epilep\w*",
        r"migraine\w*", r"headache\w*", r"parkinson\w*", "dementia",
        r"alzheimer\w*", r"neuropath\w*", "multiple sclerosis", "neuralgia",
        "cerebral", "transient ischemic", "intracranial", "hydrocephalus", "encephalopathy", "tia",
        "myasthenia", "guillain", "subdural", "subarachnoid"],
    "genitourinary_renal": [
        "urinary", "uti", "renal", "kidney", r"nephr\w*", r"prostat\w*", "bph",
        "bladder", r"ureter\w*", "hematuria", r"calcul\w*", "incontinence",
        "cystitis", "hydronephrosis", r"urethr\w*", "testicular", "erectile"],
    "ent": [
        "sinusitis", "otitis", r"tonsil\w*", r"adenoid\w*", "hearing loss",
        "septal deviation", "deviated septum", "rhinitis", "epistaxis",
        r"laryng\w*", r"pharyng\w*", r"turbinate\w*", "cholesteatoma", "nasal"],
    "eye": [
        r"cataract\w*", "glaucoma", r"retin\w*", "macular", r"conjunctiv\w*",
        "strabismus", "keratitis", r"blephar\w*", "vitreous", "ptosis",
        "amblyopia"],
    "skin": [
        "dermatitis", "psoriasis", "eczema", "acne", "keratosis", "rash",
        "urticaria", "alopecia", "pruritus", "skin lesion", "nevus"],
    "endocrine_metabolic": [
        "diabetes", "diabetic", "thyroid", r"hypothyroid\w*", r"hyperthyroid\w*",
        "obesity", "obese", "hyperlipidemia", "hypercholesterolemia", "adrenal",
        "pituitary", "cushing", r"hypoglyc\w*", r"hyperglyc\w*", "metabolic",
        "gout"],
    "heme_onc": [
        "cancer", "carcinoma", "lymphoma", "leukemia", r"malignan\w*", "tumor",
        "neoplasm", r"metasta\w*", "anemia", "thrombocytopenia", "myeloma",
        "sarcoma", "melanoma", "adenocarcinoma"],
    "obgyn": [
        r"pregnan\w*", r"gestation\w*", "preeclampsia", "labor", "postpartum",
        "cesarean", "c-section", "menorrhagia", r"fibroid\w*", "leiomyoma",
        r"endometri\w*", "ovarian", "uterine", r"vagin\w*", "amenorrhea",
        "dysmenorrhea", "hysterectomy", r"contracepti\w*", "prolapse",
        "cervical dysplasia", r"menopaus\w*"],
    "infectious": [
        r"infect\w*", "sepsis", r"abscess\w*", "cellulitis", "hiv", "hepatitis",
        "tuberculosis", "influenza", "meningitis", "osteomyelitis", "mrsa",
        "viral", "bacterial", r"candid\w*", "herpes"],
    "psychiatric": [
        r"depress\w*", "anxiety", "bipolar", r"schizophren\w*", "psychosis",
        "psychotic", "adhd", "ptsd", "panic", "substance abuse", "alcohol abuse",
        "alcohol dependence", r"suicid\w*", "mania", "adjustment disorder"],
    "injury_trauma": [
        r"laceration\w*", r"contusion\w*", r"burn\w*", r"wound\w*", r"sprain\w*",
        r"strain\w*", r"trauma\w*", r"injur\w*", r"dislocation\w*", r"abrasion\w*"],
}

GROUPS = list(LEXICON)
_COMPILED = {
    g: re.compile(r"\b(?:" + "|".join(terms) + r")\b", re.IGNORECASE)
    for g, terms in LEXICON.items()
}


def scores(text: str) -> dict:
    text = text or ""
    return {g: len(rx.findall(text)) for g, rx in _COMPILED.items()}


def map_dx(text: str) -> str:
    """Group with the most term hits. 'UNMAPPED' if none, 'AMBIGUOUS' on a tie."""
    s = scores(text)
    best = max(s.values())
    if best == 0:
        return "UNMAPPED"
    winners = [g for g, v in s.items() if v == best]
    return winners[0] if len(winners) == 1 else "AMBIGUOUS"


def group_hit(text: str, group: str) -> bool:
    return bool(_COMPILED[group].search(text or ""))


def lexicon_sha256() -> str:
    return hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
