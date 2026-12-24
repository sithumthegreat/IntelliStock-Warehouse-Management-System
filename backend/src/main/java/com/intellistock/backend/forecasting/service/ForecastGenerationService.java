
package com.intellistock.backend.forecasting.service;

import com.intellistock.backend.forecasting.dto.PythonForecastRequest;
import com.intellistock.backend.forecasting.dto.PythonForecastResponse;
import com.intellistock.backend.forecasting.entity.*;
import com.intellistock.backend.forecasting.repository.*;
import com.intellistock.backend.inventory.entity.Product;
import com.intellistock.backend.inventory.repository.ProductRepository;
import com.intellistock.backend.shared.entity.User;
import com.intellistock.backend.shared.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ForecastGenerationService {

    private static final String MODEL_NAME = "Adaptive Ensemble Forecaster";
    private static final String MODEL_VERSION = "v1.0.0";

    private final HistoricalSalesDataRepository salesRepository;
    private final ForecastModelRepository modelRepository;
    private final ForecastRunRepository runRepository;
    private final ForecastRepository forecastRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final PythonForecastingService pythonForecastingService;
    private final BusinessEventRepository businessEventRepository;
    private final BusinessEventProductRepository businessEventProductRepository;

    @Transactional
    public PythonForecastResponse generateForecast(
            int months,
            String externalAuthId,
            String name,
            String email) {

        User initiatedBy = resolveUser(
                externalAuthId,
                name,
                email
        );

        return generateForecastForUser(
                months, initiatedBy, "MANUAL", null
        );
    }

    @Transactional
    public PythonForecastResponse generateScheduledForecast(
            int months,
            User initiatedBy,
            String scheduleId) {

        return generateForecastForUser(
                months, initiatedBy, "SCHEDULED", scheduleId
        );
    }

    private PythonForecastResponse generateForecastForUser(
            int months,
            User initiatedBy,
            String triggerType,
            String scheduleId) {

        if (months < 1 || months > 12) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Forecast horizon must be between 1 and 12 months."
            );
        }


        List<HistoricalSalesData> records =
                salesRepository.findAllByOrderByDateAsc();

        if (records.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No historical sales data is available."
            );
        }

        LocalDate trainingStart = records.stream()
                .map(HistoricalSalesData::getDate)
                .min(LocalDate::compareTo)
                .orElseThrow();

        List<PythonForecastRequest.SaleRow> sales = records.stream()
                .map(record -> new PythonForecastRequest.SaleRow(
                        record.getProductId(),
                        record.getDate(),
                        record.getQuantitySold().doubleValue()
                ))
                .toList();

        List<PythonForecastRequest.BusinessEventRow> businessEvents =
                businessEventRepository.findAll().stream()
                        .map(event -> {
                            PythonForecastRequest.BusinessEventRow eventRow =
                                    new PythonForecastRequest.BusinessEventRow();

                            eventRow.setEventId(event.getEventId());
                            eventRow.setEventType(event.getEventType());
                            eventRow.setName(event.getDescription());
                            eventRow.setStartDate(event.getStartDate());
                            eventRow.setEndDate(event.getEndDate());
                            eventRow.setImpactFactor(event.getImpactFactor());

                            List<PythonForecastRequest.ProductImpactRow> productImpacts =
                                    businessEventProductRepository
                                            .findByEventId(event.getEventId())
                                            .stream()
                                            .map(record -> {
                                                PythonForecastRequest.ProductImpactRow impact =
                                                        new PythonForecastRequest.ProductImpactRow();

                                                impact.setProductId(record.getProductId());
                                                impact.setImpactFactor(record.getProductImpactFactor());

                                                return impact;
                                            })
                                            .toList();

                            eventRow.setProductImpacts(productImpacts);
                            return eventRow;
                        })
                        .toList();

        PythonForecastRequest request =
                new PythonForecastRequest(sales, months, null);

        request.setEvents(businessEvents);

        OffsetDateTime startedAt = OffsetDateTime.now(ZoneOffset.UTC);

        PythonForecastResponse result =
                pythonForecastingService.generateForecast(request);

        if (result.getForecasts() == null ||
                result.getForecasts().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "The forecasting engine returned no predictions."
            );
        }

        if (result.getAsOf() == null || result.getLastDataWeek() == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "The forecasting engine returned incomplete date metadata."
            );
        }

        ForecastModel model = modelRepository
                .findByModelName(MODEL_NAME)
                .orElseGet(this::createEnsembleModel);

        ForecastRun run = new ForecastRun();
        run.setRunId("RUN-" + UUID.randomUUID());
        run.setModel(model);
        run.setInitiatedBy(initiatedBy);
        run.setModelVersion(MODEL_VERSION);
        run.setTrainingStartDate(trainingStart);
        run.setTrainingEndDate(LocalDate.parse(result.getLastDataWeek()));
        run.setRunDate(startedAt);
        run.setForecastHorizon(months);
        run.setTriggerType(triggerType);
        run.setScheduleId(scheduleId);
        run.setRunStatus("RUNNING");
        run.setStartedAt(startedAt);
        run.setParametersUsed(buildRunParameters(result, months));

        run = runRepository.save(run);

        List<String> productIds = result.getForecasts().stream()
                .map(PythonForecastResponse.ForecastRow::getProductId)
                .distinct()
                .toList();

        Map<String, Product> products =
                productRepository.findAllById(productIds).stream()
                        .collect(Collectors.toMap(
                                Product::getProductId,
                                Function.identity()
                        ));
                        Map<String, String> productNames = products.values().stream()
        .collect(Collectors.toMap(
                Product::getProductId,
                Product::getProductName
        ));

