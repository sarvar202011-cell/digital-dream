import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { AttendanceStatus, WeekDay } from '../../types';
import { daysLabel, formatDate, parseISO, today, todayDate } from '../../utils/date';
import { ATTENDANCE_LABEL, cn, errorMessage } from '../../utils/format';
import { Button, Card, Empty, ErrorBox, Field, inputCls, Loading, PageHeader, Segmented } from '../ui';
import { useAdminData } from './useAdminData';

const OPTIONS: Array<{ value: AttendanceStatus; label: string; activeCls: string }> = [
  { value: 'keldi', label: 'Keldi', activeCls: 'bg-emerald-600 text-white shadow-sm' },
  { value: 'kelmadi', label: 'Kelmadi', activeCls: 'bg-red-600 text-white shadow-sm' },
  { value: 'sababli', label: 'Sababli', activeCls: 'bg-amber-400 text-night shadow-sm' },
];

const CELL: Record<AttendanceStatus, { sym: string; cls: string }> = {
  keldi: { sym: '✓', cls: 'bg-emerald-100 text-emerald-800' },
  kelmadi: { sym: '✕', cls: 'bg-red-100 text-red-700' },
  sababli: { sym: 'S', cls: 'bg-amber-100 text-amber-800' },
};

/** Davomat: guruh va sana boʻyicha belgilash, saqlash va oldingi darslar tarixi. */
export function AttendanceTab() {
  const { data, loading, error, reload, lookup } = useAdminData();
  const notify = useToast();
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

  // Tanlangan sana uchun mavjud yozuvlarni formaga yuklaymiz
  useEffect(() => {
    const next: Record<string, AttendanceStatus> = {};
    for (const r of records.data ?? []) if (r.date === date) next[r.studentId] = r.status;
    setDraft(next);
  }, [records.data, date]);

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
  const isLessonDay = group ? group.schedule.days.includes(parseISO(date).getDay() as WeekDay) : true;
  const future = date > today();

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
      <PageHeader title="Davomat" subtitle="Guruh va sanani tanlang, har bir oʻquvchini belgilang va saqlang." />

      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,280px)_200px]">
        <Field label="Guruh">
          <select id="att-group" className={inputCls} value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            {data.groups.map((g) => <option key={g.id} value={g.id}>{g.name} — {lookup.course(g.courseId)?.title}</option>)}
          </select>
        </Field>
        <Field label="Sana">
          <input id="att-date" type="date" className={inputCls} value={date} max={today()} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </Field>
      </div>

      {group && (
        <p className={cn('mb-4 text-sm', isLessonDay ? 'text-slate-600' : 'text-amber-800')}>
          Jadval: {daysLabel(group.schedule.days)}, {group.schedule.time} · {group.teacher}
          {!isLessonDay && ' — tanlangan kun bu guruhning dars kuni emas.'}
        </p>
      )}

      {/* Belgilash roʻyxati */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <p className="font-semibold">{formatDate(date)} · belgilangan {marked}/{students.length}</p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={!students.length}
              onClick={() => setDraft(Object.fromEntries(students.map((s) => [s, 'keldi' as AttendanceStatus])))}
            >
              Hammasi keldi
            </Button>
            <Button size="sm" onClick={save} loading={saving} disabled={!students.length || future}>Saqlash</Button>
          </div>
        </div>
        {records.loading && !records.data ? (
          <div className="px-5"><Loading /></div>
        ) : students.length === 0 ? (
          <div className="p-5"><Empty>Bu guruhda oʻquvchi yoʻq.</Empty></div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {students.map((sid, i) => (
              <li key={sid} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <span className="flex items-center gap-3">
                  <span className="w-6 text-right text-sm text-slate-400">{i + 1}</span>
                  <span className="font-medium">{lookup.studentName(sid)}</span>
                </span>
                <Segmented<AttendanceStatus>
                  label={`${lookup.studentName(sid)} davomati`}
                  value={draft[sid] ?? null}
                  options={OPTIONS}
                  onChange={(v) => setDraft((d) => ({ ...d, [sid]: v }))}
                />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Tarix */}
      <h2 className="mt-10 mb-1 text-xl font-semibold">Oldingi darslar</h2>
      <p className="mb-4 text-sm text-slate-500">
        Sanani bosib, oʻsha kun davomatini tahrirlang. {Object.entries(CELL).map(([k, v]) => `${v.sym} — ${ATTENDANCE_LABEL[k as AttendanceStatus]}`).join(', ')}.
      </p>
      {history.dates.length === 0 ? (
        <Empty>Bu guruh uchun davomat hali yuritilmagan.</Empty>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="sticky left-0 bg-slate-50 px-4 py-3 font-medium">Oʻquvchi</th>
                {history.dates.map((d) => (
                  <th key={d} className="px-2 py-3 text-center font-medium">
                    <button
                      type="button"
                      onClick={() => setDate(d)}
                      className={cn('rounded-lg px-2 py-1 hover:bg-brand-50 hover:text-brand-700', d === date && 'bg-brand-600 text-white hover:bg-brand-600 hover:text-white')}
                    >
                      {formatDate(d).slice(0, 5)}
                    </button>
                  </th>
                ))}
                <th className="px-4 py-3 text-right font-medium">Qatnashuv</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((sid) => {
                const vals = history.dates.map((d) => history.get(sid, d));
                const counted = vals.filter(Boolean).length;
                const came = vals.filter((v) => v === 'keldi').length;
                return (
                  <tr key={sid}>
                    <td className="sticky left-0 bg-card px-4 py-2 font-medium whitespace-nowrap">{lookup.studentName(sid)}</td>
                    {vals.map((v, i) => (
                      <td key={history.dates[i]} className="px-2 py-2 text-center">
                        {v ? (
                          <span className={cn('inline-grid size-8 place-items-center rounded-lg font-bold', CELL[v].cls)} title={ATTENDANCE_LABEL[v]}>{CELL[v].sym}</span>
                        ) : (
                          <span className="text-slate-300">·</span>
                        )}
                      </td>
                    ))}
                    <td className="px-4 py-2 text-right font-semibold">{counted ? `${Math.round((came / counted) * 100)}%` : '—'}</td>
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
