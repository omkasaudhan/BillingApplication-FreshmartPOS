package com.freshmart.pos.repository;

import com.freshmart.pos.entity.StoreSettings;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data JPA repository for store settings.
 */
public interface StoreSettingsRepository extends JpaRepository<StoreSettings, Long> {
}
