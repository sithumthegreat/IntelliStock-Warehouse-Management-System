package com.intellistock.backend.forecasting.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class BusinessEventDto {

    private String eventId;
    private String name;
    private String type;
    private LocalDate startDate;
    private LocalDate endDate;
    private Double impactFactor;
    private List<ProductImpactDto> productImpacts;

    @Getter
    @Setter
    @NoArgsConstructor
    public static class ProductImpactDto {

        private String productId;
        private Double impactFactor;
    }
}