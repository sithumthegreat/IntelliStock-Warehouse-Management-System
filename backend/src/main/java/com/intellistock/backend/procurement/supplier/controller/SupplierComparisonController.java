
package com.intellistock.backend.procurement.supplier.controller;

import com.intellistock.backend.procurement.supplier.dto.SupplierComparisonDto;
import com.intellistock.backend.procurement.supplier.service.SupplierComparisonService;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/supplier-comparison")
@CrossOrigin(origins = {
    "http://localhost:5173",
    "http://localhost:5175"
})
public class SupplierComparisonController {

    private final SupplierComparisonService supplierComparisonService;

    public SupplierComparisonController(
            SupplierComparisonService supplierComparisonService) {
        this.supplierComparisonService = supplierComparisonService;
    }

    @GetMapping
    public List<SupplierComparisonDto> getSupplierComparisons() {
        return supplierComparisonService.getSupplierComparisons();
    }
}

