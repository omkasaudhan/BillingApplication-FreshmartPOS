const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (errBody?.message) {
        message = errBody.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export const posApi = {
  // Products & Inventory
  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.category) qs.set('category', params.category);
    if (params.q) qs.set('q', params.q);
    if (params.lowStockOnly) qs.set('lowStockOnly', 'true');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/products${suffix}`);
  },
  getProductByBarcode: (barcode) => request(`/products/barcode/${encodeURIComponent(barcode)}`),
  createProduct: (payload) =>
    request('/products', { method: 'POST', body: JSON.stringify(payload) }),
  toggleProductAvailability: (id) =>
    request(`/products/${encodeURIComponent(id)}/toggle`, { method: 'PATCH' }),
  adjustProductStock: (id, delta) =>
    request(`/products/${encodeURIComponent(id)}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ delta }),
    }),

  // Customers
  getCustomers: () => request('/customers'),
  createCustomer: (payload) =>
    request('/customers', { method: 'POST', body: JSON.stringify(payload) }),

  // Billing Counters
  getCounters: () => request('/counters'),
  getCounterActiveOrder: (counterId) => request(`/counters/${counterId}/active-order`),
  addCounter: () => request('/counters', { method: 'POST' }),
  updateCounter: (id, payload) =>
    request(`/counters/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Bill Orders & Checkout
  getOrders: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.mode) qs.set('mode', params.mode);
    if (params.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/orders${suffix}`);
  },
  getOrderByBillNo: (billNo) => request(`/orders/${encodeURIComponent(billNo)}`),
  createOrder: (payload) =>
    request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  updateOrder: (billNo, payload) =>
    request(`/orders/${encodeURIComponent(billNo)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  resumeOrder: (billNo) =>
    request(`/orders/${encodeURIComponent(billNo)}/resume`, { method: 'POST' }),
  markOrderPaid: (billNo) =>
    request(`/orders/${encodeURIComponent(billNo)}/pay`, { method: 'PATCH' }),

  // Cash Flow Ledger
  getCashFlow: () => request('/cash-flow'),
  addCashFlow: (payload) =>
    request('/cash-flow', { method: 'POST', body: JSON.stringify(payload) }),

  // Reports
  getReport: (type) => request(`/reports?type=${encodeURIComponent(type)}`),

  // Store Settings
  getSettings: () => request('/settings'),
  updateSettings: (payload) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
};
