
package com.intellistock.backend.auth;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class RegistrationController {

    private final KeycloakRegistrationService registrationService;

    public RegistrationController(
            KeycloakRegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String, String>> register(
            @Valid @RequestBody RegistrationRequest request) {

        String role = request.role().trim().toLowerCase();

        // These roles require additional verification workflows.
        if (role.equals("administrator") || role.equals("supplier")) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of(
                            "message",
                            "This registration type requires an additional verification process."
                    ));
        }

        try {
            String result = registrationService.register(request);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("message", result));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

       } catch (Exception e) {
    e.printStackTrace();

    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(Map.of(
                    "message",
                    e.getMessage() != null
                            ? e.getMessage()
                            : "Registration failed"
            ));
}
    }
}
