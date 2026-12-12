package com.freshmart.pos.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import java.math.BigDecimal;

/**
 * Settlement request submitted from Live View counter settlement modal or Orders screen.
 */
public record SettleOrderRequest(
    @NotBlank String paymentMethod,
    @DecimalMin("0.00") BigDecimal splitCash,
    @DecimalMin("0.00") BigDecimal splitCard,
    @DecimalMin("0.00") BigDecimal splitUpi,
    @DecimalMin("0.00") BigDecimal paidAmount,
    String paymentReference
) {
}
