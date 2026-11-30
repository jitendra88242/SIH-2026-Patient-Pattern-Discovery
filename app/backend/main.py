"""FastAPI backend service for SIH26047 Patient Presentation Pattern Discovery.

Endpoints:
- GET  /api/health
- GET  /api/overview
- GET  /api/patterns
- GET  /api/patterns/{id}
- GET  /api/evaluation
- GET  /api/audit-summary
- POST /api/match

Non-Negotiable Rules:
- No request-body logging or persistence of patient text.
- Returns explicit 503 error when artifacts are absent.
- Every match response includes a non-diagnostic research disclaimer.
"""
from __future__ import annotations

import json
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Ensure project root is importable
ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

# Ensure local .venv site-packages is in sys.path if running under external Python
venv_site = ROOT / ".venv" / "Lib" / "site-packages"
if venv_site.exists() and str(venv_site) not in sys.path:
    sys.path.insert(0, str(venv_site))

try:
    from src.matcher import PatternMatcher, DISCLAIMER
except ImportError as e:
    PatternMatcher = None
    artifact_error_message = f"Failed to import PatternMatcher: {e}. Check Python environment dependencies."
    DISCLAIMER = "Exploratory decision-support prototype. Exploratory pattern match, not a diagnosis."
    print(f"Warning: {artifact_error_message}")

MODELS_DIR = ROOT / "models"
REPORTS_DIR = ROOT / "reports" / "results"
AUDIT_MD_PATH = ROOT / "DATASET_AUDIT.md"

matcher_instance: Any = None
artifact_error_message: str | None = None


def get_matcher() -> PatternMatcher | None:
    """Retrieve or lazily initialize the singleton PatternMatcher instance."""
    global matcher_instance, artifact_error_message
    if matcher_instance is None:
        if PatternMatcher is None:
            if not artifact_error_message:
                artifact_error_message = (
                    "PatternMatcher module could not be imported. "
                    "Ensure virtual environment dependencies are installed."
                )
            return None
        try:
            if (MODELS_DIR / "manifest.json").exists():
                matcher_instance = PatternMatcher(MODELS_DIR)
                artifact_error_message = None
            else:
                matcher_instance = None
                artifact_error_message = (
                    "Trained model artifacts missing in models/. Run: "
                    "python -m src.run_experiments --config configs/experiments.json"
                )
        except Exception as e:
            matcher_instance = None
            artifact_error_message = (
                f"Model artifacts could not be loaded ({type(e).__name__}: {e}). "
                "Check the server logs."
            )
            print(f"Artifact load error: {type(e).__name__}: {e}")
    return matcher_instance


@asynccontextmanager
async def lifespan(app: FastAPI):
    matcher = get_matcher()
    if matcher is not None:
        print(f"Loaded trained models from {MODELS_DIR}")
    elif artifact_error_message:
        print(f"Warning: {artifact_error_message}")
    yield


app = FastAPI(
    title="SIH26047 Patient Presentation Pattern Discovery API",
    description=(
        "Exploratory case-taking decision support system for discovering recurring "
        "presentation patterns in patient histories (Ministry of Ayush / SIH26047). "
        "Interim demo path: Use /docs for interactive case testing."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# CORS setup
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -----------------------------------------------------------------------------
# Request & Response Schemas
# -----------------------------------------------------------------------------
class MatchRequest(BaseModel):
    chief_complaint: str = Field(
        default="",
        max_length=5000,
        description="Patient's primary presenting reason for consultation or visit.",
    )
    hpi: str = Field(
        default="",
        max_length=5000,
        description="Chronological history of present illness and associated symptoms.",
    )
    ros: str = Field(
        default="",
        max_length=5000,
        description="Review of Systems (pertinent positive and negative symptom findings).",
    )


# -----------------------------------------------------------------------------
# API Endpoints
# -----------------------------------------------------------------------------
@app.get("/api/health", tags=["System"])
def get_health():
    """System health check and artifact verification status."""
    matcher = get_matcher()
    artifacts_ready = matcher is not None
    return {
        "status": "healthy" if artifacts_ready else "degraded",
        "artifacts_loaded": artifacts_ready,
        "error": artifact_error_message,
        "disclaimer": DISCLAIMER,
    }


@app.get("/api/overview", tags=["Analytics"])
def get_overview():
    """Headline counts, winning model configuration, and baseline comparison."""
    metrics_path = REPORTS_DIR / "metrics.json"
    manifest_path = MODELS_DIR / "manifest.json"

    if not metrics_path.exists() or not manifest_path.exists():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Evaluation artifacts not yet generated. Run python -m src.evaluate first.",
        )

    with open(metrics_path, "r", encoding="utf-8") as f:
        metrics_data = json.load(f)
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest_data = json.load(f)

    base = metrics_data["baseline_comparison"]["rule_baseline_k13"]
    model = metrics_data["baseline_comparison"]["best_clustering_model_k10"]

    return {
        "project": "SIH26047 Presentation Pattern Discovery",
        "label_status": "PROVISIONAL (Human review pending per Project Heuristic H3)",
        "run_mode": manifest_data.get("run_mode", "development"),
        "winning_model": manifest_data.get("winning_run_id"),
        "n_patterns": manifest_data.get("n_clusters", 10),
        "headline_metrics": {
            "baseline_specialty_ari": base["specialty_ari"],
            "baseline_specialty_purity": base["specialty_purity"],
            "model_specialty_ari": model["specialty_ari"],
            "model_specialty_purity": model["specialty_purity"],
            "model_dx_ari": model["dx_ari"],
            "model_dx_purity": model["dx_purity"],
            "h6_no_confident_match_cutoff": manifest_data.get("h6_no_confident_match_cutoff"),
        },
        "disclaimer": DISCLAIMER,
    }


@app.get("/api/patterns", tags=["Patterns"])
def list_patterns():
    """List all discovered patient presentation patterns with top defining terms."""
    profiles_path = MODELS_DIR / "pattern_profiles.json"
    if not profiles_path.exists():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Pattern profiles missing. Run python -m src.run_experiments first.",
        )

    with open(profiles_path, "r", encoding="utf-8") as f:
        profiles = json.load(f)

    return {
        "count": len(profiles),
        "patterns": list(profiles.values()),
        "disclaimer": DISCLAIMER,
    }


