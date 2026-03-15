import pandas as pd

from drishti.model import train


def main() -> None:
    df = pd.read_csv("data/drishti_training.csv")
    train(df)


if __name__ == "__main__":
    main()
