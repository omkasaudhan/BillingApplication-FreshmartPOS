package com.freshmart.admin.repository;

import com.freshmart.admin.entity.CounterPolicyEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CounterPolicyRepository extends JpaRepository<CounterPolicyEntity, Long> {

    List<CounterPolicyEntity> findAllByOrderByIdAsc();

    List<CounterPolicyEntity> findByActiveUserId(String activeUserId);
}
