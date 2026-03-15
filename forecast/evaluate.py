import argparse
import pickle

import numpy as np
import pandas as pd

from forecast.db import get_readings


def evaluate(station_id: str):
    df = get_readings(station_id, days=365)
    if len(df) < 24 * 60:
        raise RuntimeError("Not enough data points for evaluation")

    train_df = df.iloc[:-720]
    test_df = df.iloc[-720:]

    with open(f"forecast/models/{station_id}.pkl", "rb") as f:
        model = pickle.load(f)

    future = model.make_future_dataframe(periods=720, freq="H")
    forecast = model.predict(future).tail(720)

    actual = test_df["pm25"].values
    yhat = forecast["yhat"].values
    lower = forecast["yhat_lower"].values
    upper = forecast["yhat_upper"].values

    mae = np.mean(np.abs(actual - yhat))
    mape = np.mean(np.abs((actual - yhat) / np.maximum(actual, 1e-6))) * 100
    coverage = np.mean((actual >= lower) & (actual <= upper)) * 100

    print(f"MAE:      {mae:.2f} ug/m3  (target < 15)")
    print(f"MAPE:     {mape:.1f}%       (target < 20%)")
    print(f"Coverage: {coverage:.1f}%   (target >= 80%)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--station", required=True)
    args = parser.parse_args()
    evaluate(args.station)
