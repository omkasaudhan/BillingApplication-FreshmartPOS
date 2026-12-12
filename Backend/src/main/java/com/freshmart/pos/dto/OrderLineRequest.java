package com.freshmart.pos.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/**
 * Single cart item quantity submitted during checkout or hold.
 */
public record OrderLineRequest(
    @NotBlank String productId,
    @NotNull @DecimalMin("0.01") BigDecimal qty
) {
}
