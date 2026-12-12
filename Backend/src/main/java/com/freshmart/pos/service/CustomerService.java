package com.freshmart.pos.service;

import com.freshmart.pos.dto.CustomerRequest;
import com.freshmart.pos.entity.Customer;
import com.freshmart.pos.repository.CustomerRepository;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages POS customer directory, loyalty points, and credit balances.
 */
@Service
@Transactional(readOnly = true)
public class CustomerService {

    private final CustomerRepository customerRepository;

    public CustomerService(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    public List<Customer> listCustomers() {
        return customerRepository.findAllByOrderByNameAsc();
    }

    @Transactional
    public Customer createCustomer(CustomerRequest req) {
        Customer customer = new Customer();
        customer.setName(req.name().trim());
        customer.setPhone(req.phone() != null ? req.phone().trim() : "");
        customer.setLoyaltyPoints(0);
        customer.setDueAmount(BigDecimal.ZERO);
        return customerRepository.save(customer);
    }
}
