package com.freshmart.pos.controller;

import com.freshmart.pos.dto.BillOrderResponse;
import com.freshmart.pos.dto.CounterUpdateRequest;
import com.freshmart.pos.entity.BillingCounter;
import com.freshmart.pos.service.BillOrderService;
import com.freshmart.pos.service.CounterService;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for billing counters, express lanes, and online packing bays.
 */
@RestController
@RequestMapping("/api/counters")
public class CounterController {

    private final CounterService counterService;
    private final BillOrderService billOrderService;

    public CounterController(CounterService counterService, BillOrderService billOrderService) {
        this.counterService = counterService;
        this.billOrderService = billOrderService;
    }

    @GetMapping
    public List<BillingCounter> listCounters() {
        return counterService.listCounters();
    }

    @GetMapping("/{id}/active-order")
    public ResponseEntity<BillOrderResponse> getActiveOrder(@PathVariable Long id) {
        Optional<BillOrderResponse> active = billOrderService.findActiveOrderForCounter(id);
        return active.map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping
    public ResponseEntity<BillingCounter> addCounter() {
        return ResponseEntity.status(HttpStatus.CREATED).body(counterService.addCounter());
    }

    @PatchMapping("/{id}")
    public BillingCounter updateCounter(@PathVariable Long id, @RequestBody CounterUpdateRequest request) {
        return counterService.updateCounter(id, request);
    }
}
