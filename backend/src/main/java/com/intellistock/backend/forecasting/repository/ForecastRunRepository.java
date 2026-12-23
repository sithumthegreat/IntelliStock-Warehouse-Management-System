
package com.intellistock.backend.forecasting.repository;

import com.intellistock.backend.forecasting.entity.ForecastRun;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ForecastRunRepository extends JpaRepository<ForecastRun, String> {

    List<ForecastRun> findAllByOrderByRunDateDesc();

    List<ForecastRun> findByRunStatusOrderByRunDateDesc(String runStatus);
}
