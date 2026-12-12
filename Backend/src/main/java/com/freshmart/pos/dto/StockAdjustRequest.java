package com.freshmart.pos.dto;

import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/**
 * Payload for incrementing or decrementing a product's stock level.
 */
public record StockAdjustRequest(@NotNull BigDecimal delta) {
}
