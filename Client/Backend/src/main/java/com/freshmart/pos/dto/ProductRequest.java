package com.freshmart.pos.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/**
 * Payload for creating a new grocery product in InventoryView.
 */
public record ProductRequest(
    @NotBlank String name,
    @NotBlank String category,
    @NotBlank String unit,
    @NotNull @DecimalMin("0.01") BigDecimal price,
    @DecimalMin("0.01") BigDecimal mrp,
    @NotNull @Min(0) @Max(28) Integer gstRate,
    String barcode,
    @NotNull @DecimalMin("0.00") BigDecimal stock,
    @DecimalMin("0.00") BigDecimal minStock,
    Boolean isWeighted
) {
}
