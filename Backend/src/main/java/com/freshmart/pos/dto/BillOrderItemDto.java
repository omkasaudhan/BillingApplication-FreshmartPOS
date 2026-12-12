package com.freshmart.pos.dto;

import java.math.BigDecimal;

/**
 * Line item representation returned in bill orders and receipts.
 */
public record BillOrderItemDto(
    String id,
    String name,
    String unit,
    BigDecimal price,
    Integer gstRate,
    BigDecimal qty
) {
}
