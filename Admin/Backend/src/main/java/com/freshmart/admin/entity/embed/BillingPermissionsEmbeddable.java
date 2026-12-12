package com.freshmart.admin.entity.embed;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class BillingPermissionsEmbeddable {

    @Column(name = "create_bill", nullable = false)
    private boolean createBill = true;

    @Column(name = "hold_and_recall_bill", nullable = false)
    private boolean holdAndRecallBill = true;

    @Column(name = "apply_discount", nullable = false)
    private boolean applyDiscount = true;

    @Column(name = "max_discount_percent", nullable = false)
    private int maxDiscountPercent = 5;

    @Column(name = "over_limit_discount_gate", nullable = false, length = 30)
    private String overLimitDiscountGate = "supervisor_password";

    @Column(name = "price_override", nullable = false)
    private boolean priceOverride = false;

    @Column(name = "clear_cart", nullable = false)
    private boolean clearCart = true;

    public BillingPermissionsEmbeddable() {
    }

    public BillingPermissionsEmbeddable copy() {
        BillingPermissionsEmbeddable c = new BillingPermissionsEmbeddable();
        c.createBill = this.createBill;
        c.holdAndRecallBill = this.holdAndRecallBill;
        c.applyDiscount = this.applyDiscount;
        c.maxDiscountPercent = this.maxDiscountPercent;
        c.overLimitDiscountGate = this.overLimitDiscountGate;
        c.priceOverride = this.priceOverride;
        c.clearCart = this.clearCart;
        return c;
    }

    public boolean isCreateBill() { return createBill; }
    public void setCreateBill(boolean createBill) { this.createBill = createBill; }
    public boolean isHoldAndRecallBill() { return holdAndRecallBill; }
    public void setHoldAndRecallBill(boolean holdAndRecallBill) { this.holdAndRecallBill = holdAndRecallBill; }
    public boolean isApplyDiscount() { return applyDiscount; }
    public void setApplyDiscount(boolean applyDiscount) { this.applyDiscount = applyDiscount; }
    public int getMaxDiscountPercent() { return maxDiscountPercent; }
    public void setMaxDiscountPercent(int maxDiscountPercent) { this.maxDiscountPercent = maxDiscountPercent; }
    public String getOverLimitDiscountGate() { return overLimitDiscountGate; }
    public void setOverLimitDiscountGate(String overLimitDiscountGate) { this.overLimitDiscountGate = overLimitDiscountGate; }
    public boolean isPriceOverride() { return priceOverride; }
    public void setPriceOverride(boolean priceOverride) { this.priceOverride = priceOverride; }
    public boolean isClearCart() { return clearCart; }
    public void setClearCart(boolean clearCart) { this.clearCart = clearCart; }
}
