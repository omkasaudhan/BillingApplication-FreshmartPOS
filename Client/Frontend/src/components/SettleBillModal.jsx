import { useState } from 'react';

const PAYMENT_OPTIONS = [
  { id: 'Cash', label: 'Cash', icon: 'bi-cash-stack' },
  { id: 'Credit Card', label: 'Credit Card', icon: 'bi-credit-card-2-front' },
  { id: 'UPI', label: 'UPI', icon: 'bi-qr-code-scan' },
  { id: 'Part Payment', label: 'Part Payment', icon: 'bi-pie-chart' },
];

function normalizePaymentMethod(method) {
  if (!method || method === 'Not Paid') return 'Cash';
  if (method === 'Split' || method === 'Part Payment') return 'Part Payment';
  if (method === 'Card' || method === 'Credit Card') return 'Credit Card';
  if (method === 'UPI') return 'UPI';
  return 'Cash';
}

export default function SettleBillModal({
  counter,
  order,
  onClose,
  onConfirmSettle,
  onOpenInBilling,
  confirmLabel = 'Settle & Free Counter',
}) {
  const isAlreadyPaid = Boolean(order?.paid);
  const payable = Number(
    !isAlreadyPaid && order?.dueAmount != null && Number(order.dueAmount) > 0
      ? order.dueAmount
      : order?.total || 0
  );

  const initialMethod = normalizePaymentMethod(order?.paymentMethod);
  const hasSplitValues =
    Number(order?.splitCash || 0) + Number(order?.splitCard || 0) + Number(order?.splitUpi || 0) > 0;
  const prefillExistingSplit =
    hasSplitValues &&
    (isAlreadyPaid || Number(order?.dueAmount || 0) === 0 || Number(order?.paidAmount || 0) === 0);
  const defaultHalfCash = Math.floor(payable / 2);
  const defaultHalfCard = Number((payable - defaultHalfCash).toFixed(2));
  const initialPaidAmount =
    Number(order?.paidAmount || 0) > 0 ? Number(order.paidAmount) : payable;

  const [paymentMethod, setPaymentMethod] = useState(initialMethod);
  const [cashTendered, setCashTendered] = useState(String(initialPaidAmount));
  const [cardRef, setCardRef] = useState(
    initialMethod === 'Credit Card' || initialMethod === 'Part Payment'
      ? order?.paymentReference || ''
      : ''
  );
  const [upiRef, setUpiRef] = useState(
    initialMethod === 'UPI' ? order?.paymentReference || '' : ''
  );
  const [splitCash, setSplitCash] = useState(
    prefillExistingSplit ? String(Number(order?.splitCash || 0)) : String(defaultHalfCash)
  );
  const [splitCard, setSplitCard] = useState(
    prefillExistingSplit ? String(Number(order?.splitCard || 0)) : String(defaultHalfCard)
  );
  const [splitUpi, setSplitUpi] = useState(
    prefillExistingSplit ? String(Number(order?.splitUpi || 0)) : '0'
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!order) return null;

  const cashNum = Math.max(0, Number(splitCash) || 0);
  const cardNum = Math.max(0, Number(splitCard) || 0);
  const upiNum = Math.max(0, Number(splitUpi) || 0);
  const partPaidTotal = Number((cashNum + cardNum + upiNum).toFixed(2));
  const remainingDue = Math.max(0, Number((payable - partPaidTotal).toFixed(2)));
  const cashChange = Math.max(0, Number(((Number(cashTendered) || 0) - payable).toFixed(2)));

  const fillRemaining = (field) => {
    if (field === 'cash') {
      setSplitCash(String(Math.max(0, Number((payable - cardNum - upiNum).toFixed(2)))));
    } else if (field === 'card') {
      setSplitCard(String(Math.max(0, Number((payable - cashNum - upiNum).toFixed(2)))));
    } else {
      setSplitUpi(String(Math.max(0, Number((payable - cashNum - cardNum).toFixed(2)))));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    let payload;
    if (paymentMethod === 'Part Payment') {
      if (partPaidTotal <= 0) {
        setErrorMsg('Enter at least one positive amount for Part Payment.');
        return;
      }
      payload = {
        paymentMethod: 'Part Payment',
        splitCash: cashNum,
        splitCard: cardNum,
        splitUpi: upiNum,
        paidAmount: partPaidTotal,
        paymentReference: cardRef.trim() || upiRef.trim() || null,
      };
    } else {
      const ref =
        paymentMethod === 'Credit Card'
          ? cardRef.trim() || 'Credit Card POS'
          : paymentMethod === 'UPI'
          ? upiRef.trim() || 'UPI QR'
          : null;
      payload = {
        paymentMethod,
        splitCash: null,
        splitCard: null,
        splitUpi: null,
        paidAmount: payable,
        paymentReference: ref,
      };
    }

    setSubmitting(true);
    try {
      await onConfirmSettle(order.billNo, payload);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to settle bill.');
      setSubmitting(false);
    }
  };

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div
        className="pos-modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={`Settle Bill ${order.billNo}`}
        style={{ maxWidth: 560 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pos-modal-header">
          <div>
            <h6 className="mb-0 fw-bold">
              Settle Bill &mdash; {counter?.name || order.counter} ({order.billNo})
            </h6>
            <small className="text-muted">
              {order.customerName}
              {order.customerPhone ? ` (${order.customerPhone})` : ''} &middot; {order.mode}
            </small>
          </div>
          <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
        </div>

        <form onSubmit={handleSubmit}>
          <div className="pos-modal-body d-flex flex-column gap-3">
            {isAlreadyPaid && (
              <div className="alert alert-success py-2 px-3 small mb-0 d-flex align-items-center gap-2">
                <i className="bi bi-check-circle-fill"></i>
                <span>
                  Payment details prefilled from paid bill <strong>{order.billNo}</strong> (
                  {initialMethod} &middot; ₹{initialPaidAmount.toFixed(2)}). Confirm or update
                  before freeing counter.
                </span>
              </div>
            )}

            {/* Compact Bill Items & Payable Summary */}
            <div className="pos-settle-summary">
              <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-2">
                <span className="small fw-semibold text-secondary">
                  Items ({order.items?.length || 0}) &middot; Status: {order.status}
                </span>
                <span className="fs-5 fw-bold text-dark">
                  {isAlreadyPaid
                    ? `Bill Total: ₹${payable.toFixed(2)}`
                    : `Payable: ₹${payable.toFixed(2)}`}
                </span>
              </div>

              <div className="pos-settle-items-list">
                {(order.items || []).map((item) => (
                  <div key={item.id} className="d-flex justify-content-between small py-1 border-bottom border-light">
                    <span>
                      {item.name} <span className="text-muted">&times; {item.qty}</span>
                    </span>
                    <span className="fw-semibold">₹{(Number(item.price) * Number(item.qty)).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="d-flex justify-content-between small text-muted pt-2">
                <span>
                  Subtotal: ₹{Number(order.subtotal).toFixed(2)} &middot; GST: ₹{Number(order.gstTotal).toFixed(2)}
                </span>
                {isAlreadyPaid ? (
                  <span className="text-success fw-semibold">
                    Paid ({initialMethod}): ₹{initialPaidAmount.toFixed(2)}
                  </span>
                ) : Number(order.paidAmount || 0) > 0 && Number(order.dueAmount || 0) > 0 ? (
                  <span className="text-success fw-semibold">
                    Already Paid: ₹{Number(order.paidAmount).toFixed(2)}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Payment Option Selector */}
            <div>
              <label className="form-label small fw-bold mb-2">Select Payment Option</label>
              <div className="pos-settle-methods">
                {PAYMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`pos-settle-method-btn ${paymentMethod === opt.id ? 'active' : ''}`}
                    onClick={() => setPaymentMethod(opt.id)}
                  >
                    <i className={`bi ${opt.icon}`}></i>
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Method Specific Inputs */}
            {paymentMethod === 'Cash' && (
              <div className="bg-light border rounded-2 p-3">
                <div className="row g-2 align-items-center">
                  <div className="col-6">
                    <label className="form-label small fw-semibold mb-1">Cash Tendered (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-control form-control-sm"
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-semibold mb-1">Change to Return</label>
                    <div className="form-control form-control-sm bg-white fw-bold text-success">
                      ₹{cashChange.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'Credit Card' && (
              <div className="bg-light border rounded-2 p-3">
                <label className="form-label small fw-semibold mb-1">
                  Credit Card Last 4 Digits / Approval Code (Optional)
                </label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="e.g., VISA **** 4821 / AUTH 99412"
                  value={cardRef}
                  onChange={(e) => setCardRef(e.target.value)}
                />
              </div>
            )}

            {paymentMethod === 'UPI' && (
              <div className="bg-light border rounded-2 p-3">
                <label className="form-label small fw-semibold mb-1">UPI Transaction Ref (Optional)</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="e.g., UPI Ref #432198..."
                  value={upiRef}
                  onChange={(e) => setUpiRef(e.target.value)}
                />
              </div>
            )}

            {paymentMethod === 'Part Payment' && (
              <div className="bg-light border rounded-2 p-3 d-flex flex-column gap-2">
                <div className="row g-2">
                  <div className="col-4">
                    <label className="form-label small fw-semibold mb-1">Cash (₹)</label>
                    <div className="input-group input-group-sm">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="form-control"
                        value={splitCash}
                        onChange={(e) => setSplitCash(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => fillRemaining('cash')}
                        title="Fill remaining balance"
                      >
                        Fill
                      </button>
                    </div>
                  </div>
                  <div className="col-4">
                    <label className="form-label small fw-semibold mb-1">Credit Card (₹)</label>
                    <div className="input-group input-group-sm">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="form-control"
                        value={splitCard}
                        onChange={(e) => setSplitCard(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => fillRemaining('card')}
                        title="Fill remaining balance"
                      >
                        Fill
                      </button>
                    </div>
                  </div>
                  <div className="col-4">
                    <label className="form-label small fw-semibold mb-1">UPI (₹)</label>
                    <div className="input-group input-group-sm">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="form-control"
                        value={splitUpi}
                        onChange={(e) => setSplitUpi(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => fillRemaining('upi')}
                        title="Fill remaining balance"
                      >
                        Fill
                      </button>
                    </div>
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-center small pt-1">
                  <span>
                    Paying Now: <strong className="text-dark">₹{partPaidTotal.toFixed(2)}</strong>
                  </span>
                  <span className={remainingDue === 0 ? 'text-success fw-bold' : 'text-warning fw-bold'}>
                    {remainingDue === 0
                      ? 'Full Settlement (₹0.00 Due)'
                      : `Balance Remaining: ₹${remainingDue.toFixed(2)} (Partial)`}
                  </span>
                </div>
              </div>
            )}

            {errorMsg && <div className="alert alert-danger py-2 px-3 small mb-0">{errorMsg}</div>}
          </div>

          <div className="pos-modal-footer justify-content-between">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={() => onOpenInBilling(counter, order)}
            >
              <i className="bi bi-pencil-square me-1"></i> Open in Billing
            </button>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn pos-btn-crimson btn-sm px-3" disabled={submitting}>
                <i className="bi bi-check2-circle me-1"></i>
                {submitting ? 'Saving...' : confirmLabel}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
