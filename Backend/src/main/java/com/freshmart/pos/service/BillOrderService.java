package com.freshmart.pos.service;

import com.freshmart.pos.dto.BillOrderItemDto;
import com.freshmart.pos.dto.BillOrderResponse;
import com.freshmart.pos.dto.CreateOrderRequest;
import com.freshmart.pos.dto.OrderLineRequest;
import com.freshmart.pos.entity.BillOrder;
import com.freshmart.pos.entity.BillOrderItem;
import com.freshmart.pos.entity.BillingCounter;
import com.freshmart.pos.entity.Customer;
import com.freshmart.pos.entity.Product;
import com.freshmart.pos.exception.BusinessRuleException;
import com.freshmart.pos.exception.ResourceNotFoundException;
import com.freshmart.pos.repository.BillOrderRepository;
import com.freshmart.pos.repository.BillingCounterRepository;
import com.freshmart.pos.repository.CustomerRepository;
import com.freshmart.pos.repository.ProductRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Transactional billing engine handling checkout, GST calculation, stock deduction,
 * tokens, order updates, held bills, and credit payment settlements.
 */
@Service
@Transactional(readOnly = true)
public class BillOrderService {

    private static final DateTimeFormatter DISPLAY_DATE =
        DateTimeFormatter.ofPattern("yyyy-MM-dd hh:mm a", Locale.ENGLISH);
    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final BigDecimal DELIVERY_THRESHOLD = new BigDecimal("500");
    private static final BigDecimal DELIVERY_FEE = new BigDecimal("30");

    private final BillOrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final BillingCounterRepository counterRepository;
    private final CustomerRepository customerRepository;

