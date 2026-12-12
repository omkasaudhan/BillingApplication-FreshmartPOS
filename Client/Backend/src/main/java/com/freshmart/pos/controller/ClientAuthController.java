package com.freshmart.pos.controller;

import com.freshmart.pos.dto.AdminIntegrationDtos.ClientPosLoginRequest;
import com.freshmart.pos.dto.AdminIntegrationDtos.ClientPosLoginResponse;
import com.freshmart.pos.dto.AdminIntegrationDtos.ClientPosLogoutRequest;
import com.freshmart.pos.dto.AdminIntegrationDtos.PolicyCheckPayload;
import com.freshmart.pos.dto.AdminIntegrationDtos.PolicyDecisionDto;
import com.freshmart.pos.service.AdminPolicyBridgeService;
import jakarta.validation.Valid;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Exposes Client POS authentication & Admin policy verification endpoints backed by Admin Backend (:8082).
 */
@RestController
@RequestMapping("/api/auth")
public class ClientAuthController {

    private final AdminPolicyBridgeService bridgeService;

    public ClientAuthController(AdminPolicyBridgeService bridgeService) {
        this.bridgeService = bridgeService;
    }

    @GetMapping("/admin-status")
    public Map<String, Object> adminStatus() {
        boolean reachable = bridgeService.isAdminBackendHealthy();
        String activeOperator = bridgeService.resolveOperatorUsername(null);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("adminConnected", reachable);
        res.put("activeOperator", activeOperator);
        return res;
    }

    @PostMapping("/login")
    public ClientPosLoginResponse login(@Valid @RequestBody ClientPosLoginRequest request) {
        return bridgeService.loginOperator(request);
    }

    @PostMapping("/logout")
    public Map<String, Object> logout(@RequestBody ClientPosLogoutRequest request) {
        bridgeService.logoutOperator(request);
        return Map.of("loggedOut", true);
    }

    @GetMapping("/users/{username}/permissions")
    public Map<String, Object> getOperatorPermissions(@PathVariable String username) {
        return bridgeService.fetchOperatorPermissions(username);
    }

    @PostMapping("/authorize")
    public PolicyDecisionDto authorize(@Valid @RequestBody PolicyCheckPayload request) {
        return bridgeService.checkPolicy(request);
    }
}
