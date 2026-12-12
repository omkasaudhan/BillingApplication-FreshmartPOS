package com.freshmart.pos.dto;

import java.math.BigDecimal;

/**
 * Breakdown row for category, payment mode, channel, GST slab, or top-item sales tables.
 */
public record SalesBreakdownRowDto(
    String label,
    String subLabel,
    long count,
    BigDecimal qty,
    BigDecimal amount,
    BigDecimal sharePct
) {
}
