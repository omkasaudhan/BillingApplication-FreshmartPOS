package com.freshmart.pos.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Order/receipt response structure aligned with the React POS frontend.
 */
public record BillOrderResponse(
    String billNo,
    String tokenNo,
    String date,
    String counter,
    String mode,
    String customerName,
    String customerPhone,
    String paymentMethod,
    boolean paid,
    String status,
    BigDecimal subtotal,
    BigDecimal discount,
    BigDecimal gstTotal,
    BigDecimal total,
    String note,
    BigDecimal splitCash,
    BigDecimal splitUpi,
    BigDecimal splitCard,
    BigDecimal paidAmount,
    BigDecimal dueAmount,
    String paymentReference,
    List<BillOrderItemDto> items
) {
}
