import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { AttendanceStatus, WeekDay } from '../../types';
import { daysLabel, formatDate, parseISO, today, todayDate } from '../../utils/date';
import { ATTENDANCE_LABEL, cn, errorMessage } from '../../utils/format';
import { Button, Card, Empty, ErrorBox, Field, inputCls, Loading, PageHeader, useConfirm } from '../ui';
import { useAdminData } from './useAdminData';

/** Belgilash varaqasi ustunlari: test javob varaqasidagi kataklar kabi. */
const OPTIONS: Array<{ value: AttendanceStatus; sym: string; checked: string }> = [
  { value: 'keldi', sym: '✓', checked: 'peer-checked:border-[#047857] peer-checked:bg-[#047857] peer-checked:text-white' },
  { value: 'kelmadi', sym: '✕', checked: 'peer-checked:border-[#c42f2f] peer-checked:bg-[#c42f2f] peer-checked:text-white' },
  { value: 'sababli', sym: 'S', checked: 'peer-checked:border-amber-400 peer-checked:bg-amber-400 peer-checked:text-night' },
];

const CELL: Record<AttendanceStatus, { sym: string; cls: string }> = {
  keldi: { sym: '✓', cls: 'bg-emerald-100 text-emerald-800' },
  kelmadi: { sym: '✕', cls: 'bg-red-100 text-red-800' },
  sababli: { sym: 'S', cls: 'bg-amber-100 text-amber-800' },
};

const ROW_GRID = 'grid-cols-[2rem_minmax(0,1fr)] sm:grid-cols-[2.5rem_minmax(0,1fr)_14rem]';

