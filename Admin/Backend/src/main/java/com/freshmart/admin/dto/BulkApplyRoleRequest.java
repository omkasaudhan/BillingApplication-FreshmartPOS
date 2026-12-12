package com.freshmart.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record BulkApplyRoleRequest(
    @NotBlank String roleId,
    @NotEmpty List<String> userIds
) {}
