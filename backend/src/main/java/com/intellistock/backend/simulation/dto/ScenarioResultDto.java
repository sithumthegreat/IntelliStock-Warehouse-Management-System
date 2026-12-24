package com.intellistock.backend.simulation.dto;

public record ScenarioResultDto(
    String resultId,
    String productId,
    Double simulatedHoldingCost,
    Double simulatedShortageCost,
    Double simulatedProcurementCost,
    Double simulatedTotalCost,
    Double stockoutRiskScore
) {}