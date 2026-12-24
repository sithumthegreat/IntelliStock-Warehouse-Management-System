package com.intellistock.backend.forecasting.controller;

import com.intellistock.backend.forecasting.dto.ForecastScheduleDto;
import com.intellistock.backend.forecasting.dto.ForecastScheduleRequest;
import com.intellistock.backend.forecasting.dto.ForecastScheduleStatusRequest;
import com.intellistock.backend.forecasting.service.ForecastScheduleService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/forecasting/schedules")
@RequiredArgsConstructor
@PreAuthorize("""
    hasAnyAuthority(
        'ROLE_WAREHOUSE_MANAGER',
        'ROLE_WAREHOUSE_STAFF'
    )
    """)
public class ForecastScheduleController {

    private final ForecastScheduleService scheduleService;

    @GetMapping
    public List<ForecastScheduleDto> getAllSchedules() {
        return scheduleService.getAllSchedules();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ForecastScheduleDto createSchedule(
            @RequestBody ForecastScheduleRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        return scheduleService.saveSchedule(
                null,
                request.frequency(),
                request.scheduledTime(),
                request.timezone(),
                request.active(),
                jwt.getSubject()
        );
    }

    @PutMapping("/{scheduleId}")
    public ForecastScheduleDto updateSchedule(
            @PathVariable String scheduleId,
            @RequestBody ForecastScheduleRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        return scheduleService.saveSchedule(
                scheduleId,
                request.frequency(),
                request.scheduledTime(),
                request.timezone(),
                request.active(),
                jwt.getSubject()
        );
    }

    @PatchMapping("/{scheduleId}/status")
    public ForecastScheduleDto updateScheduleStatus(
            @PathVariable String scheduleId,
            @RequestBody ForecastScheduleStatusRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        return scheduleService.setActive(
                scheduleId,
                request.active(),
                jwt.getSubject()
        );
    }
}