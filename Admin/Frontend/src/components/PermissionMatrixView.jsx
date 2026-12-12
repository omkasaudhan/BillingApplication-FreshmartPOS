import { useState } from 'react';
import { Check, Lock, Minus, ShieldAlert, Unlock } from 'lucide-react';
import { AUTH_GATE_SHORT, detectMatchingRole } from '../utils/policyEngine';
import { RoleBadge, StatusBadge } from './ui/Controls';

const MATRIX_GROUPS = [
  { id: 'all', label: 'All Controls' },
  { id: 'pre', label: 'Billing & Before Print' },
  { id: 'post', label: 'After Printed Bill' },
  { id: 'token', label: 'Token & Reprint Password' },
  { id: 'pay', label: 'Payment After Print' },
  { id: 'ops', label: 'Store Ops' },
];

const COLUMNS = [
  {
    id: 'login',
    group: 'ops',
    label: 'Client Login',
    type: 'bool',
    get: (u) => u.permissions.clientAndStoreOps.canLoginToClient,
    set: (u, val) => {
      u.permissions.clientAndStoreOps.canLoginToClient = val;
    },
  },
  {
    id: 'createBill',
    group: 'pre',
    label: 'Create Bill',
    type: 'bool',
    get: (u) => u.permissions.billing.createBill,
    set: (u, val) => {
      u.permissions.billing.createBill = val;
    },
  },
  {
    id: 'beforeEdit',
    group: 'pre',
    label: 'Edit Before Print',
    type: 'bool',
    get: (u) => u.permissions.billEditBeforePrint.addOrRemoveItems,
    set: (u, val) => {
      u.permissions.billEditBeforePrint.addOrRemoveItems = val;
    },
  },
  {
    id: 'discount',
    group: 'pre',
    label: 'Discount',
    type: 'bool',
    get: (u) => u.permissions.billing.applyDiscount,
    set: (u, val) => {
      u.permissions.billing.applyDiscount = val;
    },
  },
  {
    id: 'afterEdit',
    group: 'post',
    label: 'Edit After Print',
    type: 'bool',
    get: (u) => u.permissions.billEditAfterPrint.editItemsAfterPrint,
    set: (u, val) => {
      u.permissions.billEditAfterPrint.editItemsAfterPrint = val;
    },
  },
  {
    id: 'afterPaidEdit',
    group: 'post',
    label: 'Edit Paid Bill',
    type: 'bool',
    get: (u) => u.permissions.billEditAfterPrint.editCompletedPaidBill,
    set: (u, val) => {
      u.permissions.billEditAfterPrint.editCompletedPaidBill = val;
    },
  },
  {
    id: 'voidPrinted',
    group: 'post',
    label: 'Void Printed',
    type: 'bool',
    get: (u) => u.permissions.billEditAfterPrint.voidPrintedBill,
    set: (u, val) => {
      u.permissions.billEditAfterPrint.voidPrintedBill = val;
    },
  },
  {
    id: 'afterPrintGate',
    group: 'post',
    label: 'After-Print Pass',
    type: 'gate',
    get: (u) => u.permissions.billEditAfterPrint.authGate,
    set: (u, val) => {
      u.permissions.billEditAfterPrint.authGate = val;
    },
  },
  {
    id: 'tokenBefore',
    group: 'token',
    label: 'Edit Token (Open)',
    type: 'bool',
    get: (u) => u.permissions.tokenControl.editTokenBeforePrepare,
    set: (u, val) => {
      u.permissions.tokenControl.editTokenBeforePrepare = val;
    },
  },
  {
    id: 'tokenAfter',
    group: 'token',
    label: 'Edit Token (Printed)',
    type: 'bool',
    get: (u) => u.permissions.tokenControl.editTokenAfterPrint,
    set: (u, val) => {
      u.permissions.tokenControl.editTokenAfterPrint = val;
    },
  },
  {
    id: 'tokenGate',
    group: 'token',
    label: 'Token Edit Pass',
    type: 'gate',
    get: (u) => u.permissions.tokenControl.authGateForTokenEdit,
    set: (u, val) => {
      u.permissions.tokenControl.authGateForTokenEdit = val;
    },
  },
  {
    id: 'reprintBill',
    group: 'token',
    label: 'Reprint Bill',
    type: 'bool',
    get: (u) => u.permissions.printAndReprint.reprintBill,
    set: (u, val) => {
      u.permissions.printAndReprint.reprintBill = val;
    },
  },
  {
    id: 'reprintPass',
    group: 'token',
    label: 'Reprint Password',
    type: 'gate',
    get: (u) => u.permissions.printAndReprint.reprintPasswordPolicy,
    set: (u, val) => {
      u.permissions.printAndReprint.reprintPasswordPolicy = val;
    },
  },
  {
    id: 'changePayPost',
    group: 'pay',
    label: 'Pay Change Post-Print',
    type: 'bool',
    get: (u) => u.permissions.paymentControl.changePaymentAfterPrint,
    set: (u, val) => {
      u.permissions.paymentControl.changePaymentAfterPrint = val;
    },
  },
  {
    id: 'changePayPaid',
    group: 'pay',
    label: 'Pay Change on Paid',
    type: 'bool',
    get: (u) => u.permissions.paymentControl.changePaymentAfterPaid,
    set: (u, val) => {
      u.permissions.paymentControl.changePaymentAfterPaid = val;
    },
  },
  {
    id: 'changePayGate',
    group: 'pay',
    label: 'Pay Change Pass',
    type: 'gate',
    get: (u) => u.permissions.paymentControl.changePaymentAuthGate,
    set: (u, val) => {
      u.permissions.paymentControl.changePaymentAuthGate = val;
    },
  },
  {
    id: 'refund',
    group: 'pay',
    label: 'Process Refund',
    type: 'bool',
    get: (u) => u.permissions.paymentControl.processRefund,
    set: (u, val) => {
      u.permissions.paymentControl.processRefund = val;
    },
  },
  {
    id: 'cashFlow',
    group: 'ops',
    label: 'Cash Drawer / Flow',
    type: 'bool',
    get: (u) => u.permissions.clientAndStoreOps.openCashDrawerAndCashFlow,
    set: (u, val) => {
      u.permissions.clientAndStoreOps.openCashDrawerAndCashFlow = val;
    },
  },
  {
    id: 'reports',
    group: 'ops',
    label: 'Sales Reports',
    type: 'bool',
    get: (u) => u.permissions.clientAndStoreOps.viewSalesReports,
    set: (u, val) => {
      u.permissions.clientAndStoreOps.viewSalesReports = val;
    },
  },
];

