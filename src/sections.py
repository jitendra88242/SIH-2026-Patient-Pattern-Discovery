"""MTSamples section parsing.

Single source of truth for how a transcription is split into sections and
which sections count as "history" (allowed as clustering input) versus
everything else (diagnosis, exam, plan, procedure ...).

Nothing in this module uses or knows about labels.
"""
from __future__ import annotations

import re

# Headers written in ordinary mixed case. Multi-word phrases are matched
# case-insensitively; single generic words only when Capitalised, to avoid
# splitting prose such as "treatment plan: ...".
KNOWN_CI = [
    r"chief complaints?",
    r"history of (?:the )?present illness",
    r"past medical history",
    r"past surgical history",
    r"family history",
    r"social history",
    r"review of systems",
    r"reason for (?:visit|consultation|admission|referral)",
    r"allergies",
    r"(?:current |home )?medications",
    r"physical examination",
    r"final diagnos[ie]s",
    r"principal diagnosis",
    r"preoperative diagnosis",
    r"postoperative diagnosis",
]
CAP_ONLY = ["Subjective", "Objective", "Assessment", "Impression", "Plan",
            "Diagnosis", "Diagnoses", "History"]

HEADER_RE = re.compile(
    r"(?<![A-Za-z0-9])(?:"
    r"(?P<up>[A-Z][A-Z0-9 /&'\-\(\)]{2,60})"
    r"|(?P<ci>(?i:" + "|".join(KNOWN_CI) + r"))"
    r"|(?P<cap>" + "|".join(CAP_ONLY) + r")"
    r")\s*:"
)

# Order matters: first matching rule wins.
_RULE_SRC = [
    ("DX", r"DIAGNOS|IMPRESSION|ASSESSMENT"),
    ("CC", r"CHIEF COMPLAINT|^CC$|REASON FOR (?:VISIT|CONSULT|ADMISSION|REFERRAL|EVALUATION)"
           r"|PRESENTING COMPLAINT|^COMPLAINTS?$|CHIEF CONCERN"),
    ("HPI", r"PRESENT ILLNESS|^HPI$|^HISTORY$|^SUBJECTIVE$|INTERVAL HISTORY"),
    ("ROS", r"REVIEW OF SYSTEMS|^ROS$"),
    ("FAM_SOC", r"FAMILY|SOCIAL|PERSONAL HISTORY|HABITS"),
    ("ALLERGY", r"ALLERG"),
    ("MEDS", r"MEDICATION"),
    ("PAST_HX", r"\bPAST\b|\bPRIOR\b|MEDICAL HISTORY|SURGICAL HISTORY|^PMH$|^PSH$"),
    ("PLAN", r"\bPLAN\b|RECOMMENDATION|DISPOSITION|FOLLOW[- ]?UP|INSTRUCTIONS"),
    ("PROCEDURE", r"PROCEDURE|OPERATI|ANESTHESIA|INCISION|TECHNIQUE|COMPLICATION"
                  r"|BLOOD LOSS|SPECIMEN|FINDINGS|DESCRIPTION|INDICATION"),
    ("EXAM", r"EXAM|OBJECTIVE|VITAL|HEENT|\bNECK\b|\bLUNGS?\b|\bHEART\b|\bABDOMEN\b"
             r"|EXTREMITIES|NEUROLOGIC|LABORATORY|\bLABS?\b|\bDATA\b|IMAGING|X-?RAY"
             r"|\bEKG\b|\bECG\b|GENERAL APPEARANCE|\bSKIN\b"),
]
RULES = [(name, re.compile(pat)) for name, pat in _RULE_SRC]

# Sections allowed to feed clustering features.
# Primary features: CC + HPI + ROS (presentation_text).
PRESENTATION_SECTIONS = ("CC", "HPI", "ROS")
# Extended history: PMH, meds, allergies, family/social history (for ablation A4 only).
EXTENDED_SECTIONS = ("PAST_HX", "MEDS", "ALLERGY", "FAM_SOC")
HISTORY_SECTIONS = PRESENTATION_SECTIONS + EXTENDED_SECTIONS

DX_PRIORITY = {"FINAL": 0, "DIAGNOSIS": 1, "PREOP": 2, "IMPRESSION": 3, "ASSESSMENT": 4}


