package com.freshmart.admin.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "admin_user_login_configs")
public class UserLoginConfigEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @OneToOne
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private AdminUser user;

    @Column(name = "auth_method", nullable = false, length = 30)
    private String authMethod = "password_and_pin";

    @Column(name = "password_value", nullable = false, length = 120)
    private String passwordValue = "Fresh@1234";

    @Column(name = "quick_pin", nullable = false, length = 12)
    private String quickPin = "1234";

    @Column(name = "force_password_reset", nullable = false)
    private boolean forcePasswordReset = false;

    @Column(name = "failed_attempts", nullable = false)
    private int failedAttempts = 0;

    @Column(name = "password_updated_at", nullable = false, length = 30)
    private String passwordUpdatedAt = "";

    @Column(name = "can_approve_supervisor_overrides", nullable = false)
    private boolean canApproveSupervisorOverrides = false;

    public UserLoginConfigEntity() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public AdminUser getUser() { return user; }
    public void setUser(AdminUser user) { this.user = user; }
    public String getAuthMethod() { return authMethod; }
    public void setAuthMethod(String authMethod) { this.authMethod = authMethod; }
    public String getPasswordValue() { return passwordValue; }
    public void setPasswordValue(String passwordValue) { this.passwordValue = passwordValue; }
    public String getQuickPin() { return quickPin; }
    public void setQuickPin(String quickPin) { this.quickPin = quickPin; }
    public boolean isForcePasswordReset() { return forcePasswordReset; }
    public void setForcePasswordReset(boolean forcePasswordReset) { this.forcePasswordReset = forcePasswordReset; }
    public int getFailedAttempts() { return failedAttempts; }
    public void setFailedAttempts(int failedAttempts) { this.failedAttempts = failedAttempts; }
    public String getPasswordUpdatedAt() { return passwordUpdatedAt; }
    public void setPasswordUpdatedAt(String passwordUpdatedAt) { this.passwordUpdatedAt = passwordUpdatedAt; }
    public boolean isCanApproveSupervisorOverrides() { return canApproveSupervisorOverrides; }
    public void setCanApproveSupervisorOverrides(boolean canApproveSupervisorOverrides) { this.canApproveSupervisorOverrides = canApproveSupervisorOverrides; }
}
