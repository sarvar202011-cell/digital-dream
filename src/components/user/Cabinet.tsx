import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api } from '../../services/api';
import type { Payment } from '../../types';
import { daysLabel, formatDate } from '../../utils/date';
import { cn, money } from '../../utils/format';
import { CourseIcon } from '../CourseIcon';
import { ApplicationBadge, AttendanceBadge, Button, Card, Empty, ErrorBox, Loading, PaymentBadge } from '../ui';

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

const H2 = 'font-display text-2xl font-semibold tracking-[-0.01em]';

/** Oʻquvchining shaxsiy kabineti: kurslari, davomati va toʻlovlari. */
export function Cabinet({ studentId, navigate }: Props) {
  const { data, loading, error, reload } = useApi(() => api.students.cabinet(studentId), [studentId]);
  const courses = useApi(() => api.courses.list());

  if (error) return <div className="mx-auto max-w-[1240px] p-6"><ErrorBox message={error} onRetry={reload} /></div>;
  if (loading || !data) return <div className="mx-auto max-w-[1240px] px-6"><Loading /></div>;

  const { user, groups, attendance, payments, applications } = data;
  const count = (s: string) => attendance.filter((a) => a.status === s).length;
  const pct = (s: string) => (attendance.length ? (count(s) / attendance.length) * 100 : 0);
  const rate = Math.round(pct('keldi'));
  const next = nextPayment(payments);
  const overdue = next?.status === 'kechikkan';
  const groupName = (id: string) => groups.find((g) => g.group.id === id)?.group.name ?? '—';
  const sortedPayments = [...payments].sort((a, b) => (b.paidDate ?? b.nextPaymentDate).localeCompare(a.paidDate ?? a.nextPaymentDate));

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-12 md:px-6 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[36px] leading-tight font-semibold tracking-[-0.01em] md:text-[44px]">
            Salom, {user.fullName.split(' ')[0]}
          </h1>
          <p className="mt-1 text-muted num">{user.phone}</p>
        </div>
        <Button variant="secondary" onClick={() => navigate('ariza')}>Yana bir kursga yozilish</Button>
      </div>

      {/* Qisqa holat: bitta panel, uch boʻlim */}
      <Card className="mt-8 grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
        <section aria-label="Keyingi toʻlov" className={cn('p-6', overdue && 'bg-red-50')}>
          <p className="text-sm text-muted">{overdue ? 'Toʻlov muddati oʻtgan' : 'Keyingi toʻlov'}</p>
          <p className={cn('mt-2 font-display text-[34px] leading-none font-semibold num', overdue && 'text-margin')}>
            {next ? formatDate(next.nextPaymentDate) : '—'}
          </p>
          {next ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[15px]">
              <span className="font-semibold num">{money(next.amount)}</span>
              <span className="text-muted">{groupName(next.groupId)}</span>
              {next.status !== 'tolangan' && <PaymentBadge status={next.status} />}
            </div>
          ) : (
            <p className="mt-3 text-[15px] text-muted">Toʻlovlar hali yoʻq</p>
          )}
        </section>

        <section aria-label="Davomat" className="p-6">
          <p className="text-sm text-muted">Davomat</p>
          <p className="mt-2 font-display text-[34px] leading-none font-semibold num">{attendance.length ? `${rate}%` : '—'}</p>
          <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-paper" aria-hidden>
            <span className="bg-emerald-600" style={{ width: `${pct('keldi')}%` }} />
            <span className="bg-amber-400" style={{ width: `${pct('sababli')}%` }} />
            <span className="bg-[#c42f2f]" style={{ width: `${pct('kelmadi')}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted">
            Keldi {count('keldi')}, sababli {count('sababli')}, kelmadi {count('kelmadi')}
          </p>
        </section>

        <section aria-label="Guruhlarim" className="p-6">
          <p className="text-sm text-muted">Guruhlarim</p>
          <p className="mt-2 font-display text-[34px] leading-none font-semibold num">{groups.length}</p>
          <p className="mt-3 text-[15px] text-muted">{groups.map((g) => g.group.name).join(', ') || 'Hali guruhga qoʻshilmagansiz'}</p>
        </section>
      </Card>

      {/* Kurslarim */}
      <section aria-labelledby="kurslarim-h" className="mt-12">
        <h2 id="kurslarim-h" className={H2}>Kurslarim</h2>
        {groups.length ? (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {groups.map(({ group, course }) => (
              <li key={group.id}>
                <Card className="flex h-full gap-4 p-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-[10px] text-white" style={{ background: course?.color ?? '#2335c8' }}>
                    {course && <CourseIcon course={course} className="size-6" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <h3 className="font-display text-lg font-semibold">{course?.title ?? 'Kurs'}</h3>
                      <span className="text-sm text-muted num">{group.name}</span>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[15px]">
                      <div><dt className="text-[13px] text-muted">Ustoz</dt><dd className="font-medium">{group.teacher}</dd></div>
                      <div><dt className="text-[13px] text-muted">Jadval</dt><dd className="font-medium">{daysLabel(group.schedule.days)}, <span className="num">{group.schedule.time}</span></dd></div>
                      <div><dt className="text-[13px] text-muted">Oylik narx</dt><dd className="font-medium num">{course ? money(course.monthlyPrice) : '—'}</dd></div>
                      <div><dt className="text-[13px] text-muted">Davomiyligi</dt><dd className="font-medium">{course ? `${course.durationMonths} oy` : '—'}</dd></div>
                    </dl>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4">
            <Empty action={<Button onClick={() => navigate('ariza')}>Kursga yozilish</Button>}>
              {applications.some((a) => a.status === 'yangi')
                ? 'Arizangiz koʻrib chiqilmoqda. Administrator guruhga qoʻshgach, kurs shu yerda chiqadi.'
                : 'Siz hali hech qaysi guruhda emassiz.'}
            </Empty>
          </div>
        )}
      </section>

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="davomat-h">
          <h2 id="davomat-h" className={H2}>Davomat</h2>
          {attendance.length ? (
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {attendance.slice(0, 12).map((a) => (
                <li key={a.id} className="grid grid-cols-[7rem_minmax(0,1fr)_auto] items-center gap-3 py-3 text-[15px]">
                  <span className="num">{formatDate(a.date)}</span>
                  <span className="truncate text-muted num">{groupName(a.groupId)}</span>
                  <AttendanceBadge status={a.status} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4"><Empty>Davomat yozuvlari birinchi darsdan keyin chiqadi.</Empty></div>
          )}
        </section>

        <section aria-labelledby="tolovlar-h">
          <h2 id="tolovlar-h" className={H2}>Toʻlovlar</h2>
          {sortedPayments.length ? (
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {sortedPayments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                  <div>
                    <p className="font-semibold num">{money(p.amount)}</p>
                    <p className="text-sm text-muted num">
                      {p.paidDate ? `Toʻlangan ${formatDate(p.paidDate)}, keyingisi ${formatDate(p.nextPaymentDate)}` : `Muddat ${formatDate(p.nextPaymentDate)}`}
                    </p>
                  </div>
                  <PaymentBadge status={p.status} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4"><Empty>Toʻlovlar guruhga qoʻshilgandan keyin chiqadi.</Empty></div>
          )}
        </section>
      </div>

      {applications.length > 0 && (
        <section aria-labelledby="arizalar-h" className="mt-12">
          <h2 id="arizalar-h" className={H2}>Arizalarim</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {applications.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-[15px]">
                <span className="font-medium">{courses.data?.find((c) => c.id === a.courseId)?.title ?? 'Kurs'}</span>
                <span className="text-muted num">{formatDate(a.createdAt)}</span>
                <ApplicationBadge status={a.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
