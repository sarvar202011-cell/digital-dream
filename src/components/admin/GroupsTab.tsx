import { useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { Course, Group, GroupPayload, WeekDay } from '../../types';
import { daysLabel, WEEKDAYS } from '../../utils/date';
import { cn, errorMessage } from '../../utils/format';
import { Button, Card, Empty, ErrorBox, Field, inputCls, Loading, Modal, PageHeader, useConfirm } from '../ui';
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
  const [busy, setBusy] = useState(false);

  const toggleDay = (d: WeekDay) =>
    setForm((f) => ({
      ...f,
      schedule: { ...f.schedule, days: f.schedule.days.includes(d) ? f.schedule.days.filter((x) => x !== d) : [...f.schedule.days, d] },
    }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (initial) await api.groups.update(initial.id, form);
      else await api.groups.create(form);
      notify(initial ? 'Guruh yangilandi' : 'Yangi guruh yaratildi');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Guruh nomi">
        <input id="group-name" className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Masalan: FE-102" required />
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
      <Field label="Oʻqituvchi">
        <input id="group-teacher" className={inputCls} value={form.teacher} onChange={(e) => setForm({ ...form, teacher: e.target.value })} required />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-700">Dars kunlari</legend>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d) => {
            const on = form.schedule.days.includes(d.value);
            return (
              <button
                key={d.value}
                type="button"
                aria-pressed={on}
                onClick={() => toggleDay(d.value)}
                className={cn('min-h-11 min-w-12 rounded-xl px-3 font-semibold ring-1 ring-inset', on ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-700 ring-slate-300')}
                title={d.long}
              >
                {d.short}
              </button>
            );
          })}
        </div>
      </fieldset>
      <Field label="Dars vaqti">
        <input id="group-time" type="time" className={inputCls} value={form.schedule.time} onChange={(e) => setForm({ ...form, schedule: { ...form.schedule, time: e.target.value } })} required />
      </Field>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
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

  return (
    <div>
      {confirm.element}
      <PageHeader
        title="Guruhlar"
        subtitle={`${data.groups.length} ta guruh, ${data.groups.reduce((s, g) => s + g.studentIds.length, 0)} ta oʻrin band`}
        actions={<Button onClick={() => setEditing('new')}>+ Yangi guruh</Button>}
      />
      <input id="groups-search" type="search" className={cn(inputCls, 'mb-5 max-w-sm')} placeholder="Guruh, kurs yoki oʻqituvchi…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Guruhlarni qidirish" />

      {groups.length === 0 ? (
        <Empty>Guruh topilmadi.</Empty>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {groups.map((g) => {
            const course = lookup.course(g.courseId);
            const candidates = data.students.filter((s) => !g.studentIds.includes(s.id));
            return (
              <Card key={g.id} className="flex flex-col overflow-hidden">
                <div className="flex items-start justify-between gap-3 p-5 text-white" style={{ background: course?.color ?? '#1d2bd8' }}>
                  <div>
                    <h2 className="font-display text-2xl font-bold">{g.name}</h2>
                    <p className="text-sm opacity-90">{course?.title}</p>
                  </div>
                  <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-semibold whitespace-nowrap">{g.studentIds.length} oʻquvchi</span>
                </div>
                <dl className="grid grid-cols-3 gap-3 border-b border-slate-100 p-5 text-sm">
                  <div><dt className="text-slate-500">Oʻqituvchi</dt><dd className="font-medium">{g.teacher}</dd></div>
                  <div><dt className="text-slate-500">Kunlari</dt><dd className="font-medium">{daysLabel(g.schedule.days)}</dd></div>
                  <div><dt className="text-slate-500">Vaqti</dt><dd className="font-medium">{g.schedule.time}</dd></div>
                </dl>

                <ul className="max-h-64 flex-1 divide-y divide-slate-100 overflow-y-auto px-5">
                  {g.studentIds.length === 0 && <li className="py-4 text-sm text-slate-500">Guruhda hali oʻquvchi yoʻq.</li>}
                  {g.studentIds.map((sid) => (
                    <li key={sid} className="flex items-center justify-between gap-2 py-2">
                      <span className="text-[15px]">{lookup.studentName(sid)}</span>
                      <button
                        type="button"
                        className="grid size-9 place-items-center rounded-lg text-xl text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`${lookup.studentName(sid)} ni guruhdan chiqarish`}
                        title="Guruhdan chiqarish"
                        onClick={async () => {
                          if (await confirm.ask(`${lookup.studentName(sid)} ${g.name} guruhidan chiqarilsinmi?`)) {
                            run(() => api.groups.removeStudent(g.id, sid), 'Oʻquvchi guruhdan chiqarildi');
                          }
                        }}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="flex gap-2 border-t border-slate-100 p-5">
                  <select
                    id={`add-${g.id}`}
                    className={inputCls}
                    value={toAdd[g.id] ?? ''}
                    onChange={(e) => setToAdd({ ...toAdd, [g.id]: e.target.value })}
                    aria-label={`${g.name} guruhiga oʻquvchi tanlash`}
                  >
                    <option value="">Oʻquvchi qoʻshish…</option>
                    {candidates.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
                  </select>
                  <Button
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
                <div className="flex justify-end gap-2 px-5 pb-5">
                  <Button variant="ghost" size="sm" onClick={() => setEditing(g)}>Tahrirlash</Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={async () => {
                      if (await confirm.ask(`${g.name} guruhi va uning davomat yozuvlari oʻchirilsinmi?`)) {
                        run(() => api.groups.remove(g.id), 'Guruh oʻchirildi');
                      }
                    }}
                  >
                    Oʻchirish
                  </Button>
                </div>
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
