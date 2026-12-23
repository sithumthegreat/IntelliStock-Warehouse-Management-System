package com.intellistock.backend.shared.repository;

import com.intellistock.backend.shared.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, String> {

    Optional<User> findFirstByOrderByCreatedAtAsc();

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmail(String email);

    Optional<User> findByExternalAuthId(String externalAuthId);
}
