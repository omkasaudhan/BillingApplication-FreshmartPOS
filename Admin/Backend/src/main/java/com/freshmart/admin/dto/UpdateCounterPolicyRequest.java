package com.freshmart.admin.dto;

public record UpdateCounterPolicyRequest(
    String activeUserId,
    String sessionStartedAt,
    Boolean requirePinQuickSwitch,
    Integer idleLockMinutes,
    Boolean restrictToAssignedUsers
) {}
