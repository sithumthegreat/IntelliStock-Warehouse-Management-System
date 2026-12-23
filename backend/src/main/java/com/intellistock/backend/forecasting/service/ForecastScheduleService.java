package com.intellistock.backend.forecasting.service;

import com.intellistock.backend.forecasting.entity.ForecastModel;
import com.intellistock.backend.forecasting.entity.ForecastSchedule;
import com.intellistock.backend.forecasting.repository.ForecastModelRepository;
import com.intellistock.backend.forecasting.repository.ForecastScheduleRepository;
import com.intellistock.backend.shared.entity.User;
import com.intellistock.backend.shared.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ForecastScheduleService {

    private static final String MODEL_NAME = "Adaptive Ensemble Forecaster";

    private final ForecastScheduleRepository scheduleRepository;
    private final ForecastModelRepository modelRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public ForecastSchedule getSchedule(String scheduleId) {
        return scheduleRepository.findById(scheduleId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Forecast schedule not found."
                ));
    }

    @Transactional
    public com.intellistock.backend.forecasting.dto.ForecastScheduleDto saveSchedule(
            String scheduleId,
            String frequency,
            LocalTime scheduledTime,
            String timezone,
            boolean active,
            String externalAuthId
    ) {
        String normalizedFrequency = frequency == null
                ? ""
                : frequency.trim().toUpperCase(Locale.ROOT);

        if (!normalizedFrequency.equals("DAILY")
                && !normalizedFrequency.equals("WEEKLY")
                && !normalizedFrequency.equals("MONTHLY")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Frequency must be DAILY, WEEKLY or MONTHLY."
            );
        }

        if (scheduledTime == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Scheduled time is required."
            );
        }

        ZoneId zone;
        try {
            zone = ZoneId.of(timezone);
        } catch (DateTimeException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A valid timezone is required."
            );
        }

        User user = userRepository.findByExternalAuthId(externalAuthId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user is not registered in the system."
                ));

        ForecastSchedule schedule;

        if (scheduleId == null || scheduleId.isBlank()) {
            ForecastModel model = modelRepository.findByModelName(MODEL_NAME)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Adaptive Ensemble Forecaster is not registered yet. Generate a forecast first."
                    ));

            schedule = new ForecastSchedule();
            schedule.setScheduleId("SCH-" + UUID.randomUUID());
            schedule.setModel(model);
            schedule.setCreatedBy(user);
        } else {
            schedule = getSchedule(scheduleId);

            if (!schedule.getCreatedBy().getUserId().equals(user.getUserId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You cannot modify a schedule created by another user."
                );
            }
        }

        OffsetDateTime previousNextRun = schedule.getNextRunAt();

        schedule.setFrequency(normalizedFrequency);
        schedule.setScheduledTime(scheduledTime);
        schedule.setTimezone(zone.getId());
        schedule.setActive(active);

        schedule.setNextRunAt(active
                ? calculateNextRun(
                        normalizedFrequency,
                        scheduledTime,
                        zone,
                        previousNextRun
                )
                : null);

        return toDto(scheduleRepository.save(schedule));
    }

    @Transactional
    public com.intellistock.backend.forecasting.dto.ForecastScheduleDto setActive(
            String scheduleId,
            boolean active,
            String externalAuthId
    ) {
        ForecastSchedule schedule = getSchedule(scheduleId);

        if (!schedule.getCreatedBy().getExternalAuthId().equals(externalAuthId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot modify a schedule created by another user."
            );
        }

        schedule.setActive(active);

        if (active) {
            schedule.setNextRunAt(calculateNextRun(
                    schedule.getFrequency(),
                    schedule.getScheduledTime(),
                    ZoneId.of(schedule.getTimezone()),
                    schedule.getNextRunAt()
            ));
        } else {
            schedule.setNextRunAt(null);
        }

        return toDto(scheduleRepository.save(schedule));
    }

    @Transactional(readOnly = true)
    public java.util.List<com.intellistock.backend.forecasting.dto.ForecastScheduleDto> getAllSchedules() {
        return scheduleRepository.findAll()
                .stream()
                .map(this::toDto)
                .toList();
    }

    private com.intellistock.backend.forecasting.dto.ForecastScheduleDto toDto(
            ForecastSchedule schedule) {

        return new com.intellistock.backend.forecasting.dto.ForecastScheduleDto(
                schedule.getScheduleId(),
                schedule.getFrequency(),
                schedule.getScheduledTime(),
                schedule.getTimezone(),
                Boolean.TRUE.equals(schedule.getActive()),
                schedule.getLastRunAt(),
                schedule.getNextRunAt(),
                schedule.getModel().getModelName(),
                schedule.getCreatedBy().getName()
        );
    }
    private OffsetDateTime calculateNextRun(
            String frequency,
            LocalTime scheduledTime,
            ZoneId zone,
            OffsetDateTime previousNextRun
    ) {
        ZonedDateTime now = ZonedDateTime.now(zone);
        LocalDate candidateDate = now.toLocalDate();

        if ("WEEKLY".equals(frequency) && previousNextRun != null) {
            candidateDate = previousNextRun.atZoneSameInstant(zone).toLocalDate();
        } else if ("MONTHLY".equals(frequency) && previousNextRun != null) {
            int day = previousNextRun.atZoneSameInstant(zone).getDayOfMonth();
            candidateDate = candidateDate.withDayOfMonth(
                    Math.min(day, candidateDate.lengthOfMonth())
            );
        }

        ZonedDateTime candidate = ZonedDateTime.of(
                candidateDate,
                scheduledTime,
                zone
        );

        if (!candidate.isAfter(now)) {
            candidate = switch (frequency) {
                case "DAILY" -> candidate.plusDays(1);
                case "WEEKLY" -> candidate.plusWeeks(1);
                case "MONTHLY" -> candidate.plusMonths(1);
                default -> throw new IllegalArgumentException(
                        "Unsupported schedule frequency."
                );
            };
        }

        return candidate.toOffsetDateTime();
    }
}