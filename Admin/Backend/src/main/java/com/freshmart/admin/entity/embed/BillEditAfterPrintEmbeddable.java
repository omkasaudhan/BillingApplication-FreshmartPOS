package com.freshmart.admin.entity.embed;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class BillEditAfterPrintEmbeddable {

    @Column(name = "post_edit_items_after_print", nullable = false)
    private boolean editItemsAfterPrint = false;

    @Column(name = "post_edit_discount_or_note_after_print", nullable = false)
    private boolean editDiscountOrNoteAfterPrint = false;

    @Column(name = "post_edit_completed_paid_bill", nullable = false)
    private boolean editCompletedPaidBill = false;

    @Column(name = "post_void_printed_bill", nullable = false)
    private boolean voidPrintedBill = false;

    @Column(name = "post_edit_auth_gate", nullable = false, length = 30)
    private String authGate = "supervisor_password";

    @Column(name = "post_edit_window_minutes", nullable = false)
    private int editWindowMinutes = 15;

    @Column(name = "post_require_audit_reason", nullable = false)
    private boolean requireAuditReason = true;

    public BillEditAfterPrintEmbeddable() {
    }

    public BillEditAfterPrintEmbeddable copy() {
        BillEditAfterPrintEmbeddable c = new BillEditAfterPrintEmbeddable();
        c.editItemsAfterPrint = this.editItemsAfterPrint;
        c.editDiscountOrNoteAfterPrint = this.editDiscountOrNoteAfterPrint;
        c.editCompletedPaidBill = this.editCompletedPaidBill;
        c.voidPrintedBill = this.voidPrintedBill;
        c.authGate = this.authGate;
        c.editWindowMinutes = this.editWindowMinutes;
        c.requireAuditReason = this.requireAuditReason;
        return c;
    }

    public boolean isEditItemsAfterPrint() { return editItemsAfterPrint; }
    public void setEditItemsAfterPrint(boolean editItemsAfterPrint) { this.editItemsAfterPrint = editItemsAfterPrint; }
    public boolean isEditDiscountOrNoteAfterPrint() { return editDiscountOrNoteAfterPrint; }
    public void setEditDiscountOrNoteAfterPrint(boolean editDiscountOrNoteAfterPrint) { this.editDiscountOrNoteAfterPrint = editDiscountOrNoteAfterPrint; }
    public boolean isEditCompletedPaidBill() { return editCompletedPaidBill; }
    public void setEditCompletedPaidBill(boolean editCompletedPaidBill) { this.editCompletedPaidBill = editCompletedPaidBill; }
    public boolean isVoidPrintedBill() { return voidPrintedBill; }
    public void setVoidPrintedBill(boolean voidPrintedBill) { this.voidPrintedBill = voidPrintedBill; }
    public String getAuthGate() { return authGate; }
    public void setAuthGate(String authGate) { this.authGate = authGate; }
    public int getEditWindowMinutes() { return editWindowMinutes; }
    public void setEditWindowMinutes(int editWindowMinutes) { this.editWindowMinutes = editWindowMinutes; }
    public boolean isRequireAuditReason() { return requireAuditReason; }
    public void setRequireAuditReason(boolean requireAuditReason) { this.requireAuditReason = requireAuditReason; }
}
