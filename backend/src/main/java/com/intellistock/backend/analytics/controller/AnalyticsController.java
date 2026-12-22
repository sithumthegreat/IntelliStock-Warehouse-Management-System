package com.intellistock.backend.analytics.controller;

import com.intellistock.backend.analytics.dto.AnalyticsOverviewDto;
import com.intellistock.backend.analytics.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/overview")
    public AnalyticsOverviewDto getAnalyticsOverview() {
        return analyticsService.getOverview();
    }
}