
package com.intellistock.backend.procurement.supplier.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "supplier", schema = "public")
public class Supplier {

    @Id
    @Column(name = "supplier_id", length = 50, nullable = false)
    private String supplierId;

    @Column(name = "company_name", length = 200, nullable = false)
    private String companyName;

    @Column(name = "contact_person", length = 150)
    private String contactPerson;

    @Column(name = "email", length = 255, nullable = false)
    private String email;

    @Column(name = "phone", length = 50)
    private String phone;

    @Column(name = "address", columnDefinition = "text")
    private String address;

    @Column(name = "default_lead_time", nullable = false)
    private Integer defaultLeadTime;

    @Column(name = "status", nullable = false)
    private String status;

    public Supplier() {
    }

    public String getSupplierId() {
        return supplierId;
    }

    public void setSupplierId(String supplierId) {
        this.supplierId = supplierId;
    }

    public String getCompanyName() {
        return companyName;
    }

    public void setCompanyName(String companyName) {
        this.companyName = companyName;
    }

    public String getContactPerson() {
        return contactPerson;
    }

    public void setContactPerson(String contactPerson) {
        this.contactPerson = contactPerson;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public Integer getDefaultLeadTime() {
        return defaultLeadTime;
    }

    public void setDefaultLeadTime(Integer defaultLeadTime) {
        this.defaultLeadTime = defaultLeadTime;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
