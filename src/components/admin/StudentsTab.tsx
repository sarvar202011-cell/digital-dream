import { KeyRound, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Group, PaymentStatus, User } from '../../types';
import { formatDate } from '../../utils/date';
import { generatePassword, MIN_PASSWORD } from '../../services/logic';
import { errorMessage, formatPhone, PAYMENT_STATUS_LABEL } from '../../utils/format';
import { ChoiceList } from '../ChoiceList';
import { Empty, ErrorBox, fieldAria, FormDialog, FormError, FormField, PageHeader, PaymentBadge, SimpleSelect, useConfirm } from '../common';
import { CredentialsDialog, StudentPasswordField, type Credentials } from './StudentCredentials';
import { useAdminData } from './useAdminData';
import { TableTabSkeleton } from '../skeletons';
import { t } from '@/i18n';

const STUDENT_FORM = 'student-form';
const NO_GROUP = 'none';
const ALL = 'all';

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');

/* ---------- Yangi oʻquvchi oynasi ---------- */
function StudentDialog({ open, groups, onSaved, onClose }: {
  open: boolean;
  groups: Group[];
  onSaved: (credentials: Credentials) => void;
  onClose: () => void;
}) {
  const notify = useToast();
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', password: '', groupId: NO_GROUP });
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (form.fullName.trim().length < 3) next.fullName = t('Ism va familiyani toʻliq yozing.');
    if (!form.phone.trim()) next.phone = t('Telefon raqamini kiriting.');
    if (form.password.trim().length < MIN_PASSWORD) next.password = t('Parol kamida 6 ta belgidan iborat boʻlsin.');
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError(null);
    try {
      const student = await api.students.create({
        fullName: form.fullName,
        phone: form.phone,
        email: form.email || undefined,
        password: form.password.trim(),
        groupId: form.groupId === NO_GROUP ? undefined : form.groupId,
      });
      notify(t('Oʻquvchi qoʻshildi'));
      onSaved({ fullName: student.fullName, phone: formatPhone(student.phone), password: form.password.trim() });
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormDialog
      open={open}
      title={t('Yangi oʻquvchi')}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>{t('Bekor qilish')}</Button>
          <Button type="submit" form={STUDENT_FORM} disabled={busy}>
            {busy && <Spinner aria-hidden />}
            {t('Oʻquvchini qoʻshish')}
          </Button>
        </>
      }
    >
      <form id={STUDENT_FORM} noValidate onSubmit={submit} className="flex flex-col gap-5">
        <FormField id="s-name" label={t('Ism-familiya')} required error={errors.fullName}>
          <Input autoComplete="off" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} {...fieldAria('s-name', errors.fullName)} />
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="s-phone" label={t('Telefon raqami')} required error={errors.phone}>
            <Input
              type="tel"
              placeholder="+998 90 123 45 67"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              {...fieldAria('s-phone', errors.phone)}
            />
          </FormField>
          <FormField id="s-email" label={t('Email')} optional>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} {...fieldAria('s-email')} />
          </FormField>
        </div>
        <StudentPasswordField id="s-password" value={form.password} error={errors.password} onChange={(v) => setForm({ ...form, password: v })} />
        <FormField id="s-group" label={t('Guruh')} optional>
          <SimpleSelect
            id="s-group"
            value={form.groupId}
            onChange={(v) => setForm({ ...form, groupId: v })}
            options={[{ value: NO_GROUP, label: t('Hozircha guruhsiz') }, ...groups.map((g) => ({ value: g.id, label: g.name }))]}
          />
        </FormField>
        {serverError && <FormError title={serverError} />}
      </form>
    </FormDialog>
  );
}

/* ---------- Yangi parol oynasi (oʻquvchi parolini unutganda) ---------- */
const RESET_FORM = 'reset-password-form';

