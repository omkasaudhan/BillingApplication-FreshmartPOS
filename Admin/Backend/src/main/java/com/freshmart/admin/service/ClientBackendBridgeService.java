package com.freshmart.admin.service;

import com.freshmart.admin.entity.CounterPolicyEntity;
import java.math.BigDecimal;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class ClientBackendBridgeService {

    private static final Logger log = LoggerFactory.getLogger(ClientBackendBridgeService.class);

    private final RestClient clientPosRestClient;

    public ClientBackendBridgeService(RestClient clientPosRestClient) {
        this.clientPosRestClient = clientPosRestClient;
    }

    public record RemoteCounterDto(
        Long id,
        String name,
        String section,
        String status,
        BigDecimal amount,
        int itemsCount,
        String mode,
        String activeBillNo
    ) {}

    public List<RemoteCounterDto> fetchRemoteCounters() {
        try {
            List<RemoteCounterDto> res = clientPosRestClient.get()
                .uri("/api/counters")
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});
            return res != null ? res : List.of();
        } catch (Exception ex) {
            log.debug("Client POS backend unavailable for counter sync: {}", ex.getMessage());
            return List.of();
        }
    }

    public boolean isClientBackendReachable() {
        try {
            clientPosRestClient.get()
                .uri("/api/settings")
                .retrieve()
                .toBodilessEntity();
            return true;
        } catch (Exception ex) {
            return false;
        }
    }

    public void mergeRemoteState(CounterPolicyEntity local, RemoteCounterDto remote) {
        local.setName(remote.name());
        local.setSection(remote.section());
        local.setStatus(remote.status() != null ? remote.status() : "blank");
        local.setAmount(remote.amount() != null ? remote.amount() : BigDecimal.ZERO);
        local.setItemsCount(remote.itemsCount());
        local.setMode(remote.mode() != null ? remote.mode() : "Walk-In");
        local.setActiveBillNo(remote.activeBillNo());
    }
}
