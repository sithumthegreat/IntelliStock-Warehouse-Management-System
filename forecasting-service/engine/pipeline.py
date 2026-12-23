"""The whole forecasting run in one function, used by the command line and by the web service."""
import pandas as pd

import numpy as np
from .backtest import HORIZON, MIN_TRAIN, choose_blend, run_backtest, score_models, scores, to_wide
from .forecast import weekly_forecast
from .explainability import explain_ensemble_monthly_prediction
from .intervals import relative_sigma
from .models import build_models
from .monthly import monthly_forecast, monthly_history, target_months, weeks_needed


def to_weekly(sales):
    """Make sure every row is one whole week starting on a Monday, whatever the file contained."""
    sales = sales.sort_values(["product_id", "week"]).copy()
    typical_gap = sales.groupby("product_id")["week"].diff().dt.days.median()
    sales["day"] = sales["week"]
    sales["week"] = sales["week"] - pd.to_timedelta(sales["week"].dt.weekday, unit="D")
    weekly = sales.groupby(["product_id", "week"], as_index=False)["quantity"].sum()
    if typical_gap >= 7:  # the rows already are weekly totals
        return weekly
    # daily rows were added up per week; drop the last week if it is not finished yet
    last_week = weekly["week"].max()
    if sales["day"].max() < last_week + pd.Timedelta(days=6):
        weekly = weekly[weekly["week"] < last_week]
    return weekly


def run_pipeline(sales, months=3, as_of=None, events=None):
    """sales: a table with columns product_id, week (a date) and quantity."""
    weekly_sales = to_weekly(sales)
    wide = to_wide(weekly_sales)
    products, values = list(wide.columns), wide.to_numpy()
    notes = []
    all_weeks = weekly_sales["week"].nunique()
    if len(wide) < all_weeks:
        notes.append(f"{all_weeks - len(wide)} weeks were not used because some products have no sales for them or "
                     f"a gap separates them from the latest weeks. The forecast uses the {len(wide)} most recent "
                     f"unbroken weeks, starting {wide.index.min().date()}.")
    if wide.index.max() < weekly_sales["week"].max():
        notes.append(f"The newest week ({weekly_sales['week'].max().date()}) was not used because some products "
                     f"have no sales for it yet.")
    if len(values) < MIN_TRAIN + HORIZON:
        raise ValueError(f"Need at least {MIN_TRAIN + HORIZON} weeks of sales for every product, "
                         f"but only {len(values)} were found.")

    models = build_models()
    actual, predicted = run_backtest(values, models)
    table = score_models(products, actual, predicted)
    weights, blended = choose_blend(products, actual, predicted)
    table = pd.concat([table, pd.DataFrame(
        [{"product_id": p, "model": "Blend (best 2)", **scores(actual[:, j], blended[:, j])}
         for j, p in enumerate(products)])], ignore_index=True)
    table["tests"] = len(actual) // HORIZON

    sigma = relative_sigma(values, products, models, weights)
    as_of = pd.Timestamp(as_of) if as_of else pd.Timestamp.today().normalize()
    month_ranges = target_months(as_of, months)
    weeks = weeks_needed(wide.index.max(), month_ranges[-1][1])
    weekly = weekly_forecast(values, products, models, weights, weeks)
    mix = {p: ", ".join(f"{m} {w:.0%}" for m, w in weights[p].items()) for p in products}
    result = monthly_forecast(weekly, products, wide.index.max() + pd.Timedelta(days=7),
                              values.mean(axis=0), sigma, month_ranges, mix)
    result = apply_business_events(result, events or [])
    result["period_start"] = result["period_start"].astype(str)
    result["period_end"] = result["period_end"].astype(str)

    return {
        "as_of": str(as_of.date()),
        "last_data_week": str(wide.index.max().date()),
        "notes": notes,
        "weeks_ahead": weeks,
        "models": list(models),
        "error_by_week": [round(float(s), 4) for s in sigma],
        "blend_weights": {p: {m: round(w, 3) for m, w in ws.items()} for p, ws in weights.items()},
        "backtest": table.round(4).to_dict("records"),
        "forecasts": result.to_dict("records"),
        "history": monthly_history(wide),
    }

def apply_business_events(result, events):
    """Apply business-event impacts proportionally to overlapping forecast days."""
    if not events or result.empty:
        return result

    result = result.copy()

    for index, row in result.iterrows():
        product_id = row["product_id"]
        period_start = pd.Timestamp(row["period_start"]).normalize()
        period_end = pd.Timestamp(row["period_end"]).normalize()

        days = pd.date_range(period_start, period_end, freq="D")
        daily_factors = []

        applicable_events = []

        for event in events:
            event_start = pd.Timestamp(event.start_date).normalize()
            event_end = pd.Timestamp(event.end_date).normalize()

            if event_end < period_start or event_start > period_end:
                continue

            product_impacts = {
                impact.product_id: impact.impact_factor
                for impact in event.product_impacts
            }

            factor = product_impacts.get(product_id, event.impact_factor)

            applicable_events.append((event_start, event_end, float(factor)))

        for day in days:
            combined_factor = 1.0

            for event_start, event_end, factor in applicable_events:
                if event_start <= day <= event_end:
                    combined_factor *= factor

            daily_factors.append(combined_factor)

        average_factor = float(np.mean(daily_factors))

        for column in ("predicted_demand", "lower_bound", "upper_bound"):
            result.at[index, column] = round(
                float(row[column]) * average_factor, 1
            )

    return result