/* =====================================================================
   Ilovaning umumiy UI qismlari — Meta Astryx komponentlari ustida yupqa qatlam.
   Tugma, maydon, jadval, dialog va boshqalar toʻgʻridan-toʻgʻri Astryx'dan
   olinadi; bu yerda faqat ilovaga xos birikmalar turadi.
   ===================================================================== */
import { useCallback, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import type { DateInput } from '@astryxdesign/core/DateInput';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import type { ApplicationStatus, AttendanceStatus, Course, PaymentStatus } from '../types';
import { APPLICATION_LABEL, ATTENDANCE_LABEL, money, PAYMENT_STATUS_LABEL } from '../utils/format';

/* ---------- Sahifa sarlavhasi ---------- */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <Heading level={1}>{title}</Heading>
        {subtitle && (
          <Text as="p" color="secondary" display="block">
            <span className="mt-1 block">{subtitle}</span>
          </Text>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ---------- Holat nishonlari (Astryx Badge) ---------- */
type BadgeVariant = 'neutral' | 'info' | 'success' | 'warning' | 'error';
const PAY_VARIANT: Record<PaymentStatus, BadgeVariant> = { tolangan: 'success', kutilmoqda: 'warning', kechikkan: 'error' };
const ATT_VARIANT: Record<AttendanceStatus, BadgeVariant> = { keldi: 'success', kelmadi: 'error', sababli: 'warning' };
const APP_VARIANT: Record<ApplicationStatus, BadgeVariant> = { yangi: 'info', qabul_qilindi: 'success', rad_etildi: 'neutral' };

export const PaymentBadge = ({ status }: { status: PaymentStatus }) => <Badge variant={PAY_VARIANT[status]} label={PAYMENT_STATUS_LABEL[status]} />;
export const AttendanceBadge = ({ status }: { status: AttendanceStatus }) => <Badge variant={ATT_VARIANT[status]} label={ATTENDANCE_LABEL[status]} />;
export const ApplicationBadge = ({ status }: { status: ApplicationStatus }) => <Badge variant={APP_VARIANT[status]} label={APPLICATION_LABEL[status]} />;

/* ---------- Kurs narxi (chegirma boʻlsa eski narx chizib koʻrsatiladi) ---------- */
export function PriceTag({ course, className = '' }: { course: Pick<Course, 'monthlyPrice' | 'oldPrice'>; className?: string }) {
  const discount = course.oldPrice && course.oldPrice > course.monthlyPrice ? course.oldPrice : null;
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5 ${className}`}>
      <span className="font-semibold text-primary tabular-nums">
        {discount && <span className="sr-only">Chegirmali narx: </span>}
        {money(course.monthlyPrice)}
      </span>
      {discount && (
        <>
          <s className="text-sm font-normal text-secondary tabular-nums">
            <span className="sr-only">Avvalgi narx: </span>
            {money(discount)}
          </s>
          <Badge variant="red" label={`−${Math.round((1 - course.monthlyPrice / discount) * 100)}%`} />
        </>
      )}
    </span>
  );
}

/* ---------- Ustoz: ism va bosiladigan telefon raqami ---------- */
export function TeacherContact({ name, phone }: { name: string; phone?: string }) {
  return (
    <span className="inline-flex flex-col">
      <span className="font-medium text-primary">{name}</span>
      {phone && (
        <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="text-sm text-secondary tabular-nums underline-offset-2 hover:text-primary hover:underline">
          {phone}
        </a>
      )}
    </span>
  );
}

/* ---------- Yuklanish, xato, boʻsh holat ---------- */
export function Loading({ text = 'Yuklanmoqda…' }: { text?: string }) {
  return (
    <div className="grid place-items-center py-16">
      <Spinner size="lg" label={text} aria-label={text} />
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="py-4">
      <Banner
        status="error"
        title="Maʼlumotni yuklab boʻlmadi"
        description={message}
        endContent={onRetry && <Button label="Qayta urinish" size="sm" onClick={onRetry} />}
      />
    </div>
  );
}

export function Empty({ title, description, action, compact }: { title: string; description?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className="rounded-lg border border-dashed border-border px-4 py-10">
      <EmptyState title={title} description={description} actions={action} isCompact={compact} headingLevel={2} />
    </div>
  );
}

/* ---------- Tasdiqlash oynasi (Astryx AlertDialog) ---------- */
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
    <AlertDialog
      isOpen={!!state}
      onOpenChange={(open) => !open && close(false)}
      title={shown.title}
      description={shown.description}
      actionLabel={shown.actionLabel ?? 'Oʻchirish'}
      cancelLabel="Bekor qilish"
      onAction={() => close(true)}
    />
  );
  return { ask, element };
}

/* ---------- Forma oynasi (Astryx Dialog + Layout) ---------- */
export function FormDialog({ open, title, subtitle, onClose, children, footer, width = 520 }: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
  width?: number;
}) {
  return (
    <Dialog isOpen={open} onOpenChange={(o) => !o && onClose()} purpose="form" width={width}>
      <Layout
        height="fill"
        header={<DialogHeader title={title} subtitle={subtitle} onOpenChange={(o) => !o && onClose()} />}
        content={<LayoutContent>{children}</LayoutContent>}
        footer={<LayoutFooter>{footer}</LayoutFooter>}
      />
    </Dialog>
  );
}

/* ---------- Astryx sana maydoni: ilova "YYYY-MM-DD" satrlarini ishlatadi ---------- */
export type ISODate = NonNullable<ComponentProps<typeof DateInput>['value']>;
/** "2026-12-23" satrini Astryx DateInput turiga oʻtkazadi (format bir xil). */
export const isoDate = (s: string) => s as ISODate;

/* ---------- Kurs ranglari: Astryx palitrasidagi tuslar ---------- */
export type Hue = 'blue' | 'green' | 'pink' | 'orange' | 'purple' | 'teal' | 'cyan' | 'red' | 'yellow' | 'gray';

const HUE_BY_COLOR: Record<string, Hue> = {
  '#2f49d1': 'blue',
  '#0b7a5c': 'green',
  '#c2255c': 'pink',
  '#b4470b': 'orange',
  '#6741d9': 'purple',
  '#0b7285': 'teal',
};

/** Kurs rangini (maʼlumotlar bazasidagi hex) Astryx tusiga aylantiradi — kunduzgi va tungi rejimda mos. */
export const hueOf = (color?: string): Hue => (color && HUE_BY_COLOR[color.toLowerCase()]) || 'gray';

/** Tus uchun CSS oʻzgaruvchilari: yumshoq fon, chiziq va matn. */
export const hueStyle = (hue: Hue): CSSProperties =>
  ({
    '--slot-bg': `var(--color-background-${hue})`,
    '--slot-ring': `var(--color-border-${hue})`,
    '--slot-text': `var(--color-text-${hue})`,
  }) as CSSProperties;
