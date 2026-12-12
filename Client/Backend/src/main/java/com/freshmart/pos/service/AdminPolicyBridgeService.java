package com.freshmart.pos.service;

import com.freshmart.pos.dto.AdminIntegrationDtos.ClientPosLoginRequest;
import com.freshmart.pos.dto.AdminIntegrationDtos.ClientPosLoginResponse;
import com.freshmart.pos.dto.AdminIntegrationDtos.ClientPosLogoutRequest;
import com.freshmart.pos.dto.AdminIntegrationDtos.PolicyCheckPayload;
import com.freshmart.pos.dto.AdminIntegrationDtos.PolicyDecisionDto;
import com.freshmart.pos.entity.StoreSettings;
import com.freshmart.pos.exception.BusinessRuleException;
import com.freshmart.pos.exception.PolicyAuthorizationException;
import com.freshmart.pos.repository.StoreSettingsRepository;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Bridges FreshMart Client POS operations to the Admin Backend (:8082) for
 * operator authentication and live billing/edit/reprint/payment policy enforcement.
 */
@Service
public class AdminPolicyBridgeService {

    private static final Logger log = LoggerFactory.getLogger(AdminPolicyBridgeService.class);

    private final RestClient adminRestClient;
    private final StoreSettingsRepository settingsRepository;
    private final boolean enforcementEnabled;
    private final boolean failOpenWhenOffline;

    public AdminPolicyBridgeService(
        RestClient adminBackendRestClient,
        StoreSettingsRepository settingsRepository,
        @Value("${freshmart.admin.enabled:true}") boolean enforcementEnabled,
        @Value("${freshmart.admin.fail-open-when-offline:true}") boolean failOpenWhenOffline
    ) {
        this.adminRestClient = adminBackendRestClient;
        this.settingsRepository = settingsRepository;
        this.enforcementEnabled = enforcementEnabled;
        this.failOpenWhenOffline = failOpenWhenOffline;
    }

    public boolean isAdminBackendHealthy() {
        try {
            adminRestClient.get()
                .uri("/api/client-auth/health")
                .retrieve()
                .toBodilessEntity();
            return true;
        } catch (Exception ex) {
            return false;
        }
    }

    @Transactional
    public ClientPosLoginResponse loginOperator(ClientPosLoginRequest req) {
        try {
            ClientPosLoginResponse res = adminRestClient.post()
                .uri("/api/client-auth/login")
                .body(req)
                .retrieve()
                .body(ClientPosLoginResponse.class);

            if (res != null && res.authenticated()) {
                StoreSettings settings = settingsRepository.findById(1L)
                    .orElseGet(() -> settingsRepository.save(new StoreSettings()));
                settings.setBillerName(req.username().trim());
                settings.setAuthenticatedOperator(req.username().trim());
                settingsRepository.save(settings);
            }
            return res;
        } catch (RestClientResponseException ex) {
            throw new BusinessRuleException(extractErrorMessage(ex, "Client login rejected by Admin policy."));
        } catch (Exception ex) {
            throw new BusinessRuleException("Unable to reach Admin Backend (:8082) for login: " + ex.getMessage());
        }
    }

    @Transactional
    public void logoutOperator(ClientPosLogoutRequest req) {
        try {
            adminRestClient.post()
                .uri("/api/client-auth/logout")
                .body(req)
                .retrieve()
                .toBodilessEntity();
        } catch (Exception ex) {
            log.warn("Admin logout sync failed: {}", ex.getMessage());
        }

        settingsRepository.findById(1L).ifPresent(settings -> {
            if (req.username() == null || req.username().isBlank()
                || settings.getBillerName().equalsIgnoreCase(req.username().trim())
                || (settings.getAuthenticatedOperator() != null
                    && settings.getAuthenticatedOperator().equalsIgnoreCase(req.username().trim()))) {
                settings.setBillerName("biller");
                settings.setAuthenticatedOperator(null);
                settingsRepository.save(settings);
            }
        });
    }

