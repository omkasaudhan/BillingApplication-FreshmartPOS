import { useState } from 'react';
import { CheckCircle2, Layers, Users } from 'lucide-react';
import { ROLE_TEMPLATES } from '../data/seedData';
import { AUTH_GATE_LABELS, countEnabledBooleans } from '../utils/policyEngine';

export default function RoleTemplatesView({ users, onApplyRoleToUsers }) {
  const [selectedRoleId, setSelectedRoleId] = useState(ROLE_TEMPLATES[0].id);
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  const selectedRole =
    ROLE_TEMPLATES.find((r) => r.id === selectedRoleId) || ROLE_TEMPLATES[0];

  const toggleUserSelection = (id) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((u) => u !== id) : [...prev, id]
    );
  };

  const handleApply = () => {
    if (selectedUserIds.length === 0) return;
    onApplyRoleToUsers(selectedRole.id, selectedUserIds);
    setSelectedUserIds([]);
  };

  const accentBorder = {
    slate: 'border-t-slate-600',
    blue: 'border-t-[#1f3e5e]',
    amber: 'border-t-amber-600',
    emerald: 'border-t-emerald-600',
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <h2 className="text-base font-extrabold text-slate-900">
          FreshMart POS Role Blueprints
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Review standard billing, reprint password, token edit, and post-print payment rules per role, and bulk-assign templates to staff.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {ROLE_TEMPLATES.map((role) => {
          const stats = countEnabledBooleans(role.permissions);
          const assignedCount = users.filter((u) => u.roleId === role.id).length;
          const active = selectedRoleId === role.id;

          return (
            <button
              key={role.id}
              type="button"
              onClick={() => setSelectedRoleId(role.id)}
              className={`flex flex-col justify-between rounded-xl border border-t-4 bg-white p-4 text-left shadow-xs transition-all ${
                accentBorder[role.accent] || 'border-t-slate-600'
              } ${
                active
                  ? 'border-[#a61d24] ring-2 ring-[#a61d24]/15'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-slate-900">{role.name}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {assignedCount} user{assignedCount === 1 ? '' : 's'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{role.description}</p>
              </div>

              <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-[11px]">
                <SummaryRow
                  label="Max Discount"
                  value={`${role.permissions.billing.maxDiscountPercent}%`}
                />
                <SummaryRow
                  label="Edit After Print"
                  value={
                    role.permissions.billEditAfterPrint.editItemsAfterPrint
                      ? AUTH_GATE_LABELS[role.permissions.billEditAfterPrint.authGate]
                      : 'Blocked'
                  }
                />
                <SummaryRow
                  label="Token Edit (Printed)"
                  value={role.permissions.tokenControl.editTokenAfterPrint ? 'Allowed' : 'Blocked'}
                />
                <SummaryRow
                  label="Reprint Password"
                  value={AUTH_GATE_LABELS[role.permissions.printAndReprint.reprintPasswordPolicy]}
                />
                <SummaryRow
                  label="Pay Change Post-Print"
                  value={
                    role.permissions.paymentControl.changePaymentAfterPrint
                      ? AUTH_GATE_LABELS[role.permissions.paymentControl.changePaymentAuthGate]
                      : 'Blocked'
                  }
                />
                <div className="pt-1 text-[10px] font-semibold text-slate-400">
                  {stats.enabled} / {stats.total} toggles enabled
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bulk Apply Role Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#a61d24]" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Apply &ldquo;{selectedRole.name}&rdquo; Template to Staff
              </h3>
              <p className="text-xs text-slate-500">
                Resets selected users&apos; granular permissions to this role baseline.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={selectedUserIds.length === 0}
            onClick={handleApply}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#a61d24] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#88151b] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Users className="h-3.5 w-3.5" />
            Apply to {selectedUserIds.length || ''} Selected User
            {selectedUserIds.length === 1 ? '' : 's'}
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {users.map((u) => {
            const checked = selectedUserIds.includes(u.id);
            const alreadyMatches = u.roleId === selectedRole.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => toggleUserSelection(u.id)}
                className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  checked
                    ? 'border-[#a61d24] bg-red-50/50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">{u.fullName}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                    @{u.username} &middot; current: {u.roleId}
                  </div>
                </div>
                {checked ? (
                  <CheckCircle2 className="h-4 w-4 text-[#a61d24]" />
                ) : alreadyMatches ? (
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Matches
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-slate-800">{value}</span>
    </div>
  );
}
