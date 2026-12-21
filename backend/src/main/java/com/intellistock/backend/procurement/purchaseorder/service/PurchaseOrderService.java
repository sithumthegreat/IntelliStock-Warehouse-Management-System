
package com.intellistock.backend.procurement.purchaseorder.service;

import com.intellistock.backend.inventory.entity.Product;
import com.intellistock.backend.procurement.purchaseorder.dto.PurchaseOrderItemRequest;
import com.intellistock.backend.procurement.purchaseorder.dto.PurchaseOrderRequest;
import com.intellistock.backend.procurement.purchaseorder.entity.PurchaseOrder;
import com.intellistock.backend.procurement.purchaseorder.entity.PurchaseOrderItem;
import com.intellistock.backend.procurement.purchaseorder.repository.PurchaseOrderItemRepository;
import com.intellistock.backend.procurement.purchaseorder.repository.PurchaseOrderRepository;
import com.intellistock.backend.procurement.supplier.entity.Supplier;
import com.intellistock.backend.procurement.supplier.repository.SupplierRepository;

import jakarta.persistence.EntityManager;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class PurchaseOrderService {

    private final PurchaseOrderRepository purchaseOrderRepository;
    private final PurchaseOrderItemRepository purchaseOrderItemRepository;
    private final SupplierRepository supplierRepository;
    private final EntityManager entityManager;
    private final JdbcTemplate jdbcTemplate;

    public PurchaseOrderService(
            PurchaseOrderRepository purchaseOrderRepository,
            PurchaseOrderItemRepository purchaseOrderItemRepository,
            SupplierRepository supplierRepository,
            EntityManager entityManager,
            JdbcTemplate jdbcTemplate) {

        this.purchaseOrderRepository = purchaseOrderRepository;
        this.purchaseOrderItemRepository = purchaseOrderItemRepository;
        this.supplierRepository = supplierRepository;
        this.entityManager = entityManager;
        this.jdbcTemplate = jdbcTemplate;
    }

    // --------------------------------------------------
    // CREATE PURCHASE ORDER
    // --------------------------------------------------

    @Transactional
    public PurchaseOrder createPurchaseOrder(PurchaseOrderRequest request) {

        if (request.getSupplierId() == null ||
                request.getSupplierId().isBlank()) {
            throw new IllegalArgumentException("Supplier ID is required.");
        }

        if (request.getCreatedByEmail() == null ||
                request.getCreatedByEmail().isBlank()) {
            throw new IllegalArgumentException("Creator email is required.");
        }

        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new IllegalArgumentException(
                    "At least one purchase order item is required."
            );
        }

        Supplier supplier = supplierRepository.findById(request.getSupplierId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Supplier not found."));

        String createdBy = jdbcTemplate.queryForObject(
                "SELECT user_id FROM public.users " +
                "WHERE LOWER(email) = LOWER(?) AND LOWER(status) = 'active'",
                String.class,
                request.getCreatedByEmail().trim()
        );

        PurchaseOrder purchaseOrder = new PurchaseOrder();

        purchaseOrder.setPoId(
                "PO-" + LocalDate.now().getYear() + "-" +
                UUID.randomUUID().toString().substring(0, 8).toUpperCase()
        );

        purchaseOrder.setSupplier(supplier);
        purchaseOrder.setCreatedBy(createdBy);
        purchaseOrder.setOrderDate(OffsetDateTime.now());
        purchaseOrder.setExpectedDeliveryDate(
                request.getExpectedDeliveryDate()
        );
        purchaseOrder.setStatus("SENT");
        purchaseOrder.setSentAt(OffsetDateTime.now());
        purchaseOrder.setDeliveryStatus("PENDING");

        double totalAmount = 0;
        Set<String> productIds = new HashSet<>();

        for (PurchaseOrderItemRequest itemRequest : request.getItems()) {

            if (itemRequest.getProductId() == null ||
                    itemRequest.getProductId().isBlank()) {
                throw new IllegalArgumentException("Product ID is required.");
            }

            if (itemRequest.getOrderedQuantity() == null ||
                    itemRequest.getOrderedQuantity() <= 0) {
                throw new IllegalArgumentException(
                        "Quantity must be greater than zero."
                );
            }

            if (itemRequest.getUnitPrice() == null ||
                    itemRequest.getUnitPrice() < 0) {
                throw new IllegalArgumentException(
                        "Unit price cannot be negative."
                );
            }

            if (!productIds.add(itemRequest.getProductId())) {
                throw new IllegalArgumentException(
                        "Duplicate products are not allowed."
                );
            }

            Product product = entityManager.find(
                    Product.class,
                    itemRequest.getProductId()
            );

            if (product == null) {
                throw new IllegalArgumentException(
                        "Product not found: " + itemRequest.getProductId()
                );
            }

            totalAmount +=
                    itemRequest.getOrderedQuantity() * itemRequest.getUnitPrice();
        }

        purchaseOrder.setTotalAmount(totalAmount);

        PurchaseOrder savedOrder =
                purchaseOrderRepository.save(purchaseOrder);

        for (PurchaseOrderItemRequest itemRequest : request.getItems()) {

            Product product = entityManager.find(
                    Product.class,
                    itemRequest.getProductId()
            );

            PurchaseOrderItem orderItem = new PurchaseOrderItem();

            orderItem.setItemId(
                    "POI-" +
                    UUID.randomUUID().toString()
                            .substring(0, 12).toUpperCase()
            );

            orderItem.setPurchaseOrder(savedOrder);
            orderItem.setProduct(product);
            orderItem.setOrderedQuantity(itemRequest.getOrderedQuantity());
            orderItem.setReceivedQuantity(0);
            orderItem.setUnitPrice(itemRequest.getUnitPrice());

            double subtotal =
                    itemRequest.getOrderedQuantity() * itemRequest.getUnitPrice();

            orderItem.setSubtotal(subtotal);

            purchaseOrderItemRepository.save(orderItem);
        }

        return savedOrder;
    }

    // --------------------------------------------------
    // CREATE REPLACEMENT PURCHASE ORDER
    // --------------------------------------------------

    @Transactional
    public PurchaseOrder createReplacementPurchaseOrder(
            String originalPoId,
            PurchaseOrderRequest request) {

        PurchaseOrder originalOrder = purchaseOrderRepository.findById(originalPoId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Original purchase order not found."
                        ));

        if (!"REJECTED".equalsIgnoreCase(originalOrder.getStatus())) {
            throw new IllegalArgumentException(
                    "Only rejected purchase orders can be replaced."
            );
        }

        boolean alreadyReplaced = purchaseOrderRepository
                .existsByReplacesPoId(originalPoId);

        if (alreadyReplaced) {
            throw new IllegalArgumentException(
                    "A replacement purchase order already exists."
            );
        }

        PurchaseOrder replacement = createPurchaseOrder(request);

        replacement.setReplacesPoId(originalPoId);

        return purchaseOrderRepository.save(replacement);
    }

    // --------------------------------------------------
    // GET ALL PURCHASE ORDERS
    // --------------------------------------------------

    public List<PurchaseOrder> getAllPurchaseOrders() {
        return purchaseOrderRepository.findAllByOrderByOrderDateDesc();
    }

    // --------------------------------------------------
    // GET PURCHASE ORDER BY ID
    // --------------------------------------------------

    public PurchaseOrder getPurchaseOrderById(String poId) {
        return purchaseOrderRepository.findById(poId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Purchase order not found."));
    }

    // --------------------------------------------------
    // GET PURCHASE ORDER ITEMS
    // --------------------------------------------------

    public List<PurchaseOrderItem> getPurchaseOrderItems(String poId) {
        return purchaseOrderItemRepository.findByPurchaseOrder_PoId(poId);
    }

    // --------------------------------------------------
    // GET PURCHASE ORDERS BY SUPPLIER
    // --------------------------------------------------

    public List<PurchaseOrder> getPurchaseOrdersBySupplier(String supplierId) {
        return purchaseOrderRepository
                .findBySupplier_SupplierIdOrderByOrderDateDesc(supplierId);
    }

    // --------------------------------------------------
    // SUPPLIER ACCEPTS PURCHASE ORDER
    // --------------------------------------------------

    @Transactional
    public PurchaseOrder acceptPurchaseOrder(String poId) {

        PurchaseOrder order = purchaseOrderRepository.findById(poId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Purchase order not found."));

        if (!"SENT".equalsIgnoreCase(order.getStatus())) {
            throw new IllegalArgumentException(
                    "Only pending purchase orders can be accepted."
            );
        }

        OffsetDateTime now = OffsetDateTime.now();

        order.setStatus("ACCEPTED");
        order.setAcceptedAt(now);
        order.setApprovedAt(now);
        order.setRejectionReason(null);
        order.setDeliveryStatus("ACCEPTED");

        return purchaseOrderRepository.save(order);
    }

    // --------------------------------------------------
    // SUPPLIER REJECTS PURCHASE ORDER
    // --------------------------------------------------

    @Transactional
    public PurchaseOrder rejectPurchaseOrder(String poId, String reason) {

        PurchaseOrder order = purchaseOrderRepository.findById(poId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Purchase order not found."));

        if (!"SENT".equalsIgnoreCase(order.getStatus())) {
            throw new IllegalArgumentException(
                    "Only pending purchase orders can be rejected."
            );
        }

        if (reason == null || reason.isBlank()) {
            throw new IllegalArgumentException(
                    "Rejection reason is required."
            );
        }

        order.setStatus("REJECTED");
        order.setRejectionReason(reason.trim());

        return purchaseOrderRepository.save(order);
    }

    // --------------------------------------------------
    // UPDATE DELIVERY TRACKING
    // --------------------------------------------------

    @Transactional
    public PurchaseOrder updateDeliveryStatus(
            String poId,
            String deliveryStatus) {

        PurchaseOrder order = purchaseOrderRepository.findById(poId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Purchase order not found."));

        String currentStatus = order.getStatus();

        if (!"ACCEPTED".equalsIgnoreCase(currentStatus) &&
                !"PARTIALLY_RECEIVED".equalsIgnoreCase(currentStatus)) {

            throw new IllegalArgumentException(
                    "Only accepted purchase orders can update delivery status."
            );
        }

        if (deliveryStatus == null || deliveryStatus.isBlank()) {
            throw new IllegalArgumentException(
                    "Delivery status is required."
            );
        }

        String newStatus = deliveryStatus.trim().toUpperCase();

        if (!newStatus.equals("ACCEPTED") &&
                !newStatus.equals("IN_TRANSIT") &&
                !newStatus.equals("DELIVERED")) {

            throw new IllegalArgumentException(
                    "Invalid delivery status. Use ACCEPTED, IN_TRANSIT or DELIVERED."
            );
        }

        String currentDeliveryStatus = order.getDeliveryStatus();

        if ("DELIVERED".equalsIgnoreCase(currentDeliveryStatus) &&
                !"DELIVERED".equals(newStatus)) {
            throw new IllegalArgumentException(
                    "A delivered order cannot return to an earlier tracking status."
            );
        }

        order.setDeliveryStatus(newStatus);

        if ("DELIVERED".equals(newStatus)) {
            order.setStatus("CLOSED");
            order.setClosedAt(OffsetDateTime.now());
        }

        return purchaseOrderRepository.save(order);
    }
}
