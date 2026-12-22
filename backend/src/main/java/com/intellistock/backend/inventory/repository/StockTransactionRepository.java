package com.intellistock.backend.inventory.repository;

import com.intellistock.backend.inventory.entity.StockTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface StockTransactionRepository extends JpaRepository<StockTransaction, String> {
    @Query("""
        SELECT st FROM StockTransaction st
        JOIN FETCH st.inventory inv
        JOIN FETCH inv.product
        JOIN FETCH st.performedBy
        ORDER BY st.transactionDate DESC
    """)
    List<StockTransaction> findAllDetailedOrderByDateDesc();
}