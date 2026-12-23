import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import type { ReactNode } from 'react';
import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api } from '../../services/api';
import type { Payment } from '../../types';
import { daysLabel, formatDate } from '../../utils/date';
import { cn, money } from '../../utils/format';
import { CourseIcon } from '../CourseIcon';
import { ApplicationBadge, AttendanceBadge, Empty, ErrorBox, Loading, PaymentBadge, PriceTag, TeacherContact } from '../ui';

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
      <Heading level={2} id={id}>{title}</Heading>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const BIG = 'mt-2 text-3xl leading-none font-semibold tabular-nums';

/** Oʻquvchining shaxsiy kabineti: kurslari, davomati va toʻlovlari. */
export function Cabinet({ studentId, navigate }: Props) {
  const { data, loading, error, reload } = useApi(() => api.students.cabinet(studentId), [studentId]);
  const courses = useApi(() => api.courses.list());

  if (error) return <div className="mx-auto max-w-[1200px] p-6"><ErrorBox message={error} onRetry={reload} /></div>;
  if (loading || !data) return <div className="mx-auto max-w-[1200px] px-6"><Loading /></div>;

  const { user, groups, attendance, payments, applications } = data;
  const count = (s: string) => attendance.filter((a) => a.status === s).length;
  const pct = (s: string) => (attendance.length ? (count(s) / attendance.length) * 100 : 0);
  const rate = Math.round(pct('keldi'));
  const next = nextPayment(payments);
  const overdue = next?.status === 'kechikkan';
  const groupName = (id: string) => groups.find((g) => g.group.id === id)?.group.name ?? '—';
  const sortedPayments = [...payments].sort((a, b) => (b.paidDate ?? b.nextPaymentDate).localeCompare(a.paidDate ?? a.nextPaymentDate));

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12 md:px-6 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Heading level={1} type="display-2">Salom, {user.fullName.split(' ')[0]}</Heading>
          <p className="mt-1 text-secondary tabular-nums">{user.phone}</p>
        </div>
        <Button label="Yana bir kursga yozilish" onClick={() => navigate('ariza')} />
      </div>

      {/* Qisqa holat: bitta panel, uch boʻlim */}
      <div className="mt-8">
        <Card padding={0}>
          <div className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
            <section aria-label="Keyingi toʻlov" className={cn('p-6', overdue && 'bg-error-muted')}>
              <p className={cn('text-sm', overdue ? 'font-medium text-error' : 'text-secondary')}>
                {overdue ? 'Toʻlov muddati oʻtgan' : 'Keyingi toʻlov'}
              </p>
              <p className={cn(BIG, overdue ? 'text-error' : 'text-primary')}>{next ? formatDate(next.nextPaymentDate) : '—'}</p>
              {next ? (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-primary tabular-nums">{money(next.amount)}</span>
                  <span className="text-secondary">{groupName(next.groupId)}</span>
                  {next.status !== 'tolangan' && <PaymentBadge status={next.status} />}
                </div>
              ) : (
                <p className="mt-3 text-sm text-secondary">Toʻlovlar hali yoʻq</p>
              )}
            </section>

            <section aria-label="Davomat" className="p-6">
              <p className="text-sm text-secondary">Davomat</p>
              <p className={cn(BIG, 'text-primary')}>{attendance.length ? `${rate}%` : '—'}</p>
              <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                <span className="bg-success" style={{ width: `${pct('keldi')}%` }} />
                <span className="bg-warning" style={{ width: `${pct('sababli')}%` }} />
                <span className="bg-error" style={{ width: `${pct('kelmadi')}%` }} />
              </div>
              <p className="mt-2 text-sm text-secondary">
                Keldi {count('keldi')}, sababli {count('sababli')}, kelmadi {count('kelmadi')}
              </p>
            </section>

            <section aria-label="Guruhlarim" className="p-6">
              <p className="text-sm text-secondary">Guruhlarim</p>
              <p className={cn(BIG, 'text-primary')}>{groups.length}</p>
              <p className="mt-3 text-sm text-secondary">{groups.map((g) => g.group.name).join(', ') || 'Hali guruhga qoʻshilmagansiz'}</p>
            </section>
          </div>
        </Card>
      </div>

      <Section id="kurslarim-h" title="Kurslarim" className="mt-12">
        {groups.length ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {groups.map(({ group, course }) => (
              <li key={group.id} className="h-full">
                <Card padding={5}>
                  <div className="flex gap-4">
                    {course && <CourseIcon course={course} size="sm" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <Heading level={3}>{course?.title ?? 'Kurs'}</Heading>
                        <span className="text-sm text-secondary tabular-nums">{group.name}</span>
                      </div>
                      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-primary">
                        <div><dt className="text-xs text-secondary">Ustoz</dt><dd><TeacherContact name={group.teacher} phone={course?.teacherPhone} /></dd></div>
                        <div>
                          <dt className="text-xs text-secondary">Jadval</dt>
                          <dd className="font-medium">{daysLabel(group.schedule.days)}, <span className="tabular-nums">{group.schedule.time}</span></dd>
                        </div>
                        <div><dt className="text-xs text-secondary">Oylik narx</dt><dd>{course ? <PriceTag course={course} /> : '—'}</dd></div>
                        <div><dt className="text-xs text-secondary">Davomiyligi</dt><dd className="font-medium">{course ? `${course.durationMonths} oy` : '—'}</dd></div>
                      </dl>
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <Empty
            title={applications.some((a) => a.status === 'yangi') ? 'Arizangiz koʻrib chiqilmoqda' : 'Siz hali hech qaysi guruhda emassiz'}
            description={
              applications.some((a) => a.status === 'yangi')
                ? 'Administrator guruhga qoʻshgach, kurs shu yerda chiqadi.'
                : 'Kursni tanlab ariza qoldiring.'
            }
            action={<Button label="Kursga yozilish" variant="primary" onClick={() => navigate('ariza')} />}
          />
        )}
      </Section>

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <Section id="davomat-h" title="Davomat">
          {attendance.length ? (
            <Card padding={0}>
              <ul className="divide-y divide-border">
                {attendance.slice(0, 12).map((a) => (
                  <li key={a.id} className="grid grid-cols-[7rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-sm">
                    <span className="text-primary tabular-nums">{formatDate(a.date)}</span>
                    <span className="truncate text-secondary tabular-nums">{groupName(a.groupId)}</span>
                    <AttendanceBadge status={a.status} />
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <Empty compact title="Davomat hali yoʻq" description="Yozuvlar birinchi darsdan keyin chiqadi." />
          )}
        </Section>

        <Section id="tolovlar-h" title="Toʻlovlar">
          {sortedPayments.length ? (
            <Card padding={0}>
              <ul className="divide-y divide-border">
                {sortedPayments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
                    <div>
                      <p className="font-semibold text-primary tabular-nums">{money(p.amount)}</p>
                      <p className="text-sm text-secondary tabular-nums">
                        {p.paidDate
                          ? `Toʻlangan ${formatDate(p.paidDate)}, keyingisi ${formatDate(p.nextPaymentDate)}`
                          : `Muddat ${formatDate(p.nextPaymentDate)}`}
                      </p>
                    </div>
                    <PaymentBadge status={p.status} />
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <Empty compact title="Toʻlovlar hali yoʻq" description="Guruhga qoʻshilgandan keyin chiqadi." />
          )}
        </Section>
      </div>

      {applications.length > 0 && (
        <Section id="arizalar-h" title="Arizalarim" className="mt-12">
          <Card padding={0}>
            <ul className="divide-y divide-border">
              {applications.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span className="font-medium text-primary">{courses.data?.find((c) => c.id === a.courseId)?.title ?? 'Kurs'}</span>
                  <span className="text-secondary tabular-nums">{formatDate(a.createdAt)}</span>
                  <ApplicationBadge status={a.status} />
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      )}

      <Text as="p" type="supporting" color="secondary" display="block">
        <span className="mt-10 block">Maʼlumotlarda xato boʻlsa, administratorga qoʻngʻiroq qiling.</span>
      </Text>
    </div>
  );
}
