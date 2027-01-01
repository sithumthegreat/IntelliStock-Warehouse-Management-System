package com.intellistock.backend.forecasting.controller;

import com.intellistock.backend.forecasting.dto.ForecastApprovalDecisionRequest;
import com.intellistock.backend.forecasting.dto.ForecastApprovalDto;
import com.intellistock.backend.forecasting.service.ForecastApprovalService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/forecasting/approvals")
@RequiredArgsConstructor
public class ForecastApprovalController {

    private final ForecastApprovalService approvalService;

    @GetMapping("/pending")
    @PreAuthorize("hasAuthority('ROLE_WAREHOUSE_MANAGER')")
    public ResponseEntity<List<ForecastApprovalDto>> getPendingForecasts() {

        return ResponseEntity.ok(
                approvalService.getPendingForecasts()
        );
    }

    @PostMapping("/run/{runId}/approve")
    @PreAuthorize("hasAuthority('ROLE_WAREHOUSE_MANAGER')")
    public ResponseEntity<List<ForecastApprovalDto>> approveForecastRun(
            @PathVariable String runId,
            @AuthenticationPrincipal Jwt jwt) {

        return ResponseEntity.ok(
                approvalService.approvePendingRun(
                        runId,
                        jwt.getSubject()
                )
        );
    }


    @PostMapping("/run/{runId}/product/{productId}/reject")
    @PreAuthorize("hasAuthority('ROLE_WAREHOUSE_MANAGER')")
    public ResponseEntity<List<ForecastApprovalDto>> rejectProductInRun(
            @PathVariable String runId,
            @PathVariable String productId,
            @RequestBody(required = false) ForecastApprovalDecisionRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        List<ForecastApprovalDto> result =
                approvalService.rejectProductInRun(
                        runId,
                        productId,
                        request == null ? null : request.getComments(),
                        jwt.getSubject()
                );

        return ResponseEntity.ok(result);
    }
    @PostMapping("/{forecastId}/decision")
    @PreAuthorize("hasAuthority('ROLE_WAREHOUSE_MANAGER')")
    public ResponseEntity<ForecastApprovalDto> makeDecision(
            @PathVariable String forecastId,
            @Valid @RequestBody ForecastApprovalDecisionRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        ForecastApprovalDto result = approvalService.makeDecision(
                forecastId,
                request.getDecision(),
                request.getComments(),
                jwt.getSubject()
        );

        return ResponseEntity.ok(result);
    }
}