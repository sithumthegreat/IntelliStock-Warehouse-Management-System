"""How wrong are our forecasts? Measured by forecasting the past, k weeks ahead."""
import numpy as np

from .backtest import MIN_TRAIN
from .forecast import weekly_forecast

STEP_HORIZON = 8  # the furthest we can test with so little history


def relative_sigma(values, products, models, weights, horizon=STEP_HORIZON):
    """Typical error k weeks ahead, as a fraction of a product's usual weekly sales."""
    horizon = min(horizon, len(values) - MIN_TRAIN)
    if horizon < 1:
        raise ValueError("Not enough weeks of history to measure forecast errors.")
    errors = [[] for _ in range(horizon)]
    for origin in range(MIN_TRAIN, len(values) - horizon + 1):
        train = values[:origin]
        level = train.mean(axis=0)
        blended = weekly_forecast(train, products, models, weights, horizon)
        for j in range(len(products)):
            relative = (values[origin : origin + horizon, j] - blended[:, j]) / level[j]
            for k in range(horizon):
                errors[k].append(relative[k])
    sigma = np.sqrt([np.mean(np.square(e)) for e in errors])
    return np.maximum.accumulate(sigma)  # looking further ahead never makes us more certain


def sigma_at(step, sigma):
    """Error size `step` weeks ahead. Beyond what we could test, it keeps growing like a square root."""
    if step <= len(sigma):
        return sigma[step - 1]
    return sigma[-1] * np.sqrt(step / len(sigma))