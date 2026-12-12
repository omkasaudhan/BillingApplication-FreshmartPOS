package com.freshmart.admin.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "admin_users")
public class AdminUser {

    @Id
    @Column(length = 30)
    private String id;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, unique = true, length = 60)
    private String username;

    @Column(name = "employee_code", nullable = false, length = 30)
    private String employeeCode;

    @Column(length = 120)
    private String email = "";

    @Column(length = 30)
    private String phone = "";

    @Column(name = "role_id", nullable = false, length = 40)
    private String roleId = "cashier";

    @Column(nullable = false, length = 20)
    private String status = "active";

    @Column(name = "last_login_at", length = 60)
    private String lastLoginAt;

    @Column(name = "last_login_counter_id")
    private Long lastLoginCounterId;

    @Column(name = "created_at", nullable = false, length = 30)
    private String createdAt;

    @Column(length = 500)
    private String notes = "";

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "admin_user_counters", joinColumns = @JoinColumn(name = "user_id"))
    @OrderColumn(name = "sort_order")
    @Column(name = "counter_token", nullable = false, length = 20)
    private List<String> allowedCounterTokens = new ArrayList<>();

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private UserLoginConfigEntity loginConfig;

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private UserPermissionEntity permissions;

    public AdminUser() {
    }

    public void attachLoginConfig(UserLoginConfigEntity config) {
        this.loginConfig = config;
        if (config != null) {
            config.setUser(this);
        }
    }

    public void attachPermissions(UserPermissionEntity perms) {
        this.permissions = perms;
        if (perms != null) {
            perms.setUser(this);
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getEmployeeCode() { return employeeCode; }
    public void setEmployeeCode(String employeeCode) { this.employeeCode = employeeCode; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getRoleId() { return roleId; }
    public void setRoleId(String roleId) { this.roleId = roleId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getLastLoginAt() { return lastLoginAt; }
    public void setLastLoginAt(String lastLoginAt) { this.lastLoginAt = lastLoginAt; }
    public Long getLastLoginCounterId() { return lastLoginCounterId; }
    public void setLastLoginCounterId(Long lastLoginCounterId) { this.lastLoginCounterId = lastLoginCounterId; }
    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public List<String> getAllowedCounterTokens() { return allowedCounterTokens; }
    public void setAllowedCounterTokens(List<String> allowedCounterTokens) { this.allowedCounterTokens = allowedCounterTokens; }
    public UserLoginConfigEntity getLoginConfig() { return loginConfig; }
    public UserPermissionEntity getPermissions() { return permissions; }
}
