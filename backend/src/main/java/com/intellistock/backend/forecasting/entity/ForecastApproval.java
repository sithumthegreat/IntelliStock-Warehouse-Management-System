package com.intellistock.backend.forecasting.entity;

import com.intellistock.backend.shared.entity.User;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;

@Entity
@Table(name = "forecast_approval")
@Getter
@Setter
@NoArgsConstructor
public class ForecastApproval {

    @Id
    @Column(name = "approval_id", nullable = false)
    private String approvalId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "forecast_id", nullable = false)
    private Forecast forecast;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reviewed_by", nullable = false)
    private User reviewedBy;

    @Column(name = "approval_status", nullable = false)
    private String approvalStatus;

    @Column(name = "comments")
    private String comments;

    @Column(name = "reviewed_at", nullable = false)
    private OffsetDateTime reviewedAt;
}