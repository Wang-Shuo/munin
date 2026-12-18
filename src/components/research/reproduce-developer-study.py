"""Reproduce Munin's two METR comparisons from archived CSVs (Python 3.9+).

Save the files linked below as data_complete.csv and data.csv next to this
script, then run: python3 reproduce-developer-study.py
Uses only local files and the Python standard library. Reports per-task
minutes, an unadjusted gap decomposition, and HC3 intervals for the adjusted
regression. The follow-up covers completed issues with usable times only.
"""

import csv
import hashlib
import math
from pathlib import Path
from statistics import mean

EARLY = "https://raw.githubusercontent.com/METR/Measuring-Early-2025-AI-on-Exp-OSS-Devs/7ff2d7670235f531dff77eff58355bd77392f396/data_complete.csv"
LATE = "https://raw.githubusercontent.com/METR/Measuring-Late-2025-AI-on-OSS-Devs/55f007216a26493f0a9b7650ab3191cad7fb9e7f/data.csv"


def read(url, digest):
    file = Path(__file__).with_name(url.rsplit("/", 1)[1])
    if not file.exists():
        raise SystemExit(f"Save {url} as {file}")
    data = file.read_bytes().replace(b"\r\n", b"\n")
    if hashlib.sha256(data).hexdigest() != digest:
        raise SystemExit(f"Unexpected CSV version. Download the original from {url}")
    return list(csv.DictReader(data.decode("utf-8-sig").splitlines()))


def center(values):
    avg = mean(values)
    return [v - avg for v in values]


def sumsq(values):
    return sum(v * v for v in values)


def adjust(name, observations):
    # OLS: log(active minutes) ~ intercept + AI allowed + log(pre-assignment forecast without AI).
    # Project AI assignment onto the other two columns, leaving an orthogonal basis.
    people, allowed, predicted, actual = zip(*observations)
    x = center([math.log(t) for t in predicted])
    a = center(allowed)
    y = center([math.log(t) for t in actual])
    xx = sumsq(x)
    projection = sum(ai * xi for ai, xi in zip(a, x)) / xx
    z = [ai - projection * xi for ai, xi in zip(a, x)]
    zz = sumsq(z)
    beta = sum(zi * yi for zi, yi in zip(z, y)) / zz
    slope = sum(xi * yi for xi, yi in zip(x, y)) / xx
    # Diagonal of the OLS hat matrix, then the HC3 error for the AI coefficient.
    n = len(observations)
    squared = []
    for xi, zi, yi in zip(x, z, y):
        h = 1 / n + xi * xi / xx + zi * zi / zz
        residual = yi - beta * zi - slope * xi
        squared.append((zi * residual / (1 - h)) ** 2)
    se = math.sqrt(sum(squared)) / zz
    low, high = [math.expm1(beta + q * se) for q in (-1.959964, 1.959964)]
    print(f"{name}: {len(set(people))} developers, {n} tasks. "
          f"{math.expm1(beta):+.2%} (95% HC3 CI {low:+.2%} to {high:+.2%})")


def first_trial():
    rows = read(EARLY, "1493fc46dc379b15d2c39273fa7a7ee98767ff0d90dea113f300d7338f165746")
    observations, initial, total = [], [], []
    for arm in (0, 1):
        group = [r for r in rows if float(r["ai_treatment"]) == arm]
        post = "post_review_implementation_time"
        # Match the first trial's imputation within each treatment arm.
        fill = mean(float(r[post]) for r in group if r[post])
        before = [float(r["initial_implementation_time"]) for r in group]
        full = [t + float(r[post] or fill) for t, r in zip(before, group)]
        forecast = [float(r["predicted_time_no_ai"]) for r in group]
        initial.append(mean(before))
        total.append(mean(full))
        print(f"AI allowed={bool(arm)}, n={len(group)}. Forecast without AI {mean(forecast):.2f}, "
              f"before review {mean(before):.2f}, after review {fill:.2f}, total {mean(full):.2f}")
        observations.extend((r["dev_id"], arm, f, t) for r, f, t in zip(group, forecast, full))
    print(f"Raw gap: {total[1] / total[0] - 1:+.2%}")
    print(f"Share before review: {(initial[1] - initial[0]) / (total[1] - total[0]):.2%}")
    adjust("Original", observations)


def later_trial():
    rows = read(LATE, "fa238b373596d5c7538f4203dd1cb316f66c1b460b11485eded6bc74430b3ceb")
    for panel, label in [("True", "Returning"), ("False", "New")]:
        observations = []
        for r in rows:
            if r["isPanelDeveloper"] != panel or r["status"] != "complete":
                continue
            if not r["initialImplementationTime"]:
                continue
            # METR's follow-up script fills missing post-review time with zero.
            actual = float(r["initialImplementationTime"]) + float(r["postReviewImplementationTime"] or 0)
            forecast = float(r["estimatedTimeWithoutAI"] or 0)
            if actual > 0 and forecast > 0:
                allowed = int(r["treatmentAssignment"] == "AI-allowed")
                observations.append((r["developerId"], allowed, forecast, actual))
        adjust(label, observations)


if __name__ == "__main__":
    first_trial()
    later_trial()
