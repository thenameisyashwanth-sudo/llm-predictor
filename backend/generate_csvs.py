"""Generate 100-row ground-truth CSVs for each reference function."""
from __future__ import annotations

import csv
import math
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"
DATA.mkdir(parents=True, exist_ok=True)


def write_csv(name: str, y_fn) -> None:
    path = DATA / name
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["x", "y"])
        for i in range(100):
            x = round(i * 0.2, 6)
            y = round(y_fn(x), 8)
            w.writerow([x, y])
    print(f"Wrote {path}")


def main() -> None:
    write_csv("function1_linear.csv", lambda x: 2 * x + 1)
    write_csv("function2_quadratic.csv", lambda x: x**2 - 3 * x + 2)
    write_csv("function3_linear_periodic.csv", lambda x: x + 0.5 * math.sin(x))
    write_csv("function4_oscillating_decay.csv", lambda x: math.exp(-0.05 * x) * math.sin(5 * x))
    write_csv("function5_rational.csv", lambda x: x / (1 + x * x))


if __name__ == "__main__":
    main()
