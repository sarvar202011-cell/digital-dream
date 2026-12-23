import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api, USE_MOCK } from '../../services/api';
import type { WeekDay } from '../../types';
import { addDays, formatDate, MONTHS, toISO, todayDate } from '../../utils/date';
import { cn, errorMessage, money } from '../../utils/format';
import { Button, Card, ErrorBox, Loading, PaymentBadge, useConfirm } from '../ui';
import { PaymentChart } from './PaymentChart';
import { useAdminData } from './useAdminData';

/** Statistika kartasi. */
function StatCard({ label, value, note, tone = 'plain' }: { label: string; value: string; note?: string; tone?: 'plain' | 'brand' | 'alert' }) {
  return (
    <div
      className={cn(
        'rounded-2xl p-5',
        tone === 'brand' && 'bg-brand-600 text-white',
        tone === 'alert' && 'border border-red-200 bg-red-50',
        tone === 'plain' && 'border border-slate-200 bg-card',
      )}
    >
      <p className={cn('text-sm', tone === 'brand' ? 'text-brand-100' : 'text-slate-500')}>{label}</p>
      <p className={cn('mt-2 font-display text-3xl leading-none font-bold md:text-4xl', tone === 'alert' && 'text-red-700')}>{value}</p>
      {note && <p className={cn('mt-2 text-sm', tone === 'brand' ? 'text-brand-100' : 'text-slate-600')}>{note}</p>}
    </div>
  );
}

/** Boshqaruv paneli: umumiy koʻrsatkichlar, tushum diagrammasi, yaqin toʻlovlar va bugungi darslar. */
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

  const markPaid = async (id: string) => {
    try {
      await api.payments.markPaid(id);
      notify('Toʻlov qabul qilindi');
      reloadAll();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  const resetDemo = async () => {
    if (!(await confirm.ask('Barcha oʻzgarishlar oʻchib, namuna maʼlumotlar qayta yaratiladi. Davom etasizmi?'))) return;
    await api.resetDemo();
    notify('Namuna maʼlumotlar tiklandi');
    reloadAll();
  };

  if (stats.error) return <ErrorBox message={stats.error} onRetry={stats.reload} />;
  if (!stats.data || !admin.data) return <Loading />;

  const s = stats.data;
  const now = todayDate();
  const change = s.prevMonthRevenue ? Math.round(((s.monthRevenue - s.prevMonthRevenue) / s.prevMonthRevenue) * 100) : null;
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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-slate-500">{formatDate(toISO(now))}</p>
          <h1 className="font-display text-3xl leading-tight font-bold md:text-4xl">
            {MONTHS[now.getMonth()]} tushumi: {money(s.monthRevenue)}
          </h1>
        </div>
        {USE_MOCK && <Button variant="secondary" size="sm" onClick={resetDemo}>Namuna maʼlumotlarni tiklash</Button>}
      </div>

      {/* Statistika kartalari */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Jami oʻquvchilar" value={String(s.totalStudents)} note={`${admin.data.students.filter((u) => !admin.data!.groups.some((g) => g.studentIds.includes(u.id))).length} nafari guruhsiz`} />
        <StatCard label="Faol guruhlar" value={String(s.activeGroups)} note={`${todayGroups.length} ta guruhda bugun dars bor`} />
        <StatCard
          tone="brand"
          label="Shu oydagi tushum"
          value={money(s.monthRevenue).replace(' soʻm', '')}
          note={`soʻm · ${s.paidCount} ta toʻlov${change !== null ? ` · ${change >= 0 ? '+' : ''}${change}% oʻtgan oyga nisbatan` : ''}`}
        />
        <StatCard
          tone={s.overdueCount ? 'alert' : 'plain'}
          label="Qarzdor / kutilayotgan"
          value={`${s.overdueCount} / ${s.pendingCount}`}
          note={`Kechikkan: ${money(s.overdueAmount)} · kutilmoqda: ${money(s.pendingAmount)}`}
        />
      </div>

      {/* Toʻlov holatlari taqsimoti */}
      <Card className="mt-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold">Toʻlov holatlari</span>
          <span className="text-slate-600">
            Shu oy toʻlangan {s.paidCount} · kutilmoqda {s.pendingCount} · kechikkan {s.overdueCount}
          </span>
        </div>
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden>
          {[
            [s.paidCount, 'bg-emerald-500'],
            [s.pendingCount, 'bg-amber-400'],
            [s.overdueCount, 'bg-red-500'],
          ].map(([n, cls]) => (
            <span key={cls} className={String(cls)} style={{ width: `${(Number(n) / Math.max(1, s.paidCount + s.pendingCount + s.overdueCount)) * 100}%` }} />
          ))}
        </div>
      </Card>

      <div className="mt-6">
        <PaymentChart refreshKey={refresh} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Yaqin va kechikkan toʻlovlar */}
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Kechikkan va 7 kun ichidagi toʻlovlar</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('admin-tolovlar')}>Hammasi →</Button>
          </div>
          {due.length ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {due.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{admin.lookup.studentName(p.studentId)}</p>
                    <p className="text-sm text-slate-500">{admin.lookup.groupName(p.groupId)} · {formatDate(p.nextPaymentDate)} · {money(p.amount)}</p>
                  </div>
                  <PaymentBadge status={p.status} />
                  <Button size="sm" variant="secondary" onClick={() => markPaid(p.id)}>Toʻlandi</Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-slate-500">Yaqin kunlarda toʻlov muddati yoʻq.</p>
          )}
        </Card>

        {/* Bugungi darslar */}
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Bugungi darslar</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('admin-davomat')}>Davomat →</Button>
          </div>
          {todayGroups.length ? (
            <ul className="mt-3 space-y-2">
              {todayGroups.map((g) => {
                const c = admin.lookup.course(g.courseId);
                return (
                  <li key={g.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                    <span className="rounded-lg px-2 py-1 font-display text-lg font-bold text-white tabular-nums" style={{ background: c?.color }}>{g.schedule.time}</span>
                    <div className="min-w-0">
                      <p className="font-medium">{g.name} · {c?.title}</p>
                      <p className="text-sm text-slate-500">{g.teacher} · {g.studentIds.length} oʻquvchi</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-slate-500">Bugun dars yoʻq.</p>
          )}
          {s.newApplications > 0 && (
            <button
              type="button"
              onClick={() => navigate('admin-arizalar')}
              className="mt-4 flex min-h-11 w-full items-center justify-between rounded-xl bg-sun/30 px-4 text-left font-medium hover:bg-sun/50"
            >
              {s.newApplications} ta yangi ariza koʻrib chiqilmagan <span aria-hidden>→</span>
            </button>
          )}
        </Card>
      </div>
    </div>
  );
}
