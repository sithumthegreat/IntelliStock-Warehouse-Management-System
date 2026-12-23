package com.intellistock.backend.forecasting.dto;

import java.time.LocalTime;

public record ForecastScheduleRequest(
    String frequency,
    LocalTime scheduledTime,
    String timezone,
    boolean active
) {}