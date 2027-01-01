"""The forecasting service. Start it with: python -m uvicorn app:app --reload --port 8000"""

from datetime import date

import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import imports
from engine.pipeline import run_pipeline, to_weekly
from engine.backtest import to_wide, run_backtest, choose_blend
from engine.models import build_models
from engine.monthly import weeks_needed
from engine.explainability import explain_ensemble_monthly_prediction

app = FastAPI(title="IntelliStock forecasting service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class SaleRow(BaseModel):
    product_id: str
    date: date
    quantity: float = Field(ge=0)


class ProductImpactRow(BaseModel):
    product_id: str
    impact_factor: float = Field(gt=0)


class BusinessEventRow(BaseModel):
    event_id: str
    event_type: str
    name: str
    start_date: date
    end_date: date
    impact_factor: float = Field(gt=0)
    product_impacts: list[ProductImpactRow] = Field(default_factory=list)


class ForecastRequest(BaseModel):
    sales: list[SaleRow] | None = None
    months: int = Field(default=3, ge=1, le=12)
    as_of: date | None = None
    events: list[BusinessEventRow] = Field(default_factory=list)


class ExplainRequest(BaseModel):
    sales: list[SaleRow] | None = None
    product_id: str = Field(min_length=1)
    month_start: date
    as_of: date | None = None

def _run(sales: pd.DataFrame, months: int, as_of, events=None):
    try:
        return run_pipeline(sales, months, as_of, events=events or [])
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/forecast")
def forecast(request: ForecastRequest):
    """Forecast from sales and business events sent by Spring Boot."""
    frame = pd.DataFrame(
        [row.model_dump() for row in request.sales]
    ).rename(columns={"date": "week"})

    frame["week"] = pd.to_datetime(frame["week"])

    return _run(
        frame,
        request.months,
        request.as_of,
        request.events,
    )


@app.post("/forecast/from-database")
def forecast_from_database(months: int = 3, as_of: date | None = None):
    """Development shortcut: read sales directly from Neon."""
    from db import load_sales, query_df

    result = _run(load_sales(), months, as_of)

    try:
        names = query_df("select product_id, product_name from product")
        result["product_names"] = dict(
            zip(names["product_id"], names["product_name"])
        )
    except Exception:
        result["product_names"] = {}

    return result


class ImportRequest(BaseModel):
    file_name: str = Field(min_length=1)
    content: str = Field(min_length=1)
    exclude_lines: list[int] = []


@app.post("/explain")
def explain_prediction_endpoint(request: ExplainRequest):
    try:
        if request.sales:
            frame = pd.DataFrame(
                [row.model_dump() for row in request.sales]
            ).rename(columns={"date": "week"})
            frame["week"] = pd.to_datetime(frame["week"])
        else:
            from db import load_sales
            frame = load_sales()

        weekly_sales = to_weekly(frame)
        wide = to_wide(weekly_sales)
        products = list(wide.columns)
        values = wide.to_numpy()

        if request.product_id not in products:
            raise HTTPException(status_code=404, detail="Unknown product_id.")

        month_start = pd.Timestamp(request.month_start)
        if month_start.day != 1:
            raise HTTPException(status_code=422, detail="month_start must be the first day of a month.")

        as_of = pd.Timestamp(request.as_of) if request.as_of else pd.Timestamp.today().normalize()
        month_end = month_start + pd.offsets.MonthEnd(0)

        if month_start <= as_of:
            raise HTTPException(status_code=422, detail="Selected forecast month must be in the future.")

        models = build_models()
        actual, predicted = run_backtest(values, models)
        weights, _ = choose_blend(products, actual, predicted)
        horizon = weeks_needed(wide.index.max(), month_end)

        explanation = explain_ensemble_monthly_prediction(
            values=values,
            history_dates=wide.index,
            products=products,
            product_id=request.product_id,
            models=models,
            weights=weights,
            horizon=horizon,
            first_forecast_week=wide.index.max() + pd.Timedelta(days=7),
            month_start=month_start,
            month_end=month_end,
            max_evals=2 * values.shape[0] + 1,
        )

        return {
            "product_id": request.product_id,
            "month_start": str(month_start.date()),
            "month_end": str(month_end.date()),
            "explanation_scope": "Base adaptive ensemble before business-event adjustments",
            **explanation,
        }

    except HTTPException:
        raise
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error

@app.get("/products")
def products():
    from db import load_products

    return load_products().to_dict("records")


@app.get("/sales/summary")
def sales_summary():
    return imports.sales_summary()


@app.get("/sales/monthly")
def monthly_sales():
    from db import load_sales, load_products

    sales = load_sales()

    if sales.empty:
        return []

    sales["period_start"] = (
        sales["week"].dt.to_period("M").dt.to_timestamp()
    )

    monthly = (
        sales.groupby(["product_id", "period_start"], as_index=False)["quantity"]
        .sum()
    )

    products = load_products()
    monthly = monthly.merge(products, on="product_id", how="left")
    monthly["period_start"] = monthly["period_start"].dt.strftime("%Y-%m-%d")

    return monthly.to_dict("records")

@app.get("/imports")
def import_history(limit: int = 20):
    return imports.list_imports(limit)


@app.post("/imports")
def create_import(request: ImportRequest):
    from db import default_user_id

    try:
        return imports.import_csv(
            request.file_name,
            request.content,
            request.exclude_lines,
            default_user_id(),
        )
    except imports.ImportProblem as problem:
        raise HTTPException(
            status_code=problem.status,
            detail=str(problem),
        ) from problem