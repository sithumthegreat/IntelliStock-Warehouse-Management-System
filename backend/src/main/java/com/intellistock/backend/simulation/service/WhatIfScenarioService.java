package com.intellistock.backend.simulation.service;

import com.intellistock.backend.inventory.entity.Product;
import com.intellistock.backend.inventory.repository.ProductRepository;
import com.intellistock.backend.shared.entity.User;
import com.intellistock.backend.shared.repository.UserRepository;
import com.intellistock.backend.simulation.dto.*;
import com.intellistock.backend.simulation.entity.*;
import com.intellistock.backend.simulation.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WhatIfScenarioService {

    private final WhatIfScenarioRepository scenarioRepository;
    private final ScenarioParameterRepository parameterRepository;
    private final ScenarioResultRepository resultRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<WhatIfScenarioDto> getAllScenarios() {
        return scenarioRepository.findAllByOrderByCreatedAtDesc().stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    public WhatIfScenarioDto createScenario(CreateScenarioRequest request) {
        User creator = userRepository.findById("USR-001")
            .orElseGet(() -> userRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("No users exist in database")));

        String scenarioId = nextId("SIM-", scenarioRepository.findAll().stream()
            .map(WhatIfScenario::getScenarioId).toList());

        WhatIfScenario scenario = new WhatIfScenario();
        scenario.setScenarioId(scenarioId);
        scenario.setCreatedBy(creator);
        scenario.setScenarioName(request.scenarioName().trim());
        scenario.setDescription(request.description());
        scenario.setCreatedAt(OffsetDateTime.now());
        scenarioRepository.save(scenario);

        Product targetProduct = (request.productId() != null && !request.productId().equals("all"))
            ? productRepository.findById(request.productId()).orElse(null)
            : null;

        List<String> existingParamIds = new ArrayList<>(parameterRepository.findAll().stream()
            .map(ScenarioParameter::getParameterId).toList());

        saveParam(scenario, targetProduct, "DEMAND_MULTIPLIER", 1.0,
            1.0 + (request.demandChangePercent() / 100.0), existingParamIds);
        saveParam(scenario, targetProduct, "LEAD_TIME_CHANGE_DAYS", 0.0,
            request.leadTimeChangeDays().doubleValue(), existingParamIds);
        saveParam(scenario, targetProduct, "SERVICE_LEVEL_PERCENT", 95.0,
            request.serviceLevelPercent().doubleValue(), existingParamIds);

        if (request.results() != null) {
            List<String> existingResultIds = new ArrayList<>(resultRepository.findAll().stream()
                .map(ScenarioResult::getResultId).toList());

            for (CreateScenarioRequest.CreateScenarioResultItem item : request.results()) {
                String resId = nextId("RES-", existingResultIds);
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

    private void saveParam(
        WhatIfScenario scenario,
        Product product,
        String name,
        double baseline,
        double simulated,
        List<String> existingIds
    ) {
        String paramId = nextId("PRM-", existingIds);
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
                } catch (NumberFormatException ignored) {}
            }
        }
        return String.format("%s%03d", prefix, max + 1);
    }
}