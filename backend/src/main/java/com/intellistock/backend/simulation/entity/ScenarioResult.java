package com.intellistock.backend.simulation.entity;

import com.intellistock.backend.inventory.entity.Product;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "scenario_result")
@Getter @Setter @NoArgsConstructor
public class ScenarioResult {
    @Id
    @Column(name = "result_id", length = 50)
    private String resultId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "scenario_id", nullable = false)
    private WhatIfScenario scenario;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(name = "simulated_holding_cost", nullable = false)
    private Double simulatedHoldingCost;

    @Column(name = "simulated_shortage_cost", nullable = false)
    private Double simulatedShortageCost;

    @Column(name = "simulated_procurement_cost", nullable = false)
    private Double simulatedProcurementCost;

    @Column(name = "simulated_total_cost", nullable = false)
    private Double simulatedTotalCost;

    @Column(name = "stockout_risk_score")
    private Double stockoutRiskScore;
}