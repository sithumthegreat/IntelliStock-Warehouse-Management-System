package com.intellistock.backend.inventory.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ManualDispatchRequest(
    @NotBlank String inventoryId,
    @NotBlank String type,       // CUSTOMER_ORDER, DAMAGED, WAREHOUSE_TRANSFER, RETURN, AUDIT_CORRECTION
    @NotNull Integer quantity,   // Signed for AUDIT_CORRECTION; positive for others
    String reference,
    String reasonCode,
    @NotBlank String notes,
    String performedByUserId     // Optional fallback while Keycloak JWT is wired
) {}