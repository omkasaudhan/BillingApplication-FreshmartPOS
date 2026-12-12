package com.freshmart.pos.dto;

import java.util.List;

/**
 * Full sales summary payload containing period KPIs, sortable day-sales rows,
 * individual period orders (for 1-day Today view), and breakdown tables.
 */
public record SalesSummaryResponseDto(
    String filterType,
    String periodLabel,
    String startDate,
    String endDate,
    String selectedDate,
    List<Integer> availableYears,
    SalesSummaryKpiDto kpis,
    List<DaySalesRowDto> daySales,
    List<BillOrderResponse> periodOrders,
    List<SalesBreakdownRowDto> byCategory,
    List<SalesBreakdownRowDto> byPaymentMode,
    List<SalesBreakdownRowDto> byOrderMode,
    List<SalesBreakdownRowDto> byGstSlab,
    List<SalesBreakdownRowDto> topItems
) {
}
