
package com.intellistock.backend.forecasting.service;

import com.intellistock.backend.forecasting.dto.PythonForecastRequest;
import com.intellistock.backend.forecasting.dto.PythonForecastResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

@Service
public class PythonForecastingService {

    private final String serviceUrl;
    private final ObjectMapper objectMapper;

    public PythonForecastingService(
            @Value("${forecasting.service.url}") String serviceUrl) {

        this.serviceUrl = serviceUrl.replaceAll("/+$", "");

        this.objectMapper = JsonMapper.builder()
                .findAndAddModules()
                .build();
    }

    public PythonForecastResponse generateForecast(
            PythonForecastRequest request) {

        if (request == null ||
                request.getSales() == null ||
                request.getSales().isEmpty()) {
            throw new IllegalArgumentException(
                    "Historical sales data is empty."
            );
        }

        HttpURLConnection connection = null;

        try {
            // Serialize the complete request.
            String json = objectMapper.writeValueAsString(request);
            System.out.println(
    "Business events included in Python request: " +
    (request.getEvents() == null ? "NULL" : request.getEvents().size())
);
            byte[] requestBytes = json.getBytes(StandardCharsets.UTF_8);

            if (requestBytes.length == 0) {
                throw new IllegalStateException(
                        "Forecast request JSON is empty."
                );
            }

            System.out.println(
                    "Sending " + requestBytes.length
                            + " bytes to Python forecasting service."
            );

            URL url = new URL(serviceUrl + "/forecast");

            connection = (HttpURLConnection) url.openConnection();

            connection.setRequestMethod("POST");
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(300000);
            connection.setDoOutput(true);

            connection.setRequestProperty(
                    "Content-Type",
                    "application/json; charset=UTF-8"
            );

            connection.setRequestProperty(
                    "Accept",
                    "application/json"
            );

            // Explicitly tell Python the exact body size.
            connection.setFixedLengthStreamingMode(
                    requestBytes.length
            );

            // Write the JSON bytes into the HTTP request body.
            try (OutputStream output = connection.getOutputStream()) {
                output.write(requestBytes);
                output.flush();
            }

            int status = connection.getResponseCode();

            InputStream responseStream =
                    status >= 200 && status < 300
                            ? connection.getInputStream()
                            : connection.getErrorStream();

            String responseBody;

            try (InputStream input = responseStream;
                 ByteArrayOutputStream buffer =
                         new ByteArrayOutputStream()) {

                if (input != null) {
                    input.transferTo(buffer);
                }

                responseBody = buffer.toString(
                        StandardCharsets.UTF_8
                );
            }

            if (status < 200 || status >= 300) {
                throw new IllegalStateException(
                        "Python service returned HTTP "
                                + status + ": " + responseBody
                );
            }

            PythonForecastResponse response =
                    objectMapper.readValue(
                            responseBody,
                            PythonForecastResponse.class
                    );

            if (response == null) {
                throw new IllegalStateException(
                        "Python service returned an empty response."
                );
            }

            System.out.println(
                    "Python forecasting response received successfully."
            );

            return response;

        } catch (Exception exception) {

            throw new IllegalStateException(
                    "Python forecasting communication failed: "
                            + exception.getMessage(),
                    exception
            );

        } finally {
            if (connection != null) {
                connection.disconnect();
            }
        }
    }
}
