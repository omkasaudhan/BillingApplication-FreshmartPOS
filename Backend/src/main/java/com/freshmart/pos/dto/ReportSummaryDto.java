package com.freshmart.pos.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Aggregated shift KPIs and breakdown rows for ReportsView.
 */
public record ReportSummaryDto(
    String reportType,
    BigDecimal grossSales,
    long totalBills,
    BigDecimal avgBasketValue,
    BigDecimal gstCollected,
    BigDecimal totalDiscount,
    List<ReportRowDto> rows
) {
}
