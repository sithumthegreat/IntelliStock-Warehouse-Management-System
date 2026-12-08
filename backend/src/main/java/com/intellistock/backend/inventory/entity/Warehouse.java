package com.intellistock.backend.inventory.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "warehouse")
@Getter @Setter @NoArgsConstructor
public class Warehouse {
    @Id
    @Column(name = "warehouse_id", length = 50)
    private String warehouseId;

    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Column(name = "location", nullable = false)
    private String location;
}