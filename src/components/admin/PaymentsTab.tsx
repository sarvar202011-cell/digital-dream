import { useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Payment, PaymentPayload, PaymentStatus } from '../../types';
import { addMonthsISO, formatDate, today } from '../../utils/date';
import { cn, errorMessage, money, PAYMENT_STATUS_LABEL } from '../../utils/format';
import { Button, Card, Empty, ErrorBox, Field, inputCls, Loading, Modal, PageHeader, PaymentBadge, useConfirm } from '../ui';
import { useAdminData, type AdminData } from './useAdminData';

const STATUSES: PaymentStatus[] = ['tolangan', 'kutilmoqda', 'kechikkan'];
const ORDER: Record<PaymentStatus, number> = { kechikkan: 0, kutilmoqda: 1, tolangan: 2 };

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

  const studentGroups = groupsOf(form.studentId);
  const groupOptions = studentGroups.length ? studentGroups : data.groups;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (initial) await api.payments.update(initial.id, form);
      else await api.payments.create(form);
      notify(initial ? 'Toʻlov yangilandi' : 'Toʻlov qoʻshildi');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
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
        <Field label="Summa (soʻm)">
          <input id="pay-amount" type="number" min={1000} step={1000} inputMode="numeric" className={inputCls} value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} required />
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
        <Field label="Toʻlangan sana">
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
      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel}>Bekor qilish</Button>
        <Button type="submit" loading={busy}>{initial ? 'Saqlash' : 'Toʻlov qoʻshish'}</Button>
      </div>
    </form>
  );
}

