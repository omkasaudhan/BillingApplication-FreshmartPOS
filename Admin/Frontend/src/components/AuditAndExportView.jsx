import { useState } from 'react';
import { Copy, Download, FileCode2, History, RotateCcw, Search } from 'lucide-react';

const CATEGORY_STYLES = {
  user_auth: 'bg-sky-50 text-[#1f3e5e] border-sky-200',
  permission_change: 'bg-red-50 text-[#a61d24] border-red-200',
  counter_session: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  role_template: 'bg-amber-50 text-amber-800 border-amber-200',
  policy_test: 'bg-purple-50 text-purple-700 border-purple-200',
};

export default function AuditAndExportView({
  logs,
  users,
  counters,
  storeMeta,
  onResetDefaults,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [copied, setCopied] = useState(false);

  const filteredLogs = logs.filter((entry) => {
    if (category !== 'all' && entry.category !== category) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.targetName.toLowerCase().includes(q) ||
      entry.action.toLowerCase().includes(q) ||
      entry.details.toLowerCase().includes(q) ||
      entry.actor.toLowerCase().includes(q)
    );
  });

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    store: storeMeta,
    users: users.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      username: u.username,
      employeeCode: u.employeeCode,
      roleId: u.roleId,
      status: u.status,
      authMethod: u.loginConfig.authMethod,
      forcePasswordReset: u.loginConfig.forcePasswordReset,
      canApproveSupervisorOverrides: u.loginConfig.canApproveSupervisorOverrides,
      allowedCounterIds: u.allowedCounterIds,
      permissions: u.permissions,
    })),
    counters: counters.map((c) => ({
      id: c.id,
      name: c.name,
      section: c.section,
      requirePinQuickSwitch: c.requirePinQuickSwitch,
      idleLockMinutes: c.idleLockMinutes,
      restrictToAssignedUsers: c.restrictToAssignedUsers,
    })),
  };

  const jsonString = JSON.stringify(exportPayload, null, 2);

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonString);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'freshmart-pos-admin-policy.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Audit Log Panel */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#a61d24]" />
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Security &amp; Permission Audit Log
              </h2>
              <p className="text-[11px] text-slate-500">
                Tracks credential updates, reprint policy rules, post-print edits, and counter logins.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-[#a61d24]"
          >
            <RotateCcw className="h-3 w-3" />
            Reset Demo Data
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter audit logs by user or action..."
              className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs focus:border-[#a61d24] focus:outline-none"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Events</option>
            <option value="permission_change">Permission Changes</option>
            <option value="user_auth">User Auth &amp; Locks</option>
            <option value="counter_session">Counter Sessions</option>
            <option value="role_template">Role Templates</option>
            <option value="policy_test">Policy Simulator</option>
          </select>
        </div>

        <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
          {filteredLogs.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No matching audit events found.
            </div>
          ) : (
            filteredLogs.map((entry) => (
              <div
                key={entry.id}
                className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        CATEGORY_STYLES[entry.category] || CATEGORY_STYLES.permission_change
                      }`}
                    >
                      {entry.category.replace('_', ' ')}
                    </span>
                    <span className="text-xs font-bold text-slate-900">{entry.action}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">{entry.timestamp}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{entry.details}</p>
                <div className="mt-1.5 text-[10px] font-medium text-slate-500">
                  Target: <strong className="text-slate-700">{entry.targetName}</strong> &middot;
                  By: {entry.actor}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* JSON Policy Export for Backend Sync */}
      <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs xl:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <FileCode2 className="h-4 w-4 text-[#1f3e5e]" />
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Policy JSON Schema Export
              </h2>
              <p className="text-[11px] text-slate-500">
                Ready to sync with <span className="font-mono">Admin\Backend</span> &amp;{' '}
                <span className="font-mono">Client\Backend</span>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3 w-3" />
              {copied ? 'Copied!' : 'Copy JSON'}
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1f3e5e] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#162e47]"
            >
              <Download className="h-3 w-3" />
              Download
            </button>
          </div>
        </div>

        <pre className="mt-3 max-h-[520px] flex-1 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
          {jsonString}
        </pre>
      </div>
    </div>
  );
}
