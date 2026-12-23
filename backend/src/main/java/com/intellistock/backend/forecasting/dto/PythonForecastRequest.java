package com.intellistock.backend.forecasting.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class PythonForecastRequest {

    private List<SaleRow> sales;

    private Integer months;

    @JsonProperty("as_of")
    private LocalDate asOf;

    private List<BusinessEventRow> events;

    public PythonForecastRequest(
            List<SaleRow> sales,
            Integer months,
            LocalDate asOf) {
        this.sales = sales;
        this.months = months;
        this.asOf = asOf;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SaleRow {

        @JsonProperty("product_id")
        private String productId;

        private LocalDate date;

        private Double quantity;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    public static class BusinessEventRow {

        @JsonProperty("event_id")
        private String eventId;

        @JsonProperty("event_type")
        private String eventType;

        private String name;

        @JsonProperty("start_date")
        private LocalDate startDate;

        @JsonProperty("end_date")
        private LocalDate endDate;

        @JsonProperty("impact_factor")
        private Double impactFactor;

        @JsonProperty("product_impacts")
        private List<ProductImpactRow> productImpacts;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    public static class ProductImpactRow {

        @JsonProperty("product_id")
        private String productId;

        @JsonProperty("impact_factor")
        private Double impactFactor;
    }
}