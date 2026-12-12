package com.freshmart.admin.entity.embed;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class PaymentControlEmbeddable {

    @Column(name = "accept_cash", nullable = false)
    private boolean acceptCash = true;

    @Column(name = "accept_card", nullable = false)
    private boolean acceptCard = true;

    @Column(name = "accept_upi", nullable = false)
    private boolean acceptUpi = true;

    @Column(name = "accept_split_part_payment", nullable = false)
    private boolean acceptSplitPartPayment = true;

    @Column(name = "accept_wallet", nullable = false)
    private boolean acceptWallet = true;

    @Column(name = "accept_credit_udhaar", nullable = false)
    private boolean acceptCreditUdhaar = false;

    @Column(name = "accept_sodexo", nullable = false)
    private boolean acceptSodexo = true;

    @Column(name = "change_payment_after_print", nullable = false)
    private boolean changePaymentAfterPrint = false;

    @Column(name = "change_payment_after_paid", nullable = false)
    private boolean changePaymentAfterPaid = false;

    @Column(name = "change_payment_auth_gate", nullable = false, length = 30)
    private String changePaymentAuthGate = "supervisor_password";

    @Column(name = "change_payment_window_minutes", nullable = false)
    private int changePaymentWindowMinutes = 15;

    @Column(name = "mark_bill_paid_without_settlement", nullable = false)
    private boolean markBillPaidWithoutSettlement = false;

    @Column(name = "process_refund", nullable = false)
    private boolean processRefund = false;

    @Column(name = "refund_auth_gate", nullable = false, length = 30)
    private String refundAuthGate = "supervisor_password";

    public PaymentControlEmbeddable() {
    }

    public PaymentControlEmbeddable copy() {
        PaymentControlEmbeddable c = new PaymentControlEmbeddable();
        c.acceptCash = this.acceptCash;
        c.acceptCard = this.acceptCard;
        c.acceptUpi = this.acceptUpi;
        c.acceptSplitPartPayment = this.acceptSplitPartPayment;
        c.acceptWallet = this.acceptWallet;
        c.acceptCreditUdhaar = this.acceptCreditUdhaar;
        c.acceptSodexo = this.acceptSodexo;
        c.changePaymentAfterPrint = this.changePaymentAfterPrint;
        c.changePaymentAfterPaid = this.changePaymentAfterPaid;
        c.changePaymentAuthGate = this.changePaymentAuthGate;
        c.changePaymentWindowMinutes = this.changePaymentWindowMinutes;
        c.markBillPaidWithoutSettlement = this.markBillPaidWithoutSettlement;
        c.processRefund = this.processRefund;
        c.refundAuthGate = this.refundAuthGate;
        return c;
    }

    public boolean isAcceptCash() { return acceptCash; }
    public void setAcceptCash(boolean acceptCash) { this.acceptCash = acceptCash; }
    public boolean isAcceptCard() { return acceptCard; }
    public void setAcceptCard(boolean acceptCard) { this.acceptCard = acceptCard; }
    public boolean isAcceptUpi() { return acceptUpi; }
    public void setAcceptUpi(boolean acceptUpi) { this.acceptUpi = acceptUpi; }
    public boolean isAcceptSplitPartPayment() { return acceptSplitPartPayment; }
    public void setAcceptSplitPartPayment(boolean acceptSplitPartPayment) { this.acceptSplitPartPayment = acceptSplitPartPayment; }
    public boolean isAcceptWallet() { return acceptWallet; }
    public void setAcceptWallet(boolean acceptWallet) { this.acceptWallet = acceptWallet; }
    public boolean isAcceptCreditUdhaar() { return acceptCreditUdhaar; }
    public void setAcceptCreditUdhaar(boolean acceptCreditUdhaar) { this.acceptCreditUdhaar = acceptCreditUdhaar; }
    public boolean isAcceptSodexo() { return acceptSodexo; }
    public void setAcceptSodexo(boolean acceptSodexo) { this.acceptSodexo = acceptSodexo; }
    public boolean isChangePaymentAfterPrint() { return changePaymentAfterPrint; }
    public void setChangePaymentAfterPrint(boolean changePaymentAfterPrint) { this.changePaymentAfterPrint = changePaymentAfterPrint; }
    public boolean isChangePaymentAfterPaid() { return changePaymentAfterPaid; }
    public void setChangePaymentAfterPaid(boolean changePaymentAfterPaid) { this.changePaymentAfterPaid = changePaymentAfterPaid; }
    public String getChangePaymentAuthGate() { return changePaymentAuthGate; }
    public void setChangePaymentAuthGate(String changePaymentAuthGate) { this.changePaymentAuthGate = changePaymentAuthGate; }
    public int getChangePaymentWindowMinutes() { return changePaymentWindowMinutes; }
    public void setChangePaymentWindowMinutes(int changePaymentWindowMinutes) { this.changePaymentWindowMinutes = changePaymentWindowMinutes; }
    public boolean isMarkBillPaidWithoutSettlement() { return markBillPaidWithoutSettlement; }
    public void setMarkBillPaidWithoutSettlement(boolean markBillPaidWithoutSettlement) { this.markBillPaidWithoutSettlement = markBillPaidWithoutSettlement; }
    public boolean isProcessRefund() { return processRefund; }
    public void setProcessRefund(boolean processRefund) { this.processRefund = processRefund; }
    public String getRefundAuthGate() { return refundAuthGate; }
    public void setRefundAuthGate(String refundAuthGate) { this.refundAuthGate = refundAuthGate; }
}
