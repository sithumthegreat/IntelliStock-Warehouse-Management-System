
package com.intellistock.backend.forecasting.dto;

import java.time.LocalDate;

public record ForecastDetailDto(
    String forecastId,
    String productId,
    String productName,
    String category,
    String unit,
    String periodType,
    LocalDate forecastDate,
    LocalDate periodStart,
    LocalDate periodEnd,
    Integer forecastHorizon,
    Double predictedDemand,
    Double lowerBound,
    Double upperBound,
    Double confidenceScore,
    String status,
    Double actualQuantity,
    Double mae,
    Double rmse,
    Double mape
) {}
