package com.intellistock.backend.forecasting.repository;

import com.intellistock.backend.forecasting.entity.ForecastModel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ForecastModelRepository
        extends JpaRepository<ForecastModel, String> {

    Optional<ForecastModel> findByModelName(String modelName);
}
