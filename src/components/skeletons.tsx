import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '../utils/format';
import { t } from '@/i18n';

/* =====================================================================
   Yuklanish skeletlari (shadcn Skeleton): sahifa maʼlumot kelguncha
   oʻsha sahifa shaklida koʻrinadi — keyin mazmun "sakramaydi".
   Ekran oʻquvchi faqat "Yuklanmoqda…" ni eshitadi, bloklar yashirin.
   ===================================================================== */

/** Skelet oʻrami: ekran oʻquvchiga bitta holat xabari, qolgani aria-hidden. */
function Shell({ label, className, children }: { label?: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label ?? t('Yuklanmoqda…')}</span>
      <div aria-hidden className="contents">{children}</div>
    </div>
  );
}

/** Matn qatori: balandlik shriftga mos, kenglik — berilgan. */
const Line = ({ className }: { className?: string }) => <Skeleton className={cn('h-4', className)} />;

function HeaderSkeleton({ action }: { action?: boolean }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-7 w-48" />
        <Line className="w-64" />
      </div>
      {action && <Skeleton className="h-9 w-40" />}
    </div>
  );
}

/** Kenglik qatorlarda takrorlanmasligi uchun oldindan berilgan ulushlar. */
const WIDTHS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-2/3', 'w-1/3', 'w-3/4'];

/** Roʻyxat qatori: ism + izoh, oʻngda nishon/tugma. */
function RowSkeleton({ i, trailing = 2 }: { i: number; trailing?: number }) {
  return (
    <li className="flex items-center gap-4 py-3.5">
      <Skeleton className="size-8 shrink-0 rounded-full" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Line className={WIDTHS[i % WIDTHS.length]} />
        <Skeleton className={cn('h-3', WIDTHS[(i + 3) % WIDTHS.length], 'max-w-48')} />
      </div>
      {trailing > 0 && <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />}
      {trailing > 1 && <Skeleton className="h-8 w-24" />}
    </li>
  );
}

function ListCardSkeleton({ rows = 5, trailing }: { rows?: number; trailing?: number }) {
  return (
    <Card className="py-2">
      <CardContent>
        <ul className="divide-y">
          {Array.from({ length: rows }, (_, i) => <RowSkeleton key={i} i={i} trailing={trailing} />)}
        </ul>
      </CardContent>
    </Card>
  );
}

/** Filtrlar qatori (qidiruv + ikkita tanlov). */
function FiltersSkeleton({ selects = 2 }: { selects?: number }) {
  return (
    <div className="mb-4 flex flex-wrap gap-3">
      <Skeleton className="h-9 min-w-56 flex-1" />
      {Array.from({ length: selects }, (_, i) => <Skeleton key={i} className="h-9 w-44" />)}
    </div>
  );
}

/* ---------- Admin panel ---------- */

