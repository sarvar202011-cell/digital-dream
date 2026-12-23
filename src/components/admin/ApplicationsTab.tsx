import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Application, ApplicationStatus } from '../../types';
import { formatDate } from '../../utils/date';
import { cn, errorMessage, phoneKey } from '../../utils/format';
import {
  ApplicationBadge, Badge, Button, Card, Empty, ErrorBox, Icon, ICON, IconButton, Loading, Modal, PageHeader, Segmented, useConfirm,
} from '../ui';
import { useAdminData } from './useAdminData';

type Filter = ApplicationStatus | 'all';

const EMPTY: Record<Filter, string> = {
  yangi: 'Yangi ariza yoʻq. Saytdagi «Kursga yozilish» formasi orqali kelgan arizalar shu yerda chiqadi.',
  qabul_qilindi: 'Hali birorta ariza qabul qilinmagan.',
  rad_etildi: 'Rad etilgan ariza yoʻq.',
  all: 'Hali ariza kelmagan.',
};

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
      notify(`${res.student.fullName} ${admin.lookup.groupName(accepting.groupId)} guruhiga qabul qilindi`);
      setAccepting(null);
      apps.reload();
      admin.reload();
    } catch (e) {
      notify(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  // Qabul oynasida ariza kursidagi guruhlar birinchi turadi
  const acceptGroups = accepting
    ? [...admin.data.groups].sort((a, b) => Number(b.courseId === accepting.app.courseId) - Number(a.courseId === accepting.app.courseId))
    : [];

  return (
    <div>
      {confirm.element}
      <PageHeader title="Arizalar" subtitle="Saytdagi «Kursga yozilish» formasidan kelgan soʻrovlar." />
      <div className="mb-5 overflow-x-auto">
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
        <Empty>{EMPTY[filter]}</Empty>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-line">
            {list.map((a) => {
              const course = admin.lookup.course(a.courseId);
              return (
                <li key={a.id} className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                  <div className="flex gap-4">
                    <span aria-hidden className="mt-1 w-1 shrink-0 self-stretch rounded-full" style={{ background: course?.color ?? 'var(--color-line)' }} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h2 className="text-lg font-semibold">{a.fullName}</h2>
                        <ApplicationBadge status={a.status} />
                      </div>
                      <p className="mt-0.5 text-[15px]">
                        <a href={`tel:+998${phoneKey(a.phone)}`} className="num font-medium text-brand-700 underline-offset-2 hover:underline">{a.phone}</a>
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        {course?.title ?? 'Kurs oʻchirilgan'}, <span className="num">{formatDate(a.createdAt)}</span>
                      </p>
                      {a.comment && (
                        <p className="mt-2 max-w-prose rounded-md bg-paper px-3 py-2 text-[15px] text-ink">{a.comment}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {a.status === 'yangi' && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => run(() => api.applications.setStatus(a.id, 'rad_etildi'), 'Ariza rad etildi')}
                          aria-label={`Rad etish: ${a.fullName}`}
                        >
                          Rad etish
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => setAccepting({ app: a, groupId: admin.data!.groups.find((g) => g.courseId === a.courseId)?.id ?? '' })}
                          aria-label={`Qabul qilish: ${a.fullName}`}
                        >
                          Qabul qilish
                        </Button>
                      </>
                    )}
                    {a.status === 'rad_etildi' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => run(() => api.applications.setStatus(a.id, 'yangi'), 'Ariza qayta ochildi')}
                        aria-label={`Qayta ochish: ${a.fullName}`}
                      >
                        Qayta ochish
                      </Button>
                    )}
                    <IconButton
                      tone="danger"
                      label={`Arizani oʻchirish: ${a.fullName}`}
                      onClick={async () => {
                        if (await confirm.ask(`${a.fullName} arizasi oʻchirilsinmi?`)) run(() => api.applications.remove(a.id), 'Ariza oʻchirildi');
                      }}
                    >
                      <Icon path={ICON.trash} className="size-[18px]" />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Modal open={!!accepting} title="Arizani qabul qilish" onClose={() => setAccepting(null)}>
        {accepting && (
          <div className="space-y-4">
            <fieldset>
              <legend className="mb-1 text-ink"><b>{accepting.app.fullName}</b> qaysi guruhga qoʻshilsin?</legend>
              <p className="mb-3 text-sm text-muted">Agar bu raqam bilan kabinet boʻlmasa, u avtomatik ochiladi. Boshlangʻich parol: 1234.</p>
              <div className="grid gap-2">
                {acceptGroups.map((g) => {
                  const c = admin.lookup.course(g.courseId);
                  const match = g.courseId === accepting.app.courseId;
                  return (
                    <label
                      key={g.id}
                      className={cn(
                        'flex min-h-12 cursor-pointer items-center gap-3 rounded-[10px] border px-4 py-2 hover:border-brand-300',
                        accepting.groupId === g.id ? 'border-brand-600 bg-brand-50' : 'border-line',
                      )}
                    >
                      <input
                        type="radio"
                        name="accept-group"
                        checked={accepting.groupId === g.id}
                        onChange={() => setAccepting({ ...accepting, groupId: g.id })}
                        className="size-4 accent-brand-600"
                      />
                      <span aria-hidden className="h-6 w-1 shrink-0 rounded-full" style={{ background: c?.color }} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{g.name}</span>
                        <span className="block text-sm text-muted">{c?.title}</span>
                      </span>
                      {match && <Badge tone="blue">Arizadagi kurs</Badge>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button variant="secondary" onClick={() => setAccepting(null)}>Bekor qilish</Button>
              <Button disabled={!accepting.groupId} loading={busy} onClick={accept}>Qabul qilish</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
