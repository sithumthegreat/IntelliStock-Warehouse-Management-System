package com.intellistock.backend.analytics.dto;

import java.util.List;

public record AnalyticsOverviewDto(
    double turnover,
    double carryingCost,
    String latestActualLabel,
    double onTimeDeliveryRate,
    double forecastAccuracy,
    int lowStockCount,
    List<String> lowStockProducts,
    List<TrendPointDto> trends,
    List<KpiOutlookDto> kpiOutlook,
    List<CostOutlookDto> costOutlook
) {
    public record TrendPointDto(
        String month,
        int year,
        String type,
        double inventory,
        double spend
    ) {}

    public record KpiOutlookDto(
        String label,
        String current,
        String predicted,
        boolean favorable
    ) {}

    public record CostOutlookDto(
        String month,
        int year,
        double holding,
        double ordering,
        double stockoutCost,
        double total
    ) {}
}