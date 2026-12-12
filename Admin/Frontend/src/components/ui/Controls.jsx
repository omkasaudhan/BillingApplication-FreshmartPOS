import { Lock, ShieldAlert, ShieldCheck, Unlock } from 'lucide-react';
import { ROLE_TEMPLATES } from '../../data/seedData';

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  badge,
  badgeTone = 'slate',
}) {
  const toneClasses = {
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
    sky: 'bg-sky-50 text-sky-700 border-sky-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    crimson: 'bg-red-50 text-[#a61d24] border-red-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  return (
    <label
      className={`flex items-start justify-between gap-4 rounded-lg border px-3.5 py-2.5 transition-colors ${
        disabled
          ? 'cursor-not-allowed border-slate-200 bg-slate-50/70 opacity-60'
          : checked
          ? 'cursor-pointer border-slate-200 bg-white hover:border-slate-300'
          : 'cursor-pointer border-slate-200/80 bg-slate-50/40 hover:border-slate-300 hover:bg-white'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold text-slate-800">{label}</span>
          {badge && (
            <span
              className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                toneClasses[badgeTone] || toneClasses.slate
              }`}
            >
              {badge}
            </span>
          )}
        </div>
        {description && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{description}</p>}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={(e) => {
          e.preventDefault();
          if (!disabled) onChange(!checked);
        }}
        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#a61d24]/30 ${
          checked ? 'bg-[#a61d24]' : 'bg-slate-300'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-4.5' : 'translate-x-1'
          }`}
        />
      </button>
    </label>
  );
}

export function AuthGateSelector({ value, onChange, label, description, disabled = false }) {
  const options = [
    {
      id: 'none',
      title: 'No Password',
      subtitle: 'Direct access',
      icon: Unlock,
      activeClass: 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20',
    },
    {
      id: 'user_password',
      title: "User's Password",
      subtitle: 'Own pass / PIN',
      icon: Lock,
      activeClass: 'border-[#1f3e5e] bg-[#1f3e5e]/5 text-[#1f3e5e] ring-1 ring-[#1f3e5e]/20',
    },
    {
      id: 'supervisor_password',
      title: 'Supervisor Pass',
      subtitle: 'Sup / Mgr override',
      icon: ShieldAlert,
      activeClass: 'border-[#a61d24] bg-red-50 text-[#a61d24] ring-1 ring-[#a61d24]/20',
    },
  ];

  return (
    <div
      className={`rounded-lg border border-slate-200 bg-slate-50/70 p-3 ${
        disabled ? 'opacity-60 pointer-events-none' : ''
      }`}
    >
      <div className="mb-2">
        <div className="text-xs font-bold text-slate-800">{label}</div>
        {description && <p className="mt-0.5 text-[11px] text-slate-500">{description}</p>}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(opt.id)}
              className={`flex items-start gap-2 rounded-md border px-2.5 py-2 text-left transition-all ${
                active
                  ? opt.activeClass
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-800'
              }`}
            >
              <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold leading-tight">{opt.title}</div>
                <div className="mt-0.5 text-[10px] opacity-80 leading-tight">{opt.subtitle}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    suspended: 'bg-amber-50 text-amber-800 border-amber-200',
    locked: 'bg-red-50 text-[#a61d24] border-red-200',
  };
  const dots = {
    active: 'bg-emerald-500',
    suspended: 'bg-amber-500',
    locked: 'bg-[#a61d24]',
  };
  const labels = {
    active: 'Active',
    suspended: 'Suspended',
    locked: 'Locked',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
        styles[status] || styles.active
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status] || dots.active}`} />
      {labels[status] || status}
    </span>
  );
}

export function RoleBadge({ roleId }) {
  if (roleId === 'custom') {
    return (
      <span className="inline-flex items-center gap-1 rounded border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700">
        <ShieldCheck className="h-3 w-3" />
        Custom Policy
      </span>
    );
  }
  const role = ROLE_TEMPLATES.find((r) => r.id === roleId);
  const accentStyles = {
    slate: 'border-slate-200 bg-slate-100 text-slate-700',
    blue: 'border-sky-200 bg-sky-50 text-[#1f3e5e]',
    amber: 'border-amber-200 bg-amber-50 text-amber-800',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  };
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${
        accentStyles[role?.accent || 'slate']
      }`}
    >
      {role?.name || roleId}
    </span>
  );
}

export function PermissionSectionCard({
  icon: Icon,
  title,
  subtitle,
  badge,
  badgeTone = 'slate',
  onEnableAll,
  onLockAll,
  children,
}) {
  const toneMap = {
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
    sky: 'bg-sky-50 text-sky-700 border-sky-200',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    crimson: 'bg-red-50 text-[#a61d24] border-red-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="flex items-start gap-2.5">
          {Icon && (
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#1f3e5e]">
              <Icon className="h-4 w-4" />
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
              {badge && (
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    toneMap[badgeTone] || toneMap.slate
                  }`}
                >
                  {badge}
                </span>
              )}
            </div>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
        </div>

        {(onEnableAll || onLockAll) && (
          <div className="flex items-center gap-1.5">
            {onEnableAll && (
              <button
                type="button"
                onClick={onEnableAll}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                Allow All
              </button>
            )}
            {onLockAll && (
              <button
                type="button"
                onClick={onLockAll}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-[#a61d24]"
              >
                Restrict All
              </button>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2.5 p-4">{children}</div>
    </section>
  );
}
