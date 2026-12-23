/* =====================================================================
   Umumiy UI komponentlari — "Daftar" dizayn tizimi.
   Radiuslar: tugma/maydon 10px, panel 14px, nishon — toʻliq yumaloq.
   ===================================================================== */
import {
  cloneElement, isValidElement, useCallback, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type ReactElement, type ReactNode, type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import type { ApplicationStatus, AttendanceStatus, PaymentStatus } from '../types';
import { APPLICATION_LABEL, ATTENDANCE_LABEL, cn, PAYMENT_STATUS_LABEL } from '../utils/format';

/* ---------- Tugma ---------- */
type Variant = 'primary' | 'highlight' | 'secondary' | 'ghost' | 'danger' | 'dangerSolid';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-500',
  highlight: 'bg-hl text-night hover:brightness-[0.96]',
  secondary: 'border border-line bg-card text-ink hover:bg-paper',
  ghost: 'text-brand-700 hover:bg-brand-50',
  danger: 'border border-line bg-card text-margin hover:bg-red-50',
  dangerSolid: 'bg-[#c42f2f] text-white hover:bg-[#b02626]',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold whitespace-nowrap transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-55',
        size === 'lg' && 'min-h-12 px-6 text-base',
        size === 'md' && 'min-h-11 px-4 text-[15px]',
        size === 'sm' && 'min-h-10 px-3 text-sm',
        VARIANTS[variant],
        className,
      )}
    >
      {loading && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
      {children}
    </button>
  );
}

/** Faqat belgidan iborat tugma — `label` majburiy (ekran oʻquvchisi uchun nom). */
export function IconButton({ label, children, className, tone = 'neutral', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string; tone?: 'neutral' | 'danger';
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-[10px] transition-colors',
        tone === 'danger' ? 'text-muted hover:bg-red-50 hover:text-margin' : 'text-muted hover:bg-paper hover:text-ink',
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Ingichka chiziqli belgilar (SVG yoʻllari). */
export const ICON = {
  close: 'M6 6l12 12M18 6 6 18',
  trash: 'M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5 10 17l9-10',
};

export function Icon({ path, className = 'size-5' }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={path} />
    </svg>
  );
}

/* ---------- Forma maydonlari ---------- */
export const inputCls =
  'w-full min-h-11 rounded-[10px] border border-field bg-card px-3 text-base text-ink placeholder:text-slate-500 ' +
  'aria-[invalid=true]:border-margin disabled:bg-paper disabled:text-muted';

/**
 * Maydon: yorliq + izoh + xato. Bitta ichki elementga `id`, `aria-describedby`
 * va `aria-invalid` avtomatik qoʻshiladi (WCAG 3.3.1, 1.3.1).
 */
export function Field({ label, hint, error, children, className }: {
  label: string; hint?: string; error?: string | null; children: ReactElement; className?: string;
}) {
  const auto = useId();
  const childId = isValidElement<{ id?: string }>(children) ? children.props.id : undefined;
  const id = childId ?? auto;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        id,
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
      })
    : children;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      {control}
      {error && <p id={errorId} className="mt-1.5 text-sm font-medium text-margin">{error}</p>}
      {hint && !error && <p id={hintId} className="mt-1.5 text-[13px] text-muted">{hint}</p>}
    </div>
  );
}

/* ---------- Panel va sarlavha ---------- */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-[14px] border border-line bg-card', className)}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[30px] leading-[1.1] font-semibold tracking-[-0.01em] md:text-[36px]">{title}</h1>
        {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ---------- Holat nishonlari (matn + nuqta, faqat rangga tayanmaydi) ---------- */
type Tone = 'green' | 'amber' | 'red' | 'blue' | 'slate';
const TONES: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-800',
  red: 'bg-red-50 text-red-700',
  blue: 'bg-brand-50 text-brand-700',
  slate: 'bg-paper text-muted',
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] leading-none font-semibold whitespace-nowrap', TONES[tone])}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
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
    <div role="status" className="flex items-center gap-3 py-10 text-muted">
      <span className="size-5 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" aria-hidden />
      {text}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-red-200 bg-red-50 p-4 text-red-800">
      <span>{message}</span>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Qayta urinish</Button>}
    </div>
  );
}

export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-[14px] border border-dashed border-line px-6 py-10 text-center text-muted">
      <p>{children}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/* ---------- Modal (fokus ichida ushlanadi, yopilganda qaytadi) ---------- */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ open, title, onClose, children, wide }: {
  open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // onClose har renderda yangi boʻlishi mumkin — effekt qayta ishlamasligi uchun ref
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const root = document.getElementById('root');
    root?.setAttribute('inert', '');
    document.body.style.overflow = 'hidden';

    const box = ref.current;
    const first =
      box?.querySelector<HTMLElement>('[data-autofocus]') ??
      box?.querySelector<HTMLElement>('[data-modal-body] input, [data-modal-body] select, [data-modal-body] textarea') ??
      box?.querySelector<HTMLElement>('[data-modal-body] button') ??
      box?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !box) return;
      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const [head, tail] = [items[0], items[items.length - 1]];
      if (!box.contains(document.activeElement)) {
        e.preventDefault();
        head.focus();
      } else if (e.shiftKey && document.activeElement === head) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && document.activeElement === tail) {
        e.preventDefault();
        head.focus();
      }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      root?.removeAttribute('inert');
      document.body.style.overflow = '';
      opener?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0b0e1a]/55 sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'max-h-[92vh] w-full overflow-y-auto rounded-t-[18px] border border-line bg-card text-ink shadow-[0_24px_64px_-16px_rgb(11_14_26/0.45)] sm:rounded-[18px]',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg',
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-card px-6 py-4">
          <h2 id={titleId} className="font-display text-xl font-semibold">{title}</h2>
          <IconButton label="Yopish" onClick={onClose}>
            <Icon path={ICON.close} />
          </IconButton>
        </div>
        <div data-modal-body className="px-6 py-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/* ---------- Tasdiqlash oynasi (window.confirm oʻrniga) ---------- */
export function useConfirm() {
  const [state, setState] = useState<{ text: string; confirmLabel: string; resolve: (v: boolean) => void } | null>(null);

  const ask = useCallback(
    (text: string, confirmLabel = 'Ha, oʻchirish') => new Promise<boolean>((resolve) => setState({ text, confirmLabel, resolve })),
    [],
  );
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };

  const element = (
    <Modal open={!!state} title="Tasdiqlang" onClose={() => close(false)}>
      <p className="text-ink">{state?.text}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" data-autofocus onClick={() => close(false)}>Bekor qilish</Button>
        <Button variant="dangerSolid" onClick={() => close(true)}>{state?.confirmLabel}</Button>
      </div>
    </Modal>
  );
  return { ask, element };
}

/* ---------- Segment tugmalar ---------- */
export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T | null; options: Array<{ value: T; label: string }>; onChange: (v: T) => void; label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full flex-wrap gap-1 rounded-[12px] border border-line bg-paper p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'min-h-9 rounded-[9px] px-3 text-sm font-semibold whitespace-nowrap transition-colors',
            value === o.value ? 'bg-card text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-line' : 'text-muted hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
