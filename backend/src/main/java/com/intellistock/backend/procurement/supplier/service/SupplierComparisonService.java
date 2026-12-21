
package com.intellistock.backend.procurement.supplier.service;

import com.intellistock.backend.inventory.entity.Product;
import com.intellistock.backend.inventory.repository.ProductRepository;
import com.intellistock.backend.procurement.supplier.dto.SupplierComparisonDto;
import com.intellistock.backend.procurement.supplier.entity.Supplier;
import com.intellistock.backend.procurement.supplier.entity.SupplierEvaluation;
import com.intellistock.backend.procurement.supplier.entity.SupplierProduct;
import com.intellistock.backend.procurement.supplier.repository.SupplierEvaluationRepository;
import com.intellistock.backend.procurement.supplier.repository.SupplierProductRepository;
import com.intellistock.backend.procurement.supplier.repository.SupplierRepository;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class SupplierComparisonService {

    private final SupplierRepository supplierRepository;
    private final SupplierProductRepository supplierProductRepository;
    private final SupplierEvaluationRepository supplierEvaluationRepository;
    private final ProductRepository productRepository;

    public SupplierComparisonService(
            SupplierRepository supplierRepository,
            SupplierProductRepository supplierProductRepository,
            SupplierEvaluationRepository supplierEvaluationRepository,
            ProductRepository productRepository) {

        this.supplierRepository = supplierRepository;
        this.supplierProductRepository = supplierProductRepository;
        this.supplierEvaluationRepository = supplierEvaluationRepository;
        this.productRepository = productRepository;
    }

    public List<SupplierComparisonDto> getSupplierComparisons() {

        List<SupplierComparisonDto> comparisons = new ArrayList<>();

        List<SupplierProduct> supplierProducts =
                supplierProductRepository.findAll();

        for (SupplierProduct supplierProduct : supplierProducts) {

            Optional<Supplier> supplierOptional =
                    supplierRepository.findById(
                            supplierProduct.getSupplierId());

            Optional<Product> productOptional =
                    productRepository.findById(
                            supplierProduct.getProductId());

            if (supplierOptional.isEmpty() || productOptional.isEmpty()) {
                continue;
            }

            Supplier supplier = supplierOptional.get();
            Product product = productOptional.get();

            Optional<SupplierEvaluation> evaluationOptional =
                    supplierEvaluationRepository
                            .findFirstBySupplierIdOrderByEvaluationDateDesc(
                                    supplier.getSupplierId());

            SupplierComparisonDto dto = new SupplierComparisonDto();

            dto.setSupplierId(supplier.getSupplierId());
            dto.setCompanyName(supplier.getCompanyName());
            dto.setStatus(supplier.getStatus());

            dto.setProductId(product.getProductId());
            dto.setProductName(product.getProductName());
            dto.setCategory(product.getCategory());
            dto.setUnit(product.getUnit());

            dto.setUnitPrice(supplierProduct.getUnitPrice());
            dto.setLeadTimeDays(supplierProduct.getLeadTimeDays());
            dto.setMinOrderQty(supplierProduct.getMinOrderQty());
            dto.setPreferred(supplierProduct.getIsPreferred());

            if (evaluationOptional.isPresent()) {
                SupplierEvaluation evaluation = evaluationOptional.get();

                dto.setLeadTimeScore(evaluation.getLeadTimeScore());
                dto.setCostScore(evaluation.getCostScore());
                dto.setQualityScore(evaluation.getQualityScore());
                dto.setOverallScore(evaluation.getOverallScore());
            }

            comparisons.add(dto);
        }

        return comparisons;
    }
}