function ResetPasswordDialog({ student, onDone, onClose }: {
  student: User | null;
  onDone: (credentials: Credentials) => void;
  onClose: () => void;
}) {
  const notify = useToast();
  const [password, setPassword] = useState(generatePassword);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Yopilish animatsiyasi paytida ism yoʻqolmasligi uchun
  const last = useRef<User | null>(student);
  if (student) last.current = student;
  const shown = student ?? last.current;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!student) return;
    if (password.trim().length < MIN_PASSWORD) {
      setError(t('Parol kamida 6 ta belgidan iborat boʻlsin.'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.students.setPassword(student.id, password.trim());
      notify(t('Yangi parol saqlandi'));
      onDone({ fullName: student.fullName, phone: formatPhone(student.phone), password: password.trim() });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormDialog
      open={!!student}
      title={t('Yangi parol')}
      subtitle={shown?.fullName}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>{t('Bekor qilish')}</Button>
          <Button type="submit" form={RESET_FORM} disabled={busy}>
            {busy && <Spinner aria-hidden />}
            {t('Parolni saqlash')}
          </Button>
        </>
      }
    >
      <form id={RESET_FORM} noValidate onSubmit={submit} className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          {t('Eski parol ishlamay qoladi, oʻquvchi boshqa qurilmalardagi kabinetdan chiqariladi.')}
        </p>
        <StudentPasswordField id="reset-password" value={password} error={error} onChange={setPassword} />
      </form>
    </FormDialog>
  );
}

const STATUS_ORDER: PaymentStatus[] = ['kechikkan', 'kutilmoqda', 'tolangan'];

type Row = { id: string; student: User; groups: Group[]; status: PaymentStatus | undefined };

