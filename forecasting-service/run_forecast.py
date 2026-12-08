"""Run the whole forecast from the command line and print it."""
import argparse
import json

import pandas as pd

from engine.pipeline import run_pipeline

parser = argparse.ArgumentParser()
parser.add_argument("--csv", help="read sales from a CSV file instead of the database")
parser.add_argument("--months", type=int, default=3, help="how many months ahead to forecast")
parser.add_argument("--as-of", help="forecast date, YYYY-MM-DD (default: today)")
parser.add_argument("--out", help="also save the full result to this JSON file")
args = parser.parse_args()

if args.csv:
    sales = pd.read_csv(args.csv, parse_dates=["week"])
else:
    from db import load_sales

    sales = load_sales()

result = run_pipeline(sales, args.months, args.as_of)
print(f"Models in use: {', '.join(result['models'])}")
print("Typical error by weeks ahead (% of a product's weekly sales): "
      + ", ".join(f"{k}w {s:.1%}" for k, s in enumerate(result["error_by_week"], start=1)))
print(f"\nForecast made on {result['as_of']} from sales up to {result['last_data_week']} "
      f"({result['weeks_ahead']} weeks ahead covered)\n")

current = None
for row in result["forecasts"]:
    if row["product_id"] != current:
        current = row["product_id"]
        print(f"{current}   [{row['model_mix']}]")
    month = pd.Timestamp(row["period_start"]).strftime("%b %Y")
    print(f"   {month}: {row['predicted_demand']:8.0f}   range {row['lower_bound']:.0f} to "
          f"{row['upper_bound']:.0f}   confidence {row['confidence_score']:.2f}")

if args.out:
    with open(args.out, "w") as file:
        json.dump(result, file, indent=2)
    print(f"\nSaved to {args.out}")