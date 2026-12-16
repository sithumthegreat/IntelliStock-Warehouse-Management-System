
package com.intellistock.backend.procurement.purchaseorder.repository;

import com.intellistock.backend.procurement.purchaseorder.entity.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PurchaseOrderRepository
        extends JpaRepository<PurchaseOrder, String> {

    List<PurchaseOrder> findAllByOrderByOrderDateDesc();

    List<PurchaseOrder> findBySupplier_SupplierIdOrderByOrderDateDesc(
            String supplierId
    );

    List<PurchaseOrder> findByStatusOrderByOrderDateDesc(String status);
}
