import { useState } from 'react';
import { STORE_INFO } from '../data/groceryData';

export default function ReceiptModal({
  bill,
  mode,
  isReprint = false,
  onReprintBill,
  onClose,
}) {
  const [ebillSent, setEbillSent] = useState(false);
  const [reprintMeta, setReprintMeta] = useState(null);
  const [printing, setPrinting] = useState(false);

  if (!bill) return null;

  const isToken = mode === 'token' || mode === 'token-print';
  const isEBill = mode === 'save-ebill';

  const handlePrint = async () => {
    if (isReprint && !isToken && onReprintBill) {
      setPrinting(true);
      try {
        const res = await onReprintBill(bill);
        if (res) {
          setReprintMeta(res);
          setTimeout(() => window.print(), 80);
        }
      } finally {
        setPrinting(false);
      }
      return;
    }
    window.print();
  };

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div
        className="pos-modal-card pos-receipt-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Tax Invoice Receipt"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pos-modal-header">
          <h6 className="mb-0 fw-bold">
            {isToken
              ? `Packing / Pickup Token — ${bill.tokenNo}`
              : isEBill
              ? `Digital E-Bill — ${bill.billNo}`
              : `Tax Invoice — ${bill.billNo}`}
          </h6>
          <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
        </div>

        <div className="pos-modal-body d-flex flex-column align-items-center" style={{ backgroundColor: '#eef2f7' }}>
          {isEBill && (
            <div className="alert alert-success w-100 py-2 px-3 small d-flex justify-content-between align-items-center mb-3">
              <span>
                <i className="bi bi-whatsapp me-2"></i>
                {ebillSent
                  ? `E-Bill link sent to ${bill.customerPhone || bill.customerName || 'customer'}!`
                  : `Ready to send digital E-Bill to ${bill.customerPhone || 'walk-in mobile'}`}
              </span>
              {!ebillSent && (
                <button
                  type="button"
                  className="btn btn-sm btn-success"
                  onClick={() => setEbillSent(true)}
                >
                  Send E-Bill
                </button>
              )}
            </div>
          )}

          <div className="pos-thermal-receipt">
            <div className="pos-receipt-header text-center">
              <div className="pos-receipt-brand">{STORE_INFO.brandName} SUPERMARKET</div>
              <div className="pos-receipt-sub">{STORE_INFO.address}</div>
              <div className="pos-receipt-sub">GSTIN: {STORE_INFO.gstin}</div>
              <div className="pos-receipt-sub">Helpline: {STORE_INFO.supportPhone}</div>
              <div className="pos-receipt-badge">
                {isToken ? 'PACKING / PICKUP TOKEN' : 'TAX INVOICE'}
              </div>
              {reprintMeta?.duplicateWatermarkRequired && (
                <div className="badge text-bg-danger mt-1">
                  DUPLICATE COPY &middot; REPRINT #{reprintMeta.reprintCount}
                </div>
              )}
            </div>

            <div className="pos-receipt-meta">
              <div>
                <span>{isToken ? 'Token:' : 'Bill No:'}</span> <strong>{isToken ? bill.tokenNo : bill.billNo}</strong>
              </div>
              <div>
                <span>Date:</span> {bill.date}
              </div>
              <div>
                <span>Counter:</span> {bill.counter} ({bill.mode})
              </div>
              <div>
                <span>Customer:</span> {bill.customerName}
                {bill.customerPhone ? ` (${bill.customerPhone})` : ''}
              </div>
            </div>

            <table className="pos-receipt-table">
              <thead>
                <tr>
                  <th className="pos-receipt-col-item">Item</th>
                  <th className="pos-receipt-col-qty text-center">Qty</th>
                  <th className="pos-receipt-col-rate text-end">Rate</th>
                  <th className="pos-receipt-col-amt text-end">Amt</th>
                </tr>
              </thead>
              <tbody>
                {bill.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div>{item.name}</div>
                      <span className="pos-receipt-item-sub">
                        {item.unit} · GST {item.gstRate}%
                      </span>
                    </td>
                    <td className="text-center">{item.qty}</td>
                    <td className="text-end">₹{item.price}</td>
                    <td className="text-end">₹{(item.price * item.qty).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!isToken && (
              <div className="pos-receipt-totals">
                <div>
                  <span>Subtotal</span>
                  <span>₹{bill.subtotal.toFixed(2)}</span>
                </div>
                {bill.discount > 0 && (
                  <div>
                    <span>Discount</span>
                    <span>−₹{bill.discount.toFixed(2)}</span>
                  </div>
                )}
                <div>
                  <span>Total GST (CGST+SGST)</span>
                  <span>₹{bill.gstTotal.toFixed(2)}</span>
                </div>
                <div className="pos-receipt-grand">
                  <span>GRAND TOTAL</span>
                  <span>₹{bill.total.toFixed(2)}</span>
                </div>
                <div className="pos-receipt-payment-note">
                  Payment: {bill.paymentMethod} ({bill.paid ? 'PAID' : Number(bill.dueAmount || 0) > 0 && Number(bill.paidAmount || 0) > 0 ? `PARTIAL · DUE ₹${Number(bill.dueAmount).toFixed(2)}` : 'DUE'})
                </div>
                {bill.paymentReference && (
                  <div className="pos-receipt-payment-note">Ref: {bill.paymentReference}</div>
                )}
              </div>
            )}

            {bill.note && (
              <div className="pos-receipt-note">
                <strong>Note:</strong> {bill.note}
              </div>
            )}

            <div className="pos-receipt-footer text-center">
              <div>Thank you for shopping at {STORE_INFO.brandName}!</div>
              <div className="text-muted">Items once sold can be exchanged within 48 hrs with bill.</div>
            </div>
          </div>
        </div>

        <div className="pos-modal-footer">
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn pos-btn-crimson btn-sm"
            onClick={handlePrint}
            disabled={printing}
          >
            <i className="bi bi-printer me-1"></i>{' '}
            {printing
              ? 'Authorizing...'
              : isReprint && !isToken
              ? 'Reprint Receipt'
              : `Print ${isToken ? 'Token' : 'Receipt'}`}
          </button>
        </div>
      </div>
    </div>
  );
}
