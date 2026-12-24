package com.intellistock.backend.simulation.entity;

import com.intellistock.backend.shared.entity.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.OffsetDateTime;

@Entity
@Table(name = "what_if_scenario")
@Getter @Setter @NoArgsConstructor
public class WhatIfScenario {

    @Id
    @Column(name = "scenario_id", length = 50)
    private String scenarioId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @Column(name = "scenario_name", nullable = false)
    private String scenarioName;

    @Column(name = "description", columnDefinition = "text")
    private String description;

    @Column(name = "is_archived", nullable = false)
    private boolean isArchived = false;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;
}