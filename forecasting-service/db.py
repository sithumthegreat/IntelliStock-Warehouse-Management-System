"""Database access for the forecasting service (reads from Neon)."""
import os
import time

import pandas as pd

try:  # reads DATABASE_URL from forecasting-service/.env if python-dotenv is installed
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

try:
    import psycopg as pg  # psycopg 3
except ImportError:
    import psycopg2 as pg  # psycopg2 / psycopg2-binary


def get_connection(retries: int = 3):
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise RuntimeError("DATABASE_URL is not set. Put it in forecasting-service/.env")
    for attempt in range(1, retries + 1):
        try:
            # Neon can be asleep after a quiet period, so the first connection may be slow
            return pg.connect(url, connect_timeout=30)
        except pg.OperationalError:
            if attempt == retries:
                raise
            time.sleep(3)


def query_df(sql: str, params=None) -> pd.DataFrame:
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            columns = [c[0] for c in cur.description]
            return pd.DataFrame(cur.fetchall(), columns=columns)
    finally:
        conn.close()


def load_sales() -> pd.DataFrame:
    """Weekly sales per product, with columns: product_id, week, quantity."""
    sales = query_df(
        "select product_id, date as week, quantity_sold as quantity "
        "from historical_sales_data order by product_id, date"
    )
    sales["week"] = pd.to_datetime(sales["week"])
    sales["quantity"] = sales["quantity"].astype(float)
    return sales

def load_products() -> pd.DataFrame:
    return query_df("select product_id, product_name from product order by product_id")


def default_user_id() -> str:
    """Who an import is recorded against until Keycloak tells us who is logged in."""
    configured = os.environ.get("IMPORT_USER_ID")
    if configured:
        return configured
    users = query_df("select user_id from users order by created_at limit 1")
    if users.empty:
        raise RuntimeError("The users table is empty, so an import cannot be linked to a user.")
    return users["user_id"].iloc[0]