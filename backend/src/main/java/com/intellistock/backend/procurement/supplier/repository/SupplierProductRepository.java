
package com.intellistock.backend.procurement.supplier.repository;

import com.intellistock.backend.procurement.supplier.entity.SupplierProduct;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupplierProductRepository
        extends JpaRepository<SupplierProduct, String> {

    List<SupplierProduct> findBySupplierId(String supplierId);

    List<SupplierProduct> findByProductId(String productId);

    List<SupplierProduct> findByIsPreferredTrue();
}
