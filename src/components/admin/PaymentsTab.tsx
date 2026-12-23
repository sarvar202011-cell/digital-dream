import { Check, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Payment, PaymentPayload, PaymentStatus } from '../../types';
import { addMonthsISO, formatDate, today } from '../../utils/date';
import { cn, digits, errorMessage, money, PAYMENT_STATUS_LABEL } from '../../utils/format';
import { DatePicker, Empty, ErrorBox, fieldAria, FormDialog, FormError, FormField, PageHeader, PAY_DOT, PaymentBadge, SimpleSelect } from '../common';
import { useAdminData, type AdminData } from './useAdminData';
import { TableTabSkeleton } from '../skeletons';
import { t } from '@/i18n';

const STATUSES: PaymentStatus[] = ['tolangan', 'kutilmoqda', 'kechikkan'];
const ORDER: Record<PaymentStatus, number> = { kechikkan: 0, kutilmoqda: 1, tolangan: 2 };
const ALL = 'all';
const PAY_FORM = 'payment-form';
const plain = (n: number) => money(n).replace(` ${t('soʻm')}`, '');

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
    if (!form.groupId) next.groupId = t('Guruhni tanlang.');
    if (!form.amount || form.amount < 1000) next.amount = t('Summani kiriting (kamida 1 000 soʻm).');
    if (!form.nextPaymentDate) next.nextPaymentDate = t('Sanani kiriting.');
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError(null);
    try {
      if (initial) await api.payments.update(initial.id, form);
      else await api.payments.create(form);
      notify(initial ? t('Oʻzgarishlar saqlandi') : t('Toʻlov qoʻshildi'));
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
      notify(t('Toʻlov oʻchirildi'));
      onSaved();
    } catch (error) {
      setServerError(errorMessage(error));
      setBusy(false);
    }
  };

  const paid = form.status === 'tolangan';

  return (
    <FormDialog
      open={open}
      title={initial ? t('Toʻlovni tahrirlash') : t('Yangi toʻlov')}
      onClose={onClose}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          {initial ? (
            confirmDelete ? (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('Oʻchirishni tasdiqlash')}>
                <span className="text-sm font-medium text-destructive">{t('Toʻlov yozuvi oʻchirilsinmi?')}</span>
                <Button size="sm" variant="destructive" disabled={busy} onClick={remove}>{t('Ha, oʻchirish')}</Button>
                <Button ref={keepRef} size="sm" variant="outline" onClick={() => setConfirmDelete(false)}>{t('Yoʻq')}</Button>
              </div>
            ) : (
              <Button ref={deleteRef} size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2 data-icon="inline-start" />{' '}{t('Oʻchirish')}
              </Button>
            )
          ) : (
            <span />
          )}
          <div className="ml-auto flex gap-2">
            <Button variant="outline" onClick={onClose}>{t('Bekor qilish')}</Button>
            <Button type="submit" form={PAY_FORM} disabled={busy}>
              {busy && !confirmDelete && <Spinner aria-hidden />}
              {initial ? t('Saqlash') : t('Toʻlov qoʻshish')}
            </Button>
          </div>
        </div>
      }
    >
      <form id={PAY_FORM} noValidate onSubmit={submit} className="flex flex-col gap-5">
        <FormField id="p-student" label={t('Oʻquvchi')}>
          <SimpleSelect
            id="p-student"
            value={form.studentId}
            onChange={(v) => {
              const gid = groupsOf(v)[0]?.id ?? form.groupId;
              setForm({ ...form, studentId: v, groupId: gid, amount: initial ? form.amount : priceOf(gid) });
            }}
            options={data.students.map((s) => ({ value: s.id, label: s.fullName }))}
          />
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="p-group" label={t('Guruh')} required error={errors.groupId}>
            <SimpleSelect
              id="p-group"
              placeholder={t('Tanlang…')}
              value={form.groupId}
              onChange={(v) => setForm({ ...form, groupId: v, amount: initial ? form.amount : priceOf(v) })}
              invalid={!!errors.groupId}
              describedBy={errors.groupId ? 'p-group-error' : undefined}
              options={groupOptions.map((g) => ({ value: g.id, label: g.name }))}
            />
          </FormField>
          <FormField id="p-amount" label={t('Summa, soʻm')} required error={errors.amount}>
            <Input
              inputMode="numeric"
              className="tabular-nums"
              value={form.amount ? plain(form.amount) : ''}
              onChange={(e) => setForm({ ...form, amount: Number(digits(e.target.value)) || 0 })}
              {...fieldAria('p-amount', errors.amount)}
            />
          </FormField>
        </div>
        <FormField id="p-status" label={t('Holat')}>
          <SimpleSelect
            id="p-status"
            value={form.status}
            onChange={(v) => {
              const status = v as PaymentStatus;
              setForm({ ...form, status, paidDate: status === 'tolangan' ? form.paidDate ?? today() : null });
            }}
            options={STATUSES.map((s) => ({ value: s, label: t(PAYMENT_STATUS_LABEL[s]) }))}
          />
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="p-paid" label={t('Toʻlangan sana')} description={!paid ? t('Holat «Toʻlangan» boʻlganda kiritiladi') : undefined}>
            <DatePicker
              id="p-paid"
              disabled={!paid}
              describedBy={!paid ? 'p-paid-desc' : undefined}
              value={form.paidDate}
              placeholder="—"
              onChange={(v) =>
                setForm({
                  ...form,
                  paidDate: v,
                  nextPaymentDate: !initial ? addMonthsISO(v, 1) : form.nextPaymentDate,
                })
              }
            />
          </FormField>
          <FormField id="p-next" label={paid ? t('Keyingi toʻlov sanasi') : t('Toʻlov muddati')} required error={errors.nextPaymentDate}>
            <DatePicker
              id="p-next"
              value={form.nextPaymentDate || null}
              invalid={!!errors.nextPaymentDate}
              describedBy={errors.nextPaymentDate ? 'p-next-error' : undefined}
              onChange={(v) => setForm({ ...form, nextPaymentDate: v })}
            />
          </FormField>
        </div>
        <FormField id="p-note" label={t('Izoh')} optional>
          <Input
            placeholder={t('Masalan: naqd, Click, chegirma')}
            value={form.note ?? ''}
            onChange={(e) => setForm({ ...form, note: e.target.value || undefined })}
            {...fieldAria('p-note')}
          />
        </FormField>
        {serverError && <FormError title={serverError} />}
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
  if (!admin.data || !payments.data) return <TableTabSkeleton metrics />;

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
  const total = (ps: Payment[]) => ps.reduce((sum, p) => sum + p.amount, 0);
  const month = today().slice(0, 7);
  const monthPaid = of('tolangan').filter((p) => p.paidDate?.startsWith(month));

  const summary: Array<{ status: PaymentStatus; label: string; value: number; note: string }> = [
    { status: 'kechikkan', label: t('Kechikkan'), value: total(of('kechikkan')), note: t('{n} ta toʻlov, muddati oʻtgan', { n: of('kechikkan').length }) },
    { status: 'kutilmoqda', label: t('Kutilmoqda'), value: total(of('kutilmoqda')), note: t('{n} ta toʻlov', { n: of('kutilmoqda').length }) },
    { status: 'tolangan', label: t('Shu oy toʻlangan'), value: total(monthPaid), note: t('{n} ta toʻlov', { n: monthPaid.length }) },
  ];

  const openDialog = (p: Payment | 'new') => {
    setDialogKey((k) => k + 1);
    setEditing(p);
  };

  const markPaid = async (p: Payment) => {
    try {
      await api.payments.markPaid(p.id);
      notify(t('{name}: toʻlov qabul qilindi', { name: lookup.studentName(p.studentId) }));
      payments.reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  const actions = (p: Payment, name: string) => (
    <div className="flex items-center justify-end gap-1">
      {p.status !== 'tolangan' && (
        <Button size="sm" variant="outline" aria-label={t('{name}: toʻlandi deb belgilash', { name })} onClick={() => markPaid(p)}>
          <Check data-icon="inline-start" />{' '}{t('Toʻlandi')}
        </Button>
      )}
      <Button variant="ghost" size="icon-sm" aria-label={t('{name} toʻlovini tahrirlash', { name })} onClick={() => openDialog(p)}>
        <Pencil />
      </Button>
    </div>
  );

  return (
    <div>
      <PageHeader
        title={t('Toʻlovlar')}
        subtitle={t('Summa, toʻlangan va keyingi toʻlov sanalari, holat.')}
        actions={
          <Button onClick={() => openDialog('new')}>
            <Plus data-icon="inline-start" />{' '}{t('Toʻlov qoʻshish')}
          </Button>
        }
      />

      {/* Xulosa: har bir karta roʻyxatni shu holat boʻyicha filtrlaydi */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {summary.map((c) => {
          const on = status === c.status;
          return (
            <button
              key={c.status}
              type="button"
              onClick={() => setStatus(on ? ALL : c.status)}
              aria-pressed={on}
              className={cn(
                'rounded-xl bg-card p-4 text-left shadow-xs ring-1 ring-foreground/10 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 md:p-5',
                on && 'ring-2 ring-primary',
              )}
            >
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <span aria-hidden className={cn('size-2 rounded-full', PAY_DOT[c.status])} />
                {c.label}
              </span>
              <span
                className={cn(
                  'mt-1.5 block text-2xl font-semibold tabular-nums',
                  c.status === 'kechikkan' && c.value > 0 && 'text-destructive',
                )}
              >
                {money(c.value)}
              </span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{c.note}</span>
              <span className={cn('mt-2 block text-xs font-medium', !on && 'text-muted-foreground')}>
                {on ? t('Filtr yoqilgan, olib tashlash uchun bosing') : t('Roʻyxatda koʻrsatish')}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_180px] sm:items-end">
        <div className="grid gap-1.5">
          <Label htmlFor="pay-q">{t('Qidirish')}</Label>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="pay-q" type="search" placeholder={t('Oʻquvchi ismi')} className="pl-8" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="pay-status">{t('Holat')}</Label>
          <SimpleSelect
            id="pay-status"
            value={status}
            onChange={(v) => setStatus(v as PaymentStatus | typeof ALL)}
            options={[{ value: ALL, label: t('Barchasi') }, ...STATUSES.map((s) => ({ value: s, label: t(PAYMENT_STATUS_LABEL[s]) }))]}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="pay-group">{t('Guruh')}</Label>
          <SimpleSelect
            id="pay-group"
            value={groupId}
            onChange={setGroupId}
            options={[{ value: ALL, label: t('Barchasi') }, ...admin.data.groups.map((g) => ({ value: g.id, label: g.name }))]}
          />
        </div>
      </div>
      <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">{t('{n} ta toʻlov', { n: list.length })}</p>

      {list.length === 0 ? (
        <Empty
          title={filtered ? t('Mos toʻlov yoʻq') : t('Hali toʻlov yoʻq')}
          description={filtered ? t('Qidiruv yoki filtrlarni oʻzgartiring.') : t('Birinchi toʻlovni «Toʻlov qoʻshish» tugmasi orqali kiriting.')}
          action={
            filtered && (
              <Button
                variant="outline"
                onClick={() => {
                  setQ('');
                  setStatus(ALL);
                  setGroupId(ALL);
                }}
              >
                {t('Filtrlarni tozalash')}
              </Button>
            )
          }
        />
      ) : (
        <Card className="gap-0 py-0">
          {/* Telefonda: roʻyxat */}
          <ul className="divide-y lg:hidden">
            {rows.map(({ id, payment: p, name, group }) => (
              <li key={id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{name}</p>
                    <p className="text-sm text-muted-foreground">{group}</p>
                  </div>
                  <PaymentBadge status={p.status} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-muted-foreground">{t('Summa')}</dt><dd className="font-medium tabular-nums">{plain(p.amount)}</dd></div>
                  <div><dt className="text-muted-foreground">{t('Toʻlangan sana')}</dt><dd className="font-medium tabular-nums">{formatDate(p.paidDate)}</dd></div>
                  <div>
                    <dt className="text-muted-foreground">{p.status === 'tolangan' ? t('Keyingi') : t('Muddat')}</dt>
                    <dd className={cn('font-medium tabular-nums', p.status === 'kechikkan' && 'text-destructive')}>{formatDate(p.nextPaymentDate)}</dd>
                  </div>
                </dl>
                <div className="mt-3">{actions(p, name)}</div>
              </li>
            ))}
          </ul>

          {/* Katta ekranda: jadval */}
          <div className="hidden lg:block">
            <Table aria-label={t('Toʻlovlar roʻyxati')}>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">{t('Oʻquvchi')}</TableHead>
                  <TableHead>{t('Guruh')}</TableHead>
                  <TableHead className="text-right">{t('Summa')}</TableHead>
                  <TableHead>{t('Toʻlangan sana')}</TableHead>
                  <TableHead>{t('Keyingi toʻlov / muddat')}</TableHead>
                  <TableHead>{t('Holat')}</TableHead>
                  <TableHead className="pr-4"><span className="sr-only">{t('Amallar')}</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="pl-4">
                      <span className="block font-medium">{r.name}</span>
                      {r.payment.note && <span className="block text-xs text-muted-foreground">{r.payment.note}</span>}
                    </TableCell>
                    <TableCell className="tabular-nums">{r.group}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(r.payment.amount)}</TableCell>
                    <TableCell className="tabular-nums">{formatDate(r.payment.paidDate)}</TableCell>
                    <TableCell className={cn('tabular-nums', r.payment.status === 'kechikkan' && 'font-medium text-destructive')}>
                      {formatDate(r.payment.nextPaymentDate)}
                    </TableCell>
                    <TableCell><PaymentBadge status={r.payment.status} /></TableCell>
                    <TableCell className="pr-4">{actions(r.payment, r.name)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {list.length > limit && (
            <div className="border-t p-4 text-center">
              <Button variant="outline" onClick={() => setLimit((l) => l + 40)}>
                {t('Yana {n} tasini koʻrsatish', { n: Math.min(40, list.length - limit) })}
              </Button>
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
