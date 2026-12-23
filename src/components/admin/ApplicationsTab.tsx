import { Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Application, ApplicationStatus } from '../../types';
import { formatDate } from '../../utils/date';
import { cn, errorMessage, phoneKey } from '../../utils/format';
import { ChoiceList } from '../ChoiceList';
import { ApplicationBadge, Empty, ErrorBox, FormDialog, hue, Loading, PageHeader, useConfirm } from '../common';
import { useAdminData } from './useAdminData';

type Filter = ApplicationStatus | 'all';

const EMPTY: Record<Filter, { title: string; description?: string }> = {
  yangi: { title: 'Yangi ariza yoʻq', description: 'Saytdagi «Kursga yozilish» formasi orqali kelgan arizalar shu yerda chiqadi.' },
  qabul_qilindi: { title: 'Hali birorta ariza qabul qilinmagan' },
  rad_etildi: { title: 'Rad etilgan ariza yoʻq' },
  all: { title: 'Hali ariza kelmagan' },
};

/** Saytdan kelgan arizalar: koʻrish, guruhga qabul qilish, rad etish. */
export function ApplicationsTab() {
  const admin = useAdminData();
  const apps = useApi(() => api.applications.list());
  const notify = useToast();
  const confirm = useConfirm();
  const [filter, setFilter] = useState<Filter>('yangi');
  const [accepting, setAccepting] = useState<{ app: Application; groupId: string } | null>(null);
  const lastAccepting = useRef<Application | null>(null);
  const [busy, setBusy] = useState(false);

  const error = admin.error ?? apps.error;
  if (error) {
    return (
      <ErrorBox
        message={error}
        onRetry={() => {
          admin.reload();
          apps.reload();
        }}
      />
    );
  }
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

  // Yopilish animatsiyasi paytida oyna mazmuni yoʻqolmasligi uchun oxirgi ariza saqlanadi
  if (accepting) lastAccepting.current = accepting.app;
  const shownApp = accepting?.app ?? lastAccepting.current;
  // Qabul oynasida ariza kursidagi guruhlar birinchi turadi
  const acceptGroups = shownApp
    ? [...admin.data.groups].sort((a, b) => Number(b.courseId === shownApp.courseId) - Number(a.courseId === shownApp.courseId))
    : [];

  return (
    <div>
      {confirm.element}
      <PageHeader title="Arizalar" subtitle="Saytdagi «Kursga yozilish» formasidan kelgan soʻrovlar." />
      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)} className="mb-5 overflow-x-auto pb-1">
        <TabsList aria-label="Holat boʻyicha">
          <TabsTrigger value="yangi">Yangi ({count('yangi')})</TabsTrigger>
          <TabsTrigger value="qabul_qilindi">Qabul qilingan ({count('qabul_qilindi')})</TabsTrigger>
          <TabsTrigger value="rad_etildi">Rad etilgan ({count('rad_etildi')})</TabsTrigger>
          <TabsTrigger value="all">Hammasi</TabsTrigger>
        </TabsList>
      </Tabs>

      {list.length === 0 ? (
        <Empty title={EMPTY[filter].title} description={EMPTY[filter].description} />
      ) : (
        <Card className="gap-0 py-0">
          <ul className="divide-y">
            {list.map((a) => {
              const course = admin.lookup.course(a.courseId);
              return (
                <li key={a.id} className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                  <div className="flex gap-4">
                    <span aria-hidden className={cn('mt-1 w-1 shrink-0 self-stretch rounded-full', hue(course?.color).bar)} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h2 className="font-semibold">{a.fullName}</h2>
                        <ApplicationBadge status={a.status} />
                      </div>
                      <p className="mt-0.5 text-sm tabular-nums">
                        <a href={`tel:+998${phoneKey(a.phone)}`} className="underline-offset-4 hover:underline">{a.phone}</a>
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {course?.title ?? 'Kurs oʻchirilgan'}, <span className="tabular-nums">{formatDate(a.createdAt)}</span>
                      </p>
                      {a.comment && <p className="mt-2 max-w-prose rounded-md bg-muted px-3 py-2 text-sm">{a.comment}</p>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {a.status === 'yangi' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          aria-label={`Rad etish: ${a.fullName}`}
                          onClick={() => run(() => api.applications.setStatus(a.id, 'rad_etildi'), 'Ariza rad etildi')}
                        >
                          Rad etish
                        </Button>
                        <Button
                          size="sm"
                          aria-label={`Qabul qilish: ${a.fullName}`}
                          onClick={() => setAccepting({ app: a, groupId: admin.data!.groups.find((g) => g.courseId === a.courseId)?.id ?? '' })}
                        >
                          Qabul qilish
                        </Button>
                      </>
                    )}
                    {a.status === 'rad_etildi' && (
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Qayta ochish: ${a.fullName}`}
                        onClick={() => run(() => api.applications.setStatus(a.id, 'yangi'), 'Ariza qayta ochildi')}
                      >
                        Qayta ochish
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Arizani oʻchirish: ${a.fullName}`}
                      onClick={async () => {
                        const ok = await confirm.ask({
                          title: 'Arizani oʻchirasizmi?',
                          description: `${a.fullName} arizasi butunlay oʻchiriladi.`,
                        });
                        if (ok) run(() => api.applications.remove(a.id), 'Ariza oʻchirildi');
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <FormDialog
        open={!!accepting}
        title="Arizani qabul qilish"
        subtitle={shownApp?.fullName}
        onClose={() => setAccepting(null)}
        footer={
          <>
            <Button variant="outline" onClick={() => setAccepting(null)}>Bekor qilish</Button>
            <Button disabled={!accepting?.groupId || busy} onClick={accept}>
              {busy && <Spinner aria-hidden />}
              Qabul qilish
            </Button>
          </>
        }
      >
        {shownApp && (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              Agar bu raqam bilan kabinet boʻlmasa, u avtomatik ochiladi. Boshlangʻich parol: 1234.
            </p>
            <ChoiceList
              legend={`${shownApp.fullName} qaysi guruhga qoʻshilsin?`}
              value={accepting?.groupId ?? ''}
              onChange={(v) => accepting && setAccepting({ ...accepting, groupId: v })}
              choices={acceptGroups.map((g) => {
                const c = admin.lookup.course(g.courseId);
                const match = g.courseId === shownApp.courseId;
                return { value: g.id, label: g.name, description: match ? `${c?.title ?? ''}, arizadagi kurs` : c?.title };
              })}
            />
          </>
        )}
      </FormDialog>
    </div>
  );
}
