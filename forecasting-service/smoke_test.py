import logging
import warnings

import numpy as np
import pandas as pd
import xgboost as xgb
from prophet import Prophet

warnings.filterwarnings("ignore")
logging.getLogger("cmdstanpy").setLevel(logging.ERROR)

# 24 weekly points, similar in size to SKU-1001 (about 324 units a week)
rng = np.random.default_rng(1)
dates = pd.date_range("2026-06-01", periods=24, freq="7D")
y = (324 + np.arange(24) * 3 + rng.normal(0, 25, 24)).round()
df = pd.DataFrame({"ds": dates, "y": y})

# Prophet: learn a trend from the first 20 weeks, predict the next 4
model = Prophet(yearly_seasonality=False, weekly_seasonality=False, daily_seasonality=False)
model.fit(df.iloc[:20])
forecast = model.predict(model.make_future_dataframe(4, freq="7D"))
print("Prophet forecast:", forecast["yhat"].tail(4).round().tolist(), "| actual:", y[20:].tolist())

# XGBoost: predict a week from the previous 3 weeks
X = np.array([y[i - 3:i] for i in range(3, 20)])
target = y[3:20]
booster = xgb.XGBRegressor(n_estimators=60, max_depth=2, learning_rate=0.1).fit(X, target)
print("XGBoost next week:", round(float(booster.predict(np.array([y[17:20]]))[0])))