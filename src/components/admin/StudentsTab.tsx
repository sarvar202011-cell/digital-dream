import { useMemo, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Group, PaymentStatus, User } from '../../types';
import { formatDate } from '../../utils/date';
import { cn, errorMessage, PAYMENT_STATUS_LABEL } from '../../utils/format';
import { Badge, Button, Card, Empty, ErrorBox, Field, inputCls, Loading, Modal, PageHeader, PaymentBadge, useConfirm } from '../ui';
import { useAdminData } from './useAdminData';

/* ---------- Yangi oʻquvchi formasi ---------- */
function StudentForm({ groups, onSaved, onCancel }: { groups: Group[]; onSaved: () => void; onCancel: () => void }) {
  const notify = useToast();
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', password: '', groupId: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.students.create({
        fullName: form.fullName, phone: form.phone, email: form.email || undefined,
        password: form.password || undefined, groupId: form.groupId || undefined,
      });
      notify('Oʻquvchi qoʻshildi');
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Ism-familiya">
        <input id="st-name" className={inputCls} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Telefon raqami">
          <input id="st-phone" type="tel" className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+998 90 123 45 67" required />
        </Field>
        <Field label="Email (ixtiyoriy)">
          <input id="st-email" type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
      </div>
      <Field label="Kabinet paroli" hint="Boʻsh qoldirilsa: 1234">
        <input id="st-pass" type="password" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" />
      </Field>
      <Field label="Guruh (ixtiyoriy)">
        <select id="st-group" className={inputCls} value={form.groupId} onChange={(e) => setForm({ ...form, groupId: e.target.value })}>
          <option value="">Hozircha guruhsiz</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </Field>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel}>Bekor qilish</Button>
        <Button type="submit" loading={busy}>Qoʻshish</Button>
      </div>
    </form>
  );
}

const STATUS_ORDER: PaymentStatus[] = ['kechikkan', 'kutilmoqda', 'tolangan'];

