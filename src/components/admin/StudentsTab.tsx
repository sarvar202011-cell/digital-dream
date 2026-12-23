import { useMemo, useState, type FormEvent } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Group, PaymentStatus, User } from '../../types';
import { formatDate } from '../../utils/date';
import { cn, errorMessage, PAYMENT_STATUS_LABEL } from '../../utils/format';
import {
  Badge, Button, Card, Empty, ErrorBox, Field, Icon, ICON, IconButton, inputCls, Loading, Modal, PageHeader, PaymentBadge, useConfirm,
} from '../ui';
import { useAdminData } from './useAdminData';

const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('');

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
        <input id="st-name" className={inputCls} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} autoComplete="off" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Telefon raqami">
          <input id="st-phone" type="tel" className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+998 90 123 45 67" required />
        </Field>
        <Field label="Email (ixtiyoriy)">
          <input id="st-email" type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
      </div>
      <Field label="Kabinet paroli" hint="Boʻsh qoldirilsa, parol 1234 boʻladi. Oʻquvchi uni kabinetda kirish uchun ishlatadi.">
        <input id="st-pass" type="password" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" />
      </Field>
      <Field label="Guruh (ixtiyoriy)">
        <select id="st-group" className={inputCls} value={form.groupId} onChange={(e) => setForm({ ...form, groupId: e.target.value })}>
          <option value="">Hozircha guruhsiz</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </Field>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{error}</p>}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="secondary" onClick={onCancel}>Bekor qilish</Button>
        <Button type="submit" loading={busy}>Oʻquvchini qoʻshish</Button>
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
  const filtered = Boolean(q || groupFilter || statusFilter);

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

  const groupsCell = (s: User) => {
    const gs = lookup.groupsOf(s.id);
    return gs.length ? (
      <div className="flex flex-wrap gap-1">{gs.map((g) => <Badge key={g.id} tone="blue">{g.name}</Badge>)}</div>
    ) : (
      <span className="text-sm text-muted">Guruhsiz</span>
    );
  };

  const rowActions = (s: User) => (
    <>
      <Button size="sm" variant="secondary" onClick={() => setAssign({ student: s, groupId: '' })} aria-label={`Guruhga qoʻshish: ${s.fullName}`}>
        Guruhga qoʻshish
      </Button>
      <IconButton tone="danger" label={`Oʻchirish: ${s.fullName}`} onClick={() => removeStudent(s)}>
        <Icon path={ICON.trash} className="size-[18px]" />
      </IconButton>
    </>
  );

  return (
    <div>
      {confirm.element}
      <PageHeader
        title="Oʻquvchilar"
        subtitle={`Jami ${data.students.length} nafar oʻquvchi.`}
        actions={
          <Button onClick={() => setAdding(true)}>
            <Icon path={ICON.plus} className="size-[18px]" />
            Oʻquvchi qoʻshish
          </Button>
        }
      />

      <div className="mb-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_200px]">
        <Field label="Qidirish">
          <input id="students-search" type="search" className={inputCls} placeholder="Ism yoki telefon raqami" value={q} onChange={(e) => setQ(e.target.value)} />
        </Field>
        <Field label="Guruh">
          <select id="students-group" className={inputCls} value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
            <option value="">Barchasi</option>
            <option value="none">Guruhsizlar</option>
            {data.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
        <Field label="Toʻlov holati">
          <select id="students-status" className={inputCls} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as PaymentStatus | '')}>
            <option value="">Barchasi</option>
            {STATUS_ORDER.map((s) => <option key={s} value={s}>{PAYMENT_STATUS_LABEL[s]}</option>)}
          </select>
        </Field>
      </div>
      <p className="mb-3 text-sm text-muted" aria-live="polite">{filtered ? `${list.length} ta natija` : `${list.length} nafar`}</p>

      {list.length === 0 ? (
        <Empty
          action={filtered && (
            <Button variant="secondary" onClick={() => { setQ(''); setGroupFilter(''); setStatusFilter(''); }}>Filtrlarni tozalash</Button>
          )}
        >
          Bu shartlarga mos oʻquvchi yoʻq.
        </Empty>
      ) : (
        <Card className="overflow-hidden">
          {/* Katta ekranda jadval, kichik ekranda roʻyxat */}
          <table className="hidden w-full text-left text-[15px] md:table">
            <caption className="sr-only">Oʻquvchilar roʻyxati</caption>
            <thead className="border-b border-line bg-paper text-[13px] text-muted">
              <tr>
                <th scope="col" className="px-5 py-2.5 font-medium">Oʻquvchi</th>
                <th scope="col" className="px-5 py-2.5 font-medium">Telefon</th>
                <th scope="col" className="px-5 py-2.5 font-medium">Guruhlar</th>
                <th scope="col" className="px-5 py-2.5 font-medium">Toʻlov holati</th>
                <th scope="col" className="px-5 py-2.5"><span className="sr-only">Amallar</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((s) => (
                <tr key={s.id} className="hover:bg-paper/60">
                  <th scope="row" className="px-5 py-2.5 text-left font-normal">
                    <span className="flex items-center gap-3">
                      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-[13px] font-semibold text-brand-700">
                        {initials(s.fullName)}
                      </span>
                      <span>
                        <span className="block font-medium">{s.fullName}</span>
                        <span className="num block text-[13px] text-muted">Qoʻshilgan: {formatDate(s.createdAt)}</span>
                      </span>
                    </span>
                  </th>
                  <td className="num px-5 py-2.5 whitespace-nowrap">{s.phone}</td>
                  <td className="px-5 py-2.5">{groupsCell(s)}</td>
                  <td className="px-5 py-2.5">
                    {statusOf.get(s.id) ? <PaymentBadge status={statusOf.get(s.id)!} /> : <span className="text-sm text-muted">Toʻlov yoʻq</span>}
                  </td>
                  <td className="px-5 py-2">
                    <div className="flex items-center justify-end gap-1">{rowActions(s)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y divide-line md:hidden">
            {list.map((s) => (
              <li key={s.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{s.fullName}</p>
                    <p className="num text-sm text-muted">{s.phone}</p>
                  </div>
                  {statusOf.get(s.id) && <PaymentBadge status={statusOf.get(s.id)!} />}
                </div>
                <div className="mt-2">{groupsCell(s)}</div>
                <div className="mt-3 flex items-center justify-end gap-1">{rowActions(s)}</div>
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
            <fieldset>
              <legend className="mb-3 text-ink"><b>{assign.student.fullName}</b> qaysi guruhga qoʻshilsin?</legend>
              <div className="grid gap-2">
                {data.groups.map((g) => {
                  const already = g.studentIds.includes(assign.student.id);
                  const course = lookup.course(g.courseId);
                  return (
                    <label
                      key={g.id}
                      className={cn(
                        'flex min-h-12 items-center gap-3 rounded-[10px] border px-4 py-2',
                        already ? 'cursor-not-allowed border-line bg-paper' : 'cursor-pointer hover:border-brand-300',
                        !already && (assign.groupId === g.id ? 'border-brand-600 bg-brand-50' : 'border-line'),
                      )}
                    >
                      <input
                        type="radio"
                        name="assign-group"
                        value={g.id}
                        disabled={already}
                        checked={assign.groupId === g.id}
                        onChange={() => setAssign({ ...assign, groupId: g.id })}
                        className="size-4 accent-brand-600"
                      />
                      <span aria-hidden className="h-6 w-1 shrink-0 rounded-full" style={{ background: course?.color }} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{g.name}</span>
                        <span className="block text-sm text-muted">{course?.title}</span>
                      </span>
                      {already && <Badge tone="slate">Aʼzo</Badge>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="secondary" onClick={() => setAssign(null)}>Bekor qilish</Button>
              <Button disabled={!assign.groupId} onClick={saveAssign}>Guruhga qoʻshish</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
