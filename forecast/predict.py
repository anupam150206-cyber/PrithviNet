import pickle
from typing import Dict, List

import pandas as pd

from forecast.db import write_forecast


def predict(station_id: str, hours: int = 72) -> List[Dict]:
    with open(f"forecast/models/{station_id}.pkl", "rb") as f:
        model = pickle.load(f)

    future = model.make_future_dataframe(periods=hours, freq="H")
    forecast = model.predict(future).tail(hours)

    records = forecast[["ds", "yhat", "yhat_lower", "yhat_upper"]].to_dict("records")
    normalized = []
    for r in records:
        normalized.append(
            {
                "ds": pd.Timestamp(r["ds"]).isoformat(),
                "yhat": float(r["yhat"]),
                "yhat_lower": float(r["yhat_lower"]),
                "yhat_upper": float(r["yhat_upper"]),
            }
        )

    write_forecast(station_id, normalized)
    return normalized