const GATE_CYCLE = ['none', 'user_password', 'supervisor_password'];

export default function PermissionMatrixView({
  users,
  onUpdateUser,
  onSelectUserAndOpenEditor,
  onLogAudit,
}) {
  const [groupFilter, setGroupFilter] = useState('all');

  const visibleColumns =
    groupFilter === 'all' ? COLUMNS : COLUMNS.filter((c) => c.group === groupFilter);

  const handleToggleCell = (user, col) => {
    const cloned = structuredClone(user);
    if (col.type === 'bool') {
      const nextVal = !col.get(cloned);
      col.set(cloned, nextVal);
      cloned.roleId = detectMatchingRole(cloned.permissions);
      onUpdateUser(cloned);
      onLogAudit(
        'permission_change',
        user.fullName,
        user.id,
        `Matrix Toggle: ${col.label}`,
        `Set ${col.label} to ${nextVal ? 'Allowed' : 'Blocked'} for ${user.username}.`
      );
    } else {
      const cur = col.get(cloned);
      const nextGate = GATE_CYCLE[(GATE_CYCLE.indexOf(cur) + 1) % GATE_CYCLE.length];
      col.set(cloned, nextGate);
      cloned.roleId = detectMatchingRole(cloned.permissions);
      onUpdateUser(cloned);
      onLogAudit(
        'permission_change',
        user.fullName,
        user.id,
        `Matrix Gate Cycle: ${col.label}`,
        `Changed ${col.label} to ${AUTH_GATE_SHORT[nextGate]} for ${user.username}.`
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Cross-User Billing &amp; Security Permission Matrix
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Click any cell to toggle access or cycle password policies (<span className="font-semibold">Direct &rarr; User Pass &rarr; Sup Pass</span>).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
          {MATRIX_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupFilter(g.id)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                groupFilter === g.id
                  ? 'bg-[#1f3e5e] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold text-slate-600">
                <th className="sticky left-0 z-10 min-w-[210px] border-r border-slate-200 bg-slate-50 px-4 py-3">
                  Client User / Role
                </th>
                {visibleColumns.map((col) => (
                  <th
                    key={col.id}
                    className="min-w-[112px] border-r border-slate-100 px-2.5 py-3 text-center whitespace-nowrap"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/60">
                  <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectUserAndOpenEditor(user.id)}
                      className="text-left hover:underline"
                    >
                      <div className="font-bold text-slate-900">{user.fullName}</div>
                    </button>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] text-slate-500">@{user.username}</span>
                      <StatusBadge status={user.status} />
                      <RoleBadge roleId={user.roleId} />
                    </div>
                  </td>

                  {visibleColumns.map((col) => {
                    const val = col.get(user);
                    if (col.type === 'bool') {
                      return (
                        <td key={col.id} className="border-r border-slate-100 px-2 py-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleCell(user, col)}
                            title={`Click to ${val ? 'block' : 'allow'} ${col.label}`}
                            className={`inline-flex h-7 w-14 items-center justify-center rounded-md border text-[11px] font-bold transition-all ${
                              val
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-[#a61d24]'
                            }`}
                          >
                            {val ? <Check className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                          </button>
                        </td>
                      );
                    }

                    const gateBadge =
                      val === 'none'
                        ? {
                            cls: 'border-emerald-200 bg-emerald-50 text-emerald-700',
                            Icon: Unlock,
                          }
                        : val === 'user_password'
                        ? {
                            cls: 'border-sky-200 bg-sky-50 text-[#1f3e5e]',
                            Icon: Lock,
                          }
                        : {
                            cls: 'border-red-200 bg-red-50 text-[#a61d24]',
                            Icon: ShieldAlert,
                          };
                    const GateIcon = gateBadge.Icon;

                    return (
                      <td key={col.id} className="border-r border-slate-100 px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleCell(user, col)}
                          title="Click to cycle: Direct -> User Pass -> Sup Pass"
                          className={`inline-flex items-center justify-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold whitespace-nowrap transition-all hover:brightness-95 ${gateBadge.cls}`}
                        >
                          <GateIcon className="h-3 w-3 shrink-0" />
                          {AUTH_GATE_SHORT[val]}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
