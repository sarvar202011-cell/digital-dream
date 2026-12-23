import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api } from '../../services/api';
import type { Payment } from '../../types';
import { daysLabel, formatDate } from '../../utils/date';
import { cn, money } from '../../utils/format';
import { CourseIcon } from '../CourseIcon';
import { ApplicationBadge, AttendanceBadge, Empty, ErrorBox, PaymentBadge, PriceTag, TeacherContact } from '../common';
import { CabinetSkeleton } from '../skeletons';
import { t } from '@/i18n';

interface Props {
  studentId: string;
  navigate: (r: Route) => void;
}

/** Eng yaqin toʻlov: avval toʻlanmaganlar, boʻlmasa har guruhning keyingi toʻlov sanasi. */
function nextPayment(payments: Payment[]): Payment | null {
  const unpaid = payments.filter((p) => p.status !== 'tolangan').sort((a, b) => a.nextPaymentDate.localeCompare(b.nextPaymentDate));
  if (unpaid.length) return unpaid[0];
  const latestByGroup = new Map<string, Payment>();
  for (const p of payments) {
    const cur = latestByGroup.get(p.groupId);
    if (!cur || p.nextPaymentDate > cur.nextPaymentDate) latestByGroup.set(p.groupId, p);
  }
  return [...latestByGroup.values()].sort((a, b) => a.nextPaymentDate.localeCompare(b.nextPaymentDate))[0] ?? null;
}

