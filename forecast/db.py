import os
from datetime import datetime, timedelta
from pathlib import Path
from typing import Dict, List

import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
FORECAST_DIR = DATA_DIR / "forecast_outputs"


def _synthetic_path() -> Path:
    return DATA_DIR / "synthetic_cpcb_365d.csv"


def ensure_synthetic_dataset(station_ids: List[str]) -> Path:
    path = _synthetic_path()
    if path.exists():
        return path

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    rows = []
    start = datetime.utcnow() - timedelta(days=365)

    for sid in station_ids:
        rng = np.random.default_rng(abs(hash(sid)) % 2**32)
        for h in range(365 * 24):
            ts = start + timedelta(hours=h)
            diurnal = 1.25 if 7 <= ts.hour <= 10 or 18 <= ts.hour <= 21 else 0.85 if 0 <= ts.hour <= 5 else 1.0
            seasonal = 1.18 if ts.month in [10, 11, 12, 1, 2] else 0.84 if ts.month in [6, 7, 8, 9] else 1.0
            base = 95 + (abs(hash(sid)) % 40)
            pm25 = max(8, rng.normal(base * diurnal * seasonal, 14))
            rows.append({"station_id": sid, "timestamp": ts.isoformat(), "pm25": round(float(pm25), 2)})

    pd.DataFrame(rows).to_csv(path, index=False)
    return path


def get_readings(station_id: str, days: int = 365) -> pd.DataFrame:
    path = ensure_synthetic_dataset([station_id])
    df = pd.read_csv(path)
    df = df[df["station_id"] == station_id].copy()
    if df.empty:
        # fallback from full dataset
        ensure_synthetic_dataset([station_id])
        df = pd.read_csv(path)
        df = df[df["station_id"] == station_id].copy()

    df["timestamp"] = pd.to_datetime(df["timestamp"], utc=True)
    cutoff = pd.Timestamp.utcnow().tz_localize("UTC") - pd.Timedelta(days=days)
    df = df[df["timestamp"] >= cutoff]
    df = df.sort_values("timestamp")
    return df[["timestamp", "pm25"]]


def write_forecast(station_id: str, records: List[Dict]) -> Path:
    FORECAST_DIR.mkdir(parents=True, exist_ok=True)
    out = FORECAST_DIR / f"{station_id}.csv"
    rows = []
    created_at = datetime.utcnow().isoformat()
    for r in records:
        rows.append({
            "station_id": station_id,
            "created_at": created_at,
            "ds": r["ds"],
            "yhat": r["yhat"],
            "yhat_lower": r["yhat_lower"],
            "yhat_upper": r["yhat_upper"],
        })
    pd.DataFrame(rows).to_csv(out, index=False)
    return out


def query_forecast(station_id: str) -> List[Dict]:
    path = FORECAST_DIR / f"{station_id}.csv"
    if not path.exists():
        return []
    return pd.read_csv(path).to_dict("records")


def get_all_station_ids() -> List[str]:
    # Light defaults; can be replaced by DB-backed IDs later
    return ["raipur", "korba", "bhilai", "bilaspur", "raigarh"]
