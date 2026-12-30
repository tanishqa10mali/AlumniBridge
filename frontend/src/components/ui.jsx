// The design kit: small reusable pieces used by every screen.
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icons';

export const cx = (...parts) => parts.filter(Boolean).join(' ');

/* ---------- Spinner ---------- */
export function Spinner({ size = 18, className = '' }) {
  return (
    <svg className={cx('animate-spin', className)} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- Buttons ---------- */
const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  accent: 'bg-gold text-brand-dark hover:bg-gold-dark',
  outline: 'border border-line bg-white text-ink hover:bg-surface',
  ghost: 'text-brand hover:bg-brand/10',
  danger: 'bg-danger text-white hover:bg-danger/90',
};
const SIZES = { sm: 'h-9 px-3 text-sm', md: 'h-11 px-4 text-[15px]', lg: 'h-12 px-5 text-base' };
const BTN_BASE = 'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';

export function Button({ variant = 'primary', size = 'md', loading = false, full = false, icon, className, children, disabled, type = 'button', ...rest }) {
  return (
    <button type={type} disabled={disabled || loading} className={cx(BTN_BASE, VARIANTS[variant], SIZES[size], full && 'w-full', className)} {...rest}>
      {loading ? <Spinner /> : icon ? <Icon name={icon} size={18} /> : null}
      {children}
    </button>
  );
}

// A link that looks like a button (never put a <button> inside a <Link>)
export function ButtonLink({ to, variant = 'primary', size = 'md', full = false, icon, className, children, ...rest }) {
  return (
    <Link to={to} className={cx(BTN_BASE, VARIANTS[variant], SIZES[size], full && 'w-full', className)} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </Link>
  );
}

/* ---------- Form fields ---------- */
function FieldShell({ label, hint, error, htmlFor, children }) {
  return (
    <div className="space-y-1.5">
      {label && <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">{label}</label>}
      {children}
      {error ? <p className="text-sm text-danger">{error}</p> : hint ? <p className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}
const FIELD = 'w-full rounded-lg border bg-white px-3 text-base text-ink placeholder:text-muted/70 focus:border-brand-mid focus:outline-none focus:ring-2 focus:ring-brand-mid/30 disabled:bg-surface';

export function Input({ label, hint, error, id, className, ...rest }) {
  const autoId = useId();
  const fid = id || autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={fid}>
      <input id={fid} className={cx(FIELD, 'h-11', error ? 'border-danger' : 'border-line', className)} {...rest} />
    </FieldShell>
  );
}

export function Textarea({ label, hint, error, id, rows = 4, className, ...rest }) {
  const autoId = useId();
  const fid = id || autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={fid}>
      <textarea id={fid} rows={rows} className={cx(FIELD, 'py-2.5', error ? 'border-danger' : 'border-line', className)} {...rest} />
    </FieldShell>
  );
}

export function Select({ label, hint, error, id, className, children, ...rest }) {
  const autoId = useId();
  const fid = id || autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} htmlFor={fid}>
      <select id={fid} className={cx(FIELD, 'h-11', error ? 'border-danger' : 'border-line', className)} {...rest}>{children}</select>
    </FieldShell>
  );
}

/* ---------- Surfaces ---------- */
export function Card({ padded = true, className, children, ...rest }) {
  return <div className={cx('rounded-xl border border-line bg-white', padded && 'p-4', className)} {...rest}>{children}</div>;
}

const AVATAR_SIZES = { xs: 'h-6 w-6 text-[10px]', sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg', xl: 'h-20 w-20 text-2xl' };
export function Avatar({ src, name = '', size = 'md', className }) {
  const [failed, setFailed] = useState(false);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
  if (src && !failed) {
    return <img src={src} alt="" onError={() => setFailed(true)} className={cx('shrink-0 rounded-full bg-tint object-cover', AVATAR_SIZES[size], className)} />;
  }
  return (
    <span aria-hidden="true" className={cx('inline-flex shrink-0 items-center justify-center rounded-full bg-tint font-semibold text-brand', AVATAR_SIZES[size], className)}>
      {initials}
    </span>
  );
}

const BADGE_TONES = {
  neutral: 'bg-surface text-muted border border-line',
  brand: 'bg-tint text-brand-dark',
  success: 'bg-success/10 text-success',
  warn: 'bg-warn/10 text-warn',
  danger: 'bg-danger/10 text-danger',
  gold: 'bg-gold/20 text-brand-dark',
};
export function Badge({ tone = 'neutral', icon, className, children }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', BADGE_TONES[tone], className)}>
      {icon && <Icon name={icon} size={12} strokeWidth={2.5} />}
      {children}
    </span>
  );
}

