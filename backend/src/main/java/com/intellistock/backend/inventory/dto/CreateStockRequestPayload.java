package com.intellistock.backend.inventory.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

public record CreateStockRequestPayload(
    LocalDate requiredDate,
    @NotBlank String purpose,
    @NotEmpty @Valid List<RequestItemInput> items
) {
    public record RequestItemInput(
        @NotBlank String sku,
        @NotNull @Min(1) Integer requestedQuantity
    ) {}
}