import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList';
import { Selector } from '@astryxdesign/core/Selector';
import { pixel, proportional, Table } from '@astryxdesign/core/Table';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Group, PaymentStatus, User } from '../../types';
import { formatDate } from '../../utils/date';
import { errorMessage, PAYMENT_STATUS_LABEL } from '../../utils/format';
import { Empty, ErrorBox, FormDialog, Loading, PageHeader, PaymentBadge, useConfirm } from '../ui';
import { useAdminData } from './useAdminData';

const STUDENT_FORM = 'student-form';
const NO_GROUP = 'none';
const ALL = 'all';
const err = (message?: string) => (message ? { type: 'error' as const, message } : undefined);

/* ---------- Yangi oʻquvchi oynasi ---------- */
function StudentDialog({ open, groups, onSaved, onClose }: { open: boolean; groups: Group[]; onSaved: () => void; onClose: () => void }) {
  const notify = useToast();
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', password: '', groupId: NO_GROUP });
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (form.fullName.trim().length < 3) next.fullName = 'Ism va familiyani toʻliq yozing.';
    if (!form.phone.trim()) next.phone = 'Telefon raqamini kiriting.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError(null);
    try {
      await api.students.create({
        fullName: form.fullName,
        phone: form.phone,
        email: form.email || undefined,
        password: form.password || undefined,
        groupId: form.groupId === NO_GROUP ? undefined : form.groupId,
      });
      notify('Oʻquvchi qoʻshildi');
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
      title="Yangi oʻquvchi"
      onClose={onClose}
      footer={
        <HStack gap={2} hAlign="end">
          <Button label="Bekor qilish" onClick={onClose} />
          <Button type="submit" form={STUDENT_FORM} variant="primary" label="Oʻquvchini qoʻshish" isLoading={busy} />
        </HStack>
      }
    >
      <form id={STUDENT_FORM} noValidate onSubmit={submit} className="flex flex-col gap-4">
        <TextInput
          label="Ism-familiya"
          isRequired
          value={form.fullName}
          onChange={(v) => setForm({ ...form, fullName: v })}
          autoComplete="off"
          status={err(errors.fullName)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            type="tel"
            label="Telefon raqami"
            isRequired
            value={form.phone}
            onChange={(v) => setForm({ ...form, phone: v })}
            placeholder="+998 90 123 45 67"
            status={err(errors.phone)}
          />
          <TextInput type="email" label="Email" isOptional value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
        </div>
        <TextInput
          type="password"
          label="Kabinet paroli"
          isOptional
          description="Boʻsh qoldirilsa, parol 1234 boʻladi. Oʻquvchi uni kabinetga kirish uchun ishlatadi."
          value={form.password}
          onChange={(v) => setForm({ ...form, password: v })}
          autoComplete="new-password"
        />
        <Selector
          label="Guruh"
          isOptional
          value={form.groupId}
          onChange={(v) => setForm({ ...form, groupId: v })}
          options={[{ value: NO_GROUP, label: 'Hozircha guruhsiz' }, ...groups.map((g) => ({ value: g.id, label: g.name }))]}
        />
        {serverError && (
          <div role="alert">
            <Banner status="error" title={serverError} />
          </div>
        )}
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
  if (loading && !data) return <Loading />;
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
      title: `${s.fullName}ni oʻchirasizmi?`,
      description: 'Oʻquvchining toʻlov va davomat yozuvlari ham butunlay oʻchadi.',
    });
    if (!ok) return;
    try {
      await api.students.remove(s.id);
      notify('Oʻquvchi oʻchirildi');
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
      notify('Oʻquvchi guruhga qoʻshildi');
      setAssign(null);
      reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  const groupsCell = (gs: Group[]) =>
    gs.length ? (
      <div className="flex flex-wrap gap-1">{gs.map((g) => <Badge key={g.id} variant="blue" label={g.name} />)}</div>
    ) : (
      <span className="text-sm text-secondary">Guruhsiz</span>
    );

  const statusCell = (status?: PaymentStatus) =>
    status ? <PaymentBadge status={status} /> : <span className="text-sm text-secondary">Toʻlov yoʻq</span>;

  const rowActions = (s: User) => (
    <div className="flex items-center justify-end gap-1">
      <Button size="sm" label="Guruhga qoʻshish" aria-label={`Guruhga qoʻshish: ${s.fullName}`} onClick={() => openAssign(s)} />
      <IconButton variant="ghost" size="sm" label={`Oʻchirish: ${s.fullName}`} icon={<Icon icon={Trash2} />} onClick={() => removeStudent(s)} />
    </div>
  );

  const shownStudent = assign?.student ?? assignShown;

  return (
    <div>
      {confirm.element}
      <PageHeader
        title="Oʻquvchilar"
        subtitle={`Jami ${data.students.length} nafar oʻquvchi.`}
        actions={
          <Button
            label="Oʻquvchi qoʻshish"
            variant="primary"
            icon={<Icon icon={Plus} />}
            onClick={() => {
              setAddKey((k) => k + 1);
              setAdding(true);
            }}
          />
        }
      />

      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_200px] sm:items-end">
        <TextInput
          type="search"
          label="Qidirish"
          placeholder="Ism yoki telefon raqami"
          startIcon={Search}
          hasClear
          value={q}
          onChange={(v) => setQ(v)}
        />
        <Selector
          label="Guruh"
          value={groupFilter}
          onChange={setGroupFilter}
          options={[{ value: ALL, label: 'Barchasi' }, { value: NO_GROUP, label: 'Guruhsizlar' }, ...data.groups.map((g) => ({ value: g.id, label: g.name }))]}
        />
        <Selector
          label="Toʻlov holati"
          value={statusFilter}
          onChange={(v) => setStatusFilter(v as PaymentStatus | typeof ALL)}
          options={[{ value: ALL, label: 'Barchasi' }, ...STATUS_ORDER.map((s) => ({ value: s, label: PAYMENT_STATUS_LABEL[s] }))]}
        />
      </div>
      <p className="mb-3 text-sm text-secondary" aria-live="polite">
        {filtered ? `${rows.length} ta natija` : `${rows.length} nafar`}
      </p>

      {rows.length === 0 ? (
        <Empty
          title="Mos oʻquvchi yoʻq"
          description="Qidiruv yoki filtrlarni oʻzgartiring."
          action={
            filtered && (
              <Button
                label="Filtrlarni tozalash"
                onClick={() => {
                  setQ('');
                  setGroupFilter(ALL);
                  setStatusFilter(ALL);
                }}
              />
            )
          }
        />
      ) : (
        <Card padding={0}>
          {/* Katta ekranda jadval, kichik ekranda roʻyxat */}
          <div className="hidden md:block">
            <Table<Row>
              aria-label="Oʻquvchilar roʻyxati"
              data={rows}
              idKey="id"
              hasHover
              density="balanced"
              columns={[
                {
                  key: 'student',
                  header: 'Oʻquvchi',
                  width: proportional(2),
                  renderCell: (r) => (
                    <span className="flex items-center gap-3">
                      <Avatar name={r.student.fullName} size="sm" />
                      <span>
                        <span className="block font-medium text-primary">{r.student.fullName}</span>
                        <span className="block text-xs text-secondary tabular-nums">Qoʻshilgan: {formatDate(r.student.createdAt)}</span>
                      </span>
                    </span>
                  ),
                },
                {
                  key: 'phone',
                  header: 'Telefon',
                  width: pixel(170),
                  renderCell: (r) => <span className="whitespace-nowrap tabular-nums">{r.student.phone}</span>,
                },
                { key: 'groups', header: 'Guruhlar', width: proportional(1), renderCell: (r) => groupsCell(r.groups) },
                { key: 'status', header: 'Toʻlov holati', width: pixel(150), renderCell: (r) => statusCell(r.status) },
                { key: 'actions', header: <span className="sr-only">Amallar</span>, width: pixel(210), renderCell: (r) => rowActions(r.student) },
              ]}
            />
          </div>

          <ul className="divide-y divide-border md:hidden">
            {rows.map((r) => (
              <li key={r.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-primary">{r.student.fullName}</p>
                    <p className="text-sm text-secondary tabular-nums">{r.student.phone}</p>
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
        onSaved={() => {
          setAdding(false);
          reload();
        }}
      />

      <FormDialog
        open={!!assign}
        title="Guruhga qoʻshish"
        subtitle={shownStudent?.fullName}
        onClose={() => setAssign(null)}
        footer={
          <HStack gap={2} hAlign="end">
            <Button label="Bekor qilish" onClick={() => setAssign(null)} />
            <Button label="Guruhga qoʻshish" variant="primary" isDisabled={!assign?.groupId} onClick={saveAssign} />
          </HStack>
        }
      >
        {shownStudent && (
          <RadioList
            label={`${shownStudent.fullName} qaysi guruhga qoʻshilsin?`}
            value={assign?.groupId ?? ''}
            onChange={(v) => assign && setAssign({ ...assign, groupId: v })}
          >
            {data.groups.map((g) => {
              const already = g.studentIds.includes(shownStudent.id);
              const course = lookup.course(g.courseId);
              return (
                <RadioListItem
                  key={g.id}
                  value={g.id}
                  label={g.name}
                  description={already ? `${course?.title ?? ''} — allaqachon aʼzo` : course?.title}
                  isDisabled={already}
                />
              );
            })}
          </RadioList>
        )}
      </FormDialog>
    </div>
  );
}
