package com.freshmart.pos.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/**
 * Payload for recording an Expense, Withdrawal, Cash Top-Up, or Opening Float.
 */
public record CashFlowRequest(
    @NotBlank String type,
    @NotNull BigDecimal amount,
    String note
) {
}
