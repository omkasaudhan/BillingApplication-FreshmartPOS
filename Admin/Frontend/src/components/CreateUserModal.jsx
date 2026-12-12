import { useState } from 'react';
import { KeyRound, ShieldPlus, UserPlus, X } from 'lucide-react';
import { ROLE_TEMPLATES, getRolePermissions } from '../data/seedData';
import { AuthGateSelector, ToggleSwitch } from './ui/Controls';

export default function CreateUserModal({ counters, existingUsernames, onClose, onCreate }) {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState('cashier');
  const [authMethod, setAuthMethod] = useState('password_and_pin');
  const [passwordValue, setPasswordValue] = useState('Fresh@1234');
  const [quickPin, setQuickPin] = useState('1234');
  const [allCounters, setAllCounters] = useState(false);
  const [selectedCounters, setSelectedCounters] = useState([1, 2]);
  const [reprintPasswordPolicy, setReprintPasswordPolicy] = useState('supervisor_password');
  const [changePaymentAfterPrint, setChangePaymentAfterPrint] = useState(false);
  const [editItemsAfterPrint, setEditItemsAfterPrint] = useState(false);
  const [editTokenAfterPrint, setEditTokenAfterPrint] = useState(false);
  const [error, setError] = useState('');

  const handleRolePresetChange = (nextRole) => {
    setRoleId(nextRole);
    const tpl = getRolePermissions(nextRole);
    setReprintPasswordPolicy(tpl.printAndReprint.reprintPasswordPolicy);
    setChangePaymentAfterPrint(tpl.paymentControl.changePaymentAfterPrint);
    setEditItemsAfterPrint(tpl.billEditAfterPrint.editItemsAfterPrint);
    setEditTokenAfterPrint(tpl.tokenControl.editTokenAfterPrint);
    if (nextRole === 'manager' || nextRole === 'supervisor') {
      setAllCounters(true);
    }
  };

  const toggleCounter = (id) => {
    setSelectedCounters((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanUser = username.trim().toLowerCase();
    if (!cleanName || !cleanUser) {
      setError('Full name and Client login username are required.');
      return;
    }
    if (existingUsernames.includes(cleanUser)) {
      setError(`Username "${cleanUser}" is already taken.`);
      return;
    }
    if (authMethod !== 'pin_only' && passwordValue.trim().length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (authMethod !== 'password_only' && !/^\d{4,6}$/.test(quickPin.trim())) {
      setError('Quick PIN must be 4 to 6 digits.');
      return;
    }
    if (!allCounters && selectedCounters.length === 0) {
      setError('Assign at least one Client Counter or enable All Counters.');
      return;
    }

    const perms = getRolePermissions(roleId);
    perms.printAndReprint.reprintPasswordPolicy = reprintPasswordPolicy;
    perms.paymentControl.changePaymentAfterPrint = changePaymentAfterPrint;
    perms.billEditAfterPrint.editItemsAfterPrint = editItemsAfterPrint;
    perms.tokenControl.editTokenAfterPrint = editTokenAfterPrint;

    const newUser = {
      id: `USR-${String(Math.floor(100 + Math.random() * 900))}`,
      fullName: cleanName,
      username: cleanUser,
      employeeCode: employeeCode.trim() || `FM-${Math.floor(310 + Math.random() * 680)}`,
      email: email.trim() || `${cleanUser}@freshmartpos.in`,
      phone: phone.trim(),
      roleId,
      status: 'active',
      loginConfig: {
        authMethod,
        passwordValue: passwordValue.trim(),
        quickPin: quickPin.trim(),
        forcePasswordReset: true,
        failedAttempts: 0,
        passwordUpdatedAt: new Date().toISOString().slice(0, 10),
        canApproveSupervisorOverrides: roleId === 'supervisor' || roleId === 'manager',
      },
      allowedCounterIds: allCounters ? ['ALL'] : [...selectedCounters].sort((a, b) => a - b),
      permissions: perms,
      lastLoginAt: null,
      lastLoginCounterId: null,
      createdAt: new Date().toISOString().slice(0, 10),
      notes: 'Created from FreshMart Admin Console.',
    };

    onCreate(newUser);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#1f3e5e] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <UserPlus className="h-5 w-5 text-red-200" />
            <div>
              <h2 className="text-sm font-bold">Add Client POS Login User</h2>
              <p className="text-[11px] text-slate-200">
                Provision credentials, counters, and FreshMart billing permissions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-200 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-[#a61d24]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Staff Full Name *
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (!username) {
                    const slug = e.target.value
                      .trim()
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '.')
                      .replace(/^\.|\.$/g, '');
                    if (slug) setUsername(slug);
                  }
                }}
                placeholder="e.g. Riya Kapoor"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#a61d24] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Client Login Username *
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. riya.pos"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-[#a61d24] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Employee Code
              </label>
              <input
                type="text"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="FM-310"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-[#a61d24] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Phone / Email
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setEmail(e.target.value.includes('@') ? e.target.value : '');
                }}
                placeholder="+91 98xxx xxxxx"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#a61d24] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <KeyRound className="h-3.5 w-3.5 text-[#1f3e5e]" />
              Client Authentication &amp; Role Template
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Permission Preset Role
                </label>
                <select
                  value={roleId}
                  onChange={(e) => handleRolePresetChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium focus:border-[#a61d24] focus:outline-none"
                >
                  {ROLE_TEMPLATES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Client Login Method
                </label>
                <select
                  value={authMethod}
                  onChange={(e) => setAuthMethod(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium focus:border-[#a61d24] focus:outline-none"
                >
                  <option value="password_and_pin">Password + Quick PIN</option>
                  <option value="password_only">Password Only</option>
                  <option value="pin_only">Quick PIN Only</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Initial Password
                </label>
                <input
                  type="text"
                  value={passwordValue}
                  onChange={(e) => setPasswordValue(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs focus:border-[#a61d24] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Quick Counter PIN (4–6 digits)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={quickPin}
                  onChange={(e) => setQuickPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs focus:border-[#a61d24] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Authorized FreshMart Client Counters
              </span>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#1f3e5e]">
                <input
                  type="checkbox"
                  checked={allCounters}
                  onChange={(e) => setAllCounters(e.target.checked)}
                  className="accent-[#a61d24]"
                />
                Allow All Counters
              </label>
            </div>
            {!allCounters && (
              <div className="flex flex-wrap gap-1.5">
                {counters.map((c) => {
                  const active = selectedCounters.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCounter(c.id)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-[#a61d24] bg-[#a61d24] text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2.5 rounded-lg border border-slate-200 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <ShieldPlus className="h-3.5 w-3.5 text-[#a61d24]" />
              Quick Sensitive Access Overrides
            </div>

            <AuthGateSelector
              label="Password Requirement for Reprinting Bill"
              value={reprintPasswordPolicy}
              onChange={setReprintPasswordPolicy}
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <ToggleSwitch
                checked={editItemsAfterPrint}
                onChange={setEditItemsAfterPrint}
                label="Edit After Bill Print"
              />
              <ToggleSwitch
                checked={editTokenAfterPrint}
                onChange={setEditTokenAfterPrint}
                label="Edit Printed Token"
              />
              <ToggleSwitch
                checked={changePaymentAfterPrint}
                onChange={setChangePaymentAfterPrint}
                label="Change Pay After Print"
              />
            </div>
          </div>

          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#a61d24] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#88151b]"
            >
              Create Client User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
