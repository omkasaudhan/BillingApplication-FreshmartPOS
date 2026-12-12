package com.freshmart.pos.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Request payload for updating cashier name and store operational settings.
 */
public record StoreSettingsRequest(
    @NotBlank String billerName,
    boolean storeOpen,
    boolean showBanner,
    String branch,
    String address,
    String supportPhone
) {
}
