import os
import pickle
from typing import Dict
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor

FEATURES = [
    "emission_rate_pm25",
    "wind_speed_kmh",
    "wind_direction_deg",
    "temperature_c",
    "humidity_pct",
    "distance_km",
]
TARGET = "aqi_delta_24h"
MODEL_PATH = "drishti/causal_model.pkl"
MODEL_FILE = Path(__file__).resolve().parent / "causal_model.pkl"


def train(df: pd.DataFrame) -> RandomForestRegressor:
    X = df[FEATURES]
    y = df[TARGET]

    model = RandomForestRegressor(n_estimators=200, random_state=42, n_jobs=-1)
    model.fit(X, y)

    MODEL_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(MODEL_FILE, "wb") as f:
        pickle.dump(model, f)

    print(f"[drishti] R2={model.score(X, y):.3f}")
    return model


def _load_model() -> RandomForestRegressor:
    if not MODEL_FILE.exists():
        raise FileNotFoundError(
            f"{MODEL_PATH} missing. Run: python drishti/generate_training_data.py && python drishti/train.py"
        )
    with open(MODEL_FILE, "rb") as f:
        return pickle.load(f)


def predict_intervention(params: Dict) -> Dict:
    model = _load_model()
    X = pd.DataFrame([params])[FEATURES]
    X_values = X.values

    # Approximate confidence interval via per-tree predictions
    tree_preds = np.array([tree.predict(X_values)[0] for tree in model.estimators_])

    return {
        "aqi_delta": float(np.mean(tree_preds)),
        "lower": float(np.percentile(tree_preds, 10)),
        "upper": float(np.percentile(tree_preds, 90)),
        "confidence": 80,
    }