@app.get("/api/patterns/{pattern_id}", tags=["Patterns"])
def get_pattern_detail(pattern_id: int):
    """Retrieve detailed clinical presentation pattern profile by ID."""
    profiles_path = MODELS_DIR / "pattern_profiles.json"
    if not profiles_path.exists():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Pattern profiles missing. Run python -m src.run_experiments first.",
        )

    with open(profiles_path, "r", encoding="utf-8") as f:
        profiles = json.load(f)

    if str(pattern_id) not in profiles:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Pattern ID {pattern_id} not found (available IDs: {list(profiles.keys())}).",
        )

    return {
        "pattern": profiles[str(pattern_id)],
        "disclaimer": DISCLAIMER,
    }


@app.get("/api/latent-3d", tags=["Analytics"])
def get_latent_3d():
    """3D PCA projection coordinates of genuine 30D SVD representations (points and centroids).

    Backward-compatible research visualization endpoint. Uses exact precomputed PCA coordinates
    derived from genuine SVD latent space and test note assignments. No synthetic points.
    """
    latent_path = REPORTS_DIR / "latent_3d.json"
    if not latent_path.exists():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Latent 3D projection artifact missing in reports/results/latent_3d.json.",
        )
    with open(latent_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    data["disclaimer"] = DISCLAIMER
    return data


@app.get("/api/evaluation", tags=["Analytics"])
def get_evaluation():
    """Full evaluation metrics: baseline comparison, ablations, sensitivities, nulls, and CIs."""
    metrics_path = REPORTS_DIR / "metrics.json"
    if not metrics_path.exists():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Metrics artifact missing. Run python -m src.evaluate first.",
        )

    with open(metrics_path, "r", encoding="utf-8") as f:
        metrics_data = json.load(f)

    return metrics_data


@app.get("/api/audit-summary", tags=["Dataset"])
def get_audit_summary():
    """MTSamples data audit summary, exclusion counts, and data quality metrics."""
    if not AUDIT_MD_PATH.exists():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="DATASET_AUDIT.md missing. Run python src/audit_dataset.py first.",
        )

    text = AUDIT_MD_PATH.read_text(encoding="utf-8")
    return {
        "title": "MTSamples Quality & Extraction Audit",
        "markdown_content": text,
        "disclaimer": DISCLAIMER,
    }


@app.post("/api/match", tags=["Inference"])
def match_case(req: MatchRequest):
    """Match a new patient history against discovered presentation patterns.

    Privacy Notice: Input text is transformed into geometry in memory and is NEVER logged or saved.
    """
    matcher = get_matcher()
    if matcher is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=artifact_error_message or "Model artifacts not loaded. Train models before inference.",
        )

    try:
        result = matcher.match(
            chief_complaint=req.chief_complaint,
            hpi=req.hpi,
            ros=req.ros,
        )
        return result
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(ve),
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Inference failed. Check the server logs.",
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.backend.main:app", host="0.0.0.0", port=8000, reload=False)
