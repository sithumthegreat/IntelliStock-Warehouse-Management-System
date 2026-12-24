package com.intellistock.backend.simulation.repository;

import com.intellistock.backend.simulation.entity.WhatIfScenario;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WhatIfScenarioRepository extends JpaRepository<WhatIfScenario, String> {
    List<WhatIfScenario> findAllByOrderByCreatedAtDesc();
    List<WhatIfScenario> findByIsArchivedOrderByCreatedAtDesc(boolean isArchived);
}