    public BillOrderService(
        BillOrderRepository orderRepository,
        ProductRepository productRepository,
        BillingCounterRepository counterRepository,
        CustomerRepository customerRepository
    ) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.counterRepository = counterRepository;
        this.customerRepository = customerRepository;
    }

    public List<BillOrderResponse> listOrders(String status, String mode, String query) {
        List<BillOrder> orders;
        if (query != null && !query.isBlank()) {
            orders = orderRepository.searchOrders(query.trim());
        } else if ("hold".equalsIgnoreCase(status)) {
            orders = orderRepository.findByStatusOrderByCreatedAtDesc("Hold");
        } else if ("recent".equalsIgnoreCase(status)) {
            orders = orderRepository.findByStatusNotOrderByCreatedAtDesc("Hold");
        } else if (mode != null && !mode.isBlank() && !"all".equalsIgnoreCase(mode)) {
            orders = orderRepository.findByModeOrderByCreatedAtDesc(mode.trim());
        } else {
            orders = orderRepository.findAllByOrderByCreatedAtDesc();
        }
        return orders.stream().map(this::toResponse).toList();
    }

    public BillOrderResponse getByBillNo(String billNo) {
        BillOrder order = orderRepository.findByBillNoIgnoreCase(billNo.trim())
            .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billNo));
        return toResponse(order);
    }

    public Optional<BillOrderResponse> findActiveOrderForCounter(Long counterId) {
        BillingCounter counter = counterRepository.findById(counterId)
            .orElseThrow(() -> new ResourceNotFoundException("Counter not found: " + counterId));

        if ("blank".equalsIgnoreCase(counter.getStatus()) && (counter.getActiveBillNo() == null || counter.getActiveBillNo().isBlank())) {
            return Optional.empty();
        }
        if (counter.getActiveBillNo() != null && !counter.getActiveBillNo().isBlank()) {
            Optional<BillOrder> byNo = orderRepository.findByBillNoIgnoreCase(counter.getActiveBillNo());
            if (byNo.isPresent()) {
                return byNo.map(this::toResponse);
            }
        }
        return orderRepository.findFirstByCounterNameIgnoreCaseOrderByCreatedAtDesc(counter.getName())
            .map(this::toResponse);
    }

    @Transactional
    public BillOrderResponse createOrder(CreateOrderRequest req) {
        long seq = nextOrderSequence();
        BillOrder order = new BillOrder();
        order.setBillNo("BL-" + seq);
        order.setTokenNo("TK-" + (seq - 1000));
        return persistOrderState(order, req, false);
    }

    @Transactional
    public BillOrderResponse updateOrder(String billNo, CreateOrderRequest req) {
        BillOrder existing = orderRepository.findByBillNoIgnoreCase(billNo.trim())
            .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billNo));

        if (existing.isPaid() || "Completed".equalsIgnoreCase(existing.getStatus())
            || "Dispatched".equalsIgnoreCase(existing.getStatus())) {
            throw new BusinessRuleException("Paid or completed bill " + existing.getBillNo() + " cannot be modified.");
        }

        boolean wasStockDeducted = !"Hold".equalsIgnoreCase(existing.getStatus());
        if (wasStockDeducted) {
            restoreOrderStock(existing);
        }
        existing.clearItems();
        orderRepository.saveAndFlush(existing);

        return persistOrderState(existing, req, true);
    }

    @Transactional
    public BillOrderResponse resumeHeldOrder(String billNo) {
        BillOrder held = orderRepository.findByBillNoIgnoreCase(billNo.trim())
            .orElseThrow(() -> new ResourceNotFoundException("Held bill not found: " + billNo));

        if (!"Hold".equalsIgnoreCase(held.getStatus())) {
            throw new BusinessRuleException("Only bills on Hold can be resumed: " + billNo);
        }

        BillOrderResponse snapshot = toResponse(held);
        BillingCounter counter = held.getCounter();
        orderRepository.delete(held);

        if (counter != null) {
            counter.setStatus("running");
            if (held.getBillNo().equalsIgnoreCase(counter.getActiveBillNo())) {
                counter.setActiveBillNo(null);
            }
            counterRepository.save(counter);
        }
        return snapshot;
    }

    @Transactional
    public BillOrderResponse markPaid(String billNo) {
        BillOrder order = orderRepository.findByBillNoIgnoreCase(billNo.trim())
            .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billNo));

        if ("Hold".equalsIgnoreCase(order.getStatus())) {
            throw new BusinessRuleException("Resume a held bill before marking it paid.");
        }

        order.setPaid(true);
        if (!"Dispatched".equalsIgnoreCase(order.getStatus())) {
            order.setStatus("Completed");
        }
        BillOrder saved = orderRepository.save(order);

        BillingCounter counter = saved.getCounter();
        if (counter != null && saved.getBillNo().equalsIgnoreCase(counter.getActiveBillNo())) {
            counter.setStatus("paid");
            counterRepository.save(counter);
        }
        return toResponse(saved);
    }

    private BillOrderResponse persistOrderState(BillOrder order, CreateOrderRequest req, boolean isUpdate) {
        String action = normalizeAction(req.actionType());
        boolean isHold = "hold".equals(action);
        boolean isTokenOnly = "token".equals(action) || "token-print".equals(action);
        boolean markPaid = !isHold && (req.paid() || "save-print".equals(action) || "save-ebill".equals(action));

        BillingCounter counter = resolveCounter(req.counterId(), order.getCounter());
        Customer customer = resolveCustomer(req.customerId(), order.getCustomer());
        String mode = (req.mode() != null && !req.mode().isBlank()) ? req.mode().trim() : "Walk-In";

        order.setCounter(counter);
        order.setCounterName(counter != null ? counter.getName() : "Counter 1");
        order.setMode(mode);
        order.setCustomer(customer);
        order.setCustomerName(customer != null ? customer.getName() : "Walk-in Customer");
        order.setCustomerPhone(customer != null && customer.getPhone() != null ? customer.getPhone() : "");
        order.setNote(req.note());

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal gstTotal = BigDecimal.ZERO;

        for (OrderLineRequest lineReq : req.items()) {
            Product product = productRepository.findById(lineReq.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + lineReq.productId()));

            if (!product.isAvailable()) {
                throw new BusinessRuleException(product.getName() + " is currently marked OFF.");
            }
            if (!isHold && product.getStock().compareTo(lineReq.qty()) < 0) {
                throw new BusinessRuleException(
                    "Insufficient stock for " + product.getName() + " (available: " + product.getStock() + ")"
                );
            }

            BigDecimal lineSub = product.getPrice().multiply(lineReq.qty());
            BigDecimal lineGst = lineSub
                .multiply(BigDecimal.valueOf(product.getGstRate()))
                .divide(HUNDRED, 4, RoundingMode.HALF_UP);

            subtotal = subtotal.add(lineSub);
            gstTotal = gstTotal.add(lineGst);

            BillOrderItem item = new BillOrderItem();
            item.setProduct(product);
            item.setProductCode(product.getId());
            item.setName(product.getName());
            item.setUnit(product.getUnit());
            item.setPrice(product.getPrice());
            item.setGstRate(product.getGstRate());
            item.setQty(lineReq.qty());
            order.addItem(item);

            if (!isHold) {
                product.setStock(product.getStock().subtract(lineReq.qty()).max(BigDecimal.ZERO));
                productRepository.save(product);
            }
        }

        BigDecimal discountAmount = computeDiscount(subtotal, req.discountType(), req.discountValue());
        BigDecimal deliveryFee = ("Delivery".equalsIgnoreCase(mode)
            && subtotal.compareTo(BigDecimal.ZERO) > 0
            && subtotal.compareTo(DELIVERY_THRESHOLD) < 0) ? DELIVERY_FEE : BigDecimal.ZERO;

        BigDecimal rawTotal = subtotal.subtract(discountAmount).add(gstTotal).add(deliveryFee).max(BigDecimal.ZERO);
        BigDecimal grandTotal = rawTotal.setScale(0, RoundingMode.HALF_UP).setScale(2, RoundingMode.HALF_UP);

        boolean hasSplit = hasPositiveSplit(req);
        String paymentMethod = isHold
            ? "Not Paid"
            : hasSplit
                ? "Split"
                : (req.paymentMethod() != null && !req.paymentMethod().isBlank() ? req.paymentMethod().trim() : "Cash");

        order.setPaymentMethod(paymentMethod);
        order.setSplitCash(req.splitCash());
        order.setSplitUpi(req.splitUpi());
        order.setSplitCard(req.splitCard());
        order.setPaid(isTokenOnly ? req.paid() : markPaid);
        order.setStatus(resolveStatus(action));
        order.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        order.setDiscount(discountAmount.setScale(2, RoundingMode.HALF_UP));
        order.setGstTotal(gstTotal.setScale(2, RoundingMode.HALF_UP));
        order.setTotal(grandTotal);

        BillOrder saved = orderRepository.save(order);

        if (!isUpdate && !isHold && customer != null && !"C01".equals(customer.getId())) {
            int earnedPoints = grandTotal.divide(HUNDRED, 0, RoundingMode.DOWN).intValue();
            customer.setLoyaltyPoints(customer.getLoyaltyPoints() + earnedPoints);
            if ("Credit / Udhaar".equalsIgnoreCase(paymentMethod) && !order.isPaid()) {
                customer.setDueAmount(customer.getDueAmount().add(grandTotal));
            }
            customerRepository.save(customer);
        }

        if (counter != null) {
            counter.setActiveBillNo(saved.getBillNo());
            counter.setStatus(isHold ? "held" : isTokenOnly ? "running" : order.isPaid() ? "paid" : "printed");
            counter.setAmount(grandTotal);
            counter.setItemsCount(req.items().size());
            counter.setMode(mode);
            counterRepository.save(counter);
        }

        return toResponse(saved);
    }

    private void restoreOrderStock(BillOrder existing) {
        for (BillOrderItem item : existing.getItems()) {
            productRepository.findById(item.getProductCode()).ifPresent(product -> {
                product.setStock(product.getStock().add(item.getQty()));
                productRepository.save(product);
            });
        }
    }

    private BillingCounter resolveCounter(Long counterId, BillingCounter fallback) {
        if (counterId != null) {
            return counterRepository.findById(counterId)
                .orElseThrow(() -> new ResourceNotFoundException("Counter not found: " + counterId));
        }
        if (fallback != null) {
            return fallback;
        }
        return counterRepository.findAllByOrderByIdAsc().stream().findFirst().orElse(null);
    }

    private Customer resolveCustomer(String customerId, Customer fallback) {
        if (customerId != null && !customerId.isBlank()) {
            return customerRepository.findById(customerId.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerId));
        }
        if (fallback != null) {
            return fallback;
        }
        return customerRepository.findById("C01").orElse(null);
    }

    private long nextOrderSequence() {
        long seq = 1045L + orderRepository.findMaxId();
        while (orderRepository.findByBillNoIgnoreCase("BL-" + seq).isPresent()) {
            seq++;
        }
        return seq;
    }

    private BigDecimal computeDiscount(BigDecimal subtotal, String discountType, BigDecimal discountValue) {
        if (discountValue == null || discountValue.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        if ("flat".equalsIgnoreCase(discountType)) {
            return discountValue.min(subtotal);
        }
        BigDecimal clampedPercent = discountValue.min(HUNDRED);
        return subtotal.multiply(clampedPercent).divide(HUNDRED, 2, RoundingMode.HALF_UP);
    }

    private boolean hasPositiveSplit(CreateOrderRequest req) {
        BigDecimal cash = req.splitCash() != null ? req.splitCash() : BigDecimal.ZERO;
        BigDecimal upi = req.splitUpi() != null ? req.splitUpi() : BigDecimal.ZERO;
        BigDecimal card = req.splitCard() != null ? req.splitCard() : BigDecimal.ZERO;
        return cash.add(upi).add(card).compareTo(BigDecimal.ZERO) > 0;
    }

    private String normalizeAction(String actionType) {
        return (actionType == null || actionType.isBlank()) ? "save" : actionType.trim().toLowerCase(Locale.ENGLISH);
    }

    private String resolveStatus(String action) {
        return switch (action) {
            case "hold" -> "Hold";
            case "token", "token-print" -> "Token Issued";
            case "save-print" -> "Printed";
            default -> "Completed";
        };
    }

    private BillOrderResponse toResponse(BillOrder order) {
        List<BillOrderItemDto> itemDtos = order.getItems().stream()
            .map(i -> new BillOrderItemDto(
                i.getProductCode(),
                i.getName(),
                i.getUnit(),
                i.getPrice(),
                i.getGstRate(),
                i.getQty()
            ))
            .toList();

        return new BillOrderResponse(
            order.getBillNo(),
            order.getTokenNo(),
            order.getCreatedAt() != null ? DISPLAY_DATE.format(order.getCreatedAt()) : "",
            order.getCounterName(),
            order.getMode(),
            order.getCustomerName(),
            order.getCustomerPhone(),
            order.getPaymentMethod(),
            order.isPaid(),
            order.getStatus(),
            order.getSubtotal(),
            order.getDiscount(),
            order.getGstTotal(),
            order.getTotal(),
            order.getNote(),
            order.getSplitCash(),
            order.getSplitUpi(),
            order.getSplitCard(),
            itemDtos
        );
    }
}
