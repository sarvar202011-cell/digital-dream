import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { DateInput } from '@astryxdesign/core/DateInput';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { pixel, proportional, Table } from '@astryxdesign/core/Table';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Check, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Payment, PaymentPayload, PaymentStatus } from '../../types';
import { addMonthsISO, formatDate, today } from '../../utils/date';
import { cn, errorMessage, money, PAYMENT_STATUS_LABEL } from '../../utils/format';
import { Empty, ErrorBox, FormDialog, isoDate, Loading, PageHeader, PaymentBadge } from '../ui';
import { useAdminData, type AdminData } from './useAdminData';

const STATUSES: PaymentStatus[] = ['tolangan', 'kutilmoqda', 'kechikkan'];
const ORDER: Record<PaymentStatus, number> = { kechikkan: 0, kutilmoqda: 1, tolangan: 2 };
const DOT: Record<PaymentStatus, string> = { kechikkan: 'bg-error', kutilmoqda: 'bg-warning', tolangan: 'bg-success' };
const ALL = 'all';
const PAY_FORM = 'payment-form';
const err = (message?: string) => (message ? { type: 'error' as const, message } : undefined);

/* ---------- Toʻlov qoʻshish / tahrirlash oynasi ---------- */
function PaymentDialog({ open, data, initial, onSaved, onClose }: {
  open: boolean;
  data: AdminData;
  initial: Payment | null;
  onSaved: () => void;
  onClose: () => void;
}) {
  const notify = useToast();
  const firstStudent = data.students[0];
  const groupsOf = (sid: string) => data.groups.filter((g) => g.studentIds.includes(sid));
  const priceOf = (gid: string) => data.courses.find((c) => c.id === data.groups.find((g) => g.id === gid)?.courseId)?.monthlyPrice ?? 0;

  const [form, setForm] = useState<PaymentPayload>(() => {
    if (initial) {
      const { id, ...rest } = initial;
      void id;
      return rest;
    }
    const gid = firstStudent ? groupsOf(firstStudent.id)[0]?.id ?? '' : '';
    return {
      studentId: firstStudent?.id ?? '',
      groupId: gid,
      amount: priceOf(gid),
      paidDate: today(),
      nextPaymentDate: addMonthsISO(today(), 1),
      status: 'tolangan',
    };
  });
  const [errors, setErrors] = useState<{ groupId?: string; amount?: string; nextPaymentDate?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const keepRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const asked = useRef(false);

  // Oʻchirishni soʻraganda fokus «Yoʻq» tugmasiga, bekor qilganda yana «Oʻchirish»ga qaytadi
  useEffect(() => {
    if (confirmDelete) {
      asked.current = true;
      keepRef.current?.focus();
    } else if (asked.current) {
      deleteRef.current?.focus();
    }
  }, [confirmDelete]);

  const studentGroups = groupsOf(form.studentId);
  const groupOptions = studentGroups.length ? studentGroups : data.groups;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.groupId) next.groupId = 'Guruhni tanlang.';
    if (!form.amount || form.amount < 1000) next.amount = 'Summani kiriting (kamida 1 000 soʻm).';
    if (!form.nextPaymentDate) next.nextPaymentDate = 'Sanani kiriting.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError(null);
    try {
      if (initial) await api.payments.update(initial.id, form);
      else await api.payments.create(form);
      notify(initial ? 'Oʻzgarishlar saqlandi' : 'Toʻlov qoʻshildi');
      onSaved();
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!initial) return;
    setBusy(true);
    try {
      await api.payments.remove(initial.id);
      notify('Toʻlov oʻchirildi');
      onSaved();
    } catch (error) {
      setServerError(errorMessage(error));
      setBusy(false);
    }
  };

  return (
    <FormDialog
      open={open}
      title={initial ? 'Toʻlovni tahrirlash' : 'Yangi toʻlov'}
      onClose={onClose}
      width={560}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          {initial ? (
            confirmDelete ? (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Oʻchirishni tasdiqlash">
                <span className="text-sm font-medium text-error">Toʻlov yozuvi oʻchirilsinmi?</span>
                <Button size="sm" variant="destructive" label="Ha, oʻchirish" isDisabled={busy} onClick={remove} />
                <Button ref={keepRef} size="sm" label="Yoʻq" onClick={() => setConfirmDelete(false)} />
              </div>
            ) : (
              <Button ref={deleteRef} size="sm" variant="ghost" label="Oʻchirish" icon={<Icon icon={Trash2} />} onClick={() => setConfirmDelete(true)} />
            )
          ) : (
            <span />
          )}
          <div className="ml-auto flex gap-2">
            <Button label="Bekor qilish" onClick={onClose} />
            <Button
              type="submit"
              form={PAY_FORM}
              variant="primary"
              label={initial ? 'Saqlash' : 'Toʻlov qoʻshish'}
              isLoading={busy && !confirmDelete}
            />
          </div>
        </div>
      }
    >
      <form id={PAY_FORM} noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Selector
          label="Oʻquvchi"
          hasSearch
          value={form.studentId || undefined}
          onChange={(v) => {
            const gid = groupsOf(v)[0]?.id ?? form.groupId;
            setForm({ ...form, studentId: v, groupId: gid, amount: initial ? form.amount : priceOf(gid) });
          }}
          options={data.students.map((s) => ({ value: s.id, label: s.fullName }))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Selector
            label="Guruh"
            isRequired
            placeholder="Tanlang…"
            value={form.groupId || undefined}
            onChange={(v) => setForm({ ...form, groupId: v, amount: initial ? form.amount : priceOf(v) })}
            options={groupOptions.map((g) => ({ value: g.id, label: g.name }))}
            status={err(errors.groupId)}
          />
          <NumberInput
            label="Summa, soʻm"
            isRequired
            min={1000}
            step={1000}
            isIntegerOnly
            formatValue={(v) => money(v).replace(' soʻm', '')}
            value={form.amount || null}
            onChange={(v) => setForm({ ...form, amount: v ?? 0 })}
            status={err(errors.amount)}
          />
        </div>
        <Selector
          label="Holat"
          value={form.status}
          onChange={(v) => {
            const status = v as PaymentStatus;
            setForm({ ...form, status, paidDate: status === 'tolangan' ? form.paidDate ?? today() : null });
          }}
          options={STATUSES.map((s) => ({ value: s, label: PAYMENT_STATUS_LABEL[s] }))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <DateInput
            label="Toʻlangan sana"
            weekStartsOn="mon"
            format={formatDate}
            description={form.status !== 'tolangan' ? 'Holat «Toʻlangan» boʻlganda kiritiladi' : undefined}
            isDisabled={form.status !== 'tolangan'}
            value={form.paidDate ? isoDate(form.paidDate) : undefined}
            onChange={(v) =>
              setForm({
                ...form,
                paidDate: v ?? null,
                nextPaymentDate: !initial && v ? addMonthsISO(v, 1) : form.nextPaymentDate,
              })
            }
          />
          <DateInput
            label={form.status === 'tolangan' ? 'Keyingi toʻlov sanasi' : 'Toʻlov muddati'}
            isRequired
            weekStartsOn="mon"
            format={formatDate}
            value={form.nextPaymentDate ? isoDate(form.nextPaymentDate) : undefined}
            onChange={(v) => setForm({ ...form, nextPaymentDate: v ?? '' })}
            status={err(errors.nextPaymentDate)}
          />
        </div>
        <TextInput
          label="Izoh"
          isOptional
          value={form.note ?? ''}
          onChange={(v) => setForm({ ...form, note: v || undefined })}
          placeholder="Masalan: naqd, Click, chegirma"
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

type Row = { id: string; payment: Payment; name: string; group: string };

/** Toʻlovlar: roʻyxat, filtr, yangi toʻlov, holatni yangilash. */
export function PaymentsTab() {
  const admin = useAdminData();
  const payments = useApi(() => api.payments.list());
  const notify = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<PaymentStatus | typeof ALL>(ALL);
  const [groupId, setGroupId] = useState(ALL);
  const [editing, setEditing] = useState<Payment | 'new' | null>(null);
  const [dialogKey, setDialogKey] = useState(0);
  const [limit, setLimit] = useState(40);

  const error = admin.error ?? payments.error;
  if (error) {
    return (
      <ErrorBox
        message={error}
        onRetry={() => {
          admin.reload();
          payments.reload();
        }}
      />
    );
  }
  if (!admin.data || !payments.data) return <Loading />;

  const { lookup } = admin;
  const all = payments.data;
  const needle = q.trim().toLowerCase();
  const list = all
    .filter((p) => (status === ALL || p.status === status) && (groupId === ALL || p.groupId === groupId))
    .filter((p) => !needle || lookup.studentName(p.studentId).toLowerCase().includes(needle))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || (b.paidDate ?? b.nextPaymentDate).localeCompare(a.paidDate ?? a.nextPaymentDate));
  const rows: Row[] = list
    .slice(0, limit)
    .map((p) => ({ id: p.id, payment: p, name: lookup.studentName(p.studentId), group: lookup.groupName(p.groupId) }));
  const filtered = Boolean(q || status !== ALL || groupId !== ALL);

  const of = (s: PaymentStatus) => all.filter((p) => p.status === s);
  const total = (ps: Payment[]) => ps.reduce((t, p) => t + p.amount, 0);
  const month = today().slice(0, 7);
  const monthPaid = of('tolangan').filter((p) => p.paidDate?.startsWith(month));

  const summary: Array<{ status: PaymentStatus; label: string; value: number; note: string }> = [
    { status: 'kechikkan', label: 'Kechikkan', value: total(of('kechikkan')), note: `${of('kechikkan').length} ta toʻlov, muddati oʻtgan` },
    { status: 'kutilmoqda', label: 'Kutilmoqda', value: total(of('kutilmoqda')), note: `${of('kutilmoqda').length} ta toʻlov` },
    { status: 'tolangan', label: 'Shu oy toʻlangan', value: total(monthPaid), note: `${monthPaid.length} ta toʻlov` },
  ];

  const openDialog = (p: Payment | 'new') => {
    setDialogKey((k) => k + 1);
    setEditing(p);
  };

  const markPaid = async (p: Payment) => {
    try {
      await api.payments.markPaid(p.id);
      notify(`${lookup.studentName(p.studentId)}: toʻlov qabul qilindi`);
      payments.reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  const actions = (p: Payment, name: string) => (
    <div className="flex items-center justify-end gap-1">
      {p.status !== 'tolangan' && (
        <Button size="sm" label="Toʻlandi" aria-label={`${name}: toʻlandi deb belgilash`} icon={<Icon icon={Check} />} onClick={() => markPaid(p)} />
      )}
      <IconButton variant="ghost" size="sm" label={`${name} toʻlovini tahrirlash`} icon={<Icon icon={Pencil} />} onClick={() => openDialog(p)} />
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Toʻlovlar"
        subtitle="Summa, toʻlangan va keyingi toʻlov sanalari, holat."
        actions={<Button label="Toʻlov qoʻshish" variant="primary" icon={<Icon icon={Plus} />} onClick={() => openDialog('new')} />}
      />

      {/* Xulosa: har bir katak roʻyxatni shu holat boʻyicha filtrlaydi */}
      <div className="mb-6 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
        {summary.map((c) => {
          const on = status === c.status;
          return (
            <button
              key={c.status}
              type="button"
              onClick={() => setStatus(on ? ALL : c.status)}
              aria-pressed={on}
              className={cn('relative p-4 text-left transition-colors md:p-5', on ? 'bg-muted' : 'bg-card hover:bg-muted')}
            >
              <span className="flex items-center gap-2 text-sm font-medium text-secondary">
                <span aria-hidden className={cn('size-2 rounded-full', DOT[c.status])} />
                {c.label}
              </span>
              <span
                className={cn(
                  'mt-1.5 block text-2xl font-semibold tabular-nums',
                  c.status === 'kechikkan' && c.value > 0 ? 'text-error' : 'text-primary',
                )}
              >
                {money(c.value)}
              </span>
              <span className="mt-0.5 block text-sm text-secondary">{c.note}</span>
              <span className={cn('mt-2 block text-xs font-medium', on ? 'text-primary' : 'text-secondary')}>
                {on ? 'Filtr yoqilgan, olib tashlash uchun bosing' : 'Roʻyxatda koʻrsatish'}
              </span>
              {on && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-accent-bg" />}
            </button>
          );
        })}
      </div>

      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_180px] sm:items-end">
        <TextInput type="search" label="Qidirish" placeholder="Oʻquvchi ismi" startIcon={Search} hasClear value={q} onChange={(v) => setQ(v)} />
        <Selector
          label="Holat"
          value={status}
          onChange={(v) => setStatus(v as PaymentStatus | typeof ALL)}
          options={[{ value: ALL, label: 'Barchasi' }, ...STATUSES.map((s) => ({ value: s, label: PAYMENT_STATUS_LABEL[s] }))]}
        />
        <Selector
          label="Guruh"
          value={groupId}
          onChange={setGroupId}
          options={[{ value: ALL, label: 'Barchasi' }, ...admin.data.groups.map((g) => ({ value: g.id, label: g.name }))]}
        />
      </div>
      <p className="mb-3 text-sm text-secondary" aria-live="polite">{list.length} ta toʻlov</p>

      {list.length === 0 ? (
        <Empty
          title="Mos toʻlov yoʻq"
          description="Qidiruv yoki filtrlarni oʻzgartiring."
          action={
            filtered && (
              <Button
                label="Filtrlarni tozalash"
                onClick={() => {
                  setQ('');
                  setStatus(ALL);
                  setGroupId(ALL);
                }}
              />
            )
          }
        />
      ) : (
        <Card padding={0}>
          {/* Telefonda: roʻyxat */}
          <ul className="divide-y divide-border lg:hidden">
            {rows.map(({ id, payment: p, name, group }) => (
              <li key={id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-primary">{name}</p>
                    <p className="text-sm text-secondary">{group}</p>
                  </div>
                  <PaymentBadge status={p.status} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm text-primary">
                  <div><dt className="text-secondary">Summa</dt><dd className="font-semibold tabular-nums">{money(p.amount).replace(' soʻm', '')}</dd></div>
                  <div><dt className="text-secondary">Toʻlangan</dt><dd className="font-medium tabular-nums">{formatDate(p.paidDate)}</dd></div>
                  <div>
                    <dt className="text-secondary">{p.status === 'tolangan' ? 'Keyingi' : 'Muddat'}</dt>
                    <dd className={cn('font-medium tabular-nums', p.status === 'kechikkan' && 'text-error')}>{formatDate(p.nextPaymentDate)}</dd>
                  </div>
                </dl>
                <div className="mt-3">{actions(p, name)}</div>
              </li>
            ))}
          </ul>

          {/* Katta ekranda: jadval */}
          <div className="hidden lg:block">
            <Table<Row>
              aria-label="Toʻlovlar roʻyxati"
              data={rows}
              idKey="id"
              hasHover
              columns={[
                {
                  key: 'name',
                  header: 'Oʻquvchi',
                  width: proportional(2),
                  renderCell: (r) => (
                    <span>
                      <span className="block font-medium text-primary">{r.name}</span>
                      {r.payment.note && <span className="block text-xs text-secondary">{r.payment.note}</span>}
                    </span>
                  ),
                },
                { key: 'group', header: 'Guruh', width: proportional(1) },
                {
                  key: 'amount',
                  header: 'Summa',
                  align: 'end',
                  width: pixel(150),
                  renderCell: (r) => <span className="whitespace-nowrap tabular-nums">{money(r.payment.amount)}</span>,
                },
                {
                  key: 'paid',
                  header: 'Toʻlangan',
                  width: pixel(120),
                  renderCell: (r) => <span className="tabular-nums">{formatDate(r.payment.paidDate)}</span>,
                },
                {
                  key: 'next',
                  header: 'Keyingi toʻlov / muddat',
                  width: pixel(190),
                  renderCell: (r) => (
                    <span className={cn('tabular-nums', r.payment.status === 'kechikkan' && 'font-semibold text-error')}>
                      {formatDate(r.payment.nextPaymentDate)}
                    </span>
                  ),
                },
                { key: 'status', header: 'Holat', width: pixel(130), renderCell: (r) => <PaymentBadge status={r.payment.status} /> },
                { key: 'actions', header: <span className="sr-only">Amallar</span>, width: pixel(150), renderCell: (r) => actions(r.payment, r.name) },
              ]}
            />
          </div>
          {list.length > limit && (
            <div className="border-t border-border p-4 text-center">
              <Button label={`Yana ${Math.min(40, list.length - limit)} tasini koʻrsatish`} onClick={() => setLimit((l) => l + 40)} />
            </div>
          )}
        </Card>
      )}

      <PaymentDialog
        key={dialogKey}
        open={editing !== null}
        data={admin.data}
        initial={editing === 'new' || editing === null ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          payments.reload();
        }}
      />
    </div>
  );
}
