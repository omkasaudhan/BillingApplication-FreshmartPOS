package com.freshmart.admin.entity;

import com.freshmart.admin.entity.embed.BillEditAfterPrintEmbeddable;
import com.freshmart.admin.entity.embed.BillEditBeforePrintEmbeddable;
import com.freshmart.admin.entity.embed.BillingPermissionsEmbeddable;
import com.freshmart.admin.entity.embed.ClientAndStoreOpsEmbeddable;
import com.freshmart.admin.entity.embed.PaymentControlEmbeddable;
import com.freshmart.admin.entity.embed.PrintAndReprintEmbeddable;
import com.freshmart.admin.entity.embed.TokenControlEmbeddable;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "admin_role_blueprints")
public class RoleBlueprintEntity {

    @Id
    @Column(length = 40)
    private String id;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(nullable = false, length = 20)
    private String accent = "slate";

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

    public RoleBlueprintEntity() {
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getAccent() { return accent; }
    public void setAccent(String accent) { this.accent = accent; }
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
