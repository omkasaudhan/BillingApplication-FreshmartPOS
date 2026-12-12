package com.freshmart.pos.controller;

import com.freshmart.pos.dto.StoreSettingsRequest;
import com.freshmart.pos.entity.StoreSettings;
import com.freshmart.pos.service.StoreSettingsService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for reading and updating store operational settings.
 */
@RestController
@RequestMapping("/api/settings")
public class StoreSettingsController {

    private final StoreSettingsService settingsService;

    public StoreSettingsController(StoreSettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public StoreSettings getSettings() {
        return settingsService.getSettings();
    }

    @PutMapping
    public StoreSettings updateSettings(@Valid @RequestBody StoreSettingsRequest request) {
        return settingsService.updateSettings(request);
    }
}
