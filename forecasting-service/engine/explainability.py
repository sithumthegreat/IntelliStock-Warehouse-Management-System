"""
SHAP explainability for IntelliStock's adaptive ensemble.
"""

import numpy as np
import shap


def explain_prediction(
    predict_function,
    input_values,
    background_values,
    feature_names,
    max_evals=None,
):
    input_values = np.asarray(input_values, dtype=float)
    background_values = np.asarray(background_values, dtype=float)

    if input_values.ndim == 1:
        input_values = input_values.reshape(1, -1)

    if background_values.ndim != 2:
        raise ValueError("background_values must be a 2D array.")

    if input_values.shape[1] != background_values.shape[1]:
        raise ValueError("Feature counts do not match.")

    if len(feature_names) != input_values.shape[1]:
        raise ValueError("Feature names do not match.")

    masker = shap.maskers.Independent(background_values)

    explainer = shap.Explainer(
        predict_function,
        masker,
        algorithm="permutation",
        feature_names=feature_names,
    )

    if max_evals is None:
        max_evals = 2 * input_values.shape[1] + 1

    explanation = explainer(input_values, max_evals=max_evals)

    prediction = predict_function(input_values)

    return {
        "base_value": float(np.asarray(explanation.base_values).reshape(-1)[0]),
        "prediction": float(np.asarray(prediction).reshape(-1)[0]),
        "feature_names": list(feature_names),
        "shap_values": np.asarray(explanation.values).reshape(-1).tolist(),
    }

def explain_ensemble_monthly_prediction(
    values,
    history_dates,
    products,
    product_id,
    models,
    weights,
    horizon,
    first_forecast_week,
    month_start,
    month_end,
    background_values=None,
    max_evals=None,
):
    """
    Explain one product's monthly base-ensemble forecast.

    Other products remain fixed. The selected product's historical
    weekly sales are the SHAP input features.

    Model selection and blend weights are fixed from the original run.
    Business-event adjustments are deliberately outside this explanation.
    """
    import pandas as pd

    values = np.asarray(values, dtype=float)
    products = list(products)

    if product_id not in products:
        raise ValueError(f"Unknown product_id: {product_id}")

    product_index = products.index(product_id)

    history_dates = pd.to_datetime(history_dates)

    if len(history_dates) != values.shape[0]:
        raise ValueError("history_dates must match the number of historical sales weeks.")

    if background_values is None:
        average_weekly_sales = float(np.mean(values[:, product_index]))
        background_values = np.full(
            (1, values.shape[0]),
            average_weekly_sales,
            dtype=float,
        )

    selected_weights = weights[product_id]

    if not selected_weights:
        raise ValueError("No selected ensemble models for this product.")

    first_forecast_week = pd.Timestamp(first_forecast_week)
    month_start = pd.Timestamp(month_start)
    month_end = pd.Timestamp(month_end)

    week_shares = []

    for step in range(horizon):
        week_start = first_forecast_week + pd.Timedelta(days=7 * step)
        days = sum(
            month_start <= week_start + pd.Timedelta(days=day) <= month_end
            for day in range(7)
        )

        if days:
            week_shares.append((step, days / 7))

    if not week_shares:
        raise ValueError("The selected month does not overlap the forecast horizon.")

    def predict_month(product_history):
        product_history = np.asarray(product_history, dtype=float)

        if product_history.ndim == 1:
            product_history = product_history.reshape(1, -1)

        predictions = []

        for row in product_history:
            modified_values = values.copy()
            modified_values[:, product_index] = row

            blended = np.zeros(horizon, dtype=float)

            for model_name, weight in selected_weights.items():
                model_prediction = np.asarray(
                    models[model_name](modified_values, horizon),
                    dtype=float,
                )

                blended += weight * model_prediction[:, product_index]

            monthly_total = sum(
                blended[step] * share
                for step, share in week_shares
            )

            predictions.append(monthly_total)

        return np.asarray(predictions, dtype=float)

    feature_names = [
        f"Sales {pd.Timestamp(week).strftime('%d %b %Y')}"
        for week in history_dates
    ]

    return explain_prediction(
        predict_function=predict_month,
        input_values=values[:, product_index],
        background_values=background_values,
        feature_names=feature_names,
        max_evals=max_evals,
    )