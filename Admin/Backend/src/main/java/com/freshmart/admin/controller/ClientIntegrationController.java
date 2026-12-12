package com.freshmart.admin.controller;

import com.freshmart.admin.dto.ClientAuthDtos.ClientLoginRequest;
import com.freshmart.admin.dto.ClientAuthDtos.ClientLoginResponse;
import com.freshmart.admin.dto.ClientAuthDtos.ClientLogoutRequest;
import com.freshmart.admin.dto.ClientAuthDtos.PolicyAuthorizeRequest;
import com.freshmart.admin.dto.ClientAuthDtos.PolicyAuthorizeResponse;
import com.freshmart.admin.dto.UserDto;
import com.freshmart.admin.service.ClientPolicyService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ClientIntegrationController {

    private final ClientPolicyService policyService;

    public ClientIntegrationController(ClientPolicyService policyService) {
        this.policyService = policyService;
    }

    @GetMapping("/client-auth/health")
    public Map<String, Object> health() {
        return Map.of("status", "UP", "service", "FreshMartAdminApplication");
    }

    @PostMapping("/client-auth/login")
    public ClientLoginResponse loginClient(@Valid @RequestBody ClientLoginRequest req) {
        return policyService.loginClient(req);
    }

    @PostMapping("/client-auth/logout")
    public Map<String, Object> logoutClient(@RequestBody ClientLogoutRequest req) {
        policyService.logoutClient(req);
        return Map.of("loggedOut", true);
    }

    @GetMapping("/client-auth/users/{username}/permissions")
    public UserDto getUserPermissions(@PathVariable String username) {
        return policyService.getUserByUsername(username);
    }

    @PostMapping("/client-policy/authorize")
    public PolicyAuthorizeResponse authorize(@Valid @RequestBody PolicyAuthorizeRequest req) {
        return policyService.authorizeAction(req);
    }
}
