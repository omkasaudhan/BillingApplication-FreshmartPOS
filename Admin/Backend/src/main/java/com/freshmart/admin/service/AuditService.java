package com.freshmart.admin.service;

import com.freshmart.admin.dto.AuditLogDto;
import com.freshmart.admin.entity.AuditLogEntity;
import com.freshmart.admin.repository.AuditLogRepository;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AuditService {

    private static final DateTimeFormatter DISPLAY_TS =
        DateTimeFormatter.ofPattern("yyyy-MM-dd hh:mm a", Locale.ENGLISH);

    private final AuditLogRepository auditLogRepository;
    private final AdminMapper mapper;

    public AuditService(AuditLogRepository auditLogRepository, AdminMapper mapper) {
        this.auditLogRepository = auditLogRepository;
        this.mapper = mapper;
    }

    public List<AuditLogDto> listRecentLogs() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc().stream()
            .map(mapper::toAuditDto)
            .toList();
    }

    @Transactional
    public AuditLogDto record(
        String actor,
        String targetName,
        String targetUserId,
        String category,
        String action,
        String details
    ) {
        AuditLogEntity entity = new AuditLogEntity();
        entity.setId(generateId());
        LocalDateTime now = LocalDateTime.now();
        entity.setCreatedAt(now);
        entity.setTimestamp(DISPLAY_TS.format(now));
        entity.setActor(actor != null && !actor.isBlank() ? actor.trim() : "Admin Console");
        entity.setTargetName(targetName);
        entity.setTargetUserId(targetUserId);
        entity.setCategory(category);
        entity.setAction(action);
        entity.setDetails(details);
        return mapper.toAuditDto(auditLogRepository.save(entity));
    }

    private String generateId() {
        for (int i = 0; i < 10; i++) {
            String id = "AUD-" + ThreadLocalRandom.current().nextInt(1000, 9999);
            if (!auditLogRepository.existsById(id)) {
                return id;
            }
        }
        return "AUD-" + (System.currentTimeMillis() % 100000);
    }
}
