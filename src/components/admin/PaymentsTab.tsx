import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Payment, PaymentPayload, PaymentStatus } from '../../types';
import { addMonthsISO, formatDate, today } from '../../utils/date';
import { cn, errorMessage, money, PAYMENT_STATUS_LABEL } from '../../utils/format';
import {
  Button, Card, Empty, ErrorBox, Field, Icon, ICON, IconButton, inputCls, Loading, Modal, PageHeader, PaymentBadge,
} from '../ui';
import { useAdminData, type AdminData } from './useAdminData';

const STATUSES: PaymentStatus[] = ['tolangan', 'kutilmoqda', 'kechikkan'];
const ORDER: Record<PaymentStatus, number> = { kechikkan: 0, kutilmoqda: 1, tolangan: 2 };
const DOT: Record<PaymentStatus, string> = { kechikkan: 'bg-margin', kutilmoqda: 'bg-amber-400', tolangan: 'bg-[#047857]' };

/* ---------- Toʻlov qoʻshish / tahrirlash formasi ---------- */
function PaymentForm({ data, initial, onSaved, onCancel }: {
  data: AdminData; initial: Payment | null; onSaved: () => void; onCancel: () => void;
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
      studentId: firstStudent?.id ?? '', groupId: gid, amount: priceOf(gid),
      paidDate: today(), nextPaymentDate: addMonthsISO(today(), 1), status: 'tolangan',
    };
  });
  const [error, setError] = useState<string | null>(null);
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
    setBusy(true);
    setError(null);
    try {
      if (initial) await api.payments.update(initial.id, form);
      else await api.payments.create(form);
      notify(initial ? 'Oʻzgarishlar saqlandi' : 'Toʻlov qoʻshildi');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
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
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Oʻquvchi">
        <select
          id="pay-student"
          className={inputCls}
          value={form.studentId}
          onChange={(e) => {
            const gid = groupsOf(e.target.value)[0]?.id ?? form.groupId;
            setForm({ ...form, studentId: e.target.value, groupId: gid, amount: initial ? form.amount : priceOf(gid) });
          }}
        >
          {data.students.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Guruh">
          <select id="pay-group" className={inputCls} value={form.groupId} onChange={(e) => setForm({ ...form, groupId: e.target.value, amount: initial ? form.amount : priceOf(e.target.value) })} required>
            <option value="" disabled>Tanlang…</option>
            {groupOptions.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
        <Field label="Summa, soʻm">
          <input id="pay-amount" type="number" min={1000} step={1000} inputMode="numeric" className={cn(inputCls, 'num')} value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} required />
        </Field>
      </div>
      <Field label="Holat">
        <select
          id="pay-status"
          className={inputCls}
          value={form.status}
          onChange={(e) => {
            const status = e.target.value as PaymentStatus;
            setForm({ ...form, status, paidDate: status === 'tolangan' ? form.paidDate ?? today() : null });
          }}
        >
          {STATUSES.map((s) => <option key={s} value={s}>{PAYMENT_STATUS_LABEL[s]}</option>)}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Toʻlangan sana" hint={form.status !== 'tolangan' ? 'Holat «Toʻlangan» boʻlganda kiritiladi' : undefined}>
          <input
            id="pay-paid"
            type="date"
            className={inputCls}
            value={form.paidDate ?? ''}
            disabled={form.status !== 'tolangan'}
            onChange={(e) => setForm({ ...form, paidDate: e.target.value || null, nextPaymentDate: !initial && e.target.value ? addMonthsISO(e.target.value, 1) : form.nextPaymentDate })}
          />
        </Field>
        <Field label={form.status === 'tolangan' ? 'Keyingi toʻlov sanasi' : 'Toʻlov muddati'}>
          <input id="pay-next" type="date" className={inputCls} value={form.nextPaymentDate} onChange={(e) => setForm({ ...form, nextPaymentDate: e.target.value })} required />
        </Field>
      </div>
      <Field label="Izoh (ixtiyoriy)">
        <input id="pay-note" className={inputCls} value={form.note ?? ''} onChange={(e) => setForm({ ...form, note: e.target.value || undefined })} placeholder="Masalan: naqd, Click, chegirma" />
      </Field>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        {initial ? (
          confirmDelete ? (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Oʻchirishni tasdiqlash">
              <span className="text-sm font-medium text-margin">Toʻlov yozuvi oʻchirilsinmi?</span>
              <Button size="sm" variant="dangerSolid" onClick={remove} disabled={busy}>Ha, oʻchirish</Button>
              <Button ref={keepRef} size="sm" variant="secondary" onClick={() => setConfirmDelete(false)}>Yoʻq</Button>
            </div>
          ) : (
            <Button ref={deleteRef} size="sm" variant="danger" onClick={() => setConfirmDelete(true)}>
              <Icon path={ICON.trash} className="size-4" />
              Oʻchirish
            </Button>
          )
        ) : <span />}
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={onCancel}>Bekor qilish</Button>
          <Button type="submit" loading={busy && !confirmDelete}>{initial ? 'Saqlash' : 'Toʻlov qoʻshish'}</Button>
        </div>
      </div>
    </form>
  );
}

