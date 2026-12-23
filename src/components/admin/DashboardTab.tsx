import { useState, type ReactNode } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api, USE_MOCK } from '../../services/api';
import type { WeekDay } from '../../types';
import { addDays, formatDate, MONTHS, toISO, todayDate, WEEKDAYS } from '../../utils/date';
import { cn, errorMessage, money } from '../../utils/format';
import { Button, Card, ErrorBox, Loading, PageHeader, PaymentBadge, useConfirm } from '../ui';
import { PaymentChart } from './PaymentChart';
import { useAdminData } from './useAdminData';

/** Koʻrsatkich: yorliq, katta qiymat (Source Serif 4), izoh. */
function Metric({ label, value, children, alert }: { label: string; value: string; children?: ReactNode; alert?: boolean }) {
  return (
    <div className={cn('p-5 md:p-6', alert ? 'bg-red-50' : 'bg-card')}>
      <p className="text-sm text-muted">{label}</p>
      <p className={cn('mt-2 font-display text-[30px] leading-none font-semibold tracking-[-0.01em] num md:text-[34px]', alert && 'text-margin')}>{value}</p>
      {children && <p className="mt-2.5 text-sm text-muted">{children}</p>}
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
    if (!(await confirm.ask('Barcha oʻzgarishlar oʻchadi va namuna maʼlumotlar qayta yaratiladi.', 'Ha, tiklash'))) return;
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
        actions={USE_MOCK && <Button variant="secondary" size="sm" onClick={resetDemo}>Namuna maʼlumotlarni tiklash</Button>}
      />

      {/* Koʻrsatkichlar: bitta panel, ingichka ajratgichlar bilan */}
      <div className="grid gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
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
              <b className={change >= 0 ? 'text-emerald-700' : 'text-margin'}>{change >= 0 ? '+' : '−'}{Math.abs(change)}%</b>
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
        <Card className="p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold">Toʻlov muddati yaqin</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('admin-tolovlar')}>Barcha toʻlovlar</Button>
          </div>
          <p className="mt-1 text-sm text-muted">Kechikkanlar va keyingi 7 kun</p>
          {due.length ? (
            <ul className="mt-4 divide-y divide-line">
              {due.map((p) => {
                const name = admin.lookup.studentName(p.studentId);
                return (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{name}</p>
                      <p className="text-sm text-muted num">
                        {admin.lookup.groupName(p.groupId)}, {formatDate(p.nextPaymentDate)}, {money(p.amount)}
                      </p>
                    </div>
                    <PaymentBadge status={p.status} />
                    <Button size="sm" variant="secondary" onClick={() => markPaid(p.id, name)} aria-label={`${name}: toʻlandi deb belgilash`}>
                      Toʻlandi
                    </Button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 text-muted">Yaqin 7 kunda toʻlov muddati yoʻq.</p>
          )}
        </Card>

        {/* Bugungi darslar */}
        <Card className="p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold">Bugungi darslar</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('admin-davomat')}>Davomat belgilash</Button>
          </div>
          {todayGroups.length ? (
            <ul className="mt-4 divide-y divide-line">
              {todayGroups.map((g) => {
                const c = admin.lookup.course(g.courseId);
                return (
                  <li key={g.id} className="flex items-center gap-4 py-3">
                    <span className="w-14 font-display text-lg font-semibold num">{g.schedule.time}</span>
                    <span className="h-9 w-[3px] shrink-0 rounded-full" style={{ background: c?.color }} aria-hidden />
                    <div className="min-w-0">
                      <p className="font-semibold">{c?.title} <span className="font-normal text-muted num">{g.name}</span></p>
                      <p className="text-sm text-muted">{g.teacher}, {g.studentIds.length} oʻquvchi</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 text-muted">Bugun dars yoʻq.</p>
          )}
          {s.newApplications > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-hl/35 px-4 py-3">
              <p className="font-medium">{s.newApplications} ta yangi ariza</p>
              <Button size="sm" variant="secondary" onClick={() => navigate('admin-arizalar')}>Koʻrib chiqish</Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
