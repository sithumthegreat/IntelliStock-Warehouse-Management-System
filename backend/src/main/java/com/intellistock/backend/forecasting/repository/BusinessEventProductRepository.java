package com.intellistock.backend.forecasting.repository;

import com.intellistock.backend.forecasting.entity.BusinessEventProduct;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BusinessEventProductRepository extends JpaRepository<BusinessEventProduct, String> {

    List<BusinessEventProduct> findByEventId(String eventId);

    List<BusinessEventProduct> findByProductId(String productId);

    void deleteByEventId(String eventId);
}