package com.intellistock.backend.inventory.dto;

public record ProductStockDto(
    String inventoryId,
    String sku,
    String name,
    String category,
    String warehouseName,
    int currentStock,
    int reservedStock,
    int availableStock
) {}