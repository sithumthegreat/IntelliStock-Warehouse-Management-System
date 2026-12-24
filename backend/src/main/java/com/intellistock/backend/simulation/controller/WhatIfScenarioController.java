package com.intellistock.backend.simulation.controller;

import com.intellistock.backend.inventory.entity.Product;
import com.intellistock.backend.simulation.dto.CreateScenarioRequest;
import com.intellistock.backend.simulation.dto.WhatIfScenarioDto;
import com.intellistock.backend.simulation.service.WhatIfScenarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/scenarios")
@RequiredArgsConstructor
@PreAuthorize("hasAnyAuthority('ROLE_WAREHOUSE_MANAGER', 'ROLE_ADMINISTRATOR')")
public class WhatIfScenarioController {

    private final WhatIfScenarioService scenarioService;

    @GetMapping
    public List<WhatIfScenarioDto> listScenarios(
            @RequestParam(defaultValue = "false") boolean archived) {
        return scenarioService.getScenarios(archived);
    }

    @GetMapping("/products")
    public List<Product> listProducts() {
        return scenarioService.getAllProducts();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WhatIfScenarioDto createScenario(@Valid @RequestBody CreateScenarioRequest request) {
        return scenarioService.createScenario(request);
    }

    @PatchMapping("/{id}/archive")
    public WhatIfScenarioDto toggleArchive(
            @PathVariable String id,
            @RequestParam(defaultValue = "true") boolean archived) {
        return scenarioService.setArchived(id, archived);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteScenario(@PathVariable String id) {
        scenarioService.deleteScenario(id);
    }
}