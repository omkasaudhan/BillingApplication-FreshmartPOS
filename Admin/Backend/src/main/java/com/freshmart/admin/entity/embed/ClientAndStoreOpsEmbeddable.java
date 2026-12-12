package com.freshmart.admin.entity.embed;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class ClientAndStoreOpsEmbeddable {

    @Column(name = "can_login_to_client", nullable = false)
    private boolean canLoginToClient = true;

    @Column(name = "allow_concurrent_sessions", nullable = false)
    private boolean allowConcurrentSessions = false;

    @Column(name = "toggle_item_availability", nullable = false)
    private boolean toggleItemAvailability = false;

    @Column(name = "adjust_inventory_stock", nullable = false)
    private boolean adjustInventoryStock = false;

    @Column(name = "open_cash_drawer_and_cash_flow", nullable = false)
    private boolean openCashDrawerAndCashFlow = false;

    @Column(name = "view_sales_reports", nullable = false)
    private boolean viewSalesReports = false;

    @Column(name = "export_reports", nullable = false)
    private boolean exportReports = false;

    @Column(name = "toggle_store_open_close", nullable = false)
    private boolean toggleStoreOpenClose = false;

    public ClientAndStoreOpsEmbeddable() {
    }

    public ClientAndStoreOpsEmbeddable copy() {
        ClientAndStoreOpsEmbeddable c = new ClientAndStoreOpsEmbeddable();
        c.canLoginToClient = this.canLoginToClient;
        c.allowConcurrentSessions = this.allowConcurrentSessions;
        c.toggleItemAvailability = this.toggleItemAvailability;
        c.adjustInventoryStock = this.adjustInventoryStock;
        c.openCashDrawerAndCashFlow = this.openCashDrawerAndCashFlow;
        c.viewSalesReports = this.viewSalesReports;
        c.exportReports = this.exportReports;
        c.toggleStoreOpenClose = this.toggleStoreOpenClose;
        return c;
    }

    public boolean isCanLoginToClient() { return canLoginToClient; }
    public void setCanLoginToClient(boolean canLoginToClient) { this.canLoginToClient = canLoginToClient; }
    public boolean isAllowConcurrentSessions() { return allowConcurrentSessions; }
    public void setAllowConcurrentSessions(boolean allowConcurrentSessions) { this.allowConcurrentSessions = allowConcurrentSessions; }
    public boolean isToggleItemAvailability() { return toggleItemAvailability; }
    public void setToggleItemAvailability(boolean toggleItemAvailability) { this.toggleItemAvailability = toggleItemAvailability; }
    public boolean isAdjustInventoryStock() { return adjustInventoryStock; }
    public void setAdjustInventoryStock(boolean adjustInventoryStock) { this.adjustInventoryStock = adjustInventoryStock; }
    public boolean isOpenCashDrawerAndCashFlow() { return openCashDrawerAndCashFlow; }
    public void setOpenCashDrawerAndCashFlow(boolean openCashDrawerAndCashFlow) { this.openCashDrawerAndCashFlow = openCashDrawerAndCashFlow; }
    public boolean isViewSalesReports() { return viewSalesReports; }
    public void setViewSalesReports(boolean viewSalesReports) { this.viewSalesReports = viewSalesReports; }
    public boolean isExportReports() { return exportReports; }
    public void setExportReports(boolean exportReports) { this.exportReports = exportReports; }
    public boolean isToggleStoreOpenClose() { return toggleStoreOpenClose; }
    public void setToggleStoreOpenClose(boolean toggleStoreOpenClose) { this.toggleStoreOpenClose = toggleStoreOpenClose; }
}