/** Oʻquvchilar roʻyxati: qidirish, guruh va toʻlov holati boʻyicha filtrlash. */
export function StudentsTab() {
  const { data, loading, error, reload, lookup } = useAdminData();
  const payments = useApi(() => api.payments.list());
  const notify = useToast();
  const confirm = useConfirm();
  const [q, setQ] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | ''>('');
  const [adding, setAdding] = useState(false);
  const [assign, setAssign] = useState<{ student: User; groupId: string } | null>(null);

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
  const list = data.students.filter((s) => {
    const gs = lookup.groupsOf(s.id);
    if (needle && !(s.fullName.toLowerCase().includes(needle) || s.phone.replace(/\s/g, '').includes(needle.replace(/\s/g, '')))) return false;
    if (groupFilter === 'none' && gs.length) return false;
    if (groupFilter && groupFilter !== 'none' && !gs.some((g) => g.id === groupFilter)) return false;
    if (statusFilter && statusOf.get(s.id) !== statusFilter) return false;
    return true;
  });

  const removeStudent = async (s: User) => {
    if (!(await confirm.ask(`${s.fullName} butunlay oʻchirilsinmi? Uning toʻlov va davomat yozuvlari ham oʻchadi.`))) return;
    try {
      await api.students.remove(s.id);
      notify('Oʻquvchi oʻchirildi');
      reload();
      payments.reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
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

  return (
    <div>
      {confirm.element}
      <PageHeader title="Oʻquvchilar" subtitle={`Jami ${data.students.length} nafar`} actions={<Button onClick={() => setAdding(true)}>+ Yangi oʻquvchi</Button>} />

      <div className="mb-5 grid gap-2 sm:grid-cols-[minmax(0,1fr)_200px_200px]">
        <input id="students-search" type="search" className={inputCls} placeholder="Ism yoki telefon raqami…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Qidirish" />
        <select id="students-group" className={inputCls} value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} aria-label="Guruh boʻyicha">
          <option value="">Barcha guruhlar</option>
          <option value="none">Guruhsizlar</option>
          {data.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select id="students-status" className={inputCls} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as PaymentStatus | '')} aria-label="Toʻlov holati boʻyicha">
          <option value="">Har qanday toʻlov holati</option>
          {STATUS_ORDER.map((s) => <option key={s} value={s}>{PAYMENT_STATUS_LABEL[s]}</option>)}
        </select>
      </div>
      <p className="mb-3 text-sm text-slate-500">{list.length} ta natija</p>

      {list.length === 0 ? (
        <Empty>Filtr boʻyicha oʻquvchi topilmadi.</Empty>
      ) : (
        <Card className="overflow-hidden">
          {/* Katta ekranda jadval, kichik ekranda kartochkalar */}
          <table className="hidden w-full text-left text-[15px] md:table">
            <thead className="bg-slate-50 text-[13px] text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Oʻquvchi</th>
                <th className="px-5 py-3 font-medium">Telefon</th>
                <th className="px-5 py-3 font-medium">Guruhlar</th>
                <th className="px-5 py-3 font-medium">Toʻlov</th>
                <th className="px-5 py-3 text-right font-medium">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3">
                    <p className="font-medium">{s.fullName}</p>
                    <p className="text-[13px] text-slate-500">Qoʻshilgan: {formatDate(s.createdAt)}</p>
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap">{s.phone}</td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-1">
                      {lookup.groupsOf(s.id).map((g) => <Badge key={g.id} tone="blue">{g.name}</Badge>)}
                      {lookup.groupsOf(s.id).length === 0 && <span className="text-slate-400">—</span>}
                    </div>
                  </td>
                  <td className="px-5 py-3">{statusOf.get(s.id) ? <PaymentBadge status={statusOf.get(s.id)!} /> : <span className="text-slate-400">—</span>}</td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setAssign({ student: s, groupId: '' })}>Guruhga</Button>
                      <Button size="sm" variant="danger" onClick={() => removeStudent(s)}>Oʻchirish</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y divide-slate-100 md:hidden">
            {list.map((s) => (
              <li key={s.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{s.fullName}</p>
                    <p className="text-sm text-slate-500">{s.phone}</p>
                  </div>
                  {statusOf.get(s.id) && <PaymentBadge status={statusOf.get(s.id)!} />}
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {lookup.groupsOf(s.id).map((g) => <Badge key={g.id} tone="blue">{g.name}</Badge>)}
                </div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setAssign({ student: s, groupId: '' })}>Guruhga qoʻshish</Button>
                  <Button size="sm" variant="danger" onClick={() => removeStudent(s)}>Oʻchirish</Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Modal open={adding} title="Yangi oʻquvchi" onClose={() => setAdding(false)}>
        {adding && <StudentForm groups={data.groups} onCancel={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
      </Modal>

      <Modal open={!!assign} title="Guruhga qoʻshish" onClose={() => setAssign(null)}>
        {assign && (
          <div className="space-y-4">
            <p className="text-slate-700"><b>{assign.student.fullName}</b> qaysi guruhga qoʻshilsin?</p>
            <div className="grid gap-2">
              {data.groups.map((g) => {
                const already = g.studentIds.includes(assign.student.id);
                return (
                  <label
                    key={g.id}
                    className={cn(
                      'flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2',
                      assign.groupId === g.id ? 'border-brand-600 bg-brand-50' : 'border-slate-200',
                      already && 'cursor-not-allowed opacity-50',
                    )}
                  >
                    <input type="radio" name="assign-group" value={g.id} disabled={already} checked={assign.groupId === g.id} onChange={() => setAssign({ ...assign, groupId: g.id })} />
                    <span className="font-medium">{g.name}</span>
                    <span className="text-sm text-slate-500">{lookup.course(g.courseId)?.title}{already ? ' · allaqachon aʼzo' : ''}</span>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setAssign(null)}>Bekor qilish</Button>
              <Button disabled={!assign.groupId} onClick={saveAssign}>Qoʻshish</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
