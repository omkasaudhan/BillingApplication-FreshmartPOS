package com.freshmart.pos.controller;

import com.freshmart.pos.dto.ReportSummaryDto;
import com.freshmart.pos.dto.SalesSummaryResponseDto;
import com.freshmart.pos.service.ReportService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoint serving shift KPIs, period-filtered day sales registers, and breakdown reports.
 */
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping
    public ReportSummaryDto getReport(
        @RequestParam(defaultValue = "Category Summary") String type,
        @RequestParam(defaultValue = "all") String filterType,
        @RequestParam(required = false) Integer year,
        @RequestParam(required = false) Integer month,
        @RequestParam(required = false) String startDate,
        @RequestParam(required = false) String endDate
    ) {
        return reportService.generateReport(type, filterType, year, month, startDate, endDate);
    }

    @GetMapping("/sales-summary")
    public SalesSummaryResponseDto getSalesSummary(
        @RequestParam(defaultValue = "all") String filterType,
        @RequestParam(required = false) Integer year,
        @RequestParam(required = false) Integer month,
        @RequestParam(required = false) String startDate,
        @RequestParam(required = false) String endDate,
        @RequestParam(defaultValue = "date") String sortBy,
        @RequestParam(defaultValue = "desc") String sortDir,
        @RequestParam(required = false) String selectedDate
    ) {
        return reportService.generateSalesSummary(
            filterType, year, month, startDate, endDate, sortBy, sortDir, selectedDate
        );
    }
}
