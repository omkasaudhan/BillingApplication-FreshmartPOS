package com.freshmart.admin.repository;

import com.freshmart.admin.entity.AuditLogEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditLogRepository extends JpaRepository<AuditLogEntity, String> {

    List<AuditLogEntity> findTop100ByOrderByCreatedAtDesc();
}
