package com.intellistock.backend.forecasting.service;

import com.intellistock.backend.forecasting.entity.ForecastSchedule;
import com.intellistock.backend.forecasting.repository.ForecastScheduleRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class ForecastScheduleExecutor {

    private static final int DEFAULT_HORIZON_MONTHS = 3;

    private final ForecastScheduleRepository scheduleRepository;
    private final ForecastGenerationService forecastGenerationService;

    @Scheduled(fixedDelay = 60000)
    public void executeDueSchedules() {

        OffsetDateTime now = OffsetDateTime.now();

        List<ForecastSchedule> dueSchedules =
                scheduleRepository
                        .findByActiveTrueAndNextRunAtLessThanEqual(now);

        for (ForecastSchedule schedule : dueSchedules) {
            try {
                executeSchedule(schedule.getScheduleId());
            } catch (Exception exception) {
                log.error(
                        "Scheduled forecast failed for schedule {}: {}",
                        schedule.getScheduleId(),
                        exception.getMessage(),
                        exception
                );
            }
        }
    }

    @Transactional
    public void executeSchedule(String scheduleId) {

        ForecastSchedule schedule = scheduleRepository.findById(scheduleId)
                .orElse(null);

        if (schedule == null
                || !Boolean.TRUE.equals(schedule.getActive())
                || schedule.getNextRunAt() == null
                || schedule.getNextRunAt().isAfter(OffsetDateTime.now())) {
            return;
        }

        OffsetDateTime executionTime = OffsetDateTime.now();

        schedule.setLastRunAt(executionTime);
        schedule.setNextRunAt(calculateNextRun(schedule, executionTime));

        // Persist the next execution time before invoking the forecasting engine.
        scheduleRepository.saveAndFlush(schedule);

        forecastGenerationService.generateScheduledForecast(
                DEFAULT_HORIZON_MONTHS,
                schedule.getCreatedBy(),
                schedule.getScheduleId()
        );

        log.info(
                "Scheduled forecast completed for schedule {}",
                scheduleId
        );
    }

    private OffsetDateTime calculateNextRun(
            ForecastSchedule schedule,
            OffsetDateTime now) {

        ZoneId zone = ZoneId.of(schedule.getTimezone());

        ZonedDateTime current = now.atZoneSameInstant(zone);

        ZonedDateTime next = ZonedDateTime.of(
                schedule.getNextRunAt()
                        .atZoneSameInstant(zone)
                        .toLocalDate(),
                schedule.getScheduledTime(),
                zone
        );

        while (!next.isAfter(current)) {
            next = switch (schedule.getFrequency()) {
                case "DAILY" -> next.plusDays(1);
                case "WEEKLY" -> next.plusWeeks(1);
                case "MONTHLY" -> next.plusMonths(1);
                default -> throw new IllegalStateException(
                        "Unsupported schedule frequency: "
                                + schedule.getFrequency()
                );
            };
        }

        return next.toOffsetDateTime();
    }
}