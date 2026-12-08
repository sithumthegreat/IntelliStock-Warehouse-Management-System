package com.intellistock.backend.inventory.dto;

import java.util.Map;

public record ApproveStockRequestPayload(
    Map<String, Integer> approvedQuantities,
    String managerRemarks
) {}