
package com.intellistock.backend.procurement.supplier.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "supplier_evaluation", schema = "public")
public class SupplierEvaluation {

    @Id
    @Column(name = "evaluation_id", length = 50, nullable = false)
    private String evaluationId;

    @Column(name = "supplier_id", length = 50, nullable = false)
    private String supplierId;

    @Column(name = "evaluated_by", length = 50)
    private String evaluatedBy;

    @Column(name = "evaluation_period", length = 50)
    private String evaluationPeriod;

    @Column(name = "evaluation_date")
    private LocalDate evaluationDate;

    @Column(name = "lead_time_score")
    private Double leadTimeScore;

    @Column(name = "cost_score")
    private Double costScore;

    @Column(name = "quality_score")
    private Double qualityScore;

    @Column(name = "overall_score")
    private Double overallScore;

    public SupplierEvaluation() {
    }

    public String getEvaluationId() {
        return evaluationId;
    }

    public void setEvaluationId(String evaluationId) {
        this.evaluationId = evaluationId;
    }

    public String getSupplierId() {
        return supplierId;
    }

    public void setSupplierId(String supplierId) {
        this.supplierId = supplierId;
    }

    public String getEvaluatedBy() {
        return evaluatedBy;
    }

    public void setEvaluatedBy(String evaluatedBy) {
        this.evaluatedBy = evaluatedBy;
    }

    public String getEvaluationPeriod() {
        return evaluationPeriod;
    }

    public void setEvaluationPeriod(String evaluationPeriod) {
        this.evaluationPeriod = evaluationPeriod;
    }

    public LocalDate getEvaluationDate() {
        return evaluationDate;
    }

    public void setEvaluationDate(LocalDate evaluationDate) {
        this.evaluationDate = evaluationDate;
    }

    public Double getLeadTimeScore() {
        return leadTimeScore;
    }

    public void setLeadTimeScore(Double leadTimeScore) {
        this.leadTimeScore = leadTimeScore;
    }

    public Double getCostScore() {
        return costScore;
    }

    public void setCostScore(Double costScore) {
        this.costScore = costScore;
    }

    public Double getQualityScore() {
        return qualityScore;
    }

    public void setQualityScore(Double qualityScore) {
        this.qualityScore = qualityScore;
    }

    public Double getOverallScore() {
        return overallScore;
    }

    public void setOverallScore(Double overallScore) {
        this.overallScore = overallScore;
    }
}
