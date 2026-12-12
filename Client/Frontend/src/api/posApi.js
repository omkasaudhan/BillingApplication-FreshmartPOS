const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

let operatorUsername = '';

export function setPosOperatorUsername(username) {
  operatorUsername = username ? String(username).trim() : '';
}

export function getPosOperatorUsername() {
  return operatorUsername;
}

async function request(path, options = {}) {
  const extraHeaders = {};
  if (operatorUsername) {
    extraHeaders['X-Pos-User'] = operatorUsername;
  }
  if (options.overrideSecret) {
    extraHeaders['X-Pos-Override-Secret'] = options.overrideSecret;
  }
  if (options.auditReason) {
    extraHeaders['X-Pos-Reason'] = options.auditReason;
  }

  const fetchOptions = { ...options };
  delete fetchOptions.overrideSecret;
  delete fetchOptions.auditReason;

  const response = await fetch(`${API_BASE}${path}`, {
    ...fetchOptions,
    headers: {
      'Content-Type': 'application/json',
      ...extraHeaders,
      ...(fetchOptions.headers || {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let decision = null;
    let authGate = null;
    try {
      const errBody = await response.json();
      if (errBody?.message) {
        message = errBody.message;
      }
      if (errBody?.decision) {
        decision = errBody.decision;
      }
      if (errBody?.authGate) {
        authGate = errBody.authGate;
      }
    } catch {
      // ignore non-JSON error body
    }
    const err = new Error(message);
    err.status = response.status;
    err.decision = decision;
    err.authGate = authGate;
    throw err;
  }

  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export const posApi = {
  // Operator Authentication & Admin Policy Integration
  getAdminStatus: () => request('/auth/admin-status'),
  loginBiller: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logoutBiller: (payload) =>
    request('/auth/logout', { method: 'POST', body: JSON.stringify(payload) }),
  getBillerPermissions: (username) =>
    request(`/auth/users/${encodeURIComponent(username)}/permissions`),
  authorizePolicy: (payload) =>
    request('/auth/authorize', { method: 'POST', body: JSON.stringify(payload) }),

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
  createProduct: (payload, opts = {}) =>
    request('/products', { method: 'POST', body: JSON.stringify(payload), ...opts }),
  toggleProductAvailability: (id, opts = {}) =>
    request(`/products/${encodeURIComponent(id)}/toggle`, { method: 'PATCH', ...opts }),
  adjustProductStock: (id, delta, opts = {}) =>
    request(`/products/${encodeURIComponent(id)}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ delta }),
      ...opts,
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
  createOrder: (payload, opts = {}) =>
    request('/orders', { method: 'POST', body: JSON.stringify(payload), ...opts }),
  updateOrder: (billNo, payload, opts = {}) =>
    request(`/orders/${encodeURIComponent(billNo)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
      ...opts,
    }),
  updateOrderDetails: (billNo, payload, opts = {}) =>
    request(`/orders/${encodeURIComponent(billNo)}/details`, {
      method: 'PUT',
      body: JSON.stringify(payload),
      ...opts,
    }),
  resumeOrder: (billNo) =>
    request(`/orders/${encodeURIComponent(billNo)}/resume`, { method: 'POST' }),
  markOrderPaid: (billNo, opts = {}) =>
    request(`/orders/${encodeURIComponent(billNo)}/pay`, { method: 'PATCH', ...opts }),
  settleOrder: (billNo, payload, opts = {}) =>
    request(`/orders/${encodeURIComponent(billNo)}/settle`, {
      method: 'POST',
      body: JSON.stringify(payload),
      ...opts,
    }),
  reprintOrder: (billNo, payload = {}, opts = {}) =>
    request(`/orders/${encodeURIComponent(billNo)}/reprint`, {
      method: 'POST',
      body: JSON.stringify(payload),
      ...opts,
    }),
  voidOrder: (billNo, payload = {}, opts = {}) =>
    request(`/orders/${encodeURIComponent(billNo)}/void`, {
      method: 'POST',
      body: JSON.stringify(payload),
      ...opts,
    }),

  // Cash Flow Ledger
  getCashFlow: () => request('/cash-flow'),
  addCashFlow: (payload, opts = {}) =>
    request('/cash-flow', { method: 'POST', body: JSON.stringify(payload), ...opts }),

  // Reports
  getReport: (type, params = {}) => {
    const qs = new URLSearchParams();
    qs.set('type', type);
    if (params.filterType) qs.set('filterType', params.filterType);
    if (params.year) qs.set('year', String(params.year));
    if (params.month) qs.set('month', String(params.month));
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    return request(`/reports?${qs.toString()}`);
  },
  getSalesSummary: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.filterType) qs.set('filterType', params.filterType);
    if (params.year) qs.set('year', String(params.year));
    if (params.month) qs.set('month', String(params.month));
    if (params.startDate) qs.set('startDate', params.startDate);
    if (params.endDate) qs.set('endDate', params.endDate);
    if (params.sortBy) qs.set('sortBy', params.sortBy);
    if (params.sortDir) qs.set('sortDir', params.sortDir);
    if (params.selectedDate) qs.set('selectedDate', params.selectedDate);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/reports/sales-summary${suffix}`);
  },

  // Store Settings
  getSettings: () => request('/settings'),
  updateSettings: (payload, opts = {}) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(payload), ...opts }),
};
