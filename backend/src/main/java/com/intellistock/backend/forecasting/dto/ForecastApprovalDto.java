package com.intellistock.backend.forecasting.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;
import java.time.OffsetDateTime;

@Getter
@AllArgsConstructor
public class ForecastApprovalDto {

    private String approvalId;
    private String forecastId;
    private String productId;
    private String runId;
    private LocalDate forecastDate;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    private Double predictedDemand;
    private Double lowerBound;
    private Double upperBound;
    private Double confidenceScore;
    private String forecastStatus;
    private String approvalStatus;
    private String comments;
    private OffsetDateTime reviewedAt;
    private String reviewedBy;
}