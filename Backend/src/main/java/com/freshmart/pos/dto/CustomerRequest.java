package com.freshmart.pos.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Payload for registering a new customer from the POS billing toolbar.
 */
public record CustomerRequest(@NotBlank String name, String phone) {
}
