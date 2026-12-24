package com.intellistock.backend.simulation.dto;

import java.time.OffsetDateTime;
import java.util.List;

public record WhatIfScenarioDto(
    String scenarioId,
    String scenarioName,
    String description,
    String createdBy,
    boolean isArchived,
    OffsetDateTime createdAt,
    List<ScenarioParameterDto> parameters,
    List<ScenarioResultDto> results
) {}