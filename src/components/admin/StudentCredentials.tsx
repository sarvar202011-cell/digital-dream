import { Check, Copy, KeyRound, RefreshCw } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { generatePassword } from '../../services/logic';
import { fieldAria, FormDialog, FormField } from '../common';
import { t } from '@/i18n';

/**
 * Oʻquvchi kabineti paroli: administrator oʻzi yozadi yoki "Yaratish" bilan tasodifiy parol oladi.
 * Parol ochiq koʻrinadi — uni oʻquvchiga aytib berish kerak.
 */
export function StudentPasswordField({ id, value, onChange, error }: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
}) {
  return (
    <FormField id={id} label={t('Kabinet paroli')} required error={error} description={t('Kamida 6 ta belgi. Login — oʻquvchining telefon raqami.')}>
      <div className="flex gap-2">
        <Input
          autoComplete="off"
          spellCheck={false}
          className="font-mono"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          {...fieldAria(id, error, true)}
        />
        <Button type="button" variant="outline" onClick={() => onChange(generatePassword())}>
          <RefreshCw aria-hidden />
          {t('Yaratish')}
        </Button>
      </div>
    </FormField>
  );
}

export interface Credentials {
  fullName: string;
  phone: string;
  password: string;
}

/** Kabinet ochilgach koʻrsatiladigan oyna: login va parolni oʻquvchiga berish uchun. */
export function CredentialsDialog({ value, onClose, title }: { value: Credentials | null; onClose: () => void; title?: string }) {
  const [copied, setCopied] = useState(false);
  // Yopilish animatsiyasi paytida mazmun yoʻqolmasligi uchun oxirgi qiymat saqlanadi
  const last = useRef<{ value: Credentials | null; title?: string }>({ value: null });
  if (value) last.current = { value, title };
  const c = value ?? last.current.value;
  const shownTitle = value ? title : last.current.title;

  const text = c ? `${t('Login')}: ${c.phone}\n${t('Parol')}: ${c.password}\n${window.location.origin}/#kabinet` : '';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard ruxsat berilmagan — matnni qoʻlda koʻchirish mumkin */
    }
  };

  return (
    <FormDialog
      open={!!value}
      title={shownTitle ?? t('Kabinet ochildi')}
      subtitle={c?.fullName}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={copy}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? t('Nusxa olindi') : t('Nusxa olish')}
          </Button>
          <Button onClick={onClose}>{t('Tayyor')}</Button>
        </>
      }
    >
      {c && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            {t('Bu maʼlumotlarni oʻquvchiga bering. Parolni hozir yozib oling yoki nusxa oling — u boshqa joyda koʻrinmaydi.')}
          </p>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-lg border bg-muted/40 p-4">
            <dt className="text-sm text-muted-foreground">{t('Login')}</dt>
            <dd className="font-mono text-base font-medium tabular-nums">{c.phone}</dd>
            <dt className="text-sm text-muted-foreground">{t('Parol')}</dt>
            <dd className="flex items-center gap-2 font-mono text-base font-medium">
              <KeyRound aria-hidden className="size-4 text-muted-foreground" />
              {c.password}
            </dd>
          </dl>
          <p aria-live="polite" className="sr-only">{copied ? t('Nusxa olindi') : ''}</p>
        </div>
      )}
    </FormDialog>
  );
}
