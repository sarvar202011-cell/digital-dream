import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { useState, type ReactNode } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api, USE_MOCK } from '../../services/api';
import type { WeekDay } from '../../types';
import { addDays, formatDate, MONTHS, toISO, todayDate, WEEKDAYS } from '../../utils/date';
import { cn, errorMessage, money } from '../../utils/format';
import { ErrorBox, hueOf, hueStyle, Loading, PageHeader, PaymentBadge, useConfirm } from '../ui';
import { PaymentChart } from './PaymentChart';
import { useAdminData } from './useAdminData';

/** Koʻrsatkich: yorliq, katta qiymat, izoh. */
function Metric({ label, value, children, alert }: { label: string; value: string; children?: ReactNode; alert?: boolean }) {
  return (
    <div className={cn('p-5 md:p-6', alert ? 'bg-error-muted' : 'bg-card')}>
      <p className={cn('text-sm', alert ? 'font-medium text-error' : 'text-secondary')}>{label}</p>
      <p className={cn('mt-2 text-3xl leading-none font-semibold tabular-nums', alert ? 'text-error' : 'text-primary')}>{value}</p>
      {children && <p className="mt-2.5 text-sm text-secondary">{children}</p>}
    </div>
  );
}

/** Karta sarlavhasi: H2 va oʻng tomonda havola-tugma. */
function CardHead({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Heading level={2}>{title}</Heading>
      {action}
    </div>
  );
}

