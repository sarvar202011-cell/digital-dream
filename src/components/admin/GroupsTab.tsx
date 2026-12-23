import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { Course, Group, GroupPayload, WeekDay } from '../../types';
import { daysLabel, weekdays } from '../../utils/date';
import { cn, errorMessage } from '../../utils/format';
import { Empty, ErrorBox, fieldAria, FormDialog, FormError, FormField, hue, PageHeader, SimpleSelect, useConfirm } from '../common';
import { useAdminData } from './useAdminData';
import { GroupsSkeleton } from '../skeletons';
import { t } from '@/i18n';

const FORM_ID = 'group-form';
const weekdayOrder = (d: WeekDay) => d || 7;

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

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = t('Guruh nomini yozing.');
    if (!form.teacher.trim()) next.teacher = t('Ustoz ismini yozing.');
    if (form.schedule.days.length === 0) next.days = t('Kamida bitta dars kunini tanlang.');
    if (!form.schedule.time) next.time = t('Dars vaqtini kiriting.');
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError(null);
    try {
      if (initial) await api.groups.update(initial.id, form);
      else await api.groups.create(form);
      notify(initial ? t('Oʻzgarishlar saqlandi') : t('Guruh yaratildi'));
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
      title={initial ? t('Guruhni tahrirlash') : t('Yangi guruh')}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>{t('Bekor qilish')}</Button>
          <Button type="submit" form={FORM_ID} disabled={busy}>
            {busy && <Spinner aria-hidden />}
            {initial ? t('Saqlash') : t('Guruh yaratish')}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={submit} className="flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="g-name" label={t('Guruh nomi')} required error={errors.name}>
            <Input
              autoComplete="off"
              placeholder={t('Masalan: CS-103')}
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                setErrors((x) => ({ ...x, name: undefined }));
              }}
              {...fieldAria('g-name', errors.name)}
            />
          </FormField>
          <FormField id="g-course" label={t('Kurs')}>
            <SimpleSelect
              id="g-course"
              value={form.courseId}
              onChange={(v) => {
                const c = courses.find((x) => x.id === v);
                setForm({ ...form, courseId: v, teacher: c?.teacher ?? form.teacher });
              }}
              options={courses.map((c) => ({ value: c.id, label: c.title }))}
            />
          </FormField>
        </div>
        <FormField id="g-teacher" label={t('Ustoz')} required error={errors.teacher}>
          <Input
            value={form.teacher}
            onChange={(e) => {
              setForm({ ...form, teacher: e.target.value });
              setErrors((x) => ({ ...x, teacher: undefined }));
            }}
            {...fieldAria('g-teacher', errors.teacher)}
          />
        </FormField>
        <Field data-invalid={errors.days ? true : undefined} className="gap-2">
          <FieldLabel id="g-days-label">{t('Dars kunlari')}</FieldLabel>
          <ToggleGroup
            type="multiple"
            variant="outline"
            aria-labelledby="g-days-label"
            aria-describedby={errors.days ? 'g-days-error' : undefined}
            className="flex-wrap"
            value={form.schedule.days.map(String)}
            onValueChange={(vals) => {
              setErrors((e) => ({ ...e, days: undefined }));
              const days = vals.map((v) => Number(v) as WeekDay).sort((a, b) => weekdayOrder(a) - weekdayOrder(b));
              setForm((f) => ({ ...f, schedule: { ...f.schedule, days } }));
            }}
          >
            {weekdays().map((d) => (
              <ToggleGroupItem key={d.value} value={String(d.value)} aria-label={d.long} className="min-w-11">
                {d.short}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {errors.days && <FieldError id="g-days-error">{errors.days}</FieldError>}
        </Field>
        <FormField id="g-time" label={t('Dars vaqti')} required error={errors.time} className="sm:max-w-48">
          <Input
            type="time"
            step={300}
            value={form.schedule.time}
            onChange={(e) => {
              setForm({ ...form, schedule: { ...form.schedule, time: e.target.value } });
              setErrors((x) => ({ ...x, time: undefined }));
            }}
            {...fieldAria('g-time', errors.time)}
          />
        </FormField>
        {serverError && <FormError title={serverError} />}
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
  if (loading && !data) return <GroupsSkeleton />;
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
        title={t('Guruhlar')}
        subtitle={t('{groups} ta guruhda {seats} oʻrin band.', { groups: data.groups.length, seats })}
        actions={
          <Button onClick={() => openDialog('new')}>
            <Plus data-icon="inline-start" />{' '}{t('Guruh yaratish')}
          </Button>
        }
      />
      <div className="relative mb-5 max-w-sm">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" aria-label={t('Qidirish')} placeholder={t('Guruh, kurs yoki ustoz')} className="pl-8" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {groups.length === 0 ? (
        <Empty
          title={q ? t('«{q}» boʻyicha guruh yoʻq', { q: q.trim() }) : t('Hali guruh yaratilmagan')}
          action={
            q ? (
              <Button variant="outline" onClick={() => setQ('')}>{t('Qidiruvni tozalash')}</Button>
            ) : (
              <Button onClick={() => openDialog('new')}>{t('Guruh yaratish')}</Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {groups.map((g) => {
            const course = lookup.course(g.courseId);
            const candidates = data.students.filter((s) => !g.studentIds.includes(s.id));
            const addId = `add-${g.id}`;
            return (
              <Card key={g.id} className="gap-0 py-0">
                <section aria-labelledby={`group-${g.id}`} className="flex h-full flex-col">
                  <CardHeader className="border-b py-4">
                    <div className="flex min-w-0 gap-3">
                      <span className={cn('w-1 shrink-0 self-stretch rounded-full', hue(course?.color).bar)} aria-hidden />
                      <div className="min-w-0">
                        <CardTitle className="text-base"><h2 id={`group-${g.id}`}>{g.name}</h2></CardTitle>
                        <CardDescription>{course?.title}</CardDescription>
                      </div>
                    </div>
                    <CardAction className="flex gap-0.5">
                      <Button variant="ghost" size="icon-sm" aria-label={t('Tahrirlash: {name}', { name: g.name })} onClick={() => openDialog(g)}>
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t('Oʻchirish: {name}', { name: g.name })}
                        onClick={async () => {
                          const ok = await confirm.ask({
                            title: t('{name} guruhini oʻchirasizmi?', { name: g.name }),
                            description: t('Guruh va uning davomat yozuvlari butunlay oʻchiriladi.'),
                          });
                          if (ok) run(() => api.groups.remove(g.id), t('Guruh oʻchirildi'));
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </CardAction>
                  </CardHeader>

                  <dl className="grid grid-cols-[1fr_auto_auto] gap-x-5 border-b bg-muted/40 px-6 py-3 text-sm">
                    <div><dt className="text-xs text-muted-foreground">{t('Ustoz')}</dt><dd className="font-medium">{g.teacher}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">{t('Kunlari')}</dt><dd className="font-medium">{daysLabel(g.schedule.days)}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">{t('Vaqti')}</dt><dd className="font-medium tabular-nums">{g.schedule.time}</dd></div>
                  </dl>

                  <CardContent className="flex-1 py-4">
                    <div className="flex items-baseline justify-between">
                      <h3 className="text-sm font-medium">{t('Oʻquvchilar')}</h3>
                      <span className="text-sm text-muted-foreground tabular-nums">{t('{n} nafar', { n: g.studentIds.length })}</span>
                    </div>
                    {g.studentIds.length === 0 ? (
                      <p className="mt-2 text-sm text-muted-foreground">{t('Guruhda hali oʻquvchi yoʻq. Quyidan qoʻshing.')}</p>
                    ) : (
                      <ol className="mt-1 max-h-64 divide-y overflow-y-auto">
                        {g.studentIds.map((sid, i) => (
                          <li key={sid} className="flex items-center gap-3 py-0.5">
                            <span className="w-5 text-right text-sm text-muted-foreground tabular-nums">{i + 1}</span>
                            <span className="flex-1 text-sm">{lookup.studentName(sid)}</span>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={t('Guruhdan chiqarish: {name}', { name: lookup.studentName(sid) })}
                              onClick={async () => {
                                const ok = await confirm.ask({
                                  title: t('Guruhdan chiqarasizmi?'),
                                  description: t('{name} {group} guruhidan chiqariladi.', { name: lookup.studentName(sid), group: g.name }),
                                  actionLabel: t('Ha, chiqarish'),
                                });
                                if (ok) run(() => api.groups.removeStudent(g.id, sid), t('Oʻquvchi guruhdan chiqarildi'));
                              }}
                            >
                              <X />
                            </Button>
                          </li>
                        ))}
                      </ol>
                    )}
                  </CardContent>

                  <CardFooter className="items-end gap-2 border-t py-4">
                    <Field className="min-w-0 flex-1 gap-1.5">
                      <FieldLabel htmlFor={addId} className="text-xs text-muted-foreground">{t('Guruhga oʻquvchi qoʻshish')}</FieldLabel>
                      <SimpleSelect
                        id={addId}
                        disabled={!candidates.length}
                        placeholder={candidates.length ? t('Oʻquvchini tanlang') : t('Barcha oʻquvchilar shu guruhda')}
                        value={toAdd[g.id] ?? ''}
                        onChange={(v) => setToAdd({ ...toAdd, [g.id]: v })}
                        options={candidates.map((s) => ({ value: s.id, label: s.fullName }))}
                      />
                    </Field>
                    <Button
                      variant="secondary"
                      disabled={!toAdd[g.id]}
                      onClick={() => {
                        const sid = toAdd[g.id];
                        if (!sid) return;
                        setToAdd({ ...toAdd, [g.id]: '' });
                        run(() => api.groups.addStudent(g.id, sid), t('Oʻquvchi guruhga qoʻshildi'));
                      }}
                    >
                      {t('Qoʻshish')}
                    </Button>
                  </CardFooter>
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
