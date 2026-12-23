
package com.intellistock.backend.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class KeycloakRegistrationService {

    private final RestClient restClient;
    private final String serverUrl;
    private final String realmName;
    private final String clientId;
    private final String clientSecret;

    public KeycloakRegistrationService(
            RestClient restClient,
            @Value("${KEYCLOAK_SERVER_URL}") String serverUrl,
            @Value("${KEYCLOAK_REALM}") String realmName,
            @Value("${KEYCLOAK_CLIENT_ID}") String clientId,
            @Value("${KEYCLOAK_CLIENT_SECRET}") String clientSecret) {

        this.restClient = restClient;
        this.serverUrl = serverUrl.replaceAll("/+$", "");
        this.realmName = realmName;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
    }

    private String getAdminToken() {

        MultiValueMap<String, String> form =
                new LinkedMultiValueMap<>();

        form.add("grant_type", "client_credentials");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);

        Map<String, Object> response = restClient.post()
                .uri(serverUrl + "/realms/" + realmName
                        + "/protocol/openid-connect/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

        if (response == null || response.get("access_token") == null) {
            throw new IllegalStateException(
                    "Could not obtain Keycloak access token.");
        }

        return response.get("access_token").toString();
    }

    public String register(RegistrationRequest request) {

        String role = request.role().trim().toLowerCase();
        String email = request.email().trim().toLowerCase();

        List<String> allowedRoles = List.of(
                "administrator",
                "warehouse_manager",
                "warehouse_staff",
                "requesting_entity",
                "supplier"
        );

        if (!allowedRoles.contains(role)) {
            throw new IllegalArgumentException(
                    "Invalid registration role.");
        }

        boolean requiresApproval =
                role.equals("administrator")
                || role.equals("warehouse_manager")
                || role.equals("supplier");

        String token = getAdminToken();

        try {

            // Check for an existing account.
            URI searchUri = UriComponentsBuilder
                    .fromUriString(serverUrl)
                    .pathSegment("admin", "realms", realmName, "users")
                    .queryParam("email", email)
                    .queryParam("exact", "true")
                    .build()
                    .encode()
                    .toUri();

            List<Map<String, Object>> existingUsers =
                    restClient.get()
                            .uri(searchUri)
                            .headers(h -> h.setBearerAuth(token))
                            .retrieve()
                            .body(new ParameterizedTypeReference<>() {});

            if (existingUsers != null && !existingUsers.isEmpty()) {
                throw new IllegalArgumentException(
                        "An account with this email already exists.");
            }

            // Prepare the new user.
            Map<String, Object> user = new LinkedHashMap<>();

            user.put("username", email);
            user.put("email", email);
            user.put("firstName", request.fullName().trim());
            user.put("enabled", !requiresApproval);
            user.put("emailVerified", false);

            Map<String, Object> attributes = new LinkedHashMap<>();

            attributes.put(
                    "registrationStatus",
                    List.of(requiresApproval
                            ? "PENDING_APPROVAL"
                            : "PENDING_EMAIL_VERIFICATION")
            );

            attributes.put("requestedRole", List.of(role));

            user.put("attributes", attributes);

            if (!requiresApproval) {
                user.put("requiredActions", List.of("VERIFY_EMAIL"));
            }

            Map<String, Object> credential = Map.of(
                    "type", "password",
                    "value", request.password(),
                    "temporary", false
            );

            user.put("credentials", List.of(credential));

            // Create the Keycloak account.
            URI usersUri = UriComponentsBuilder
                    .fromUriString(serverUrl)
                    .pathSegment("admin", "realms", realmName, "users")
                    .build()
                    .encode()
                    .toUri();

            var createResponse = restClient.post()
                    .uri(usersUri)
                    .headers(h -> h.setBearerAuth(token))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(user)
                    .retrieve()
                    .toBodilessEntity();

            if (createResponse.getStatusCode().value() != 201) {
                throw new IllegalStateException(
                        "Keycloak account creation failed.");
            }

            String location = createResponse.getHeaders()
                    .getFirst("Location");

            if (location == null || location.isBlank()) {
                throw new IllegalStateException(
                        "Keycloak created the account but returned no user ID.");
            }

            String userId = location.substring(
                    location.lastIndexOf('/') + 1);

            // Explicitly retrieve and persist the complete user representation.
            URI userUri = UriComponentsBuilder
                    .fromUriString(serverUrl)
                    .pathSegment(
                            "admin", "realms", realmName,
                            "users", userId
                    )
                    .build()
                    .encode()
                    .toUri();

            Map<String, Object> existingUser = restClient.get()
                    .uri(userUri)
                    .headers(h -> h.setBearerAuth(token))
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            if (existingUser == null) {
                throw new IllegalStateException(
                        "Could not retrieve newly created Keycloak user.");
            }

            Map<String, Object> savedAttributes =
                    existingUser.get("attributes") instanceof Map<?, ?> map
                            ? new LinkedHashMap<>((Map<String, Object>) map)
                            : new LinkedHashMap<>();

            savedAttributes.put(
                    "registrationStatus",
                    List.of(requiresApproval
                            ? "PENDING_APPROVAL"
                            : "PENDING_EMAIL_VERIFICATION")
            );

            savedAttributes.put("requestedRole", List.of(role));

            existingUser.put("attributes", savedAttributes);

            restClient.put()
                    .uri(userUri)
                    .headers(h -> h.setBearerAuth(token))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(existingUser)
                    .retrieve()
                    .toBodilessEntity();

            // Assign role immediately only for email-verification accounts.
            if (!requiresApproval) {
                assignClientRole(token, userId, role);

                // Explicitly send the verification email.
                sendVerificationEmail(token, userId);
            }

            return requiresApproval
                    ? "Registration submitted. Awaiting administrator approval."
                    : "Account created. Please verify your email address.";

        } catch (RestClientResponseException e) {

            throw new IllegalStateException(
                    "Keycloak returned HTTP "
                            + e.getStatusCode().value()
                            + ": " + e.getResponseBodyAsString(), e);
        }
    }

    // Retrieve pending Warehouse Manager registrations.
    public List<Map<String, Object>> getPendingManagerRegistrations() {

        String token = getAdminToken();
        List<Map<String, Object>> pending = new ArrayList<>();

        int first = 0;
        int pageSize = 100;

        while (true) {

            URI usersUri = UriComponentsBuilder
                    .fromUriString(serverUrl)
                    .pathSegment("admin", "realms", realmName, "users")
                    .queryParam("first", first)
                    .queryParam("max", pageSize)
                    .build()
                    .encode()
                    .toUri();

            List<Map<String, Object>> users = restClient.get()
                    .uri(usersUri)
                    .headers(h -> h.setBearerAuth(token))
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            if (users == null || users.isEmpty()) {
                break;
            }

            for (Map<String, Object> listedUser : users) {

                Object idObject = listedUser.get("id");

                if (idObject == null) {
                    continue;
                }

                String userId = idObject.toString();

                // Fetch complete user details, including attributes.
                URI userUri = UriComponentsBuilder
                        .fromUriString(serverUrl)
                        .pathSegment(
                                "admin", "realms", realmName,
                                "users", userId
                        )
                        .build()
                        .encode()
                        .toUri();

                Map<String, Object> user = restClient.get()
                        .uri(userUri)
                        .headers(h -> h.setBearerAuth(token))
                        .retrieve()
                        .body(new ParameterizedTypeReference<>() {});

                if (user == null) {
                    continue;
                }

                Map<String, Object> userAttributes =
                        user.get("attributes") instanceof Map<?, ?> map
                                ? (Map<String, Object>) map
                                : Map.of();

                String status = getAttribute(
                        userAttributes, "registrationStatus");

                String requestedRole = getAttribute(
                        userAttributes, "requestedRole");

                if ("PENDING_APPROVAL".equals(status)
                        && "warehouse_manager".equals(requestedRole)) {

                    Map<String, Object> item = new LinkedHashMap<>();

                    item.put("id", user.get("id"));
                    item.put("username", user.get("username"));
                    item.put("email", user.get("email"));
                    item.put("fullName", user.get("firstName"));
                    item.put("registrationStatus", status);
                    item.put("requestedRole", requestedRole);

                    pending.add(item);
                }
            }

            if (users.size() < pageSize) {
                break;
            }

            first += pageSize;
        }

        return pending;
    }

    // Approve or reject a pending Warehouse Manager.
    public String reviewManagerRegistration(
            String userId,
            boolean approved) {

        String token = getAdminToken();

        URI userUri = UriComponentsBuilder
                .fromUriString(serverUrl)
                .pathSegment("admin", "realms", realmName, "users", userId)
                .build()
                .encode()
                .toUri();

        Map<String, Object> user = restClient.get()
                .uri(userUri)
                .headers(h -> h.setBearerAuth(token))
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

        if (user == null) {
            throw new IllegalArgumentException("User not found.");
        }

        Map<String, Object> attributes =
                user.get("attributes") instanceof Map<?, ?> map
                        ? new LinkedHashMap<>((Map<String, Object>) map)
                        : new LinkedHashMap<>();

        String status = getAttribute(attributes, "registrationStatus");
        String role = getAttribute(attributes, "requestedRole");

        if (!"PENDING_APPROVAL".equals(status)
                || !"warehouse_manager".equals(role)) {

            throw new IllegalArgumentException(
                    "This account is not a pending Warehouse Manager registration.");
        }

        // Assign the role before enabling the account.
        if (approved) {
            assignClientRole(token, userId, "warehouse_manager");
        }

        attributes.put(
                "registrationStatus",
                List.of(approved ? "APPROVED" : "REJECTED")
        );

        user.put("attributes", attributes);
        user.put("enabled", approved);

        restClient.put()
                .uri(userUri)
                .headers(h -> h.setBearerAuth(token))
                .contentType(MediaType.APPLICATION_JSON)
                .body(user)
                .retrieve()
                .toBodilessEntity();

        return approved
                ? "Warehouse Manager registration approved."
                : "Warehouse Manager registration rejected.";
    }

    private String getAttribute(
            Map<String, Object> attributes,
            String name) {

        Object value = attributes.get(name);

        if (value instanceof List<?> list && !list.isEmpty()) {
            return String.valueOf(list.get(0));
        }

        return value == null ? null : value.toString();
    }

    private void assignClientRole(
            String token,
            String userId,
            String role) {

        URI clientsUri = UriComponentsBuilder
                .fromUriString(serverUrl)
                .pathSegment("admin", "realms", realmName, "clients")
                .queryParam("clientId", clientId)
                .build()
                .encode()
                .toUri();

        List<Map<String, Object>> clients = restClient.get()
                .uri(clientsUri)
                .headers(h -> h.setBearerAuth(token))
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

        if (clients == null || clients.isEmpty()) {
            throw new IllegalStateException(
                    "Keycloak client not found: " + clientId);
        }

        String clientUuid = clients.get(0).get("id").toString();

        URI roleUri = UriComponentsBuilder
                .fromUriString(serverUrl)
                .pathSegment(
                        "admin", "realms", realmName,
                        "clients", clientUuid, "roles", role
                )
                .build()
                .encode()
                .toUri();

        Map<String, Object> clientRole = restClient.get()
                .uri(roleUri)
                .headers(h -> h.setBearerAuth(token))
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

        if (clientRole == null) {
            throw new IllegalStateException(
                    "Client role not found: " + role);
        }

        URI mappingUri = UriComponentsBuilder
                .fromUriString(serverUrl)
                .pathSegment(
                        "admin", "realms", realmName,
                        "users", userId,
                        "role-mappings", "clients", clientUuid
                )
                .build()
                .encode()
                .toUri();

        restClient.post()
                .uri(mappingUri)
                .headers(h -> h.setBearerAuth(token))
                .contentType(MediaType.APPLICATION_JSON)
                .body(List.of(clientRole))
                .retrieve()
                .toBodilessEntity();
    }

    // Explicitly trigger Keycloak email verification.
    private void sendVerificationEmail(
            String token,
            String userId) {

        URI emailUri = UriComponentsBuilder
                .fromUriString(serverUrl)
                .pathSegment(
                        "admin", "realms", realmName,
                        "users", userId,
                        "execute-actions-email"
                )
                .build()
                .encode()
                .toUri();

        restClient.put()
                .uri(emailUri)
                .headers(h -> h.setBearerAuth(token))
                .contentType(MediaType.APPLICATION_JSON)
                .body(List.of("VERIFY_EMAIL"))
                .retrieve()
                .toBodilessEntity();
    }
}
