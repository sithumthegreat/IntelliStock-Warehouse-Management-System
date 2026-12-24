package com.intellistock.backend.simulation.entity;

import com.intellistock.backend.inventory.entity.Product;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "scenario_parameter")
@Getter @Setter @NoArgsConstructor
public class ScenarioParameter {
    @Id
    @Column(name = "parameter_id", length = 50)
    private String parameterId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "scenario_id", nullable = false)
    private WhatIfScenario scenario;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(name = "parameter_name", nullable = false)
    private String parameterName;

    @Column(name = "baseline_value", nullable = false)
    private Double baselineValue;

    @Column(name = "simulated_value", nullable = false)
    private Double simulatedValue;
}