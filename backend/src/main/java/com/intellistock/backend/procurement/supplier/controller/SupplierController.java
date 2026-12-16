
package com.intellistock.backend.procurement.supplier.controller;

import com.intellistock.backend.procurement.supplier.entity.Supplier;
import com.intellistock.backend.procurement.supplier.repository.SupplierRepository;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/suppliers")

public class SupplierController {

    private final SupplierRepository supplierRepository;

    public SupplierController(SupplierRepository supplierRepository) {
        this.supplierRepository = supplierRepository;
    }

    // Get all suppliers
    @GetMapping
    public List<Supplier> getAllSuppliers() {
        return supplierRepository.findAll();
    }

    // Get active suppliers
    @GetMapping("/active")
    public List<Supplier> getActiveSuppliers() {
        return supplierRepository.findByStatus("ACTIVE");
    }

    // Get supplier by ID
    @GetMapping("/{id}")
    public Supplier getSupplierById(@PathVariable String id) {
        return supplierRepository.findById(id)
                .orElseThrow(() ->
                    new RuntimeException("Supplier not found: " + id));
    }
}
