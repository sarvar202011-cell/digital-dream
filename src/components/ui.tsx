/* =====================================================================
   Umumiy UI komponentlari (Tailwind CSS): tugma, maydon, modal, nishon…
   ===================================================================== */
import {
  useCallback, useEffect, useRef, useState,
  type ButtonHTMLAttributes, type ReactNode,
} from 'react';
import type { ApplicationStatus, AttendanceStatus, PaymentStatus } from '../types';
import { APPLICATION_LABEL, ATTENDANCE_LABEL, cn, PAYMENT_STATUS_LABEL } from '../utils/format';

/* ---------- Tugma ---------- */
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'sun';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white shadow-sm shadow-brand-600/25 hover:bg-brand-500',
  secondary: 'bg-card text-ink ring-1 ring-inset ring-slate-300 hover:bg-slate-50',
  ghost: 'text-brand-700 hover:bg-brand-50',
  danger: 'text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-50',
  sun: 'bg-sun text-night hover:brightness-95',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md';
  loading?: boolean;
}

export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition',
        'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
        'disabled:cursor-not-allowed disabled:opacity-60',
        size === 'md' ? 'min-h-11 px-4 text-[15px]' : 'min-h-9 px-3 text-sm',
        VARIANTS[variant],
        className,
      )}
    >
      {loading && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
      {children}
    </button>
  );
}

/* ---------- Forma maydonlari ---------- */
export const inputCls =
  'w-full min-h-11 rounded-xl border border-slate-300 bg-card px-3 text-base text-ink placeholder:text-slate-400 ' +
  'focus:border-brand-600 focus:outline-none focus:ring-3 focus:ring-brand-600/20 disabled:bg-slate-100';

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[13px] text-slate-500">{hint}</span>}
    </label>
  );
}

/* ---------- Karta va sarlavha ---------- */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-2xl border border-slate-200 bg-card', className)}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl leading-tight font-bold md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-slate-600">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ---------- Holat nishonlari ---------- */
type Tone = 'green' | 'amber' | 'red' | 'blue' | 'slate';
const TONES: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  blue: 'bg-brand-50 text-brand-700 ring-brand-200',
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap ring-1 ring-inset', TONES[tone])}>
      {children}
    </span>
  );
}

const PAY_TONE: Record<PaymentStatus, Tone> = { tolangan: 'green', kutilmoqda: 'amber', kechikkan: 'red' };
export const PaymentBadge = ({ status }: { status: PaymentStatus }) => <Badge tone={PAY_TONE[status]}>{PAYMENT_STATUS_LABEL[status]}</Badge>;

const ATT_TONE: Record<AttendanceStatus, Tone> = { keldi: 'green', kelmadi: 'red', sababli: 'amber' };
export const AttendanceBadge = ({ status }: { status: AttendanceStatus }) => <Badge tone={ATT_TONE[status]}>{ATTENDANCE_LABEL[status]}</Badge>;

const APP_TONE: Record<ApplicationStatus, Tone> = { yangi: 'blue', qabul_qilindi: 'green', rad_etildi: 'slate' };
export const ApplicationBadge = ({ status }: { status: ApplicationStatus }) => <Badge tone={APP_TONE[status]}>{APPLICATION_LABEL[status]}</Badge>;

/* ---------- Holatlar: yuklanmoqda / xato / boʻsh ---------- */
export function Loading({ text = 'Yuklanmoqda…' }: { text?: string }) {
  return (
    <div className="flex items-center gap-3 py-10 text-slate-500">
      <span className="size-5 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" aria-hidden />
      {text}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
      <span>{message}</span>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Qayta urinish</Button>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">{children}</div>;
}

/* ---------- Modal ---------- */
export function Modal({ open, title, onClose, children, wide }: {
  open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // onClose har renderda yangi boʻlishi mumkin — fokus sakramasligi uchun ref orqali chaqiramiz
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    (ref.current?.querySelector<HTMLElement>('input, select, textarea') ?? ref.current?.querySelector<HTMLElement>('button'))?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-card shadow-xl sm:rounded-2xl',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg',
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-card px-5 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="grid size-10 place-items-center rounded-lg text-2xl leading-none text-slate-500 hover:bg-slate-100"
          >
            ×
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ---------- Tasdiqlash oynasi (window.confirm oʻrniga) ---------- */
export function useConfirm() {
  const [state, setState] = useState<{ text: string; resolve: (v: boolean) => void } | null>(null);

  const ask = useCallback((text: string) => new Promise<boolean>((resolve) => setState({ text, resolve })), []);
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };

  const element = (
    <Modal open={!!state} title="Tasdiqlang" onClose={() => close(false)}>
      <p className="text-slate-700">{state?.text}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={() => close(false)}>Bekor qilish</Button>
        <Button className="bg-red-600 text-white hover:bg-red-500" onClick={() => close(true)}>Ha, davom etish</Button>
      </div>
    </Modal>
  );
  return { ask, element };
}

/* ---------- Segment tugmalar (masalan, Keldi / Kelmadi / Sababli) ---------- */
export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T | null; options: Array<{ value: T; label: string; activeCls?: string }>; onChange: (v: T) => void; label: string;
}) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-xl bg-slate-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'min-h-9 shrink-0 rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition focus-visible:outline-2 focus-visible:outline-brand-500',
            value === o.value ? (o.activeCls ?? 'bg-card text-ink shadow-sm') : 'text-slate-600 hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
