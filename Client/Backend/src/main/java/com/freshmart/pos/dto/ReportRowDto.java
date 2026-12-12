package com.freshmart.pos.dto;

import java.math.BigDecimal;

/**
 * Single bar/row metric inside a POS analytics report.
 */
public record ReportRowDto(String label, BigDecimal value, boolean unitCount) {
}
