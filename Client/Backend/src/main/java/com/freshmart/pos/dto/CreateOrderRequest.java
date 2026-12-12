package com.freshmart.pos.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import java.math.BigDecimal;
import java.util.List;

/**
 * Request payload for Save, Save & Print, Save & EBill, Token, Token & Print, and Hold.
 */
public record CreateOrderRequest(
    String actionType,
    Long counterId,
    String mode,
    String customerId,
    String discountType,
    @DecimalMin("0.00") BigDecimal discountValue,
    String paymentMethod,
    @DecimalMin("0.00") BigDecimal splitCash,
    @DecimalMin("0.00") BigDecimal splitUpi,
    @DecimalMin("0.00") BigDecimal splitCard,
    boolean paid,
    String note,
    @NotEmpty @Valid List<OrderLineRequest> items
) {
}
