package com.freshmart.admin.service;

import com.freshmart.admin.dto.AuditLogDto;
import com.freshmart.admin.dto.CounterPolicyDto;
import com.freshmart.admin.dto.LoginConfigDto;
import com.freshmart.admin.dto.PermissionsDto;
import com.freshmart.admin.dto.PermissionsDto.BillEditAfterPrintDto;
import com.freshmart.admin.dto.PermissionsDto.BillEditBeforePrintDto;
import com.freshmart.admin.dto.PermissionsDto.BillingPermissionsDto;
import com.freshmart.admin.dto.PermissionsDto.ClientAndStoreOpsDto;
import com.freshmart.admin.dto.PermissionsDto.PaymentControlDto;
import com.freshmart.admin.dto.PermissionsDto.PrintAndReprintDto;
import com.freshmart.admin.dto.PermissionsDto.TokenControlDto;
import com.freshmart.admin.dto.RoleBlueprintDto;
import com.freshmart.admin.dto.UserDto;
import com.freshmart.admin.entity.AdminUser;
import com.freshmart.admin.entity.AuditLogEntity;
import com.freshmart.admin.entity.CounterPolicyEntity;
import com.freshmart.admin.entity.RoleBlueprintEntity;
import com.freshmart.admin.entity.UserLoginConfigEntity;
import com.freshmart.admin.entity.UserPermissionEntity;
import com.freshmart.admin.entity.embed.BillEditAfterPrintEmbeddable;
import com.freshmart.admin.entity.embed.BillEditBeforePrintEmbeddable;
import com.freshmart.admin.entity.embed.BillingPermissionsEmbeddable;
import com.freshmart.admin.entity.embed.ClientAndStoreOpsEmbeddable;
import com.freshmart.admin.entity.embed.PaymentControlEmbeddable;
import com.freshmart.admin.entity.embed.PrintAndReprintEmbeddable;
import com.freshmart.admin.entity.embed.TokenControlEmbeddable;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class AdminMapper {

    public UserDto toUserDto(AdminUser user) {
        UserLoginConfigEntity lc = user.getLoginConfig();
        LoginConfigDto loginDto = lc == null
            ? new LoginConfigDto("password_and_pin", "", "", false, 0, "", false)
            : new LoginConfigDto(
                lc.getAuthMethod(),
                lc.getPasswordValue(),
                lc.getQuickPin(),
                lc.isForcePasswordReset(),
                lc.getFailedAttempts(),
                lc.getPasswordUpdatedAt(),
                lc.isCanApproveSupervisorOverrides()
            );

        List<Object> counters = new ArrayList<>();
        if (user.getAllowedCounterTokens() != null) {
            for (String token : user.getAllowedCounterTokens()) {
                if ("ALL".equalsIgnoreCase(token)) {
                    counters.add("ALL");
                } else {
                    try {
                        counters.add(Long.parseLong(token));
                    } catch (NumberFormatException ignored) {
                        counters.add(token);
                    }
                }
            }
        }

        UserPermissionEntity pe = user.getPermissions();
        PermissionsDto permsDto = pe == null
            ? toPermissionsDto(
                new BillingPermissionsEmbeddable(),
                new BillEditBeforePrintEmbeddable(),
                new BillEditAfterPrintEmbeddable(),
                new TokenControlEmbeddable(),
                new PrintAndReprintEmbeddable(),
                new PaymentControlEmbeddable(),
                new ClientAndStoreOpsEmbeddable()
            )
            : toPermissionsDto(
                pe.getBilling(),
                pe.getBillEditBeforePrint(),
                pe.getBillEditAfterPrint(),
                pe.getTokenControl(),
                pe.getPrintAndReprint(),
                pe.getPaymentControl(),
                pe.getClientAndStoreOps()
            );

        return new UserDto(
            user.getId(),
            user.getFullName(),
            user.getUsername(),
            user.getEmployeeCode(),
            user.getEmail(),
            user.getPhone(),
            user.getRoleId(),
            user.getStatus(),
            loginDto,
            counters,
            permsDto,
            user.getLastLoginAt(),
            user.getLastLoginCounterId(),
            user.getCreatedAt(),
            user.getNotes()
        );
    }

    public RoleBlueprintDto toRoleDto(RoleBlueprintEntity entity) {
        return new RoleBlueprintDto(
            entity.getId(),
            entity.getName(),
            entity.getDescription(),
            entity.getAccent(),
            toPermissionsDto(
                entity.getBilling(),
                entity.getBillEditBeforePrint(),
                entity.getBillEditAfterPrint(),
                entity.getTokenControl(),
                entity.getPrintAndReprint(),
                entity.getPaymentControl(),
                entity.getClientAndStoreOps()
            )
        );
    }

    public CounterPolicyDto toCounterDto(CounterPolicyEntity c) {
        return new CounterPolicyDto(
            c.getId(),
            c.getName(),
            c.getSection(),
            c.getStatus(),
            c.getAmount(),
            c.getItemsCount(),
            c.getMode(),
            c.getActiveBillNo(),
            c.getActiveUserId(),
            c.getSessionStartedAt(),
            c.isRequirePinQuickSwitch(),
            c.getIdleLockMinutes(),
            c.isRestrictToAssignedUsers()
        );
    }

    public AuditLogDto toAuditDto(AuditLogEntity e) {
        return new AuditLogDto(
            e.getId(),
            e.getTimestamp(),
            e.getActor(),
            e.getTargetName(),
            e.getTargetUserId(),
            e.getCategory(),
            e.getAction(),
            e.getDetails()
        );
    }

    public PermissionsDto toPermissionsDto(
        BillingPermissionsEmbeddable b,
        BillEditBeforePrintEmbeddable pre,
        BillEditAfterPrintEmbeddable post,
        TokenControlEmbeddable tok,
        PrintAndReprintEmbeddable prt,
        PaymentControlEmbeddable pay,
        ClientAndStoreOpsEmbeddable ops
    ) {
        return new PermissionsDto(
            new BillingPermissionsDto(
                b.isCreateBill(),
                b.isHoldAndRecallBill(),
                b.isApplyDiscount(),
                b.getMaxDiscountPercent(),
                b.getOverLimitDiscountGate(),
                b.isPriceOverride(),
                b.isClearCart()
            ),
            new BillEditBeforePrintDto(
                pre.isAddOrRemoveItems(),
                pre.isEditItemQuantity(),
                pre.isEditCustomerSelection(),
                pre.isEditOrderChannel(),
                pre.isEditDiscountAndNote(),
                pre.isModifyHeldBill()
            ),
            new BillEditAfterPrintDto(
                post.isEditItemsAfterPrint(),
                post.isEditDiscountOrNoteAfterPrint(),
                post.isEditCompletedPaidBill(),
                post.isVoidPrintedBill(),
                post.getAuthGate(),
                post.getEditWindowMinutes(),
                post.isRequireAuditReason()
            ),
            new TokenControlDto(
                tok.isIssueToken(),
                tok.isEditTokenBeforePrepare(),
                tok.isEditTokenAfterPrint(),
                tok.isReprintToken(),
                tok.isVoidToken(),
                tok.getAuthGateForTokenEdit()
            ),
            new PrintAndReprintDto(
                prt.isPrintOriginalBill(),
                prt.isReprintBill(),
                prt.getReprintPasswordPolicy(),
                prt.getReprintPromptRule(),
                prt.getMaxReprintsPerBill(),
                prt.isForceDuplicateWatermark()
            ),
            new PaymentControlDto(
                pay.isAcceptCash(),
                pay.isAcceptCard(),
                pay.isAcceptUpi(),
                pay.isAcceptSplitPartPayment(),
                pay.isAcceptWallet(),
                pay.isAcceptCreditUdhaar(),
                pay.isAcceptSodexo(),
                pay.isChangePaymentAfterPrint(),
                pay.isChangePaymentAfterPaid(),
                pay.getChangePaymentAuthGate(),
                pay.getChangePaymentWindowMinutes(),
                pay.isMarkBillPaidWithoutSettlement(),
                pay.isProcessRefund(),
                pay.getRefundAuthGate()
            ),
            new ClientAndStoreOpsDto(
                ops.isCanLoginToClient(),
                ops.isAllowConcurrentSessions(),
                ops.isToggleItemAvailability(),
                ops.isAdjustInventoryStock(),
                ops.isOpenCashDrawerAndCashFlow(),
                ops.isViewSalesReports(),
                ops.isExportReports(),
                ops.isToggleStoreOpenClose()
            )
        );
    }

    public void applyPermissionsDto(UserPermissionEntity target, PermissionsDto dto) {
        if (dto == null) return;
        if (dto.billing() != null) {
            var b = target.getBilling();
            b.setCreateBill(dto.billing().createBill());
            b.setHoldAndRecallBill(dto.billing().holdAndRecallBill());
            b.setApplyDiscount(dto.billing().applyDiscount());
            b.setMaxDiscountPercent(Math.max(0, Math.min(100, dto.billing().maxDiscountPercent())));
            b.setOverLimitDiscountGate(normalizeGate(dto.billing().overLimitDiscountGate()));
            b.setPriceOverride(dto.billing().priceOverride());
            b.setClearCart(dto.billing().clearCart());
        }
        if (dto.billEditBeforePrint() != null) {
            var pre = target.getBillEditBeforePrint();
            pre.setAddOrRemoveItems(dto.billEditBeforePrint().addOrRemoveItems());
            pre.setEditItemQuantity(dto.billEditBeforePrint().editItemQuantity());
            pre.setEditCustomerSelection(dto.billEditBeforePrint().editCustomerSelection());
            pre.setEditOrderChannel(dto.billEditBeforePrint().editOrderChannel());
            pre.setEditDiscountAndNote(dto.billEditBeforePrint().editDiscountAndNote());
            pre.setModifyHeldBill(dto.billEditBeforePrint().modifyHeldBill());
        }
        if (dto.billEditAfterPrint() != null) {
            var post = target.getBillEditAfterPrint();
            post.setEditItemsAfterPrint(dto.billEditAfterPrint().editItemsAfterPrint());
            post.setEditDiscountOrNoteAfterPrint(dto.billEditAfterPrint().editDiscountOrNoteAfterPrint());
            post.setEditCompletedPaidBill(dto.billEditAfterPrint().editCompletedPaidBill());
            post.setVoidPrintedBill(dto.billEditAfterPrint().voidPrintedBill());
            post.setAuthGate(normalizeGate(dto.billEditAfterPrint().authGate()));
            post.setEditWindowMinutes(dto.billEditAfterPrint().editWindowMinutes());
            post.setRequireAuditReason(dto.billEditAfterPrint().requireAuditReason());
        }
        if (dto.tokenControl() != null) {
            var tok = target.getTokenControl();
            tok.setIssueToken(dto.tokenControl().issueToken());
            tok.setEditTokenBeforePrepare(dto.tokenControl().editTokenBeforePrepare());
            tok.setEditTokenAfterPrint(dto.tokenControl().editTokenAfterPrint());
            tok.setReprintToken(dto.tokenControl().reprintToken());
            tok.setVoidToken(dto.tokenControl().voidToken());
            tok.setAuthGateForTokenEdit(normalizeGate(dto.tokenControl().authGateForTokenEdit()));
        }
        if (dto.printAndReprint() != null) {
            var prt = target.getPrintAndReprint();
            prt.setPrintOriginalBill(dto.printAndReprint().printOriginalBill());
            prt.setReprintBill(dto.printAndReprint().reprintBill());
            prt.setReprintPasswordPolicy(normalizeGate(dto.printAndReprint().reprintPasswordPolicy()));
            prt.setReprintPromptRule(
                "after_first".equalsIgnoreCase(dto.printAndReprint().reprintPromptRule())
                    ? "after_first"
                    : "always"
            );
            prt.setMaxReprintsPerBill(dto.printAndReprint().maxReprintsPerBill());
            prt.setForceDuplicateWatermark(dto.printAndReprint().forceDuplicateWatermark());
        }
        if (dto.paymentControl() != null) {
            var pay = target.getPaymentControl();
            pay.setAcceptCash(dto.paymentControl().acceptCash());
            pay.setAcceptCard(dto.paymentControl().acceptCard());
            pay.setAcceptUpi(dto.paymentControl().acceptUpi());
            pay.setAcceptSplitPartPayment(dto.paymentControl().acceptSplitPartPayment());
            pay.setAcceptWallet(dto.paymentControl().acceptWallet());
            pay.setAcceptCreditUdhaar(dto.paymentControl().acceptCreditUdhaar());
            pay.setAcceptSodexo(dto.paymentControl().acceptSodexo());
            pay.setChangePaymentAfterPrint(dto.paymentControl().changePaymentAfterPrint());
            pay.setChangePaymentAfterPaid(dto.paymentControl().changePaymentAfterPaid());
            pay.setChangePaymentAuthGate(normalizeGate(dto.paymentControl().changePaymentAuthGate()));
            pay.setChangePaymentWindowMinutes(dto.paymentControl().changePaymentWindowMinutes());
            pay.setMarkBillPaidWithoutSettlement(dto.paymentControl().markBillPaidWithoutSettlement());
            pay.setProcessRefund(dto.paymentControl().processRefund());
            pay.setRefundAuthGate(normalizeGate(dto.paymentControl().refundAuthGate()));
        }
        if (dto.clientAndStoreOps() != null) {
            var ops = target.getClientAndStoreOps();
            ops.setCanLoginToClient(dto.clientAndStoreOps().canLoginToClient());
            ops.setAllowConcurrentSessions(dto.clientAndStoreOps().allowConcurrentSessions());
            ops.setToggleItemAvailability(dto.clientAndStoreOps().toggleItemAvailability());
            ops.setAdjustInventoryStock(dto.clientAndStoreOps().adjustInventoryStock());
            ops.setOpenCashDrawerAndCashFlow(dto.clientAndStoreOps().openCashDrawerAndCashFlow());
            ops.setViewSalesReports(dto.clientAndStoreOps().viewSalesReports());
            ops.setExportReports(dto.clientAndStoreOps().exportReports());
            ops.setToggleStoreOpenClose(dto.clientAndStoreOps().toggleStoreOpenClose());
        }
    }

    public void copyRolePermissionsToUser(RoleBlueprintEntity role, UserPermissionEntity target) {
        target.setBilling(role.getBilling().copy());
        target.setBillEditBeforePrint(role.getBillEditBeforePrint().copy());
        target.setBillEditAfterPrint(role.getBillEditAfterPrint().copy());
        target.setTokenControl(role.getTokenControl().copy());
        target.setPrintAndReprint(role.getPrintAndReprint().copy());
        target.setPaymentControl(role.getPaymentControl().copy());
        target.setClientAndStoreOps(role.getClientAndStoreOps().copy());
    }

    public String normalizeGate(String gate) {
        if ("none".equalsIgnoreCase(gate)) return "none";
        if ("user_password".equalsIgnoreCase(gate)) return "user_password";
        return "supervisor_password";
    }
}
