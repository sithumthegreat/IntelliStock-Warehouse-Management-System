package com.intellistock.backend.inventory.dto;

public record StockRequestItemDto(
    String itemId,
    String sku,
    String productName,
    String unit,
    int requestedQuantity,
    int approvedQuantity,
    int dispatchedQuantity,
    int shortfallQuantity,
    int currentAvailableStock
) {}