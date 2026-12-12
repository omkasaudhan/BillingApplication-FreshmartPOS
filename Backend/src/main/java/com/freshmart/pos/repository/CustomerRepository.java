package com.freshmart.pos.repository;

import com.freshmart.pos.entity.Customer;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data JPA repository for store customers.
 */
public interface CustomerRepository extends JpaRepository<Customer, String> {

    List<Customer> findAllByOrderByNameAsc();

    Optional<Customer> findByPhone(String phone);
}
