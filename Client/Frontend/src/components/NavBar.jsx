import { useState } from 'react';
import { STORE_INFO } from '../data/groceryData';

export default function NavBar({
  activeView,
  onNavigate,
  isSidebarOpen,
  onToggleSidebar,
  onNewOrder,
  onSearchBill,
  onSearchTokenOrBarcode,
  heldCount,
  alertCount,
  onOpenSupport,
  onOpenStoreInfo,
  onLogout,
  onOpenBillerAuth,
  storeOpen,
  billerName,
  billerSession,
  backendConnected,
  adminConnected,
}) {
  const [billQuery, setBillQuery] = useState('');
  const [tokenQuery, setTokenQuery] = useState('');

  const handleBillSubmit = (e) => {
    e.preventDefault();
    if (billQuery.trim()) {
      onSearchBill(billQuery.trim());
    }
  };

  const handleTokenSubmit = (e) => {
    e.preventDefault();
    if (tokenQuery.trim()) {
      onSearchTokenOrBarcode(tokenQuery.trim());
      setTokenQuery('');
    }
  };

  const navActions = [
    { id: 'item-toggle', label: 'Item On/Off', icon: 'bi-toggles', badge: 0 },
    { id: 'store', label: storeOpen ? 'Store Open' : 'Store Closed', icon: 'bi-shop', badge: 0, isStore: true },
    { id: 'live-view', label: 'Live View', icon: 'bi-broadcast', badge: 0 },
    { id: 'orders', label: 'Orders', icon: 'bi-receipt-cutoff', badge: 0 },
    { id: 'recents', label: 'Recent', icon: 'bi-file-text', badge: 0 },
    { id: 'hold', label: 'Hold', icon: 'bi-clock-history', badge: heldCount },
    { id: 'alerts', label: 'Alerts', icon: 'bi-bell', badge: alertCount },
    { id: 'logout', label: 'Logout', icon: 'bi-box-arrow-right', badge: 0, isLogout: true },
  ];

  return (
    <header className="pos-navbar-wrapper">
      <div className="pos-microbar d-none d-xl-flex align-items-center justify-content-between px-3">
        <span>
          <strong>{STORE_INFO.brandName}</strong> &nbsp;·&nbsp; {STORE_INFO.branch} &nbsp;—&nbsp; {STORE_INFO.platformSubtitle}
        </span>
        <span className="pos-microbar-right d-flex align-items-center gap-2">
          <span className={`badge ${backendConnected ? 'text-bg-success' : 'text-bg-secondary'}`} style={{ fontSize: '9.5px' }}>
            {backendConnected ? 'API Connected' : 'Local Demo Mode'}
          </span>
          {backendConnected && (
            <span className={`badge ${adminConnected ? 'text-bg-primary' : 'text-bg-warning text-dark'}`} style={{ fontSize: '9.5px' }}>
              {adminConnected ? 'Admin Policy Linked' : 'Admin Offline'}
            </span>
          )}
          <span>GSTIN: {STORE_INFO.gstin}</span>
          <span>|</span>
          <button
            type="button"
            className="btn btn-link btn-sm p-0 text-decoration-none text-dark"
            style={{ fontSize: '11px' }}
            onClick={onOpenBillerAuth}
            title="Login different biller or change biller name"
          >
            Cashier:{' '}
            <strong>
              {billerSession?.fullName
                ? `${billerSession.fullName} (@${billerSession.username})`
                : billerName || STORE_INFO.billerName}
            </strong>{' '}
            <span className="text-danger fw-semibold">(Switch)</span>
          </button>
        </span>
      </div>

      <nav className="pos-navbar d-flex align-items-center justify-content-between px-2 px-md-3">
        <div className="d-flex align-items-center gap-2 flex-nowrap">
          <button
            type="button"
            className={`pos-icon-btn ${isSidebarOpen ? 'active' : ''}`}
            onClick={onToggleSidebar}
            title="Toggle Navigation Menu"
            aria-label="Toggle Navigation Menu"
          >
            <i className="bi bi-list fs-4"></i>
          </button>

          <button
            type="button"
            className="pos-brand-btn d-flex align-items-center gap-2 border-0 bg-transparent p-0 me-1"
            onClick={() => onNavigate('billing')}
            title="Go to Billing Screen"
          >
            <span className="pos-brand-mark">
              <i className="bi bi-basket2-fill"></i>
            </span>
            <span className="pos-brand-text">
              <small>{STORE_INFO.brandName}</small>
              <strong>POS</strong>
            </span>
          </button>

          <button
            type="button"
            className="btn pos-btn-crimson pos-new-order-btn"
            onClick={onNewOrder}
          >
            New Order
          </button>

          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1 text-nowrap"
            style={{ height: 30, fontSize: '12px' }}
            onClick={onOpenBillerAuth}
            title="Login different biller or change biller name"
          >
            <i className="bi bi-person-badge text-danger"></i>
            <span className="d-none d-sm-inline fw-semibold">
              {billerSession?.fullName ? billerSession.fullName.split(' ')[0] : billerName || 'biller'}
            </span>
            <i className="bi bi-arrow-left-right text-muted" style={{ fontSize: '10px' }}></i>
          </button>

          <form className="pos-nav-search d-none d-md-flex" onSubmit={handleBillSubmit}>
            <i className="bi bi-search pos-nav-search-icon"></i>
            <input
              type="text"
              value={billQuery}
              onChange={(e) => setBillQuery(e.target.value)}
              placeholder="Bill No."
              aria-label="Search Bill Number"
            />
          </form>

          <form className="pos-nav-search d-none d-lg-flex" onSubmit={handleTokenSubmit}>
            <i className="bi bi-upc-scan pos-nav-search-icon"></i>
            <input
              type="text"
              value={tokenQuery}
              onChange={(e) => setTokenQuery(e.target.value)}
              placeholder="Token / Barcode"
              aria-label="Search Token or Scan Barcode"
            />
          </form>
        </div>

        <div className="d-flex align-items-center gap-1 gap-xl-2 min-w-0">
          <div className="pos-nav-actions d-flex align-items-center">
            {navActions.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`pos-nav-action-btn ${isActive ? 'active' : ''} ${item.isStore && !storeOpen ? 'store-closed' : ''}`}
                  onClick={() => {
                    if (item.isStore) {
                      onOpenStoreInfo();
                    } else if (item.isLogout) {
                      onLogout();
                    } else {
                      onNavigate(item.id);
                    }
                  }}
                >
                  <span className="position-relative d-inline-flex align-items-center justify-content-center">
                    <i className={`bi ${item.icon}`}></i>
                    {item.badge > 0 && (
                      <span className="pos-action-badge">{item.badge}</span>
                    )}
                  </span>
                  <span className="pos-nav-action-label">{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="pos-support-box d-none d-lg-flex flex-column align-items-end justify-content-center"
            onClick={onOpenSupport}
          >
            <span className="pos-support-phone">{STORE_INFO.supportPhone}</span>
            <span className="pos-support-link">
              Request Support <i className="bi bi-chevron-right"></i>
            </span>
          </button>
        </div>
      </nav>
    </header>
  );
}
