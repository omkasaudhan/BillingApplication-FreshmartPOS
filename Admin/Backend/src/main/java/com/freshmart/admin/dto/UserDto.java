package com.freshmart.admin.dto;

import java.util.List;

public record UserDto(
    String id,
    String fullName,
    String username,
    String employeeCode,
    String email,
    String phone,
    String roleId,
    String status,
    LoginConfigDto loginConfig,
    List<Object> allowedCounterIds,
    PermissionsDto permissions,
    String lastLoginAt,
    Long lastLoginCounterId,
    String createdAt,
    String notes
) {}
