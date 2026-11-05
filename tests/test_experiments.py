"""Tests for experiment runner, label-free selection, and artifacts (Phase 5 / Gate 5)."""
from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.preprocessing import normalize

ROOT = Path(__file__).resolve().parents[1]


def test_grid_file_exists_and_label_free():
    grid_path = ROOT / "reports" / "results" / "grid.csv"
    assert grid_path.exists(), "grid.csv must exist"
    df = pd.read_csv(grid_path)
    assert len(df) > 0, "grid.csv must contain experiment runs"
    # Label-free verification: no label or diagnosis columns in grid.csv
    forbidden = ["dx", "diagnos", "specialty", "purity", "ari_label"]
    for col in df.columns:
        for f in forbidden:
            assert f not in col.lower(), f"Forbidden label metric in grid: {col}"


def test_model_artifacts_and_manifest():
    models_dir = ROOT / "models"
    assert (models_dir / "vectorizer.joblib").exists()
    assert (models_dir / "reducer.joblib").exists()
    assert (models_dir / "model.joblib").exists()
    assert (models_dir / "centroids.npy").exists()
    assert (models_dir / "pattern_profiles.json").exists()
    assert (models_dir / "calibration.json").exists()
    assert (models_dir / "manifest.json").exists()

    with open(models_dir / "manifest.json", "r", encoding="utf-8") as f:
        manifest = json.load(f)

    assert "winning_run_id" in manifest
    assert "preregistration_hash" in manifest
    assert manifest["preregistration_hash"] == "7edf83187bc3aeb02bb718ccb5ed97759425a605ea6f95622c03b30e7ab971bf"
    assert manifest["n_clusters"] == 10


def test_reproducible_assignments():
    """Verify that persisted model artifacts generate deterministic predictions."""
    models_dir = ROOT / "models"
    vec = joblib.load(models_dir / "vectorizer.joblib")
    red = joblib.load(models_dir / "reducer.joblib")
    centroids = np.load(models_dir / "centroids.npy")

    sample_texts = [
        "Patient presents with sudden onset chest pain radiating to left arm and diaphoresis.",
        "Severe right lower quadrant abdominal pain with fever and vomiting.",
        "Chronic knee pain and morning stiffness for several years.",
    ]

    # Run 1
    X1 = normalize(red.transform(vec.transform(sample_texts)))
    sims1 = X1 @ centroids.T
    pred1 = np.argmax(sims1, axis=1)

    # Run 2
    X2 = normalize(red.transform(vec.transform(sample_texts)))
    sims2 = X2 @ centroids.T
    pred2 = np.argmax(sims2, axis=1)

    np.testing.assert_array_equal(pred1, pred2)
    np.testing.assert_allclose(sims1, sims2, atol=1e-6)

