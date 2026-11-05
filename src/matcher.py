"""Out-of-sample presentation pattern matcher for SIH26047.

CORE DELIVERABLE:
Given a patient presentation (chief complaint, HPI, ROS), projects into the
learned clinical presentation space, computes cosine similarities to pattern centroids,
and returns top 3 matched patterns, similarity scores, margins, explanatory terms,
and nearest exemplars.

Privacy & Safety:
- No request text is ever persisted or logged to disk.
- If maximum similarity is below Project Heuristic H6 cutoff, returns 'no_confident_match'.
- Output explicitly defines scores as cosine similarities in learned feature space, NOT probabilities.
- Every response carries an exploratory research disclaimer.
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.preprocessing import normalize

MAX_FIELD_CHARS = 5000
MIN_INPUT_WORDS = 3
DISCLAIMER = "Exploratory decision-support research prototype. Pattern match reflects geometric similarity in public transcription space, NOT a clinical diagnosis or treatment recommendation."


class PatternMatcher:
    def __init__(self, models_dir: Path | str = "models"):
        self.models_dir = Path(models_dir)
        if not self.models_dir.exists():
            raise FileNotFoundError(f"Models directory '{self.models_dir}' not found.")

        # Load artifacts
        vec_path = self.models_dir / "vectorizer.joblib"
        red_path = self.models_dir / "reducer.joblib"
        cent_path = self.models_dir / "centroids.npy"
        prof_path = self.models_dir / "pattern_profiles.json"
        cal_path = self.models_dir / "calibration.json"
        man_path = self.models_dir / "manifest.json"

        for p in (vec_path, cent_path, prof_path, cal_path, man_path):
            if not p.exists():
                raise FileNotFoundError(f"Required model artifact missing: {p}")

        self.vectorizer = joblib.load(vec_path)
        self.reducer = joblib.load(red_path) if red_path.exists() else None
        self.centroids = np.load(cent_path)  # Shape: (k, dim)
        self.k = len(self.centroids)

        with open(prof_path, "r", encoding="utf-8") as f:
            self.pattern_profiles = json.load(f)

        with open(cal_path, "r", encoding="utf-8") as f:
            self.calibration = json.load(f)
            self.h6_cutoff = float(self.calibration["h6_cutoff"])

        with open(man_path, "r", encoding="utf-8") as f:
            self.manifest = json.load(f)

    def match(
        self,
        chief_complaint: str = "",
        hpi: str = "",
        ros: str = "",
    ) -> dict[str, Any]:
        """Match input presentation against learned pattern centroids.

        Does NOT log or persist input text.
        """
        # 1. Validation & Truncation
        cc_clean = str(chief_complaint or "").strip()[:MAX_FIELD_CHARS]
        hpi_clean = str(hpi or "").strip()[:MAX_FIELD_CHARS]
        ros_clean = str(ros or "").strip()[:MAX_FIELD_CHARS]

        parts = [p for p in (cc_clean, hpi_clean, ros_clean) if p]
        if not parts:
            raise ValueError("At least one presentation field (Chief Complaint, HPI, or ROS) must be provided.")

        presentation_text = " ".join(parts)
        words = presentation_text.split()
        if len(words) < MIN_INPUT_WORDS:
            raise ValueError(f"Input is too brief ({len(words)} words). Minimum {MIN_INPUT_WORDS} words required.")

        # 2. Transform into learned representation space
        X_raw = self.vectorizer.transform([presentation_text])
        if self.reducer is not None:
            X = normalize(self.reducer.transform(X_raw))
        else:
            X = normalize(X_raw)

        X_vec = X.toarray() if hasattr(X, "toarray") else X  # Shape: (1, dim)

        # 3. Compute cosine similarities to centroids
        sims = (X_vec @ self.centroids.T).ravel()  # Shape: (k,)
        sorted_indices = np.argsort(sims)[::-1]

        best_sim = float(sims[sorted_indices[0]])
        runner_up_sim = float(sims[sorted_indices[1]]) if self.k > 1 else best_sim
        margin = round(best_sim - runner_up_sim, 4)

        # Check H6 cutoff
        is_confident = bool(best_sim >= self.h6_cutoff)
        status = "confident_match" if is_confident else "no_confident_match"

        # 4. Extract top 3 patterns and explanatory terms
        norm_input_text = re.sub(r"\W+", " ", presentation_text.lower()).strip()
        input_tokens = set(norm_input_text.split())

        top_matches = []
        for rank in range(min(3, self.k)):
            c_idx = int(sorted_indices[rank])
            c_sim = float(sims[c_idx])
            prof = self.pattern_profiles.get(str(c_idx), {})
            top_terms = prof.get("top_terms", [])

            # Matched explanatory terms
            matched = [t for t in top_terms if any(w in t.lower() for w in input_tokens)]
            # Unentered terms commonly in this pattern (worded strictly as corpus frequency)
            unentered = [t for t in top_terms if t not in matched][:4]

            top_matches.append({
                "rank": rank + 1,
                "pattern_id": c_idx,
                "display_name": prof.get("display_name", f"Pattern {c_idx + 1}"),
                "cosine_similarity": round(c_sim, 4),
                "metric_definition": "Cosine similarity to pattern centroid in 30-dim SVD presentation space (-1.0 to 1.0; NOT a probability).",
                "matched_terms": matched,
                "corpus_frequent_unentered_terms": unentered,
                "corpus_frequency_note": "Terms frequently documented in notes matching this pattern across the training corpus (observational reference only, not clinical advice).",
                "exemplar_note_ids": prof.get("exemplar_row_ids", []),
                "cluster_train_size": prof.get("train_size", 0),
                "cluster_train_fraction": prof.get("train_fraction", 0.0),
            })

        return {
            "status": status,
            "is_confident_match": is_confident,
            "best_cosine_similarity": round(best_sim, 4),
            "h6_calibration_cutoff": self.h6_cutoff,
            "similarity_margin": margin,
            "status_explanation": (
                "Presentation matched with confidence above calibration threshold."
                if is_confident else
                f"No confident match: best similarity ({best_sim:.4f}) is below the 5th percentile calibration cutoff ({self.h6_cutoff:.4f})."
            ),
            "top_patterns": top_matches,
            "disclaimer": DISCLAIMER,
            "model_metadata": {
                "winning_run_id": self.manifest.get("winning_run_id"),
                "n_clusters": self.k,
                "preregistration_hash": self.manifest.get("preregistration_hash"),
            },
        }

