import { useState, useMemo, useRef } from 'react';
import { GROCERY_CATEGORIES } from '../data/groceryData';

export default function BillingView({
  items,
  cart,
  orderMode,
  setOrderMode,
  activeCounter,
  counters,
  onSelectCounter,
  selectedCustomer,
  customers,
  onSelectCustomer,
  onAddCustomer,
  discount,
  setDiscount,
  billNote,
  setBillNote,
  paymentMethod,
  setPaymentMethod,
  isPaid,
  setIsPaid,
  splitPayment,
  setSplitPayment,
  onAddItem,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSaveBill,
  onHoldBill,
  editingOrder,
  onStartNewOrder,
  onViewEditingReceipt,
}) {
  const [selectedCategory, setSelectedCategory] = useState(GROCERY_CATEGORIES[0]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [activePopover, setActivePopover] = useState(null); // 'counter' | 'customer' | 'discount' | 'note' | 'split' | 'more-pay'
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [splitCash, setSplitCash] = useState('');
  const [splitUpi, setSplitUpi] = useState('');
  const [splitCard, setSplitCard] = useState('');
  const searchInputRef = useRef(null);

  const isOrderLocked = Boolean(
    editingOrder &&
      (editingOrder.paid ||
        editingOrder.status === 'Completed' ||
        editingOrder.status === 'Dispatched')
  );

  // When searching, search across all categories; otherwise show selected category
  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (q) {
      return items.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.barcode.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      );
    }
    if (selectedCategory === 'All Items') {
      return items;
    }
    return items.filter((item) => item.category === selectedCategory);
  }, [items, selectedCategory, searchTerm]);

  // Billing calculations
  const totals = useMemo(() => {
    let subtotal = 0;
    let mrpTotal = 0;
    let gstTotal = 0;
    let totalUnits = 0;

    cart.forEach((line) => {
      const lineSub = line.price * line.qty;
      const lineMrp = (line.mrp || line.price) * line.qty;
      const lineGst = (lineSub * (line.gstRate || 0)) / 100;
      subtotal += lineSub;
      mrpTotal += lineMrp;
      gstTotal += lineGst;
      totalUnits += line.isWeighted ? 1 : line.qty;
    });

    const discountAmount =
      discount.type === 'percent'
        ? (subtotal * Math.min(100, Math.max(0, discount.value))) / 100
        : Math.min(subtotal, Math.max(0, discount.value));

    const deliveryFee = orderMode === 'Delivery' && subtotal > 0 && subtotal < 500 ? 30 : 0;
    const rawTotal = Math.max(0, subtotal - discountAmount + gstTotal + deliveryFee);
    const grandTotal = Math.round(rawTotal);
    const roundOff = Number((grandTotal - rawTotal).toFixed(2));
    const mrpSavings = Math.max(0, mrpTotal - subtotal);

    return {
      subtotal: Number(subtotal.toFixed(2)),
      mrpSavings: Number(mrpSavings.toFixed(2)),
      discountAmount: Number(discountAmount.toFixed(2)),
      gstTotal: Number(gstTotal.toFixed(2)),
      cgst: Number((gstTotal / 2).toFixed(2)),
      sgst: Number((gstTotal / 2).toFixed(2)),
      deliveryFee,
      roundOff,
      grandTotal,
      totalUnits: Number(totalUnits.toFixed(2)),
    };
  }, [cart, discount, orderMode]);

  const cartQtyMap = useMemo(() => {
    const map = {};
    cart.forEach((c) => {
      map[c.id] = c.qty;
    });
    return map;
  }, [cart]);

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchTerm.trim()) {
      e.preventDefault();
      const q = searchTerm.trim().toLowerCase();
      const exactBarcode = items.find((i) => i.barcode.toLowerCase() === q);
      const target = exactBarcode || (filteredItems.length === 1 ? filteredItems[0] : null);
      if (target && target.available) {
        onAddItem(target);
        setSearchTerm('');
      }
    }
  };

  const openSplitModal = () => {
    setSplitCash(String(totals.grandTotal));
    setSplitUpi('0');
    setSplitCard('0');
    setActivePopover('split');
  };

  const handleApplySplit = (e) => {
    e.preventDefault();
    const cashVal = Number(splitCash) || 0;
    const upiVal = Number(splitUpi) || 0;
    const cardVal = Number(splitCard) || 0;
    const sum = cashVal + upiVal + cardVal;
    if (sum <= 0) return;
    setSplitPayment({ cash: cashVal, upi: upiVal, card: cardVal });
    setPaymentMethod('Split');
    setIsPaid(true);
    setActivePopover(null);
  };

  const handleCreateCustomer = (e) => {
    e.preventDefault();
    if (!newCustomerName.trim()) return;
    onAddCustomer({
      name: newCustomerName.trim(),
      phone: newCustomerPhone.trim(),
    });
    setNewCustomerName('');
    setNewCustomerPhone('');
    setActivePopover(null);
  };

  return (
    <div className="pos-billing-grid">
      {/* Left Category Rail */}
      <aside className="pos-cat-rail" aria-label="Grocery Categories">
        <button
          type="button"
          className={`pos-cat-btn ${selectedCategory === 'All Items' && !searchTerm ? 'active' : ''}`}
          onClick={() => {
            setSelectedCategory('All Items');
            setSearchTerm('');
          }}
        >
          <span>All Items</span>
          <small className="pos-cat-count">{items.length}</small>
        </button>

        {GROCERY_CATEGORIES.map((category) => {
          const isActive = selectedCategory === category && !searchTerm;
          const count = items.filter((i) => i.category === category).length;
          return (
            <button
              key={category}
              type="button"
              className={`pos-cat-btn ${isActive ? 'active' : ''}`}
              onClick={() => {
                setSelectedCategory(category);
                setSearchTerm('');
              }}
            >
              <span>{category}</span>
              <small className="pos-cat-count">{count}</small>
            </button>
          );
        })}
      </aside>

      {/* Center Product Search & Tile Grid */}
      <section className="pos-items-pane" aria-label="Grocery Products">
        <div className="pos-item-searchbar">
          <i className="bi bi-search pos-item-search-icon"></i>
          <input
            ref={searchInputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search item or scan barcode (Press Enter to quick-add)..."
            aria-label="Search item or barcode"
          />
          {searchTerm && (
            <button
              type="button"
              className="pos-item-search-clear"
              onClick={() => {
                setSearchTerm('');
                searchInputRef.current?.focus();
              }}
              title="Clear search"
            >
              <i className="bi bi-x-lg"></i>
            </button>
          )}
        </div>

        <div className="pos-items-scroll">
          {searchTerm && (
            <div className="pos-search-meta">
              Showing {filteredItems.length} result{filteredItems.length === 1 ? '' : 's'} for &ldquo;{searchTerm}&rdquo;
            </div>
          )}

          {filteredItems.length === 0 ? (
            <div className="pos-items-empty">
              <i className="bi bi-search fs-2 text-secondary mb-2"></i>
              <p className="mb-1 fw-semibold">No matching grocery items found</p>
              <small className="text-muted">Try another product name, category, or barcode (e.g. 100101)</small>
            </div>
          ) : (
            <div className="pos-items-grid">
              {filteredItems.map((item) => {
                const inCartQty = cartQtyMap[item.id] || 0;
                const lowStock = item.stock <= item.minStock;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!item.available}
                    className={`pos-item-tile ${!item.available ? 'disabled' : ''} ${inCartQty > 0 ? 'in-cart' : ''}`}
                    onClick={() => onAddItem(item)}
                    title={`${item.name} (${item.unit}) — ₹${item.price} | Barcode: ${item.barcode}`}
                  >
                    {inCartQty > 0 && (
                      <span className="pos-tile-qty-badge">{inCartQty}</span>
                    )}
                    <span className={`pos-tile-stock-dot ${!item.available ? 'off' : lowStock ? 'low' : 'ok'}`} />
                    <span className="pos-tile-name">{item.name}</span>
                    <span className="pos-tile-meta">
                      <span className="pos-tile-unit">{item.unit}</span>
                      <span className="pos-tile-price">₹{item.price}</span>
                    </span>
                    {!item.available && <span className="pos-tile-off-tag">OFF</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Right Active Bill / Cart Panel */}
      <section className="pos-bill-pane" aria-label="Current Bill">
        {/* Order Mode Tabs */}
        <div className="pos-mode-tabs">
          {['Walk-In', 'Delivery', 'Pick Up'].map((mode) => (
            <button
              key={mode}
              type="button"
              className={`pos-mode-tab ${orderMode === mode ? 'active' : ''}`}
              onClick={() => setOrderMode(mode)}
            >
              {mode}
            </button>
          ))}
        </div>

        {/* Quick Icon Toolbar + Counter Tag */}
        <div className="pos-bill-toolbar position-relative">
          <div className="d-flex align-items-stretch">
            <button
              type="button"
              className={`pos-bill-tool-btn ${activePopover === 'counter' ? 'active' : ''}`}
              onClick={() => setActivePopover(activePopover === 'counter' ? null : 'counter')}
              title="Switch Counter / Lane"
            >
              <i className="bi bi-funnel"></i>
              <span className="pos-tool-sub">{activeCounter.id}</span>
            </button>

            <button
              type="button"
              className={`pos-bill-tool-btn ${activePopover === 'customer' ? 'active' : ''}`}
              onClick={() => setActivePopover(activePopover === 'customer' ? null : 'customer')}
              title="Select or Add Customer"
            >
              <i className="bi bi-person"></i>
              {selectedCustomer && selectedCustomer.id !== 'C01' && (
                <span className="pos-tool-badge-text">{selectedCustomer.name.split(' ')[0]}</span>
              )}
            </button>

            <button
              type="button"
              className={`pos-bill-tool-btn ${activePopover === 'discount' || discount.value > 0 ? 'active' : ''}`}
              onClick={() => setActivePopover(activePopover === 'discount' ? null : 'discount')}
              title="Apply Bill Discount"
            >
              <i className="bi bi-percent"></i>
              {discount.value > 0 && (
                <span className="pos-tool-badge-text">
                  {discount.type === 'percent' ? `${discount.value}%` : `₹${discount.value}`}
                </span>
              )}
            </button>

            <button
              type="button"
              className={`pos-bill-tool-btn ${activePopover === 'note' || billNote ? 'active' : ''}`}
              onClick={() => setActivePopover(activePopover === 'note' ? null : 'note')}
              title="Add Bill / Delivery Note"
            >
              <i className="bi bi-pencil-square"></i>
            </button>
          </div>

          <div className="d-flex align-items-center gap-2 pe-2">
            {cart.length > 0 && (
              <button
                type="button"
                className="btn btn-sm btn-link text-danger text-decoration-none p-0 fw-semibold"
                onClick={onClearCart}
                style={{ fontSize: '12px' }}
              >
                Clear
              </button>
            )}
            <button
              type="button"
              className="pos-counter-tag"
              onClick={() => setActivePopover(activePopover === 'counter' ? null : 'counter')}
              title="Change Billing Counter"
            >
              {activeCounter.name}
            </button>
          </div>

          {/* Inline Popovers */}
          {activePopover === 'counter' && (
            <div className="pos-bill-popover shadow">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <strong className="small">Select Counter / Lane</strong>
                <button type="button" className="btn-close btn-sm" onClick={() => setActivePopover(null)} />
              </div>
              <div className="pos-popover-counter-grid">
                {counters.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`btn btn-sm ${activeCounter.id === c.id ? 'pos-btn-crimson text-white' : 'btn-outline-secondary'}`}
                    onClick={() => {
                      onSelectCounter(c);
                      setActivePopover(null);
                    }}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activePopover === 'customer' && (
            <div className="pos-bill-popover shadow">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <strong className="small">Select Customer (E-Bill &amp; Loyalty)</strong>
                <button type="button" className="btn-close btn-sm" onClick={() => setActivePopover(null)} />
              </div>
              <div className="list-group list-group-flush mb-2" style={{ maxHeight: 150, overflowY: 'auto' }}>
                {customers.map((cust) => (
                  <button
                    key={cust.id}
                    type="button"
                    className={`list-group-item list-group-item-action py-1 px-2 d-flex justify-content-between align-items-center small ${
                      selectedCustomer?.id === cust.id ? 'active' : ''
                    }`}
                    onClick={() => {
                      onSelectCustomer(cust);
                      setActivePopover(null);
                    }}
                  >
                    <span>
                      {cust.name} {cust.phone ? `(${cust.phone})` : ''}
                    </span>
                    <span className="badge text-bg-light">{cust.loyaltyPoints} pts</span>
                  </button>
                ))}
              </div>
              <form onSubmit={handleCreateCustomer} className="border-top pt-2 d-flex gap-1">
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Name"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                />
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Mobile"
                  value={newCustomerPhone}
                  onChange={(e) => setNewCustomerPhone(e.target.value)}
                />
                <button type="submit" className="btn btn-sm pos-btn-crimson">
                  Add
                </button>
              </form>
            </div>
          )}

          {activePopover === 'discount' && (
            <div className="pos-bill-popover shadow">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <strong className="small">Bill Discount</strong>
                <button type="button" className="btn-close btn-sm" onClick={() => setActivePopover(null)} />
              </div>
              <div className="d-flex gap-2 mb-2">
                <button
                  type="button"
                  className={`btn btn-sm flex-fill ${discount.type === 'percent' ? 'pos-btn-crimson' : 'btn-outline-secondary'}`}
                  onClick={() => setDiscount({ ...discount, type: 'percent' })}
                >
                  Percentage (%)
                </button>
                <button
                  type="button"
                  className={`btn btn-sm flex-fill ${discount.type === 'flat' ? 'pos-btn-crimson' : 'btn-outline-secondary'}`}
                  onClick={() => setDiscount({ ...discount, type: 'flat' })}
                >
                  Flat Amount (₹)
                </button>
              </div>
              <div className="d-flex gap-2">
                <input
                  type="number"
                  min="0"
                  className="form-control form-control-sm"
                  value={discount.value}
                  onChange={(e) => setDiscount({ ...discount, value: Math.max(0, Number(e.target.value) || 0) })}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => {
                    setDiscount({ type: 'percent', value: 0 });
                    setActivePopover(null);
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="btn btn-sm pos-btn-crimson"
                  onClick={() => setActivePopover(null)}
                >
                  Apply
                </button>
              </div>
            </div>
          )}

          {activePopover === 'note' && (
            <div className="pos-bill-popover shadow">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <strong className="small">Bill / Delivery Remarks</strong>
                <button type="button" className="btn-close btn-sm" onClick={() => setActivePopover(null)} />
              </div>
              <textarea
                rows="2"
                className="form-control form-control-sm mb-2"
                placeholder="E.g., Pack dairy separately, deliver to Flat 402..."
                value={billNote}
                onChange={(e) => setBillNote(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-sm pos-btn-crimson w-100"
                onClick={() => setActivePopover(null)}
              >
                Save Note
              </button>
            </div>
          )}

          {activePopover === 'split' && (
            <div className="pos-bill-popover shadow">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <strong className="small">Split Payment (Total: ₹{totals.grandTotal})</strong>
                <button type="button" className="btn-close btn-sm" onClick={() => setActivePopover(null)} />
              </div>
              <form onSubmit={handleApplySplit} className="d-flex flex-column gap-2">
                <div className="input-group input-group-sm">
                  <span className="input-group-text" style={{ width: 65 }}>Cash</span>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={splitCash}
                    onChange={(e) => setSplitCash(e.target.value)}
                  />
                </div>
                <div className="input-group input-group-sm">
                  <span className="input-group-text" style={{ width: 65 }}>UPI</span>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={splitUpi}
                    onChange={(e) => setSplitUpi(e.target.value)}
                  />
                </div>
                <div className="input-group input-group-sm">
                  <span className="input-group-text" style={{ width: 65 }}>Card</span>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={splitCard}
                    onChange={(e) => setSplitCard(e.target.value)}
                  />
                </div>
                <div className="d-flex justify-content-between align-items-center small text-muted">
                  <span>Entered: ₹{(Number(splitCash) || 0) + (Number(splitUpi) || 0) + (Number(splitCard) || 0)}</span>
                  <button type="submit" className="btn btn-sm pos-btn-crimson">
                    Confirm Split
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Cart Table Column Headers */}
        <div className="pos-cart-header">
          <span className="pos-col-item">ITEMS</span>
          <span className="pos-col-rate">RATE</span>
          <span className="pos-col-qty">QTY</span>
          <span className="pos-col-price">PRICE</span>
        </div>

        {editingOrder && (
          <div className={`pos-editing-strip ${isOrderLocked ? 'locked' : 'editable'}`}>
            <div className="d-flex align-items-center gap-2 text-truncate">
              <i
                className={`bi ${
                  editingOrder.status === 'Token Issued'
                    ? 'bi-ticket-perforated-fill'
                    : isOrderLocked
                    ? 'bi-lock-fill'
                    : 'bi-pencil-fill'
                }`}
              ></i>
              <span className="text-truncate">
                {editingOrder.status === 'Token Issued'
                  ? `Token ${editingOrder.tokenNo} (${editingOrder.billNo}) — Add items or settle bill`
                  : isOrderLocked
                  ? `Settled Bill ${editingOrder.billNo} (Read-only)`
                  : `${editingOrder.status} ${editingOrder.billNo} — Add items or settle bill`}
              </span>
            </div>
            <div className="d-flex align-items-center gap-1 flex-shrink-0">
              {isOrderLocked && (
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm py-0 px-2"
                  style={{ fontSize: '11px' }}
                  onClick={onViewEditingReceipt}
                >
                  Receipt
                </button>
              )}
              <button
                type="button"
                className="btn pos-btn-crimson btn-sm py-0 px-2"
                style={{ fontSize: '11px' }}
                onClick={onStartNewOrder}
              >
                New Order
              </button>
            </div>
          </div>
        )}

        {/* Cart Lines or Empty State */}
        <div className="pos-cart-body">
          {cart.length === 0 ? (
            <div className="pos-cart-empty">
              <div className="pos-cart-empty-icon">
                <i className="bi bi-basket2-fill"></i>
              </div>
              <h6>No Item Selected</h6>
              <p>Please Select Item from Left Grocery Menu</p>
            </div>
          ) : (
            <div className="pos-cart-lines">
              {cart.map((line) => {
                const lineTotal = (line.price * line.qty).toFixed(2);
                const step = line.isWeighted ? 0.5 : 1;
                return (
                  <div key={line.id} className="pos-cart-row">
                    <div className="pos-col-item">
                      <div className="pos-cart-item-title">{line.name}</div>
                      <div className="pos-cart-item-sub">
                        {line.unit} &middot; GST {line.gstRate}%
                      </div>
                    </div>
                    <div className="pos-col-rate">₹{line.price}</div>
                    <div className="pos-col-qty">
                      <div className="pos-qty-stepper">
                        <button
                          type="button"
                          disabled={isOrderLocked}
                          onClick={() => onUpdateQty(line.id, Number((line.qty - step).toFixed(2)))}
                          aria-label={`Decrease quantity of ${line.name}`}
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="0"
                          step={step}
                          disabled={isOrderLocked}
                          value={line.qty}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!Number.isNaN(val)) onUpdateQty(line.id, val);
                          }}
                          aria-label={`Quantity of ${line.name}`}
                        />
                        <button
                          type="button"
                          disabled={isOrderLocked}
                          onClick={() => onUpdateQty(line.id, Number((line.qty + step).toFixed(2)))}
                          aria-label={`Increase quantity of ${line.name}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="pos-col-price d-flex align-items-center justify-content-end gap-1">
                      <span className="fw-semibold">₹{lineTotal}</span>
                      {!isOrderLocked && (
                        <button
                          type="button"
                          className="pos-line-remove"
                          onClick={() => onRemoveItem(line.id)}
                          title="Remove item"
                        >
                          <i className="bi bi-x"></i>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Dock: Breakdown Toggle, Split/Total, Payment Mode, Save Buttons */}
        <div className="pos-bill-dock">
          <button
            type="button"
            className="pos-breakdown-toggle"
            onClick={() => setShowBreakdown((p) => !p)}
            title="Toggle GST & Tax Breakdown"
          >
            <i className={`bi ${showBreakdown ? 'bi-caret-down-fill' : 'bi-caret-up-fill'}`}></i>
          </button>

          {showBreakdown && (
            <div className="pos-breakdown-panel">
              <div className="pos-bd-row">
                <span>Subtotal ({cart.length} items)</span>
                <span>₹{totals.subtotal.toFixed(2)}</span>
              </div>
              {totals.mrpSavings > 0 && (
                <div className="pos-bd-row text-success">
                  <span>MRP Savings</span>
                  <span>−₹{totals.mrpSavings.toFixed(2)}</span>
                </div>
              )}
              {totals.discountAmount > 0 && (
                <div className="pos-bd-row text-danger">
                  <span>Bill Discount</span>
                  <span>−₹{totals.discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="pos-bd-row">
                <span>CGST + SGST</span>
                <span>
                  ₹{totals.cgst.toFixed(2)} + ₹{totals.sgst.toFixed(2)}
                </span>
              </div>
              {totals.deliveryFee > 0 && (
                <div className="pos-bd-row">
                  <span>Home Delivery Fee</span>
                  <span>₹{totals.deliveryFee.toFixed(2)}</span>
                </div>
              )}
              <div className="pos-bd-row">
                <span>Round Off</span>
                <span>{totals.roundOff >= 0 ? `+₹${totals.roundOff}` : `−₹${Math.abs(totals.roundOff)}`}</span>
              </div>
            </div>
          )}

          {/* Split & Total Row */}
          <div className="pos-total-bar">
            <div className="d-flex align-items-center gap-2">
              <button
                type="button"
                className="btn pos-btn-crimson btn-sm px-3"
                disabled={cart.length === 0}
                onClick={openSplitModal}
              >
                Split
              </button>
              {splitPayment && (
                <span className="badge text-bg-light border text-dark">
                  Cash ₹{splitPayment.cash} / UPI ₹{splitPayment.upi} / Card ₹{splitPayment.card}
                </span>
              )}
              {billNote && (
                <span className="badge text-bg-warning-subtle text-dark border" title={billNote}>
                  <i className="bi bi-sticky me-1"></i>Note
                </span>
              )}
            </div>

            <div className="pos-total-display">
              <span className="pos-total-label">Total</span>
              <span className="pos-total-amount">₹{totals.grandTotal}</span>
            </div>
          </div>

          {/* Payment Methods Row */}
          <div className="pos-payment-bar position-relative">
            <button
              type="button"
              className={`pos-paid-pill ${isPaid ? 'paid' : ''}`}
              onClick={() => setIsPaid(!isPaid)}
            >
              <i className={`bi ${isPaid ? 'bi-check-circle-fill text-success' : 'bi-slash-circle text-success'}`}></i>
              <span>{isPaid ? 'Paid' : 'Not Paid'}</span>
            </button>

            <div className="pos-pay-radios">
              {['Cash', 'Credit Card', 'UPI'].map((method) => (
                <label key={method} className="pos-pay-radio">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === method}
                    onChange={() => {
                      setPaymentMethod(method);
                      setSplitPayment(null);
                    }}
                  />
                  <span>{method}</span>
                </label>
              ))}

              <button
                type="button"
                className={`pos-pay-more ${['Wallet', 'Credit / Udhaar', 'Sodexo'].includes(paymentMethod) ? 'active' : ''}`}
                onClick={() => setActivePopover(activePopover === 'more-pay' ? null : 'more-pay')}
              >
                <i className="bi bi-chevron-up me-1"></i>
                {['Wallet', 'Credit / Udhaar', 'Sodexo'].includes(paymentMethod) ? paymentMethod : 'More'}
              </button>
            </div>

            <label className="pos-its-paid-check">
              <input
                type="checkbox"
                checked={isPaid}
                onChange={(e) => setIsPaid(e.target.checked)}
              />
              <span>It&apos;s Paid</span>
            </label>

            {activePopover === 'more-pay' && (
              <div className="pos-more-pay-menu shadow">
                {['Wallet', 'Credit / Udhaar', 'Sodexo'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`dropdown-item small py-1 px-2 ${paymentMethod === opt ? 'fw-bold text-danger' : ''}`}
                    onClick={() => {
                      setPaymentMethod(opt);
                      setSplitPayment(null);
                      setActivePopover(null);
                    }}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary Action Buttons */}
          <div className="pos-action-buttons">
            <button
              type="button"
              className="btn pos-btn-crimson"
              disabled={cart.length === 0 || isOrderLocked}
              onClick={() => onSaveBill('save', totals)}
            >
              Save
            </button>
            <button
              type="button"
              className="btn pos-btn-crimson"
              disabled={cart.length === 0 || isOrderLocked}
              onClick={() => onSaveBill('save-print', totals)}
            >
              Save &amp; Print
            </button>
            <button
              type="button"
              className="btn pos-btn-crimson"
              disabled={cart.length === 0 || isOrderLocked}
              onClick={() => onSaveBill('save-ebill', totals)}
            >
              Save &amp; EBill
            </button>
            <button
              type="button"
              className="btn pos-btn-navy"
              disabled={cart.length === 0 || isOrderLocked}
              onClick={() => onSaveBill('token', totals)}
            >
              Token
            </button>
            <button
              type="button"
              className="btn pos-btn-navy"
              disabled={cart.length === 0 || isOrderLocked}
              onClick={() => onSaveBill('token-print', totals)}
            >
              Token &amp; Print
            </button>
            <button
              type="button"
              className="btn pos-btn-hold"
              disabled={cart.length === 0 || isOrderLocked}
              onClick={() => onHoldBill(totals)}
            >
              Hold
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
