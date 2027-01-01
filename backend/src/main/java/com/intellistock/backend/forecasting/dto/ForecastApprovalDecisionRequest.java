package com.intellistock.backend.forecasting.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ForecastApprovalDecisionRequest {

    private String decision;
    private String comments;
}