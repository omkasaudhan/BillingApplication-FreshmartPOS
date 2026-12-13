export async function fetchLiveCountersFromClient(existingCounters) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    const CLIENT_API_BASE = import.meta.env.VITE_CLIENT_API_BASE_URL || '/pos-api';
    const response = await fetch(`${CLIENT_API_BASE}/counters`, {
    // const response = await fetch('/pos-api/counters', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timer);

    if (!response.ok) {
      return {
        connected: false,
        counters: existingCounters,
        error: `Client backend returned HTTP ${response.status}`,
      };
    }

    const remoteCounters = await response.json();
    const merged = remoteCounters.map((rc) => {
      const local = existingCounters.find((lc) => lc.id === rc.id);
      return {
        id: rc.id,
        name: rc.name,
        section: rc.section,
        status: rc.status || 'blank',
        amount: Number(rc.amount || 0),
        itemsCount: Number(rc.itemsCount || 0),
        mode: rc.mode || 'Walk-In',
        activeBillNo: rc.activeBillNo || null,
        activeUserId: local?.activeUserId || null,
        sessionStartedAt: local?.sessionStartedAt || null,
        requirePinQuickSwitch: local?.requirePinQuickSwitch ?? true,
        idleLockMinutes: local?.idleLockMinutes ?? 10,
        restrictToAssignedUsers: local?.restrictToAssignedUsers ?? false,
      };
    });

    return { connected: true, counters: merged };
  } catch {
    return {
      connected: false,
      counters: existingCounters,
      error: 'Client POS backend (localhost:8081) is offline — showing cached FreshMart counter layout.',
    };
  }
}
