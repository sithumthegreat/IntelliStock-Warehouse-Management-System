package com.intellistock.backend.forecasting.repository;

import com.intellistock.backend.forecasting.entity.ForecastSchedule;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;

@Repository
public interface ForecastScheduleRepository
        extends JpaRepository<ForecastSchedule, String> {

    List<ForecastSchedule> findByActiveTrueOrderByNextRunAtAsc();

    List<ForecastSchedule> findByActiveTrueAndNextRunAtLessThanEqual(
            OffsetDateTime currentTime
    );
}