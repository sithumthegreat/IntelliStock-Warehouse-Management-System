package com.intellistock.backend.inventory.repository;

import com.intellistock.backend.inventory.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, String> {
}