package com.freshmart.admin.entity.embed;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class BillEditBeforePrintEmbeddable {

    @Column(name = "pre_add_or_remove_items", nullable = false)
    private boolean addOrRemoveItems = true;

    @Column(name = "pre_edit_item_quantity", nullable = false)
    private boolean editItemQuantity = true;

    @Column(name = "pre_edit_customer_selection", nullable = false)
    private boolean editCustomerSelection = true;

    @Column(name = "pre_edit_order_channel", nullable = false)
    private boolean editOrderChannel = true;

    @Column(name = "pre_edit_discount_and_note", nullable = false)
    private boolean editDiscountAndNote = true;

    @Column(name = "pre_modify_held_bill", nullable = false)
    private boolean modifyHeldBill = true;

    public BillEditBeforePrintEmbeddable() {
    }

    public BillEditBeforePrintEmbeddable copy() {
        BillEditBeforePrintEmbeddable c = new BillEditBeforePrintEmbeddable();
        c.addOrRemoveItems = this.addOrRemoveItems;
        c.editItemQuantity = this.editItemQuantity;
        c.editCustomerSelection = this.editCustomerSelection;
        c.editOrderChannel = this.editOrderChannel;
        c.editDiscountAndNote = this.editDiscountAndNote;
        c.modifyHeldBill = this.modifyHeldBill;
        return c;
    }

    public boolean isAddOrRemoveItems() { return addOrRemoveItems; }
    public void setAddOrRemoveItems(boolean addOrRemoveItems) { this.addOrRemoveItems = addOrRemoveItems; }
    public boolean isEditItemQuantity() { return editItemQuantity; }
    public void setEditItemQuantity(boolean editItemQuantity) { this.editItemQuantity = editItemQuantity; }
    public boolean isEditCustomerSelection() { return editCustomerSelection; }
    public void setEditCustomerSelection(boolean editCustomerSelection) { this.editCustomerSelection = editCustomerSelection; }
    public boolean isEditOrderChannel() { return editOrderChannel; }
    public void setEditOrderChannel(boolean editOrderChannel) { this.editOrderChannel = editOrderChannel; }
    public boolean isEditDiscountAndNote() { return editDiscountAndNote; }
    public void setEditDiscountAndNote(boolean editDiscountAndNote) { this.editDiscountAndNote = editDiscountAndNote; }
    public boolean isModifyHeldBill() { return modifyHeldBill; }
    public void setModifyHeldBill(boolean modifyHeldBill) { this.modifyHeldBill = modifyHeldBill; }
}
