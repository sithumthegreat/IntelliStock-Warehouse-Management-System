"""Step 4: compare all models, blend the best two per product, and forecast the next weeks."""
import argparse

import pandas as pd

from engine.backtest import choose_blend, run_backtest, score_models, scores, to_wide
from engine.forecast import weekly_forecast
from engine.models import build_models

parser = argparse.ArgumentParser()
parser.add_argument("--csv", help="read sales from a CSV file instead of the database")
parser.add_argument("--weeks", type=int, default=4, help="how many future weeks to print")
args = parser.parse_args()

if args.csv:
    sales = pd.read_csv(args.csv, parse_dates=["week"])
else:
    from db import load_sales

    sales = load_sales()

wide = to_wide(sales)
products, values = list(wide.columns), wide.to_numpy()
models = build_models()
print(f"Models in use: {', '.join(models)}\n")

actual, predicted = run_backtest(values, models)
table = score_models(products, actual, predicted)
weights, blended = choose_blend(products, actual, predicted)

blend_rows = [{"product_id": p, "model": "Blend (best 2)", **scores(actual[:, j], blended[:, j])}
              for j, p in enumerate(products)]
table = pd.concat([table, pd.DataFrame(blend_rows)], ignore_index=True)

pd.set_option("display.width", 140)
overall = table.groupby("model")[["mae", "rmse", "mape"]].mean().sort_values("mae")
overall["mape"] = (overall["mape"] * 100).round(1).astype(str) + "%"
print("Average across all products (lower is better):")
print(overall.round(1).to_string(), "\n")

print("Winner per product:")
for product in products:
    rows = table[(table.product_id == product) & (table.model != "Blend (best 2)")].sort_values("mae")
    parts = ", ".join(f"{m} {w:.0%}" for m, w in weights[product].items())
    blend_mae = table[(table.product_id == product) & (table.model == "Blend (best 2)")].mae.iloc[0]
    print(f"{product}: best single = {rows.iloc[0].model} (MAE {rows.iloc[0].mae:.1f}) | blend = {parts} (MAE {blend_mae:.1f})")

future = weekly_forecast(values, products, models, weights, args.weeks)
dates = pd.date_range(wide.index.max() + pd.Timedelta(days=7), periods=args.weeks, freq="7D")
print(f"\nBlended forecast, next {args.weeks} weeks:")
print(pd.DataFrame(future.round(0), index=dates.date, columns=products).to_string())