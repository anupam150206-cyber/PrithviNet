import argparse

from forecast.db import get_all_station_ids
from forecast.predict import predict
from forecast.train import train


def run(hours: int = 72):
    station_ids = get_all_station_ids()
    for sid in station_ids:
        try:
            train(sid)
            predict(sid, hours=hours)
            print(f"[run] completed for {sid}")
        except Exception as e:
            print(f"[run] failed for {sid}: {e}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--hours", type=int, default=72)
    args = parser.parse_args()
    run(hours=min(max(args.hours, 1), 72))
