
package com.intellistock.backend.procurement.purchaseorder.repository;

import com.intellistock.backend.procurement.purchaseorder.entity.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PurchaseOrderRepository
        extends JpaRepository<PurchaseOrder, String> {

    // Get all purchase orders, newest first
    List<PurchaseOrder> findAllByOrderByOrderDateDesc();

    // Get purchase orders belonging to a supplier
    List<PurchaseOrder> findBySupplier_SupplierIdOrderByOrderDateDesc(
            String supplierId
    );

    // Get purchase orders by status
    List<PurchaseOrder> findByStatusOrderByOrderDateDesc(String status);

    // Check whether a rejected purchase order already has a replacement
    boolean existsByReplacesPoId(String replacesPoId);

    // Get the replacement purchase order for an original order
    List<PurchaseOrder> findByReplacesPoId(String replacesPoId);
}
