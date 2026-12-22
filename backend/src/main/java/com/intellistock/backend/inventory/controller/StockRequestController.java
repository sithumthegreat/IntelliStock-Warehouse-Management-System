package com.intellistock.backend.inventory.controller;

import com.intellistock.backend.inventory.dto.*;
import com.intellistock.backend.inventory.service.StockRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory/requests")
@RequiredArgsConstructor
public class StockRequestController {

    private final StockRequestService stockRequestService;

    @GetMapping
    public List<StockRequestDto> listRequests() {
        return stockRequestService.getAllRequests();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StockRequestDto createRequest(
        @Valid @RequestBody CreateStockRequestPayload payload,
        @RequestHeader(value = "X-Simulated-Role", defaultValue = "REQUESTING_ENTITY") String simulatedRole,
        @RequestHeader(value = "X-Simulated-User-Email", required = false) String userEmail
    ) {
        return stockRequestService.createRequest(payload, simulatedRole, userEmail);
    }

    @PutMapping("/{requestId}")
    public StockRequestDto updateRequest(
        @PathVariable String requestId,
        @Valid @RequestBody CreateStockRequestPayload payload,
        @RequestHeader(value = "X-Simulated-Role", defaultValue = "REQUESTING_ENTITY") String simulatedRole
    ) {
        return stockRequestService.updateRequest(requestId, payload, simulatedRole);
    }

    @DeleteMapping("/{requestId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRequest(
        @PathVariable String requestId,
        @RequestHeader(value = "X-Simulated-Role", defaultValue = "REQUESTING_ENTITY") String simulatedRole
    ) {
        stockRequestService.deleteRequest(requestId, simulatedRole);
    }

    @PatchMapping("/{requestId}/approve")
    public StockRequestDto approveRequest(
        @PathVariable String requestId,
        @RequestBody(required = false) ApproveStockRequestPayload payload,
        @RequestHeader(value = "X-Simulated-Role", defaultValue = "WAREHOUSE_MANAGER") String simulatedRole,
        @RequestHeader(value = "X-Simulated-User-Email", required = false) String userEmail
    ) {
        return stockRequestService.approveRequest(requestId, payload, simulatedRole, userEmail);
    }

    @PatchMapping("/{requestId}/reject")
    public StockRequestDto rejectRequest(
        @PathVariable String requestId,
        @RequestBody(required = false) ApproveStockRequestPayload payload,
        @RequestHeader(value = "X-Simulated-Role", defaultValue = "WAREHOUSE_MANAGER") String simulatedRole,
        @RequestHeader(value = "X-Simulated-User-Email", required = false) String userEmail
    ) {
        return stockRequestService.rejectRequest(requestId, payload, simulatedRole, userEmail);
    }

    @PatchMapping("/{requestId}/dispatch")
    public StockRequestDto dispatchRequest(
        @PathVariable String requestId,
        @RequestHeader(value = "X-Simulated-Role", defaultValue = "WAREHOUSE_MANAGER") String simulatedRole,
        @RequestHeader(value = "X-Simulated-User-Email", required = false) String userEmail
    ) {
        return stockRequestService.dispatchRequest(requestId, simulatedRole, userEmail);
    }

    @PatchMapping("/{requestId}/receive")
    public StockRequestDto confirmReceipt(
        @PathVariable String requestId,
        @RequestHeader(value = "X-Simulated-Role", defaultValue = "REQUESTING_ENTITY") String simulatedRole
    ) {
        return stockRequestService.confirmReceipt(requestId, simulatedRole);
    }
}