package com.intellistock.backend.forecasting.controller;

import com.intellistock.backend.forecasting.dto.PythonForecastResponse;
import com.intellistock.backend.forecasting.service.ForecastGenerationService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/forecasting")
@RequiredArgsConstructor
public class ForecastGenerationController {

    private final ForecastGenerationService forecastGenerationService;

    @PostMapping("/generate")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("""
        hasAnyAuthority(
            'ROLE_WAREHOUSE_MANAGER',
            'ROLE_WAREHOUSE_STAFF'
        )
        """)
    public PythonForecastResponse generateForecast(
            @RequestParam(defaultValue = "3") int months,
            @AuthenticationPrincipal Jwt jwt) {

        return forecastGenerationService.generateForecast(
                months,
                jwt.getSubject(),
                jwt.getClaimAsString("name"),
                jwt.getClaimAsString("email")
        );
    }
}