package com.intellistock.backend.forecasting.repository;

import com.intellistock.backend.forecasting.entity.Forecast;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.util.List;

@Repository
public interface ForecastRepository extends JpaRepository<Forecast, String> {

    List<Forecast> findByForecastRun_RunId(String runId);

    List<Forecast> findByForecastRun_RunIdOrderByPeriodStartAsc(String runId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    List<Forecast> findByForecastRun_RunIdAndStatusOrderByPeriodStartAsc(
            String runId, String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT f FROM Forecast f WHERE f.forecastId = :forecastId")
    java.util.Optional<Forecast> findByForecastIdForUpdate(
            @Param("forecastId") String forecastId);

    List<Forecast> findByProduct_ProductIdOrderByForecastDateDesc(String productId);

    List<Forecast> findByStatusOrderByForecastDateDesc(String status);

    @Query("""
        SELECT f FROM Forecast f
        WHERE f.status = :status
        AND NOT EXISTS (
            SELECT newer.forecastId FROM Forecast newer
            WHERE newer.status = :status
            AND newer.product.productId = f.product.productId
            AND newer.periodStart = f.periodStart
            AND (
                newer.forecastRun.runDate > f.forecastRun.runDate
                OR (
                    newer.forecastRun.runDate = f.forecastRun.runDate
                    AND newer.forecastRun.runId > f.forecastRun.runId
                )
            )
        )
        ORDER BY f.periodStart ASC, f.product.productId ASC
    """)
    List<Forecast> findLatestByStatusPerProductAndPeriod(
            @Param("status") String status);

    long countByForecastRun_RunId(String runId);
}