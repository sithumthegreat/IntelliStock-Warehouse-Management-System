package com.intellistock.backend.forecasting.repository;

import com.intellistock.backend.forecasting.entity.BusinessEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BusinessEventRepository extends JpaRepository<BusinessEvent, String> {
}