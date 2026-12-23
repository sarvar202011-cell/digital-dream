import { useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { Course, Group, GroupPayload, WeekDay } from '../../types';
import { daysLabel, WEEKDAYS } from '../../utils/date';
import { cn, errorMessage } from '../../utils/format';
import { Button, Card, Empty, ErrorBox, Field, Icon, ICON, IconButton, inputCls, Loading, Modal, PageHeader, useConfirm } from '../ui';
import { useAdminData } from './useAdminData';

/* ---------- Guruh yaratish / tahrirlash formasi ---------- */
function GroupForm({ courses, initial, onSaved, onCancel }: {
  courses: Course[]; initial: Group | null; onSaved: () => void; onCancel: () => void;
}) {
  const notify = useToast();
  const [form, setForm] = useState<GroupPayload>(
    initial
      ? { name: initial.name, courseId: initial.courseId, teacher: initial.teacher, schedule: { ...initial.schedule } }
      : { name: '', courseId: courses[0]?.id ?? '', teacher: courses[0]?.teacher ?? '', schedule: { days: [1, 3, 5], time: '14:00' } },
  );
  const [error, setError] = useState<string | null>(null);
  const [daysError, setDaysError] = useState(false);
  const [busy, setBusy] = useState(false);

  const toggleDay = (d: WeekDay) => {
    setDaysError(false);
    setForm((f) => ({
      ...f,
      schedule: {
        ...f.schedule,
        days: (f.schedule.days.includes(d) ? f.schedule.days.filter((x) => x !== d) : [...f.schedule.days, d]).sort((a, b) => (a || 7) - (b || 7)),
      },
    }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.schedule.days.length === 0) {
      setDaysError(true);
      document.getElementById('group-days')?.querySelector('button')?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (initial) await api.groups.update(initial.id, form);
      else await api.groups.create(form);
      notify(initial ? 'Oʻzgarishlar saqlandi' : 'Guruh yaratildi');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Guruh nomi">
          <input id="group-name" className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Masalan: FE-102" autoComplete="off" required />
        </Field>
        <Field label="Kurs">
          <select
            id="group-course"
            className={inputCls}
            value={form.courseId}
            onChange={(e) => {
              const c = courses.find((x) => x.id === e.target.value);
              setForm({ ...form, courseId: e.target.value, teacher: c?.teacher ?? form.teacher });
            }}
          >
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Ustoz">
        <input id="group-teacher" className={inputCls} value={form.teacher} onChange={(e) => setForm({ ...form, teacher: e.target.value })} required />
      </Field>
      <fieldset aria-describedby={daysError ? 'group-days-error' : undefined}>
        <legend className="mb-1.5 text-sm font-medium text-ink">Dars kunlari</legend>
        <div id="group-days" className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d) => {
            const on = form.schedule.days.includes(d.value);
            return (
              <button
                key={d.value}
                type="button"
                aria-pressed={on}
                aria-label={d.long}
                onClick={() => toggleDay(d.value)}
                className={cn(
                  'min-h-11 min-w-12 rounded-[10px] border px-3 font-semibold transition-colors',
                  on ? 'border-brand-600 bg-brand-600 text-white' : 'border-field bg-card text-ink hover:border-brand-500',
                )}
              >
                {d.short}
              </button>
            );
          })}
        </div>
        {daysError && <p id="group-days-error" className="mt-1.5 text-sm font-medium text-margin">Kamida bitta dars kunini tanlang.</p>}
      </fieldset>
      <Field label="Dars vaqti">
        <input id="group-time" type="time" className={cn(inputCls, 'sm:max-w-40')} value={form.schedule.time} onChange={(e) => setForm({ ...form, schedule: { ...form.schedule, time: e.target.value } })} required />
      </Field>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="secondary" onClick={onCancel}>Bekor qilish</Button>
        <Button type="submit" loading={busy}>{initial ? 'Saqlash' : 'Guruh yaratish'}</Button>
      </div>
    </form>
  );
}

