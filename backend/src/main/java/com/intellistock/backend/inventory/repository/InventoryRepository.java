package com.intellistock.backend.inventory.repository;

import com.intellistock.backend.inventory.entity.Inventory;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface InventoryRepository extends JpaRepository<Inventory, String> {
    @Query("SELECT i FROM Inventory i JOIN FETCH i.product JOIN FETCH i.warehouse ORDER BY i.product.productName ASC")
    List<Inventory> findAllWithProductAndWarehouse();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Inventory i JOIN FETCH i.product WHERE i.inventoryId = :inventoryId")
    Optional<Inventory> findByIdForUpdate(@Param("inventoryId") String inventoryId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Inventory i JOIN FETCH i.product WHERE i.product.productId = :productId ORDER BY i.availableStock DESC")
    List<Inventory> findByProductIdForUpdate(@Param("productId") String productId);
}