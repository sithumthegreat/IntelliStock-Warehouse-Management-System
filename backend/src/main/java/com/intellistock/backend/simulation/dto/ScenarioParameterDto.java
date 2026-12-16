package com.intellistock.backend.simulation.dto;

public record ScenarioParameterDto(
    String parameterId,
    String productId,
    String parameterName,
    Double baselineValue,
    Double simulatedValue
) {}