import { useState, useMemo } from 'react';

export default function OrdersView({
  orders,
  initialTab = 'all',
  initialQuery = '',
  onViewReceipt,
  onResumeOrder,
  onTogglePaid,
  onSettleOrder,
  onGoBilling,
}) {
  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState(initialQuery);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (tab === 'hold' && order.status !== 'Hold') return false;
      if (tab === 'recent' && order.status === 'Hold') return false;
      if (tab === 'delivery' && order.mode !== 'Delivery') return false;
      if (tab === 'pickup' && order.mode !== 'Pick Up') return false;
      if (!q) return true;
      return (
        order.billNo.toLowerCase().includes(q) ||
        order.tokenNo.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        (order.customerPhone || '').toLowerCase().includes(q) ||
        order.counter.toLowerCase().includes(q)
      );
    });
  }, [orders, tab, search]);

  const tabs = [
    { id: 'all', label: `All Orders (${orders.length})` },
    { id: 'recent', label: `Recent Bills (${orders.filter((o) => o.status !== 'Hold').length})` },
    { id: 'hold', label: `Held Bills (${orders.filter((o) => o.status === 'Hold').length})` },
    { id: 'delivery', label: 'Delivery' },
    { id: 'pickup', label: 'Pick Up' },
  ];

  return (
    <div className="pos-page-shell">
      <div className="pos-counter-topbar">
        <div className="d-flex align-items-center gap-3">
          <h4 className="mb-0 fw-semibold">
            {tab === 'hold' ? 'Held Bills' : tab === 'recent' ? 'Recent Bills' : 'Orders & Bills'}
          </h4>
        </div>

        <div className="d-flex align-items-center gap-2">
          <div className="input-group input-group-sm" style={{ width: 260 }}>
            <span className="input-group-text bg-white">
              <i className="bi bi-search"></i>
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Search Bill, Token, Customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="button" className="btn pos-btn-crimson btn-sm" onClick={onGoBilling}>
            + New Bill
          </button>
        </div>
      </div>

      <div className="pos-subtabs-bar">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`pos-subtab-btn ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="pos-ops-scroll">
        <div className="bg-white border rounded-2 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th>Bill / Token</th>
                  <th>Date &amp; Time</th>
                  <th>Mode / Counter</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th className="text-end">Total</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="text-center py-4 text-muted">
                      No matching orders found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((order) => (
                    <tr key={order.billNo}>
                      <td>
                        <div className="fw-bold">{order.billNo}</div>
                        <small className="text-muted">{order.tokenNo}</small>
                      </td>
                      <td>{order.date}</td>
                      <td>
                        <span className="badge text-bg-light border text-dark me-1">{order.mode}</span>
                        <small className="text-muted">{order.counter}</small>
                      </td>
                      <td>
                        <div>{order.customerName}</div>
                        {order.customerPhone && <small className="text-muted">{order.customerPhone}</small>}
                      </td>
                      <td>{order.items.length} items</td>
                      <td>
                        <span>{order.paymentMethod}</span>{' '}
                        <span className={`badge ${order.paid ? 'text-bg-success' : 'text-bg-warning text-dark'}`}>
                          {order.paid ? 'Paid' : 'Due'}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            order.status === 'Hold'
                              ? 'text-bg-warning text-dark'
                              : order.status === 'Completed'
                              ? 'text-bg-success'
                              : 'text-bg-secondary'
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td className="text-end fw-bold">₹{order.total.toFixed(2)}</td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm py-0 px-2"
                            onClick={() => onViewReceipt(order)}
                          >
                            <i className="bi bi-printer me-1"></i>Print
                          </button>
                          {order.status === 'Hold' && (
                            <button
                              type="button"
                              className="btn pos-btn-crimson btn-sm py-0 px-2"
                              onClick={() => onResumeOrder(order)}
                            >
                              Resume
                            </button>
                          )}
                          {!order.paid && order.status !== 'Hold' && (
                            <>
                              {onSettleOrder && (
                                <button
                                  type="button"
                                  className="btn pos-btn-crimson btn-sm py-0 px-2"
                                  onClick={() => onSettleOrder(order)}
                                >
                                  Settle
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-outline-success btn-sm py-0 px-2"
                                onClick={() => onTogglePaid(order.billNo)}
                              >
                                Mark Paid
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
