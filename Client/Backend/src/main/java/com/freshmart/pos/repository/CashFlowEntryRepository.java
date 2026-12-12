package com.freshmart.pos.repository;

import com.freshmart.pos.entity.CashFlowEntry;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data JPA repository for cash drawer ledger entries.
 */
public interface CashFlowEntryRepository extends JpaRepository<CashFlowEntry, Long> {

    List<CashFlowEntry> findAllByOrderByCreatedAtDesc();
}
