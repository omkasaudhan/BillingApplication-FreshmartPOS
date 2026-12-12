import { useState } from 'react';
import { REPORT_TYPES, STORE_INFO } from '../data/groceryData';

export default function SideBar({
  isOpen,
  onClose,
  activeView,
  activeReport,
  onSelectView,
  onSelectReport,
  onCheckUpdates,
  onLogout,
  onOpenBillerAuth,
  billerName,
  billerSession,
}) {
  const [reportsExpanded, setReportsExpanded] = useState(false);

  const handleNav = (view) => {
    onSelectView(view);
    onClose();
  };

  const handleReportClick = (reportName) => {
    onSelectReport(reportName);
    onClose();
  };

  return (
    <>
      {isOpen && <div className="pos-sidebar-backdrop" onClick={onClose} />}
      <aside className={`pos-sidebar ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
        <nav className="pos-sidebar-scroll">
          <ul className="pos-sidebar-menu">
            <li>
              <button
                type="button"
                className={`pos-sidebar-item ${activeView === 'billing' ? 'active' : ''}`}
                onClick={() => handleNav('billing')}
              >
                <i className="bi bi-receipt"></i>
                <span>Billing</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`pos-sidebar-item ${activeView === 'operations' ? 'active' : ''}`}
                onClick={() => handleNav('operations')}
              >
                <i className="bi bi-grid-3x2-gap"></i>
                <span>Operations</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`pos-sidebar-item ${activeView === 'reports' ? 'active' : ''}`}
                onClick={() => setReportsExpanded((prev) => !prev)}
              >
                <i className="bi bi-graph-up"></i>
                <span className="flex-grow-1 text-start">Reports</span>
                <i className={`bi ${reportsExpanded ? 'bi-chevron-up' : 'bi-chevron-down'} pos-sidebar-chevron`}></i>
              </button>
              {reportsExpanded && (
                <ul className="pos-sidebar-submenu">
                  {REPORT_TYPES.map((reportName) => (
                    <li key={reportName}>
                      <button
                        type="button"
                        className={`pos-sidebar-subitem ${
                          activeView === 'reports' && activeReport === reportName ? 'active' : ''
                        }`}
                        onClick={() => handleReportClick(reportName)}
                      >
                        {reportName}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
            <li>
              <button
                type="button"
                className={`pos-sidebar-item ${activeView === 'live-view' ? 'active' : ''}`}
                onClick={() => handleNav('live-view')}
              >
                <i className="bi bi-broadcast"></i>
                <span>Live View</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`pos-sidebar-item ${activeView === 'inventory' ? 'active' : ''}`}
                onClick={() => handleNav('inventory')}
              >
                <i className="bi bi-boxes"></i>
                <span>Inventory</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`pos-sidebar-item ${activeView === 'settings' ? 'active' : ''}`}
                onClick={() => handleNav('settings')}
              >
                <i className="bi bi-gear"></i>
                <span>Settings</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className="pos-sidebar-item"
                onClick={() => {
                  onCheckUpdates();
                  onClose();
                }}
              >
                <i className="bi bi-arrow-repeat"></i>
                <span>Check Updates</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className="pos-sidebar-item"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
              >
                <i className="bi bi-box-arrow-right"></i>
                <span>Logout</span>
              </button>
            </li>
          </ul>
        </nav>

        <div className="pos-sidebar-footer">
          <div className="pos-sidebar-meta-row">
            <span>Ref ID : {STORE_INFO.refId}</span>
            <span>Version : {STORE_INFO.version}</span>
          </div>
          <div className="pos-sidebar-biller-row d-flex align-items-center justify-content-between gap-2">
            <span className="text-truncate">
              Biller : {billerSession?.fullName ? `${billerSession.fullName} (@${billerSession.username})` : billerName}
            </span>
            <button
              type="button"
              className="btn btn-outline-light btn-sm py-0 px-2"
              style={{ fontSize: '10px' }}
              onClick={() => {
                onClose();
                if (onOpenBillerAuth) onOpenBillerAuth();
              }}
            >
              Switch
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
