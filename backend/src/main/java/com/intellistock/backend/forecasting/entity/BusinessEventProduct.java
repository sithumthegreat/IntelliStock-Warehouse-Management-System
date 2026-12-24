package com.intellistock.backend.forecasting.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "business_event_product")
@Getter
@Setter
@NoArgsConstructor
public class BusinessEventProduct {

    @Id
    @Column(name = "event_product_id", nullable = false)
    private String eventProductId;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "product_id", nullable = false)
    private String productId;

    @Column(name = "product_impact_factor", nullable = false)
    private Double productImpactFactor;
}