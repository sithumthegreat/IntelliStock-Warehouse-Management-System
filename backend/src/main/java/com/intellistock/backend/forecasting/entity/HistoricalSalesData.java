package com.intellistock.backend.forecasting.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "historical_sales_data")
@Getter
@Setter
@NoArgsConstructor
public class HistoricalSalesData {

    @Id
    @Column(name = "data_id", nullable = false, length = 50)
    private String dataId;

    @Column(name = "product_id", nullable = false, length = 50)
    private String productId;

    @Column(name = "import_id", nullable = false, length = 50)
    private String importId;

    @Column(name = "date", nullable = false)
    private LocalDate date;

    @Column(name = "quantity_sold", nullable = false)
    private Integer quantitySold;

    @Column(name = "sales_amount", nullable = false)
    private Double salesAmount;

    @Column(name = "source", nullable = false)
    private String source;
}
