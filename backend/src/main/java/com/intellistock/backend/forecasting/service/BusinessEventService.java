package com.intellistock.backend.forecasting.service;

import com.intellistock.backend.forecasting.dto.BusinessEventDto;
import com.intellistock.backend.forecasting.entity.BusinessEvent;
import com.intellistock.backend.forecasting.entity.BusinessEventProduct;
import com.intellistock.backend.forecasting.repository.BusinessEventProductRepository;
import com.intellistock.backend.forecasting.repository.BusinessEventRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class BusinessEventService {

    private final BusinessEventRepository eventRepository;
    private final BusinessEventProductRepository productImpactRepository;

    public BusinessEventService(
            BusinessEventRepository eventRepository,
            BusinessEventProductRepository productImpactRepository) {
        this.eventRepository = eventRepository;
        this.productImpactRepository = productImpactRepository;
    }

    @Transactional(readOnly = true)
    public List<BusinessEventDto> getAllEvents() {
        List<BusinessEventDto> results = new ArrayList<>();

        for (BusinessEvent event : eventRepository.findAll()) {
            results.add(toDto(event));
        }

        return results;
    }

    @Transactional
    public BusinessEventDto saveEvent(BusinessEventDto dto) {
        validateEvent(dto);

        BusinessEvent event;

        if (dto.getEventId() != null && !dto.getEventId().isBlank()) {
            event = eventRepository.findById(dto.getEventId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Business event not found: " + dto.getEventId()));
        } else {
            event = new BusinessEvent();
            event.setEventId("EVT-" + UUID.randomUUID());
        }

        event.setDescription(dto.getName().trim());
        event.setEventType(dto.getType().trim());
        event.setStartDate(dto.getStartDate());
        event.setEndDate(dto.getEndDate());
        event.setImpactFactor(dto.getImpactFactor());

        eventRepository.save(event);

        productImpactRepository.deleteByEventId(event.getEventId());

        if (dto.getProductImpacts() != null) {
            for (BusinessEventDto.ProductImpactDto impact : dto.getProductImpacts()) {
                if (impact.getProductId() == null || impact.getProductId().isBlank()) {
                    throw new IllegalArgumentException("Product ID is required for product-specific impacts.");
                }

                if (impact.getImpactFactor() == null || impact.getImpactFactor() <= 0) {
                    throw new IllegalArgumentException("Product impact factor must be greater than zero.");
                }

                BusinessEventProduct productImpact = new BusinessEventProduct();
                productImpact.setEventProductId("BEP-" + UUID.randomUUID());
                productImpact.setEventId(event.getEventId());
                productImpact.setProductId(impact.getProductId());
                productImpact.setProductImpactFactor(impact.getImpactFactor());

                productImpactRepository.save(productImpact);
            }
        }

        return toDto(event);
    }

    @Transactional
    public void deleteEvent(String eventId) {
        if (!eventRepository.existsById(eventId)) {
            throw new IllegalArgumentException("Business event not found: " + eventId);
        }

        productImpactRepository.deleteByEventId(eventId);
        eventRepository.deleteById(eventId);
    }

    private BusinessEventDto toDto(BusinessEvent event) {
        BusinessEventDto dto = new BusinessEventDto();

        dto.setEventId(event.getEventId());
        dto.setName(event.getDescription());
        dto.setType(event.getEventType());
        dto.setStartDate(event.getStartDate());
        dto.setEndDate(event.getEndDate());
        dto.setImpactFactor(event.getImpactFactor());

        List<BusinessEventDto.ProductImpactDto> impacts = new ArrayList<>();

        for (BusinessEventProduct record :
                productImpactRepository.findByEventId(event.getEventId())) {

            BusinessEventDto.ProductImpactDto impact =
                    new BusinessEventDto.ProductImpactDto();

            impact.setProductId(record.getProductId());
            impact.setImpactFactor(record.getProductImpactFactor());

            impacts.add(impact);
        }

        dto.setProductImpacts(impacts);
        return dto;
    }

    private void validateEvent(BusinessEventDto dto) {
        if (dto == null) {
            throw new IllegalArgumentException("Event data is required.");
        }

        if (dto.getName() == null || dto.getName().isBlank()) {
            throw new IllegalArgumentException("Event name is required.");
        }

        if (dto.getType() == null || dto.getType().isBlank()) {
            throw new IllegalArgumentException("Event type is required.");
        }

        if (dto.getStartDate() == null || dto.getEndDate() == null) {
            throw new IllegalArgumentException("Event start and end dates are required.");
        }

        if (dto.getEndDate().isBefore(dto.getStartDate())) {
            throw new IllegalArgumentException("Event end date cannot be before its start date.");
        }

        if (dto.getImpactFactor() == null || dto.getImpactFactor() <= 0) {
            throw new IllegalArgumentException("Event impact factor must be greater than zero.");
        }
    }
}