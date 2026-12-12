package com.freshmart.pos.service;

import com.freshmart.pos.dto.ReportRowDto;
import com.freshmart.pos.dto.ReportSummaryDto;
import com.freshmart.pos.entity.BillOrder;
import com.freshmart.pos.entity.BillOrderItem;
import com.freshmart.pos.entity.Product;
import com.freshmart.pos.repository.BillOrderRepository;
import com.freshmart.pos.repository.ProductRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Computes shift sales KPIs and breakdown analytics across POS report categories.
 */
@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private final BillOrderRepository orderRepository;
    private final ProductRepository productRepository;

    public ReportService(BillOrderRepository orderRepository, ProductRepository productRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    public ReportSummaryDto generateReport(String reportType) {
        String resolvedType = (reportType == null || reportType.isBlank()) ? "Category Summary" : reportType.trim();
        List<BillOrder> validOrders = orderRepository.findByStatusNotOrderByCreatedAtDesc("Hold");
        List<Product> products = productRepository.findAll();

        Map<String, Product> productById = new LinkedHashMap<>();
        for (Product product : products) {
            productById.put(product.getId(), product);
        }

        BigDecimal grossSales = BigDecimal.ZERO;
        BigDecimal gstCollected = BigDecimal.ZERO;
        BigDecimal totalDiscount = BigDecimal.ZERO;

        Map<String, BigDecimal> byCategory = new LinkedHashMap<>();
        Map<String, ItemMetric> byItem = new LinkedHashMap<>();
        Map<String, BigDecimal> byPayment = new LinkedHashMap<>();
        Map<String, BigDecimal> byCounter = new LinkedHashMap<>();
        Map<String, BigDecimal> byGstSlab = new LinkedHashMap<>();
        byGstSlab.put("GST 0%", BigDecimal.ZERO);
        byGstSlab.put("GST 5%", BigDecimal.ZERO);
        byGstSlab.put("GST 12%", BigDecimal.ZERO);
        byGstSlab.put("GST 18%", BigDecimal.ZERO);

        for (BillOrder order : validOrders) {
            grossSales = grossSales.add(order.getTotal());
            gstCollected = gstCollected.add(order.getGstTotal());
            totalDiscount = totalDiscount.add(order.getDiscount());

            byPayment.merge(order.getPaymentMethod(), order.getTotal(), BigDecimal::add);
            byCounter.merge(order.getCounterName(), order.getTotal(), BigDecimal::add);

            for (BillOrderItem line : order.getItems()) {
                Product catalogProduct = productById.get(line.getProductCode());
                String category = catalogProduct != null ? catalogProduct.getCategory() : "General";
                BigDecimal lineAmt = line.getPrice().multiply(line.getQty());
                BigDecimal lineGst = lineAmt.multiply(BigDecimal.valueOf(line.getGstRate()))
                    .divide(HUNDRED, 2, RoundingMode.HALF_UP);

                byCategory.merge(category, lineAmt, BigDecimal::add);
                byItem.compute(line.getName(), (k, existing) -> {
                    if (existing == null) {
                        return new ItemMetric(line.getName(), line.getQty(), lineAmt);
                    }
                    return new ItemMetric(
                        line.getName(),
                        existing.qty().add(line.getQty()),
                        existing.revenue().add(lineAmt)
                    );
                });
                byGstSlab.merge("GST " + line.getGstRate() + "%", lineGst, BigDecimal::add);
            }
        }

        BigDecimal avgBasket = validOrders.isEmpty()
            ? BigDecimal.ZERO
            : grossSales.divide(BigDecimal.valueOf(validOrders.size()), 2, RoundingMode.HALF_UP);

        List<ReportRowDto> rows = switch (resolvedType) {
            case "Item Summary" -> byItem.values().stream()
                .sorted(Comparator.comparing(ItemMetric::revenue).reversed())
                .map(m -> new ReportRowDto(m.name() + " (Qty: " + m.qty().stripTrailingZeros().toPlainString() + ")", m.revenue(), false))
                .toList();
            case "Payment Mode Summary" -> toRows(byPayment);
            case "Counter Summary" -> toRows(byCounter);
            case "GST & Tax Summary" -> toRows(byGstSlab);
            case "Low Stock Summary" -> productRepository.findLowStockProducts().stream()
                .map(p -> new ReportRowDto(
                    p.getName() + " (" + p.getCategory() + ") — Min " + p.getMinStock().stripTrailingZeros().toPlainString(),
                    p.getStock(),
                    true
                ))
                .toList();
            case "Discount Summary" -> List.of(
                new ReportRowDto("Total Bill Discounts Applied", totalDiscount, false),
                new ReportRowDto("Net Sales After Discount", grossSales, false)
            );
            default -> toRows(byCategory);
        };

        return new ReportSummaryDto(
            resolvedType,
            grossSales.setScale(2, RoundingMode.HALF_UP),
            validOrders.size(),
            avgBasket,
            gstCollected.setScale(2, RoundingMode.HALF_UP),
            totalDiscount.setScale(2, RoundingMode.HALF_UP),
            rows
        );
    }

    private List<ReportRowDto> toRows(Map<String, BigDecimal> map) {
        List<ReportRowDto> list = new ArrayList<>();
        map.forEach((label, value) -> list.add(new ReportRowDto(label, value.setScale(2, RoundingMode.HALF_UP), false)));
        return list;
    }

    private record ItemMetric(String name, BigDecimal qty, BigDecimal revenue) {
    }
}
