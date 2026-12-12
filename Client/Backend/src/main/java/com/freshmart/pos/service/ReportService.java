package com.freshmart.pos.service;

import com.freshmart.pos.dto.BillOrderResponse;
import com.freshmart.pos.dto.DaySalesRowDto;
import com.freshmart.pos.dto.ReportRowDto;
import com.freshmart.pos.dto.ReportSummaryDto;
import com.freshmart.pos.dto.SalesBreakdownRowDto;
import com.freshmart.pos.dto.SalesSummaryKpiDto;
import com.freshmart.pos.dto.SalesSummaryResponseDto;
import com.freshmart.pos.entity.BillOrder;
import com.freshmart.pos.entity.BillOrderItem;
import com.freshmart.pos.entity.Product;
import com.freshmart.pos.repository.BillOrderRepository;
import com.freshmart.pos.repository.ProductRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Computes shift KPIs, period-filtered day sales registers, and sales breakdown analytics.
 */
@Service
@Transactional(readOnly = true)
public class ReportService {

    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final DateTimeFormatter DISPLAY_DAY_FORMAT =
        DateTimeFormatter.ofPattern("dd MMM yyyy (EEE)", Locale.ENGLISH);
    private static final DateTimeFormatter SHORT_DATE_FORMAT =
        DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH);

    private final BillOrderRepository orderRepository;
    private final ProductRepository productRepository;

    public ReportService(BillOrderRepository orderRepository, ProductRepository productRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    public ReportSummaryDto generateReport(String reportType) {
        return generateReport(reportType, "all", null, null, null, null);
    }

    public ReportSummaryDto generateReport(
        String reportType,
        String filterType,
        Integer year,
        Integer month,
        String startDate,
        String endDate
    ) {
        String resolvedType = (reportType == null || reportType.isBlank()) ? "Category Summary" : reportType.trim();
        List<BillOrder> allValidOrders = orderRepository.findByStatusNotOrderByCreatedAtDesc("Hold");
        DateWindow window = resolveDateWindow(filterType, year, month, startDate, endDate);
        List<BillOrder> validOrders = filterOrdersByWindow(allValidOrders, window);
        Map<String, Product> productById = loadProductMap();

        BigDecimal grossSales = BigDecimal.ZERO;
        BigDecimal gstCollected = BigDecimal.ZERO;
        BigDecimal totalDiscount = BigDecimal.ZERO;

        Map<String, BigDecimal> byCategory = new LinkedHashMap<>();
        Map<String, ItemMetric> byItem = new LinkedHashMap<>();
        Map<String, BigDecimal> byPayment = new LinkedHashMap<>();
        Map<String, BigDecimal> byCounter = new LinkedHashMap<>();
        Map<String, BigDecimal> byGstSlab = initGstSlabBigDecimalMap();

        for (BillOrder order : validOrders) {
            grossSales = grossSales.add(order.getTotal());
            gstCollected = gstCollected.add(order.getGstTotal());
            totalDiscount = totalDiscount.add(order.getDiscount());

            byPayment.merge(normalizePaymentLabel(order.getPaymentMethod()), order.getTotal(), BigDecimal::add);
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
                        return new ItemMetric(line.getName(), category, 1L, line.getQty(), lineAmt);
                    }
                    return new ItemMetric(
                        line.getName(),
                        category,
                        existing.count() + 1L,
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
            case "Category Summary" -> toRows(byCategory);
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
            default -> List.of();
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

    /**
     * Builds the full Sales Summary response with KPIs, sortable daily sales rows,
     * and period (or single-day) breakdowns.
     */
    public SalesSummaryResponseDto generateSalesSummary(
        String filterType,
        Integer year,
        Integer month,
        String startDate,
        String endDate,
        String sortBy,
        String sortDir,
        String selectedDate
    ) {
        List<BillOrder> allValidOrders = orderRepository.findByStatusNotOrderByCreatedAtDesc("Hold");
        List<Integer> availableYears = allValidOrders.stream()
            .map(BillOrder::getCreatedAt)
            .filter(Objects::nonNull)
            .map(LocalDateTime::getYear)
            .distinct()
            .sorted(Comparator.reverseOrder())
            .toList();

        DateWindow window = resolveDateWindow(filterType, year, month, startDate, endDate);
        List<BillOrder> filteredOrders = filterOrdersByWindow(allValidOrders, window);
        Map<String, Product> productById = loadProductMap();

        // Aggregate per calendar day
        Map<LocalDate, DayAccumulator> dailyMap = new LinkedHashMap<>();
        BigDecimal grossSales = BigDecimal.ZERO;
        BigDecimal subtotalSum = BigDecimal.ZERO;
        BigDecimal gstCollected = BigDecimal.ZERO;
        BigDecimal totalDiscount = BigDecimal.ZERO;
        BigDecimal paidTotal = BigDecimal.ZERO;
        BigDecimal dueTotal = BigDecimal.ZERO;
        BigDecimal totalItemsSold = BigDecimal.ZERO;

        for (BillOrder order : filteredOrders) {
            if (order.getCreatedAt() == null) {
                continue;
            }
            LocalDate day = order.getCreatedAt().toLocalDate();
            BigDecimal orderPaid = resolvedPaidAmount(order);
            BigDecimal orderDue = resolvedDueAmount(order, orderPaid);
            BigDecimal orderItemsQty = order.getItems().stream()
                .map(BillOrderItem::getQty)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

            grossSales = grossSales.add(order.getTotal());
            subtotalSum = subtotalSum.add(order.getSubtotal());
            gstCollected = gstCollected.add(order.getGstTotal());
            totalDiscount = totalDiscount.add(order.getDiscount());
            paidTotal = paidTotal.add(orderPaid);
            dueTotal = dueTotal.add(orderDue);
            totalItemsSold = totalItemsSold.add(orderItemsQty);

            DayAccumulator acc = dailyMap.computeIfAbsent(day, DayAccumulator::new);
            acc.recordOrder(order, orderPaid, orderDue, orderItemsQty);
        }

        List<DaySalesRowDto> daySales = dailyMap.values().stream()
            .map(DayAccumulator::toDto)
            .sorted(buildDayComparator(sortBy, sortDir))
            .toList();

        int activeDays = daySales.size();
        long totalBills = filteredOrders.size();
        BigDecimal avgBasket = totalBills == 0
            ? BigDecimal.ZERO
            : grossSales.divide(BigDecimal.valueOf(totalBills), 2, RoundingMode.HALF_UP);
        BigDecimal avgDailySales = activeDays == 0
            ? BigDecimal.ZERO
            : grossSales.divide(BigDecimal.valueOf(activeDays), 2, RoundingMode.HALF_UP);

        SalesSummaryKpiDto kpis = new SalesSummaryKpiDto(
            grossSales.setScale(2, RoundingMode.HALF_UP),
            subtotalSum.subtract(totalDiscount).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP),
            totalBills,
            totalItemsSold.stripTrailingZeros(),
            activeDays,
            avgBasket,
            avgDailySales,
            gstCollected.setScale(2, RoundingMode.HALF_UP),
            totalDiscount.setScale(2, RoundingMode.HALF_UP),
            paidTotal.setScale(2, RoundingMode.HALF_UP),
            dueTotal.setScale(2, RoundingMode.HALF_UP)
        );

        LocalDate drillDate = parseDateOrNull(selectedDate);
        List<BillOrder> breakdownOrders = drillDate == null
            ? filteredOrders
            : filteredOrders.stream()
                .filter(o -> o.getCreatedAt() != null && o.getCreatedAt().toLocalDate().equals(drillDate))
                .toList();

        BreakdownBundle breakdowns = computeBreakdowns(breakdownOrders, productById);
        List<BillOrderResponse> periodOrders = "today".equals(window.filterType())
            ? filteredOrders.stream().map(BillOrderService::toResponseDto).toList()
            : List.of();

        return new SalesSummaryResponseDto(
            window.filterType(),
            window.periodLabel(),
            window.startDate() != null ? window.startDate().toString() : "",
            window.endDate() != null ? window.endDate().toString() : "",
            drillDate != null ? drillDate.toString() : "",
            availableYears,
            kpis,
            daySales,
            periodOrders,
            breakdowns.byCategory(),
            breakdowns.byPaymentMode(),
            breakdowns.byOrderMode(),
            breakdowns.byGstSlab(),
            breakdowns.topItems()
        );
    }

    private BreakdownBundle computeBreakdowns(List<BillOrder> orders, Map<String, Product> productById) {
        Map<String, BreakdownAccumulator> categoryMap = new LinkedHashMap<>();
        Map<String, BreakdownAccumulator> paymentMap = new LinkedHashMap<>();
        Map<String, BreakdownAccumulator> modeMap = new LinkedHashMap<>();
        Map<String, GstAccumulator> gstMap = new LinkedHashMap<>();
        for (int rate : List.of(0, 5, 12, 18)) {
            gstMap.put("GST " + rate + "%", new GstAccumulator("GST " + rate + "%"));
        }
        Map<String, ItemMetric> itemMap = new LinkedHashMap<>();

        BigDecimal totalOrderRevenue = BigDecimal.ZERO;
        BigDecimal totalLineRevenue = BigDecimal.ZERO;
        BigDecimal totalGstRevenue = BigDecimal.ZERO;

        for (BillOrder order : orders) {
            totalOrderRevenue = totalOrderRevenue.add(order.getTotal());

            String payLabel = normalizePaymentLabel(order.getPaymentMethod());
            paymentMap.computeIfAbsent(payLabel, k -> new BreakdownAccumulator(payLabel, paymentSubLabel(payLabel)))
                .add(1L, BigDecimal.ONE, order.getTotal());

            String modeLabel = order.getMode() != null ? order.getMode() : "Walk-In";
            modeMap.computeIfAbsent(modeLabel, k -> new BreakdownAccumulator(modeLabel, "Order Channel"))
                .add(1L, BigDecimal.ONE, order.getTotal());

            for (BillOrderItem line : order.getItems()) {
                Product catalogProduct = productById.get(line.getProductCode());
                String category = catalogProduct != null ? catalogProduct.getCategory() : "General";
                BigDecimal lineAmt = line.getPrice().multiply(line.getQty());
                BigDecimal lineGst = lineAmt.multiply(BigDecimal.valueOf(line.getGstRate()))
                    .divide(HUNDRED, 2, RoundingMode.HALF_UP);

                totalLineRevenue = totalLineRevenue.add(lineAmt);
                totalGstRevenue = totalGstRevenue.add(lineGst);

                categoryMap.computeIfAbsent(category, k -> new BreakdownAccumulator(category, "Grocery Category"))
                    .add(1L, line.getQty(), lineAmt);

                String slabKey = "GST " + line.getGstRate() + "%";
                gstMap.computeIfAbsent(slabKey, GstAccumulator::new)
                    .add(line.getQty(), lineAmt, lineGst);

                itemMap.compute(line.getName(), (k, existing) -> {
                    if (existing == null) {
                        return new ItemMetric(line.getName(), category, 1L, line.getQty(), lineAmt);
                    }
                    return new ItemMetric(
                        line.getName(),
                        category,
                        existing.count() + 1L,
                        existing.qty().add(line.getQty()),
                        existing.revenue().add(lineAmt)
                    );
                });
            }
        }

        List<SalesBreakdownRowDto> byCategory = toBreakdownRows(categoryMap.values(), totalLineRevenue, true);
        List<SalesBreakdownRowDto> byPaymentMode = toBreakdownRows(paymentMap.values(), totalOrderRevenue, true);
        List<SalesBreakdownRowDto> byOrderMode = toBreakdownRows(modeMap.values(), totalOrderRevenue, true);

        final BigDecimal gstBase = totalGstRevenue;
        List<SalesBreakdownRowDto> byGstSlab = gstMap.values().stream()
            .map(g -> new SalesBreakdownRowDto(
                g.label(),
                "Taxable: ₹" + g.taxableAmount().setScale(2, RoundingMode.HALF_UP),
                g.lineCount(),
                g.qty().stripTrailingZeros(),
                g.taxAmount().setScale(2, RoundingMode.HALF_UP),
                computeSharePct(g.taxAmount(), gstBase)
            ))
            .toList();

        final BigDecimal itemBase = totalLineRevenue;
        List<SalesBreakdownRowDto> topItems = itemMap.values().stream()
            .sorted(Comparator.comparing(ItemMetric::revenue).reversed())
            .limit(12)
            .map(m -> new SalesBreakdownRowDto(
                m.name(),
                m.category(),
                m.count(),
                m.qty().stripTrailingZeros(),
                m.revenue().setScale(2, RoundingMode.HALF_UP),
                computeSharePct(m.revenue(), itemBase)
            ))
            .toList();

        return new BreakdownBundle(byCategory, byPaymentMode, byOrderMode, byGstSlab, topItems);
    }

    private List<SalesBreakdownRowDto> toBreakdownRows(
        Iterable<BreakdownAccumulator> accumulators,
        BigDecimal baseTotal,
        boolean sortDesc
    ) {
        List<SalesBreakdownRowDto> list = new ArrayList<>();
        for (BreakdownAccumulator acc : accumulators) {
            list.add(new SalesBreakdownRowDto(
                acc.label(),
                acc.subLabel(),
                acc.count(),
                acc.qty().stripTrailingZeros(),
                acc.amount().setScale(2, RoundingMode.HALF_UP),
                computeSharePct(acc.amount(), baseTotal)
            ));
        }
        if (sortDesc) {
            list.sort(Comparator.comparing(SalesBreakdownRowDto::amount).reversed());
        }
        return list;
    }

    private BigDecimal computeSharePct(BigDecimal part, BigDecimal whole) {
        if (whole == null || whole.compareTo(BigDecimal.ZERO) <= 0 || part == null) {
            return BigDecimal.ZERO.setScale(1, RoundingMode.HALF_UP);
        }
        return part.multiply(HUNDRED).divide(whole, 1, RoundingMode.HALF_UP);
    }

    private Comparator<DaySalesRowDto> buildDayComparator(String sortBy, String sortDir) {
        String key = (sortBy == null || sortBy.isBlank()) ? "date" : sortBy.trim().toLowerCase(Locale.ENGLISH);
        boolean asc = "asc".equalsIgnoreCase(sortDir);

        Comparator<DaySalesRowDto> cmp = switch (key) {
            case "bills", "billcount" -> Comparator.comparingLong(DaySalesRowDto::billCount);
            case "items", "itemcount" -> Comparator.comparing(DaySalesRowDto::itemCount);
            case "subtotal" -> Comparator.comparing(DaySalesRowDto::subtotal);
            case "discount" -> Comparator.comparing(DaySalesRowDto::discount);
            case "gst", "gsttotal" -> Comparator.comparing(DaySalesRowDto::gstTotal);
            case "avgbill", "avg" -> Comparator.comparing(DaySalesRowDto::avgBill);
            case "paid", "paidamount" -> Comparator.comparing(DaySalesRowDto::paidAmount);
            case "total", "totalsales", "sales" -> Comparator.comparing(DaySalesRowDto::totalSales);
            default -> Comparator.comparing(DaySalesRowDto::date);
        };

        Comparator<DaySalesRowDto> directed = asc ? cmp : cmp.reversed();
        return directed.thenComparing(DaySalesRowDto::date, Comparator.reverseOrder());
    }

    private DateWindow resolveDateWindow(
        String filterType,
        Integer year,
        Integer month,
        String startDateStr,
        String endDateStr
    ) {
        String mode = (filterType == null || filterType.isBlank())
            ? "all"
            : filterType.trim().toLowerCase(Locale.ENGLISH);
        LocalDate today = LocalDate.now();

        return switch (mode) {
            case "today", "day" -> new DateWindow(
                "today",
                "Today (" + SHORT_DATE_FORMAT.format(today) + ")",
                today,
                today
            );
            case "month", "monthly" -> {
                int y = (year != null && year > 2000 && year < 2100) ? year : today.getYear();
                int m = (month != null && month >= 1 && month <= 12) ? month : today.getMonthValue();
                YearMonth ym = YearMonth.of(y, m);
                String monthName = ym.getMonth().getDisplayName(TextStyle.FULL, Locale.ENGLISH) + " " + y;
                yield new DateWindow("month", monthName, ym.atDay(1), ym.atEndOfMonth());
            }
            case "year", "yearly" -> {
                int y = (year != null && year > 2000 && year < 2100) ? year : today.getYear();
                yield new DateWindow("year", "Year " + y, LocalDate.of(y, 1, 1), LocalDate.of(y, 12, 31));
            }
            case "range", "period", "custom" -> {
                LocalDate start = parseDateOrNull(startDateStr);
                LocalDate end = parseDateOrNull(endDateStr);
                if (start == null && end == null) {
                    yield new DateWindow("all", "All Time", null, null);
                }
                if (start == null) {
                    start = end;
                } else if (end == null) {
                    end = start;
                }
                if (start.isAfter(end)) {
                    LocalDate tmp = start;
                    start = end;
                    end = tmp;
                }
                String label = SHORT_DATE_FORMAT.format(start) + " – " + SHORT_DATE_FORMAT.format(end);
                yield new DateWindow("range", label, start, end);
            }
            default -> new DateWindow("all", "All Time", null, null);
        };
    }

    private List<BillOrder> filterOrdersByWindow(List<BillOrder> orders, DateWindow window) {
        if (window.startDate() == null && window.endDate() == null) {
            return orders;
        }
        LocalDateTime from = window.startDate() != null ? window.startDate().atStartOfDay() : LocalDateTime.MIN;
        LocalDateTime to = window.endDate() != null ? window.endDate().atTime(LocalTime.MAX) : LocalDateTime.MAX;
        return orders.stream()
            .filter(o -> o.getCreatedAt() != null && !o.getCreatedAt().isBefore(from) && !o.getCreatedAt().isAfter(to))
            .toList();
    }

    private LocalDate parseDateOrNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(value.trim());
        } catch (Exception ignored) {
            return null;
        }
    }

    private Map<String, Product> loadProductMap() {
        Map<String, Product> map = new LinkedHashMap<>();
        for (Product product : productRepository.findAll()) {
            map.put(product.getId(), product);
        }
        return map;
    }

    private Map<String, BigDecimal> initGstSlabBigDecimalMap() {
        Map<String, BigDecimal> map = new LinkedHashMap<>();
        map.put("GST 0%", BigDecimal.ZERO);
        map.put("GST 5%", BigDecimal.ZERO);
        map.put("GST 12%", BigDecimal.ZERO);
        map.put("GST 18%", BigDecimal.ZERO);
        return map;
    }

    private BigDecimal resolvedPaidAmount(BillOrder order) {
        if (order.getPaidAmount() != null) {
            return order.getPaidAmount();
        }
        return order.isPaid() ? order.getTotal() : BigDecimal.ZERO;
    }

    private BigDecimal resolvedDueAmount(BillOrder order, BigDecimal paidAmt) {
        if (order.getDueAmount() != null) {
            return order.getDueAmount();
        }
        return order.getTotal().subtract(paidAmt).max(BigDecimal.ZERO);
    }

    private static String normalizePaymentLabel(String method) {
        if (method == null || method.isBlank()) {
            return "Cash";
        }
        return switch (method.trim()) {
            case "Card", "Credit Card" -> "Credit Card";
            case "Split", "Part Payment" -> "Part Payment";
            default -> method.trim();
        };
    }

    private static String paymentSubLabel(String normalizedMethod) {
        return switch (normalizedMethod) {
            case "Credit Card" -> "POS Card Terminal";
            case "UPI" -> "UPI / QR Instant";
            case "Part Payment" -> "Split Payment";
            case "Not Paid" -> "Pending / Hold";
            default -> "Cash Drawer";
        };
    }

    private List<ReportRowDto> toRows(Map<String, BigDecimal> map) {
        List<ReportRowDto> list = new ArrayList<>();
        map.forEach((label, value) -> list.add(new ReportRowDto(label, value.setScale(2, RoundingMode.HALF_UP), false)));
        return list;
    }

    private record DateWindow(String filterType, String periodLabel, LocalDate startDate, LocalDate endDate) {
    }

    private record ItemMetric(String name, String category, long count, BigDecimal qty, BigDecimal revenue) {
    }

    private record BreakdownBundle(
        List<SalesBreakdownRowDto> byCategory,
        List<SalesBreakdownRowDto> byPaymentMode,
        List<SalesBreakdownRowDto> byOrderMode,
        List<SalesBreakdownRowDto> byGstSlab,
        List<SalesBreakdownRowDto> topItems
    ) {
    }

    private static final class DayAccumulator {
        private final LocalDate date;
        private long billCount = 0L;
        private BigDecimal itemCount = BigDecimal.ZERO;
        private BigDecimal subtotal = BigDecimal.ZERO;
        private BigDecimal discount = BigDecimal.ZERO;
        private BigDecimal gstTotal = BigDecimal.ZERO;
        private BigDecimal totalSales = BigDecimal.ZERO;
        private BigDecimal paidAmount = BigDecimal.ZERO;
        private BigDecimal dueAmount = BigDecimal.ZERO;
        private BigDecimal cashAmount = BigDecimal.ZERO;
        private BigDecimal upiAmount = BigDecimal.ZERO;
        private BigDecimal cardAmount = BigDecimal.ZERO;
        private final Map<String, Long> modeCounts = new LinkedHashMap<>();

        DayAccumulator(LocalDate date) {
            this.date = date;
        }

        void recordOrder(BillOrder order, BigDecimal orderPaid, BigDecimal orderDue, BigDecimal orderItemsQty) {
            billCount++;
            itemCount = itemCount.add(orderItemsQty);
            subtotal = subtotal.add(order.getSubtotal());
            discount = discount.add(order.getDiscount());
            gstTotal = gstTotal.add(order.getGstTotal());
            totalSales = totalSales.add(order.getTotal());
            paidAmount = paidAmount.add(orderPaid);
            dueAmount = dueAmount.add(orderDue);

            String mode = order.getMode() != null ? order.getMode() : "Walk-In";
            modeCounts.merge(mode, 1L, Long::sum);

            boolean hasSplitValues = order.getSplitCash() != null
                || order.getSplitCard() != null
                || order.getSplitUpi() != null;
            if (hasSplitValues) {
                if (order.getSplitCash() != null) {
                    cashAmount = cashAmount.add(order.getSplitCash());
                }
                if (order.getSplitUpi() != null) {
                    upiAmount = upiAmount.add(order.getSplitUpi());
                }
                if (order.getSplitCard() != null) {
                    cardAmount = cardAmount.add(order.getSplitCard());
                }
            } else if (orderPaid.compareTo(BigDecimal.ZERO) > 0) {
                String method = normalizePaymentLabel(order.getPaymentMethod());
                if ("Credit Card".equals(method)) {
                    cardAmount = cardAmount.add(orderPaid);
                } else if ("UPI".equals(method)) {
                    upiAmount = upiAmount.add(orderPaid);
                } else {
                    cashAmount = cashAmount.add(orderPaid);
                }
            }
        }

        DaySalesRowDto toDto() {
            BigDecimal avgBill = billCount == 0
                ? BigDecimal.ZERO
                : totalSales.divide(BigDecimal.valueOf(billCount), 2, RoundingMode.HALF_UP);
            String topMode = modeCounts.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse("Walk-In");

            return new DaySalesRowDto(
                date.toString(),
                DISPLAY_DAY_FORMAT.format(date),
                billCount,
                itemCount.stripTrailingZeros(),
                subtotal.setScale(2, RoundingMode.HALF_UP),
                discount.setScale(2, RoundingMode.HALF_UP),
                gstTotal.setScale(2, RoundingMode.HALF_UP),
                totalSales.setScale(2, RoundingMode.HALF_UP),
                paidAmount.setScale(2, RoundingMode.HALF_UP),
                dueAmount.setScale(2, RoundingMode.HALF_UP),
                avgBill,
                cashAmount.setScale(2, RoundingMode.HALF_UP),
                upiAmount.setScale(2, RoundingMode.HALF_UP),
                cardAmount.setScale(2, RoundingMode.HALF_UP),
                topMode
            );
        }
    }

    private static final class BreakdownAccumulator {
        private final String label;
        private final String subLabel;
        private long count = 0L;
        private BigDecimal qty = BigDecimal.ZERO;
        private BigDecimal amount = BigDecimal.ZERO;

        BreakdownAccumulator(String label, String subLabel) {
            this.label = label;
            this.subLabel = subLabel;
        }

        void add(long countDelta, BigDecimal qtyDelta, BigDecimal amountDelta) {
            this.count += countDelta;
            this.qty = this.qty.add(qtyDelta);
            this.amount = this.amount.add(amountDelta);
        }

        String label() {
            return label;
        }

        String subLabel() {
            return subLabel;
        }

        long count() {
            return count;
        }

        BigDecimal qty() {
            return qty;
        }

        BigDecimal amount() {
            return amount;
        }
    }

    private static final class GstAccumulator {
        private final String label;
        private long lineCount = 0L;
        private BigDecimal qty = BigDecimal.ZERO;
        private BigDecimal taxableAmount = BigDecimal.ZERO;
        private BigDecimal taxAmount = BigDecimal.ZERO;

        GstAccumulator(String label) {
            this.label = label;
        }

        void add(BigDecimal qtyDelta, BigDecimal taxableDelta, BigDecimal taxDelta) {
            this.lineCount++;
            this.qty = this.qty.add(qtyDelta);
            this.taxableAmount = this.taxableAmount.add(taxableDelta);
            this.taxAmount = this.taxAmount.add(taxDelta);
        }

        String label() {
            return label;
        }

        long lineCount() {
            return lineCount;
        }

        BigDecimal qty() {
            return qty;
        }

        BigDecimal taxableAmount() {
            return taxableAmount;
        }

        BigDecimal taxAmount() {
            return taxAmount;
        }
    }
}
