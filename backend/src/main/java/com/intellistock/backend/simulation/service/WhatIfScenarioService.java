package com.intellistock.backend.simulation.service;

import com.intellistock.backend.inventory.entity.Product;
import com.intellistock.backend.inventory.repository.ProductRepository;
import com.intellistock.backend.shared.entity.User;
import com.intellistock.backend.shared.repository.UserRepository;
import com.intellistock.backend.simulation.dto.*;
import com.intellistock.backend.simulation.entity.*;
import com.intellistock.backend.simulation.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WhatIfScenarioService {

    private static final String DEFAULT_CREATOR_USER_ID = "USR-001";
    private static final String ALL_PRODUCTS_KEY = "all";
    private static final String SCENARIO_ID_PREFIX = "SIM-";
    private static final String PARAM_ID_PREFIX = "PRM-";
    private static final String RESULT_ID_PREFIX = "RES-";
    private static final String PARAM_DEMAND_MULTIPLIER = "DEMAND_MULTIPLIER";
    private static final String PARAM_LEAD_TIME_CHANGE_DAYS = "LEAD_TIME_CHANGE_DAYS";
    private static final double BASELINE_DEMAND_MULTIPLIER = 1.0;
    private static final double BASELINE_LEAD_TIME_CHANGE = 0.0;
    private static final double PERCENT_DIVISOR = 100.0;

    private final WhatIfScenarioRepository scenarioRepository;
    private final ScenarioParameterRepository parameterRepository;
    private final ScenarioResultRepository resultRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    /**
     * Returns all products available in the database for the simulator dropdown.
     */
    @Transactional(readOnly = true)
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    /**
     * Retrieves saved scenarios filtered by archive state, newest first.
     */
    @Transactional(readOnly = true)
    public List<WhatIfScenarioDto> getScenarios(boolean archived) {
        return scenarioRepository.findByIsArchivedOrderByCreatedAtDesc(archived).stream()
            .map(this::toDto)
            .toList();
    }

    /**
     * Persists a new what-if scenario along with its parameters and projected results.
     */
    @Transactional
    public WhatIfScenarioDto createScenario(CreateScenarioRequest request) {
        User creator = userRepository.findById(DEFAULT_CREATOR_USER_ID)
            .orElseGet(() -> userRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "No users exist in database")));

        String scenarioId = nextId(SCENARIO_ID_PREFIX, scenarioRepository.findAll().stream()
            .map(WhatIfScenario::getScenarioId).toList());

        WhatIfScenario scenario = new WhatIfScenario();
        scenario.setScenarioId(scenarioId);
        scenario.setCreatedBy(creator);
        scenario.setScenarioName(request.scenarioName().trim());
        scenario.setDescription(request.description());
        scenario.setArchived(false);
        scenario.setCreatedAt(OffsetDateTime.now());
        scenarioRepository.save(scenario);

        Product targetProduct = (request.productId() != null && !ALL_PRODUCTS_KEY.equals(request.productId()))
            ? productRepository.findById(request.productId()).orElse(null)
            : null;

        List<String> existingParamIds = new ArrayList<>(parameterRepository.findAll().stream()
            .map(ScenarioParameter::getParameterId).toList());

        saveParam(scenario, targetProduct, PARAM_DEMAND_MULTIPLIER, BASELINE_DEMAND_MULTIPLIER,
            BASELINE_DEMAND_MULTIPLIER + (request.demandChangePercent() / PERCENT_DIVISOR), existingParamIds);
        saveParam(scenario, targetProduct, PARAM_LEAD_TIME_CHANGE_DAYS, BASELINE_LEAD_TIME_CHANGE,
            request.leadTimeChangeDays().doubleValue(), existingParamIds);

        if (request.results() != null) {
            List<String> existingResultIds = new ArrayList<>(resultRepository.findAll().stream()
                .map(ScenarioResult::getResultId).toList());

            for (CreateScenarioRequest.CreateScenarioResultItem item : request.results()) {
                String resId = nextId(RESULT_ID_PREFIX, existingResultIds);
                existingResultIds.add(resId);

                ScenarioResult res = new ScenarioResult();
                res.setResultId(resId);
                res.setScenario(scenario);
                res.setProduct(item.productId() != null
                    ? productRepository.findById(item.productId()).orElse(null)
                    : null);
                res.setSimulatedHoldingCost(item.simulatedHoldingCost());
                res.setSimulatedShortageCost(item.simulatedShortageCost());
                res.setSimulatedProcurementCost(item.simulatedProcurementCost());
                res.setSimulatedTotalCost(item.simulatedTotalCost());
                res.setStockoutRiskScore(item.stockoutRiskScore());
                resultRepository.save(res);
            }
        }

        return toDto(scenario);
    }

    /**
     * Archives or restores a saved scenario without deleting historical data.
     */
    @Transactional
    public WhatIfScenarioDto setArchived(String scenarioId, boolean archived) {
        WhatIfScenario scenario = scenarioRepository.findById(scenarioId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Scenario not found: " + scenarioId));

        scenario.setArchived(archived);
        return toDto(scenarioRepository.save(scenario));
    }

    /**
     * Permanently deletes a scenario along with its parameters and results.
     */
    @Transactional
    public void deleteScenario(String scenarioId) {
        WhatIfScenario scenario = scenarioRepository.findById(scenarioId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Scenario not found: " + scenarioId));

        parameterRepository.deleteAll(parameterRepository.findByScenarioScenarioId(scenarioId));
        resultRepository.deleteAll(resultRepository.findByScenarioScenarioId(scenarioId));
        scenarioRepository.delete(scenario);
    }

    private void saveParam(
        WhatIfScenario scenario,
        Product product,
        String name,
        double baseline,
        double simulated,
        List<String> existingIds
    ) {
        String paramId = nextId(PARAM_ID_PREFIX, existingIds);
        existingIds.add(paramId);

        ScenarioParameter param = new ScenarioParameter();
        param.setParameterId(paramId);
        param.setScenario(scenario);
        param.setProduct(product);
        param.setParameterName(name);
        param.setBaselineValue(baseline);
        param.setSimulatedValue(simulated);
        parameterRepository.save(param);
    }

    private WhatIfScenarioDto toDto(WhatIfScenario scenario) {
        List<ScenarioParameterDto> params = parameterRepository
            .findByScenarioScenarioId(scenario.getScenarioId()).stream()
            .map(p -> new ScenarioParameterDto(
                p.getParameterId(),
                p.getProduct() != null ? p.getProduct().getProductId() : null,
                p.getParameterName(),
                p.getBaselineValue(),
                p.getSimulatedValue()
            )).toList();

        List<ScenarioResultDto> results = resultRepository
            .findByScenarioScenarioId(scenario.getScenarioId()).stream()
            .map(r -> new ScenarioResultDto(
                r.getResultId(),
                r.getProduct() != null ? r.getProduct().getProductId() : null,
                r.getSimulatedHoldingCost(),
                r.getSimulatedShortageCost(),
                r.getSimulatedProcurementCost(),
                r.getSimulatedTotalCost(),
                r.getStockoutRiskScore()
            )).toList();

        return new WhatIfScenarioDto(
            scenario.getScenarioId(),
            scenario.getScenarioName(),
            scenario.getDescription(),
            scenario.getCreatedBy().getUserId(),
            scenario.isArchived(),
            scenario.getCreatedAt(),
            params,
            results
        );
    }

    private String nextId(String prefix, List<String> existingIds) {
        int max = 0;
        for (String id : existingIds) {
            if (id != null && id.startsWith(prefix)) {
                try {
                    max = Math.max(max, Integer.parseInt(id.substring(prefix.length())));
                } catch (NumberFormatException ignored) {
                    // Skip non-numeric suffixes when computing the next sequential ID
                }
            }
        }
        return String.format("%s%03d", prefix, max + 1);
    }
}