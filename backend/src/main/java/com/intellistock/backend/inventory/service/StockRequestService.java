package com.intellistock.backend.inventory.service;

import com.intellistock.backend.inventory.dto.*;
import com.intellistock.backend.inventory.entity.*;
import com.intellistock.backend.inventory.repository.*;
import com.intellistock.backend.shared.entity.User;
import com.intellistock.backend.shared.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StockRequestService {

    private final StockRequestRepository requestRepository;
    private final ProductRepository productRepository;
    private final InventoryRepository inventoryRepository;
    private final StockTransactionRepository transactionRepository;
    private final UserRepository userRepository;

    private static final DateTimeFormatter UI_FORMATTER =
        DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a", Locale.ENGLISH)
                         .withZone(ZoneId.of("Asia/Colombo"));

    @Transactional(readOnly = true)
    public List<StockRequestDto> getAllRequests() {
        Map<String, Integer> availableBySku = inventoryRepository.findAllWithProductAndWarehouse().stream()
            .collect(Collectors.toMap(
                inv -> inv.getProduct().getProductId(),
                inv -> inv.getAvailableStock() != null
                    ? inv.getAvailableStock()
                    : inv.getCurrentStock() - inv.getReservedStock(),
                Integer::sum
            ));

        return requestRepository.findAllDetailedOrderByDateDesc().stream()
            .map(req -> toDto(req, availableBySku))
            .toList();
    }

    @Transactional
    public StockRequestDto createRequest(CreateStockRequestPayload payload, String simulatedRole, String userEmail) {
        requireRole(simulatedRole, "REQUESTING_ENTITY", "Only a Requesting Entity can submit new stock requests.");

        User requester = resolveUser(userEmail);
        StockRequest req = new StockRequest();
        req.setRequestId("REQ-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        req.setRequester(requester);
        req.setRequestDate(OffsetDateTime.now());
        req.setRequiredDate(payload.requiredDate());
        req.setStatus("PENDING");
        req.setPurpose(payload.purpose().trim());

        for (CreateStockRequestPayload.RequestItemInput itemInput : payload.items()) {
            Product product = productRepository.findById(itemInput.sku())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found: " + itemInput.sku()));

            StockRequestItem item = new StockRequestItem();
            item.setItemId("SRI-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
            item.setStockRequest(req);
            item.setProduct(product);
            item.setRequestedQuantity(itemInput.requestedQuantity());
            item.setApprovedQuantity(0);
            item.setDispatchedQuantity(0);
            req.getItems().add(item);
        }

        StockRequest saved = requestRepository.save(req);
        return getSingleDto(saved.getRequestId());
    }
    @Transactional
    public StockRequestDto updateRequest(String requestId, CreateStockRequestPayload payload, String simulatedRole) {
        requireRole(simulatedRole, "REQUESTING_ENTITY", "Only a Requesting Entity can edit pending stock requests.");

        StockRequest req = requestRepository.findDetailedById(requestId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock request not found: " + requestId));

        if (!"PENDING".equals(req.getStatus())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Only PENDING requests can be edited. This request is already " + req.getStatus() + "."
            );
        }

        // Prevent duplicate SKUs in the same request payload
        Set<String> seenSkus = new HashSet<>();
        for (CreateStockRequestPayload.RequestItemInput itemInput : payload.items()) {
            String normalizedSku = itemInput.sku().trim();
            if (!seenSkus.add(normalizedSku)) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Duplicate SKU in request items: " + normalizedSku + ". Combine quantities on a single line."
                );
            }
        }

        req.setPurpose(payload.purpose().trim());
        req.setRequiredDate(payload.requiredDate());

        // Mutate the existing collection in place so Hibernate orphanRemoval works safely
        req.getItems().clear();
        requestRepository.flush();

        for (CreateStockRequestPayload.RequestItemInput itemInput : payload.items()) {
            Product product = productRepository.findById(itemInput.sku().trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found: " + itemInput.sku()));

            StockRequestItem item = new StockRequestItem();
            item.setItemId("SRI-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
            item.setStockRequest(req);
            item.setProduct(product);
            item.setRequestedQuantity(itemInput.requestedQuantity());
            item.setApprovedQuantity(0);
            item.setDispatchedQuantity(0);
            req.getItems().add(item);
        }

        requestRepository.saveAndFlush(req);
        return getSingleDto(requestId);
    }

    @Transactional
    public void deleteRequest(String requestId, String simulatedRole) {
        requireRole(simulatedRole, "REQUESTING_ENTITY", "Only a Requesting Entity can delete pending stock requests.");

        StockRequest req = requestRepository.findDetailedById(requestId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock request not found: " + requestId));

        if (!"PENDING".equals(req.getStatus())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Cannot delete request " + requestId + " because its status is " + req.getStatus()
                    + ". Approved, dispatched, and completed requests must be kept for audit history."
            );
        }

        // CascadeType.ALL + orphanRemoval = true removes child stock_request_item rows automatically
        requestRepository.delete(req);
        requestRepository.flush();
    }

    @Transactional
    public StockRequestDto approveRequest(String requestId, ApproveStockRequestPayload payload, String simulatedRole, String userEmail) {
        requireRole(simulatedRole, "WAREHOUSE_MANAGER", "Only Warehouse Managers or Administrators can approve stock requests.");

        StockRequest req = requestRepository.findDetailedById(requestId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock request not found."));

        if (!"PENDING".equals(req.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only PENDING requests can be reviewed.");
        }

        User manager = resolveUser(userEmail);
        Map<String, Integer> overrides = (payload != null && payload.approvedQuantities() != null)
            ? payload.approvedQuantities()
            : Collections.emptyMap();

        int totalApproved = 0;
        boolean anyPartial = false;

        for (StockRequestItem item : req.getItems()) {
            int approvedQty = overrides.getOrDefault(item.getItemId(), item.getRequestedQuantity());
            if (approvedQty < 0 || approvedQty > item.getRequestedQuantity()) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Approved quantity for " + item.getProduct().getProductName() + " must be between 0 and " + item.getRequestedQuantity() + "."
                );
            }

            if (approvedQty < item.getRequestedQuantity()) {
                anyPartial = true;
            }
            totalApproved += approvedQty;

            if (approvedQty > 0) {
                Inventory inv = lockPrimaryInventory(item.getProduct().getProductId());
                int available = inv.getCurrentStock() - inv.getReservedStock();
                if (approvedQty > available) {
                    throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Insufficient unreserved stock for " + item.getProduct().getProductName() + " (Available: " + available + ")."
                    );
                }

                // Reserve approved units immediately (satisfies chk_reserved_le_current)
                inv.setReservedStock(inv.getReservedStock() + approvedQty);
                inv.setUpdatedAt(OffsetDateTime.now());
                inventoryRepository.save(inv);
            }

            item.setApprovedQuantity(approvedQty);
        }

        if (totalApproved == 0) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "At least 1 unit must be approved. Use Reject Entire Request if no stock can be allocated."
            );
        }

        if (anyPartial && (payload == null || payload.managerRemarks() == null || payload.managerRemarks().isBlank())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Please add manager remarks explaining the partial quantity allocation."
            );
        }

        req.setStatus(anyPartial ? "PARTIALLY_APPROVED" : "APPROVED");
        req.setApprovedBy(manager);
        req.setApprovedAt(OffsetDateTime.now());
        if (payload != null && payload.managerRemarks() != null && !payload.managerRemarks().isBlank()) {
            req.setRejectionReason(payload.managerRemarks().trim());
        }
        requestRepository.save(req);

        return getSingleDto(requestId);
    }

    @Transactional
    public StockRequestDto rejectRequest(String requestId, ApproveStockRequestPayload payload, String simulatedRole, String userEmail) {
        requireRole(simulatedRole, "WAREHOUSE_MANAGER", "Only Warehouse Managers or Administrators can reject stock requests.");

        StockRequest req = requestRepository.findDetailedById(requestId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock request not found."));

        if (!"PENDING".equals(req.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only PENDING requests can be rejected.");
        }

        req.setStatus("REJECTED");
        req.setApprovedBy(resolveUser(userEmail));
        req.setApprovedAt(OffsetDateTime.now());
        req.setRejectionReason(
            (payload != null && payload.managerRemarks() != null && !payload.managerRemarks().isBlank())
                ? payload.managerRemarks().trim()
                : "Rejected by Warehouse Manager"
        );
        requestRepository.save(req);

        return getSingleDto(requestId);
    }

    @Transactional
    public StockRequestDto dispatchRequest(String requestId, String simulatedRole, String userEmail) {
        requireRole(simulatedRole, "WAREHOUSE_MANAGER", "Only Warehouse Managers or Administrators can dispatch approved requests.");

        StockRequest req = requestRepository.findDetailedById(requestId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock request not found."));

        if (!"APPROVED".equals(req.getStatus()) && !"PARTIALLY_APPROVED".equals(req.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only APPROVED or PARTIALLY_APPROVED requests can be dispatched.");
        }

        User dispatcher = resolveUser(userEmail);

        for (StockRequestItem item : req.getItems()) {
            int dispatchQty = item.getApprovedQuantity();
            if (dispatchQty <= 0) continue;

            Inventory inv = lockPrimaryInventory(item.getProduct().getProductId());
            if (inv.getCurrentStock() < dispatchQty) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Physical stock insufficient for " + item.getProduct().getProductName()
                );
            }

            // Deduct both physical stock and reserved stock atomically
            inv.setCurrentStock(inv.getCurrentStock() - dispatchQty);
            inv.setReservedStock(Math.max(0, inv.getReservedStock() - dispatchQty));
            inv.setUpdatedAt(OffsetDateTime.now());
            inventoryRepository.save(inv);

            item.setDispatchedQuantity(dispatchQty);

            // Log immutable movement so StockMovementsPage displays it immediately
            StockTransaction tx = new StockTransaction();
            tx.setTransactionId("MOV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
            tx.setInventory(inv);
            tx.setPerformedBy(dispatcher);
            tx.setTransactionType("OUTLET_REQUEST");
            tx.setQuantity(-dispatchQty);
            tx.setTransactionDate(OffsetDateTime.now());
            tx.setReferenceType("STOCK_REQUEST");
            tx.setReferenceId(req.getRequestId());
            tx.setNotes("Outlet request dispatched (" + req.getRequester().getName() + "): " + req.getPurpose());
            transactionRepository.save(tx);
        }

        req.setStatus("DISPATCHED");
        req.setDispatchedAt(OffsetDateTime.now());
        requestRepository.save(req);

        return getSingleDto(requestId);
    }

    @Transactional
    public StockRequestDto confirmReceipt(String requestId, String simulatedRole) {
        requireRole(simulatedRole, "REQUESTING_ENTITY", "Only a Requesting Entity can confirm receipt of dispatched stock.");

        StockRequest req = requestRepository.findDetailedById(requestId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stock request not found."));

        if (!"DISPATCHED".equals(req.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only DISPATCHED requests can be marked as received.");
        }

        req.setStatus("RECEIVED");
        requestRepository.save(req);

        return getSingleDto(requestId);
    }

    private void requireRole(String actualRole, String expectedRole, String message) {
        String normalized = actualRole == null ? "" : actualRole.trim().toUpperCase().replace(" ", "_");
        if (!expectedRole.equals(normalized)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, message + " (Current topbar role: " + actualRole + ")");
        }
    }

    private Inventory lockPrimaryInventory(String productId) {
        List<Inventory> rows = inventoryRepository.findByProductIdForUpdate(productId);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No inventory record found for SKU " + productId);
        }
        return rows.get(0);
    }

    private User resolveUser(String userEmail) {
        if (userEmail != null && !userEmail.isBlank()) {
            return userRepository.findByEmailIgnoreCase(userEmail.trim())
                .orElseGet(() -> userRepository.findFirstByOrderByCreatedAtAsc().orElseThrow());
        }
        return userRepository.findFirstByOrderByCreatedAtAsc()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No users seeded in database."));
    }

    private StockRequestDto getSingleDto(String requestId) {
        return getAllRequests().stream()
            .filter(r -> r.requestId().equals(requestId))
            .findFirst()
            .orElseThrow();
    }

    private StockRequestDto toDto(StockRequest sr, Map<String, Integer> availableBySku) {
        List<StockRequestItemDto> itemDtos = sr.getItems().stream()
            .map(i -> {
                int shortfall = Math.max(0, i.getRequestedQuantity() - i.getApprovedQuantity());
                return new StockRequestItemDto(
                    i.getItemId(),
                    i.getProduct().getProductId(),
                    i.getProduct().getProductName(),
                    i.getProduct().getUnit(),
                    i.getRequestedQuantity(),
                    i.getApprovedQuantity(),
                    i.getDispatchedQuantity(),
                    shortfall,
                    availableBySku.getOrDefault(i.getProduct().getProductId(), 0)
                );
            })
            .toList();

        boolean isPartial = "PARTIALLY_APPROVED".equals(sr.getStatus())
            || itemDtos.stream().anyMatch(item -> item.approvedQuantity() > 0 && item.shortfallQuantity() > 0);

        return new StockRequestDto(
            sr.getRequestId(),
            sr.getRequester().getName(),
            sr.getApprovedBy() != null ? sr.getApprovedBy().getName() : null,
            sr.getRequestDate(),
            UI_FORMATTER.format(sr.getRequestDate()),
            sr.getRequiredDate(),
            sr.getStatus(),
            isPartial,
            sr.getPurpose() != null ? sr.getPurpose() : "",
            sr.getRejectionReason(),
            itemDtos
        );
    }
}