/* =====================================================================
   Ilovaning umumiy UI qismlari — shadcn/ui komponentlari ustida yupqa qatlam.
   Tugma, maydon, jadval, dialog va boshqalar src/components/ui/ dan
   (shadcn CLI qoʻshgan fayllar) olinadi; bu yerda faqat ilovaga xos birikmalar.
   ===================================================================== */
import { CalendarIcon, CircleAlert, Inbox } from 'lucide-react';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { ru } from 'date-fns/locale/ru';
import { uz } from 'date-fns/locale/uz';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Empty as EmptyRoot, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import type { ApplicationStatus, AttendanceStatus, Course, ISODate, PaymentStatus } from '../types';
import { formatDate, parseISO, toISO } from '../utils/date';
import { APPLICATION_LABEL, ATTENDANCE_LABEL, cn, money, PAYMENT_STATUS_LABEL } from '../utils/format';
import { getLang, t } from '@/i18n';

/* ---------- Sahifa sarlavhasi ---------- */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ---------- Holat nishonlari (shadcn Badge + holat ranglari) ---------- */
type Tone = 'success' | 'warning' | 'danger' | 'info' | 'muted';
const TONE: Record<Tone, string> = {
  success: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  danger: 'bg-red-500/15 text-red-700 dark:text-red-400',
  info: 'bg-blue-500/15 text-blue-700 dark:text-blue-400',
  muted: 'bg-muted text-muted-foreground',
};
const PAY_TONE: Record<PaymentStatus, Tone> = { tolangan: 'success', kutilmoqda: 'warning', kechikkan: 'danger' };
const ATT_TONE: Record<AttendanceStatus, Tone> = { keldi: 'success', kelmadi: 'danger', sababli: 'warning' };
const APP_TONE: Record<ApplicationStatus, Tone> = { yangi: 'info', qabul_qilindi: 'success', rad_etildi: 'muted' };

export const StatusBadge = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <Badge variant="secondary" className={TONE[tone]}>{children}</Badge>
);
export const PaymentBadge = ({ status }: { status: PaymentStatus }) => <StatusBadge tone={PAY_TONE[status]}>{t(PAYMENT_STATUS_LABEL[status])}</StatusBadge>;
export const AttendanceBadge = ({ status }: { status: AttendanceStatus }) => <StatusBadge tone={ATT_TONE[status]}>{t(ATTENDANCE_LABEL[status])}</StatusBadge>;
export const ApplicationBadge = ({ status }: { status: ApplicationStatus }) => <StatusBadge tone={APP_TONE[status]}>{t(APPLICATION_LABEL[status])}</StatusBadge>;

/** Toʻlov holatining nuqta rangi (xulosa kartalari uchun). */
export const PAY_DOT: Record<PaymentStatus, string> = { kechikkan: 'bg-red-500', kutilmoqda: 'bg-amber-500', tolangan: 'bg-emerald-500' };

/* ---------- Kurs narxi (chegirma boʻlsa eski narx chizib koʻrsatiladi) ---------- */
export function PriceTag({ course, className }: { course: Pick<Course, 'monthlyPrice' | 'oldPrice'>; className?: string }) {
  const discount = course.oldPrice && course.oldPrice > course.monthlyPrice ? course.oldPrice : null;
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-x-2 gap-y-1', className)}>
      <span className="font-semibold tabular-nums">
        {discount && <span className="sr-only">{t('Chegirmali narx:')}{' '}</span>}
        {money(course.monthlyPrice)}
      </span>
      {discount && (
        <>
          <s className="text-sm font-normal text-muted-foreground tabular-nums">
            <span className="sr-only">{t('Avvalgi narx:')}{' '}</span>
            {money(discount)}
          </s>
          <Badge variant="destructive">−{Math.round((1 - course.monthlyPrice / discount) * 100)}%</Badge>
        </>
      )}
    </span>
  );
}

/* ---------- Ustoz: ism va bosiladigan telefon raqami ---------- */
export function TeacherContact({ name, phone }: { name: string; phone?: string }) {
  return (
    <span className="inline-flex flex-col">
      <span className="font-medium">{name}</span>
      {phone && (
        <a
          href={`tel:${phone.replace(/[^\d+]/g, '')}`}
          className="text-sm text-muted-foreground tabular-nums underline-offset-4 hover:text-foreground hover:underline"
        >
          {phone}
        </a>
      )}
    </span>
  );
}

