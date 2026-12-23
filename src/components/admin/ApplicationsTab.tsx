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
import { MIN_PASSWORD } from '../../services/logic';
import { cn, errorMessage, formatPhone, phoneKey } from '../../utils/format';
import { ChoiceList } from '../ChoiceList';
import { ApplicationBadge, Empty, ErrorBox, FormDialog, hue, PageHeader, useConfirm } from '../common';
import { CredentialsDialog, StudentPasswordField, type Credentials } from './StudentCredentials';
import { useAdminData } from './useAdminData';
import { ApplicationsSkeleton } from '../skeletons';
import { t } from '@/i18n';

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
  const [accepting, setAccepting] = useState<{ app: Application; groupId: string; password: string } | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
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
  if (!admin.data || !apps.data) return <ApplicationsSkeleton />;

  const list = apps.data.filter((a) => filter === 'all' || a.status === filter);
  /** Ariza egasining kabineti allaqachon bormi (ariza bogʻlangan yoki shu raqamli oʻquvchi). */
  const existingStudent = (a: Application) =>
    admin.data!.students.find((s) => s.id === a.userId) ??
    admin.data!.students.find((s) => phoneKey(s.phone) === phoneKey(a.phone));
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
    const needsAccount = !existingStudent(accepting.app);
    if (needsAccount && accepting.password.trim().length < MIN_PASSWORD) {
      setPasswordError(t('Parol kamida 6 ta belgidan iborat boʻlsin.'));
      return;
    }
    setPasswordError(null);
    setBusy(true);
    try {
      const res = await api.applications.accept(accepting.app.id, {
        groupId: accepting.groupId,
        password: needsAccount ? accepting.password.trim() : undefined,
      });
      notify(t('{name} {group} guruhiga qabul qilindi', { name: res.student.fullName, group: admin.lookup.groupName(accepting.groupId) }));
      if (res.emailNotice === 'sent') notify(t('Oʻquvchiga xat yuborildi'));
      if (res.emailNotice === 'failed') notify(t('Oʻquvchiga xat yuborilmadi. Pochta sozlamalarini tekshiring.'), 'error');
      if (res.created) {
        setCredentials({ fullName: res.student.fullName, phone: formatPhone(res.student.phone), password: accepting.password.trim() });
      }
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
      <PageHeader title={t('Arizalar')} subtitle={t('Saytdagi «Kursga yozilish» formasidan kelgan soʻrovlar.')} />
      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)} className="mb-5 overflow-x-auto pb-1">
        <TabsList aria-label={t('Holat boʻyicha')}>
          <TabsTrigger value="yangi">{t('Yangi ({n})', { n: count('yangi') })}</TabsTrigger>
          <TabsTrigger value="qabul_qilindi">{t('Qabul qilingan ({n})', { n: count('qabul_qilindi') })}</TabsTrigger>
          <TabsTrigger value="rad_etildi">{t('Rad etilgan ({n})', { n: count('rad_etildi') })}</TabsTrigger>
          <TabsTrigger value="all">{t('Hammasi')}</TabsTrigger>
        </TabsList>
      </Tabs>

      {list.length === 0 ? (
        <Empty title={t(EMPTY[filter].title)} description={EMPTY[filter].description && t(EMPTY[filter].description)} />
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
                        {a.email && (
                          <>
                            {', '}
                            <a href={`mailto:${a.email}`} className="break-all underline-offset-4 hover:underline">{a.email}</a>
                          </>
                        )}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {course?.title ?? t('Kurs oʻchirilgan')}, <span className="tabular-nums">{formatDate(a.createdAt)}</span>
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
                          aria-label={t('Rad etish: {name}', { name: a.fullName })}
                          onClick={() => run(() => api.applications.setStatus(a.id, 'rad_etildi'), t('Ariza rad etildi'))}
                        >
                          {t('Rad etish')}
                        </Button>
                        <Button
                          size="sm"
                          aria-label={t('Qabul qilish: {name}', { name: a.fullName })}
                          onClick={() => {
                            setPasswordError(null);
                            setAccepting({ app: a, groupId: admin.data!.groups.find((g) => g.courseId === a.courseId)?.id ?? '', password: '' });
                          }}
                        >
                          {t('Qabul qilish')}
                        </Button>
                      </>
                    )}
                    {a.status === 'rad_etildi' && (
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={t('Qayta ochish: {name}', { name: a.fullName })}
                        onClick={() => run(() => api.applications.setStatus(a.id, 'yangi'), t('Ariza qayta ochildi'))}
                      >
                        {t('Qayta ochish')}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t('Arizani oʻchirish: {name}', { name: a.fullName })}
                      onClick={async () => {
                        const ok = await confirm.ask({
                          title: t('Arizani oʻchirasizmi?'),
                          description: t('{name} arizasi butunlay oʻchiriladi.', { name: a.fullName }),
                        });
                        if (ok) run(() => api.applications.remove(a.id), t('Ariza oʻchirildi'));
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
        title={t('Arizani qabul qilish')}
        subtitle={shownApp?.fullName}
        onClose={() => setAccepting(null)}
        footer={
          <>
            <Button variant="outline" onClick={() => setAccepting(null)}>{t('Bekor qilish')}</Button>
            <Button disabled={!accepting?.groupId || busy} onClick={accept}>
              {busy && <Spinner aria-hidden />}
              {t('Qabul qilish')}
            </Button>
          </>
        }
      >
        {shownApp && (
          <div className="flex flex-col gap-6">
            {admin.data.groups.length === 0 && (
              <p className="text-sm text-muted-foreground">{t('Avval «Guruhlar» boʻlimida guruh yarating.')}</p>
            )}
            <ChoiceList
              legend={t('{name} qaysi guruhga qoʻshilsin?', { name: shownApp.fullName })}
              value={accepting?.groupId ?? ''}
              onChange={(v) => accepting && setAccepting({ ...accepting, groupId: v })}
              choices={acceptGroups.map((g) => {
                const c = admin.lookup.course(g.courseId);
                const match = g.courseId === shownApp.courseId;
                return { value: g.id, label: g.name, description: match ? t('{course}, arizadagi kurs', { course: c?.title ?? '' }) : c?.title };
              })}
            />
            {existingStudent(shownApp) ? (
              <p className="rounded-md bg-muted px-3 py-2 text-sm">
                {t('{phone} raqami bilan kabinet allaqachon bor. Oʻquvchi oʻz login va paroli bilan kiradi.', { phone: shownApp.phone })}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-muted-foreground">
                  {t('Qabul qilinganda oʻquvchiga kabinet ochiladi. Login — {phone}, parolni siz berasiz.', { phone: shownApp.phone })}
                </p>
                <StudentPasswordField
                  id="accept-password"
                  value={accepting?.password ?? ''}
                  error={passwordError}
                  onChange={(v) => accepting && setAccepting({ ...accepting, password: v })}
                />
              </div>
            )}
          </div>
        )}
      </FormDialog>
      <CredentialsDialog value={credentials} onClose={() => setCredentials(null)} />
    </div>
  );
}
