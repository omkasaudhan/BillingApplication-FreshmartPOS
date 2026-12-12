package com.freshmart.pos.dto;

import java.math.BigDecimal;

/**
 * Aggregated single-day sales metrics for the Day Sales summary table.
 */
public record DaySalesRowDto(
    String date,
    String displayDate,
    long billCount,
    BigDecimal itemCount,
    BigDecimal subtotal,
    BigDecimal discount,
    BigDecimal gstTotal,
    BigDecimal totalSales,
    BigDecimal paidAmount,
    BigDecimal dueAmount,
    BigDecimal avgBill,
    BigDecimal cashAmount,
    BigDecimal upiAmount,
    BigDecimal cardAmount,
    String topMode
) {
}
