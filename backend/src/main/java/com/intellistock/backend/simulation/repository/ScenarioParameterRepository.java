package com.intellistock.backend.simulation.repository;

import com.intellistock.backend.simulation.entity.ScenarioParameter;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ScenarioParameterRepository extends JpaRepository<ScenarioParameter, String> {
    List<ScenarioParameter> findByScenarioScenarioId(String scenarioId);
}