package com.freshmart.admin.dto;

import java.math.BigDecimal;

public record CounterPolicyDto(
    Long id,
    String name,
    String section,
    String status,
    BigDecimal amount,
    int itemsCount,
    String mode,
    String activeBillNo,
    String activeUserId,
    String sessionStartedAt,
    boolean requirePinQuickSwitch,
    int idleLockMinutes,
    boolean restrictToAssignedUsers
) {}
