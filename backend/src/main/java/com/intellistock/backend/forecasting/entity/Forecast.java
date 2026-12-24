
package com.intellistock.backend.forecasting.entity;

import com.intellistock.backend.inventory.entity.Product;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "forecast")
@Getter
@Setter
@NoArgsConstructor
public class Forecast {

    @Id
    @Column(name = "forecast_id", nullable = false)
    private String forecastId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "run_id", nullable = false)
    private ForecastRun forecastRun;

    @Column(name = "forecast_date", nullable = false)
    private LocalDate forecastDate;

    @Column(name = "period_type", nullable = false)
    private String periodType;

    @Column(name = "forecast_horizon", nullable = false)
    private Integer forecastHorizon;

    @Column(name = "period_start", nullable = false)
    private LocalDate periodStart;

    @Column(name = "period_end", nullable = false)
    private LocalDate periodEnd;

    @Column(name = "predicted_demand", nullable = false)
    private Double predictedDemand;

    @Column(name = "lower_bound")
    private Double lowerBound;

    @Column(name = "upper_bound")
    private Double upperBound;

    @Column(name = "confidence_score")
    private Double confidenceScore;

    @Column(name = "status", nullable = false)
    private String status;
}
