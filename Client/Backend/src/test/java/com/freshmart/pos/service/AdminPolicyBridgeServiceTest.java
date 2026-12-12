package com.freshmart.pos.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.freshmart.pos.dto.AdminIntegrationDtos.ClientPosLoginRequest;
import com.freshmart.pos.dto.AdminIntegrationDtos.PolicyCheckPayload;
import com.freshmart.pos.entity.StoreSettings;
import com.freshmart.pos.exception.PolicyAuthorizationException;
import com.freshmart.pos.repository.StoreSettingsRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class AdminPolicyBridgeServiceTest {

    @Test
    void enforcesAdminBackendPolicyDecisionsAndUpdatesActiveBillerOnLogin() {
        RestClient.Builder builder = RestClient.builder().baseUrl("http://localhost:8082");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        StoreSettings settings = new StoreSettings();
        StoreSettingsRepository settingsRepo = Mockito.mock(StoreSettingsRepository.class);
        Mockito.when(settingsRepo.findById(1L)).thenReturn(Optional.of(settings));
        Mockito.when(settingsRepo.save(Mockito.any(StoreSettings.class))).thenAnswer(inv -> inv.getArgument(0));

        AdminPolicyBridgeService bridge = new AdminPolicyBridgeService(
            builder.build(),
            settingsRepo,
            true,
            false
        );

        server.expect(requestTo("http://localhost:8082/api/client-auth/login"))
            .andExpect(method(HttpMethod.POST))
            .andRespond(withSuccess(
                "{\"authenticated\":true,\"message\":\"Signed in\",\"user\":{\"username\":\"neha.cash\"}}",
                MediaType.APPLICATION_JSON
            ));

        server.expect(requestTo("http://localhost:8082/api/client-policy/authorize"))
            .andExpect(method(HttpMethod.POST))
            .andRespond(withSuccess(
                "{\"allowed\":false,\"decision\":\"AUTH_REQUIRED\",\"authGate\":\"supervisor_password\","
                    + "\"headline\":\"Reprint #1 Requires Supervisor Password\","
                    + "\"explanation\":\"Supervisor password required\",\"approvedBy\":null,"
                    + "\"duplicateWatermarkRequired\":true,\"auditReasonRequired\":false,\"matchedRules\":[]}",
                MediaType.APPLICATION_JSON
            ));

        server.expect(requestTo("http://localhost:8082/api/client-policy/authorize"))
            .andExpect(method(HttpMethod.POST))
            .andRespond(withSuccess(
                "{\"allowed\":true,\"decision\":\"ALLOWED\",\"authGate\":\"supervisor_password\","
                    + "\"headline\":\"Reprint #1 Requires Supervisor Password — Authorized\","
                    + "\"explanation\":\"Verified by Priya Deshmukh.\",\"approvedBy\":\"Priya Deshmukh\","
                    + "\"duplicateWatermarkRequired\":true,\"auditReasonRequired\":false,\"matchedRules\":[]}",
                MediaType.APPLICATION_JSON
            ));

        var loginRes = bridge.loginOperator(new ClientPosLoginRequest("neha.cash", null, "7788", 2L));
        assertTrue(loginRes.authenticated());
        assertEquals("neha.cash", settings.getBillerName());

        PolicyAuthorizationException ex = assertThrows(
            PolicyAuthorizationException.class,
            () -> bridge.enforceFromContextIfActive(
                null, 2L, "printed_unpaid", "reprint_bill", 1, 5, null, null, null, null, true
            )
        );
        assertEquals("AUTH_REQUIRED", ex.getDecision());
        assertEquals("supervisor_password", ex.getAuthGate());

        var decision = bridge.checkPolicy(
            new PolicyCheckPayload("neha.cash", 2L, "printed_unpaid", "reprint_bill", 1, 5, null, null, "4580", null, true)
        );
        assertTrue(decision.allowed());
        assertEquals("Priya Deshmukh", decision.approvedBy());
        server.verify();
    }
}
