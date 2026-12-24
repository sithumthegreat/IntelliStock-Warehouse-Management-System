package com.intellistock.backend.forecasting.dto;

import java.time.LocalTime;
import java.time.OffsetDateTime;

public record ForecastScheduleDto(
    String scheduleId,
    String frequency,
    LocalTime scheduledTime,
    String timezone,
    boolean active,
    OffsetDateTime lastRunAt,
    OffsetDateTime nextRunAt,
    String modelName,
    String createdBy
) {}