"""Importing sales CSV files into the database.

The table historical_sales_data holds ONE ROW PER PRODUCT PER WEEK (dated on the Monday).
Files with daily rows are added up into weeks before they are saved.
"""
import hashlib
import re
import uuid

import pandas as pd

from db import get_connection, query_df

REQUIRED_COLUMNS = ["date", "product_id", "quantity", "price"]
FILE_TYPE = "CSV"
SOURCE = "CSV_IMPORT"
STATUS_DONE = "COMPLETED"
STATUS_PARTIAL = "COMPLETED_WITH_ERRORS"  # change these two if your table only allows other values


class ImportProblem(Exception):
    """Something the user can fix. `status` is the HTTP status code to answer with."""

    def __init__(self, message, status=422):
        super().__init__(message)
        self.status = status


def parse_sales_csv(content, product_ids):
    """Check every row. Returns the good rows, the problems, and how many rows the file had."""
    lines = [line for line in content.replace("\ufeff", "").splitlines() if line.strip()]
    header = [h.strip().lower() for h in (lines.pop(0) if lines else "").split(",")]
    if any(column not in header for column in REQUIRED_COLUMNS):
        raise ImportProblem(f"Required columns: {', '.join(REQUIRED_COLUMNS)}")

    rows, errors = [], []
    for number, raw in enumerate(lines, start=2):  # row 1 is the header, and people count from 1
        cells = [c.strip() for c in raw.split(",")]

        def cell(name):
            index = header.index(name)
            return cells[index] if index < len(cells) else ""

        problems = []
        date_text = cell("date")
        date = pd.to_datetime(date_text, errors="coerce") if re.fullmatch(r"\d{4}-\d{2}-\d{2}", date_text) else pd.NaT
        if pd.isna(date):
            problems.append(("date", "Use YYYY-MM-DD"))
        if cell("product_id") not in product_ids:
            problems.append(("product_id", "Unknown product ID"))
        try:
            quantity = float(cell("quantity"))
        except ValueError:
            quantity = float("nan")
        if not (quantity == quantity and quantity > 0 and quantity == int(quantity)):
            problems.append(("quantity", "Must be a whole number above 0"))
        try:
            price = float(cell("price"))
        except ValueError:
            price = float("nan")
        if not (price == price and price >= 0):
            problems.append(("price", "Must be a number, 0 or more"))

        if problems:
            errors.extend({"line": number, "field": f, "issue": i} for f, i in problems)
        else:
            rows.append({"line": number, "date": date, "product_id": cell("product_id"),
                         "quantity": int(quantity), "price": price})
    return rows, errors, len(lines)


def to_weekly(rows):
    """Add the rows up into one row per product per week. Returns (weekly table, rows used, dropped week)."""
    frame = pd.DataFrame(rows)
    frame["amount"] = frame["quantity"] * frame["price"]
    frame["week"] = frame["date"] - pd.to_timedelta(frame["date"].dt.weekday, unit="D")
    gap = frame.sort_values("date").groupby("product_id")["date"].diff().dt.days.median()
    if gap > 10:
        raise ImportProblem(f"This file looks like monthly data (rows for the same product are about {int(gap)} days "
                            f"apart). The system needs weekly rows, or daily rows that can be added up into weeks.")
    dropped = None
    if gap < 7:  # daily rows: the last week is dropped if the file stops before it is finished
        last_week = frame["week"].max()
        if frame["date"].max() < last_week + pd.Timedelta(days=6):
            frame, dropped = frame[frame["week"] < last_week], last_week
    weekly = frame.groupby(["product_id", "week"], as_index=False).agg(quantity=("quantity", "sum"), amount=("amount", "sum"))
    return weekly, frame, dropped


def import_csv(file_name, content, exclude_lines, user_id):
    product_ids = set(query_df("select product_id from product")["product_id"])
    rows, errors, total = parse_sales_csv(content, product_ids)
    excluded = set(exclude_lines)
    rows = [r for r in rows if r["line"] not in excluded]
    if not rows:
        raise ImportProblem("There are no valid rows to import.")

    file_hash = hashlib.sha256(content.encode("utf-8")).hexdigest()
    earlier = query_df("select file_name, uploaded_at from data_import where file_hash = %s", (file_hash,))
    if not earlier.empty:
        raise ImportProblem(f"This file was already imported on {earlier['uploaded_at'].iloc[0]:%d %b %Y} "
                            f"(as {earlier['file_name'].iloc[0]}).", status=409)

    weekly, used, dropped = to_weekly(rows)
    existing = query_df(
        "select product_id, date from historical_sales_data where product_id = any(%s) and date between %s and %s",
        (list(weekly["product_id"].unique()), weekly["week"].min().date(), weekly["week"].max().date()),
    )
    taken = {(r.product_id, pd.Timestamp(r.date)) for r in existing.itertuples()}
    fresh = weekly[[(p, w) not in taken for p, w in zip(weekly["product_id"], weekly["week"])]]
    if fresh.empty:
        raise ImportProblem("Every week in this file is already in the database, so nothing was added.")

    saved_keys = set(zip(fresh["product_id"], fresh["week"]))
    saved_rows = int(sum((p, w) in saved_keys for p, w in zip(used["product_id"], used["week"])))
    failed = total - saved_rows
    import_id = f"IMP-{uuid.uuid4().hex[:10].upper()}"
    status = STATUS_DONE if failed == 0 else STATUS_PARTIAL

    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "insert into data_import (import_id, uploaded_by, file_name, file_hash, file_type, total_records, "
                "successful_records, failed_records, import_status, uploaded_at) "
                "values (%s, %s, %s, %s, %s, %s, %s, %s, %s, now())",
                (import_id, user_id, file_name, file_hash, FILE_TYPE, total, saved_rows, failed, status),
            )
            cur.executemany(
                "insert into historical_sales_data (data_id, product_id, import_id, date, quantity_sold, sales_amount, source) "
                "values (%s, %s, %s, %s, %s, %s, %s) on conflict (product_id, date) do nothing",
                [(f"SD-{uuid.uuid4().hex[:12].upper()}", r.product_id, import_id, r.week.date(),
                  int(r.quantity), float(r.amount), SOURCE) for r in fresh.itertuples()],
            )
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    return {
        "import_id": import_id, "file_name": file_name, "status": status,
        "total_records": total, "successful_records": saved_rows, "failed_records": failed,
        "weeks_added": int(fresh["week"].nunique()), "rows_added": len(fresh),
        "weeks_already_there": int(len(weekly) - len(fresh)),
        "partial_week_skipped": str(dropped.date()) if dropped is not None else None,
        "first_week": str(fresh["week"].min().date()), "last_week": str(fresh["week"].max().date()),
    }


def list_imports(limit=20):
    frame = query_df(
        "select import_id, file_name, total_records, successful_records, failed_records, import_status, uploaded_at "
        "from data_import order by uploaded_at desc limit %s", (limit,))
    frame["uploaded_at"] = frame["uploaded_at"].astype(str)
    return frame.to_dict("records")


def sales_summary():
    row = query_df("select count(*) as records, count(distinct product_id) as products, "
                   "min(date) as first_week, max(date) as last_week from historical_sales_data").iloc[0]
    return {"records": int(row["records"]), "products": int(row["products"]),
            "first_week": str(row["first_week"]), "last_week": str(row["last_week"])}