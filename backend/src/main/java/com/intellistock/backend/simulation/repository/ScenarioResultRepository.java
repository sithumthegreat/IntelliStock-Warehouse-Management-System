package com.intellistock.backend.simulation.repository;

import com.intellistock.backend.simulation.entity.ScenarioResult;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ScenarioResultRepository extends JpaRepository<ScenarioResult, String> {
    List<ScenarioResult> findByScenarioScenarioId(String scenarioId);
}