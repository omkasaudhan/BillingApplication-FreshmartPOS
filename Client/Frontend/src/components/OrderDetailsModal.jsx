import { useState, useMemo } from 'react';
import PosSelect from './PosSelect';

function formatMoney(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function OrderDetailsModal({
  order,
  items = [],
  customers = [],
  initialMode = 'view',
  onClose,
  onSaveOrderDetails,
  onOpenPaymentUpdate,
  onViewReceipt,
}) {
  const matchedCustomer =
    customers.find(
      (c) =>
        (order?.customerPhone && c.phone === order.customerPhone) ||
        c.name === order?.customerName
    ) ||
    customers[0] || { id: 'C01', name: order?.customerName || 'Walk-in Customer' };

  const [modalMode, setModalMode] = useState(initialMode);
  const [draftItems, setDraftItems] = useState(() =>
    (order?.items || []).map((line) => ({
      id: line.id,
      name: line.name,
      unit: line.unit,
      price: Number(line.price || 0),
      gstRate: Number(line.gstRate || 0),
      qty: Number(line.qty || 1),
    }))
  );
  const [orderMode, setOrderMode] = useState(order?.mode || 'Walk-In');
  const [customerId, setCustomerId] = useState(matchedCustomer?.id || 'C01');
  const [discountValue, setDiscountValue] = useState(String(Number(order?.discount || 0)));
  const [note, setNote] = useState(order?.note || '');
  const [itemSearch, setItemSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const catalogMatches = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return items
      .filter((it) => it.available)
      .filter(
        (it) =>
          !q ||
          it.name.toLowerCase().includes(q) ||
          it.category.toLowerCase().includes(q) ||
          (it.barcode || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [items, itemSearch]);

  const computedTotals = useMemo(() => {
    let subtotal = 0;
    let gstTotal = 0;
    draftItems.forEach((line) => {
      const sub = Number(line.price) * Number(line.qty);
      const gst = (sub * Number(line.gstRate || 0)) / 100;
      subtotal += sub;
      gstTotal += gst;
    });
    const rawDisc = Math.max(0, Number(discountValue) || 0);
    const discount = Math.min(subtotal, rawDisc);
    const deliveryFee = orderMode === 'Delivery' && subtotal > 0 && subtotal < 500 ? 30 : 0;
    const grandTotal = Math.round(Math.max(0, subtotal - discount + gstTotal + deliveryFee));
    return {
      subtotal: Number(subtotal.toFixed(2)),
      discount: Number(discount.toFixed(2)),
      gstTotal: Number(gstTotal.toFixed(2)),
      deliveryFee,
      grandTotal,
    };
  }, [draftItems, discountValue, orderMode]);

  if (!order) return null;

  const isEditing = modalMode === 'edit';

  const handleQtyChange = (itemId, nextQty) => {
    const cleanQty = Number(Number(nextQty).toFixed(2));
    if (cleanQty <= 0) {
      setDraftItems((prev) => prev.filter((l) => l.id !== itemId));
      return;
    }
    setDraftItems((prev) => prev.map((l) => (l.id === itemId ? { ...l, qty: cleanQty } : l)));
  };

  const handleAddCatalogItem = (product) => {
    setErrorMsg('');
    setDraftItems((prev) => {
      const existing = prev.find((l) => l.id === product.id);
      if (existing) {
        return prev.map((l) =>
          l.id === product.id
            ? { ...l, qty: Number((l.qty + (product.isWeighted ? 0.5 : 1)).toFixed(2)) }
            : l
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          unit: product.unit,
          price: Number(product.price),
          gstRate: Number(product.gstRate || 0),
          qty: 1,
        },
      ];
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (draftItems.length === 0) {
      setErrorMsg('An order must contain at least one item.');
      return;
    }
    setSaving(true);
    try {
      await onSaveOrderDetails(order.billNo, {
        mode: orderMode,
        customerId,
        discountType: 'flat',
        discountValue: computedTotals.discount,
        note: note.trim(),
        items: draftItems.map((l) => ({ productId: l.id, qty: l.qty })),
      });
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to save order details.');
      setSaving(false);
    }
  };

  const customerOptions = (customers.length > 0 ? customers : [matchedCustomer]).map((c) => ({
    value: c.id,
    label: c.phone ? `${c.name} (${c.phone})` : c.name,
  }));

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div
        className="pos-modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={`Order Details ${order.billNo}`}
        style={{ maxWidth: 680 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pos-modal-header">
          <div>
            <div className="d-flex align-items-center gap-2">
              <h6 className="mb-0 fw-bold">
                {isEditing ? 'Edit Order Details' : 'Order Details'} &mdash; {order.billNo}
              </h6>
              <span
                className={`badge ${
                  order.status === 'Completed'
                    ? 'text-bg-success'
                    : order.status === 'Token Issued'
                    ? 'text-bg-primary'
                    : 'text-bg-secondary'
                }`}
              >
                {order.status}
              </span>
            </div>
            <small className="text-muted">
              Token {order.tokenNo} &middot; {order.date} &middot; {order.counter}
            </small>
          </div>

          <div className="d-flex align-items-center gap-2">
            {!isEditing && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm py-0 px-2"
                onClick={() => setModalMode('edit')}
              >
                <i className="bi bi-pencil-square me-1"></i> Edit Order
              </button>
            )}
            <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div className="pos-modal-body d-flex flex-column gap-3">
            {/* Customer, Channel & Payment Summary Strip */}
            <div className="row g-2">
              <div className="col-md-7">
                <div className="bg-light border rounded-2 p-2 h-100">
                  {isEditing ? (
                    <div className="d-flex flex-column gap-2">
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <span className="small fw-semibold text-secondary">Order Channel</span>
                        <div className="btn-group btn-group-sm" role="group" aria-label="Edit order mode">
                          {['Walk-In', 'Pick Up', 'Delivery'].map((m) => (
                            <button
                              key={m}
                              type="button"
                              className={`btn ${
                                orderMode === m ? 'pos-btn-crimson' : 'btn-outline-secondary'
                              }`}
                              onClick={() => setOrderMode(m)}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <span className="small fw-semibold text-secondary">Customer</span>
                        <PosSelect
                          ariaLabel="Order Customer"
                          value={customerId}
                          options={customerOptions}
                          onChange={(val) => setCustomerId(val)}
                          align="right"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="small">
                      <div className="text-muted mb-1">Customer &amp; Channel</div>
                      <div className="fw-bold text-dark">
                        {order.customerName}
                        {order.customerPhone ? ` (${order.customerPhone})` : ''}
                      </div>
                      <div className="text-secondary mt-1">
                        Mode: <span className="fw-semibold">{order.mode}</span> &middot; Counter:{' '}
                        <span className="fw-semibold">{order.counter}</span>
                      </div>
                      {order.note && (
                        <div className="text-muted mt-1">
                          <strong>Note:</strong> {order.note}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="col-md-5">
                <div className="bg-light border rounded-2 p-2 h-100 d-flex flex-column justify-content-between">
                  <div className="small">
                    <div className="text-muted mb-1">Payment Option</div>
                    <div className="d-flex align-items-center gap-2">
                      <span className="fw-bold text-dark">{order.paymentMethod}</span>
                      <span
                        className={`badge ${
                          order.paid ? 'text-bg-success' : 'text-bg-warning text-dark'
                        }`}
                      >
                        {order.paid
                          ? 'Paid'
                          : Number(order.dueAmount || 0) > 0
                          ? `Due ₹${Number(order.dueAmount).toFixed(0)}`
                          : 'Unpaid'}
                      </span>
                    </div>
                    {order.paymentReference && (
                      <div className="text-muted mt-1">Ref: {order.paymentReference}</div>
                    )}
                    {(Number(order.splitCash || 0) > 0 ||
                      Number(order.splitCard || 0) > 0 ||
                      Number(order.splitUpi || 0) > 0) && (
                      <div className="text-muted mt-1" style={{ fontSize: 11 }}>
                        Cash ₹{Number(order.splitCash || 0)} &middot; Card ₹
                        {Number(order.splitCard || 0)} &middot; UPI ₹{Number(order.splitUpi || 0)}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm mt-2 py-1"
                    onClick={() => onOpenPaymentUpdate(order)}
                  >
                    <i className="bi bi-credit-card me-1"></i> Update Payment Option
                  </button>
                </div>
              </div>
            </div>

            {/* Order Items List Table */}
            <div className="border rounded-2 overflow-hidden">
              <div className="bg-light px-3 py-2 border-bottom d-flex justify-content-between align-items-center">
                <span className="small fw-bold text-dark">
                  Order Items ({isEditing ? draftItems.length : order.items?.length || 0})
                </span>
                {isEditing && (
                  <span className="small text-muted">Adjust quantities, add products, or remove items</span>
                )}
              </div>

              <div className="table-responsive" style={{ maxHeight: 210 }}>
                <table className="table table-sm align-middle mb-0 small">
                  <thead className="table-light">
                    <tr>
                      <th>Item</th>
                      <th className="text-end">Rate</th>
                      <th className="text-center">Qty</th>
                      <th className="text-end">Line Total</th>
                      {isEditing && <th className="text-end" style={{ width: 42 }}></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {(isEditing ? draftItems : order.items || []).map((line) => (
                      <tr key={line.id}>
                        <td>
                          <div className="fw-semibold text-dark">{line.name}</div>
                          <div className="text-muted" style={{ fontSize: 11 }}>
                            {line.unit} &middot; GST {line.gstRate}%
                          </div>
                        </td>
                        <td className="text-end pos-num">{formatMoney(line.price)}</td>
                        <td className="text-center">
                          {isEditing ? (
                            <div className="pos-qty-stepper">
                              <button
                                type="button"
                                onClick={() => handleQtyChange(line.id, Number(line.qty) - 1)}
                                aria-label={`Decrease ${line.name}`}
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min="0.25"
                                step="0.25"
                                aria-label={`Quantity ${line.name}`}
                                value={line.qty}
                                onChange={(e) => handleQtyChange(line.id, e.target.value)}
                              />
                              <button
                                type="button"
                                onClick={() => handleQtyChange(line.id, Number(line.qty) + 1)}
                                aria-label={`Increase ${line.name}`}
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <span className="fw-semibold pos-num">{line.qty}</span>
                          )}
                        </td>
                        <td className="text-end fw-bold pos-num">
                          {formatMoney(Number(line.price) * Number(line.qty))}
                        </td>
                        {isEditing && (
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-link btn-sm text-danger p-0"
                              onClick={() =>
                                setDraftItems((prev) => prev.filter((l) => l.id !== line.id))
                              }
                              title="Remove item"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quick Add Catalog Product in Edit Mode */}
            {isEditing && (
              <div className="bg-light border rounded-2 p-2">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                  <span className="small fw-semibold text-secondary">Add Product to Order</span>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    style={{ maxWidth: 240 }}
                    placeholder="Search item or barcode..."
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                  />
                </div>
                <div className="d-flex flex-wrap gap-1">
                  {catalogMatches.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      className="btn btn-outline-secondary btn-sm py-0 px-2"
                      onClick={() => handleAddCatalogItem(prod)}
                    >
                      + {prod.name} (₹{prod.price})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Discount, Note & Recalculated Totals */}
            <div className="pos-settle-summary">
              {isEditing && (
                <div className="row g-2 mb-2 pb-2 border-bottom">
                  <div className="col-sm-4">
                    <label className="form-label small fw-semibold mb-1">Flat Discount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      className="form-control form-control-sm"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                    />
                  </div>
                  <div className="col-sm-8">
                    <label className="form-label small fw-semibold mb-1">Order Note</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Optional delivery or packing note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="d-flex flex-wrap justify-content-between align-items-center small text-muted gap-2">
                <span>
                  Subtotal:{' '}
                  <strong>
                    {formatMoney(isEditing ? computedTotals.subtotal : order.subtotal)}
                  </strong>{' '}
                  &middot; Discount:{' '}
                  <strong>
                    {formatMoney(isEditing ? computedTotals.discount : order.discount)}
                  </strong>{' '}
                  &middot; GST:{' '}
                  <strong>
                    {formatMoney(isEditing ? computedTotals.gstTotal : order.gstTotal)}
                  </strong>
                </span>
                <span className="fs-6 fw-bold text-dark">
                  Total:{' '}
                  <span className="text-danger">
                    {formatMoney(isEditing ? computedTotals.grandTotal : order.total)}
                  </span>
                </span>
              </div>
            </div>

            {errorMsg && <div className="alert alert-danger py-2 px-3 small mb-0">{errorMsg}</div>}
          </div>

          <div className="pos-modal-footer justify-content-between">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => onViewReceipt(order)}
            >
              <i className="bi bi-printer me-1"></i> Print Receipt
            </button>

            <div className="d-flex gap-2">
              {isEditing ? (
                <>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => {
                      if (initialMode === 'edit') {
                        onClose();
                      } else {
                        setModalMode('view');
                      }
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn pos-btn-crimson btn-sm px-3" disabled={saving}>
                    <i className="bi bi-check2-circle me-1"></i>
                    {saving ? 'Saving...' : 'Save Order Changes'}
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onClose}>
                    Close
                  </button>
                  <button
                    type="button"
                    className="btn pos-btn-crimson btn-sm px-3"
                    onClick={() => setModalMode('edit')}
                  >
                    <i className="bi bi-pencil-square me-1"></i> Edit Items / Details
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