/** Guruhlarni boshqarish: yaratish, tahrirlash, oʻquvchi qoʻshish/chiqarish, oʻchirish. */
export function GroupsTab() {
  const { data, loading, error, reload, lookup } = useAdminData();
  const notify = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Group | 'new' | null>(null);
  const [toAdd, setToAdd] = useState<Record<string, string>>({});
  const [q, setQ] = useState('');

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading && !data) return <Loading />;
  if (!data) return null;

  const run = async (action: () => Promise<unknown>, okMessage: string) => {
    try {
      await action();
      notify(okMessage);
      reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  const groups = data.groups.filter((g) => (g.name + (lookup.course(g.courseId)?.title ?? '') + g.teacher).toLowerCase().includes(q.trim().toLowerCase()));
  const seats = data.groups.reduce((s, g) => s + g.studentIds.length, 0);

  return (
    <div>
      {confirm.element}
      <PageHeader
        title="Guruhlar"
        subtitle={`${data.groups.length} ta guruhda ${seats} oʻrin band.`}
        actions={
          <Button onClick={() => setEditing('new')}>
            <Icon path={ICON.plus} className="size-[18px]" />
            Guruh yaratish
          </Button>
        }
      />
      <Field label="Qidirish" className="mb-5 max-w-sm">
        <input id="groups-search" type="search" className={inputCls} placeholder="Guruh, kurs yoki ustoz" value={q} onChange={(e) => setQ(e.target.value)} />
      </Field>

      {groups.length === 0 ? (
        <Empty
          action={q ? <Button variant="secondary" onClick={() => setQ('')}>Qidiruvni tozalash</Button> : <Button onClick={() => setEditing('new')}>Guruh yaratish</Button>}
        >
          {q ? `«${q.trim()}» boʻyicha guruh yoʻq.` : 'Hali guruh yaratilmagan.'}
        </Empty>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {groups.map((g) => {
            const course = lookup.course(g.courseId);
            const candidates = data.students.filter((s) => !g.studentIds.includes(s.id));
            const addId = `add-${g.id}`;
            return (
              <Card key={g.id} className="flex flex-col overflow-hidden">
                <section aria-labelledby={`group-${g.id}`} className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3 border-b border-line p-5" style={{ boxShadow: `inset 4px 0 0 ${course?.color ?? 'var(--color-brand-600)'}` }}>
                    <div className="min-w-0">
                      <h2 id={`group-${g.id}`} className="font-display text-2xl font-semibold">{g.name}</h2>
                      <p className="text-sm text-muted">{course?.title}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <IconButton label={`Tahrirlash: ${g.name}`} onClick={() => setEditing(g)}>
                        <Icon path={ICON.edit} className="size-[18px]" />
                      </IconButton>
                      <IconButton
                        tone="danger"
                        label={`Oʻchirish: ${g.name}`}
                        onClick={async () => {
                          if (await confirm.ask(`${g.name} guruhi va uning davomat yozuvlari oʻchirilsinmi?`)) {
                            run(() => api.groups.remove(g.id), 'Guruh oʻchirildi');
                          }
                        }}
                      >
                        <Icon path={ICON.trash} className="size-[18px]" />
                      </IconButton>
                    </div>
                  </div>

                  <dl className="grid grid-cols-[1fr_auto_auto] gap-x-5 border-b border-line bg-paper px-5 py-3 text-sm">
                    <div><dt className="text-muted">Ustoz</dt><dd className="font-medium">{g.teacher}</dd></div>
                    <div><dt className="text-muted">Kunlari</dt><dd className="font-medium">{daysLabel(g.schedule.days)}</dd></div>
                    <div><dt className="text-muted">Vaqti</dt><dd className="num font-medium">{g.schedule.time}</dd></div>
                  </dl>

                  <div className="flex items-baseline justify-between px-5 pt-4">
                    <h3 className="text-sm font-semibold">Oʻquvchilar</h3>
                    <span className="num text-sm text-muted">{g.studentIds.length} nafar</span>
                  </div>
                  {g.studentIds.length === 0 ? (
                    <p className="flex-1 px-5 py-3 text-sm text-muted">Guruhda hali oʻquvchi yoʻq. Quyidan qoʻshing.</p>
                  ) : (
                    <ol className="max-h-64 flex-1 divide-y divide-line overflow-y-auto px-5 py-1">
                      {g.studentIds.map((sid, i) => (
                        <li key={sid} className="flex items-center gap-3 py-0.5">
                          <span className="num w-5 text-right text-sm text-muted">{i + 1}</span>
                          <span className="flex-1 text-[15px]">{lookup.studentName(sid)}</span>
                          <IconButton
                            tone="danger"
                            label={`Guruhdan chiqarish: ${lookup.studentName(sid)}`}
                            onClick={async () => {
                              if (await confirm.ask(`${lookup.studentName(sid)} ${g.name} guruhidan chiqarilsinmi?`, 'Ha, chiqarish')) {
                                run(() => api.groups.removeStudent(g.id, sid), 'Oʻquvchi guruhdan chiqarildi');
                              }
                            }}
                          >
                            <Icon path={ICON.close} className="size-4" />
                          </IconButton>
                        </li>
                      ))}
                    </ol>
                  )}

                  <div className="mt-auto border-t border-line p-5">
                    <label htmlFor={addId} className="mb-1.5 block text-sm font-medium">Guruhga oʻquvchi qoʻshish</label>
                    <div className="flex gap-2">
                      <select id={addId} className={inputCls} value={toAdd[g.id] ?? ''} onChange={(e) => setToAdd({ ...toAdd, [g.id]: e.target.value })}>
                        <option value="">{candidates.length ? 'Oʻquvchini tanlang' : 'Barcha oʻquvchilar shu guruhda'}</option>
                        {candidates.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
                      </select>
                      <Button
                        variant="secondary"
                        disabled={!toAdd[g.id]}
                        onClick={() => {
                          const sid = toAdd[g.id];
                          setToAdd({ ...toAdd, [g.id]: '' });
                          run(() => api.groups.addStudent(g.id, sid), 'Oʻquvchi guruhga qoʻshildi');
                        }}
                      >
                        Qoʻshish
                      </Button>
                    </div>
                  </div>
                </section>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={editing !== null} title={editing === 'new' ? 'Yangi guruh' : 'Guruhni tahrirlash'} onClose={() => setEditing(null)}>
        {editing !== null && (
          <GroupForm
            courses={data.courses}
            initial={editing === 'new' ? null : editing}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