/** Toʻlovlar: roʻyxat, filtr, yangi toʻlov, holatni yangilash. */
export function PaymentsTab() {
  const admin = useAdminData();
  const payments = useApi(() => api.payments.list());
  const notify = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<PaymentStatus | ''>('');
  const [groupId, setGroupId] = useState('');
  const [editing, setEditing] = useState<Payment | 'new' | null>(null);
  const [limit, setLimit] = useState(40);

  const error = admin.error ?? payments.error;
  if (error) return <ErrorBox message={error} onRetry={() => { admin.reload(); payments.reload(); }} />;
  if (!admin.data || !payments.data) return <Loading />;

  const { lookup } = admin;
  const all = payments.data;
  const needle = q.trim().toLowerCase();
  const list = all
    .filter((p) => (!status || p.status === status) && (!groupId || p.groupId === groupId))
    .filter((p) => !needle || lookup.studentName(p.studentId).toLowerCase().includes(needle))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || (b.paidDate ?? b.nextPaymentDate).localeCompare(a.paidDate ?? a.nextPaymentDate));

  const of = (s: PaymentStatus) => all.filter((p) => p.status === s);
  const total = (ps: Payment[]) => ps.reduce((t, p) => t + p.amount, 0);
  const month = today().slice(0, 7);
  const monthPaid = of('tolangan').filter((p) => p.paidDate?.startsWith(month));

  const summary: Array<{ status: PaymentStatus; label: string; value: number; note: string }> = [
    { status: 'kechikkan', label: 'Kechikkan', value: total(of('kechikkan')), note: `${of('kechikkan').length} ta toʻlov, muddati oʻtgan` },
    { status: 'kutilmoqda', label: 'Kutilmoqda', value: total(of('kutilmoqda')), note: `${of('kutilmoqda').length} ta toʻlov` },
    { status: 'tolangan', label: 'Shu oy toʻlangan', value: total(monthPaid), note: `${monthPaid.length} ta toʻlov` },
  ];

  const markPaid = async (p: Payment) => {
    try {
      await api.payments.markPaid(p.id);
      notify(`${lookup.studentName(p.studentId)}: toʻlov qabul qilindi`);
      payments.reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  const actions = (p: Payment) => {
    const name = lookup.studentName(p.studentId);
    return (
      <>
        {p.status !== 'tolangan' && (
          <Button size="sm" variant="secondary" onClick={() => markPaid(p)} aria-label={`${name}: toʻlandi deb belgilash`}>
            <Icon path={ICON.check} className="size-4" />
            Toʻlandi
          </Button>
        )}
        <IconButton label={`${name} toʻlovini tahrirlash`} onClick={() => setEditing(p)}>
          <Icon path={ICON.edit} className="size-[18px]" />
        </IconButton>
      </>
    );
  };

  return (
    <div>
      <PageHeader
        title="Toʻlovlar"
        subtitle="Summa, toʻlangan va keyingi toʻlov sanalari, holat."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Icon path={ICON.plus} className="size-[18px]" />
            Toʻlov qoʻshish
          </Button>
        }
      />

      {/* Xulosa: har bir katak roʻyxatni shu holat boʻyicha filtrlaydi */}
      <div className="mb-6 grid gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-3">
        {summary.map((c) => {
          const on = status === c.status;
          return (
            <button
              key={c.status}
              type="button"
              onClick={() => setStatus(on ? '' : c.status)}
              aria-pressed={on}
              className={cn(
                'relative p-4 text-left transition-colors md:p-5',
                on ? 'bg-brand-50' : 'bg-card hover:bg-paper',
              )}
            >
              <span className="flex items-center gap-2 text-sm font-medium text-muted">
                <span aria-hidden className={cn('size-2 rounded-full', DOT[c.status])} />
                {c.label}
              </span>
              <span className={cn('num mt-1.5 block font-display text-2xl font-semibold', c.status === 'kechikkan' && c.value > 0 && 'text-margin')}>
                {money(c.value)}
              </span>
              <span className="mt-0.5 block text-sm text-muted">{c.note}</span>
              <span className={cn('mt-2 block text-[13px] font-medium', on ? 'text-brand-700' : 'text-muted')}>
                {on ? 'Filtr yoqilgan, olib tashlash uchun bosing' : 'Roʻyxatda koʻrsatish'}
              </span>
              {on && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-brand-600" />}
            </button>
          );
        })}
      </div>

      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_180px]">
        <Field label="Qidirish">
          <input id="pay-search" type="search" className={inputCls} placeholder="Oʻquvchi ismi" value={q} onChange={(e) => setQ(e.target.value)} />
        </Field>
        <Field label="Holat">
          <select id="pay-filter-status" className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as PaymentStatus | '')}>
            <option value="">Barchasi</option>
            {STATUSES.map((s) => <option key={s} value={s}>{PAYMENT_STATUS_LABEL[s]}</option>)}
          </select>
        </Field>
        <Field label="Guruh">
          <select id="pay-filter-group" className={inputCls} value={groupId} onChange={(e) => setGroupId(e.target.value)}>
            <option value="">Barchasi</option>
            {admin.data.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
      </div>
      <p className="mb-3 text-sm text-muted" aria-live="polite">{list.length} ta toʻlov</p>

      {list.length === 0 ? (
        <Empty
          action={(q || status || groupId) && (
            <Button variant="secondary" onClick={() => { setQ(''); setStatus(''); setGroupId(''); }}>Filtrlarni tozalash</Button>
          )}
        >
          Bu shartlarga mos toʻlov yoʻq.
        </Empty>
      ) : (
        <Card className="overflow-hidden">
          {/* Telefonda: roʻyxat */}
          <ul className="divide-y divide-line lg:hidden">
            {list.slice(0, limit).map((p) => (
              <li key={p.id} className={cn('p-4', p.status === 'kechikkan' && 'bg-red-50/60')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{lookup.studentName(p.studentId)}</p>
                    <p className="text-sm text-muted">{lookup.groupName(p.groupId)}</p>
                  </div>
                  <PaymentBadge status={p.status} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-muted">Summa</dt><dd className="num font-semibold">{money(p.amount).replace(' soʻm', '')}</dd></div>
                  <div><dt className="text-muted">Toʻlangan</dt><dd className="num font-medium">{formatDate(p.paidDate)}</dd></div>
                  <div><dt className="text-muted">{p.status === 'tolangan' ? 'Keyingi' : 'Muddat'}</dt><dd className="num font-medium">{formatDate(p.nextPaymentDate)}</dd></div>
                </dl>
                <div className="mt-3 flex items-center justify-end gap-1">{actions(p)}</div>
              </li>
            ))}
          </ul>

          {/* Katta ekranda: jadval */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[860px] text-left text-[15px]">
              <caption className="sr-only">Toʻlovlar roʻyxati</caption>
              <thead className="border-b border-line bg-paper text-[13px] text-muted">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">Oʻquvchi</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Guruh</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Summa</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Toʻlangan</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Keyingi toʻlov / muddat</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Holat</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium"><span className="sr-only">Amallar</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.slice(0, limit).map((p) => (
                  <tr key={p.id} className={cn(p.status === 'kechikkan' && 'bg-red-50/60')}>
                    <th scope="row" className="px-4 py-2.5 font-medium">
                      {lookup.studentName(p.studentId)}
                      {p.note && <span className="block text-[13px] font-normal text-muted">{p.note}</span>}
                    </th>
                    <td className="px-4 py-2.5">{lookup.groupName(p.groupId)}</td>
                    <td className="num px-4 py-2.5 text-right whitespace-nowrap">{money(p.amount)}</td>
                    <td className="num px-4 py-2.5 whitespace-nowrap">{formatDate(p.paidDate)}</td>
                    <td className={cn('num px-4 py-2.5 whitespace-nowrap', p.status === 'kechikkan' && 'font-semibold text-red-700')}>
                      {formatDate(p.nextPaymentDate)}
                    </td>
                    <td className="px-4 py-2.5"><PaymentBadge status={p.status} /></td>
                    <td className="px-4 py-2">
                      <div className="flex items-center justify-end gap-1">{actions(p)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {list.length > limit && (
            <div className="border-t border-line p-4 text-center">
              <Button variant="secondary" onClick={() => setLimit((l) => l + 40)}>Yana {Math.min(40, list.length - limit)} tasini koʻrsatish</Button>
            </div>
          )}
        </Card>
      )}

      <Modal open={editing !== null} title={editing === 'new' ? 'Yangi toʻlov' : 'Toʻlovni tahrirlash'} onClose={() => setEditing(null)}>
        {editing !== null && (
          <PaymentForm
            data={admin.data}
            initial={editing === 'new' ? null : editing}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              payments.reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
