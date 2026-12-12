package com.freshmart.pos.controller;

import com.freshmart.pos.dto.ReportSummaryDto;
import com.freshmart.pos.service.ReportService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoint serving shift KPIs and breakdown reports for ReportsView.
 */
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping
    public ReportSummaryDto getReport(@RequestParam(defaultValue = "Category Summary") String type) {
        return reportService.generateReport(type);
    }
}
