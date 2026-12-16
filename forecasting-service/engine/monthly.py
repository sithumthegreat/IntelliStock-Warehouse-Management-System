
"""Turn weekly forecasts into monthly totals with a range and a confidence score."""

import numpy as np
import pandas as pd

from .intervals import sigma_at

Z80 = 1.2816  # multiplier for an 80% range
CORRELATION = 0.5  # errors in neighbouring weeks tend to move together


def target_months(as_of, count):
    """The `count` calendar months that start after `as_of`."""
    first = pd.Timestamp(as_of).normalize() + pd.offsets.MonthBegin(1)

    months = []

    for i in range(count):
        start = first + pd.DateOffset(months=i)
        months.append((start, start + pd.offsets.MonthEnd(0)))

    return months


def weeks_needed(last_week, last_day):
    """How many weeks after the last known week we must forecast to cover `last_day`."""
    first = pd.Timestamp(last_week) + pd.Timedelta(days=7)

    return int(np.ceil(((last_day - first).days + 1) / 7))


def monthly_forecast(weekly, products, first_week, level, sigma, months, mix):
    """weekly: weeks x products. Each week's sales are spread evenly over its 7 days."""

    rows = []

    for start, end in months:
        shares, steps = [], []

        for i in range(len(weekly)):
            week_start = pd.Timestamp(first_week) + pd.Timedelta(days=7 * i)

            days = sum(
                start <= week_start + pd.Timedelta(days=d) <= end
                for d in range(7)
            )

            if days:
                shares.append(days / 7)
                steps.append(i + 1)

        shares = np.array(shares)
        index = [s - 1 for s in steps]

        for j, product in enumerate(products):
            total = float((shares * weekly[index, j]).sum())

            spread = (
                shares
                * np.array([sigma_at(s, sigma) for s in steps])
                * level[j]
            )

            variance = (
                (1 - CORRELATION) * np.sum(spread**2)
                + CORRELATION * np.sum(spread) ** 2
            )

            half = Z80 * float(np.sqrt(variance))

            rows.append({
                "product_id": product,
                "period_start": start.date(),
                "period_end": end.date(),
                "predicted_demand": round(total, 1),
                "lower_bound": round(max(total - half, 0), 1),
                "upper_bound": round(total + half, 1),
                "confidence_score": (
                    round(float(np.clip(1 - half / total, 0.05, 0.99)), 2)
                    if total > 0 else 0.05
                ),
                "model_mix": mix[product],
            })

    return pd.DataFrame(rows)


def monthly_history(wide):
    """Sales per product for every calendar month the data covers completely."""

    first_day = wide.index.min()
    last_day = wide.index.max() + pd.Timedelta(days=6)

    rows = []

    start = first_day + pd.offsets.MonthBegin(0)

    while start + pd.offsets.MonthEnd(0) <= last_day:
        end = start + pd.offsets.MonthEnd(0)

        for product in wide.columns:
            total = 0.0

            for week, value in wide[product].items():
                overlap = (
                    min(end, week + pd.Timedelta(days=6))
                    - max(start, week)
                ).days + 1

                total += max(overlap, 0) / 7 * value

            rows.append({
                "product_id": product,
                "period_start": str(start.date()),
                "period_end": str(end.date()),
                "quantity": round(total, 1)
            })

        start = start + pd.DateOffset(months=1)

    return rows