def dx_tier(kind: str) -> str:
    """Return diagnosis tier.

    Tier A: definitive post-evaluation diagnoses (FINAL, DIAGNOSIS).
    Tier B: preoperative working diagnoses (PREOP).
    Tier C: initial impressions or clinical assessments (IMPRESSION, ASSESSMENT).
    Differential diagnoses are excluded.
    """
    if kind in ("FINAL", "DIAGNOSIS"):
        return "Tier A"
    elif kind == "PREOP":
        return "Tier B"
    elif kind in ("IMPRESSION", "ASSESSMENT"):
        return "Tier C"
    return "UNKNOWN"


def normalize_header(raw: str) -> str:
    return re.sub(r"\s+", " ", raw.upper()).strip(" -/&")


def canonical(raw_header: str) -> str:
    for name, rx in RULES:
        if rx.search(raw_header):
            return name
    return "OTHER"


def dx_kind(raw_header: str) -> str:
    if "DIFFERENTIAL" in raw_header:
        return "DIFFERENTIAL"
    if re.search(r"FINAL|PRINCIPAL|DISCHARGE|POST-?\s?OP", raw_header):
        return "FINAL"
    if re.search(r"PRE-?\s?OP", raw_header):
        return "PREOP"
    if "DIAGNOS" in raw_header:
        return "DIAGNOSIS"
    if "IMPRESSION" in raw_header:
        return "IMPRESSION"
    return "ASSESSMENT"


def _clean(s: str) -> str:
    s = re.sub(r"[\r\n\t]+", " ", s)
    s = re.sub(r"\s{2,}", " ", s)
    return s.strip(" ,;:-")


def parse_sections(text: str):
    """Return list of (raw_header, canonical, body). Text before the first
    header is returned as ("", "PREAMBLE", body)."""
    text = text or ""
    matches = list(HEADER_RE.finditer(text))
    out = []
    pre = _clean(text[: matches[0].start()] if matches else text)
    if pre:
        out.append(("", "PREAMBLE", pre))
    for i, m in enumerate(matches):
        raw = normalize_header(m.group(m.lastgroup))
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        out.append((raw, canonical(raw), _clean(text[m.end():end])))
    return out


def extract(text: str) -> dict:
    """Split one transcription into presentation fields, extended history fields, and diagnosis fields.

    presentation_text only ever contains PRESENTATION_SECTIONS bodies (CC, HPI, ROS).
    extended_text contains presentation_text plus EXTENDED_SECTIONS bodies (PMH, meds, allergies, fam/soc).
    Diagnosis-type sections are returned separately and never mixed into presentation or extended text.
    """
    secs = parse_sections(text)
    pres_parts, pres_names = [], []
    ext_parts, ext_names = [], []
    hist_parts, hist_names = [], []
    cc, cc_header = "", ""
    dx_cands = []
    other_headers = []
    for order, (raw, canon, body) in enumerate(secs):
        if canon in HISTORY_SECTIONS and body:
            hist_parts.append(body)
            hist_names.append(canon)
            if canon in PRESENTATION_SECTIONS:
                pres_parts.append(body)
                pres_names.append(canon)
            elif canon in EXTENDED_SECTIONS:
                ext_parts.append(body)
                ext_names.append(canon)
            if canon == "CC" and not cc:
                cc, cc_header = body, raw
        elif canon == "DX" and body:
            kind = dx_kind(raw)
            if kind in DX_PRIORITY:
                dx_cands.append((DX_PRIORITY[kind], order, raw, kind, body))
        elif canon == "OTHER" and raw:
            other_headers.append(raw)
    dx_text = dx_source = dx_k = ""
    if dx_cands:
        _, _, dx_source, dx_k, dx_text = min(dx_cands, key=lambda c: (c[0], c[1]))
    headers = [raw for raw, _, _ in secs if raw]
    presentation_text = " ".join(pres_parts)
    extended_text = " ".join(hist_parts)
    return {
        "n_headers": len(headers),
        "headers": "|".join(headers),
        "other_headers": "|".join(other_headers),
        "chief_complaint": cc,
        "cc_header": cc_header,
        "presentation_text": presentation_text,
        "presentation_sections": "|".join(pres_names),
        "extended_text": extended_text,
        "extended_sections": "|".join(hist_names),
        "history_text": extended_text,  # alias for backwards compatibility
        "history_sections": "|".join(hist_names),  # alias for backwards compatibility
        "dx_text": dx_text,
        "dx_source": dx_source,
        "dx_kind": dx_k,
        "dx_tier": dx_tier(dx_k) if dx_k else "",
    }
