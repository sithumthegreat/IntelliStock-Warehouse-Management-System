"""The forecasting service. Start it with:  python -m uvicorn app:app --reload --port 8000"""
from datetime import date

import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import imports
from engine.pipeline import run_pipeline

app = FastAPI(title="IntelliStock forecasting service")

app.add_middleware(  # development only: lets the React app on port 5173 call this service directly
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class SaleRow(BaseModel):
    product_id: str
    date: date
    quantity: float = Field(ge=0)


class ForecastRequest(BaseModel):
    sales: list[SaleRow] = Field(min_length=1)
    months: int = Field(default=3, ge=1, le=12)
    as_of: date | None = None


def _run(sales: pd.DataFrame, months: int, as_of):
    try:
        return run_pipeline(sales, months, as_of)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/forecast")
def forecast(request: ForecastRequest):
    """Forecast from sales sent in the request. This is the endpoint Spring Boot will call."""
    frame = pd.DataFrame([row.model_dump() for row in request.sales]).rename(columns={"date": "week"})
    frame["week"] = pd.to_datetime(frame["week"])
    return _run(frame, request.months, request.as_of)


@app.post("/forecast/from-database")
def forecast_from_database(months: int = 3, as_of: date | None = None):
    """Development shortcut: read the sales straight from Neon instead of receiving them."""
    from db import load_sales, query_df

    result = _run(load_sales(), months, as_of)
    try:  # the product names, so the screens can show "Organic Green Tea" instead of "SKU-1002"
        names = query_df("select product_id, product_name from product")
        result["product_names"] = dict(zip(names["product_id"], names["product_name"]))
    except Exception:
        result["product_names"] = {}
    return result


# ---- Importing sales data (a temporary home for this until Spring Boot takes over) ----
class ImportRequest(BaseModel):
    file_name: str = Field(min_length=1)
    content: str = Field(min_length=1)
    exclude_lines: list[int] = []


@app.get("/products")
def products():
    from db import load_products

    return load_products().to_dict("records")


@app.get("/sales/summary")
def sales_summary():
    return imports.sales_summary()


@app.get("/imports")
def import_history(limit: int = 20):
    return imports.list_imports(limit)


@app.post("/imports")
def create_import(request: ImportRequest):
    from db import default_user_id

    try:
        return imports.import_csv(request.file_name, request.content, request.exclude_lines, default_user_id())
    except imports.ImportProblem as problem:
        raise HTTPException(status_code=problem.status, detail=str(problem)) from problem