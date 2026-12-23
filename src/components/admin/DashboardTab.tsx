import { ArrowRight, Info } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Alert, AlertAction, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api, USE_MOCK } from '../../services/api';
import type { WeekDay } from '../../types';
import { addDays, formatDate, longDate, monthName, toISO, todayDate, weekdayName } from '../../utils/date';
import { cn, errorMessage, money } from '../../utils/format';
import { ErrorBox, hue, Loading, PageHeader, PaymentBadge, useConfirm } from '../common';
import { PaymentChart } from './PaymentChart';
import { useAdminData } from './useAdminData';
import { t } from '@/i18n';

/** Koʻrsatkich kartasi: yorliq, katta qiymat, izoh. */
function Metric({ label, value, children, alert }: { label: string; value: string; children?: ReactNode; alert?: boolean }) {
  return (
    <Card size="sm" className={cn(alert && 'bg-destructive/5 ring-destructive/30')}>
      <CardHeader>
        <CardDescription className={cn(alert && 'font-medium text-destructive')}>{label}</CardDescription>
        <p className={cn('text-2xl leading-tight font-semibold tabular-nums', alert && 'text-destructive')}>{value}</p>
      </CardHeader>
      {children && <CardContent className="text-sm text-muted-foreground">{children}</CardContent>}
    </Card>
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
      notify(t('{name}: toʻlov qabul qilindi', { name }));
      reloadAll();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  const resetDemo = async () => {
    const ok = await confirm.ask({
      title: t('Namuna maʼlumotlarni tiklaysizmi?'),
      description: t('Barcha oʻzgarishlar oʻchadi va namuna maʼlumotlar qayta yaratiladi.'),
      actionLabel: t('Ha, tiklash'),
    });
    if (!ok) return;
    await api.resetDemo();
    notify(t('Namuna maʼlumotlar tiklandi'));
    reloadAll();
  };

  if (stats.error) return <ErrorBox message={stats.error} onRetry={stats.reload} />;
  if (!stats.data || !admin.data) return <Loading />;

  const s = stats.data;
  const now = todayDate();
  const weekday = weekdayName(now.getDay());
  const month = monthName(now.getMonth());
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
        title={t('Boshqaruv paneli')}
        subtitle={longDate(now)}
        actions={USE_MOCK && <Button variant="outline" size="sm" onClick={resetDemo}>{t('Namuna maʼlumotlarni tiklash')}</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label={t('Oʻquvchilar')} value={String(s.totalStudents)}>
          {withoutGroup ? t('{n} nafari hali guruhsiz', { n: withoutGroup }) : t('Hammasi guruhlarda')}
        </Metric>
        <Metric label={t('Faol guruhlar')} value={String(s.activeGroups)}>
          {t('Bugun {n} ta guruhda dars', { n: todayGroups.length })}
        </Metric>
        <Metric label={t('{month} tushumi', { month, monthLower: month.toLowerCase() })} value={money(s.monthRevenue)}>
          {change === null ? (
            t('{n} ta toʻlov', { n: s.paidCount })
          ) : (
            <>
              {t('Oʻtgan oyning shu davriga nisbatan')}{' '}
              <b className={cn('font-medium', change >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive')}>
                {change >= 0 ? '+' : '−'}
                {Math.abs(change)}%
              </b>
            </>
          )}
        </Metric>
        <Metric label={t('Qarzdorlik')} value={money(s.overdueAmount)} alert={s.overdueCount > 0}>
          {t('{a} ta toʻlov kechikkan, yana {b} tasi kutilmoqda', { a: s.overdueCount, b: s.pendingCount })}
        </Metric>
      </div>

      <div className="mt-4">
        <PaymentChart refreshKey={refresh} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Yaqin va kechikkan toʻlovlar */}
        <Card>
          <CardHeader>
            <CardTitle><h2>{t('Toʻlov muddati yaqin')}</h2></CardTitle>
            <CardDescription>{t('Kechikkanlar va keyingi 7 kun')}</CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" onClick={() => navigate('admin-tolovlar')}>
                {t('Barcha toʻlovlar')}{' '}<ArrowRight data-icon="inline-end" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {due.length ? (
              <ul className="divide-y">
                {due.map((p) => {
                  const name = admin.lookup.studentName(p.studentId);
                  return (
                    <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{name}</p>
                        <p className="text-sm text-muted-foreground tabular-nums">
                          {admin.lookup.groupName(p.groupId)}, {formatDate(p.nextPaymentDate)}, {money(p.amount)}
                        </p>
                      </div>
                      <PaymentBadge status={p.status} />
                      <Button size="sm" variant="outline" aria-label={t('{name}: toʻlandi deb belgilash', { name })} onClick={() => markPaid(p.id, name)}>
                        {t('Toʻlandi')}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-muted-foreground">{t('Yaqin 7 kunda toʻlov muddati yoʻq.')}</p>
            )}
          </CardContent>
        </Card>

        {/* Bugungi darslar */}
        <Card>
          <CardHeader>
            <CardTitle><h2>{t('Bugungi darslar')}</h2></CardTitle>
            <CardDescription>{weekday}</CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" onClick={() => navigate('admin-davomat')}>
                {t('Davomat')}{' '}<ArrowRight data-icon="inline-end" />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {todayGroups.length ? (
              <ul className="divide-y">
                {todayGroups.map((g) => {
                  const c = admin.lookup.course(g.courseId);
                  return (
                    <li key={g.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                      <span className="w-14 text-lg font-semibold tabular-nums">{g.schedule.time}</span>
                      <span className={cn('h-9 w-1 shrink-0 rounded-full', hue(c?.color).bar)} aria-hidden />
                      <div className="min-w-0">
                        <p className="font-medium">
                          {c?.title} <span className="font-normal text-muted-foreground tabular-nums">{g.name}</span>
                        </p>
                        <p className="text-sm text-muted-foreground">{g.teacher}, {t('{n} oʻquvchi', { n: g.studentIds.length })}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-muted-foreground">{t('Bugun dars yoʻq.')}</p>
            )}
            {s.newApplications > 0 && (
              <Alert className="mt-5" role="status">
                <Info />
                <AlertTitle>{t('{n} ta yangi ariza', { n: s.newApplications })}</AlertTitle>
                <AlertAction>
                  <Button size="sm" onClick={() => navigate('admin-arizalar')}>{t('Koʻrib chiqish')}</Button>
                </AlertAction>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
