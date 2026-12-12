package com.freshmart.admin.controller;

import com.freshmart.admin.config.AdminDataSeeder;
import com.freshmart.admin.dto.AuditLogDto;
import com.freshmart.admin.dto.BulkApplyRoleRequest;
import com.freshmart.admin.dto.ClientAuthDtos.CreateAuditLogRequest;
import com.freshmart.admin.dto.ClientAuthDtos.PolicyAuthorizeRequest;
import com.freshmart.admin.dto.ClientAuthDtos.PolicyAuthorizeResponse;
import com.freshmart.admin.dto.ClientAuthDtos.UpdateUserStatusRequest;
import com.freshmart.admin.dto.CounterPolicyDto;
import com.freshmart.admin.dto.RoleBlueprintDto;
import com.freshmart.admin.dto.SaveUserRequest;
import com.freshmart.admin.dto.UpdateCounterPolicyRequest;
import com.freshmart.admin.dto.UserDto;
import com.freshmart.admin.service.AdminManagementService;
import com.freshmart.admin.service.AuditService;
import com.freshmart.admin.service.ClientBackendBridgeService;
import com.freshmart.admin.service.ClientPolicyService;
import jakarta.validation.Valid;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminManagementController {

    private final AdminManagementService adminService;
    private final ClientPolicyService policyService;
    private final AuditService auditService;
    private final ClientBackendBridgeService clientBridge;
    private final AdminDataSeeder seeder;

    public AdminManagementController(
        AdminManagementService adminService,
        ClientPolicyService policyService,
        AuditService auditService,
        ClientBackendBridgeService clientBridge,
        AdminDataSeeder seeder
    ) {
        this.adminService = adminService;
        this.policyService = policyService;
        this.auditService = auditService;
        this.clientBridge = clientBridge;
        this.seeder = seeder;
    }

    @GetMapping("/bootstrap")
    public Map<String, Object> getBootstrap(@RequestParam(defaultValue = "false") boolean syncClient) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("users", adminService.listUsers());
        payload.put("roles", adminService.listRoles());
        payload.put("counters", adminService.listCounters(syncClient));
        payload.put("auditLogs", auditService.listRecentLogs());
        payload.put("clientBackendConnected", clientBridge.isClientBackendReachable());
        return payload;
    }

    @GetMapping("/users")
    public List<UserDto> listUsers() {
        return adminService.listUsers();
    }

    @GetMapping("/users/{id}")
    public UserDto getUser(@PathVariable String id) {
        return adminService.getUser(id);
    }

    @PostMapping("/users")
    public ResponseEntity<UserDto> createUser(@Valid @RequestBody SaveUserRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createUser(req));
    }

    @PutMapping("/users/{id}")
    public UserDto updateUser(@PathVariable String id, @Valid @RequestBody SaveUserRequest req) {
        return adminService.updateUser(id, req);
    }

    @PatchMapping("/users/{id}/status")
    public UserDto updateUserStatus(
        @PathVariable String id,
        @Valid @RequestBody UpdateUserStatusRequest req
    ) {
        return adminService.updateUserStatus(id, req.status());
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable String id) {
        adminService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/roles")
    public List<RoleBlueprintDto> listRoles() {
        return adminService.listRoles();
    }

    @PostMapping("/roles/apply")
    public List<UserDto> applyRoleToUsers(@Valid @RequestBody BulkApplyRoleRequest req) {
        return adminService.bulkApplyRole(req);
    }

    @GetMapping("/counters")
    public List<CounterPolicyDto> listCounters(@RequestParam(defaultValue = "false") boolean syncClient) {
        return adminService.listCounters(syncClient);
    }

    @PutMapping("/counters/{id}")
    public CounterPolicyDto updateCounter(
        @PathVariable Long id,
        @RequestBody UpdateCounterPolicyRequest req
    ) {
        return adminService.updateCounterPolicy(id, req);
    }

    @PostMapping("/counters/sync-client")
    public Map<String, Object> syncCountersFromClient() {
        boolean reachable = clientBridge.isClientBackendReachable();
        List<CounterPolicyDto> counters = adminService.listCounters(reachable);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("connected", reachable);
        res.put("counters", counters);
        res.put("message", reachable
            ? "Synced live counters from FreshMart Client Backend (:8081)."
            : "Client Backend (:8081) offline — returning cached Admin counters.");
        return res;
    }

    @GetMapping("/audit-logs")
    public List<AuditLogDto> listAuditLogs() {
        return auditService.listRecentLogs();
    }

    @PostMapping("/audit-logs")
    public ResponseEntity<AuditLogDto> addAuditLog(@Valid @RequestBody CreateAuditLogRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
            auditService.record(
                req.actor(),
                req.targetName(),
                req.targetUserId(),
                req.category(),
                req.action(),
                req.details()
            )
        );
    }

    @PostMapping("/simulator/evaluate")
    public PolicyAuthorizeResponse evaluateSimulator(@Valid @RequestBody PolicyAuthorizeRequest req) {
        return policyService.authorizeAction(req);
    }

    @PostMapping("/reset-defaults")
    public Map<String, Object> resetDefaults() {
        seeder.resetAllToDefaults();
        return getBootstrap(false);
    }
}
