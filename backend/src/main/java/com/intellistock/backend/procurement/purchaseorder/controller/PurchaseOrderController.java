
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

    // --------------------------------------------------
    // CREATE PURCHASE ORDER
    // --------------------------------------------------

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

    // --------------------------------------------------
    // CREATE REPLACEMENT PURCHASE ORDER
    // --------------------------------------------------

    @PostMapping("/{poId}/replacement")
    public ResponseEntity<?> createReplacementPurchaseOrder(
            @PathVariable String poId,
            @RequestBody PurchaseOrderRequest request
    ) {
        try {
            PurchaseOrder replacement =
                    purchaseOrderService.createReplacementPurchaseOrder(
                            poId,
                            request
                    );

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(replacement);

        } catch (IllegalArgumentException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (Exception e) {
            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of(
                            "message",
                            "Unable to create replacement purchase order."
                    ));
        }
    }

    // --------------------------------------------------
    // GET ALL PURCHASE ORDERS
    // --------------------------------------------------

    @GetMapping
    public ResponseEntity<List<PurchaseOrder>> getAllPurchaseOrders() {
        return ResponseEntity.ok(
                purchaseOrderService.getAllPurchaseOrders()
        );
    }

    // --------------------------------------------------
    // GET PURCHASE ORDER BY ID
    // --------------------------------------------------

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

    // --------------------------------------------------
    // GET PURCHASE ORDER ITEMS
    // --------------------------------------------------

    @GetMapping("/{poId}/items")
    public ResponseEntity<List<PurchaseOrderItem>> getPurchaseOrderItems(
            @PathVariable String poId
    ) {
        return ResponseEntity.ok(
                purchaseOrderService.getPurchaseOrderItems(poId)
        );
    }

    // --------------------------------------------------
    // GET PURCHASE ORDERS BY SUPPLIER
    // --------------------------------------------------

    @GetMapping("/supplier/{supplierId}")
    public ResponseEntity<?> getPurchaseOrdersBySupplier(
            @PathVariable String supplierId
    ) {
        return ResponseEntity.ok(
                purchaseOrderService.getPurchaseOrdersBySupplier(supplierId)
        );
    }

    // --------------------------------------------------
    // SUPPLIER ACCEPTS PURCHASE ORDER
    // --------------------------------------------------

    @PutMapping("/{poId}/accept")
    public ResponseEntity<?> acceptPurchaseOrder(
            @PathVariable String poId
    ) {
        try {
            PurchaseOrder updated =
                    purchaseOrderService.acceptPurchaseOrder(poId);

            return ResponseEntity.ok(updated);

        } catch (IllegalArgumentException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // --------------------------------------------------
    // SUPPLIER REJECTS PURCHASE ORDER
    // --------------------------------------------------

    @PutMapping("/{poId}/reject")
    public ResponseEntity<?> rejectPurchaseOrder(
            @PathVariable String poId,
            @RequestBody Map<String, String> request
    ) {
        try {
            String reason = request.get("reason");

            PurchaseOrder updated =
                    purchaseOrderService.rejectPurchaseOrder(poId, reason);

            return ResponseEntity.ok(updated);

        } catch (IllegalArgumentException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // --------------------------------------------------
    // UPDATE DELIVERY TRACKING
    // --------------------------------------------------

    @PutMapping("/{poId}/tracking")
    public ResponseEntity<?> updateDeliveryStatus(
            @PathVariable String poId,
            @RequestBody Map<String, String> request
    ) {
        try {
            String deliveryStatus = request.get("deliveryStatus");

            PurchaseOrder updated =
                    purchaseOrderService.updateDeliveryStatus(
                            poId,
                            deliveryStatus
                    );

            return ResponseEntity.ok(
                    Map.of(
                            "poId", updated.getPoId(),
                            "status", updated.getStatus(),
                            "deliveryStatus", updated.getDeliveryStatus()
                    )
            );

        } catch (IllegalArgumentException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }
}
