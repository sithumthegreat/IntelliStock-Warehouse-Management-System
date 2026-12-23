
package com.intellistock.backend.forecasting.entity;

import com.intellistock.backend.shared.entity.User;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Table(name = "forecast_run")
@Getter
@Setter
@NoArgsConstructor
public class ForecastRun {

    @Id
    @Column(name = "run_id", nullable = false)
    private String runId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "model_id", nullable = false)
    private ForecastModel model;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "initiated_by", nullable = false)
    private User initiatedBy;

    // Optional schedule reference.
    // Kept as an ID because we have not verified a Schedule entity yet.
    @Column(name = "schedule_id")
    private String scheduleId;

    @Column(name = "model_version", nullable = false)
    private String modelVersion;

    @Column(name = "training_start_date")
    private LocalDate trainingStartDate;

    @Column(name = "training_end_date")
    private LocalDate trainingEndDate;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "parameters_used", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> parametersUsed;

    @Column(name = "run_date", nullable = false)
    private OffsetDateTime runDate;

    @Column(name = "forecast_horizon", nullable = false)
    private Integer forecastHorizon;

    @Column(name = "trigger_type", nullable = false)
    private String triggerType;

    @Column(name = "run_status", nullable = false)
    private String runStatus;

    @Column(name = "error_message")
    private String errorMessage;

    @Column(name = "started_at", nullable = false)
    private OffsetDateTime startedAt;

    @Column(name = "completed_at")
    private OffsetDateTime completedAt;
}
