import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Selector } from '@astryxdesign/core/Selector';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TimeInput } from '@astryxdesign/core/TimeInput';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { Course, Group, GroupPayload, WeekDay } from '../../types';
import { daysLabel, WEEKDAYS } from '../../utils/date';
import { errorMessage } from '../../utils/format';
import { Empty, ErrorBox, FormDialog, hueOf, hueStyle, Loading, PageHeader, useConfirm } from '../ui';
import { useAdminData } from './useAdminData';

type TimeValue = Parameters<NonNullable<React.ComponentProps<typeof TimeInput>['onChange']>>[0];

const FORM_ID = 'group-form';
const err = (message?: string | null) => (message ? { type: 'error' as const, message } : undefined);

/* ---------- Guruh yaratish / tahrirlash oynasi ---------- */
function GroupDialog({ open, courses, initial, onSaved, onClose }: {
  open: boolean;
  courses: Course[];
  initial: Group | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const notify = useToast();
  const [form, setForm] = useState<GroupPayload>(() =>
    initial
      ? { name: initial.name, courseId: initial.courseId, teacher: initial.teacher, schedule: { ...initial.schedule } }
      : { name: '', courseId: courses[0]?.id ?? '', teacher: courses[0]?.teacher ?? '', schedule: { days: [1, 3, 5], time: '14:00' } },
  );
  const [errors, setErrors] = useState<{ name?: string; teacher?: string; days?: string; time?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const toggleDay = (d: WeekDay) => {
    setErrors((e) => ({ ...e, days: undefined }));
    setForm((f) => ({
      ...f,
      schedule: {
        ...f.schedule,
        days: (f.schedule.days.includes(d) ? f.schedule.days.filter((x) => x !== d) : [...f.schedule.days, d]).sort(
          (a, b) => (a || 7) - (b || 7),
        ),
      },
    }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = 'Guruh nomini yozing.';
    if (!form.teacher.trim()) next.teacher = 'Ustoz ismini yozing.';
    if (form.schedule.days.length === 0) next.days = 'Kamida bitta dars kunini tanlang.';
    if (!form.schedule.time) next.time = 'Dars vaqtini kiriting.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError(null);
    try {
      if (initial) await api.groups.update(initial.id, form);
      else await api.groups.create(form);
      notify(initial ? 'Oʻzgarishlar saqlandi' : 'Guruh yaratildi');
      onSaved();
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormDialog
      open={open}
      title={initial ? 'Guruhni tahrirlash' : 'Yangi guruh'}
      onClose={onClose}
      footer={
        <HStack gap={2} hAlign="end">
          <Button label="Bekor qilish" onClick={onClose} />
          <Button type="submit" form={FORM_ID} variant="primary" label={initial ? 'Saqlash' : 'Guruh yaratish'} isLoading={busy} />
        </HStack>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Guruh nomi"
            isRequired
            value={form.name}
            onChange={(v) => {
              setForm({ ...form, name: v });
              setErrors((x) => ({ ...x, name: undefined }));
            }}
            placeholder="Masalan: FE-102"
            autoComplete="off"
            status={err(errors.name)}
          />
          <Selector
            label="Kurs"
            value={form.courseId}
            onChange={(v) => {
              const c = courses.find((x) => x.id === v);
              setForm({ ...form, courseId: v, teacher: c?.teacher ?? form.teacher });
            }}
            options={courses.map((c) => ({ value: c.id, label: c.title }))}
          />
        </div>
        <TextInput
          label="Ustoz"
          isRequired
          value={form.teacher}
          onChange={(v) => {
            setForm({ ...form, teacher: v });
            setErrors((x) => ({ ...x, teacher: undefined }));
          }}
          status={err(errors.teacher)}
        />
        <fieldset aria-describedby={errors.days ? 'group-days-error' : undefined}>
          <legend className="mb-1.5 text-sm font-medium text-primary">Dars kunlari</legend>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((d) => (
              <ToggleButton
                key={d.value}
                label={d.short}
                aria-label={d.long}
                isPressed={form.schedule.days.includes(d.value)}
                onPressedChange={() => toggleDay(d.value)}
              />
            ))}
          </div>
          {errors.days && (
            <p id="group-days-error" className="mt-1.5 text-sm font-medium text-error">{errors.days}</p>
          )}
        </fieldset>
        <div className="sm:max-w-48">
          <TimeInput
            label="Dars vaqti"
            isRequired
            hourFormat="24h"
            value={form.schedule.time as TimeValue}
            onChange={(v) => {
              setForm({ ...form, schedule: { ...form.schedule, time: v ?? '' } });
              setErrors((x) => ({ ...x, time: undefined }));
            }}
            status={err(errors.time)}
          />
        </div>
        {serverError && (
          <div role="alert">
            <Banner status="error" title={serverError} />
          </div>
        )}
      </form>
    </FormDialog>
  );
}

/** Guruhlarni boshqarish: yaratish, tahrirlash, oʻquvchi qoʻshish/chiqarish, oʻchirish. */
export function GroupsTab() {
  const { data, loading, error, reload, lookup } = useAdminData();
  const notify = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Group | 'new' | null>(null);
  const [dialogKey, setDialogKey] = useState(0);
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

  const openDialog = (g: Group | 'new') => {
    setDialogKey((k) => k + 1);
    setEditing(g);
  };

  const groups = data.groups.filter((g) =>
    (g.name + (lookup.course(g.courseId)?.title ?? '') + g.teacher).toLowerCase().includes(q.trim().toLowerCase()),
  );
  const seats = data.groups.reduce((s, g) => s + g.studentIds.length, 0);

  return (
    <div>
      {confirm.element}
      <PageHeader
        title="Guruhlar"
        subtitle={`${data.groups.length} ta guruhda ${seats} oʻrin band.`}
        actions={<Button label="Guruh yaratish" variant="primary" icon={<Icon icon={Plus} />} onClick={() => openDialog('new')} />}
      />
      <div className="mb-5 max-w-sm">
        <TextInput
          type="search"
          label="Qidirish"
          placeholder="Guruh, kurs yoki ustoz"
          startIcon={Search}
          hasClear
          value={q}
          onChange={(v) => setQ(v)}
        />
      </div>

      {groups.length === 0 ? (
        <Empty
          title={q ? `«${q.trim()}» boʻyicha guruh yoʻq` : 'Hali guruh yaratilmagan'}
          action={
            q ? (
              <Button label="Qidiruvni tozalash" onClick={() => setQ('')} />
            ) : (
              <Button label="Guruh yaratish" variant="primary" onClick={() => openDialog('new')} />
            )
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {groups.map((g) => {
            const course = lookup.course(g.courseId);
            const candidates = data.students.filter((s) => !g.studentIds.includes(s.id));
            return (
              <Card key={g.id} padding={0}>
                <section aria-labelledby={`group-${g.id}`} className="flex h-full flex-col">
                  <div className="flex items-start justify-between gap-3 border-b border-border p-5">
                    <div className="flex min-w-0 gap-3">
                      <span className="slot w-0 shrink-0 self-stretch rounded-full" style={hueStyle(hueOf(course?.color))} aria-hidden />
                      <div className="min-w-0">
                        <Heading level={2} id={`group-${g.id}`}>{g.name}</Heading>
                        <p className="text-sm text-secondary">{course?.title}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <IconButton variant="ghost" size="sm" label={`Tahrirlash: ${g.name}`} icon={<Icon icon={Pencil} />} onClick={() => openDialog(g)} />
                      <IconButton
                        variant="ghost"
                        size="sm"
                        label={`Oʻchirish: ${g.name}`}
                        icon={<Icon icon={Trash2} />}
                        onClick={async () => {
                          const ok = await confirm.ask({
                            title: `${g.name} guruhini oʻchirasizmi?`,
                            description: 'Guruh va uning davomat yozuvlari butunlay oʻchiriladi.',
                          });
                          if (ok) run(() => api.groups.remove(g.id), 'Guruh oʻchirildi');
                        }}
                      />
                    </div>
                  </div>

                  <dl className="grid grid-cols-[1fr_auto_auto] gap-x-5 border-b border-border bg-muted px-5 py-3 text-sm">
                    <div><dt className="text-secondary">Ustoz</dt><dd className="font-medium text-primary">{g.teacher}</dd></div>
                    <div><dt className="text-secondary">Kunlari</dt><dd className="font-medium text-primary">{daysLabel(g.schedule.days)}</dd></div>
                    <div><dt className="text-secondary">Vaqti</dt><dd className="font-medium text-primary tabular-nums">{g.schedule.time}</dd></div>
                  </dl>

                  <div className="flex items-baseline justify-between px-5 pt-4">
                    <Heading level={3}>Oʻquvchilar</Heading>
                    <span className="text-sm text-secondary tabular-nums">{g.studentIds.length} nafar</span>
                  </div>
                  {g.studentIds.length === 0 ? (
                    <p className="flex-1 px-5 py-3 text-sm text-secondary">Guruhda hali oʻquvchi yoʻq. Quyidan qoʻshing.</p>
                  ) : (
                    <ol className="max-h-64 flex-1 divide-y divide-border overflow-y-auto px-5 py-1">
                      {g.studentIds.map((sid, i) => (
                        <li key={sid} className="flex items-center gap-3 py-0.5">
                          <span className="w-5 text-right text-sm text-secondary tabular-nums">{i + 1}</span>
                          <span className="flex-1 text-sm text-primary">{lookup.studentName(sid)}</span>
                          <IconButton
                            variant="ghost"
                            size="sm"
                            label={`Guruhdan chiqarish: ${lookup.studentName(sid)}`}
                            icon={<Icon icon={X} size="sm" />}
                            onClick={async () => {
                              const ok = await confirm.ask({
                                title: 'Guruhdan chiqarasizmi?',
                                description: `${lookup.studentName(sid)} ${g.name} guruhidan chiqariladi.`,
                                actionLabel: 'Ha, chiqarish',
                              });
                              if (ok) run(() => api.groups.removeStudent(g.id, sid), 'Oʻquvchi guruhdan chiqarildi');
                            }}
                          />
                        </li>
                      ))}
                    </ol>
                  )}

                  <div className="mt-auto flex items-end gap-2 border-t border-border p-5">
                    <div className="min-w-0 flex-1">
                      <Selector
                        label="Guruhga oʻquvchi qoʻshish"
                        hasSearch
                        isDisabled={!candidates.length}
                        placeholder={candidates.length ? 'Oʻquvchini tanlang' : 'Barcha oʻquvchilar shu guruhda'}
                        value={toAdd[g.id] || undefined}
                        onChange={(v) => setToAdd({ ...toAdd, [g.id]: v })}
                        options={candidates.map((s) => ({ value: s.id, label: s.fullName }))}
                      />
                    </div>
                    <Button
                      label="Qoʻshish"
                      isDisabled={!toAdd[g.id]}
                      onClick={() => {
                        const sid = toAdd[g.id];
                        if (!sid) return;
                        setToAdd({ ...toAdd, [g.id]: '' });
                        run(() => api.groups.addStudent(g.id, sid), 'Oʻquvchi guruhga qoʻshildi');
                      }}
                    />
                  </div>
                </section>
              </Card>
            );
          })}
        </div>
      )}

      <GroupDialog
        key={dialogKey}
        open={editing !== null}
        courses={data.courses}
        initial={editing === 'new' || editing === null ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          reload();
        }}
      />
    </div>
  );
}