/** Davomat: guruh va sana boʻyicha belgilash, saqlash va oldingi darslar tarixi. */
export function AttendanceTab() {
  const { data, loading, error, reload, lookup } = useAdminData();
  const notify = useToast();
  const confirm = useConfirm();
  const [groupId, setGroupId] = useState('');
  const [date, setDate] = useState(today());
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);

  // Boshlangʻich guruh: bugun darsi bor birinchi guruh
  useEffect(() => {
    if (!groupId && data?.groups.length) {
      const dow = todayDate().getDay() as WeekDay;
      setGroupId((data.groups.find((g) => g.schedule.days.includes(dow)) ?? data.groups[0]).id);
    }
  }, [data, groupId]);

  const records = useApi(() => (groupId ? api.attendance.list({ groupId }) : Promise.resolve([])), [groupId]);

  // Tanlangan sana uchun saqlangan yozuvlar
  const saved = useMemo(() => {
    const map: Record<string, AttendanceStatus> = {};
    for (const r of records.data ?? []) if (r.date === date) map[r.studentId] = r.status;
    return map;
  }, [records.data, date]);

  // Saqlangan yozuvlarni formaga yuklaymiz
  useEffect(() => setDraft(saved), [saved]);

  const group = data?.groups.find((g) => g.id === groupId);

  // Tarix: oxirgi 8 ta dars sanasi
  const history = useMemo(() => {
    const dates = [...new Set((records.data ?? []).map((r) => r.date))].sort().reverse().slice(0, 8);
    const map = new Map((records.data ?? []).map((r) => [`${r.studentId}|${r.date}`, r.status]));
    return { dates, get: (sid: string, d: string) => map.get(`${sid}|${d}`) };
  }, [records.data]);

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading && !data) return <Loading />;
  if (!data) return null;

  const students = group?.studentIds ?? [];
  const marked = students.filter((s) => draft[s]).length;
  const dirty = students.some((s) => draft[s] !== saved[s]);
  const isLessonDay = group ? group.schedule.days.includes(parseISO(date).getDay() as WeekDay) : true;
  const future = date > today();

  /** Saqlanmagan belgilar boʻlsa, guruh yoki sanani almashtirishdan oldin soʻraymiz. */
  const guard = async (apply: () => void) => {
    if (dirty && !(await confirm.ask('Belgilangan davomat saqlanmagan. Oʻzgarishlarni tashlab, davom etasizmi?', 'Ha, tashlash'))) return;
    apply();
  };

  const fillRest = () =>
    setDraft((d) => ({ ...Object.fromEntries(students.map((s) => [s, 'keldi' as AttendanceStatus])), ...d }));

  const save = async () => {
    if (!group) return;
    setSaving(true);
    try {
      await api.attendance.save({
        groupId: group.id,
        date,
        records: students.filter((s) => draft[s]).map((studentId) => ({ studentId, status: draft[studentId] })),
      });
      notify(`${formatDate(date)} davomati saqlandi`);
      records.reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {confirm.element}
      <PageHeader title="Davomat" subtitle="Guruh va sanani tanlang, har bir oʻquvchini belgilang va saqlang." />

      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,320px)_200px]">
        <Field label="Guruh">
          <select id="att-group" className={inputCls} value={groupId} onChange={(e) => { const v = e.target.value; void guard(() => setGroupId(v)); }}>
            {data.groups.map((g) => <option key={g.id} value={g.id}>{g.name}, {lookup.course(g.courseId)?.title}</option>)}
          </select>
        </Field>
        <Field label="Sana">
          <input
            id="att-date"
            type="date"
            className={inputCls}
            value={date}
            max={today()}
            onChange={(e) => { const v = e.target.value; if (v) void guard(() => setDate(v)); }}
          />
        </Field>
      </div>

      {group && (
        <p className="mb-5 text-sm text-muted">
          Jadval: {daysLabel(group.schedule.days)}, {group.schedule.time}. Ustoz: {group.teacher}.
          {!isLessonDay && (
            <span className="mt-2 block w-fit rounded-md bg-amber-50 px-2.5 py-1 font-medium text-amber-800">
              {formatDate(date)} bu guruhning dars kuni emas.
            </span>
          )}
        </p>
      )}

      {/* Belgilash varaqasi: ism va kataklar orasidagi masofa qisqa boʻlishi uchun tor */}
      <Card className="max-w-[780px] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="font-display text-lg font-semibold">{formatDate(date)}</h2>
            <p className="text-sm text-muted" aria-live="polite">
              Belgilangan: <span className="num">{marked} / {students.length}</span>
              {dirty && <span className="ml-2 font-medium text-red-700">Saqlanmagan</span>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" disabled={!students.length || marked === students.length || records.loading} onClick={fillRest}>
              {marked ? 'Qolganlari keldi' : 'Hammasi keldi'}
            </Button>
            <Button size="sm" onClick={save} loading={saving} disabled={!students.length || future || !dirty}>
              Davomatni saqlash
            </Button>
          </div>
        </div>

        {records.loading && !records.data ? (
          <div className="px-5"><Loading /></div>
        ) : students.length === 0 ? (
          <div className="p-5"><Empty>Bu guruhda hali oʻquvchi yoʻq. Oʻquvchilarni «Guruhlar» boʻlimida qoʻshing.</Empty></div>
        ) : (
          <>
            <div aria-hidden className={cn('hidden gap-x-3 border-b border-line px-5 py-2 text-xs font-medium text-muted sm:grid', ROW_GRID)}>
              <span className="text-right">№</span>
              <span>Oʻquvchi</span>
              <span className="grid grid-cols-3 text-center">
                {OPTIONS.map((o) => <span key={o.value}>{ATTENDANCE_LABEL[o.value]}</span>)}
              </span>
            </div>
            <ul className={cn('divide-y divide-line', records.loading && 'opacity-60')} aria-busy={records.loading || undefined}>
              {students.map((sid, i) => {
                const name = lookup.studentName(sid);
                const nameId = `att-name-${sid}`;
                return (
                  <li key={sid} className={cn('grid items-center gap-x-3 gap-y-1 px-4 py-2 sm:px-5', ROW_GRID)}>
                    <span className="num text-right text-sm text-muted">{i + 1}</span>
                    <span id={nameId} className="font-medium">{name}</span>
                    <div role="radiogroup" aria-labelledby={nameId} className="col-start-2 grid grid-cols-3 sm:col-start-auto">
                      {OPTIONS.map((o) => (
                        <label key={o.value} className="flex min-h-11 cursor-pointer items-center has-disabled:cursor-wait gap-1.5 sm:justify-center">
                          <input
                            type="radio"
                            name={`att-${sid}`}
                            value={o.value}
                            checked={draft[sid] === o.value}
                            disabled={records.loading}
                            onChange={() => setDraft((d) => ({ ...d, [sid]: o.value }))}
                            className="peer sr-only"
                          />
                          <span
                            aria-hidden
                            className={cn(
                              'grid size-8 shrink-0 place-items-center rounded-full border-2 sm:size-9 border-field bg-card text-base font-bold text-transparent transition-colors hover:border-brand-500',
                              'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600',
                              o.checked,
                            )}
                          >
                            {o.sym}
                          </span>
                          <span className="text-[13px] sm:sr-only">{ATTENDANCE_LABEL[o.value]}</span>
                        </label>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Card>

      {/* Tarix */}
      <h2 className="mt-10 font-display text-xl font-semibold">Oldingi darslar</h2>
      <p className="mt-1 mb-4 text-sm text-muted">
        Sanani bosib, oʻsha kun davomatini oching. {Object.entries(CELL).map(([k, v]) => `${v.sym} ${ATTENDANCE_LABEL[k as AttendanceStatus].toLowerCase()}`).join(', ')}.
      </p>
      {history.dates.length === 0 ? (
        <Empty>Bu guruh uchun davomat hali yuritilmagan.</Empty>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">{group?.name} guruhining oxirgi darslardagi davomati</caption>
            <thead className="border-b border-line bg-paper text-muted">
              <tr>
                <th scope="col" className="sticky left-0 bg-paper px-4 py-2.5 font-medium">Oʻquvchi</th>
                {history.dates.map((d) => (
                  <th key={d} scope="col" className="px-1 py-2 text-center font-medium">
                    <button
                      type="button"
                      onClick={() => d !== date && void guard(() => setDate(d))}
                      aria-pressed={d === date}
                      aria-label={`${formatDate(d)} davomatini ochish`}
                      className={cn(
                        'num min-h-9 rounded-md px-2 hover:bg-brand-50 hover:text-brand-700',
                        d === date && 'bg-brand-600 text-white hover:bg-brand-600 hover:text-white',
                      )}
                    >
                      {formatDate(d).slice(0, 5)}
                    </button>
                  </th>
                ))}
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Qatnashuv</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {students.map((sid) => {
                const vals = history.dates.map((d) => history.get(sid, d));
                const counted = vals.filter(Boolean).length;
                const came = vals.filter((v) => v === 'keldi').length;
                return (
                  <tr key={sid}>
                    <th scope="row" className="sticky left-0 bg-card px-4 py-2 font-medium whitespace-nowrap">{lookup.studentName(sid)}</th>
                    {vals.map((v, i) => (
                      <td key={history.dates[i]} className="px-1 py-1.5 text-center">
                        {v ? (
                          <span className={cn('inline-grid size-8 place-items-center rounded-md font-bold', CELL[v].cls)}>
                            <span aria-hidden>{CELL[v].sym}</span>
                            <span className="sr-only">{ATTENDANCE_LABEL[v]}</span>
                          </span>
                        ) : (
                          <>
                            <span aria-hidden className="text-muted">–</span>
                            <span className="sr-only">Belgilanmagan</span>
                          </>
                        )}
                      </td>
                    ))}
                    <td className="num px-4 py-2 text-right font-semibold">{counted ? `${Math.round((came / counted) * 100)}%` : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
