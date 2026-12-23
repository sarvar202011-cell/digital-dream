import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api } from '../../services/api';
import type { Payment } from '../../types';
import { daysLabel, formatDate } from '../../utils/date';
import { cn, money } from '../../utils/format';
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

/** Oʻquvchining shaxsiy kabineti: kurslari, davomati va toʻlovlari. */
export function Cabinet({ studentId, navigate }: Props) {
  const { data, loading, error, reload } = useApi(() => api.students.cabinet(studentId), [studentId]);
  const courses = useApi(() => api.courses.list());

  if (error) return <div className="mx-auto max-w-[1240px] p-6"><ErrorBox message={error} onRetry={reload} /></div>;
  if (loading || !data) return <div className="mx-auto max-w-[1240px] px-6"><Loading /></div>;

  const { user, groups, attendance, payments, applications } = data;
  const count = (s: string) => attendance.filter((a) => a.status === s).length;
  const rate = attendance.length ? Math.round((count('keldi') / attendance.length) * 100) : 0;
  const next = nextPayment(payments);
  const groupName = (id: string) => groups.find((g) => g.group.id === id)?.group.name ?? '—';
  const sortedPayments = [...payments].sort((a, b) => (b.paidDate ?? b.nextPaymentDate).localeCompare(a.paidDate ?? a.nextPaymentDate));

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-slate-500">Shaxsiy kabinet</p>
          <h1 className="font-display text-4xl leading-tight font-bold">Salom, {user.fullName.split(' ')[0]}!</h1>
          <p className="mt-1 text-slate-600">{user.phone}</p>
        </div>
        <Button variant="secondary" onClick={() => navigate('ariza')}>Yangi kursga yozilish</Button>
      </div>

      {/* Qisqa koʻrsatkichlar */}
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className={cn('rounded-2xl p-5', next?.status === 'kechikkan' ? 'bg-red-600 text-white' : 'bg-brand-600 text-white')}>
          <p className="text-sm opacity-80">Keyingi toʻlov</p>
          <p className="mt-1 font-display text-3xl font-bold">{next ? formatDate(next.nextPaymentDate) : '—'}</p>
          <p className="mt-1 text-sm opacity-90">
            {next ? `${money(next.amount)} · ${next.status === 'kechikkan' ? 'muddati oʻtgan' : next.status === 'kutilmoqda' ? 'kutilmoqda' : groupName(next.groupId)}` : 'Toʻlovlar hali yoʻq'}
          </p>
        </div>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Davomat</p>
          <p className="mt-1 font-display text-3xl font-bold">{attendance.length ? `${rate}%` : '—'}</p>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
            <span className="bg-emerald-500" style={{ width: `${attendance.length ? (count('keldi') / attendance.length) * 100 : 0}%` }} />
            <span className="bg-amber-400" style={{ width: `${attendance.length ? (count('sababli') / attendance.length) * 100 : 0}%` }} />
            <span className="bg-red-500" style={{ width: `${attendance.length ? (count('kelmadi') / attendance.length) * 100 : 0}%` }} />
          </div>
          <p className="mt-2 text-sm text-slate-600">Keldi {count('keldi')} · Sababli {count('sababli')} · Kelmadi {count('kelmadi')}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Guruhlarim</p>
          <p className="mt-1 font-display text-3xl font-bold">{groups.length}</p>
          <p className="mt-1 text-sm text-slate-600">{groups.map((g) => g.group.name).join(', ') || 'Hali guruhga qoʻshilmagansiz'}</p>
        </Card>
      </div>

      {/* Kurslarim */}
      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Yozilgan kurslarim</h2>
        {groups.length ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {groups.map(({ group, course }) => (
              <Card key={group.id} className="flex overflow-hidden">
                <span className="w-2 shrink-0" style={{ background: course?.color }} aria-hidden />
                <div className="flex-1 p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold">{course?.title ?? 'Kurs'}</h3>
                    <span className="text-sm text-slate-500">Guruh {group.name}</span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-[15px]">
                    <div><dt className="text-slate-500">Oʻqituvchi</dt><dd className="font-medium">{group.teacher}</dd></div>
                    <div><dt className="text-slate-500">Jadval</dt><dd className="font-medium">{daysLabel(group.schedule.days)}, {group.schedule.time}</dd></div>
                    <div><dt className="text-slate-500">Oylik narx</dt><dd className="font-medium">{course ? money(course.monthlyPrice) : '—'}</dd></div>
                    <div><dt className="text-slate-500">Davomiyligi</dt><dd className="font-medium">{course ? `${course.durationMonths} oy` : '—'}</dd></div>
                  </dl>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <Empty>
              Hali guruhga qoʻshilmagansiz.{' '}
              {applications.some((a) => a.status === 'yangi') ? 'Arizangiz koʻrib chiqilmoqda.' : 'Kursni tanlab, ariza qoldiring.'}
            </Empty>
          </div>
        )}
      </section>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        {/* Davomat */}
        <section>
          <h2 className="text-2xl font-semibold">Davomat</h2>
          {attendance.length ? (
            <Card className="mt-4 overflow-hidden">
              <ul className="divide-y divide-slate-100">
                {attendance.slice(0, 12).map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[15px]">
                    <span>{formatDate(a.date)}</span>
                    <span className="text-slate-500">{groupName(a.groupId)}</span>
                    <AttendanceBadge status={a.status} />
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <div className="mt-4"><Empty>Davomat yozuvlari hali yoʻq.</Empty></div>
          )}
        </section>

        {/* Toʻlovlar */}
        <section>
          <h2 className="text-2xl font-semibold">Toʻlovlar</h2>
          {sortedPayments.length ? (
            <Card className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-[15px]">
                <thead className="text-[13px] text-slate-500">
                  <tr className="border-b border-slate-200">
                    <th className="px-4 py-3 font-medium">Summa</th>
                    <th className="px-4 py-3 font-medium">Toʻlangan</th>
                    <th className="px-4 py-3 font-medium">Keyingi</th>
                    <th className="px-4 py-3 font-medium">Holat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-medium whitespace-nowrap">{money(p.amount)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatDate(p.paidDate)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatDate(p.nextPaymentDate)}</td>
                      <td className="px-4 py-3"><PaymentBadge status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          ) : (
            <div className="mt-4"><Empty>Toʻlovlar hali yoʻq.</Empty></div>
          )}
        </section>
      </div>

      {applications.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-semibold">Arizalarim</h2>
          <ul className="mt-4 space-y-2">
            {applications.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-5 py-3">
                <span className="font-medium">{formatDate(a.createdAt)}</span>
                <span className="text-slate-600">{courses.data?.find((c) => c.id === a.courseId)?.title ?? 'Kurs'}</span>
                <ApplicationBadge status={a.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
