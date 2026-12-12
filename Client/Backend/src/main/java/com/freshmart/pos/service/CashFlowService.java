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

    public CashFlowService(CashFlowEntryRepository cashFlowRepository) {
        this.cashFlowRepository = cashFlowRepository;
    }

    public List<CashFlowEntry> listEntries() {
        return cashFlowRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public CashFlowEntry addEntry(CashFlowRequest req) {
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