export function MetricsSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2', count === 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-3', className)}>
      {Array.from({ length: count }, (_, i) => (
        <Card key={i} size="sm">
          <CardHeader className="gap-2.5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-32" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-3.5 w-40" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** Diagramma joyi: ustunlar balandligi har xil, lekin tasodifiy emas (har safar bir xil). */
const BARS = [38, 55, 47, 62, 70, 58, 76, 66, 82, 74, 90, 60];

export function ChartBodySkeleton() {
  return (
    <Shell className="flex h-72 items-end gap-3 border-b border-l px-3 pb-0">
      {BARS.map((h, i) => (
        <Skeleton key={i} className="flex-1 rounded-b-none" style={{ height: `${h}%` }} />
      ))}
    </Shell>
  );
}

export function DashboardSkeleton() {
  return (
    <Shell>
      <HeaderSkeleton />
      <MetricsSkeleton />
      <Card className="mt-4">
        <CardHeader className="gap-2.5">
          <Skeleton className="h-5 w-48" />
          <Line className="w-72" />
        </CardHeader>
        <CardContent>
          <div className="flex h-72 items-end gap-3 border-b border-l px-3">
            {BARS.map((h, i) => <Skeleton key={i} className="flex-1 rounded-b-none" style={{ height: `${h}%` }} />)}
          </div>
        </CardContent>
      </Card>
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <ListCardSkeleton rows={4} />
        <ListCardSkeleton rows={3} trailing={0} />
      </div>
    </Shell>
  );
}

export function TableTabSkeleton({ metrics, action = true }: { metrics?: boolean; action?: boolean }) {
  return (
    <Shell>
      <HeaderSkeleton action={action} />
      {metrics && <MetricsSkeleton count={3} className="mb-6" />}
      <FiltersSkeleton />
      <ListCardSkeleton rows={6} />
    </Shell>
  );
}

export function GroupsSkeleton() {
  return (
    <Shell>
      <HeaderSkeleton action />
      <Skeleton className="mb-5 h-9 max-w-sm" />
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Card key={i} className="gap-0 py-0">
            <CardHeader className="gap-2.5 border-b py-4">
              <Skeleton className="h-5 w-32" />
              <Line className="w-48" />
            </CardHeader>
            <CardContent className="flex flex-col gap-3 py-4">
              {Array.from({ length: 3 }, (_, j) => (
                <div key={j} className="flex items-center gap-3">
                  <Skeleton className="size-7 rounded-full" />
                  <Line className={WIDTHS[(i + j) % WIDTHS.length]} />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </Shell>
  );
}

export function ApplicationsSkeleton() {
  return (
    <Shell>
      <HeaderSkeleton />
      <Skeleton className="mb-5 h-9 w-full max-w-md" />
      <ListCardSkeleton rows={4} />
    </Shell>
  );
}

export function AttendanceSkeleton() {
  return (
    <Shell>
      <HeaderSkeleton />
      <FiltersSkeleton selects={1} />
      <ListCardSkeleton rows={6} trailing={1} />
    </Shell>
  );
}

/** Davomat roʻyxati (guruh yoki sana almashganda). */
export function AttendanceListSkeleton() {
  return (
    <Shell>
      <ul className="divide-y">
        {Array.from({ length: 5 }, (_, i) => <RowSkeleton key={i} i={i} trailing={1} />)}
      </ul>
    </Shell>
  );
}

/** Admin panel kodi yuklanayotganda (birinchi kirish). */
export function AdminPanelSkeleton() {
  return <DashboardSkeleton />;
}

/* ---------- Sayt ---------- */

function TimetableGrid() {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-4" />)}
      </div>
      {Array.from({ length: 3 }, (_, r) => (
        <div key={r} className="grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className={cn('h-10', (i + r) % 3 === 0 ? 'opacity-100' : 'opacity-50')} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Dars jadvali (guruhlar hali kelmagan boʻlsa). */
export function TimetableSkeleton() {
  return (
    <Shell label={t('Dars jadvali yuklanmoqda…')}>
      <TimetableGrid />
    </Shell>
  );
}

export function EnrollSkeleton() {
  return (
    <Shell className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16 lg:py-16">
      <div>
        <Skeleton className="h-10 w-72 max-w-full" />
        <Line className="mt-4 w-full max-w-[36rem]" />
        <Line className="mt-2.5 w-2/3 max-w-[24rem]" />
        <div className="mt-10 flex max-w-[36rem] flex-col gap-5">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-20 w-full" />
          </div>
          <Skeleton className="h-10 w-40" />
        </div>
      </div>
      <Card className="self-start">
        <CardContent className="flex flex-col gap-3">
          <Line className="w-3/4" />
          <Line className="w-1/2" />
        </CardContent>
      </Card>
    </Shell>
  );
}

export function CatalogSkeleton() {
  return (
    <Shell>
      <section className="border-b bg-muted/30">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-12 pb-14 md:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:py-20">
          <div className="flex flex-col">
            <Skeleton className="mb-5 h-6 w-48 rounded-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="mt-3 h-11 w-4/5" />
            <Line className="mt-6 w-full" />
            <Line className="mt-2.5 w-3/4" />
            <div className="mt-8 flex gap-3">
              <Skeleton className="h-10 w-40" />
              <Skeleton className="h-10 w-40" />
            </div>
          </div>
          <Card className="shadow-sm">
            <CardHeader className="gap-2.5">
              <Skeleton className="h-5 w-44" />
              <Line className="w-32" />
            </CardHeader>
            <CardContent>
              <TimetableGrid />
            </CardContent>
          </Card>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 pt-16 md:px-6 md:pt-20">
        <Skeleton className="h-8 w-56" />
        <Line className="mt-3 w-80 max-w-full" />
        <ul className="mt-8 grid gap-6 md:grid-cols-2">
          {Array.from({ length: 2 }, (_, i) => (
            <Card key={i} className="gap-5">
              <CardHeader className="flex items-center gap-3">
                <Skeleton className="size-11 rounded-lg" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-5 w-40" />
                  <Line className="w-56" />
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-2.5">
                <Line className="w-full" />
                <Line className="w-5/6" />
                <Line className="w-2/3" />
              </CardContent>
              <CardContent className="flex items-end justify-between border-t pt-5">
                <Skeleton className="h-7 w-32" />
                <Skeleton className="h-9 w-36" />
              </CardContent>
            </Card>
          ))}
        </ul>
      </div>
    </Shell>
  );
}

export function CabinetSkeleton() {
  return (
    <Shell className="mx-auto block max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <Skeleton className="h-10 w-64" />
      <Line className="mt-3 w-40" />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Card key={i} size="sm">
            <CardHeader className="gap-2.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-6 w-36" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-2 w-full rounded-full" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Skeleton className="mt-12 h-6 w-40" />
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <Card key={i}>
            <CardHeader className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-lg" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-5 w-40" />
                <Line className="w-28" />
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              <Line className="w-3/4" />
              <Line className="w-1/2" />
            </CardContent>
          </Card>
        ))}
      </div>
    </Shell>
  );
}
