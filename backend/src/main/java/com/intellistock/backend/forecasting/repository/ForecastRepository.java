
package com.intellistock.backend.forecasting.repository;

import com.intellistock.backend.forecasting.entity.Forecast;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ForecastRepository extends JpaRepository<Forecast, String> {

    List<Forecast> findByForecastRun_RunId(String runId);

    List<Forecast> findByForecastRun_RunIdOrderByPeriodStartAsc(String runId);

    List<Forecast> findByProduct_ProductIdOrderByForecastDateDesc(String productId);

    long countByForecastRun_RunId(String runId);
}
