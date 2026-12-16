package com.intellistock.backend.simulation.controller;

import com.intellistock.backend.simulation.dto.CreateScenarioRequest;
import com.intellistock.backend.simulation.dto.WhatIfScenarioDto;
import com.intellistock.backend.simulation.service.WhatIfScenarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/scenarios")
@RequiredArgsConstructor
public class WhatIfScenarioController {

    private final WhatIfScenarioService scenarioService;

    @GetMapping
    public List<WhatIfScenarioDto> listScenarios() {
        return scenarioService.getAllScenarios();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WhatIfScenarioDto createScenario(@Valid @RequestBody CreateScenarioRequest request) {
        return scenarioService.createScenario(request);
    }
}