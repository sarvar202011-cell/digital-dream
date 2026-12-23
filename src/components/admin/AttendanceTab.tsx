import { TriangleAlert } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { AttendanceStatus, WeekDay } from '../../types';
import { daysLabel, formatDate, parseISO, today, todayDate } from '../../utils/date';
import { ATTENDANCE_LABEL, cn, errorMessage } from '../../utils/format';
import { DatePicker, Empty, ErrorBox, PageHeader, SimpleSelect, useConfirm } from '../common';
import { useAdminData } from './useAdminData';
import { AttendanceListSkeleton, AttendanceSkeleton } from '../skeletons';
import { t } from '@/i18n';

const OPTIONS: AttendanceStatus[] = ['keldi', 'kelmadi', 'sababli'];

/** Tarix jadvalidagi kataklar: belgi + holat ranglari. */
const CELL: Record<AttendanceStatus, { sym: string; cls: string }> = {
  keldi: { sym: '✓', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' },
  kelmadi: { sym: '✕', cls: 'bg-red-500/15 text-red-700 dark:text-red-400' },
  sababli: { sym: 'S', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-400' },
};

/** Tanlangan holat tugmasining rangi. */
const ON: Record<AttendanceStatus, string> = {
  keldi: 'data-[state=on]:bg-emerald-500/15 data-[state=on]:text-emerald-700 dark:data-[state=on]:text-emerald-400',
  kelmadi: 'data-[state=on]:bg-red-500/15 data-[state=on]:text-red-700 dark:data-[state=on]:text-red-400',
  sababli: 'data-[state=on]:bg-amber-500/15 data-[state=on]:text-amber-700 dark:data-[state=on]:text-amber-400',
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
  if (loading && !data) return <AttendanceSkeleton />;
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
        title: t('Davomat saqlanmagan'),
        description: t('Belgilangan davomat saqlanmagan. Oʻzgarishlarni tashlab, davom etasizmi?'),
        actionLabel: t('Ha, tashlash'),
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
      notify(t('{date} davomati saqlandi', { date: formatDate(date) }));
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
      <PageHeader title={t('Davomat')} subtitle={t('Guruh va sanani tanlang, har bir oʻquvchini belgilang va saqlang.')} />

      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,320px)_220px] sm:items-end">
        <div className="grid gap-1.5">
          <Label htmlFor="att-group">{t('Guruh')}</Label>
          <SimpleSelect
            id="att-group"
            value={groupId}
            onChange={(v) => void guard(() => setGroupId(v))}
            options={data.groups.map((g) => ({ value: g.id, label: `${g.name}, ${lookup.course(g.courseId)?.title ?? ''}` }))}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="att-date">{t('Sana')}</Label>
          <DatePicker id="att-date" value={date} max={today()} onChange={(v) => void guard(() => setDate(v))} />
        </div>
      </div>

      {group && (
        <p className="mb-5 text-sm text-muted-foreground">
          {t('Jadval: {days}, {time}. Ustoz: {teacher}.', { days: daysLabel(group.schedule.days), time: group.schedule.time, teacher: group.teacher })}
        </p>
      )}
      {group && !isLessonDay && (
        <Alert className="mb-5 max-w-3xl border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300">
          <TriangleAlert />
          <AlertTitle>{t('{date} bu guruhning dars kuni emas.', { date: formatDate(date) })}</AlertTitle>
        </Alert>
      )}

      {/* Belgilash varaqasi: ism va tugmalar orasidagi masofa qisqa boʻlishi uchun tor */}
      <Card className="max-w-3xl gap-0 py-0">
        <CardHeader className="border-b bg-muted/40 py-4">
          <CardTitle className="text-base"><h2 className="tabular-nums">{formatDate(date)}</h2></CardTitle>
          <CardDescription aria-live="polite">
            {t('Belgilangan:')} <span className="tabular-nums">{marked} / {students.length}</span>
            {dirty && <span className="ml-2 font-medium text-destructive">{t('Saqlanmagan')}</span>}
          </CardDescription>
          <CardAction className="flex flex-wrap justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!students.length || marked === students.length || records.loading}
              onClick={fillRest}
            >
              {marked ? t('Qolganlari keldi') : t('Hammasi keldi')}
            </Button>
            <Button size="sm" disabled={saving || !students.length || future || !dirty} onClick={save}>
              {saving && <Spinner aria-hidden />}
              {t('Davomatni saqlash')}
            </Button>
          </CardAction>
        </CardHeader>

        {records.loading && !records.data ? (
          <AttendanceListSkeleton />
        ) : students.length === 0 ? (
          <div className="p-5">
            <Empty compact title={t('Guruhda oʻquvchi yoʻq')} description={t('Oʻquvchilarni «Guruhlar» boʻlimida qoʻshing.')} />
          </div>
        ) : (
          <ul className={cn('divide-y', records.loading && 'opacity-60')} aria-busy={records.loading || undefined}>
            {students.map((sid, i) => {
              const name = lookup.studentName(sid);
              return (
                <li
                  key={sid}
                  className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:px-6"
                >
                  <span className="text-right text-sm text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="font-medium">{name}</span>
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    spacing={0}
                    size="sm"
                    aria-label={t('{name}: davomat', { name })}
                    className="col-start-2 w-full sm:col-start-auto sm:w-auto"
                    disabled={records.loading}
                    value={draft[sid] ?? ''}
                    onValueChange={(v) => v && setDraft((d) => ({ ...d, [sid]: v as AttendanceStatus }))}
                  >
                    {OPTIONS.map((o) => (
                      <ToggleGroupItem key={o} value={o} className={cn('flex-1 px-3 sm:flex-none', ON[o])}>
                        {t(ATTENDANCE_LABEL[o])}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Tarix */}
      <h2 className="mt-10 text-xl font-semibold tracking-tight">{t('Oldingi darslar')}</h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">
        {t('Sanani bosib, oʻsha kun davomatini oching.')}{' '}
        {OPTIONS.map((k) => `${t(CELL[k].sym)} ${t(ATTENDANCE_LABEL[k]).toLowerCase()}`).join(', ')}.
      </p>
      {history.dates.length === 0 ? (
        <Empty compact title={t('Davomat hali yuritilmagan')} description={t('Birinchi darsdan keyin shu yerda chiqadi.')} />
      ) : (
        <Card className="py-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">{t('{group} guruhining oxirgi darslardagi davomati', { group: group?.name ?? '' })}</caption>
              <thead className="border-b bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="sticky left-0 bg-muted px-4 py-2.5 font-medium">{t('Oʻquvchi')}</th>
                  {history.dates.map((d) => (
                    <th key={d} scope="col" className="px-1 py-2 text-center font-medium">
                      <Button
                        variant={d === date ? 'default' : 'ghost'}
                        size="sm"
                        onClick={() => d !== date && void guard(() => setDate(d))}
                        aria-pressed={d === date}
                        aria-label={t('{date} davomatini ochish', { date: formatDate(d) })}
                        className="tabular-nums"
                      >
                        {formatDate(d).slice(0, 5)}
                      </Button>
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">{t('Qatnashuv')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {students.map((sid) => {
                  const vals = history.dates.map((d) => history.get(sid, d));
                  const counted = vals.filter(Boolean).length;
                  const came = vals.filter((v) => v === 'keldi').length;
                  return (
                    <tr key={sid}>
                      <th scope="row" className="sticky left-0 bg-card px-4 py-2 font-medium whitespace-nowrap">
                        {lookup.studentName(sid)}
                      </th>
                      {vals.map((v, i) => (
                        <td key={history.dates[i]} className="px-1 py-1.5 text-center">
                          {v ? (
                            <span className={cn('inline-grid size-8 place-items-center rounded-md font-semibold', CELL[v].cls)}>
                              <span aria-hidden>{t(CELL[v].sym)}</span>
                              <span className="sr-only">{t(ATTENDANCE_LABEL[v])}</span>
                            </span>
                          ) : (
                            <>
                              <span aria-hidden className="text-muted-foreground">–</span>
                              <span className="sr-only">{t('Belgilanmagan')}</span>
                            </>
                          )}
                        </td>
                      ))}
                      <td className="px-4 py-2 text-right font-semibold tabular-nums">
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
