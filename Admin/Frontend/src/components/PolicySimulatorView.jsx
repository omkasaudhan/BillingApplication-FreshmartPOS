import { useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Play,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { evaluateClientAction } from '../utils/policyEngine';

const BILL_STATES = [
  { id: 'draft_cart', label: 'New Cart (Before Print)' },
  { id: 'held_bill', label: 'Held Bill (Hold Status)' },
  { id: 'token_issued', label: 'Token Issued (TK-045)' },
  { id: 'printed_unpaid', label: 'Printed Bill (Unpaid)' },
  { id: 'completed_paid', label: 'Completed / Paid Bill' },
];

const SIM_ACTIONS = [
  { id: 'client_login', label: 'Sign In to Client POS' },
  { id: 'edit_before_print', label: 'Edit Items / Qty BEFORE Printed Bill' },
  { id: 'edit_after_print', label: 'Edit Items / Discount AFTER Printed Bill' },
  { id: 'void_printed_bill', label: 'Void / Cancel Printed Bill' },
  { id: 'edit_token_before_prepare', label: 'Edit Token BEFORE Preparation' },
  { id: 'edit_token_after_print', label: 'Edit Token AFTER Token Print' },
  { id: 'reprint_bill', label: 'Reprint Tax Invoice (Duplicate Copy)' },
  { id: 'change_payment_after_print', label: 'Change Payment Option AFTER Bill Print' },
  { id: 'apply_discount_15', label: 'Apply 15% Bill Discount' },
  { id: 'process_refund', label: 'Process Bill Refund' },
  { id: 'open_cash_flow', label: 'Open Cash Drawer / Post Expense' },
];

export default function PolicySimulatorView({ users, counters, onLogAudit }) {
  const [selectedUserId, setSelectedUserId] = useState(users[3]?.id || users[0]?.id || '');
  const [selectedCounterId, setSelectedCounterId] = useState(counters[0]?.id || 1);
  const [billState, setBillState] = useState('printed_unpaid');
  const [action, setAction] = useState('reprint_bill');
  const [reprintAttemptCount, setReprintAttemptCount] = useState(1);
  const [minutesSincePrint, setMinutesSincePrint] = useState(10);
  const [challengeSecret, setChallengeSecret] = useState('');
  const [challengeFeedback, setChallengeFeedback] = useState(null);

  const user = users.find((u) => u.id === selectedUserId) || users[0];
  const counter = counters.find((c) => c.id === selectedCounterId) || counters[0];

  if (!user || !counter) return null;

  const result = evaluateClientAction({
    user,
    counter,
    billState,
    action,
    reprintAttemptCount,
    minutesSincePrint,
  });

  const handleTestCredential = (e) => {
    e.preventDefault();
    const secret = challengeSecret.trim();
    if (!secret) return;

    if (result.authGate === 'user_password') {
      const matched =
        secret === user.loginConfig.passwordValue || secret === user.loginConfig.quickPin;
      setChallengeFeedback({
        ok: matched,
        text: matched
          ? `Verified! ${user.fullName}'s password/PIN unlocked this Client POS action.`
          : `Invalid password/PIN for ${user.fullName}. (Expected password "${user.loginConfig.passwordValue}" or PIN "${user.loginConfig.quickPin}")`,
      });
    } else if (result.authGate === 'supervisor_password') {
      const approver = users.find(
        (u) =>
          u.status === 'active' &&
          u.loginConfig.canApproveSupervisorOverrides &&
          (secret === u.loginConfig.passwordValue || secret === u.loginConfig.quickPin)
      );
      setChallengeFeedback({
        ok: Boolean(approver),
        text: approver
          ? `Supervisor Override Approved by ${approver.fullName} (@${approver.username})!`
          : 'Denied: Entered secret does not belong to an active user with Supervisor Override authority.',
      });
    }
    onLogAudit(
      'policy_test',
      `${user.fullName} @ ${counter.name}`,
      user.id,
      `Simulated: ${SIM_ACTIONS.find((a) => a.id === action)?.label || action}`,
      `Result: ${result.decision} (${result.headline})`
    );
  };

  const decisionCardStyle =
    result.decision === 'ALLOWED'
      ? 'border-emerald-300 bg-emerald-50/70'
      : result.decision === 'AUTH_REQUIRED'
      ? 'border-amber-300 bg-amber-50/80'
      : 'border-red-300 bg-red-50/80';

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <Play className="h-4 w-4 text-[#a61d24]" />
          <h2 className="text-base font-extrabold text-slate-900">
            Client POS Policy Simulator &amp; Override Tester
          </h2>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Dry-run any FreshMart Client action to verify before/after print rules, token edits, reprint passwords, and post-print payment switches before deploying to counters.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Simulation Inputs */}
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              1. Client Operator
            </label>
            <select
              value={user.id}
              onChange={(e) => {
                setSelectedUserId(e.target.value);
                setChallengeFeedback(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:border-[#a61d24] focus:outline-none"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName} (@{u.username}) &mdash; {u.roleId} [{u.status}]
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              2. Target FreshMart Counter
            </label>
            <select
              value={counter.id}
              onChange={(e) => {
                setSelectedCounterId(Number(e.target.value));
                setChallengeFeedback(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:border-[#a61d24] focus:outline-none"
            >
              {counters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.section})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              3. Current Bill Lifecycle State
            </label>
            <select
              value={billState}
              onChange={(e) => {
                setBillState(e.target.value);
                setChallengeFeedback(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:border-[#a61d24] focus:outline-none"
            >
              {BILL_STATES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              4. Client Action to Test
            </label>
            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setChallengeFeedback(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold focus:border-[#a61d24] focus:outline-none"
            >
              {SIM_ACTIONS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Reprint Copy #
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={reprintAttemptCount}
                onChange={(e) => setReprintAttemptCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Mins Since Bill Print
              </label>
              <input
                type="number"
                min={0}
                max={480}
                value={minutesSincePrint}
                onChange={(e) => setMinutesSincePrint(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Simulation Decision Output */}
        <div className="space-y-4 lg:col-span-7">
          <div className={`rounded-xl border p-5 shadow-xs ${decisionCardStyle}`}>
            <div className="flex items-start gap-3">
              {result.decision === 'ALLOWED' ? (
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
              ) : result.decision === 'AUTH_REQUIRED' ? (
                <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
              ) : (
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#a61d24]" />
              )}

              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-white/80 px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-slate-800">
                    {result.decision}
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900">{result.headline}</h3>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  {result.explanation}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {result.matchedRules.map((rule) => (
                    <code
                      key={rule}
                      className="rounded border border-slate-300/80 bg-white/90 px-2 py-0.5 text-[11px] text-slate-800"
                    >
                      {rule}
                    </code>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {result.decision === 'AUTH_REQUIRED' && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <KeyRound className="h-4 w-4 text-[#1f3e5e]" />
                Interactive Password / PIN Override Verification
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {result.authGate === 'supervisor_password'
                  ? 'Try an active supervisor password or PIN (e.g. Priya: "Priya#4580" / "4580", Rajesh: "Fresh@2026" / "9001").'
                  : `Try ${user.fullName}'s password ("${user.loginConfig.passwordValue}") or Quick PIN ("${user.loginConfig.quickPin}").`}
              </p>

              <form onSubmit={handleTestCredential} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={challengeSecret}
                  onChange={(e) => setChallengeSecret(e.target.value)}
                  placeholder="Enter password or Quick PIN..."
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-[#a61d24] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#1f3e5e] px-4 py-2 text-xs font-bold text-white hover:bg-[#162e47]"
                >
                  Verify Prompt
                </button>
              </form>

              {challengeFeedback && (
                <div
                  className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                    challengeFeedback.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-[#a61d24]'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>{challengeFeedback.text}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
