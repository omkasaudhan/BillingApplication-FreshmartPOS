package com.freshmart.pos.service;

import com.freshmart.pos.dto.CashFlowRequest;
import com.freshmart.pos.entity.CashFlowEntry;
import com.freshmart.pos.repository.CashFlowEntryRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages cash register drawer floats, petty expenses, and withdrawals.
 */
@Service
@Transactional(readOnly = true)
public class CashFlowService {

    private final CashFlowEntryRepository cashFlowRepository;
    private final AdminPolicyBridgeService adminPolicyBridge;

    public CashFlowService(
        CashFlowEntryRepository cashFlowRepository,
        AdminPolicyBridgeService adminPolicyBridge
    ) {
        this.cashFlowRepository = cashFlowRepository;
        this.adminPolicyBridge = adminPolicyBridge;
    }

    public List<CashFlowEntry> listEntries() {
        return cashFlowRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public CashFlowEntry addEntry(CashFlowRequest req) {
        adminPolicyBridge.enforceFromContextIfActive(
            null, null, "draft_cart", "open_cash_flow", null, 0, null, null, null, req.note(), true
        );
        String type = req.type().trim();
        BigDecimal absAmount = req.amount().abs();
        boolean outflow = "Expense".equalsIgnoreCase(type) || "Withdrawal".equalsIgnoreCase(type);

        CashFlowEntry entry = new CashFlowEntry();
        entry.setType(type);
        entry.setAmount(outflow ? absAmount.negate() : absAmount);
        entry.setNote(req.note() != null && !req.note().isBlank() ? req.note().trim() : type);
        return cashFlowRepository.save(entry);
    }
}
