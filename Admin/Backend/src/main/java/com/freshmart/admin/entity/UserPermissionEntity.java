package com.freshmart.admin.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.freshmart.admin.entity.embed.BillEditAfterPrintEmbeddable;
import com.freshmart.admin.entity.embed.BillEditBeforePrintEmbeddable;
import com.freshmart.admin.entity.embed.BillingPermissionsEmbeddable;
import com.freshmart.admin.entity.embed.ClientAndStoreOpsEmbeddable;
import com.freshmart.admin.entity.embed.PaymentControlEmbeddable;
import com.freshmart.admin.entity.embed.PrintAndReprintEmbeddable;
import com.freshmart.admin.entity.embed.TokenControlEmbeddable;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "admin_user_permissions")
public class UserPermissionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @OneToOne
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private AdminUser user;

    @Embedded
    private BillingPermissionsEmbeddable billing = new BillingPermissionsEmbeddable();

    @Embedded
    private BillEditBeforePrintEmbeddable billEditBeforePrint = new BillEditBeforePrintEmbeddable();

    @Embedded
    private BillEditAfterPrintEmbeddable billEditAfterPrint = new BillEditAfterPrintEmbeddable();

    @Embedded
    private TokenControlEmbeddable tokenControl = new TokenControlEmbeddable();

    @Embedded
    private PrintAndReprintEmbeddable printAndReprint = new PrintAndReprintEmbeddable();

    @Embedded
    private PaymentControlEmbeddable paymentControl = new PaymentControlEmbeddable();

    @Embedded
    private ClientAndStoreOpsEmbeddable clientAndStoreOps = new ClientAndStoreOpsEmbeddable();

    public UserPermissionEntity() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public AdminUser getUser() { return user; }
    public void setUser(AdminUser user) { this.user = user; }
    public BillingPermissionsEmbeddable getBilling() { return billing; }
    public void setBilling(BillingPermissionsEmbeddable billing) { this.billing = billing; }
    public BillEditBeforePrintEmbeddable getBillEditBeforePrint() { return billEditBeforePrint; }
    public void setBillEditBeforePrint(BillEditBeforePrintEmbeddable billEditBeforePrint) { this.billEditBeforePrint = billEditBeforePrint; }
    public BillEditAfterPrintEmbeddable getBillEditAfterPrint() { return billEditAfterPrint; }
    public void setBillEditAfterPrint(BillEditAfterPrintEmbeddable billEditAfterPrint) { this.billEditAfterPrint = billEditAfterPrint; }
    public TokenControlEmbeddable getTokenControl() { return tokenControl; }
    public void setTokenControl(TokenControlEmbeddable tokenControl) { this.tokenControl = tokenControl; }
    public PrintAndReprintEmbeddable getPrintAndReprint() { return printAndReprint; }
    public void setPrintAndReprint(PrintAndReprintEmbeddable printAndReprint) { this.printAndReprint = printAndReprint; }
    public PaymentControlEmbeddable getPaymentControl() { return paymentControl; }
    public void setPaymentControl(PaymentControlEmbeddable paymentControl) { this.paymentControl = paymentControl; }
    public ClientAndStoreOpsEmbeddable getClientAndStoreOps() { return clientAndStoreOps; }
    public void setClientAndStoreOps(ClientAndStoreOpsEmbeddable clientAndStoreOps) { this.clientAndStoreOps = clientAndStoreOps; }
}
