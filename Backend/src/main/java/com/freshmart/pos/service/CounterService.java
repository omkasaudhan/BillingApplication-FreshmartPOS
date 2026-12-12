package com.freshmart.pos.service;

import com.freshmart.pos.dto.CounterUpdateRequest;
import com.freshmart.pos.entity.BillingCounter;
import com.freshmart.pos.exception.ResourceNotFoundException;
import com.freshmart.pos.repository.BillingCounterRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages checkout counters, express lanes, and online packing bays.
 */
@Service
@Transactional(readOnly = true)
public class CounterService {

    private final BillingCounterRepository counterRepository;

    public CounterService(BillingCounterRepository counterRepository) {
        this.counterRepository = counterRepository;
    }

    public List<BillingCounter> listCounters() {
        return counterRepository.findAllByOrderByIdAsc();
    }

    @Transactional
    public BillingCounter addCounter() {
        long nextNumber = counterRepository.count() + 1;
        BillingCounter counter = new BillingCounter();
        counter.setName("Counter " + nextNumber);
        counter.setSection("Main Checkout");
        counter.setStatus("blank");
        counter.setAmount(BigDecimal.ZERO);
        counter.setItemsCount(0);
        counter.setMode("Walk-In");
        return counterRepository.save(counter);
    }

    @Transactional
    public BillingCounter updateCounter(Long id, CounterUpdateRequest req) {
        BillingCounter counter = counterRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Counter not found: " + id));
        if (req.status() != null && !req.status().isBlank()) {
            String normalized = req.status().trim().toLowerCase();
            counter.setStatus(normalized);
            if ("blank".equals(normalized)) {
                counter.setAmount(BigDecimal.ZERO);
                counter.setItemsCount(0);
                counter.setActiveBillNo(null);
            }
        }
        if (req.amount() != null) {
            counter.setAmount(req.amount());
        }
        if (req.itemsCount() != null) {
            counter.setItemsCount(req.itemsCount());
        }
        if (req.mode() != null && !req.mode().isBlank()) {
            counter.setMode(req.mode().trim());
        }
        if (req.activeBillNo() != null) {
            counter.setActiveBillNo(req.activeBillNo().isBlank() ? null : req.activeBillNo().trim());
        }
        return counterRepository.save(counter);
    }
}