/** Boshqaruv paneli: koʻrsatkichlar, tushum diagrammasi, yaqin toʻlovlar va bugungi darslar. */
export function DashboardTab({ navigate }: { navigate: (r: Route) => void }) {
  const notify = useToast();
  const confirm = useConfirm();
  const [refresh, setRefresh] = useState(0);
  const stats = useApi(() => api.stats.dashboard(), [refresh]);
  const payments = useApi(() => api.payments.list(), [refresh]);
  const admin = useAdminData();

  const reloadAll = () => {
    setRefresh((r) => r + 1);
    admin.reload();
  };

  const markPaid = async (id: string, name: string) => {
    try {
      await api.payments.markPaid(id);
      notify(`${name}: toʻlov qabul qilindi`);
      reloadAll();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  const resetDemo = async () => {
    const ok = await confirm.ask({
      title: 'Namuna maʼlumotlarni tiklaysizmi?',
      description: 'Barcha oʻzgarishlar oʻchadi va namuna maʼlumotlar qayta yaratiladi.',
      actionLabel: 'Ha, tiklash',
    });
    if (!ok) return;
    await api.resetDemo();
    notify('Namuna maʼlumotlar tiklandi');
    reloadAll();
  };

  if (stats.error) return <ErrorBox message={stats.error} onRetry={stats.reload} />;
  if (!stats.data || !admin.data) return <Loading />;

  const s = stats.data;
  const now = todayDate();
  const weekday = WEEKDAYS.find((w) => w.value === now.getDay())?.long ?? '';
  const change = s.prevMonthToDateRevenue ? Math.round(((s.monthRevenue - s.prevMonthToDateRevenue) / s.prevMonthToDateRevenue) * 100) : null;
  const withoutGroup = admin.data.students.filter((u) => !admin.data!.groups.some((g) => g.studentIds.includes(u.id))).length;
  const weekAhead = toISO(addDays(now, 7));
  const due = (payments.data ?? [])
    .filter((p) => p.status !== 'tolangan' && p.nextPaymentDate <= weekAhead)
    .sort((a, b) => a.nextPaymentDate.localeCompare(b.nextPaymentDate))
    .slice(0, 8);
  const todayGroups = admin.data.groups
    .filter((g) => g.schedule.days.includes(now.getDay() as WeekDay))
    .sort((a, b) => a.schedule.time.localeCompare(b.schedule.time));

  return (
    <div>
      {confirm.element}
      <PageHeader
        title="Boshqaruv paneli"
        subtitle={`${weekday}, ${now.getDate()}-${MONTHS[now.getMonth()].toLowerCase()}`}
        actions={USE_MOCK && <Button label="Namuna maʼlumotlarni tiklash" size="sm" onClick={resetDemo} />}
      />

      {/* Koʻrsatkichlar: bitta panel, ingichka ajratgichlar bilan */}
      <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Oʻquvchilar" value={String(s.totalStudents)}>
          {withoutGroup ? `${withoutGroup} nafari hali guruhsiz` : 'Hammasi guruhlarda'}
        </Metric>
        <Metric label="Faol guruhlar" value={String(s.activeGroups)}>
          Bugun {todayGroups.length} ta guruhda dars
        </Metric>
        <Metric label={`${MONTHS[now.getMonth()]} tushumi`} value={money(s.monthRevenue)}>
          {change === null ? (
            `${s.paidCount} ta toʻlov`
          ) : (
            <>
              Oʻtgan oyning shu davriga nisbatan{' '}
              <b className={change >= 0 ? 'text-success' : 'text-error'}>
                {change >= 0 ? '+' : '−'}
                {Math.abs(change)}%
              </b>
            </>
          )}
        </Metric>
        <Metric label="Qarzdorlik" value={money(s.overdueAmount)} alert={s.overdueCount > 0}>
          {s.overdueCount} ta toʻlov kechikkan, yana {s.pendingCount} tasi kutilmoqda
        </Metric>
      </div>

      <div className="mt-6">
        <PaymentChart refreshKey={refresh} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Yaqin va kechikkan toʻlovlar */}
        <Card padding={6}>
          <CardHead
            title="Toʻlov muddati yaqin"
            action={<Button label="Barcha toʻlovlar" variant="ghost" size="sm" onClick={() => navigate('admin-tolovlar')} />}
          />
          <p className="mt-1 text-sm text-secondary">Kechikkanlar va keyingi 7 kun</p>
          {due.length ? (
            <ul className="mt-4 divide-y divide-border">
              {due.map((p) => {
                const name = admin.lookup.studentName(p.studentId);
                return (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-primary">{name}</p>
                      <p className="text-sm text-secondary tabular-nums">
                        {admin.lookup.groupName(p.groupId)}, {formatDate(p.nextPaymentDate)}, {money(p.amount)}
                      </p>
                    </div>
                    <PaymentBadge status={p.status} />
                    <Button size="sm" label="Toʻlandi" aria-label={`${name}: toʻlandi deb belgilash`} onClick={() => markPaid(p.id, name)} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 text-secondary">Yaqin 7 kunda toʻlov muddati yoʻq.</p>
          )}
        </Card>

        {/* Bugungi darslar */}
        <Card padding={6}>
          <CardHead
            title="Bugungi darslar"
            action={<Button label="Davomat belgilash" variant="ghost" size="sm" onClick={() => navigate('admin-davomat')} />}
          />
          {todayGroups.length ? (
            <ul className="mt-4 divide-y divide-border">
              {todayGroups.map((g) => {
                const c = admin.lookup.course(g.courseId);
                return (
                  <li key={g.id} className="flex items-center gap-4 py-3">
                    <span className="w-14 text-lg font-semibold text-primary tabular-nums">{g.schedule.time}</span>
                    <span className="slot h-9 w-0 shrink-0 rounded-full" style={hueStyle(hueOf(c?.color))} aria-hidden />
                    <div className="min-w-0">
                      <p className="font-semibold text-primary">
                        {c?.title} <span className="font-normal text-secondary tabular-nums">{g.name}</span>
                      </p>
                      <p className="text-sm text-secondary">{g.teacher}, {g.studentIds.length} oʻquvchi</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 text-secondary">Bugun dars yoʻq.</p>
          )}
          {s.newApplications > 0 && (
            <div className="mt-5">
              <Banner
                status="info"
                title={`${s.newApplications} ta yangi ariza`}
                endContent={<Button size="sm" label="Koʻrib chiqish" onClick={() => navigate('admin-arizalar')} />}
              />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
