
package com.intellistock.backend.forecasting.controller;

import com.intellistock.backend.forecasting.dto.ForecastDetailDto;
import com.intellistock.backend.forecasting.dto.ForecastRunHistoryDto;
import com.intellistock.backend.forecasting.service.ForecastHistoryService;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/forecasting/history")
@RequiredArgsConstructor
public class ForecastHistoryController {

    private final ForecastHistoryService forecastHistoryService;

    @GetMapping
    @PreAuthorize("""
        hasAnyAuthority(
            'ROLE_WAREHOUSE_MANAGER',
            'ROLE_WAREHOUSE_STAFF'
        )
        """)
    public List<ForecastRunHistoryDto> getAllForecastRuns() {
        return forecastHistoryService.getAllForecastRuns();
    }

    @GetMapping("/approved")
    @PreAuthorize("""
        hasAnyAuthority(
            'ROLE_WAREHOUSE_MANAGER',
            'ROLE_WAREHOUSE_STAFF'
        )
        """)
    public List<ForecastDetailDto> getApprovedForecasts() {
        return forecastHistoryService.getApprovedForecasts();
    }
    @GetMapping("/{runId}")
    @PreAuthorize("""
        hasAnyAuthority(
            'ROLE_WAREHOUSE_MANAGER',
            'ROLE_WAREHOUSE_STAFF'
        )
        """)
    public List<ForecastDetailDto> getForecastRunDetails(
            @PathVariable String runId) {

        return forecastHistoryService.getForecastRunDetails(runId);
    }
}
