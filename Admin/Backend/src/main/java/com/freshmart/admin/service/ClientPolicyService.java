package com.freshmart.admin.service;

import com.freshmart.admin.dto.ClientAuthDtos.ClientLoginRequest;
import com.freshmart.admin.dto.ClientAuthDtos.ClientLoginResponse;
import com.freshmart.admin.dto.ClientAuthDtos.ClientLogoutRequest;
import com.freshmart.admin.dto.ClientAuthDtos.PolicyAuthorizeRequest;
import com.freshmart.admin.dto.ClientAuthDtos.PolicyAuthorizeResponse;
import com.freshmart.admin.dto.UserDto;
import com.freshmart.admin.entity.AdminUser;
import com.freshmart.admin.entity.CounterPolicyEntity;
import com.freshmart.admin.entity.UserLoginConfigEntity;
import com.freshmart.admin.entity.UserPermissionEntity;
import com.freshmart.admin.exception.BusinessRuleException;
import com.freshmart.admin.exception.ResourceNotFoundException;
import com.freshmart.admin.repository.AdminUserRepository;
import com.freshmart.admin.repository.CounterPolicyRepository;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ClientPolicyService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final DateTimeFormatter DISPLAY_TS =
        DateTimeFormatter.ofPattern("yyyy-MM-dd hh:mm a", Locale.ENGLISH);

    private final AdminUserRepository userRepository;
    private final CounterPolicyRepository counterRepository;
    private final AuditService auditService;
    private final AdminMapper mapper;

    public ClientPolicyService(
        AdminUserRepository userRepository,
        CounterPolicyRepository counterRepository,
        AuditService auditService,
        AdminMapper mapper
    ) {
        this.userRepository = userRepository;
        this.counterRepository = counterRepository;
        this.auditService = auditService;
        this.mapper = mapper;
    }

    public UserDto getUserByUsername(String username) {
        AdminUser user = userRepository.findByUsernameIgnoreCase(username.trim())
            .orElseThrow(() -> new ResourceNotFoundException("Client user not found: " + username));
        return mapper.toUserDto(user);
    }

    @Transactional
    public ClientLoginResponse loginClient(ClientLoginRequest req) {
        AdminUser user = userRepository.findByUsernameIgnoreCase(req.username().trim())
            .orElseThrow(() -> new BusinessRuleException("Invalid username or credentials."));

        if (!"active".equalsIgnoreCase(user.getStatus())) {
            throw new BusinessRuleException(
                "Account " + user.getUsername() + " is " + user.getStatus() + ". Contact Store Admin."
            );
        }

        UserPermissionEntity perms = user.getPermissions();
        if (perms == null || !perms.getClientAndStoreOps().isCanLoginToClient()) {
            throw new BusinessRuleException(
                "Client POS login is disabled for " + user.getFullName() + "."
            );
        }

        UserLoginConfigEntity lc = user.getLoginConfig();
        boolean verified = verifyUserCredential(lc, req.password(), req.quickPin());
        if (!verified) {
            int nextAttempts = lc.getFailedAttempts() + 1;
            lc.setFailedAttempts(nextAttempts);
            if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
                user.setStatus("locked");
                perms.getClientAndStoreOps().setCanLoginToClient(false);
                userRepository.save(user);
                auditService.record(
                    "Client POS Auth",
                    user.getFullName() + " (" + user.getUsername() + ")",
                    user.getId(),
                    "user_auth",
                    "Account Auto-Locked",
                    "Exceeded max failed login attempts (" + nextAttempts + "/" + MAX_FAILED_ATTEMPTS + ")."
                );
                throw new BusinessRuleException(
                    "Account locked after " + MAX_FAILED_ATTEMPTS + " failed login attempts."
                );
            }
            userRepository.save(user);
            throw new BusinessRuleException(
                "Invalid password or Quick PIN. Attempt " + nextAttempts + " of " + MAX_FAILED_ATTEMPTS + "."
            );
        }

        CounterPolicyEntity counter = null;
        if (req.counterId() != null) {
            counter = counterRepository.findById(req.counterId())
                .orElseThrow(() -> new ResourceNotFoundException("Counter not found: " + req.counterId()));

            if (!isCounterAllowed(user, counter.getId()) && counter.isRestrictToAssignedUsers()) {
                throw new BusinessRuleException(
                    user.getFullName() + " is not authorized to log into " + counter.getName() + "."
                );
            }

            if (!perms.getClientAndStoreOps().isAllowConcurrentSessions()) {
                List<CounterPolicyEntity> activeElsewhere = counterRepository.findByActiveUserId(user.getId())
                    .stream()
                    .filter(c -> !c.getId().equals(req.counterId()))
                    .toList();
                if (!activeElsewhere.isEmpty()) {
                    throw new BusinessRuleException(
                        user.getFullName() + " is already logged in on "
                            + activeElsewhere.getFirst().getName()
                            + " (concurrent sessions disabled)."
                    );
                }
            }

            counter.setActiveUserId(user.getId());
            counter.setSessionStartedAt(DISPLAY_TS.format(LocalDateTime.now()));
            counterRepository.save(counter);
            user.setLastLoginCounterId(counter.getId());
        }

        lc.setFailedAttempts(0);
        user.setLastLoginAt(DISPLAY_TS.format(LocalDateTime.now()));
        AdminUser saved = userRepository.save(user);

        auditService.record(
            counter != null ? "Client POS (" + counter.getName() + ")" : "Client POS",
            saved.getFullName() + " (" + saved.getUsername() + ")",
            saved.getId(),
            "counter_session",
            "Client Login Verified",
            "Signed in with " + lc.getAuthMethod() + (counter != null ? " on " + counter.getName() : "")
        );

        return new ClientLoginResponse(
            true,
            lc.isForcePasswordReset()
                ? "Login succeeded. Password reset required on next prompt."
                : "Signed in to FreshMart POS.",
            mapper.toUserDto(saved),
            counter != null ? mapper.toCounterDto(counter) : null
        );
    }

    @Transactional
    public void logoutClient(ClientLogoutRequest req) {
        if (req.counterId() != null) {
            counterRepository.findById(req.counterId()).ifPresent(c -> {
                c.setActiveUserId(null);
                c.setSessionStartedAt(null);
                counterRepository.save(c);
            });
        }
        if (req.username() != null && !req.username().isBlank()) {
            userRepository.findByUsernameIgnoreCase(req.username().trim()).ifPresent(u -> {
                for (CounterPolicyEntity cp : counterRepository.findByActiveUserId(u.getId())) {
                    if (req.counterId() == null || cp.getId().equals(req.counterId())) {
                        cp.setActiveUserId(null);
                        cp.setSessionStartedAt(null);
                        counterRepository.save(cp);
                    }
                }
                auditService.record(
                    "Client POS",
                    u.getFullName() + " (" + u.getUsername() + ")",
                    u.getId(),
                    "counter_session",
                    "Client Logout",
                    "Operator signed out of Client POS."
                );
            });
        }
    }

    @Transactional
    public PolicyAuthorizeResponse authorizeAction(PolicyAuthorizeRequest req) {
        AdminUser user = resolveOperator(req.username(), req.counterId());
        CounterPolicyEntity counter = req.counterId() != null
            ? counterRepository.findById(req.counterId()).orElse(null)
            : null;

        if (user == null) {
            return new PolicyAuthorizeResponse(
                false, "DENIED", "none", "Unknown Client Operator",
                "No matching POS operator found for username '" + req.username() + "'.",
                null, false, false, List.of("user_not_found")
            );
        }

        PolicyAuthorizeResponse eval = evaluateRules(user, counter, req);

        if ("AUTH_REQUIRED".equals(eval.decision()) && req.overrideSecret() != null && !req.overrideSecret().isBlank()) {
            String approvedBy = verifyGateSecret(user, eval.authGate(), req.overrideSecret().trim());
            if (approvedBy != null) {
                eval = new PolicyAuthorizeResponse(
                    true,
                    "ALLOWED",
                    eval.authGate(),
                    eval.headline() + " — Authorized",
                    "Verified by " + approvedBy + ".",
                    approvedBy,
                    eval.duplicateWatermarkRequired(),
                    eval.auditReasonRequired(),
                    eval.matchedRules()
                );
            } else {
                eval = new PolicyAuthorizeResponse(
                    false,
                    "AUTH_REQUIRED",
                    eval.authGate(),
                    "Authorization Failed",
                    "Entered password/PIN does not satisfy " + formatGate(eval.authGate()) + ".",
                    null,
                    eval.duplicateWatermarkRequired(),
                    eval.auditReasonRequired(),
                    eval.matchedRules()
                );
            }
        }

        if (eval.allowed() && eval.auditReasonRequired()
            && (req.auditReason() == null || req.auditReason().isBlank())) {
            eval = new PolicyAuthorizeResponse(
                false,
                "DENIED",
                eval.authGate(),
                "Audit Reason Required",
                "Admin policy requires an audit reason note before saving this post-print change.",
                eval.approvedBy(),
                eval.duplicateWatermarkRequired(),
                true,
                eval.matchedRules()
            );
        }

        if (req.recordAudit()) {
            auditService.record(
                counter != null ? "Client POS (" + counter.getName() + ")" : "Policy Engine",
                user.getFullName() + " (" + user.getUsername() + ")",
                user.getId(),
                "policy_test",
                "Action: " + req.action(),
                "Decision=" + eval.decision() + " | " + eval.headline()
                    + (eval.approvedBy() != null ? " | ApprovedBy=" + eval.approvedBy() : "")
                    + (req.auditReason() != null && !req.auditReason().isBlank() ? " | Reason=" + req.auditReason() : "")
            );
        }

        return eval;
    }

    private PolicyAuthorizeResponse evaluateRules(
        AdminUser user,
        CounterPolicyEntity counter,
        PolicyAuthorizeRequest req
    ) {
        UserPermissionEntity p = user.getPermissions();
        if (!"active".equalsIgnoreCase(user.getStatus())) {
            return denied("Account " + user.getStatus().toUpperCase(Locale.ENGLISH),
                user.getFullName() + "'s account is " + user.getStatus() + ".",
                List.of("status = " + user.getStatus()));
        }
        if (p == null || !p.getClientAndStoreOps().isCanLoginToClient()) {
            return denied("Client POS Login Disabled",
                "canLoginToClient is disabled for " + user.getFullName() + ".",
                List.of("canLoginToClient = false"));
        }
        if (counter != null && !isCounterAllowed(user, counter.getId()) && counter.isRestrictToAssignedUsers()) {
            return denied("Not Authorized for " + counter.getName(),
                user.getFullName() + " is not assigned to " + counter.getName() + ".",
                List.of("allowedCounterIds missing #" + counter.getId()));
        }

        String action = req.action().trim().toLowerCase(Locale.ENGLISH);
        String billState = req.billState() != null ? req.billState().trim().toLowerCase(Locale.ENGLISH) : "printed_unpaid";
        int reprintAttempt = req.reprintAttemptCount() != null ? Math.max(1, req.reprintAttemptCount()) : 1;
        int minsSincePrint = req.minutesSincePrint() != null ? Math.max(0, req.minutesSincePrint()) : 0;

        return switch (action) {
            case "client_login" -> {
                if (user.getLoginConfig().isForcePasswordReset()) {
                    yield authRequired("user_password", "Login Permitted — Password Reset Required",
                        "Operator must update password on login.", false, false,
                        List.of("forcePasswordReset = true"));
                }
                yield allowed("Client Login Allowed", "Operator may sign into Client POS.",
                    List.of("canLoginToClient = true"));
            }

            case "create_bill" -> {
                if (!p.getBilling().isCreateBill()) {
                    yield denied("Create Bill Disabled",
                        user.getFullName() + " is not permitted to create/save bills.",
                        List.of("billing.createBill = false"));
                }
                yield evaluateDiscountAndPaymentSubchecks(user, req);
            }

            case "hold_bill" -> p.getBilling().isHoldAndRecallBill()
                ? allowed("Hold / Recall Bill Allowed", "Operator can park and resume Hold bills.",
                    List.of("billing.holdAndRecallBill = true"))
                : denied("Hold / Recall Blocked",
                    user.getFullName() + " cannot place bills on Hold or resume held bills.",
                    List.of("billing.holdAndRecallBill = false"));

            case "apply_discount", "apply_discount_15" -> {
                double pct = req.discountPercent() != null
                    ? req.discountPercent()
                    : ("apply_discount_15".equals(action) ? 15.0 : 0.0);
                yield evaluateDiscountRule(user, pct);
            }

            case "edit_before_print" -> {
                if ("printed_unpaid".equals(billState) || "completed_paid".equals(billState)) {
                    yield denied("Bill Already Printed — Use Post-Print Edit Rules",
                        "Pre-print edit permissions apply only before invoice printing.",
                        List.of("billState = " + billState));
                }
                boolean ok = "held_bill".equals(billState)
                    ? p.getBillEditBeforePrint().isModifyHeldBill() && p.getBillEditBeforePrint().isAddOrRemoveItems()
                    : p.getBillEditBeforePrint().isAddOrRemoveItems() && p.getBillEditBeforePrint().isEditItemQuantity();
                yield ok
                    ? allowed("Pre-Print Bill Edit Allowed",
                        user.getFullName() + " can modify draft/held bill items before printing.",
                        List.of("addOrRemoveItems = true", "editItemQuantity = true"))
                    : denied("Pre-Print Edit Restricted",
                        user.getFullName() + " lacks permission to edit items before bill print.",
                        List.of("billEditBeforePrint restricted"));
            }

            case "edit_after_print" -> {
                if ("draft_cart".equals(billState) || "held_bill".equals(billState)) {
                    yield allowed("Bill Not Printed Yet", "Pre-print cart is still editable.",
                        List.of("billState = " + billState));
                }
                var post = p.getBillEditAfterPrint();
                if (!post.isEditItemsAfterPrint()) {
                    yield denied("Editing After Printed Bill Blocked",
                        user.getFullName() + " is blocked from modifying printed bills.",
                        List.of("billEditAfterPrint.editItemsAfterPrint = false"));
                }
                if ("completed_paid".equals(billState) && !post.isEditCompletedPaidBill()) {
                    yield denied("Completed / Paid Bill Locked",
                        user.getFullName() + " cannot edit already Paid/Completed bills.",
                        List.of("billEditAfterPrint.editCompletedPaidBill = false"));
                }
                if (post.getEditWindowMinutes() > 0 && minsSincePrint > post.getEditWindowMinutes()) {
                    yield denied("Post-Print Edit Window Expired",
                        "Bill was printed " + minsSincePrint + "m ago (limit: " + post.getEditWindowMinutes() + "m).",
                        List.of("editWindowMinutes = " + post.getEditWindowMinutes()));
                }
                String gate = post.getAuthGate();
                if ("none".equals(gate)) {
                    yield new PolicyAuthorizeResponse(true, "ALLOWED", "none",
                        "Post-Print Edit Allowed Directly",
                        "Direct post-print edit access granted.", null, false,
                        post.isRequireAuditReason(),
                        List.of("editItemsAfterPrint = true", "authGate = none"));
                }
                yield authRequired(gate, "Post-Print Edit Requires " + formatGate(gate),
                    "Requires " + formatGate(gate) + " before saving changes to a printed bill.",
                    false, post.isRequireAuditReason(),
                    List.of("editItemsAfterPrint = true", "authGate = " + gate));
            }

            case "void_printed_bill" -> {
                var post = p.getBillEditAfterPrint();
                if (!post.isVoidPrintedBill()) {
                    yield denied("Void Printed Bill Denied",
                        user.getFullName() + " cannot void printed bills.",
                        List.of("voidPrintedBill = false"));
                }
                String gate = post.getAuthGate();
                yield "none".equals(gate)
                    ? allowed("Void Printed Bill Allowed", "Void permitted.", List.of("voidPrintedBill = true"))
                    : authRequired(gate, "Void Requires " + formatGate(gate),
                        "Voiding a printed bill requires " + formatGate(gate) + ".", false,
                        post.isRequireAuditReason(),
                        List.of("voidPrintedBill = true", "authGate = " + gate));
            }

            case "issue_token" -> p.getTokenControl().isIssueToken()
                ? allowed("Issue Token Allowed", "Operator may issue packing/pickup tokens.",
                    List.of("tokenControl.issueToken = true"))
                : denied("Issue Token Blocked",
                    user.getFullName() + " cannot issue tokens.",
                    List.of("tokenControl.issueToken = false"));

            case "edit_token_before_prepare", "edit_token_after_print" -> {
                var tok = p.getTokenControl();
                boolean can = "edit_token_before_prepare".equals(action)
                    ? tok.isEditTokenBeforePrepare()
                    : tok.isEditTokenAfterPrint();
                if (!can) {
                    yield denied(
                        "edit_token_before_prepare".equals(action)
                            ? "Token Edit Before Prepare Blocked"
                            : "Token Edit After Print Blocked",
                        user.getFullName() + " is not permitted to edit tokens at this stage.",
                        List.of(action + " = false"));
                }
                String gate = tok.getAuthGateForTokenEdit();
                yield "none".equals(gate)
                    ? allowed("Token Edit Allowed Directly", "Token modification permitted.",
                        List.of("authGateForTokenEdit = none"))
                    : authRequired(gate, "Token Edit Requires " + formatGate(gate),
                        "Requires " + formatGate(gate) + " before updating token.", false, false,
                        List.of("authGateForTokenEdit = " + gate));
            }

            case "reprint_bill" -> {
                var prt = p.getPrintAndReprint();
                if (!prt.isReprintBill()) {
                    yield denied("Bill Reprinting Blocked",
                        user.getFullName() + " cannot reprint Tax Invoices.",
                        List.of("printAndReprint.reprintBill = false"));
                }
                if (prt.getMaxReprintsPerBill() >= 0 && reprintAttempt > prt.getMaxReprintsPerBill()) {
                    yield denied("Reprint Limit Reached (" + prt.getMaxReprintsPerBill() + " Max)",
                        "Attempt #" + reprintAttempt + " exceeds max allowed reprints (" + prt.getMaxReprintsPerBill() + ").",
                        List.of("maxReprintsPerBill = " + prt.getMaxReprintsPerBill()));
                }
                boolean shouldPrompt = !"none".equals(prt.getReprintPasswordPolicy())
                    && ("always".equals(prt.getReprintPromptRule()) || reprintAttempt > 1);
                String gate = shouldPrompt ? prt.getReprintPasswordPolicy() : "none";
                if ("none".equals(gate)) {
                    yield new PolicyAuthorizeResponse(true, "ALLOWED", "none",
                        "Reprint #" + reprintAttempt + " Allowed Without Password",
                        "Reprint authorized.", null, prt.isForceDuplicateWatermark(), false,
                        List.of("reprintPasswordPolicy = " + prt.getReprintPasswordPolicy(),
                            "forceDuplicateWatermark = " + prt.isForceDuplicateWatermark()));
                }
                yield authRequired(gate, "Reprint #" + reprintAttempt + " Requires " + formatGate(gate),
                    "Password required before reprinting Tax Invoice copy #" + reprintAttempt + ".",
                    prt.isForceDuplicateWatermark(), false,
                    List.of("reprintPasswordPolicy = " + prt.getReprintPasswordPolicy(),
                        "reprintPromptRule = " + prt.getReprintPromptRule()));
            }

            case "change_payment_after_print" -> {
                var pay = p.getPaymentControl();
                if (!pay.isChangePaymentAfterPrint()) {
                    yield denied("Change Payment After Bill Print Blocked",
                        user.getFullName() + " cannot alter payment methods after bill print.",
                        List.of("paymentControl.changePaymentAfterPrint = false"));
                }
                if ("completed_paid".equals(billState) && !pay.isChangePaymentAfterPaid()) {
                    yield denied("Paid Bill Payment Mode Locked",
                        user.getFullName() + " cannot change payment mode on already Paid bills.",
                        List.of("paymentControl.changePaymentAfterPaid = false"));
                }
                if (pay.getChangePaymentWindowMinutes() > 0 && minsSincePrint > pay.getChangePaymentWindowMinutes()) {
                    yield denied("Payment Change Window Expired",
                        "Bill was printed " + minsSincePrint + "m ago (limit: " + pay.getChangePaymentWindowMinutes() + "m).",
                        List.of("changePaymentWindowMinutes = " + pay.getChangePaymentWindowMinutes()));
                }
                if (req.paymentMethod() != null && !isPaymentMethodAllowed(p, req.paymentMethod())) {
                    yield denied("Payment Method Not Permitted",
                        user.getFullName() + " is not authorized for payment method: " + req.paymentMethod(),
                        List.of("paymentMethod = " + req.paymentMethod()));
                }
                String gate = pay.getChangePaymentAuthGate();
                yield "none".equals(gate)
                    ? allowed("Post-Print Payment Change Allowed",
                        "Payment method update permitted.", List.of("changePaymentAfterPrint = true"))
                    : authRequired(gate, "Payment Change Requires " + formatGate(gate),
                        "Client POS requires " + formatGate(gate) + " to change payment options after print.",
                        false, false,
                        List.of("changePaymentAfterPrint = true", "changePaymentAuthGate = " + gate));
            }

            case "mark_paid_quick" -> p.getPaymentControl().isMarkBillPaidWithoutSettlement()
                ? allowed("Mark Paid Allowed", "Quick Mark Paid allowed.", List.of("markBillPaidWithoutSettlement = true"))
                : denied("Quick Mark Paid Disabled",
                    user.getFullName() + " must settle bills through the full settlement modal.",
                    List.of("markBillPaidWithoutSettlement = false"));

            case "process_refund" -> {
                var pay = p.getPaymentControl();
                if (!pay.isProcessRefund()) {
                    yield denied("Refund Processing Blocked",
                        user.getFullName() + " cannot process bill refunds.",
                        List.of("paymentControl.processRefund = false"));
                }
                String gate = pay.getRefundAuthGate();
                yield "none".equals(gate)
                    ? allowed("Refund Processing Allowed", "Direct refund permitted.", List.of("processRefund = true"))
                    : authRequired(gate, "Refund Requires " + formatGate(gate),
                        "Requires " + formatGate(gate) + " authorization.", false, false,
                        List.of("processRefund = true", "refundAuthGate = " + gate));
            }

            case "toggle_item_availability" -> p.getClientAndStoreOps().isToggleItemAvailability()
                ? allowed("Item On/Off Allowed", "Operator can toggle item availability.", List.of("toggleItemAvailability = true"))
                : denied("Item Toggle Restricted",
                    user.getFullName() + " cannot toggle item availability ON/OFF.",
                    List.of("toggleItemAvailability = false"));

            case "adjust_inventory_stock" -> p.getClientAndStoreOps().isAdjustInventoryStock()
                ? allowed("Stock Adjustment Allowed", "Operator can adjust inventory stock.", List.of("adjustInventoryStock = true"))
                : denied("Stock Adjustment Restricted",
                    user.getFullName() + " cannot adjust inventory stock or add products.",
                    List.of("adjustInventoryStock = false"));

            case "open_cash_flow" -> p.getClientAndStoreOps().isOpenCashDrawerAndCashFlow()
                ? allowed("Cash Drawer & Petty Cash Allowed", "Operator can record Cash Flow entries.", List.of("openCashDrawerAndCashFlow = true"))
                : denied("Cash Drawer & Petty Cash Blocked",
                    user.getFullName() + " cannot post Cash Flow / drawer entries.",
                    List.of("openCashDrawerAndCashFlow = false"));

            case "toggle_store_open_close" -> p.getClientAndStoreOps().isToggleStoreOpenClose()
                ? allowed("Store Settings Allowed", "Operator can change store settings.", List.of("toggleStoreOpenClose = true"))
                : denied("Store Settings Restricted",
                    user.getFullName() + " cannot open/close the store or modify POS settings.",
                    List.of("toggleStoreOpenClose = false"));

            default -> allowed("Action Allowed", "No blocking rule matched action: " + action, List.of());
        };
    }

    private PolicyAuthorizeResponse evaluateDiscountAndPaymentSubchecks(AdminUser user, PolicyAuthorizeRequest req) {
        if (req.discountPercent() != null && req.discountPercent() > 0) {
            PolicyAuthorizeResponse discEval = evaluateDiscountRule(user, req.discountPercent());
            if (!discEval.allowed()) {
                return discEval;
            }
        }
        if (req.paymentMethod() != null && !req.paymentMethod().isBlank()
            && !"Not Paid".equalsIgnoreCase(req.paymentMethod())
            && !isPaymentMethodAllowed(user.getPermissions(), req.paymentMethod())) {
            return denied("Payment Method Blocked",
                user.getFullName() + " cannot accept payment method: " + req.paymentMethod(),
                List.of("paymentMethod = " + req.paymentMethod()));
        }
        return allowed("Create Bill Allowed", "Checkout bill creation permitted.", List.of("billing.createBill = true"));
    }

    private PolicyAuthorizeResponse evaluateDiscountRule(AdminUser user, double pct) {
        var b = user.getPermissions().getBilling();
        if (!b.isApplyDiscount()) {
            return denied("Bill Discounts Disabled",
                user.getFullName() + " is not permitted to apply bill discounts.",
                List.of("billing.applyDiscount = false"));
        }
        if (pct <= b.getMaxDiscountPercent()) {
            return allowed(
                String.format(Locale.ENGLISH, "%.1f%% Discount Allowed (Limit %d%%)", pct, b.getMaxDiscountPercent()),
                "Discount is within operator's self-approved limit.",
                List.of("maxDiscountPercent = " + b.getMaxDiscountPercent() + "%"));
        }
        String gate = b.getOverLimitDiscountGate();
        if ("none".equals(gate)) {
            return denied(
                String.format(Locale.ENGLISH, "Discount Exceeds Cap (%d%%)", b.getMaxDiscountPercent()),
                "Requested discount exceeds max cap and no override gate is configured.",
                List.of("maxDiscountPercent = " + b.getMaxDiscountPercent() + "%"));
        }
        return authRequired(gate,
            String.format(Locale.ENGLISH, "Discount > %d%% Needs %s", b.getMaxDiscountPercent(), formatGate(gate)),
            "Requires " + formatGate(gate) + " to approve discount above " + b.getMaxDiscountPercent() + "%.",
            false, false,
            List.of("maxDiscountPercent = " + b.getMaxDiscountPercent() + "%", "overLimitDiscountGate = " + gate));
    }

    private boolean isPaymentMethodAllowed(UserPermissionEntity p, String method) {
        String m = method.trim().toLowerCase(Locale.ENGLISH);
        var pay = p.getPaymentControl();
        return switch (m) {
            case "cash" -> pay.isAcceptCash();
            case "credit card", "card" -> pay.isAcceptCard();
            case "upi" -> pay.isAcceptUpi();
            case "split", "part payment" -> pay.isAcceptSplitPartPayment();
            case "wallet" -> pay.isAcceptWallet();
            case "credit / udhaar", "udhaar" -> pay.isAcceptCreditUdhaar();
            case "sodexo" -> pay.isAcceptSodexo();
            default -> true;
        };
    }

    private AdminUser resolveOperator(String username, Long counterId) {
        if (username != null && !username.isBlank()) {
            return userRepository.findByUsernameIgnoreCase(username.trim()).orElse(null);
        }
        if (counterId != null) {
            CounterPolicyEntity counter = counterRepository.findById(counterId).orElse(null);
            if (counter != null && counter.getActiveUserId() != null) {
                return userRepository.findById(counter.getActiveUserId()).orElse(null);
            }
        }
        return null;
    }

    private boolean verifyUserCredential(UserLoginConfigEntity lc, String password, String quickPin) {
        String method = lc.getAuthMethod();
        if ("password_only".equals(method)) {
            return password != null && password.equals(lc.getPasswordValue());
        }
        if ("pin_only".equals(method)) {
            return quickPin != null && quickPin.equals(lc.getQuickPin());
        }
        boolean passOk = password != null && password.equals(lc.getPasswordValue());
        boolean pinOk = quickPin != null && quickPin.equals(lc.getQuickPin());
        return passOk || pinOk;
    }

    private String verifyGateSecret(AdminUser operator, String authGate, String secret) {
        if ("user_password".equals(authGate)) {
            UserLoginConfigEntity lc = operator.getLoginConfig();
            if (secret.equals(lc.getPasswordValue()) || secret.equals(lc.getQuickPin())) {
                return operator.getFullName();
            }
            return null;
        }
        if ("supervisor_password".equals(authGate)) {
            for (AdminUser candidate : userRepository.findAll()) {
                if ("active".equalsIgnoreCase(candidate.getStatus())
                    && candidate.getLoginConfig() != null
                    && candidate.getLoginConfig().isCanApproveSupervisorOverrides()) {
                    UserLoginConfigEntity clc = candidate.getLoginConfig();
                    if (secret.equals(clc.getPasswordValue()) || secret.equals(clc.getQuickPin())) {
                        return candidate.getFullName();
                    }
                }
            }
            return null;
        }
        return operator.getFullName();
    }

    private boolean isCounterAllowed(AdminUser user, Long counterId) {
        if (user.getAllowedCounterTokens() == null) return false;
        for (String token : user.getAllowedCounterTokens()) {
            if ("ALL".equalsIgnoreCase(token) || String.valueOf(counterId).equals(token)) {
                return true;
            }
        }
        return false;
    }

    private String formatGate(String gate) {
        if ("user_password".equals(gate)) return "User's Password / PIN";
        if ("supervisor_password".equals(gate)) return "Supervisor Password";
        return "No Password";
    }

    private PolicyAuthorizeResponse allowed(String headline, String explanation, List<String> rules) {
        return new PolicyAuthorizeResponse(true, "ALLOWED", "none", headline, explanation, null, false, false, rules);
    }

    private PolicyAuthorizeResponse denied(String headline, String explanation, List<String> rules) {
        return new PolicyAuthorizeResponse(false, "DENIED", "none", headline, explanation, null, false, false, rules);
    }

    private PolicyAuthorizeResponse authRequired(
        String gate, String headline, String explanation, boolean watermark, boolean auditReason, List<String> rules
    ) {
        return new PolicyAuthorizeResponse(false, "AUTH_REQUIRED", gate, headline, explanation, null, watermark, auditReason, rules);
    }
}
