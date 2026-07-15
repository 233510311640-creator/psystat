"""Independent benchmark check for PsyStat reliability fixtures.

This development-only script uses Python's standard library and formulas written
independently from the TypeScript implementation. It does not run in the app.
"""

from __future__ import annotations

import json
import math
import statistics
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
FIXTURE_PATH = ROOT / "tests" / "fixtures" / "reliability-benchmarks.json"


def complete_rows(rows: list[list[float | None]], item_count: int) -> list[list[float]]:
    return [
        [float(value) for value in row]
        for row in rows
        if len(row) == item_count and all(value is not None and math.isfinite(value) for value in row)
    ]


def alpha(rows: list[list[float | None]], item_count: int) -> tuple[float | None, int]:
    if item_count < 2:
        return None, 0
    usable = complete_rows(rows, item_count)
    if len(usable) < 2:
        return None, len(usable)
    item_variances = sum(statistics.variance(row[index] for row in usable) for index in range(item_count))
    totals = [sum(row) for row in usable]
    total_variance = statistics.variance(totals)
    if math.isclose(total_variance, 0.0, abs_tol=1e-12):
        return None, len(usable)
    return item_count / (item_count - 1) * (1 - item_variances / total_variance), len(usable)


def pearson(first: list[float], second: list[float]) -> float | None:
    if len(first) < 2:
        return None
    first_mean = statistics.mean(first)
    second_mean = statistics.mean(second)
    numerator = sum((x - first_mean) * (y - second_mean) for x, y in zip(first, second))
    first_squares = sum((x - first_mean) ** 2 for x in first)
    second_squares = sum((y - second_mean) ** 2 for y in second)
    denominator = math.sqrt(first_squares * second_squares)
    return None if math.isclose(denominator, 0.0, abs_tol=1e-12) else numerator / denominator


def transform(fixture: dict) -> list[list[float | None]]:
    reverse_columns = set(fixture.get("reverseScoredColumns", []))
    minimum = fixture.get("minimumScore", 1)
    maximum = fixture.get("maximumScore", 5)
    return [
        [
            None if value is None else minimum + maximum - value if index in reverse_columns else value
            for index, value in enumerate(row)
        ]
        for row in fixture["rows"]
    ]


def calculate_fixture(fixture: dict) -> dict:
    rows = transform(fixture)
    item_count = len(fixture["items"])
    usable = complete_rows(rows, item_count)
    coefficient, _ = alpha(rows, item_count)
    item_means = []
    item_sds = []
    item_totals = []
    deleted_alphas = []

    for item_index in range(item_count):
        valid_item_values = [float(row[item_index]) for row in rows if row[item_index] is not None]
        item_means.append(statistics.mean(valid_item_values) if valid_item_values else None)
        item_sds.append(statistics.stdev(valid_item_values) if len(valid_item_values) > 1 else None)
        item_values = [row[item_index] for row in usable]
        other_totals = [sum(value for index, value in enumerate(row) if index != item_index) for row in usable]
        item_totals.append(pearson(item_values, other_totals))
        reduced = [[value for index, value in enumerate(row) if index != item_index] for row in rows]
        deleted_alphas.append(alpha(reduced, item_count - 1)[0])

    totals = [sum(row) for row in usable]
    return {
        "alpha": coefficient,
        "validN": len(usable),
        "meanTotal": statistics.mean(totals) if totals else None,
        "sdTotal": statistics.stdev(totals) if len(totals) > 1 else None,
        "itemMeans": item_means,
        "itemSDs": item_sds,
        "correctedItemTotalCorrelations": item_totals,
        "alphaIfDeleted": deleted_alphas,
    }


def close(actual, expected, tolerance: float) -> bool:
    if actual is None or expected is None:
        return actual is expected
    if isinstance(actual, list):
        return len(actual) == len(expected) and all(close(a, e, tolerance) for a, e in zip(actual, expected))
    return math.isclose(float(actual), float(expected), rel_tol=tolerance, abs_tol=tolerance)


def main() -> int:
    payload = json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))
    tolerance = payload["tolerance"]
    calculated = {fixture["name"]: calculate_fixture(fixture) for fixture in payload["fixtures"]}

    if "--print" in sys.argv:
        print(json.dumps(calculated, indent=2, allow_nan=False))
        return 0

    failures = []
    for fixture in payload["fixtures"]:
        actual = calculated[fixture["name"]]
        expected = fixture["expected"]
        for key, expected_value in expected.items():
            if not close(actual[key], expected_value, tolerance):
                failures.append(f"{fixture['name']}.{key}: expected {expected_value!r}, got {actual[key]!r}")

    if failures:
        print("Independent reliability benchmark failures:")
        print("\n".join(failures))
        return 1

    print(f"Validated {len(payload['fixtures'])} reliability fixtures at tolerance {tolerance:g}.")
    print("Reference: independent Python standard-library sample variance and Pearson formulas.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
