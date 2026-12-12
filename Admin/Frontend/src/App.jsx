import { useEffect, useMemo, useState } from 'react';
import {
  Grid,
  History,
  Layers,
  Menu,
  Monitor,
  Play,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Users,
  X,
} from 'lucide-react';
import {
  FRESHMART_STORE_META,
  INITIAL_AUDIT_LOGS,
  INITIAL_CLIENT_COUNTERS,
  INITIAL_USERS,
  getRolePermissions,
} from './data/seedData';
import { adminApi } from './services/adminApi';
import UserEditorPanel from './components/UserEditorPanel';
import PermissionMatrixView from './components/PermissionMatrixView';
import RoleTemplatesView from './components/RoleTemplatesView';
import CountersView from './components/CountersView';
import PolicySimulatorView from './components/PolicySimulatorView';
import AuditAndExportView from './components/AuditAndExportView';
import CreateUserModal from './components/CreateUserModal';
import { RoleBadge, StatusBadge } from './components/ui/Controls';

const STORAGE_KEYS = {
  users: 'freshmart_admin_users_v1',
  counters: 'freshmart_admin_counters_v1',
  logs: 'freshmart_admin_audit_v1',
};

function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : fallback;
  } catch {
    return fallback;
  }
}

const NAV_ITEMS = [
  { id: 'users', label: 'Client Users & Access', icon: Users },
  { id: 'matrix', label: 'Permission Matrix', icon: Grid },
  { id: 'roles', label: 'Role Templates', icon: Layers },
  { id: 'counters', label: 'Client Counters', icon: Monitor },
  { id: 'simulator', label: 'Policy Simulator', icon: Play },
  { id: 'audit', label: 'Audit & Export JSON', icon: History },
];

