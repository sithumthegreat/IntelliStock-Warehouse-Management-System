package com.intellistock.backend.inventory.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public record StockRequestDto(
    String requestId,
    String requesterName,
    String approvedByName,
    OffsetDateTime requestDate,
    String formattedDate,
    LocalDate requiredDate,
    String status,
    boolean isPartial,
    String purpose,
    String managerRemarks,
    List<StockRequestItemDto> items
) {}