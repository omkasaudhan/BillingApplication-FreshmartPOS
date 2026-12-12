package com.freshmart.admin.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

public final class ClientAuthDtos {

    private ClientAuthDtos() {
    }

    public record ClientLoginRequest(
        @NotBlank String username,
        String password,
        String quickPin,
        Long counterId
    ) {}

    public record ClientLoginResponse(
        boolean authenticated,
        String message,
        UserDto user,
        CounterPolicyDto counter
    ) {}

    public record ClientLogoutRequest(
        String username,
        Long counterId
    ) {}

    public record PolicyAuthorizeRequest(
        String username,
        Long counterId,
        String billState,
        @NotBlank String action,
        Integer reprintAttemptCount,
        Integer minutesSincePrint,
        Double discountPercent,
        String paymentMethod,
        String overrideSecret,
        String auditReason,
        boolean recordAudit
    ) {}

    public record PolicyAuthorizeResponse(
        boolean allowed,
        String decision,
        String authGate,
        String headline,
        String explanation,
        String approvedBy,
        boolean duplicateWatermarkRequired,
        boolean auditReasonRequired,
        List<String> matchedRules
    ) {}

    public record CreateAuditLogRequest(
        String actor,
        @NotBlank String targetName,
        String targetUserId,
        @NotBlank String category,
        @NotBlank String action,
        @NotBlank String details
    ) {}

    public record UpdateUserStatusRequest(
        @NotBlank String status
    ) {}
}
