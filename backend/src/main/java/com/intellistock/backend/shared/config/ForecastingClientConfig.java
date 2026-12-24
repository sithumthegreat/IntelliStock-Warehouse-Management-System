package com.intellistock.backend.shared.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class ForecastingClientConfig {

    @Bean
    public RestClient forecastingRestClient(
            @Value("${forecasting.service.url}") String serviceUrl) {

        return RestClient.builder()
                .baseUrl(serviceUrl)
                .build();
    }
}
