
package com.intellistock.backend.forecasting.dto;

import java.time.OffsetDateTime;

public record ForecastRunHistoryDto(
    String runId,
    String modelName,
    String modelVersion,
    OffsetDateTime runDate,
    Integer forecastHorizon,
    String triggerType,
    String runStatus,
    Long forecastCount,
    String initiatedBy
) {}
