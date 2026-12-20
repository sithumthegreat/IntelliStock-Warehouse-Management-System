
package com.intellistock.backend.procurement.supplier.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "supplier_product", schema = "public")
public class SupplierProduct {

    @Id
    @Column(name = "supplier_product_id", length = 50, nullable = false)
    private String supplierProductId;

    @Column(name = "supplier_id", length = 50, nullable = false)
    private String supplierId;

    @Column(name = "product_id", length = 50, nullable = false)
    private String productId;

    @Column(name = "unit_price", nullable = false)
    private Double unitPrice;

    @Column(name = "lead_time_days")
    private Integer leadTimeDays;

    @Column(name = "min_order_qty")
    private Integer minOrderQty;

    @Column(name = "is_preferred")
    private Boolean isPreferred;

    public SupplierProduct() {
    }

    public String getSupplierProductId() {
        return supplierProductId;
    }

    public void setSupplierProductId(String supplierProductId) {
        this.supplierProductId = supplierProductId;
    }

    public String getSupplierId() {
        return supplierId;
    }

    public void setSupplierId(String supplierId) {
        this.supplierId = supplierId;
    }

    public String getProductId() {
        return productId;
    }

    public void setProductId(String productId) {
        this.productId = productId;
    }

    public Double getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(Double unitPrice) {
        this.unitPrice = unitPrice;
    }

    public Integer getLeadTimeDays() {
        return leadTimeDays;
    }

    public void setLeadTimeDays(Integer leadTimeDays) {
        this.leadTimeDays = leadTimeDays;
    }

    public Integer getMinOrderQty() {
        return minOrderQty;
    }

    public void setMinOrderQty(Integer minOrderQty) {
        this.minOrderQty = minOrderQty;
    }

    public Boolean getIsPreferred() {
        return isPreferred;
    }

    public void setIsPreferred(Boolean isPreferred) {
        this.isPreferred = isPreferred;
    }
}
