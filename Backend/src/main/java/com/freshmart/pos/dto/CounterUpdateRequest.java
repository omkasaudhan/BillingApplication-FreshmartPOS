package com.freshmart.pos.dto;

import java.math.BigDecimal;

/**
 * Optional request body for updating a billing counter's live state.
 */
public record CounterUpdateRequest(
    String status,
    BigDecimal amount,
    Integer itemsCount,
    String mode,
    String activeBillNo
) {
}