function Section({ id, title, children, className }: { id: string; title: string; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={className}>
      <h2 id={id} className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Koʻrsatkich kartasi: yorliq, katta qiymat, izoh. */
function Stat({ label, value, alert, children }: { label: string; value: string; alert?: boolean; children: ReactNode }) {
  return (
    <Card size="sm" className={cn(alert && 'bg-destructive/5 ring-destructive/30')}>
      <CardHeader>
        <CardDescription className={cn(alert && 'font-medium text-destructive')}>{label}</CardDescription>
        <p className={cn('text-3xl leading-tight font-semibold tabular-nums', alert && 'text-destructive')}>{value}</p>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">{children}</CardContent>
    </Card>
  );
}

/** Oʻquvchining shaxsiy kabineti: kurslari, davomati va toʻlovlari. */
export function Cabinet({ studentId, navigate }: Props) {
  const { data, loading, error, reload } = useApi(() => api.students.cabinet(studentId), [studentId]);
  const courses = useApi(() => api.courses.list());

  if (error) return <div className="mx-auto max-w-6xl p-6"><ErrorBox message={error} onRetry={reload} /></div>;
  if (loading || !data) return <CabinetSkeleton />;

  const { user, groups, attendance, payments, applications } = data;
  const count = (s: string) => attendance.filter((a) => a.status === s).length;
  const pct = (s: string) => (attendance.length ? (count(s) / attendance.length) * 100 : 0);
  const rate = Math.round(pct('keldi'));
  const next = nextPayment(payments);
  const overdue = next?.status === 'kechikkan';
  const groupName = (id: string) => groups.find((g) => g.group.id === id)?.group.name ?? '—';
  const sortedPayments = [...payments].sort((a, b) => (b.paidDate ?? b.nextPaymentDate).localeCompare(a.paidDate ?? a.nextPaymentDate));

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('Salom, {name}', { name: user.fullName.split(' ')[0] })}</h1>
          <p className="mt-1 text-muted-foreground tabular-nums">{user.phone}</p>
        </div>
        <Button variant="outline" onClick={() => navigate('ariza')}>{t('Yana bir kursga yozilish')}</Button>
      </div>

      {/* Qisqa holat */}
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <Stat label={overdue ? t('Toʻlov muddati oʻtgan') : t('Keyingi toʻlov')} value={next ? formatDate(next.nextPaymentDate) : '—'} alert={overdue}>
          {next ? (
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-foreground tabular-nums">{money(next.amount)}</span>
              <span>{groupName(next.groupId)}</span>
              {next.status !== 'tolangan' && <PaymentBadge status={next.status} />}
            </span>
          ) : (
            t('Toʻlovlar hali yoʻq')
          )}
        </Stat>
        <Stat label={t('Davomat')} value={attendance.length ? `${rate}%` : '—'}>
          <div className="flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
            <span className="bg-emerald-500" style={{ width: `${pct('keldi')}%` }} />
            <span className="bg-amber-500" style={{ width: `${pct('sababli')}%` }} />
            <span className="bg-red-500" style={{ width: `${pct('kelmadi')}%` }} />
          </div>
          <p className="mt-2">{t('Keldi {a}, sababli {b}, kelmadi {c}', { a: count('keldi'), b: count('sababli'), c: count('kelmadi') })}</p>
        </Stat>
        <Stat label={t('Guruhlarim')} value={String(groups.length)}>
          {groups.map((g) => g.group.name).join(', ') || t('Hali guruhga qoʻshilmagansiz')}
        </Stat>
      </div>

      <Section id="kurslarim-h" title={t('Kurslarim')} className="mt-12">
        {groups.length ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {groups.map(({ group, course }) => (
              <li key={group.id} className="flex">
                <Card className="w-full">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      {course && <CourseIcon course={course} size="sm" />}
                      <div className="min-w-0 flex-1">
                        <CardTitle className="text-base"><h3>{course?.title ?? t('Kurs')}</h3></CardTitle>
                        <CardDescription className="tabular-nums">{group.name}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                      <div><dt className="text-xs text-muted-foreground">{t('Ustoz')}</dt><dd className="mt-0.5"><TeacherContact name={group.teacher} phone={course?.teacherPhone} /></dd></div>
                      <div>
                        <dt className="text-xs text-muted-foreground">{t('Jadval')}</dt>
                        <dd className="mt-0.5 font-medium">{daysLabel(group.schedule.days)}, {t('soat')} <span className="tabular-nums">{group.schedule.time}</span></dd>
                      </div>
                      <div><dt className="text-xs text-muted-foreground">{t('Oylik narx')}</dt><dd className="mt-0.5">{course ? <PriceTag course={course} /> : '—'}</dd></div>
                      <div><dt className="text-xs text-muted-foreground">{t('Davomiyligi')}</dt><dd className="mt-0.5 font-medium">{course ? `${course.durationMonths} ${t('oy')}` : '—'}</dd></div>
                    </dl>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <Empty
            title={applications.some((a) => a.status === 'yangi') ? t('Arizangiz koʻrib chiqilmoqda') : t('Siz hali hech qaysi guruhda emassiz')}
            description={
              applications.some((a) => a.status === 'yangi')
                ? t('Administrator guruhga qoʻshgach, kurs shu yerda chiqadi.')
                : t('Kursni tanlab ariza qoldiring.')
            }
            action={<Button onClick={() => navigate('ariza')}>{t('Kursga yozilish')}</Button>}
          />
        )}
      </Section>

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <Section id="davomat-h" title={t('Davomat')}>
          {attendance.length ? (
            <Card className="py-0">
              <ul className="divide-y">
                {attendance.slice(0, 12).map((a) => (
                  <li key={a.id} className="grid grid-cols-[7rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-sm">
                    <span className="tabular-nums">{formatDate(a.date)}</span>
                    <span className="truncate text-muted-foreground tabular-nums">{groupName(a.groupId)}</span>
                    <AttendanceBadge status={a.status} />
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <Empty compact title={t('Davomat hali yoʻq')} description={t('Yozuvlar birinchi darsdan keyin chiqadi.')} />
          )}
        </Section>

        <Section id="tolovlar-h" title={t('Toʻlovlar')}>
          {sortedPayments.length ? (
            <Card className="py-0">
              <ul className="divide-y">
                {sortedPayments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
                    <div>
                      <p className="font-medium tabular-nums">{money(p.amount)}</p>
                      <p className="text-sm text-muted-foreground tabular-nums">
                        {p.paidDate
                          ? t('Toʻlangan {paid}, keyingisi {next}', { paid: formatDate(p.paidDate), next: formatDate(p.nextPaymentDate) })
                          : t('Muddat {date}', { date: formatDate(p.nextPaymentDate) })}
                      </p>
                    </div>
                    <PaymentBadge status={p.status} />
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <Empty compact title={t('Toʻlovlar hali yoʻq')} description={t('Guruhga qoʻshilgandan keyin chiqadi.')} />
          )}
        </Section>
      </div>

      {applications.length > 0 && (
        <Section id="arizalar-h" title={t('Arizalarim')} className="mt-12">
          <Card className="py-0">
            <ul className="divide-y">
              {applications.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="font-medium">{courses.data?.find((c) => c.id === a.courseId)?.title ?? t('Kurs')}</span>
                  <span className="text-muted-foreground tabular-nums">{formatDate(a.createdAt)}</span>
                  <ApplicationBadge status={a.status} />
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      )}

      <p className="mt-10 text-sm text-muted-foreground">{t('Maʼlumotlarda xato boʻlsa, administratorga qoʻngʻiroq qiling.')}</p>
    </div>
  );
}
