package com.freshmart.admin.dto;

public record LoginConfigDto(
    String authMethod,
    String passwordValue,
    String quickPin,
    boolean forcePasswordReset,
    int failedAttempts,
    String passwordUpdatedAt,
    boolean canApproveSupervisorOverrides
) {}
