package com.freshmart.pos.service;

import com.freshmart.pos.dto.StoreSettingsRequest;
import com.freshmart.pos.entity.StoreSettings;
import com.freshmart.pos.repository.StoreSettingsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Reads and persists POS branch configuration and active cashier settings.
 */
@Service
@Transactional(readOnly = true)
public class StoreSettingsService {

    private final StoreSettingsRepository settingsRepository;

    public StoreSettingsService(StoreSettingsRepository settingsRepository) {
        this.settingsRepository = settingsRepository;
    }

    @Transactional
    public StoreSettings getSettings() {
        return settingsRepository.findById(1L)
            .orElseGet(() -> settingsRepository.save(new StoreSettings()));
    }

    @Transactional
    public StoreSettings updateSettings(StoreSettingsRequest req) {
        StoreSettings settings = getSettings();
        settings.setBillerName(req.billerName().trim());
        settings.setStoreOpen(req.storeOpen());
        settings.setShowBanner(req.showBanner());
        if (req.branch() != null && !req.branch().isBlank()) {
            settings.setBranch(req.branch().trim());
        }
        if (req.address() != null && !req.address().isBlank()) {
            settings.setAddress(req.address().trim());
        }
        if (req.supportPhone() != null && !req.supportPhone().isBlank()) {
            settings.setSupportPhone(req.supportPhone().trim());
        }
        return settingsRepository.save(settings);
    }
}
