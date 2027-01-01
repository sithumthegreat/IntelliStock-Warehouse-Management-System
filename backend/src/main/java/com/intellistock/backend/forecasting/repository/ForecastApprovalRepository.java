package com.intellistock.backend.forecasting.repository;

import com.intellistock.backend.forecasting.entity.ForecastApproval;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ForecastApprovalRepository
        extends JpaRepository<ForecastApproval, String> {

    List<ForecastApproval>
    findByForecast_ForecastIdOrderByReviewedAtDesc(String forecastId);

    List<ForecastApproval>
    findByForecast_ForecastRun_RunIdOrderByReviewedAtDesc(String runId);
}