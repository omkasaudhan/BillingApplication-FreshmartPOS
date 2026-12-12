package com.freshmart.pos.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/**
 * Checkout lane, express counter, or online packing bay state.
 */
@Entity
@Table(name = "billing_counters")
public class BillingCounter {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false, unique = true, length = 60)
    private String name;

    @NotBlank
    @Column(nullable = false, length = 60)
    private String section;

    @NotBlank
    @Column(nullable = false, length = 20)
    private String status = "blank";

    @NotNull
    @DecimalMin("0.00")
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount = BigDecimal.ZERO;

    @NotNull
    @Min(0)
    @Column(name = "items_count", nullable = false)
    private Integer itemsCount = 0;

    @NotBlank
    @Column(nullable = false, length = 20)
    private String mode = "Walk-In";

    @Column(name = "active_bill_no", length = 30)
    private String activeBillNo;

    public BillingCounter() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getSection() {
        return section;
    }

    public void setSection(String section) {
        this.section = section;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public Integer getItemsCount() {
        return itemsCount;
    }

    public void setItemsCount(Integer itemsCount) {
        this.itemsCount = itemsCount;
    }

    public String getMode() {
        return mode;
    }

    public void setMode(String mode) {
        this.mode = mode;
    }

    public String getActiveBillNo() {
        return activeBillNo;
    }

    public void setActiveBillNo(String activeBillNo) {
        this.activeBillNo = activeBillNo;
    }
}