/** Oʻquvchilar roʻyxati: qidirish, guruh va toʻlov holati boʻyicha filtrlash. */
export function StudentsTab() {
  const { data, loading, error, reload, lookup } = useAdminData();
  const payments = useApi(() => api.payments.list());
  const notify = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState('');
  const [groupFilter, setGroupFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | typeof ALL>(ALL);
  const [adding, setAdding] = useState(false);
  const [addKey, setAddKey] = useState(0);
  const [credentials, setCredentials] = useState<{ value: Credentials; reset: boolean } | null>(null);
  const [resetting, setResetting] = useState<User | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [assign, setAssign] = useState<{ student: User; groupId: string } | null>(null);
  const [assignShown, setAssignShown] = useState<User | null>(null);

  /** Har bir oʻquvchining eng "yomon" toʻlov holati (kechikkan > kutilmoqda > toʻlangan). */
  const statusOf = useMemo(() => {
    const m = new Map<string, PaymentStatus>();
    for (const p of payments.data ?? []) {
      const cur = m.get(p.studentId);
      if (!cur || STATUS_ORDER.indexOf(p.status) < STATUS_ORDER.indexOf(cur)) m.set(p.studentId, p.status);
    }
    return m;
  }, [payments.data]);

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (loading && !data) return <TableTabSkeleton />;
  if (!data) return null;

  const needle = q.trim().toLowerCase();
  const rows: Row[] = data.students
    .filter((s) => {
      const gs = lookup.groupsOf(s.id);
      if (needle && !(s.fullName.toLowerCase().includes(needle) || s.phone.replace(/\s/g, '').includes(needle.replace(/\s/g, '')))) return false;
      if (groupFilter === NO_GROUP && gs.length) return false;
      if (groupFilter !== ALL && groupFilter !== NO_GROUP && !gs.some((g) => g.id === groupFilter)) return false;
      if (statusFilter !== ALL && statusOf.get(s.id) !== statusFilter) return false;
      return true;
    })
    .map((s) => ({ id: s.id, student: s, groups: lookup.groupsOf(s.id), status: statusOf.get(s.id) }));
  const filtered = Boolean(q || groupFilter !== ALL || statusFilter !== ALL);

  const removeStudent = async (s: User) => {
    const ok = await confirm.ask({
      title: t('{name}ni oʻchirasizmi?', { name: s.fullName }),
      description: t('Oʻquvchining toʻlov va davomat yozuvlari ham butunlay oʻchadi.'),
    });
    if (!ok) return;
    try {
      await api.students.remove(s.id);
      notify(t('Oʻquvchi oʻchirildi'));
      reload();
      payments.reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  const openAssign = (s: User) => {
    setAssignShown(s);
    setAssign({ student: s, groupId: '' });
  };

  const saveAssign = async () => {
    if (!assign?.groupId) return;
    try {
      await api.groups.addStudent(assign.groupId, assign.student.id);
      notify(t('Oʻquvchi guruhga qoʻshildi'));
      setAssign(null);
      reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  const groupsCell = (gs: Group[]) =>
    gs.length ? (
      <div className="flex flex-wrap gap-1">{gs.map((g) => <Badge key={g.id} variant="outline" className="tabular-nums">{g.name}</Badge>)}</div>
    ) : (
      <span className="text-sm text-muted-foreground">{t('Guruhsiz')}</span>
    );

  const statusCell = (status?: PaymentStatus) =>
    status ? <PaymentBadge status={status} /> : <span className="text-sm text-muted-foreground">{t('Toʻlov yoʻq')}</span>;

  const rowActions = (s: User) => (
    <div className="flex items-center justify-end gap-1">
      <Button size="sm" variant="outline" aria-label={t('Guruhga qoʻshish: {name}', { name: s.fullName })} onClick={() => openAssign(s)}>{t('Guruhga qoʻshish')}</Button>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('Yangi parol: {name}', { name: s.fullName })}
            onClick={() => {
              setResetKey((k) => k + 1);
              setResetting(s);
            }}
          >
            <KeyRound />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{t('Yangi parol')}</TooltipContent>
      </Tooltip>
      <Button variant="ghost" size="icon-sm" aria-label={t('Oʻchirish: {name}', { name: s.fullName })} onClick={() => removeStudent(s)}>
        <Trash2 />
      </Button>
    </div>
  );

  const shownStudent = assign?.student ?? assignShown;

  return (
    <div>
      {confirm.element}
      <PageHeader
        title={t('Oʻquvchilar')}
        subtitle={t('Jami {n} nafar oʻquvchi.', { n: data.students.length })}
        actions={
          <Button
            onClick={() => {
              setAddKey((k) => k + 1);
              setAdding(true);
            }}
          >
            <Plus data-icon="inline-start" />{' '}{t('Oʻquvchi qoʻshish')}
          </Button>
        }
      />

      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_200px] sm:items-end">
        <div className="grid gap-1.5">
          <Label htmlFor="st-q">{t('Qidirish')}</Label>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="st-q" type="search" placeholder={t('Ism yoki telefon raqami')} className="pl-8" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="st-group">{t('Guruh')}</Label>
          <SimpleSelect
            id="st-group"
            value={groupFilter}
            onChange={setGroupFilter}
            options={[{ value: ALL, label: t('Barchasi') }, { value: NO_GROUP, label: t('Guruhsizlar') }, ...data.groups.map((g) => ({ value: g.id, label: g.name }))]}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="st-status">{t('Toʻlov holati')}</Label>
          <SimpleSelect
            id="st-status"
            value={statusFilter}
            onChange={(v) => setStatusFilter(v as PaymentStatus | typeof ALL)}
            options={[{ value: ALL, label: t('Barchasi') }, ...STATUS_ORDER.map((s) => ({ value: s, label: t(PAYMENT_STATUS_LABEL[s]) }))]}
          />
        </div>
      </div>
      <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
        {filtered ? t('{n} ta natija', { n: rows.length }) : t('{n} nafar', { n: rows.length })}
      </p>

      {rows.length === 0 ? (
        <Empty
          title={filtered ? t('Mos oʻquvchi yoʻq') : t('Hali oʻquvchi yoʻq')}
          description={filtered ? t('Qidiruv yoki filtrlarni oʻzgartiring.') : t('«Oʻquvchi qoʻshish» tugmasi orqali qoʻshing yoki saytdagi arizani qabul qiling.')}
          action={
            filtered && (
              <Button
                variant="outline"
                onClick={() => {
                  setQ('');
                  setGroupFilter(ALL);
                  setStatusFilter(ALL);
                }}
              >
                {t('Filtrlarni tozalash')}
              </Button>
            )
          }
        />
      ) : (
        <Card className="py-0">
          {/* Katta ekranda jadval, kichik ekranda roʻyxat */}
          <div className="hidden md:block">
            <Table aria-label={t('Oʻquvchilar roʻyxati')}>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">{t('Oʻquvchi')}</TableHead>
                  <TableHead>{t('Telefon')}</TableHead>
                  <TableHead>{t('Guruhlar')}</TableHead>
                  <TableHead>{t('Toʻlov holati')}</TableHead>
                  <TableHead className="pr-4"><span className="sr-only">{t('Amallar')}</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="pl-4">
                      <span className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback>{initials(r.student.fullName)}</AvatarFallback>
                        </Avatar>
                        <span>
                          <span className="block font-medium">{r.student.fullName}</span>
                          <span className="block text-xs text-muted-foreground tabular-nums">{t('Qoʻshilgan: {date}', { date: formatDate(r.student.createdAt) })}</span>
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="tabular-nums">{r.student.phone}</TableCell>
                    <TableCell>{groupsCell(r.groups)}</TableCell>
                    <TableCell>{statusCell(r.status)}</TableCell>
                    <TableCell className="pr-4">{rowActions(r.student)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="divide-y md:hidden">
            {rows.map((r) => (
              <li key={r.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{r.student.fullName}</p>
                    <p className="text-sm text-muted-foreground tabular-nums">{r.student.phone}</p>
                  </div>
                  {r.status && <PaymentBadge status={r.status} />}
                </div>
                <div className="mt-2">{groupsCell(r.groups)}</div>
                <div className="mt-3">{rowActions(r.student)}</div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <StudentDialog
        key={addKey}
        open={adding}
        groups={data.groups}
        onClose={() => setAdding(false)}
        onSaved={(c) => {
          setAdding(false);
          setCredentials({ value: c, reset: false });
          reload();
        }}
      />
      <ResetPasswordDialog
        key={resetKey}
        student={resetting}
        onClose={() => setResetting(null)}
        onDone={(c) => {
          setResetting(null);
          setCredentials({ value: c, reset: true });
        }}
      />
      <CredentialsDialog
        value={credentials?.value ?? null}
        title={credentials?.reset ? t('Yangi parol saqlandi') : undefined}
        onClose={() => setCredentials(null)}
      />

      <FormDialog
        open={!!assign}
        title={t('Guruhga qoʻshish')}
        subtitle={shownStudent?.fullName}
        onClose={() => setAssign(null)}
        footer={
          <>
            <Button variant="outline" onClick={() => setAssign(null)}>{t('Bekor qilish')}</Button>
            <Button disabled={!assign?.groupId} onClick={saveAssign}>{t('Guruhga qoʻshish')}</Button>
          </>
        }
      >
        {shownStudent && (
          <ChoiceList
            legend={t('{name} qaysi guruhga qoʻshilsin?', { name: shownStudent.fullName })}
            value={assign?.groupId ?? ''}
            onChange={(v) => assign && setAssign({ ...assign, groupId: v })}
            choices={data.groups.map((g) => {
              const already = g.studentIds.includes(shownStudent.id);
              const course = lookup.course(g.courseId);
              return {
                value: g.id,
                label: g.name,
                description: already ? t('{course}, allaqachon aʼzo', { course: course?.title ?? '' }) : course?.title,
                disabled: already,
              };
            })}
          />
        )}
      </FormDialog>
    </div>
  );
}
