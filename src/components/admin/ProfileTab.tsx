import { MailCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldDescription, FieldLegend, FieldSeparator, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, ApiError } from '../../services/api';
import { MIN_PASSWORD } from '../../services/logic';
import { errorMessage } from '../../utils/format';
import { fieldAria, FormError, FormField, PageHeader } from '../common';
import { t } from '@/i18n';

type Errors = Partial<Record<'fullName' | 'email' | 'newPassword' | 'repeat' | 'currentPassword', string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Administrator profili: ism, kirish emaili va parol. Har qanday oʻzgarish joriy parol bilan tasdiqlanadi. */
export function ProfileTab() {
  const { session, updateUser } = useAuth();
  const notify = useToast();
  const user = session!.user;
  const [form, setForm] = useState({
    fullName: user.fullName,
    email: user.email ?? '',
    newPassword: '',
    repeat: '',
    currentPassword: '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const changed =
    form.fullName.trim() !== user.fullName ||
    form.email.trim().toLowerCase() !== (user.email ?? '').toLowerCase() ||
    form.newPassword !== '';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (form.fullName.trim().length < 2) next.fullName = t('Ismingizni yozing.');
    if (!EMAIL_RE.test(form.email.trim())) next.email = t('Email notoʻgʻri (masalan: ism@gmail.com)');
    if (form.newPassword && form.newPassword.length < MIN_PASSWORD) next.newPassword = t('Parol kamida 6 ta belgidan iborat boʻlsin.');
    if (form.newPassword && form.repeat !== form.newPassword) next.repeat = t('Parollar bir xil emas.');
    if (!form.currentPassword) next.currentPassword = t('Oʻzgarishni tasdiqlash uchun joriy parolni kiriting.');
    setErrors(next);
    setServerError(null);
    setPendingEmail(null);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const { user: updated, emailPending } = await api.auth.updateAccount({
        userId: user.id,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        newPassword: form.newPassword || undefined,
        currentPassword: form.currentPassword,
      });
      updateUser(updated);
      setForm({ fullName: updated.fullName, email: updated.email ?? '', newPassword: '', repeat: '', currentPassword: '' });
      if (emailPending) setPendingEmail(form.email.trim().toLowerCase());
      notify(t('Profil saqlandi'));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setErrors({ currentPassword: error.message });
      else setServerError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title={t('Profil')} subtitle={t('Admin panelga kirish maʼlumotlari')} />
      <Card className="max-w-2xl">
        <CardContent>
          <form noValidate onSubmit={submit} className="flex flex-col gap-6">
            <FieldSet className="gap-5">
              <FieldLegend>{t('Asosiy maʼlumotlar')}</FieldLegend>
              <FormField id="p-name" label={t('Ism')} required error={errors.fullName}>
                <Input autoComplete="name" value={form.fullName} onChange={(e) => set({ fullName: e.target.value })} {...fieldAria('p-name', errors.fullName)} />
              </FormField>
              <FormField
                id="p-email"
                label={t('Email')}
                required
                error={errors.email}
                description={t('Saytga shu email yoki «admin» bilan kirasiz.')}
              >
                <Input
                  type="email"
                  autoComplete="username"
                  value={form.email}
                  onChange={(e) => set({ email: e.target.value })}
                  {...fieldAria('p-email', errors.email, true)}
                />
              </FormField>
            </FieldSet>

            <FieldSeparator />

            <FieldSet className="gap-5">
              <div className="flex flex-col gap-1.5">
                <FieldLegend className="mb-0">{t('Parolni almashtirish')}</FieldLegend>
                <FieldDescription>{t('Parolni oʻzgartirmasangiz, bu maydonlarni boʻsh qoldiring.')}</FieldDescription>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField id="p-new" label={t('Yangi parol')} optional error={errors.newPassword} description={t('Kamida 6 ta belgi')}>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    value={form.newPassword}
                    onChange={(e) => set({ newPassword: e.target.value })}
                    {...fieldAria('p-new', errors.newPassword, true)}
                  />
                </FormField>
                <FormField id="p-repeat" label={t('Yangi parolni takrorlang')} error={errors.repeat}>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    value={form.repeat}
                    disabled={!form.newPassword}
                    onChange={(e) => set({ repeat: e.target.value })}
                    {...fieldAria('p-repeat', errors.repeat)}
                  />
                </FormField>
              </div>
            </FieldSet>

            <FieldSeparator />

            <FormField
              id="p-current"
              label={t('Joriy parol')}
              required
              error={errors.currentPassword}
              description={t('Oʻzgarishlarni tasdiqlash uchun hozirgi parolingiz.')}
              className="sm:max-w-[calc(50%-0.625rem)]"
            >
              <Input
                type="password"
                autoComplete="current-password"
                value={form.currentPassword}
                onChange={(e) => set({ currentPassword: e.target.value })}
                {...fieldAria('p-current', errors.currentPassword, true)}
              />
            </FormField>

            {pendingEmail && (
              <Alert role="status">
                <MailCheck aria-hidden />
                <AlertTitle>{t('Emailni tasdiqlang')}</AlertTitle>
                <AlertDescription>
                  {t('{email} manziliga xat yuborildi. Xatdagi havolani bosing — shundan keyin yangi email bilan kirasiz. Unga qadar hozirgi email ishlaydi.', { email: pendingEmail })}
                </AlertDescription>
              </Alert>
            )}
            {serverError && <FormError title={serverError} />}

            <div>
              <Button type="submit" disabled={busy || !changed}>
                {busy && <Spinner aria-hidden />}
                {t('Oʻzgarishlarni saqlash')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
