
package com.intellistock.backend.auth;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/registrations")
@PreAuthorize("hasAuthority('ROLE_ADMINISTRATOR')")
public class AdminRegistrationController {

    private final KeycloakRegistrationService registrationService;

    public AdminRegistrationController(
            KeycloakRegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @GetMapping("/pending")
    public ResponseEntity<List<Map<String, Object>>> getPending() {
        return ResponseEntity.ok(
                registrationService.getPendingManagerRegistrations()
        );
    }

    @PostMapping("/{userId}/approve")
    public ResponseEntity<Map<String, String>> approve(
            @PathVariable String userId) {

        String message =
                registrationService.reviewManagerRegistration(userId, true);

        return ResponseEntity.ok(Map.of("message", message));
    }

    @PostMapping("/{userId}/reject")
    public ResponseEntity<Map<String, String>> reject(
            @PathVariable String userId) {

        String message =
                registrationService.reviewManagerRegistration(userId, false);

        return ResponseEntity.ok(Map.of("message", message));
    }
}
