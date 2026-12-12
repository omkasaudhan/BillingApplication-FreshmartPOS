package com.freshmart.admin.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

public record SaveUserRequest(
    String id,
    @NotBlank String fullName,
    @NotBlank String username,
    String employeeCode,
    String email,
    String phone,
    String roleId,
    String status,
    LoginConfigDto loginConfig,
    List<Object> allowedCounterIds,
    PermissionsDto permissions,
    String notes
) {}