    public Map<String, Object> fetchOperatorPermissions(String username) {
        try {
            return adminRestClient.get()
                .uri("/api/client-auth/users/{username}/permissions", username.trim())
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});
        } catch (RestClientResponseException ex) {
            throw new BusinessRuleException(extractErrorMessage(ex, "Unable to fetch operator permissions."));
        } catch (Exception ex) {
            throw new BusinessRuleException("Admin Backend (:8082) unavailable: " + ex.getMessage());
        }
    }

    public PolicyDecisionDto checkPolicy(PolicyCheckPayload payload) {
        try {
            PolicyDecisionDto decision = adminRestClient.post()
                .uri("/api/client-policy/authorize")
                .body(payload)
                .retrieve()
                .body(PolicyDecisionDto.class);
            if (decision == null) {
                throw new PolicyAuthorizationException("DENIED", "none", "Empty policy response from Admin Backend.");
            }
            return decision;
        } catch (RestClientResponseException ex) {
            throw new BusinessRuleException(extractErrorMessage(ex, "Policy evaluation failed."));
        } catch (PolicyAuthorizationException ex) {
            throw ex;
        } catch (Exception ex) {
            if (failOpenWhenOffline) {
                log.warn("Admin Backend (:8082) offline; fail-open allowed action '{}': {}", payload.action(), ex.getMessage());
                return new PolicyDecisionDto(
                    true, "ALLOWED", "none",
                    "Admin Offline (Fail-Open)",
                    "Admin Backend unreachable; local POS fallback permitted operation.",
                    null, false, false, List.of("admin_offline_fail_open")
                );
            }
            throw new PolicyAuthorizationException(
                "DENIED", "none",
                "Admin Backend (:8082) is required to authorize '" + payload.action() + "'."
            );
        }
    }

    public PolicyDecisionDto enforceFromContextIfActive(
        String explicitUsername,
        Long counterId,
        String billState,
        String action,
        Integer reprintAttemptCount,
        Integer minutesSincePrint,
        Double discountPercent,
        String paymentMethod,
        String explicitSecret,
        String explicitReason,
        boolean recordAudit
    ) {
        if (!enforcementEnabled) {
            return new PolicyDecisionDto(true, "ALLOWED", "none", "Enforcement Disabled", "", null, false, false, List.of());
        }

        String operator = resolveOperatorUsername(explicitUsername);
        if (operator == null) {
            return new PolicyDecisionDto(true, "ALLOWED", "none", "Default Local Biller", "", null, false, false, List.of());
        }

        String secret = (explicitSecret != null && !explicitSecret.isBlank())
            ? explicitSecret
            : readHeader("X-Pos-Override-Secret");
        String reason = (explicitReason != null && !explicitReason.isBlank())
            ? explicitReason
            : readHeader("X-Pos-Reason");

        PolicyDecisionDto decision = checkPolicy(new PolicyCheckPayload(
            operator,
            counterId,
            billState,
            action,
            reprintAttemptCount,
            minutesSincePrint,
            discountPercent,
            paymentMethod,
            secret,
            reason,
            recordAudit
        ));

        if (!decision.allowed()) {
            throw new PolicyAuthorizationException(
                decision.decision(),
                decision.authGate(),
                decision.headline() + ": " + decision.explanation()
            );
        }
        return decision;
    }

    public String resolveOperatorUsername(String explicitUsername) {
        if (explicitUsername != null && !explicitUsername.isBlank()) {
            return explicitUsername.trim();
        }
        String headerUser = readHeader("X-Pos-User");
        if (headerUser != null && !headerUser.isBlank()) {
            return headerUser.trim();
        }
        String activeOp = settingsRepository.findById(1L)
            .map(StoreSettings::getAuthenticatedOperator)
            .orElse(null);
        if (activeOp != null && !activeOp.isBlank()) {
            return activeOp.trim();
        }
        return null;
    }

    private String readHeader(String name) {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
            HttpServletRequest request = attrs.getRequest();
            return request.getHeader(name);
        }
        return null;
    }

    private String extractErrorMessage(RestClientResponseException ex, String fallback) {
        String body = ex.getResponseBodyAsString();
        if (body != null && body.contains("\"message\"")) {
            int idx = body.indexOf("\"message\"");
            int colon = body.indexOf(':', idx);
            int q1 = body.indexOf('"', colon + 1);
            int q2 = body.indexOf('"', q1 + 1);
            if (q1 >= 0 && q2 > q1) {
                return body.substring(q1 + 1, q2);
            }
        }
        return fallback;
    }
}
