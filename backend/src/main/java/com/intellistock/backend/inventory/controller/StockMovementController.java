package com.intellistock.backend.inventory.controller;

import com.intellistock.backend.inventory.dto.*;
import com.intellistock.backend.inventory.service.StockMovementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class StockMovementController {

    private final StockMovementService stockMovementService;

    @GetMapping("/products")
    @PreAuthorize("""
        hasAnyAuthority(
            'ROLE_WAREHOUSE_MANAGER',
            'ROLE_WAREHOUSE_STAFF'
        )
        """)
    public List<ProductStockDto> listInventoryProducts() {
        return stockMovementService.getInventoryProducts();
    }

    @GetMapping("/movements")
    @PreAuthorize("""
        hasAnyAuthority(
            'ROLE_WAREHOUSE_MANAGER',
            'ROLE_WAREHOUSE_STAFF'
        )
        """)
    public List<StockMovementDto> listMovements() {
        return stockMovementService.getAllMovements();
    }

    @PostMapping("/movements/manual")
    @PreAuthorize("""
        hasAnyAuthority(
            'ROLE_WAREHOUSE_MANAGER',
            'ROLE_WAREHOUSE_STAFF'
        )
        """)
    @ResponseStatus(HttpStatus.CREATED)
    public StockMovementDto createManualMovement(
            @Valid @RequestBody ManualDispatchRequest request) {

        return stockMovementService.recordManualMovement(request);
    }
}