export default function App() {
  const [activeNav, setActiveNav] = useState('users');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [users, setUsers] = useState(() => loadStored(STORAGE_KEYS.users, INITIAL_USERS));
  const [counters, setCounters] = useState(() =>
    loadStored(STORAGE_KEYS.counters, INITIAL_CLIENT_COUNTERS)
  );
  const [auditLogs, setAuditLogs] = useState(() =>
    loadStored(STORAGE_KEYS.logs, INITIAL_AUDIT_LOGS)
  );

  const [backendConnected, setBackendConnected] = useState(false);
  const [clientBackendConnected, setClientBackendConnected] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(() => users[3]?.id || users[0]?.id || '');
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await adminApi.getBootstrap(true);
        if (cancelled || !data) return;
        setBackendConnected(true);
        setClientBackendConnected(Boolean(data.clientBackendConnected));
        if (Array.isArray(data.users) && data.users.length > 0) {
          setUsers(data.users);
          setSelectedUserId((prev) =>
            data.users.some((u) => u.id === prev) ? prev : data.users[3]?.id || data.users[0].id
          );
        }
        if (Array.isArray(data.counters) && data.counters.length > 0) {
          setCounters(data.counters);
        }
        if (Array.isArray(data.auditLogs)) {
          setAuditLogs(data.auditLogs);
        }
      } catch {
        if (!cancelled) {
          setBackendConnected(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
    } catch {
      // ignore storage quota errors
    }
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.counters, JSON.stringify(counters));
    } catch {
      // ignore storage quota errors
    }
  }, [counters]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(auditLogs));
    } catch {
      // ignore storage quota errors
    }
  }, [auditLogs]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3000);
  };

  const handleLogAudit = (category, targetName, targetUserId, action, details) => {
    const newEntry = {
      id: `AUD-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toLocaleString('en-IN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      actor: 'Admin Console',
      targetName,
      targetUserId,
      category,
      action,
      details,
    };
    setAuditLogs((prev) => [newEntry, ...prev].slice(0, 100));
    if (backendConnected) {
      adminApi
        .addAuditLog({
          actor: 'Admin Console',
          targetName,
          targetUserId: targetUserId || null,
          category,
          action,
          details,
        })
        .catch(() => {});
    }
  };

  const handleUpdateUser = (updatedUser) => {
    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    if (backendConnected) {
      adminApi
        .updateUser(updatedUser.id, updatedUser)
        .then((saved) => {
          setUsers((prev) => prev.map((u) => (u.id === saved.id ? saved : u)));
        })
        .catch((err) => showToast(err.message || 'Failed to sync user update to Admin Backend'));
    }
  };

  const handleCreateUser = async (newUser) => {
    if (backendConnected) {
      try {
        const created = await adminApi.createUser(newUser);
        setUsers((prev) => [created, ...prev]);
        setSelectedUserId(created.id);
        setShowCreateModal(false);
        const freshLogs = await adminApi.getBootstrap(false).catch(() => null);
        if (freshLogs?.auditLogs) setAuditLogs(freshLogs.auditLogs);
        showToast(`Added Client User ${created.fullName} (@${created.username})`);
        return;
      } catch (err) {
        showToast(err.message || 'Unable to create user on Admin Backend');
        return;
      }
    }
    setUsers((prev) => [newUser, ...prev]);
    setSelectedUserId(newUser.id);
    setShowCreateModal(false);
    handleLogAudit(
      'user_auth',
      `${newUser.fullName} (${newUser.username})`,
      newUser.id,
      'Created Client POS User',
      `Provisioned ${newUser.roleId} access across ${
        newUser.allowedCounterIds.includes('ALL')
          ? 'All Counters'
          : `${newUser.allowedCounterIds.length} counters`
      }.`
    );
    showToast(`Added Client User ${newUser.fullName} (@${newUser.username})`);
  };

  const handleDeleteUser = (userId) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const remaining = users.filter((u) => u.id !== userId);
    setUsers(remaining);
    setCounters((prev) =>
      prev.map((c) =>
        c.activeUserId === userId ? { ...c, activeUserId: null, sessionStartedAt: null } : c
      )
    );
    if (selectedUserId === userId) {
      setSelectedUserId(remaining[0]?.id || '');
    }
    if (backendConnected) {
      adminApi.deleteUser(userId).catch((err) => showToast(err.message || 'Backend delete failed'));
    } else {
      handleLogAudit(
        'user_auth',
        `${target.fullName} (${target.username})`,
        target.id,
        'Removed Client POS User',
        `Deleted user profile and revoked active counter sessions.`
      );
    }
    showToast(`Removed ${target.fullName}`);
  };

  const handleApplyRoleToUsers = async (roleId, targetUserIds) => {
    if (backendConnected) {
      try {
        const updatedList = await adminApi.applyRoleToUsers(roleId, targetUserIds);
        setUsers(updatedList);
        const fresh = await adminApi.getBootstrap(false).catch(() => null);
        if (fresh?.auditLogs) setAuditLogs(fresh.auditLogs);
        showToast(`Applied ${roleId} template to ${targetUserIds.length} user(s)`);
        return;
      } catch (err) {
        showToast(err.message || 'Failed to apply role template');
        return;
      }
    }
    setUsers((prev) =>
      prev.map((u) => {
        if (!targetUserIds.includes(u.id)) return u;
        return {
          ...u,
          roleId,
          permissions: getRolePermissions(roleId),
          loginConfig: {
            ...u.loginConfig,
            canApproveSupervisorOverrides: roleId === 'supervisor' || roleId === 'manager',
          },
        };
      })
    );
    handleLogAudit(
      'role_template',
      `${targetUserIds.length} Client Users`,
      undefined,
      `Bulk Applied Role: ${roleId}`,
      `Updated ${targetUserIds.length} user profiles to ${roleId} baseline.`
    );
    showToast(`Applied ${roleId} template to ${targetUserIds.length} user(s)`);
  };

  const handleResetDefaults = async () => {
    if (backendConnected) {
      try {
        const data = await adminApi.resetDefaults();
        if (data?.users) setUsers(data.users);
        if (data?.counters) setCounters(data.counters);
        if (data?.auditLogs) setAuditLogs(data.auditLogs);
        setSelectedUserId(data?.users?.[3]?.id || data?.users?.[0]?.id || '');
        showToast('Restored FreshMart POS Admin defaults in database');
        return;
      } catch (err) {
        showToast(err.message || 'Backend reset failed');
        return;
      }
    }
    setUsers(INITIAL_USERS);
    setCounters(INITIAL_CLIENT_COUNTERS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setSelectedUserId(INITIAL_USERS[3].id);
    showToast('Restored FreshMart POS Admin defaults');
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (
        userFilter === 'active' &&
        !(u.status === 'active' && u.permissions.clientAndStoreOps.canLoginToClient)
      ) {
        return false;
      }
      if (
        userFilter === 'restricted' &&
        u.status === 'active' &&
        u.permissions.clientAndStoreOps.canLoginToClient
      ) {
        return false;
      }
      if (userFilter === 'approvers' && !u.loginConfig.canApproveSupervisorOverrides) {
        return false;
      }
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.employeeCode.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userFilter]);

  const selectedUser = users.find((u) => u.id === selectedUserId) || filteredUsers[0] || users[0];

  const metrics = useMemo(() => {
    const loginEnabled = users.filter(
      (u) => u.status === 'active' && u.permissions.clientAndStoreOps.canLoginToClient
    ).length;
    const reprintGuarded = users.filter(
      (u) => u.permissions.printAndReprint.reprintPasswordPolicy !== 'none'
    ).length;
    const activeSessions = counters.filter((c) => Boolean(c.activeUserId)).length;
    const lockedCount = users.filter((u) => u.status !== 'active').length;
    return { loginEnabled, reprintGuarded, activeSessions, lockedCount };
  }, [users, counters]);

  return (
    <div className="flex min-h-screen flex-col bg-[#eef2f7] text-slate-900">
      {/* Top Microbar matching FreshMart Client */}
      <div className="hidden items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-1 text-[11px] text-slate-600 lg:flex">
        <span>
          <strong className="text-slate-800">{FRESHMART_STORE_META.brandName}</strong> &middot;{' '}
          {FRESHMART_STORE_META.branch} &mdash; Client User &amp; Permission Admin
        </span>
        <span className="flex items-center gap-2 font-mono text-[10.5px]">
          <span
            className={`rounded px-1.5 py-0.5 font-sans text-[10px] font-bold ${
              backendConnected
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {backendConnected ? 'Admin API Connected (:8082)' : 'Local Demo Mode'}
          </span>
          {backendConnected && (
            <span
              className={`rounded px-1.5 py-0.5 font-sans text-[10px] font-bold ${
                clientBackendConnected
                  ? 'bg-sky-100 text-[#1f3e5e]'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {clientBackendConnected ? 'Client Linked (:8081)' : 'Client (:8081) Offline'}
            </span>
          )}
          Ref ID: {FRESHMART_STORE_META.refId} &nbsp;|&nbsp; GSTIN: {FRESHMART_STORE_META.gstin}
        </span>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-2xs">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#a61d24] text-white shadow-xs">
                <ShoppingBasket className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {FRESHMART_STORE_META.brandName} POS
                </div>
                <div className="text-sm font-extrabold text-slate-900">
                  Admin Access Console
                </div>
              </div>
            </div>
          </div>

          {/* Live Summary Pills */}
          <div className="hidden items-center gap-2 md:flex">
            <HeaderStat label="Client Logins" value={`${metrics.loginEnabled}/${users.length}`} tone="emerald" />
            <HeaderStat label="Reprint Pass Guard" value={`${metrics.reprintGuarded}/${users.length}`} tone="amber" />
            <HeaderStat label="Active Counters" value={`${metrics.activeSessions}/${counters.length}`} tone="navy" />
            {metrics.lockedCount > 0 && (
              <HeaderStat label="Locked / Susp" value={String(metrics.lockedCount)} tone="crimson" />
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#a61d24] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#88151b]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Client User
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Left Navigation Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-14 left-0 z-40 block' : 'hidden'
          } w-60 shrink-0 border-r border-slate-800 bg-[#26303d] text-slate-200 lg:static lg:block`}
        >
          <div className="flex h-full flex-col justify-between p-3">
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#a61d24] text-white shadow-xs'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="rounded-lg border border-white/10 bg-[#19202a] p-3 text-[11px] text-slate-300">
              <div className="flex items-center gap-1.5 font-bold text-white">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Client Policy Guard
              </div>
              <p className="mt-1 leading-relaxed text-slate-400">
                Manages login eligibility, pre/post-print bill edits, token edits, reprint passwords, and payment changes after print.
              </p>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 overflow-y-auto p-4 lg:p-5">
          {activeNav === 'users' && (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              {/* Left User Roster */}
              <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs xl:col-span-4 2xl:col-span-3">
                <div className="border-b border-slate-100 p-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
                      Client POS Users ({filteredUsers.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(true)}
                      className="text-[11px] font-bold text-[#a61d24] hover:underline"
                    >
                      + New User
                    </button>
                  </div>

                  <div className="relative mt-2.5">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name, @username, code..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:border-[#a61d24] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1">
                    {[
                      { id: 'all', label: 'All' },
                      { id: 'active', label: 'Login Active' },
                      { id: 'restricted', label: 'Locked/Off' },
                      { id: 'approvers', label: 'Supervisors' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setUserFilter(f.id)}
                        className={`rounded-md px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                          userFilter === f.id
                            ? 'bg-[#1f3e5e] text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="max-h-[calc(100vh-270px)] divide-y divide-slate-100 overflow-y-auto p-1.5">
                  {filteredUsers.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      No matching users found.
                    </div>
                  ) : (
                    filteredUsers.map((u) => {
                      const isSelected = selectedUser?.id === u.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => setSelectedUserId(u.id)}
                          className={`w-full rounded-lg p-3 text-left transition-all ${
                            isSelected
                              ? 'bg-[#1f3e5e]/8 ring-1 ring-[#1f3e5e]/30'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-xs font-extrabold text-slate-900">
                                {u.fullName}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                                @{u.username} &middot; {u.employeeCode}
                              </div>
                            </div>
                            <StatusBadge status={u.status} />
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <RoleBadge roleId={u.roleId} />
                            <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                              {u.allowedCounterIds.includes('ALL')
                                ? 'All Counters'
                                : `${u.allowedCounterIds.length} Counters`}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Permission & Login Editor */}
              <div className="xl:col-span-8 2xl:col-span-9">
                <UserEditorPanel
                  user={selectedUser}
                  counters={counters}
                  onUpdateUser={handleUpdateUser}
                  onDeleteUser={handleDeleteUser}
                  onLogAudit={handleLogAudit}
                />
              </div>
            </div>
          )}

          {activeNav === 'matrix' && (
            <PermissionMatrixView
              users={users}
              onUpdateUser={handleUpdateUser}
              onSelectUserAndOpenEditor={(id) => {
                setSelectedUserId(id);
                setActiveNav('users');
              }}
              onLogAudit={handleLogAudit}
            />
          )}

          {activeNav === 'roles' && (
            <RoleTemplatesView
              users={users}
              onApplyRoleToUsers={handleApplyRoleToUsers}
            />
          )}

          {activeNav === 'counters' && (
            <CountersView
              counters={counters}
              users={users}
              backendConnected={backendConnected}
              onUpdateCounters={setCounters}
              onUpdateSingleCounter={(id, patch) => {
                setCounters((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
                if (backendConnected) {
                  adminApi.updateCounterPolicy(id, patch).catch(() => {});
                }
              }}
              onLogAudit={handleLogAudit}
            />
          )}

          {activeNav === 'simulator' && (
            <PolicySimulatorView
              users={users}
              counters={counters}
              onLogAudit={handleLogAudit}
            />
          )}

          {activeNav === 'audit' && (
            <AuditAndExportView
              logs={auditLogs}
              users={users}
              counters={counters}
              storeMeta={FRESHMART_STORE_META}
              onResetDefaults={handleResetDefaults}
            />
          )}
        </main>
      </div>

      {showCreateModal && (
        <CreateUserModal
          counters={counters}
          existingUsernames={users.map((u) => u.username.toLowerCase())}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateUser}
        />
      )}

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

function HeaderStat({ label, value, tone }) {
  const tones = {
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
    navy: 'border-sky-200 bg-sky-50 text-[#1f3e5e]',
    crimson: 'border-red-200 bg-red-50 text-[#a61d24]',
  };
  return (
    <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${tones[tone]}`}>
      <span className="opacity-80">{label}:</span>
      <span className="font-mono font-bold">{value}</span>
    </div>
  );
}
