package com.intellistock.backend.forecasting.service;

import com.intellistock.backend.forecasting.dto.ForecastApprovalDto;
import com.intellistock.backend.forecasting.entity.Forecast;
import com.intellistock.backend.forecasting.entity.ForecastApproval;
import com.intellistock.backend.forecasting.repository.ForecastApprovalRepository;
import com.intellistock.backend.forecasting.repository.ForecastRepository;
import com.intellistock.backend.forecasting.repository.ForecastRunRepository;
import com.intellistock.backend.shared.entity.User;
import com.intellistock.backend.shared.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ForecastApprovalService {

    private final ForecastRepository forecastRepository;
    private final ForecastApprovalRepository approvalRepository;
    private final ForecastRunRepository forecastRunRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<ForecastApprovalDto> getPendingForecasts() {

        return forecastRepository
                .findByStatusOrderByForecastDateDesc("PENDING")
                .stream()
                .map(forecast -> toDto(forecast, null))
                .toList();
    }

    @Transactional
    public List<ForecastApprovalDto> approvePendingRun(
            String runId,
            String externalAuthId) {

        if (!forecastRunRepository.existsById(runId)) {
            throw new IllegalArgumentException("Forecast run not found.");
        }

        List<Forecast> pendingForecasts = forecastRepository
                .findByForecastRun_RunIdAndStatusOrderByPeriodStartAsc(
                        runId, "PENDING");

        if (pendingForecasts.isEmpty()) {
            throw new IllegalStateException(
                    "This run has no pending forecasts to approve."
            );
        }

        User reviewer = userRepository.findByExternalAuthId(externalAuthId)
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Authenticated user was not found in the system."
                        )
                );

        OffsetDateTime reviewedAt = OffsetDateTime.now();

        List<ForecastApproval> approvals = pendingForecasts.stream()
                .map(forecast -> {
                    ForecastApproval approval = new ForecastApproval();
                    approval.setApprovalId("APP-" + UUID.randomUUID());
                    approval.setForecast(forecast);
                    approval.setReviewedBy(reviewer);
                    approval.setApprovalStatus("APPROVED");
                    approval.setComments(
                            "Approved as part of forecast run " + runId
                    );
                    approval.setReviewedAt(reviewedAt);

                    forecast.setStatus("APPROVED");

                    return approval;
                })
                .toList();

        approvalRepository.saveAll(approvals);
        forecastRepository.saveAll(pendingForecasts);

        return pendingForecasts.stream()
                .map(forecast -> {
                    ForecastApproval approval = approvals.stream()
                            .filter(item -> item.getForecast()
                                    .getForecastId()
                                    .equals(forecast.getForecastId()))
                            .findFirst()
                            .orElseThrow();

                    return toDto(forecast, approval);
                })
                .toList();
    }

    @Transactional
    public ForecastApprovalDto makeDecision(
            String forecastId,
            String decision,
            String comments,
            String externalAuthId) {

        if (decision == null ||
                (!decision.equalsIgnoreCase("APPROVED")
                && !decision.equalsIgnoreCase("REJECTED"))) {
            throw new IllegalArgumentException(
                    "Decision must be APPROVED or REJECTED."
            );
        }

        Forecast forecast = forecastRepository.findByForecastIdForUpdate(forecastId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Forecast not found.")
                );

        if (!"PENDING".equalsIgnoreCase(forecast.getStatus())) {
            throw new IllegalStateException(
                    "Only pending forecasts can be reviewed."
            );
        }

        User reviewer = userRepository.findByExternalAuthId(externalAuthId)
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Authenticated user was not found in the system."
                        )
                );

        String finalDecision = decision.toUpperCase();

        ForecastApproval approval = new ForecastApproval();
        approval.setApprovalId("APP-" + UUID.randomUUID());
        approval.setForecast(forecast);
        approval.setReviewedBy(reviewer);
        approval.setApprovalStatus(finalDecision);
        approval.setComments(comments);
        approval.setReviewedAt(OffsetDateTime.now());

        forecast.setStatus(finalDecision);

        approvalRepository.save(approval);
        forecastRepository.save(forecast);

        return toDto(forecast, approval);
    }


    @Transactional
    public List<ForecastApprovalDto> rejectProductInRun(
            String runId,
            String productId,
            String comments,
            String externalAuthId) {

        if (!forecastRunRepository.existsById(runId)) {
            throw new IllegalArgumentException("Forecast run not found.");
        }

        User reviewer = userRepository.findByExternalAuthId(externalAuthId)
                .orElseThrow(() ->
                        new IllegalStateException(
                                "Authenticated user was not found in the system."
                        )
                );

        List<Forecast> pendingForecasts = forecastRepository
                .findByForecastRun_RunIdAndStatusOrderByPeriodStartAsc(
                        runId, "PENDING"
                )
                .stream()
                .filter(forecast ->
                        forecast.getProduct().getProductId().equals(productId)
                )
                .toList();

        if (pendingForecasts.isEmpty()) {
            throw new IllegalStateException(
                    "No pending forecasts found for this product in this run."
            );
        }

        OffsetDateTime reviewedAt = OffsetDateTime.now();

        List<ForecastApproval> approvals = pendingForecasts.stream()
                .map(forecast -> {
                    ForecastApproval approval = new ForecastApproval();

                    approval.setApprovalId("APP-" + UUID.randomUUID());
                    approval.setForecast(forecast);
                    approval.setReviewedBy(reviewer);
                    approval.setApprovalStatus("REJECTED");
                    approval.setComments(comments);
                    approval.setReviewedAt(reviewedAt);

                    forecast.setStatus("REJECTED");

                    return approval;
                })
                .toList();

        approvalRepository.saveAll(approvals);
        forecastRepository.saveAll(pendingForecasts);

        return pendingForecasts.stream()
                .map(forecast -> {
                    ForecastApproval approval = approvals.stream()
                            .filter(item -> item.getForecast()
                                    .getForecastId()
                                    .equals(forecast.getForecastId()))
                            .findFirst()
                            .orElseThrow();

                    return toDto(forecast, approval);
                })
                .toList();
    }
    private ForecastApprovalDto toDto(
            Forecast forecast,
            ForecastApproval approval) {

        return new ForecastApprovalDto(
                approval == null ? null : approval.getApprovalId(),
                forecast.getForecastId(),
                forecast.getProduct().getProductId(),
                forecast.getForecastRun().getRunId(),
                forecast.getForecastDate(),
                forecast.getPeriodStart(),
                forecast.getPeriodEnd(),
                forecast.getPredictedDemand(),
                forecast.getLowerBound(),
                forecast.getUpperBound(),
                forecast.getConfidenceScore(),
                forecast.getStatus(),
                approval == null ? null : approval.getApprovalStatus(),
                approval == null ? null : approval.getComments(),
                approval == null ? null : approval.getReviewedAt(),
                approval == null ? null : approval.getReviewedBy().getName()
        );
    }
}