result.setProductNames(productNames);
        List<Forecast> forecasts = new ArrayList<>();
        LocalDate forecastDate = LocalDate.parse(result.getAsOf());

        for (PythonForecastResponse.ForecastRow row :
                result.getForecasts()) {

            Product product = products.get(row.getProductId());

            if (product == null) {
                throw new ResponseStatusException(
                        HttpStatus.UNPROCESSABLE_ENTITY,
                        "Unknown product returned by forecasting engine: "
                                + row.getProductId()
                );
            }

            Forecast forecast = new Forecast();
            forecast.setForecastId("FC-" + UUID.randomUUID());
            forecast.setProduct(product);
            forecast.setForecastRun(run);
            forecast.setForecastDate(LocalDate.parse(row.getPeriodStart()));
            forecast.setPeriodType("MONTHLY");
            forecast.setForecastHorizon(months);
            forecast.setPeriodStart(LocalDate.parse(row.getPeriodStart()));
            forecast.setPeriodEnd(LocalDate.parse(row.getPeriodEnd()));
            forecast.setPredictedDemand(row.getPredictedDemand());
            forecast.setLowerBound(row.getLowerBound());
            forecast.setUpperBound(row.getUpperBound());
            forecast.setConfidenceScore(row.getConfidenceScore());
            forecast.setStatus("PENDING");

            forecasts.add(forecast);
        }

        forecastRepository.saveAll(forecasts);

        run.setRunStatus("COMPLETED");
        run.setCompletedAt(OffsetDateTime.now(ZoneOffset.UTC));
        runRepository.save(run);

        return result;
    }

    private User resolveUser(
            String externalAuthId,
            String name,
            String email) {

        if (externalAuthId == null || externalAuthId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authenticated user ID is missing."
            );
        }

        return userRepository.findByExternalAuthId(externalAuthId)
                .orElseGet(() -> {

                    if (email == null || email.isBlank()) {
                        throw new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Email claim is missing from the Keycloak token."
                        );
                    }

                    if (userRepository.existsByEmail(email)) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "This email is already linked to another user."
                        );
                    }

                    User user = new User();
                    user.setUserId("USR-" + UUID.randomUUID());
                    user.setExternalAuthId(externalAuthId);
                    user.setName(
                            name != null && !name.isBlank()
                                    ? name
                                    : email
                    );
                    user.setEmail(email);
                    user.setStatus("ACTIVE");
                    user.setCreatedAt(OffsetDateTime.now(ZoneOffset.UTC));

                    return userRepository.save(user);
                });
    }

    private ForecastModel createEnsembleModel() {
        ForecastModel model = new ForecastModel();
        model.setModelId("MOD-" + UUID.randomUUID());
        model.setModelName(MODEL_NAME);
        model.setModelType("ADAPTIVE_ENSEMBLE");
        model.setModelVersion(MODEL_VERSION);
        model.setParameters(Map.of(
                "engine", "Python",
                "strategy", "Product-specific adaptive model blending"
        ));

        return modelRepository.save(model);
    }

    private Map<String, Object> buildRunParameters(
            PythonForecastResponse result, int months) {

        Map<String, Object> parameters = new LinkedHashMap<>();
        parameters.put("forecast_horizon_months", months);
        parameters.put("available_models", result.getModels());
        parameters.put("blend_weights", result.getBlendWeights());
        parameters.put("backtest", result.getBacktest());
        parameters.put("error_by_week", result.getErrorByWeek());
        parameters.put("weeks_ahead", result.getWeeksAhead());
        parameters.put("notes", result.getNotes());

        Map<String, String> productModelMix = new LinkedHashMap<>();

        for (PythonForecastResponse.ForecastRow row : result.getForecasts()) {
            productModelMix.put(
                    row.getProductId() + "_" + row.getPeriodStart(),
                    row.getModelMix()
            );
        }

        parameters.put("product_model_mix", productModelMix);

        return parameters;
    }
}
