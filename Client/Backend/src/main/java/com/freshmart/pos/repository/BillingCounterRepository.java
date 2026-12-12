package com.freshmart.pos.repository;

import com.freshmart.pos.entity.BillingCounter;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data JPA repository for checkout counters and packing bays.
 */
public interface BillingCounterRepository extends JpaRepository<BillingCounter, Long> {

    List<BillingCounter> findAllByOrderByIdAsc();

    Optional<BillingCounter> findByNameIgnoreCase(String name);
}
