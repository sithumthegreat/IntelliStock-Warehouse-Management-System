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
    database_url = os.environ.get("DATABASE_URL")
    db_user = os.environ.get("NEON_DB_USER")
    db_password = os.environ.get("NEON_DB_PASSWORD")

    if not database_url:
        raise RuntimeError("DATABASE_URL is not set.")

    if not db_user or not db_password:
        raise RuntimeError("NEON_DB_USER or NEON_DB_PASSWORD is missing.")

    # Remove JDBC prefix if it exists
    database_url = database_url.replace(
        "jdbc:postgresql://", "postgresql://", 1
    )

    # Add credentials to the PostgreSQL URL
    from urllib.parse import quote

    credentials = f"{quote(db_user, safe='')}:{quote(db_password, safe='')}@"

    database_url = database_url.replace(
        "postgresql://", f"postgresql://{credentials}", 1
    )

    for attempt in range(1, retries + 1):
        try:
            return pg.connect(database_url, connect_timeout=30)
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