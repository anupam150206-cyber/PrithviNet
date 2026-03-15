import os

import numpy as np
import pandas as pd


np.random.seed(42)
n = 5000


def main() -> None:
    df = pd.DataFrame(
        {
            "emission_rate_pm25": np.random.uniform(50, 500, n),
            "wind_speed_kmh": np.random.uniform(5, 40, n),
            "wind_direction_deg": np.random.uniform(0, 360, n),
            "temperature_c": np.random.uniform(18, 42, n),
            "humidity_pct": np.random.uniform(30, 90, n),
            "distance_km": np.random.uniform(0.5, 30, n),
        }
    )

    df["aqi_delta_24h"] = (
        0.04 * df["emission_rate_pm25"]
        - 0.8 * df["wind_speed_kmh"]
        + 0.3 * df["humidity_pct"]
        - 1.2 * df["distance_km"]
        + np.random.normal(0, 5, n)
    )

    os.makedirs("data", exist_ok=True)
    out = "data/drishti_training.csv"
    df.to_csv(out, index=False)
    print(f"[generate] {n} training rows saved to {out}")


if __name__ == "__main__":
    main()
