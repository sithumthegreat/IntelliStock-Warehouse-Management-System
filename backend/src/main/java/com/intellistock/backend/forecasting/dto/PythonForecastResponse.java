package com.intellistock.backend.forecasting.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
public class PythonForecastResponse {
    @JsonProperty("product_names")
private Map<String, String> productNames;
    @JsonProperty("as_of")
    private String asOf;

    @JsonProperty("last_data_week")
    private String lastDataWeek;

    private List<String> notes;

    @JsonProperty("weeks_ahead")
    private Integer weeksAhead;

    private List<String> models;

    @JsonProperty("error_by_week")
    private List<Double> errorByWeek;

    @JsonProperty("blend_weights")
    private Map<String, Map<String, Double>> blendWeights;

    private List<Map<String, Object>> backtest;

    private List<ForecastRow> forecasts;

    private List<Map<String, Object>> history;

    @Getter
    @Setter
    @NoArgsConstructor
    public static class ForecastRow {

        @JsonProperty("product_id")
        private String productId;

        @JsonProperty("period_start")
        private String periodStart;

        @JsonProperty("period_end")
        private String periodEnd;

        @JsonProperty("predicted_demand")
        private Double predictedDemand;

        @JsonProperty("lower_bound")
        private Double lowerBound;

        @JsonProperty("upper_bound")
        private Double upperBound;

        @JsonProperty("confidence_score")
        private Double confidenceScore;

        @JsonProperty("model_mix")
        private String modelMix;
    }
}
