"""Produce the real forecast: fit on all the history and predict the coming weeks."""
import numpy as np


def weekly_forecast(values, products, models, weights, horizon):
    """values: weeks x products. Returns horizon x products, blended with `weights`."""
    needed = {name for product_weights in weights.values() for name in product_weights}
    fitted = {name: models[name](values, horizon) for name in needed}
    result = np.zeros((horizon, len(products)))
    for j, product in enumerate(products):
        result[:, j] = sum(w * fitted[name][:, j] for name, w in weights[product].items())
    return result