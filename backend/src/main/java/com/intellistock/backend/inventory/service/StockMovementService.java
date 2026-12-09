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
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class StockMovementService {

    private final InventoryRepository inventoryRepository;
    private final StockTransactionRepository transactionRepository;
    private final UserRepository userRepository;

    private static final DateTimeFormatter UI_FORMATTER =
        DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a", Locale.ENGLISH)
                         .withZone(ZoneId.of("Asia/Colombo"));

    @Transactional(readOnly = true)
    public List<ProductStockDto> getInventoryProducts() {
        return inventoryRepository.findAllWithProductAndWarehouse().stream()
            .map(inv -> new ProductStockDto(
                inv.getInventoryId(),
                inv.getProduct().getProductId(),
                inv.getProduct().getProductName(),
                inv.getProduct().getCategory(),
                inv.getWarehouse().getName(),
                inv.getCurrentStock(),
                inv.getReservedStock(),
                inv.getAvailableStock() != null
                    ? inv.getAvailableStock()
                    : inv.getCurrentStock() - inv.getReservedStock()
            ))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<StockMovementDto> getAllMovements() {
        return transactionRepository.findAllDetailedOrderByDateDesc().stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    public StockMovementDto recordManualMovement(ManualDispatchRequest req) {
        if (req.quantity() == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity cannot be zero.");
        }
        if (!"AUDIT_CORRECTION".equals(req.type()) && req.quantity() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be positive.");
        }

        Inventory inv = inventoryRepository.findByIdForUpdate(req.inventoryId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inventory record not found."));

        // Determine direction (+IN vs -OUT) and absolute quantity
        boolean isIncoming = "RETURN".equals(req.type())
            || ("AUDIT_CORRECTION".equals(req.type()) && req.quantity() > 0);
        int absQty = Math.abs(req.quantity());

        int updatedStock = isIncoming
            ? inv.getCurrentStock() + absQty
            : inv.getCurrentStock() - absQty;

        // Enforce PostgreSQL constraint: chk_reserved_le_current (reserved_stock <= current_stock)
        if (updatedStock < inv.getReservedStock()) {
            int unreservedAvailable = inv.getCurrentStock() - inv.getReservedStock();
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Insufficient unreserved stock. Only " + unreservedAvailable + " available units can be dispatched."
            );
        }

        User performer = (req.performedByUserId() != null && !req.performedByUserId().isBlank())
            ? userRepository.findById(req.performedByUserId())
                .orElseGet(() -> userRepository.findFirstByOrderByCreatedAtAsc().orElseThrow())
            : userRepository.findFirstByOrderByCreatedAtAsc()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No user found in users table."));

        inv.setCurrentStock(updatedStock);
        inv.setUpdatedAt(OffsetDateTime.now());
        inventoryRepository.save(inv);

        StockTransaction tx = new StockTransaction();
        tx.setTransactionId("MOV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        tx.setInventory(inv);
        tx.setPerformedBy(performer);
        tx.setTransactionType(req.type());
        tx.setQuantity(isIncoming ? absQty : -absQty);
        tx.setTransactionDate(OffsetDateTime.now());
        tx.setReferenceType("MANUAL_DISPATCH");
        tx.setReferenceId(
            (req.reference() != null && !req.reference().isBlank())
                ? req.reference().trim()
                : "DISP-" + System.currentTimeMillis() % 100000
        );
        String prefix = (req.reasonCode() != null && !req.reasonCode().isBlank()) ? "[" + req.reasonCode() + "] " : "";
        tx.setNotes(prefix + req.notes().trim());

        StockTransaction saved = transactionRepository.save(tx);
        return toDto(saved);
    }

    private StockMovementDto toDto(StockTransaction st) {
        boolean isIncoming = st.getQuantity() >= 0;
        String direction = isIncoming ? "IN" : "OUT";
        int absQty = Math.abs(st.getQuantity());

        String badgeText = switch (st.getTransactionType()) {
            case "GOODS_RECEIVED" -> "+ IN (GOODS RECEIVED)";
            case "PRODUCT_ADDED" -> "+ IN (PRODUCT ADDED)";
            case "RETURN" -> "+ IN (RETURN)";
            case "OUTLET_REQUEST" -> "- OUT (OUTLET REQUEST)";
            case "CUSTOMER_ORDER" -> "- OUT (CUSTOMER ORDER)";
            case "DAMAGED" -> "- OUT (DAMAGED)";
            case "WAREHOUSE_TRANSFER" -> "- OUT (TRANSFER)";
            case "AUDIT_CORRECTION" -> isIncoming ? "+ IN (AUDIT ADJ)" : "- OUT (AUDIT ADJ)";
            default -> (isIncoming ? "+ IN (" : "- OUT (") + st.getTransactionType() + ")";
        };

        return new StockMovementDto(
            st.getTransactionId(),
            st.getTransactionDate(),
            UI_FORMATTER.format(st.getTransactionDate()),
            st.getInventory().getProduct().getProductId(),
            st.getInventory().getProduct().getProductName(),
            st.getTransactionType(),
            badgeText,
            direction,
            absQty,
            st.getReferenceId() != null ? st.getReferenceId() : st.getReferenceType(),
            st.getPerformedBy().getName(),
            st.getNotes() != null ? st.getNotes() : ""
        );
    }
}