
package com.intellistock.backend.procurement.supplier.repository;

import com.intellistock.backend.procurement.supplier.entity.SupplierEvaluation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SupplierEvaluationRepository
        extends JpaRepository<SupplierEvaluation, String> {

    List<SupplierEvaluation> findBySupplierId(String supplierId);

    Optional<SupplierEvaluation>
        findFirstBySupplierIdOrderByEvaluationDateDesc(String supplierId);
}
