"""Step 2: look at the real sales data in Neon before building anything on it."""
from db import load_sales

sales = load_sales()
print(f"{len(sales)} rows, {sales['product_id'].nunique()} products")
print(f"from {sales['week'].min().date()} to {sales['week'].max().date()}\n")

for product, group in sales.groupby("product_id"):
    group = group.sort_values("week")
    gaps = sorted(group["week"].diff().dropna().dt.days.unique().tolist())
    q = group["quantity"]
    print(
        f"{product}: {len(group)} points | gap between rows (days): {gaps} | "
        f"mean {q.mean():.0f} | min {q.min():.0f} | max {q.max():.0f} | "
        f"last 6: {q.tail(6).astype(int).tolist()}"
    )