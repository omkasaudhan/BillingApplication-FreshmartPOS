package com.freshmart.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.freshmart.admin.dto.ClientAuthDtos.ClientLoginRequest;
import com.freshmart.admin.dto.ClientAuthDtos.ClientLoginResponse;
import com.freshmart.admin.dto.ClientAuthDtos.PolicyAuthorizeRequest;
import com.freshmart.admin.dto.ClientAuthDtos.PolicyAuthorizeResponse;
import com.freshmart.admin.dto.SaveUserRequest;
import com.freshmart.admin.dto.UserDto;
import com.freshmart.admin.service.AdminManagementService;
import com.freshmart.admin.service.ClientPolicyService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class AdminApplicationTests {

    @Autowired
    private AdminManagementService adminService;

    @Autowired
    private ClientPolicyService policyService;

    @Test
    void seedAndCrudAndPolicyAuthorizationWork() {
        List<UserDto> seeded = adminService.listUsers();
        assertEquals(6, seeded.size());

        // Login Cashier Neha via PIN
        ClientLoginResponse loginRes = policyService.loginClient(
            new ClientLoginRequest("neha.cash", null, "7788", 2L)
        );
        assertTrue(loginRes.authenticated());
        assertEquals("neha.cash", loginRes.user().username());

        // Reprint bill for Neha requires Supervisor Password
        PolicyAuthorizeResponse reprintCheck = policyService.authorizeAction(
            new PolicyAuthorizeRequest(
                "neha.cash", 2L, "printed_unpaid", "reprint_bill",
                1, 5, null, null, null, null, true
            )
        );
        assertFalse(reprintCheck.allowed());
        assertEquals("AUTH_REQUIRED", reprintCheck.decision());
        assertEquals("supervisor_password", reprintCheck.authGate());

        // Supervisor PIN 4580 unlocks reprint
        PolicyAuthorizeResponse reprintOverride = policyService.authorizeAction(
            new PolicyAuthorizeRequest(
                "neha.cash", 2L, "printed_unpaid", "reprint_bill",
                1, 5, null, null, "4580", null, true
            )
        );
        assertTrue(reprintOverride.allowed());
        assertEquals("Priya Deshmukh", reprintOverride.approvedBy());
        assertTrue(reprintOverride.duplicateWatermarkRequired());

        // Create and delete a user cleanly
        UserDto created = adminService.createUser(
            new SaveUserRequest(
                null, "Temp Cashier", "temp.cash", null, null, null,
                "cashier", "active", null, List.of(1L, 2L), null, "Test"
            )
        );
        assertEquals("temp.cash", created.username());
        adminService.deleteUser(created.id());
    }
}
