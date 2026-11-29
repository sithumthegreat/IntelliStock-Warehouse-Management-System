package com.intellistock.backend.inventory.dto;

import java.time.OffsetDateTime;

public record StockMovementDto(
    String id,
    OffsetDateTime transactionDate,
    String timestamp,
    String sku,
    String productName,
    String type,
    String badgeText,
    String direction,
    int quantity,
    String reference,
    String performedBy,
    String notes
) {}