/** Toʻlovlar: roʻyxat, filtr, yangi toʻlov, holatni yangilash. */
export function PaymentsTab() {
  const admin = useAdminData();
  const payments = useApi(() => api.payments.list());
  const notify = useToast();
  const confirm = useConfirm();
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

  const sum = (s: PaymentStatus) => all.filter((p) => p.status === s).reduce((t, p) => t + p.amount, 0);
  const cnt = (s: PaymentStatus) => all.filter((p) => p.status === s).length;
  const month = today().slice(0, 7);
  const monthPaid = all.filter((p) => p.status === 'tolangan' && p.paidDate?.startsWith(month));

  const run = async (action: () => Promise<unknown>, ok: string) => {
    try {
      await action();
      notify(ok);
      payments.reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  return (
    <div>
      {confirm.element}
      <PageHeader title="Toʻlovlar" subtitle="Summa, toʻlangan va keyingi toʻlov sanalari, holat" actions={<Button onClick={() => setEditing('new')}>+ Yangi toʻlov</Button>} />

      {/* Xulosa */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Shu oy toʻlangan', value: money(monthPaid.reduce((t, p) => t + p.amount, 0)), note: `${monthPaid.length} ta toʻlov`, cls: 'border-emerald-200 bg-emerald-50', f: 'tolangan' as const },
          { label: 'Kutilmoqda', value: money(sum('kutilmoqda')), note: `${cnt('kutilmoqda')} ta toʻlov`, cls: 'border-amber-200 bg-amber-50', f: 'kutilmoqda' as const },
          { label: 'Kechikkan (qarzdorlik)', value: money(sum('kechikkan')), note: `${cnt('kechikkan')} ta toʻlov`, cls: 'border-red-200 bg-red-50', f: 'kechikkan' as const },
        ].map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => setStatus(status === c.f ? '' : c.f)}
            aria-pressed={status === c.f}
            className={cn('rounded-2xl border p-4 text-left transition', c.cls, status === c.f && 'ring-2 ring-brand-600')}
          >
            <p className="text-sm text-slate-600">{c.label}</p>
            <p className="mt-1 text-xl font-bold">{c.value}</p>
            <p className="text-sm text-slate-500">{c.note}</p>
          </button>
        ))}
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_180px_180px]">
        <input id="pay-search" type="search" className={inputCls} placeholder="Oʻquvchi ismi…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Qidirish" />
        <select id="pay-filter-status" className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as PaymentStatus | '')} aria-label="Holat">
          <option value="">Barcha holatlar</option>
          {STATUSES.map((s) => <option key={s} value={s}>{PAYMENT_STATUS_LABEL[s]}</option>)}
        </select>
        <select id="pay-filter-group" className={inputCls} value={groupId} onChange={(e) => setGroupId(e.target.value)} aria-label="Guruh">
          <option value="">Barcha guruhlar</option>
          {admin.data.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </div>

      {list.length === 0 ? (
        <Empty>Toʻlov topilmadi.</Empty>
      ) : (
        <Card className="overflow-hidden">
          {/* Telefonda: kartochkalar */}
          <ul className="divide-y divide-slate-100 lg:hidden">
            {list.slice(0, limit).map((p) => (
              <li key={p.id} className={cn('p-4', p.status === 'kechikkan' && 'bg-red-50/50')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{lookup.studentName(p.studentId)}</p>
                    <p className="text-sm text-slate-500">{lookup.groupName(p.groupId)}</p>
                  </div>
                  <PaymentBadge status={p.status} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-slate-500">Summa</dt><dd className="font-semibold tabular-nums">{money(p.amount).replace(' soʻm', '')}</dd></div>
                  <div><dt className="text-slate-500">Toʻlangan</dt><dd className="font-medium">{formatDate(p.paidDate)}</dd></div>
                  <div><dt className="text-slate-500">{p.status === 'tolangan' ? 'Keyingi' : 'Muddat'}</dt><dd className="font-medium">{formatDate(p.nextPaymentDate)}</dd></div>
                </dl>
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.status !== 'tolangan' && (
                    <Button size="sm" onClick={() => run(() => api.payments.markPaid(p.id), 'Toʻlov qabul qilindi')}>Toʻlandi</Button>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => setEditing(p)}>Tahrirlash</Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={async () => {
                      if (await confirm.ask('Bu toʻlov yozuvi oʻchirilsinmi?')) run(() => api.payments.remove(p.id), 'Toʻlov oʻchirildi');
                    }}
                  >
                    Oʻchirish
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          {/* Katta ekranda: jadval */}
          <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[860px] text-left text-[15px]">
            <thead className="bg-slate-50 text-[13px] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Oʻquvchi</th>
                <th className="px-4 py-3 font-medium">Guruh</th>
                <th className="px-4 py-3 text-right font-medium">Summa</th>
                <th className="px-4 py-3 font-medium">Toʻlangan sana</th>
                <th className="px-4 py-3 font-medium">Keyingi toʻlov</th>
                <th className="px-4 py-3 font-medium">Holat</th>
                <th className="px-4 py-3 text-right font-medium">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.slice(0, limit).map((p) => (
                <tr key={p.id} className={cn(p.status === 'kechikkan' && 'bg-red-50/40')}>
                  <td className="px-4 py-3 font-medium">{lookup.studentName(p.studentId)}</td>
                  <td className="px-4 py-3">{lookup.groupName(p.groupId)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">{money(p.amount)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(p.paidDate)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(p.nextPaymentDate)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <PaymentBadge status={p.status} />
                      <select
                        id={`status-${p.id}`}
                        aria-label="Holatni oʻzgartirish"
                        className="min-h-9 rounded-lg border border-slate-200 bg-card px-1 text-sm"
                        value={p.status}
                        onChange={(e) => run(() => api.payments.update(p.id, { status: e.target.value as PaymentStatus }), 'Holat yangilandi')}
                      >
                        {STATUSES.map((s) => <option key={s} value={s}>{PAYMENT_STATUS_LABEL[s]}</option>)}
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {p.status !== 'tolangan' && (
                        <Button size="sm" onClick={() => run(() => api.payments.markPaid(p.id), 'Toʻlov qabul qilindi')}>Toʻlandi</Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => setEditing(p)}>Tahrirlash</Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-700 hover:bg-red-50"
                        aria-label="Oʻchirish"
                        onClick={async () => {
                          if (await confirm.ask('Bu toʻlov yozuvi oʻchirilsinmi?')) run(() => api.payments.remove(p.id), 'Toʻlov oʻchirildi');
                        }}
                      >
                        ×
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          {list.length > limit && (
            <div className="border-t border-slate-100 p-4 text-center">
              <Button variant="secondary" onClick={() => setLimit((l) => l + 40)}>Yana koʻrsatish ({list.length - limit})</Button>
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
