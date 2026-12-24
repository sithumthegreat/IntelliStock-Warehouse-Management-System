package com.intellistock.backend.support;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/support/tickets")
@CrossOrigin(origins = "http://localhost:5173")
public class SupportTicketController {

    private final SupportTicketRepository repository;

    public SupportTicketController(SupportTicketRepository repository) {
        this.repository = repository;
    }

    // GET /api/support/tickets?status=...&role=...
    @GetMapping
    public List<SupportTicket> getTickets(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String role
    ) {
        boolean hasStatus = status != null && !status.isBlank() && !status.equalsIgnoreCase("ALL");
        boolean hasRole = role != null && !role.isBlank() && !role.equalsIgnoreCase("Administrator");

        if (hasStatus && hasRole) {
            return repository.findByStatusIgnoreCaseAndCreatedByRoleIgnoreCase(status, role);
        } else if (hasStatus) {
            return repository.findByStatusIgnoreCase(status);
        } else if (hasRole) {
            return repository.findByCreatedByRoleIgnoreCase(role);
        }
        return repository.findAll();
    }

    // POST /api/support/tickets
    @PostMapping
    public ResponseEntity<SupportTicket> createTicket(@RequestBody SupportTicket ticket) {
        SupportTicket saved = repository.save(ticket);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    // PUT /api/support/tickets/{id}
    @PutMapping("/{id}")
    public ResponseEntity<SupportTicket> updateTicket(
            @PathVariable String id,
            @RequestBody SupportTicket updated
    ) {
        return repository.findById(id)
                .map(ticket -> {
                    if (updated.getTopic() != null) ticket.setTopic(updated.getTopic());
                    if (updated.getPriority() != null) ticket.setPriority(updated.getPriority());
                    if (updated.getSubject() != null) ticket.setSubject(updated.getSubject());
                    if (updated.getDetails() != null) ticket.setDetails(updated.getDetails());
                    if (updated.getAssignedTo() != null) ticket.setAssignedTo(updated.getAssignedTo());
                    return ResponseEntity.ok(repository.save(ticket));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // PATCH /api/support/tickets/{id}/respond
    @PatchMapping("/{id}/respond")
    public ResponseEntity<SupportTicket> respondToTicket(
            @PathVariable String id,
            @RequestBody Map<String, String> body
    ) {
        return repository.findById(id)
                .map(ticket -> {
                    String responseText = body.getOrDefault("adminResponse", body.get("response"));
                    if (responseText != null) {
                        ticket.setAdminResponse(responseText);
                    }
                    if (body.get("status") != null) {
                        ticket.setStatus(body.get("status"));
                    }
                    return ResponseEntity.ok(repository.save(ticket));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // PATCH /api/support/tickets/{id}/status
    @PatchMapping("/{id}/status")
    public ResponseEntity<SupportTicket> updateStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body
    ) {
        return repository.findById(id)
                .map(ticket -> {
                    if (body.get("status") != null) {
                        ticket.setStatus(body.get("status"));
                    }
                    return ResponseEntity.ok(repository.save(ticket));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // DELETE /api/support/tickets/{id}
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTicket(@PathVariable String id) {
        if (!repository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}