/* ---------- Yuklanish, xato, boʻsh holat ---------- */
export function Loading({ text }: { text?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
      <Spinner className="size-5" aria-hidden />
      <span role="status">{text ?? t('Yuklanmoqda…')}</span>
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="py-4">
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>{t('Maʼlumotni yuklab boʻlmadi')}</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
        {onRetry && (
          <AlertAction>
            <Button size="sm" variant="outline" onClick={onRetry}>{t('Qayta urinish')}</Button>
          </AlertAction>
        )}
      </Alert>
    </div>
  );
}

/** Forma ichidagi xato xabari (masalan, server javobi). */
export function FormError({ title, description }: { title: string; description?: string }) {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{title}</AlertTitle>
      {description && <AlertDescription>{description}</AlertDescription>}
    </Alert>
  );
}

export function Empty({ title, description, action, compact }: { title: string; description?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <EmptyRoot className={cn('border', compact && 'p-6 md:p-8')}>
      <EmptyHeader>
        {!compact && (
          <EmptyMedia variant="icon">
            <Inbox />
          </EmptyMedia>
        )}
        <EmptyTitle role="heading" aria-level={2}>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </EmptyRoot>
  );
}

/* ---------- Forma maydoni: yorliq, izoh va xato (shadcn Field) ---------- */
export function FormField({ id, label, required, optional, description, error, className, children }: {
  id: string;
  label: ReactNode;
  required?: boolean;
  optional?: boolean;
  description?: ReactNode;
  error?: string | null;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Field data-invalid={error ? true : undefined} className={cn('gap-2', className)}>
      <FieldLabel htmlFor={id}>
        {label}
        {required && <span aria-hidden className="text-destructive">*</span>}
        {optional && <span className="font-normal text-muted-foreground">{t('(ixtiyoriy)')}</span>}
      </FieldLabel>
      {children}
      {description && <FieldDescription id={`${id}-desc`}>{description}</FieldDescription>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  );
}

/** Maydon elementiga qoʻyiladigan aria atributlari (xato va izoh bilan bogʻlash). */
export const fieldAria = (id: string, error?: string | null, description?: boolean) => ({
  id,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': [description && `${id}-desc`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
});

/* ---------- Roʻyxatdan tanlash (shadcn Select) ---------- */
export interface Option { value: string; label: string; disabled?: boolean }

export function SimpleSelect({ id, value, onChange, options, placeholder, disabled, invalid, describedBy, ariaLabel, size, className }: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  ariaLabel?: string;
  size?: 'sm' | 'default';
  className?: string;
}) {
  return (
    <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger
        id={id}
        size={size}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn('w-full', className)}
      >
        <SelectValue placeholder={placeholder ?? t('Tanlang')} />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/* ---------- Sana tanlash (shadcn Popover + Calendar), ilova "YYYY-MM-DD" satrlarini ishlatadi ---------- */
export function DatePicker({ id, value, onChange, max, disabled, invalid, describedBy, placeholder }: {
  id: string;
  value: ISODate | null | undefined;
  onChange: (v: ISODate) => void;
  max?: ISODate;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = value ? parseISO(value) : undefined;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn('w-full justify-start font-normal tabular-nums', !value && 'text-muted-foreground')}
        >
          <CalendarIcon className="text-muted-foreground" />
          {value ? formatDate(value) : (placeholder ?? t('Sanani tanlang'))}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={getLang() === 'ru' ? ru : uz}
          weekStartsOn={1}
          selected={selected}
          defaultMonth={selected}
          disabled={max ? { after: parseISO(max) } : undefined}
          onSelect={(d) => {
            if (!d) return;
            onChange(toISO(d));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

/* ---------- Tasdiqlash oynasi (shadcn AlertDialog) ---------- */
interface ConfirmOptions { title: string; description: string; actionLabel?: string }

export function useConfirm() {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const last = useRef<ConfirmOptions>({ title: '', description: '' });
  if (state) last.current = state;

  const ask = useCallback(
    (opts: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ ...opts, resolve })),
    [],
  );
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };

  // Yopilish animatsiyasi paytida matn yoʻqolmasligi uchun oxirgi soʻrov saqlanadi
  const shown = state ?? last.current;
  const element = (
    <AlertDialog open={!!state} onOpenChange={(open) => !open && close(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{shown.title}</AlertDialogTitle>
          <AlertDialogDescription>{shown.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('Bekor qilish')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => close(true)}>
            {shown.actionLabel ?? t('Oʻchirish')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return { ask, element };
}

/* ---------- Forma oynasi (shadcn Dialog): sarlavha, aylanadigan mazmun, pastki tugmalar ---------- */
export function FormDialog({ open, title, subtitle, onClose, children, footer, wide }: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
  wide?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className={cn('flex max-h-[90dvh] flex-col gap-0 p-0', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}
      >
        <DialogHeader className="border-b px-6 pt-6 pb-4 pr-12">
          <DialogTitle className="text-lg">{title}</DialogTitle>
          <DialogDescription className={subtitle ? undefined : 'sr-only'}>{subtitle ?? title}</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        <DialogFooter className="border-t bg-muted/40 px-6 py-4">{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Kurs ranglari: Tailwind palitrasidagi tuslar (kunduzgi va tungi rejimda mos) ---------- */
export type Hue = 'blue' | 'green' | 'pink' | 'orange' | 'purple' | 'teal' | 'gray';

const HUE_BY_COLOR: Record<string, Hue> = {
  '#2f49d1': 'blue',
  '#0b7a5c': 'green',
  '#c2255c': 'pink',
  '#b4470b': 'orange',
  '#6741d9': 'purple',
  '#0b7285': 'teal',
};

interface HueClasses {
  /** Kurs belgisi: yumshoq fon, rangli ikonka. */
  tile: string;
  /** Jadval katagi: yumshoq fon, chap chiziq, toʻq matn. */
  slot: string;
  /** Ingichka rangli chiziq / nuqta. */
  bar: string;
}

const HUES: Record<Hue, HueClasses> = {
  blue: {
    tile: 'bg-blue-50 text-blue-700 ring-blue-600/15 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25',
    slot: 'border-blue-500 bg-blue-50 text-blue-950 dark:bg-blue-500/15 dark:text-blue-50',
    bar: 'bg-blue-500',
  },
  green: {
    tile: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
    slot: 'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-500/15 dark:text-emerald-50',
    bar: 'bg-emerald-500',
  },
  pink: {
    tile: 'bg-pink-50 text-pink-700 ring-pink-600/15 dark:bg-pink-500/15 dark:text-pink-300 dark:ring-pink-400/25',
    slot: 'border-pink-500 bg-pink-50 text-pink-950 dark:bg-pink-500/15 dark:text-pink-50',
    bar: 'bg-pink-500',
  },
  orange: {
    tile: 'bg-orange-50 text-orange-700 ring-orange-600/15 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-400/25',
    slot: 'border-orange-500 bg-orange-50 text-orange-950 dark:bg-orange-500/15 dark:text-orange-50',
    bar: 'bg-orange-500',
  },
  purple: {
    tile: 'bg-violet-50 text-violet-700 ring-violet-600/15 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/25',
    slot: 'border-violet-500 bg-violet-50 text-violet-950 dark:bg-violet-500/15 dark:text-violet-50',
    bar: 'bg-violet-500',
  },
  teal: {
    tile: 'bg-teal-50 text-teal-700 ring-teal-600/15 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-400/25',
    slot: 'border-teal-500 bg-teal-50 text-teal-950 dark:bg-teal-500/15 dark:text-teal-50',
    bar: 'bg-teal-500',
  },
  gray: {
    tile: 'bg-muted text-foreground ring-foreground/10',
    slot: 'border-muted-foreground bg-muted text-foreground',
    bar: 'bg-muted-foreground',
  },
};

/** Kurs rangini (maʼlumotlar bazasidagi hex) Tailwind klasslariga aylantiradi. */
export const hue = (color?: string): HueClasses => HUES[(color && HUE_BY_COLOR[color.toLowerCase()]) || 'gray'];
