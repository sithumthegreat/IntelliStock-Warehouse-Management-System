"""Forecasting models.

Every model has the same shape: it receives the past weekly sales as a table of
numbers (weeks down, products across) and the number of weeks to predict, and
returns the predicted weeks in the same layout.
"""
import logging

import numpy as np
import pandas as pd

logging.getLogger("prophet.plot").setLevel(logging.CRITICAL)  # hides a harmless "plotly" message


# ---- Simple models: they look at one product at a time ----
def moving_average(train, horizon, window=4):
    """Average of the last 4 weeks, repeated for every future week."""
    return np.full(horizon, float(np.mean(train[-window:])))


def weighted_moving_average(train, horizon, window=4):
    """Like the moving average, but recent weeks count more (weights 1, 2, 3, 4)."""
    recent = np.asarray(train[-window:], dtype=float)
    return np.full(horizon, float(np.average(recent, weights=np.arange(1, len(recent) + 1))))


def linear_trend(train, horizon, window=12):
    """Fit a straight line through the last 12 weeks and extend it forward."""
    recent = np.asarray(train[-window:], dtype=float)
    slope, intercept = np.polyfit(np.arange(len(recent)), recent, 1)
    future = np.arange(len(recent), len(recent) + horizon)
    return np.maximum(intercept + slope * future, 0)  # demand can't be negative


def prophet_forecast(train, horizon):
    """Prophet: a trend curve that is allowed to bend a few times."""
    from prophet import Prophet

    dates = pd.date_range("2000-01-03", periods=len(train), freq="7D")  # only the spacing matters
    model = Prophet(
        yearly_seasonality=False,  # 24 weeks is far too short to learn a yearly pattern
        weekly_seasonality=False,
        daily_seasonality=False,
        n_changepoints=3,
        uncertainty_samples=0,  # we build our own ranges later
    )
    logging.disable(logging.INFO)  # Prophet's helper program prints two lines per fit
    try:
        model.fit(pd.DataFrame({"ds": dates, "y": np.asarray(train, dtype=float)}))
        future = model.make_future_dataframe(horizon, freq="7D", include_history=False)
        return np.maximum(model.predict(future)["yhat"].to_numpy(), 0)
    finally:
        logging.disable(logging.NOTSET)


def per_product(fn):
    """Turn a one-product model into one that handles the whole products table."""

    def run(train, horizon):
        return np.column_stack([fn(train[:, j], horizon) for j in range(train.shape[1])])

    return run


# ---- XGBoost: ONE model learns from all products together ----
LAGS = 4


def _features(window):
    """What XGBoost sees: the last 4 weeks plus how much they rose or fell."""
    return np.append(window, window[-1] - window[0])


def xgboost_global(train, horizon):
    from xgboost import XGBRegressor

    weeks, products = train.shape
    scale = train.mean(axis=0)  # lets a 94-a-week product and a 324-a-week product share one model
    norm = train / scale

    rows, targets = [], []
    for j in range(products):
        for i in range(LAGS, weeks):
            rows.append(_features(norm[i - LAGS : i, j]))
            targets.append(norm[i, j])

    model = XGBRegressor(n_estimators=80, max_depth=2, learning_rate=0.1, subsample=0.9,
                         random_state=0, verbosity=0)
    model.fit(np.array(rows), np.array(targets))

    history = norm.copy()
    predicted = np.zeros((horizon, products))
    for step in range(horizon):  # predict one week, add it to the history, repeat
        feats = np.array([_features(history[-LAGS:, j]) for j in range(products)])
        predicted[step] = model.predict(feats)
        history = np.vstack([history, predicted[step]])
    return np.maximum(predicted * scale, 0)


def prophet_available():
    """Prophet needs a helper program that some Windows security settings block."""
    try:
        prophet_forecast(np.arange(1, 13, dtype=float), 1)
        return True
    except Exception as error:
        print(f"Prophet is not available, continuing without it ({type(error).__name__})")
        return False


def build_models():
    models = {
        "Moving Average": per_product(moving_average),
        "Weighted Moving Average": per_product(weighted_moving_average),
        "Linear Regression": per_product(linear_trend),
        "XGBoost": xgboost_global,
    }
    if prophet_available():
        models["Prophet"] = per_product(prophet_forecast)
    return models