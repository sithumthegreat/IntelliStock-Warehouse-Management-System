
package com.intellistock.backend.forecasting.repository;

import com.intellistock.backend.forecasting.entity.ForecastEvaluation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ForecastEvaluationRepository
        extends JpaRepository<ForecastEvaluation, String> {

    Optional<ForecastEvaluation> findByForecast_ForecastId(String forecastId);

    List<ForecastEvaluation> findByModel_ModelId(String modelId);

    List<ForecastEvaluation> findAllByOrderByEvaluatedDateDesc();
}
