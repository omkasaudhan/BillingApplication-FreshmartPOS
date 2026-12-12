package com.freshmart.pos.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;
import java.util.Map;

public final class AdminIntegrationDtos {

    private AdminIntegrationDtos() {
    }

    public record ClientPosLoginRequest(
        @NotBlank String username,
        String password,
        String quickPin,
        Long counterId
    ) {}

    public record ClientPosLogoutRequest(
        String username,
        Long counterId
    ) {}

    public record ClientPosLoginResponse(
        boolean authenticated,
        String message,
        Map<String, Object> user,
        Map<String, Object> counter
    ) {}

    public record PolicyCheckPayload(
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

    public record PolicyDecisionDto(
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

    public record ReprintBillRequest(
        String username,
        Long counterId,
        String overrideSecret
    ) {}

    public record ReprintBillResponse(
        BillOrderResponse order,
        int reprintCount,
        boolean duplicateWatermarkRequired,
        String approvedBy,
        String message
    ) {}

    public record VoidBillRequest(
        String username,
        Long counterId,
        String overrideSecret,
        String reason
    ) {}
}
