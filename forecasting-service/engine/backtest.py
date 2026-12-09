"""Backtesting: pretend it is an earlier week, forecast, then compare with what really happened."""
import numpy as np
import pandas as pd

MIN_TRAIN = 12  # weeks of history needed before the first test
HORIZON = 4  # weeks predicted in every test
STEP = 2  # weeks between tests


def to_wide(sales):
    """Rows = weeks, columns = products.

    Only the most recent unbroken stretch of weeks in which EVERY product has sales is used,
    so stray old weeks or a product with missing weeks cannot break a forecast."""
    wide = sales.pivot(index="week", columns="product_id", values="quantity").sort_index()
    complete = wide.dropna()  # weeks where every product has a value
    if complete.empty:
        raise ValueError("There is no week in which every product has sales.")
    steps = complete.index.to_series().diff().dt.days.fillna(7)
    breaks = steps[steps != 7]  # a step that is not exactly one week marks a gap
    start = breaks.index.max() if len(breaks) else complete.index[0]
    return complete.loc[start:]

def scores(actual, predicted):
    actual = np.asarray(actual, dtype=float)
    error = actual - np.asarray(predicted, dtype=float)
    nonzero = actual > 0
    return {
        "mae": float(np.mean(np.abs(error))),
        "rmse": float(np.sqrt(np.mean(error**2))),
        "mape": float(np.mean(np.abs(error[nonzero]) / actual[nonzero])) if nonzero.any() else float("nan"),
    }


def run_backtest(values, models):
    """Returns what really happened and what each model predicted, test after test."""
    actual, predicted = [], {name: [] for name in models}
    for origin in range(MIN_TRAIN, len(values) - HORIZON + 1, STEP):
        actual.append(values[origin : origin + HORIZON])
        for name, model in models.items():
            predicted[name].append(model(values[:origin], HORIZON))
    return np.vstack(actual), {name: np.vstack(parts) for name, parts in predicted.items()}


def score_models(products, actual, predicted):
    rows = []
    for name, pred in predicted.items():
        for j, product in enumerate(products):
            rows.append({"product_id": product, "model": name, **scores(actual[:, j], pred[:, j])})
    return pd.DataFrame(rows)


def choose_blend(products, actual, predicted, top=2):
    """For each product, blend its best `top` models, giving the more accurate one more weight."""
    weights, blended = {}, np.zeros_like(actual)
    for j, product in enumerate(products):
        mae = {name: scores(actual[:, j], pred[:, j])["mae"] for name, pred in predicted.items()}
        best = sorted(mae, key=mae.get)[:top]
        inverse = {name: 1 / max(mae[name], 1e-9) for name in best}
        total = sum(inverse.values())
        weights[product] = {name: inverse[name] / total for name in best}
        blended[:, j] = sum(w * predicted[name][:, j] for name, w in weights[product].items())
    return weights, blended