package com.freshmart.pos.service;

import com.freshmart.pos.dto.AdminIntegrationDtos.PolicyDecisionDto;
import com.freshmart.pos.dto.AdminIntegrationDtos.ReprintBillRequest;
import com.freshmart.pos.dto.AdminIntegrationDtos.ReprintBillResponse;
import com.freshmart.pos.dto.AdminIntegrationDtos.VoidBillRequest;
import com.freshmart.pos.dto.BillOrderItemDto;
import com.freshmart.pos.dto.BillOrderResponse;
import com.freshmart.pos.dto.CreateOrderRequest;
import com.freshmart.pos.dto.OrderLineRequest;
import com.freshmart.pos.dto.SettleOrderRequest;
import com.freshmart.pos.dto.UpdateOrderDetailsRequest;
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
import java.time.Duration;
import java.time.LocalDateTime;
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
    private final AdminPolicyBridgeService adminPolicyBridge;

    public BillOrderService(
        BillOrderRepository orderRepository,
        ProductRepository productRepository,
        BillingCounterRepository counterRepository,
        CustomerRepository customerRepository,
        AdminPolicyBridgeService adminPolicyBridge
    ) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.counterRepository = counterRepository;
        this.customerRepository = customerRepository;
        this.adminPolicyBridge = adminPolicyBridge;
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
        enforceCreateOrUpdatePolicy(null, req);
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
            || "Dispatched".equalsIgnoreCase(existing.getStatus())
            || "Voided".equalsIgnoreCase(existing.getStatus())) {
            throw new BusinessRuleException("Paid, completed, or voided bill " + existing.getBillNo() + " cannot be modified.");
        }

        enforceCreateOrUpdatePolicy(existing, req);

        boolean wasStockDeducted = !"Hold".equalsIgnoreCase(existing.getStatus());
        if (wasStockDeducted) {
            restoreOrderStock(existing);
        }
        existing.clearItems();
        orderRepository.saveAndFlush(existing);

        return persistOrderState(existing, req, true);
    }

    /**
     * Updates line items, customer, channel, discount, and notes for an existing order
     * (including Today's completed/paid sales) without hijacking unrelated billing counters.
     */
    @Transactional
    public BillOrderResponse updateOrderDetails(String billNo, UpdateOrderDetailsRequest req) {
        BillOrder existing = orderRepository.findByBillNoIgnoreCase(billNo.trim())
            .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billNo));

        if ("Hold".equalsIgnoreCase(existing.getStatus())) {
            throw new BusinessRuleException("Resume held bill " + existing.getBillNo() + " before editing.");
        }
        if ("Voided".equalsIgnoreCase(existing.getStatus())) {
            throw new BusinessRuleException("Voided bill " + existing.getBillNo() + " cannot be edited.");
        }

        String billState = resolveBillState(existing);
        String action = "Token Issued".equalsIgnoreCase(existing.getStatus())
            ? "edit_token_after_print"
            : "edit_after_print";
        Long counterId = existing.getCounter() != null ? existing.getCounter().getId() : null;
        adminPolicyBridge.enforceFromContextIfActive(
            null,
            counterId,
            billState,
            action,
            null,
            minutesSince(existing.getCreatedAt()),
            null,
            null,
            null,
            req.note(),
            true
        );

        restoreOrderStock(existing);
        existing.clearItems();
        orderRepository.saveAndFlush(existing);

        Customer customer = resolveCustomer(req.customerId(), existing.getCustomer());
        String mode = (req.mode() != null && !req.mode().isBlank()) ? req.mode().trim() : existing.getMode();

        existing.setMode(mode);
        existing.setCustomer(customer);
        existing.setCustomerName(customer != null ? customer.getName() : "Walk-in Customer");
        existing.setCustomerPhone(customer != null && customer.getPhone() != null ? customer.getPhone() : "");
        existing.setNote(req.note());

        OrderTotalsSummary totals = applyOrderLineItems(
            existing,
            req.items(),
            true,
            mode,
            req.discountType(),
            req.discountValue()
        );

        existing.setSubtotal(totals.subtotal());
        existing.setDiscount(totals.discount());
        existing.setGstTotal(totals.gstTotal());
        existing.setTotal(totals.grandTotal());

        BigDecimal grandTotal = totals.grandTotal();
        if (existing.isPaid()) {
            existing.setPaidAmount(grandTotal);
            existing.setDueAmount(BigDecimal.ZERO);
            if (existing.getSplitCash() != null || existing.getSplitCard() != null || existing.getSplitUpi() != null) {
                BigDecimal cardPart = existing.getSplitCard() != null ? existing.getSplitCard() : BigDecimal.ZERO;
                BigDecimal upiPart = existing.getSplitUpi() != null ? existing.getSplitUpi() : BigDecimal.ZERO;
                if (cardPart.add(upiPart).compareTo(grandTotal) <= 0) {
                    existing.setSplitCash(grandTotal.subtract(cardPart).subtract(upiPart).setScale(2, RoundingMode.HALF_UP));
                } else {
                    existing.setSplitCash(grandTotal);
                    existing.setSplitCard(BigDecimal.ZERO);
                    existing.setSplitUpi(BigDecimal.ZERO);
                }
            }
        } else {
            BigDecimal oldPaid = existing.getPaidAmount() != null ? existing.getPaidAmount() : BigDecimal.ZERO;
            BigDecimal clampedPaid = oldPaid.min(grandTotal).setScale(2, RoundingMode.HALF_UP);
            BigDecimal remainingDue = grandTotal.subtract(clampedPaid).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
            existing.setPaidAmount(clampedPaid);
            existing.setDueAmount(remainingDue);
            if (remainingDue.compareTo(BigDecimal.ZERO) == 0 && grandTotal.compareTo(BigDecimal.ZERO) > 0) {
                existing.setPaid(true);
                existing.setStatus("Completed");
            }
        }

        BillOrder saved = orderRepository.save(existing);

        BillingCounter linkedCounter = existing.getCounter();
        if (linkedCounter == null && existing.getCounterName() != null) {
            linkedCounter = counterRepository.findByNameIgnoreCase(existing.getCounterName()).orElse(null);
        }
        if (linkedCounter != null && saved.getBillNo().equalsIgnoreCase(linkedCounter.getActiveBillNo())) {
            linkedCounter.setAmount(grandTotal);
            linkedCounter.setItemsCount(req.items().size());
            linkedCounter.setMode(mode);
            counterRepository.save(linkedCounter);
        }

        return toResponse(saved);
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

        Long counterId = order.getCounter() != null ? order.getCounter().getId() : null;
        adminPolicyBridge.enforceFromContextIfActive(
            null, counterId, resolveBillState(order), "mark_paid_quick",
            null, minutesSince(order.getCreatedAt()), null, order.getPaymentMethod(), null, null, true
        );

        order.setPaid(true);
        order.setPaidAmount(order.getTotal());
        order.setDueAmount(BigDecimal.ZERO);
        if (!"Dispatched".equalsIgnoreCase(order.getStatus())) {
            order.setStatus("Completed");
        }
        BillOrder saved = orderRepository.save(order);

        releaseCounterIfLinked(saved);
        return toResponse(saved);
    }

    @Transactional
    public BillOrderResponse settleOrder(String billNo, SettleOrderRequest req) {
        BillOrder order = orderRepository.findByBillNoIgnoreCase(billNo.trim())
            .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billNo));

        if ("Hold".equalsIgnoreCase(order.getStatus())) {
            throw new BusinessRuleException("Resume a held bill before settling payment.");
        }

        Long counterId = order.getCounter() != null ? order.getCounter().getId() : null;
        adminPolicyBridge.enforceFromContextIfActive(
            null,
            counterId,
            resolveBillState(order),
            "change_payment_after_print",
            null,
            minutesSince(order.getCreatedAt()),
            null,
            req.paymentMethod(),
            null,
            req.paymentReference(),
            true
        );

        String method = req.paymentMethod().trim();
        boolean isPartOrSplit = "Part Payment".equalsIgnoreCase(method) || "Split".equalsIgnoreCase(method);

        BigDecimal cash = req.splitCash() != null ? req.splitCash() : BigDecimal.ZERO;
        BigDecimal card = req.splitCard() != null ? req.splitCard() : BigDecimal.ZERO;
        BigDecimal upi = req.splitUpi() != null ? req.splitUpi() : BigDecimal.ZERO;

        BigDecimal paidNow;
        if (isPartOrSplit) {
            BigDecimal splitSum = cash.add(card).add(upi);
            paidNow = splitSum.compareTo(BigDecimal.ZERO) > 0
                ? splitSum
                : (req.paidAmount() != null ? req.paidAmount() : BigDecimal.ZERO);
        } else {
            paidNow = (req.paidAmount() != null && req.paidAmount().compareTo(BigDecimal.ZERO) > 0)
                ? req.paidAmount()
                : order.getTotal();
        }

        if (paidNow.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Settlement payment amount must be greater than zero.");
        }

        BigDecimal alreadyPaid = order.isPaid()
            ? BigDecimal.ZERO
            : (order.getPaidAmount() != null ? order.getPaidAmount() : BigDecimal.ZERO);
        BigDecimal cumulativePaid = alreadyPaid.add(paidNow).min(order.getTotal());
        BigDecimal remainingDue = order.getTotal().subtract(cumulativePaid).max(BigDecimal.ZERO);
        boolean fullyPaid = remainingDue.compareTo(BigDecimal.ZERO) == 0;

        order.setPaymentMethod(fullyPaid ? method : "Part Payment");
        order.setSplitCash(isPartOrSplit ? cash : null);
        order.setSplitCard(isPartOrSplit ? card : null);
        order.setSplitUpi(isPartOrSplit ? upi : null);
        order.setPaidAmount(cumulativePaid.setScale(2, RoundingMode.HALF_UP));
        order.setDueAmount(remainingDue.setScale(2, RoundingMode.HALF_UP));
        order.setPaymentReference(
            req.paymentReference() != null && !req.paymentReference().isBlank()
                ? req.paymentReference().trim()
                : (!isPartOrSplit && "Cash".equalsIgnoreCase(method) ? null : order.getPaymentReference())
        );
        order.setPaid(fullyPaid);
        order.setStatus(fullyPaid ? "Completed" : "Partial Paid");

        if (remainingDue.compareTo(BigDecimal.ZERO) > 0
            && order.getCustomer() != null
            && !"C01".equals(order.getCustomer().getId())) {
            Customer customer = order.getCustomer();
            customer.setDueAmount(customer.getDueAmount().add(remainingDue));
            customerRepository.save(customer);
        }

        BillOrder saved = orderRepository.save(order);
        releaseCounterIfLinked(saved);
        return toResponse(saved);
    }

    @Transactional
    public ReprintBillResponse reprintOrder(String billNo, ReprintBillRequest req) {
        BillOrder order = orderRepository.findByBillNoIgnoreCase(billNo.trim())
            .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billNo));

        if ("Hold".equalsIgnoreCase(order.getStatus())) {
            throw new BusinessRuleException("Held bills have not been printed yet.");
        }

        int nextAttempt = order.getReprintCount() + 1;
        Long counterId = (req != null && req.counterId() != null)
            ? req.counterId()
            : (order.getCounter() != null ? order.getCounter().getId() : null);

        PolicyDecisionDto decision = adminPolicyBridge.enforceFromContextIfActive(
            req != null ? req.username() : null,
            counterId,
            resolveBillState(order),
            "reprint_bill",
            nextAttempt,
            minutesSince(order.getCreatedAt()),
            null,
            null,
            req != null ? req.overrideSecret() : null,
            null,
            true
        );

        order.setReprintCount(nextAttempt);
        BillOrder saved = orderRepository.save(order);
        return new ReprintBillResponse(
            toResponse(saved),
            nextAttempt,
            decision.duplicateWatermarkRequired(),
            decision.approvedBy(),
            decision.headline()
        );
    }

    @Transactional
    public BillOrderResponse voidOrder(String billNo, VoidBillRequest req) {
        BillOrder order = orderRepository.findByBillNoIgnoreCase(billNo.trim())
            .orElseThrow(() -> new ResourceNotFoundException("Bill not found: " + billNo));

        if ("Voided".equalsIgnoreCase(order.getStatus())) {
            throw new BusinessRuleException("Bill " + order.getBillNo() + " is already voided.");
        }

        String action = "Token Issued".equalsIgnoreCase(order.getStatus())
            ? "void_token"
            : ("Hold".equalsIgnoreCase(order.getStatus()) ? "hold_bill" : "void_printed_bill");
        Long counterId = (req != null && req.counterId() != null)
            ? req.counterId()
            : (order.getCounter() != null ? order.getCounter().getId() : null);

        adminPolicyBridge.enforceFromContextIfActive(
            req != null ? req.username() : null,
            counterId,
            resolveBillState(order),
            action,
            null,
            minutesSince(order.getCreatedAt()),
            null,
            null,
            req != null ? req.overrideSecret() : null,
            req != null ? req.reason() : null,
            true
        );

        if (!"Hold".equalsIgnoreCase(order.getStatus())) {
            restoreOrderStock(order);
        }
        order.setStatus("Voided");
        order.setPaid(false);
        if (req != null && req.reason() != null && !req.reason().isBlank()) {
            order.setNote("VOIDED: " + req.reason().trim());
        }
        BillOrder saved = orderRepository.save(order);
        releaseCounterIfLinked(saved);
        return toResponse(saved);
    }

    private void enforceCreateOrUpdatePolicy(BillOrder existing, CreateOrderRequest req) {
        String actionType = normalizeAction(req.actionType());
        Double discPct = computeEffectiveDiscountPercent(req);

        if (existing == null) {
            String action = "hold".equals(actionType)
                ? "hold_bill"
                : (("token".equals(actionType) || "token-print".equals(actionType))
                    ? "issue_token"
                    : "create_bill");
            adminPolicyBridge.enforceFromContextIfActive(
                null,
                req.counterId(),
                "draft_cart",
                action,
                null,
                0,
                discPct,
                req.paymentMethod(),
                null,
                req.note(),
                false
            );
            return;
        }

        String existingAction = switch (existing.getStatus()) {
            case "Hold" -> "edit_before_print";
            case "Token Issued" -> "edit_token_before_prepare";
            default -> "edit_after_print";
        };
        adminPolicyBridge.enforceFromContextIfActive(
            null,
            req.counterId(),
            resolveBillState(existing),
            existingAction,
            null,
            minutesSince(existing.getCreatedAt()),
            discPct,
            req.paymentMethod(),
            null,
            req.note(),
            true
        );
    }

    private Double computeEffectiveDiscountPercent(CreateOrderRequest req) {
        if (req.discountValue() == null || req.discountValue().compareTo(BigDecimal.ZERO) <= 0) {
            return 0.0;
        }
        if ("flat".equalsIgnoreCase(req.discountType())) {
            BigDecimal estSub = BigDecimal.ZERO;
            for (OrderLineRequest l : req.items()) {
                Product p = productRepository.findById(l.productId()).orElse(null);
                if (p != null) {
                    estSub = estSub.add(p.getPrice().multiply(l.qty()));
                }
            }
            if (estSub.compareTo(BigDecimal.ZERO) <= 0) return 0.0;
            return req.discountValue().multiply(HUNDRED).divide(estSub, 2, RoundingMode.HALF_UP).doubleValue();
        }
        return req.discountValue().doubleValue();
    }

    private String resolveBillState(BillOrder order) {
        if ("Hold".equalsIgnoreCase(order.getStatus())) return "held_bill";
        if ("Token Issued".equalsIgnoreCase(order.getStatus())) return "token_issued";
        if (order.isPaid() || "Completed".equalsIgnoreCase(order.getStatus())
            || "Dispatched".equalsIgnoreCase(order.getStatus())) {
            return "completed_paid";
        }
        return "printed_unpaid";
    }

    private int minutesSince(LocalDateTime createdAt) {
        if (createdAt == null) return 0;
        return (int) Math.max(0, Duration.between(createdAt, LocalDateTime.now()).toMinutes());
    }

    private void releaseCounterIfLinked(BillOrder order) {
        BillingCounter counter = order.getCounter();
        if (counter == null && order.getCounterName() != null) {
            counter = counterRepository.findByNameIgnoreCase(order.getCounterName()).orElse(null);
        }
        if (counter != null && order.getBillNo().equalsIgnoreCase(counter.getActiveBillNo())) {
            counter.setStatus("blank");
            counter.setAmount(BigDecimal.ZERO);
            counter.setItemsCount(0);
            counter.setActiveBillNo(null);
            counterRepository.save(counter);
        }
    }

    private BillOrderResponse persistOrderState(BillOrder order, CreateOrderRequest req, boolean isUpdate) {
        String action = normalizeAction(req.actionType());
        boolean isHold = "hold".equals(action);
        boolean isTokenOnly = "token".equals(action) || "token-print".equals(action);
        boolean markPaid = !isHold && (req.paid() || "save-ebill".equals(action));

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

        OrderTotalsSummary totals = applyOrderLineItems(
            order,
            req.items(),
            !isHold,
            mode,
            req.discountType(),
            req.discountValue()
        );
        BigDecimal subtotal = totals.subtotal();
        BigDecimal discountAmount = totals.discount();
        BigDecimal gstTotal = totals.gstTotal();
        BigDecimal grandTotal = totals.grandTotal();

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
        order.setStatus(resolveStatus(action, order.isPaid()));
        order.setSubtotal(subtotal);
        order.setDiscount(discountAmount);
        order.setGstTotal(gstTotal);
        order.setTotal(grandTotal);
        order.setPaidAmount(order.isPaid() ? grandTotal : BigDecimal.ZERO);
        order.setDueAmount(order.isPaid() ? BigDecimal.ZERO : grandTotal);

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

    private String resolveStatus(String action, boolean paid) {
        return switch (action) {
            case "hold" -> "Hold";
            case "token", "token-print" -> "Token Issued";
            case "save-print" -> paid ? "Completed" : "Printed";
            default -> "Completed";
        };
    }

    private OrderTotalsSummary applyOrderLineItems(
        BillOrder order,
        List<OrderLineRequest> reqItems,
        boolean deductStock,
        String mode,
        String discountType,
        BigDecimal discountValue
    ) {
        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal gstTotal = BigDecimal.ZERO;

        for (OrderLineRequest lineReq : reqItems) {
            Product product = productRepository.findById(lineReq.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + lineReq.productId()));

            if (!product.isAvailable()) {
                throw new BusinessRuleException(product.getName() + " is currently marked OFF.");
            }
            if (deductStock && product.getStock().compareTo(lineReq.qty()) < 0) {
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

            if (deductStock) {
                product.setStock(product.getStock().subtract(lineReq.qty()).max(BigDecimal.ZERO));
                productRepository.save(product);
            }
        }

        BigDecimal discountAmount = computeDiscount(subtotal, discountType, discountValue);
        BigDecimal deliveryFee = ("Delivery".equalsIgnoreCase(mode)
            && subtotal.compareTo(BigDecimal.ZERO) > 0
            && subtotal.compareTo(DELIVERY_THRESHOLD) < 0) ? DELIVERY_FEE : BigDecimal.ZERO;

        BigDecimal rawTotal = subtotal.subtract(discountAmount).add(gstTotal).add(deliveryFee).max(BigDecimal.ZERO);
        BigDecimal grandTotal = rawTotal.setScale(0, RoundingMode.HALF_UP).setScale(2, RoundingMode.HALF_UP);

        return new OrderTotalsSummary(
            subtotal.setScale(2, RoundingMode.HALF_UP),
            discountAmount.setScale(2, RoundingMode.HALF_UP),
            gstTotal.setScale(2, RoundingMode.HALF_UP),
            grandTotal
        );
    }

    private record OrderTotalsSummary(
        BigDecimal subtotal,
        BigDecimal discount,
        BigDecimal gstTotal,
        BigDecimal grandTotal
    ) {
    }

    private BillOrderResponse toResponse(BillOrder order) {
        return toResponseDto(order);
    }

    /**
     * Converts a BillOrder entity into its frontend-aligned DTO representation.
     */
    public static BillOrderResponse toResponseDto(BillOrder order) {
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

        BigDecimal paidAmt = order.getPaidAmount() != null
            ? order.getPaidAmount()
            : (order.isPaid() ? order.getTotal() : BigDecimal.ZERO);
        BigDecimal dueAmt = order.getDueAmount() != null
            ? order.getDueAmount()
            : order.getTotal().subtract(paidAmt).max(BigDecimal.ZERO);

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
            paidAmt,
            dueAmt,
            order.getPaymentReference(),
            itemDtos
        );
    }
}
