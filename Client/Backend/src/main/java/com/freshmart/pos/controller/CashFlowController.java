package com.freshmart.pos.controller;

import com.freshmart.pos.dto.CashFlowRequest;
import com.freshmart.pos.entity.CashFlowEntry;
import com.freshmart.pos.service.CashFlowService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for cash register floats, expenses, withdrawals, and top-ups.
 */
@RestController
@RequestMapping("/api/cash-flow")
public class CashFlowController {

    private final CashFlowService cashFlowService;

    public CashFlowController(CashFlowService cashFlowService) {
        this.cashFlowService = cashFlowService;
    }

    @GetMapping
    public List<CashFlowEntry> listEntries() {
        return cashFlowService.listEntries();
    }

    @PostMapping
    public ResponseEntity<CashFlowEntry> addEntry(@Valid @RequestBody CashFlowRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(cashFlowService.addEntry(request));
    }
}
