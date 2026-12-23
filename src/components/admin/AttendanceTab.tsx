import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { DateInput } from '@astryxdesign/core/DateInput';
import { Heading } from '@astryxdesign/core/Heading';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { AttendanceStatus, WeekDay } from '../../types';
import { daysLabel, formatDate, parseISO, today, todayDate } from '../../utils/date';
import { ATTENDANCE_LABEL, cn, errorMessage } from '../../utils/format';
import { Empty, ErrorBox, isoDate, Loading, PageHeader, useConfirm } from '../ui';
import { useAdminData } from './useAdminData';

const OPTIONS: AttendanceStatus[] = ['keldi', 'kelmadi', 'sababli'];

/** Tarix jadvalidagi kataklar: belgi + Astryx holat ranglari. */
const CELL: Record<AttendanceStatus, { sym: string; cls: string }> = {
  keldi: { sym: '✓', cls: 'bg-success-muted text-on-success-muted' },
  kelmadi: { sym: '✕', cls: 'bg-error-muted text-on-error-muted' },
  sababli: { sym: 'S', cls: 'bg-warning-muted text-on-warning-muted' },
};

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
    if (dirty) {
      const ok = await confirm.ask({
        title: 'Davomat saqlanmagan',
        description: 'Belgilangan davomat saqlanmagan. Oʻzgarishlarni tashlab, davom etasizmi?',
        actionLabel: 'Ha, tashlash',
      });
      if (!ok) return;
    }
    apply();
  };

  const fillRest = () => setDraft((d) => ({ ...Object.fromEntries(students.map((s) => [s, 'keldi' as AttendanceStatus])), ...d }));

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

      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,320px)_220px] sm:items-end">
        <Selector
          label="Guruh"
          value={groupId || undefined}
          onChange={(v) => void guard(() => setGroupId(v))}
          options={data.groups.map((g) => ({ value: g.id, label: `${g.name}, ${lookup.course(g.courseId)?.title ?? ''}` }))}
        />
        <DateInput
          label="Sana"
          value={isoDate(date)}
          max={isoDate(today())}
          weekStartsOn="mon"
            format={formatDate}
          onChange={(v) => {
            if (v) void guard(() => setDate(v));
          }}
        />
      </div>

      {group && (
        <p className="mb-5 text-sm text-secondary">
          Jadval: {daysLabel(group.schedule.days)}, {group.schedule.time}. Ustoz: {group.teacher}.
        </p>
      )}
      {group && !isLessonDay && (
        <div className="mb-5 max-w-[780px]">
          <Banner status="warning" title={`${formatDate(date)} bu guruhning dars kuni emas.`} />
        </div>
      )}

      {/* Belgilash varaqasi: ism va tugmalar orasidagi masofa qisqa boʻlishi uchun tor */}
      <div className="max-w-[780px]">
        <Card padding={0}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted px-4 py-3.5 sm:px-5">
            <div>
              <Heading level={2}>{formatDate(date)}</Heading>
              <p className="text-sm text-secondary" aria-live="polite">
                Belgilangan: <span className="tabular-nums">{marked} / {students.length}</span>
                {dirty && <span className="ml-2 font-medium text-error">Saqlanmagan</span>}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                label={marked ? 'Qolganlari keldi' : 'Hammasi keldi'}
                isDisabled={!students.length || marked === students.length || records.loading}
                onClick={fillRest}
              />
              <Button
                size="sm"
                variant="primary"
                label="Davomatni saqlash"
                isLoading={saving}
                isDisabled={!students.length || future || !dirty}
                onClick={save}
              />
            </div>
          </div>

          {records.loading && !records.data ? (
            <div className="px-5">
              <Loading />
            </div>
          ) : students.length === 0 ? (
            <div className="p-5">
              <Empty compact title="Guruhda oʻquvchi yoʻq" description="Oʻquvchilarni «Guruhlar» boʻlimida qoʻshing." />
            </div>
          ) : (
            <ul className={cn('divide-y divide-border', records.loading && 'opacity-60')} aria-busy={records.loading || undefined}>
              {students.map((sid, i) => {
                const name = lookup.studentName(sid);
                return (
                  <li
                    key={sid}
                    className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:px-5"
                  >
                    <span className="text-right text-sm text-secondary tabular-nums">{i + 1}</span>
                    <span className="font-medium text-primary">{name}</span>
                    <div className="col-start-2 sm:col-start-auto">
                      <SegmentedControl
                        label={`${name}: davomat`}
                        layout="fill"
                        value={draft[sid] ?? ''}
                        isDisabled={records.loading}
                        onChange={(v) => setDraft((d) => ({ ...d, [sid]: v as AttendanceStatus }))}
                      >
                        {OPTIONS.map((o) => (
                          <SegmentedControlItem key={o} value={o} label={ATTENDANCE_LABEL[o]} />
                        ))}
                      </SegmentedControl>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Tarix */}
      <div className="mt-10">
        <Heading level={2}>Oldingi darslar</Heading>
      </div>
      <p className="mt-1 mb-4 text-sm text-secondary">
        Sanani bosib, oʻsha kun davomatini oching.{' '}
        {OPTIONS.map((k) => `${CELL[k].sym} ${ATTENDANCE_LABEL[k].toLowerCase()}`).join(', ')}.
      </p>
      {history.dates.length === 0 ? (
        <Empty compact title="Davomat hali yuritilmagan" description="Birinchi darsdan keyin shu yerda chiqadi." />
      ) : (
        <Card padding={0}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">{group?.name} guruhining oxirgi darslardagi davomati</caption>
              <thead className="border-b border-border bg-muted text-secondary">
                <tr>
                  <th scope="col" className="sticky left-0 bg-muted px-4 py-2.5 font-medium">Oʻquvchi</th>
                  {history.dates.map((d) => (
                    <th key={d} scope="col" className="px-1 py-2 text-center font-medium">
                      <button
                        type="button"
                        onClick={() => d !== date && void guard(() => setDate(d))}
                        aria-pressed={d === date}
                        aria-label={`${formatDate(d)} davomatini ochish`}
                        className={cn(
                          'min-h-9 rounded-md px-2 tabular-nums',
                          d === date ? 'bg-accent-bg text-on-accent' : 'text-primary hover:bg-card',
                        )}
                      >
                        {formatDate(d).slice(0, 5)}
                      </button>
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Qatnashuv</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {students.map((sid) => {
                  const vals = history.dates.map((d) => history.get(sid, d));
                  const counted = vals.filter(Boolean).length;
                  const came = vals.filter((v) => v === 'keldi').length;
                  return (
                    <tr key={sid}>
                      <th scope="row" className="sticky left-0 bg-card px-4 py-2 font-medium whitespace-nowrap text-primary">
                        {lookup.studentName(sid)}
                      </th>
                      {vals.map((v, i) => (
                        <td key={history.dates[i]} className="px-1 py-1.5 text-center">
                          {v ? (
                            <span className={cn('inline-grid size-8 place-items-center rounded-sm font-bold', CELL[v].cls)}>
                              <span aria-hidden>{CELL[v].sym}</span>
                              <span className="sr-only">{ATTENDANCE_LABEL[v]}</span>
                            </span>
                          ) : (
                            <>
                              <span aria-hidden className="text-secondary">–</span>
                              <span className="sr-only">Belgilanmagan</span>
                            </>
                          )}
                        </td>
                      ))}
                      <td className="px-4 py-2 text-right font-semibold text-primary tabular-nums">
                        {counted ? `${Math.round((came / counted) * 100)}%` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
