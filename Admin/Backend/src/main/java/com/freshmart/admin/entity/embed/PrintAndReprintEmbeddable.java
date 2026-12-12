package com.freshmart.admin.entity.embed;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class PrintAndReprintEmbeddable {

    @Column(name = "print_original_bill", nullable = false)
    private boolean printOriginalBill = true;

    @Column(name = "reprint_bill", nullable = false)
    private boolean reprintBill = true;

    @Column(name = "reprint_password_policy", nullable = false, length = 30)
    private String reprintPasswordPolicy = "supervisor_password";

    @Column(name = "reprint_prompt_rule", nullable = false, length = 20)
    private String reprintPromptRule = "always";

    @Column(name = "max_reprints_per_bill", nullable = false)
    private int maxReprintsPerBill = 2;

    @Column(name = "force_duplicate_watermark", nullable = false)
    private boolean forceDuplicateWatermark = true;

    public PrintAndReprintEmbeddable() {
    }

    public PrintAndReprintEmbeddable copy() {
        PrintAndReprintEmbeddable c = new PrintAndReprintEmbeddable();
        c.printOriginalBill = this.printOriginalBill;
        c.reprintBill = this.reprintBill;
        c.reprintPasswordPolicy = this.reprintPasswordPolicy;
        c.reprintPromptRule = this.reprintPromptRule;
        c.maxReprintsPerBill = this.maxReprintsPerBill;
        c.forceDuplicateWatermark = this.forceDuplicateWatermark;
        return c;
    }

    public boolean isPrintOriginalBill() { return printOriginalBill; }
    public void setPrintOriginalBill(boolean printOriginalBill) { this.printOriginalBill = printOriginalBill; }
    public boolean isReprintBill() { return reprintBill; }
    public void setReprintBill(boolean reprintBill) { this.reprintBill = reprintBill; }
    public String getReprintPasswordPolicy() { return reprintPasswordPolicy; }
    public void setReprintPasswordPolicy(String reprintPasswordPolicy) { this.reprintPasswordPolicy = reprintPasswordPolicy; }
    public String getReprintPromptRule() { return reprintPromptRule; }
    public void setReprintPromptRule(String reprintPromptRule) { this.reprintPromptRule = reprintPromptRule; }
    public int getMaxReprintsPerBill() { return maxReprintsPerBill; }
    public void setMaxReprintsPerBill(int maxReprintsPerBill) { this.maxReprintsPerBill = maxReprintsPerBill; }
    public boolean isForceDuplicateWatermark() { return forceDuplicateWatermark; }
    public void setForceDuplicateWatermark(boolean forceDuplicateWatermark) { this.forceDuplicateWatermark = forceDuplicateWatermark; }
}
