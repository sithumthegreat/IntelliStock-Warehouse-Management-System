package com.intellistock.backend.forecasting.repository;

import com.intellistock.backend.forecasting.entity.HistoricalSalesData;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HistoricalSalesDataRepository
        extends JpaRepository<HistoricalSalesData, String> {

    List<HistoricalSalesData> findAllByOrderByDateAsc();
}
