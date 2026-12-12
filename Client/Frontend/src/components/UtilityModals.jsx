import { useState } from 'react';
import { STORE_INFO } from '../data/groceryData';

export function AlertsView({ items, orders, onGoInventory, onGoOrders }) {
  const lowStock = items.filter((i) => i.stock <= i.minStock);
  const dueBills = orders.filter((o) => !o.paid && o.status !== 'Hold');

  return (
    <div className="pos-page-shell">
      <div className="pos-counter-topbar">
        <h4 className="mb-0 fw-semibold">Store Alerts &amp; Notifications</h4>
      </div>
      <div className="pos-ops-scroll">
        <div className="row g-3">
          <div className="col-md-6">
            <div className="bg-white border rounded-2 p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0 text-danger">
                  <i className="bi bi-exclamation-triangle-fill me-2"></i>
                  Low Stock Grocery Alerts ({lowStock.length})
                </h6>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onGoInventory}>
                  Manage Stock
                </button>
              </div>
              {lowStock.length === 0 ? (
                <p className="text-muted small">All inventory levels are healthy.</p>
              ) : (
                <ul className="list-group list-group-flush small">
                  {lowStock.map((item) => (
                    <li key={item.id} className="list-group-item d-flex justify-content-between px-0">
                      <span>
                        <strong>{item.name}</strong> ({item.unit}) &middot; {item.category}
                      </span>
                      <span className="badge text-bg-danger">Only {item.stock} left</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="col-md-6">
            <div className="bg-white border rounded-2 p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0 text-warning">
                  <i className="bi bi-cash-coin me-2"></i>
                  Pending Payment / Printed Bills ({dueBills.length})
                </h6>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onGoOrders}>
                  View Orders
                </button>
              </div>
              {dueBills.length === 0 ? (
                <p className="text-muted small">No unpaid bills pending settlement.</p>
              ) : (
                <ul className="list-group list-group-flush small">
                  {dueBills.map((order) => (
                    <li key={order.billNo} className="list-group-item d-flex justify-content-between px-0">
                      <span>
                        <strong>{order.billNo}</strong> &middot; {order.customerName} ({order.counter})
                      </span>
                      <span className="fw-bold text-danger">₹{Number(order.total).toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsView({
  billerName,
  setBillerName,
  storeOpen,
  setStoreOpen,
  showBanner,
  setShowBanner,
  onSaveSettings,
  onOpenBillerAuth,
}) {
  const [savedMsg, setSavedMsg] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    if (onSaveSettings) {
      await onSaveSettings({ billerName, storeOpen, showBanner });
    }
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  };

  return (
    <div className="pos-page-shell">
      <div className="pos-counter-topbar">
        <h4 className="mb-0 fw-semibold">POS Settings</h4>
      </div>
      <div className="pos-ops-scroll">
        <div className="bg-white border rounded-2 p-4" style={{ maxWidth: 640 }}>
          <form onSubmit={handleSave} className="d-flex flex-column gap-3">
            <div>
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label className="form-label small fw-semibold mb-0">
                  Active Cashier / Biller Name
                </label>
                {onOpenBillerAuth && (
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm py-0 px-2"
                    style={{ fontSize: '11px' }}
                    onClick={onOpenBillerAuth}
                  >
                    <i className="bi bi-person-badge me-1"></i>Login / Switch Biller
                  </button>
                )}
              </div>
              <input
                type="text"
                className="form-control form-control-sm"
                value={billerName}
                onChange={(e) => setBillerName(e.target.value)}
              />
            </div>

            <div className="row g-2">
              <div className="col-6">
                <label className="form-label small fw-semibold">Store Branch</label>
                <input type="text" className="form-control form-control-sm" value={STORE_INFO.branch} disabled />
              </div>
              <div className="col-6">
                <label className="form-label small fw-semibold">GSTIN</label>
                <input type="text" className="form-control form-control-sm" value={STORE_INFO.gstin} disabled />
              </div>
            </div>

            <div className="form-check form-switch">
              <input
                className="form-check-input"
                type="checkbox"
                id="storeOpenSwitch"
                checked={storeOpen}
                onChange={(e) => setStoreOpen(e.target.checked)}
              />
              <label className="form-check-label small fw-semibold" htmlFor="storeOpenSwitch">
                Store Accepting Walk-In &amp; Online Orders
              </label>
            </div>

            <div className="form-check form-switch">
              <input
                className="form-check-input"
                type="checkbox"
                id="bannerSwitch"
                checked={showBanner}
                onChange={(e) => setShowBanner(e.target.checked)}
              />
              <label className="form-check-label small fw-semibold" htmlFor="bannerSwitch">
                Show Top POS Status Notification Banner
              </label>
            </div>

            <div className="d-flex align-items-center gap-3 pt-2">
              <button type="submit" className="btn pos-btn-crimson btn-sm px-4">
                Save Settings
              </button>
              {savedMsg && <span className="text-success small fw-semibold">Settings updated!</span>}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function formatEntryTime(entry) {
  if (entry.time) return entry.time;
  if (entry.createdAt) {
    const dt = new Date(entry.createdAt);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  }
  return '';
}

export function UtilityModal({ modalData, onClose, customers, cashEntries = [], onAddCashEntry }) {
  const [entryType, setEntryType] = useState('Expense');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryNote, setEntryNote] = useState('');

  if (!modalData) return null;

  const handleSubmitCash = async (e) => {
    e.preventDefault();
    const num = Number(entryAmount);
    if (!num) return;
    await onAddCashEntry({
      type: entryType,
      amount: num,
      note: entryNote || entryType,
    });
    setEntryAmount('');
    setEntryNote('');
  };

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div
        className="pos-modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={modalData.title}
        style={{ maxWidth: 540 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pos-modal-header">
          <h6 className="mb-0 fw-bold">{modalData.title}</h6>
          <button type="button" className="btn-close" onClick={onClose} />
        </div>

        <div className="pos-modal-body">
          {modalData.type === 'support' && (
            <div className="small">
              <p className="mb-2">
                <strong>24×7 Grocery POS Helpdesk:</strong> {STORE_INFO.supportPhone}
              </p>
              <p className="mb-2">
                <strong>Terminal Ref ID:</strong> {STORE_INFO.refId} &middot; <strong>Version:</strong> {STORE_INFO.version}
              </p>
              <div className="alert alert-light border small mb-0">
                Support ticket queue is online. Barcode scanner, thermal printer (80mm), and GST sync are healthy.
              </div>
            </div>
          )}

          {modalData.type === 'cash-flow' && (
            <div>
              <form onSubmit={handleSubmitCash} className="row g-2 mb-3">
                <div className="col-4">
                  <select className="form-select form-select-sm" value={entryType} onChange={(e) => setEntryType(e.target.value)}>
                    <option value="Expense">Expense</option>
                    <option value="Withdrawal">Withdrawal</option>
                    <option value="Cash Top-Up">Cash Top-Up</option>
                  </select>
                </div>
                <div className="col-3">
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    placeholder="Amount"
                    value={entryAmount}
                    onChange={(e) => setEntryAmount(e.target.value)}
                  />
                </div>
                <div className="col-5 d-flex gap-1">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Reason..."
                    value={entryNote}
                    onChange={(e) => setEntryNote(e.target.value)}
                  />
                  <button type="submit" className="btn pos-btn-crimson btn-sm">
                    Add
                  </button>
                </div>
              </form>

              <ul className="list-group list-group-flush small">
                {cashEntries.map((ce) => {
                  const amt = Number(ce.amount);
                  return (
                    <li key={ce.id} className="list-group-item d-flex justify-content-between px-0">
                      <span>
                        <strong>{ce.type}</strong> — {ce.note} <small className="text-muted">({formatEntryTime(ce)})</small>
                      </span>
                      <span className={amt >= 0 ? 'text-success fw-bold' : 'text-danger fw-bold'}>
                        {amt >= 0 ? `+₹${amt}` : `−₹${Math.abs(amt)}`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {modalData.type === 'customers' && (
            <table className="table table-sm small mb-0">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th className="text-end">Loyalty Pts</th>
                  <th className="text-end">Credit Due</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="fw-semibold">{c.name}</td>
                    <td>{c.phone || '—'}</td>
                    <td className="text-end">{c.loyaltyPoints}</td>
                    <td className={`text-end fw-bold ${Number(c.dueAmount) > 0 ? 'text-danger' : 'text-success'}`}>
                      ₹{c.dueAmount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {modalData.type === 'info' && (
            <p className="small mb-0 text-secondary">{modalData.message}</p>
          )}
        </div>

        <div className="pos-modal-footer">
          <button type="button" className="btn pos-btn-crimson btn-sm" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
