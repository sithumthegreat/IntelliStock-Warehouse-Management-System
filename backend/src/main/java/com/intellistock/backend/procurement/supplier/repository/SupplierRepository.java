
package com.intellistock.backend.procurement.supplier.repository;

import com.intellistock.backend.procurement.supplier.entity.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupplierRepository
        extends JpaRepository<Supplier, String> {

    List<Supplier> findByStatus(String status);

    boolean existsByEmail(String email);
}
