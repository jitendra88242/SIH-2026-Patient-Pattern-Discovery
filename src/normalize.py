"""Lightweight everyday-English -> clinical-vocabulary normalization.

Purpose: the fitted TF-IDF vocabulary comes from dictated medical notes, so plain
phrases such as "my chest hurts" share few tokens with it. This module recognises a
small, explicit set of common symptom phrases and appends the matching clinical
term(s) to the text that is fed to the EXISTING fitted vectorizer/SVD.

Rules:
- Deterministic, rule-based. No LLM, no network, nothing stored.
- Whole-word regexes only (never substring matching).
- The original narrative is never modified by `normalize`; the model text is a
  separate string (original with negated symptom phrases removed + added terms).
- Negated symptoms ("no fever", "denies cough") are NOT added as present, and the
  negated phrase is dropped from the model text so it cannot count as present.
- Recognised concepts are suggestions derived from wording, not clinical facts.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field

# Clause/negation-scope terminators.
_SCOPE_END = re.compile(
    r"[.;!?\n,]|\bbut\b|\bhowever\b|\balthough\b|\band (?:i|my|it|there|then)\b", re.I
)
_NEG_CUE = re.compile(
    r"\b(?:no|not|never|without|denies|denied|deny|negative for|free of|nor|none|"
    r"(?:do|does|did|have|has|had|am|is|are|was|were)(?:n't| not)(?: have| had| got)?|"
    r"don't|haven't|hasn't|didn't|doesn't|isn't|aren't|wasn't)\b",
    re.I,
)

# (concept label, regex, clinical terms appended when present, requires_context regex or None)
_RAW_RULES: list[tuple[str, str, str, str | None]] = [
    ("chest pain",
     r"chest\s+(?:hurts?|is\s+hurting|aches?|aching|pains?|pain)|pain\s+\w+\s+from\s+(?:my\s+|the\s+)?chest|pain\s+in\s+(?:my\s+|the\s+)?chest|chest\s+is\s+sore",
     "chest pain", None),
    ("chest tightness",
     r"(?:tight|heavy)\s+chest|chest\s+(?:feels?\s+)?(?:tight|heavy)|chest\s+(?:pressure|tightness)|pressure\s+(?:in|on)\s+(?:my\s+|the\s+)?chest",
     "chest tightness chest pressure", None),
    ("shortness of breath",
     r"out\s+of\s+breath|short\s+of\s+breath|shortness\s+of\s+breath|breathless(?:ness)?|winded|"
     r"(?:can'?t|cannot|unable\s+to)\s+(?:breathe|catch\s+(?:my\s+)?breath)|"
     r"(?:hard|difficult|trouble|difficulty|struggle|struggling)\s+(?:to\s+|with\s+)?breath(?:e|ing)",
     "shortness of breath dyspnea", None),
    ("abdominal pain",
     r"(?:stomach|belly|tummy|abdominal|abdomen)\s*(?:ache|aches|pain|pains|hurts?|cramps?|cramping)|"
     r"(?:stomach|belly|tummy)\s+(?:\w+\s+){0,2}(?:hurts?|hurting|aching|cramping)|"
     r"pain\s+in\s+(?:my\s+|the\s+)?(?:stomach|belly|tummy|abdomen)|(?:stomach|belly|tummy)\s+is\s+hurting",
     "abdominal pain", None),
    ("nausea",
     r"nauseous|nauseated|queasy|sick\s+to\s+(?:my\s+)?stomach|nausea",
     "nausea", None),
    # "feeling sick" is ambiguous; only count it as nausea with GI context.
    ("nausea",
     r"(?:feel(?:ing)?|felt)\s+sick",
     "nausea", r"\b(?:stomach|belly|tummy|vomit\w*|throw\w*\s+up|threw\s+up|eat\w*|meals?|food|abdominal)\b"),
    ("vomiting",
     r"throwing\s+up|threw\s+up|throw\s+up|vomit(?:ing|ed|s)?|puking",
     "vomiting", None),
    ("fever",
     r"fever(?:ish)?|high\s+temperature|raised\s+temperature|running\s+a\s+temperature|temperature\s+(?:is\s+)?high",
     "fever", None),
    ("chills", r"chills|shivering|shivers", "chills", None),
    ("cough",
     r"cough(?:s|ing|ed)?|hacking",
     "cough", None),
    ("sputum",
     r"(?:bring(?:ing)?|coughing)\s+up\s+(?:phlegm|mucus|green|yellow)|phlegm|mucus",
     "sputum productive cough", None),
    ("sore throat",
     r"sore\s+throat|throat\s+(?:hurts?|is\s+sore|aches?|pain|is\s+painful)|painful\s+throat",
     "sore throat", None),
    ("palpitations",
     r"heart\s+(?:is\s+)?(?:beating|racing|pounding|fluttering|skipping)(?:\s+(?:fast|quickly|hard))?|"
     r"racing\s+heart|heart\s+skips|fast\s+heartbeat|pounding\s+heart",
     "palpitations", None),
    ("headache",
     r"headaches?|head\s+(?:hurts?|aches?|is\s+pounding)|splitting\s+head",
     "headache", None),
    ("dizziness",
     r"dizz(?:y|iness)|light-?\s?headed|room\s+(?:is\s+)?spinning|feel\s+faint|feeling\s+faint",
     "dizziness lightheadedness", None),
    ("diarrhea",
     r"diarrh?o?ea|loose\s+(?:stools?|motions?)|runny\s+stools?",
     "diarrhea", None),
    ("constipation",
     r"constipated|constipation|(?:can'?t|cannot|unable\s+to)\s+(?:poo|poop|pass\s+stool)",
     "constipation", None),
    ("fatigue",
     r"fatigue|exhausted|tired\s+all\s+the\s+time|always\s+tired|no\s+energy|worn\s+out|very\s+tired",
     "fatigue", None),
    ("leg swelling",
     r"(?:legs?|ankles?|feet)\s+(?:are\s+|is\s+)?swoll?en|swelling\s+in\s+(?:my\s+|both\s+)?(?:legs?|ankles?|feet)",
     "swelling edema lower extremity", None),
    ("back pain",
     r"back\s+(?:hurts?|aches?|pain)|pain\s+in\s+(?:my\s+)?(?:lower\s+)?back",
     "back pain", None),
    ("knee pain", r"knees?\s+(?:hurts?|aches?|pain)", "knee pain", None),
    ("rash", r"rash|red\s+spots|itchy\s+skin", "rash", None),
    ("nasal congestion",
     r"(?:blocked|stuffy|stuffed\s+up)\s+nose|runny\s+nose|nose\s+is\s+(?:blocked|running)",
     "nasal congestion", None),
    ("painful urination",
     r"(?:burning|pain|stinging)\s+(?:when|while)\s+(?:i\s+)?(?:pee|peeing|urinate|urinating)|painful\s+urination",
     "dysuria burning urination", None),
    ("wheezing", r"wheez(?:e|es|ing|y)", "wheezing", None),
    ("weight loss", r"(?:lost|losing)\s+(?:a\s+lot\s+of\s+)?weight", "weight loss", None),
    ("heartburn", r"heartburn|acid\s+reflux|burning\s+in\s+(?:my\s+)?chest", "heartburn", None),
    # Clinical terms typed directly: recognised (negation-aware) and passed through unchanged.
    ("dyspnea", r"dyspnea|dyspnoea|orthopnea", "dyspnea", None),
    ("clinical term", r"edema|hematuria|syncope|diaphoresis|emesis|tachycardia|pruritus|myalgia|arthralgia|dysphagia|hemoptysis|palpitations", "", None),
    ("insomnia", r"(?:can'?t|cannot)\s+sleep|trouble\s+sleeping|not\s+sleeping", "insomnia", None),
]

# Pain on deep breath -> pleuritic pattern, only with a chest reference in the text.
_PLEURITIC = re.compile(
    r"pain\s+(?:when|while|on)\s+(?:i\s+)?(?:breath(?:e|ing)(?:\s+(?:in|deeply|deep))?|(?:take|taking)\s+a\s+deep\s+breath|(?:a\s+)?deep\s+breath)|"
    r"hurts\s+(?:when|to)\s+(?:i\s+)?(?:breath(?:e|ing)|take\s+a\s+deep\s+breath)",
    re.I,
)
_CHEST_REF = re.compile(r"\bchest\b|\bribs?\b", re.I)
_RADIATION = re.compile(
    r"\b(?:spreads?|spreading|moves?|moving|goes|going|radiates?|radiating|travels?|shoots?)\s+"
    r"(?:down\s+|up\s+|out\s+)?(?:(?:from\s+[\w\s]{1,20}?\s+)?)to\s+(?:my\s+|the\s+)?(left\s+|right\s+)?"
    r"(arm|jaw|shoulder|neck|back|leg|groin)\b",
    re.I,
)
_EXERTION = re.compile(
    r"\b(?:when|while|after|on)\s+(?:i\s+)?(?:walk\w*|climb\w*|run\w*|exercis\w*|exert\w*|lift\w*)|"
    r"\b(?:climbing|walking|running)\s+(?:the\s+)?(?:stairs?|uphill|hill)|\bon\s+exertion\b",
    re.I,
)
_RULES = [(c, re.compile(r"\b(?:" + rx + r")\b", re.I), terms, re.compile(ctx, re.I) if ctx else None)
          for c, rx, terms, ctx in _RAW_RULES]


@dataclass
class Concept:
    concept: str
    matched_phrase: str
    negated: bool = False

    def as_dict(self) -> dict:
        return {"concept": self.concept, "matched_phrase": self.matched_phrase, "negated": self.negated}


@dataclass
class Normalized:
    original: str
    model_text: str
    concepts: list[Concept] = field(default_factory=list)

    @property
    def applied(self) -> bool:
        return any(not c.negated for c in self.concepts)


def _is_negated(text: str, start: int) -> bool:
    """True if a negation cue precedes `start` within the same clause scope."""
    window_start = 0
    for m in _SCOPE_END.finditer(text, 0, start):
        window_start = m.end()
    return bool(_NEG_CUE.search(text[window_start:start]))


def normalize(text: str) -> Normalized:
    original = text or ""
    lowered = original  # regexes are case-insensitive; offsets stay aligned with original
    concepts: list[Concept] = []
    added: list[str] = []
    negated_spans: list[tuple[int, int]] = []
    seen_pos: set[str] = set()

    def add_terms(terms: str) -> None:
        for t in terms.split():
            if t not in added:
                added.append(t)

    for concept, rx, terms, ctx in _RULES:
        for m in rx.finditer(lowered):
            if ctx is not None and not ctx.search(lowered):
                continue
            neg = _is_negated(lowered, m.start())
            concepts.append(Concept(concept, m.group(0), neg))
            if neg:
                negated_spans.append((m.start(), m.end()))
            else:
                seen_pos.add(concept)
                add_terms(terms)

    # Pleuritic pattern: only with a chest reference, and not negated.
    for m in _PLEURITIC.finditer(lowered):
        if _CHEST_REF.search(lowered) and not _is_negated(lowered, m.start()):
            concepts.append(Concept("pain on deep breathing (pleuritic-type)", m.group(0)))
            add_terms("pleuritic chest pain")
            seen_pos.add("pleuritic")

    # Radiation of pain, e.g. "moves from my chest to my left arm".
    for m in _RADIATION.finditer(lowered):
        if not _is_negated(lowered, m.start()):
            side = (m.group(1) or "").strip().lower()
            part = m.group(2).lower()
            concepts.append(Concept(f"pain spreading to {(side + ' ' + part).strip()}", m.group(0)))
            add_terms(" ".join(x for x in ("radiating", side, part) if x))

    # Exertion context, only alongside a recognised positive symptom.
    if seen_pos:
        for m in _EXERTION.finditer(lowered):
            if not _is_negated(lowered, m.start()):
                concepts.append(Concept("symptom with exertion", m.group(0)))
                add_terms("exertion")
                break

    # Model text: original minus negated symptom phrases, plus clinical terms.
    kept, pos = [], 0
    for s, e in sorted(set(negated_spans)):
        if s >= pos:
            kept.append(original[pos:s])
            kept.append(" ")
            pos = e
    kept.append(original[pos:])
    model_text = "".join(kept)
    if added:
        model_text = model_text.rstrip() + " " + " ".join(added)

    # Stable, de-duplicated concept list for display.
    uniq, seen = [], set()
    for c in concepts:
        key = (c.concept, c.negated)
        if key not in seen:
            seen.add(key)
            uniq.append(c)
    return Normalized(original=original, model_text=model_text, concepts=uniq)
