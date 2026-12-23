
package com.intellistock.backend.forecasting.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "forecast_evaluation")
@Getter
@Setter
@NoArgsConstructor
public class ForecastEvaluation {

    @Id
    @Column(name = "evaluation_id", nullable = false)
    private String evaluationId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "model_id", nullable = false)
    private ForecastModel model;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "forecast_id", nullable = false, unique = true)
    private Forecast forecast;

    @Column(name = "forecasted_quantity", nullable = false)
    private Double forecastedQuantity;

    @Column(name = "actual_quantity", nullable = false)
    private Double actualQuantity;

    @Column(name = "mae", nullable = false)
    private Double mae;

    @Column(name = "rmse", nullable = false)
    private Double rmse;

    @Column(name = "mape", nullable = false)
    private Double mape;

    @Column(name = "evaluated_date", nullable = false)
    private LocalDate evaluatedDate;
}
