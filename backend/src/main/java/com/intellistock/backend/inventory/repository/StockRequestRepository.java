package com.intellistock.backend.inventory.repository;

import com.intellistock.backend.inventory.entity.StockRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StockRequestRepository extends JpaRepository<StockRequest, String> {
    @Query("""
        SELECT DISTINCT sr FROM StockRequest sr
        JOIN FETCH sr.requester
        LEFT JOIN FETCH sr.approvedBy
        LEFT JOIN FETCH sr.items i
        LEFT JOIN FETCH i.product
        ORDER BY sr.requestDate DESC
    """)
    List<StockRequest> findAllDetailedOrderByDateDesc();

    @Query("""
        SELECT sr FROM StockRequest sr
        JOIN FETCH sr.requester
        LEFT JOIN FETCH sr.approvedBy
        LEFT JOIN FETCH sr.items i
        LEFT JOIN FETCH i.product
        WHERE sr.requestId = :requestId
    """)
    Optional<StockRequest> findDetailedById(@Param("requestId") String requestId);
}