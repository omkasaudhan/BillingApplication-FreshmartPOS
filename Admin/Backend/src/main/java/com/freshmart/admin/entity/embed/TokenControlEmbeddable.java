package com.freshmart.admin.entity.embed;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class TokenControlEmbeddable {

    @Column(name = "issue_token", nullable = false)
    private boolean issueToken = true;

    @Column(name = "edit_token_before_prepare", nullable = false)
    private boolean editTokenBeforePrepare = true;

    @Column(name = "edit_token_after_print", nullable = false)
    private boolean editTokenAfterPrint = false;

    @Column(name = "reprint_token", nullable = false)
    private boolean reprintToken = true;

    @Column(name = "void_token", nullable = false)
    private boolean voidToken = false;

    @Column(name = "auth_gate_for_token_edit", nullable = false, length = 30)
    private String authGateForTokenEdit = "supervisor_password";

    public TokenControlEmbeddable() {
    }

    public TokenControlEmbeddable copy() {
        TokenControlEmbeddable c = new TokenControlEmbeddable();
        c.issueToken = this.issueToken;
        c.editTokenBeforePrepare = this.editTokenBeforePrepare;
        c.editTokenAfterPrint = this.editTokenAfterPrint;
        c.reprintToken = this.reprintToken;
        c.voidToken = this.voidToken;
        c.authGateForTokenEdit = this.authGateForTokenEdit;
        return c;
    }

    public boolean isIssueToken() { return issueToken; }
    public void setIssueToken(boolean issueToken) { this.issueToken = issueToken; }
    public boolean isEditTokenBeforePrepare() { return editTokenBeforePrepare; }
    public void setEditTokenBeforePrepare(boolean editTokenBeforePrepare) { this.editTokenBeforePrepare = editTokenBeforePrepare; }
    public boolean isEditTokenAfterPrint() { return editTokenAfterPrint; }
    public void setEditTokenAfterPrint(boolean editTokenAfterPrint) { this.editTokenAfterPrint = editTokenAfterPrint; }
    public boolean isReprintToken() { return reprintToken; }
    public void setReprintToken(boolean reprintToken) { this.reprintToken = reprintToken; }
    public boolean isVoidToken() { return voidToken; }
    public void setVoidToken(boolean voidToken) { this.voidToken = voidToken; }
    public String getAuthGateForTokenEdit() { return authGateForTokenEdit; }
    public void setAuthGateForTokenEdit(String authGateForTokenEdit) { this.authGateForTokenEdit = authGateForTokenEdit; }
}
