import { useState } from 'react';
import { Lock, LogOut, Monitor, RefreshCw, Shield, Wifi, WifiOff } from 'lucide-react';
import { adminApi } from '../services/adminApi';
import { fetchLiveCountersFromClient } from '../services/clientPosBridge';

const STATUS_BADGES = {
  blank: 'bg-slate-100 text-slate-600 border-slate-200',
  running: 'bg-sky-50 text-sky-700 border-sky-200',
  printed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  paid: 'bg-purple-50 text-purple-700 border-purple-200',
  held: 'bg-amber-50 text-amber-800 border-amber-200',
};

export default function CountersView({
  counters,
  users,
  backendConnected = false,
  onUpdateCounters,
  onUpdateSingleCounter,
  onLogAudit,
}) {
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);

  const sections = Array.from(new Set(counters.map((c) => c.section)));
  const activeUsers = users.filter(
    (u) => u.status === 'active' && u.permissions.clientAndStoreOps.canLoginToClient
  );

  const handleSyncClient = async () => {
    setSyncing(true);
    if (backendConnected) {
      try {
        const res = await adminApi.syncCountersFromClient();
        if (Array.isArray(res?.counters)) {
          onUpdateCounters(res.counters);
        }
        setSyncStatus({
          connected: Boolean(res?.connected),
          message: res?.message || 'Synced counters via Admin Backend.',
        });
        setSyncing(false);
        return;
      } catch {
        // fall through to direct client check
      }
    }
    const res = await fetchLiveCountersFromClient(counters);
    onUpdateCounters(res.counters);
    setSyncStatus({
      connected: res.connected,
      message: res.connected
        ? `Synced ${res.counters.length} live counters from FreshMart Client Backend (localhost:8081).`
        : res.error,
    });
    setSyncing(false);
    onLogAudit(
      'counter_session',
      'FreshMart Client (:8081)',
      undefined,
      res.connected ? 'Synced Live Client Counters' : 'Client Sync Offline Fallback',
      res.connected ? 'Loaded counter statuses from /api/counters.' : res.error
    );
  };

  const updateCounter = (id, patch, auditAction) => {
    if (onUpdateSingleCounter) {
      onUpdateSingleCounter(id, patch);
    } else {
      const next = counters.map((c) => (c.id === id ? { ...c, ...patch } : c));
      onUpdateCounters(next);
    }
    if (!backendConnected && auditAction) {
      const target = counters.find((c) => c.id === id);
      if (target) {
        onLogAudit('counter_session', target.name, undefined, auditAction, `Updated ${target.name} policy.`);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Client POS Counters &amp; Active Login Sessions
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Matches FreshMart Client counters (<span className="font-mono">Main Checkout</span> &amp;{' '}
            <span className="font-mono">Express &amp; Online</span>). Control operator assignment, idle auto-lock, and Quick PIN switches.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncClient}
          disabled={syncing}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1f3e5e] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#162e47] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
          Sync Live Counters (:8081)
        </button>
      </div>

      {syncStatus && (
        <div
          className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-semibold ${
            syncStatus.connected
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {syncStatus.connected ? (
            <Wifi className="h-4 w-4 shrink-0" />
          ) : (
            <WifiOff className="h-4 w-4 shrink-0" />
          )}
          <span>{syncStatus.message}</span>
        </div>
      )}

      {sections.map((section) => (
        <div key={section} className="space-y-2.5">
          <div className="flex items-center gap-2 px-1">
            <Monitor className="h-4 w-4 text-[#1f3e5e]" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              {section}
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {counters
              .filter((c) => c.section === section)
              .map((counter) => {
                const activeUser = users.find((u) => u.id === counter.activeUserId);

                return (
                  <div
                    key={counter.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-extrabold text-slate-900">
                              {counter.name}
                            </span>
                            <span
                              className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                STATUS_BADGES[counter.status] || STATUS_BADGES.blank
                              }`}
                            >
                              {counter.status}
                            </span>
                          </div>
                          {counter.activeBillNo ? (
                            <div className="mt-1 font-mono text-[11px] font-semibold text-slate-600">
                              {counter.activeBillNo} &middot; ₹{counter.amount} &middot;{' '}
                              {counter.itemsCount} items ({counter.mode})
                            </div>
                          ) : (
                            <div className="mt-1 text-[11px] text-slate-400">
                              No active bill &middot; {counter.mode}
                            </div>
                          )}
                        </div>

                        {activeUser && (
                          <button
                            type="button"
                            onClick={() =>
                              updateCounter(
                                counter.id,
                                { activeUserId: null, sessionStartedAt: null },
                                'Force Logged Out Counter Session'
                              )
                            }
                            title="Force logout active operator"
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-bold text-[#a61d24] hover:bg-red-100"
                          >
                            <LogOut className="h-3 w-3" />
                            Force Logout
                          </button>
                        )}
                      </div>

                      <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50/80 p-2.5">
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Active Logged-In Client Operator
                        </label>
                        <select
                          value={counter.activeUserId || ''}
                          onChange={(e) => {
                            const nextUserId = e.target.value || null;
                            updateCounter(
                              counter.id,
                              {
                                activeUserId: nextUserId,
                                sessionStartedAt: nextUserId
                                  ? new Date().toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })
                                  : null,
                              },
                              nextUserId
                                ? 'Assigned Counter Session'
                                : 'Cleared Counter Session'
                            );
                          }}
                          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-[#a61d24] focus:outline-none"
                        >
                          <option value="">-- Signed Out (Idle Terminal) --</option>
                          {activeUsers.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.fullName} (@{u.username})
                            </option>
                          ))}
                        </select>
                        {counter.sessionStartedAt && (
                          <div className="mt-1 text-[10px] text-slate-500">
                            Session started: {counter.sessionStartedAt}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-medium text-slate-700">
                          <Shield className="h-3.5 w-3.5 text-slate-400" />
                          Restrict to assigned users
                        </span>
                        <input
                          type="checkbox"
                          checked={counter.restrictToAssignedUsers}
                          onChange={(e) =>
                            updateCounter(
                              counter.id,
                              { restrictToAssignedUsers: e.target.checked },
                              'Toggled Counter User Assignment Restriction'
                            )
                          }
                          className="h-4 w-4 accent-[#a61d24]"
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-medium text-slate-700">
                          <Lock className="h-3.5 w-3.5 text-slate-400" />
                          Quick PIN switch &amp; Idle lock
                        </span>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={counter.requirePinQuickSwitch}
                            onChange={(e) =>
                              updateCounter(counter.id, {
                                requirePinQuickSwitch: e.target.checked,
                              })
                            }
                            className="h-4 w-4 accent-[#a61d24]"
                          />
                          <select
                            value={counter.idleLockMinutes}
                            onChange={(e) =>
                              updateCounter(counter.id, {
                                idleLockMinutes: Number(e.target.value),
                              })
                            }
                            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700"
                          >
                            <option value={5}>5m</option>
                            <option value={10}>10m</option>
                            <option value={15}>15m</option>
                            <option value={20}>20m</option>
                            <option value={30}>30m</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      ))}
    </div>
  );
}
