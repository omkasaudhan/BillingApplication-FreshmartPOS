package com.freshmart.admin.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "admin_counter_policies")
public class CounterPolicyEntity {

    @Id
    private Long id;

    @Column(nullable = false, length = 60)
    private String name;

    @Column(nullable = false, length = 60)
    private String section;

    @Column(nullable = false, length = 20)
    private String status = "blank";

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount = BigDecimal.ZERO;

    @Column(name = "items_count", nullable = false)
    private int itemsCount = 0;

    @Column(nullable = false, length = 20)
    private String mode = "Walk-In";

    @Column(name = "active_bill_no", length = 30)
    private String activeBillNo;

    @Column(name = "active_user_id", length = 30)
    private String activeUserId;

    @Column(name = "session_started_at", length = 60)
    private String sessionStartedAt;

    @Column(name = "require_pin_quick_switch", nullable = false)
    private boolean requirePinQuickSwitch = true;

    @Column(name = "idle_lock_minutes", nullable = false)
    private int idleLockMinutes = 10;

    @Column(name = "restrict_to_assigned_users", nullable = false)
    private boolean restrictToAssignedUsers = false;

    public CounterPolicyEntity() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSection() { return section; }
    public void setSection(String section) { this.section = section; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public int getItemsCount() { return itemsCount; }
    public void setItemsCount(int itemsCount) { this.itemsCount = itemsCount; }
    public String getMode() { return mode; }
    public void setMode(String mode) { this.mode = mode; }
    public String getActiveBillNo() { return activeBillNo; }
    public void setActiveBillNo(String activeBillNo) { this.activeBillNo = activeBillNo; }
    public String getActiveUserId() { return activeUserId; }
    public void setActiveUserId(String activeUserId) { this.activeUserId = activeUserId; }
    public String getSessionStartedAt() { return sessionStartedAt; }
    public void setSessionStartedAt(String sessionStartedAt) { this.sessionStartedAt = sessionStartedAt; }
    public boolean isRequirePinQuickSwitch() { return requirePinQuickSwitch; }
    public void setRequirePinQuickSwitch(boolean requirePinQuickSwitch) { this.requirePinQuickSwitch = requirePinQuickSwitch; }
    public int getIdleLockMinutes() { return idleLockMinutes; }
    public void setIdleLockMinutes(int idleLockMinutes) { this.idleLockMinutes = idleLockMinutes; }
    public boolean isRestrictToAssignedUsers() { return restrictToAssignedUsers; }
    public void setRestrictToAssignedUsers(boolean restrictToAssignedUsers) { this.restrictToAssignedUsers = restrictToAssignedUsers; }
}
