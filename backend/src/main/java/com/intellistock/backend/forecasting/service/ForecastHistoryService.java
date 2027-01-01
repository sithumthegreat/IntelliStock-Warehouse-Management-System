
package com.intellistock.backend.forecasting.service;

import com.intellistock.backend.forecasting.dto.ForecastDetailDto;
import com.intellistock.backend.forecasting.dto.ForecastRunHistoryDto;
import com.intellistock.backend.forecasting.entity.Forecast;
import com.intellistock.backend.forecasting.entity.ForecastEvaluation;
import com.intellistock.backend.forecasting.entity.ForecastRun;
import com.intellistock.backend.forecasting.repository.ForecastEvaluationRepository;
import com.intellistock.backend.forecasting.repository.ForecastRepository;
import com.intellistock.backend.forecasting.repository.ForecastRunRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ForecastHistoryService {

    private final ForecastRunRepository forecastRunRepository;
    private final ForecastRepository forecastRepository;
    private final ForecastEvaluationRepository evaluationRepository;

    @Transactional(readOnly = true)
    public List<ForecastDetailDto> getApprovedForecasts() {

        return forecastRepository
            .findLatestByStatusPerProductAndPeriod("APPROVED")
            .stream()
            .map(this::toForecastDetailDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ForecastRunHistoryDto> getAllForecastRuns() {

        return forecastRunRepository.findAllByOrderByRunDateDesc()
            .stream()
            .map(run -> new ForecastRunHistoryDto(
                run.getRunId(),
                run.getModel().getModelName(),
                run.getModelVersion(),
                run.getRunDate(),
                run.getForecastHorizon(),
                run.getTriggerType(),
                run.getRunStatus(),
                forecastRepository.countByForecastRun_RunId(run.getRunId()),
                run.getInitiatedBy().getName()
            ))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ForecastDetailDto> getForecastRunDetails(String runId) {

        if (!forecastRunRepository.existsById(runId)) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Forecast run not found."
            );
        }

        List<Forecast> forecasts =
            forecastRepository.findByForecastRun_RunIdOrderByPeriodStartAsc(runId);

        return forecasts.stream()
            .map(this::toForecastDetailDto)
            .toList();
    }

    private ForecastDetailDto toForecastDetailDto(Forecast forecast) {

        ForecastEvaluation evaluation =
            evaluationRepository
                .findByForecast_ForecastId(forecast.getForecastId())
                .orElse(null);

        return new ForecastDetailDto(
            forecast.getForecastId(),
            forecast.getProduct().getProductId(),
            forecast.getProduct().getProductName(),
            forecast.getProduct().getCategory(),
            forecast.getProduct().getUnit(),
            forecast.getPeriodType(),
            forecast.getForecastDate(),
            forecast.getPeriodStart(),
            forecast.getPeriodEnd(),
            forecast.getForecastHorizon(),
            forecast.getPredictedDemand(),
            forecast.getLowerBound(),
            forecast.getUpperBound(),
            forecast.getConfidenceScore(),
            forecast.getStatus(),
            evaluation != null ? evaluation.getActualQuantity() : null,
            evaluation != null ? evaluation.getMae() : null,
            evaluation != null ? evaluation.getRmse() : null,
            evaluation != null ? evaluation.getMape() : null
        );
    }
}
