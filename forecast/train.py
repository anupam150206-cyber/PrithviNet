import argparse
import os
import pickle

import pandas as pd
from prophet import Prophet

from forecast.db import get_readings


def train(station_id: str):
    df = get_readings(station_id, days=365)
    if df.empty:
        raise RuntimeError(f"No readings available for station: {station_id}")

    df = df.rename(columns={"timestamp": "ds", "pm25": "y"})
    df["ds"] = pd.to_datetime(df["ds"]).dt.tz_localize(None)

    model = Prophet(
        interval_width=0.80,
        daily_seasonality=True,
        weekly_seasonality=True,
        yearly_seasonality=True,
    )
    model.fit(df)

    os.makedirs("forecast/models", exist_ok=True)
    with open(f"forecast/models/{station_id}.pkl", "wb") as f:
        pickle.dump(model, f)

    print(f"[train] {station_id} saved")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--station", required=True)
    args = parser.parse_args()
    train(args.station)
