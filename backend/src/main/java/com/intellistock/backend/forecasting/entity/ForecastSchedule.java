package com.intellistock.backend.forecasting.entity;

import com.intellistock.backend.shared.entity.User;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalTime;
import java.time.OffsetDateTime;

@Entity
@Table(name = "forecast_schedule")
@Getter
@Setter
@NoArgsConstructor
public class ForecastSchedule {

    @Id
    @Column(name = "schedule_id", nullable = false)
    private String scheduleId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "model_id", nullable = false)
    private ForecastModel model;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @Column(name = "frequency", nullable = false)
    private String frequency;

    @Column(name = "scheduled_time", nullable = false)
    private LocalTime scheduledTime;

    @Column(name = "timezone", nullable = false)
    private String timezone;

    @Column(name = "is_active", nullable = false)
    private Boolean active;

    @Column(name = "last_run_at")
    private OffsetDateTime lastRunAt;

    @Column(name = "next_run_at")
    private OffsetDateTime nextRunAt;
}