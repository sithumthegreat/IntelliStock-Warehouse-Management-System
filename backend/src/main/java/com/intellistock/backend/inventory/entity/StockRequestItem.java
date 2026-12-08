package com.intellistock.backend.inventory.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "stock_request_item")
@Getter @Setter @NoArgsConstructor
public class StockRequestItem {
    @Id
    @Column(name = "item_id", length = 50)
    private String itemId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private StockRequest stockRequest;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "requested_quantity", nullable = false)
    private Integer requestedQuantity;

    @Column(name = "approved_quantity", nullable = false)
    private Integer approvedQuantity;

    @Column(name = "dispatched_quantity", nullable = false)
    private Integer dispatchedQuantity;
}