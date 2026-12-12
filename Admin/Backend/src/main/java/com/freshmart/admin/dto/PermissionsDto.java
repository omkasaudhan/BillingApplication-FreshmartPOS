package com.freshmart.admin.dto;

public record PermissionsDto(
    BillingPermissionsDto billing,
    BillEditBeforePrintDto billEditBeforePrint,
    BillEditAfterPrintDto billEditAfterPrint,
    TokenControlDto tokenControl,
    PrintAndReprintDto printAndReprint,
    PaymentControlDto paymentControl,
    ClientAndStoreOpsDto clientAndStoreOps
) {
    public record BillingPermissionsDto(
        boolean createBill,
        boolean holdAndRecallBill,
        boolean applyDiscount,
        int maxDiscountPercent,
        String overLimitDiscountGate,
        boolean priceOverride,
        boolean clearCart
    ) {}

    public record BillEditBeforePrintDto(
        boolean addOrRemoveItems,
        boolean editItemQuantity,
        boolean editCustomerSelection,
        boolean editOrderChannel,
        boolean editDiscountAndNote,
        boolean modifyHeldBill
    ) {}

    public record BillEditAfterPrintDto(
        boolean editItemsAfterPrint,
        boolean editDiscountOrNoteAfterPrint,
        boolean editCompletedPaidBill,
        boolean voidPrintedBill,
        String authGate,
        int editWindowMinutes,
        boolean requireAuditReason
    ) {}

    public record TokenControlDto(
        boolean issueToken,
        boolean editTokenBeforePrepare,
        boolean editTokenAfterPrint,
        boolean reprintToken,
        boolean voidToken,
        String authGateForTokenEdit
    ) {}

    public record PrintAndReprintDto(
        boolean printOriginalBill,
        boolean reprintBill,
        String reprintPasswordPolicy,
        String reprintPromptRule,
        int maxReprintsPerBill,
        boolean forceDuplicateWatermark
    ) {}

    public record PaymentControlDto(
        boolean acceptCash,
        boolean acceptCard,
        boolean acceptUpi,
        boolean acceptSplitPartPayment,
        boolean acceptWallet,
        boolean acceptCreditUdhaar,
        boolean acceptSodexo,
        boolean changePaymentAfterPrint,
        boolean changePaymentAfterPaid,
        String changePaymentAuthGate,
        int changePaymentWindowMinutes,
        boolean markBillPaidWithoutSettlement,
        boolean processRefund,
        String refundAuthGate
    ) {}

    public record ClientAndStoreOpsDto(
        boolean canLoginToClient,
        boolean allowConcurrentSessions,
        boolean toggleItemAvailability,
        boolean adjustInventoryStock,
        boolean openCashDrawerAndCashFlow,
        boolean viewSalesReports,
        boolean exportReports,
        boolean toggleStoreOpenClose
    ) {}
}
