package com.freshmart.admin.dto;

public record RoleBlueprintDto(
    String id,
    String name,
    String description,
    String accent,
    PermissionsDto permissions
) {}
