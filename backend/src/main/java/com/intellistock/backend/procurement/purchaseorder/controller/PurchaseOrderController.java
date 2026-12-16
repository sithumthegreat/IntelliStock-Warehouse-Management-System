
package com.intellistock.backend.procurement.purchaseorder.controller;

import com.intellistock.backend.procurement.purchaseorder.dto.PurchaseOrderRequest;
import com.intellistock.backend.procurement.purchaseorder.entity.PurchaseOrder;
import com.intellistock.backend.procurement.purchaseorder.entity.PurchaseOrderItem;
import com.intellistock.backend.procurement.purchaseorder.service.PurchaseOrderService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/purchase-orders")
@CrossOrigin(origins = {
    "http://localhost:5173",
    "http://localhost:5175"
})
public class PurchaseOrderController {

    private final PurchaseOrderService purchaseOrderService;

    public PurchaseOrderController(
            PurchaseOrderService purchaseOrderService
    ) {
        this.purchaseOrderService = purchaseOrderService;
    }

    // Create a purchase order
    @PostMapping
    public ResponseEntity<?> createPurchaseOrder(
            @RequestBody PurchaseOrderRequest request
    ) {
        try {
            PurchaseOrder created =
                    purchaseOrderService.createPurchaseOrder(request);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(created);

        } catch (IllegalArgumentException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (Exception e) {
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Unable to create purchase order."));
        }
    }

    // Get all purchase orders
    @GetMapping
    public ResponseEntity<List<PurchaseOrder>> getAllPurchaseOrders() {
        return ResponseEntity.ok(
                purchaseOrderService.getAllPurchaseOrders()
        );
    }

    // Get a purchase order by ID
    @GetMapping("/{poId}")
    public ResponseEntity<?> getPurchaseOrderById(
            @PathVariable String poId
    ) {
        try {
            return ResponseEntity.ok(
                    purchaseOrderService.getPurchaseOrderById(poId)
            );

        } catch (IllegalArgumentException e) {
            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // Get all items belonging to a purchase order
    @GetMapping("/{poId}/items")
    public ResponseEntity<List<PurchaseOrderItem>> getPurchaseOrderItems(
            @PathVariable String poId
    ) {
        return ResponseEntity.ok(
                purchaseOrderService.getPurchaseOrderItems(poId)
        );
    }

    // Get purchase orders by supplier
    @GetMapping("/supplier/{supplierId}")
    public ResponseEntity<?> getPurchaseOrdersBySupplier(
            @PathVariable String supplierId
    ) {
        return ResponseEntity.ok(
                purchaseOrderService.getAllPurchaseOrders()
                        .stream()
                        .filter(order -> order.getSupplier() != null
                                && supplierId.equals(
                                        order.getSupplier().getSupplierId()
                                ))
                        .toList()
        );
    }
}
