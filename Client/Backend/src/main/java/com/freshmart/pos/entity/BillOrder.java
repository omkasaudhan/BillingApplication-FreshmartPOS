package com.freshmart.pos.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Customer bill, token slip, or held order persisted in the POS database.
 */
@Entity
@Table(name = "bill_orders")
public class BillOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(name = "bill_no", nullable = false, unique = true, length = 30)
    private String billNo;

    @NotBlank
    @Column(name = "token_no", nullable = false, length = 30)
    private String tokenNo;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "counter_id")
    private BillingCounter counter;

    @NotBlank
    @Column(name = "counter_name", nullable = false, length = 60)
    private String counterName;

    @NotBlank
    @Column(nullable = false, length = 20)
    private String mode = "Walk-In";

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @NotBlank
    @Column(name = "customer_name", nullable = false, length = 120)
    private String customerName = "Walk-in Customer";

    @Column(name = "customer_phone", length = 20)
    private String customerPhone = "";

    @NotBlank
    @Column(name = "payment_method", nullable = false, length = 30)
    private String paymentMethod = "Cash";

    @Column(name = "split_cash", precision = 12, scale = 2)
    private BigDecimal splitCash;

    @Column(name = "split_upi", precision = 12, scale = 2)
    private BigDecimal splitUpi;

    @Column(name = "split_card", precision = 12, scale = 2)
    private BigDecimal splitCard;

    @Column(name = "paid_amount", precision = 12, scale = 2)
    private BigDecimal paidAmount;

    @Column(name = "due_amount", precision = 12, scale = 2)
    private BigDecimal dueAmount;

    @Column(name = "payment_reference", length = 100)
    private String paymentReference;

    @Column(nullable = false)
    private boolean paid = false;

    @NotBlank
    @Column(nullable = false, length = 30)
    private String status = "Completed";

    @NotNull
    @DecimalMin("0.00")
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal subtotal = BigDecimal.ZERO;

    @NotNull
    @DecimalMin("0.00")
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal discount = BigDecimal.ZERO;

    @NotNull
    @DecimalMin("0.00")
    @Column(name = "gst_total", nullable = false, precision = 12, scale = 2)
    private BigDecimal gstTotal = BigDecimal.ZERO;

    @NotNull
    @DecimalMin("0.00")
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal total = BigDecimal.ZERO;

    @Column(length = 500)
    private String note;

    @Column(name = "reprint_count", columnDefinition = "integer default 0")
    private Integer reprintCount = 0;

    @OneToMany(mappedBy = "billOrder", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<BillOrderItem> items = new ArrayList<>();

    public BillOrder() {
    }

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }

    /**
     * Adds a line item and keeps both sides of the JPA relationship synchronized.
     */
    public void addItem(BillOrderItem item) {
        items.add(item);
        item.setBillOrder(this);
    }

    public void clearItems() {
        for (BillOrderItem item : items) {
            item.setBillOrder(null);
        }
        items.clear();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getBillNo() {
        return billNo;
    }

    public void setBillNo(String billNo) {
        this.billNo = billNo;
    }

    public String getTokenNo() {
        return tokenNo;
    }

    public void setTokenNo(String tokenNo) {
        this.tokenNo = tokenNo;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public BillingCounter getCounter() {
        return counter;
    }

    public void setCounter(BillingCounter counter) {
        this.counter = counter;
    }

    public String getCounterName() {
        return counterName;
    }

    public void setCounterName(String counterName) {
        this.counterName = counterName;
    }

    public String getMode() {
        return mode;
    }

    public void setMode(String mode) {
        this.mode = mode;
    }

    public Customer getCustomer() {
        return customer;
    }

    public void setCustomer(Customer customer) {
        this.customer = customer;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getCustomerPhone() {
        return customerPhone;
    }

    public void setCustomerPhone(String customerPhone) {
        this.customerPhone = customerPhone;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public BigDecimal getSplitCash() {
        return splitCash;
    }

    public void setSplitCash(BigDecimal splitCash) {
        this.splitCash = splitCash;
    }

    public BigDecimal getSplitUpi() {
        return splitUpi;
    }

    public void setSplitUpi(BigDecimal splitUpi) {
        this.splitUpi = splitUpi;
    }

    public BigDecimal getSplitCard() {
        return splitCard;
    }

    public void setSplitCard(BigDecimal splitCard) {
        this.splitCard = splitCard;
    }

    public BigDecimal getPaidAmount() {
        return paidAmount;
    }

    public void setPaidAmount(BigDecimal paidAmount) {
        this.paidAmount = paidAmount;
    }

    public BigDecimal getDueAmount() {
        return dueAmount;
    }

    public void setDueAmount(BigDecimal dueAmount) {
        this.dueAmount = dueAmount;
    }

    public String getPaymentReference() {
        return paymentReference;
    }

    public void setPaymentReference(String paymentReference) {
        this.paymentReference = paymentReference;
    }

    public boolean isPaid() {
        return paid;
    }

    public void setPaid(boolean paid) {
        this.paid = paid;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public void setSubtotal(BigDecimal subtotal) {
        this.subtotal = subtotal;
    }

    public BigDecimal getDiscount() {
        return discount;
    }

    public void setDiscount(BigDecimal discount) {
        this.discount = discount;
    }

    public BigDecimal getGstTotal() {
        return gstTotal;
    }

    public void setGstTotal(BigDecimal gstTotal) {
        this.gstTotal = gstTotal;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public void setTotal(BigDecimal total) {
        this.total = total;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public int getReprintCount() {
        return reprintCount != null ? reprintCount : 0;
    }

    public void setReprintCount(int reprintCount) {
        this.reprintCount = reprintCount;
    }

    public List<BillOrderItem> getItems() {
        return items;
    }

    public void setItems(List<BillOrderItem> items) {
        this.items = items;
    }
}
