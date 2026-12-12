import { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  FileEdit,
  KeyRound,
  Lock,
  Monitor,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Ticket,
  Trash2,
  Unlock,
  UserCheck,
  UserX,
} from 'lucide-react';
import { ROLE_TEMPLATES, getRolePermissions } from '../data/seedData';
import {
  AUTH_GATE_SHORT,
  countEnabledBooleans,
  detectMatchingRole,
} from '../utils/policyEngine';
import {
  AuthGateSelector,
  PermissionSectionCard,
  RoleBadge,
  StatusBadge,
  ToggleSwitch,
} from './ui/Controls';

const EDITOR_TABS = [
  { id: 'login', label: 'Login & Counters', icon: KeyRound },
  { id: 'billing', label: 'Billing & Print Edits', icon: FileEdit },
  { id: 'tokens', label: 'Token & Reprint Pass', icon: Ticket },
  { id: 'payment', label: 'Payment & Post-Print', icon: CreditCard },
  { id: 'ops', label: 'Store & Inventory Ops', icon: Monitor },
];

export default function UserEditorPanel({
  user,
  counters,
  onUpdateUser,
  onDeleteUser,
  onLogAudit,
}) {
  const [activeTab, setActiveTab] = useState('login');
  const [showPassword, setShowPassword] = useState(false);

  if (!user) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <div>
          <ShieldCheck className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-2 text-sm font-bold text-slate-700">No Client User Selected</h3>
          <p className="mt-1 text-xs text-slate-500">
            Select a staff account from the left roster or create a new FreshMart POS login user.
          </p>
        </div>
      </div>
    );
  }

  const permStats = countEnabledBooleans(user.permissions);
  const counterSections = Array.from(new Set(counters.map((c) => c.section)));

  const updatePermGroup = (groupKey, patch, auditTitle) => {
    const nextPermissions = {
      ...user.permissions,
      [groupKey]: {
        ...user.permissions[groupKey],
        ...patch,
      },
    };
    const nextRole = detectMatchingRole(nextPermissions);
    onUpdateUser({
      ...user,
      roleId: nextRole,
      permissions: nextPermissions,
    });
    if (auditTitle) {
      onLogAudit(
        'permission_change',
        user.fullName,
        user.id,
        auditTitle,
        `Updated ${groupKey} settings for ${user.username}.`
      );
    }
  };

  const applyRoleTemplate = (newRoleId) => {
    if (newRoleId === 'custom') return;
    const templatePerms = getRolePermissions(newRoleId);
    onUpdateUser({
      ...user,
      roleId: newRoleId,
      permissions: templatePerms,
      loginConfig: {
        ...user.loginConfig,
        canApproveSupervisorOverrides:
          newRoleId === 'supervisor' || newRoleId === 'manager',
      },
    });
    const roleMeta = ROLE_TEMPLATES.find((r) => r.id === newRoleId);
    onLogAudit(
      'role_template',
      user.fullName,
      user.id,
      'Role Template Applied',
      `Assigned "${roleMeta?.name || newRoleId}" baseline permissions to ${user.username}.`
    );
  };

  const updateLoginConfig = (patch, auditAction) => {
    onUpdateUser({
      ...user,
      loginConfig: {
        ...user.loginConfig,
        ...patch,
      },
    });
    if (auditAction) {
      onLogAudit('user_auth', user.fullName, user.id, auditAction, `Updated login configuration for ${user.username}.`);
    }
  };

  const handleStatusToggle = (nextStatus) => {
    onUpdateUser({
      ...user,
      status: nextStatus,
      loginConfig: {
        ...user.loginConfig,
        failedAttempts: nextStatus === 'active' ? 0 : user.loginConfig.failedAttempts,
      },
      permissions: {
        ...user.permissions,
        clientAndStoreOps: {
          ...user.permissions.clientAndStoreOps,
          canLoginToClient:
            nextStatus === 'active' ? true : user.permissions.clientAndStoreOps.canLoginToClient,
        },
      },
    });
    onLogAudit(
      'user_auth',
      user.fullName,
      user.id,
      `Account ${nextStatus === 'active' ? 'Activated / Unlocked' : 'Suspended'}`,
      `Changed ${user.username} status from ${user.status} to ${nextStatus}.`
    );
  };

  const toggleAllCounters = (enableAll) => {
    onUpdateUser({
      ...user,
      allowedCounterIds: enableAll ? ['ALL'] : [1],
    });
    onLogAudit(
      'counter_session',
      user.fullName,
      user.id,
      enableAll ? 'Granted All Counters' : 'Restricted to Specific Counters',
      `${user.username} counter scope updated.`
    );
  };

  const toggleSingleCounter = (counterId) => {
    const current = user.allowedCounterIds.includes('ALL')
      ? counters.map((c) => c.id)
      : user.allowedCounterIds;
    const next = current.includes(counterId)
      ? current.filter((id) => id !== counterId)
      : [...current, counterId].sort((a, b) => a - b);
    onUpdateUser({
      ...user,
      allowedCounterIds: next,
    });
  };

  const generateStrongPassword = () => {
    const suffix = Math.floor(1000 + Math.random() * 8999);
    const first = user.fullName.split(' ')[0] || 'Fresh';
    const nextPass = `${first.slice(0, 5)}@${suffix}`;
    updateLoginConfig(
      {
        passwordValue: nextPass,
        passwordUpdatedAt: new Date().toISOString().slice(0, 10),
        forcePasswordReset: true,
      },
      'Generated New Client Password'
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* User Identity & Quick Actions Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1f3e5e] text-sm font-extrabold text-white shadow-xs">
              {user.fullName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900">{user.fullName}</h2>
                <StatusBadge status={user.status} />
                <RoleBadge roleId={user.roleId} />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span className="font-mono font-semibold text-slate-700">@{user.username}</span>
                <span>&middot;</span>
                <span className="font-mono">{user.employeeCode}</span>
                <span>&middot;</span>
                <span>{user.phone || user.email}</span>
                {user.lastLoginAt && (
                  <>
                    <span>&middot;</span>
                    <span>
                      Last Client Login: <strong className="text-slate-700">{user.lastLoginAt}</strong>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={user.roleId}
              onChange={(e) => applyRoleTemplate(e.target.value)}
              aria-label="Apply Role Template"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#a61d24] focus:outline-none"
            >
              {ROLE_TEMPLATES.map((role) => (
                <option key={role.id} value={role.id}>
                  Role: {role.name}
                </option>
              ))}
              <option value="custom" disabled>
                Role: Custom Policy
              </option>
            </select>

            {user.status === 'active' ? (
              <button
                type="button"
                onClick={() => handleStatusToggle('suspended')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <UserX className="h-3.5 w-3.5" />
                Suspend Login
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleStatusToggle('active')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <UserCheck className="h-3.5 w-3.5" />
                {user.status === 'locked' ? 'Unlock & Activate' : 'Reactivate'}
              </button>
            )}

            <button
              type="button"
              onClick={() => onDeleteUser(user.id)}
              title="Remove User"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-[#a61d24]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* At-a-glance Sensitive Policy Strip */}
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-3 lg:grid-cols-6">
          <PolicyPill
            label="Client Login"
            ok={user.status === 'active' && user.permissions.clientAndStoreOps.canLoginToClient}
            value={
              user.status !== 'active'
                ? user.status.toUpperCase()
                : user.permissions.clientAndStoreOps.canLoginToClient
                ? 'Enabled'
                : 'Blocked'
            }
          />
          <PolicyPill
            label="Edit Before Print"
            ok={user.permissions.billEditBeforePrint.addOrRemoveItems}
            value={user.permissions.billEditBeforePrint.addOrRemoveItems ? 'Allowed' : 'Locked'}
          />
          <PolicyPill
            label="Edit After Print"
            ok={user.permissions.billEditAfterPrint.editItemsAfterPrint}
            warn={
              user.permissions.billEditAfterPrint.editItemsAfterPrint &&
              user.permissions.billEditAfterPrint.authGate !== 'none'
            }
            value={
              user.permissions.billEditAfterPrint.editItemsAfterPrint
                ? AUTH_GATE_SHORT[user.permissions.billEditAfterPrint.authGate]
                : 'Blocked'
            }
          />
          <PolicyPill
            label="Token Edit"
            ok={
              user.permissions.tokenControl.editTokenBeforePrepare ||
              user.permissions.tokenControl.editTokenAfterPrint
            }
            warn={user.permissions.tokenControl.authGateForTokenEdit !== 'none'}
            value={
              user.permissions.tokenControl.editTokenAfterPrint
                ? `After Print (${AUTH_GATE_SHORT[user.permissions.tokenControl.authGateForTokenEdit]})`
                : user.permissions.tokenControl.editTokenBeforePrepare
                ? 'Before Prepare'
                : 'Locked'
            }
          />
          <PolicyPill
            label="Reprint Bill Pass"
            ok={user.permissions.printAndReprint.reprintBill}
            warn={
              user.permissions.printAndReprint.reprintBill &&
              user.permissions.printAndReprint.reprintPasswordPolicy !== 'none'
            }
            value={
              !user.permissions.printAndReprint.reprintBill
                ? 'Blocked'
                : AUTH_GATE_SHORT[user.permissions.printAndReprint.reprintPasswordPolicy]
            }
          />
          <PolicyPill
            label="Pay Change Post-Print"
            ok={user.permissions.paymentControl.changePaymentAfterPrint}
            warn={
              user.permissions.paymentControl.changePaymentAfterPrint &&
              user.permissions.paymentControl.changePaymentAuthGate !== 'none'
            }
            value={
              user.permissions.paymentControl.changePaymentAfterPrint
                ? AUTH_GATE_SHORT[user.permissions.paymentControl.changePaymentAuthGate]
                : 'Blocked'
            }
          />
        </div>
      </div>

      {/* Editor Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-1">
          {EDITOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#a61d24] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>
        <span className="hidden whitespace-nowrap pr-2 text-[11px] font-semibold text-slate-500 2xl:inline">
          {permStats.enabled} / {permStats.total} enabled
        </span>
      </div>

      {/* TAB 1: CLIENT LOGIN & COUNTER ACCESS */}
      {activeTab === 'login' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <PermissionSectionCard
            icon={KeyRound}
            title="FreshMart Client Login Credentials"
            subtitle="Controls how this user signs into the Client POS frontend & backend."
            badge={
              user.permissions.clientAndStoreOps.canLoginToClient
                ? 'Login Allowed'
                : 'Login Blocked'
            }
            badgeTone={user.permissions.clientAndStoreOps.canLoginToClient ? 'emerald' : 'crimson'}
          >
            <ToggleSwitch
              checked={user.permissions.clientAndStoreOps.canLoginToClient}
              onChange={(val) =>
                updatePermGroup(
                  'clientAndStoreOps',
                  { canLoginToClient: val },
                  val ? 'Enabled Client POS Login' : 'Disabled Client POS Login'
                )
              }
              label="Allow Login to Client POS"
              description="Master gate permitting this user to sign into C:\Users\omkas\Desktop\BillingApplication\Client."
              badge={user.permissions.clientAndStoreOps.canLoginToClient ? 'ON' : 'OFF'}
              badgeTone={user.permissions.clientAndStoreOps.canLoginToClient ? 'emerald' : 'crimson'}
            />

            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  value={user.fullName}
                  onChange={(e) => onUpdateUser({ ...user, fullName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-[#a61d24] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Client Username
                </label>
                <input
                  type="text"
                  value={user.username}
                  onChange={(e) => onUpdateUser({ ...user, username: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs focus:border-[#a61d24] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Login Auth Method
                </label>
                <select
                  value={user.loginConfig.authMethod}
                  onChange={(e) =>
                    updateLoginConfig({ authMethod: e.target.value }, 'Changed Auth Method')
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium focus:border-[#a61d24] focus:outline-none"
                >
                  <option value="password_and_pin">Password + Quick PIN</option>
                  <option value="password_only">Password Only</option>
                  <option value="pin_only">Quick PIN Only</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Employee Code
                </label>
                <input
                  type="text"
                  value={user.employeeCode}
                  onChange={(e) => onUpdateUser({ ...user, employeeCode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs focus:border-[#a61d24] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Client Password
                </label>
                <div className="flex gap-1.5">
                  <div className="relative flex-1">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={user.loginConfig.passwordValue}
                      onChange={(e) => updateLoginConfig({ passwordValue: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 py-1.5 pl-3 pr-8 font-mono text-xs focus:border-[#a61d24] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={generateStrongPassword}
                    title="Generate new password"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Quick Counter PIN (4–6 digits)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={user.loginConfig.quickPin}
                  onChange={(e) =>
                    updateLoginConfig({ quickPin: e.target.value.replace(/\D/g, '') })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs focus:border-[#a61d24] focus:outline-none"
                />
              </div>
            </div>

            <ToggleSwitch
              checked={user.loginConfig.forcePasswordReset}
              onChange={(val) =>
                updateLoginConfig({ forcePasswordReset: val }, 'Updated Password Reset Flag')
              }
              label="Require Password Change on Next Client Login"
              description="Prompts staff to enter a fresh password the next time they open FreshMart POS."
            />

            <ToggleSwitch
              checked={user.loginConfig.canApproveSupervisorOverrides}
              onChange={(val) =>
                updateLoginConfig(
                  { canApproveSupervisorOverrides: val },
                  val ? 'Granted Supervisor Override Authority' : 'Revoked Supervisor Override Authority'
                )
              }
              label="Can Approve Supervisor Password Overrides"
              description="Allows this user's password/PIN to unlock reprints, post-print edits, or payment switches for cashiers."
              badge="Override Key"
              badgeTone="amber"
            />
          </PermissionSectionCard>

          <PermissionSectionCard
            icon={Monitor}
            title="Authorized FreshMart Billing Counters"
            subtitle="Choose which POS counters/lanes from the Client app this user can log into."
            badge={
              user.allowedCounterIds.includes('ALL')
                ? 'All Counters'
                : `${user.allowedCounterIds.length} Assigned`
            }
            badgeTone="sky"
          >
            <ToggleSwitch
              checked={user.allowedCounterIds.includes('ALL')}
              onChange={toggleAllCounters}
              label="Unrestricted Counter Access (All Counters)"
              description="Allow login on every Main Checkout and Express & Online counter."
            />

            {!user.allowedCounterIds.includes('ALL') && (
              <div className="space-y-3 pt-1">
                {counterSections.map((section) => (
                  <div key={section} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                    <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      {section}
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {counters
                        .filter((c) => c.section === section)
                        .map((counter) => {
                          const assigned = user.allowedCounterIds.includes(counter.id);
                          return (
                            <button
                              key={counter.id}
                              type="button"
                              onClick={() => toggleSingleCounter(counter.id)}
                              className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition-all ${
                                assigned
                                  ? 'border-[#1f3e5e] bg-[#1f3e5e] text-white shadow-xs'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                              }`}
                            >
                              <span>{counter.name}</span>
                              {assigned && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Admin Notes / Shift Remarks
              </label>
              <textarea
                rows={3}
                value={user.notes}
                onChange={(e) => onUpdateUser({ ...user, notes: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#a61d24] focus:outline-none"
                placeholder="Shift schedule, override notes, or counter instructions..."
              />
            </div>
          </PermissionSectionCard>
        </div>
      )}

      {/* TAB 2: BILLING & EDITING BEFORE / AFTER PRINTED BILL */}
      {activeTab === 'billing' && (
        <div className="space-y-4">
          <PermissionSectionCard
            icon={Sliders}
            title="Core Billing & Discount Permissions"
            subtitle="Controls creating bills, hold/recall, discounts, and rate overrides in FreshMart BillingView."
            onEnableAll={() =>
              updatePermGroup(
                'billing',
                {
                  createBill: true,
                  holdAndRecallBill: true,
                  applyDiscount: true,
                  priceOverride: true,
                  clearCart: true,
                },
                'Enabled All Core Billing Permissions'
              )
            }
            onLockAll={() =>
              updatePermGroup(
                'billing',
                {
                  createBill: false,
                  holdAndRecallBill: false,
                  applyDiscount: false,
                  maxDiscountPercent: 0,
                  priceOverride: false,
                  clearCart: false,
                },
                'Restricted Core Billing Permissions'
              )
            }
          >
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              <ToggleSwitch
                checked={user.permissions.billing.createBill}
                onChange={(v) =>
                  updatePermGroup('billing', { createBill: v }, 'Updated Create Bill Permission')
                }
                label="Create & Save New Bills"
                description="Use Save, Save & Print, and Save & EBill on Client checkout."
              />
              <ToggleSwitch
                checked={user.permissions.billing.holdAndRecallBill}
                onChange={(v) =>
                  updatePermGroup(
                    'billing',
                    { holdAndRecallBill: v },
                    'Updated Hold/Recall Permission'
                  )
                }
                label="Hold & Resume Held Bills"
                description="Park active carts on Hold and recall them from Orders."
              />
              <ToggleSwitch
                checked={user.permissions.billing.applyDiscount}
                onChange={(v) =>
                  updatePermGroup('billing', { applyDiscount: v }, 'Updated Apply Discount Permission')
                }
                label="Apply Bill Discount (% or Flat ₹)"
                description="Access the discount popover on active checkout bills."
              />
              <ToggleSwitch
                checked={user.permissions.billing.priceOverride}
                onChange={(v) =>
                  updatePermGroup('billing', { priceOverride: v }, 'Updated Price Override Permission')
                }
                label="Item Rate / Price Override"
                description="Manually adjust product selling price at the counter."
                badge="Sensitive"
                badgeTone="amber"
              />
              <ToggleSwitch
                checked={user.permissions.billing.clearCart}
                onChange={(v) =>
                  updatePermGroup('billing', { clearCart: v }, 'Updated Clear Cart Permission')
                }
                label="Clear Entire Active Cart"
                description="Click 'Clear' to empty all scanned items before saving."
              />

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-slate-800">
                    Max Self-Approved Discount (%)
                  </span>
                  <span className="font-mono text-xs font-bold text-[#a61d24]">
                    {user.permissions.billing.maxDiscountPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  disabled={!user.permissions.billing.applyDiscount}
                  value={user.permissions.billing.maxDiscountPercent}
                  onChange={(e) =>
                    updatePermGroup('billing', { maxDiscountPercent: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-[#a61d24]"
                />
                <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                  <span>0%</span>
                  <span>25%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            <AuthGateSelector
              label="Authorization Required When Discount Exceeds Max %"
              description="If cashier enters a higher discount than their cap above, require this password."
              disabled={!user.permissions.billing.applyDiscount}
              value={user.permissions.billing.overLimitDiscountGate}
              onChange={(v) =>
                updatePermGroup(
                  'billing',
                  { overLimitDiscountGate: v },
                  'Updated Over-Limit Discount Gate'
                )
              }
            />
          </PermissionSectionCard>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {/* BEFORE PRINTED BILL */}
            <PermissionSectionCard
              icon={Unlock}
              title="Editing BEFORE Printed Bill"
              subtitle="Draft cart, Hold orders, and unprinted checkout modifications."
              badge="Before Print"
              badgeTone="sky"
              onEnableAll={() =>
                updatePermGroup(
                  'billEditBeforePrint',
                  {
                    addOrRemoveItems: true,
                    editItemQuantity: true,
                    editCustomerSelection: true,
                    editOrderChannel: true,
                    editDiscountAndNote: true,
                    modifyHeldBill: true,
                  },
                  'Enabled All Pre-Print Edit Controls'
                )
              }
              onLockAll={() =>
                updatePermGroup(
                  'billEditBeforePrint',
                  {
                    addOrRemoveItems: false,
                    editItemQuantity: false,
                    editCustomerSelection: false,
                    editOrderChannel: false,
                    editDiscountAndNote: false,
                    modifyHeldBill: false,
                  },
                  'Restricted All Pre-Print Edit Controls'
                )
              }
            >
              <ToggleSwitch
                checked={user.permissions.billEditBeforePrint.addOrRemoveItems}
                onChange={(v) =>
                  updatePermGroup(
                    'billEditBeforePrint',
                    { addOrRemoveItems: v },
                    'Updated Pre-Print Add/Remove Items'
                  )
                }
                label="Add or Remove Items Before Print"
                description="Remove scanned grocery items from cart before printing invoice."
                badge="Before Print"
                badgeTone="sky"
              />
              <ToggleSwitch
                checked={user.permissions.billEditBeforePrint.editItemQuantity}
                onChange={(v) =>
                  updatePermGroup(
                    'billEditBeforePrint',
                    { editItemQuantity: v },
                    'Updated Pre-Print Qty Edit'
                  )
                }
                label="Edit Item Quantity / Weight Before Print"
                description="Use − / + stepper or type custom weights before bill print."
              />
              <ToggleSwitch
                checked={user.permissions.billEditBeforePrint.editCustomerSelection}
                onChange={(v) =>
                  updatePermGroup(
                    'billEditBeforePrint',
                    { editCustomerSelection: v },
                    'Updated Pre-Print Customer Edit'
                  )
                }
                label="Edit or Add Customer Before Print"
                description="Attach or switch customer loyalty profile before print."
              />
              <ToggleSwitch
                checked={user.permissions.billEditBeforePrint.editOrderChannel}
                onChange={(v) =>
                  updatePermGroup(
                    'billEditBeforePrint',
                    { editOrderChannel: v },
                    'Updated Pre-Print Channel Switch'
                  )
                }
                label="Switch Channel (Walk-In / Delivery / Pick Up)"
                description="Change delivery fee/mode before bill finalization."
              />
              <ToggleSwitch
                checked={user.permissions.billEditBeforePrint.editDiscountAndNote}
                onChange={(v) =>
                  updatePermGroup(
                    'billEditBeforePrint',
                    { editDiscountAndNote: v },
                    'Updated Pre-Print Discount/Note Edit'
                  )
                }
                label="Modify Discount & Remarks Before Print"
                description="Adjust bill remarks and discounts prior to invoice printing."
              />
              <ToggleSwitch
                checked={user.permissions.billEditBeforePrint.modifyHeldBill}
                onChange={(v) =>
                  updatePermGroup(
                    'billEditBeforePrint',
                    { modifyHeldBill: v },
                    'Updated Modify Held Bill Permission'
                  )
                }
                label="Modify Resumed Held Bills"
                description="Edit items after recalling a parked Hold order back into cart."
              />
            </PermissionSectionCard>

            {/* AFTER PRINTED BILL */}
            <PermissionSectionCard
              icon={Lock}
              title="Editing AFTER Printed Bill"
              subtitle="Controls modifying Printed, Partial Paid, or Completed bills (OrderDetailsModal)."
              badge="After Print"
              badgeTone="crimson"
              onEnableAll={() =>
                updatePermGroup(
                  'billEditAfterPrint',
                  {
                    editItemsAfterPrint: true,
                    editDiscountOrNoteAfterPrint: true,
                    editCompletedPaidBill: true,
                    voidPrintedBill: true,
                  },
                  'Enabled All Post-Print Edit Controls'
                )
              }
              onLockAll={() =>
                updatePermGroup(
                  'billEditAfterPrint',
                  {
                    editItemsAfterPrint: false,
                    editDiscountOrNoteAfterPrint: false,
                    editCompletedPaidBill: false,
                    voidPrintedBill: false,
                  },
                  'Locked All Post-Print Edit Controls'
                )
              }
            >
              <ToggleSwitch
                checked={user.permissions.billEditAfterPrint.editItemsAfterPrint}
                onChange={(v) =>
                  updatePermGroup(
                    'billEditAfterPrint',
                    { editItemsAfterPrint: v },
                    'Updated Edit Items After Print'
                  )
                }
                label="Edit Line Items After Bill Print"
                description="Add, remove, or change item quantities on an already Printed bill."
                badge="After Print"
                badgeTone="crimson"
              />
              <ToggleSwitch
                checked={user.permissions.billEditAfterPrint.editDiscountOrNoteAfterPrint}
                onChange={(v) =>
                  updatePermGroup(
                    'billEditAfterPrint',
                    { editDiscountOrNoteAfterPrint: v },
                    'Updated Edit Discount/Note After Print'
                  )
                }
                label="Edit Discount, Channel & Note After Print"
                description="Update discount amount, customer, or delivery mode on printed bills."
              />
              <ToggleSwitch
                checked={user.permissions.billEditAfterPrint.editCompletedPaidBill}
                onChange={(v) =>
                  updatePermGroup(
                    'billEditAfterPrint',
                    { editCompletedPaidBill: v },
                    'Updated Edit Completed/Paid Bill'
                  )
                }
                label="Edit Already Paid / Completed Bills"
                description="Allow editing settled Today's Sales bills from Reports view."
                badge="High Risk"
                badgeTone="crimson"
              />
              <ToggleSwitch
                checked={user.permissions.billEditAfterPrint.voidPrintedBill}
                onChange={(v) =>
                  updatePermGroup(
                    'billEditAfterPrint',
                    { voidPrintedBill: v },
                    'Updated Void Printed Bill'
                  )
                }
                label="Void / Cancel Printed Bill"
                description="Cancel a printed invoice and restore deducted inventory stock."
                badge="High Risk"
                badgeTone="crimson"
              />

              <AuthGateSelector
                label="Password Requirement to Edit After Printed Bill"
                description="Security prompt shown in Client POS before saving post-print bill changes."
                value={user.permissions.billEditAfterPrint.authGate}
                onChange={(v) =>
                  updatePermGroup(
                    'billEditAfterPrint',
                    { authGate: v },
                    'Changed Post-Print Edit Password Policy'
                  )
                }
              />

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                  <label className="mb-1 block text-[11px] font-bold text-slate-700">
                    Post-Print Edit Time Window
                  </label>
                  <select
                    value={user.permissions.billEditAfterPrint.editWindowMinutes}
                    onChange={(e) =>
                      updatePermGroup(
                        'billEditAfterPrint',
                        { editWindowMinutes: Number(e.target.value) },
                        'Updated Post-Print Edit Window'
                      )
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium focus:border-[#a61d24] focus:outline-none"
                  >
                    <option value={15}>Within 15 minutes</option>
                    <option value={30}>Within 30 minutes</option>
                    <option value={60}>Within 1 hour</option>
                    <option value={120}>Within 2 hours</option>
                    <option value={-1}>Same business day / Unlimited</option>
                  </select>
                </div>

                <ToggleSwitch
                  checked={user.permissions.billEditAfterPrint.requireAuditReason}
                  onChange={(v) =>
                    updatePermGroup(
                      'billEditAfterPrint',
                      { requireAuditReason: v },
                      'Updated Post-Print Audit Reason Requirement'
                    )
                  }
                  label="Mandate Reason Note"
                  description="Require edit reason text."
                />
              </div>
            </PermissionSectionCard>
          </div>
        </div>
      )}

      {/* TAB 3: TOKEN EDIT & PASSWORD REQUIREMENT FOR REPRINTING BILL */}
      {activeTab === 'tokens' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <PermissionSectionCard
            icon={Ticket}
            title="Token Issue & Token Edit Controls (TK-xxx)"
            subtitle="Manage packing/pickup token workflow ('Token Issued' status in Client POS)."
            badge="Token Lifecycle"
            badgeTone="amber"
            onEnableAll={() =>
              updatePermGroup(
                'tokenControl',
                {
                  issueToken: true,
                  editTokenBeforePrepare: true,
                  editTokenAfterPrint: true,
                  reprintToken: true,
                  voidToken: true,
                },
                'Enabled All Token Permissions'
              )
            }
            onLockAll={() =>
              updatePermGroup(
                'tokenControl',
                {
                  issueToken: false,
                  editTokenBeforePrepare: false,
                  editTokenAfterPrint: false,
                  reprintToken: false,
                  voidToken: false,
                },
                'Restricted All Token Permissions'
              )
            }
          >
            <ToggleSwitch
              checked={user.permissions.tokenControl.issueToken}
              onChange={(v) =>
                updatePermGroup('tokenControl', { issueToken: v }, 'Updated Issue Token Permission')
              }
              label="Issue Packing / Pickup Token"
              description="Enable 'Token' and 'Token & Print' buttons in Client checkout."
            />
            <ToggleSwitch
              checked={user.permissions.tokenControl.editTokenBeforePrepare}
              onChange={(v) =>
                updatePermGroup(
                  'tokenControl',
                  { editTokenBeforePrepare: v },
                  'Updated Edit Token Before Prepare'
                )
              }
              label="Edit Token Before Preparation"
              description="Add or remove items on an open 'Token Issued' order before bill print."
              badge="Before Print"
              badgeTone="sky"
            />
            <ToggleSwitch
              checked={user.permissions.tokenControl.editTokenAfterPrint}
              onChange={(v) =>
                updatePermGroup(
                  'tokenControl',
                  { editTokenAfterPrint: v },
                  'Updated Edit Token After Print'
                )
              }
              label="Edit Token After Token Slip Printed"
              description="Modify quantities/items after the packing token slip was already printed."
              badge="After Token Print"
              badgeTone="amber"
            />
            <ToggleSwitch
              checked={user.permissions.tokenControl.reprintToken}
              onChange={(v) =>
                updatePermGroup('tokenControl', { reprintToken: v }, 'Updated Reprint Token')
              }
              label="Reprint Packing / Pickup Token Slip"
              description="Allow reprinting TK-xxx slips from Orders or Billing view."
            />
            <ToggleSwitch
              checked={user.permissions.tokenControl.voidToken}
              onChange={(v) =>
                updatePermGroup('tokenControl', { voidToken: v }, 'Updated Void Token')
              }
              label="Void / Cancel Issued Token"
              description="Cancel an active Token Issued order and free its counter."
              badge="Sensitive"
              badgeTone="crimson"
            />

            <AuthGateSelector
              label="Password Requirement for Token Edit / Void"
              description="Authentication gate challenged when this operator edits or voids an issued token."
              value={user.permissions.tokenControl.authGateForTokenEdit}
              onChange={(v) =>
                updatePermGroup(
                  'tokenControl',
                  { authGateForTokenEdit: v },
                  'Updated Token Edit Password Policy'
                )
              }
            />
          </PermissionSectionCard>

          <PermissionSectionCard
            icon={Printer}
            title="Bill Print & Reprint Password Requirement"
            subtitle="Control original invoice printing, duplicate bill limits, and password requirement for reprinting bill."
            badge="Reprint Security"
            badgeTone="crimson"
          >
            <ToggleSwitch
              checked={user.permissions.printAndReprint.printOriginalBill}
              onChange={(v) =>
                updatePermGroup(
                  'printAndReprint',
                  { printOriginalBill: v },
                  'Updated Original Print Permission'
                )
              }
              label="Print Original Tax Invoice / Send E-Bill"
              description="Print first copy of Tax Invoice or send WhatsApp E-Bill link."
            />
            <ToggleSwitch
              checked={user.permissions.printAndReprint.reprintBill}
              onChange={(v) =>
                updatePermGroup(
                  'printAndReprint',
                  { reprintBill: v },
                  'Updated Bill Reprint Permission'
                )
              }
              label="Allow Reprinting Previously Printed Bills"
              description="Let operator click Print again from OrdersView or ReceiptModal."
              badge={user.permissions.printAndReprint.reprintBill ? 'Enabled' : 'Blocked'}
              badgeTone={user.permissions.printAndReprint.reprintBill ? 'amber' : 'crimson'}
            />

            <AuthGateSelector
              label="Password Requirement for Reprinting Bill"
              description="Choose whether reprinting an already printed invoice requires no password, user's own password, or supervisor approval."
              disabled={!user.permissions.printAndReprint.reprintBill}
              value={user.permissions.printAndReprint.reprintPasswordPolicy}
              onChange={(v) =>
                updatePermGroup(
                  'printAndReprint',
                  { reprintPasswordPolicy: v },
                  'Changed Reprint Password Requirement'
                )
              }
            />

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  When to Prompt Reprint Password
                </label>
                <select
                  disabled={
                    !user.permissions.printAndReprint.reprintBill ||
                    user.permissions.printAndReprint.reprintPasswordPolicy === 'none'
                  }
                  value={user.permissions.printAndReprint.reprintPromptRule}
                  onChange={(e) =>
                    updatePermGroup(
                      'printAndReprint',
                      { reprintPromptRule: e.target.value },
                      'Updated Reprint Prompt Trigger'
                    )
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 focus:border-[#a61d24] focus:outline-none"
                >
                  <option value="always">Every Reprint (Strict)</option>
                  <option value="after_first">Only After 1st Reprint</option>
                </select>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Max Reprints Allowed Per Bill
                </label>
                <select
                  disabled={!user.permissions.printAndReprint.reprintBill}
                  value={user.permissions.printAndReprint.maxReprintsPerBill}
                  onChange={(e) =>
                    updatePermGroup(
                      'printAndReprint',
                      { maxReprintsPerBill: Number(e.target.value) },
                      'Updated Max Reprints Cap'
                    )
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 focus:border-[#a61d24] focus:outline-none"
                >
                  <option value={1}>1 Reprint Max</option>
                  <option value={2}>2 Reprints Max</option>
                  <option value={3}>3 Reprints Max</option>
                  <option value={5}>5 Reprints Max</option>
                  <option value={-1}>Unlimited Reprints</option>
                </select>
              </div>
            </div>

            <ToggleSwitch
              checked={user.permissions.printAndReprint.forceDuplicateWatermark}
              disabled={!user.permissions.printAndReprint.reprintBill}
              onChange={(v) =>
                updatePermGroup(
                  'printAndReprint',
                  { forceDuplicateWatermark: v },
                  'Updated Duplicate Watermark Setting'
                )
              }
              label='Stamp "DUPLICATE COPY" Watermark on Reprints'
              description="Marks every reprinted thermal invoice with duplicate copy header & timestamp."
            />
          </PermissionSectionCard>
        </div>
      )}

      {/* TAB 4: PAYMENT OPTIONS & CHANGE PAYMENT AFTER BILL PRINT */}
      {activeTab === 'payment' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <PermissionSectionCard
            icon={CreditCard}
            title="Allowed Client Payment Methods"
            subtitle="Matches payment options in FreshMart BillingView and SettleBillModal."
            onEnableAll={() =>
              updatePermGroup(
                'paymentControl',
                {
                  acceptCash: true,
                  acceptCard: true,
                  acceptUpi: true,
                  acceptSplitPartPayment: true,
                  acceptWallet: true,
                  acceptCreditUdhaar: true,
                  acceptSodexo: true,
                },
                'Enabled All Payment Modes'
              )
            }
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <ToggleSwitch
                checked={user.permissions.paymentControl.acceptCash}
                onChange={(v) => updatePermGroup('paymentControl', { acceptCash: v })}
                label="Cash"
                description="Standard cash drawer checkout"
              />
              <ToggleSwitch
                checked={user.permissions.paymentControl.acceptCard}
                onChange={(v) => updatePermGroup('paymentControl', { acceptCard: v })}
                label="Credit / Debit Card"
                description="POS card swipe with ref"
              />
              <ToggleSwitch
                checked={user.permissions.paymentControl.acceptUpi}
                onChange={(v) => updatePermGroup('paymentControl', { acceptUpi: v })}
                label="UPI QR"
                description="Instant UPI QR & UTR ref"
              />
              <ToggleSwitch
                checked={user.permissions.paymentControl.acceptSplitPartPayment}
                onChange={(v) =>
                  updatePermGroup('paymentControl', { acceptSplitPartPayment: v })
                }
                label="Split / Part Payment"
                description="Combined Cash + UPI + Card"
              />
              <ToggleSwitch
                checked={user.permissions.paymentControl.acceptWallet}
                onChange={(v) => updatePermGroup('paymentControl', { acceptWallet: v })}
                label="Wallet"
                description="Mobile wallet tender"
              />
              <ToggleSwitch
                checked={user.permissions.paymentControl.acceptCreditUdhaar}
                onChange={(v) => updatePermGroup('paymentControl', { acceptCreditUdhaar: v })}
                label="Credit / Udhaar"
                description="Customer due ledger billing"
                badge="Due Risk"
                badgeTone="amber"
              />
              <ToggleSwitch
                checked={user.permissions.paymentControl.acceptSodexo}
                onChange={(v) => updatePermGroup('paymentControl', { acceptSodexo: v })}
                label="Sodexo / Meal Card"
                description="Food & meal card tender"
              />
            </div>
          </PermissionSectionCard>

          <PermissionSectionCard
            icon={ShieldAlert}
            title="Change Payment Options After Bill Print & Refunds"
            subtitle="Controls switching payment mode (Cash ↔ UPI ↔ Card ↔ Split) once a bill is already printed."
            badge="Post-Print Payment"
            badgeTone="crimson"
          >
            <ToggleSwitch
              checked={user.permissions.paymentControl.changePaymentAfterPrint}
              onChange={(v) =>
                updatePermGroup(
                  'paymentControl',
                  { changePaymentAfterPrint: v },
                  'Updated Change Payment After Bill Print'
                )
              }
              label="Change Payment Options After Bill Print"
              description="Allow operator to switch Cash / Card / UPI / Split on a Printed bill via Settle Bill."
              badge="After Print"
              badgeTone="crimson"
            />
            <ToggleSwitch
              checked={user.permissions.paymentControl.changePaymentAfterPaid}
              disabled={!user.permissions.paymentControl.changePaymentAfterPrint}
              onChange={(v) =>
                updatePermGroup(
                  'paymentControl',
                  { changePaymentAfterPaid: v },
                  'Updated Change Payment on Paid Bill'
                )
              }
              label="Allow Changing Payment on Already Paid Bills"
              description="Permits updating payment mode in Today's Sales (Reports -> Edit Payment) after bill is Paid."
              badge="Reports Edit"
              badgeTone="amber"
            />

            <AuthGateSelector
              label="Password Requirement to Change Payment After Print"
              description="Challenge shown before committing a payment method change on a printed bill."
              disabled={!user.permissions.paymentControl.changePaymentAfterPrint}
              value={user.permissions.paymentControl.changePaymentAuthGate}
              onChange={(v) =>
                updatePermGroup(
                  'paymentControl',
                  { changePaymentAuthGate: v },
                  'Updated Post-Print Payment Auth Gate'
                )
              }
            />

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <label className="mb-1 block text-[11px] font-bold text-slate-700">
                Allowed Window for Post-Print Payment Changes
              </label>
              <select
                disabled={!user.permissions.paymentControl.changePaymentAfterPrint}
                value={user.permissions.paymentControl.changePaymentWindowMinutes}
                onChange={(e) =>
                  updatePermGroup(
                    'paymentControl',
                    { changePaymentWindowMinutes: Number(e.target.value) },
                    'Updated Payment Change Time Window'
                  )
                }
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 focus:border-[#a61d24] focus:outline-none"
              >
                <option value={15}>Within 15 minutes of bill print</option>
                <option value={30}>Within 30 minutes of bill print</option>
                <option value={60}>Within 1 hour of bill print</option>
                <option value={120}>Within 2 hours of bill print</option>
                <option value={-1}>Same Shift / Unlimited</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <ToggleSwitch
                checked={user.permissions.paymentControl.markBillPaidWithoutSettlement}
                onChange={(v) =>
                  updatePermGroup('paymentControl', { markBillPaidWithoutSettlement: v })
                }
                label='Quick "Mark Paid" Button'
                description="One-click mark paid in OrdersView."
              />
              <ToggleSwitch
                checked={user.permissions.paymentControl.processRefund}
                onChange={(v) =>
                  updatePermGroup(
                    'paymentControl',
                    { processRefund: v },
                    'Updated Process Refund Permission'
                  )
                }
                label="Process Refunds / Returns"
                description="Refund settled bills to customer."
                badge="High Risk"
                badgeTone="crimson"
              />
            </div>

            {user.permissions.paymentControl.processRefund && (
              <AuthGateSelector
                label="Password Requirement for Processing Refunds"
                value={user.permissions.paymentControl.refundAuthGate}
                onChange={(v) =>
                  updatePermGroup(
                    'paymentControl',
                    { refundAuthGate: v },
                    'Updated Refund Auth Gate'
                  )
                }
              />
            )}
          </PermissionSectionCard>
        </div>
      )}

      {/* TAB 5: CLIENT COUNTER & STORE OPS */}
      {activeTab === 'ops' && (
        <PermissionSectionCard
          icon={Monitor}
          title="Client Sessions, Inventory & Store Controls"
          subtitle="Manage Item On/Off, stock adjustments, cash drawer/petty cash, reports, and store open/close."
          onEnableAll={() =>
            updatePermGroup(
              'clientAndStoreOps',
              {
                canLoginToClient: true,
                allowConcurrentSessions: true,
                toggleItemAvailability: true,
                adjustInventoryStock: true,
                openCashDrawerAndCashFlow: true,
                viewSalesReports: true,
                exportReports: true,
                toggleStoreOpenClose: true,
              },
              'Enabled All Store & Client Ops Permissions'
            )
          }
        >
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            <ToggleSwitch
              checked={user.permissions.clientAndStoreOps.canLoginToClient}
              onChange={(v) => updatePermGroup('clientAndStoreOps', { canLoginToClient: v })}
              label="Allow Client POS Login"
              description="Master access to log into FreshMart POS Client."
            />
            <ToggleSwitch
              checked={user.permissions.clientAndStoreOps.allowConcurrentSessions}
              onChange={(v) =>
                updatePermGroup('clientAndStoreOps', { allowConcurrentSessions: v })
              }
              label="Concurrent Multi-Counter Login"
              description="Permit simultaneous active login across >1 counter."
            />
            <ToggleSwitch
              checked={user.permissions.clientAndStoreOps.toggleItemAvailability}
              onChange={(v) =>
                updatePermGroup('clientAndStoreOps', { toggleItemAvailability: v })
              }
              label="Item On/Off Availability Toggle"
              description="Mark grocery items ON/OFF in InventoryView."
            />
            <ToggleSwitch
              checked={user.permissions.clientAndStoreOps.adjustInventoryStock}
              onChange={(v) =>
                updatePermGroup('clientAndStoreOps', { adjustInventoryStock: v })
              }
              label="Adjust Inventory Stock & Add Products"
              description="Modify stock counts and create new catalog SKUs."
            />
            <ToggleSwitch
              checked={user.permissions.clientAndStoreOps.openCashDrawerAndCashFlow}
              onChange={(v) =>
                updatePermGroup('clientAndStoreOps', { openCashDrawerAndCashFlow: v })
              }
              label="Cash Flow Ledger & Manual Cash Drawer"
              description="Post Expense, Withdrawal, or Cash Top-Up entries."
            />
            <ToggleSwitch
              checked={user.permissions.clientAndStoreOps.viewSalesReports}
              onChange={(v) => updatePermGroup('clientAndStoreOps', { viewSalesReports: v })}
              label="View Sales, GST & Z-Reports"
              description="Access ReportsView & Sales Summary breakdown."
            />
            <ToggleSwitch
              checked={user.permissions.clientAndStoreOps.exportReports}
              onChange={(v) => updatePermGroup('clientAndStoreOps', { exportReports: v })}
              label="Export Billing & GST Reports"
              description="Download CSV/PDF sales and tax summaries."
            />
            <ToggleSwitch
              checked={user.permissions.clientAndStoreOps.toggleStoreOpenClose}
              onChange={(v) =>
                updatePermGroup('clientAndStoreOps', { toggleStoreOpenClose: v })
              }
              label="Store Open/Close & POS Settings"
              description="Modify FreshMart StoreSettings (biller name, open/closed status)."
              badge="Admin Only"
              badgeTone="crimson"
            />
          </div>
        </PermissionSectionCard>
      )}
    </div>
  );
}

function PolicyPill({ label, value, ok, warn = false }) {
  const pillStyle = !ok
    ? 'border-red-200 bg-red-50/70 text-[#a61d24]'
    : warn
    ? 'border-amber-200 bg-amber-50/80 text-amber-900'
    : 'border-emerald-200 bg-emerald-50/70 text-emerald-800';

  return (
    <div className={`rounded-lg border px-2.5 py-1.5 ${pillStyle}`}>
      <div className="text-[10px] font-semibold uppercase tracking-wide opacity-75">{label}</div>
      <div className="mt-0.5 truncate text-[11px] font-bold">{value}</div>
    </div>
  );
}
