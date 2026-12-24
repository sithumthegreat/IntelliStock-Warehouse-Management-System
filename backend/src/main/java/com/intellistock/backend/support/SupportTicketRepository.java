package com.intellistock.backend.support;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, String> {
    List<SupportTicket> findByStatusIgnoreCase(String status);
    List<SupportTicket> findByCreatedByRoleIgnoreCase(String createdByRole);
    List<SupportTicket> findByStatusIgnoreCaseAndCreatedByRoleIgnoreCase(String status, String createdByRole);
}