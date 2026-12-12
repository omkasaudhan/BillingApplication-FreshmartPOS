package com.freshmart.pos.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import java.math.BigDecimal;
import java.util.List;

/**
 * Request payload to update item quantities, discount, customer, channel, or notes on an existing order.
 */
public record UpdateOrderDetailsRequest(
    String mode,
    String customerId,
    String discountType,
    @DecimalMin("0.00") BigDecimal discountValue,
    String note,
    @NotEmpty @Valid List<OrderLineRequest> items
) {
}
