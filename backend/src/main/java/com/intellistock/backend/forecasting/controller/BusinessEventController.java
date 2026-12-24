package com.intellistock.backend.forecasting.controller;

import com.intellistock.backend.forecasting.dto.BusinessEventDto;
import com.intellistock.backend.forecasting.service.BusinessEventService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/forecasting/business-events")
public class BusinessEventController {

    private final BusinessEventService businessEventService;

    public BusinessEventController(BusinessEventService businessEventService) {
        this.businessEventService = businessEventService;
    }

    @GetMapping
    public ResponseEntity<List<BusinessEventDto>> getAllEvents() {
        return ResponseEntity.ok(businessEventService.getAllEvents());
    }

    @PostMapping
    public ResponseEntity<BusinessEventDto> createEvent(
            @RequestBody BusinessEventDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(businessEventService.saveEvent(dto));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BusinessEventDto> updateEvent(
            @PathVariable String id,
            @RequestBody BusinessEventDto dto) {

        dto.setEventId(id);
        return ResponseEntity.ok(businessEventService.saveEvent(dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEvent(@PathVariable String id) {
        businessEventService.deleteEvent(id);
        return ResponseEntity.noContent().build();
    }
}