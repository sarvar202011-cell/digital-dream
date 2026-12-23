import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Application, ApplicationStatus } from '../../types';
import { formatDate } from '../../utils/date';
import { cn, errorMessage } from '../../utils/format';
import { ApplicationBadge, Button, Card, Empty, ErrorBox, Loading, Modal, PageHeader, Segmented, useConfirm } from '../ui';
import { useAdminData } from './useAdminData';

type Filter = ApplicationStatus | 'all';

/** Saytdan kelgan arizalar: koʻrish, guruhga qabul qilish, rad etish. */
export function ApplicationsTab() {
  const admin = useAdminData();
  const apps = useApi(() => api.applications.list());
  const notify = useToast();
  const confirm = useConfirm();
  const [filter, setFilter] = useState<Filter>('yangi');
  const [accepting, setAccepting] = useState<{ app: Application; groupId: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const error = admin.error ?? apps.error;
  if (error) return <ErrorBox message={error} onRetry={() => { admin.reload(); apps.reload(); }} />;
  if (!admin.data || !apps.data) return <Loading />;

  const list = apps.data.filter((a) => filter === 'all' || a.status === filter);
  const count = (s: ApplicationStatus) => apps.data!.filter((a) => a.status === s).length;

  const run = async (action: () => Promise<unknown>, ok: string) => {
    try {
      await action();
      notify(ok);
      apps.reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    }
  };

  const accept = async () => {
    if (!accepting?.groupId) return;
    setBusy(true);
    try {
      const res = await api.applications.accept(accepting.app.id, accepting.groupId);
      notify(`${res.student.fullName} guruhga qoʻshildi`);
      setAccepting(null);
      apps.reload();
      admin.reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {confirm.element}
      <PageHeader title="Arizalar" subtitle="Saytdagi “Kursga yozilish” formasidan kelgan soʻrovlar" />
      <div className="mb-5">
        <Segmented<Filter>
          label="Holat boʻyicha"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'yangi', label: `Yangi (${count('yangi')})` },
            { value: 'qabul_qilindi', label: `Qabul qilingan (${count('qabul_qilindi')})` },
            { value: 'rad_etildi', label: `Rad etilgan (${count('rad_etildi')})` },
            { value: 'all', label: 'Hammasi' },
          ]}
        />
      </div>

      {list.length === 0 ? (
        <Empty>{filter === 'yangi' ? 'Yangi ariza yoʻq.' : 'Ariza topilmadi.'}</Empty>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((a) => {
            const course = admin.lookup.course(a.courseId);
            return (
              <Card key={a.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold">{a.fullName}</p>
                    <p className="text-slate-600">{a.phone}</p>
                  </div>
                  <ApplicationBadge status={a.status} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-[15px]">
                  <div><dt className="text-sm text-slate-500">Kurs</dt><dd className="flex items-center gap-2 font-medium"><span className="size-2 shrink-0 rounded-full" style={{ background: course?.color }} aria-hidden />{course?.title ?? '—'}</dd></div>
                  <div><dt className="text-sm text-slate-500">Sana</dt><dd className="font-medium">{formatDate(a.createdAt)}</dd></div>
                  {a.comment && <div className="col-span-2"><dt className="text-sm text-slate-500">Izoh</dt><dd>{a.comment}</dd></div>}
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  {a.status === 'yangi' && (
                    <>
                      <Button size="sm" onClick={() => setAccepting({ app: a, groupId: admin.data!.groups.find((g) => g.courseId === a.courseId)?.id ?? '' })}>
                        Guruhga qoʻshish
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => run(() => api.applications.setStatus(a.id, 'rad_etildi'), 'Ariza rad etildi')}>
                        Rad etish
                      </Button>
                    </>
                  )}
                  {a.status === 'rad_etildi' && (
                    <Button size="sm" variant="secondary" onClick={() => run(() => api.applications.setStatus(a.id, 'yangi'), 'Ariza qayta ochildi')}>Qayta ochish</Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-700 hover:bg-red-50"
                    onClick={async () => {
                      if (await confirm.ask(`${a.fullName} arizasi oʻchirilsinmi?`)) run(() => api.applications.remove(a.id), 'Ariza oʻchirildi');
                    }}
                  >
                    Oʻchirish
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!accepting} title="Arizani qabul qilish" onClose={() => setAccepting(null)}>
        {accepting && (
          <div className="space-y-4">
            <p className="text-slate-700">
              <b>{accepting.app.fullName}</b> qaysi guruhga qoʻshilsin? Hisob boʻlmasa, avtomatik yaratiladi (parol: 1234).
            </p>
            <div className="grid gap-2">
              {admin.data.groups.map((g) => {
                const c = admin.lookup.course(g.courseId);
                const match = g.courseId === accepting.app.courseId;
                return (
                  <label
                    key={g.id}
                    className={cn(
                      'flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2',
                      accepting.groupId === g.id ? 'border-brand-600 bg-brand-50' : 'border-slate-200',
                    )}
                  >
                    <input type="radio" name="accept-group" checked={accepting.groupId === g.id} onChange={() => setAccepting({ ...accepting, groupId: g.id })} />
                    <span className="font-medium">{g.name}</span>
                    <span className="text-sm text-slate-500">{c?.title}{match ? ' · tanlangan kurs' : ''}</span>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setAccepting(null)}>Bekor qilish</Button>
              <Button disabled={!accepting.groupId} loading={busy} onClick={accept}>Qabul qilish</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
