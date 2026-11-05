"""Masking list and utilities for sensitivity analysis.

CRITICAL RULE:
This masking list is completely SEPARATE from the diagnosis lexicon.
It is used ONLY in post-hoc sensitivity analysis (Phase 6) to evaluate whether
presentation patterns persist when explicit disease entity names are masked.
It is NEVER used for model selection, feature engineering, or baseline construction.
"""
from __future__ import annotations

import re

# General clinical entity terms for sensitivity analysis
# (Compiled independently from standard medical terminology, distinct from label lexicon)
SENSITIVITY_MASK_TERMS = [
    # General disease and diagnostic entity terms
    r"\bhypertension\b", r"\bhypertensive\b",
    r"\bdiabetes\b", r"\bdiabetic\b",
    r"\basthma\b", r"\basthmatic\b",
    r"\bpneumonia\b",
    r"\bfracture[s]?\b", r"\bfractured\b",
    r"\barthritis\b", r"\bosteoarthritis\b",
    r"\bcancer[s]?\b", r"\bcarcinoma[s]?\b", r"\btumor[s]?\b", r"\bmalignan\w*\b",
    r"\bcholelithiasis\b", r"\bcholecystitis\b",
    r"\bappendicitis\b",
    r"\bhernia\b", r"\bherniated\b",
    r"\bstenosis\b",
    r"\bseizure[s]?\b", r"\bepilepsy\b",
    r"\bmigraine[s]?\b",
    r"\bcataract[s]?\b", r"\bglaucoma\b",
    r"\bdepression\b", r"\banxiety\b",
    r"\bcellulitis\b", r"\babscess\b",
    r"\bgastroenteritis\b", r"\bcolitis\b",
    r"\bpancreatitis\b",
    r"\bneuropathy\b", r"\bradiculopathy\b",
    r"\binfarction\b", r"\bischemia\b",
    r"\barrhythmia\b", r"\bfibrillation\b",
    r"\bcalculus\b", r"\bcalculi\b",
    r"\bhepatitis\b", r"\bcirrhosis\b",
]

_COMPILED_MASK = [re.compile(p, re.IGNORECASE) for p in SENSITIVITY_MASK_TERMS]


def mask_diagnostic_terms(text: str, mask_token: str = "[DISEASE]") -> str:
    """Replace common explicit diagnostic entity words with mask_token."""
    if not text:
        return ""
    result = text
    for rx in _COMPILED_MASK:
        result = rx.sub(mask_token, result)
    return result

