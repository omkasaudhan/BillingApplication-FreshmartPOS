import { useState, useMemo } from 'react';
import { GROCERY_CATEGORIES } from '../data/groceryData';

export default function InventoryView({
  items,
  toggleOnly = false,
  onToggleAvailability,
  onAdjustStock,
  onAddProduct,
}) {
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState(GROCERY_CATEGORIES[0]);
  const [newUnit, setNewUnit] = useState('1 kg');
  const [newPrice, setNewPrice] = useState('');
  const [newMrp, setNewMrp] = useState('');
  const [newGst, setNewGst] = useState('5');
  const [newStock, setNewStock] = useState('25');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (lowStockOnly && item.stock > item.minStock) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.barcode.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, categoryFilter, search, lowStockOnly]);

  const handleCreateProduct = (e) => {
    e.preventDefault();
    if (!newName.trim() || !newPrice) return;
    onAddProduct({
      name: newName.trim(),
      category: newCategory,
      unit: newUnit.trim() || '1 pc',
      price: Number(newPrice) || 0,
      mrp: Number(newMrp) || Number(newPrice) || 0,
      gstRate: Number(newGst) || 0,
      stock: Number(newStock) || 0,
    });
    setNewName('');
    setNewPrice('');
    setNewMrp('');
    setShowAddModal(false);
  };

  return (
    <div className="pos-page-shell">
      <div className="pos-counter-topbar">
        <div>
          <h4 className="mb-0 fw-semibold">
            {toggleOnly ? 'Item On / Off Manager' : 'Grocery Catalog & Inventory'}
          </h4>
          <small className="text-muted">
            {items.filter((i) => i.available).length} active items &middot;{' '}
            {items.filter((i) => i.stock <= i.minStock).length} low stock
          </small>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <input
            type="text"
            className="form-control form-control-sm"
            style={{ width: 220 }}
            placeholder="Filter by item or barcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select form-select-sm"
            style={{ width: 170 }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            {GROCERY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={`btn btn-sm ${lowStockOnly ? 'btn-warning' : 'btn-outline-secondary'}`}
            onClick={() => setLowStockOnly((p) => !p)}
          >
            Low Stock Only
          </button>
          <button
            type="button"
            className="btn pos-btn-crimson btn-sm"
            onClick={() => setShowAddModal(true)}
          >
            + Add Grocery Item
          </button>
        </div>
      </div>

      <div className="pos-ops-scroll">
        <div className="bg-white border rounded-2 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead className="table-light">
                <tr>
                  <th>Barcode</th>
                  <th>Item Name</th>
                  <th>Category</th>
                  <th>Unit</th>
                  <th className="text-end">MRP / Price</th>
                  <th className="text-center">GST</th>
                  <th className="text-center">Stock</th>
                  <th className="text-center">POS Status (On/Off)</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const isLow = item.stock <= item.minStock;
                  return (
                    <tr key={item.id} className={!item.available ? 'table-secondary' : ''}>
                      <td className="font-monospace text-muted">{item.barcode}</td>
                      <td className="fw-semibold">{item.name}</td>
                      <td>{item.category}</td>
                      <td>{item.unit}</td>
                      <td className="text-end">
                        <span className="text-muted text-decoration-line-through me-1">₹{item.mrp}</span>
                        <span className="fw-bold">₹{item.price}</span>
                      </td>
                      <td className="text-center">{item.gstRate}%</td>
                      <td className="text-center">
                        <div className="d-inline-flex align-items-center gap-1">
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm py-0 px-2"
                            onClick={() => onAdjustStock(item.id, -5)}
                          >
                            −5
                          </button>
                          <span
                            className={`badge ${isLow ? 'text-bg-danger' : 'text-bg-light border text-dark'}`}
                            style={{ minWidth: 42 }}
                          >
                            {item.stock}
                          </span>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm py-0 px-2"
                            onClick={() => onAdjustStock(item.id, 10)}
                          >
                            +10
                          </button>
                        </div>
                      </td>
                      <td className="text-center">
                        <div className="form-check form-switch d-inline-flex align-items-center gap-2 m-0">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            role="switch"
                            checked={item.available}
                            onChange={() => onToggleAvailability(item.id)}
                          />
                          <span className={item.available ? 'text-success fw-semibold' : 'text-danger fw-semibold'}>
                            {item.available ? 'ON' : 'OFF'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showAddModal && (
        <div className="pos-modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div
            className="pos-modal-card"
            role="dialog"
            aria-modal="true"
            aria-label="Add New Grocery Product"
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pos-modal-header">
              <h6 className="mb-0 fw-bold">Add New Grocery Product</h6>
              <button type="button" className="btn-close" onClick={() => setShowAddModal(false)} />
            </div>
            <form onSubmit={handleCreateProduct}>
              <div className="pos-modal-body d-flex flex-column gap-2">
                <div>
                  <label className="form-label small fw-semibold mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    className="form-control form-control-sm"
                    placeholder="e.g., Organic Honey 500g"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                  />
                </div>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small fw-semibold mb-1">Category</label>
                    <select
                      className="form-select form-select-sm"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                    >
                      {GROCERY_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label small fw-semibold mb-1">Unit / Pack</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={newUnit}
                      onChange={(e) => setNewUnit(e.target.value)}
                    />
                  </div>
                </div>
                <div className="row g-2">
                  <div className="col-4">
                    <label className="form-label small fw-semibold mb-1">Price (₹)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      className="form-control form-control-sm"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                    />
                  </div>
                  <div className="col-4">
                    <label className="form-label small fw-semibold mb-1">MRP (₹)</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control form-control-sm"
                      value={newMrp}
                      onChange={(e) => setNewMrp(e.target.value)}
                    />
                  </div>
                  <div className="col-4">
                    <label className="form-label small fw-semibold mb-1">GST Slab (%)</label>
                    <select
                      className="form-select form-select-sm"
                      value={newGst}
                      onChange={(e) => setNewGst(e.target.value)}
                    >
                      <option value="0">0%</option>
                      <option value="5">5%</option>
                      <option value="12">12%</option>
                      <option value="18">18%</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-semibold mb-1">Opening Stock</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control form-control-sm"
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                  />
                </div>
              </div>
              <div className="pos-modal-footer">
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn pos-btn-crimson btn-sm">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
