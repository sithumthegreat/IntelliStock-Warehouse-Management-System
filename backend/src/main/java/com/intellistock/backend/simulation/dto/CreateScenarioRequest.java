package com.intellistock.backend.simulation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record CreateScenarioRequest(
    @NotBlank String scenarioName,
    String description,
    String productId,
    @NotNull Integer demandChangePercent,
    @NotNull Integer leadTimeChangeDays,
    @NotNull Integer serviceLevelPercent,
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