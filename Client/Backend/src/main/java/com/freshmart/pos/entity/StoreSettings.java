package com.freshmart.pos.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;

/**
 * Store metadata, active cashier name, and POS operational toggles.
 */
@Entity
@Table(name = "store_settings")
public class StoreSettings {

    @Id
    private Long id = 1L;

    @NotBlank
    @Column(name = "brand_name", nullable = false, length = 80)
    private String brandName = "FreshMart";

    @NotBlank
    @Column(name = "platform_subtitle", nullable = false, length = 150)
    private String platformSubtitle = "Grocery Store Billing & Inventory POS";

    @NotBlank
    @Column(nullable = false, length = 120)
    private String branch = "Faridpur Store (GR446544)";

    @NotBlank
    @Column(name = "ref_id", nullable = false, length = 40)
    private String refId = "GR446544R";

    @NotBlank
    @Column(nullable = false, length = 30)
    private String version = "123.0.1";

    @NotBlank
    @Column(name = "biller_name", nullable = false, length = 80)
    private String billerName = "biller";

    @NotBlank
    @Column(name = "support_phone", nullable = false, length = 30)
    private String supportPhone = "07969 223344";

    @NotBlank
    @Column(nullable = false, length = 30)
    private String gstin = "09AABCF4821M1Z7";

    @NotBlank
    @Column(nullable = false, length = 250)
    private String address = "Shop 10, Main Market, Faridpur, Bareilly - 243503";

    @Column(name = "store_open", nullable = false)
    private boolean storeOpen = true;

    @Column(name = "show_banner", nullable = false)
    private boolean showBanner = true;

    @Column(name = "authenticated_operator", length = 80)
    private String authenticatedOperator;

    public StoreSettings() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getBrandName() {
        return brandName;
    }

    public void setBrandName(String brandName) {
        this.brandName = brandName;
    }

    public String getPlatformSubtitle() {
        return platformSubtitle;
    }

    public void setPlatformSubtitle(String platformSubtitle) {
        this.platformSubtitle = platformSubtitle;
    }

    public String getBranch() {
        return branch;
    }

    public void setBranch(String branch) {
        this.branch = branch;
    }

    public String getRefId() {
        return refId;
    }

    public void setRefId(String refId) {
        this.refId = refId;
    }

    public String getVersion() {
        return version;
    }

    public void setVersion(String version) {
        this.version = version;
    }

    public String getBillerName() {
        return billerName;
    }

    public void setBillerName(String billerName) {
        this.billerName = billerName;
    }

    public String getSupportPhone() {
        return supportPhone;
    }

    public void setSupportPhone(String supportPhone) {
        this.supportPhone = supportPhone;
    }

    public String getGstin() {
        return gstin;
    }

    public void setGstin(String gstin) {
        this.gstin = gstin;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public boolean isStoreOpen() {
        return storeOpen;
    }

    public void setStoreOpen(boolean storeOpen) {
        this.storeOpen = storeOpen;
    }

    public boolean isShowBanner() {
        return showBanner;
    }

    public void setShowBanner(boolean showBanner) {
        this.showBanner = showBanner;
    }

    public String getAuthenticatedOperator() {
        return authenticatedOperator;
    }

    public void setAuthenticatedOperator(String authenticatedOperator) {
        this.authenticatedOperator = authenticatedOperator;
    }
}
