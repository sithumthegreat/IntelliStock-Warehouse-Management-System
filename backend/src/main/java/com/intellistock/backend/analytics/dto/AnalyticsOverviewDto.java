package com.intellistock.backend.analytics.dto;

import java.util.List;

public record AnalyticsOverviewDto(
    double turnover,
    double carryingCost,
    String latestActualLabel,
    double onTimeDeliveryRate,
    double forecastAccuracy,
    int totalProductCount,
    int lowStockCount,
    int outOfStockCount,
    List<String> lowStockProducts,
    List<AttentionItemDto> attentionItems,
    List<TrendPointDto> trends,
    List<KpiOutlookDto> kpiOutlook,
    List<CostOutlookDto> costOutlook
) {
    public record AttentionItemDto(
        String productId,
        String productName,
        String category,
        int availableStock,
        int safetyStock,
        String status
    ) {}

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