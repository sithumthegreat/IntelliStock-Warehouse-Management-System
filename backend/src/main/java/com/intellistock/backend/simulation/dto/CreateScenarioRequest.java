package com.intellistock.backend.simulation.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CreateScenarioRequest(
    @NotBlank(message = "Scenario name is required")
    @Size(max = 120, message = "Scenario name must not exceed 120 characters")
    String scenarioName,

    @Size(max = 500, message = "Description must not exceed 500 characters")
    String description,

    String productId,

    @NotNull(message = "Demand change percent is required")
    @Min(value = -90, message = "Demand change cannot be less than -90%")
    @Max(value = 300, message = "Demand change cannot exceed 300%")
    Integer demandChangePercent,

    @NotNull(message = "Lead time change days is required")
    @Min(value = -30, message = "Lead time change cannot be less than -30 days")
    @Max(value = 90, message = "Lead time change cannot exceed 90 days")
    Integer leadTimeChangeDays,

    List<CreateScenarioResultItem> results
) {
    public record CreateScenarioResultItem(
        String productId,
        double simulatedHoldingCost,
        double simulatedShortageCost,
        double simulatedProcurementCost,
        double simulatedTotalCost,
        Double stockoutRiskScore
    ) {}
}