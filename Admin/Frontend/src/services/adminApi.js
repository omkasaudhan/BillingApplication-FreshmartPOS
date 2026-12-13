const API_BASE = import.meta.env.VITE_ADMIN_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
    clearTimeout(timer);

    if (!response.ok) {
      let message = `Request failed (${response.status})`;
      try {
        const errBody = await response.json();
        if (errBody?.message) {
          message = errBody.message;
        }
      } catch {
        // ignore non-JSON body
      }
      const err = new Error(message);
      err.status = response.status;
      throw err;
    }

    if (response.status === 204) {
      return null;
    }
    return response.json();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

export const adminApi = {
  getBootstrap: (syncClient = true) =>
    request(`/admin/bootstrap?syncClient=${syncClient ? 'true' : 'false'}`),

  createUser: (user) =>
    request('/admin/users', { method: 'POST', body: JSON.stringify(user) }),

  updateUser: (id, user) =>
    request(`/admin/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(user),
    }),

  updateUserStatus: (id, status) =>
    request(`/admin/users/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteUser: (id) =>
    request(`/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  applyRoleToUsers: (roleId, userIds) =>
    request('/admin/roles/apply', {
      method: 'POST',
      body: JSON.stringify({ roleId, userIds }),
    }),

  updateCounterPolicy: (id, patch) =>
    request(`/admin/counters/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),

  syncCountersFromClient: () =>
    request('/admin/counters/sync-client', { method: 'POST' }),

  addAuditLog: (entry) =>
    request('/admin/audit-logs', {
      method: 'POST',
      body: JSON.stringify(entry),
    }),

  evaluateSimulator: (payload) =>
    request('/admin/simulator/evaluate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetDefaults: () =>
    request('/admin/reset-defaults', { method: 'POST' }),
};
