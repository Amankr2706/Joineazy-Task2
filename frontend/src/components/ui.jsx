import { useEffect } from 'react';
import { Inbox, X } from 'lucide-react';

/* ------------------------------- avatars -------------------------------- */

const AVATAR_TONES = [
  'bg-brand-100 text-brand-900',
  'bg-saffron-100 text-amber-900',
  'bg-sky-100 text-sky-900',
  'bg-rose-100 text-rose-900',
  'bg-violet-100 text-violet-900',
  'bg-emerald-100 text-emerald-900',
];

const AVATAR_SIZES = {
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
};

export function Avatar({ name = '?', size = 'md' }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const tone = AVATAR_TONES[name.length % AVATAR_TONES.length];

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center
                  rounded-full font-bold ring-2 ring-surface
                  ${AVATAR_SIZES[size]} ${tone}`}
      title={name}
    >
      {initials}
    </span>
  );
}

export function AvatarStack({ names, max = 4 }) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  return (
    <div className="flex -space-x-2">
      {shown.map((name) => (
        <Avatar key={name} name={name} size="sm" />
      ))}
      {extra > 0 && (
        <span
          className="inline-flex h-7 w-7 items-center justify-center
                     rounded-full bg-ink/10 text-[11px] font-bold ring-2
                     ring-surface"
        >
          +{extra}
        </span>
      )}
    </div>
  );
}

/* -------------------------------- badges -------------------------------- */

const BADGE_TONES = {
  success: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  warning: 'bg-saffron-100 text-amber-900 ring-amber-600/20',
  danger:  'bg-rose-50 text-rose-800 ring-rose-600/20',
  neutral: 'bg-ink/5 text-ink/70 ring-ink/10',
  brand:   'bg-brand-50 text-brand-700 ring-brand-500/20',
};

export function Badge({ tone = 'neutral', icon: Icon, children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5
                  text-xs font-semibold ring-1 ring-inset
                  ${BADGE_TONES[tone]}`}
    >
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}

export const STATUS_BADGE = {
  submitted: { tone: 'success', label: 'Submitted' },
  pending:   { tone: 'warning', label: 'Pending' },
  overdue:   { tone: 'danger',  label: 'Overdue' },
};

/* ------------------------------- progress ------------------------------- */

export function ProgressBar({ value, tone = 'brand', height = 'h-2' }) {
  const colors = {
    brand:   'bg-brand-500',
    success: 'bg-emerald-500',
    warning: 'bg-saffron-400',
  };
  const color = value >= 100 ? colors.success : colors[tone];
  return (
    <div className={`w-full overflow-hidden rounded-full bg-ink/10 ${height}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      />
    </div>
  );
}

/* -------------------------------- layout -------------------------------- */

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-xl text-ink/60">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, hint, tone = 'brand' }) {
  const tones = {
    brand:   'bg-brand-50 text-brand-700',
    warning: 'bg-saffron-100 text-amber-800',
    danger:  'bg-rose-50 text-rose-700',
    success: 'bg-emerald-50 text-emerald-700',
  };
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-ink/60">{label}</p>
        <span className={`rounded-lg p-2 ${tones[tone]}`}>
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink/50">{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div
      className="flex flex-col items-center rounded-xl border border-dashed
                 border-ink/20 bg-surface/60 px-6 py-14 text-center"
    >
      <span className="mb-4 rounded-full bg-brand-50 p-3 text-brand-600">
        <Icon size={22} />
      </span>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink/60">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true">
      <div className="h-10 w-72 rounded-lg bg-ink/10" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-xl bg-ink/10" />
        ))}
      </div>
      <div className="h-64 rounded-xl bg-ink/10" />
    </div>
  );
}

export function ErrorNote({ message }) {
  return (
    <div className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-800">
      {message}
    </div>
  );
}

export function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block text-xs font-medium text-rose-700">
          {error}
        </span>
      ) : (
        hint && <span className="mt-1 block text-xs text-ink/50">{hint}</span>
      )}
    </label>
  );
}

/** Small spinning loader for buttons. */
export function Spinner({ className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2
                  border-current border-t-transparent ${className}`}
    />
  );
}

/* --------------------------------- modal -------------------------------- */

export function Modal({ open, onClose, title, subtitle, children, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center
                 sm:items-center sm:p-4"
    >
      <div
        className="absolute inset-0 animate-fade bg-ink/55 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative max-h-[92vh] w-full animate-pop overflow-y-auto
                    rounded-t-2xl bg-surface shadow-lift sm:rounded-2xl
                    ${wide ? 'max-w-2xl' : 'max-w-md'}`}
      >
        <div className="flex items-start justify-between gap-4 p-6 pb-2">
          <div>
            <h2 className="text-xl font-bold">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-ink/60">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink/50 hover:bg-ink/5"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6 pt-4">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  busy,
  onConfirm,
  onClose,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-ink/70">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-soft" onClick={onClose}>
          Cancel
        </button>
        <button className="btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
