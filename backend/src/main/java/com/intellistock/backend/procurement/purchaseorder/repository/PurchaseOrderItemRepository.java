
package com.intellistock.backend.procurement.purchaseorder.repository;

import com.intellistock.backend.procurement.purchaseorder.entity.PurchaseOrderItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PurchaseOrderItemRepository
        extends JpaRepository<PurchaseOrderItem, String> {

    List<PurchaseOrderItem> findByPurchaseOrder_PoId(String poId);

    void deleteByPurchaseOrder_PoId(String poId);
}
