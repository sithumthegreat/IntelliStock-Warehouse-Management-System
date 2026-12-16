package com.intellistock.backend.inventory.controller;

import com.intellistock.backend.inventory.dto.*;
import com.intellistock.backend.inventory.service.StockMovementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class StockMovementController {

    private final StockMovementService stockMovementService;

    @GetMapping("/products")
    public List<ProductStockDto> listInventoryProducts() {
        return stockMovementService.getInventoryProducts();
    }

    @GetMapping("/movements")
    public List<StockMovementDto> listMovements() {
        return stockMovementService.getAllMovements();
    }

    @PostMapping("/movements/manual")
    @ResponseStatus(HttpStatus.CREATED)
    public StockMovementDto createManualMovement(@Valid @RequestBody ManualDispatchRequest request) {
        return stockMovementService.recordManualMovement(request);
    }
}