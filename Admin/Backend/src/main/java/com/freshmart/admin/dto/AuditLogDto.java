package com.freshmart.admin.dto;

public record AuditLogDto(
    String id,
    String timestamp,
    String actor,
    String targetName,
    String targetUserId,
    String category,
    String action,
    String details
) {}
