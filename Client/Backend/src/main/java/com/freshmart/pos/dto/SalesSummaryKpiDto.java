package com.freshmart.pos.dto;

import java.math.BigDecimal;

/**
 * Summary KPI metrics computed over the selected sales filter period.
 */
public record SalesSummaryKpiDto(
    BigDecimal grossSales,
    BigDecimal netSales,
    long totalBills,
    BigDecimal totalItemsSold,
    int activeDays,
    BigDecimal avgBasketValue,
    BigDecimal avgDailySales,
    BigDecimal gstCollected,
    BigDecimal totalDiscount,
    BigDecimal paidTotal,
    BigDecimal dueTotal
) {
}