// Toggle pill, used for filters and interests
export function Chip({ selected = false, className, children, ...rest }) {
  return (
    <button type="button" aria-pressed={selected}
      className={cx('inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium transition-colors',
        selected ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:border-brand-mid', className)}
      {...rest}>
      {children}
    </button>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div role="tablist" className={cx('no-scrollbar flex overflow-x-auto border-b border-line', className)}>
      {tabs.map((t) => {
        const active = t.key === value;
        return (
          <button key={t.key} role="tab" type="button" aria-selected={active} onClick={() => onChange(t.key)}
            className={cx('relative h-11 shrink-0 px-4 text-[15px] transition-colors', active ? 'font-semibold text-brand-dark' : 'font-medium text-muted hover:text-ink')}>
            {t.label}
            {t.count != null && <span className="ml-1.5 text-sm font-normal text-muted">{t.count}</span>}
            {active && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-gold" />}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Bottom sheet (slides up on phones, centred dialog on laptops) ---------- */
export function BottomSheet({ open, onClose, title, children }) {
  const panelRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} />
      <div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className="sheet-enter absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-2xl bg-white pb-safe outline-none md:inset-auto md:left-1/2 md:top-1/2 md:w-full md:max-w-md md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-line bg-white px-4 py-3">
          <h2 className="text-base font-semibold text-brand-dark">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface">
            <Icon name="x" size={20} />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Loading and empty states ---------- */
export function Skeleton({ className }) {
  return <div className={cx('animate-pulse rounded-md bg-line', className)} />;
}

export function EmptyState({ icon = 'sparkles', title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-tint text-brand"><Icon name={icon} size={24} /></span>
      <h3 className="mt-3 text-base font-semibold text-brand-dark">{title}</h3>
      {children && <p className="mt-1 max-w-xs text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ---------- Progress ring (profile completion) and stars (alumni rating) ---------- */
export function ProgressRing({ value = 0, size = 72, stroke = 7, label = 'Progress' }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`${label} ${Math.round(v)} percent`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={v >= 100 ? 'var(--color-success)' : 'var(--color-brand)'}
          strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - v / 100)} />
      </svg>
      <span className="absolute text-sm font-bold text-brand-dark">{Math.round(v)}%</span>
    </div>
  );
}

export function Stars({ value = 0, max = 5, size = 16 }) {
  return (
    <span className="inline-flex gap-0.5 text-gold" role="img" aria-label={`${value} out of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i < value ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </span>
  );
}

/* ---------- Toasts: const { toast } = useToast(); toast('Saved', 'success') ---------- */
const ToastContext = createContext({ toast: () => {} });
export const useToast = () => useContext(ToastContext);

const TOAST_TONES = { info: 'bg-brand-dark text-white', success: 'bg-success text-white', error: 'bg-danger text-white' };

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((message, tone = 'info') => {
    const id = Date.now() + Math.random();
    setItems((cur) => [...cur, { id, message, tone }]);
    setTimeout(() => setItems((cur) => cur.filter((t) => t.id !== id)), 3500);
  }, []);
  const value = useMemo(() => ({ toast }), [toast]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-16 z-[60] flex flex-col items-center gap-2 px-4">
        {items.map((t) => (
          <div key={t.id} className={cx('pointer-events-auto max-w-sm rounded-lg px-4 py-2.5 text-sm font-medium shadow-lg', TOAST_TONES[t.tone])}>{t.message}</div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ---------- Page layout helpers ---------- */
export function PageContainer({ className, children }) {
  return <div className={cx('mx-auto w-full max-w-3xl px-4 py-5', className)}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold leading-tight text-brand-dark">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  );
}

/* ---------- Small red count (unread messages, pending requests) ---------- */
export function CountBadge({ count }) {
  if (!count || count < 1) return null;
  return (
    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white">
      {count > 9 ? '9+' : count}
    </span>
  );
}
